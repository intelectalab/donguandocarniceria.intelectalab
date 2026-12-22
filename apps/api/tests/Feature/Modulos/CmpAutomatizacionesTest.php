<?php

namespace Tests\Feature\Modulos;

use App\Models\User;
use App\Modulos\Cmp\Services\Audiencia;
use App\Modulos\Cmp\Services\Automatizaciones as A;
use App\Modulos\Int\Services\Conectores;
use App\Support\Events;
use App\Support\RuleError;
use App\Support\TenantContext;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

/**
 * CMP · motor de automatizaciones (paquete de gerencia del 19/12/2026, documento 01, cambio 4): RN-CMP-25 pasos
 * válidos, RN-CMP-26 solo se edita en borrador, RN-CMP-27 activar, RN-CMP-28 quién entra y RN-CMP-29 los mismos frenos
 * que las campañas. Las horas del motor se pasan a mano (mañana desde las 8:00 en Lima), así no depende de cuándo corre.
 */
class CmpAutomatizacionesTest extends TestCase
{
    private const MARKETING = 'lparedes@donguando.pe';

    private const VENDEDORA = 'evargas@donguando.pe';

    private Carbon $t0;

    protected function setUp(): void
    {
        parent::setUp();
        $this->t0 = Carbon::now('America/Lima')->addDay()->setTime(8, 0);
    }

    private function usuario(string $email = self::MARKETING): User
    {
        $tenantId = DB::selectOne('SELECT auth_tenants_for_email(?) AS t', [$email])->t;
        TenantContext::set(TenantContext::find($tenantId));
        $u = User::where('email', $email)->firstOrFail();
        TenantContext::setUser($u->id);

        return $u;
    }

    private function api(string $email = self::MARKETING): static
    {
        return $this->desde(self::DG, $this->ingresar(self::DG, $email));
    }

    private function falla(string $regla, callable $fn): RuleError
    {
        try {
            $fn();
        } catch (RuleError $e) {
            $this->assertSame($regla, $e->rule, $e->getMessage());

            return $e;
        }
        $this->fail("Se esperaba el rechazo {$regla} y la acción pasó.");
    }

    /** Una conversación de WhatsApp de demo con cliente, sin mensajes de marketing esta semana y con consentimiento. */
    private function conversacion(bool $abierta = true): object
    {
        $semana = Audiencia::enLaSemana();
        $cv = DB::table('conversations as c')->join('messaging_channels as ch', 'ch.id', '=', 'c.channel_id')->join('customers as cu', 'cu.id', '=', 'c.customer_id')
            ->where('ch.kind', 'WHATSAPP')->where('ch.connection_mode', '<>', 'APP_ONLY')->whereNull('cu.merged_into_id')->where('cu.full_name', 'not ilike', 'clientes varios%')
            ->whereNotIn('c.customer_id', array_keys($semana) ?: ['00000000-0000-0000-0000-000000000000'])->orderBy('c.opened_at')->first(['c.*']);
        $this->assertNotNull($cv, 'La demo debería tener conversaciones de WhatsApp con cliente.');
        DB::table('conversations')->where('id', $cv->id)->update(['service_window_expires_at' => $abierta ? $this->t0->copy()->addHours(30) : $this->t0->copy()->subDay()]);
        foreach (['WHATSAPP', 'EMAIL'] as $canal) {
            DB::table('contact_consents')->insert(['customer_id' => $cv->customer_id, 'purpose' => 'MARKETING', 'granted' => true, 'channel' => $canal, 'brand_id' => $cv->brand_id,
                'evidence_text' => 'Prueba de automatización', 'recorded_at' => now()->subDays(2), 'source' => 'MANUAL', 'created_at' => now(), 'updated_at' => now()]);
        }
        DB::table('customers')->where('id', $cv->customer_id)->update(['email' => 'cliente.flujo@correo.test']);
        Audiencia::olvidar();

        return DB::table('conversations')->where('id', $cv->id)->first();
    }

    private function plantillaCorreo(string $marca, string $estado = 'ACTIVE'): string
    {
        return DB::table('email_templates')->insertGetId(['brand_id' => $marca, 'code' => 'EML-'.random_int(1000, 9999), 'name' => 'Seguimiento', 'subject' => 'Hola {{nombre}}',
            'blocks' => '[]', 'html' => '<p>Hola {{nombre}}</p><!--pie-->', 'text_body' => 'Hola {{nombre}}', 'status' => $estado, 'created_at' => now(), 'updated_at' => now()], 'id');
    }

