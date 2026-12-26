<?php

namespace App\Modulos\Int\Services;

use App\Support\RuleError;

/**
 * RN-INT-01: todo proveedor externo se usa a través de su interfaz, y cada interfaz tiene un adaptador falso que solo
 * existe en el entorno de prueba (SANDBOX), nunca en producción.
 *
 * Los adaptadores reales (WhatsApp Cloud, OSE, Mercado Pago…) se van instalando con cada módulo que los usa (CRM, FAC,
 * CAJ…). Hasta entonces «Probar conexión» en producción dice que el adaptador no está instalado y no lo cuenta como
 * falla, para que el conector no pase a «En error» por algo que no depende del proveedor.
 */
final class Adaptadores
{
    /** Tipo de conector => [nombre, interfaz]. */
    public const TIPOS = [
        'MESSAGING' => ['Mensajería', 'MessagingProvider'], 'EINVOICE' => ['Comprobantes (OSE o PSE)', 'EInvoiceProvider'],
        'PAYMENTS' => ['Pagos', 'PaymentGateway'], 'ADS' => ['Anuncios', 'AdsProvider'], 'TELEPHONY' => ['Telefonía', 'TelephonyProvider'],
        'MAPS' => ['Mapas', 'MapsProvider'], 'COMMERCE' => ['Comercio electrónico', 'CommerceProvider'], 'SCALE' => ['Balanzas', 'ScaleProvider'],
        'DELIVERY' => ['Empresas de delivery', 'DeliveryProvider'], 'GPS' => ['GPS de flota', 'TrackingProvider'], 'FARM' => ['Granja', 'FarmProvider'],
        'HR' => ['Personal (Ayni HR)', 'HrProvider'], 'EMAIL' => ['Correo', 'EmailProvider'], 'PUSH' => ['Notificaciones push', 'PushProvider'],
        'FX' => ['Tipo de cambio', 'FxProvider'], 'TAX' => ['SUNAT (SIRE)', 'SireProvider'],
    ];

    /** Adaptador real => nombre para la pantalla. */
    public const REALES = [
        'WhatsAppCloudAdapter' => 'WhatsApp Cloud API (oficial)', 'MetaMessagingAdapter' => 'Messenger e Instagram (API de Meta)',
        'TikTokMessagingAdapter' => 'TikTok Business Messaging', 'OsePseAdapter' => 'OSE o PSE de SUNAT', 'MercadoPagoAdapter' => 'Mercado Pago',
        'AdsApiAdapter' => 'API de anuncios (Meta, Google o TikTok)', 'TwilioAdapter' => 'Twilio', 'GoogleMapsAdapter' => 'Google Maps',
        'WooCommerceRestAdapter' => 'WooCommerce', 'SerialScaleAdapter' => 'Balanza por puerto serie', 'DeliveryCompanyAdapter' => 'Empresa de delivery',
        'GpsTrackerAdapter' => 'Rastreador GPS', 'GranjaApiAdapter' => 'API de la granja', 'AyniHrAdapter' => 'Ayni HR', 'SmtpAdapter' => 'Correo SMTP', 'ElasticEmailAdapter' => 'Elastic Email (correo de campañas)',
        'FcmAdapter' => 'Firebase (push)', 'SunatFxAdapter' => 'Tipo de cambio de SUNAT',
        'SunatSireAdapter' => 'SIRE de SUNAT',
    ];

