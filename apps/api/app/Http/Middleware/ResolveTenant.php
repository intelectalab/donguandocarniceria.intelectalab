<?php

namespace App\Http\Middleware;

use App\Modulos\Plt\Services\Dominios;
use App\Support\TenantContext;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Primera pieza de toda ruta de empresa: fija de qué empresa es la petición (app.tenant_id, RLS).
 * Va antes de auth:sanctum: el token y el usuario solo se encuentran dentro de su empresa.
 *  - Dominio propio verificado de una empresa (X-Tenant-Host; en producción lo fija Nginx): esa empresa,
 *    y un token de otra empresa no sirve ahí. El ingreso solo busca el correo en esa empresa.
 *  - Dirección general (mixto, config aycha.tenant_por_dominio = false): la empresa del token. Sin token
 *    (ingreso, recuperar contraseña) no hay empresa todavía: el controlador la busca por el correo
 *    (TenantContext::forEmail).
 *  - Solo por dominio (aycha.tenant_por_dominio = true): sin un dominio registrado, no entra.
 */
class ResolveTenant
{
    public function handle(Request $request, Closure $next): Response
    {
        $host = $request->header('X-Tenant-Host') ?: $request->getHost();
        $estricto = (bool) config('aycha.tenant_por_dominio');
        // En modo mixto, tanto un dominio propio verificado (sistema.donguando.com) como un subdominio
        // asignado de la plataforma (donguando.gestioncarnica.com) deciden la empresa; la dirección general
        // (gestioncarnica.com) y los internos (*.aycha.pe, localhost) siguen por el ingreso general.
        $hostNorm = strtolower(preg_replace('/:\d+$/', '', trim($host)));
        $porDominio = $estricto || Dominios::esHostDeEmpresa($hostNorm)
            ? TenantContext::resolveHost($host) : null;

        if (! $porDominio && ! $estricto) {
            // Dirección general: la empresa del token.
            $tenant = TenantContext::resolveToken($request->bearerToken());
            TenantContext::set($tenant && $tenant['status'] === 'ACTIVE' ? $tenant : null);
            if ($tenant && $tenant['status'] !== 'ACTIVE') {
                return $this->bloqueada();
            }
            $request->attributes->set('tenant_id', TenantContext::id());

            return $next($request);
        }

        if (! $porDominio) {
            TenantContext::set(null);

            return response()->json(['message' => 'No hay una empresa registrada para este dominio.', 'code' => 'TENANT_NOT_FOUND'], 404);
        }
        if ($porDominio['status'] !== 'ACTIVE') {
            TenantContext::set(null);

            return $this->bloqueada();
        }
        // En el dominio de una empresa solo sirve una sesión de esa empresa.
        $delToken = TenantContext::resolveToken($request->bearerToken());
        if ($delToken && $delToken['id'] !== $porDominio['id']) {
            TenantContext::set(null);

            return response()->json(['message' => 'Esta sesión es de otra empresa. Ingresa con tu cuenta de este dominio.', 'code' => 'TENANT_MISMATCH'], 401);
        }

        TenantContext::set($porDominio);
        $request->attributes->set('tenant_id', $porDominio['id']);

        return $next($request);
    }

    private function bloqueada(): Response
    {
        return response()->json(['message' => 'Esta empresa no está activa. Comunícate con GestionCarnica.', 'code' => 'TENANT_BLOCKED'], 403);
    }
}
