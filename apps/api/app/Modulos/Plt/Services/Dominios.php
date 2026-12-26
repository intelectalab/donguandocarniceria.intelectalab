<?php

namespace App\Modulos\Plt\Services;

use App\Models\User;
use App\Support\Events;
use App\Support\RuleError;
use App\Support\TenantContext;
use Closure;
use Illuminate\Support\Facades\DB;

/**
 * Dominios de acceso de la empresa (PLT-13, RN-PLT-19). tenant_hostnames es global (sin RLS): el
 * ingreso la consulta antes de saber la empresa. Por eso aquí TODA consulta filtra por la empresa
 * de la sesión, y una empresa solo agrega dominios propios: los de GestionCarnica (*.gestioncarnica.com) los asigna
 * Intelectalab. Un dominio nuevo queda «pendiente de DNS» hasta que su registro TXT pruebe que es
 * de la empresa. Publicarlo en el servidor (Nginx y certificado) lo hace Intelectalab.
 */
final class Dominios
{
    /** Dominio de la plataforma: sus subdominios los asigna Intelectalab y sí identifican a una empresa. */
    public const RAIZ = 'gestioncarnica.com';

    /** Internos o de demostración: nunca identifican a una empresa. aycha.pe se reserva mientras exista. */
    public const INTERNOS = ['aycha.pe', 'localhost', 'test'];

    /** Dominios que solo asigna la plataforma. */
    public const DE_LA_PLATAFORMA = [self::RAIZ, ...self::INTERNOS];

    /** El TXT de verificación va en «_gestioncarnica.<dominio>». */
    public const PREFIJO_TXT = '_gestioncarnica';

    /** Para las pruebas: reemplaza la consulta DNS real. fn (string $host): string[] (los TXT). */
    public static ?Closure $resolverTxt = null;

    public static function deLaEmpresa()
    {
        return DB::table('tenant_hostnames')->where('tenant_id', self::empresa());
    }

    /** Pide un dominio propio: queda pendiente de DNS, con su texto de verificación. */
    public static function agregar(string $hostname, bool $principal, User $quien): object
    {
        $hn = mb_strtolower(trim($hostname));
        if (strlen($hn) > 253 || ! preg_match('/^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$/', $hn)
            || preg_match('/^[\d.]+$/', $hn)) {
            RuleError::fail('RN-PLT-19', 'Escribe un dominio válido, por ejemplo sistema.donguando.com.');
        }
        if (self::esDeLaPlataforma($hn)) {
            RuleError::fail('RN-PLT-19', 'Los dominios de gestioncarnica.com los asigna Intelectalab: aquí solo se agrega un dominio propio.');
        }
        if (DB::table('tenant_hostnames')->where('hostname', $hn)->exists()) {
            // No se dice de quién es: solo que no está disponible.
            RuleError::fail('RN-PLT-19', "{$hn} ya está registrado: cada dominio identifica a un solo cliente.");
        }

        $id = DB::table('tenant_hostnames')->insertGetId([
            'tenant_id' => self::empresa(), 'hostname' => $hn, 'is_primary' => false, 'status' => 'PENDING_DNS',
            'verify_token' => 'gestioncarnica-verify='.bin2hex(random_bytes(10)),
            'created_at' => now(), 'updated_at' => now(),
        ], 'id');
        Events::emit('hostname.requested', 'tenant_hostnames', $id, ['hostname' => $hn, 'primary' => $principal, 'by' => $quien->name]);

        return self::deLaEmpresa()->where('id', $id)->first();
    }

    /**
     * Busca el registro TXT del dominio. Si está, el dominio queda activo y verificado (y principal
     * si se pidió). Si no, sigue pendiente y se dice qué falta.
     */
    public static function verificar(string $id, bool $principal = false): object
    {
        $d = self::deLaEmpresa()->where('id', $id)->first() ?? RuleError::fail('RN-PLT-19', 'Dominio no encontrado.');
        if ($d->status !== 'PENDING_DNS') {
            RuleError::fail('RN-PLT-19', "{$d->hostname} ya está verificado.");
        }
        // Se busca en «_gestioncarnica.<dominio>» (lo que se indica ahora) y, por las solicitudes anteriores, en el mismo dominio.
        $txt = [...self::txt(self::nombreTxt($d->hostname)), ...self::txt($d->hostname)];
        if (! in_array($d->verify_token, $txt, true)) {
            RuleError::fail('RN-PLT-19', "Todavía no se encuentra el registro TXT «{$d->verify_token}» en ".self::nombreTxt($d->hostname).'. '
                .'Los cambios de DNS pueden tardar unas horas en verse.');
        }

        return DB::transaction(function () use ($d, $principal) {
            if ($principal) {
                self::deLaEmpresa()->update(['is_primary' => false, 'updated_at' => now()]);
            }
            self::deLaEmpresa()->where('id', $d->id)->update(['status' => 'ACTIVE', 'verified_at' => now(), 'is_primary' => $principal, 'updated_at' => now()]);
            Events::emit('hostname.verified', 'tenant_hostnames', $d->id, ['hostname' => $d->hostname]);

            return self::deLaEmpresa()->where('id', $d->id)->first();
        });
    }

    public static function hacerPrincipal(string $id): void
    {
        $d = self::deLaEmpresa()->where('id', $id)->first() ?? RuleError::fail('RN-PLT-19', 'Dominio no encontrado.');
        if ($d->status !== 'ACTIVE') {
            RuleError::fail('RN-PLT-19', 'Solo un dominio activo puede ser el principal.');
        }
        DB::transaction(function () use ($d) {
            self::deLaEmpresa()->update(['is_primary' => false, 'updated_at' => now()]);
            self::deLaEmpresa()->where('id', $d->id)->update(['is_primary' => true, 'updated_at' => now()]);
        });
    }