    /**
     * Adaptadores reales ya instalados en el sistema: clase que implementa probar(object $conector): array{ok: bool, error?: string}.
     * Cada módulo agrega aquí el suyo cuando lo construye.
     */
    private const INSTALADOS = [
        'WooCommerceRestAdapter' => \App\Modulos\Web\Services\Proveedores\WooCommerce::class,
        'MercadoPagoAdapter' => \App\Modulos\Web\Services\Proveedores\MercadoPago::class,
        'WhatsAppCloudAdapter' => \App\Modulos\Crm\Services\Proveedores\WhatsAppCloud::class,
        'MetaMessagingAdapter' => \App\Modulos\Crm\Services\Proveedores\MetaMensajes::class,
        'SunatFxAdapter' => \App\Modulos\Int\Services\Proveedores\SunatFx::class,
        'SmtpAdapter' => \App\Modulos\Int\Services\Proveedores\Smtp::class,
        'ElasticEmailAdapter' => \App\Modulos\Int\Services\Proveedores\ElasticEmail::class,
        'GoogleMapsAdapter' => \App\Modulos\Int\Services\Proveedores\GoogleMaps::class,
        'TwilioAdapter' => \App\Modulos\Tel\Services\Proveedores\Twilio::class,
        'TikTokMessagingAdapter' => \App\Modulos\Crm\Services\Proveedores\TikTokMensajes::class,
        'AdsApiAdapter' => \App\Modulos\Ads\Services\Proveedores\Anuncios::class,
        'FcmAdapter' => \App\Modulos\Int\Services\Proveedores\Fcm::class,
        'GranjaApiAdapter' => \App\Modulos\Int\Services\Proveedores\Granja::class,
        'GpsTrackerAdapter' => \App\Modulos\Int\Services\Proveedores\Gps::class,
        'DeliveryCompanyAdapter' => \App\Modulos\Int\Services\Proveedores\EmpresaDelivery::class,
        'SunatSireAdapter' => \App\Modulos\Int\Services\Proveedores\SunatSire::class,
    ];

    /** Cómo se llama en pantalla cada credencial. El nombre técnico (la clave) lo usan los adaptadores y nadie lo escribe. */
    public const NOMBRES_CREDENCIAL = [
        'access_token' => 'Clave de acceso (Access Token)', 'system_user_token' => 'Clave de acceso (Access Token)', 'verify_token' => 'Frase de verificación',
        'consumer_key' => 'Clave del cliente (Consumer Key)', 'consumer_secret' => 'Secreto del cliente (Consumer Secret)',
        'password' => 'Contraseña del correo', 'api_key' => 'Clave de API (API Key)', 'auth_token' => 'Clave de la cuenta (Auth Token)',
        'client_id' => 'ID del cliente (Client ID)', 'client_secret' => 'Secreto del cliente (Client Secret)', 'refresh_token' => 'Clave de renovación (Refresh Token)',
        'service_account' => 'Archivo de la cuenta de servicio (JSON)', 'clave_sol' => 'Clave SOL', 'webhook_secret' => 'Secreto del webhook',
    ];

    /** Credenciales que pide cada adaptador real (nombre técnico => de dónde se saca). La ficha marca cuáles faltan. */
    public const CREDENCIALES = [
        'WhatsAppCloudAdapter' => ['access_token' => 'En business.facebook.com › Usuarios del sistema › «Generar token». Es un texto largo que empieza con EAA.',
            'verify_token' => 'Una frase sin espacios que tú inventas. Es la misma que pegas en Meta al registrar el webhook.'],
        'MetaMessagingAdapter' => ['access_token' => 'En business.facebook.com › Usuarios del sistema › «Generar token», con acceso a tu página de Facebook e Instagram.',
            'verify_token' => 'Una frase sin espacios que tú inventas. Es la misma que pegas en Meta al registrar el webhook.'],
        'MercadoPagoAdapter' => ['access_token' => 'En mercadopago.com.pe › Tus integraciones › tu aplicación › Credenciales de producción. Empieza con APP_USR-.'],
        'WooCommerceRestAdapter' => ['consumer_key' => 'En WordPress › WooCommerce › Ajustes › Avanzado › API REST. Empieza con ck_.',
            'consumer_secret' => 'Sale junto con la anterior al crear la clave. Empieza con cs_.'],
        'SmtpAdapter' => ['password' => 'La clave del usuario de correo que te dio tu proveedor (Elastic Email, Brevo, tu hosting…).'],
        'ElasticEmailAdapter' => ['api_key' => 'En Elastic Email › Settings › Manage API Keys, con permiso «Send Http». Se ve una sola vez.'],
        'GoogleMapsAdapter' => ['api_key' => 'En console.cloud.google.com › APIs y servicios › Credenciales › Clave de API, con la Geocoding API activa.'],
        'TwilioAdapter' => ['auth_token' => 'En la página de inicio de console.twilio.com: pulsa «Show» junto a «Auth Token».'],
        'TikTokMessagingAdapter' => ['access_token' => 'En el portal de desarrolladores de TikTok › tu app, con permiso de mensajes directos.'],
        // Un mismo adaptador de anuncios, con lo que pide cada plataforma (adaptador:proveedor).
        'AdsApiAdapter:META_ADS' => ['access_token' => 'En business.facebook.com › Usuarios del sistema › «Generar token», con el permiso «ads_read».'],
        'AdsApiAdapter:GOOGLE_ADS' => ['client_id' => 'En console.cloud.google.com › APIs y servicios › Credenciales › ID de cliente de OAuth.',
            'client_secret' => 'En el mismo lugar que el anterior: sale junto con el ID del cliente.',
            'refresh_token' => 'Se genera entrando con la cuenta de Google que ve los anuncios. Si no sabes cómo, pídelo a tu agencia o a soporte.'],
        'AdsApiAdapter:TIKTOK_ADS' => ['access_token' => 'En TikTok API for Business › tu app, con permiso de reportes y tu cuenta publicitaria autorizada.'],
        'FcmAdapter' => ['service_account' => 'En Firebase › Configuración del proyecto › Cuentas de servicio › «Generar nueva clave privada». Abre el archivo y pega todo su texto.'],
        'SunatSireAdapter' => ['client_secret' => 'En SUNAT Operaciones en Línea › Credenciales de API SUNAT, en la aplicación creada para el SIRE.',
            'clave_sol' => 'La clave SOL del usuario secundario que usa el sistema, no la principal.'],
        'GranjaApiAdapter' => ['api_key' => 'Te la da quien maneja el sistema de la granja.'],
    ];

