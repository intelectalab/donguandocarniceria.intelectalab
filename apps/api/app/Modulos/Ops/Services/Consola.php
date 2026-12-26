<?php

namespace App\Modulos\Ops\Services;

use App\Support\RuleError;
use Illuminate\Support\Facades\DB;

/**
 * Piezas comunes de la consola de Intelectalab: parámetros de plataforma, roles y lo que puede hacer cada uno
 * (RN-OPS-10), y la bitácora de la consola (RN-OPS-05 y RN-OPS-11). El usuario de la consola es una fila de
 * platform_users (array), nunca un usuario de empresa.
 */
final class Consola
{
    public const ROLES = [
        'PLATFORM_ADMIN' => 'Administrador de plataforma',
        'BILLING' => 'Cobranza',
        'SUPPORT_L1' => 'Soporte nivel 1',
        'SUPPORT_L2' => 'Soporte nivel 2',
        'ENGINEER' => 'Ingeniería',
        'READ_ONLY' => 'Solo consulta',
    ];

    public const ESTADOS = ['INVITED' => 'Invitado', 'ACTIVE' => 'Activo', 'LOCKED' => 'Bloqueado', 'DISABLED' => 'De baja'];

    /** RN-OPS-10: lo que hace cada rol. «*» es todo. */
    private const PUEDE = [
        'PLATFORM_ADMIN' => ['*'],
        'BILLING' => ['tenant.status', 'plans.manage', 'metrics.freeze', 'billing.manage', 'health.recompute'],
        'SUPPORT_L1' => ['ticket.manage', 'access.request_ro'],
        'SUPPORT_L2' => ['ticket.manage', 'complaint.manage', 'access.request_ro', 'access.request_rw', 'tenant.resend_access', 'reprocess', 'health.recompute', 'help.manage'],
        'ENGINEER' => ['health.record', 'incident.manage', 'access.request_ro', 'access.request_rw', 'announce.manage', 'ticket.manage', 'health.recompute',
            'backup.manage', 'maintenance.manage', 'help.manage'],
        'READ_ONLY' => [],
    ];

    private const ACCION = ['users.manage' => 'administrar usuarios de plataforma', 'params.manage' => 'cambiar parámetros de plataforma',
        'tenant.status' => 'cambiar el estado de una suscripción ni suspender o reactivar empresas', 'tenant.create' => 'dar de alta empresas',
        'tenant.edit' => 'corregir los datos de una empresa ni de su administrador',
        'tenant.resend_access' => 'reenviar el acceso al administrador de una empresa',
        'plans.manage' => 'administrar planes, pruebas ni descuentos', 'catalogs.import' => 'importar catálogos globales', 'ticket.manage' => 'responder ni asignar tickets de soporte',
        'access.request_ro' => 'pedir accesos de soporte de solo lectura', 'access.request_rw' => 'pedir accesos de soporte de lectura y escritura',
        'health.record' => 'registrar lecturas de salud', 'incident.manage' => 'gestionar incidentes', 'announce.manage' => 'gestionar anuncios',
        'billing.manage' => 'facturar, cobrar ni gestionar la mora', 'metrics.freeze' => 'congelar métricas del negocio',
        'health.recompute' => 'recalcular la salud de las empresas', 'blog.manage' => 'escribir ni publicar artículos del blog',
        'backup.manage' => 'hacer ni probar respaldos de la plataforma', 'backup.download' => 'descargar respaldos de la plataforma',
        'maintenance.manage' => 'limpiar la caché ni manejar los trabajos de la cola', 'help.manage' => 'editar el contenido del manual',
        'legal.manage' => 'preparar ni publicar los términos del servicio y la política de privacidad',
        'complaint.manage' => 'ver ni responder el Libro de Reclamaciones'];

