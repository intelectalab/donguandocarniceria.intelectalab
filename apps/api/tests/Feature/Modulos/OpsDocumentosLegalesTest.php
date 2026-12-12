<?php

namespace Tests\Feature\Modulos;

use App\Modulos\Ops\Services\UsuariosPlataforma;
use App\Support\Totp;
use Illuminate\Database\QueryException;
use Illuminate\Routing\Middleware\ThrottleRequests;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

/** Términos del servicio y política de privacidad: la versión publicada en la página, su aceptación en el registro, que lo publicado no cambia y las versiones desde la consola. */
class OpsDocumentosLegalesTest extends TestCase
{
    private const CLAVE_CONSOLA = 'Consola#Segura2026';

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutMiddleware(ThrottleRequests::class);
    }

    private function datos(): array
    {
        return [
            'ruc' => '20100047218', 'legal_name' => 'Distribuidora Cárnica del Norte SAC', 'trade_name' => 'Carnes del Norte', 'business_type' => 'DISTRIBUIDORA',
            'tax_regime' => 'MYPE', 'fiscal_address' => 'Av. Industrial 123, Trujillo', 'plan_code' => 'CRECIMIENTO', 'contact_name' => 'Rosa Medina Paz',
            'email' => 'rosa.medina@carnesdelnorte.pe', 'phone' => '987654321', 'password' => 'Norte#Carnes2026', 'password_confirmation' => 'Norte#Carnes2026', 'terms' => true,
        ];
    }

    public function test_la_pagina_muestra_la_version_publicada_como_borrador_sin_revision(): void
    {
        $this->getJson('/api/v1/publico/legal/terminos')->assertOk()
            ->assertJsonPath('version', 1)->assertJsonPath('revisado', false)->assertJsonPath('titulo', 'Términos y condiciones del servicio');
        $p = $this->getJson('/api/v1/publico/legal/privacidad')->assertOk()->json();
        $this->assertStringContainsString('Ley N.º 29733', $p['body_html']);
        $this->assertStringNotContainsString('<script', $p['body_html']);
        $this->getJson('/api/v1/publico/legal/otra')->assertNotFound();
    }

    public function test_el_registro_guarda_que_version_acepto(): void
    {
        $this->postJson('/api/v1/publico/registro', $this->datos(), ['User-Agent' => 'Navegador de prueba'])->assertCreated();
        $s = DB::table('tenant_signups')->where('ruc', '20100047218')->value('id');
        $a = DB::table('legal_acceptances')->where('signup_id', $s)->orderBy('kind')->get();
        $this->assertSame(['PRIVACY', 'TERMS'], $a->pluck('kind')->all());
        $this->assertSame([1, 1], $a->pluck('version')->map(fn ($v) => (int) $v)->all());
        $this->assertSame('rosa.medina@carnesdelnorte.pe', $a[0]->email);
        $this->assertSame('Navegador de prueba', $a[0]->user_agent);
        $this->assertNotNull($a[0]->ip);

        // Sin términos publicados no se registra (y no queda nada a medias).
        DB::table('legal_documents')->where('kind', 'TERMS')->update(['status' => 'REPLACED', 'replaced_at' => now()]);
        $this->postJson('/api/v1/publico/registro', $this->datos())->assertStatus(422);
        $this->assertSame(2, DB::table('legal_acceptances')->count());
    }

    public function test_lo_publicado_no_se_modifica_ni_se_borra(): void
    {
        $id = DB::table('legal_documents')->where('kind', 'TERMS')->value('id');
        foreach ([
            fn () => DB::table('legal_documents')->where('id', $id)->update(['body_html' => '<p>Otro texto</p>']),
            fn () => DB::table('legal_documents')->where('id', $id)->update(['status' => 'DRAFT']),
            fn () => DB::table('legal_documents')->where('id', $id)->delete(),
        ] as $intento) {
            try {
                DB::transaction($intento);
                $this->fail('Debía rechazarse');
            } catch (QueryException $e) {
                $this->assertMatchesRegularExpression('/no se modifica|no se borra|no vuelve atrás/', $e->getMessage());
            }
        }
        // Marcarlo como revisado por el abogado sí se puede.
        DB::table('legal_documents')->where('id', $id)->update(['legal_reviewed' => true, 'reviewed_at' => now()]);
        $this->getJson('/api/v1/publico/legal/terminos')->assertJsonPath('revisado', true);

        // Dos publicadas del mismo tipo, no.
        $this->expectException(QueryException::class);
        DB::table('legal_documents')->insert(['kind' => 'TERMS', 'version' => 2, 'title' => 'Términos', 'status' => 'PUBLISHED', 'published_at' => now()]);
    }

    private function consola(?string $token = null): static
    {
        $this->app['auth']->forgetGuards();
        $this->flushHeaders();

        return $this->withHeaders(['Accept' => 'application/json'] + ($token ? ['Authorization' => "Bearer {$token}"] : []));
    }

    private function activar(string $email, string $codigo): string
    {
        $prep = $this->consola()->postJson('/api/v1/consola/activar/preparar', ['email' => $email, 'codigo' => $codigo, 'password' => self::CLAVE_CONSOLA,
            'password_confirmation' => self::CLAVE_CONSOLA])->assertOk();
        $secreto = $prep->json('secreto');
        $this->consola()->postJson('/api/v1/consola/activar', ['email' => $email, 'codigo' => $codigo, 'password' => self::CLAVE_CONSOLA,
            'password_confirmation' => self::CLAVE_CONSOLA, 'totp' => Totp::codigo($secreto, Totp::pasoActual())])->assertOk();

        return $secreto;
    }

    private function entrar(string $email, string $secreto): string
    {
        $this->travel(31)->seconds();

        return $this->consola()->postJson('/api/v1/consola/ingreso', ['email' => $email, 'password' => self::CLAVE_CONSOLA,
            'codigo' => Totp::codigo($secreto, Totp::pasoActual())])->assertOk()->json('token');
    }

    private function admin(): string
    {
        return $this->entrar('ana.rios@intelectalab.com', $this->activar('ana.rios@intelectalab.com', UsuariosPlataforma::primeraCuenta('ana.rios@intelectalab.com', 'Ana Ríos Paredes')));
    }

    private function cuenta(string $admin, string $email, string $rol): string
    {
        $this->consola($admin)->postJson('/api/v1/consola/usuarios', ['email' => $email, 'full_name' => 'Persona de Prueba', 'role' => $rol])->assertCreated();

        return $this->entrar($email, $this->activar($email, UsuariosPlataforma::$ultimoCodigo));
    }

    public function test_la_consola_prepara_publica_y_revisa_versiones(): void
    {
        // Una aceptación de la versión 1.
        $this->postJson('/api/v1/publico/registro', $this->datos())->assertCreated();
        $t = $this->admin();
        $l = $this->consola($t)->getJson('/api/v1/consola/legales/terminos')->assertOk()
            ->assertJsonPath('vigente.version', 1)->assertJsonPath('cifras.aceptaciones_vigente', 1)->assertJsonPath('puede', true)->assertJsonPath('borrador', null);

        // Nueva versión: copia del texto publicado; pedirla otra vez devuelve el mismo borrador.
        $b = $this->consola($t)->postJson('/api/v1/consola/legales/terminos/versiones')->assertCreated()->assertJsonPath('version', 2)->assertJsonPath('status', 'DRAFT')->json();
        $this->assertSame($l->json('vigente.title'), $b['title']);
        $this->assertSame($b['id'], $this->consola($t)->postJson('/api/v1/consola/legales/terminos/versiones')->json('id'));

        // Sin resumen de cambios no se publica.
        $this->consola($t)->postJson("/api/v1/consola/legales/versiones/{$b['id']}/publicar")->assertUnprocessable()->assertJsonValidationErrors(['change_summary']);

        // Se guarda limpio y con control de versión.
        $g = $this->consola($t)->putJson("/api/v1/consola/legales/versiones/{$b['id']}", ['title' => 'Términos y condiciones del servicio',
            'body_html' => '<h2>1. El servicio</h2><p>Texto nuevo.</p><script>alert(1)</script><img src="https://x.com/a.png">', 'change_summary' => 'Se completó la razón social.',
            'lock_version' => $b['lock_version']])->assertOk()->json();
        $this->assertSame('<h2>1. El servicio</h2><p>Texto nuevo.</p>', $g['body_html']);
        $this->consola($t)->putJson("/api/v1/consola/legales/versiones/{$b['id']}", ['title' => 'Otro', 'lock_version' => $b['lock_version']])->assertStatus(409);

        // Publicar: la 2 queda vigente y revisada; la 1, reemplazada con sus aceptaciones.
        $this->consola($t)->postJson("/api/v1/consola/legales/versiones/{$b['id']}/publicar", ['revisado' => true])->assertOk()
            ->assertJsonPath('status', 'PUBLISHED')->assertJsonPath('legal_reviewed', true);
        $this->getJson('/api/v1/publico/legal/terminos')->assertJsonPath('version', 2)->assertJsonPath('revisado', true)->assertJsonPath('body_html', '<h2>1. El servicio</h2><p>Texto nuevo.</p>');
        $l = $this->consola($t)->getJson('/api/v1/consola/legales/terminos')->assertJsonPath('vigente.version', 2)->json();
        $v1 = collect($l['data'])->firstWhere('version', 1);
        $this->assertSame(['REPLACED', 1], [$v1['status'], $v1['aceptaciones']]);

        // Lo publicado ya no se edita ni se borra desde la consola.
        $this->consola($t)->putJson("/api/v1/consola/legales/versiones/{$b['id']}", ['title' => 'Otro'])->assertStatus(422);
        $this->consola($t)->deleteJson("/api/v1/consola/legales/versiones/{$b['id']}")->assertStatus(422);

        // Privacidad: marcar revisada la vigente; un borrador se borra.
        $p1 = $this->consola($t)->getJson('/api/v1/consola/legales/privacidad')->json('vigente.id');
        $this->consola($t)->postJson("/api/v1/consola/legales/versiones/{$p1}/revisado")->assertOk()->assertJsonPath('legal_reviewed', true);
        $pb = $this->consola($t)->postJson('/api/v1/consola/legales/privacidad/versiones')->json('id');
        $this->consola($t)->postJson("/api/v1/consola/legales/versiones/{$pb}/revisado")->assertStatus(422);
        $this->consola($t)->deleteJson("/api/v1/consola/legales/versiones/{$pb}")->assertOk();

        // Aceptaciones: con buscador y por versión.
        $this->consola($t)->getJson('/api/v1/consola/legales/terminos/aceptaciones?q=norte')->assertOk()->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.email', 'rosa.medina@carnesdelnorte.pe')->assertJsonPath('data.0.trade_name', 'Carnes del Norte');
        $this->consola($t)->getJson('/api/v1/consola/legales/terminos/aceptaciones?version=2')->assertJsonPath('meta.total', 0);

        // Todo queda en la bitácora.
        foreach (['LEGAL_DRAFT_CREATED', 'LEGAL_DRAFT_UPDATED', 'LEGAL_PUBLISHED', 'LEGAL_REVIEWED', 'LEGAL_DRAFT_DELETED'] as $a) {
            $this->assertDatabaseHas('platform_audit_log', ['action' => $a]);
        }

        // Otro rol ve las versiones, pero no prepara, no publica ni ve los datos personales de las aceptaciones.
        $s = $this->cuenta($t, 'soporte.dos@intelectalab.com', 'SUPPORT_L2');
        $this->consola($s)->getJson('/api/v1/consola/legales/terminos')->assertOk()->assertJsonPath('puede', false);
        $this->consola($s)->postJson('/api/v1/consola/legales/terminos/versiones')->assertStatus(422);
        $this->consola($s)->getJson('/api/v1/consola/legales/terminos/aceptaciones')->assertStatus(422);
        $this->consola()->getJson('/api/v1/consola/legales/terminos')->assertUnauthorized();
    }
}
