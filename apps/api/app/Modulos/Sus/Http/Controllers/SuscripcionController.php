<?php

namespace App\Modulos\Sus\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modulos\Sus\Services\Suscripcion;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** Mi suscripción (la empresa): SUS-01 resumen, SUS-04 uso, SUS-05 comprobantes, SUS-06 medio de pago y SUS-07 cancelar. */
class SuscripcionController extends Controller
{
    public function resumen(Request $request)
    {
        return response()->json(Suscripcion::resumen($request->user()) + ['encuesta' => Suscripcion::ENCUESTA]);
    }

    /** SUS-04 Uso del plan: los 9 límites, cifras e historial de 12 meses. */
    public function uso()
    {
        return response()->json(Suscripcion::usoDelPlan());
    }

    /** SUS-08 Aviso de mora y solo lectura: lo que ve hoy, los pasos de la mora y qué se puede hacer en cada estado. */
    public function mora(Request $request)
    {
        return response()->json(Suscripcion::moraDeLaEmpresa($request->user()));
    }

    public function comprobantes(Request $request)
    {
        $f = $request->validate(['estado' => ['nullable', Rule::in(array_keys(Suscripcion::ESTADOS_COMPROBANTE))], 'buscar' => ['nullable', 'string', 'max:40'],
            'page' => ['nullable', 'integer', 'min:1'], 'per_page' => ['nullable', 'integer', 'min:5', 'max:100']]);

        return response()->json(Suscripcion::comprobantes($f));
    }

    public function comprobante(string $id)
    {
        return response()->json(Suscripcion::comprobante($id));
    }

    public function pagar(Request $request, string $id)
    {
        return response()->json(Suscripcion::pagar($request->user(), $id));
    }

    /**
     * RN-SUS-20: llega el token que dio la pasarela en el navegador; el número de la tarjeta nunca.
     * Nota de alcance: la pasarela de pagos productiva está en coordinación comercial, por lo que
     * temporalmente solo se admite el adaptador simulado (FAKE) hasta habilitar la pasarela real.
     */
    public function guardarMedio(Request $request)
    {
        // GC-10 #138: la tarjeta de prueba no se registra donde no se permiten los proveedores de prueba (producción).
        \App\Support\Simulado::exigir('RN-SUS-20', 'El pago con tarjeta');
        $d = $request->validate([
            'gateway' => ['required', Rule::in(['FAKE'])],
            'token' => ['required', 'string', 'regex:/^fake_tok_(ok|declined|insufficient)_[a-z0-9]{16}$/'],
            'brand' => ['required', Rule::in(['Visa', 'Mastercard', 'American Express', 'Diners Club'])],
            'last4' => ['required', 'regex:/^\d{4}$/'],
            'exp_month' => ['required', 'integer', 'between:1,12'],
            'exp_year' => ['required', 'integer', 'between:2024,2060'],
            'auto_pay' => ['required', 'boolean'],
            'billing_email' => ['nullable', 'email', 'max:160'],
        ], [], ['billing_email' => 'correo de facturación']);

        return response()->json(Suscripcion::guardarMedio($request->user(), $d));
    }

    public function preferencias(Request $request)
    {
        $d = $request->validate(['auto_pay' => ['required', 'boolean'], 'billing_email' => ['nullable', 'email', 'max:160']], [], ['billing_email' => 'correo de facturación']);

        return response()->json(Suscripcion::preferencias($request->user(), $d));
    }

    public function cancelar(Request $request)
    {
        $d = $request->validate([
            'survey' => ['required', Rule::in(array_keys(Suscripcion::ENCUESTA))],
            'score' => ['required', 'integer', 'between:1,5'],
            'reason' => ['nullable', 'string', 'max:300'],
        ], ['survey.required' => 'Elige el motivo.', 'score.required' => 'Dinos qué tan probable es que vuelvas (1 a 5).'], ['reason' => 'comentario', 'survey' => 'motivo']);

        return response()->json(Suscripcion::cancelar($request->user(), $d));
    }

    /** SUS-06: RUC (factura) o DNI (boleta) y nombre del comprobante. */
    public function datosComprobante(Request $request)
    {
        $d = $request->validate([
            'doc_type' => ['required', Rule::in(['RUC', 'DNI'])],
            'doc_number' => ['required', 'string', 'max:15'],
            'name' => ['required', 'string', 'min:3', 'max:200'],
        ], ['name.required' => 'Escribe la razón social o el nombre.'], ['doc_number' => 'número', 'name' => 'razón social o nombre']);

        return response()->json(Suscripcion::guardarDatosComprobante($request->user(), $d));
    }

    public function deshacer(Request $request)
    {
        return response()->json(Suscripcion::deshacerCancelacion($request->user()));
    }
}
