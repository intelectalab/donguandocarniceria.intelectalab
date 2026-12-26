<?php

namespace Tests\Feature\Modulos;

use App\Modulos\Ops\Services\InicioConsola;
use App\Modulos\Ops\Services\Reclamaciones;
use App\Modulos\Ops\Services\UsuariosPlataforma;
use App\Support\TenantContext;
use App\Support\Totp;
use Illuminate\Database\QueryException;
use Illuminate\Routing\Middleware\ThrottleRequests;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

/** Libro de Reclamaciones: la página registra la hoja y solo la consola la lee y responde. */
class OpsReclamacionesTest extends TestCase
{
    private const CLAVE_CONSOLA = 'Consola#Segura2026';

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutMiddleware(ThrottleRequests::class);
    }

    private function hoja(array $cambios = []): array
    {
        return $cambios + ['kind' => 'RECLAMO', 'full_name' => 'Lucía Prueba Díaz', 'doc_type' => 'DNI', 'doc_number' => '45678912', 'phone' => '987 654 321',
            'email' => 'Lucia@LaPrueba.pe', 'address' => 'Av. de Prueba 123, Lima', 'is_minor' => false, 'service' => 'INICIAL', 'service_detail' => 'Plan mensual de diciembre',
            'amount_pen' => '149.00', 'detail' => 'Me cobraron dos veces el mismo mes.', 'request' => 'Que devuelvan un cobro.', 'declared' => true];
    }

    private function consola(?string $token = null): static
    {
        $this->app['auth']->forgetGuards();
        $this->flushHeaders();

        return $this->withHeaders(['Accept' => 'application/json'] + ($token ? ['Authorization' => "Bearer {$token}"] : []));
    }

    private function admin(): string
    {
        $email = 'ana.rios@intelectalab.com';
        $d = ['email' => $email, 'codigo' => UsuariosPlataforma::primeraCuenta($email, 'Ana Ríos Paredes'), 'password' => self::CLAVE_CONSOLA, 'password_confirmation' => self::CLAVE_CONSOLA];
        $secreto = $this->consola()->postJson('/api/v1/consola/activar/preparar', $d)->assertOk()->json('secreto');
        $this->consola()->postJson('/api/v1/consola/activar', $d + ['totp' => Totp::codigo($secreto, Totp::pasoActual())])->assertOk();
        $this->travel(31)->seconds();

        return $this->consola()->postJson('/api/v1/consola/ingreso', ['email' => $email, 'password' => self::CLAVE_CONSOLA, 'codigo' => Totp::codigo($secreto, Totp::pasoActual())])->assertOk()->json('token');
    }

    public function test_la_hoja_se_numera_y_la_app_no_la_puede_leer_ni_borrar(): void
    {
        $r = $this->postJson('/api/v1/publico/reclamaciones', $this->hoja())->assertCreated();
        $this->assertMatchesRegularExpression('/^\d{4}-\d{6}$/', $r->json('number'));
        $this->assertTrue($r->json('copia'));
        $this->assertSame(0, DB::table('complaint_sheets')->count(), 'Sin contexto de plataforma no se ve ninguna hoja');

        $this->expectException(QueryException::class);
        DB::table('complaint_sheets')->delete();
    }

    public function test_valida_los_datos_de_la_hoja(): void
    {
        $this->postJson('/api/v1/publico/reclamaciones', $this->hoja(['doc_number' => '123', 'email' => 'no', 'is_minor' => true, 'detail' => '', 'declared' => false]))
            ->assertUnprocessable()->assertJsonValidationErrors(['doc_number', 'email', 'guardian_name', 'detail', 'declared']);
        $this->postJson('/api/v1/publico/reclamaciones', $this->hoja(['sitio_web' => 'http://spam.example']))->assertUnprocessable();
    }

    public function test_el_plazo_son_quince_dias_habiles_sin_contar_fines_de_semana(): void
    {
        // Miércoles 23/12/2026 a las 10 p. m. de Lima (ya es jueves en UTC): cuenta desde el miércoles.
        $this->assertSame('2027-01-13', Reclamaciones::vencimiento(Carbon::parse('2026-12-24 03:00:00', 'UTC'))->toDateString());
    }

    public function test_la_consola_la_responde_una_sola_vez(): void
    {
        $numero = $this->postJson('/api/v1/publico/reclamaciones', $this->hoja())->json('number');
        $t = $this->admin();
        $h = collect($this->consola($t)->getJson('/api/v1/consola/reclamaciones')->assertOk()->json('data'))->firstWhere('number', $numero);
        $this->assertSame('PENDING', $h['status']);
        $this->assertSame('lucia@laprueba.pe', $h['email']);

        $ruta = "/api/v1/consola/reclamaciones/{$h['id']}/responder";
        $this->consola($t)->postJson($ruta, ['answer' => 'Corto'])->assertUnprocessable();
        $this->consola($t)->postJson($ruta, ['answer' => 'Confirmamos el cobro duplicado y ya pedimos la devolución.'])->assertOk();
        $this->consola($t)->postJson($ruta, ['answer' => 'Otra respuesta distinta a la primera.'])->assertStatus(422);
        $h = collect($this->consola($t)->getJson('/api/v1/consola/reclamaciones')->json('data'))->firstWhere('number', $numero);
        $this->assertSame('ANSWERED', $h['status']);
    }

    public function test_sin_sesion_de_consola_no_se_leen(): void
    {
        $this->consola()->getJson('/api/v1/consola/reclamaciones')->assertUnauthorized();
    }

    public function test_el_inicio_cuenta_lo_pendiente_y_los_reclamos_solo_los_ve_quien_los_atiende(): void
    {
        $this->consola()->getJson('/api/v1/consola/inicio')->assertUnauthorized();
        $this->consola()->getJson('/api/v1/consola/pendientes')->assertUnauthorized();

        $token = $this->admin();
        $antes = $this->consola($token)->getJson('/api/v1/consola/inicio')->assertOk()->assertJsonPath('reclamos.n', 0)->assertJsonPath('reclamos.vence', null)
            ->assertJsonStructure(['tickets' => ['n', 'vencidos', 'desde'], 'demos' => ['n'], 'pagos' => ['n', 'deuda'], 'negocio' => ['activas', 'total', 'prueba', 'pruebas_por_terminar', 'mrr'], 'sistema' => ['caidos', 'incidentes']]);
        // El mismo número que la pantalla Empresas.
        $this->assertSame(count($this->consola($token)->getJson('/api/v1/consola/empresas')->json('data')), $antes->json('negocio.total'));

        $this->consola()->postJson('/api/v1/publico/reclamaciones', $this->hoja())->assertCreated();
        $this->consola($token)->getJson('/api/v1/consola/pendientes')->assertOk()->assertJsonPath('reclamos.n', 1)->assertJsonPath('reclamos.vencidos', 0)->assertJsonMissingPath('negocio');
        $this->travel(40)->days();
        $quien = ['id' => null, 'role' => 'PLATFORM_ADMIN', 'status' => 'ACTIVE'];
        TenantContext::platform();
        $this->assertSame(1, InicioConsola::pendientes($quien)['reclamos']['vencidos']);
        $this->assertNull(InicioConsola::pendientes(['role' => 'READ_ONLY'] + $quien)['reclamos'], 'Solo consulta no ve ni cuántos reclamos hay');
    }
}
