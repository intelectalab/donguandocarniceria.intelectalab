<?php

namespace App\Modulos\Csg\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modulos\Canales\Soporte as S;
use App\Modulos\Csg\Services\Base;
use App\Modulos\Csg\Services\VisitasService as Visitas;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/** CSG-08 Plan de visitas y CSG-09 a CSG-12 (app del visitador). */
class VisitaController extends Controller
{
    /** Agenda de la semana (lunes a domingo) de la fecha dada, por visitador. */
    public function index(Request $r)
    {
        $base = CarbonImmutable::parse(S::fecha($r->query('week')));
        $desde = $base->startOfWeek()->toDateString();
        $hasta = $base->endOfWeek()->toDateString();
        $q = DB::table('consignment_visits as v')->join('consignment_points as p', 'p.id', '=', 'v.point_id')->join('customers as c', 'c.id', '=', 'p.customer_id')
            ->leftJoin('users as u', 'u.id', '=', 'v.visitor_user_id')
            ->whereBetween('v.planned_date', [$desde, $hasta])
            ->when($r->query('visitor_user_id'), fn ($x, $id) => $x->where('v.visitor_user_id', $id))
            ->orderBy('v.planned_date')->orderBy('c.full_name')
            ->select(['v.id', 'v.point_id', 'v.planned_date', 'v.status', 'v.visitor_user_id', 'v.started_at', 'v.finished_at', 'v.checkin_distance_m', 'v.miss_reason',
                'v.reschedule_reason', 'v.rescheduled_from', 'v.urgent', 'v.notes', 'u.name as visitor_name', DB::raw('coalesce(c.trade_name, c.full_name) as point_name')]);
        Base::alcance($q, $r->user());
        $filas = $q->get();
        $hoy = S::fecha();
        $pasadas = $filas->filter(fn ($v) => $v->planned_date <= $hoy && $v->status !== 'CANCELLED');

        return response()->json([
            'from' => $desde, 'to' => $hasta, 'data' => $filas,
            'summary' => ['planned' => $filas->count(), 'done' => $filas->where('status', 'DONE')->count(), 'missed' => $filas->where('status', 'MISSED')->count(),
                'compliance' => $pasadas->count() ? S::r($pasadas->where('status', 'DONE')->count() / $pasadas->count() * 100, 1) : null],
        ]);
    }

    public function planificar(Request $r)
    {
        $d = $r->validate(['from' => 'nullable|date', 'days' => 'nullable|integer|min:1|max:31']);

        return response()->json(Visitas::planificar($d['from'] ?? null, (int) ($d['days'] ?? 7)));
    }

    public function reprogramar(Request $r, string $id)
    {
        $d = $r->validate(['planned_date' => 'required|date', 'reason' => 'nullable|string|max:255']);

        return response()->json(Visitas::reprogramar($id, $d['planned_date'], $d['reason'] ?? null, $r->user()));
    }

    public function noCumplida(Request $r, string $id)
    {
        return response()->json(Visitas::noCumplida($id, $r->input('reason'), $r->user()));
    }

    /** Visitas de hoy (y pendientes) del visitador, para la app. */
    public function hoy(Request $r)
    {
        $hoy = S::fecha();
        $q = DB::table('consignment_visits as v')->join('consignment_points as p', 'p.id', '=', 'v.point_id')->join('customers as c', 'c.id', '=', 'p.customer_id')
            ->where(fn ($x) => $x->where('v.planned_date', $hoy)->orWhere(fn ($y) => $y->where('v.status', 'IN_PROGRESS')))
            ->orderByDesc('v.urgent')->orderBy('c.full_name')
            ->select(['v.id', 'v.point_id', 'v.planned_date', 'v.status', 'v.urgent', 'v.notes', 'p.lat', 'p.lng', DB::raw('coalesce(c.trade_name, c.full_name) as point_name')]);
        Base::alcance($q, $r->user());

        return response()->json(['data' => $q->get(), 'today' => $hoy]);
    }

    public function show(Request $r, string $id)
    {
        return response()->json(Visitas::app($id, $r->user()));
    }

    public function llegada(Request $r, string $id)
    {
        $d = $r->validate(['lat' => 'required|numeric', 'lng' => 'required|numeric', 'reason' => 'nullable|string|max:255', 'offline_uuid' => 'nullable|string|max:100']);

        return response()->json(Visitas::llegar($id, $d, $r->user()));
    }

    public function borrador(Request $r, string $id)
    {
        $d = $r->validate(['counts' => 'nullable|array', 'sugg' => 'nullable|array', 'reported_sale_date' => 'nullable|date']);

        return response()->json(Visitas::guardarBorrador($id, $d, $r->user()));
    }

    public function foto(Request $r, string $id)
    {
        $d = $r->validate(['kind' => 'required|in:EXHIBITION,EQUIPMENT,RETURN', 'equipment_loan_id' => 'nullable|uuid', 'temp_c' => 'nullable|numeric|between:-40,30',
            'photo_url' => 'nullable|string|max:500', 'photo' => ['nullable', 'file', 'max:4096', 'mimes:png,jpg,jpeg,webp']],
            ['photo.max' => 'La foto puede pesar hasta 4 MB.', 'photo.mimes' => 'La foto debe ser PNG, JPG o WEBP.']);
        $tenantId = (string) ($r->attributes->get('tenant_id') ?? \App\Support\TenantContext::id());
        $prefijo = "csg/visitas/{$tenantId}/{$id}/";
        if ($r->hasFile('photo')) {
            Visitas::visita($id, $r->user());
            $d['photo_url'] = $r->file('photo')->store("csg/visitas/{$tenantId}/{$id}", 'local');
        } elseif (! empty($d['photo_url'])) {
            $ruta = str_replace('\\', '/', (string) $d['photo_url']);
            if (str_contains($ruta, '..') || ! str_starts_with($ruta, $prefijo)) {
                abort(422, 'La ruta de la foto no es válida para esta visita.');
            }
            $d['photo_url'] = $ruta;
        }
        unset($d['photo']);

        return response()->json(Visitas::foto($id, $d, $r->user()), 201);
    }

    public function cerrar(Request $r, string $id)
    {
        $d = $r->validate(['reported_sale_date' => 'nullable|date']);

        return response()->json(Visitas::cerrar($id, $d, $r->user()));
    }

    public function reponer(Request $r, string $id)
    {
        $d = $r->validate(['qty' => 'nullable|array', 'reason' => 'nullable|array', 'warehouse_id' => 'nullable|uuid', 'override_max_reason' => 'nullable|string|max:255']);

        return response()->json(Visitas::reponer($id, $d, $r->user()), 201);
    }

    /** Archivo de una foto de visita subida desde la app. */
    public function verFoto(Request $r, string $id, string $foto)
    {
        Visitas::visita($id, $r->user());
        $f = DB::table('consignment_visit_photos')->where('id', $foto)->where('visit_id', $id)->first() ?? abort(404);
        $tenantId = (string) ($r->attributes->get('tenant_id') ?? \App\Support\TenantContext::id());
        $ruta = str_replace('\\', '/', (string) $f->photo_url);
        if (str_contains($ruta, '..') || ! str_starts_with($ruta, "csg/visitas/{$tenantId}/{$id}/")) {
            abort(404);
        }
        \Illuminate\Support\Facades\Storage::disk('local')->exists($ruta) || abort(404);

        return response()->file(\Illuminate\Support\Facades\Storage::disk('local')->path($ruta));
    }
}
