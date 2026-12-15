<?php

namespace App\Support;

use GuzzleHttp\Psr7\Utils;
use Illuminate\Support\Facades\Http;

/**
 * Cliente mínimo de almacenamiento compatible con S3 (Amazon S3, Cloudflare R2, DigitalOcean Spaces, MinIO, Wasabi…),
 * con la firma AWS Signature Version 4 hecha aquí: sin librerías extra.
 *
 * Se configura con las variables AWS_* de siempre (config/filesystems.php › disks.s3):
 *  - AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_DEFAULT_REGION y AWS_BUCKET.
 *  - AWS_ENDPOINT para un proveedor que no es Amazon (por ejemplo https://<cuenta>.r2.cloudflarestorage.com).
 *  - AWS_USE_PATH_STYLE_ENDPOINT=true si el proveedor pide la ruta con el bucket (MinIO, algunos R2).
 * El bucket debe ser privado: el sistema nunca da una URL pública, solo enlaces firmados de un minuto.
 */
final class S3
{
    public function __construct(
        private string $clave,
        private string $secreto,
        private string $region,
        private string $bucket,
        private ?string $endpoint = null,
        private bool $porRuta = false,
    ) {}

    /** $ruta: dónde está su configuración (los adjuntos usan disks.s3; el archivo de la auditoría, archivo_auditoria). */
    public static function desdeConfig(string $ruta = 'filesystems.disks.s3'): ?self
    {
        $c = (array) config($ruta);
        if (empty($c['key']) || empty($c['secret']) || empty($c['bucket'])) {
            return null;
        }

        return new self((string) $c['key'], (string) $c['secret'], (string) ($c['region'] ?: 'us-east-1'), (string) $c['bucket'],
            ! empty($c['endpoint']) ? (string) $c['endpoint'] : null, filter_var($c['use_path_style_endpoint'] ?? false, FILTER_VALIDATE_BOOL));
    }

    /** Sube un archivo del disco. */
    public function subir(string $llave, string $rutaLocal, string $tipo): void
    {
        $huella = hash_file('sha256', $rutaLocal);
        $r = $this->pedir('PUT', $llave, $huella, ['content-type' => $tipo], Utils::streamFor(fopen($rutaLocal, 'rb')));
        if (! $r->successful()) {
            throw new \RuntimeException('El almacenamiento S3 no guardó el archivo: HTTP '.$r->status().' '.self::codigo($r->body()));
        }
    }

    /**
     * Guarda un contenido que no se puede reemplazar ni borrar hasta $hasta (S3 Object Lock; el bucket tiene que
     * haberse creado con el bloqueo activo, si no el proveedor rechaza la subida y no se guarda nada).
     * If-None-Match: * hace además que nunca se escriba encima de un archivo con el mismo nombre.
     */
    public function guardarBloqueado(string $llave, string $contenido, string $tipo, \DateTimeInterface $hasta, string $modo = 'COMPLIANCE'): void
    {
        $modo = strtoupper($modo) === 'GOVERNANCE' ? 'GOVERNANCE' : 'COMPLIANCE';
        $r = $this->pedir('PUT', $llave, hash('sha256', $contenido), [
            'content-type' => $tipo,
            'content-md5' => base64_encode(md5($contenido, true)),
            'if-none-match' => '*',
            'x-amz-object-lock-mode' => $modo,
            'x-amz-object-lock-retain-until-date' => \Carbon\CarbonImmutable::instance($hasta)->utc()->format('Y-m-d\\TH:i:s\\Z'),
        ], $contenido);
        if ($r->status() === 412) {
            throw new \RuntimeException('Ya hay un archivo con ese nombre en el almacenamiento aparte: no se escribe encima.');
        }
        if (! $r->successful()) {
            throw new \RuntimeException('El almacenamiento aparte no guardó el archivo: HTTP '.$r->status().' '.self::codigo($r->body()));
        }
    }

    public function existe(string $llave): bool
    {
        $r = $this->pedir('HEAD', $llave);
        if ($r->status() === 404) {
            return false;
        }
        if (! $r->successful()) {
            throw new \RuntimeException('El almacenamiento S3 no respondió: HTTP '.$r->status());
        }

        return true;
    }

    public function borrar(string $llave): void
    {
        $r = $this->pedir('DELETE', $llave);
        if (! $r->successful() && $r->status() !== 404) {
            throw new \RuntimeException('El almacenamiento S3 no borró el archivo: HTTP '.$r->status().' '.self::codigo($r->body()));
        }
    }

    /** El contenido del archivo (para los que el sistema tiene que leer, no para descargas: esas van con url()). */
    public function leer(string $llave): string
    {
        $r = $this->pedir('GET', $llave);
        if (! $r->successful()) {
            throw new \RuntimeException('El almacenamiento S3 no dio el archivo: HTTP '.$r->status());
        }

        return $r->body();
    }

