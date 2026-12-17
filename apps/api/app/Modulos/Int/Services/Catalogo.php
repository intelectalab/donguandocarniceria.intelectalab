<?php

namespace App\Modulos\Int\Services;

/**
 * Catálogo de proveedores con los que se crea un conector nuevo (desde la consola, para una empresa):
 * tipo, adaptador real, módulo dueño, prefijo del código, si va por marca o por local y los pasos para dejarlo funcionando.
 *
 * Los pasos se muestran en el formulario «Nuevo conector» de la consola y en la tarjeta «Para conectar» de la ficha
 * del conector (INT-02), para que quien lo configure en la empresa sepa qué hacer.
 */
final class Catalogo
{
    /**
     * Proveedor => [nombre, tipo, adaptador, módulo dueño, prefijo del código, alcance (EMPRESA, MARCA o LOCAL)].
     * El alcance es una sugerencia para el formulario: marca y local siempre son opcionales.
     *
     * No están: WooCommerce (su conector lo crea Tienda web al conectar la tienda, con su webhook y sus claves) ni los
     * proveedores cuya conexión real todavía no se construyó (OSE o PSE, balanzas por puerto serie, Ayni HR).
     */
    public const PROVEEDORES = [
        'WHATSAPP_CLOUD' => ['WhatsApp (API oficial de Meta)', 'MESSAGING', 'WhatsAppCloudAdapter', 'CRM', 'WA', 'MARCA'],
        'META_MESSAGING' => ['Messenger e Instagram', 'MESSAGING', 'MetaMessagingAdapter', 'CRM', 'META-MSG', 'MARCA'],
        'TIKTOK' => ['TikTok (mensajes directos)', 'MESSAGING', 'TikTokMessagingAdapter', 'CRM', 'TT-MSG', 'MARCA'],
        'MERCADOPAGO' => ['Mercado Pago', 'PAYMENTS', 'MercadoPagoAdapter', 'WEB', 'MP', 'MARCA'],
        'GOOGLE_ADS' => ['Google Ads', 'ADS', 'AdsApiAdapter', 'ADS', 'GADS', 'EMPRESA'],
        'META_ADS' => ['Meta Ads (Facebook e Instagram)', 'ADS', 'AdsApiAdapter', 'ADS', 'META-ADS', 'EMPRESA'],
        'TIKTOK_ADS' => ['TikTok Ads', 'ADS', 'AdsApiAdapter', 'ADS', 'TT-ADS', 'EMPRESA'],
        'SUNAT_SIRE' => ['SIRE de SUNAT', 'TAX', 'SunatSireAdapter', 'CNT', 'SUNAT-SIRE', 'EMPRESA'],
        'SUNAT_FX' => ['Tipo de cambio de SUNAT', 'FX', 'SunatFxAdapter', 'MAE', 'FX-SUNAT', 'EMPRESA'],
        'SMTP' => ['Correo (SMTP)', 'EMAIL', 'SmtpAdapter', 'INT', 'SMTP', 'EMPRESA'],
        'FCM' => ['Notificaciones push (Firebase)', 'PUSH', 'FcmAdapter', 'INT', 'FCM', 'EMPRESA'],
        'GOOGLE_MAPS' => ['Mapas y direcciones (Google Maps)', 'MAPS', 'GoogleMapsAdapter', 'DEL', 'MAPS', 'EMPRESA'],
        'GPS_TRACKER' => ['GPS de la flota', 'GPS', 'GpsTrackerAdapter', 'DEL', 'GPS', 'EMPRESA'],
        'DELIVERY_COMPANY' => ['Empresa de delivery', 'DELIVERY', 'DeliveryCompanyAdapter', 'DEL', 'DLV', 'EMPRESA'],
        'GRANJA_API' => ['Granja (lotes y despachos)', 'FARM', 'GranjaApiAdapter', 'GRJ', 'GRJ-API', 'EMPRESA'],
        'TWILIO' => ['Telefonía (Twilio)', 'TELEPHONY', 'TwilioAdapter', 'TEL', 'TEL-TWILIO', 'EMPRESA'],
    ];

