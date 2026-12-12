<?php

namespace Tests\Feature\Modulos;

use Illuminate\Database\QueryException;
use Illuminate\Routing\Middleware\ThrottleRequests;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

/** Términos del servicio y política de privacidad: la versión publicada en la página, su aceptación en el registro y que lo publicado no cambia. */
class OpsDocumentosLegalesTest extends TestCase
{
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
}