    /**
     * Enlace firmado de descarga que vence en $segundos, con el nombre y el tipo con que el navegador debe guardarlo.
     * $ahora solo para las pruebas.
     */
    public function url(string $llave, int $segundos, ?string $nombre = null, ?string $tipo = null, ?\DateTimeInterface $ahora = null): string
    {
        [$host, $ruta] = $this->destino($llave);
        $fecha = self::fechas($ahora);
        $alcance = $fecha[0].'/'.$this->region.'/s3/aws4_request';
        $q = ['X-Amz-Algorithm' => 'AWS4-HMAC-SHA256', 'X-Amz-Credential' => $this->clave.'/'.$alcance, 'X-Amz-Date' => $fecha[1],
            'X-Amz-Expires' => (string) max(1, min(604800, $segundos)), 'X-Amz-SignedHeaders' => 'host'];
        if ($nombre !== null) {
            $q['response-content-disposition'] = self::disposicion($nombre);
        }
        if ($tipo !== null) {
            $q['response-content-type'] = $tipo;
        }
        $consulta = self::consulta($q);
        $canonica = "GET\n{$ruta}\n{$consulta}\nhost:{$host}\n\nhost\nUNSIGNED-PAYLOAD";
        $firma = $this->firmar($canonica, $fecha, $alcance);

        return $this->esquema()."://{$host}{$ruta}?{$consulta}&X-Amz-Signature={$firma}";
    }

    /** Petición firmada en los encabezados (SigV4). */
    private function pedir(string $metodo, string $llave, string $huella = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855', array $extra = [], $cuerpo = null)
    {
        [$host, $ruta] = $this->destino($llave);
        $fecha = self::fechas();
        $alcance = $fecha[0].'/'.$this->region.'/s3/aws4_request';
        $enc = array_change_key_case($extra) + ['host' => $host, 'x-amz-content-sha256' => $huella, 'x-amz-date' => $fecha[1]];
        ksort($enc);
        $firmados = implode(';', array_keys($enc));
        $lineas = implode('', array_map(fn ($k, $v) => $k.':'.trim((string) $v)."\n", array_keys($enc), $enc));
        $canonica = "{$metodo}\n{$ruta}\n\n{$lineas}\n{$firmados}\n{$huella}";
        $firma = $this->firmar($canonica, $fecha, $alcance);
        $enc['authorization'] = "AWS4-HMAC-SHA256 Credential={$this->clave}/{$alcance}, SignedHeaders={$firmados}, Signature={$firma}";
        unset($enc['host']);
        if ($cuerpo !== null) {
            unset($enc['content-type']);   // withBody lo pone (firmado arriba con el mismo valor)
        }

        $http = Http::withHeaders($enc)->timeout(60)->connectTimeout(5)->withOptions(['allow_redirects' => false]);
        if ($cuerpo !== null) {
            $http = $http->withBody($cuerpo, (string) ($extra['content-type'] ?? 'application/octet-stream'));
        }

        return $http->send($metodo, $this->esquema()."://{$host}{$ruta}");
    }

    private function firmar(string $canonica, array $fecha, string $alcance): string
    {
        $texto = "AWS4-HMAC-SHA256\n{$fecha[1]}\n{$alcance}\n".hash('sha256', $canonica);
        $k = hash_hmac('sha256', $fecha[0], 'AWS4'.$this->secreto, true);
        $k = hash_hmac('sha256', $this->region, $k, true);
        $k = hash_hmac('sha256', 's3', $k, true);
        $k = hash_hmac('sha256', 'aws4_request', $k, true);

        return hash_hmac('sha256', $texto, $k);
    }

    /** [host, ruta codificada] según el estilo (bucket en el host o en la ruta). */
    private function destino(string $llave): array
    {
        if (str_contains($llave, '..') || str_starts_with($llave, '/')) {
            throw new \InvalidArgumentException('Llave de archivo no válida.');
        }
        $ruta = '/'.implode('/', array_map('rawurlencode', explode('/', $llave)));
        $base = $this->endpoint ? (string) parse_url($this->endpoint, PHP_URL_HOST).(parse_url($this->endpoint, PHP_URL_PORT) ? ':'.parse_url($this->endpoint, PHP_URL_PORT) : '')
            : 's3.'.$this->region.'.amazonaws.com';
        if ($this->porRuta) {
            return [$base, '/'.rawurlencode($this->bucket).$ruta];
        }
        // Amazon en us-east-1 sin endpoint propio usa el host global (así lo documenta AWS).
        $base = ! $this->endpoint && $this->region === 'us-east-1' ? 's3.amazonaws.com' : $base;

        return [$this->bucket.'.'.$base, $ruta];
    }

    private function esquema(): string
    {
        return $this->endpoint && str_starts_with(strtolower($this->endpoint), 'http://') ? 'http' : 'https';
    }

    private static function fechas(?\DateTimeInterface $ahora = null): array
    {
        $t = $ahora ? \DateTimeImmutable::createFromInterface($ahora) : new \DateTimeImmutable;
        $t = $t->setTimezone(new \DateTimeZone('UTC'));

        return [$t->format('Ymd'), $t->format('Ymd\THis\Z')];
    }

    private static function consulta(array $q): string
    {
        ksort($q, SORT_STRING);

        return implode('&', array_map(fn ($k, $v) => rawurlencode($k).'='.rawurlencode($v), array_keys($q), $q));
    }

    private static function disposicion(string $nombre): string
    {
        $simple = preg_replace('/[^A-Za-z0-9._ -]/', '_', $nombre) ?: 'archivo';

        return 'attachment; filename="'.$simple.'"; filename*=UTF-8\'\''.rawurlencode($nombre);
    }

    private static function codigo(string $xml): string
    {
        return preg_match('#<Code>([^<]{1,60})</Code>#', $xml, $m) ? $m[1] : '';
    }
}
