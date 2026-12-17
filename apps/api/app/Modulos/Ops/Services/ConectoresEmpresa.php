<?php

namespace App\Modulos\Ops\Services;

use App\Modulos\Int\Services\Catalogo;
use App\Modulos\Int\Services\Conectores;
use App\Modulos\Int\Services\Webhooks;
use App\Support\Events;
use App\Support\RuleError;
use App\Support\TenantContext;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * OPS-03 pestaña «Conectores» de la ficha de la empresa: la consola ve los conectores de una empresa y le crea uno nuevo.
 *
 * Desde la pantalla de la empresa (INT-01) no se crean conectores; si falta uno, lo pide al soporte de la plataforma
 * y la consola lo crea aquí. El conector nace «Por configurar»: no sale a internet ni envía nada hasta que la empresa
 * carga sus credenciales y lo activa desde su ficha (INT-02). La consola no ve ni carga secretos.
 *
 * Se lee y escribe con el contexto de la empresa (RLS), como el alta de empresa; al terminar la consola vuelve a no
 * tener empresa.
 */
final class ConectoresEmpresa
{
    public static function lista(string $tenant): array
    {
        $t = self::empresa($tenant);

        return self::dentro($t, fn () => [
            'data' => Conectores::lista()['data'],
            'marcas' => DB::table('brands')->orderBy('sort_order')->get(['id', 'name']),
            'locales' => DB::table('establishments')->orderBy('name')->get(['id', 'name']),
            'proveedores' => Catalogo::opciones(),
        ]);
    }

    /** Crea un conector «Por configurar» en la empresa. Entorno de prueba = adaptador falso, que nunca sale a internet. */
    public static function crear(string $tenant, array $d, array $quien): array
    {
        Consola::exigir($quien, 'connectors.manage');
        $t = self::empresa($tenant);
        $proveedor = $d['provider'];
        if (! Catalogo::existe($proveedor)) {
            RuleError::fail('RN-INT-01', 'Elige un proveedor de la lista.');
        }
        [$nombreProveedor, $tipo, $adaptador, $modulo, $prefijo, $alcance] = Catalogo::PROVEEDORES[$proveedor];
        $prueba = $d['environment'] === 'SANDBOX';
        $nombre = trim($d['name']);
        $marca = $d['brand_id'] ?? null;
        $local = $d['establishment_id'] ?? null;

        $fila = self::dentro($t, function () use ($proveedor, $tipo, $adaptador, $modulo, $prefijo, $alcance, $prueba, $nombre, $marca, $local, $quien) {
            return DB::transaction(function () use ($proveedor, $tipo, $adaptador, $modulo, $prefijo, $alcance, $prueba, $nombre, $marca, $local, $quien) {
                if ($marca && ! DB::table('brands')->where('id', $marca)->exists()) {
                    RuleError::fail('RN-INT-01', 'Esa marca no es de esta empresa.');
                }
                if ($local && ! DB::table('establishments')->where('id', $local)->exists()) {
                    RuleError::fail('RN-INT-01', 'Ese local no es de esta empresa.');
                }
                $entorno = $prueba ? 'SANDBOX' : 'PRODUCTION';
                // Los de toda la empresa (correo, SIRE, mapas, anuncios…) van uno por entorno, marca y local;
                // los de mensajería, tienda, pagos y balanzas pueden ser varios (un número de WhatsApp por conector).
                if ($alcance === 'EMPRESA' && DB::table('integration_connectors')->where('provider', $proveedor)->where('environment', $entorno)
                    ->where(fn ($q) => $marca ? $q->where('brand_id', $marca) : $q->whereNull('brand_id'))
                    ->where(fn ($q) => $local ? $q->where('establishment_id', $local) : $q->whereNull('establishment_id'))->exists()) {
                    RuleError::fail('RN-INT-01', 'La empresa ya tiene ese conector en ese entorno: configúralo desde su ficha en lugar de crear otro.');
                }
                $base = $prefijo.($prueba ? '-SBX' : '');
                $codigo = $base;
                for ($n = 2; DB::table('integration_connectors')->where('code', $codigo)->exists(); $n++) {
                    $codigo = "{$base}-{$n}";
                }
                $id = (string) DB::table('integration_connectors')->insertGetId([
                    'code' => $codigo, 'name' => $nombre, 'kind' => $tipo, 'interface' => \App\Modulos\Int\Services\Adaptadores::TIPOS[$tipo][1],
                    'provider' => $proveedor, 'adapter' => $prueba ? 'FAKE' : $adaptador, 'environment' => $entorno, 'owner_module' => $modulo,
                    'brand_id' => $marca, 'establishment_id' => $local, 'status' => 'PENDING', 'config' => '{}', 'consecutive_failures' => 0,
                    'errors' => '[]', 'latency_ms' => 0, 'status_reason' => 'Creado desde la consola por '.$quien['full_name'],
                    'created_at' => now(), 'updated_at' => now(),
                ], 'id');
                // Los que reciben avisos llevan su webhook de entrada; el secreto lo carga la empresa («Cargar secreto»).
                if ($w = Catalogo::WEBHOOK[$proveedor] ?? null) {
                    $token = Str::random(32);
                    DB::table('webhook_endpoints')->insert([
                        'connector_id' => $id, 'name' => mb_substr($w[0].($prueba ? ' (prueba)' : ''), 0, 80), 'owner_module' => $modulo, 'token' => $token,
                        'url' => Webhooks::url($token), 'signature_scheme' => $w[1], 'secret_enc' => '', 'status' => 'ACTIVE', 'received_count' => 0,
                        'created_at' => now(), 'updated_at' => now(),
                    ]);
                }
                Events::emit('connector.created', 'integration_connectors', $id, ['by_platform_user' => $quien['id'], 'by_name' => $quien['full_name'],
                    'provider' => $proveedor, 'environment' => $entorno]);

                return ['id' => $id, 'code' => $codigo];
            });
        });

        Consola::bitacora('CONNECTOR_CREATED', $quien, ['tenant' => $t['id'], 'entity' => 'integration_connectors', 'entity_id' => $fila['id'],
            'reason' => "Conector {$nombreProveedor}".($prueba ? ' de prueba' : '').": {$nombre}",
            'detail' => ['code' => $fila['code'], 'provider' => $proveedor, 'environment' => $prueba ? 'SANDBOX' : 'PRODUCTION']]);

        return $fila + ['status' => 'PENDING'];
    }

    private static function empresa(string $tenant): array
    {
        return TenantContext::find($tenant) ?? abort(response()->json(['message' => 'No encontrado.', 'code' => 'NOT_FOUND'], 404));
    }

    /** Corre $fn con el contexto de la empresa (RLS) y deja la consola como estaba. */
    private static function dentro(array $t, callable $fn): mixed
    {
        $previo = TenantContext::tenant();
        TenantContext::set($t);
        try {
            return $fn();
        } finally {
            $previo ? TenantContext::set($previo) : TenantContext::platform();
        }
    }
}
