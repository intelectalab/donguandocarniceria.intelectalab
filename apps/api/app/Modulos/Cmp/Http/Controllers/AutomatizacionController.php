<?php

namespace App\Modulos\Cmp\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modulos\Cmp\Services\Automatizaciones as A;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/** CMP · automatizaciones: flujos por marca, quién va en qué paso y qué se le hizo (reglas en Services\Automatizaciones). */
class AutomatizacionController extends Controller
{
    public function index(Request $r)
    {
        $f = $r->validate(['brand_id' => 'nullable|uuid', 'status' => 'nullable|in:DRAFT,ACTIVE,PAUSED,ARCHIVED', 'q' => 'nullable|string|max:120']);
        $marcas = Alcance::marcas($r->user());
        $q = DB::table('automations as a')->join('brands as b', 'b.id', '=', 'a.brand_id')
            ->when($marcas, fn ($q) => $q->whereIn('a.brand_id', $marcas))
            ->when($f['brand_id'] ?? null, fn ($q, $v) => $q->where('a.brand_id', $v))
            ->when($f['status'] ?? null, fn ($q, $v) => $q->where('a.status', $v), fn ($q) => $q->where('a.status', '<>', 'ARCHIVED'))
            ->when($f['q'] ?? null, fn ($q, $v) => $q->where(fn ($w) => $w->where('a.name', 'ilike', '%'.addcslashes($v, '%_\\').'%')->orWhere('a.code', 'ilike', '%'.addcslashes($v, '%_\\').'%')));
        $filas = $q->orderByRaw("CASE a.status WHEN 'ACTIVE' THEN 0 WHEN 'PAUSED' THEN 1 WHEN 'DRAFT' THEN 2 ELSE 3 END")->orderBy('a.code')->limit(300)
            ->get(['a.id', 'a.code', 'a.name', 'a.status', 'a.trigger_event', 'a.brand_id', 'b.name as brand_name', 'a.steps', 'a.activated_at', 'a.updated_at']);
        $ids = $filas->pluck('id')->all() ?: ['00000000-0000-0000-0000-000000000000'];
        $corridas = DB::table('automation_runs')->whereIn('automation_id', $ids)->groupBy('automation_id')
            ->selectRaw("automation_id, count(*) AS entraron, count(*) FILTER (WHERE status = 'WAITING') AS dentro")->get()->keyBy('automation_id');
        $acciones = DB::table('automation_actions')->whereIn('automation_id', $ids)->groupBy('automation_id')
            ->selectRaw("automation_id, count(*) FILTER (WHERE channel IS NOT NULL AND status IN ('SENT','DELIVERED','READ')) AS enviados, coalesce(sum(cost), 0) AS costo")
            ->get()->keyBy('automation_id');
        $resumen = DB::table('automations')->when($marcas, fn ($q) => $q->whereIn('brand_id', $marcas))->groupBy('status')->selectRaw('status, count(*) AS n')->pluck('n', 'status');

        return response()->json([
            'data' => $filas->each(function ($a) use ($corridas, $acciones) {
                $a->steps_count = count(json_decode((string) $a->steps, true) ?: []);
                unset($a->steps);
                $a->trigger_label = A::DISPARADORES[$a->trigger_event][0] ?? $a->trigger_event;
                $a->entered = (int) ($corridas[$a->id]->entraron ?? 0);
                $a->inside = (int) ($corridas[$a->id]->dentro ?? 0);
                $a->sent = (int) ($acciones[$a->id]->enviados ?? 0);
                $a->cost = round((float) ($acciones[$a->id]->costo ?? 0), 2);
            }),
            'summary' => collect(A::ESTADOS)->map(fn ($l, $k) => (int) ($resumen[$k] ?? 0)),
        ]);
    }

    public function show(Request $r, string $id)
    {
        Alcance::exigirFila($r->user(), 'automations', $id);
        $a = A::fila($id);
        $a->brand_name = DB::table('brands')->where('id', $a->brand_id)->value('name');
        $a->per_step = A::porPaso($id);
        $a->runs = DB::table('automation_runs')->where('automation_id', $id)->groupBy('status')->selectRaw('status, count(*) AS n')->pluck('n', 'status');

        return response()->json($a);
    }

