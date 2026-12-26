<?php

namespace App\Modulos\Int\Services\Proveedores;

use App\Modulos\Int\Services\Credenciales;
use Illuminate\Support\Facades\Http;

/**
 * Adaptador de correo promocional (ElasticEmailAdapter), API HTTP v4 de Elastic Email (decisión D2 del 22/12/2026).
 * El correo de campañas sale por aquí; SmtpAdapter sigue para los avisos internos y los comprobantes.
 *
 * Qué necesita: en la configuración del conector from_address (con el dominio verificado en Elastic Email con SPF, DKIM
 * y DMARC), from_name y, si se quiere, reply_to; en Credenciales, «api_key» (con permiso de envío por HTTP). Cada
 * empresa usa su propia cuenta (decisión D3). Los rebotes, quejas y bajas llegan al webhook del conector, firmado con
 * HMAC-SHA256 (X-ElasticEmail-Signature); los procesa Cmp\Services\Correo.
 */
final class ElasticEmail
{
    public const API = 'https://api.elasticemail.com/v4';

    public function probar(object $c): array
    {
        $clave = Credenciales::secreto($c->id, 'api_key');
        if (! $clave) {
            return ['ok' => false, 'error' => 'Falta la clave de API de Elastic Email: cárgala en Integraciones › Credenciales'];
        }
        try {
            $r = Http::withHeaders(['X-ElasticEmail-ApiKey' => $clave])->acceptJson()->timeout(10)->connectTimeout(5)
                ->withOptions(['allow_redirects' => false])->get(self::API.'/security/apikeys');
        } catch (\Throwable $e) {
            return ['ok' => false, 'error' => 'Elastic Email no respondió: '.mb_substr($e->getMessage(), 0, 120)];
        }
        // Una clave solo de envío no puede listar las claves: Elastic Email responde «Access Denied», que prueba que la clave
        // existe y está vigente. Una clave inválida o vencida responde «APIKey Expired».
        $error = (string) ($r->json('Error') ?? '');
        if ($r->successful() || stripos($error, 'Access Denied') !== false) {
            return ['ok' => true];
        }

        return ['ok' => false, 'error' => $error !== '' ? "Elastic Email: {$error}" : "Elastic Email respondió HTTP {$r->status()}"];
    }

    /** Listo para enviar: con la clave cargada y el remitente configurado. */
    public static function listo(object $c): bool
    {
        $cfg = json_decode((string) ($c->config ?? '{}'), true) ?: [];

        return filter_var($cfg['from_address'] ?? '', FILTER_VALIDATE_EMAIL) && Credenciales::secreto($c->id, 'api_key');
    }

    /**
     * Envía un correo de la cola de salientes. El contenido (payload) lo arma Cmp\Services\Correo: to, subject, html, text,
     * headers (la baja con un clic) y recipient_id (vuelve en el aviso como postback).
     *
     * @return array{ok: bool, ref?: string, error?: string}
     */
    public function enviar(object $c, object $m): array
    {
        $cfg = json_decode((string) ($c->config ?? '{}'), true) ?: [];
        $p = json_decode((string) $m->payload, true) ?: [];
        $clave = Credenciales::secreto($c->id, 'api_key');
        $de = (string) ($cfg['from_address'] ?? '');
        if (! $clave || ! filter_var($de, FILTER_VALIDATE_EMAIL)) {
            return ['ok' => false, 'error' => 'Al conector de correo le falta la api_key o el correo remitente'];
        }
        if (! filter_var($p['to'] ?? '', FILTER_VALIDATE_EMAIL)) {
            return ['ok' => false, 'error' => 'El destinatario no tiene un correo válido'];
        }
        $nombre = trim(str_replace(['"', '<', '>', "\r", "\n"], '', (string) ($p['from_name'] ?? $cfg['from_name'] ?? '')));
        $contenido = [
            'From' => $nombre !== '' ? "{$nombre} <{$de}>" : $de,
            'Subject' => mb_substr((string) ($p['subject'] ?? ''), 0, 150),
            'Body' => [['ContentType' => 'HTML', 'Content' => (string) ($p['html'] ?? ''), 'Charset' => 'utf-8'],
                ['ContentType' => 'PlainText', 'Content' => (string) ($p['text'] ?? ''), 'Charset' => 'utf-8']],
            'Headers' => (object) ($p['headers'] ?? []),
            'Postback' => (string) ($p['recipient_id'] ?? ''),
        ];
        if (filter_var($cfg['reply_to'] ?? '', FILTER_VALIDATE_EMAIL)) {
            $contenido['ReplyTo'] = $cfg['reply_to'];
        }
        try {
            $r = Http::withHeaders(['X-ElasticEmail-ApiKey' => $clave, 'Idempotency-Key' => mb_substr((string) $m->idempotency_key, 0, 255)])
                ->acceptJson()->asJson()->timeout(30)->connectTimeout(5)->withOptions(['allow_redirects' => false])
                ->post(self::API.'/emails/transactional', ['Recipients' => ['To' => [$p['to']]], 'Content' => $contenido,
                    'Options' => ['TrackOpens' => true, 'TrackClicks' => true]]);
        } catch (\Throwable $e) {
            return ['ok' => false, 'error' => 'Elastic Email no respondió: '.mb_substr($e->getMessage(), 0, 120)];
        }
        if (! $r->successful()) {
            return ['ok' => false, 'error' => 'Elastic Email: '.mb_substr((string) ($r->json('Error') ?? "HTTP {$r->status()}"), 0, 200)];
        }

        return ['ok' => true, 'ref' => (string) ($r->json('MessageID') ?: $r->json('TransactionID'))];
    }
}
