<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Modulos\Ops\Services\Accesos;
use App\Modulos\Plt\Services\Dominios;
use App\Modulos\Seg\Services\Bitacora;
use App\Modulos\Seg\Services\SegundoFactor;
use App\Modulos\Seg\Services\Sesiones;
use App\Support\Events;
use App\Support\Params;
use App\Support\PasswordPolicy;
use App\Support\TenantContext;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

/**
 * Ingreso con correo y contraseña. La empresa sale del correo (modo general) o del dominio
 * (modo por dominio): TenantContext::forEmail recorre las empresas donde existe ese correo.
 * Bloqueo tras seg_max_failed_logins intentos durante seg_lockout_minutes (RN-SEG-04); el aviso de
 * bloqueo solo se muestra con la contraseña correcta (RN-SEG-19). Cada intento queda en la bitácora
 * de accesos; la sesión es el token, con su IP y dispositivo, su vencimiento y el máximo por usuario.
 * Segundo factor (SEG-02, SEG-03): con él activo, la contraseña correcta no entrega la sesión sino un «desafío» para
 * escribir el código (o activarlo, si es obligatorio para su rol). Ver Seg\Services\SegundoFactor.
 * Pendiente: el ingreso de la app móvil con dispositivo aprobado.
 */
class AuthController extends Controller
{
    private const CREDENCIALES = 'El correo o la contraseña no son correctos.';