    /**
     * Configuración no secreta que se edita en la ficha del conector (INT-02), por adaptador:
     * clave => [etiqueta, tipo (text, host, int, email, url, select:a|b, version, version_google, sid_twilio, voz, id_cliente), ayuda].
     * Si el adaptador sirve a varios proveedores, la clave «adaptador:proveedor» manda sobre la del adaptador.
     */
    public const CAMPOS = [
        'WhatsAppCloudAdapter' => ['graph_version' => ['Versión de la Graph API', 'version', 'Por ejemplo v23.0. Vacío usa la del sistema.']],
        'MetaMessagingAdapter' => ['graph_version' => ['Versión de la Graph API', 'version', 'Por ejemplo v23.0. Vacío usa la del sistema.']],
        'SmtpAdapter' => [
            'host' => ['Servidor (host)', 'host', 'Por ejemplo smtp-relay.brevo.com o mail.tudominio.pe.'],
            'port' => ['Puerto', 'int', '465 (SSL) o 587 (STARTTLS).'],
            'scheme' => ['Cifrado', 'select:smtps|smtp', 'smtps para el puerto 465; smtp para 587 con STARTTLS.'],
            'username' => ['Usuario', 'text', 'Normalmente el mismo correo remitente.'],
            'from_address' => ['Correo remitente', 'email', 'Con el dominio verificado (SPF, DKIM y DMARC).'],
            'from_name' => ['Nombre del remitente', 'text', 'Lo que ve el cliente en su bandeja.'],
        ],
        'ElasticEmailAdapter' => [
            'from_address' => ['Correo remitente', 'email', 'Con el dominio de la marca verificado en Elastic Email (SPF, DKIM y DMARC).'],
            'from_name' => ['Nombre del remitente', 'text', 'Lo que ve el cliente en su bandeja, por ejemplo el nombre de la marca.'],
            'reply_to' => ['Responder a', 'email', 'Opcional: a dónde llegan las respuestas del cliente.'],
        ],
        'TwilioAdapter' => [
            'account_sid' => ['Account SID', 'sid_twilio', 'Empieza con AC; está en el inicio de la consola de Twilio.'],
            'voice' => ['Voz de los avisos', 'voz', 'Por ejemplo Polly.Mia-Neural (español). Vacío usa la del sistema.'],
        ],
        'TikTokMessagingAdapter' => ['api_version' => ['Versión de la API', 'version', 'Por ejemplo v1.3. Vacío usa la del sistema.']],
        'AdsApiAdapter:META_ADS' => ['graph_version' => ['Versión de la Graph API', 'version', 'Por ejemplo v23.0. Vacío usa la del sistema.']],
        'AdsApiAdapter:GOOGLE_ADS' => [
            'api_version' => ['Versión de la API de Google Ads', 'version_google', 'Por ejemplo v26. Vacío usa la del sistema.'],
            'login_customer_id' => ['ID de la cuenta administradora (MCC)', 'id_cliente', '10 dígitos. Solo si entras a las cuentas por una MCC.'],
        ],
        'AdsApiAdapter:TIKTOK_ADS' => ['api_version' => ['Versión de la API', 'version', 'Por ejemplo v1.3. Vacío usa la del sistema.']],
        // Datos públicos de la app web de Firebase (Configuración del proyecto › General y › Cloud Messaging).
        'FcmAdapter' => [
            'project_id' => ['ID del proyecto', 'proyecto', 'Por ejemplo gestioncarnica-push.'],
            'web_api_key' => ['API key web', 'clave_publica', 'Empieza con AIza; es pública (la usa el navegador).'],
            'messaging_sender_id' => ['Sender ID', 'digitos', 'Número del remitente de Cloud Messaging.'],
            'app_id' => ['App ID', 'clave_publica', 'Por ejemplo 1:1234567890:web:abc123.'],
            'vapid_key' => ['Clave VAPID (Web Push)', 'clave_publica', 'La clave pública del par de claves de Cloud Messaging.'],
        ],
        'GranjaApiAdapter' => ['base_url' => ['Dirección de la API de la granja', 'url', 'Por ejemplo https://granja.donguando.pe/api (debe estar en internet).']],
        'SunatSireAdapter' => [
            'client_id' => ['ID del cliente (client_id)', 'id_api', 'El ID de la aplicación creada en SUNAT Operaciones en Línea › Credenciales de API SUNAT.'],
            'ruc' => ['RUC de la empresa', 'ruc', 'El RUC de la empresa registrada en el sistema cuyas propuestas se descargan.'],
            'usuario_sol' => ['Usuario SOL', 'usuario_sol', 'Usuario secundario con acceso al SIRE (sin el RUC).'],
        ],
        'DeliveryCompanyAdapter' => ['ruc' => ['RUC de la empresa de delivery', 'digitos', 'Solo se aceptan avisos de las rutas de esta empresa. Vacío: de cualquier ruta de tercero.']],
    ];

