<?php

namespace App\Modulos\Tel\Services;

use App\Modulos\Int\Services\Webhooks;
use App\Modulos\Tel\Services\Proveedores\Twilio;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * Las llamadas reales con Twilio: lo que se responde a cada aviso (TwiML) y cómo queda la llamada en TEL.
 *
 * Avisos (todos POST firmados a /api/hooks/{token}/twilio/{evento}, comprobados por INT con el Auth Token):
 *  - voz: entra una llamada al número de la central. Menú (si tiene opciones), aviso de grabación y suena el grupo de
 *    la marca en el celular de cada vendedora; fuera de horario, lo que diga el menú.
 *  - contesto: una vendedora (entrante) o el cliente (saliente) contestó.
 *  - estado: terminó el <Dial> (o la llamada): atendida, sin respuesta, ocupado, fallida o buzón.
 *  - saliente: la vendedora contestó el «Llamar»; ahora se marca al cliente con el número de la marca.
 *  - aviso: lo que escucha el cliente al contestar una saliente, antes de conectarse (el aviso de grabación).
 *  - grabacion: la grabación está lista; se guarda su referencia y su retención (el audio se queda en Twilio).
 *
 * Nada de lo que manda Twilio se toma sin validar: los identificadores tienen su forma (CA…, RE…), la llamada se busca
 * por su id interno y debe coincidir con la de Twilio.
 */
final class Voz
{
    public const EVENTOS = ['voz', 'contesto', 'estado', 'saliente', 'aviso', 'grabacion'];

    /** Estado de Twilio (DialCallStatus o CallStatus) => estado de la llamada. */
    private const ESTADOS = ['completed' => 'COMPLETED', 'answered' => 'COMPLETED', 'busy' => 'BUSY', 'no-answer' => 'NO_ANSWER', 'failed' => 'FAILED', 'canceled' => 'MISSED'];

    /** URL base de los avisos de Twilio de este conector (la del endpoint de webhooks activo), o null. */
    public static function base(object $c): ?string
    {
        $token = DB::table('webhook_endpoints')->where('connector_id', $c->id)->where('status', 'ACTIVE')->orderBy('created_at')->value('token');

        return $token ? Webhooks::url($token).'/twilio/' : null;
    }

    public static function url(object $c, string $evento, ?string $llamada = null, array $mas = []): string
    {
        $base = self::base($c) ?? throw new \RuntimeException('El conector de Twilio no tiene su URL de webhooks activa.');
        $q = array_filter(['call' => $llamada] + $mas, fn ($v) => $v !== null && $v !== '');

        return $base.$evento.($q ? '?'.http_build_query($q) : '');
    }

    /** Procesa un aviso. Devuelve [resultado para la bitácora, TwiML para Twilio]. */
    public static function atender(string $evento, array $p, array $q, object $c): array
    {
        return match ($evento) {
            'voz' => self::entrante($p, $q, $c),
            'contesto' => self::contesto($p, $q),
            'estado' => self::estado($p, $q, $c),
            'saliente' => self::saliente($q, $c),
            'aviso' => self::aviso($q, $c),
            'grabacion' => self::grabacion($p, $q),
            default => throw new \RuntimeException('Aviso de Twilio desconocido.'),
        };
    }

    /** Reproceso desde la bitácora de webhooks (INT-05): solo el resultado. */
    public static function reprocesar(array $cuerpo, object $c, object $ev): string
    {
        return self::atender((string) ($cuerpo['evento'] ?? ''), (array) ($cuerpo['params'] ?? []), (array) ($cuerpo['query'] ?? []), $c)[0];
    }

    /* ------------------------------------------------------------------ entrantes */

