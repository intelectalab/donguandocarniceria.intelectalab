<?php

namespace App\Modulos\Ayu\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modulos\Ayu\Services\Manual;
use App\Modulos\Ayu\Services\ManualPdf;
use Illuminate\Http\Request;

/** AYU · Manual para quien usa el sistema: lo editado en la consola (AYU-04) y el manual en PDF (AYU-03). */
class ManualController extends Controller
{
    public function ediciones()
    {
        return response()->json(['ediciones' => (object) Manual::ediciones()]);
    }

    public function pdf(Request $request)
    {
        $user = $request->user();
        $pdf = ManualPdf::generar(ManualPdf::datos($request->all(), $user), $user);

        return response($pdf, 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'attachment; filename="manual-de-uso-'.now('America/Lima')->format('Y-m-d').'.pdf"',
            'X-Content-Type-Options' => 'nosniff',
            'Cache-Control' => 'no-store',
        ]);
    }
}
