<?php

namespace App\Modulos\Web\Services;

use App\Models\User;
use App\Modulos\Api\Services\Webhooks as DestinosApi;
use App\Modulos\Int\Services\Adaptadores;
use App\Modulos\Int\Services\Conectores;
use App\Modulos\Int\Services\Credenciales;
use App\Modulos\Int\Services\Webhooks;
use App\Modulos\Web\Services\Proveedores\WooCommerce;
use App\Support\Events;
use App\Support\RuleError;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * WEB-09 Conexión con las tiendas: conectar cada tienda WooCommerce con su API REST (consumer key y secret, cifrados en
 * INT y que nunca vuelven al navegador), la dirección del webhook con su clave secreta (se muestra una sola vez), probar,
 * traer pedidos (la misma consulta de respaldo que corre cada 10 minutos), traer el catálogo y vincularlo por SKU
 * (WEB-02), y desconectar.
 */
final class Conexiones
{
    public const ESQUEMA_FIRMA = 'HMAC-SHA256 (X-WC-Webhook-Signature)';

    public const ESTADOS = [
        'SIN_CONECTAR' => 'Sin conectar', 'PRUEBA' => 'De prueba', 'SIN_CLAVES' => 'Faltan las claves', 'DESCONECTADA' => 'Desconectada',
        'CON_ERROR' => 'Con error', 'CONECTADA' => 'Conectada',
    ];

    public static function pantalla(User $u): array
    {
        $tiendas = Base::tiendasDe($u);
        $ids = array_map(fn ($s) => $s->id, $tiendas);
        $hoy = now('America/Lima')->startOfDay()->utc();
        $bandeja = DB::table('web_order_inbox')->whereIn('store_id', $ids ?: ['00000000-0000-0000-0000-000000000000']);
        $porTienda = (clone $bandeja)->selectRaw('store_id, count(*) n, count(*) filter (where received_at >= ?) hoy', [$hoy])->groupBy('store_id')->get()->keyBy('store_id');
        $ultimaRevision = DB::table('web_sync_runs')->whereIn('store_id', $ids ?: ['00000000-0000-0000-0000-000000000000'])->where('kind', 'ORDERS')
            ->selectRaw('store_id, max(started_at) at')->groupBy('store_id')->pluck('at', 'store_id');
        $marcas = DB::table('brands')->pluck('name', 'id');

        $filas = array_map(function ($s) use ($porTienda, $ultimaRevision, $marcas) {
            $c = $s->connector_id ? DB::table('integration_connectors')->where('id', $s->connector_id)->first() : null;
            $ep = $s->webhook_endpoint_id ? DB::table('webhook_endpoints')->where('id', $s->webhook_endpoint_id)->first() : null;

            return [
                'id' => $s->id, 'name' => $s->name, 'url' => $s->url, 'marca' => $marcas[$s->brand_id] ?? '—', 'status' => $s->status,
                'estado_tienda' => Base::ESTADOS_TIENDA[$s->status] ?? $s->status,
                'conexion' => self::estado($c), 'conexion_nombre' => self::ESTADOS[self::estado($c)],
                'prueba' => $c && WooCommerce::dePrueba($c),
                'ultima_respuesta' => $c->last_ok_at ?? null, 'ultimo_error' => $c && $c->last_error_at && (! $c->last_ok_at || $c->last_error_at > $c->last_ok_at) ? $c->last_error : null,
                'webhook_url' => $ep?->url, 'webhook_con_clave' => $ep && str_starts_with((string) $ep->secret_enc, 'enc:v2:'),
                'webhook_ultimo' => $ep?->last_received_at, 'ultima_revision' => $ultimaRevision[$s->id] ?? null,
                'pedidos' => (int) ($porTienda[$s->id]->n ?? 0), 'pedidos_hoy' => (int) ($porTienda[$s->id]->hoy ?? 0),
                'sync_orders' => (bool) $s->sync_orders,
            ];
        }, $tiendas);

        $nombres = collect($tiendas)->pluck('name', 'id');

        return [
            'tiendas' => $filas,
            'cifras' => [
                'tiendas' => count($filas),
                'conectadas' => collect($filas)->whereIn('conexion', ['CONECTADA', 'PRUEBA'])->count(),
                'con_error' => collect($filas)->where('conexion', 'CON_ERROR')->count(),
                'hoy' => collect($filas)->sum('pedidos_hoy'),
                'por_procesar' => (clone $bandeja)->where('status', 'RECEIVED')->count(),
                'con_error_pedidos' => (clone $bandeja)->where('status', 'ERROR')->count(),
            ],
            'ultimos' => (clone $bandeja)->orderByDesc('received_at')->limit(30)
                ->get(['id', 'store_id', 'external_order_id', 'received_at', 'source', 'status', 'duplicates', 'error_code', 'customer_name', 'total', DB::raw("payload->>'status' as woo_status")])
                ->map(fn ($x) => [
                    'id' => $x->id, 'tienda' => $nombres[$x->store_id] ?? '—', 'store_id' => $x->store_id, 'pedido' => $x->external_order_id, 'received_at' => $x->received_at,
                    'llego_por' => $x->source === 'POLL' ? 'Revisión' : 'Webhook', 'woo_status' => $x->woo_status, 'en_la_tienda' => self::estadoWoo($x->woo_status),
                    'status' => $x->status, 'estado' => Base::ESTADOS_BANDEJA[$x->status] ?? $x->status, 'repetidos' => (int) $x->duplicates,
                    'error' => $x->error_code ? (Base::ERRORES[$x->error_code] ?? $x->error_code) : null, 'cliente' => $x->customer_name, 'total' => (float) $x->total,
                ])->values(),
            'estados' => collect(self::ESTADOS)->map(fn ($l, $v) => ['value' => $v, 'label' => $l])->values(),
        ];
    }