    /** Pasos para dejar funcionando cada proveedor (los que dependen del proveedor y los del sistema). */
    public const PASOS = [
        'WHATSAPP_CLOUD' => [
            'En Meta Business (business.facebook.com) crea un usuario del sistema con acceso a tu app y a tu cuenta de WhatsApp, y genera un token permanente. Copia también la clave secreta de la app (App Secret).',
            'En Integraciones › Credenciales, carga «access_token» (el token) y «verify_token» (una frase que inventas tú; la usarás en Meta).',
            'En la ficha del conector, tarjeta «Webhooks de entrada», copia la dirección del webhook. En Integraciones › Webhooks de entrada, pulsa «Cargar secreto» en ese webhook y pega el App Secret.',
            'En Meta › tu app › WhatsApp › Configuración, pega la dirección del webhook y la frase de «verify_token». Suscribe los campos messages, message_template_status_update y phone_number_quality_update.',
            'En CRM › Números y cuentas, crea el número con modo API oficial, elige este conector y escribe el ID del número y el ID de la cuenta de WhatsApp Business (WABA). Cada conector atiende un solo número.',
            'Vuelve a la ficha del conector: «Probar conexión» y luego «Activar».',
        ],
        'META_MESSAGING' => [
            'En Meta Business genera el token de la página de Facebook con los permisos de mensajes de la página y de Instagram aprobados. Copia también la clave secreta de la app (App Secret).',
            'En Integraciones › Credenciales, carga «access_token» (el token de la página) y «verify_token» (una frase que inventas tú).',
            'En la ficha del conector, tarjeta «Webhooks de entrada», copia la dirección del webhook. En Integraciones › Webhooks de entrada, pulsa «Cargar secreto» en ese webhook y pega el App Secret.',
            'En Meta › tu app › Webhooks, pega la dirección del webhook y la frase de «verify_token», y suscribe los mensajes de la página y de Instagram.',
            'En CRM › Números y cuentas, crea la cuenta de Messenger o de Instagram con modo API de mensajes directos, elige este conector y escribe el ID de la página o de la cuenta de Instagram.',
            'Vuelve a la ficha del conector: «Probar conexión» y luego «Activar».',
        ],
        'TIKTOK' => [
            'En TikTok for Business crea la app con permiso de mensajes directos y genera su Access Token. Copia también su App secret.',
            'En Integraciones › Credenciales, carga «access_token».',
            'En la ficha del conector, tarjeta «Webhooks de entrada», copia la dirección del webhook. En Integraciones › Webhooks de entrada, pulsa «Cargar secreto» en ese webhook y pega el App secret de TikTok.',
            'En la app de TikTok, registra la dirección del webhook para los mensajes directos.',
            'En CRM › Números y cuentas, crea la cuenta de TikTok, elige este conector y escribe el ID de la cuenta.',
            'Vuelve a la ficha del conector: «Probar conexión» y luego «Activar».',
        ],
        'MERCADOPAGO' => [
            'En Mercado Pago › Tus integraciones, abre tu aplicación y copia el Access Token de producción.',
            'En Integraciones › Credenciales, carga «access_token».',
            'En la ficha del conector, tarjeta «Webhooks de entrada», copia la dirección del webhook. En Integraciones › Webhooks de entrada, pulsa «Cargar secreto» en ese webhook y pega la clave secreta de webhooks que te da Mercado Pago.',
            'En Mercado Pago › Tus integraciones › Webhooks, pega la dirección del webhook y activa los eventos de Pagos.',
            'En Tienda web y Mercado Pago › Tiendas, abre la tienda, elige este conector para los pagos y guarda. En Cajas, cobros y conciliación › Cuentas debe haber una cuenta de pasarela activa para que los cobros se registren.',
            'Vuelve a la ficha del conector: «Probar conexión» y luego «Activar».',
        ],
        'GOOGLE_ADS' => [
            'En Google Ads › Herramientas › Centro de API, copia el developer token. En Google Cloud crea un cliente OAuth y copia su client ID y client secret; con la cuenta que ve los anuncios, genera el refresh token.',
            'En Integraciones › Credenciales, carga «developer_token», «client_id», «client_secret» y «refresh_token».',
            'En la ficha del conector, «Editar»: si entras a las cuentas por una cuenta administradora (MCC), escribe su ID de 10 dígitos.',
            'En Publicidad › Cuentas publicitarias, registra la cuenta de Google Ads y enlázala a este conector.',
            '«Probar conexión» y luego «Activar».',
        ],
        'META_ADS' => [
            'En Meta Business crea un usuario del sistema con acceso a tus cuentas publicitarias y genera su token con el permiso ads_read.',
            'En Integraciones › Credenciales, carga «access_token».',
            'En Publicidad › Cuentas publicitarias, registra cada cuenta de Meta Ads y enlázala a este conector.',
            '«Probar conexión» y luego «Activar».',
        ],
        'TIKTOK_ADS' => [
            'En TikTok API for Business crea la app con permiso de reportes y genera su Access Token.',
            'En Integraciones › Credenciales, carga «access_token».',
            'En Publicidad › Cuentas publicitarias, registra la cuenta de TikTok Ads y enlázala a este conector.',
            '«Probar conexión» y luego «Activar».',
        ],
        'SUNAT_SIRE' => [
            'En SUNAT Operaciones en Línea › Credenciales de API SUNAT, crea una aplicación con acceso a «MIGE RCE y RVIE - SIRE» y copia su client_id y client_secret. Crea también un usuario SOL secundario con acceso al SIRE.',
            'En la ficha del conector, «Editar»: escribe el client_id, el RUC de la empresa y el usuario SOL (sin el RUC).',
            'En Integraciones › Credenciales, carga «client_secret» y «clave_sol» (la clave SOL de ese usuario secundario).',
            '«Activar» con un motivo y «Probar conexión».',
            'Las propuestas se traen desde Integraciones › Corridas programadas y se revisan en Contabilidad › Propuesta SIRE de compras y SIRE de ventas.',
        ],
        'SUNAT_FX' => [
            'No necesita claves de la empresa: el tipo de cambio lo trae la plataforma con su propia clave del servidor.',
            '«Probar conexión» y luego «Activar».',
            'La carga es automática de lunes a viernes a las 9:00. Si no llega, se puede registrar a mano en Maestros comunes › Tipo de cambio.',
        ],
        'SMTP' => [
            'Pide a tu proveedor de correo (Elastic Email, Brevo, tu hosting…) el servidor SMTP, el puerto, el usuario y la clave. El dominio del remitente debe estar verificado (SPF, DKIM y DMARC).',
            'En la ficha del conector, «Editar»: servidor, puerto (465 o 587), cifrado (smtps para 465, smtp para 587), usuario, correo remitente y nombre del remitente.',
            'En Integraciones › Credenciales, carga «password» con la clave SMTP.',
            '«Probar conexión» y luego «Activar». Mientras no esté activo, los correos de la empresa salen por el correo de la plataforma.',
        ],
        'FCM' => [
            'En Firebase crea el proyecto y su app web. En Configuración del proyecto › Cloud Messaging, genera el par de claves Web Push (VAPID).',
            'En Configuración del proyecto › Cuentas de servicio, descarga el JSON de una cuenta con el rol «Firebase Cloud Messaging API Admin».',
            'En Integraciones › Credenciales, carga «service_account» pegando el JSON completo.',
            'En la ficha del conector, «Editar»: ID del proyecto, API key web, Sender ID, App ID y clave VAPID.',
            '«Probar conexión» y luego «Activar». Cada persona activa los avisos en su dispositivo desde Mi cuenta.',
        ],
        'GOOGLE_MAPS' => [
            'Es opcional: si la plataforma ya tiene su clave de Google Maps, las direcciones funcionan sin este conector.',
            'Para usar la cuenta de la empresa: en Google Cloud activa la Geocoding API y crea una clave de API.',
            'En Integraciones › Credenciales, carga «api_key».',
            '«Probar conexión» y luego «Activar».',
        ],
        'GPS_TRACKER' => [
            'En la ficha del conector, tarjeta «Webhooks de entrada», copia la dirección del webhook. En Integraciones › Webhooks de entrada, pulsa «Cargar secreto» en ese webhook y pega un secreto de al menos 8 caracteres que inventas tú.',
            'En la plataforma del GPS (por ejemplo Traccar, con reenvío de posiciones), configura el envío a esa dirección firmando el cuerpo con HMAC-SHA256 y ese secreto en la cabecera x-signature.',
            'En el GPS, el nombre de cada dispositivo debe ser la placa del vehículo tal como está registrada en el sistema.',
            '«Probar conexión» (revisa que el webhook esté activo y con secreto) y luego «Activar». Solo se guardan posiciones de vehículos con una ruta en curso.',
        ],
        'DELIVERY_COMPANY' => [
            'En la ficha del conector, tarjeta «Webhooks de entrada», copia la dirección del webhook. En Integraciones › Webhooks de entrada, pulsa «Cargar secreto» en ese webhook y pega un secreto de al menos 8 caracteres y compártelo con la empresa de delivery.',
            'La empresa de delivery envía los estados de cada envío a esa dirección, firmados con HMAC-SHA256 en la cabecera x-signature.',
            'Opcional: en la ficha del conector, «Editar», escribe el RUC de la empresa de delivery para aceptar solo los avisos de sus rutas.',
            '«Probar conexión» y luego «Activar».',
        ],
        'GRANJA_API' => [
            'En la ficha del conector, «Editar»: escribe la dirección de la API de la granja (debe empezar con https y estar en internet).',
            'En Integraciones › Credenciales, carga «api_key» con la clave de la API de la granja.',
            'En la ficha del conector, tarjeta «Webhooks de entrada», copia la dirección del webhook. En Integraciones › Webhooks de entrada, pulsa «Cargar secreto» en ese webhook y pega el secreto que la granja usa para firmar sus envíos.',
            'En Integración con la granja › Vínculo con la granja debe haber un vínculo vigente.',
            '«Probar conexión» y luego «Activar».',
        ],
        'TWILIO' => [
            'En la consola de Twilio copia el Account SID (empieza con AC) y el Auth Token.',
            'En la ficha del conector, «Editar»: escribe el Account SID y, si quieres, la voz de los avisos.',
            'En Integraciones › Credenciales, carga «auth_token». Con él también se revisa la firma de los avisos de Twilio.',
            'En la ficha del conector, tarjeta «Webhooks de entrada», copia la dirección. En Twilio, en cada número, pon «A call comes in» como Webhook POST a esa dirección terminada en /twilio/voz.',
            'En Telefonía › Ajustes › Proveedor y grabación, elige Twilio y este conector. Cada vendedora debe tener su celular en su ficha de empleado.',
            '«Probar conexión» y luego «Activar».',
        ],
    ];

