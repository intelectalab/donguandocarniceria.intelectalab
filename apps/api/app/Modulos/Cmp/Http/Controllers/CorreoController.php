<?php

namespace App\Modulos\Cmp\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modulos\Canales\Soporte as S;
use App\Modulos\Cmp\Services\Correo;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/** CMP-11 lista de supresión del correo y la baja con un clic (pública, sin sesión). Reglas en Services\Correo. */
class CorreoController extends Controller
{
    public function supresiones(Request $r)
    {
        $f = $r->validate(['brand_id' => 'nullable|uuid', 'reason' => 'nullable|in:'.implode(',', array_keys(Correo::MOTIVOS)), 'active' => 'nullable|in:0,1', 'q' => 'nullable|string|max:120']);
        $marcas = Alcance::marcas($r->user());
        $res = Correo::supresiones($f);
        if ($marcas) {
            $res['data'] = $res['data']->whereIn('brand_id', $marcas)->values();
        }

        return response()->json($res);
    }

    /** Agrega un correo a mano (por ejemplo, alguien que pidió no recibir correos por teléfono). */
    public function suprimir(Request $r)
    {
        $d = $r->validate(['brand_id' => 'required|uuid', 'email' => 'required|string|max:254', 'detail' => 'required|string|min:5|max:255']);
        Alcance::exigir($r->user(), $d['brand_id']);
        DB::table('brands')->where('id', $d['brand_id'])->exists() || abort(404);

        return response()->json(S::base(fn () => DB::transaction(fn () => Correo::suprimir($d['brand_id'], $d['email'], 'MANUAL', $d['detail']))), 201);
    }

    public function reactivar(Request $r, string $id)
    {
        $d = $r->validate(['reason' => 'required|string|max:255']);
        Alcance::exigirFila($r->user(), 'email_suppressions', $id);

        return response()->json(DB::transaction(fn () => Correo::reactivar($id, $d['reason'])));
    }

    /** Página de baja: qué marca y a qué correo (enmascarado). */
    public function baja(string $token)
    {
        return response()->json(Correo::datosBaja($token));
    }

    /** Baja con un clic: desde la página o desde el botón del programa de correo (List-Unsubscribe-Post). */
    public function darDeBaja(string $token)
    {
        return response()->json(Correo::darDeBaja($token));
    }
}