    /**
     * Conecta (o actualiza) la tienda: prueba con las claves nuevas antes de guardarlas; si la tienda no responde, no
     * queda nada guardado. Devuelve lo que respondió la tienda, la dirección del webhook y, si se acaba de crear o cambiar,
     * la clave secreta (única vez que se muestra).
     */
    public static function conectar(string $storeId, array $d, User $u): array
    {
        $s = Base::tiendaDe($u, $storeId);
        $url = rtrim(DestinosApi::validarUrl($d['url']), '/');
        self::hostPublico($url);
        $c = $s->connector_id ? Conectores::fila($s->connector_id) : null;
        $tieneClaves = $c && Credenciales::secreto($c->id, 'consumer_key') && Credenciales::secreto($c->id, 'consumer_secret');
        $dePrueba = $c && WooCommerce::dePrueba($c);
        // GC-10 #149: las claves guardadas son de esa tienda; si cambia el sitio, hay que pegarlas de nuevo y nunca se
        // envían las anteriores al sitio nuevo.
        $urlAntes = $c ? ((json_decode((string) $c->config, true) ?: [])['store_url'] ?? $s->url) : $s->url;
        $otroSitio = $urlAntes && strtolower((string) parse_url($urlAntes, PHP_URL_HOST)) !== strtolower((string) parse_url($url, PHP_URL_HOST));
        if ($tieneClaves && $otroSitio && (empty($d['consumer_key']) || empty($d['consumer_secret']))) {
            RuleError::fail('RN-WEB-10', 'Cambiaste el sitio de la tienda: pega la consumer key y el consumer secret de la tienda nueva (las guardadas no se envían a otro sitio).');
        }
        if (! $dePrueba && ! $tieneClaves && (empty($d['consumer_key']) || empty($d['consumer_secret']))) {
            RuleError::fail('RN-WEB-10', 'Pega la consumer key (ck_…) y el consumer secret (cs_…) de la API REST de la tienda.');
        }

        try {
            return DB::transaction(function () use ($s, $url, $c, $d, $u) {
                if (! $c) {
                    $id = DB::table('integration_connectors')->insertGetId([
                        'code' => mb_substr('WOO-'.$s->code, 0, 40), 'name' => "WooCommerce · {$s->name}", 'kind' => 'COMMERCE', 'interface' => 'CommerceProvider',
                        'provider' => 'WOOCOMMERCE', 'adapter' => 'WooCommerceRestAdapter', 'environment' => 'PRODUCTION', 'owner_module' => 'WEB',
                        'brand_id' => $s->brand_id, 'status' => 'ACTIVE', 'config' => json_encode(['store_url' => $url, 'api_version' => 'wc/v3']),
                        'consecutive_failures' => 0, 'latency_ms' => 0, 'errors' => '[]', 'simulate_down' => false, 'created_at' => now(), 'updated_at' => now(),
                    ], 'id');
                    DB::table('web_stores')->where('id', $s->id)->update(['connector_id' => $id]);
                    $c = Conectores::fila($id);
                } else {
                    $cfg = json_decode((string) $c->config, true) ?: [];
                    DB::table('integration_connectors')->where('id', $c->id)->update(['config' => json_encode(['store_url' => $url] + $cfg), 'status' => 'ACTIVE', 'updated_at' => now()]);
                    $c = Conectores::fila($c->id);
                }
                DB::table('web_stores')->where('id', $s->id)->update(['url' => mb_substr($url, 0, 80)]);
                foreach (['consumer_key', 'consumer_secret'] as $nombre) {
                    if (! empty($d[$nombre])) {
                        $vigente = DB::table('integration_credentials')->where('connector_id', $c->id)->where('name', $nombre)->where('status', 'ACTIVE')->value('id');
                        $vigente ? Credenciales::rotar($vigente, ['secret' => $d[$nombre]], $u) : Credenciales::cargar(['connector_id' => $c->id, 'name' => $nombre, 'secret' => $d[$nombre]], $u);
                    }
                }

                // Probar con lo que se acaba de guardar: si falla, se deshace todo.
                $p = Adaptadores::probar($c);
                if ($p['ok'] !== true) {
                    throw new ConexionFallida($p['mensaje'] ?: ($p['error'] ?? 'La tienda no respondió.'));
                }
                try {
                    $r = WooCommerce::resumen($c, $s);
                } catch (\Throwable $e) {
                    throw new ConexionFallida(mb_substr($e->getMessage(), 0, 250));
                }

                // La dirección del webhook y su clave secreta.
                $ep = $s->webhook_endpoint_id ? DB::table('webhook_endpoints')->where('id', $s->webhook_endpoint_id)->first() : null;
                if (! $ep) {
                    $token = Str::random(32);
                    $epId = DB::table('webhook_endpoints')->insertGetId([
                        'connector_id' => $c->id, 'name' => "WooCommerce · pedidos de {$s->name}", 'owner_module' => 'WEB', 'token' => $token, 'url' => Webhooks::url($token),
                        'signature_scheme' => self::ESQUEMA_FIRMA, 'secret_enc' => '', 'status' => 'ACTIVE', 'received_count' => 0, 'created_at' => now(), 'updated_at' => now(),
                    ], 'id');
                    DB::table('web_stores')->where('id', $s->id)->update(['webhook_endpoint_id' => $epId]);
                    $ep = DB::table('webhook_endpoints')->where('id', $epId)->first();
                }
                $clave = null;
                if (! empty($d['webhook_secret']) || ! str_starts_with((string) $ep->secret_enc, 'enc:v2:')) {
                    $clave = ! empty($d['webhook_secret']) ? $d['webhook_secret'] : Str::random(40);
                    Webhooks::cargarSecreto($ep->id, $clave, $u);
                }
                Conectores::reportar($c->id, true);
                $msg = "Conectada: la tienda respondió con {$r['productos']} productos".($r['moneda'] ? " en {$r['moneda']}" : '').'.';
                DB::table('web_stores')->where('id', $s->id)->update(['last_test_at' => now(), 'last_test_ok' => true, 'last_test_msg' => mb_substr($msg, 0, 255)]);
                Base::anotar('web_stores', $s->id, ['user' => $u->name, 'detail' => 'Conexión con WooCommerce guardada (WEB-09)']);
                Events::emit('web_store.connected', 'web_stores', $s->id, ['by' => $u->id, 'connector' => $c->code]);

                return ['ok' => true, 'productos' => $r['productos'], 'moneda' => $r['moneda'], 'webhook_url' => $ep->url, 'webhook_secret' => $clave, 'mensaje' => $msg];
            });
        } catch (ConexionFallida $e) {
            DB::table('web_stores')->where('id', $s->id)->update(['last_test_at' => now(), 'last_test_ok' => false, 'last_test_msg' => mb_substr('No se pudo conectar: '.$e->getMessage(), 0, 255)]);
            RuleError::fail('RN-WEB-10', 'La tienda no respondió con esas claves, no se guardó nada: '.$e->getMessage());
        }
    }

