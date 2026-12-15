<?php

namespace Tests\Feature\Modulos;

use App\Support\TenantContext;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

/** RSP · Respaldos y mantenimiento (empresa): RSP-01 Respaldos y exportaciones, RSP-02 Copias descargadas. */
class RspTest extends TestCase
{
    private const GERENTE = 'rquispe@donguando.pe';

    private const ADMIN = 'lccahuana@donguando.pe';          // administración del sistema: pide la copia y aprueba exportaciones

    private const VENDEDORA = 'ana.torres@donguando.pe';

    private array $tokens = [];

    private function como(string $email): static
    {
        return $this->desde(self::DG, $this->tokens[$email] ??= $this->ingresar(self::DG, $email));
    }

    private function bajar(string $url)
    {
        $this->app['auth']->forgetGuards();
        TenantContext::set(null);

        return $this->call('GET', parse_url($url, PHP_URL_PATH).'?'.parse_url($url, PHP_URL_QUERY));
    }

    /** Lee lo que quedó guardado, dentro de la empresa (la prueba corre en una transacción que solo ve esta conexión). */
    private function fila(string $id): object
    {
        TenantContext::set(TenantContext::find(DB::connection('pgsql_owner')->table('tenants')->where('short', 'Don Guando')->value('id')));
        try {
            return DB::table('data_exports')->where('id', $id)->first();
        } finally {
            TenantContext::set(null);
        }
    }

    public function test_solo_quien_pide_o_aprueba_copias_entra(): void
    {
        $this->como(self::VENDEDORA)->getJson('/api/v1/rsp/resumen')->assertForbidden();
        $this->como(self::VENDEDORA)->postJson('/api/v1/rsp/copias', ['motivo' => 'Quiero una copia de todo', 'password' => self::CLAVE])->assertForbidden();

        $r = $this->como(self::ADMIN)->getJson('/api/v1/rsp/resumen')->assertOk();
        $this->assertTrue($r->json('puede.pedir'));
        $this->assertSame(['Clientes', 'Pedidos', 'Comprobantes', 'Cobros', 'Productos', 'Trabajadores', 'Archivos adjuntos'], array_column($r->json('areas'), 'nombre'));
        $this->assertGreaterThan(0, collect($r->json('areas'))->firstWhere('nombre', 'Clientes')['registros']);
        $this->assertNull($r->json('en_curso'));
        $this->assertSame(24, $r->json('horas_enlace'));
    }

    public function test_copia_completa_con_motivo_contrasena_aprobacion_de_otra_persona_y_enlace_que_vence(): void
    {
        Storage::fake('local');
        $this->como(self::ADMIN)->postJson('/api/v1/rsp/copias', ['motivo' => 'corto', 'password' => self::CLAVE])->assertStatus(422)->assertJsonValidationErrors('motivo');
        $this->como(self::ADMIN)->postJson('/api/v1/rsp/copias', ['motivo' => 'Respaldo mensual en el equipo de la oficina', 'password' => 'otra-clave'])
            ->assertStatus(422)->assertJsonValidationErrors('password');

        $x = $this->como(self::ADMIN)->postJson('/api/v1/rsp/copias', ['motivo' => 'Respaldo mensual en el equipo de la oficina', 'password' => self::CLAVE])->assertCreated();
        $id = $x->json('id');
        $this->assertSame('PENDING_APPROVAL', $x->json('status'));
        $this->assertMatchesRegularExpression('/^CPC-\d{4}$/', $x->json('number'));
        // Una sola en curso.
        $this->como(self::GERENTE)->postJson('/api/v1/rsp/copias', ['motivo' => 'Otra copia para el contador', 'password' => self::CLAVE])
            ->assertStatus(422)->assertJsonPath('code', 'RN-RSP-02');
        // Sin aprobar no se descarga; quien la pide no la aprueba.
        $this->como(self::ADMIN)->postJson("/api/v1/rsp/copias/{$id}/enlace")->assertStatus(422)->assertJsonPath('code', 'RN-RSP-03');
        $this->como(self::ADMIN)->postJson("/api/v1/rsp/copias/{$id}/aprobar")->assertStatus(422)->assertJsonPath('code', 'RN-AUD-06');
        $this->assertSame('PENDING_APPROVAL', $this->como(self::GERENTE)->getJson('/api/v1/rsp/resumen')->json('en_curso.status'));

        // Otra persona la aprueba: se arma en la cola (en las pruebas, al instante) y queda lista.
        $this->como(self::GERENTE)->postJson("/api/v1/rsp/copias/{$id}/aprobar")->assertOk();
        $v = $this->como(self::ADMIN)->getJson("/api/v1/rsp/copias/{$id}")->assertOk();
        $this->assertSame(['READY', 'Rosa Quispe Huamán'], [$v->json('status'), $v->json('approved_by')]);
        $this->assertGreaterThan(50, $v->json('tablas'));
        $this->assertSame(64, strlen($v->json('sha256')));
        $this->assertTrue($v->json('puede_descargar'));

        // El ZIP: CSV por tabla, solo de esta empresa y sin secretos; resumen, manifiesto y léeme.
        $f = $this->fila($id);
        $zip = new \ZipArchive;
        $this->assertTrue($zip->open(Storage::disk('local')->path($f->storage_key)) === true);
        foreach (['manifiesto.json', 'resumen.xlsx', 'LEEME.txt', 'datos/clientes.csv'] as $parte) {
            $this->assertNotFalse($zip->locateName($parte), "Falta {$parte} en la copia");
        }
        $nombres = array_map(fn ($i) => $zip->getNameIndex($i), range(0, $zip->numFiles - 1));
        $this->assertEmpty(preg_grep('/(token|session|recovery)/i', $nombres), 'No trae tablas de credenciales ni sesiones');
        $usuarios = collect($nombres)->first(fn ($n) => str_starts_with($n, 'datos/usuarios'));
        $this->assertNotNull($usuarios);
        $encabezado = strtok(substr($zip->getFromName($usuarios), 3), "\n");
        $this->assertStringNotContainsString('password', $encabezado);
        $this->assertStringNotContainsString('totp', $encabezado);
        $this->assertStringNotContainsString('tenant_id', $encabezado);
        $clientes = $zip->getFromName('datos/clientes.csv');
        $propio = DB::connection('pgsql_mantenimiento')->table('customers as c')->join('tenants as t', 't.id', '=', 'c.tenant_id')->where('t.short', 'Don Guando')->value('c.full_name');
        $ajeno = DB::connection('pgsql_mantenimiento')->table('customers as c')->join('tenants as t', 't.id', '=', 'c.tenant_id')->where('t.short', '<>', 'Don Guando')
            ->whereNotIn('c.full_name', DB::connection('pgsql_mantenimiento')->table('customers as c2')->join('tenants as t2', 't2.id', '=', 'c2.tenant_id')->where('t2.short', 'Don Guando')->select('c2.full_name'))
            ->value('c.full_name');
        $this->assertStringContainsString($propio, $clientes);
        if ($ajeno) {
            $this->assertStringNotContainsString($ajeno, $clientes, 'No trae clientes de otra empresa');
        }
        $manifiesto = json_decode($zip->getFromName('manifiesto.json'), true);
        $this->assertSame($f->number, $manifiesto['copia']);
        $zip->close();

        // Se descarga con el enlace firmado; queda la descarga.
        $e = $this->como(self::ADMIN)->postJson("/api/v1/rsp/copias/{$id}/enlace")->assertOk();
        $r = $this->bajar($e->json('url'))->assertOk()->assertHeader('X-Content-Type-Options', 'nosniff');
        $this->assertStringContainsString('application/zip', $r->headers->get('Content-Type'));
        $this->assertSame(1, $this->como(self::ADMIN)->getJson("/api/v1/rsp/copias/{$id}")->json('descargas'));
        $this->assertNotNull($this->como(self::ADMIN)->getJson('/api/v1/rsp/resumen')->json('ultima_descarga'));

        // Vencida, el archivo se borra del servidor y el enlace ya no sirve.
        $this->travel(25)->hours();
        $this->tokens = [];
        Artisan::call('rsp:vencer-copias');
        $f = $this->fila($id);
        $this->assertSame(['EXPIRED', null], [$f->status, $f->storage_key]);
        Storage::disk('local')->assertMissing('exportaciones/'.$f->tenant_id.'/'.$f->number.'.zip');
        $this->bajar($e->json('url'))->assertForbidden();
    }

