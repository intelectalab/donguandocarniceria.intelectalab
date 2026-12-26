<?php

namespace App\Modulos\Tel\Services\Proveedores;

use App\Modulos\Int\Services\Credenciales;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;

/**
 * Adaptador de Twilio (TwilioAdapter): llamadas de la central, grabaciones y sus webhooks.
 *
 * Qué necesita para conectar:
 *  - En Integraciones › ficha del conector › «Editar»: el «Account SID» (empieza con AC).
 *  - En Integraciones › Credenciales: «auth_token» (el Auth Token de la cuenta). Con él se llama a la API y se
 *    comprueba la firma X-Twilio-Signature de cada aviso, así que no hace falta otro secreto.
 *  - En la consola de Twilio, en cada número: «A call comes in» → Webhook (POST) a la URL del endpoint de Telefonía
 *    (Integraciones › Webhooks) terminada en /twilio/voz.
 *  - En Telefonía › Ajustes: proveedor Twilio y este conector. Cada vendedora con su celular en su ficha de empleado:
 *    Twilio le timbra ahí (entrantes) y la llama primero ahí para el «Llamar» (salientes).
 *
 * Las claves nunca salen del servidor, la API se llama sin seguir redirecciones y el TwiML se arma con un generador
 * de XML (nada del cliente entra sin escapar).
 */
final class Twilio
{
    public const API = 'https://api.twilio.com/2010-04-01';

    /** Voz con que Twilio lee los avisos (español). Se cambia con «voice» en la configuración del conector. */
    public const VOZ = 'Polly.Mia-Neural';

    public static function dePrueba(object $c): bool
    {
        return $c->environment === 'SANDBOX' || $c->adapter === 'FAKE';
    }

    private static function config(object $c): array
    {
        return json_decode((string) ($c->config ?? '{}'), true) ?: [];
    }

    public static function sid(object $c): ?string
    {
        $sid = (string) (self::config($c)['account_sid'] ?? '');

        return preg_match('/^AC[0-9a-f]{32}$/', $sid) ? $sid : null;
    }

    public static function voz(object $c): string
    {
        $v = (string) (self::config($c)['voice'] ?? '');

        return preg_match('/^[A-Za-z0-9.\-]{3,60}$/', $v) ? $v : self::VOZ;
    }

    /** ¿Tiene lo mínimo para llamar a Twilio? El Account SID y el Auth Token cargado (cifrado). */
    public static function listo(object $c): bool
    {
        return self::sid($c) !== null && DB::table('integration_credentials')->where('connector_id', $c->id)->where('name', 'auth_token')
            ->where('status', 'ACTIVE')->where('secret_enc', 'like', 'enc:v2:%')->exists();
    }

    public function probar(object $c): array
    {
        if (self::dePrueba($c)) {
            return $c->simulate_down ? ['ok' => false, 'error' => 'HTTP 503 Service Unavailable: Twilio no respondió'] : ['ok' => true];
        }
        if (! self::sid($c)) {
            return ['ok' => false, 'error' => 'Falta el Account SID (empieza con AC): cárgalo con «Editar» en la ficha del conector.'];
        }
        try {
            $r = self::http($c)->get(self::url($c, '.json'));
            if (! $r->successful()) {
                return ['ok' => false, 'error' => self::error($r)];
            }

            return $r->json('status') === 'active' ? ['ok' => true] : ['ok' => false, 'error' => 'La cuenta de Twilio está '.($r->json('status') ?? 'sin estado').'.'];
        } catch (\Throwable $e) {
            return ['ok' => false, 'error' => mb_substr($e->getMessage(), 0, 200)];
        }
    }

    /**
     * Llamada saliente en dos tramos: Twilio llama primero a la vendedora ($agente) y, cuando contesta, pide a $urlVoz
     * el TwiML que marca al cliente. Devuelve el CallSid.
     */
    public static function llamar(object $c, string $agente, string $desde, string $urlVoz, string $urlEstado, int $timbre): string
    {
        $r = self::http($c)->post(self::url($c, '/Calls.json'), [
            'To' => $agente, 'From' => $desde, 'Url' => $urlVoz, 'Method' => 'POST', 'Timeout' => max(5, min(60, $timbre)),
            'StatusCallback' => $urlEstado, 'StatusCallbackMethod' => 'POST',
        ]);
        if (! $r->successful()) {
            throw new \RuntimeException(self::error($r));
        }
        $sid = (string) $r->json('sid');
        if (! preg_match('/^CA[0-9a-f]{32}$/', $sid)) {
            throw new \RuntimeException('Twilio aceptó la llamada pero no devolvió su identificador.');
        }

        return $sid;
    }

