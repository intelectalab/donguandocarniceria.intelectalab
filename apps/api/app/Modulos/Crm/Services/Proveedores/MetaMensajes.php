<?php

namespace App\Modulos\Crm\Services\Proveedores;

/**
 * Adaptador de Messenger e Instagram (API de mensajes de Meta, con la página de Facebook a la que está vinculada la
 * cuenta profesional de Instagram).
 *
 * Qué necesita para conectar:
 *  - En Integraciones › Credenciales del conector: «access_token» (token de la página, con pages_messaging e
 *    instagram_manage_messages aprobados) y «verify_token» (la frase que se pone en Meta al registrar el webhook).
 *  - En Integraciones › Webhooks: el secreto de firma = el «App Secret» de la app de Meta.
 *  - En CRM › Números y cuentas: el «ID de la página» (Messenger) o el «ID de la cuenta de Instagram».
 *
 * Envía con POST /me/messages (el token de la página decide la página). La respuesta trae el id del mensaje (mid), que
 * queda como referencia del proveedor para los avisos de entrega.
 */
final class MetaMensajes extends MetaGraph
{
    private const ARCHIVOS = ['IMAGE' => 'image', 'AUDIO' => 'audio', 'VIDEO' => 'video', 'DOCUMENT' => 'file'];

    public function probar(object $c): array
    {
        if (self::dePrueba($c)) {
            return $c->simulate_down ? ['ok' => false, 'error' => 'HTTP 503 Service Unavailable: Meta no respondió'] : ['ok' => true];
        }
        try {
            $r = self::http($c)->get(self::url($c, 'me'), ['fields' => 'id,name']);

            return $r->successful() ? ['ok' => true] : ['ok' => false, 'error' => self::error($r)];
        } catch (\Throwable $e) {
            return ['ok' => false, 'error' => mb_substr($e->getMessage(), 0, 200)];
        }
    }

    public function enviar(object $c, object $m): array
    {
        try {
            $r = self::http($c)->post(self::url($c, 'me/messages'), self::cuerpo(self::contenido($m)));
            if (! $r->successful()) {
                return ['ok' => false, 'error' => self::error($r)];
            }
            $mid = $r->json('message_id');

            return $mid ? ['ok' => true, 'ref' => (string) $mid] : ['ok' => false, 'error' => 'Meta aceptó la llamada pero no devolvió el id del mensaje.'];
        } catch (\Throwable $e) {
            return ['ok' => false, 'error' => mb_substr($e->getMessage(), 0, 200)];
        }
    }

    /** Respuesta dentro de la ventana de 24 h (messaging_type RESPONSE): texto o archivo por enlace. */
    public static function cuerpo(array $p): array
    {
        $para = trim((string) ($p['to'] ?? ''));
        if (! preg_match('/^\d{5,40}$/', $para)) {
            throw new \RuntimeException('El identificador del cliente en Meta no es válido.');
        }
        $base = ['recipient' => ['id' => $para], 'messaging_type' => 'RESPONSE'];
        if (isset($p['media']['url'])) {
            if (! str_starts_with((string) $p['media']['url'], 'https://')) {
                throw new \RuntimeException('El archivo se envía por un enlace https.');
            }
            $clase = self::ARCHIVOS[strtoupper((string) ($p['media']['kind'] ?? $p['type'] ?? ''))] ?? 'file';

            return $base + ['message' => ['attachment' => ['type' => $clase, 'payload' => ['url' => $p['media']['url'], 'is_reusable' => false]]]];
        }
        $texto = trim((string) ($p['text'] ?? ''));
        if ($texto === '') {
            throw new \RuntimeException('El mensaje está vacío.');
        }

        return $base + ['message' => ['text' => mb_substr($texto, 0, 2000)]];
    }
}