    public function test_rechazo_lista_con_filtros_y_restauracion_por_ticket(): void
    {
        Storage::fake('local');
        $x = $this->como(self::GERENTE)->postJson('/api/v1/rsp/copias', ['motivo' => 'Copia para la auditoría externa', 'password' => self::CLAVE])->assertCreated();
        $id = $x->json('id');
        $this->como(self::ADMIN)->postJson("/api/v1/rsp/copias/{$id}/rechazar", ['motivo' => 'corto'])->assertStatus(422);
        $this->como(self::ADMIN)->postJson("/api/v1/rsp/copias/{$id}/rechazar", ['motivo' => 'La auditoría pidió solo los comprobantes'])->assertOk()->assertJsonPath('status', 'REJECTED');
        $this->como(self::GERENTE)->postJson("/api/v1/rsp/copias/{$id}/enlace")->assertStatus(422);

        $l = $this->como(self::GERENTE)->getJson('/api/v1/rsp/copias?estado=REJECTED&search=auditoría')->assertOk();
        $this->assertSame([$id], array_column($l->json('data'), 'id'));
        $this->assertSame(0, $this->como(self::GERENTE)->getJson('/api/v1/rsp/copias?search=zzqqxx')->json('total'));
        $this->como(self::GERENTE)->getJson('/api/v1/rsp/copias?estado=NADA')->assertStatus(422);
        // Una exportación de AUD no sale en las copias, ni se abre por aquí.
        $aud = $this->como(self::GERENTE)->postJson('/api/v1/aud/exportaciones', ['report' => 'payments', 'reason' => 'Cobros del mes para revisar'])->assertCreated();
        $this->assertNotContains($aud->json('id'), array_column($this->como(self::GERENTE)->getJson('/api/v1/rsp/copias')->json('data'), 'id'));
        $this->como(self::GERENTE)->getJson('/api/v1/rsp/copias/'.$aud->json('id'))->assertNotFound();

        // Restaurar: nunca por su cuenta, un ticket a soporte con la fecha.
        $this->como(self::GERENTE)->postJson('/api/v1/rsp/restauracion', ['fecha' => now('America/Lima')->addDay()->format('Y-m-d\TH:i'),
            'alcance' => 'Los precios de la marca', 'motivo' => 'Se cambiaron por error todos los precios'])->assertStatus(422)->assertJsonPath('code', 'RN-RSP-04');
        $t = $this->como(self::GERENTE)->postJson('/api/v1/rsp/restauracion', ['fecha' => now('America/Lima')->subDay()->format('Y-m-d\TH:i'),
            'alcance' => 'Los precios de la marca', 'motivo' => 'Se cambiaron por error todos los precios'])->assertCreated();
        $this->assertStringStartsWith('Restaurar datos al ', $t->json('subject'));
        $this->assertSame('HIGH', $t->json('priority'));
        $this->assertStringContainsString('Se cambiaron por error todos los precios', $t->json('description'));
    }
}