    /** De esos campos, los que el conector necesita para funcionar (los demás tienen un valor por defecto o son opcionales). */
    public const OBLIGATORIOS = [
        'SmtpAdapter' => ['host', 'from_address'], 'ElasticEmailAdapter' => ['from_address'], 'TwilioAdapter' => ['account_sid'],
        'FcmAdapter' => ['project_id', 'web_api_key', 'messaging_sender_id', 'app_id', 'vapid_key'],
        'GranjaApiAdapter' => ['base_url'], 'SunatSireAdapter' => ['client_id', 'ruc', 'usuario_sol'],
    ];

    /** Campos editables del conector (por adaptador y, si aplica, por proveedor). */
    public static function campos(object $c): array
    {
        return self::CAMPOS[$c->adapter.':'.$c->provider] ?? self::CAMPOS[$c->adapter] ?? [];
    }

    /** Credenciales que pide el conector (por adaptador y, si aplica, por proveedor). */
    public static function credenciales(object $c): array
    {
        return self::CREDENCIALES[$c->adapter.':'.$c->provider] ?? self::CREDENCIALES[$c->adapter] ?? [];
    }

    /** Nombre en pantalla de una credencial; las que alguien nombró a mano se muestran tal cual. */
    public static function nombreCredencial(string $nombre): string
    {
        return self::NOMBRES_CREDENCIAL[$nombre] ?? $nombre;
    }