    /** «Traer pedidos»: la consulta de respaldo de pedidos cambiados, la misma que corre cada 10 minutos. */
    public static function traerPedidos(string $storeId, User $u): array
    {
        $s = Base::tiendaDe($u, $storeId);
        $r = Sincronizacion::correr($s->id, 'ORDERS', 'MANUAL', null, $u);

        return ['corrida' => $r->number, 'estado' => $r->status, 'pedidos' => (int) $r->items_ok, 'fallidos' => (int) $r->items_failed, 'detalle' => $r->detail];
    }

    /**
     * «Traer productos»: lee el catálogo de la tienda y lo vincula por SKU con las variantes activas de las marcas de la
     * tienda. Lo que no coincide queda «sin vincular» en WEB-02 para vincularlo a mano. Lo ya vinculado no se toca.
     */
    public static function traerProductos(string $storeId, User $u): array
    {
        $s = Base::tiendaDe($u, $storeId);
        $c = $s->connector_id ? Conectores::fila($s->connector_id) : null;
        if (! $c || ($c->status === 'DISABLED')) {
            RuleError::fail('RN-WEB-10', "{$s->name} no está conectada: conéctala primero.");
        }
        try {
            $items = WooCommerce::catalogo($c, $s);
        } catch (\Throwable $e) {
            Conectores::reportar($c->id, false, mb_substr($e->getMessage(), 0, 255));
            RuleError::fail('RN-WEB-10', 'La tienda no respondió: '.mb_substr($e->getMessage(), 0, 200));
        }
        $sinSku = 0;
        $vinculados = 0;
        $porVincular = 0;
        $variantes = DB::table('product_variants as v')->join('products as p', 'p.id', '=', 'v.product_id')
            ->whereIn('v.brand_id', array_values(array_unique(array_merge((array) $s->brands, [$s->brand_id]))))->where('v.status', 'ACTIVE')->where('v.sellable', true)
            ->get(['v.id', 'v.sku', 'v.brand_id', 'v.web_publishable', 'p.web_publishable as producto_web', 'p.status as producto_estado'])
            ->keyBy(fn ($v) => mb_strtoupper(trim($v->sku)));

        DB::transaction(function () use ($items, $s, $u, $variantes, &$sinSku, &$vinculados, &$porVincular) {
            foreach ($items as $i) {
                $k = mb_strtoupper(trim($i['sku']));
                if ($k === '' || mb_strlen($k) > 40) {
                    $sinSku++;

                    continue;
                }
                $ex = DB::table('web_product_mappings')->where('store_id', $s->id)->whereRaw('upper(sku) = ?', [$k])->lockForUpdate()->first();
                $remoto = ['woo_product_id' => $i['product_id'], 'woo_variation_id' => $i['variation_id'], 'woo_name' => mb_substr($i['name'] ?: $k, 0, 80),
                    'web_status' => mb_substr($i['status'] ?: 'publish', 0, 20), 'remote_missing' => false, 'updated_at' => now()];
                $v = $variantes[$k] ?? null;
                if ($ex) {
                    $fila = $remoto;
                    if ($ex->status !== 'LINKED' && $ex->variant_id) {
                        $fila['status'] = 'LINKED';
                    }
                    DB::table('web_product_mappings')->where('id', $ex->id)->update($fila);
                    $ex->variant_id ? $vinculados++ : $porVincular++;

                    continue;
                }
                if ($v) {
                    $id = DB::table('web_product_mappings')->insertGetId($remoto + ['store_id' => $s->id, 'sku' => $k, 'variant_id' => $v->id, 'brand_id' => $v->brand_id,
                        'status' => 'LINKED', 'publish' => Base::publicable($v), 'linked_at' => now(), 'linked_by' => mb_substr($u->name, 0, 40), 'history' => '[]', 'created_at' => now()], 'id');
                    Base::anotar('web_product_mappings', $id, ['user' => $u->name, 'detail' => 'Vinculado por SKU al traer el catálogo de la tienda (WEB-09)']);
                    $vinculados++;
                } else {
                    DB::table('web_product_mappings')->insert($remoto + ['store_id' => $s->id, 'sku' => $k, 'variant_id' => null, 'brand_id' => $s->brand_id,
                        'status' => 'UNLINKED', 'publish' => false, 'history' => '[]', 'created_at' => now()]);
                    $porVincular++;
                }
            }
        });
        Conectores::reportar($c->id, true);
        Events::emit('web_store.catalog_imported', 'web_stores', $s->id, ['by' => $u->id, 'items' => count($items), 'linked' => $vinculados, 'unlinked' => $porVincular]);

        return ['productos' => count($items), 'vinculados' => $vinculados, 'por_vincular' => $porVincular, 'sin_sku' => $sinSku];
    }

