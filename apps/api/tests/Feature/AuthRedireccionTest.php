<?php

namespace Tests\Feature;

use App\Support\TenantContext;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

/**
 * Al ingresar por el dominio general (gestioncarnica.com) se va al subdominio de la empresa; desde un
 * servidor de pruebas o desde localhost nunca se manda a la persona a producción.
 */
class AuthRedireccionTest extends TestCase
{
    private const GERENTE = 'rquispe@donguando.pe';

    private function login(string $host): \Illuminate\Testing\TestResponse
    {
        return $this->desde($host)->postJson('/api/v1/auth/login', ['email' => self::GERENTE, 'password' => self::CLAVE])->assertOk();
    }

    public function test_redirige_solo_desde_el_dominio_general_a_su_subdominio(): void
    {
        config(['app.url' => 'https://gestioncarnica.com']);
        $t = DB::table('tenants')->where('short', 'Don Guando')->value('id');
        TenantContext::set(TenantContext::find($t));
        DB::table('tenant_hostnames')->where('tenant_id', $t)->update(['is_primary' => false]);
        DB::table('tenant_hostnames')->insert(['tenant_id' => $t, 'hostname' => 'donguando.gestioncarnica.com', 'is_primary' => true, 'status' => 'ACTIVE', 'created_at' => now()]);
        TenantContext::set(null);

        $this->login('gestioncarnica.com')
            ->assertJsonPath('redirect', 'https://donguando.gestioncarnica.com/login?email='.rawurlencode(self::GERENTE));

        // Servidor de pruebas y local: entra donde está, sin salto a producción.
        $this->login('gestioncarnica.intelectalab.com')->assertJsonMissingPath('redirect')->assertJsonStructure(['token']);
        $this->login('localhost')->assertJsonMissingPath('redirect')->assertJsonStructure(['token']);
    }
}
