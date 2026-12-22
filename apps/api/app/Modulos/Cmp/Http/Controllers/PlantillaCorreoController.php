<?php

namespace App\Modulos\Cmp\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modulos\Canales\Soporte as S;
use App\Modulos\Cmp\Services\Correo;
use App\Modulos\Cmp\Services\Plantillas;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/** CMP-14 plantillas de correo y CMP-15 constructor (reglas en Services\Plantillas). */
class PlantillaCorreoController extends Controller
{
    public function index(Request $r)
    {
        $f = $r->validate(['brand_id' => 'nullable|uuid', 'status' => 'nullable|in:DRAFT,ACTIVE,ARCHIVED', 'q' => 'nullable|string|max:120']);
        $marcas = Alcance::marcas($r->user());
        $usos = DB::table('campaigns')->whereNotNull('email_template_id')->groupBy('email_template_id')->selectRaw('email_template_id, count(*) AS n')->pluck('n', 'email_template_id');
        $q = DB::table('email_templates as t')->join('brands as b', 'b.id', '=', 't.brand_id')->leftJoin('users as u', 'u.id', '=', 't.created_by')
            ->when($marcas, fn ($q) => $q->whereIn('t.brand_id', $marcas))
            ->when($f['brand_id'] ?? null, fn ($q, $v) => $q->where('t.brand_id', $v))
            ->when($f['status'] ?? null, fn ($q, $v) => $q->where('t.status', $v), fn ($q) => $q->where('t.status', '<>', 'ARCHIVED'))
            ->when($f['q'] ?? null, fn ($q, $v) => $q->where(fn ($w) => $w->where('t.name', 'ilike', '%'.addcslashes($v, '%_\\').'%')
                ->orWhere('t.subject', 'ilike', '%'.addcslashes($v, '%_\\').'%')->orWhere('t.code', 'ilike', '%'.addcslashes($v, '%_\\').'%')));
        $resumen = DB::table('email_templates')->when($marcas, fn ($q) => $q->whereIn('brand_id', $marcas))->groupBy('status')->selectRaw('status, count(*) AS n')->pluck('n', 'status');

        return response()->json([
            'data' => $q->orderByRaw("CASE t.status WHEN 'DRAFT' THEN 0 WHEN 'ACTIVE' THEN 1 ELSE 2 END")->orderByDesc('t.updated_at')->limit(300)
                ->get(['t.id', 't.code', 't.name', 't.subject', 't.preheader', 't.status', 't.brand_id', 'b.name as brand_name', 'u.name as created_name', 't.created_at', 't.updated_at'])
                ->each(fn ($t) => $t->campaigns = (int) ($usos[$t->id] ?? 0)),
            'summary' => collect(Plantillas::ESTADOS)->map(fn ($l, $k) => (int) ($resumen[$k] ?? 0)),
        ]);
    }

    public function show(Request $r, string $id)
    {
        Alcance::exigirFila($r->user(), 'email_templates', $id);
        $t = DB::table('email_templates as t')->join('brands as b', 'b.id', '=', 't.brand_id')->where('t.id', $id)
            ->first(['t.*', 'b.name as brand_name', 'b.primary_color']) ?? abort(404);
        $t->blocks = json_decode((string) $t->blocks, true) ?: ['estilo' => Plantillas::estiloDe($t), 'bloques' => []];
        $t->campaigns = DB::table('campaigns')->where('email_template_id', $id)->orderByDesc('created_at')->limit(20)->get(['id', 'code', 'name', 'status']);
        $t->has_connector = (bool) Correo::conector($t->brand_id);

        return response()->json($t);
    }

    /** Lo que necesita el constructor: marcas con su estilo, tipos de bloque, variables e imágenes de la marca. */
    public function opciones(Request $r)
    {
        $marcas = Alcance::marcas($r->user());

        return response()->json([
            'brands' => DB::table('brands')->when($marcas, fn ($q) => $q->whereIn('id', $marcas))->where('status', 'ACTIVE')->orderBy('sort_order')->orderBy('name')
                ->get(['id', 'name', 'primary_color'])->each(fn ($b) => $b->estilo = Plantillas::estiloDe($b)),
            'types' => Plantillas::TIPOS, 'variables' => Plantillas::VARIABLES, 'statuses' => Plantillas::ESTADOS,
        ]);
    }

    private function datos(Request $r, bool $nueva): array
    {
        $d = $r->validate(['brand_id' => ($nueva ? 'required' : 'nullable').'|uuid', 'name' => 'required|string|max:120', 'subject' => 'required|string|max:150',
            'preheader' => 'nullable|string|max:150', 'blocks' => 'present|array']);
        $nueva && Alcance::exigir($r->user(), $d['brand_id']);

        return $d;
    }

    public function store(Request $r)
    {
        return response()->json(Plantillas::guardar($this->datos($r, true), null, $r->user()), 201);
    }

    public function update(Request $r, string $id)
    {
        Alcance::exigirFila($r->user(), 'email_templates', $id);

        return response()->json(Plantillas::guardar($this->datos($r, false), $id, $r->user()));
    }

    public function activar(Request $r, string $id)
    {
        Alcance::exigirFila($r->user(), 'email_templates', $id);

        return response()->json(Plantillas::activar($id, $r->user()));
    }

    public function archivar(Request $r, string $id)
    {
        Alcance::exigirFila($r->user(), 'email_templates', $id);

        return response()->json(Plantillas::archivar($id, $r->user()));
    }

    public function duplicar(Request $r, string $id)
    {
        Alcance::exigirFila($r->user(), 'email_templates', $id);

        return response()->json(Plantillas::duplicar($id, $r->user()), 201);
    }

    public function previa(Request $r)
    {
        $d = $r->validate(['brand_id' => 'required|uuid', 'subject' => 'nullable|string|max:150', 'preheader' => 'nullable|string|max:150', 'blocks' => 'present|array']);
        Alcance::exigir($r->user(), $d['brand_id']);

        return response()->json(Plantillas::previa($d, $d['brand_id']));
    }

    public function prueba(Request $r, string $id)
    {
        Alcance::exigirFila($r->user(), 'email_templates', $id);

        return response()->json(Plantillas::enviarPrueba($id, $r->user()));
    }

    public function imagenes(Request $r)
    {
        $d = $r->validate(['brand_id' => 'required|uuid']);
        Alcance::exigir($r->user(), $d['brand_id']);

        return response()->json(['data' => DB::table('email_images')->where('brand_id', $d['brand_id'])->orderByDesc('created_at')->limit(200)->get()
            ->map(fn ($i) => Plantillas::imagen($i))]);
    }

    public function subirImagen(Request $r)
    {
        $d = $r->validate(['brand_id' => 'required|uuid', 'image' => 'required|file|max:2048|mimes:png,jpg,jpeg,gif'],
            ['image.max' => 'La imagen no puede pesar más de 2 MB.', 'image.mimes' => 'La imagen debe ser PNG, JPG o GIF.', 'image.required' => 'Elige la imagen.']);
        Alcance::exigir($r->user(), $d['brand_id']);

        return response()->json(S::base(fn () => Plantillas::subirImagen($r->file('image'), $d['brand_id'], $r->user())), 201);
    }

    /** La imagen pública del correo (sin sesión). */
    public function imagen(string $token)
    {
        return Plantillas::servirImagen($token);
    }
}
