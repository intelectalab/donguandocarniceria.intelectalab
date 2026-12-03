<?php

namespace Tests\Feature\Modulos;

use App\Modulos\Int\Services\Push;
use App\Support\S3;
use App\Support\TenantContext;
use Illuminate\Http\Client\Request as Pedido;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

/**
 * Tanda 5: notificaciones push con Firebase (FCM HTTP v1) y archivos adjuntos en un bucket compatible con S3 con la firma
 * SigV4 propia. Google y el bucket se reemplazan con Http::fake.
 */
class ProveedoresTanda5Test extends TestCase
{
    private const ADMIN = 'lccahuana@donguando.pe';

    private const GERENTE = 'rquispe@donguando.pe';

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

    private function credencial(string $conector, string $nombre, string $valor): void
    {
        $ya = $this->enEmpresa(fn () => DB::table('integration_credentials')->where('connector_id', $conector)->where('name', $nombre)->where('status', 'ACTIVE')->value('id'));
        $ya ? $this->como(self::ADMIN)->postJson("/api/v1/int/credenciales/{$ya}/rotar", ['secret' => $valor])->assertSuccessful()
            : $this->como(self::ADMIN)->postJson('/api/v1/int/credenciales', ['connector_id' => $conector, 'name' => $nombre, 'secret' => $valor])->assertCreated();
    }

