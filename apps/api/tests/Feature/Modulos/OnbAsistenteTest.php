<?php

namespace Tests\Feature\Modulos;

use App\Modulos\Fac\Services\Envios;
use App\Modulos\Onb\Services\Importador;
use App\Modulos\Onb\Services\Registro;
use App\Modulos\Plt\Services\Ruc;
use App\Support\TenantContext;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

/**
 * ONB · Asistente de alta, plantillas por rubro e importadores (ONB-02 a ONB-15; RN-ONB-03 a 19; CA-ONB-02 a 08).
 */
class OnbAsistenteTest extends TestCase
{
    /** Crea una empresa nueva desde el registro público y devuelve [hostname, token]. */
    private function nuevaEmpresa(string $rucBase, string $plan = 'CRECIMIENTO'): array
    {
        $ruc = Ruc::conVerificador($rucBase);
        $email = 'admin'.substr($ruc, -4).'@pruebaonb.pe';
        $clave = 'Norte#Carnes2026!';

        $this->flushHeaders();
        $this->withHeaders(['Accept' => 'application/json'])->postJson('/api/v1/publico/registro', [
            'ruc' => $ruc,
            'legal_name' => 'EMPRESA DE PRUEBA '.substr($ruc, -4).' SAC',
            'trade_name' => 'Prueba '.substr($ruc, -4),
            'business_type' => 'DISTRIBUIDORA',
            'tax_regime' => 'MYPE',
            'fiscal_address' => 'Av. Industrial 540, Lima',
            'plan_code' => $plan,
            'contact_name' => 'Ana Prueba',
            'email' => $email,
            'phone' => '987654321',
            'password' => $clave,
            'password_confirmation' => $clave,
            'terms' => true,
        ])->assertCreated();

        $ver = $this->withHeaders(['Accept' => 'application/json'])->postJson('/api/v1/publico/registro/verificar', [
            'email' => $email,
            'codigo' => Registro::$ultimoCodigo,
        ])->assertOk();

        $host = DB::table('tenants')->where('id', $ver->json('tenant_id'))->value('hostname');
        $token = $this->ingresar($host, $email, $clave);

        return [$host, $token];
    }

    /** Fija en la conexión la empresa del dominio (como una petición) para leer sus tablas con RLS. */
    private function enEmpresa(string $host): string
    {
        $tenantId = DB::table('tenants')->where('hostname', $host)->value('id')
            ?? DB::table('tenant_hostnames')->where('hostname', $host)->value('tenant_id');
        TenantContext::set(TenantContext::find($tenantId));

        return $tenantId;
    }

    /** Empresa con datos, marca, local y almacén (lo que piden los pasos siguientes). */
    private function empresaConMarcaYLocal(string $host, string $tok): array
    {
        $this->desde($host, $tok)->putJson('/api/v1/onb/empresa', ['trade_name' => 'Distribuidora Prueba', 'fiscal_address' => 'Av. Industrial 540, Lurín, Lima', 'tax_regime' => 'MYPE'])->assertOk();
        $marca = $this->desde($host, $tok)->postJson('/api/v1/onb/marcas', ['code' => 'DG', 'name' => 'Don Guando', 'color' => '#922242'])->assertCreated();
        $local = $this->desde($host, $tok)->postJson('/api/v1/onb/locales', ['code' => 'L1', 'name' => 'Local Principal', 'sunat_code' => '0000'])->assertCreated();
        $this->desde($host, $tok)->postJson('/api/v1/onb/almacenes', ['establishment_id' => $local->json('id'), 'code' => 'ALM-1', 'name' => 'Cámara 1', 'wh_type' => 'COLD_ROOM', 'min_temp_c' => 0, 'max_temp_c' => 4])->assertCreated();

        return [$marca->json('id'), $local->json('id')];
    }

