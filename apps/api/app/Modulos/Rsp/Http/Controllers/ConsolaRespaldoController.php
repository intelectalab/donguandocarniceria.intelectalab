<?php

namespace App\Modulos\Rsp\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modulos\Ops\Services\Consola;
use App\Modulos\Rsp\Services\Mantenimiento;
use App\Modulos\Rsp\Services\RespaldosPlataforma;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** Consola · RSP-03 Respaldos de la plataforma y RSP-04 Mantenimiento. Los roles los valida cada servicio. */
class ConsolaRespaldoController extends Controller
{
    /* ------------------------------------------------------------------ RSP-03 */

    public function tablero(Request $request)
    {
        return response()->json(RespaldosPlataforma::tablero($this->quien($request)));
    }

    public function lista(Request $request)
    {
        $f = $request->validate([
            'estado' => ['nullable', Rule::in(array_keys(RespaldosPlataforma::ESTADOS))], 'origen' => ['nullable', Rule::in(array_keys(RespaldosPlataforma::ORIGENES))],
            'desde' => ['nullable', 'date_format:Y-m-d'], 'hasta' => ['nullable', 'date_format:Y-m-d', 'after_or_equal:desde'],
            'search' => ['nullable', 'string', 'max:100'], 'sort' => ['nullable', 'string', 'max:40'],
            'page' => ['nullable', 'integer', 'min:1'], 'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        return response()->json(RespaldosPlataforma::lista($f, $this->quien($request)));
    }

    public function ver(Request $request, string $id)
    {
        return response()->json(RespaldosPlataforma::ver($id, $this->quien($request)));
    }

    public function pedir(Request $request)
    {
        $d = $request->validate(['motivo' => ['required', 'string', 'min:10', 'max:300']], [], ['motivo' => 'motivo']);

        return response()->json(RespaldosPlataforma::pedir($this->quien($request), $d['motivo']), 201);
    }

    public function probar(Request $request, string $id)
    {
        return response()->json(RespaldosPlataforma::probar($this->quien($request), $id));
    }

    public function enlace(Request $request, string $id)
    {
        $d = $request->validate([
            'parte' => ['required', Rule::in(array_keys(RespaldosPlataforma::PARTES))],
            'codigo' => ['nullable', 'string', 'max:10'],
        ], [], ['parte' => 'parte', 'codigo' => 'código']);

        return response()->json(RespaldosPlataforma::enlace($this->quien($request), $id, $d['parte'], $d['codigo'] ?? ''));
    }

    /** Descarga con el enlace firmado (sin sesión de consola). */
    public function descargar(Request $request, string $id, string $parte)
    {
        abort_unless($request->hasValidRelativeSignature(), 403, 'El enlace de descarga venció o no es válido.');

        return RespaldosPlataforma::descargar($id, $parte, (string) $request->query('u'));
    }

    /* ------------------------------------------------------------------ RSP-04 */

    public function mantenimiento(Request $request)
    {
        return response()->json(Mantenimiento::estado($this->quien($request)));
    }

    public function fallidos(Request $request)
    {
        $f = $request->validate([
            'cola' => ['nullable', 'string', 'max:60'], 'desde' => ['nullable', 'date_format:Y-m-d'], 'hasta' => ['nullable', 'date_format:Y-m-d', 'after_or_equal:desde'],
            'search' => ['nullable', 'string', 'max:100'], 'sort' => ['nullable', 'string', 'max:40'],
            'page' => ['nullable', 'integer', 'min:1'], 'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);
        // Los trabajos fallidos llevan datos de las empresas y trazas: solo quien maneja la cola (análisis #128).
        Consola::exigir($this->quien($request), 'maintenance.manage');

        return response()->json(Mantenimiento::fallidos($f));
    }

    public function fallido(Request $request, string $uuid)
    {
        Consola::exigir($this->quien($request), 'maintenance.manage');

        return response()->json(Mantenimiento::fallido($uuid));
    }

    public function limpiarCache(Request $request)
    {
        $d = $request->validate([
            'tipo' => ['required', Rule::in(array_keys(Mantenimiento::CACHES))],
            'motivo' => ['required', 'string', 'min:10', 'max:300'],
        ], [], ['tipo' => 'caché', 'motivo' => 'motivo']);

        return response()->json(Mantenimiento::limpiarCache($this->quien($request), $d['tipo'], $d['motivo']));
    }

    public function reintentar(Request $request)
    {
        $d = $request->validate(['uuid' => ['nullable', 'uuid']]);

        return response()->json(Mantenimiento::reintentar($this->quien($request), $d['uuid'] ?? null));
    }

    public function descartar(Request $request, string $uuid)
    {
        $d = $request->validate(['motivo' => ['required', 'string', 'min:10', 'max:300']], [], ['motivo' => 'motivo']);

        return response()->json(Mantenimiento::descartar($this->quien($request), $uuid, $d['motivo']));
    }

    private function quien(Request $request): array
    {
        return $request->attributes->get('consola_usuario');
    }
}