    /** Desconectar: se revocan las claves y se desactiva el conector; los pedidos dejan de entrar y el stock deja de enviarse. */
    public static function desconectar(string $storeId, string $motivo, User $u): void
    {
        $s = Base::tiendaDe($u, $storeId);
        $c = $s->connector_id ? Conectores::fila($s->connector_id) : null;
        if (! $c || $c->status === 'DISABLED') {
            RuleError::fail('RN-WEB-10', "{$s->name} ya está desconectada.");
        }
        DB::transaction(function () use ($s, $c, $motivo, $u) {
            foreach (DB::table('integration_credentials')->where('connector_id', $c->id)->where('status', 'ACTIVE')->pluck('id') as $k) {
                Credenciales::revocar($k, 'Tienda desconectada en WEB-09: '.$motivo, $u);
            }
            Conectores::cambiarEstado($c->id, false, 'Tienda desconectada en WEB-09: '.$motivo, $u);
            Base::anotar('web_stores', $s->id, ['user' => $u->name, 'detail' => 'Desconectada de WooCommerce: '.$motivo]);
            Events::emit('web_store.disconnected', 'web_stores', $s->id, ['by' => $u->id, 'reason' => $motivo]);
        });
    }

    private static function estado(?object $c): string
    {
        if (! $c) {
            return 'SIN_CONECTAR';
        }
        if ($c->status === 'DISABLED') {
            return 'DESCONECTADA';
        }
        if (WooCommerce::dePrueba($c)) {
            return 'PRUEBA';
        }
        if (DB::table('integration_credentials')->where('connector_id', $c->id)->where('status', 'ACTIVE')->whereIn('name', ['consumer_key', 'consumer_secret'])->distinct()->count('name') < 2) {
            return 'SIN_CLAVES';
        }
        if ($c->last_error_at && (! $c->last_ok_at || $c->last_error_at > $c->last_ok_at)) {
            return 'CON_ERROR';
        }

        return 'CONECTADA';
    }

    private static function estadoWoo(?string $s): string
    {
        return ['pending' => 'Pago pendiente', 'processing' => 'En proceso', 'on-hold' => 'En espera', 'completed' => 'Completado', 'cancelled' => 'Cancelado',
            'refunded' => 'Reembolsado', 'failed' => 'Fallido', 'checkout-draft' => 'Borrador'][$s] ?? ($s ?: '—');
    }

    /** La tienda debe estar en internet: si su dominio resuelve a una IP privada o local, no se le envían las claves. */
    private static function hostPublico(string $url): void
    {
        $host = DestinosApi::hostDe($url);
        $ips = filter_var($host, FILTER_VALIDATE_IP) ? [$host] : (@gethostbynamel($host) ?: []);
        foreach ($ips as $ip) {
            if (DestinosApi::esIpPrivada($ip)) {
                RuleError::fail('RN-WEB-10', "{$host} apunta a una dirección privada ({$ip}): la tienda debe estar publicada en internet.");
            }
        }
    }
}

/** La tienda no respondió con las claves nuevas: se deshace lo guardado. */
final class ConexionFallida extends \RuntimeException {}
