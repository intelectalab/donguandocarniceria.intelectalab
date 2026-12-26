<?php

namespace App\Modulos\Int\Services\Proveedores;

use App\Models\User;
use App\Modulos\Cnt\Services\SireService;
use App\Modulos\Int\Services\Credenciales;
use App\Support\Access;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;

/**
 * Adaptador del SIRE de SUNAT (SunatSireAdapter): descarga las propuestas del Registro de Compras (RCE) y del Registro
 * de Ventas (RVIE) de un periodo y se las entrega a Contabilidad (SireService::importar), que las cruza con lo
 * registrado. Lo que se presenta a SUNAT lo sigue decidiendo la contadora en Contabilidad › SIRE.
 *
 * Qué necesita para conectar (Manual de Servicios Web API SIRE de SUNAT):
 *  - En SUNAT Operaciones en Línea › Credenciales de API SUNAT, una aplicación con acceso a «MIGE RCE y RVIE - SIRE».
 *  - En la ficha del conector: el client_id de esa aplicación, el RUC y el usuario SOL.
 *  - En Integraciones › Credenciales: «client_secret» de la aplicación y «clave_sol» del usuario SOL.
 * Se ejecuta desde Integraciones › Corridas («Propuestas SIRE») por una persona con permiso de conectores y de SIRE de
 * Contabilidad (por ejemplo, gerencia): la importación queda a su nombre. SUNAT prepara cada propuesta con un ticket; si todavía no está lista, se vuelve a ejecutar en unos minutos
 * y se usa el mismo ticket.
 */
final class SunatSire
{
    private const TOKEN = 'https://api-seguridad.sunat.gob.pe/v1/clientessol/%s/oauth2/token/';

    private const API = 'https://api-sire.sunat.gob.pe/v1/contribuyente/migeigv/libros';

    /** Registro del sistema => [libro, ruta para pedir la propuesta, código de libro]. */
    private const LIBROS = [
        'PURCHASES' => ['RCE', '/rce/propuesta/web/propuesta/%s/exportacioncomprobantepropuesta?codTipoArchivo=0&codOrigenEnvio=2', '080000'],
        'SALES' => ['RVIE', '/rvie/propuesta/web/propuesta/%s/exportapropuesta?codTipoArchivo=0', '140000'],
    ];

    /** Cuántas veces se pregunta por el ticket en una corrida (cada 3 segundos). */
    private const CONSULTAS = 8;

    public static int $espera = 3;

    public static function config(object $c): array
    {
        return json_decode((string) ($c->config ?? '{}'), true) ?: [];
    }

    public function probar(object $c): array
    {
        if ($c->environment === 'SANDBOX' || $c->adapter === 'FAKE') {
            return $c->simulate_down ? ['ok' => false, 'error' => 'SUNAT no respondió'] : ['ok' => true];
        }
        try {
            self::acceso($c, true);

            return ['ok' => true];
        } catch (\Throwable $e) {
            return ['ok' => false, 'error' => mb_substr($e->getMessage(), 0, 200)];
        }
    }

    /**
     * Corrida «Propuestas SIRE» (Corridas::$procesos['SIRE_PROPOSALS']): el mes anterior, compras y ventas.
     * Devuelve ['ok' => registros importados, 'fallidos' => no importados, 'detalle' => en palabras].
     */
    public static function corrida(object $c, ?User $quien = null): array
    {
        if (! $quien) {
            throw new \LogicException('La descarga del SIRE la ejecuta una persona desde Corridas: la importación queda a su nombre.');
        }
        if (! Access::can($quien, 'cnt.sire.manage')) {
            throw new \LogicException('Ejecutar las propuestas SIRE pide también el permiso de SIRE de Contabilidad (por ejemplo, gerencia).');
        }
        $cfg = self::config($c);
        $empresa = DB::table('companies')->where('ruc', $cfg['ruc'] ?? '-')->first(['id', 'legal_name']);
        if (! $empresa) {
            throw new \LogicException('El RUC del conector no es el de ninguna empresa registrada: revísalo en la ficha del conector.');
        }
        $periodo = Carbon::now('America/Lima')->startOfMonth()->subMonth();
        $ok = 0;
        $mal = 0;
        $partes = [];
        foreach (self::LIBROS as $registro => [$libro]) {
            try {
                $lineas = self::propuesta($c, $registro, $periodo->format('Ym'));
                if ($lineas === null) {
                    $partes[] = "{$libro}: SUNAT todavía la está preparando, vuelve a ejecutar en unos minutos";
                    $mal++;

                    continue;
                }
                if (! $lineas) {
                    $partes[] = "{$libro}: sin comprobantes en ".$periodo->format('m/Y');
                    $ok++;

                    continue;
                }
                $r = SireService::importar(['period' => $periodo->toDateString(), 'register' => $registro, 'company_id' => $empresa->id, 'lines' => $lineas,
                    'file_name' => "propuesta-sunat-".strtolower($libro).'-'.$periodo->format('Y-m').'.txt'], $quien);
                $res = $r['summary'] ?? [];
                $partes[] = "{$libro}: ".count($lineas).' comprobantes importados'.(isset($res['diferencias']) ? ", {$res['diferencias']} con diferencias" : '');
                $ok++;
            } catch (\App\Support\RuleError|\Illuminate\Validation\ValidationException $e) {
                throw $e;
            } catch (\Throwable $e) {
                $partes[] = "{$libro}: ".mb_substr($e->getMessage(), 0, 160);
                $mal++;
            }
        }

        return ['ok' => $ok, 'fallidos' => $mal, 'detalle' => mb_substr('Propuestas de '.$periodo->format('m/Y').' de '.$empresa->legal_name.'. '.implode('. ', $partes).'.', 0, 500)];
    }

