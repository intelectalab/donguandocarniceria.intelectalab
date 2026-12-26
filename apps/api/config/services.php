<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Mailgun, Postmark, AWS and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'key' => env('POSTMARK_API_KEY'),
    ],

    'resend' => [
        'key' => env('RESEND_API_KEY'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    // Consulta de RUC (SUNAT), DNI (RENIEC) y tipo de cambio SUNAT. La contrata la plataforma: el token va solo en el
    // .env del servidor. Sin token, el sistema usa sus datos de prueba.
    // Clave de Google Cloud con la Geocoding API, de la plataforma: una sola para todas las empresas.
    'google_maps' => [
        'geocoding_key' => env('GOOGLE_MAPS_GEOCODING_KEY'),
    ],

    'decolecta' => [
        'token' => env('DECOLECTA_TOKEN'),
        'url' => env('DECOLECTA_URL', 'https://api.decolecta.com/v1'),
    ],

    // Libro de Reclamaciones: a qué correo del equipo llega cada hoja nueva (opcional; igual sale en la consola).
    'libro_reclamaciones' => [
        'correo' => env('LIBRO_RECLAMACIONES_CORREO'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

];
