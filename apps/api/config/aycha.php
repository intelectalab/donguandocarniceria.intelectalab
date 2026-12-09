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
];
