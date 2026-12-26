<?php

namespace Tests\Feature\Modulos;

use App\Modulos\Ops\Services\UsuariosPlataforma;
use App\Support\Totp;
use Illuminate\Support\Facades\DB;
use Illuminate\Testing\TestResponse;
use Tests\TestCase;

/** «Datos del negocio»: se cambian en la consola y salen en la página pública sin volver a compilar. */
class OpsDatosNegocioTest extends TestCase
{
    private const CLAVE_CONSOLA = 'Consola#Segura2026';

    private const DATOS = ['razon_social' => 'Empresa de Prueba S.A.C.', 'ruc' => '20000000010', 'direccion' => 'Calle Ejemplo 1, Lima', 'telefono' => '(01) 555 0000', 'whatsapp' => '987 654 321',
        'horario' => 'De 9 a 6', 'correo_soporte' => 'Ayuda@Prueba.pe', 'correo_privacidad' => null, 'correo_reclamos' => 'reclamos@prueba.pe',
        'facebook' => 'www.facebook.com/prueba', 'instagram' => '', 'tiktok' => null, 'youtube' => null];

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

    private function guardar(string $token, array $cambios = []): TestResponse
    {
        return $this->consola($token)->putJson('/api/v1/consola/negocio', $cambios + self::DATOS);
    }

    public function test_lo_que_se_guarda_sale_en_la_pagina_y_queda_en_la_bitacora(): void
    {
        // Sin configurar, lo que no se conoce sale vacío: nunca un dato de ejemplo.
        $this->consola()->getJson('/api/v1/publico/negocio')->assertOk()->assertJsonPath('ruc', null)->assertJsonPath('whatsapp', null)->assertJsonMissingPath('correo_reclamos');

        $token = $this->admin();
        $this->guardar($token)->assertOk()->assertJsonPath('cambiado_por', 'Ana Ríos Paredes')->assertJsonPath('data.correo_reclamos', 'reclamos@prueba.pe');
        $this->consola()->getJson('/api/v1/publico/negocio')->assertOk()->assertJsonMissingPath('correo_reclamos')
            ->assertJson(['ruc' => '20000000010', 'whatsapp' => '51987654321', 'correo_soporte' => 'ayuda@prueba.pe', 'correo_privacidad' => null,
                'facebook' => 'https://www.facebook.com/prueba', 'instagram' => null]);

        $this->guardar($token)->assertStatus(422)->assertJsonPath('code', 'RN-OPS-05');
        $this->guardar($token, ['direccion' => 'Calle Ejemplo 2, Lima'])->assertOk();
        $detalle = json_decode(DB::table('platform_audit_log')->where('action', 'BUSINESS_DATA_CHANGED')->orderByDesc('occurred_at')->orderByDesc('id')->get()
            ->first(fn ($f) => str_contains($f->detail, 'Ejemplo 2'))->detail, true);
        $this->assertSame(['antes' => ['direccion' => 'Calle Ejemplo 1, Lima'], 'despues' => ['direccion' => 'Calle Ejemplo 2, Lima']], $detalle);
        $this->assertSame(2, DB::table('platform_parameter_history')->where('key', 'negocio_datos')->count());

        // No se mezclan con los parámetros ni se cambian por esa puerta.
        $p = $this->consola($token)->getJson('/api/v1/consola/parametros')->assertOk();
        $this->assertNotContains('negocio_datos', array_merge(array_column($p->json('data'), 'key'), array_column($p->json('historial'), 'key')));
        $this->consola($token)->putJson('/api/v1/consola/parametros/negocio_datos', ['value' => 'x', 'reason' => 'Por otra puerta'])->assertStatus(422);
    }

    public function test_valida_cada_dato(): void
    {
        $token = $this->admin();
        foreach ([
            'razon_social' => [''], 'ruc' => ['20000000011', '123'], 'telefono' => ['llámame', '<b>1</b>'], 'whatsapp' => ['12345', '51 111 111 111', 'javascript:1'],
            'correo_soporte' => ['no es correo'],
            'facebook' => ['http://facebook.com/x', 'https://facebook.com', 'https://malo.com/facebook.com', 'https://facebook.com.malo.com/x', 'javascript:alert(1)', 'https://facebook.com@malo.com/x'],
            'youtube' => ['https://www.facebook.com/x'],
        ] as $campo => $malos) {
            foreach ($malos as $malo) {
                $this->guardar($token, [$campo => $malo])->assertStatus(422)->assertJsonValidationErrors($campo);
            }
        }
        $this->guardar($token, ['whatsapp' => '+51 987-654-321', 'youtube' => 'https://www.youtube.com/@prueba'])->assertOk()->assertJsonPath('data.whatsapp', '51987654321');
    }

    public function test_solo_un_administrador_de_plataforma_los_cambia(): void
    {
        $this->consola()->getJson('/api/v1/consola/negocio')->assertUnauthorized();
        $this->consola()->putJson('/api/v1/consola/negocio', self::DATOS)->assertUnauthorized();
        $token = $this->admin();
        DB::table('platform_users')->where('email', 'ana.rios@intelectalab.com')->update(['role' => 'SUPPORT_L2']);
        $this->consola($token)->getJson('/api/v1/consola/negocio')->assertOk();
        $this->guardar($token)->assertStatus(422)->assertJsonPath('code', 'RN-OPS-10');
        $this->assertSame(0, DB::table('platform_parameter_history')->where('key', 'negocio_datos')->count());
    }
}