    /** Borra el audio en Twilio al vencer su retención (Ley 29733). 404 = ya no estaba. */
    public static function borrarGrabacion(object $c, string $grabacion): void
    {
        self::exigirGrabacion($grabacion);
        $r = self::http($c)->delete(self::url($c, "/Recordings/{$grabacion}.json"));
        if (! $r->successful() && $r->status() !== 404) {
            throw new \RuntimeException(self::error($r));
        }
    }

    /** El audio (mp3) de una grabación, para pasarlo a quien tiene permiso de escucharla. */
    public static function audio(object $c, string $grabacion): Response
    {
        self::exigirGrabacion($grabacion);
        $r = self::http($c)->timeout(30)->accept('audio/mpeg')->get(self::url($c, "/Recordings/{$grabacion}.mp3"));
        if (! $r->successful()) {
            throw new \RuntimeException(self::error($r));
        }

        return $r;
    }

    /**
     * Firma de Twilio: HMAC-SHA1 (base64) de la URL completa seguida de cada parámetro del POST ordenado por nombre
     * (nombre + valor), con el Auth Token de la cuenta.
     */
    public static function firma(string $url, array $params, string $token): string
    {
        ksort($params, SORT_STRING);
        $datos = $url;
        foreach ($params as $k => $v) {
            $datos .= $k.(is_scalar($v) ? (string) $v : '');
        }

        return base64_encode(hash_hmac('sha1', $datos, $token, true));
    }

    public static function firmaValida(string $url, array $params, string $firma, string $token): bool
    {
        return $firma !== '' && hash_equals(self::firma($url, $params, $token), trim($firma));
    }

    /**
     * TwiML a partir de una lista de verbos: [verbo, atributos, contenido], donde contenido es texto o más verbos.
     * Ej.: [['Say', ['language' => 'es-MX'], 'Hola'], ['Dial', ['timeout' => 25], [['Number', [], '+51987654321']]]].
     */
    public static function twiml(array $verbos): string
    {
        $doc = new \DOMDocument('1.0', 'UTF-8');
        $raiz = $doc->appendChild($doc->createElement('Response'));
        self::agregar($doc, $raiz, $verbos);

        return (string) $doc->saveXML();
    }

    private static function agregar(\DOMDocument $doc, \DOMNode $padre, array $verbos): void
    {
        foreach ($verbos as [$verbo, $attrs, $contenido]) {
            $nodo = $doc->createElement($verbo);
            foreach ($attrs as $k => $v) {
                if ($v !== null && $v !== '') {
                    $nodo->setAttribute($k, is_bool($v) ? ($v ? 'true' : 'false') : (string) $v);
                }
            }
            if (is_array($contenido)) {
                self::agregar($doc, $nodo, $contenido);
            } elseif ($contenido !== null && $contenido !== '') {
                $nodo->appendChild($doc->createTextNode(mb_substr((string) $contenido, 0, 1000)));
            }
            $padre->appendChild($nodo);
        }
    }

    /** Un aviso leído en español. */
    public static function decir(object $c, string $texto): array
    {
        return ['Say', ['voice' => self::voz($c), 'language' => 'es-MX'], $texto];
    }

    private static function exigirGrabacion(string $grabacion): void
    {
        if (! preg_match('/^RE[0-9a-f]{32}$/', $grabacion)) {
            throw new \RuntimeException('El identificador de la grabación de Twilio no es válido.');
        }
    }

    private static function url(object $c, string $ruta): string
    {
        $sid = self::sid($c) ?? throw new \RuntimeException('Falta el Account SID de Twilio en la configuración del conector.');

        return self::API.'/Accounts/'.$sid.$ruta;
    }

    private static function http(object $c): PendingRequest
    {
        $token = Credenciales::secreto($c->id, 'auth_token');
        if (! $token) {
            throw new \RuntimeException('Falta la clave de la cuenta (Auth Token) de Twilio: cárgala en Integraciones › Credenciales');
        }

        return Http::withBasicAuth((string) self::sid($c), $token)->asForm()->acceptJson()->timeout(15)->connectTimeout(5)
            ->withOptions(['allow_redirects' => false]);
    }

    /** «Twilio 21211: The 'To' number is not a valid phone number.» */
    private static function error(Response $r): string
    {
        $codigo = $r->json('code');
        $msg = (string) ($r->json('message') ?? 'HTTP '.$r->status());

        return mb_substr('Twilio'.($codigo ? " {$codigo}" : '').': '.$msg, 0, 250);
    }
}
