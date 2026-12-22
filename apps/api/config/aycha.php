<?php

return [
    /*
    | Cómo se sabe de qué empresa es cada petición.
    |  false (mixto, lo normal): si entran por un dominio propio verificado de una empresa, es esa empresa;
    |         si no (la dirección general), la empresa sale del usuario (por su correo al ingresar y por
    |         su token después).
    |  true: solo por dominio. Cada empresa entra únicamente por el suyo (tenant_hostnames, X-Tenant-Host).
    */
    'tenant_por_dominio' => (bool) env('TENANT_POR_DOMINIO', false),

    /*
    | Direcciones de la plataforma (separadas por coma), además de la de APP_URL: ninguna empresa las
    | puede registrar como suyas, y es a donde apunta el CNAME de un dominio propio (la primera).
    */
    'hosts_plataforma' => array_values(array_filter(array_map('trim', explode(',', (string) env('PLATAFORMA_HOSTS', ''))))),

    /*
    | RSP-03 · Respaldos de la plataforma: programas de PostgreSQL (con ruta si no están en el PATH) y la base aparte
    | donde se prueba restaurar un respaldo. Esa base la crea una vez el administrador del servidor, vacía y con dueño
    | aycha_owner; sin ella, la prueba solo revisa las huellas y el contenido del respaldo. Nunca la base principal.
    */
    'pg_dump' => env('RSP_PG_DUMP', 'pg_dump'),
    'pg_restore' => env('RSP_PG_RESTORE', 'pg_restore'),
    'rsp_base_prueba' => env('RSP_BASE_PRUEBA'),

    /*
    | Interruptores de lo que sale solo hacia afuera (encendidos por omisión). Sirven para encender las tareas programadas
    | en un servidor sin que todavía escriban a nadie: con false no se manda nada y, al volver a true, tampoco sale lo
    | atrasado (los avisos solo se mandan por correo en su primera hora y las encuestas, a pedidos de las últimas 48 h).
    |  encuestas_posentrega: la encuesta por WhatsApp a los clientes después de la entrega (RN-CRM-20).
    |  avisos_por_correo: los avisos de la campana también por correo al personal (INT-10). La campana y el push siguen.
    */
    'encuestas_posentrega' => (bool) env('AYCHA_ENCUESTAS_POSENTREGA', true),
    'avisos_por_correo' => (bool) env('AYCHA_AVISOS_POR_CORREO', true),

    /*
    | Proveedores de prueba (FAKE) del OSE, de la pasarela y del alta: dicen «aceptado» o «pagado» sin llamar a nadie.
    | Apagados por omisión en producción; un servidor de demostración los enciende con AYCHA_PROVEEDORES_DE_PRUEBA=true.
    */
    'proveedores_de_prueba' => (bool) env('AYCHA_PROVEEDORES_DE_PRUEBA', env('APP_ENV', 'production') !== 'production'),
];