    private static function entrante(array $p, array $q, object $c): array
    {
        $sid = self::sidLlamada($p['CallSid'] ?? null);
        $s = DB::table('tel_settings')->first();
        if (! $s || $s->stage !== 'LIVE') {
            return ['Telefonía en configuración: no se atendió.', Twilio::twiml([Twilio::decir($c, 'Por el momento no podemos atender. Por favor, escríbenos por WhatsApp.'), ['Hangup', [], null]])];
        }
        // Twilio reintenta si no respondimos a tiempo: la misma llamada no se registra dos veces.
        if ($previa = DB::table('tel_calls')->where('provider_call_id', $sid)->first()) {
            return ['Llamada ya registrada.', in_array($previa->status, Llamadas::FINALES, true) ? Twilio::twiml([['Hangup', [], null]]) : self::sonar($previa, $s, $c)];
        }
        $digito = isset($p['Digits']) && preg_match('/^[1-9]$/', (string) $p['Digits']) ? (int) $p['Digits'] : null;
        $r = Llamadas::ruta(['from' => (string) ($p['From'] ?? ''), 'to' => (string) ($p['To'] ?? ''), 'option' => $digito]);
        $menu = $r['menu'];
        $opciones = $menu ? (json_decode((string) $menu->options, true) ?: []) : [];
        // Menú: primero el saludo con las opciones; la respuesta vuelve a este mismo aviso con el dígito.
        if ($opciones && $digito === null && ! $r['fuera'] && ! isset($p['Digits']) && empty($q['sin'])) {
            $saludo = trim((string) $menu->greeting_text) ?: 'Gracias por llamar. Marca la opción de la marca con la que quieres hablar.';

            return ['Menú de opciones.', Twilio::twiml([
                ['Gather', ['numDigits' => 1, 'timeout' => 6, 'action' => self::url($c, 'voz'), 'method' => 'POST'], [Twilio::decir($c, $saludo)]],
                ['Redirect', ['method' => 'POST'], self::url($c, 'voz', null, ['sin' => 1])],
            ])];
        }

        $id = DB::transaction(function () use ($r, $sid, $digito) {
            [$lead, $nuevo] = Llamadas::leadDe($r['quien'], $r['marca'], $r['desde'], $r['cuando']);

            return DB::table('tel_calls')->insertGetId([
                'provider_call_id' => $sid, 'preview' => false, 'number_id' => $r['num']->id, 'direction' => 'INBOUND', 'from_e164' => $r['desde'], 'to_e164' => $r['num']->e164,
                'brand_id' => $r['marca'], 'customer_id' => $r['quien']['customer']->id ?? null, 'lead_id' => $lead->id ?? null, 'lead_phone' => $nuevo ? $r['desde'] : null,
                'user_id' => $r['suenan'][0] ?? null, 'status' => 'RINGING', 'notice_played' => false, 'started_at' => $r['cuando'], 'wait_seconds' => 0, 'duration_seconds' => 0,
                'cost_usd' => 0, 'menu_option' => $digito, 'created_at' => now(), 'updated_at' => now(),
            ], 'id');
        });
        $llamada = DB::table('tel_calls')->where('id', $id)->first();

        // Fuera de horario (RN-TEL-07): buzón o tarea de devolver; con «desviar» suena la supervisora.
        if ($r['fuera'] && $r['accion'] !== 'FORWARD') {
            if ($r['accion'] === 'VOICEMAIL') {
                DB::table('tel_calls')->where('id', $id)->update(['notice_played' => true, 'updated_at' => now()]);

                return ['Fuera de horario: buzón.', Twilio::twiml([
                    Twilio::decir($c, 'Estamos fuera de horario. Deja tu mensaje después del tono; la llamada se graba. Te devolveremos la llamada.'),
                    ['Record', ['maxLength' => 120, 'playBeep' => true, 'action' => self::url($c, 'estado', $id, ['buzon' => 1]), 'method' => 'POST',
                        'recordingStatusCallback' => self::url($c, 'grabacion', $id), 'recordingStatusCallbackEvent' => 'completed'], null],
                ])];
            }
            Llamadas::cerrar($llamada, 'MISSED', 0, true);

            return ['Fuera de horario: tarea de devolver.', Twilio::twiml([Twilio::decir($c, 'Estamos fuera de horario. Te devolveremos la llamada apenas abramos. Gracias.'), ['Hangup', [], null]])];
        }

        return ['Llamada entrante registrada.', self::sonar($llamada, $s, $c, $r['suenan'])];
    }