    /** Lo que necesita el constructor de flujos. */
    public function opciones(Request $r)
    {
        $marcas = Alcance::marcas($r->user());
        $deMarcas = fn ($q, string $col = 'brand_id') => $marcas ? $q->where(fn ($w) => $w->whereIn($col, $marcas)->orWhereNull($col)) : $q;

        return response()->json([
            'brands' => DB::table('brands')->when($marcas, fn ($q) => $q->whereIn('id', $marcas))->where('status', 'ACTIVE')->orderBy('sort_order')->orderBy('name')->get(['id', 'name']),
            'triggers' => collect(A::DISPARADORES)->map(fn ($d, $k) => ['value' => $k, 'label' => $d[0], 'hint' => $d[2]])->values(),
            'step_types' => A::PASOS, 'conditions' => A::CONDICIONES, 'if_not' => A::SI_NO, 'channels' => A::CANALES, 'assign' => A::ASIGNAR, 'results' => A::RESULTADOS, 'statuses' => A::ESTADOS,
            'email_templates' => DB::table('email_templates')->when($marcas, fn ($q) => $q->whereIn('brand_id', $marcas))->where('status', '<>', 'ARCHIVED')
                ->orderBy('code')->get(['id', 'code', 'name', 'brand_id', 'status']),
            'whatsapp_templates' => $deMarcas(DB::table('message_templates'))->where('provider_status', '<>', 'DISABLED')->orderBy('name')
                ->get(['id', 'name', 'category', 'brand_id', 'provider_status', 'body']),
            'segments' => $deMarcas(DB::table('customer_segments'))->where('status', 'ACTIVE')->orderBy('name')->get(['id', 'code', 'name', 'brand_id', 'segment_type']),
            'tags' => \App\Modulos\Cmp\Services\Etiquetas::todas(),
            'users' => DB::table('users')->where('status', 'ACTIVE')->orderBy('name')->limit(300)->get(['id', 'name']),
            // Las del mensaje de WhatsApp; las del pedido solo cuando lo dispara un pedido.
            'variables' => ['{{cliente}}' => 'Nombre del cliente', '{{marca}}' => 'Nombre de la marca', '{{pedido}}' => 'Número del pedido', '{{total}}' => 'Total del pedido'],
            'max_per_week' => (int) \App\Modulos\Canales\Soporte::num('cmp_max_marketing_per_week', 2),
        ]);
    }

    private function datos(Request $r, bool $nueva): array
    {
        $d = $r->validate(['brand_id' => ($nueva ? 'required' : 'nullable').'|uuid', 'name' => 'required|string|max:120', 'trigger_event' => 'required|string|max:60',
            'reentry_days' => 'nullable|integer|min:0|max:365', 'steps' => 'present|array|max:'.A::MAX_PASOS]);
        $nueva && Alcance::exigir($r->user(), $d['brand_id']);

        return $d;
    }

    public function store(Request $r)
    {
        return response()->json(A::guardar($this->datos($r, true), null, $r->user()), 201);
    }

    public function update(Request $r, string $id)
    {
        Alcance::exigirFila($r->user(), 'automations', $id);

        return response()->json(A::guardar($this->datos($r, false), $id, $r->user()));
    }

    public function activar(Request $r, string $id)
    {
        Alcance::exigirFila($r->user(), 'automations', $id);

        return response()->json(A::activar($id, $r->user()));
    }

    public function pausar(Request $r, string $id)
    {
        Alcance::exigirFila($r->user(), 'automations', $id);

        return response()->json(A::pausar($id, $r->user()));
    }

    public function archivar(Request $r, string $id)
    {
        Alcance::exigirFila($r->user(), 'automations', $id);

        return response()->json(A::archivar($id, $r->user()));
    }

    public function duplicar(Request $r, string $id)
    {
        Alcance::exigirFila($r->user(), 'automations', $id);

        return response()->json(A::duplicar($id, $r->user()), 201);
    }

    /** Clientes del flujo: en qué paso van, cuándo les toca y qué se les hizo. */
    public function clientes(Request $r, string $id)
    {
        Alcance::exigirFila($r->user(), 'automations', $id);
        $f = $r->validate(['status' => 'nullable|in:WAITING,DONE,STOPPED', 'q' => 'nullable|string|max:80', 'page' => 'nullable|integer|min:1']);
        $q = DB::table('automation_runs as r')->join('customers as c', 'c.id', '=', 'r.customer_id')->where('r.automation_id', $id)
            ->when($f['status'] ?? null, fn ($q, $v) => $q->where('r.status', $v))
            ->when($f['q'] ?? null, fn ($q, $v) => $q->where(fn ($w) => $w->where('c.full_name', 'ilike', '%'.addcslashes($v, '%_\\').'%')->orWhere('c.phone', 'ilike', '%'.addcslashes($v, '%_\\').'%')));
        $p = $q->orderByDesc('r.entered_at')->paginate(25, ['r.id', 'r.customer_id', 'c.full_name', 'r.status', 'r.step_index', 'r.next_at', 'r.stop_reason', 'r.entered_at', 'r.finished_at', 'r.event_name']);
        $acciones = DB::table('automation_actions')->whereIn('run_id', collect($p->items())->pluck('id')->all() ?: ['00000000-0000-0000-0000-000000000000'])
            ->orderBy('created_at')->get(['run_id', 'step_index', 'step_type', 'channel', 'status', 'detail', 'cost', 'created_at'])->groupBy('run_id');
        foreach ($p->items() as $x) {
            $x->actions = $acciones[$x->id] ?? [];
        }

        return response()->json($p);
    }
}