    /** Las líneas de la propuesta (ya listas para Contabilidad), [] si no hay comprobantes o null si SUNAT no terminó. */
    public static function propuesta(object $c, string $registro, string $periodo): ?array
    {
        [, $ruta, $codLibro] = self::LIBROS[$registro];
        $clave = "sire-ticket:{$c->id}:{$registro}:{$periodo}";
        $ticket = Cache::get($clave);
        if (! $ticket) {
            $r = self::pedir($c)->get(self::API.sprintf($ruta, $periodo));
            if ($r->status() === 422 && in_array((string) ($r->json('errors.0.cod') ?? $r->json('cod') ?? ''), ['1070', '1518'], true)) {
                return [];
            }
            $ticket = $r->json('numTicket');
            if (! $r->successful() || ! is_string($ticket) || ! preg_match('/^\d{6,20}$/', $ticket)) {
                throw new \RuntimeException('SUNAT no dio el ticket de la propuesta: '.self::error($r));
            }
            Cache::put($clave, $ticket, now()->addHours(6));
        }
        for ($i = 0; $i < self::CONSULTAS; $i++) {
            $q = http_build_query(['perIni' => $periodo, 'perFin' => $periodo, 'page' => 1, 'perPage' => 20, 'numTicket' => $ticket, 'codLibro' => $codLibro, 'codOrigenEnvio' => 2]);
            $r = self::pedir($c)->get(self::API.'/rvierce/gestionprocesosmasivos/web/masivo/consultaestadotickets?'.$q);
            if (! $r->successful()) {
                throw new \RuntimeException('SUNAT no respondió el estado del ticket '.$ticket.': '.self::error($r));
            }
            $t = collect($r->json('registros') ?? [])->first(fn ($x) => (string) ($x['numTicket'] ?? '') === $ticket) ?? [];
            $estado = (string) ($t['codEstadoProceso'] ?? '');
            $archivo = $t['archivoReporte'][0] ?? null;
            if (in_array($estado, ['03', '07', '10'], true)) {
                Cache::forget($clave);
                throw new \RuntimeException('SUNAT no pudo preparar la propuesta (ticket '.$ticket.': '.($t['desEstadoProceso'] ?? $estado).').');
            }
            if ($archivo && ($estado === '06' || $estado === '04')) {
                $lineas = self::leer(self::descargar($c, $t, $archivo, $codLibro), $registro);
                Cache::forget($clave);

                return $lineas;
            }
            if ($i < self::CONSULTAS - 1 && self::$espera > 0) {
                sleep(self::$espera);
            }
        }

        return null;
    }

