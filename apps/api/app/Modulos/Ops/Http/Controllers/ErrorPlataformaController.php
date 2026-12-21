<?php

namespace App\Modulos\Ops\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modulos\Ops\Services\Consola;
use App\Modulos\Ops\Services\ErroresPlataforma;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/**
 * Reporte público de errores del navegador (Next.js) y consulta/gestión desde Consola → Errores.
 */
class ErrorPlataformaController extends Controller
{
    /** Recibe errores del frontend (error.tsx, global-error.tsx, window.onerror, ChunkLoadError). */
    public function reportarWeb(Request $request)
    {
        $d = $request->validate([
            'message' => ['required', 'string', 'max:500'],
            'route' => ['nullable', 'string', 'max:300'],
            'stack' => ['nullable', 'string', 'max:8000'],
            'component_stack' => ['nullable', 'string', 'max:4000'],
            'digest' => ['nullable', 'string', 'max:120'],
            'kind' => ['nullable', 'string', 'max:40'],
            'request_id' => ['nullable', 'uuid'],
        ]);

        // El host y la empresa se resuelven siempre desde el servidor, nunca desde el cuerpo de la petición.
        $res = ErroresPlataforma::registrar([
            'source' => 'WEB',
            'request_id' => $d['request_id'] ?? ErroresPlataforma::resolverRequestId($request),
            'message' => $d['message'],
            'exception_class' => $d['kind'] ?? 'WebError',
            'route' => $d['route'] ?? '/',
            // Detrás del proxy de Next el host propio es el interno: el de la empresa llega en X-Tenant-Host (lo pone el proxy).
            'host' => $request->header('X-Tenant-Host') ?: $request->getHost(),
            'user_agent' => $request->userAgent(),
            'stack' => $d['stack'] ?? null,
            'context' => array_filter([
                'digest' => $d['digest'] ?? null,
                'component_stack' => $d['component_stack'] ?? null,
                'ip' => $request->ip(),
            ], fn ($v) => $v !== null && $v !== ''),
        ]);

        return response()->json(['ok' => true, 'request_id' => $res['request_id']], 202);
    }

    public function index(Request $request)
    {
        $f = $request->validate([
            'status' => ['nullable', Rule::in(['OPEN', 'RESOLVED', 'IGNORED', 'TODOS'])],
            'source' => ['nullable', Rule::in(['WEB', 'API'])],
            'tenant' => ['nullable', 'uuid'],
            'search' => ['nullable', 'string', 'max:120'],
            'sort' => ['nullable', 'string', 'max:40'],
            'dir' => ['nullable', Rule::in(['asc', 'desc'])],
            'page' => ['nullable', 'integer', 'min:1'],
            'per_page' => ['nullable', 'integer', 'min:10', 'max:100'],
        ]);
        // Los errores pueden traer datos de las empresas: solo los ve quien gestiona incidentes.
        Consola::exigir($request->attributes->get('consola_usuario'), 'incident.manage');

        return response()->json(ErroresPlataforma::lista($f));
    }

    public function show(Request $request, string $id)
    {
        Consola::exigir($request->attributes->get('consola_usuario'), 'incident.manage');

        return response()->json(ErroresPlataforma::detalle($id));
    }

    public function estado(Request $request, string $id)
    {
        $d = $request->validate([
            'status' => ['required', Rule::in(['OPEN', 'RESOLVED', 'IGNORED'])],
            'note' => ['nullable', 'string', 'max:400'],
        ], [], ['status' => 'estado', 'note' => 'nota']);

        return response()->json(
            ErroresPlataforma::cambiarEstado($id, $d['status'], $d['note'] ?? null, $request->attributes->get('consola_usuario'))
        );
    }
}