    public function test_las_consultas_del_alta_piden_permiso_y_no_crean_la_corrida(): void
    {
        [$host, $tok] = $this->nuevaEmpresa('2060900129');

        // Consultar todas las pantallas no escribe: la corrida es provisional (sin id) con los 16 pasos pendientes.
        foreach (['empresa', 'marcas', 'locales', 'series', 'pagos', 'whatsapp', 'zonas', 'plantillas', 'importaciones', 'usuarios'] as $p) {
            $this->desde($host, $tok)->getJson("/api/v1/onb/{$p}")->assertOk();
        }
        $pasos = $this->desde($host, $tok)->getJson('/api/v1/onb/pasos')->assertOk();
        $this->assertNull($pasos->json('run.id'));
        $this->assertSame('IN_PROGRESS', $pasos->json('run.status'));
        $this->assertCount(16, $pasos->json('steps'));
        $this->assertSame(0.0, (float) $pasos->json('progress.pct'));
        $this->assertNull($this->desde($host, $tok)->getJson('/api/v1/onb/empresa')->json('step.id'));
        $this->enEmpresa($host);
        $this->assertSame(0, DB::table('onboarding_runs')->count(), 'Las consultas no crean la corrida');
        TenantContext::set(null);

        // La primera acción que guarda crea la corrida.
        $this->desde($host, $tok)->putJson('/api/v1/onb/empresa', ['trade_name' => 'Distribuidora Prueba', 'fiscal_address' => 'Av. Industrial 540, Lima'])->assertOk();
        $this->assertNotNull($this->desde($host, $tok)->getJson('/api/v1/onb/pasos')->json('run.id'));
        $this->enEmpresa($host);
        $this->assertSame(1, DB::table('onboarding_runs')->count());
        $this->assertSame(16, DB::table('onboarding_steps')->count());
        TenantContext::set(null);

        // Sin ningún permiso del alta (cajero de la empresa demo) no se ve nada ni se piden ejemplos.
        $cajero = $this->ingresar(self::DG, 'jsalas@donguando.pe');
        foreach (['pasos', 'empresa', 'marcas', 'locales', 'series', 'pagos', 'whatsapp', 'zonas', 'plantillas', 'importaciones', 'usuarios', 'importaciones/plantilla/PRODUCTS'] as $p) {
            $this->desde(self::DG, $cajero)->getJson("/api/v1/onb/{$p}")->assertForbidden()->assertJsonPath('code', 'PERMISSION_DENIED');
        }
        $this->desde(self::DG, $cajero)->postJson('/api/v1/onb/importaciones/ejemplo/CUSTOMERS', ['n' => 5])
            ->assertForbidden()->assertJsonPath('code', 'PERMISSION_DENIED');
    }

    public function test_invitar_desde_el_alta_envia_la_invitacion_de_seguridad(): void
    {
        Mail::fake();
        [$host, $tok] = $this->nuevaEmpresa('2060900137');
        $this->empresaConMarcaYLocal($host, $tok);

        $u = $this->desde($host, $tok)->postJson('/api/v1/onb/usuarios', ['name' => 'Rosa Invitada', 'email' => 'Rosa.Invitada@PruebaOnb.pe', 'role' => 'GERENTE'])
            ->assertCreated();
        $this->assertSame('INVITED', $u->json('status'));
        $this->assertSame('rosa.invitada@pruebaonb.pe', $u->json('email'));

        // El mismo código de invitación que Seguridad (se canjea en «Nueva contraseña»), solo para esta persona.
        $this->enEmpresa($host);
        $this->assertSame(1, DB::table('password_reset_tokens')->where('user_id', $u->json('id'))->where('kind', 'INVITE')
            ->whereNull('used_at')->whereNull('voided_at')->count(), 'Se generó el código de la invitación');
        $this->assertSame(1, DB::table('password_reset_tokens')->where('kind', 'INVITE')->whereIn('user_id', DB::table('users')->pluck('id'))->count(), 'No se invita a nadie más de la empresa');
        TenantContext::set(null);
    }

