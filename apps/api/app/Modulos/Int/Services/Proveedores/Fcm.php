<?php

namespace App\Modulos\Int\Services\Proveedores;

use App\Modulos\Int\Services\Credenciales;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;

/**
 * Adaptador de Firebase Cloud Messaging (FcmAdapter): notificaciones push al navegador o al celular (API HTTP v1).
 *
 * Qué necesita para conectar:
 *  - En Integraciones › Credenciales: «service_account» (el JSON completo de una cuenta de servicio del proyecto de
 *    Firebase con el rol «Firebase Cloud Messaging API Admin»). Con su clave privada el servidor firma un JWT y Google
 *    le da un acceso de una hora; la clave nunca sale del servidor.
 *  - En la ficha del conector («Editar»): los datos públicos de la app web de Firebase (ID del proyecto, API key web,
 *    Sender ID, App ID y la clave VAPID de Cloud Messaging). Son públicos por diseño: el navegador los necesita para
 *    pedir su token.
 */
final class Fcm
{
    private const TOKEN = 'https://oauth2.googleapis.com/token';

    private const ALCANCE = 'https://www.googleapis.com/auth/firebase.messaging';

    /** Los datos públicos de la app web que pide el navegador. */
    public const WEB = ['project_id', 'web_api_key', 'messaging_sender_id', 'app_id', 'vapid_key'];

    public static function dePrueba(object $c): bool
    {
        return $c->environment === 'SANDBOX' || $c->adapter === 'FAKE';
    }

    public static function config(object $c): array
    {
        return json_decode((string) ($c->config ?? '{}'), true) ?: [];
    }

    /** ¿Listo para mandar? La cuenta de servicio cargada (cifrada) y el ID del proyecto. */
    public static function listo(object $c): bool
    {
        return ! empty(self::config($c)['project_id']) && DB::table('integration_credentials')->where('connector_id', $c->id)->where('name', 'service_account')
            ->where('status', 'ACTIVE')->where('secret_enc', 'like', 'enc:v2:%')->exists();
    }

    public function probar(object $c): array
    {
        if (self::dePrueba($c)) {
            return $c->simulate_down ? ['ok' => false, 'error' => 'HTTP 503 Service Unavailable: Firebase no respondió'] : ['ok' => true];
        }
        try {
            $cuenta = self::cuenta($c);
            if (($cuenta['project_id'] ?? null) !== (self::config($c)['project_id'] ?? null)) {
                return ['ok' => false, 'error' => 'La cuenta de servicio es de otro proyecto de Firebase que el de la configuración.'];
            }
            self::acceso($c, true);

            return ['ok' => true];
        } catch (\Throwable $e) {
            return ['ok' => false, 'error' => mb_substr($e->getMessage(), 0, 200)];
        }
    }

    /**
     * Manda un push a un dispositivo. Devuelve ['ok' => true] o ['ok' => false, 'error' => …, 'baja' => bool]
     * (baja = el token ya no existe en Firebase y el dispositivo se da de baja).
     */
    public static function enviar(object $c, string $token, string $titulo, string $texto, ?string $enlace = null, array $datos = []): array
    {
        $proyecto = (string) self::config($c)['project_id'];
        $mensaje = ['token' => $token, 'notification' => ['title' => mb_substr($titulo, 0, 120), 'body' => mb_substr($texto, 0, 400)],
            'data' => array_map('strval', $datos + ($enlace ? ['link' => $enlace] : []))];
        if ($enlace) {
            $mensaje['webpush'] = ['fcm_options' => ['link' => $enlace]];
        }
        $r = Http::withToken(self::acceso($c))->acceptJson()->asJson()->timeout(10)->connectTimeout(5)->withOptions(['allow_redirects' => false])
            ->post("https://fcm.googleapis.com/v1/projects/{$proyecto}/messages:send", ['message' => $mensaje]);
        if ($r->successful()) {
            return ['ok' => true];
        }
        $codigo = (string) ($r->json('error.details.0.errorCode') ?? $r->json('error.status') ?? '');
        $baja = in_array($codigo, ['UNREGISTERED', 'INVALID_ARGUMENT', 'SENDER_ID_MISMATCH'], true) || $r->status() === 404;

        return ['ok' => false, 'baja' => $baja, 'error' => mb_substr('Firebase '.($codigo ?: $r->status()).': '.($r->json('error.message') ?? 'sin detalle'), 0, 250)];
    }

    /** El JSON de la cuenta de servicio, validado. */
    private static function cuenta(object $c): array
    {
        $json = Credenciales::secreto($c->id, 'service_account') ?? throw new \RuntimeException('Falta el archivo de la cuenta de servicio de Firebase: cárgalo en Integraciones › Credenciales');
        $cuenta = json_decode($json, true);
        if (! is_array($cuenta) || ($cuenta['type'] ?? '') !== 'service_account' || empty($cuenta['client_email']) || empty($cuenta['private_key'])) {
            throw new \RuntimeException('Lo que se guardó en «Archivo de la cuenta de servicio» no es el archivo JSON de Google: pega todo su texto.');
        }

        return $cuenta;
    }

    /** Acceso de una hora para FCM (JWT firmado con la clave de la cuenta de servicio). Se guarda cifrado 50 minutos. */
    private static function acceso(object $c, bool $nuevo = false): string
    {
        $clave = 'fcm-acceso:'.$c->id;
        if (! $nuevo && ($guardado = Cache::get($clave))) {
            try {
                return Crypt::decryptString($guardado);
            } catch (\Throwable) {
                Cache::forget($clave);
            }
        }
        $cuenta = self::cuenta($c);
        $b64 = fn (string $s) => rtrim(strtr(base64_encode($s), '+/', '-_'), '=');
        $ahora = time();
        $datos = $b64(json_encode(['alg' => 'RS256', 'typ' => 'JWT'])).'.'.$b64(json_encode([
            'iss' => $cuenta['client_email'], 'scope' => self::ALCANCE, 'aud' => self::TOKEN, 'iat' => $ahora, 'exp' => $ahora + 3600,
        ]));
        $privada = openssl_pkey_get_private((string) $cuenta['private_key']);
        if (! $privada || ! openssl_sign($datos, $firma, $privada, OPENSSL_ALGO_SHA256)) {
            throw new \RuntimeException('La clave privada de la cuenta de servicio no es válida.');
        }
        $r = Http::asForm()->acceptJson()->timeout(10)->connectTimeout(5)->withOptions(['allow_redirects' => false])->post(self::TOKEN, [
            'grant_type' => 'urn:ietf:params:oauth:grant-type:jwt-bearer', 'assertion' => $datos.'.'.$b64($firma),
        ]);
        $acceso = $r->json('access_token');
        if (! $r->successful() || ! is_string($acceso)) {
            throw new \RuntimeException('Google no dio el acceso a Firebase: '.mb_substr((string) ($r->json('error_description') ?? $r->json('error') ?? 'HTTP '.$r->status()), 0, 150));
        }
        Cache::put($clave, Crypt::encryptString($acceso), now()->addMinutes(50));

        return $acceso;
    }
}
