<?php

namespace Tests\Feature\Modulos;

use App\Modulos\Ayu\Services\Asistente\Asistente;
use App\Modulos\Ayu\Services\Asistente\Consulta;
use App\Modulos\Ayu\Services\Asistente\Motor;
use App\Modulos\Ayu\Services\Asistente\MotorDeReglas;
use App\Support\TenantContext;
use Illuminate\Database\QueryException;
use Illuminate\Routing\Middleware\ThrottleRequests;
use Illuminate\Support\Facades\DB;
use RuntimeException;
use Tests\TestCase;

/** AYU · Ayudante (Alt+K): motor intercambiable, respuestas por tipo y registro de preguntas sin números. */
class AyuAsistenteTest extends TestCase
{
    private const VENDEDORA = 'ana.torres@donguando.pe';

    private const GERENTE = 'rquispe@donguando.pe';

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutMiddleware(ThrottleRequests::class);
    }

    /** Consultas de prueba: una con permiso que pide nombre, una por código y una sin permiso. */
    private function consultas(): array
    {
        $eco = fn (array $p) => Asistente::tarjeta('Eco', json_encode($p));

        return [
            new Consulta('saldo', 'Saldo de un cliente', ['saldo', 'debe', 'deuda'], ['¿Cuánto debe Carnes Lima?'], null, $eco, necesita: 'nombre'),
            new Consulta('pedido', 'Estado de un pedido', ['pedido', 'como va el pedido'], ['¿Cómo va el pedido PED-000123?'], null, $eco, prefijo: 'PED', necesita: 'codigo'),
            new Consulta('caja', 'Cuadre de caja', ['caja', 'cuadre'], ['¿Cuadró la caja?'], 'rol', $eco),
        ];
    }

    public function test_motor_de_reglas_reconoce_codigos_palabras_sinonimos_y_nombres(): void
    {
        $m = new MotorDeReglas;
        $c = $this->consultas();

        $this->assertSame(['consulta' => 'pedido', 'codigo' => 'PED-000123', 'nombre' => null, 'puntaje' => 10], $m->interpretar('¿cómo va el ped-000123?', $c));
        $r = $m->interpretar('¿Cuánto saldo tiene Carnes Los Andes?', $c);
        $this->assertSame('saldo', $r['consulta']);
        $this->assertSame('carnes los andes', $r['nombre']);
        // La palabra propia de la empresa se cambia por lo que significa.
        $this->assertSame('saldo', $m->interpretar('¿cuánto es la cuenta de Carnes Lima?', $c, ['cuenta' => 'saldo'])['consulta']);
        $this->assertNull($m->interpretar('el clima de mañana', $c));
    }

    public function test_tipos_de_respuesta_y_consultas_sin_permiso_sin_cifras(): void
    {
        $c = $this->consultas();

        $this->assertSame('saludo', Asistente::responder('¡Hola!', $c)['tipo']);
        $this->assertSame(['¿Cuánto debe Carnes Lima?'], Asistente::responder('buenas', $c)['sugerencias'], 'sin las de código ni las bloqueadas');
        $this->assertSame('capacidades', Asistente::responder('¿qué puedes hacer?', $c)['tipo']);
        // «¿Cómo hago…?» va al manual aunque nombre una consulta; «¿cómo va…?» sí es un dato.
        $this->assertSame('manual', Asistente::responder('¿Cómo registro el saldo inicial?', $c)['tipo']);
        $this->assertSame('respuesta', Asistente::responder('¿Cómo va el pedido PED-000123?', $c)['tipo']);

        $sin = Asistente::responder('¿cuadró la caja de hoy?', $c);
        $this->assertSame('sin_permiso', $sin['tipo']);
        $this->assertSame('rol', $sin['bloqueo']);
        $this->assertSame([], $sin['tarjeta']['filas']);
        $this->assertStringNotContainsString('Eco', json_encode($sin));
    }

    public function test_el_motor_se_cambia_por_configuracion_y_si_falla_responde_el_manual(): void
    {
        $c = $this->consultas();

        config(['asistente.motor' => MotorDePrueba::class]);
        $this->assertInstanceOf(MotorDePrueba::class, Asistente::motor());
        $this->assertSame('saldo', Asistente::responder('lo que sea', $c)['consulta']);

        // Una clase que no existe o no cumple el contrato: se usan las reglas.
        config(['asistente.motor' => 'App\\NoExiste']);
        $this->assertInstanceOf(MotorDeReglas::class, Asistente::motor());
        config(['asistente.motor' => self::class]);
        $this->assertInstanceOf(MotorDeReglas::class, Asistente::motor());

        // Si el motor falla (por ejemplo la IA no responde), la pregunta va al manual.
        config(['asistente.motor' => MotorQueFalla::class]);
        $this->assertSame('manual', Asistente::responder('¿cuánto saldo tiene Carnes Lima?', $c)['tipo']);
    }

    public function test_explicame_y_el_video_de_un_modulo_los_responde_el_manual(): void
    {
        $gerente = $this->ingresar(self::DG, 'rquispe@donguando.pe');
        foreach (['Explícame la caja', '¿Tienes un video de caja?', 'Quiero ver el tutorial de cobros', '¿Cómo funciona caja?'] as $pregunta) {
            $this->desde(self::DG, $gerente)->postJson('/api/v1/asistente/preguntar', ['pregunta' => $pregunta, 'en_manual' => 1])
                ->assertOk()->assertJson(['tipo' => 'manual', 'como_hago' => true]);
        }
    }

    public function test_registro_sin_numeros_solo_de_lo_no_encontrado_y_la_opinion_solo_de_quien_pregunto(): void
    {
        $vendedora = $this->ingresar(self::DG, self::VENDEDORA);
        $this->desde(self::DG, $vendedora)->getJson('/api/v1/asistente')->assertOk()->assertJsonStructure(['sugerencias']);

        // Lo que el manual respondió queda sin texto.
        $manual = $this->desde(self::DG, $vendedora)->postJson('/api/v1/asistente/preguntar', ['pregunta' => '¿Cómo tomo un pedido?', 'en_manual' => 2])
            ->assertOk()->assertJson(['tipo' => 'manual', 'como_hago' => true]);
        // Lo que no se encontró guarda el texto, sin números (DNI, montos, teléfonos).
        $nada = $this->desde(self::DG, $vendedora)->postJson('/api/v1/asistente/preguntar', ['pregunta' => 'cliente 45879632 pagó 150.50', 'en_manual' => 0])
            ->assertOk()->assertJson(['tipo' => 'manual']);
        // Los saludos no se registran.
        $this->desde(self::DG, $vendedora)->postJson('/api/v1/asistente/preguntar', ['pregunta' => 'Hola'])->assertOk()->assertJson(['tipo' => 'saludo', 'id' => null]);

        // Se lee dentro de la empresa: la prueba corre en una transacción que el dueño de la base no ve.
        $dg = DB::connection('pgsql_owner')->table('tenants')->where('short', 'Don Guando')->value('id');
        TenantContext::set(TenantContext::find($dg));
        $filas = DB::table('assistant_questions')->whereIn('id', [$manual->json('id'), $nada->json('id')])->get()->keyBy('id');
        TenantContext::set(null);
        $this->assertCount(2, $filas);
        $this->assertSame('MANUAL', $filas[$manual->json('id')]->outcome);
        $this->assertNull($filas[$manual->json('id')]->question);
        $this->assertSame('UNKNOWN', $filas[$nada->json('id')]->outcome);
        $this->assertSame('cliente ######## pagó ###.##', $filas[$nada->json('id')]->question);
        $this->assertSame($dg, $filas[$nada->json('id')]->tenant_id);

        // Entradas inválidas.
        $this->desde(self::DG, $vendedora)->postJson('/api/v1/asistente/preguntar', ['pregunta' => str_repeat('a', 201)])->assertStatus(422);
        $this->desde(self::DG, $vendedora)->postJson('/api/v1/asistente/preguntar', ['pregunta' => 'x', 'en_manual' => -1])->assertStatus(422);

        // «¿Te sirvió?» solo lo marca quien preguntó.
        $this->desde(self::DG, $this->ingresar(self::DG, self::GERENTE))->postJson("/api/v1/asistente/preguntas/{$nada->json('id')}/opinion", ['util' => true])->assertNotFound();
        $this->desde(self::DG, $vendedora)->postJson("/api/v1/asistente/preguntas/{$nada->json('id')}/opinion", ['util' => false])->assertOk();
        TenantContext::set(TenantContext::find($dg));
        $this->assertFalse(DB::table('assistant_questions')->where('id', $nada->json('id'))->value('helpful'));
        TenantContext::set(null);
        $this->desde(self::DG, $vendedora)->postJson('/api/v1/asistente/preguntas/no-es-uuid/opinion', ['util' => true])->assertNotFound();
    }

    public function test_la_app_no_reescribe_preguntas_ni_ve_las_de_otra_empresa(): void
    {
        $id = $this->desde(self::DG, $this->ingresar(self::DG, self::VENDEDORA))
            ->postJson('/api/v1/asistente/preguntar', ['pregunta' => 'algo que no existe', 'en_manual' => 0])->assertOk()->json('id');

        $owner = DB::connection('pgsql_owner');
        $dg = $owner->table('tenants')->where('short', 'Don Guando')->value('id');
        $otra = $owner->table('tenants')->where('id', '<>', $dg)->value('id');

        // Otra empresa no la ve (RLS).
        TenantContext::set(TenantContext::find($otra));
        $this->assertSame(0, DB::table('assistant_questions')->where('id', $id)->count());

        // Su empresa la ve, pero la app solo puede cambiar «¿Te sirvió?», no el texto.
        TenantContext::set(TenantContext::find($dg));
        $this->assertSame(1, DB::table('assistant_questions')->where('id', $id)->count());
        DB::table('assistant_questions')->where('id', $id)->update(['helpful' => true]);
        try {
            DB::transaction(fn () => DB::table('assistant_questions')->where('id', $id)->update(['question' => 'otra cosa']));
            $this->fail('La app pudo reescribir la pregunta.');
        } catch (QueryException $e) {
            $this->assertStringContainsString('permission denied', $e->getMessage());
        } finally {
            TenantContext::set(null);
        }
    }

    public function test_con_la_empresa_en_solo_lectura_se_puede_seguir_preguntando(): void
    {
        $dg = DB::connection('pgsql_owner')->table('tenants')->where('short', 'Don Guando')->value('id');
        $token = $this->ingresar(self::DG, self::VENDEDORA);
        // La suscripción en solo lectura bloquea lo que registra; el ayudante solo consulta.
        TenantContext::set(TenantContext::find($dg));
        DB::table('subscriptions')->insert(['tenant_id' => $dg, 'plan_code' => DB::table('saas_plans')->value('code'), 'status' => 'READ_ONLY']);
        TenantContext::set(null);
        $this->desde(self::DG, $token)->postJson('/api/v1/cli/clientes', ['name' => 'Prueba'])->assertStatus(402);
        $this->desde(self::DG, $token)->postJson('/api/v1/asistente/preguntar', ['pregunta' => '¿Dónde veo mis ventas?', 'en_manual' => 1])->assertOk();
    }

    /** Las consultas de la empresa con la sesión de alguien (el contexto se limpia al terminar). */
    private function conSesion(string $email, callable $f): mixed
    {
        $dg = DB::connection('pgsql_owner')->table('tenants')->where('short', 'Don Guando')->value('id');
        TenantContext::set(TenantContext::find($dg));
        try {
            return $f(\App\Models\User::where('email', $email)->first());
        } finally {
            TenantContext::set(null);
        }
    }

    public function test_preguntas_reales_llegan_a_la_consulta_correcta(): void
    {
        $preguntas = [
            '¿Cuántos pedidos tenemos hoy?' => 'pedidos_hoy',
            'pedidos de hoy' => 'pedidos_hoy',
            '¿Qué pedidos faltan confirmar?' => 'pedidos_borradores',
            'borradores' => 'pedidos_borradores',
            '¿Qué pedidos tienen algo pendiente?' => 'pedidos_alertas',
            '¿Cómo va el pedido P-000123?' => 'pedido',
            'estado del p-45' => 'pedido',
            '¿Cuánto tenemos vencido por cobrar?' => 'por_cobrar',
            'cuentas por cobrar' => 'por_cobrar',
            '¿Cuánto debe Carnes Lima?' => 'saldo_cliente',
            'saldo de Bodega San Juan' => 'saldo_cliente',
            '¿Cuál es el celular de Carnes Lima?' => 'cliente',
            'ruc de Restaurante El Buen Sabor' => 'cliente',
            '¿Cuánto gastamos este mes?' => 'gastos_mes',
            '¿Qué gastos tengo por aprobar?' => 'gastos_por_aprobar',
            '¿Qué lotes están por vencer?' => 'lotes_por_vencer',
            '¿Cómo van las rutas de hoy?' => 'rutas_hoy',
            '¿Hay comprobantes rechazados por SUNAT?' => 'comprobantes_sunat',
            '¿Qué cajas están abiertas?' => 'turnos_abiertos',
        ];
        $this->conSesion(self::GERENTE, function ($u) use ($preguntas) {
            $consultas = \App\Modulos\Ayu\Services\Asistente\Consultas::de($u);
            $m = new MotorDeReglas;
            foreach ($preguntas as $pregunta => $clave) {
                $this->assertSame($clave, $m->interpretar($pregunta, $consultas)['consulta'] ?? null, $pregunta);
            }
            $this->assertSame('carnes lima', $m->interpretar('¿Cuánto debe Carnes Lima?', $consultas)['nombre']);
            // Cada ejemplo del catálogo lleva a su propia consulta.
            foreach ($consultas as $c) {
                foreach ($c->ejemplos as $e) {
                    $this->assertSame($c->clave, $m->interpretar($e, $consultas)['consulta'] ?? null, $e);
                }
            }
        });
    }

    public function test_todas_las_consultas_corren_con_el_gerente(): void
    {
        $this->conSesion(self::GERENTE, function ($u) {
            $consultas = \App\Modulos\Ayu\Services\Asistente\Consultas::de($u);
            $this->assertCount(13, $consultas);
            $pedido = DB::table('sales_orders')->value('number');
            $cliente = DB::table('customers')->whereNull('merged_into_id')->value('full_name');
            foreach ($consultas as $c) {
                $this->assertNull($c->bloqueo, $c->clave);
                $t = ($c->responder)(['codigo' => $pedido, 'nombre' => mb_substr((string) $cliente, 0, 6)]);
                $this->assertNotSame('', $t['titulo'], $c->clave);
                $this->assertIsArray($t['filas'], $c->clave);
            }
            // Un pedido real responde con su ficha; un comodín de búsqueda no trae a todos los clientes.
            $ficha = collect($consultas)->firstWhere('clave', 'pedido');
            $this->assertStringContainsString('/m/ped/ped-03?id=', ($ficha->responder)(['codigo' => $pedido, 'nombre' => null])['enlace']);
            $comodin = (collect($consultas)->firstWhere('clave', 'cliente')->responder)(['codigo' => null, 'nombre' => '%']);
            $this->assertSame([], $comodin['filas']);
            $this->assertStringStartsWith('Escribe el nombre', $comodin['texto']);
        });
    }

    public function test_la_vendedora_recibe_candado_sin_cifras_y_solo_sus_pedidos(): void
    {
        $vendedora = $this->ingresar(self::DG, self::VENDEDORA);

        // No tiene Gastos: candado de rol, sin ninguna fila ni monto.
        $r = $this->desde(self::DG, $vendedora)->postJson('/api/v1/asistente/preguntar', ['pregunta' => '¿Cuánto gastamos este mes?'])->assertOk();
        $r->assertJson(['tipo' => 'sin_permiso', 'bloqueo' => 'rol', 'consulta' => 'gastos_mes']);
        $this->assertSame([], $r->json('tarjeta.filas'));
        $this->assertStringNotContainsString('S/', json_encode($r->json()));

        // Sus sugerencias no traen lo que no puede usar.
        $sug = $this->desde(self::DG, $vendedora)->getJson('/api/v1/asistente')->assertOk()->json('sugerencias');
        $this->assertNotContains('¿Cuánto gastamos este mes?', $sug);
        $this->assertContains('¿Cuántos pedidos tenemos hoy?', $sug);

        // El pedido de otra vendedora responde como si no existiera.
        $ana = DB::connection('pgsql_mantenimiento')->table('users')->where('email', self::VENDEDORA)->value('id');
        $ajeno = DB::connection('pgsql_mantenimiento')->table('sales_orders')->whereNotNull('seller_id')->where('seller_id', '<>', $ana)->value('number');
        $r = $this->desde(self::DG, $vendedora)->postJson('/api/v1/asistente/preguntar', ['pregunta' => "¿Cómo va el pedido {$ajeno}?"])->assertOk();
        $r->assertJson(['tipo' => 'respuesta', 'consulta' => 'pedido']);
        $this->assertSame('No encontré ese pedido entre los que puedes ver.', $r->json('tarjeta.texto'));
        $this->assertSame([], $r->json('tarjeta.filas'));
        // Y el gerente sí lo ve.
        $this->desde(self::DG, $this->ingresar(self::DG, self::GERENTE))->postJson('/api/v1/asistente/preguntar', ['pregunta' => "¿Cómo va el pedido {$ajeno}?"])
            ->assertOk()->assertJsonPath('tarjeta.titulo', "Pedido {$ajeno}")->assertJsonCount(5, 'tarjeta.filas');

        // Sin «ver todas las cuentas por cobrar», solo cuenta sus ventas.
        $this->desde(self::DG, $vendedora)->postJson('/api/v1/asistente/preguntar', ['pregunta' => 'cuentas por cobrar'])->assertOk()
            ->assertJson(['tipo' => 'respuesta'])->assertJsonPath('tarjeta.texto', fn ($t) => str_contains($t, 'Solo tus ventas.'));
    }

    public function test_con_el_modulo_apagado_el_candado_es_del_plan(): void
    {
        $this->conSesion(self::GERENTE, fn () => DB::table('tenant_modules')->where('module_code', 'DEL')->update(['enabled' => false]));
        \App\Support\Access::forget();
        $r = $this->desde(self::DG, $this->ingresar(self::DG, self::GERENTE))->postJson('/api/v1/asistente/preguntar', ['pregunta' => '¿Cómo van las rutas de hoy?'])->assertOk();
        $r->assertJson(['tipo' => 'sin_permiso', 'bloqueo' => 'plan']);
        $this->assertSame([], $r->json('tarjeta.filas'));
    }

    public function test_palabras_propias_solo_las_ensena_quien_administra_y_valen_para_su_empresa(): void
    {
        $gerente = $this->ingresar(self::DG, self::GERENTE);
        $vendedora = $this->ingresar(self::DG, self::VENDEDORA);

        // La vendedora no administra usuarios ni roles: no enseña ni ve lo no encontrado.
        $this->desde(self::DG, $vendedora)->getJson('/api/v1/asistente')->assertOk()->assertJson(['puede_ensenar' => false]);
        $this->desde(self::DG, $vendedora)->getJson('/api/v1/asistente/ensenar')->assertForbidden();
        $this->desde(self::DG, $vendedora)->postJson('/api/v1/asistente/sinonimos', ['termino' => 'chamba', 'significa' => 'pedidos de hoy'])->assertForbidden();

        $this->desde(self::DG, $gerente)->getJson('/api/v1/asistente')->assertOk()->assertJson(['puede_ensenar' => true]);
        $id = $this->desde(self::DG, $gerente)->postJson('/api/v1/asistente/sinonimos', ['termino' => '  Chamba ', 'significa' => 'pedidos de hoy'])
            ->assertCreated()->assertJson(['term' => 'Chamba'])->json('id');
        // Repetida (aunque cambien las mayúsculas), igual a su significado o sin letras: no.
        $this->desde(self::DG, $gerente)->postJson('/api/v1/asistente/sinonimos', ['termino' => 'CHAMBA', 'significa' => 'otra cosa'])->assertStatus(422);
        $this->desde(self::DG, $gerente)->postJson('/api/v1/asistente/sinonimos', ['termino' => 'Pedido', 'significa' => 'pedido'])->assertStatus(422);
        $this->desde(self::DG, $gerente)->postJson('/api/v1/asistente/sinonimos', ['termino' => '%%', 'significa' => 'pedidos'])->assertStatus(422);

        // La palabra vale para toda la empresa: la vendedora la usa.
        $this->desde(self::DG, $vendedora)->postJson('/api/v1/asistente/preguntar', ['pregunta' => '¿cuánta chamba tenemos?'])->assertOk()
            ->assertJson(['tipo' => 'respuesta', 'consulta' => 'pedidos_hoy']);

        // Lo no encontrado sale sin números y agrupado.
        $this->desde(self::DG, $vendedora)->postJson('/api/v1/asistente/preguntar', ['pregunta' => 'xyz raro 123', 'en_manual' => 0])->assertOk();
        $this->desde(self::DG, $vendedora)->postJson('/api/v1/asistente/preguntar', ['pregunta' => 'xyz raro 456', 'en_manual' => 0])->assertOk();
        $e = $this->desde(self::DG, $gerente)->getJson('/api/v1/asistente/ensenar')->assertOk();
        $this->assertContains(['question' => 'xyz raro ###', 'veces' => 2], collect($e->json('no_encontradas'))->map(fn ($q) => ['question' => $q['question'], 'veces' => $q['veces']])->all());
        $this->assertSame(['Chamba'], array_column($e->json('sinonimos'), 'term'));

        // Otra empresa no la ve (RLS).
        $owner = DB::connection('pgsql_owner');
        $dg = $owner->table('tenants')->where('short', 'Don Guando')->value('id');
        TenantContext::set(TenantContext::find($owner->table('tenants')->where('id', '<>', $dg)->value('id')));
        $this->assertSame(0, DB::table('assistant_aliases')->count());
        TenantContext::set(null);

        // Se quita; una que no existe da 404.
        $this->desde(self::DG, $gerente)->deleteJson("/api/v1/asistente/sinonimos/{$id}")->assertOk();
        $this->desde(self::DG, $gerente)->deleteJson("/api/v1/asistente/sinonimos/{$id}")->assertNotFound();
        $this->desde(self::DG, $vendedora)->postJson('/api/v1/asistente/preguntar', ['pregunta' => '¿cuánta chamba tenemos?'])->assertOk()->assertJson(['tipo' => 'manual']);
    }

    public function test_ayudante_de_la_consola_responde_datos_de_control_solo_con_su_sesion(): void
    {
        $email = 'ana.rios@intelectalab.com';
        $clave = 'Consola#Segura2026';
        $codigo = \App\Modulos\Ops\Services\UsuariosPlataforma::primeraCuenta($email, 'Ana Ríos Paredes');
        $consola = fn (?string $t = null) => $this->desde('localhost', null)->withHeaders($t ? ['Authorization' => "Bearer {$t}"] : []);
        $prep = $consola()->postJson('/api/v1/consola/activar/preparar', ['email' => $email, 'codigo' => $codigo, 'password' => $clave, 'password_confirmation' => $clave])->assertOk();
        $secreto = $prep->json('secreto');
        $consola()->postJson('/api/v1/consola/activar', ['email' => $email, 'codigo' => $codigo, 'password' => $clave, 'password_confirmation' => $clave,
            'totp' => \App\Support\Totp::codigo($secreto, \App\Support\Totp::pasoActual())])->assertOk();
        $this->travel(31)->seconds();
        $token = $consola()->postJson('/api/v1/consola/ingreso', ['email' => $email, 'password' => $clave,
            'codigo' => \App\Support\Totp::codigo($secreto, \App\Support\Totp::pasoActual())])->assertOk()->json('token');

        $this->assertCount(4, $consola($token)->getJson('/api/v1/consola/asistente')->assertOk()->json('sugerencias'));
        // Cada ejemplo llega a su consulta y responde sin error.
        foreach (\App\Modulos\Ayu\Services\Asistente\ConsultasConsola::todas() as $c) {
            $r = $consola($token)->postJson('/api/v1/consola/asistente/preguntar', ['pregunta' => $c->ejemplos[0]])->assertOk();
            $this->assertSame('respuesta', $r->json('tipo'), $c->ejemplos[0]);
            $this->assertSame($c->clave, $r->json('consulta'), $c->ejemplos[0]);
            $this->assertNull($r->json('id'), 'la consola no guarda preguntas');
        }
        // Una empresa sin suscripción (el piloto) también se encuentra.
        $consola($token)->postJson('/api/v1/consola/asistente/preguntar', ['pregunta' => '¿Cómo está la empresa Don Guando?'])->assertOk()
            ->assertJsonPath('tarjeta.filas.0.texto', 'Don Guando');

        // Sin sesión de consola, o con la de una empresa, no entra.
        $consola()->getJson('/api/v1/consola/asistente')->assertUnauthorized();
        $this->desde(self::DG, $this->ingresar(self::DG, self::GERENTE))->postJson('/api/v1/consola/asistente/preguntar', ['pregunta' => 'mora'])->assertUnauthorized();
    }
}

final class MotorDePrueba implements Motor
{
    public function interpretar(string $pregunta, array $consultas, array $sinonimos = []): ?array
    {
        return ['consulta' => 'saldo', 'codigo' => null, 'nombre' => 'X', 'puntaje' => 99];
    }
}

final class MotorQueFalla implements Motor
{
    public function interpretar(string $pregunta, array $consultas, array $sinonimos = []): ?array
    {
        throw new RuntimeException('La IA no respondió.');
    }
}