    public function test_logos_del_alta_son_archivos_y_no_texto(): void
    {
        Storage::fake('local');
        [$host, $tok] = $this->nuevaEmpresa('2060900145');
        $png = fn () => UploadedFile::fake()->createWithContent('logo.png',
            base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='));

        // Un texto en logo_url ya no se guarda (ni en la empresa ni en la marca).
        $this->desde($host, $tok)->putJson('/api/v1/onb/empresa', ['trade_name' => 'Distribuidora Prueba', 'fiscal_address' => 'Av. Industrial 540, Lima', 'logo_url' => 'javascript:alert(1)'])->assertOk();
        $marca = $this->desde($host, $tok)->postJson('/api/v1/onb/marcas', ['code' => 'DG', 'name' => 'Don Guando', 'logo_url' => '../../etc/passwd'])->assertCreated();
        $this->assertNull($marca->json('logo_url'));
        $this->assertNotSame('javascript:alert(1)', $this->desde($host, $tok)->getJson('/api/v1/onb/empresa')->json('company.logo_url'));
        $this->assertFalse($this->desde($host, $tok)->getJson('/api/v1/onb/empresa')->json('has_logo'));

        // Logo de la marca: la misma subida de Plataforma (PNG, JPG o WEBP de hasta 1 MB).
        $id = $marca->json('id');
        $this->desde($host, $tok)->post("/api/v1/onb/marcas/{$id}/logo", ['logo' => UploadedFile::fake()->createWithContent('logo.png', '<script>alert(1)</script>')])
            ->assertUnprocessable()->assertJsonValidationErrors(['logo']);
        $this->desde($host, $tok)->post("/api/v1/onb/marcas/{$id}/logo", ['logo' => $png()])->assertOk()->assertJsonPath('logo_url', 'DG.png');
        $tenantId = $this->enEmpresa($host);
        Storage::disk('local')->assertExists("empresas/{$tenantId}/marcas/DG.png");
        TenantContext::set(null);
        $this->desde($host, $tok)->get("/api/v1/onb/marcas/{$id}/logo")->assertOk();

        // Logo de la empresa: el del tema (el que sale en el ingreso y en los reportes).
        $this->desde($host, $tok)->post('/api/v1/onb/empresa/logo', ['logo' => $png()])->assertOk()->assertJsonPath('logo_url', 'logo.png');
        $this->assertTrue($this->desde($host, $tok)->getJson('/api/v1/onb/empresa')->json('has_logo'));
        Storage::disk('local')->assertExists("empresas/{$tenantId}/cliente/logo.png");
    }

    public function test_en_produccion_no_hay_proveedor_simulado_ni_error_simulado_al_importar(): void
    {
        [$host, $tok] = $this->nuevaEmpresa('2060900153');
        [$marcaId] = $this->empresaConMarcaYLocal($host, $tok);
        $this->desde($host, $tok)->postJson('/api/v1/onb/plantillas/aplicar', ['template_code' => 'DISTRIBUIDORA_CARNES', 'brand_id' => $marcaId])->assertCreated();
        $this->assertContains('FAKE', $this->desde($host, $tok)->getJson('/api/v1/onb/series')->json('providers'));
        $ej = $this->desde($host, $tok)->postJson('/api/v1/onb/importaciones/ejemplo/PRODUCTS', ['n' => 5, 'errors' => 0, 'seed' => 3])->assertOk();
        $imp = $this->desde($host, $tok)->postJson('/api/v1/onb/importaciones', ['type' => 'PRODUCTS', 'content' => $ej->json('csv'), 'file_name' => 'productos.csv', 'brand_id' => $marcaId])
            ->assertCreated();

        $this->app->detectEnvironment(fn () => 'production');
        $this->assertNotContains('FAKE', $this->desde($host, $tok)->getJson('/api/v1/onb/series')->json('providers'));
        $this->desde($host, $tok)->postJson('/api/v1/onb/ose/probar', ['provider' => 'FAKE', 'user' => 'usuario.ose', 'secret' => 'secreto-1234'])
            ->assertUnprocessable()->assertJsonValidationErrors(['provider']);

        // El error simulado de una fila se ignora: se importan las 5.
        $done = $this->desde($host, $tok)->postJson('/api/v1/onb/importaciones/'.$imp->json('import.id').'/ejecutar', ['fail_at_row' => 2])->assertOk();
        $this->assertSame(5, $done->json('import.imported_rows'));
    }

    public function test_plantillas_publicadas_aplicacion_idempotente_y_importacion_con_errores(): void
    {
        $this->travelTo(Carbon::parse('2026-10-10 10:00:00', 'America/Lima'));

        [$host, $tok] = $this->nuevaEmpresa('2060900103');

        // CA-ONB-02: 4 plantillas publicadas con categorías, productos, checklists y metas; charcutería con recetas, avícola con despiece.
        $tpls = $this->desde($host, $tok)->getJson('/api/v1/onb/plantillas')->assertOk();
        $this->assertCount(4, $tpls->json('templates'));

        // ONB-03 Empresa -> ONB-04 Marca -> ONB-05 Local y Almacén
        $this->desde($host, $tok)->putJson('/api/v1/onb/empresa', [
            'trade_name' => 'Distribuidora Prueba',
            'fiscal_address' => 'Av. Industrial 540, Lurín, Lima',
            'tax_regime' => 'MYPE',
            'primary_color' => '#922242',
        ])->assertOk();

        $marca = $this->desde($host, $tok)->postJson('/api/v1/onb/marcas', [
            'code' => 'DG',
            'name' => 'Don Guando',
            'color' => '#922242',
        ])->assertCreated();

        $local = $this->desde($host, $tok)->postJson('/api/v1/onb/locales', [
            'code' => 'L1',
            'name' => 'Local Principal',
            'sunat_code' => '0000',
            'est_type' => 'MIXED',
            'address' => 'Av. Industrial 540',
            'has_counter' => true,
        ])->assertCreated();

        $this->desde($host, $tok)->postJson('/api/v1/onb/almacenes', [
            'establishment_id' => $local->json('id'),
            'code' => 'ALM-1',
            'name' => 'Cámara 1',
            'wh_type' => 'COLD_ROOM',
            'min_temp_c' => 0,
            'max_temp_c' => 4,
        ])->assertCreated();

        // CA-ONB-03: aplicar DISTRIBUIDORA_CARNES con DES apagado -> 5 categorías, 6 productos, 3 cortes, despiece omitido; reaplicar falla con RN-ONB-07.
        $tenantId = DB::table('tenants')->where('hostname', $host)->value('id')
            ?? DB::table('tenant_hostnames')->where('hostname', $host)->value('tenant_id');
        $this->assertNotNull($tenantId);
        \App\Support\TenantContext::set(\App\Support\TenantContext::find($tenantId));
        DB::table('tenant_modules')->where('module_code', 'DES')->update(['enabled' => false]);
        \App\Support\TenantContext::set(null);

        $app = $this->desde($host, $tok)->postJson('/api/v1/onb/plantillas/aplicar', [
            'template_code' => 'DISTRIBUIDORA_CARNES',
            'brand_id' => $marca->json('id'),
        ])->assertCreated();

        $det = collect($app->json('detail'));
        $this->assertSame(5, $det->where('item_type', 'CATEGORY')->where('result', 'CREATED')->count());
        $this->assertSame(6, $det->where('item_type', 'PRODUCT')->where('result', 'CREATED')->count());
        $this->assertSame(3, $det->where('item_type', 'CUT')->where('result', 'CREATED')->count());
        $br = $det->firstWhere('item_type', 'BREAKDOWN');
        $this->assertSame('SKIPPED', $br['result']);
        $this->assertStringContainsString('DES', $br['reason']);

        $this->desde($host, $tok)->postJson('/api/v1/onb/plantillas/aplicar', [
            'template_code' => 'DISTRIBUIDORA_CARNES',
            'brand_id' => $marca->json('id'),
        ])->assertStatus(422)->assertJsonPath('code', 'RN-ONB-07');

        // CA-ONB-04: 120 productos con 3 errores -> sin aceptar parcial se rechaza; aceptando se importan 117; CSV con 3 errores (2.5%); mismo archivo falla con RN-ONB-09.
        $ej = $this->desde($host, $tok)->postJson('/api/v1/onb/importaciones/ejemplo/PRODUCTS', [
            'n' => 120,
            'errors' => 3,
            'seed' => 7,
        ])->assertOk();

        $imp = $this->desde($host, $tok)->postJson('/api/v1/onb/importaciones', [
            'type' => 'PRODUCTS',
            'content' => $ej->json('csv'),
            'file_name' => 'productos.csv',
            'brand_id' => $marca->json('id'),
        ])->assertCreated();

        $impId = $imp->json('import.id');
        $this->assertSame([120, 3, 2.5], [
            $imp->json('import.total_rows'),
            $imp->json('import.error_rows'),
            (float) $imp->json('import.error_pct'),
        ]);

        $this->desde($host, $tok)->postJson("/api/v1/onb/importaciones/{$impId}/ejecutar", [
            'allow_partial' => false,
        ])->assertStatus(422)->assertJsonPath('code', 'RN-ONB-08');

        $done = $this->desde($host, $tok)->postJson("/api/v1/onb/importaciones/{$impId}/ejecutar", [
            'allow_partial' => true,
        ])->assertOk();
        $this->assertSame(117, $done->json('import.imported_rows'));

        // Los errores salen en Excel gerencial (no en CSV), con la fila y su error.
        $xlsx = $this->desde($host, $tok)->get("/api/v1/onb/importaciones/{$impId}/errores")->assertOk();
        $this->assertStringContainsString('spreadsheetml', (string) $xlsx->headers->get('content-type'));
        $this->assertMatchesRegularExpression('/filename="?errores-productos-\d{4}-\d{2}-\d{2}\.xlsx/', (string) $xlsx->headers->get('content-disposition'));
        $errores = Importador::archivoErrores($impId);
        $this->assertCount(3, $errores['filas']);
        $this->assertSame('Errores', last($errores['cabecera']));

        // ONB-12: buscador de filas en el servidor. ONB-13: «Ver lo creado», con nombre legible y buscador.
        $conError = $this->desde($host, $tok)->getJson("/api/v1/onb/importaciones/{$impId}?status=ERROR")->assertOk()->json('rows');
        $fila = (string) $conError[0]['row_no'];
        $this->assertSame([(int) $fila], array_column($this->desde($host, $tok)->getJson("/api/v1/onb/importaciones/{$impId}?search={$fila}")->json('rows'), 'row_no'));
        $creados = $this->desde($host, $tok)->getJson("/api/v1/onb/importaciones/{$impId}/creados?per_page=10")->assertOk();
        $this->assertSame(117, $creados->json('total'));
        $this->assertNotEmpty($creados->json('data.0.nombre'));
        $palabra = explode(' ', $creados->json('data.0.nombre'))[0];
        $this->assertGreaterThan(0, $this->desde($host, $tok)->getJson("/api/v1/onb/importaciones/{$impId}/creados?search=".urlencode($palabra))->json('total'));

        $this->desde($host, $tok)->postJson('/api/v1/onb/importaciones', [
            'type' => 'PRODUCTS',
            'content' => $ej->json('csv'),
            'file_name' => 'productos.csv',
            'brand_id' => $marca->json('id'),
        ])->assertStatus(422)->assertJsonPath('code', 'RN-ONB-09');

        // Análisis #102: una importación que actualiza productos que ya existían, al revertirse los deja como estaban
        // (activos y con su precio), en lugar de apagarlos.
        $lineas = preg_split('/\r?\n/', trim((string) $ej->json('csv')));
        $upsert = $this->desde($host, $tok)->postJson('/api/v1/onb/importaciones', [
            'type' => 'PRODUCTS',
            'content' => implode("\n", array_slice($lineas, 0, 9)),
            'file_name' => 'productos-actualizados.csv',
            'brand_id' => $marca->json('id'),
            'mode' => 'UPSERT',
        ])->assertCreated();
        $upsertId = $upsert->json('import.id');
        $this->desde($host, $tok)->postJson("/api/v1/onb/importaciones/{$upsertId}/ejecutar", ['allow_partial' => true])->assertOk();
        $tocados = DB::table('data_import_rows')->where('import_id', $upsertId)->where('status', 'IMPORTED')->pluck('target_id');
        $this->assertNotEmpty($tocados);
        $this->desde($host, $tok)->postJson("/api/v1/onb/importaciones/{$upsertId}/revertir", ['reason' => 'Se subió el archivo equivocado'])->assertOk();
        $this->assertSame(0, DB::table('product_variants')->whereIn('id', $tocados)->where(fn ($q) => $q->where('status', '<>', 'ACTIVE')->orWhere('sellable', false))->count());
        $this->assertSame($tocados->count(), DB::table('price_list_items')->whereIn('variant_id', $tocados)->whereNull('valid_to')->distinct()->count('variant_id'));
    }

    public function test_aceptar_invitacion_simulada_no_finge_el_segundo_factor_y_no_existe_en_produccion(): void
    {
        [$host, $tok] = $this->nuevaEmpresa('2060900111');
        $this->desde($host, $tok)->putJson('/api/v1/onb/empresa', ['trade_name' => 'Distribuidora Prueba', 'fiscal_address' => 'Av. Industrial 540, Lurín, Lima', 'tax_regime' => 'MYPE', 'primary_color' => '#922242'])->assertOk();
        $this->desde($host, $tok)->postJson('/api/v1/onb/marcas', ['code' => 'DG', 'name' => 'Don Guando', 'color' => '#922242'])->assertCreated();
        $local = $this->desde($host, $tok)->postJson('/api/v1/onb/locales', ['code' => 'L1', 'name' => 'Local Principal', 'sunat_code' => '0000', 'est_type' => 'MIXED', 'address' => 'Av. Industrial 540', 'has_counter' => true])->assertCreated();
        $this->desde($host, $tok)->postJson('/api/v1/onb/almacenes', ['establishment_id' => $local->json('id'), 'code' => 'ALM-1', 'name' => 'Cámara 1', 'wh_type' => 'COLD_ROOM', 'min_temp_c' => 0, 'max_temp_c' => 4])->assertCreated();
        $this->desde($host, $tok)->postJson('/api/v1/onb/usuarios', ['name' => 'Gerente Invitado', 'email' => 'gerente.invitado@pruebaonb.pe', 'role' => 'GERENTE'])->assertCreated();
        $lista = $this->desde($host, $tok)->getJson('/api/v1/onb/usuarios')->assertOk();
        $this->assertTrue($lista->json('simulador'));
        $id = collect($lista->json('users'))->firstWhere('email', 'gerente.invitado@pruebaonb.pe')['id'];

        // Fuera de producción el atajo activa la cuenta, pero no la marca con segundo factor: lo activa la persona al ingresar.
        $this->desde($host, $tok)->postJson("/api/v1/onb/usuarios/{$id}/aceptar", ['with_mfa' => true])->assertOk();
        $u = collect($this->desde($host, $tok)->getJson('/api/v1/onb/usuarios')->json('users'))->firstWhere('id', $id);
        $this->assertSame('ACTIVE', $u['status']);
        $this->assertFalse($u['twofa_enabled']);

        // En producción no existe.
        $this->app->detectEnvironment(fn () => 'production');
        $this->assertFalse($this->desde($host, $tok)->getJson('/api/v1/onb/usuarios')->assertOk()->json('simulador'));
        $this->desde($host, $tok)->postJson("/api/v1/onb/usuarios/{$id}/aceptar", ['with_mfa' => true])->assertNotFound();
    }

    public function test_clientes_stock_inicial_correlativo_y_salida_a_produccion(): void
    {
        $this->travelTo(Carbon::parse('2026-10-10 10:00:00', 'America/Lima'));

        [$host, $tok] = $this->nuevaEmpresa('2060900507');

        // CA-ONB-07: lista de pasos arranca en 0%; stock sin almacenes falla con RN-ONB-06.
        $p0 = $this->desde($host, $tok)->getJson('/api/v1/onb/pasos')->assertOk();
        $this->assertSame(0.0, (float) $p0->json('progress.pct'));

        $this->desde($host, $tok)->postJson('/api/v1/onb/pasos/IMPORT_STOCK/completar')
            ->assertStatus(422)->assertJsonPath('code', 'RN-ONB-06');

        // Completar Empresa, Marca y 2 Locales -> 3 de 6 obligatorios = 50%
        $this->desde($host, $tok)->putJson('/api/v1/onb/empresa', [
            'trade_name' => 'Carnes Prueba',
            'fiscal_address' => 'Av. Prueba 123, Lima',
        ])->assertOk();
        $marca = $this->desde($host, $tok)->postJson('/api/v1/onb/marcas', [
            'code' => 'CP',
            'name' => 'Carnes Prueba',
        ])->assertCreated();
        $l1 = $this->desde($host, $tok)->postJson('/api/v1/onb/locales', [
            'code' => 'L1',
            'name' => 'Local 1',
            'sunat_code' => '0000',
        ])->assertCreated();
        $l2 = $this->desde($host, $tok)->postJson('/api/v1/onb/locales', [
            'code' => 'L2',
            'name' => 'Local 2',
            'sunat_code' => '0001',
        ])->assertCreated();

        $p50 = $this->desde($host, $tok)->getJson('/api/v1/onb/pasos')->assertOk();
        $this->assertSame([50.0, 3, 6], [
            (float) $p50->json('progress.pct'),
            $p50->json('progress.done'),
            $p50->json('progress.req'),
        ]);

        $w1 = $this->desde($host, $tok)->postJson('/api/v1/onb/almacenes', [
            'establishment_id' => $l1->json('id'),
            'code' => 'ALM-1',
            'name' => 'Almacén 1',
            'wh_type' => 'COLD_ROOM',
            'min_temp_c' => 0,
            'max_temp_c' => 4,
        ])->assertCreated();
        $this->desde($host, $tok)->postJson('/api/v1/onb/almacenes', [
            'establishment_id' => $l2->json('id'),
            'code' => 'ALM-2',
            'name' => 'Almacén 2',
            'wh_type' => 'COLD_ROOM',
            'min_temp_c' => 0,
            'max_temp_c' => 4,
        ])->assertCreated();

        $this->desde($host, $tok)->postJson('/api/v1/onb/zonas', [
            'code' => 'SUR',
            'name' => 'Surco',
            'establishment_id' => $l1->json('id'),
            'districts' => 'Santiago de Surco, Miraflores',
            'delivery_fee' => 8,
        ])->assertCreated();

        // CA-ONB-05: clientes con celulares -> +51, sin pin y duplicados omitidos con advertencia.
        $ejCli = $this->desde($host, $tok)->postJson('/api/v1/onb/importaciones/ejemplo/CUSTOMERS', [
            'n' => 100,
            'noPin' => 10,
            'dups' => 5,
            'seed' => 5,
        ])->assertOk();
        $impCli = $this->desde($host, $tok)->postJson('/api/v1/onb/importaciones', [
            'type' => 'CUSTOMERS',
            'content' => $ejCli->json('csv'),
            'file_name' => 'clientes.csv',
        ])->assertCreated();
        $this->assertSame(0, $impCli->json('import.error_rows'));
        $doneCli = $this->desde($host, $tok)->postJson('/api/v1/onb/importaciones/'.$impCli->json('import.id').'/ejecutar')->assertOk();
        $this->assertSame([95, 5], [$doneCli->json('import.imported_rows'), $doneCli->json('import.skipped_rows')]);

        // CA-ONB-06: aplicar plantilla, omitir IMPORT_PRODUCTS, importar stock inicial en 2 almacenes -> lotes en cuarentena y liberación.
        $this->desde($host, $tok)->postJson('/api/v1/onb/plantillas/aplicar', [
            'template_code' => 'DISTRIBUIDORA_CARNES',
            'brand_id' => $marca->json('id'),
        ])->assertCreated();
        $this->desde($host, $tok)->postJson('/api/v1/onb/pasos/IMPORT_PRODUCTS/omitir')->assertOk();

        $ejSt = $this->desde($host, $tok)->postJson('/api/v1/onb/importaciones/ejemplo/STOCK', [
            'lots' => 30,
            'warehouses' => ['ALM-1', 'ALM-2'],
            'cutover' => '2026-10-09',
            'seed' => 9,
        ])->assertOk();
        $impSt = $this->desde($host, $tok)->postJson('/api/v1/onb/importaciones', [
            'type' => 'STOCK',
            'content' => $ejSt->json('csv'),
            'file_name' => 'stock.csv',
            'warehouse_id' => $w1->json('id'),
            'cutover_date' => '2026-10-09',
        ])->assertCreated();
        $impStId = $impSt->json('import.id');
        $doneSt = $this->desde($host, $tok)->postJson("/api/v1/onb/importaciones/{$impStId}/ejecutar")->assertOk();
        $this->assertSame(30, $doneSt->json('stock_summary.quarantine_lots'));
        $this->assertGreaterThan(0, $doneSt->json('stock_summary.inventory_value'));

        $rel = $this->desde($host, $tok)->postJson("/api/v1/onb/importaciones/{$impStId}/liberar-stock")->assertOk();
        $this->assertSame(30, $rel->json('released_lots'));
        $this->assertSame(0, $rel->json('stock_summary.quarantine_lots'));

        // CA-ONB-08: proponer series, fijar último correlativo B001 = 4521, probar OSE y emitir primer comprobante -> B001-00004522.
        $this->desde($host, $tok)->postJson('/api/v1/onb/series/proponer', ['mode' => 'BRAND'])->assertOk();
        $this->desde($host, $tok)->putJson('/api/v1/onb/series/B001/correlativo', ['last_number' => 4521])->assertOk();
        $this->desde($host, $tok)->postJson('/api/v1/onb/ose/probar', [
            'provider' => 'FAKE',
            'user' => 'usuario.ose',
            'secret' => 'secreto-1234',
        ])->assertOk();

        // Omitir los pasos opcionales restantes antes de salir a producción.
        foreach (['PAYMENT_METHODS', 'WHATSAPP', 'IMPORT_BALANCES', 'USERS'] as $op) {
            $this->desde($host, $tok)->postJson("/api/v1/onb/pasos/{$op}/omitir")->assertOk();
        }

        // Sin el primer comprobante aceptado no permite salir a producción (RN-ONB-05).
        $this->desde($host, $tok)->postJson('/api/v1/onb/salida', ['date' => '2026-10-10'])
            ->assertStatus(422)->assertJsonPath('code', 'RN-ONB-05');

        // Si SUNAT no responde, el comprobante queda pendiente: no se da por aceptado ni habilita la salida a producción.
        Envios::$caido = true;
        try {
            $doc = $this->desde($host, $tok)->postJson('/api/v1/onb/salida/primer-comprobante', [
                'series' => 'B001',
                'amount' => 50,
            ])->assertCreated();
        } finally {
            Envios::$caido = false;
        }
        $this->assertSame('B001-00004522', $doc->json('full_number'));
        $this->assertSame('PENDING', $doc->json('sunat_status'));
        $this->assertFalse($doc->json('first_accepted'));
        $this->assertTrue($doc->json('sunat_pending'));
        $this->assertStringContainsString('pendiente de SUNAT', $doc->json('result_message'));
        // GC-10 #98: un segundo clic no emite otra boleta: devuelve la que sigue pendiente. Tampoco acepta fechas futuras.
        $otra = $this->desde($host, $tok)->postJson('/api/v1/onb/salida/primer-comprobante', ['series' => 'B001', 'amount' => 50])->assertCreated();
        $this->assertSame($doc->json('id'), $otra->json('id'));
        $this->desde($host, $tok)->postJson('/api/v1/onb/salida/primer-comprobante', ['series' => 'B001', 'date' => now('America/Lima')->addDays(3)->toDateString()])
            ->assertStatus(422)->assertJsonPath('code', 'RN-ONB-06');
        // GC-10 #97: donde no se permiten los proveedores de prueba, la prueba del OSE no se da por buena.
        config(['aycha.proveedores_de_prueba' => false]);
        $this->desde($host, $tok)->postJson('/api/v1/onb/ose/probar', ['provider' => 'OSE_GENERICO', 'user' => 'usuario.ose', 'secret' => 'secreto-1234'])
            ->assertStatus(422)->assertJsonPath('code', 'RN-ONB-06');
        config(['aycha.proveedores_de_prueba' => true]);
        $this->assertNull($this->desde($host, $tok)->getJson('/api/v1/onb/pasos')->json('run.first_accepted_document_at'));
        $this->desde($host, $tok)->postJson('/api/v1/onb/salida', ['date' => '2026-10-10'])
            ->assertStatus(422)->assertJsonPath('code', 'RN-ONB-05');

        // El reintento de Facturación lo envía y SUNAT lo acepta: recién ahí cuenta como primer comprobante.
        $this->enEmpresa($host);
        Envios::enviar($doc->json('id'));
        $this->assertSame('ACCEPTED', DB::table('sales_documents')->where('id', $doc->json('id'))->value('sunat_status'));
        TenantContext::set(null);
        $this->assertSame($doc->json('id'), $this->desde($host, $tok)->getJson('/api/v1/onb/pasos')->json('run.first_document.id'));

        // No permite retroceder el correlativo a un número ya emitido (RN-ONB-18).
        $this->desde($host, $tok)->putJson('/api/v1/onb/series/B001/correlativo', ['last_number' => 4000])
            ->assertStatus(422)->assertJsonPath('code', 'RN-ONB-18');

        $fin = $this->desde($host, $tok)->postJson('/api/v1/onb/salida', ['date' => '2026-10-10'])->assertOk();
        $this->assertSame('COMPLETED', $fin->json('run.status'));
        $this->assertSame(100.0, (float) $fin->json('progress.pct'));
    }
}
