<?php

namespace Tests\Feature\Modulos;

use App\Modulos\Cli\Services\Direcciones;
use App\Modulos\Cli\Services\Documentos;
use App\Modulos\Int\Services\Proveedores\Smtp;
use App\Modulos\Mae\Services\TipoCambio\FuenteTipoCambio;
use App\Modulos\Mae\Services\TipoCambio\SinConector;
use App\Modulos\Mae\Services\TipoCambio\SunatPorDecolecta;
use App\Support\TenantContext;
use Illuminate\Http\Client\Request as Pedido;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

/**
 * Proveedores de la tanda 2: consulta de RUC y DNI y tipo de cambio SUNAT (Decolecta), correo SMTP propio de la
 * empresa y Google Maps. Los proveedores se reemplazan con Http::fake y respuestas con la forma que documentan.
 */
class IntProveedoresTest extends TestCase
{
    private const ADMIN = 'lccahuana@donguando.pe';

    private const RUC = '20601030013';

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

    private function conector(string $codigo): object
    {
        return $this->enEmpresa(fn () => DB::table('integration_connectors')->where('code', $codigo)->first());
    }

    /** Carga la credencial o, si la demo ya trae una con ese nombre, la rota. */
    private function credencial(string $conector, string $nombre, string $valor): void
    {
        $ya = $this->enEmpresa(fn () => DB::table('integration_credentials')->where('connector_id', $conector)->where('name', $nombre)->where('status', 'ACTIVE')->value('id'));
        $ya ? $this->como(self::ADMIN)->postJson("/api/v1/int/credenciales/{$ya}/rotar", ['secret' => $valor])->assertSuccessful()
            : $this->como(self::ADMIN)->postJson('/api/v1/int/credenciales', ['connector_id' => $conector, 'name' => $nombre, 'secret' => $valor])->assertCreated();
    }

    /** Decolecta falso: un RUC, un DNI y el tipo de cambio del 01/12/2026; lo demás, no encontrado. */
    private function decolecta(int $estado = 200): void
    {
        config(['services.decolecta.token' => 'sk_prueba_decolecta_123', 'services.decolecta.url' => 'https://api.decolecta.com/v1']);
        Http::fake(function (Pedido $p) use ($estado) {
            if ($estado !== 200) {
                return Http::response(['message' => 'Unauthorized'], $estado);
            }
            $u = parse_url($p->url());
            parse_str($u['query'] ?? '', $q);

            return match ($u['path']) {
                '/v1/sunat/ruc' => ($q['numero'] ?? '') === self::RUC ? Http::response(['razon_social' => 'REXTIE S.A.C.', 'numero_documento' => self::RUC, 'estado' => 'ACTIVO',
                    'condicion' => 'HABIDO', 'direccion' => 'AV. JOSE GALVEZ BARRENECHEA NRO 566 INT. 101 URB. CORPAC ', 'ubigeo' => '150131', 'distrito' => 'SAN ISIDRO',
                    'provincia' => 'LIMA', 'departamento' => 'LIMA']) : Http::response(['message' => 'ruc no valido'], 422),
                '/v1/reniec/dni' => ($q['numero'] ?? '') === '46027897' ? Http::response(['first_name' => 'ROXANA KARINA', 'first_last_name' => 'DELGADO',
                    'second_last_name' => 'HUAMANI', 'full_name' => 'DELGADO HUAMANI ROXANA KARINA', 'document_number' => '46027897']) : Http::response(['error' => 'Invalid request'], 400),
                '/v1/tipo-cambio/sunat' => Http::response(['buy_price' => '3.374', 'sell_price' => '3.382', 'base_currency' => 'USD', 'quote_currency' => 'PEN',
                    'date' => ($q['date'] ?? '') === '2026-12-06' ? '2026-12-04' : ($q['date'] ?? '')]),
                default => Http::response([], 404),
            };
        });
    }

