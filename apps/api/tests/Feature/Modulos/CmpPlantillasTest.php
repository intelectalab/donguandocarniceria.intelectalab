<?php

namespace Tests\Feature\Modulos;

use App\Modulos\Cmp\Services\Correo;
use App\Support\TenantContext;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

/**
 * CMP-14 y CMP-15 · constructor de plantillas de correo (paquete de gerencia del 19/12/2026): RN-CMP-23 bloques sin HTML
 * y todo escapado, RN-CMP-24 se edita en borrador y la activa se duplica, RN-CMP-25 imágenes comprobadas y públicas
 * por token.
 */
class CmpPlantillasTest extends TestCase
{
    private const MARKETING = 'lparedes@donguando.pe';

    private const VENDEDORA = 'evargas@donguando.pe';

    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo(Carbon::parse('2026-10-10 10:00', 'America/Lima'));
        Storage::fake('local');
        config(['filesystems.adjuntos' => 'local']);
    }

    private function api(string $email = self::MARKETING): static
    {
        return $this->desde(self::DG, $this->ingresar(self::DG, $email));
    }

    private function marca(): string
    {
        $t = DB::selectOne('SELECT auth_tenants_for_email(?) AS t', [self::MARKETING])->t;
        TenantContext::set(TenantContext::find($t));

        return DB::table('campaigns')->where('code', 'CMP-0006')->value('brand_id');
    }

    private function png(int $w = 120, int $h = 60): UploadedFile
    {
        $im = imagecreatetruecolor($w, $h);
        imagefill($im, 0, 0, imagecolorallocate($im, 110, 20, 35));
        $ruta = tempnam(sys_get_temp_dir(), 'img');
        imagepng($im, $ruta);

        return new UploadedFile($ruta, 'Promo de cuy.png', 'image/png', null, true);
    }

    private function bloques(array $extra = []): array
    {
        return ['estilo' => ['color' => '#6e1423', 'fondo' => 'rojo'], 'bloques' => array_merge([
            ['tipo' => 'titulo', 'texto' => 'Hola {{nombre}} <script>alert(1)</script>', 'alineacion' => 'center'],
            ['tipo' => 'texto', 'texto' => "Este fin de semana **cuy entero** a mejor precio.\nVe el [catálogo](https://donguando.pe/cuy).", 'onclick' => 'x'],
            ['tipo' => 'boton', 'texto' => 'Pedir ahora', 'enlace' => 'https://donguando.pe/pedir?cupon={{cupon}}'],
            ['tipo' => 'cupon'],
            ['tipo' => 'separador'],
            ['tipo' => 'espacio', 'alto' => 500],
        ], $extra)];
    }

    public function test_rn_cmp_23_el_constructor_arma_el_html_escapado_y_la_version_de_texto(): void
    {
        $marca = $this->marca();
        $api = $this->api();
        $r = $api->postJson('/api/v1/cmp/plantillas-correo', ['brand_id' => $marca, 'name' => 'Cuy de fin de semana', 'subject' => 'Hola {{nombre}}, cuy a mejor precio',
            'preheader' => 'Solo sábado y domingo', 'blocks' => $this->bloques()])->assertCreated();
        $this->assertSame('DRAFT', $r->json('status'));
        $this->assertMatchesRegularExpression('/^EML-\d{4}$/', $r->json('code'));
        $html = $r->json('html');
        $this->assertStringNotContainsString('<script>', $html, 'Lo que escribe la persona va escapado');
        $this->assertStringContainsString('&lt;script&gt;', $html);
        $this->assertStringNotContainsString('onclick', $html);
        $this->assertStringContainsString('<strong>cuy entero</strong>', $html);
        $this->assertStringContainsString('href="https://donguando.pe/cuy"', $html);
        $this->assertStringContainsString('#6E1423', $html, 'Color normalizado');
        $this->assertStringContainsString(Correo::MARCA_PIE, $html);
        $this->assertStringContainsString('Solo sábado y domingo', $html);
        $doc = json_decode(DB::table('email_templates')->where('id', $r->json('id'))->value('blocks'), true);
        $this->assertSame(64, $doc['bloques'][5]['alto'], 'El espacio se limita a 64 px');
        $this->assertSame('#F4F1EC', $doc['estilo']['fondo'], 'Un color inválido vuelve al de la marca');
        $txt = $r->json('text_body');
        $this->assertStringContainsString('cuy entero a mejor precio', $txt);
        $this->assertStringContainsString('catálogo (https://donguando.pe/cuy)', $txt);
        $this->assertStringContainsString('Pedir ahora: https://donguando.pe/pedir?cupon={{cupon}}', $txt);

        // Al enviar: variables reemplazadas y escapadas, pie con la baja dentro del cuerpo.
        $this->marca();
        $t = DB::table('email_templates')->where('id', $r->json('id'))->first();
        $m = DB::table('brands')->where('id', $marca)->first();
        $c = Correo::armar($t, $m, '<b>Ana</b>', 'CUY5', 'https://cliente1.gestioncarnica.com/baja/x');
        $this->assertSame('Hola <b>Ana</b>, cuy a mejor precio', $c['subject']);
        $this->assertStringContainsString('Hola &lt;b&gt;Ana&lt;/b&gt;', $c['html']);
        $this->assertStringContainsString('CUY5', $c['html']);
        $this->assertStringContainsString('Darte de baja', $c['html']);
        $this->assertLessThan(strpos($c['html'], '</body>'), strpos($c['html'], 'Darte de baja'), 'El pie va dentro del cuerpo');
        $this->assertStringNotContainsString(Correo::MARCA_PIE, $c['html']);

        // Rechazos con el número de bloque.
        foreach ([[['tipo' => 'boton', 'texto' => 'Ir', 'enlace' => 'javascript:alert(1)']], [['tipo' => 'html', 'texto' => '<b>x</b>']], [['tipo' => 'texto', 'texto' => '  ']]] as $malos) {
            $e = $api->postJson('/api/v1/cmp/plantillas-correo', ['brand_id' => $marca, 'name' => 'Mala', 'subject' => 'X', 'blocks' => ['bloques' => $malos]])->assertStatus(422);
            $this->assertStringContainsString('Bloque 1', $e->json('message'));
        }
        $api->postJson('/api/v1/cmp/plantillas-correo/previa', ['brand_id' => $marca, 'subject' => 'Hola {{nombre}}', 'blocks' => $this->bloques()])->assertOk()
            ->assertJsonPath('subject', 'Hola María');
        // La vista previa no se frena por un bloque a medio llenar: lo salta y avisa cuál.
        $p = $api->postJson('/api/v1/cmp/plantillas-correo/previa', ['brand_id' => $marca, 'subject' => 'X', 'blocks' => ['bloques' => [
            ['tipo' => 'titulo', 'texto' => 'Hola {{nombre}}'], ['tipo' => 'boton', 'texto' => 'Ir', 'enlace' => 'https://']]]])->assertOk();
        $this->assertSame(['Bloque 2: el enlace debe empezar con https:// y ser una dirección válida.'], $p->json('warnings'));
        $this->assertStringContainsString('Hola María', $p->json('html'));
        $this->assertStringStartsWith('Hola María', $p->json('text'), 'El título va tal cual en la versión de texto');
    }

    public function test_rn_cmp_24_solo_se_edita_en_borrador_y_la_activa_se_duplica(): void
    {
        $marca = $this->marca();
        $api = $this->api();
        $id = $api->postJson('/api/v1/cmp/plantillas-correo', ['brand_id' => $marca, 'name' => 'Vacía', 'subject' => 'Hola', 'blocks' => ['bloques' => [['tipo' => 'separador']]]])
            ->assertCreated()->json('id');
        $api->postJson("/api/v1/cmp/plantillas-correo/{$id}/activar")->assertStatus(422);
        $api->putJson("/api/v1/cmp/plantillas-correo/{$id}", ['name' => 'Promo', 'subject' => 'Hola', 'blocks' => $this->bloques()])->assertOk();
        $api->postJson("/api/v1/cmp/plantillas-correo/{$id}/activar")->assertOk()->assertJsonPath('status', 'ACTIVE');
        $api->putJson("/api/v1/cmp/plantillas-correo/{$id}", ['name' => 'Otra', 'subject' => 'Hola', 'blocks' => $this->bloques()])->assertStatus(422);
        $copia = $api->postJson("/api/v1/cmp/plantillas-correo/{$id}/duplicar")->assertCreated();
        $this->assertSame('DRAFT', $copia->json('status'));
        $this->assertSame('Promo (copia)', $copia->json('name'));

        // Ya la puede elegir una campaña; mientras la campaña no salga, no se archiva.
        $this->marca();
        $seg = DB::table('campaigns')->where('code', 'CMP-0006')->value('segment_id');
        $camp = $api->postJson('/api/v1/cmp/campanas', ['name' => 'Por correo', 'brand_id' => $marca, 'segment_id' => $seg, 'channel' => 'EMAIL', 'email_template_id' => $id])->assertCreated();
        $this->assertStringContainsString($camp->json('code'), $api->postJson("/api/v1/cmp/plantillas-correo/{$id}/archivar")->assertStatus(422)->json('message'));
        $l = $api->getJson('/api/v1/cmp/plantillas-correo')->assertOk();
        $this->assertSame(1, collect($l->json('data'))->firstWhere('id', $id)['campaigns']);
        $this->assertSame(1, $l->json('summary.ACTIVE'));
        $this->assertNotEmpty($api->getJson('/api/v1/cmp/opciones')->json('email_templates'));
        // Sin conector de correo, la prueba no sale.
        $this->assertStringContainsString('conector de correo', $api->postJson("/api/v1/cmp/plantillas-correo/{$id}/prueba")->assertStatus(422)->json('message'));

        // Con conector, la prueba sale a tu correo y su «Darte de baja» abre la vista de ejemplo (/baja/prueba), no el ingreso.
        $conector = \App\Modulos\Int\Services\Conectores::crear(['provider' => 'ELASTIC_EMAIL', 'environment' => 'SANDBOX', 'name' => 'Correo de prueba', 'brand_id' => $marca], 'Prueba')['id'];
        DB::table('integration_connectors')->where('id', $conector)->update(['status' => 'ACTIVE']);
        $ref = $api->postJson("/api/v1/cmp/plantillas-correo/{$id}/prueba")->assertOk()->json('outbox_id');
        $carga = (string) DB::table('outbox_messages')->where('connector_id', $conector)->where('event', 'campaign.email_test')->value('payload');
        $this->assertNotEmpty($ref);
        $this->assertStringContainsString('/baja/prueba?marca=', $carga);
        $this->assertStringNotContainsString('/inicio', $carga);
    }

    public function test_rn_cmp_25_imagenes_de_la_marca_comprobadas_y_publicas_por_token(): void
    {
        $marca = $this->marca();
        $api = $this->api();
        $img = $api->post('/api/v1/cmp/plantillas-correo/imagenes', ['brand_id' => $marca, 'image' => $this->png()], ['Accept' => 'application/json'])->assertCreated();
        $this->assertSame(120, $img->json('width'));
        $this->assertMatchesRegularExpression('#/api/v1/publico/correo/imagen/[A-Za-z0-9]{40}$#', $img->json('url'));
        $this->assertArrayNotHasKey('storage_key', $img->json());

        // Un texto renombrado a .png no pasa.
        $ruta = tempnam(sys_get_temp_dir(), 'txt');
        file_put_contents($ruta, '<?php echo 1;');
        $api->post('/api/v1/cmp/plantillas-correo/imagenes', ['brand_id' => $marca, 'image' => new UploadedFile($ruta, 'falsa.png', 'image/png', null, true)], ['Accept' => 'application/json'])
            ->assertStatus(422);

        $t = $api->postJson('/api/v1/cmp/plantillas-correo', ['brand_id' => $marca, 'name' => 'Con imagen', 'subject' => 'Hola',
            'blocks' => ['bloques' => [['tipo' => 'imagen', 'imagen_id' => $img->json('id'), 'alt' => 'Cuy', 'ancho' => 50]]]])->assertCreated();
        $this->assertStringContainsString('src="'.$img->json('url').'"', $t->json('html'));
        $this->assertStringContainsString('width="120"', $t->json('html'), 'No se agranda más que el original');
        // Una imagen de otra marca no se usa.
        $this->marca();
        $otra = DB::table('brands')->where('id', '<>', $marca)->value('id');
        $ajena = $api->post('/api/v1/cmp/plantillas-correo/imagenes', ['brand_id' => $otra, 'image' => $this->png()], ['Accept' => 'application/json'])->assertCreated()->json('id');
        $api->postJson('/api/v1/cmp/plantillas-correo', ['brand_id' => $marca, 'name' => 'X', 'subject' => 'X', 'blocks' => ['bloques' => [['tipo' => 'imagen', 'imagen_id' => $ajena]]]])
            ->assertStatus(422);

        // Pública, con su tipo y sin adivinar otro; un token cualquiera no.
        $this->app['auth']->forgetGuards();
        TenantContext::set(null);
        $ruta = parse_url($img->json('url'), PHP_URL_PATH);
        $res = $this->get($ruta)->assertOk();
        $this->assertSame('image/png', $res->headers->get('Content-Type'));
        $this->assertSame('nosniff', $res->headers->get('X-Content-Type-Options'));
        $this->get('/api/v1/publico/correo/imagen/'.str_repeat('Q', 40))->assertNotFound();
    }

    public function test_la_vendedora_no_entra_al_constructor(): void
    {
        $this->marca();
        $this->api(self::VENDEDORA)->getJson('/api/v1/cmp/plantillas-correo')->assertForbidden();
    }
}
