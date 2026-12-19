<?php

namespace Tests\Feature\Modulos;

use App\Modulos\Int\Services\Credenciales;
use App\Support\TenantContext;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

/** «Conectar WhatsApp»: un solo formulario que deja cada dato de Meta en su sitio. Meta se reemplaza con Http::fake. */
class CrmConectarWhatsAppTest extends TestCase
{
    private const ADMIN = 'lccahuana@donguando.pe';

    private const SUPERVISORA = 'pleon@donguando.pe';

    private const TOKEN = 'EAAGm0PX4ZCpsBAPruebaDeTokenPermanente1234567890';

    private const SECRETO = 'a1b2c3d4e5f60718293a4b5c6d7e8f90';

    private const NUMERO_ID = '106540352242922';

    private array $tokens = [];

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

    private function datos(array $mas = []): array
    {
        return $mas + ['number' => '911 222 333', 'display_name' => 'Ventas Meta', 'brand_id' => $this->enEmpresa(fn () => DB::table('brands')->where('name', 'Don Guando')->value('id')),
            'connection_mode' => 'CLOUD_API', 'external_id' => self::NUMERO_ID, 'waba_id' => '102290129340398', 'access_token' => self::TOKEN, 'app_secret' => self::SECRETO,
            'recording_notice_text' => 'Esta conversación queda registrada (Ley 29733).'];
    }

    /** Meta falso: solo acepta self::TOKEN y el número self::NUMERO_ID. */
    private function metaFalso(): void
    {
        Http::preventStrayRequests();
        Http::fake(fn ($p) => ! $p->hasHeader('Authorization', 'Bearer '.self::TOKEN)
            ? Http::response(['error' => ['message' => 'Invalid OAuth access token', 'type' => 'OAuthException', 'code' => 190]], 401)
            : (str_contains($p->url(), '/'.self::NUMERO_ID)
                ? Http::response(['display_phone_number' => '+51 911 222 333', 'verified_name' => 'Don Guando', 'quality_rating' => 'GREEN', 'id' => self::NUMERO_ID])
                : Http::response(['error' => ['message' => 'Unsupported get request', 'code' => 100]], 400)));
    }

    private function cuentas(): array
    {
        return $this->enEmpresa(fn () => array_map(fn ($t) => DB::table($t)->count(),
            ['integration_connectors', 'integration_credentials', 'webhook_endpoints', 'messaging_channels']));
    }

    public function test_guarda_cada_dato_en_su_sitio_y_no_devuelve_las_claves(): void
    {
        $this->metaFalso();
        $r = $this->como(self::ADMIN)->postJson('/api/v1/int/whatsapp', $this->datos())->assertOk();
        $c = $r->json('conexion');
        $this->assertSame(['+51911222333', self::NUMERO_ID, true, true, true, 'FALTA_META'],
            [$c['number'], $c['external_id'], $c['con_token'], $c['con_secreto'], $c['con_frase'], $c['estado']]);
        $frase = $r->json('verify_token');
        $this->assertStringStartsWith('gestioncarnica-', $frase);

        $this->enEmpresa(function () use ($c, $frase) {
            $i = DB::table('integration_connectors')->where('id', $c['connector_id'])->first();
            $this->assertSame(['ACTIVE', 'PRODUCTION', 'CRM'], [$i->status, $i->environment, $i->owner_module]);
            $this->assertSame(self::TOKEN, Credenciales::secreto($i->id, 'access_token'));
            $this->assertSame($frase, Credenciales::secreto($i->id, 'verify_token'));
            $w = DB::table('webhook_endpoints')->where('connector_id', $i->id)->get();
            $this->assertCount(1, $w);
            $this->assertSame(self::SECRETO, Crypt::decryptString(substr($w[0]->secret_enc, 7)));
            $this->assertSame($i->id, DB::table('messaging_channels')->where('id', $c['channel_id'])->value('connector_id'));
            // Ni los eventos ni la base guardan las claves legibles.
            $this->assertFalse(DB::table('domain_events')->where('payload', 'like', '%'.self::TOKEN.'%')->orWhere('payload', 'like', '%'.self::SECRETO.'%')->exists());
        });

        // Al volver a abrir: se sabe que hay claves, pero no salen (tampoco la frase).
        $ver = $this->como(self::ADMIN)->getJson('/api/v1/int/whatsapp')->assertOk();
        foreach ([self::TOKEN, self::SECRETO, $frase, 'enc:v2:'] as $secreto) {
            $this->assertStringNotContainsString($secreto, $ver->getContent());
        }
        $this->assertStringNotContainsString(self::TOKEN, $r->getContent());

        // Meta verifica la dirección con la frase y la pantalla lo muestra.
        $this->get(parse_url($c['webhook_url'], PHP_URL_PATH)."?hub.mode=subscribe&hub.verify_token={$frase}&hub.challenge=1158201444")->assertOk();
        $this->assertSame('CONECTADO', collect($this->como(self::ADMIN)->getJson('/api/v1/int/whatsapp')->json('conexiones'))->firstWhere('channel_id', $c['channel_id'])['estado']);
    }