    public function test_ruc_y_dni_salen_de_sunat_y_reniec_con_el_token_de_la_plataforma(): void
    {
        $this->decolecta();
        $r = $this->getJson('/api/v1/publico/ruc/'.self::RUC)->assertOk();
        $this->assertSame([true, 'REXTIE S.A.C.', 'ACTIVO', 'HABIDO', '150131', true], [$r->json('encontrado'), $r->json('legal_name'), $r->json('status'), $r->json('condition'),
            $r->json('ubigeo'), $r->json('puede_registrarse')]);
        $this->assertSame('AV. JOSE GALVEZ BARRENECHEA NRO 566 INT. 101 URB. CORPAC, SAN ISIDRO, LIMA, LIMA', $r->json('fiscal_address'));
        Http::assertSent(fn (Pedido $p) => str_starts_with($p->url(), 'https://api.decolecta.com/v1/sunat/ruc?numero='.self::RUC) && $p->hasHeader('Authorization', 'Bearer sk_prueba_decolecta_123'));

        $this->enEmpresa(function () {
            $dni = Documentos::consultar('DNI', '46027897');
            $this->assertSame([true, 'RENIEC', 'Roxana Karina Delgado Huamani'], [$dni['ok'], $dni['source'], $dni['name']]);
            $this->assertSame([false, 'RENIEC no tiene ese DNI. Revisa el número con el cliente.'], [Documentos::consultar('DNI', '11111111')['ok'], Documentos::consultar('DNI', '11111111')['error']]);
            $ruc = Documentos::consultar('RUC', self::RUC);
            $this->assertSame(['SUNAT', 'REXTIE S.A.C.', 'HABIDO'], [$ruc['source'], $ruc['name'], $ruc['condition']]);
        });
    }

    public function test_si_el_proveedor_falla_se_valida_a_mano_y_sin_token_siguen_los_datos_de_prueba(): void
    {
        $this->decolecta(401);
        $r = $this->getJson('/api/v1/publico/ruc/'.self::RUC)->assertOk();
        $this->assertSame([false, true], [$r->json('encontrado'), $r->json('puede_registrarse')]);
        $this->assertStringContainsString('escribe los datos', $r->json('aviso'));
        $this->enEmpresa(fn () => $this->assertSame('No se pudo consultar a RENIEC ahora (El token de Decolecta no es válido o venció): usa la validación manual.',
            Documentos::consultar('DNI', '46027897')['error']));

        config(['services.decolecta.token' => null]);
        Http::fake();
        $this->assertSame('CHARCUTERÍA LA VIENESA SAC', $this->getJson('/api/v1/publico/ruc/20612345016')->json('legal_name'));
        $this->assertInstanceOf(SinConector::class, app(FuenteTipoCambio::class));
        Http::assertNothingSent();
    }

    public function test_tipo_de_cambio_sunat_y_probar_el_conector(): void
    {
        $this->decolecta();
        $f = app(FuenteTipoCambio::class);
        $this->assertInstanceOf(SunatPorDecolecta::class, $f);
        $this->assertSame(['buy' => 3.374, 'sell' => 3.382, 'published_on' => '2026-12-01'], $f->del('2026-12-01', 'USD'));
        $this->assertNull($f->del('2026-12-06', 'USD'), 'Un domingo el proveedor devuelve el último publicado: no es el del día');

        $fx = $this->conector('FX-SUNAT');
        $this->como(self::ADMIN)->postJson("/api/v1/int/conectores/{$fx->id}/probar")->assertOk()->assertJsonPath('resultado.ok', true);
    }

    public function test_correo_propio_se_configura_en_la_ficha_y_pide_su_clave(): void
    {
        $smtp = $this->conector('SMTP');
        $f = $this->como(self::ADMIN)->getJson("/api/v1/int/conectores/{$smtp->id}")->assertOk();
        $this->assertSame(['host', 'port', 'scheme', 'username', 'from_address', 'from_name'], array_column($f->json('requisitos.campos'), 'key'));
        $this->assertSame([['name' => 'password', 'label' => 'Clave del usuario SMTP', 'cargada' => false]], $f->json('requisitos.credenciales'));

        $this->como(self::ADMIN)->putJson("/api/v1/int/conectores/{$smtp->id}/configuracion", ['config' => ['host' => 'smtp mal escrito']])->assertStatus(422)
            ->assertJsonFragment(['message' => 'Revisa «Servidor (host)».']);
        $this->como(self::ADMIN)->putJson("/api/v1/int/conectores/{$smtp->id}/configuracion", ['config' => ['api_secret' => 'x']])->assertStatus(422);
        $this->como(self::ADMIN)->putJson("/api/v1/int/conectores/{$smtp->id}/configuracion", ['config' => ['host' => 'smtp-relay.brevo.com', 'port' => '587', 'scheme' => 'smtp',
            'username' => 'avisos@donguando.pe', 'from_address' => 'avisos@donguando.pe', 'from_name' => 'Don Guando']])->assertOk()
            ->assertJsonPath('config.host', 'smtp-relay.brevo.com')->assertJsonPath('config.port', 587);

        // Sin la clave no se usa: los correos siguen saliendo por la plataforma.
        $this->enEmpresa(fn () => $this->assertNull(Smtp::delaEmpresa()));
        $this->credencial($smtp->id, 'password', 'clave-smtp-de-prueba');
        $this->enEmpresa(function () use ($smtp) {
            $this->assertSame($smtp->id, Smtp::delaEmpresa()?->id);
            $cfg = Smtp::config(DB::table('integration_connectors')->where('id', $smtp->id)->first());
            $this->assertSame(['smtp-relay.brevo.com', 587, 'smtp', 'avisos@donguando.pe', 'Don Guando'], [$cfg['host'], $cfg['port'], $cfg['scheme'], $cfg['from_address'], $cfg['from_name']]);
        });
        $this->assertSame(1, $this->enEmpresa(fn () => DB::table('domain_events')->where('aggregate_id', $smtp->id)->where('event_name', 'connector.config_changed')->count()));
    }