    /** El ZIP de la propuesta y su TXT adentro. */
    private static function descargar(object $c, array $t, array $archivo, string $codLibro): string
    {
        $q = http_build_query(['nomArchivoReporte' => $archivo['nomArchivoReporte'] ?? '', 'codTipoArchivoReporte' => $archivo['codTipoAchivoReporte'] ?? $archivo['codTipoArchivoReporte'] ?? 'null',
            'perTributario' => $t['perTributario'] ?? '', 'codProceso' => $t['codProceso'] ?? '10', 'numTicket' => $t['numTicket'], 'codLibro' => $codLibro]);
        $r = self::pedir($c)->timeout(60)->get(self::API.'/rvierce/gestionprocesosmasivos/web/masivo/archivoreporte?'.$q);
        if (! $r->successful() || $r->body() === '') {
            throw new \RuntimeException('SUNAT no dio el archivo de la propuesta: '.self::error($r));
        }
        $tmp = tempnam(sys_get_temp_dir(), 'sire');
        try {
            file_put_contents($tmp, $r->body());
            $zip = new \ZipArchive;
            if ($zip->open($tmp) !== true) {
                throw new \RuntimeException('El archivo de SUNAT no es un ZIP válido.');
            }
            try {
                for ($i = 0; $i < $zip->numFiles; $i++) {
                    $st = $zip->statIndex($i);
                    if (str_ends_with(strtolower($st['name']), '.txt')) {
                        if ($st['size'] > 50 * 1048576) {
                            throw new \RuntimeException('La propuesta de SUNAT es demasiado grande.');
                        }

                        return (string) $zip->getFromIndex($i);
                    }
                }
            } finally {
                $zip->close();
            }
            throw new \RuntimeException('El ZIP de SUNAT no trae el TXT de la propuesta.');
        } finally {
            @unlink($tmp);
        }
    }

    /**
     * Lee el TXT de la propuesta por el nombre de sus columnas (SUNAT cambia el orden entre versiones) y lo deja como lo
     * importa Contabilidad: documento de la otra parte, nombre, tipo, serie, número, fecha, base, IGV y total.
     */
    public static function leer(string $texto, string $registro): array
    {
        $texto = preg_replace('/^(\xEF\xBB\xBF)+/', '', $texto);
        if (! mb_check_encoding($texto, 'UTF-8')) {
            $texto = mb_convert_encoding($texto, 'UTF-8', 'ISO-8859-1');
        }
        $filas = array_values(array_filter(preg_split('/\r?\n/', $texto), fn ($l) => trim($l) !== ''));
        if (! $filas) {
            return [];
        }
        $norma = fn (string $s) => preg_replace('/[^a-z0-9]/', '', strtolower(strtr($s, ['á' => 'a', 'é' => 'e', 'í' => 'i', 'ó' => 'o', 'ú' => 'u', 'Á' => 'a', 'É' => 'e', 'Í' => 'i', 'Ó' => 'o', 'Ú' => 'u', 'ñ' => 'n'])));
        $cab = array_map($norma, explode('|', $filas[0]));
        $pos = fn (string ...$nombres) => collect($nombres)->map(fn ($n) => array_search($norma($n), $cab, true))->first(fn ($i) => $i !== false);
        $col = $registro === 'SALES' ? [
            'doc' => $pos('Nro Doc Identidad'), 'nombre' => $pos('Apellidos Nombres/ Razón Social'), 'tipo' => $pos('Tipo CP/Doc.'), 'serie' => $pos('Serie del CDP'),
            'numero' => $pos('Nro CP o Doc. Nro Inicial (Rango)'), 'fecha' => $pos('Fecha de emisión'), 'base' => [$pos('BI Gravada')], 'igv' => [$pos('IGV / IPM')], 'total' => $pos('Total CP'),
        ] : [
            'doc' => $pos('Nro Doc Identidad'), 'nombre' => $pos('Apellidos Nombres/ Razón Social'), 'tipo' => $pos('Tipo CP/Doc.'), 'serie' => $pos('Serie del CDP'),
            'numero' => $pos('Nro CP o Doc. Nro Inicial (Rango)'), 'fecha' => $pos('Fecha de emisión'),
            'base' => [$pos('BI Gravado DG'), $pos('BI Gravado DGNG'), $pos('BI Gravado DNG')], 'igv' => [$pos('IGV / IPM DG'), $pos('IGV / IPM DGNG'), $pos('IGV / IPM DNG')], 'total' => $pos('Total CP'),
        ];
        foreach (['doc', 'tipo', 'serie', 'numero', 'fecha', 'total'] as $k) {
            if ($col[$k] === null) {
                throw new \RuntimeException('El archivo de SUNAT no tiene la columna esperada «'.$k.'»: puede haber cambiado su formato.');
            }
        }
        $num = fn (?string $v) => is_numeric($v = str_replace(',', '', trim((string) $v))) ? round((float) $v, 2) : 0.0;
        $lineas = [];
        foreach (array_slice($filas, 1) as $n => $linea) {
            $c = array_map('trim', explode('|', $linea));
            $doc = preg_replace('/\D/', '', $c[$col['doc']] ?? '');
            $tipo = $c[$col['tipo']] ?? '';
            $fecha = $c[$col['fecha']] ?? '';
            if (! preg_match('/^\d{2}$/', $tipo) || ! preg_match('#^(\d{2})/(\d{2})/(\d{4})$#', $fecha, $m)) {
                throw new \RuntimeException('Línea '.($n + 2).' del archivo de SUNAT: tipo o fecha no válidos.');
            }
            $lineas[] = [
                'issuer_ruc' => $doc !== '' ? mb_substr($doc, 0, 15) : '00000000',
                'issuer_name' => mb_substr(preg_replace('/[\x00-\x1F<>]/', '', $col['nombre'] !== null ? ($c[$col['nombre']] ?? '') : ''), 0, 255),
                'doc_type_code' => $tipo, 'series' => strtoupper(mb_substr($c[$col['serie']] ?? '', 0, 20)), 'number' => ltrim(mb_substr($c[$col['numero']] ?? '', 0, 20), '0') ?: '0',
                'issue_date' => "{$m[3]}-{$m[2]}-{$m[1]}",
                'base' => round(array_sum(array_map(fn ($i) => $i === null ? 0 : $num($c[$i] ?? null), $col['base'])), 2),
                'igv' => round(array_sum(array_map(fn ($i) => $i === null ? 0 : $num($c[$i] ?? null), $col['igv'])), 2),
                'total' => $num($c[$col['total']] ?? null),
            ];
        }

        return $lineas;
    }