    /** El seguimiento que pidió gerencia: 12 horas después de cerrar el chat, si no escribió, un mensaje y una tarea. */
    private function seguimiento(string $marca, string $correo, string $canal = 'AUTO'): array
    {
        return ['brand_id' => $marca, 'name' => 'Seguimiento a las 12 horas', 'trigger_event' => 'conversation.closed', 'reentry_days' => 30, 'steps' => [
            ['tipo' => 'esperar', 'horas' => 12],
            ['tipo' => 'condicion', 'regla' => 'no_respondio'],
            ['tipo' => 'enviar', 'canal' => $canal, 'texto' => 'Hola {{cliente}}, ¿te ayudamos con tu pedido de {{marca}}?', 'plantilla_correo_id' => $correo],
            ['tipo' => 'tarea', 'nota' => 'Llamar para cerrar la venta', 'vence_horas' => 24, 'asignar' => 'responsable'],
        ]];
    }

    /** Emite el evento como lo haría el módulo y lo deja «viejo» para que el motor lo lea. */
    private function evento(string $nombre, string $tabla, string $id): int
    {
        Events::emit($nombre, $tabla, $id, ['by' => 'prueba']);
        $ev = (int) DB::table('domain_events')->max('id');
        // domain_events es de solo inserción: la hora se corrige con el dueño de la base, solo en la prueba.
        DB::connection('pgsql_owner')->table('domain_events')->where('id', $ev)->update(['occurred_at' => $this->t0->copy()->subMinutes(5)]);

        return $ev;
    }

    /* ------------------------------------------------------------ reglas */

    public function test_rn_cmp_25_a_27_arma_valida_activa_y_ya_no_se_edita(): void
    {
        $u = $this->usuario();
        $cv = $this->conversacion();
        $marca = $cv->brand_id;
        $borrador = $this->plantillaCorreo($marca, 'DRAFT');
        $d = $this->seguimiento($marca, $borrador);

        $mal = $d;
        $mal['steps'][0]['horas'] = 0;
        $this->assertStringContainsString('Paso 1', $this->falla('RN-CMP-25', fn () => A::guardar($mal, null, $u))->getMessage());
        $mal = $d;
        unset($mal['steps'][2]['plantilla_correo_id']);
        $this->assertStringContainsString('Paso 3', $this->falla('RN-CMP-25', fn () => A::guardar($mal, null, $u))->getMessage());
        $mal = $d;
        $mal['trigger_event'] = 'pos.shift.closed';
        $this->falla('RN-CMP-25', fn () => A::guardar($mal, null, $u));
        $mal = $d;
        $mal['steps'][2]['plantilla_correo_id'] = $this->plantillaCorreo(DB::table('brands')->where('id', '<>', $marca)->value('id'));
        $this->falla('RN-CMP-25', fn () => A::guardar($mal, null, $u));

        $a = A::guardar($d, null, $u);
        $this->assertSame('DRAFT', $a->status);
        $this->assertMatchesRegularExpression('/^AUT-\d{4}$/', $a->code);
        $this->assertNull($a->steps[2]['plantilla_whatsapp_id'], 'Se limpia lo que el canal no usa');

        // La plantilla de correo en borrador no deja activar; activa, sí.
        $this->falla('RN-CMP-27', fn () => A::activar($a->id, $u));
        DB::table('email_templates')->where('id', $borrador)->update(['status' => 'ACTIVE']);
        $act = A::activar($a->id, $u);
        $this->assertSame('ACTIVE', $act->status);
        $this->assertSame((int) DB::table('domain_events')->max('id') - 1, (int) $act->cursor_event_id, 'Solo cuenta lo que pase desde ahora (el evento de la activación viene después)');
        $this->falla('RN-CMP-26', fn () => A::guardar($d, $a->id, $u));

        // Sin pasos que hagan algo no se activa.
        $solo = A::guardar(['brand_id' => $marca, 'name' => 'Solo espera', 'trigger_event' => 'order.delivered_pod', 'steps' => [['tipo' => 'esperar', 'horas' => 2]]], null, $u);
        $this->falla('RN-CMP-27', fn () => A::activar($solo->id, $u));
        $copia = A::duplicar($a->id, $u);
        $this->assertSame('DRAFT', $copia->status);
        $this->assertSame($a->steps, $copia->steps);
    }

