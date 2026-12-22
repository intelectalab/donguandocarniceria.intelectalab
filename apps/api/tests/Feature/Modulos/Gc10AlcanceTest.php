<?php

namespace Tests\Feature\Modulos;

use App\Models\User;
use App\Modulos\Aud\Services\Exportaciones;
use App\Modulos\Caj\Services\Cuentas;
use App\Modulos\Cal\Services\CalidadService;
use App\Modulos\Cnt\Services\CierreService;
use App\Modulos\Com\Services\RecepcionesService;
use App\Modulos\Gas\Services\Gastos;
use App\Support\Access;
use App\Support\RuleError;
use App\Support\TenantContext;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpKernel\Exception\HttpException;
use Tests\TestCase;

/** Análisis GC-10, tanda 2: lo que se abre o se cambia por su id respeta el local, la marca y la razón social de quien actúa. */
class Gc10AlcanceTest extends TestCase
{
    private const GERENTE = 'rquispe@donguando.pe';

    private const ADMINISTRACION = 'chuaman@donguando.pe';

    private function usuario(string $email = self::GERENTE): User
    {
        $t = DB::selectOne('SELECT auth_tenants_for_email(?) AS t', [$email])->t;
        TenantContext::set(TenantContext::find($t));
        $u = User::where('email', $email)->firstOrFail();
        TenantContext::setUser($u->id);
        Access::forget();

        return $u;
    }

    /** Deja a la persona solo con el local L2. Devuelve [usuario, L1, L2]. */
    private function soloL2(string $email): array
    {
        $this->usuario();
        $l1 = DB::table('establishments')->where('code', 'L1')->value('id');
        $l2 = DB::table('establishments')->where('code', 'L2')->value('id');
        $id = DB::table('users')->where('email', $email)->value('id');
        DB::table('roles')->whereIn('id', DB::table('user_roles')->where('user_id', $id)->pluck('role_id'))->update(['scope_mode' => 'ASSIGNED']);
        DB::table('user_scopes')->where('user_id', $id)->delete();
        DB::table('user_scopes')->insert(['user_id' => $id, 'establishment_id' => $l2]);

        return [$this->usuario($email), $l1, $l2];
    }

    /** El código de regla o el estado HTTP con que falla la acción (null si no falla). */
    private function falla(callable $f): ?string
    {
        try {
            DB::transaction(fn () => $f());
        } catch (RuleError $e) {
            return $e->rule.': '.$e->getMessage();
        } catch (HttpException $e) {
            return 'HTTP '.$e->getStatusCode();
        }

        return null;
    }

    public function test_caja_no_edita_ni_asigna_cuentas_de_otro_local(): void
    {
        [$u, $l1] = $this->soloL2(self::ADMINISTRACION);
        $ajena = DB::table('cash_accounts')->where('establishment_id', $l1)->value('id');
        $this->assertNotNull($ajena, 'La demostración tiene cuentas del local L1');
        $this->assertSame('HTTP 404', $this->falla(fn () => Cuentas::guardar($ajena, ['name' => 'Cambiada'], $u)));
        $r = $this->falla(fn () => Cuentas::guardar(null, ['code' => 'PRUEBA-GC10', 'name' => 'Caja de prueba', 'account_type' => 'PETTY_CASH', 'establishment_id' => $l1, 'currency' => 'PEN'], $u));
        $this->assertStringContainsString('no están en tu alcance', (string) $r);
    }

    public function test_gastos_de_otro_local_no_se_anulan(): void
    {
        [$u, $l1] = $this->soloL2(self::ADMINISTRACION);
        $ajeno = DB::table('expenses')->where('establishment_id', $l1)->where('created_by', '<>', $u->id)->value('id');
        if (! $ajeno) {
            $this->markTestSkipped('La demostración no tiene gastos del local L1 de otra persona.');
        }
        $this->assertSame('HTTP 403', $this->falla(fn () => Gastos::anular($ajeno, 'Prueba del análisis GC-10', $u)));
    }

    public function test_calidad_solo_aprueba_lecturas_de_vehiculos(): void
    {
        $u = $this->usuario();
        $punto = DB::table('temperature_points')->where('point_type', '<>', 'VEHICLE')->first(['id', 'establishment_id']);
        $this->assertNotNull($punto);
        $id = DB::table('temperature_readings')->insertGetId(['point_id' => $punto->id, 'establishment_id' => $punto->establishment_id, 'read_at' => now(), 'value_c' => 15,
            'source' => 'MANUAL', 'context' => 'Prueba GC-10', 'read_by' => $u->id, 'in_range' => false], 'id');
        $this->assertStringContainsString('Solo se aprueba la carga de un vehículo', (string) $this->falla(fn () => CalidadService::aprobarLectura($id, $u)));
    }

    public function test_recepcion_sin_oc_no_toma_lineas_de_otro_proveedor(): void
    {
        $u = $this->usuario();
        $linea = DB::table('purchase_order_lines as l')->join('purchase_orders as o', 'o.id', '=', 'l.po_id')->first(['l.id', 'o.supplier_id', 'o.warehouse_id']);
        $this->assertNotNull($linea);
        $otro = DB::table('suppliers')->where('status', 'ACTIVE')->where('id', '<>', $linea->supplier_id)->value('id');
        $r = $this->falla(fn () => RecepcionesService::registrar(['supplier_id' => $otro, 'warehouse_id' => $linea->warehouse_id,
            'lines' => [['po_line_id' => $linea->id, 'qty' => 1]]], $u));
        $this->assertStringStartsWith('RN-COM-04', (string) $r);
    }

    public function test_contabilidad_por_razon_social(): void
    {
        $g = $this->usuario();
        $this->assertNull(CierreService::empresasDe($g), 'Gerencia sin límite ve todas las razones sociales');
        [$u, , $l2] = $this->soloL2(self::ADMINISTRACION);
        $suya = DB::table('establishments')->where('id', $l2)->value('company_id');
        $this->assertSame([$suya], CierreService::empresasDe($u));
        $this->assertSame($suya, CierreService::empresa(null, $u));
        $this->assertSame('HTTP 404', $this->falla(fn () => CierreService::exigirEmpresa($u, '00000000-0000-4000-8000-000000000001')));
    }

    public function test_exportacion_de_toda_la_empresa_pide_alcance_total(): void
    {
        [$u] = $this->soloL2(self::GERENTE);
        $r = $this->falla(fn () => Exportaciones::solicitar('employees', [], 'Prueba del análisis GC-10', $u));
        $this->assertStringContainsString('abarca toda la empresa', (string) $r);
    }
}
