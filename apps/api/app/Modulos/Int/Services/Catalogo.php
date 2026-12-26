<?php

namespace App\Modulos\Int\Services;

/**
 * Catálogo de proveedores con los que la empresa crea un conector nuevo (INT-01 «Nuevo conector»):
 * tipo, adaptador real, módulo dueño, prefijo del código, si va por marca o por local y los pasos para dejarlo funcionando.
 *
 * Los pasos se muestran en el formulario «Nuevo conector» y en la tarjeta «Cómo dejarlo funcionando» de la ficha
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
        'ELASTIC_EMAIL' => ['Correo de campañas (Elastic Email)', 'EMAIL', 'ElasticEmailAdapter', 'CMP', 'EMAIL-CMP', 'MARCA'],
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
            'En business.facebook.com entra a Configuración del negocio › Usuarios del sistema. Crea uno (es un «usuario robot» que usa el sistema), dale acceso a tu app y a tu cuenta de WhatsApp, y pulsa «Generar token». Copia ese texto largo: es la llave de acceso y no vence.',
            'En developers.facebook.com › tu app › Configuración › Básica, copia la «Clave secreta de la app» (App Secret).',
            'En developers.facebook.com › tu app › WhatsApp › Configuración de la API, copia el «Identificador del número de teléfono» y el «Identificador de la cuenta de WhatsApp Business».',
            'Aquí en el sistema, en Bandeja omnicanal › Números y cuentas, pulsa «Conectar WhatsApp» (también está en la ficha de este conector). Escribe el número y pega ahí esos cuatro datos. Con «Probar y guardar» se comprueba con Meta, se guardan cifrados y el conector queda activo. Cada conector atiende un solo número.',
            'En esa misma pantalla aparecen la dirección y la frase de verificación. Vuelve a developers.facebook.com › tu app › WhatsApp › Configuración › Webhook, pega las dos, pulsa «Verificar y guardar» y marca «messages», «message_template_status_update» y «phone_number_quality_update».',
        ],
        'META_MESSAGING' => [
            'En business.facebook.com › Usuarios del sistema, genera un token con acceso a tu página de Facebook y a tu cuenta de Instagram (debe tener aprobados los permisos de mensajes). Copia también la «Clave secreta de la app» en developers.facebook.com › tu app › Configuración › Básica.',
            'Aquí en el sistema, en Integraciones › Credenciales, pulsa «Cargar credencial», elige este conector y pega la «Clave de acceso» (el token) y la «Frase de verificación» (una que inventes y anotes).',
            'En la ficha de este conector, tarjeta «Webhooks de entrada», copia la dirección. En Integraciones › Webhooks de entrada, pulsa «Cargar secreto» en esa fila y pega la clave secreta de la app.',
            'En developers.facebook.com › tu app › Webhooks, pega la dirección y tu frase, y suscribe los mensajes de la página («messages») y de Instagram.',
            'En CRM › Números y cuentas, agrega la cuenta de Messenger o de Instagram en modo «API de mensajes directos», elige este conector y escribe el identificador de la página o de la cuenta de Instagram.',
            'Vuelve a esta ficha: «Probar conexión» y luego «Activar».',
        ],
        'TIKTOK' => [
            'En el portal de desarrolladores de TikTok, abre tu app (con el permiso de mensajes directos aprobado) y copia su «Access Token» y su «App secret».',
            'Aquí en el sistema, en Integraciones › Credenciales, pulsa «Cargar credencial», elige este conector y pega el token en «Clave de acceso».',
            'En la ficha de este conector, tarjeta «Webhooks de entrada», copia la dirección. En Integraciones › Webhooks de entrada, pulsa «Cargar secreto» en esa fila y pega el App secret.',
            'En la app de TikTok, registra esa dirección para recibir los mensajes directos.',
            'En CRM › Números y cuentas, agrega la cuenta de TikTok, elige este conector y escribe el identificador de la cuenta.',
            'Vuelve a esta ficha: «Probar conexión» y luego «Activar».',
        ],
        'MERCADOPAGO' => [
            'En mercadopago.com.pe › Tus integraciones, abre tu aplicación › Credenciales de producción y copia el «Access Token» (empieza con APP_USR-).',
            'Aquí en el sistema, en Integraciones › Credenciales, pulsa «Cargar credencial», elige este conector y pégalo en «Clave de acceso».',
            'En la ficha de este conector, tarjeta «Webhooks de entrada», copia la dirección.',
            'En Mercado Pago › tu aplicación › Webhooks (modo productivo), pega la dirección, marca el evento «Pagos» y guarda. Mercado Pago te muestra una «clave secreta»: cópiala.',
            'Aquí, en Integraciones › Webhooks de entrada, pulsa «Cargar secreto» en esa fila y pega esa clave secreta.',
            'En Tienda web y Mercado Pago › Tiendas, abre la tienda, elige este conector para los pagos y guarda. En Cajas, cobros y conciliación › Cuentas debe haber una cuenta de pasarela activa.',
            'Vuelve a esta ficha: «Probar conexión» y luego «Activar».',
        ],
        'GOOGLE_ADS' => [
            'Quien maneje tu Google Cloud saca 3 datos del proyecto que tiene aprobada la Google Ads API: el «client ID» y el «client secret» (en console.cloud.google.com › APIs y servicios › Credenciales › Crear credenciales › ID de cliente de OAuth) y el «refresh token» (se genera entrando con la cuenta de Google que ve los anuncios). Si no sabes hacerlo, pídeselo a tu agencia o a soporte.',
            'Aquí en el sistema, en Integraciones › Credenciales, pulsa «Cargar credencial», elige este conector y pega los tres: «ID del cliente», «Secreto del cliente» y «Clave de renovación».',
            'Solo si entras a tus cuentas por una cuenta administradora: en la ficha del conector pulsa «Editar» y escribe su número de 10 dígitos (sin guiones).',
            'En Publicidad › Cuentas publicitarias, agrega tu cuenta de Google Ads y enlázala a este conector.',
            '«Probar conexión» y luego «Activar». Si sale «solo tiene acceso de prueba», falta pedir el nivel Explorer (mira «Antes de empezar»).',
        ],
        'META_ADS' => [
            'En business.facebook.com › Usuarios del sistema, da al usuario acceso a tus cuentas publicitarias y genera un token marcando el permiso «ads_read» (solo lectura). Copia el token.',
            'Aquí en el sistema, en Integraciones › Credenciales, pulsa «Cargar credencial», elige este conector y pégalo en «Clave de acceso».',
            'En Publicidad › Cuentas publicitarias, agrega cada cuenta de Meta Ads y enlázala a este conector.',
            '«Probar conexión» y luego «Activar».',
        ],
        'TIKTOK_ADS' => [
            'En TikTok API for Business, abre tu app (con permiso de reportes aprobado), autoriza tu cuenta publicitaria y copia el «Access Token».',
            'Aquí en el sistema, en Integraciones › Credenciales, pulsa «Cargar credencial», elige este conector y pégalo en «Clave de acceso».',
            'En Publicidad › Cuentas publicitarias, agrega la cuenta de TikTok Ads y enlázala a este conector.',
            '«Probar conexión» y luego «Activar».',
        ],
        'SUNAT_SIRE' => [
            'Ten a mano el «client_id» y el «client_secret» de la aplicación de API, y el usuario y la clave SOL del usuario secundario (los creaste en «Antes de empezar»).',
            'En la ficha de este conector pulsa «Editar» y escribe: el client_id, el RUC de la empresa y el usuario SOL secundario (solo el usuario, sin el RUC delante).',
            'En Integraciones › Credenciales, pulsa «Cargar credencial», elige este conector y pega el «Secreto del cliente» (el client_secret) y la «Clave SOL» (la de ese usuario secundario, no la principal).',
            'Pulsa «Activar» (te pedirá un motivo) y luego «Probar conexión».',
            'Las propuestas de SUNAT se traen en Integraciones › Corridas programadas y se revisan en Contabilidad › Propuesta SIRE de compras y SIRE de ventas.',
        ],
        'SUNAT_FX' => [
            'No necesitas sacar ninguna clave: el tipo de cambio lo trae la plataforma.',
            '«Probar conexión» y luego «Activar».',
            'Se carga solo de lunes a viernes a las 9:00. Si un día no llega, regístralo a mano en Maestros comunes › Tipo de cambio.',
        ],
        'SMTP' => [
            'Pide a tu proveedor de correo (Elastic Email, Brevo, tu hosting…) estos datos: servidor (por ejemplo smtp.elasticemail.com), puerto, usuario y clave.',
            'En la ficha de este conector pulsa «Editar» y llena: servidor, puerto, cifrado (si el puerto es 465 elige «smtps»; si es 587 o 2525, «smtp»), usuario, el correo que verán tus clientes como remitente y el nombre que aparecerá.',
            'En Integraciones › Credenciales, pulsa «Cargar credencial», elige este conector y pega la «Contraseña del correo».',
            '«Probar conexión» y luego «Activar». Mientras no esté activo, los correos de la empresa salen por el correo de la plataforma.',
        ],
        'ELASTIC_EMAIL' => [
            'En Elastic Email entra a Settings › Manage API Keys y crea una clave con permiso «Send Http». Copia la clave (se ve una sola vez).',
            'Aquí en el sistema, en Integraciones › Credenciales, pulsa «Cargar credencial», elige este conector y pégala en «Clave de API».',
            'En la ficha de este conector pulsa «Editar» y escribe el correo remitente (con el dominio de la marca ya verificado en Elastic Email) y el nombre que verá el cliente.',
            'En la ficha, copia la dirección del webhook. En Elastic Email entra a Settings › Notifications, crea un «Webhook» con esa dirección, elige enviar por POST en JSON y con firma, y marca: Sent, Opened, Clicked, Unsubscribed, Complaints y Bounce/Error. Copia la clave de firma que te muestra (empieza con whsec_, se ve una sola vez).',
            'En Integraciones › Webhooks, en el webhook de este conector, pulsa «Cargar secreto» y pega esa clave de firma.',
            '«Probar conexión» y luego «Activar». Desde ahí las campañas por correo de esa marca salen por este conector.',
        ],
        'FCM' => [
            'En console.firebase.google.com › tu proyecto › Configuración del proyecto › Cloud Messaging, en «Certificados push web», genera el par de claves y copia la clave (VAPID).',
            'En Configuración del proyecto › General › Tus apps, copia de tu app web: ID del proyecto, «apiKey», «messagingSenderId» y «appId».',
            'En Configuración del proyecto › Cuentas de servicio, pulsa «Generar nueva clave privada»: se descarga un archivo. Ábrelo con el Bloc de notas y copia todo su contenido.',
            'Aquí en el sistema, en Integraciones › Credenciales, pulsa «Cargar credencial», elige este conector y pega todo el texto en «Archivo de la cuenta de servicio». Después borra el archivo de tu computadora.',
            'En la ficha de este conector, «Editar»: pega el ID del proyecto, la apiKey, el Sender ID, el App ID y la clave VAPID.',
            '«Probar conexión» y luego «Activar». Cada persona activa los avisos en su celular o computadora desde Mi cuenta.',
        ],
        'GOOGLE_MAPS' => [
            'Es opcional: si la plataforma ya tiene su clave de Google Maps, las direcciones funcionan sin este conector. Créalo solo si quieres usar la cuenta de Google de tu empresa.',
            'En console.cloud.google.com › APIs y servicios › Credenciales, pulsa «Crear credenciales › Clave de API» y copia la clave.',
            'Aquí en el sistema, en Integraciones › Credenciales, pulsa «Cargar credencial», elige este conector y pégala en «Clave de API».',
            '«Probar conexión» y luego «Activar».',
        ],
        'GPS_TRACKER' => [
            'Inventa una contraseña de al menos 8 caracteres: será la «firma» que comparten el GPS y el sistema.',
            'En la ficha de este conector, tarjeta «Webhooks de entrada», copia la dirección. En Integraciones › Webhooks de entrada, pulsa «Cargar secreto» en esa fila y pega la contraseña que inventaste.',
            'Pasa la dirección y la contraseña al proveedor del GPS (o a quien maneja la plataforma, por ejemplo Traccar) y pídele: «envíen las posiciones a esta dirección, firmadas con HMAC-SHA256 en la cabecera x-signature». Ellos sabrán qué hacer.',
            'En el GPS, el nombre de cada aparato debe ser la placa del vehículo, igual que en el sistema.',
            '«Probar conexión» y luego «Activar». Solo se guardan las posiciones de vehículos con una ruta en curso.',
        ],
        'DELIVERY_COMPANY' => [
            'Inventa una contraseña de al menos 8 caracteres: será la «firma» que comparten la empresa de delivery y el sistema.',
            'En la ficha de este conector, tarjeta «Webhooks de entrada», copia la dirección. En Integraciones › Webhooks de entrada, pulsa «Cargar secreto» en esa fila y pega la contraseña.',
            'Pasa la dirección y la contraseña a la empresa de delivery y pídeles: «envíen los estados de cada envío a esta dirección, firmados con HMAC-SHA256 en la cabecera x-signature».',
            'Opcional: en la ficha de este conector, «Editar», escribe el RUC de la empresa de delivery para aceptar solo sus avisos.',
            '«Probar conexión» y luego «Activar».',
        ],
        'GRANJA_API' => [
            'Pide a quien maneja el sistema de la granja: la dirección de su API (empieza con https://), su clave de API y el secreto con el que firman sus envíos.',
            'En la ficha de este conector, «Editar»: pega la dirección de la API.',
            'En Integraciones › Credenciales, pulsa «Cargar credencial», elige este conector y pégala en «Clave de API».',
            'En la ficha de este conector, tarjeta «Webhooks de entrada», copia la dirección y pásala a la granja. En Integraciones › Webhooks de entrada, pulsa «Cargar secreto» en esa fila y pega el secreto de la granja.',
            'En Integración con la granja › Vínculo con la granja debe haber un vínculo vigente.',
            '«Probar conexión» y luego «Activar».',
        ],
        'TWILIO' => [
            'En console.twilio.com, en la página de inicio, copia el «Account SID» (empieza con AC) y el «Auth Token» (pulsa «Show» para verlo).',
            'En la ficha de este conector, «Editar»: pega el Account SID. Si quieres otra voz para los avisos, escríbela (por ejemplo Polly.Mia-Neural); si lo dejas vacío, usa la del sistema.',
            'En Integraciones › Credenciales, pulsa «Cargar credencial», elige este conector y pega el Auth Token en «Clave de la cuenta».',
            'En la ficha de este conector, tarjeta «Webhooks de entrada», copia la dirección. En Twilio › Phone Numbers › tu número › Voice Configuration, en «A call comes in» elige «Webhook», pega la dirección agregando al final /twilio/voz, método «HTTP POST», y guarda.',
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
        'ELASTIC_EMAIL' => ['Correo · entregas, rebotes, quejas y bajas', 'HMAC-SHA256 (X-ElasticEmail-Signature)'],
        'TWILIO' => ['Telefonía · llamadas y grabaciones', 'HMAC-SHA1 (X-Twilio-Signature)'],
    ];

    /**
     * «Antes de empezar»: los trámites con el proveedor (cuentas, verificaciones, números, pagos) que se hacen antes de
     * los pasos en el sistema, en palabras para quien no es de tecnología. 'tiempo' es lo que suele tardar.
     *
     * @var array<string, array{tiempo: string, items: list<string>}>
     */
    public const ANTES = [
        'WHATSAPP_CLOUD' => ['tiempo' => 'De 1 día a 2 semanas (lo que más demora es que Meta apruebe el nombre y verifique la empresa).', 'items' => [
            'Una cuenta de Facebook personal de alguien de la empresa, que será la administradora.',
            'El «portafolio comercial» de la empresa en business.facebook.com (es la ficha de tu negocio en Meta). Si ya manejas anuncios de Facebook, probablemente ya lo tienes.',
            'Un número de celular o fijo para WhatsApp que pueda recibir un SMS o una llamada con un código. Ojo: si ese número ya tiene WhatsApp, hay que borrar esa cuenta de WhatsApp primero (se pierde el historial del celular). Usar el mismo número a la vez en la app y en el sistema solo se puede con un socio autorizado de Meta.',
            'Elegir el nombre que verán tus clientes (por ejemplo «Don Guando»). Meta lo revisa: debe parecerse al nombre de tu empresa o marca.',
            'Verificar la empresa en Meta (recomendado; sin esto solo puedes escribir primero a 250 clientes por día): en Configuración del negocio › Centro de seguridad, con la ficha RUC y un recibo de luz, agua o teléfono a nombre de la empresa.',
            'Una tarjeta de crédito o débito: Meta cobra por las conversaciones que inicia la empresa (las respuestas a clientes dentro de 24 horas son más baratas o gratis).',
            'En developers.facebook.com, crear una «app» (es solo un registro, no hay que programar nada) eligiendo «Conectar con clientes por WhatsApp», y agregar ahí el número.',
        ]],
        'META_MESSAGING' => ['tiempo' => 'De 1 a 10 días (si Meta pide revisar la app, puede tardar más).', 'items' => [
            'La página de Facebook de la empresa, y que tú seas administradora de esa página.',
            'Para Instagram: la cuenta debe ser «profesional» (de empresa) y estar unida a la página de Facebook. En la app de Instagram: Configuración › Mensajes › Herramientas conectadas › activa «Permitir acceso a los mensajes».',
            'El portafolio comercial en business.facebook.com con la página y la cuenta de Instagram agregadas.',
            'Una «app» en developers.facebook.com (es solo un registro). Para responder a clientes reales, Meta suele pedir que revise la app y que la empresa esté verificada (ficha RUC y un recibo a nombre de la empresa).',
        ]],
        'TIKTOK' => ['tiempo' => 'Suele tardar de 1 a 2 semanas (TikTok revisa y aprueba el permiso).', 'items' => [
            'Una cuenta de TikTok de empresa (Business Account), no una personal.',
            'Registrarte como desarrollador en business-api.tiktok.com (es gratis) y crear una app.',
            'Pedir el permiso de mensajes directos: TikTok lo revisa y lo aprueba. Mientras no esté aprobado, no se puede conectar.',
        ]],
        'MERCADOPAGO' => ['tiempo' => 'De 1 a 3 días.', 'items' => [
            'Una cuenta de Mercado Pago a nombre de la empresa, con el RUC en los datos fiscales y la identidad validada (suelen pedir foto del DNI del representante por ambos lados).',
            'Una cuenta bancaria de la empresa (con CCI) para retirar el dinero cobrado.',
            'En mercadopago.com.pe › Tus integraciones, crear una aplicación (es solo un registro).',
            'Activar las «credenciales de producción»: Mercado Pago pide el rubro del negocio y la dirección de tu página web, y aceptar sus términos.',
        ]],
        'GOOGLE_ADS' => ['tiempo' => 'De unos minutos a 2 semanas, según el nivel de acceso que pidas.', 'items' => [
            'Una cuenta de Google Ads con campañas (la que usa tu empresa o tu agencia).',
            'Un proyecto en console.cloud.google.com (es gratis) con la «Google Ads API» activada. Al activarla solo da acceso de prueba.',
            'Pedir el acceso para cuentas reales en console.cloud.google.com › Google Ads API: el nivel «Explorer» suele aprobarse solo y basta para ver el gasto. Si piden más, el nivel «Basic» exige verificar la marca antes.',
            'Desde setiembre de 2026 Google ya no usa el «developer token» ni exige una cuenta administradora: si una guía antigua te los pide, ignóralos.',
            'Si no manejas Google Cloud, este trámite conviene pedírselo a tu agencia de publicidad o a soporte.',
        ]],
        'META_ADS' => ['tiempo' => 'El mismo día, si ya tienes el portafolio comercial.', 'items' => [
            'El portafolio comercial en business.facebook.com con tus cuentas publicitarias dentro.',
            'Una «app» de tipo Negocio en developers.facebook.com (es solo un registro). Para leer tus propias cuentas no hace falta que Meta la revise.',
            'Si las cuentas publicitarias son de otra empresa (por ejemplo, de tu agencia), Meta pide revisar la app y verificar la empresa.',
        ]],
        'TIKTOK_ADS' => ['tiempo' => 'Suele tardar de 2 a 7 días hábiles (TikTok revisa la app).', 'items' => [
            'Una cuenta publicitaria en TikTok Ads Manager.',
            'Registrarte como desarrollador en business-api.tiktok.com (es gratis), crear una app con permiso de reportes y esperar que TikTok la apruebe.',
            'Con la app aprobada, autorizarla con la cuenta publicitaria para obtener el token.',
        ]],
        'SUNAT_SIRE' => ['tiempo' => 'El mismo día.', 'items' => [
            'La Clave SOL principal de la empresa (la del titular del RUC). La necesitas solo para estos dos trámites.',
            'En SUNAT Operaciones en Línea, crear un «usuario secundario» para el sistema, con acceso al SIRE. Así nunca compartes la clave principal y puedes darlo de baja cuando quieras.',
            'En SUNAT Operaciones en Línea › Empresas › Credenciales de API SUNAT › Gestión de credenciales, registrar una aplicación. SUNAT te da dos códigos: «client_id» y «client_secret». Si es la primera vez, SUNAT te pregunta si quieres habilitar el uso de API: di que sí.',
        ]],
        'SUNAT_FX' => ['tiempo' => 'Nada que tramitar.', 'items' => [
            'No hace falta ningún trámite: la plataforma trae el tipo de cambio de SUNAT por ti.',
        ]],
        'SMTP' => ['tiempo' => 'De 1 a 2 días (lo que tardan en aplicarse los cambios del dominio).', 'items' => [
            'Una cuenta en un servicio de envío de correos (por ejemplo Elastic Email o Brevo). Los planes gratis tienen límites (Elastic Email: 100 correos al día).',
            'Tener tu propio dominio (por ejemplo tuempresa.com) y acceso a donde lo administras (tu hosting o donde lo compraste).',
            'Verificar el dominio: el servicio de correo te da 3 o 4 líneas (se llaman SPF, DKIM y DMARC) que hay que copiar en la configuración del dominio. Si no sabes hacerlo, pásaselas a quien te administra el dominio o el hosting.',
            'Esperar que el servicio de correo marque tu cuenta y tu dominio como «verificados» o «activos».',
        ]],
        'ELASTIC_EMAIL' => ['tiempo' => 'De 1 a 3 días (verificar los dominios y que Elastic Email apruebe la cuenta).', 'items' => [
            'Una cuenta de Elastic Email con plan pago «Email API PRO» o superior: los webhooks (rebotes, quejas y bajas) solo vienen en esos planes, y sin ellos no se puede cuidar la reputación del dominio.',
            'Verificar en Elastic Email el dominio de envío de cada marca: te da unas líneas (SPF, DKIM, DMARC y el de seguimiento) que hay que copiar en la configuración del dominio. Si no sabes hacerlo, pásaselas a quien administra el dominio.',
            'Esperar a que Elastic Email marque cada dominio como verificado. Sin eso los correos llegan a no deseados y se quema el dominio desde el primer envío.',
            'Los consentimientos de los clientes que vengan de otro servicio de correo se registran aquí con su evidencia real (de dónde y cuándo se dieron de alta).',
        ]],
        'FCM' => ['tiempo' => 'El mismo día.', 'items' => [
            'Una cuenta de Google (de preferencia de la empresa, no personal).',
            'Un proyecto gratis en console.firebase.google.com, y dentro de él registrar una «app web» (es solo un registro).',
            'Que el sistema funcione en una dirección segura (que empiece con https://). Cada persona deberá aceptar los avisos en su navegador.',
        ]],
        'GOOGLE_MAPS' => ['tiempo' => 'El mismo día.', 'items' => [
            'Es opcional: solo si quieres usar la cuenta de Google de tu empresa en lugar de la de la plataforma.',
            'Un proyecto en console.cloud.google.com con una cuenta de facturación (Google exige una tarjeta aunque tenga un uso gratis cada mes).',
            'Activar la «Geocoding API» en ese proyecto.',
            'Importante: al crear la clave, restríngela solo a la Geocoding API. Una clave sin restricción que alguien robe la pagas tú.',
        ]],
        'GPS_TRACKER' => ['tiempo' => 'Depende de tu proveedor de GPS.', 'items' => [
            'Un proveedor de GPS para tus vehículos que pueda «reenviar posiciones» a otro sistema (pregúntaselo tal cual). Traccar, por ejemplo, sí puede.',
            'Que en el GPS cada vehículo tenga como nombre su placa.',
            'Alguien del proveedor de GPS que configure el envío con los datos que te dará este conector.',
        ]],
        'DELIVERY_COMPANY' => ['tiempo' => 'Depende de la empresa de delivery.', 'items' => [
            'Una empresa de delivery que pueda avisar a otro sistema cada vez que cambia el estado de un envío (pregúntales si tienen «webhooks»).',
            'Su RUC y una persona de contacto técnica para pasarle los datos de este conector.',
        ]],
        'GRANJA_API' => ['tiempo' => 'Depende del sistema de la granja.', 'items' => [
            'Que la granja tenga un sistema con API (una puerta para que otros sistemas se conecten) publicada en internet.',
            'Que quien maneja ese sistema te dé su dirección, una clave de acceso y el secreto con el que firma sus envíos.',
            'Un vínculo vigente con la granja en Integración con la granja › Vínculo con la granja.',
        ]],
        'TWILIO' => ['tiempo' => 'De 1 a 3 semanas (lo que tarda Twilio en revisar los documentos del número).', 'items' => [
            'Una cuenta en twilio.com con saldo (Twilio es prepago: cobra por número al mes y por minuto).',
            'Comprar un número peruano (+51) en la consola de Twilio. Para Perú, Twilio pide un «paquete regulatorio»: la lista exacta aparece al comprarlo. Suelen pedir el documento del representante, la constitución de la empresa y un recibo de una dirección en Perú de menos de 6 meses.',
            'Que cada vendedora tenga su celular registrado en su ficha de empleado.',
            'Ten en cuenta: desde ese número no se puede llamar a emergencias, y es posible que el número que ve el cliente al recibir la llamada no siempre aparezca.',
        ]],
    ];

    public static function existe(string $proveedor): bool
    {
        return isset(self::PROVEEDORES[$proveedor]);
    }

    /** «Antes de empezar» del proveedor (null si no hay). */
    public static function antes(string $proveedor): ?array
    {
        return self::ANTES[$proveedor] ?? null;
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
            'instalado' => Adaptadores::instalado($p[2]), 'antes' => self::antes($code), 'pasos' => self::pasos($code),
        ])->values()->all();
    }
}
