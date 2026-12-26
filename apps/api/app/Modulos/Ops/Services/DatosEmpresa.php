<?php

namespace App\Modulos\Ops\Services;

use App\Models\User;
use App\Modulos\Plt\Services\Ruc;
use App\Modulos\Seg\Services\Sesiones;
use App\Modulos\Seg\Services\Usuarios;
use App\Support\Correo;
use App\Support\RuleError;
use App\Support\TenantContext;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * OPS-03 Ficha de la empresa: «Editar datos» de la empresa y, en la tarjeta de su administrador, «Corregir datos»,
 * deshabilitar o habilitar su acceso y «Reenviar acceso». Sirve sobre todo para arreglar lo que se escribió mal al
 * darla de alta. Solo lo hace un administrador de plataforma (permiso tenant.edit; «Reenviar acceso», también Soporte nivel 2
 * con tenant.resend_access) y cada cambio queda en la bitácora
 * de la consola con el antes y el después.
 *
 * tenants es de solo lectura para la aplicación: se cambia con platform_update_tenant() y
 * platform_update_tenant_contact(), que vuelven a revisar el rol en la base. Lo de adentro de la empresa (su razón
 * social y el usuario administrador) se cambia con el contexto de la empresa, así pasa por RLS como cualquier cambio suyo.
 */
final class DatosEmpresa
{
    /** Roles que administran la empresa: los que lista la tarjeta «Administradores de la empresa». */
    private const ROLES_ADMIN = ['GERENTE', 'ADMIN_SISTEMA'];

    private const ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

    public const ESTADOS_USUARIO = ['INVITED' => 'Aún no creó su contraseña', 'ACTIVE' => 'Activo', 'LOCKED' => 'Bloqueado', 'INACTIVE' => 'Deshabilitado'];

    /**
     * Sus administradores para la ficha: todos los usuarios con rol Gerente o Administrador del sistema. Primero el
     * contacto del alta (el único con celular: es el de la empresa), luego los activos y por nombre.
     */
    public static function administradores(object $t): array
    {
        return self::enLaEmpresa($t->id, function () use ($t) {
            $contacto = self::buscarAdmin($t)?->id;
            $roles = DB::table('user_roles')->join('roles', 'roles.id', '=', 'user_roles.role_id')->whereIn('roles.code', self::ROLES_ADMIN)
                ->get(['user_roles.user_id', 'roles.name'])->groupBy('user_id');

            return DB::table('users')->whereIn('id', $roles->keys())->get()
                ->map(fn ($u) => [
                    'id' => $u->id, 'name' => $u->name, 'email' => $u->email, 'roles' => $roles[$u->id]->pluck('name')->unique()->values()->all(),
                    'es_contacto' => $u->id === $contacto, 'phone' => $u->id === $contacto ? $t->contact_phone : null,
                    'status' => $u->status, 'status_name' => self::ESTADOS_USUARIO[$u->status] ?? $u->status, 'last_login' => $u->last_login,
                    'invited_at' => $u->invited_at, 'deactivated_reason' => $u->deactivated_reason,
                ])
                ->sortBy(fn ($a) => [$a['es_contacto'] ? 0 : 1, ['ACTIVE' => 0, 'INVITED' => 1, 'LOCKED' => 2][$a['status']] ?? 3, mb_strtolower($a['name'])])
                ->values()->all();
        });
    }

    /* ------------------------------------------------------------------ «Editar datos» de la empresa */

