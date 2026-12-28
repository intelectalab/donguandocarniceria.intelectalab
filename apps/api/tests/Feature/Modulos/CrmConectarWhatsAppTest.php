<?php

namespace Tests\Feature\Modulos;

use App\Modulos\Int\Services\Credenciales;
use App\Support\TenantContext;
use Illuminate\Http\Client\ConnectionException;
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

    private const NUMERO_2 = '207771234567890';

    private const WABA = '102290129340398';

    private bool $enlazada = false;

    private bool $cortada = false;

    /** Meta falso: solo acepta self::TOKEN, el número self::NUMERO_ID, su cuenta self::WABA y la firma de self::SECRETO. */
    private function metaFalso(): void
    {
        Http::preventStrayRequests();
        Http::fake(function ($p) {
            $error = fn (int $codigo, string $m, int $http = 400) => Http::response(['error' => ['message' => $m, 'code' => $codigo]], $http);
            if (! $p->hasHeader('Authorization', 'Bearer '.self::TOKEN)) {
                return $error(190, 'Invalid OAuth access token', 401);
            }
            $ruta = str_replace('/v23.0/', '', (string) parse_url($p->url(), PHP_URL_PATH));
            parse_str((string) parse_url($p->url(), PHP_URL_QUERY), $q);
            if (isset($q['appsecret_proof']) && $q['appsecret_proof'] !== hash_hmac('sha256', self::TOKEN, self::SECRETO)) {
                return $error(100, 'Invalid appsecret_proof provided in the API argument');
            }
            if ($ruta === 'debug_token' && $this->cortada) {
                throw new ConnectionException('cURL error 28: Operation timed out for '.$p->url());
            }
            if ($ruta === self::WABA.'/subscribed_apps' && $p->method() === 'POST') {
                $this->enlazada = true;

                return Http::response(['success' => true]);
            }

            return match ($ruta) {
                self::NUMERO_ID => Http::response(['display_phone_number' => '+51 911 222 333', 'verified_name' => 'Don Guando', 'quality_rating' => 'GREEN', 'id' => self::NUMERO_ID]),
                self::NUMERO_2 => Http::response(['id' => self::NUMERO_2]),
                self::WABA.'/phone_numbers' => Http::response(['data' => [['id' => self::NUMERO_ID], ['id' => self::NUMERO_2]]]),
                self::WABA.'/subscribed_apps' => Http::response(['data' => $this->enlazada ? [['whatsapp_business_api_data' => ['name' => 'App']]] : []]),
                'debug_token' => Http::response(['data' => ['granular_scopes' => [['scope' => 'business_management', 'target_ids' => ['555555']],
                    ['scope' => 'whatsapp_business_management', 'target_ids' => [self::WABA]]]]]),
                default => $error(100, 'Unsupported get request'),
            };
        });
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

    public function test_revisa_la_clave_secreta_corrige_la_cuenta_y_la_enlaza(): void
    {
        $this->metaFalso();
        $antes = $this->cuentas();
        // La clave de acceso pegada en el lugar de la clave secreta (lo que pasó de verdad).
        $this->como(self::ADMIN)->postJson('/api/v1/int/whatsapp', $this->datos(['app_secret' => self::TOKEN]))->assertStatus(422)->assertJsonValidationErrors('app_secret');
        // Con buena forma, pero de otra app: lo dice Meta.
        $m = $this->como(self::ADMIN)->postJson('/api/v1/int/whatsapp', $this->datos(['app_secret' => str_repeat('0', 32)]))->assertStatus(422)->json('message');
        $this->assertStringContainsString('Clave secreta de la aplicación', $m);
        $this->assertSame($antes, $this->cuentas());
        $this->assertFalse($this->enlazada);

        // El identificador de la empresa en vez del de la cuenta: se corrige solo; la cuenta queda enlazada.
        $r = $this->como(self::ADMIN)->postJson('/api/v1/int/whatsapp', $this->datos(['waba_id' => '187474023963554']))->assertOk()->assertJsonPath('conexion.waba_id', self::WABA);
        $this->assertStringContainsString('se puso el correcto', $r->json('mensaje'));
        $this->assertTrue($this->enlazada);
        $this->como(self::ADMIN)->postJson('/api/v1/int/whatsapp', $this->datos(['channel_id' => $r->json('conexion.channel_id'), 'waba_id' => null]))->assertOk()->assertJsonPath('conexion.waba_id', self::WABA);
    }

    public function test_dos_numeros_de_la_misma_app_reciben_cada_uno_lo_suyo(): void
    {
        $this->metaFalso();
        $r = $this->como(self::ADMIN)->postJson('/api/v1/int/whatsapp', $this->datos())->assertOk();
        $uno = $r->json('conexion');
        $ruta = parse_url($uno['webhook_url'], PHP_URL_PATH);
        $this->get("{$ruta}?hub.mode=subscribe&hub.verify_token={$r->json('verify_token')}&hub.challenge=1158201444")->assertOk();
        // La app ya tiene su dirección verificada: el segundo número queda listo sin volver a pegarla.
        $dos = $this->como(self::ADMIN)->postJson('/api/v1/int/whatsapp', $this->datos(['number' => '911222444', 'display_name' => 'Ventas 2', 'external_id' => self::NUMERO_2]))
            ->assertOk()->assertJsonPath('conexion.estado', 'CONECTADO')->json('conexion');

        // Todo llega a la dirección del primero: cada mensaje va a su número y el de uno desconocido no se le achaca a nadie.
        $enviar = function (string $numeroId, string $de, string $wamid) use ($ruta) {
            $cuerpo = json_encode(['object' => 'whatsapp_business_account', 'entry' => [['id' => self::WABA, 'changes' => [['field' => 'messages', 'value' => [
                'metadata' => ['display_phone_number' => '15550000000', 'phone_number_id' => $numeroId], 'contacts' => [['wa_id' => $de, 'profile' => ['name' => 'Cliente']]],
                'messages' => [['from' => $de, 'id' => $wamid, 'timestamp' => (string) now()->timestamp, 'type' => 'text', 'text' => ['body' => 'Hola']]],
            ]]]]]]);
            $this->call('POST', $ruta, [], [], [], ['CONTENT_TYPE' => 'application/json',
                'HTTP_X_HUB_SIGNATURE_256' => 'sha256='.hash_hmac('sha256', $cuerpo, self::SECRETO)], $cuerpo)->assertOk();
        };
        $enviar(self::NUMERO_ID, '51999000111', 'wamid.UNO');
        $enviar(self::NUMERO_2, '51999000222', 'wamid.DOS');
        $enviar('309999999999999', '51999000333', 'wamid.OTRO');
        $this->enEmpresa(function () use ($uno, $dos) {
            $canal = fn (string $w) => DB::table('conversation_messages')->where('external_id', $w)->value('channel_id');
            $this->assertSame([$uno['channel_id'], $dos['channel_id'], null], [$canal('wamid.UNO'), $canal('wamid.DOS'), $canal('wamid.OTRO')]);
        });
    }

    public function test_un_numero_nuevo_usa_las_claves_de_otro_ya_conectado(): void
    {
        $this->metaFalso();
        $uno = $this->como(self::ADMIN)->postJson('/api/v1/int/whatsapp', $this->datos())->assertOk()->json('conexion');
        $vence = now()->addDays(40)->toDateString();
        $this->enEmpresa(fn () => DB::table('integration_credentials')->where('connector_id', $uno['connector_id'])->where('name', 'access_token')->update(['expires_at' => $vence]));
        $nuevo = ['number' => '911222444', 'display_name' => 'Delivery', 'external_id' => self::NUMERO_2, 'waba_id' => null, 'copiar_de' => $uno['channel_id']];
        $sin = array_diff_key($this->datos($nuevo), ['access_token' => 1, 'app_secret' => 1]);

        // O se copian o se escriben, no las dos cosas; y si Meta no acepta el número, no queda nada.
        $this->como(self::ADMIN)->postJson('/api/v1/int/whatsapp', $this->datos($nuevo))->assertStatus(422)->assertJsonValidationErrors('copiar_de');
        $antes = $this->cuentas();
        $this->como(self::ADMIN)->postJson('/api/v1/int/whatsapp', ['external_id' => '999999999999'] + $sin)->assertStatus(422);
        $this->assertSame($antes, $this->cuentas());

        $r = $this->como(self::ADMIN)->postJson('/api/v1/int/whatsapp', $sin)->assertOk()->assertJsonPath('conexion.waba_id', self::WABA);
        $dos = $r->json('conexion');
        $this->assertNotSame($uno['connector_id'], $dos['connector_id']);
        foreach ([self::TOKEN, self::SECRETO] as $clave) {
            $this->assertStringNotContainsString($clave, $r->getContent());
        }
        $this->enEmpresa(function () use ($uno, $dos, $vence) {
            foreach ([$uno, $dos] as $c) {
                $this->assertSame(self::TOKEN, Credenciales::secreto($c['connector_id'], 'access_token'));
            }
            $this->assertStringStartsWith($vence, (string) DB::table('integration_credentials')->where('connector_id', $dos['connector_id'])->where('name', 'access_token')->value('expires_at'));
            $this->assertFalse(DB::table('domain_events')->where('payload', 'like', '%'.self::TOKEN.'%')->orWhere('payload', 'like', '%'.self::SECRETO.'%')->exists());
        });

        // Uno sin claves (el de prueba) no sirve, uno que no existe tampoco, y otra empresa no llega a las claves.
        $prueba = collect($this->como(self::ADMIN)->getJson('/api/v1/int/whatsapp')->json('conexiones'))->firstWhere('number', '+51987650101');
        $this->como(self::ADMIN)->postJson('/api/v1/int/whatsapp', ['number' => '911222555', 'copiar_de' => $prueba['channel_id']] + $sin)->assertStatus(422);
        $this->como(self::ADMIN)->postJson('/api/v1/int/whatsapp', ['number' => '911222555', 'copiar_de' => '00000000-0000-4000-8000-000000000001'] + $sin)->assertNotFound();
        $otra = $this->desde(self::CS, $this->ingresar(self::CS, 'hsalas@carnesselectas.pe'));
        $marca = $otra->getJson('/api/v1/int/whatsapp')->assertOk()->json('marcas.0.value');
        $otra->postJson('/api/v1/int/whatsapp', ['number' => '911222666', 'brand_id' => $marca] + $sin)->assertNotFound();
    }

    public function test_si_meta_se_corta_no_se_muestra_la_clave(): void
    {
        $this->metaFalso();
        $this->cortada = true;
        $antes = $this->cuentas();
        $r = $this->como(self::ADMIN)->postJson('/api/v1/int/whatsapp', $this->datos(['waba_id' => null]))->assertStatus(422);
        $this->assertStringContainsString('no respondió a tiempo', $r->json('message'));
        $this->assertStringNotContainsString(substr(self::TOKEN, 0, 12), $r->getContent());
        $this->assertSame($antes, $this->cuentas());
    }

    public function test_probar_dice_si_se_puede_recibir(): void
    {
        $this->metaFalso();
        $r = $this->como(self::ADMIN)->postJson('/api/v1/int/whatsapp', $this->datos())->assertOk();
        $c = $r->json('conexion');
        $probar = fn () => $this->como(self::ADMIN)->postJson("/api/v1/int/whatsapp/{$c['channel_id']}/probar")->assertOk();
        $this->assertStringContainsString('frase de verificación', $probar()->assertJsonPath('ok', false)->json('mensaje'));
        $this->get(parse_url($c['webhook_url'], PHP_URL_PATH)."?hub.mode=subscribe&hub.verify_token={$r->json('verify_token')}&hub.challenge=1158201444")->assertOk();
        $probar()->assertJsonPath('ok', true);
        $this->enlazada = false;
        $this->assertStringContainsString('no está enlazada', $probar()->assertJsonPath('ok', false)->json('mensaje'));
        $this->enEmpresa(fn () => DB::table('webhook_endpoints')->where('connector_id', $c['connector_id'])->update(['secret_enc' => 'enc:v2:'.Crypt::encryptString(self::TOKEN)]));
        $this->assertStringContainsString('Clave secreta', $probar()->assertJsonPath('ok', false)->json('mensaje'));
        $this->como(self::SUPERVISORA)->postJson("/api/v1/int/whatsapp/{$c['channel_id']}/probar")->assertForbidden();
    }
}