    public function test_las_claves_en_blanco_conservan_las_guardadas(): void
    {
        $this->metaFalso();
        $c = $this->como(self::ADMIN)->postJson('/api/v1/int/whatsapp', $this->datos())->assertOk()->json('conexion');
        $this->enEmpresa(fn () => DB::table('messaging_channels')->where('id', $c['channel_id'])->update(['auto_greeting' => '¡Hola!', 'assignment_mode' => 'MANUAL']));
        $antes = $this->cuentas();

        $d = array_diff_key($this->datos(['display_name' => 'Ventas 2', 'channel_id' => $c['channel_id']]), ['access_token' => 1, 'app_secret' => 1, 'number' => 1]);
        $r = $this->como(self::ADMIN)->postJson('/api/v1/int/whatsapp', $d)->assertOk()->assertJsonPath('verify_token', null)->assertJsonPath('conexion.display_name', 'Ventas 2');
        $this->assertSame($c['connector_id'], $r->json('conexion.connector_id'));
        $this->assertSame($antes, $this->cuentas());
        $this->enEmpresa(function () use ($c) {
            $this->assertSame(self::TOKEN, Credenciales::secreto($c['connector_id'], 'access_token'));
            // Lo que no está en este formulario no se pierde.
            $m = DB::table('messaging_channels')->where('id', $c['channel_id'])->first();
            $this->assertSame(['¡Hola!', 'MANUAL'], [$m->auto_greeting, $m->assignment_mode]);
        });
    }

    public function test_si_meta_no_acepta_los_datos_no_cambia_nada(): void
    {
        $this->metaFalso();
        $antes = $this->cuentas();
        $m = $this->como(self::ADMIN)->postJson('/api/v1/int/whatsapp', $this->datos(['access_token' => 'EAA-un-token-que-ya-vencio-1234']))->assertStatus(422)->json('message');
        $this->assertStringContainsString('No se guardó nada', $m);
        $this->assertStringContainsString('clave de acceso', $m);
        $m = $this->como(self::ADMIN)->postJson('/api/v1/int/whatsapp', $this->datos(['external_id' => '999999999999']))->assertStatus(422)->json('message');
        $this->assertStringContainsString('Identificador del número', $m);
        $this->assertSame($antes, $this->cuentas());

        // Uno que ya funcionaba sigue con su clave buena.
        $c = $this->como(self::ADMIN)->postJson('/api/v1/int/whatsapp', $this->datos())->assertOk()->json('conexion');
        $this->como(self::ADMIN)->postJson('/api/v1/int/whatsapp', $this->datos(['channel_id' => $c['channel_id'], 'access_token' => 'EAA-un-token-que-ya-vencio-1234']))->assertStatus(422);
        $this->assertSame(self::TOKEN, $this->enEmpresa(fn () => Credenciales::secreto($c['connector_id'], 'access_token')));
    }

    public function test_un_numero_de_prueba_pasa_a_un_conector_real(): void
    {
        $this->metaFalso();
        $x = collect($this->como(self::ADMIN)->getJson('/api/v1/int/whatsapp')->json('conexiones'))->firstWhere('number', '+51987650101');
        $this->assertNotNull($x);
        $r = $this->como(self::ADMIN)->postJson('/api/v1/int/whatsapp', $this->datos(['channel_id' => $x['channel_id']]))->assertOk();
        $this->assertSame(['+51987650101', false], [$r->json('conexion.number'), $r->json('conexion.prueba')]);
    }

    public function test_valida_los_datos_y_pide_los_permisos(): void
    {
        $this->metaFalso();
        $mal = fn (array $d) => $this->como(self::ADMIN)->postJson('/api/v1/int/whatsapp', $this->datos($d))->assertStatus(422);
        $mal(['external_id' => '+51911222333'])->assertJsonValidationErrors('external_id');
        $mal(['waba_id' => self::NUMERO_ID])->assertJsonValidationErrors('external_id');
        $mal(['access_token' => self::TOKEN.' con espacios'])->assertJsonValidationErrors('access_token');
        $mal(['connection_mode' => 'APP_ONLY'])->assertJsonValidationErrors('connection_mode');
        $mal(['recording_notice_text' => ''])->assertJsonValidationErrors('recording_notice_text');
        $this->assertStringContainsString('clave secreta', $mal(['app_secret' => null])->json('message'));
        $this->como(self::ADMIN)->postJson('/api/v1/int/whatsapp', $this->datos(['channel_id' => '00000000-0000-4000-8000-000000000001']))->assertNotFound();

        $this->como(self::SUPERVISORA)->getJson('/api/v1/int/whatsapp')->assertForbidden();
        $this->como(self::SUPERVISORA)->postJson('/api/v1/int/whatsapp', $this->datos())->assertForbidden();
    }

    public function test_otra_empresa_no_ve_ni_usa_la_conexion(): void
    {
        $this->metaFalso();
        $c = $this->como(self::ADMIN)->postJson('/api/v1/int/whatsapp', $this->datos())->assertOk()->json('conexion');
        $otra = $this->desde(self::CS, $this->ingresar(self::CS, 'hsalas@carnesselectas.pe'));
        $this->assertNotContains($otra->getJson('/api/v1/int/whatsapp')->status(), [500]);
        $this->assertStringNotContainsString($c['channel_id'], $otra->getJson('/api/v1/int/whatsapp')->getContent());
        $this->assertContains($otra->postJson('/api/v1/int/whatsapp', $this->datos(['channel_id' => $c['channel_id']]))->status(), [403, 404]);
    }
}