    public function test_rn_cmp_28_seguimiento_al_cerrar_el_chat_espera_revisa_y_escribe_por_la_conversacion_abierta(): void
    {
        $u = $this->usuario();
        $cv = $this->conversacion(abierta: true);
        $a = A::guardar($this->seguimiento($cv->brand_id, $this->plantillaCorreo($cv->brand_id)), null, $u);
        $antes = $this->evento('conversation.closed', 'conversations', $cv->id);
        A::activar($a->id, $u);
        // Lo que pasó antes de activarlo no la dispara.
        $this->assertSame([0, 0], A::correr($this->t0));
        $this->assertNotNull($antes);

        $this->evento('conversation.closed', 'conversations', $cv->id);
        $this->assertSame([1, 0], A::correr($this->t0), 'Entra y queda esperando 12 horas');
        $run = DB::table('automation_runs')->where('automation_id', $a->id)->first();
        $this->assertSame('WAITING', $run->status);
        $this->assertSame(1, (int) $run->step_index);
        $this->assertTrue(Carbon::parse($run->next_at)->eq($this->t0->copy()->addHours(12)));
        $this->assertSame([0, 0], A::correr($this->t0->copy()->addHours(11)), 'Todavía no le toca');

        $mensajes = DB::table('conversation_messages')->where('conversation_id', $cv->id)->count();
        $this->assertSame([0, 3], A::correr($this->t0->copy()->addHours(12)));
        $run = DB::table('automation_runs')->where('id', $run->id)->first();
        $this->assertSame('DONE', $run->status);
        $acc = DB::table('automation_actions')->where('run_id', $run->id)->orderBy('step_index')->get()->keyBy('step_index');
        $this->assertSame('MET', $acc[1]->status);
        $this->assertSame('SENT', $acc[2]->status);
        $this->assertSame('WHATSAPP', $acc[2]->channel, 'Con la conversación abierta va por WhatsApp');
        $this->assertEquals(0, (float) $acc[2]->cost, 'Dentro de la ventana no se cobra plantilla');
        $m = DB::table('conversation_messages')->where('id', $acc[2]->conversation_message_id)->first();
        $this->assertSame($mensajes + 1, DB::table('conversation_messages')->where('conversation_id', $cv->id)->count());
        $this->assertSame('SYSTEM', $m->origin);
        $this->assertStringNotContainsString('{{', $m->body);
        $this->assertSame('DONE', $acc[3]->status);
        $tarea = DB::table('crm_tasks')->where('id', $acc[3]->task_id)->first();
        $this->assertSame('FOLLOW_UP', $tarea->task_type);
        $this->assertSame($cv->customer_id, $tarea->customer_id);
        $this->assertStringContainsString($a->code, $tarea->note);

        // RN-CMP-28: el mismo cliente no vuelve a entrar en los 30 días.
        $this->evento('conversation.closed', 'conversations', $cv->id);
        $this->assertSame([0, 0], A::correr($this->t0->copy()->addHours(13)));
    }

    public function test_rn_cmp_29_por_correo_con_los_frenos_de_las_campanas_y_la_baja_con_un_clic(): void
    {
        $u = $this->usuario();
        $cv = $this->conversacion(abierta: false);
        $marca = $cv->brand_id;
        $conector = Conectores::crear(['provider' => 'ELASTIC_EMAIL', 'environment' => 'SANDBOX', 'name' => 'Correo de prueba', 'brand_id' => $marca], 'Prueba')['id'];
        DB::table('integration_connectors')->where('id', $conector)->update(['status' => 'ACTIVE']);
        $d = $this->seguimiento($marca, $this->plantillaCorreo($marca));
        $d['reentry_days'] = 0;
        $d['steps'] = [$d['steps'][2]];
        $a = A::guardar($d, null, $u);
        A::activar($a->id, $u);

        // De madrugada no manda: lo deja para las 8.
        $this->evento('conversation.closed', 'conversations', $cv->id);
        $noche = $this->t0->copy()->subHours(5);
        $this->assertSame([1, 0], A::correr($noche->copy()->addMinutes(10)));
        $run = DB::table('automation_runs')->where('automation_id', $a->id)->first();
        $this->assertTrue(Carbon::parse($run->next_at)->eq($this->t0), 'Queda para las 8:00');

        // Con la conversación cerrada, AUTO va por correo; sin consentimiento de correo, no sale.
        DB::table('contact_consents')->insert(['customer_id' => $cv->customer_id, 'purpose' => 'MARKETING', 'granted' => false, 'channel' => 'EMAIL', 'brand_id' => $marca,
            'evidence_text' => 'Pidió no recibir correos', 'recorded_at' => now()->subDay(), 'source' => 'MANUAL', 'created_at' => now(), 'updated_at' => now()]);
        Audiencia::olvidar();
        A::correr($this->t0);
        $x = DB::table('automation_actions')->where('run_id', $run->id)->first();
        $this->assertSame(['EMAIL', 'SKIPPED_CONSENT'], [$x->channel, $x->status]);

        // Con consentimiento pero con el tope de la semana lleno, tampoco.
        DB::table('contact_consents')->insert(['customer_id' => $cv->customer_id, 'purpose' => 'MARKETING', 'granted' => true, 'channel' => 'EMAIL', 'brand_id' => $marca,
            'evidence_text' => 'Volvió a aceptar', 'recorded_at' => now(), 'source' => 'MANUAL', 'created_at' => now(), 'updated_at' => now()]);
        DB::table('parameters')->updateOrInsert(['key' => 'cmp_max_marketing_per_week', 'scope' => 'TENANT', 'scope_id' => null], ['value' => '0', 'reason' => 'Prueba', 'description' => 'Prueba']);
        Audiencia::olvidar();
        $this->evento('conversation.closed', 'conversations', $cv->id);
        A::correr($this->t0->copy()->addMinutes(5));
        $this->assertSame(['SKIPPED_CONSENT', 'SKIPPED_FREQUENCY'], DB::table('automation_actions')->where('automation_id', $a->id)->orderBy('status')->pluck('status')->all());

        // Ahora sí: sale por la cola del conector de correo, con su enlace de baja y su costo, y cuenta para el tope.
        DB::table('parameters')->where('key', 'cmp_max_marketing_per_week')->whereNull('scope_id')->update(['value' => '2']);
        $this->evento('conversation.closed', 'conversations', $cv->id);
        A::correr($this->t0->copy()->addMinutes(10));
        $env = DB::table('automation_actions')->where('automation_id', $a->id)->where('status', 'SENT')->first();
        $this->assertNotNull($env);
        $this->assertSame('cliente.flujo@correo.test', $env->email);
        $this->assertGreaterThan(0, (float) $env->cost);
        $cola = DB::table('outbox_messages')->where('connector_id', $conector)->where('idempotency_key', 'cmp-'.$env->id)->first();
        $this->assertNotNull($cola, 'Queda en la cola del conector de la marca');
        $this->assertSame($env->id, json_decode($cola->payload, true)['recipient_id']);
        $this->assertSame(1, Audiencia::enLaSemana($this->t0->copy()->setTimezone('America/Lima')->toDateString(), [$cv->customer_id])[$cv->customer_id] ?? 0);

        // La baja con un clic funciona igual que en las campañas.
        $this->app['auth']->forgetGuards();
        TenantContext::set(null);
        $this->getJson('/api/v1/publico/correo/baja/'.$env->unsubscribe_token)->assertOk()->assertJsonPath('dado_de_baja', false);
        $this->postJson('/api/v1/publico/correo/baja/'.$env->unsubscribe_token)->assertOk();
        $this->usuario();
        $this->assertTrue((bool) DB::table('automation_actions')->where('id', $env->id)->value('opted_out'));
        $this->assertFalse(Audiencia::tieneConsentimiento($cv->customer_id, $marca, 'EMAIL'));
        $this->assertTrue(Audiencia::tieneConsentimiento($cv->customer_id, $marca, 'WHATSAPP'), 'La baja del correo no toca WhatsApp');
        $this->assertTrue(DB::table('email_suppressions')->where('brand_id', $marca)->where('email', 'cliente.flujo@correo.test')->where('active', true)->exists());
    }

