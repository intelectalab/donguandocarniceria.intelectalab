<?php

namespace App\Modulos\Int\Services\Proveedores;

use Illuminate\Support\Facades\DB;

/** Lo común de los proveedores que solo empujan avisos firmados (GPS, empresas de delivery). */
final class Avisos
{
    /** «Probar conexión» de un proveedor que solo empuja: su endpoint activo y con secreto de firma cargado. */
    public static function endpointListo(object $c, string $quien): array
    {
        $ep = DB::table('webhook_endpoints')->where('connector_id', $c->id)->where('status', 'ACTIVE')->orderByDesc('created_at')->first(['secret_enc', 'last_received_at']);
        if (! $ep) {
            return ['ok' => false, 'error' => "Crea el endpoint de avisos de este conector en Integraciones › Webhooks y dale su URL a {$quien}."];
        }
        if (! str_starts_with((string) $ep->secret_enc, 'enc:v2:')) {
            return ['ok' => false, 'error' => "Carga el secreto de firma del endpoint (el mismo que configures en {$quien}): sin él los avisos se rechazan."];
        }

        return ['ok' => true];
    }
}