    /** Proveedores que reciben avisos: al crear el conector se crea su webhook de entrada (nombre, esquema de firma). */
    public const WEBHOOK = [
        'WHATSAPP_CLOUD' => ['WhatsApp · mensajes y estados', 'HMAC-SHA256 (X-Hub-Signature-256)'],
        'META_MESSAGING' => ['Messenger e Instagram · mensajes', 'HMAC-SHA256 (X-Hub-Signature-256)'],
        'TIKTOK' => ['TikTok · mensajes directos', 'HMAC-SHA256 (TikTok-Signature)'],
        'MERCADOPAGO' => ['Mercado Pago · pagos', 'HMAC-SHA256 del cuerpo (x-signature)'],
        'GPS_TRACKER' => ['GPS · posiciones y alertas', 'HMAC-SHA256 (x-signature)'],
        'DELIVERY_COMPANY' => ['Empresa de delivery · estados del envío', 'HMAC-SHA256 (x-signature)'],
        'GRANJA_API' => ['Granja · despachos y facturas', 'HMAC-SHA256 (x-signature)'],
        'TWILIO' => ['Telefonía · llamadas y grabaciones', 'HMAC-SHA1 (X-Twilio-Signature)'],
    ];

    public static function existe(string $proveedor): bool
    {
        return isset(self::PROVEEDORES[$proveedor]);
    }

    /** Pasos del proveedor del conector (vacío si no hay). */
    public static function pasos(string $proveedor): array
    {
        return self::PASOS[$proveedor] ?? [];
    }

    /** Para el formulario: cada proveedor con su tipo, módulo, alcance sugerido, si su adaptador real ya está instalado y sus pasos. */
    public static function opciones(): array
    {
        return collect(self::PROVEEDORES)->map(fn ($p, $code) => [
            'code' => $code, 'name' => $p[0], 'kind' => $p[1], 'kind_name' => Adaptadores::nombreTipo($p[1]), 'owner_module' => $p[3], 'scope' => $p[5],
            'instalado' => Adaptadores::instalado($p[2]), 'pasos' => self::pasos($code),
        ])->values()->all();
    }
}