    public static function editar(string $id, array $d, array $quien): array
    {
        Consola::exigir($quien, 'tenant.edit');
        $t = self::empresa($id);
        $nuevo = [
            'name' => mb_strtoupper(trim($d['name'])), 'short' => trim($d['short']), 'ruc' => trim($d['ruc']),
            'business_type' => $d['business_type'] ?? $t->business_type,
            'address' => self::texto($d['address'] ?? null), 'phone' => self::texto($d['phone'] ?? null),
            'email' => ($e = self::texto($d['email'] ?? null)) ? mb_strtolower($e) : null, 'website' => self::web($d['website'] ?? null),
        ];
        if ($problema = Ruc::problema($nuevo['ruc'])) {
            RuleError::fail('RN-ONB-01', $problema);
        }
        if ($nuevo['ruc'] !== $t->ruc && DB::selectOne('SELECT platform_ruc_in_use_by_other(?, ?) AS si', [$nuevo['ruc'], $id])->si) {
            RuleError::fail('RN-ONB-02', 'Ese RUC ya es de otra empresa de la plataforma.');
        }
        if ($nuevo['address'] !== null) {
            $t->address = self::direccion($t);   // el «antes» es la dirección que se veía en la ficha
        }
        $antes = array_intersect_key((array) $t, $nuevo);
        $cambios = array_keys(array_filter($nuevo, fn ($v, $k) => ($antes[$k] ?? null) !== $v, ARRAY_FILTER_USE_BOTH));
        if (! $cambios) {
            RuleError::fail('RN-OPS-03', 'No cambiaste ningún dato.');
        }

        $razon = null;
        try {
            DB::transaction(function () use ($id, $t, $nuevo, $quien, &$razon) {
                DB::select('SELECT platform_update_tenant(?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [$id, $nuevo['name'], $nuevo['short'], $nuevo['ruc'],
                    $nuevo['business_type'], $nuevo['address'], $nuevo['phone'], $nuevo['email'], $nuevo['website'], $quien['id']]);
                // Su razón social con el RUC del alta sigue a la corrección (si la empresa ya la cambió en «Mi empresa», no se toca).
                $razon = self::enLaEmpresa($id, function () use ($t, $nuevo) {
                    $c = $t->ruc ? DB::table('companies')->where('ruc', $t->ruc)->first() : null;
                    if (! $c) {
                        return null;
                    }
                    $cambiaRuc = $nuevo['ruc'] !== $t->ruc;
                    // Con comprobantes emitidos, el RUC de su razón social no se toca: esos comprobantes ya están ante SUNAT con él.
                    $facturo = $cambiaRuc && DB::table('sales_documents')->where('company_id', $c->id)->exists();
                    if ($cambiaRuc && ! $facturo && DB::table('companies')->where('ruc', $nuevo['ruc'])->exists()) {
                        RuleError::fail('RN-ONB-02', 'La empresa ya tiene otra razón social con ese RUC.');
                    }
                    DB::table('companies')->where('id', $c->id)->update(['legal_name' => $nuevo['name'], 'trade_name' => $nuevo['short'],
                        'ruc' => $facturo ? $c->ruc : $nuevo['ruc'], 'fiscal_address' => $nuevo['address'] ?? $c->fiscal_address, 'updated_at' => now()]);

                    return ['id' => $c->id, 'ruc_sin_cambiar' => $facturo];
                });
            });
        } catch (QueryException $e) {
            if (in_array($e->getCode(), ['23505', '42501'], true)) {
                RuleError::fail($e->getCode() === '23505' ? 'RN-ONB-02' : 'RN-OPS-10', $e->getCode() === '23505'
                    ? 'Ese RUC ya es de otra empresa de la plataforma.' : 'Solo un administrador de plataforma corrige los datos de una empresa.');
            }
            throw $e;
        }

        Consola::bitacora('TENANT_EDITED', $quien, ['tenant' => $id, 'entity' => 'tenants', 'entity_id' => $id,
            'reason' => 'Corrigió: '.implode(', ', array_map(fn ($c) => self::CAMPOS[$c], $cambios)),
            'detail' => ['antes' => array_intersect_key($antes, array_flip($cambios)), 'despues' => array_intersect_key($nuevo, array_flip($cambios)),
                'razon_social_actualizada' => (bool) $razon, 'ruc_de_la_razon_social_sin_cambiar' => (bool) ($razon['ruc_sin_cambiar'] ?? false)]]);