    public function test_pausar_y_archivar_y_quien_puede(): void
    {
        $u = $this->usuario();
        $cv = $this->conversacion();
        $a = A::guardar($this->seguimiento($cv->brand_id, $this->plantillaCorreo($cv->brand_id)), null, $u);
        A::activar($a->id, $u);
        $this->evento('conversation.closed', 'conversations', $cv->id);
        A::correr($this->t0);
        A::pausar($a->id, $u);
        $this->assertSame([0, 0], A::correr($this->t0->copy()->addHours(13)), 'Pausado no avanza');
        $this->assertSame('WAITING', DB::table('automation_runs')->where('automation_id', $a->id)->value('status'));
        A::archivar($a->id, $u);
        $run = DB::table('automation_runs')->where('automation_id', $a->id)->first();
        $this->assertSame(['STOPPED', 'ARCHIVED'], [$run->status, $run->stop_reason]);

        $this->assertSame(['00:00', '08:00'], [A::fueraDeHora(Carbon::parse('2026-10-10 23:30', 'America/Lima'))->setTimezone('America/Lima')->format('d H:i') === '11 08:00' ? '00:00' : 'x',
            A::fueraDeHora(Carbon::parse('2026-10-10 06:00', 'America/Lima'))->setTimezone('America/Lima')->format('H:i')]);
        $this->assertNull(A::fueraDeHora(Carbon::parse('2026-10-10 10:00', 'America/Lima')));

        $api = $this->api();
        $api->getJson('/api/v1/cmp/automatizaciones')->assertOk()->assertJsonPath('summary.ARCHIVED', 1);
        $api->getJson('/api/v1/cmp/automatizaciones/'.$a->id)->assertOk()->assertJsonPath('runs.STOPPED', 1);
        $api->getJson('/api/v1/cmp/automatizaciones/'.$a->id.'/clientes')->assertOk()->assertJsonPath('data.0.stop_reason', 'ARCHIVED');
        $api->getJson('/api/v1/cmp/automatizaciones/opciones')->assertOk()->assertJsonPath('triggers.0.value', 'conversation.closed');
        $this->api(self::VENDEDORA)->getJson('/api/v1/cmp/automatizaciones')->assertForbidden();
    }
}
