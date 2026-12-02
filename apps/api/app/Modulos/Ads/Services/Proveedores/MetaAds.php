<?php

namespace App\Modulos\Ads\Services\Proveedores;

use App\Modulos\Crm\Services\Proveedores\MetaGraph;

/**
 * Gasto de Meta Ads (Facebook e Instagram) con la Marketing API: /act_{cuenta}/insights a nivel de anuncio.
 *
 * Qué necesita: en Credenciales del conector, «access_token» (token de un usuario del sistema del Business Manager con
 * ads_read sobre las cuentas). En ADS › Cuentas publicitarias, el identificador de cada cuenta es su número (act_…).
 * La versión de la Graph API se cambia con «graph_version» en la configuración del conector.
 */
final class MetaAds extends MetaGraph
{
    /** Acciones que cuentan como lead y como compra, en orden de preferencia (se toma la primera que venga). */
    private const LEADS = ['lead', 'onsite_conversion.lead_grouped', 'onsite_conversion.messaging_conversation_started_7d'];

    private const COMPRAS = ['purchase', 'offsite_conversion.fb_pixel_purchase', 'onsite_conversion.purchase'];

    public static function probar(object $c): array
    {
        $r = self::http($c)->get(self::url($c, 'me/adaccounts'), ['fields' => 'account_id', 'limit' => 1]);

        return $r->successful() ? ['ok' => true] : ['ok' => false, 'error' => self::error($r)];
    }

    public static function gasto(object $c, object $cuenta, string $fecha): array
    {
        $id = preg_replace('/^act_/', '', trim((string) $cuenta->external_id));
        if (! preg_match('/^\d{5,20}$/', $id)) {
            throw new \RuntimeException("La cuenta {$cuenta->name} debe tener como identificador el número de la cuenta publicitaria de Meta (act_…).");
        }
        $url = self::url($c, "act_{$id}/insights");
        $params = ['level' => 'ad', 'time_range' => json_encode(['since' => $fecha, 'until' => $fecha]), 'time_increment' => 1,
            'fields' => 'campaign_id,ad_id,spend,impressions,clicks,actions', 'limit' => 500];
        $filas = [];
        for ($pagina = 0; $url && $pagina < 40; $pagina++) {
            $r = self::http($c)->get($url, $params);
            if (! $r->successful()) {
                throw new \RuntimeException(self::error($r));
            }
            foreach ((array) $r->json('data', []) as $x) {
                $acciones = collect($x['actions'] ?? [])->pluck('value', 'action_type');
                $filas[] = ['campaign' => (string) ($x['campaign_id'] ?? ''), 'ad' => (string) ($x['ad_id'] ?? ''), 'spend' => (float) ($x['spend'] ?? 0),
                    'impressions' => (int) ($x['impressions'] ?? 0), 'clicks' => (int) ($x['clicks'] ?? 0),
                    'leads' => self::primera($acciones, self::LEADS), 'conversions' => self::primera($acciones, self::COMPRAS)];
            }
            // La página siguiente solo si es de la misma Graph API (nunca se sigue a otra dirección con el token).
            $sig = (string) $r->json('paging.next', '');
            $url = str_starts_with($sig, self::API.'/') ? $sig : null;
            $params = [];
        }

        return $filas;
    }

    private static function primera($acciones, array $tipos): float
    {
        foreach ($tipos as $t) {
            if (isset($acciones[$t])) {
                return (float) $acciones[$t];
            }
        }

        return 0.0;
    }
}