    public function test_push_registra_el_dispositivo_firma_el_acceso_y_manda_los_avisos_una_vez(): void
    {
        // En Windows OpenSSL necesita su archivo de configuración para crear claves.
        $cnf = array_filter(['config' => getenv('OPENSSL_CONF') ?: (is_file($f = dirname(PHP_BINARY).'/extras/ssl/openssl.cnf') ? $f : null)]);
        $llave = openssl_pkey_new(['private_key_bits' => 2048, 'private_key_type' => OPENSSL_KEYTYPE_RSA] + $cnf);
        openssl_pkey_export($llave, $privada, null, $cnf);
        $publica = openssl_pkey_get_details($llave)['key'];
        $asercion = null;
        $enviados = [];
        Http::fake(function (Pedido $p) use (&$asercion, &$enviados) {
            if ($p->url() === 'https://oauth2.googleapis.com/token') {
                $asercion = $p->data()['assertion'] ?? null;

                return Http::response(['access_token' => 'ya29.acceso-de-prueba', 'expires_in' => 3600, 'token_type' => 'Bearer']);
            }
            if (str_starts_with($p->url(), 'https://fcm.googleapis.com/v1/projects/gc-push-prueba/messages:send')) {
                $this->assertSame('Bearer ya29.acceso-de-prueba', $p->header('Authorization')[0]);
                $m = $p->data()['message'];
                $enviados[] = $m;

                return str_starts_with($m['token'], 'viejo')
                    ? Http::response(['error' => ['code' => 404, 'status' => 'NOT_FOUND', 'message' => 'Requested entity was not found.', 'details' => [['errorCode' => 'UNREGISTERED']]]], 404)
                    : Http::response(['name' => 'projects/gc-push-prueba/messages/0:1']);
            }

            return Http::response('no esperado', 500);
        });

        // Sin conector de Firebase: la web no ve la opción y registrar lo dice.
        $this->como(self::ADMIN)->getJson('/api/v1/int/push/config')->assertOk()->assertJsonPath('config', null);
        $this->como(self::ADMIN)->postJson('/api/v1/int/push/dispositivos', ['token' => str_repeat('a', 40)])->assertStatus(422)->assertJsonPath('code', 'RN-INT-15');

        $c = $this->enEmpresa(fn () => DB::table('integration_connectors')->insertGetId(['code' => 'PUSH-FCM', 'name' => 'Firebase', 'kind' => 'PUSH', 'interface' => 'PushProvider',
            'provider' => 'FIREBASE', 'adapter' => 'FcmAdapter', 'environment' => 'PRODUCTION', 'owner_module' => 'INT', 'status' => 'ACTIVE', 'config' => '{}',
            'consecutive_failures' => 0, 'errors' => '[]', 'latency_ms' => 0, 'created_at' => now(), 'updated_at' => now()], 'id'));
        $this->como(self::ADMIN)->putJson("/api/v1/int/conectores/{$c}/configuracion", ['config' => ['project_id' => 'GC Push!']])->assertStatus(422);
        $this->como(self::ADMIN)->putJson("/api/v1/int/conectores/{$c}/configuracion", ['config' => ['project_id' => 'gc-push-prueba', 'web_api_key' => 'AIzaSyPrueba0123456789abcdef',
            'messaging_sender_id' => '123456789012', 'app_id' => '1:123456789012:web:abc123def', 'vapid_key' => 'BMvapidPublica_0123456789-abcdefghijklmnop']])->assertOk();
        $this->como(self::ADMIN)->getJson('/api/v1/int/push/config')->assertJsonPath('config', null);   // falta la cuenta de servicio
        $this->credencial($c, 'service_account', json_encode(['type' => 'service_account', 'project_id' => 'gc-push-prueba', 'private_key' => $privada,
            'client_email' => 'push@gc-push-prueba.iam.gserviceaccount.com']));
        $this->como(self::ADMIN)->getJson('/api/v1/int/push/config')->assertOk()->assertJsonPath('config.projectId', 'gc-push-prueba')
            ->assertJsonPath('config.vapidKey', 'BMvapidPublica_0123456789-abcdefghijklmnop')->assertJsonMissingPath('config.service_account');

        // Dispositivos: token válido, uno que Firebase ya no reconoce y uno inválido.
        $bueno = 'fcmToken:'.str_repeat('Ab1_', 30);
        $this->como(self::ADMIN)->postJson('/api/v1/int/push/dispositivos', ['token' => $bueno])->assertOk()->assertJsonPath('dispositivos', 1);
        $this->como(self::ADMIN)->postJson('/api/v1/int/push/dispositivos', ['token' => 'viejo'.str_repeat('Z9', 20)])->assertOk()->assertJsonPath('dispositivos', 2);
        $this->como(self::ADMIN)->postJson('/api/v1/int/push/dispositivos', ['token' => $bueno])->assertOk()->assertJsonPath('dispositivos', 2);   // no se repite
        $this->como(self::ADMIN)->postJson('/api/v1/int/push/dispositivos', ['token' => '<script>alert(1)</script>xxxxxxxxxx'])->assertStatus(422);
        // Otra persona no puede quitar un dispositivo ajeno.
        $this->como(self::GERENTE)->postJson('/api/v1/int/push/dispositivos/quitar', ['token' => $bueno])->assertOk();
        $this->enEmpresa(fn () => $this->assertNull(DB::table('push_devices')->where('token_hash', hash('sha256', $bueno))->value('revoked_at')));

        // Un aviso crítico para la administradora (sale siempre) y uno de pedidos con su push apagado (no sale).
        $admin = $this->enEmpresa(function () {
            $u = DB::table('users')->where('email', self::ADMIN)->value('id');
            DB::table('notifications')->where('push_sent_at', null)->update(['push_sent_at' => now()]);
            DB::table('notification_preferences')->where('user_id', $u)->where('type', 'ORDERS')->delete();
            DB::table('notification_preferences')->insert(['user_id' => $u, 'type' => 'ORDERS', 'in_app' => true, 'email' => false, 'push' => false]);
            DB::table('notifications')->insert([
                ['user_id' => $u, 'title' => 'Integración caída', 'body' => 'Firebase de prueba sin respuesta', 'tone' => 'bad', 'module' => 'INT', 'at' => now()->subMinute(),
                    'severity' => 'CRITICAL', 'type' => 'INTEGRATIONS', 'ref' => json_encode(['href' => '/integraciones?tab=conectores'])],
                ['user_id' => $u, 'title' => 'Pedido nuevo', 'body' => 'Llegó un pedido', 'tone' => 'info', 'module' => 'PED', 'at' => now()->subMinute(),
                    'severity' => 'INFO', 'type' => 'ORDERS', 'ref' => json_encode(['href' => 'https://otro-sitio.example/robo'])],
            ]);

            return $u;
        });
        $this->assertSame(1, $this->enEmpresa(fn () => Push::barrer()));
        $this->assertCount(2, $enviados);   // al bueno y al viejo, solo el aviso crítico
        $this->assertSame('Integración caída', $enviados[0]['notification']['title']);
        $this->assertStringEndsWith('/integraciones?tab=conectores', $enviados[0]['webpush']['fcm_options']['link']);
        // El JWT del acceso está firmado con la clave de la cuenta de servicio y pide solo FCM.
        [$cab, $datos, $firma] = explode('.', (string) $asercion);
        $this->assertSame(1, openssl_verify("{$cab}.{$datos}", base64_decode(strtr($firma, '-_', '+/')), $publica, OPENSSL_ALGO_SHA256));
        $this->assertSame('https://www.googleapis.com/auth/firebase.messaging', json_decode(base64_decode(strtr($datos, '-_', '+/')), true)['scope']);

        $this->enEmpresa(function () use ($admin) {
            $this->assertNotNull(DB::table('push_devices')->where('user_id', $admin)->where('token', 'like', 'viejo%')->value('revoked_at'));   // dado de baja
            $this->assertSame(0, DB::table('notifications')->where('user_id', $admin)->whereNull('push_sent_at')->count());
        });
        // Otro barrido no repite nada.
        $this->assertSame(0, $this->enEmpresa(fn () => Push::barrer()));
        $this->assertCount(2, $enviados);
    }