    /** Aviso de grabación (si está encendida) y suena el grupo: el celular de cada vendedora, a la vez. */
    private static function sonar(object $llamada, object $s, object $c, ?array $suenan = null): string
    {
        $suenan ??= $llamada->user_id ? [$llamada->user_id] : [];
        $celulares = array_slice(Llamadas::celulares($suenan), 0, 10, true);   // Twilio marca hasta 10 números a la vez
        if (! $celulares) {
            Llamadas::cerrar($llamada, 'MISSED', 0);

            return Twilio::twiml([Twilio::decir($c, 'En este momento no podemos atenderte. Te devolveremos la llamada. Gracias.'), ['Hangup', [], null]]);
        }
        $grabar = (bool) $s->recording_enabled;
        $verbos = [];
        if ($grabar) {
            $verbos[] = Twilio::decir($c, (string) $s->recording_notice_text);
            DB::table('tel_calls')->where('id', $llamada->id)->update(['notice_played' => true, 'updated_at' => now()]);
        }
        $numeros = [];
        foreach ($celulares as $usuario => $numero) {
            $numeros[] = ['Number', ['statusCallback' => self::url($c, 'contesto', $llamada->id, ['agente' => $usuario]), 'statusCallbackEvent' => 'answered',
                'statusCallbackMethod' => 'POST'], $numero];
        }
        $timbre = (int) (DB::table('tel_numbers as n')->join('tel_ring_groups as g', 'g.id', '=', 'n.ring_group_id')->where('n.id', $llamada->number_id)->value('g.ring_timeout_s')
            ?? $s->ring_timeout_s ?? 25);
        $verbos[] = ['Dial', ['timeout' => max(5, min(120, $timbre)), 'action' => self::url($c, 'estado', $llamada->id), 'method' => 'POST',
            'record' => $grabar ? 'record-from-answer' : null, 'recordingStatusCallback' => $grabar ? self::url($c, 'grabacion', $llamada->id) : null,
            'recordingStatusCallbackEvent' => $grabar ? 'completed' : null], $numeros];

        return Twilio::twiml($verbos);
    }

    private static function contesto(array $p, array $q): array
    {
        $c = self::llamada($q);
        if (in_array($c->status, Llamadas::FINALES, true)) {
            return ['La llamada ya había terminado.', Twilio::twiml([])];
        }
        $cambios = ['status' => 'IN_PROGRESS', 'answered_at' => $c->answered_at ?? now(), 'updated_at' => now()];
        $agente = (string) ($q['agente'] ?? '');
        if ($c->direction === 'INBOUND' && preg_match('/^[0-9a-f-]{36}$/', $agente) && DB::table('users')->where('id', $agente)->exists()) {
            $cambios['user_id'] = $agente;
        }
        DB::table('tel_calls')->where('id', $c->id)->update($cambios);

        return ['Contestó '.($c->direction === 'INBOUND' ? 'la vendedora' : 'el cliente').'.', Twilio::twiml([])];
    }

    private static function estado(array $p, array $q, object $con): array
    {
        $c = self::llamada($q);
        if (in_array($c->status, Llamadas::FINALES, true)) {
            return ['La llamada ya estaba cerrada.', Twilio::twiml([['Hangup', [], null]])];
        }
        if (! empty($q['buzon'])) {
            Llamadas::cerrar($c, 'VOICEMAIL', 0, true);

            return ['Mensaje en el buzón.', Twilio::twiml([Twilio::decir($con, 'Gracias. Te devolveremos la llamada.'), ['Hangup', [], null]])];
        }
        if (isset($p['DialCallStatus'])) {
            // Terminó el <Dial>: el resultado real con quien se marcó (vendedoras en la entrante, cliente en la saliente).
            $estado = self::ESTADOS[(string) $p['DialCallStatus']] ?? 'FAILED';
            if ($estado === 'COMPLETED' && ! $c->answered_at && (int) ($p['DialCallDuration'] ?? 0) <= 0) {
                $estado = 'NO_ANSWER';
            }
            Llamadas::cerrar($c, $estado, (int) ($p['DialCallDuration'] ?? 0));
            $fin = $c->direction === 'INBOUND' && in_array($estado, ['NO_ANSWER', 'BUSY', 'FAILED'], true)
                ? [Twilio::decir($con, 'Nadie pudo atenderte ahora. Te devolveremos la llamada. Gracias.'), ['Hangup', [], null]] : [['Hangup', [], null]];

            return ['Llamada '.mb_strtolower(Llamadas::ESTADOS[$estado]).'.', Twilio::twiml($fin)];
        }
        // Aviso de la llamada misma (saliente): si la vendedora no contestó, la llamada no llegó al cliente.
        $estadoLlamada = (string) ($p['CallStatus'] ?? '');
        if ($c->direction === 'OUTBOUND' && in_array($estadoLlamada, ['no-answer', 'busy', 'failed', 'canceled'], true)) {
            Llamadas::cerrar($c, 'FAILED', 0);

            return ['La vendedora no contestó: la llamada no salió.', Twilio::twiml([])];
        }
        if ($estadoLlamada === 'completed' && $c->status !== 'IN_PROGRESS') {
            Llamadas::cerrar($c, $c->direction === 'OUTBOUND' ? 'NO_ANSWER' : 'MISSED', 0);

            return ['Terminó sin conectarse.', Twilio::twiml([])];
        }

        return ['Estado de la llamada: '.mb_substr($estadoLlamada ?: 'sin estado', 0, 20).'.', Twilio::twiml([])];
    }

