<?php

namespace Tests\Feature\Modulos;

use App\Modulos\Cnt\Services\SireService;
use App\Modulos\Int\Services\Proveedores\SunatSire;
use App\Support\TenantContext;
use Illuminate\Http\Client\Request as Pedido;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

/**
 * SIRE de SUNAT (SunatSireAdapter): token con el usuario SOL, ticket de la propuesta, estado y descarga del ZIP, y entrega
 * a Contabilidad. SUNAT se reemplaza con Http::fake con la forma del Manual de Servicios Web API SIRE.
 */
class ProveedoresSireTest extends TestCase
{
    private const ADMIN = 'lccahuana@donguando.pe';

    private const GERENTE = 'rquispe@donguando.pe';

    private array $tokens = [];

    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo(Carbon::parse('2026-11-05 09:00', 'America/Lima'));
        SunatSire::$espera = 0;
    }

    private function como(string $email): static
    {
        return $this->desde(self::DG, $this->tokens[$email] ??= $this->ingresar(self::DG, $email));
    }

    private function enEmpresa(callable $f): mixed
    {
        TenantContext::set(['id' => DB::table('tenants')->where('short', 'Don Guando')->value('id')]);
        TenantContext::setUser(DB::table('users')->where('email', self::ADMIN)->value('id'));
        try {
            return $f();
        } finally {
            TenantContext::set(null);
        }
    }

    private function credencial(string $conector, string $nombre, string $valor): void
    {
        $this->como(self::ADMIN)->postJson('/api/v1/int/credenciales', ['connector_id' => $conector, 'name' => $nombre, 'secret' => $valor])->assertCreated();
    }

    private static function zip(string $txt): string
    {
        $f = tempnam(sys_get_temp_dir(), 'zt');
        $z = new \ZipArchive;
        $z->open($f, \ZipArchive::OVERWRITE);
        $z->addFromString('20601000001-RCE-202610-01.txt', $txt);
        $z->close();
        $b = file_get_contents($f);
        @unlink($f);

        return $b;
    }

    public function test_sire_descarga_la_propuesta_de_compras_y_la_entrega_a_contabilidad(): void
    {
        [$c, $ruc, $compra] = $this->enEmpresa(function () {
            // La demo ya crea el conector del SIRE de cada empresa (pendiente).
            $c = DB::table('integration_connectors')->where('adapter', 'SunatSireAdapter')->first();
            $ruc = DB::table('companies')->orderBy('legal_name')->value('ruc');

            return [$c, $ruc, SireService::compras('2026-10-01')->first()];
        });
        $this->assertSame('PENDING', $c->status);
        $this->enEmpresa(fn () => DB::table('integration_connectors')->where('id', $c->id)->update(['status' => 'ACTIVE']));
        $this->como(self::ADMIN)->putJson("/api/v1/int/conectores/{$c->id}/configuracion", ['config' => ['ruc' => '123']])->assertStatus(422);
        $this->como(self::ADMIN)->putJson("/api/v1/int/conectores/{$c->id}/configuracion", ['config' => ['client_id' => 'a1b2c3d4-e5f6-7890-abcd-ef0123456789', 'ruc' => $ruc,
            'usuario_sol' => 'sireapi1']])->assertOk();
        $this->credencial($c->id, 'client_secret', 'secreto-de-la-app-sunat');
        $this->credencial($c->id, 'clave_sol', 'ClaveSol123');

        // La propuesta de compras: la primera compra registrada (coincide) y una que el sistema no tiene.
        $f = Carbon::parse($compra->date)->format('d/m/Y');
        $cab = 'RUC|Apellidos y Nombres o Razón social|Periodo|CAR SUNAT|Fecha de emisión|Fecha Vcto/Pago|Tipo CP/Doc.|Serie del CDP|Año|Nro CP o Doc. Nro Inicial (Rango)|Nro Final (Rango)'
            .'|Tipo Doc Identidad|Nro Doc Identidad|Apellidos Nombres/ Razón Social|BI Gravado DG|IGV / IPM DG|BI Gravado DGNG|IGV / IPM DGNG|BI Gravado DNG|IGV / IPM DNG|Valor Adq. NG|ISC|ICBPER'
            .'|Otros Trib/ Cargos|Total CP|Moneda';
        $txt = "\xEF\xBB\xBF{$cab}\n"
            ."{$ruc}|DON GUANDO SAC|202610|CAR1|{$f}||{$compra->type}|{$compra->series}||".str_pad((string) $compra->number, 8, '0', STR_PAD_LEFT)."||6|{$compra->ruc}|{$compra->name}|{$compra->base}|{$compra->igv}|0|0|0|0|0|0|0|0|{$compra->total}|PEN\n"
            ."{$ruc}|DON GUANDO SAC|202610|CAR2|21/10/2026||01|F104||880415||6|20331898008|LUZ DEL SUR SAA|150.00|27.00|30.00|5.40|0|0|0|0|0|0|212.40|PEN\n";
        $pedidos = [];
        Http::fake(function (Pedido $p) use (&$pedidos, $txt) {
            $u = $p->url();
            $pedidos[] = $p->method().' '.strtok($u, '?');
            if (str_starts_with($u, 'https://api-seguridad.sunat.gob.pe/v1/clientessol/a1b2c3d4-e5f6-7890-abcd-ef0123456789/oauth2/token/')) {
                $this->assertSame(['password', 'https://api-sire.sunat.gob.pe', 'SIREAPI1', 'ClaveSol123'], [$p['grant_type'], $p['scope'], substr($p['username'], 11), $p['password']]);

                return Http::response(['access_token' => 'tok-sire', 'token_type' => 'JWT', 'expires_in' => 3600]);
            }
            $this->assertSame('Bearer tok-sire', $p->header('Authorization')[0]);
            if (str_contains($u, '/rce/propuesta/web/propuesta/202610/exportacioncomprobantepropuesta')) {
                $this->assertStringContainsString('codOrigenEnvio=2', $u);

                return Http::response(['numTicket' => '20260300000123']);
            }
            if (str_contains($u, '/rvie/propuesta/web/propuesta/202610/exportapropuesta')) {
                return Http::response(['cod' => '422', 'msg' => 'Validación', 'errors' => [['cod' => '1070', 'msg' => 'No existen comprobantes para el periodo']]], 422);
            }
            if (str_contains($u, '/consultaestadotickets')) {
                return Http::response(['paginacion' => ['page' => 1, 'perPage' => 20, 'totalRegistros' => 1], 'registros' => [[
                    'numTicket' => '20260300000123', 'perTributario' => '202610', 'codProceso' => '10', 'codEstadoProceso' => '06', 'desEstadoProceso' => 'Terminado',
                    'archivoReporte' => [['codTipoAchivoReporte' => null, 'nomArchivoReporte' => 'LE2060100000120261000080400021112.zip']]]]]);
            }
            if (str_contains($u, '/archivoreporte')) {
                $this->assertStringContainsString('codLibro=080000', $u);

                return Http::response(self::zip($txt), 200, ['Content-Type' => 'application/octet-stream']);
            }

            return Http::response('no esperado', 500);
        });

        // Sin permiso de SIRE de Contabilidad no se importa (la importación queda a nombre de quien ejecuta).
        $this->como(self::ADMIN)->postJson('/api/v1/int/corridas', ['job' => 'SIRE_PROPOSALS', 'connector_id' => $c->id])->assertCreated()
            ->assertJsonPath('status', 'FAILED')->assertJsonPath('detail', 'Ejecutar las propuestas SIRE pide también el permiso de SIRE de Contabilidad (por ejemplo, gerencia).');
        $r = $this->como(self::GERENTE)->postJson('/api/v1/int/corridas', ['job' => 'SIRE_PROPOSALS', 'connector_id' => $c->id])->assertCreated();
        $this->assertSame('COMPLETED', $r->json('status'), (string) $r->json('detail'));
        $this->assertStringContainsString('RCE: 2 comprobantes importados', $r->json('detail'));
        $this->assertStringContainsString('RVIE: sin comprobantes en 10/2026', $r->json('detail'));

        $this->enEmpresa(function () use ($compra) {
            $p = DB::table('sire_proposals')->where('register', 'PURCHASES')->where('period', '2026-10-01')->where('superseded', false)->orderByDesc('imported_at')->first();
            $this->assertSame(2, (int) $p->line_count);
            $lineas = DB::table('sire_proposal_lines')->where('proposal_id', $p->id)->orderBy('seq')->get();
            $this->assertSame($compra->ruc, $lineas[0]->issuer_ruc);
            $this->assertSame('MATCHED', $lineas[0]->match_status);
            // La base y el IGV suman los tres destinos (DG + DGNG + DNG).
            $this->assertEqualsWithDelta(180.0, (float) $lineas[1]->base, 0.001);
            $this->assertEqualsWithDelta(32.4, (float) $lineas[1]->igv, 0.001);
            $this->assertSame('2026-10-21', substr((string) $lineas[1]->issue_date, 0, 10));
            $this->assertSame('880415', $lineas[1]->number);
        });
        $this->assertSame(1, collect($pedidos)->filter(fn ($x) => str_contains($x, 'oauth2/token'))->count());   // el token se reutiliza

        // Desde el programador de tareas no corre.
        $this->expectException(\LogicException::class);
        $this->enEmpresa(fn () => SunatSire::corrida(DB::table('integration_connectors')->where('id', $c->id)->first(), null));
    }

    public function test_sire_lee_el_txt_por_el_nombre_de_las_columnas(): void
    {
        // El TXT de ventas se lee por el nombre de la columna, aunque cambie el orden.
        $txt = "Ruc|Razon Social|Periodo|CAR SUNAT|Fecha de emisión|Fecha Vcto/Pago|Tipo CP/Doc.|Serie del CDP|Nro CP o Doc. Nro Inicial (Rango)|Nro Final (Rango)|Tipo Doc Identidad"
            ."|Nro Doc Identidad|Apellidos Nombres/ Razón Social|Valor Facturado Exportación|BI Gravada|Dscto BI|IGV / IPM|Dscto IGV / IPM|Mto Exonerado|Mto Inafecto|ISC|BI Grav IVAP|IVAP|ICBPER|Otros Tributos|Total CP|Moneda\n"
            ."20601000001|DON GUANDO SAC|202610|X|03/10/2026||03|B001|00000077||1|45781236|ROSA <b>HUAMAN</b>|0|84.75|0|15.25|0|0|0|0|0|0|0|0|100.00|PEN\n";
        $l = SunatSire::leer($txt, 'SALES');
        $this->assertSame([['issuer_ruc' => '45781236', 'issuer_name' => 'ROSA bHUAMAN/b', 'doc_type_code' => '03', 'series' => 'B001', 'number' => '77', 'issue_date' => '2026-10-03',
            'base' => 84.75, 'igv' => 15.25, 'total' => 100.0]], $l);
        $this->expectException(\RuntimeException::class);
        SunatSire::leer("Columna|Otra\n1|2\n", 'SALES');
    }
}
