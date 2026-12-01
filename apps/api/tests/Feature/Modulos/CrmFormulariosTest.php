<?php

namespace Tests\Feature\Modulos;

use App\Modulos\Crm\Services\FormulariosWeb;
use App\Support\TenantContext;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

/** CRM-19 Formularios y popups de la web: dirección por formulario, envío como lead, repetido en 24 h, robots y límites. */
class CrmFormulariosTest extends TestCase
{
    private const GERENTE = 'rquispe@donguando.pe';

    private const AUDITOR = 'aexterno@donguando.pe';

    private array $tokens = [];

    private function como(string $email): static
    {
        return $this->desde(self::DG, $this->tokens[$email] ??= $this->ingresar(self::DG, $email));
    }

    private function enEmpresa(callable $f): mixed
    {
        TenantContext::set(['id' => DB::table('tenants')->where('short', 'Don Guando')->value('id')]);
        try {
            return $f();
        } finally {
            TenantContext::set(null);
        }
    }

    /** Crea un formulario de Don Guando y devuelve [id, url, token]. */
    private function formulario(string $nombre = 'Popup 10 % primera compra'): array
    {
        $marca = $this->como(self::GERENTE)->getJson('/api/v1/crm/formularios')->assertOk()->json('marcas.0.value');
        $r = $this->como(self::GERENTE)->postJson('/api/v1/crm/formularios', ['name' => $nombre, 'brand_id' => $marca])->assertCreated();
        $this->assertMatchesRegularExpression('#/api/formularios/[A-Za-z0-9]{32}$#', $r->json('url'));

        return [$r->json('id'), $r->json('url'), basename($r->json('url'))];
    }

    /** Envía como lo haría la web: sin sesión. */
    private function enviar(string $token, array $datos, array $cabeceras = [])
    {
        $this->flushHeaders();

        return $this->withHeaders($cabeceras)->postJson("/api/formularios/{$token}", $datos);
    }

    public function test_un_envio_crea_el_lead_y_el_repetido_se_suma(): void
    {
        [$id, , $token] = $this->formulario();

        // Elementor manda form_fields[...]; el teléfono de 9 dígitos se guarda con +51; utm y página quedan en el lead.
        $this->enviar($token, ['form_fields' => ['nombre' => 'Lucía', 'apellido' => 'Prueba', 'telefono' => '987 000 111', 'email' => 'LUCIA@correo.pe',
            'mensaje' => 'Quiero cuy entero para el domingo', 'distrito' => 'Surco', 'cantidad' => '3'],
            'utm_campaign' => 'navidad2026', 'utm_source' => 'facebook', 'page_url' => 'https://donguando.pe/promo'])
            ->assertCreated()->assertJson(['ok' => true, 'merged' => false]);
        $l = $this->enEmpresa(fn () => DB::table('leads')->where('phone', '+51987000111')->first());
        $this->assertSame(['Lucía Prueba', 'lucia@correo.pe', 'WEB_FORM', 'NEW', 'Popup 10 % primera compra', 'https://donguando.pe/promo', 'navidad2026'],
            [$l->full_name, $l->email, $l->source, $l->status, $l->form_name, $l->page_url, $l->ad_code]);
        $this->assertSame(['utm_source' => 'facebook', 'utm_campaign' => 'navidad2026'], json_decode($l->utm, true));
        $this->assertStringContainsString('Quiero cuy entero', $l->notes);
        $this->assertStringContainsString('Zona: Surco', $l->notes);
        $this->assertStringContainsString('cantidad: 3', $l->notes);

        // El mismo correo en 24 horas (Contact Form 7, otros nombres de campo): se suma, no se duplica.
        $this->enviar($token, ['your-name' => 'Lucía', 'your-email' => 'lucia@correo.pe', 'your-message' => 'Mejor dos'])
            ->assertCreated()->assertJson(['merged' => true]);
        $this->enEmpresa(function () use ($l, $id) {
            $this->assertSame(1, DB::table('leads')->where('source', 'WEB_FORM')->where('email', 'lucia@correo.pe')->count());
            $x = DB::table('leads')->where('id', $l->id)->first();
            $this->assertSame(2, (int) $x->forms_count);
            $this->assertStringContainsString('Mejor dos', $x->notes);
            $this->assertSame(2, (int) DB::table('crm_lead_forms')->where('id', $id)->value('received'));
            $this->assertDatabaseHas('domain_events', ['event_name' => 'lead.created', 'aggregate_id' => $l->id]);
        });

        // Pasadas 24 horas, el mismo contacto es otro lead.
        $this->travel(25)->hours();
        $this->enviar($token, ['phone' => '+51 987 000 111', 'message' => 'Otra vez'])->assertCreated()->assertJson(['merged' => false]);
        $this->travelBack();

        // Lo ve la pantalla: formulario con recibidos, cifras y últimos leads con su campaña.
        $p = $this->como(self::GERENTE)->getJson('/api/v1/crm/formularios')->assertOk();
        $f = collect($p->json('formularios'))->firstWhere('id', $id);
        $this->assertSame([3, 'ACTIVE'], [$f['received'], $f['status']]);
        $this->assertGreaterThanOrEqual(2, $p->json('cifras.sin_atender'));
        $this->assertSame('navidad2026', collect($p->json('ultimos'))->firstWhere('id', $l->id)['campana']);
        $this->assertStringNotContainsString('RN-CRM', $p->getContent());
    }

