<?php

namespace Tests\Feature;

use App\Http\Inicio\InicioPorRol;
use App\Models\User;
use App\Support\Access;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Tests\TestCase;

/** Verifica GET /api/v1/me/inicio por rol, filtro por persona y precedencia de múltiples roles. */
class InicioPorRolTest extends TestCase
{
    private function crearUsuarioConRoles(string $email, array $roleCodes): User
    {
        $tenantId = DB::table('tenants')->where('short', 'Don Guando')->value('id');
        DB::select('SELECT set_config(?, ?, false)', ['app.tenant_id', $tenantId]);

        $userId = DB::table('users')->insertGetId([
            'tenant_id' => $tenantId,
            'name' => 'Usuario '.implode(' ', $roleCodes),
            'email' => $email,
            'password' => Hash::make('Clave#Segura2026'),
            'role' => $roleCodes[0],
            'status' => 'ACTIVE',
            'failed_logins' => 0,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        foreach ($roleCodes as $code) {
            $roleId = DB::table('roles')->where('code', $code)->value('id');
            if ($roleId) {
                DB::table('user_roles')->insertOrIgnore([
                    'tenant_id' => $tenantId,
                    'user_id' => $userId,
                    'role_id' => $roleId,
                ]);
            }
        }

        return User::findOrFail($userId);
    }

    private function comoUsuario(User $u): static
    {
        Access::forget();
        $token = $u->createToken('test')->plainTextToken;

        return $this->desde(self::DG, $token);
    }

    public function test_los_20_roles_devuelven_cuatro_tarjetas_y_tablero_valido(): void
    {
        foreach (InicioPorRol::PRECEDENCIA as $i => $rol) {
            $u = $this->crearUsuarioConRoles("rol_{$i}@donguando.test", [$rol]);
            $res = $this->comoUsuario($u)->getJson('/api/v1/me/inicio')->assertOk();

            $res->assertJsonPath('rol_principal', $rol)
                ->assertJsonCount(4, 'tarjetas');

            $tablero = $res->json('tablero');
            $this->assertNotEmpty($tablero['codigo'] ?? null);
            $this->assertStringStartsWith('/m/', (string) ($tablero['url'] ?? ''));

            foreach ($res->json('tarjetas') as $t) {
                $this->assertArrayHasKey('clave', $t);
                $this->assertArrayHasKey('titulo', $t);
                $this->assertArrayHasKey('valor', $t);
                $this->assertArrayHasKey('formato', $t);
                $this->assertArrayHasKey('url', $t);
            }
        }
    }

    public function test_vendedoras_ven_solo_sus_propios_pedidos_y_multirol_respeta_precedencia(): void
    {
        $tenantId = DB::table('tenants')->where('short', 'Don Guando')->value('id');
        DB::select('SELECT set_config(?, ?, false)', ['app.tenant_id', $tenantId]);

        $v1 = $this->crearUsuarioConRoles('vendedora.uno@donguando.test', ['VENDEDORA']);
        $v2 = $this->crearUsuarioConRoles('vendedora.dos@donguando.test', ['VENDEDORA']);
        $multi = $this->crearUsuarioConRoles('multi.rol@donguando.test', ['VENDEDORA', 'GERENTE']);

        $hoy = now('America/Lima')->toDateString();
        $molde = (array) DB::table('sales_orders')->first();

        // Dos pedidos entregados para v1 (total 350.00), ninguno para v2.
        foreach ([['P-TEST-V1-01', 200.0], ['P-TEST-V1-02', 150.0]] as [$num, $monto]) {
            DB::table('sales_orders')->insert(array_merge($molde, [
                'id' => (string) Str::uuid(),
                'number' => $num,
                'seller_id' => $v1->id,
                'delivery_date' => $hoy,
                'status' => 'DELIVERED',
                'estimated_total' => $monto,
                'final_total' => $monto,
                'created_at' => now(),
                'updated_at' => now(),
            ]));
        }

        $r1 = $this->comoUsuario($v1)->getJson('/api/v1/me/inicio')->assertOk();
        $r2 = $this->comoUsuario($v2)->getJson('/api/v1/me/inicio')->assertOk();

        $ventasV1 = collect($r1->json('tarjetas'))->firstWhere('clave', 'mis_ventas_mes')['valor'];
        $ventasV2 = collect($r2->json('tarjetas'))->firstWhere('clave', 'mis_ventas_mes')['valor'];
        $hoyV1 = collect($r1->json('tarjetas'))->firstWhere('clave', 'mis_pedidos_hoy')['valor'];
        $hoyV2 = collect($r2->json('tarjetas'))->firstWhere('clave', 'mis_pedidos_hoy')['valor'];

        $this->assertEquals(350.0, (float) $ventasV1);
        $this->assertEquals(0.0, (float) $ventasV2);
        $this->assertSame(2, (int) $hoyV1);
        $this->assertSame(0, (int) $hoyV2);
        // La vista de app lista esos mismos pedidos de hoy: tantos como la cifra, y solo los suyos.
        $r1->assertJsonPath('lista.titulo', 'Pedidos de hoy')->assertJsonCount(2, 'lista.filas');
        $r2->assertJsonCount(0, 'lista.filas');
        foreach ($r1->json('lista.filas') as $f) {
            $this->assertSame($v1->id, DB::table('sales_orders')->where('id', $f['id'])->value('seller_id'));
        }

        // Usuario con VENDEDORA + GERENTE ve GERENTE (mayor precedencia) y 4 tarjetas sin duplicados.
        $rMulti = $this->comoUsuario($multi)->getJson('/api/v1/me/inicio')->assertOk();
        $rMulti->assertJsonPath('rol_principal', 'GERENTE')->assertJsonCount(4, 'tarjetas');
        $rMulti->assertJsonPath('lista', null);

        // Cajero sin turno abierto muestra «Sin turno abierto», no un cero suelto.
        $cajero = $this->crearUsuarioConRoles('cajero.sin.turno@donguando.test', ['CAJERO']);
        $rCaj = $this->comoUsuario($cajero)->getJson('/api/v1/me/inicio')->assertOk();
        $this->assertSame('Sin turno abierto', collect($rCaj->json('tarjetas'))->firstWhere('clave', 'mi_turno')['valor']);
        // Como en la app de campo: el turno, lo vendido en él, la diferencia anterior y los fiados (CAJ-11).
        $this->assertSame(['mi_turno', 'vendido_turno', 'diferencia_cierre', 'fiados_cobrar'], array_column($rCaj->json('tarjetas'), 'clave'));
        $this->assertSame('/m/caj/caj-11', collect($rCaj->json('tarjetas'))->firstWhere('clave', 'fiados_cobrar')['url']);
    }
}