    public function test_s3_firma_sigv4_y_los_adjuntos_van_al_bucket_privado(): void
    {
        // El ejemplo publicado por AWS para un enlace firmado (Signature Version 4, query string).
        $s3 = new S3('AKIAIOSFODNN7EXAMPLE', 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY', 'us-east-1', 'examplebucket');
        $url = $s3->url('test.txt', 86400, ahora: new \DateTimeImmutable('2013-05-24T00:00:00Z'));
        $this->assertSame('https://examplebucket.s3.amazonaws.com/test.txt?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIAIOSFODNN7EXAMPLE%2F20130524%2Fus-east-1%2Fs3%2Faws4_request'
            .'&X-Amz-Date=20130524T000000Z&X-Amz-Expires=86400&X-Amz-SignedHeaders=host&X-Amz-Signature=aeeed9bbccd4d02ee5c0109b86d86835f995330da4c265957d157751f604d404', $url);

        config(['filesystems.adjuntos' => 's3', 'filesystems.disks.s3' => ['key' => 'AKIAPRUEBA', 'secret' => 'secreto-de-prueba', 'region' => 'auto', 'bucket' => 'gc-adjuntos',
            'endpoint' => 'https://cuenta.r2.cloudflarestorage.com', 'use_path_style_endpoint' => true]]);
        $guardados = [];
        Http::fake(function (Pedido $p) use (&$guardados) {
            $this->assertStringStartsWith('https://cuenta.r2.cloudflarestorage.com/gc-adjuntos/adjuntos/', $p->url());
            $this->assertMatchesRegularExpression('#^AWS4-HMAC-SHA256 Credential=AKIAPRUEBA/\d{8}/auto/s3/aws4_request, SignedHeaders=[a-z0-9;-]+, Signature=[0-9a-f]{64}$#', $p->header('authorization')[0]);
            if ($p->method() === 'PUT') {
                $this->assertSame(hash('sha256', $p->body()), $p->header('x-amz-content-sha256')[0]);
                $guardados[parse_url($p->url(), PHP_URL_PATH)] = true;

                return Http::response('', 200);
            }

            return Http::response('', isset($guardados[parse_url($p->url(), PHP_URL_PATH)]) ? 200 : 404);
        });

        $pedido = $this->como(self::GERENTE)->getJson('/api/v1/int/archivos/registros?entity=sales_orders')->assertOk()->json('0');
        $r = $this->como(self::GERENTE)->post('/api/v1/int/archivos', ['file' => UploadedFile::fake()->image('guía de remisión.png', 30, 30), 'entity' => 'sales_orders',
            'entity_id' => $pedido['id'], 'classification' => 'INTERNAL'], ['Accept' => 'application/json'])->assertCreated();
        $id = $r->json('id');
        $this->assertTrue($r->json('descargable'));
        $clave = $this->enEmpresa(fn () => DB::table('file_attachments')->where('id', $id)->value('storage_key'));
        $this->assertStringStartsWith('s3://adjuntos/', $clave);
        $this->assertCount(1, $guardados);

        // La descarga pasa por el enlace firmado del sistema y termina en un enlace de un minuto al bucket privado.
        $e = $this->como(self::GERENTE)->postJson("/api/v1/int/archivos/{$id}/enlace")->assertOk();
        $ruta = parse_url($e->json('url'), PHP_URL_PATH).'?'.parse_url($e->json('url'), PHP_URL_QUERY);
        $this->app['auth']->forgetGuards();
        TenantContext::set(null);
        $destino = $this->call('GET', $ruta)->assertRedirect()->headers->get('Location');
        $this->assertStringStartsWith('https://cuenta.r2.cloudflarestorage.com/gc-adjuntos/'.substr($clave, 5).'?', $destino);
        parse_str((string) parse_url($destino, PHP_URL_QUERY), $q);
        $this->assertSame('60', $q['X-Amz-Expires']);
        $this->assertStringContainsString("filename*=UTF-8''gu%C3%ADa%20de%20remisi%C3%B3n.png", $q['response-content-disposition']);
        $this->assertMatchesRegularExpression('/^[0-9a-f]{64}$/', $q['X-Amz-Signature']);
        $this->call('GET', str_replace('signature=', 'signature=x', $ruta))->assertForbidden();
    }
}