    public function login(Request $request)
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
            'remember' => ['sometimes', 'boolean'],
            'cliente' => ['sometimes', 'nullable', 'string', 'in:web,android,ios'],
        ]);

        // Si ninguna empresa lo deja entrar, se responde el motivo más útil (bloqueo, inactivo) o el genérico.
        $motivo = self::CREDENCIALES;
        $user = TenantContext::forEmail($data['email'], function () use ($data, &$motivo) {
            $user = User::whereRaw('lower(email) = ?', [strtolower(trim($data['email']))])->first();
            if (! $user) {
                return null;
            }
            // El bloqueo por intentos se levanta solo al vencer el plazo (RN-SEG-04).
            if ($user->status === 'LOCKED' && $user->locked_until && $user->locked_until->isPast()) {
                $user->forceFill(['status' => 'ACTIVE', 'locked_until' => null, 'failed_logins' => 0, 'lock_reason' => null])->save();
            }
            // OPS-06: el usuario técnico del soporte no ingresa con contraseña, solo desde la consola con un acceso aprobado.
            if ($user->user_type === Accesos::TIPO_USUARIO) {
                return null;
            }
            $correcta = Hash::check($data['password'], $user->password);
            if ($user->status === 'LOCKED' || ($user->locked_until && $user->locked_until->isFuture())) {
                // RN-SEG-19: el bloqueo solo se dice a quien sabe la contraseña; a los demás, el mensaje genérico,
                // para no revelar que el correo existe. Bloqueada, ni la contraseña correcta entra (RN-SEG-04).
                if ($correcta) {
                    $motivo = $user->locked_until
                        ? 'Tu cuenta está bloqueada por intentos fallidos hasta las '.$user->locked_until->format('H:i').'.'
                        : 'Tu cuenta está bloqueada. Pide el desbloqueo al administrador.';
                }
                Bitacora::registrar('LOGIN_BLOCKED', ['user' => $user, 'email' => $data['email'], 'details' => ['password_ok' => $correcta]], denegado: true);

                return null;
            }
            if (! $correcta) {
                self::registrarFallo($user);

                return null;
            }
            if ($user->status !== 'ACTIVE') {
                $motivo = $user->status === 'INVITED'
                    ? 'Tu usuario aún no tiene contraseña: entra a «¿Olvidaste tu contraseña?», elige «Ya tengo un código» y usa el de tu invitación.'
                    : 'Tu usuario no está activo. Pide al administrador que lo revise.';
                Bitacora::registrar('LOGIN_FAILED', ['user' => $user, 'email' => $data['email'], 'details' => ['reason' => $user->status]], denegado: true);

                return null;
            }

            return $user;
        });

        if (! $user) {
            throw ValidationException::withMessages(['email' => [$motivo]]);
        }

        // Si ingresa desde el dominio general de la plataforma y su empresa tiene subdominio o dominio propio
        // activo y principal (p. ej. donguando.gestioncarnica.com), redirigirlo ahí: las cuentas no operan en
        // el dominio comercial principal (y solo se revela tras validar la contraseña, RN-SEG-19).
        $hostActual = strtolower(preg_replace('/:\d+$/', '', trim((string) ($request->header('X-Tenant-Host') ?: $request->getHost()))));
        $baseEmpresa = Dominios::base(TenantContext::id());
        $hostEmpresa = strtolower((string) parse_url($baseEmpresa, PHP_URL_HOST));
        // Solo entre el dominio general y sus propios subdominios (gestioncarnica.com → donguando.gestioncarnica.com):
        // desde un servidor de pruebas o desde localhost nunca se manda a la persona a producción.
        $mismoDominio = $hostEmpresa !== '' && str_ends_with($hostEmpresa, '.'.$hostActual);
        if (! Dominios::esHostDeEmpresa($hostActual) && $mismoDominio && Dominios::esHostDeEmpresa($hostEmpresa)) {
            $user->forceFill(['failed_logins' => 0, 'locked_until' => null])->save();

            return response()->json([
                'redirect' => rtrim($baseEmpresa, '/').'/login?email='.rawurlencode($user->email),
                'empresa' => TenantContext::tenant()['short'] ?? null,
            ]);
        }

        $user->forceFill(['failed_logins' => 0, 'locked_until' => null])->save();
        // RN-SEG-02: una contraseña guardada con otro algoritmo (bcrypt) o con otro costo se vuelve a
        // guardar con Argon2id. Es la misma contraseña: no cuenta como cambio ni entra al historial.
        if (Hash::needsRehash($user->password)) {
            $user->forceFill(['password' => Hash::make($data['password'])])->saveQuietly();
        }
        TenantContext::setUser($user->id);
        $recordar = (bool) ($data['remember'] ?? false);

        // SEG-02: con el segundo factor activo, primero el código. SEG-03: si su rol lo exige (y la empresa lo hace
        // obligatorio), primero activarlo. En los dos casos todavía no hay sesión.
        if (SegundoFactor::tiene($user)) {
            return response()->json(['mfa' => 'VERIFY', 'desafio' => SegundoFactor::desafio($user, 'VERIFY', $recordar), 'vence_en_minutos' => SegundoFactor::MINUTOS_DESAFIO]);
        }
        if (SegundoFactor::exigido($user)) {
            return response()->json(['mfa' => 'ENROLL', 'desafio' => SegundoFactor::desafio($user, 'ENROLL', $recordar), 'vence_en_minutos' => SegundoFactor::MINUTOS_DESAFIO]);
        }

        return response()->json($this->emitir($user, $request, $recordar));
    }

    /** SEG-02: el código de la app (o uno de recuperación) del desafío; si es correcto, la sesión. */
    public function verificarSegundoFactor(Request $request)
    {
        $d = $request->validate(['desafio' => ['required', 'string', 'size:64'], 'codigo' => ['required', 'string', 'max:20']]);
        [$user, $desafio, $como] = SegundoFactor::verificarDesafio($d['desafio'], $d['codigo'], fn (User $u) => self::registrarFallo($u));
        TenantContext::setUser($user->id);

        return response()->json($this->emitir($user, $request, (bool) $desafio['recordar'], ['mfa' => $como]));
    }

    /** SEG-03 en el ingreso (obligatorio para su rol): el secreto y el enlace para el QR. */
    public function prepararSegundoFactor(Request $request)
    {
        $d = $request->validate(['desafio' => ['required', 'string', 'size:64']]);
        [$user] = SegundoFactor::abrir($d['desafio'], 'ENROLL');

        return response()->json(SegundoFactor::preparar($user));
    }

    /** SEG-03 en el ingreso: con el primer código queda activo, entrega los códigos de recuperación y la sesión. */
    public function activarSegundoFactor(Request $request)
    {
        $d = $request->validate(['desafio' => ['required', 'string', 'size:64'], 'codigo' => ['required', 'string', 'max:20']]);
        [$user, $desafio] = SegundoFactor::abrir($d['desafio'], 'ENROLL');
        TenantContext::setUser($user->id);
        $r = SegundoFactor::activar($user, $d['codigo']);
        SegundoFactor::cerrarDesafio($d['desafio']);

        return response()->json($this->emitir($user->fresh(), $request, (bool) $desafio['recordar'], ['mfa' => 'ENROLLED']) + ['codigos' => $r['codigos']]);
    }

    /**
     * El cliente que abre la sesión: «android» o «ios» si entra desde la app instalada (lo avisa la web al
     * ingresar y en el segundo factor); cualquier otro valor, «web». Los pasos del segundo factor validan
     * su propio cuerpo, por eso se lee aquí y no en cada validate.
     */
    private static function cliente(Request $request): string
    {
        $c = $request->input('cliente');

        return is_string($c) && in_array($c, Sesiones::MOVILES, true) ? $c : 'web';
    }

    /** La sesión: el token con su vencimiento, IP y dispositivo, y el máximo de sesiones por persona. */
    private function emitir(User $user, Request $request, bool $recordar, array $detalle = []): array
    {
        $user->forceFill(['last_login' => now()])->save();
        // RN-SEG-09: la sesión web dura como máximo seg_session_max_hours, también con «Recordarme»
        // (que solo guarda la sesión en el navegador al cerrarlo). La app instalada en el celular avisa
        // «android» o «ios» y su sesión sigue la regla de la app móvil (seg_mobile_session_days sin uso).
        $cliente = self::cliente($request);
        $token = $user->createToken($cliente, ['*'], Sesiones::vence($cliente));
        // IP y dispositivo de la sesión, para SEG-07, SEG-09 y SEG-15.
        $token->accessToken->forceFill(['ip' => mb_substr((string) $request->ip(), 0, 40), 'device' => Bitacora::dispositivo((string) $request->userAgent())]
            + (isset($detalle['device_id']) ? ['device_id' => $detalle['device_id']] : []))->save();
        Bitacora::registrar('LOGIN_OK', ['user' => $user, 'details' => ['remember' => $recordar] + $detalle]);
        // RN-SEG-10: con más sesiones que el máximo se cierran las de uso más antiguo.
        Sesiones::limitar($user, $token->accessToken->id);

        return [
            'token' => $token->plainTextToken,
            'expires_at' => $token->accessToken->expires_at,
            'must_change_password' => PasswordPolicy::debeCambiar($user),
        ];
    }

    public function logout(Request $request)
    {
        $request->validate(['terminar_acceso' => ['sometimes', 'boolean']]);
        Bitacora::registrar('LOGOUT', ['user' => $request->user()]);
        Sesiones::cerrando('REVOKED', 'Cierre de sesión', fn () => $request->user()->currentAccessToken()?->delete());
        // OPS-06: el soporte, al salir, también puede terminar su acceso (si no, sigue vigente para volver a entrar).
        if ($request->boolean('terminar_acceso')) {
            Accesos::terminarAlSalir($request->user());
        }

        return response()->noContent();
    }

    /**
     * App de campo (PWA): guarda un PIN de 4 dígitos (Argon2id) vinculado al dispositivo actual.
     * Pide la contraseña de la cuenta: con solo una sesión abierta (por ejemplo, un celular prestado)
     * nadie puede ponerse un PIN propio que luego abra la cuenta. Si el teléfono ya tenía PIN, se reemplaza.
     */
    public function guardarPin(Request $request)
    {
        $d = $request->validate([
            'pin' => ['required', 'digits:4'],
            'password' => ['required', 'string', 'max:200'],
            'device_token' => ['nullable', 'string', 'size:64'],
            'device_name' => ['nullable', 'string', 'max:80'],
            'platform' => ['nullable', 'in:ANDROID,IOS,WEB'],
        ], ['pin.digits' => 'El PIN debe tener exactamente 4 números.', 'password.required' => 'Escribe tu contraseña para crear el PIN.']);

        $user = $request->user();
        if (! Hash::check($d['password'], (string) $user->password)) {
            Bitacora::registrar('PIN_SET_FAILED', ['user' => $user, 'details' => ['motivo' => 'contraseña incorrecta']]);

            return response()->json(['message' => 'La contraseña no es correcta.', 'code' => 'PIN_PASSWORD'], 422);
        }
        // El PIN anterior de este mismo teléfono deja de servir.
        if (! empty($d['device_token'])) {
            \Illuminate\Support\Facades\DB::table('user_devices')
                ->where('user_id', $user->id)
                ->where('pin_token_hash', hash('sha256', $d['device_token']))
                ->update(['status' => 'REVOKED', 'revoked_at' => now(), 'pin_hash' => null, 'pin_token_hash' => null, 'updated_at' => now()]);
        }
        $deviceToken = \Illuminate\Support\Str::random(64);
        $tokenHash = hash('sha256', $deviceToken);
        $ua = (string) $request->userAgent();
        $plataforma = $d['platform'] ?? (stripos($ua, 'android') !== false ? 'ANDROID' : (stripos($ua, 'iphone') !== false || stripos($ua, 'ipad') !== false ? 'IOS' : 'WEB'));
        $nombre = trim((string) ($d['device_name'] ?? '')) ?: mb_substr(Bitacora::dispositivo($ua), 0, 80);
        $ahora = now();

        $deviceId = \Illuminate\Support\Facades\DB::table('user_devices')->insertGetId([
            'user_id' => $user->id,
            'fingerprint_hash' => substr($tokenHash, 0, 40),
            'fingerprint_hint' => substr($deviceToken, 0, 8),
            'name' => $nombre,
            'platform' => $plataforma,
            'status' => 'APPROVED',
            'approved_at' => $ahora,
            'requested_at' => $ahora,
            'last_seen_at' => $ahora,
            'pin_token_hash' => $tokenHash,
            'pin_hash' => Hash::make($d['pin']),
            'pin_failed_attempts' => 0,
            'pin_updated_at' => $ahora,
            'created_at' => $ahora,
            'updated_at' => $ahora,
        ]);

        // La sesión abierta en este teléfono queda ligada al dispositivo: si lo revocan en SEG-09, se cierra.
        $request->user()->currentAccessToken()?->forceFill(['device_id' => $deviceId])->save();
        Bitacora::registrar('PIN_SET', ['user' => $user, 'details' => ['device_id' => $deviceId, 'platform' => $plataforma]]);

        return response()->json([
            'device_token' => $deviceToken,
            'device_id' => $deviceId,
            'user_name' => $user->name,
            'user_email' => $user->email,
        ], 201);
    }

    /** App de campo (PWA): reingreso rápido con PIN de 4 dígitos (máx. 5 intentos antes de exigir contraseña). */
    public function loginConPin(Request $request)
    {
        $d = $request->validate([
            'email' => ['required', 'email'],
            'device_token' => ['required', 'string', 'size:64'],
            'pin' => ['required', 'digits:4'],
        ], ['pin.digits' => 'Ingresa los 4 números de tu PIN.']);

        // Igual que el ingreso con contraseña: el usuario se busca dentro de su empresa (RLS), también desde el dominio general.
        $tokenHash = hash('sha256', $d['device_token']);
        $encontrado = TenantContext::forEmail($d['email'], function () use ($d, $tokenHash) {
            $user = User::whereRaw('lower(email) = ?', [mb_strtolower(trim($d['email']))])->first();
            if (! $user) {
                return null;
            }
            $dispositivo = \Illuminate\Support\Facades\DB::table('user_devices')
                ->where('user_id', $user->id)
                ->where('pin_token_hash', $tokenHash)
                ->where('status', 'APPROVED')
                ->whereNotNull('pin_hash')
                ->first();

            return [$user, $dispositivo];
        });
        [$user, $dispositivo] = $encontrado ?? [null, null];
        if (! $user || $user->status !== 'ACTIVE' || ($user->locked_until && now()->lt($user->locked_until))) {
            return response()->json(['message' => 'Este teléfono ya no tiene PIN activo. Ingresa con tu correo y contraseña.', 'code' => 'PIN_REVOKED'], 422);
        }

        if (! $dispositivo) {
            return response()->json(['message' => 'Este teléfono ya no tiene PIN activo. Ingresa con tu correo y contraseña.', 'code' => 'PIN_REVOKED'], 422);
        }

        if (! Hash::check($d['pin'], $dispositivo->pin_hash)) {
            $intentos = (int) $dispositivo->pin_failed_attempts + 1;
            if ($intentos >= 5) {
                \Illuminate\Support\Facades\DB::table('user_devices')->where('id', $dispositivo->id)->update([
                    'pin_hash' => null,
                    'pin_token_hash' => null,
                    'pin_failed_attempts' => $intentos,
                    'updated_at' => now(),
                ]);
                Bitacora::registrar('PIN_LOCKED', ['user' => $user, 'details' => ['device_id' => $dispositivo->id]]);

                return response()->json(['message' => 'Demasiados intentos con PIN. Ingresa con tu contraseña completa.', 'code' => 'PIN_LOCKED'], 422);
            }
            \Illuminate\Support\Facades\DB::table('user_devices')->where('id', $dispositivo->id)->update([
                'pin_failed_attempts' => $intentos,
                'updated_at' => now(),
            ]);

            return response()->json(['message' => 'PIN incorrecto. Te quedan '.(5 - $intentos).' intento(s).', 'code' => 'PIN_INVALID'], 422);
        }

        \Illuminate\Support\Facades\DB::table('user_devices')->where('id', $dispositivo->id)->update([
            'pin_failed_attempts' => 0,
            'last_seen_at' => now(),
            'updated_at' => now(),
        ]);
        TenantContext::setUser($user->id);

        // Sin segundo factor aquí: el código ya se pidió al entrar con contraseña en este teléfono y al crear
        // el PIN se confirmó la contraseña. Desbloquear es solo PIN; el teléfono vuelve a la contraseña
        // (y al código) si se olvida, se revoca en SEG-09 o se falla el PIN 5 veces.
        return response()->json($this->emitir($user, $request, true, ['via' => 'PIN', 'device_id' => $dispositivo->id]));
    }

    /** App de campo (PWA): «Cerrar sesión en este teléfono» — olvida el dispositivo y revoca su PIN. */
    public function olvidarPin(Request $request)
    {
        $d = $request->validate(['device_token' => ['nullable', 'string', 'size:64']]);
        $user = $request->user();
        if (! empty($d['device_token'])) {
            \Illuminate\Support\Facades\DB::table('user_devices')
                ->where('user_id', $user->id)
                ->where('pin_token_hash', hash('sha256', $d['device_token']))
                ->update([
                    'pin_hash' => null,
                    'pin_token_hash' => null,
                    'status' => 'REVOKED',
                    'revoked_at' => now(),
                    'revoke_reason' => 'Cerrado en el teléfono por el usuario',
                    'updated_at' => now(),
                ]);
        }
        Sesiones::cerrando('REVOKED', 'Cierre de sesión en el teléfono', fn () => $user->currentAccessToken()?->delete());

        return response()->noContent();
    }

    /** Un intento fallido (al ingresar o al cambiar la contraseña): al llegar al máximo bloquea y cierra sus sesiones. */
    public static function registrarFallo(User $user): void
    {
        $max = (int) (Params::get('seg_max_failed_logins') ?? 5);
        $fails = $user->failed_logins + 1;
        $patch = ['failed_logins' => $fails, 'last_failed_login_at' => now()];
        Bitacora::registrar('LOGIN_FAILED', ['user' => $user, 'email' => $user->email, 'details' => ['attempt' => $fails]], denegado: true);
        if ($fails >= $max) {
            $minutes = (int) (Params::get('seg_lockout_minutes') ?? 15);
            $patch = ['failed_logins' => 0, 'last_failed_login_at' => now(), 'locked_until' => now()->addMinutes($minutes),
                'lock_reason' => "{$fails} intentos fallidos seguidos", 'status' => $user->status === 'ACTIVE' ? 'LOCKED' : $user->status];
            // RN-SEG-18: bloquear cierra sus sesiones al instante.
            Sesiones::cerrando('REVOKED', 'Cuenta bloqueada por intentos fallidos', fn () => $user->tokens()->delete());
            Bitacora::registrar('LOCKED', ['user' => $user, 'details' => ['until' => $patch['locked_until']->toIso8601String(), 'attempts' => $fails]], denegado: true);
            Events::emit('user.locked', 'users', $user->id, ['until' => $patch['locked_until']->toIso8601String()]);
        }
        $user->forceFill($patch)->save();
    }
}