    /** Lo que la ficha muestra para dejar listo el conector: campos editables y credenciales (cargadas o no). */
    public static function requisitos(object $c, array $cargadas): array
    {
        $campos = collect(self::campos($c))->map(fn ($d, $k) => ['key' => $k, 'label' => $d[0], 'type' => $d[1], 'hint' => $d[2],
            'obligatorio' => in_array($k, self::OBLIGATORIOS[$c->adapter] ?? [], true)])->values()->all();
        $creds = collect(self::credenciales($c))->map(fn ($l, $k) => ['name' => $k, 'titulo' => self::nombreCredencial($k), 'label' => $l,
            'cargada' => in_array($k, $cargadas, true) || ($k === 'access_token' && in_array('system_user_token', $cargadas, true))])->values()->all();

        return ['instalado' => isset(self::INSTALADOS[$c->adapter]), 'campos' => $campos, 'credenciales' => $creds];
    }

    /** Valida y normaliza la configuración editable del adaptador. Devuelve [clave => valor] (null = quitar). */
    public static function validarConfig(object $c, array $valores): array
    {
        $campos = self::campos($c);
        $limpio = [];
        foreach ($valores as $k => $v) {
            if (! isset($campos[$k])) {
                RuleError::fail('RN-INT-02', "«{$k}» no es parte de la configuración de este proveedor.");
            }
            $v = is_string($v) ? trim($v) : $v;
            if ($v === null || $v === '') {
                $limpio[$k] = null;

                continue;
            }
            [$etiqueta, $tipo] = $campos[$k];
            $ok = match (true) {
                $tipo === 'host' => is_string($v) && preg_match('/^[A-Za-z0-9.-]{3,253}$/', $v),
                $tipo === 'int' => filter_var($v, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1, 'max_range' => 65535]]) !== false,
                $tipo === 'email' => is_string($v) && filter_var($v, FILTER_VALIDATE_EMAIL),
                $tipo === 'url' => is_string($v) && str_starts_with($v, 'https://') && filter_var($v, FILTER_VALIDATE_URL),
                $tipo === 'version' => is_string($v) && preg_match('/^v\d{1,2}\.\d$/', $v),
                $tipo === 'version_google' => is_string($v) && preg_match('/^v\d{2}$/', $v),
                $tipo === 'sid_twilio' => is_string($v) && preg_match('/^AC[0-9a-f]{32}$/', $v),
                $tipo === 'voz' => is_string($v) && preg_match('/^[A-Za-z0-9.\-]{3,60}$/', $v),
                $tipo === 'proyecto' => is_string($v) && preg_match('/^[a-z][a-z0-9-]{4,39}$/', $v),
                $tipo === 'clave_publica' => is_string($v) && preg_match('/^[A-Za-z0-9_:\-]{10,120}$/', $v),
                $tipo === 'ruc' => is_string($v) && preg_match('/^(10|15|16|17|20)\d{9}$/', $v),
                $tipo === 'id_api' => is_string($v) && preg_match('/^[A-Za-z0-9-]{8,64}$/', $v),
                $tipo === 'usuario_sol' => is_string($v) && preg_match('/^[A-Za-z0-9]{3,12}$/', $v),
                $tipo === 'digitos' => is_string($v) && preg_match('/^\d{5,20}$/', $v),
                $tipo === 'id_cliente' => is_string($v) && preg_match('/^\d{3}-?\d{3}-?\d{4}$/', $v),
                str_starts_with($tipo, 'select:') => in_array($v, explode('|', substr($tipo, 7)), true),
                default => is_string($v) && mb_strlen($v) <= 120 && ! preg_match('/[\x00-\x1F<>]/', $v),
            };
            if (! $ok) {
                RuleError::fail('RN-INT-02', "Revisa «{$etiqueta}».");
            }
            $limpio[$k] = match ($tipo) {
                'int' => (int) $v,
                'id_cliente' => str_replace('-', '', $v),
                'usuario_sol' => strtoupper($v),
                default => $v,
            };
        }

        return $limpio;
    }

    public static function nombreTipo(string $tipo): string
    {
        return self::TIPOS[$tipo][0] ?? $tipo;
    }

    /** ¿El adaptador real ya está instalado en el sistema? */
    public static function instalado(string $adaptador): bool
    {
        return isset(self::INSTALADOS[$adaptador]);
    }

    public static function nombreAdaptador(object $c): string
    {
        return $c->adapter === 'FAKE' ? 'Falso de prueba (sin internet)' : (self::REALES[$c->adapter] ?? $c->adapter);
    }

    /**
     * Envía un mensaje saliente por el adaptador del conector, con su clave de idempotencia (RN-INT-11: el proveedor
     * que la admite no duplica el efecto en un reintento).
     *
     * @return array{ok: bool, ref: ?string, error: ?string, del_proveedor: bool} del_proveedor = la falla es del proveedor (cuenta para RN-INT-19)
     */
    /**
     * ¿El conector puede enviar de verdad? Falso o de prueba, o con su adaptador instalado y sus credenciales cargadas
     * (el adaptador que tiene listo() dice si le falta algo; así un conector sin token no llena la cola muerta).
     */
    public static function puedeEnviar(object $c): bool
    {
        if ($c->environment === 'SANDBOX' || $c->adapter === 'FAKE') {
            return true;
        }
        $clase = self::INSTALADOS[$c->adapter] ?? null;

        return $clase && method_exists($clase, 'enviar') && (! method_exists($clase, 'listo') || $clase::listo($c));
    }

    public static function enviar(object $c, object $m): array
    {
        if ($c->environment === 'SANDBOX' || $c->adapter === 'FAKE') {
            if ($c->simulate_down) {
                return ['ok' => false, 'ref' => null, 'error' => 'HTTP 503 Service Unavailable: el proveedor no respondió', 'del_proveedor' => true];
            }

            return ['ok' => true, 'ref' => 'FAKE-'.substr(hash('sha256', $m->idempotency_key), 0, 16), 'error' => null, 'del_proveedor' => false];
        }
        $clase = self::INSTALADOS[$c->adapter] ?? null;
        if (! $clase || ! method_exists($clase, 'enviar')) {
            return ['ok' => false, 'ref' => null, 'del_proveedor' => false,
                'error' => 'El adaptador de '.self::nombreAdaptador($c).' todavía no está instalado: el mensaje no puede salir.'];
        }
        $r = (new $clase)->enviar($c, $m);

        return ['ok' => (bool) $r['ok'], 'ref' => $r['ref'] ?? null, 'error' => $r['ok'] ? null : mb_substr((string) ($r['error'] ?? 'Error del proveedor'), 0, 255), 'del_proveedor' => ! $r['ok']];
    }

    /**
     * Prueba la conexión con el adaptador del conector.
     *
     * @return array{ok: ?bool, mensaje: string, latencia: ?int, error: ?string} ok = null cuando no hay con qué probar
     */
    public static function probar(object $c): array
    {
        $inicio = hrtime(true);
        if ($c->environment === 'SANDBOX' || $c->adapter === 'FAKE') {
            // El falso responde al instante; «simular caída» lo hace fallar como si el proveedor no respondiera.
            if ($c->simulate_down) {
                return ['ok' => false, 'mensaje' => 'El proveedor no respondió (HTTP 503).', 'latencia' => null, 'error' => 'HTTP 503 Service Unavailable: el proveedor no respondió'];
            }
            $ms = max(1, (int) round((hrtime(true) - $inicio) / 1e6));

            return ['ok' => true, 'mensaje' => "Conexión correcta con el adaptador falso de prueba en {$ms} ms.", 'latencia' => $ms, 'error' => null];
        }
        $clase = self::INSTALADOS[$c->adapter] ?? null;
        if (! $clase) {
            return ['ok' => null, 'latencia' => null, 'error' => null,
                'mensaje' => 'El adaptador de '.self::nombreAdaptador($c).' todavía no está instalado en el sistema: se conectará cuando el módulo que lo usa lo incorpore. No se cuenta como falla.'];
        }
        $r = (new $clase)->probar($c);
        $ms = max(1, (int) round((hrtime(true) - $inicio) / 1e6));

        return ['ok' => (bool) $r['ok'], 'latencia' => $ms, 'error' => $r['ok'] ? null : mb_substr((string) ($r['error'] ?? 'Error del proveedor'), 0, 255),
            'mensaje' => $r['ok'] ? 'Conexión correcta con '.self::nombreAdaptador($c)." en {$ms} ms." : 'No se pudo conectar: '.($r['error'] ?? 'error del proveedor').'.'];
    }
}