    /** Qué hace cada rol, en palabras (para la tarjeta de Usuarios de plataforma). Las frases de ACCION son de los avisos «No puedes…», por eso «ni» pasa a «y». */
    public static function capacidades(): array
    {
        return collect(self::ROLES)->map(fn ($nombre, $rol) => ['code' => $rol, 'name' => $nombre, 'puede' => in_array('*', self::PUEDE[$rol] ?? [], true)
            ? ['Todo: usuarios, parámetros, empresas, planes, cobranza, soporte, salud, incidentes, anuncios, blog, documentos legales, Libro de Reclamaciones, respaldos, mantenimiento y manual']
            : array_values(array_map(fn ($a) => str_replace(' ni ', ' y ', self::ACCION[$a]), array_filter(self::PUEDE[$rol] ?? [], fn ($a) => isset(self::ACCION[$a]))))])->values()->all();
    }

    /** Todas las acciones con permiso (las que ve la pantalla para mostrar u ocultar botones). */
    public static function acciones(): array
    {
        return array_keys(self::ACCION);
    }

    /** Dominios de correo permitidos para las cuentas de la consola (parámetro de plataforma; vacío = cualquiera). */
    public static function dominios(): array
    {
        return array_values(array_filter((array) self::param('ops_platform_email_domains', ['intelectalab.com'])));
    }

    public static function param(string $key, mixed $porDefecto = null): mixed
    {
        $v = DB::table('platform_parameters')->where('key', $key)->value('value');

        return $v === null ? $porDefecto : json_decode($v, true);
    }

    public static function puede(array $usuario, string $accion): bool
    {
        return ($usuario['status'] ?? null) === 'ACTIVE'
            && collect(self::PUEDE[$usuario['role']] ?? [])->contains(fn ($c) => $c === '*' || $c === $accion);
    }

    public static function exigir(array $usuario, string $accion): void
    {
        if (! self::puede($usuario, $accion)) {
            $quienes = collect(self::PUEDE)->filter(fn ($caps) => in_array('*', $caps, true) || in_array($accion, $caps, true))
                ->keys()->map(fn ($r) => self::ROLES[$r])->join(', ');
            RuleError::fail('RN-OPS-10', 'Tu rol ('.self::ROLES[$usuario['role']].') no puede '.(self::ACCION[$accion] ?? $accion).". Pueden: {$quienes}.");
        }
    }

    /** Toda acción de la consola queda aquí (solo inserción). $usuario null = el sistema o un intento sin cuenta. */
    public static function bitacora(string $accion, ?array $usuario, array $datos = []): void
    {
        DB::table('platform_audit_log')->insert([
            'platform_user_id' => $usuario['id'] ?? null,
            'actor_name' => $usuario['full_name'] ?? ($datos['actor'] ?? 'Sistema'),
            'action' => $accion,
            'target_tenant_id' => $datos['tenant'] ?? null,
            'entity' => $datos['entity'] ?? null,
            'entity_id' => $datos['entity_id'] ?? null,
            'reason' => isset($datos['reason']) ? mb_substr($datos['reason'], 0, 300) : null,
            'ip' => mb_substr((string) request()?->ip(), 0, 45) ?: null,
            'detail' => json_encode($datos['detail'] ?? (object) [], JSON_UNESCAPED_UNICODE),
            'occurred_at' => now(),
        ]);
    }

    /** RN-OPS-16: ¿la IP está en la lista? Acepta IP exacta o red CIDR (IPv4). Lista vacía = todas. */
    public static function ipPermitida(?string $ip, array $lista): bool
    {
        if (! $lista) {
            return true;
        }
        $n = $ip ? ip2long($ip) : false;
        if ($n === false) {
            return false;
        }
        foreach ($lista as $red) {
            [$base, $bits] = array_pad(explode('/', (string) $red), 2, '32');
            $b = ip2long($base);
            $bits = max(0, min(32, (int) $bits));
            $mascara = $bits === 0 ? 0 : (~0 << (32 - $bits)) & 0xFFFFFFFF;
            if ($b !== false && ($n & $mascara) === ($b & $mascara)) {
                return true;
            }
        }

        return false;
    }
}