    public function test_google_maps_geocodifica_y_si_falla_usa_la_aproximacion_por_zona(): void
    {
        $maps = $this->conector('MAPS');
        $this->credencial($maps->id, 'api_key', 'AIzaPruebaDeClaveDeGoogleMaps123');
        Http::fake(['maps.googleapis.com/*' => Http::sequence()->push(['status' => 'OK', 'results' => [[
            'formatted_address' => 'Av. Los Próceres 1240, Santiago de Surco 15039, Perú',
            'geometry' => ['location' => ['lat' => -12.1426971, 'lng' => -76.9987754], 'location_type' => 'ROOFTOP'],
            'address_components' => [['long_name' => 'Santiago de Surco', 'types' => ['locality', 'political']], ['long_name' => 'Lima', 'types' => ['administrative_area_level_2']]],
        ]]])->push(['status' => 'REQUEST_DENIED', 'error_message' => 'The provided API key is invalid.', 'results' => []])]);
        $g = $this->enEmpresa(fn () => Direcciones::geocodificar('Av. Los Próceres 1240, Surco'));
        $this->assertSame(['lat' => -12.142697, 'lng' => -76.998775, 'confidence' => 0.95, 'district' => 'Santiago de Surco'], $g);
        Http::assertSent(fn (Pedido $p) => str_starts_with($p->url(), 'https://maps.googleapis.com/maps/api/geocode/json') && $p['components'] === 'country:PE' && $p['key'] === 'AIzaPruebaDeClaveDeGoogleMaps123');

        // Clave rechazada: el pin sale de la aproximación por zona y el conector cuenta el fallo (sin mostrar la clave).
        $g = $this->enEmpresa(fn () => Direcciones::geocodificar('Av. Los Próceres 1240, Surco'));
        $this->assertNotNull($g);
        $this->assertLessThan(0.95, $g['confidence']);
        $c = $this->conector('MAPS');
        $this->assertSame('Google Maps: REQUEST_DENIED · The provided API key is invalid.', $c->last_error);
        $this->assertSame(1, (int) $c->consecutive_failures);
    }

    public function test_sin_conector_de_la_empresa_usa_la_clave_de_google_de_la_plataforma(): void
    {
        $respuesta = ['status' => 'OK', 'results' => [[
            'geometry' => ['location' => ['lat' => -12.1426971, 'lng' => -76.9987754], 'location_type' => 'ROOFTOP'],
            'address_components' => [['long_name' => 'Santiago de Surco', 'types' => ['locality', 'political']]],
        ]]];

        // Sin clave de plataforma ni conector: aproximación por zona, sin llamar a Google.
        config(['services.google_maps.geocoding_key' => null]);
        Http::fake(['maps.googleapis.com/*' => Http::response($respuesta)]);
        $this->enEmpresa(fn () => Direcciones::geocodificar('Av. Los Próceres 1240, Surco'));
        Http::assertNothingSent();

        // Con la clave de la plataforma: la empresa recién creada ubica la dirección sin configurar nada.
        config(['services.google_maps.geocoding_key' => 'AIzaClaveDeLaPlataforma456']);
        $g = $this->enEmpresa(fn () => Direcciones::geocodificar('Av. Los Próceres 1240, Surco'));
        $this->assertSame(['lat' => -12.142697, 'lng' => -76.998775, 'confidence' => 0.95, 'district' => 'Santiago de Surco'], $g);
        Http::assertSent(fn (Pedido $p) => $p['key'] === 'AIzaClaveDeLaPlataforma456' && $p['components'] === 'country:PE');

        // Si la empresa conectó su propia cuenta, va la suya.
        $maps = $this->conector('MAPS');
        $this->credencial($maps->id, 'api_key', 'AIzaClaveDeLaEmpresa789');
        Http::fake(['maps.googleapis.com/*' => Http::response($respuesta)]);
        $this->enEmpresa(fn () => Direcciones::geocodificar('Av. Los Próceres 1240, Surco'));
        Http::assertSent(fn (Pedido $p) => $p['key'] === 'AIzaClaveDeLaEmpresa789');
        Http::assertNotSent(fn (Pedido $p) => $p['key'] === 'AIzaClaveDeLaPlataforma456');
    }
}
