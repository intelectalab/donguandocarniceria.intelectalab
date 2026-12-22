<?php

namespace App\Modulos\Int\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modulos\Int\Services\Webhooks;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** INT-04 Webhooks de entrada e INT-05 Bitácora de webhooks. Reglas en Services\Webhooks. */
class WebhookController extends Controller
{
    /**
     * Receptor público: /api/hooks/{token}, sin sesión. La empresa sale del token; la firma decide si se procesa.
     * Responde rápido (el proveedor espera unos segundos) y nunca devuelve datos de la empresa.
     */
    public function recibir(Request $request, string $token)
    {
        $inicio = defined('LARAVEL_START') ? LARAVEL_START : microtime(true);
        $crudo = (string) $request->getContent();
        if (strlen($crudo) > Webhooks::MAX_CUERPO) {
            return response()->json(['status' => 'TOO_LARGE'], 413);
        }
        [$http, $cuerpo] = Webhooks::recibir($token, $crudo, $request->headers->all(), $request->ip(), $inicio, $request->getMethod(), $request->getRequestUri());

        return response()->json($cuerpo, $http);
    }

    /**
     * Avisos de Twilio (formulario firmado): /api/hooks/{token}/twilio/{evento}. Responde TwiML. La firma se calcula
     * sobre la URL pública (la de APP_URL, que es la que se le dio a Twilio) con su query tal como llegó.
     */
    public function twilio(Request $request, string $token, string $evento)
    {
        $inicio = defined('LARAVEL_START') ? LARAVEL_START : microtime(true);
        if (strlen((string) $request->getContent()) > Webhooks::MAX_CUERPO) {
            return response('', 413);
        }
        $params = array_filter($request->request->all(), fn ($v, $k) => is_string($k) && is_scalar($v) && strlen((string) $k) <= 60, ARRAY_FILTER_USE_BOTH);
        $query = array_filter($request->query->all(), fn ($v, $k) => is_string($k) && is_scalar($v) && strlen((string) $k) <= 30, ARRAY_FILTER_USE_BOTH);
        if (count($params) > 100 || count($query) > 10) {
            return response('', 413);
        }
        $qs = (string) $request->server('QUERY_STRING');
        $url = rtrim((string) config('app.url'), '/').'/api/hooks/'.$token.'/twilio/'.$evento.($qs !== '' ? '?'.$qs : '');
        [$http, $cuerpo, $tipo] = Webhooks::recibirFormulario('TWILIO', $token, $evento, $url, $params, $query, $request->headers->all(), $request->ip(), $inicio);

        return response($cuerpo, $http)->header('Content-Type', $tipo.'; charset=utf-8')->header('X-Content-Type-Options', 'nosniff');
    }

    /** GET de la misma URL: la verificación que pide Meta al registrar el webhook. PHP cambia «hub.mode» por «hub_mode». */
    public function verificar(Request $request, string $token)
    {
        [$http, $cuerpo] = Webhooks::verificar($token, $request->query('hub_mode'), $request->query('hub_verify_token'), $request->query('hub_challenge'));

        return response($cuerpo, $http)->header('Content-Type', 'text/plain; charset=utf-8')->header('X-Content-Type-Options', 'nosniff');
    }

    public function endpoints()
    {
        return response()->json(Webhooks::endpoints());
    }

    public function regenerar(Request $request, string $id)
    {
        return response()->json(Webhooks::regenerarToken($id, $request->user()));
    }

    public function secreto(Request $request, string $id)
    {
        $d = $request->validate(['secret' => ['required', 'string', 'min:8', 'max:500']], [], ['secret' => 'secreto']);

        return response()->json(Webhooks::cargarSecreto($id, $d['secret'], $request->user()));
    }

    public function eventos(Request $request)
    {
        $f = $request->validate([
            'status' => ['nullable', Rule::in(array_keys(Webhooks::ESTADOS))], 'connector' => ['nullable', 'uuid'], 'endpoint' => ['nullable', 'uuid'],
            'dia' => ['nullable', 'date_format:Y-m-d'], 'buscar' => ['nullable', 'string', 'max:100'],
        ]);

        return response()->json(Webhooks::eventos($f));
    }

    public function evento(string $id)
    {
        return response()->json(Webhooks::ver($id));
    }

    public function reprocesar(Request $request, string $id)
    {
        return response()->json(Webhooks::reprocesar($id, $request->user()));
    }
}