    private static function pedir(object $c)
    {
        return Http::withToken(self::acceso($c))->acceptJson()->timeout(30)->connectTimeout(5)->withOptions(['allow_redirects' => false]);
    }

    /** Token de SUNAT (usuario SOL + aplicación de la API). Se guarda cifrado hasta un minuto antes de vencer. */
    private static function acceso(object $c, bool $nuevo = false): string
    {
        $clave = 'sire-acceso:'.$c->id;
        if (! $nuevo && ($g = Cache::get($clave))) {
            try {
                return Crypt::decryptString($g);
            } catch (\Throwable) {
                Cache::forget($clave);
            }
        }
        $cfg = self::config($c);
        foreach (['client_id' => 'el client_id', 'ruc' => 'el RUC', 'usuario_sol' => 'el usuario SOL'] as $k => $nombre) {
            if (empty($cfg[$k])) {
                throw new \RuntimeException("Falta {$nombre} en la ficha del conector del SIRE.");
            }
        }
        $secreto = Credenciales::secreto($c->id, 'client_secret') ?? throw new \RuntimeException('Falta el secreto del cliente (client_secret) de SUNAT: cárgalo en Integraciones › Credenciales');
        $sol = Credenciales::secreto($c->id, 'clave_sol') ?? throw new \RuntimeException('Falta la clave SOL: cárgala en Integraciones › Credenciales');
        $r = Http::asForm()->acceptJson()->timeout(15)->connectTimeout(5)->withOptions(['allow_redirects' => false])->post(sprintf(self::TOKEN, rawurlencode($cfg['client_id'])), [
            'grant_type' => 'password', 'scope' => 'https://api-sire.sunat.gob.pe', 'client_id' => $cfg['client_id'], 'client_secret' => $secreto,
            'username' => $cfg['ruc'].strtoupper($cfg['usuario_sol']), 'password' => $sol,
        ]);
        $token = $r->json('access_token');
        if (! $r->successful() || ! is_string($token)) {
            throw new \RuntimeException('SUNAT no dio el acceso: '.mb_substr((string) ($r->json('error_description') ?? $r->json('error') ?? 'HTTP '.$r->status()), 0, 150));
        }
        $dura = max(120, (int) ($r->json('expires_in') ?? 3600));
        Cache::put($clave, Crypt::encryptString($token), now()->addSeconds($dura - 60));

        return $token;
    }

    private static function error($r): string
    {
        return mb_substr((string) ($r->json('msg') ?? $r->json('errors.0.msg') ?? $r->json('message') ?? 'HTTP '.$r->status()), 0, 150);
    }

    /** El conector del SIRE de cada empresa (pendiente hasta que se carguen sus datos). Lo usan la migración y la demo. */
    public static function asegurarConectores(): void
    {
        DB::statement(<<<'SQL'
            INSERT INTO integration_connectors (tenant_id, code, name, kind, interface, provider, adapter, environment, owner_module, status, config,
                                                consecutive_failures, errors, latency_ms, created_at, updated_at)
            SELECT t.id, 'SUNAT-SIRE', 'SIRE de SUNAT (propuestas de compras y ventas)', 'TAX', 'SireProvider', 'SUNAT_SIRE', 'SunatSireAdapter', 'PRODUCTION', 'CNT',
                   'PENDING', '{}', 0, '[]', 0, now(), now()
              FROM tenants t
             WHERE NOT EXISTS (SELECT 1 FROM integration_connectors c WHERE c.tenant_id = t.id AND c.adapter = 'SunatSireAdapter')
            SQL);
    }
}
