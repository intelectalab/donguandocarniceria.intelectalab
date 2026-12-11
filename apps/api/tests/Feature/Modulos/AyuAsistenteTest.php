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
