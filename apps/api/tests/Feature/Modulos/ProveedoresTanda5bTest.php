<?php

namespace Tests\Feature\Modulos;

use App\Modulos\Del\Services\Seguimiento;
use App\Modulos\Int\Services\Adaptadores;
use App\Support\TenantContext;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

/**
 * Tanda 5b: avisos firmados de la granja (envíos a GRJ), del GPS de la flota (posiciones de la ruta) y de las empresas de
 * delivery (estados como evento y aviso). Solo la parte de Integraciones: GRJ y DEL se usan por sus funciones públicas.
 */
class ProveedoresTanda5bTest extends TestCase
{
    private const ADMIN = 'lccahuana@donguando.pe';

    private const SECRETO = 'secreto_de_firma_de_prueba_0123456789';

    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo(Carbon::parse('2026-10-10 12:00', 'America/Lima'));
    }

    private function enEmpresa(callable $f): mixed
    {
        TenantContext::set(['id' => DB::table('tenants')->where('short', 'Don Guando')->value('id')]);
        TenantContext::setUser(DB::table('users')->where('email', self::ADMIN)->value('id'));
        try {
            return $f();
        } finally {
            TenantContext::set(null);
        }
    }

    /** El endpoint de avisos del conector, con el secreto de firma cargado. Devuelve [conector, token]. */
    private function endpoint(string $codigo, string $modulo): array
    {
        return $this->enEmpresa(function () use ($codigo, $modulo) {
            $c = DB::table('integration_connectors')->where('code', $codigo)->first();
            DB::table('integration_connectors')->where('id', $c->id)->update(['status' => 'ACTIVE']);
            $token = 'Prueba'.bin2hex(random_bytes(12));
            DB::table('webhook_endpoints')->where('connector_id', $c->id)->update(['status' => 'DISABLED']);
            DB::table('webhook_endpoints')->insert(['connector_id' => $c->id, 'name' => "{$c->name} prueba", 'owner_module' => $modulo, 'token' => $token, 'url' => "/api/hooks/{$token}",
                'signature_scheme' => 'HMAC_SHA256', 'secret_enc' => 'enc:v2:'.Crypt::encryptString(self::SECRETO), 'status' => 'ACTIVE', 'received_count' => 0,
                'created_at' => now(), 'updated_at' => now()]);

            return [DB::table('integration_connectors')->where('id', $c->id)->first(), $token];
        });
    }

    private function aviso(string $token, array $cuerpo, string $secreto = self::SECRETO): \Illuminate\Testing\TestResponse
    {
        $crudo = json_encode($cuerpo);
        TenantContext::set(null);

        return $this->call('POST', "/api/hooks/{$token}", [], [], [], ['CONTENT_TYPE' => 'application/json', 'HTTP_X_SIGNATURE' => hash_hmac('sha256', $crudo, $secreto)], $crudo);
    }

    public function test_granja_manda_el_envio_firmado_y_llega_a_grj_una_sola_vez(): void
    {
        [$c, $token] = $this->endpoint('GRJ-API', 'GRJ');
        $envio = ['event' => 'dispatch.created', 'data' => ['farm_tenant' => 'granja-donguando', 'document_type' => 'NTI', 'document_number' => 'NI01-009001',
            'dispatched_at' => '2026-10-10 06:30', 'lines' => [['item_code' => 'GR-CUY-CAN', 'item_name' => 'Cuy en canal', 'lot_code' => 'GDG-G01-L2690', 'qty' => 100,
                'weight_kg' => 75, 'unit_price' => 24, 'origin' => ['galpon' => 'Galpón 1']]], 'signature_valid' => false, 'source' => 'MANUAL']];

        $this->aviso($token, $envio, 'otro-secreto')->assertStatus(401);
        $this->aviso($token, $envio)->assertOk()->assertJsonPath('status', 'PROCESSED');
        $this->aviso($token, $envio)->assertOk()->assertJsonPath('duplicate', true);
        $this->enEmpresa(function () {
            $d = DB::table('farm_dispatches')->where('farm_document_number', 'NI01-009001')->get();
            $this->assertCount(1, $d);
            // Solo pasan los campos conocidos: «signature_valid» o «source» del cuerpo no cambian cómo lo trata GRJ.
            $this->assertSame('WEBHOOK', $d[0]->source);
            $this->assertNotSame('ERROR', $d[0]->status);
            $this->assertSame(1, DB::table('farm_dispatch_lines')->where('dispatch_id', $d[0]->id)->count());
        });

        // Un envío con un tipo de documento que no existe queda fallido con el motivo, sin tocar GRJ.
        $malo = $envio;
        $malo['data']['document_type'] = 'BOLETA';
        $malo['data']['document_number'] = 'NI01-009002';
        $this->aviso($token, $malo)->assertOk()->assertJsonPath('status', 'FAILED');
        $this->enEmpresa(function () {
            $this->assertSame(0, DB::table('farm_dispatches')->where('farm_document_number', 'NI01-009002')->count());
            $this->assertStringContainsString('NTI o INVOICE', (string) DB::table('webhook_events')->where('status', 'FAILED')->orderByDesc('received_at')->value('last_error'));
        });
    }

    public function test_gps_guarda_las_posiciones_en_la_ruta_en_curso_por_placa(): void
    {
        [$c, $token] = $this->endpoint('GPS-FLOTA', 'DEL');
        $this->assertTrue($this->enEmpresa(fn () => Adaptadores::probar($c))['ok']);
        $ruta = $this->enEmpresa(fn () => DB::table('delivery_routes')->where('code', 'L1-HOY-FURG1')->value('id'));

        $this->aviso($token, ['positions' => [
            ['plate' => 'bxr 871', 'lat' => -12.0931, 'lng' => -77.0465, 'at' => '2026-10-10T11:55:00-05:00', 'speed_kmh' => 28, 'device_id' => 'IMEI-8615'],
            ['plate' => 'ZZZ-999', 'lat' => -12.1, 'lng' => -77.0, 'at' => '2026-10-10T11:55:00-05:00'],
            ['plate' => 'BXR-871', 'lat' => -12.2, 'lng' => -77.1, 'at' => '2026-10-01T09:58:00-05:00'],   // vieja: no se guarda
        ]])->assertOk()->assertJsonPath('status', 'PROCESSED');
        // Formato de Traccar.
        $this->aviso($token, ['position' => ['latitude' => -12.0700, 'longitude' => -77.0300, 'fixTime' => '2026-10-10T16:58:00Z', 'speed' => 10], 'device' => ['name' => 'MTA-123', 'uniqueId' => '35800']])
            ->assertOk()->assertJsonPath('status', 'PROCESSED');
        // Coordenadas fuera de rango: fallido, no se guarda nada.
        $this->aviso($token, ['plate' => 'BXR-871', 'lat' => 120, 'lng' => -77])->assertOk()->assertJsonPath('status', 'FAILED');

        $this->enEmpresa(function () use ($ruta) {
            $this->assertSame(1, DB::table('delivery_events')->where('route_id', $ruta)->where('event_type', 'POSITION')->where('device_id', 'IMEI-8615')->count());
            $p = Seguimiento::ultimaPosicion($ruta);
            $this->assertEqualsWithDelta(-12.0931, $p['lat'], 0.00001);
            $moto = DB::table('delivery_routes')->where('code', 'L1-HOY-MOTO1')->value('id');
            $this->assertEqualsWithDelta(-12.07, Seguimiento::ultimaPosicion($moto)['lat'], 0.00001);
            $this->assertStringContainsString('sin ruta en curso: ZZZ999', (string) DB::table('webhook_events')->where('status', 'PROCESSED')->orderBy('received_at')->get()->last(fn ($e) => str_contains((string) $e->result, 'sin ruta'))?->result);
        });
    }

    public function test_empresa_de_delivery_deja_evento_y_aviso_sin_cerrar_la_parada(): void
    {
        [$c, $token] = $this->endpoint('DLV-CO', 'DEL');
        [$parada, $pedido] = $this->enEmpresa(function () {
            $s = DB::table('delivery_stops as s')->join('delivery_routes as r', 'r.id', '=', 's.route_id')->join('sales_orders as o', 'o.id', '=', 's.order_id')
                ->where('r.mode', 'THIRD_PARTY')->orderByDesc('r.route_date')->first(['s.id', 's.status', 'o.number']);

            return [$s, $s->number];
        });

        $this->aviso($token, ['event_id' => 'dlv-1', 'order_number' => $pedido, 'status' => 'DELIVERED', 'tracking_code' => 'EXP-77812', 'occurred_at' => '2026-10-10T09:40:00-05:00',
            'receiver_name' => 'Rosa <b>Huamán</b>'])->assertOk()->assertJsonPath('status', 'PROCESSED');
        $this->aviso($token, ['event_id' => 'dlv-2', 'order_number' => 'P-NOEXISTE', 'status' => 'DELIVERED'])->assertOk()->assertJsonPath('status', 'FAILED');
        $this->aviso($token, ['event_id' => 'dlv-3', 'order_number' => $pedido, 'status' => 'PERDIDO'])->assertOk()->assertJsonPath('status', 'FAILED');

        $this->enEmpresa(function () use ($parada) {
            $e = DB::table('delivery_events')->where('stop_id', $parada->id)->where('event_type', 'DELIVERED')->where('notes', 'like', '%guía EXP-77812%')->first();
            $this->assertNotNull($e);
            $this->assertSame('Rosa bHuamán/b', $e->receiver_name);   // sin etiquetas
            $this->assertSame($parada->status, DB::table('delivery_stops')->where('id', $parada->id)->value('status'));   // la parada no se cierra sola
            $this->assertSame(1, DB::table('notifications')->where('role', 'COORDINADOR_DELIVERY')->where('title', 'like', 'Entregado · %')->where('module', 'DEL')->count());
        });

        // Con el RUC de otra empresa configurado, el aviso de esa ruta no se acepta.
        $this->enEmpresa(fn () => DB::table('integration_connectors')->where('id', $c->id)->update(['config' => json_encode(['ruc' => '20999999991'])]));
        $this->aviso($token, ['event_id' => 'dlv-4', 'order_number' => $pedido, 'status' => 'FAILED', 'reason' => 'Cliente ausente'])->assertOk()->assertJsonPath('status', 'FAILED');
    }
}
