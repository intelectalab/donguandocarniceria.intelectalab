<?php

namespace App\Modulos\Plt\Services;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * Subdominio de cada empresa nueva (carronero.gestioncarnica.com). Se reserva al crearla y nace «en preparación»
 * (PUBLISHING): mientras tanto la empresa entra por la dirección general. infrastructure/deploy/dominios.sh lo publica
 * con su certificado y, solo cuando ya abre, lo marca activo; así el ingreso nunca manda a una dirección que no carga.
 */
class Subdominios
{
    public const EN_PREPARACION = 'PUBLISHING';

    /** Direcciones que no puede tener una empresa: las usa el servidor o confundirían a la gente. */
    private const RESERVADOS = ['www', 'admin', 'administrador', 'api', 'app', 'apps', 'auth', 'ayuda', 'blog', 'cdn', 'consola', 'correo', 'cpanel',
        'demo', 'dev', 'docs', 'facturacion', 'ftp', 'gestioncarnica', 'imap', 'intelectalab', 'login', 'mail', 'pagos', 'panel', 'pop', 'pop3', 'prueba',
        'pruebas', 'root', 'seguridad', 'sistema', 'smtp', 'soporte', 'staging', 'static', 'status', 'superadmin', 'test', 'webdisk', 'webmail', 'whm',
        'autoconfig', 'autodiscover', 'cpcalendars', 'cpcontacts', 'ns1', 'ns2'];

    private const LARGO = 40;

    /**
     * La dirección libre para una empresa. Sin $pedido sale del nombre comercial («Carroñero» → carronero) y, si está
     * tomada o reservada, lleva un número (carronero-2). Con $pedido es exactamente esa o un error en el campo.
     * Se llama dentro de la transacción del alta: el candado evita que dos altas a la vez elijan la misma.
     */
    public static function reservar($db, string $nombre, ?string $pedido = null): string
    {
        $db->select('SELECT pg_advisory_xact_lock(hashtext(?))', ['plt.subdominios']);
        $libre = fn (string $s) => ! in_array($s, self::RESERVADOS, true)
            && ! $db->table('tenant_hostnames')->where('hostname', self::completo($s))->exists();

        if ($pedido !== null && trim($pedido) !== '') {
            $s = mb_strtolower(trim($pedido));
            if (strlen($s) < 2 || strlen($s) > self::LARGO || ! preg_match('/^[a-z0-9]+(-[a-z0-9]+)*$/', $s)) {
                throw ValidationException::withMessages(['subdomain' => ['Usa solo letras sin tilde, números y guiones, de 2 a '.self::LARGO.' caracteres. Por ejemplo: carnes-del-norte.']]);
            }
            if (! $libre($s)) {
                throw ValidationException::withMessages(['subdomain' => [self::completo($s).' no está disponible. Elige otra.']]);
            }

            return self::completo($s);
        }

        $base = trim(substr(Str::slug($nombre), 0, self::LARGO), '-');
        if (strlen($base) < 2) {
            $base = 'empresa';
        }
        for ($s = $base, $n = 2; ! $libre($s); $n++) {
            $s = rtrim(substr($base, 0, self::LARGO - strlen((string) $n) - 1), '-')."-{$n}";
        }

        return self::completo($s);
    }

    public static function completo(string $subdominio): string
    {
        return $subdominio.'.'.Dominios::RAIZ;
    }

    /** Este servidor atiende gestioncarnica.com: solo ahí se publican los subdominios (no en uno de pruebas). */
    public static function seAtiendenAqui(): bool
    {
        return in_array(Dominios::RAIZ, Dominios::hostsPlataforma(), true);
    }

    /** La dirección ya abre: queda activa, y principal si la empresa no tiene otra. Devuelve si cambió algo. */
    public static function publicado(string $hostname): bool
    {
        return DB::transaction(function () use ($hostname) {
            $d = DB::table('tenant_hostnames')->where('hostname', $hostname)->where('status', self::EN_PREPARACION)->lockForUpdate()->first();
            if (! $d) {
                return false;
            }
            $tieneOtra = DB::table('tenant_hostnames')->where('tenant_id', $d->tenant_id)->where('is_primary', true)->exists();
            DB::table('tenant_hostnames')->where('id', $d->id)->update(['status' => 'ACTIVE', 'is_primary' => ! $tieneOtra, 'verified_at' => now(), 'updated_at' => now()]);

            return true;
        });
    }
}
