<?php

namespace Tests\Feature\Modulos;

use App\Models\User;
use App\Modulos\Cat\Services\Balanza;
use App\Support\TenantContext;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Tests\TestCase;

/** DEL-24 Devoluciones del reparto: entrega con rechazo parcial, cobro que baja, recepción en el local y nota de crédito; DEL-23 bloquea la salida. */
class DelDevolucionesTest extends TestCase
{
    private int $paquetes = 0;

    private array $tokens = [];

    private const FECHA = '2026-10-13';

    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo(Carbon::parse('2026-10-12 06:00', 'America/Lima'));
    }

    private function como(string $email): static
    {
        return $this->desde(self::DG, $this->tokens[$email] ??= $this->ingresar(self::DG, $email));
    }

    private function gerente(): static
    {
        return $this->como('rquispe@donguando.pe');
    }

    private function coordinador(): static
    {
        return $this->como('rchavez@donguando.pe');
    }

    private function repartidor(): static
    {
        return $this->como('pcondori@donguando.pe');
    }

    private function contexto(): void
    {
        $t = DB::selectOne('SELECT auth_tenants_for_email(?) AS t', ['rquispe@donguando.pe'])->t;
        TenantContext::set(TenantContext::find($t));
        TenantContext::setUser(User::where('email', 'rquispe@donguando.pe')->value('id'));
    }

    private function opciones(): array
    {
        return $this->gerente()->getJson('/api/v1/ped/opciones')->assertOk()->json();
    }

    private function marca(): string
    {
        return collect($this->opciones()['marcas'])->firstWhere('code', 'DG')['id'];
    }

    private function variante(string $sku): string
    {
        return collect($this->gerente()->getJson('/api/v1/ped/productos?brand_id='.$this->marca().'&q='.$sku)->assertOk()->json())->firstWhere('sku', $sku)['id'];
    }

    private function pedido(int $cuyes, string $pago): array
    {
        $cel = '9582'.str_pad((string) random_int(0, 99999), 5, '0', STR_PAD_LEFT);
        $c = $this->gerente()->postJson('/api/v1/ped/clientes/rapida', ['phone' => $cel, 'full_name' => "Rosa Devolución {$cel}"])->assertSuccessful()->json('customer.id');
        $d = $this->gerente()->postJson("/api/v1/ped/clientes/{$c}/direcciones", [
            'address_line' => 'Av. Primavera 1234', 'district' => 'Santiago de Surco', 'reference' => 'Frente al parque', 'lat' => -12.135 - random_int(0, 30) / 10000, 'lng' => -76.99,
        ])->assertCreated()->json();
        $local = $d['zona']['establishment_id'];
        $franja = collect($this->gerente()->getJson("/api/v1/ped/franjas/disponibles?establishment_id={$local}&fecha=".self::FECHA)->assertOk()->json())
            ->first(fn ($s) => $s['slot_from'] === '09:00' && $s['zone_id'] === null)['id'];
        $medio = collect($this->opciones()['formas_pago'])->firstWhere('code', $pago)['id'];
        $o = $this->gerente()->postJson('/api/v1/ped/pedidos', [
            'brand_id' => $this->marca(), 'channel' => 'WHATSAPP', 'customer_id' => $c, 'fulfillment' => 'DELIVERY', 'address_id' => $d['direccion']['id'],
            'delivery_date' => self::FECHA, 'slot_id' => $franja, 'requested_doc_type' => 'RECEIPT', 'payment_method_id' => $medio, 'prep_notes_ok' => true,
            'lines' => [['variant_id' => $this->variante('DG-CUY-ENT'), 'qty' => $cuyes]],
        ])->assertCreated()->json();
        $this->gerente()->postJson("/api/v1/ped/pedidos/{$o['pedido']['id']}/confirmar")->assertOk();

        return ['id' => $o['pedido']['id'], 'number' => $o['pedido']['number'], 'local' => $local, 'slot' => $franja];
    }

    private function foto(): UploadedFile
    {
        return UploadedFile::fake()->image('entrega-'.random_int(1000, 9999).'.jpg', 40 + random_int(0, 80), 40);
    }

    private function preparar(array $p): void
    {
        $w = $this->como('mtorres@donguando.pe')->postJson('/api/v1/pre/olas', ['order_ids' => [$p['id']], 'liberar' => true])->assertCreated()->json();
        $t = collect($this->gerente()->getJson("/api/v1/pre/olas/{$w['id']}")->assertOk()->json('tareas'))->firstWhere('order_id', $p['id'])['id'];
        $n = (int) DB::table('sales_order_lines')->where('sales_order_id', $p['id'])->sum('qty');
        for ($i = 0; $i < $n; $i++) {
            $this->contexto();
            $code = Balanza::armar(DB::table('product_variants')->where('sku', 'DG-CUY-ENT')->value('scale_plu'), 0.9 + (++$this->paquetes % 80) / 1000);   // cada paquete, otro peso: dos iguales darían la misma etiqueta
            $this->como('smamani@donguando.pe')->postJson("/api/v1/pre/tareas/{$t}/escanear", ['code' => $code, 'lot_code' => 'CU-2026-1008'])->assertOk()->assertJsonPath('result', 'OK');
        }
        $this->como('smamani@donguando.pe')->postJson("/api/v1/pre/tareas/{$t}/bolsas", ['count' => 1, 'type' => 'BAG'])->assertOk();
        $this->como('whuanca@donguando.pe')->post("/api/v1/pre/tareas/{$t}/verificar", ['photo' => $this->foto(), 'parcel_count' => 1])->assertOk();
    }

    /** Ruta asignada con el pedido y sus bolsas cargadas (sin salir). */
    private function rutaCargada(array $p): array
    {
        $this->contexto();
        $h = $this->coordinador()->postJson('/api/v1/del/rutas', ['route_date' => self::FECHA, 'establishment_id' => $p['local'], 'slot_id' => $p['slot'], 'order_ids' => [$p['id']]])->assertCreated()->json();
        $h = $this->coordinador()->postJson("/api/v1/del/rutas/{$h['ruta']['id']}/asignar", ['mode' => 'OWN', 'vehicle_id' => DB::table('vehicles')->where('plate', 'MTA-123')->value('id'),
            'driver_user_id' => User::where('email', 'pcondori@donguando.pe')->value('id'), 'driver_pay_mode' => 'DAILY', 'driver_pay_rate' => 80])->assertOk()->json();
        foreach ($h['paradas'] as $s) {
            foreach ($s['bolsas'] as $b) {
                $this->repartidor()->postJson("/api/v1/del/rutas/{$h['ruta']['id']}/cargar", ['code' => $b['label']])->assertOk();
            }
        }

        return $h;
    }

    public function test_entrega_con_rechazo_parcial_y_recepcion_con_nota_de_credito(): void
    {
        $p = $this->pedido(3, 'CASH');
        $this->preparar($p);
        $h = $this->rutaCargada($p);
        $this->repartidor()->postJson("/api/v1/del/rutas/{$h['ruta']['id']}/salir", ['odometer' => 20000])->assertOk();
        $s = collect($this->coordinador()->getJson("/api/v1/del/rutas/{$h['ruta']['id']}")->assertOk()->json('paradas'))->first();
        $this->contexto();
        $linea = DB::table('sales_order_lines')->where('sales_order_id', $p['id'])->first();
        $antes = (float) DB::table('sales_orders')->where('id', $p['id'])->selectRaw('coalesce(final_total, estimated_total) t')->value('t');
        $porKg = $linea->price_basis === 'KG';
        $q = $porKg ? round((float) ($linea->weighed_kg ?? $linea->est_weight_kg) / 3, 3) : 1;
        $url = "/api/v1/del/app/paradas/{$s['id']}/entregar-con-rechazo";
        $prueba = ['photo' => $this->foto(), 'code' => $s['codigo'], 'lat' => $s['lat'], 'lng' => $s['lng'], 'comment' => 'Un cuy llegó maltratado'];

        // Sin motivo o rechazando todo, no.
        $this->repartidor()->post($url, $prueba + ['rejects' => [['line_id' => $linea->id, 'qty' => $q]]])->assertStatus(422)->assertJsonPath('code', 'RN-DEL-24');
        $todo = $porKg ? (float) ($linea->weighed_kg ?? $linea->est_weight_kg) : 3;
        $this->repartidor()->post($url, $prueba + ['rejects' => [['line_id' => $linea->id, 'qty' => $todo, 'reason' => 'QUALITY']]])->assertStatus(422)->assertJsonPath('code', 'RN-DEL-24');

        // Entrega con rechazo de un cuy: el cobro baja y se cobra lo que se queda en el mismo paso.
        $esperado = round((float) ($linea->final_amount ?? $linea->est_amount) * $q / ($porKg ? (float) ($linea->weighed_kg ?? $linea->est_weight_kg) : 3), 2);
        $rechazo = ['rejects' => [['line_id' => $linea->id, 'qty' => $q, 'reason' => 'DAMAGED', 'note' => 'Bolsa rota']]];
        $this->repartidor()->post($url, $prueba + $rechazo)->assertStatus(422)->assertJsonPath('code', 'RN-DEL-09');
        $r = $this->repartidor()->post($url, ['photo' => $this->foto(), 'method' => 'CASH', 'client_event_id' => Str::uuid()->toString()] + $prueba + $rechazo);
        $r->assertOk()->assertJsonPath('status', 'DELIVERED');
        $this->assertEqualsWithDelta($esperado, $r->json('amount'), 0.01);
        $this->contexto();
        $this->assertEqualsWithDelta($antes - $esperado, (float) DB::table('sales_orders')->where('id', $p['id'])->selectRaw('coalesce(final_total, estimated_total) t')->value('t'), 0.02,
            'Sin comprobante, el pedido queda con lo entregado');
        $parada = DB::table('delivery_stops')->where('id', $s['id'])->first();
        $this->assertEqualsWithDelta($s['pendiente'] - $esperado, (float) $parada->collected_amount, 0.01, 'Se cobró solo lo que se quedó');

        $l = $this->coordinador()->getJson('/api/v1/del/devoluciones')->assertOk();
        $x = collect($l->json('devoluciones'))->firstWhere('pedido', $p['number']);
        $this->assertSame(['IN_TRANSIT', 'Un cuy llegó maltratado', 'Empaque dañado o roto'], [$x['status'], $x['comment'], $x['lineas'][0]['motivo']]);
        $this->assertGreaterThanOrEqual(1, $l->json('cifras.en_transito'));
        $this->assertSame('Empaque dañado o roto', $l->json('cifras.motivo'));
        $this->assertStringNotContainsString('RN-DEL', $l->getContent());
        $this->contexto();
        $this->assertSame(1, DB::table('notifications')->where('role', 'COORDINADOR_DELIVERY')->where('title', "Entrega con rechazo parcial · {$p['number']}")->count());
        $this->assertDatabaseHas('delivery_events', ['stop_id' => $s['id'], 'event_type' => 'PARTIAL_REJECT']);

        // El repartidor no recibe; coordinación sí. Con comprobante sale la nota de crédito 07.
        $this->repartidor()->postJson("/api/v1/del/devoluciones/{$x['id']}/recibir")->assertForbidden();
        $rec = $this->coordinador()->postJson("/api/v1/del/devoluciones/{$x['id']}/recibir", ['note' => 'Llegó en la bolsa 1'])->assertOk();
        $this->contexto();
        $dv = DB::table('delivery_returns')->where('id', $x['id'])->first();
        $this->assertSame('RECEIVED', $dv->status);
        $this->assertNotNull($dv->warehouse_id);
        // Sin comprobante: no hay nota de crédito; la boleta que se emita después sale solo por lo entregado.
        $this->assertNull($dv->credit_note_id);
        $this->assertNull($rec->json('credit_note'));
        $doc = $this->gerente()->postJson("/api/v1/fac/pedidos/{$p['id']}/emitir", ['doc_type' => 'RECEIPT'])->assertCreated()->json();
        $this->contexto();
        $this->assertEqualsWithDelta($antes - $esperado, (float) DB::table('sales_documents')->where('id', $doc['id'])->value('total'), 0.02);
        $this->coordinador()->postJson("/api/v1/del/devoluciones/{$x['id']}/recibir")->assertStatus(422);
    }

    public function test_con_boleta_emitida_la_recepcion_saca_la_nota_de_credito(): void
    {
        $p = $this->pedido(2, 'CASH');
        $this->preparar($p);
        $doc = $this->gerente()->postJson("/api/v1/fac/pedidos/{$p['id']}/emitir", ['doc_type' => 'RECEIPT'])->assertCreated()->json();
        $h = $this->rutaCargada($p);
        $this->repartidor()->postJson("/api/v1/del/rutas/{$h['ruta']['id']}/salir", ['odometer' => 20000])->assertOk();
        $s = collect($this->coordinador()->getJson("/api/v1/del/rutas/{$h['ruta']['id']}")->assertOk()->json('paradas'))->first();
        $this->contexto();
        $linea = DB::table('sales_order_lines')->where('sales_order_id', $p['id'])->first();
        $porKg = $linea->price_basis === 'KG';
        $base = $porKg ? (float) ($linea->weighed_kg ?? $linea->est_weight_kg) : 2;
        $q = $porKg ? round($base / 2, 3) : 1;
        $esperado = round((float) ($linea->final_amount ?? $linea->est_amount) * $q / $base, 2);
        $this->repartidor()->post("/api/v1/del/app/paradas/{$s['id']}/entregar-con-rechazo", ['photo' => $this->foto(), 'code' => $s['codigo'], 'lat' => $s['lat'], 'lng' => $s['lng'],
            'method' => 'CASH', 'client_event_id' => Str::uuid()->toString(), 'rejects' => [['line_id' => $linea->id, 'qty' => $q, 'reason' => 'TEMPERATURE']]])->assertOk();
        $x = collect($this->coordinador()->getJson('/api/v1/del/devoluciones')->json('devoluciones'))->firstWhere('pedido', $p['number']);
        $this->assertTrue($x['con_comprobante']);
        $rec = $this->coordinador()->postJson("/api/v1/del/devoluciones/{$x['id']}/recibir")->assertOk();
        $this->contexto();
        $dv = DB::table('delivery_returns')->where('id', $x['id'])->first();
        $nc = DB::table('sales_documents')->where('id', $dv->credit_note_id)->first();
        $this->assertSame(['CREDIT_NOTE', '07', $doc['id']], [$nc->doc_type, $nc->note_reason_code, $nc->related_document_id]);
        $this->assertSame($nc->full_number, $rec->json('credit_note'));
        $this->assertEqualsWithDelta($esperado, (float) $nc->total, 0.05, 'La nota es por lo devuelto');
    }

    public function test_la_ruta_no_sale_con_una_transferencia_sin_validar(): void
    {
        $p = $this->pedido(1, 'TRANSFER');
        $this->preparar($p);
        $h = $this->rutaCargada($p);
        $this->repartidor()->postJson("/api/v1/del/rutas/{$h['ruta']['id']}/salir", ['odometer' => 20000])->assertStatus(422)->assertJsonPath('code', 'RN-DEL-23');

        // El vendedor (aquí la gerencia) valida con el número de operación y la ruta sale.
        $this->contexto();
        $pend = (float) DB::table('sales_orders')->where('id', $p['id'])->selectRaw('coalesce(final_total, estimated_total) - paid_amount AS p')->value('p');
        $this->gerente()->postJson("/api/v1/del/pagos/pedidos/{$p['id']}/validar", ['reference' => 'BCP-'.random_int(100000, 999999), 'amount' => $pend])->assertOk();
        $this->repartidor()->postJson("/api/v1/del/rutas/{$h['ruta']['id']}/salir", ['odometer' => 20000])->assertOk()->assertJsonPath('ruta.status', 'IN_ROUTE');
    }
}