        return ['cambios' => $cambios, 'razon_social_actualizada' => (bool) $razon, 'ruc_sin_cambiar' => (bool) ($razon['ruc_sin_cambiar'] ?? false)];
    }

    /** Su dirección: la que corrigió la consola o, si no hay, el domicilio fiscal de su razón social con el RUC del alta. */
    public static function direccion(object $t): ?string
    {
        if ($t->address !== null || ! $t->ruc) {
            return $t->address;
        }

        return self::enLaEmpresa($t->id, fn () => self::texto(DB::table('companies')->where('ruc', $t->ruc)->value('fiscal_address')));
    }

    /** ¿Su razón social del alta ya emitió comprobantes? Entonces «Editar datos» no le cambia el RUC (se avisa en la pantalla). */
    public static function yaFacturo(object $t): bool
    {
        return $t->ruc && self::enLaEmpresa($t->id, fn () => DB::table('sales_documents')
            ->whereIn('company_id', DB::table('companies')->where('ruc', $t->ruc)->select('id'))->exists());
    }

    /* ------------------------------------------------------------------ su administrador */

    /**
     * «Corregir datos» de uno de sus administradores: nombre y correo (y el celular, si es el contacto del alta). Al
     * cambiar el correo, el código que se le mandó deja de servir.
     */
    public static function corregirAdmin(string $id, string $usuario, array $d, array $quien): array
    {
        Consola::exigir($quien, 'tenant.edit');
        $t = self::empresa($id);
        $nombre = trim($d['name']);
        $email = mb_strtolower(trim($d['email']));
        $celular = self::texto($d['phone'] ?? null);

        $r = DB::transaction(fn () => self::enLaEmpresa($id, function () use ($t, $usuario, $nombre, $email, $celular) {
            $u = self::admin($usuario);
            $contacto = self::buscarAdmin($t)?->id === $u->id;
            if (DB::table('users')->whereRaw('lower(email) = ?', [$email])->where('id', '<>', $u->id)->exists()) {
                RuleError::fail('RN-SEG-01', 'Ese correo ya lo usa otro usuario de la empresa.');
            }
            $antes = ['name' => $u->name, 'email' => $u->email] + ($contacto ? ['phone' => $t->contact_phone] : []);
            $despues = ['name' => $nombre, 'email' => $email] + ($contacto ? ['phone' => $celular] : []);
            if ($antes === $despues) {
                RuleError::fail('RN-OPS-03', 'No cambiaste ningún dato.');
            }
            DB::table('users')->where('id', $u->id)->update(['name' => $nombre, 'email' => $email, 'updated_at' => now()]);
            $anulados = 0;
            if ($email !== mb_strtolower($u->email)) {
                // El código pudo llegar a un correo equivocado: se anula y se manda otro con «Reenviar acceso».
                $anulados = DB::table('password_reset_tokens')->where('user_id', $u->id)->whereNull('used_at')->whereNull('voided_at')
                    ->update(['voided_at' => 'CORREO CORREGIDO', 'updated_at' => now()]);
            }

            return ['user' => $u->id, 'antes' => $antes, 'despues' => $despues, 'anulados' => $anulados, 'status' => $u->status, 'contacto' => $contacto];
        }));
        if ($r['contacto']) {
            // El contacto del alta sigue al administrador corregido.
            DB::select('SELECT platform_update_tenant_contact(?, ?, ?, ?, ?)', [$id, $nombre, $email, $celular, $quien['id']]);
        }

        $cambios = array_keys(array_diff_assoc(array_map('strval', $r['despues']), array_map('strval', $r['antes'])));
        Consola::bitacora('TENANT_ADMIN_EDITED', $quien, ['tenant' => $id, 'entity' => 'users', 'entity_id' => $r['user'],
            'reason' => "Corrigió de {$r['antes']['name']}: ".implode(', ', array_map(fn ($c) => self::CAMPOS_ADMIN[$c], $cambios)),
            'detail' => ['antes' => array_intersect_key($r['antes'], array_flip($cambios)), 'despues' => array_intersect_key($r['despues'], array_flip($cambios)),
                'codigos_anulados' => $r['anulados']]]);

        return ['cambios' => $cambios, 'codigos_anulados' => $r['anulados'], 'pide_reenviar' => $r['anulados'] > 0 || $r['status'] === 'INVITED' && in_array('email', $cambios, true)];
    }

    /** Deshabilita (con motivo) o vuelve a habilitar el acceso de uno de sus administradores. Deshabilitado: no entra y se cierran sus sesiones. */
    public static function accesoAdmin(string $id, string $usuario, bool $habilitar, ?string $motivo, array $quien): array
    {
        Consola::exigir($quien, 'tenant.edit');
        $t = self::empresa($id);

        $r = DB::transaction(fn () => self::enLaEmpresa($id, function () use ($usuario, $habilitar, $motivo) {
            $u = self::admin($usuario);
            if ($habilitar) {
                if ($u->status !== 'INACTIVE') {
                    RuleError::fail('RN-SEG-17', 'El acceso del administrador no está deshabilitado.');
                }
                // Vuelve como invitado, con contraseña nueva: entra con el código que le llega con «Reenviar acceso».
                DB::table('users')->where('id', $u->id)->update(['status' => 'INVITED', 'deactivated_at' => null, 'deactivated_reason' => null,
                    'failed_logins' => 0, 'password' => Hash::make(Str::random(40)), 'must_change_password' => true, 'invited_at' => now(), 'updated_at' => now()]);

                return ['user' => $u->id, 'name' => $u->name, 'antes' => $u->status, 'despues' => 'INVITED', 'sesiones' => 0];
            }
            if ($u->status === 'INACTIVE') {
                RuleError::fail('RN-SEG-17', 'El acceso del administrador ya está deshabilitado.');
            }
            DB::table('users')->where('id', $u->id)->update(['status' => 'INACTIVE', 'deactivated_at' => now(),
                'deactivated_reason' => mb_substr('Consola: '.trim((string) $motivo), 0, 255), 'locked_until' => null, 'updated_at' => now()]);
            DB::table('password_reset_tokens')->where('user_id', $u->id)->whereNull('used_at')->whereNull('voided_at')
                ->update(['voided_at' => 'ACCESO DESHABILITADO', 'updated_at' => now()]);
            $n = Sesiones::cerrando('REVOKED', 'Acceso deshabilitado desde la consola', fn () => User::findOrFail($u->id)->tokens()->delete());

            return ['user' => $u->id, 'name' => $u->name, 'antes' => $u->status, 'despues' => 'INACTIVE', 'sesiones' => $n];
        }));

        Consola::bitacora($habilitar ? 'TENANT_ADMIN_ENABLED' : 'TENANT_ADMIN_DISABLED', $quien, ['tenant' => $id, 'entity' => 'users', 'entity_id' => $r['user'],
            'reason' => $habilitar ? "Habilitó el acceso de {$r['name']}" : "{$r['name']}: ".trim((string) $motivo),
            'detail' => ['antes' => ['status' => $r['antes']], 'despues' => ['status' => $r['despues']], 'sesiones_cerradas' => $r['sesiones']]]);

        return ['status' => $r['despues'], 'sesiones_cerradas' => $r['sesiones']];
    }

    /** «Reenviar acceso»: un código nuevo para crear su contraseña (el anterior deja de servir). Solo si aún no la creó. */
    public static function reenviarAcceso(string $id, string $usuario, array $quien): array
    {
        Consola::exigir($quien, 'tenant.resend_access');
        $t = self::empresa($id);
        $codigo = self::codigo();

        $u = DB::transaction(fn () => self::enLaEmpresa($id, function () use ($usuario, $codigo) {
            $u = self::admin($usuario);
            if ($u->status !== 'INVITED') {
                RuleError::fail('RN-SEG-01', $u->status === 'INACTIVE'
                    ? 'Su acceso está deshabilitado: habilítalo primero.'
                    : 'Ya creó su contraseña. Si la olvidó, la recupera en el ingreso con «¿Olvidaste tu contraseña?».');
            }
            DB::table('password_reset_tokens')->where('user_id', $u->id)->whereNull('used_at')->whereNull('voided_at')
                ->update(['voided_at' => 'REEMPLAZADO', 'updated_at' => now()]);
            DB::table('password_reset_tokens')->insert([
                'user_id' => $u->id, 'token_hash' => Hash::make($codigo), 'kind' => 'INVITE',
                'expires_at' => now()->addHours(Usuarios::INVITACION_HORAS), 'requested_at' => now(), 'requested_ip' => request()?->ip(), 'created_at' => now(),
            ]);
            DB::table('users')->where('id', $u->id)->update(['invited_at' => now(), 'updated_at' => now()]);

            return $u;
        }));

        $horas = Usuarios::INVITACION_HORAS;
        Correo::enviar($u->email, 'Tu acceso a GestionCarnica', [
            'titulo' => 'Tu acceso a GestionCarnica',
            'saludo' => "Hola {$u->name}:",
            'parrafos' => ["Te reenviamos el acceso a la cuenta de {$t->short} en GestionCarnica. Para entrar, crea tu contraseña con este código:"],
            'codigo' => $codigo,
            'vence' => "Vence en {$horas} horas. Los códigos anteriores ya no sirven.",
            'pasos' => ['Pulsa «Crear mi contraseña» (o, en el ingreso, entra a «¿Olvidaste tu contraseña?» y elige «Ya tengo un código»).', "Escribe tu correo {$u->email}, este código y tu nueva contraseña."],
            'boton' => ['texto' => 'Crear mi contraseña', 'ruta' => '/reset-password'],
            'nota' => 'Si no esperabas este correo, ignóralo.',
        ]);
        Consola::bitacora('TENANT_ADMIN_INVITED', $quien, ['tenant' => $id, 'entity' => 'users', 'entity_id' => $u->id,
            'reason' => "Reenvió el acceso a {$u->email}", 'detail' => ['email' => $u->email]]);

        return ['email' => $u->email, 'horas' => $horas];
    }

    /* ------------------------------------------------------------------ internos */

    private const CAMPOS = ['name' => 'razón social', 'short' => 'nombre comercial', 'ruc' => 'RUC', 'business_type' => 'rubro', 'address' => 'dirección',
        'phone' => 'teléfono', 'email' => 'correo', 'website' => 'sitio web'];

    private const CAMPOS_ADMIN = ['name' => 'nombre', 'email' => 'correo', 'phone' => 'celular'];

    private static function empresa(string $id): object
    {
        return DB::table('tenants')->where('id', $id)->first() ?? abort(response()->json(['message' => 'No encontrado.', 'code' => 'NOT_FOUND'], 404));
    }

    /** Uno de sus administradores (Gerente o Administrador del sistema); otro usuario de la empresa no se toca desde la consola. */
    private static function admin(string $usuario): object
    {
        $u = DB::table('users')->where('id', $usuario)->whereIn('id', DB::table('user_roles')->join('roles', 'roles.id', '=', 'user_roles.role_id')
            ->whereIn('roles.code', self::ROLES_ADMIN)->select('user_roles.user_id'))->first();

        return $u ?? abort(response()->json(['message' => 'No es un administrador de esta empresa.', 'code' => 'NOT_FOUND'], 404));
    }

    /**
     * El contacto del alta: el administrador con el correo de contacto de la empresa. Las empresas traspasadas o sin
     * contacto no tienen uno (no se adivina). Se llama dentro del contexto de la empresa.
     */
    private static function buscarAdmin(object $t): ?object
    {
        if (! $t->contact_email) {
            return null;
        }

        return DB::table('users')->whereRaw('lower(email) = ?', [mb_strtolower($t->contact_email)])
            ->whereIn('id', DB::table('user_roles')->join('roles', 'roles.id', '=', 'user_roles.role_id')->whereIn('roles.code', self::ROLES_ADMIN)->select('user_roles.user_id'))
            ->first();
    }

    /** Corre $fn con el contexto de la empresa (RLS) y deja la consola sin empresa al terminar. */
    private static function enLaEmpresa(string $id, \Closure $fn): mixed
    {
        TenantContext::set(TenantContext::find($id));
        try {
            return $fn();
        } finally {
            TenantContext::platform();
        }
    }

    private static function texto(?string $v): ?string
    {
        $v = trim((string) $v);

        return $v === '' ? null : $v;
    }

    /** Sitio web: se acepta sin «https://» y se guarda con él. */
    private static function web(?string $v): ?string
    {
        $v = self::texto($v);
        if ($v === null) {
            return null;
        }
        $url = preg_match('~^https?://~i', $v) ? $v : "https://{$v}";
        if (! filter_var($url, FILTER_VALIDATE_URL) || ! preg_match('~^https?://[^/\s]+\.[a-z]{2,}~i', $url)) {
            RuleError::fail('RN-OPS-03', 'El sitio web no es válido (por ejemplo, www.miempresa.com).');
        }

        return $url;
    }

    private static function codigo(): string
    {
        $c = '';
        for ($i = 0; $i < 6; $i++) {
            $c .= self::ALFABETO[random_int(0, strlen(self::ALFABETO) - 1)];
        }

        return $c;
    }
}