    /* ------------------------------------------------------------------ salientes */

    private static function saliente(array $q, object $con): array
    {
        $c = self::llamada($q);
        if ($c->direction !== 'OUTBOUND' || in_array($c->status, Llamadas::FINALES, true)) {
            return ['La llamada ya no está activa.', Twilio::twiml([['Hangup', [], null]])];
        }
        $s = DB::table('tel_settings')->first();
        $grabar = (bool) ($s->recording_enabled ?? false);
        if ($grabar) {
            DB::table('tel_calls')->where('id', $c->id)->update(['notice_played' => true, 'updated_at' => now()]);
        }

        return ['La vendedora contestó: se marca al cliente.', Twilio::twiml([
            ['Dial', ['callerId' => $c->from_e164, 'timeout' => max(5, min(120, (int) ($s->ring_timeout_s ?? 25))), 'action' => self::url($con, 'estado', $c->id), 'method' => 'POST',
                'record' => $grabar ? 'record-from-answer' : null, 'recordingStatusCallback' => $grabar ? self::url($con, 'grabacion', $c->id) : null,
                'recordingStatusCallbackEvent' => $grabar ? 'completed' : null], [
                    ['Number', ['url' => $grabar ? self::url($con, 'aviso', $c->id) : null, 'method' => 'POST', 'statusCallback' => self::url($con, 'contesto', $c->id),
                        'statusCallbackEvent' => 'answered', 'statusCallbackMethod' => 'POST'], $c->to_e164],
                ]],
        ])];
    }

    /** Lo que escucha el cliente al contestar, antes de conectarse con la vendedora (RN-TEL-04). */
    private static function aviso(array $q, object $con): array
    {
        self::llamada($q);
        $texto = (string) (DB::table('tel_settings')->value('recording_notice_text') ?? '');

        return ['Aviso de grabación al cliente.', Twilio::twiml($texto !== '' ? [Twilio::decir($con, $texto)] : [])];
    }

    /* ------------------------------------------------------------------ grabaciones */

    private static function grabacion(array $p, array $q): array
    {
        $c = self::llamada($q);
        if (($p['RecordingStatus'] ?? 'completed') !== 'completed') {
            return ['Grabación '.mb_substr((string) $p['RecordingStatus'], 0, 20).': no se guarda.', Twilio::twiml([])];
        }
        $ref = (string) ($p['RecordingSid'] ?? '');
        if (! preg_match('/^RE[0-9a-f]{32}$/', $ref)) {
            throw new \RuntimeException('La grabación no trae un identificador válido de Twilio.');
        }
        if (DB::table('tel_recordings')->where('call_id', $c->id)->exists()) {
            return ['La grabación ya estaba guardada.', Twilio::twiml([])];
        }
        $s = DB::table('tel_settings')->first();
        // Solo con el aviso reproducido (RN-TEL-04): sin aviso, la grabación no se guarda.
        Llamadas::grabar($c->id, $s, Carbon::parse($c->started_at), max(1, (int) ($p['RecordingDuration'] ?? 0)), (bool) $c->notice_played, $ref);

        return [$c->notice_played ? 'Grabación guardada.' : 'Sin aviso reproducido: la grabación no se guarda.', Twilio::twiml([])];
    }

    /* ------------------------------------------------------------------ apoyo */

    private static function llamada(array $q): object
    {
        $id = (string) ($q['call'] ?? '');
        if (! preg_match('/^[0-9a-f-]{36}$/', $id)) {
            throw new \RuntimeException('El aviso no indica la llamada.');
        }

        return DB::table('tel_calls')->where('id', $id)->first() ?? throw new \RuntimeException('La llamada del aviso no existe en esta empresa.');
    }

    private static function sidLlamada(mixed $sid): string
    {
        $sid = (string) $sid;
        if (! preg_match('/^CA[0-9a-f]{32}$/', $sid)) {
            throw new \RuntimeException('El aviso no trae un CallSid válido de Twilio.');
        }

        return $sid;
    }
}
