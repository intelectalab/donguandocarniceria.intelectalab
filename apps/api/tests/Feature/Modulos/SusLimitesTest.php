<?php

namespace Tests\Feature\Modulos;

use App\Modulos\Api\Services\Uso;
use App\Modulos\Ops\Services\UsuariosPlataforma;
use App\Modulos\Sus\Services\Suscripcion;
use App\Support\RuleError;
use App\Support\TenantContext;
use App\Support\Totp;
use Illuminate\Routing\Middleware\ThrottleRequests;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

/** SUS · los 9 límites del plan (bloquea o solo avisa), SUS-04 Uso del plan y SUS-08 Aviso de mora y solo lectura. */
class SusLimitesTest extends TestCase
{
    private const CLAVE_CONSOLA = 'Consola#Segura2026';

    private string $adminConsola = '';

    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo(Carbon::parse('2026-11-19 10:00:00', 'America/Lima'));
        $this->withoutMiddleware(ThrottleRequests::class);
    }

    private function consola(?string $token = null): static
    {
        $this->app['auth']->forgetGuards();
        $this->flushHeaders();

        return $this->withHeaders(['Accept' => 'application/json'] + ($token ? ['Authorization' => "Bearer {$token}"] : []));
    }

    /** Empresa nueva en el plan Crecimiento (prueba): [id de la empresa, token de su administradora]. */
    private function empresa(): array
    {
        $email = 'ana.rios@intelectalab.com';
        $codigo = UsuariosPlataforma::primeraCuenta($email, 'Ana Ríos Paredes');
        $base = ['email' => $email, 'codigo' => $codigo, 'password' => self::CLAVE_CONSOLA, 'password_confirmation' => self::CLAVE_CONSOLA];
        $secreto = $this->consola()->postJson('/api/v1/consola/activar/preparar', $base)->assertOk()->json('secreto');
        $this->consola()->postJson('/api/v1/consola/activar', $base + ['totp' => Totp::codigo($secreto, Totp::pasoActual())])->assertOk();
        $this->travel(31)->seconds();
        $admin = $this->consola()->postJson('/api/v1/consola/ingreso', ['email' => $email, 'password' => self::CLAVE_CONSOLA,
            'codigo' => Totp::codigo($secreto, Totp::pasoActual())])->assertOk()->json('token');
        $this->adminConsola = $admin;
        $r = $this->consola($admin)->postJson('/api/v1/consola/empresas', [
            'ruc' => '20100047218', 'legal_name' => 'Distribuidora Cárnica del Norte SAC', 'trade_name' => 'Carnes del Norte', 'tax_regime' => 'MYPE',
            'fiscal_address' => 'Av. Industrial 123, Trujillo', 'business_type' => 'DISTRIBUIDORA', 'plan_code' => 'CRECIMIENTO',
            'admin_name' => 'Rosa Medina Paz', 'admin_email' => 'rosa.medina@carnesdelnorte.pe', 'admin_phone' => '987654321',
        ])->assertCreated();
        $this->consola()->flushHeaders();
        $this->desde(self::DG)->postJson('/api/v1/auth/reset', ['email' => 'rosa.medina@carnesdelnorte.pe', 'code' => $r->json('codigo'), 'password' => 'Norte#Carnes2026'])->assertOk();

        return [$r->json('id'), $this->ingresar(self::DG, 'rosa.medina@carnesdelnorte.pe', 'Norte#Carnes2026')];
    }

    private function en(string $tenant, callable $f): mixed
    {
        TenantContext::set(TenantContext::find($tenant));
        try {
            return $f();
        } finally {
            TenantContext::set(null);
        }
    }

    public function test_los_nueve_limites_con_su_tipo_y_los_avisos_al_80_y_100(): void
    {
        [$norte, $token] = $this->empresa();
        $r = $this->desde(self::DG, $token)->getJson('/api/v1/suscripcion/uso')->assertOk();
        $l = collect($r->json('limites'))->keyBy('clave');
        $this->assertSame(['users', 'companies', 'sites', 'brands', 'orders_month', 'whatsapp', 'tel_minutes', 'api_calls_day', 'storage_gb'], $l->keys()->all());
        $this->assertSame([1, 1, 'HARD'], [$l['companies']['usado'], $l['companies']['limite'], $l['companies']['tipo']]);
        $this->assertSame([1500, 'SOFT'], [$l['orders_month']['limite'], $l['orders_month']['tipo']]);
        $this->assertSame(['SOFT', 20], [$l['storage_gb']['tipo'], $l['storage_gb']['limite']]);
        $this->assertSame([3, 1000, 0], [$l['whatsapp']['limite'], $l['api_calls_day']['limite'], $l['tel_minutes']['limite']]);
        $this->assertSame('Empresas (RUC)', $r->json('cifras.mas_usado.nombre'));
        $this->assertSame([80, 100], $r->json('cifras.avisos'));
        $this->assertSame('Plan siguiente', $r->json('cifras.exceso'));
        $this->assertSame(['orders_month', 'users', 'tel_minutes', 'storage_gb'], array_column($r->json('series'), 'clave'));
        $this->assertCount(12, $r->json('series.0.meses'));
        $this->assertSame([80, 100], $l['companies']['avisos'], 'Al 100 % se marcan los dos avisos');

        // Un aviso por mes y límite: volver a medir no lo repite.
        $this->desde(self::DG, $token)->getJson('/api/v1/suscripcion/uso')->assertOk();
        $this->en($norte, fn () => $this->assertSame(1, DB::table('notifications')->where('title', 'Llegaste al límite de Empresas (RUC)')->count()));
        $this->en($norte, fn () => $this->assertSame(9, DB::table('usage_counters')->where('tenant_id', $norte)->count()));
        $this->assertStringNotContainsString('RN-SUS', $r->getContent());
    }

    public function test_los_que_bloquean_rechazan_y_los_que_solo_avisan_no(): void
    {
        [$norte, $token] = $this->empresa();
        // Una segunda empresa (RUC) pasa el límite de Crecimiento.
        $this->desde(self::DG, $token)->postJson('/api/v1/plt/empresas', ['legal_name' => 'Carnes del Norte Sur SAC', 'ruc' => '20100047226', 'tax_regime' => 'MYPE',
            'fiscal_address' => 'Av. Sur 1, Trujillo', 'default_currency' => 'PEN', 'timezone' => 'America/Lima', 'status' => 'ACTIVE'])
            ->assertStatus(422)->assertJsonPath('code', 'RN-SUS-06');

        $this->en($norte, function () {
            // Pedidos del mes «solo avisa»: aunque se pase de largo el límite (1 500), no bloquea.
            Suscripcion::exigirLimite('orders_month', 5000);
            // El plan puede marcar un límite como «bloquea» o «solo avisa»; sin marca, vale el tipo por defecto.
            $this->assertSame('HARD', Suscripcion::tipo('orders_month', (object) ['limit_enforcement' => json_encode(['orders_month' => 'HARD'])]));
            $this->assertSame('SOFT', Suscripcion::tipo('orders_month', (object) ['limit_enforcement' => '{}']));
            $this->assertSame('HARD', Suscripcion::tipo('whatsapp'));
            // Las llamadas de API del día salen del plan en producción, del parámetro en prueba.
            $this->assertSame(1000, Uso::limiteDiario('LIVE'));
            $this->assertNotSame(1000, Uso::limiteDiario('TEST'));
            // Minutos de telefonía: Crecimiento no trae (0), así que no se puede llamar.
            try {
                Suscripcion::exigirLimite('tel_minutes');
                $this->fail('Debió bloquear las llamadas');
            } catch (RuleError $e) {
                $this->assertSame('RN-SUS-06', $e->rule);
            }
        });
    }

    public function test_la_empresa_piloto_ve_su_uso_sin_limites(): void
    {
        $g = $this->desde(self::DG, $this->ingresar(self::DG, 'lccahuana@donguando.pe'));
        $r = $g->getJson('/api/v1/suscripcion/uso')->assertOk();
        $this->assertTrue($r->json('sin_suscripcion'));
        $this->assertCount(9, $r->json('limites'));
        $this->assertNull($r->json('limites.0.limite'));
        $this->assertGreaterThan(0, $r->json('limites.0.usado'));
        $m = $g->getJson('/api/v1/suscripcion/mora')->assertOk();
        $this->assertTrue($m->json('sin_suscripcion'));
        $this->assertCount(5, $m->json('que_puede'));
    }

    public function test_aviso_de_mora_con_los_pasos_y_lo_que_se_puede_hacer(): void
    {
        [$norte, $token] = $this->empresa();
        // Un comprobante vencido hace 3 días.
        $this->en($norte, function () use ($norte) {
            TenantContext::platform();
            $sub = DB::table('subscriptions')->where('tenant_id', $norte)->first();
            DB::table('subscriptions')->where('id', $sub->id)->update(['status' => 'PAST_DUE', 'status_changed_at' => now()]);
        });
        TenantContext::set(null);
        $m = $this->desde(self::DG, $token)->getJson('/api/v1/suscripcion/mora')->assertOk();
        $this->assertSame(['PAST_DUE', false], [$m->json('status'), $m->json('sin_suscripcion')]);
        $this->assertSame(['ACTIVE', 'PAST_DUE', 'READ_ONLY', 'SUSPENDED'], array_column($m->json('estados'), 'value'));
        $fila = collect($m->json('que_puede'))->firstWhere('accion', 'Registrar pedidos, comprobantes, cobros y movimientos');
        $this->assertSame(['ACTIVE' => true, 'PAST_DUE' => true, 'READ_ONLY' => false, 'SUSPENDED' => false], $fila['en']);
        $this->assertStringContainsString('Sigues operando con normalidad', $m->json('franjas.PAST_DUE'));
        $this->assertSame([1, 3, 5], $m->json('parametros.reintentos'));
        // Sin comprobante por pagar no hay pasos que mostrar.
        $this->assertSame([], $m->json('pasos'));
    }

    public function test_mi_suscripcion_comparador_y_complementos_con_los_nueve_limites(): void
    {
        [$norte, $token] = $this->empresa();
        $r = $this->desde(self::DG, $token)->getJson('/api/v1/suscripcion')->assertOk();
        $this->assertSame('TRIAL', $r->json('status'));
        $this->assertNotNull($r->json('estado_desde'));
        $this->assertSame(14, $r->json('dias_prueba'));
        $this->assertSame([], $r->json('complementos'));
        $origenes = array_unique(array_column($r->json('modulos'), 'origen'));
        $this->assertContains('CORE', $origenes);
        $this->assertContains('PLAN', $origenes, 'Crecimiento trae módulos propios');
        $this->assertNull($r->json('cambio_programado'));

        $c = $this->desde(self::DG, $token)->getJson('/api/v1/suscripcion/planes')->assertOk();
        $crec = collect($c->json('planes'))->firstWhere('plan_code', 'CRECIMIENTO');
        $this->assertSame(1, $crec['version']);
        $this->assertCount(9, $crec['limites']);
        $this->assertSame(['valor' => 1500, 'tipo' => 'SOFT'], array_intersect_key(collect($crec['limites'])->firstWhere('clave', 'orders_month'), ['valor' => 1, 'tipo' => 1]));

        $a = $this->desde(self::DG, $token)->getJson('/api/v1/suscripcion/complementos')->assertOk()->json('data');
        foreach ($a as $x) {
            $this->assertNotEmpty($x['que_hace']);
        }
    }

    public function test_el_piloto_ve_que_planes_le_alcanzarian(): void
    {
        $g = $this->desde(self::DG, $this->ingresar(self::DG, 'lccahuana@donguando.pe'));
        $r = $g->getJson('/api/v1/suscripcion')->assertOk();
        $this->assertTrue($r->json('sin_suscripcion'));
        $this->assertCount(9, $r->json('uso'));
        $planes = collect($r->json('planes_que_alcanzan'));
        $this->assertSame(['Inicial', 'Crecimiento', 'Multimarca'], $planes->pluck('plan')->all());
        $inicial = $planes->firstWhere('plan', 'Inicial');
        $this->assertFalse($inicial['alcanza'], 'Don Guando tiene más de una marca');
        $this->assertNotEmpty($inicial['se_pasa']);
    }

    public function test_comprobantes_datos_del_comprobante_y_cancelacion_como_el_prototipo(): void
    {
        [$norte, $token] = $this->empresa();
        $e = $this->desde(self::DG, $token);

        // SUS-05: cifras y filtro por estado.
        $c = $e->getJson('/api/v1/suscripcion/comprobantes?estado=VENCIDO')->assertOk();
        $this->assertSame(['por_cobrar', 'dias_mora', 'pagado_anio', 'costo_por_pedido', 'costo_mes', 'pedidos_entregados'], array_keys($c->json('cifras')));
        $this->assertSame(['UNPAID', 'VENCIDO', 'PAID', 'CREDIT_NOTE'], array_column($c->json('estados'), 'value'));
        $e->getJson('/api/v1/suscripcion/comprobantes?estado=OTRO')->assertUnprocessable();

        // SUS-06: por defecto, el RUC y la razón social de la empresa; se pueden cambiar (RUC válido o DNI de 8 dígitos).
        $r = $e->getJson('/api/v1/suscripcion')->assertOk();
        $this->assertSame(['RUC', '20100047218', false], [$r->json('datos_comprobante.doc_type'), $r->json('datos_comprobante.doc_number'), $r->json('datos_comprobante.propios')]);
        $e->putJson('/api/v1/suscripcion/datos-comprobante', ['doc_type' => 'RUC', 'doc_number' => '20100047219', 'name' => 'Otra SAC'])->assertStatus(422)->assertJsonPath('code', 'RN-SUS-19');
        $e->putJson('/api/v1/suscripcion/datos-comprobante', ['doc_type' => 'DNI', 'doc_number' => '1234567', 'name' => 'Rosa Medina'])->assertStatus(422);
        $e->putJson('/api/v1/suscripcion/datos-comprobante', ['doc_type' => 'DNI', 'doc_number' => '45678912', 'name' => 'Rosa Medina Paz'])->assertOk()->assertJsonPath('propios', true);
        $this->assertSame(['DNI', '45678912', 'Rosa Medina Paz'], array_values(array_intersect_key($e->getJson('/api/v1/suscripcion')->json('datos_comprobante'), array_flip(['doc_type', 'doc_number', 'name']))));

        // SUS-07: resumen con la fecha efectiva y la conservación; motivo y probabilidad de volver obligatorios, comentario opcional.
        $r = $e->getJson('/api/v1/suscripcion')->assertOk();
        $this->assertSame([true, '2026-12-03', '2027-03-03', 90], [$r->json('cancelacion.en_prueba'), $r->json('cancelacion.fecha_efectiva'), $r->json('cancelacion.solo_lectura_hasta'), $r->json('cancelacion.dias_conservacion')]);
        $this->assertSame('Falta una función', $r->json('encuesta.FEATURES'));
        $e->postJson('/api/v1/suscripcion/cancelar', ['survey' => 'FEATURES'])->assertUnprocessable()->assertJsonValidationErrors('score');
        $x = $e->postJson('/api/v1/suscripcion/cancelar', ['survey' => 'FEATURES', 'score' => 4])->assertOk();
        $this->assertSame(['Falta una función', 4, null], [$x->json('cancelacion.motivo'), $x->json('cancelacion.probabilidad_volver'), $x->json('cancelacion.comentario')]);
    }

    public function test_la_consola_edita_los_nueve_limites_su_tipo_y_los_dias_de_prueba(): void
    {
        $this->empresa();
        $a = $this->adminConsola;
        $b = $this->consola($a)->postJson('/api/v1/consola/planes/borradores', ['plan_code' => 'CRECIMIENTO'])->assertCreated()->json();
        $this->assertSame(2, $b['version']);
        $this->assertSame(1500, collect($b['limites'])->firstWhere('clave', 'orders_month')['valor'], 'La versión nueva copia los límites');
        $this->assertSame(14, $b['trial_days']);

        $lims = collect($b['limites'])->map(fn ($l) => ['clave' => $l['clave'], 'valor' => $l['valor'], 'tipo' => $l['tipo']])->keyBy('clave');
        $lims['orders_month'] = ['clave' => 'orders_month', 'valor' => 1800, 'tipo' => 'HARD'];
        $lims['tel_minutes'] = ['clave' => 'tel_minutes', 'valor' => 1000, 'tipo' => 'HARD'];
        $lims['storage_gb'] = ['clave' => 'storage_gb', 'valor' => null, 'tipo' => 'SOFT'];
        $datos = ['name' => 'Crecimiento', 'description' => 'Para distribuidoras con varios canales.', 'price_pen' => 349, 'users_max' => 15, 'brands_max' => 3,
            'sites_max' => 2, 'all_modules' => false, 'modules' => ['CRM'], 'trial_days' => 7, 'limites' => $lims->values()->all()];
        $e = $this->consola($a)->putJson("/api/v1/consola/planes/borradores/{$b['id']}", $datos)->assertOk()->json();
        $l = collect($e['limites'])->keyBy('clave');
        $this->assertSame([1800, 'HARD'], [$l['orders_month']['valor'], $l['orders_month']['tipo']]);
        $this->assertSame([1000, null, 'SOFT', 7], [$l['tel_minutes']['valor'], $l['storage_gb']['valor'], $l['storage_gb']['tipo'], $e['trial_days']]);

        // Usuarios, marcas y locales llevan al menos 1; un límite que no existe no se acepta.
        $lims['users'] = ['clave' => 'users', 'valor' => 0, 'tipo' => 'HARD'];
        $this->consola($a)->putJson("/api/v1/consola/planes/borradores/{$b['id']}", ['limites' => $lims->values()->all()] + $datos)->assertStatus(422);
        $this->consola($a)->putJson("/api/v1/consola/planes/borradores/{$b['id']}", ['limites' => [['clave' => 'otra', 'valor' => 1, 'tipo' => 'HARD']]] + $datos)->assertUnprocessable();
    }

    public function test_la_consola_ve_los_pilotos_crea_su_suscripcion_y_abre_el_detalle_completo(): void
    {
        [$norte] = $this->empresa();
        $a = $this->adminConsola;
        $l = collect($this->consola($a)->getJson('/api/v1/consola/suscripciones')->assertOk()->json('data'));
        $dg = $l->firstWhere('short', 'Don Guando');
        $this->assertSame(['PILOT', null], [$dg['status'], $dg['id']], 'El piloto aparece sin suscripción');

        // Detalle completo de la de Carnes del Norte: documento, precio, período, deuda, tarjeta y los 9 límites.
        $id = $l->firstWhere('tenant_id', $norte)['id'];
        $d = $this->consola($a)->getJson("/api/v1/consola/suscripciones/{$id}")->assertOk();
        $this->assertEquals([299.0, 0.0, null], [$d->json('precio'), $d->json('deuda'), $d->json('tarjeta')]);
        $this->assertCount(9, $d->json('limites'));
        $this->assertNotNull($d->json('periodo.inicio'));

        // Nueva suscripción para el piloto: en prueba con los días del plan; no se crea otra si ya tiene una vigente.
        $this->consola($a)->postJson('/api/v1/consola/suscripciones', ['tenant_id' => $dg['tenant_id'], 'plan_code' => 'MULTIMARCA'])->assertUnprocessable()->assertJsonValidationErrors('reason');
        $n = $this->consola($a)->postJson('/api/v1/consola/suscripciones', ['tenant_id' => $dg['tenant_id'], 'plan_code' => 'MULTIMARCA', 'reason' => 'Deja de ser piloto'])->assertCreated();
        $this->assertSame(['TRIAL', 14, 'MULTIMARCA'], [$n->json('status'), $n->json('trial_days_granted'), $n->json('plan_code')]);
        $this->consola($a)->postJson('/api/v1/consola/suscripciones', ['tenant_id' => $dg['tenant_id'], 'plan_code' => 'INICIAL', 'reason' => 'Otra vez'])
            ->assertStatus(422)->assertJsonPath('code', 'RN-SUS-03');
        $this->assertSame('TRIAL', collect($this->consola($a)->getJson('/api/v1/consola/suscripciones')->json('data'))->firstWhere('short', 'Don Guando')['status'], 'Ya no es piloto');
    }
}
