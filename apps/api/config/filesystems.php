<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Default Filesystem Disk
    |--------------------------------------------------------------------------
    |
    | Here you may specify the default filesystem disk that should be used
    | by the framework. The "local" disk, as well as a variety of cloud
    | based disks are available to your application for file storage.
    |
    */

    'default' => env('FILESYSTEM_DISK', 'local'),

    // Dónde se guardan los archivos adjuntos nuevos: «local» (disco privado del servidor) o «s3» (bucket privado
    // compatible con S3 con las variables AWS_*; App\Support\Almacen). Los ya guardados se leen de donde estén.
    'adjuntos' => env('ADJUNTOS_ALMACEN', 'local'),

    // AUD · D-AUD-03: los archivos cifrados de la depuración (AUD-07) van a un bucket APARTE, creado con bloqueo de
    // objetos (Object Lock), para que nadie —ni desde este servidor— pueda reemplazarlos ni borrarlos antes de tiempo.
    // Sin AUD_ARCHIVO_BUCKET se quedan en el disco privado del servidor, y AUD-07 lo avisa.
    // Las claves y el proveedor son los de AWS_* salvo que se den otros (conviene una clave que solo pueda subir).
    'archivo_auditoria' => [
        'bucket' => env('AUD_ARCHIVO_BUCKET'),
        'key' => env('AUD_ARCHIVO_KEY', env('AWS_ACCESS_KEY_ID')),
        'secret' => env('AUD_ARCHIVO_SECRET', env('AWS_SECRET_ACCESS_KEY')),
        'region' => env('AUD_ARCHIVO_REGION', env('AWS_DEFAULT_REGION')),
        'endpoint' => env('AUD_ARCHIVO_ENDPOINT', env('AWS_ENDPOINT')),
        'use_path_style_endpoint' => env('AUD_ARCHIVO_PATH_STYLE', env('AWS_USE_PATH_STYLE_ENDPOINT', false)),
        // COMPLIANCE: nadie puede acortar el bloqueo, ni la cuenta dueña. GOVERNANCE: una clave con permiso especial sí.
        'modo' => env('AUD_ARCHIVO_MODO', 'COMPLIANCE'),
    ],

    /*
    |--------------------------------------------------------------------------
    | Filesystem Disks
    |--------------------------------------------------------------------------
    |
    | Below you may configure as many filesystem disks as necessary, and you
    | may even configure multiple disks for the same driver. Examples for
    | most supported storage drivers are configured here for reference.
    |
    | Supported drivers: "local", "ftp", "sftp", "s3"
    |
    */

    'disks' => [

        'local' => [
            'driver' => 'local',
            'root' => storage_path('app/private'),
            'serve' => true,
            'throw' => false,
            'report' => false,
        ],

        'public' => [
            'driver' => 'local',
            'root' => storage_path('app/public'),
            'url' => rtrim(env('APP_URL', 'http://localhost'), '/').'/storage',
            'visibility' => 'public',
            'throw' => false,
            'report' => false,
        ],

        's3' => [
            'driver' => 's3',
            'key' => env('AWS_ACCESS_KEY_ID'),
            'secret' => env('AWS_SECRET_ACCESS_KEY'),
            'region' => env('AWS_DEFAULT_REGION'),
            'bucket' => env('AWS_BUCKET'),
            'url' => env('AWS_URL'),
            'endpoint' => env('AWS_ENDPOINT'),
            'use_path_style_endpoint' => env('AWS_USE_PATH_STYLE_ENDPOINT', false),
            'throw' => false,
            'report' => false,
        ],

    ],

    /*
    |--------------------------------------------------------------------------
    | Symbolic Links
    |--------------------------------------------------------------------------
    |
    | Here you may configure the symbolic links that will be created when the
    | `storage:link` Artisan command is executed. The array keys should be
    | the locations of the links and the values should be their targets.
    |
    */

    'links' => [
        public_path('storage') => storage_path('app/public'),
    ],

];