    /** Desactiva un dominio que no es el principal, o retira una solicitud pendiente. */
    public static function desactivar(string $id): void
    {
        $d = self::deLaEmpresa()->where('id', $id)->first() ?? RuleError::fail('RN-PLT-19', 'Dominio no encontrado.');
        if ($d->is_primary) {
            RuleError::fail('RN-PLT-19', 'El dominio principal no se desactiva: primero elige otro como principal.');
        }
        if (self::esDeLaPlataforma($d->hostname)) {
            RuleError::fail('RN-PLT-19', "{$d->hostname} lo asignó Intelectalab: no se desactiva desde aquí.");
        }
        self::deLaEmpresa()->where('id', $d->id)->update(['status' => 'INACTIVE', 'updated_at' => now()]);
    }

    public static function esDeLaPlataforma(string $hostname): bool
    {
        foreach ([...self::DE_LA_PLATAFORMA, ...self::hostsPlataforma()] as $base) {
            if ($hostname === $base || str_ends_with($hostname, ".{$base}")) {
                return true;
            }
        }

        return false;
    }

    /**
     * Indica si un host puede identificar y publicar a una empresa específica:
     *  - Sí: dominios propios verificados (sistema.donguando.com) y subdominios reales de la plataforma
     *    asignados por Intelectalab (donguando.gestioncarnica.com).
     *  - No: los hosts raíz de la plataforma (gestioncarnica.com, www.gestioncarnica.com) ni los internos/demo
     *    (aycha.pe, *.aycha.pe, localhost, test).
     */
    public static function esHostDeEmpresa(string $hostname): bool
    {
        $hn = strtolower(preg_replace('/:\d+$/', '', trim($hostname)));
        if ($hn === '' || preg_match('/^[\d.]+$/', $hn)) {
            return false;
        }
        foreach (self::INTERNOS as $interno) {
            if ($hn === $interno || str_ends_with($hn, ".{$interno}")) {
                return false;
            }
        }
        if (in_array($hn, [self::RAIZ, 'www.'.self::RAIZ, ...self::hostsPlataforma()], true)) {
            return false;
        }

        return true;
    }

    /** Direcciones generales de la plataforma: las de PLATAFORMA_HOSTS y la de APP_URL. */
    public static function hostsPlataforma(): array
    {
        $app = parse_url((string) config('app.url'), PHP_URL_HOST);

        return array_values(array_unique(array_filter([...config('aycha.hosts_plataforma', []), $app ? strtolower($app) : null],
            fn ($h) => $h && ! in_array($h, ['localhost', '127.0.0.1'], true))));
    }

    /** A dónde apunta el CNAME de un dominio propio: la dirección general de la plataforma. */
    public static function destinoCname(): ?string
    {
        return self::hostsPlataforma()[0] ?? null;
    }

    /** Nombre del registro TXT que prueba que el dominio es de la empresa (al lado del CNAME, que no admite otros registros). */
    public static function nombreTxt(string $hostname): string
    {
        return self::PREFIJO_TXT.'.'.$hostname;
    }

    /**
     * Dirección base para los enlaces de una empresa (correos, avisos): su dominio propio principal y activo;
     * si no tiene, la general (APP_URL).
     */
    public static function base(?string $tenantId = null): string
    {
        $tenantId ??= TenantContext::id();
        $host = $tenantId ? DB::table('tenant_hostnames')->where('tenant_id', $tenantId)->where('status', 'ACTIVE')->where('is_primary', true)->value('hostname') : null;
        if ($host && self::esHostDeEmpresa($host)) {
            return 'https://'.$host;
        }

        return rtrim((string) config('app.url'), '/');
    }

    /**
     * La dirección propia de la empresa de la sesión cuando se está en la general (gestioncarnica.com y su empresa tiene
     * carronero.gestioncarnica.com); null si ya está en la suya o no tiene. Solo entre la general y sus subdominios:
     * desde un servidor de pruebas o desde localhost nunca se manda a la persona a producción.
     *
     * @return array{host: string, url: string, lista: bool}|null
     */
    public static function direccionPropia(string $hostActual): ?array
    {
        $actual = strtolower(preg_replace('/:\d+$/', '', trim($hostActual)));
        $id = TenantContext::id();
        if (! $id || $actual === '' || self::esHostDeEmpresa($actual)) {
            return null;
        }
        $suya = fn (?string $h) => $h && self::esHostDeEmpresa($h) && str_ends_with($h, '.'.$actual);
        $host = strtolower((string) parse_url(self::base($id), PHP_URL_HOST));
        if ($suya($host)) {
            return ['host' => $host, 'url' => 'https://'.$host, 'lista' => true];
        }
        $enCamino = DB::table('tenant_hostnames')->where('tenant_id', $id)->where('status', Subdominios::EN_PREPARACION)->value('hostname');

        return $suya($enCamino) ? ['host' => $enCamino, 'url' => 'https://'.$enCamino, 'lista' => false] : null;
    }

    private static function empresa(): string
    {
        return TenantContext::id() ?? RuleError::fail('RN-PLT-19', 'Sin cliente en la sesión.');
    }

    /** Registros TXT del dominio (solo consulta DNS; no se conecta al dominio). */
    private static function txt(string $hostname): array
    {
        if (self::$resolverTxt) {
            return (self::$resolverTxt)($hostname);
        }
        $registros = @dns_get_record($hostname, DNS_TXT) ?: [];

        return array_values(array_filter(array_map(fn ($r) => $r['txt'] ?? null, $registros)));
    }
}