    public function test_robots_datos_faltantes_y_formulario_pausado_o_quitado(): void
    {
        [$id, , $token] = $this->formulario();
        $antes = $this->enEmpresa(fn () => DB::table('leads')->count());

        // Trampa para robots: dice que salió bien y no guarda nada.
        $this->enviar($token, ['name' => 'Bot', 'phone' => '987111222', 'website' => 'http://spam.example'])->assertOk()->assertExactJson(['ok' => true]);
        // Sin teléfono ni correo, no entra. Un correo mal escrito no cuenta.
        $this->enviar($token, ['name' => 'Sin datos', 'message' => 'hola'])->assertStatus(422);
        $this->enviar($token, ['name' => 'Correo malo', 'email' => 'no-es-correo'])->assertStatus(422);
        // Token desconocido: 404 sin decir nada de la empresa.
        $this->enviar(str_repeat('Z', 32), ['phone' => '987111222'])->assertNotFound()->assertJsonMissing(['tenant_id']);
        $this->assertSame($antes, $this->enEmpresa(fn () => DB::table('leads')->count()));

        // Pausado: deja de recibir; activo otra vez, recibe.
        $this->como(self::GERENTE)->putJson("/api/v1/crm/formularios/{$id}", ['status' => 'PAUSED'])->assertOk();
        $this->enviar($token, ['phone' => '987111222'])->assertNotFound();
        $this->como(self::GERENTE)->putJson("/api/v1/crm/formularios/{$id}", ['status' => 'ACTIVE', 'name' => 'Popup renombrado'])->assertOk();
        $this->enviar($token, ['phone' => '987111222'])->assertCreated();
        $this->assertSame('Popup renombrado', $this->enEmpresa(fn () => DB::table('leads')->where('phone', '+51987111222')->value('form_name')));

        // Quitado: la dirección deja de recibir y el lead que entró se queda.
        $this->como(self::GERENTE)->deleteJson("/api/v1/crm/formularios/{$id}")->assertOk();
        $this->enviar($token, ['phone' => '987333444'])->assertNotFound();
        $this->enEmpresa(fn () => $this->assertSame('Popup renombrado', DB::table('leads')->where('phone', '+51987111222')->value('form_name')));
    }

    public function test_formulario_html_propio_con_pagina_de_gracias(): void
    {
        [, , $token] = $this->formulario('Formulario de contacto');
        $this->flushHeaders();
        $r = $this->withHeaders(['Accept' => 'text/html'])->post("/api/formularios/{$token}",
            ['nombre' => 'Rosa', 'celular' => '955444333', '_redirect' => 'https://donguando.pe/gracias', 'website' => '']);
        $r->assertStatus(201);
        $this->assertStringContainsString('¡Gracias!', $r->getContent());
        $this->assertStringContainsString('url=https://donguando.pe/gracias', $r->getContent());
        // Una redirección que no es https (o trae código) no se usa.
        $r = $this->withHeaders(['Accept' => 'text/html'])->post("/api/formularios/{$token}",
            ['nombre' => 'Rosa', 'celular' => '955444334', '_redirect' => 'javascript:alert(1)']);
        $this->assertStringNotContainsString('javascript:', $r->getContent());
        $this->enEmpresa(fn () => $this->assertSame('Rosa', DB::table('leads')->where('phone', '+51955444333')->value('full_name')));
    }

    public function test_limite_por_formulario_permisos_y_otra_empresa(): void
    {
        [$id, , $token] = $this->formulario();
        \Illuminate\Support\Facades\RateLimiter::increment('crm-form:'.$id, 3600, FormulariosWeb::POR_HORA);
        $this->enviar($token, ['phone' => '987555666'])->assertStatus(429);

        // El auditor ve, pero no crea ni quita.
        $marca = $this->como(self::GERENTE)->getJson('/api/v1/crm/formularios')->json('marcas.0.value');
        $this->como(self::AUDITOR)->postJson('/api/v1/crm/formularios', ['name' => 'Otro popup', 'brand_id' => $marca])->assertForbidden();
        $this->como(self::AUDITOR)->deleteJson("/api/v1/crm/formularios/{$id}")->assertForbidden();

        // Otra empresa no ve los formularios de Don Guando ni puede tocarlos.
        $cs = $this->desde(self::CS, $this->ingresar(self::CS, 'hsalas@carnesselectas.pe'));
        $this->assertNotContains($id, array_column($cs->getJson('/api/v1/crm/formularios')->json('formularios') ?? [], 'id'));
        $this->assertContains($cs->putJson("/api/v1/crm/formularios/{$id}", ['status' => 'PAUSED'])->status(), [403, 404]);
        $this->enEmpresa(fn () => $this->assertSame('ACTIVE', DB::table('crm_lead_forms')->where('id', $id)->value('status')));
    }
}
