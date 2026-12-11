<?php

namespace App\Modulos\Ayu\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modulos\Ayu\Services\Asistente\Asistente;
use App\Modulos\Ayu\Services\Asistente\Consultas;
use App\Modulos\Ops\Services\Accesos;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * AYU · Ayudante (botón redondo abajo a la derecha, Alt+K). Responde con las consultas que la persona puede usar; lo
 * demás lo busca la web en el manual de la persona (ya recortado por su menú). Registra qué se respondió y si sirvió:
 * el texto solo de lo que no se encontró, sin números, y se borra a los 90 días.
 */
class AsistenteController extends Controller
{
    public function inicio(Request $request)
    {
        return response()->json(['sugerencias' => Asistente::sugerencias(Consultas::de($request->user()))]);
    }

    public function preguntar(Request $request)
    {
        $d = $request->validate([
            'pregunta' => ['required', 'string', 'max:200'],
            // Cuántos temas del manual encontró la web (solo para saber si la pregunta quedó sin respuesta).
            'en_manual' => ['nullable', 'integer', 'min:0', 'max:20'],
        ]);
        $user = $request->user();
        $r = Asistente::responder($d['pregunta'], Consultas::de($user));

        $resultado = match (true) {
            $r['tipo'] === 'respuesta' => 'ANSWERED',
            $r['tipo'] === 'sin_permiso' => 'DENIED',
            $r['tipo'] === 'manual' && (int) ($d['en_manual'] ?? 0) > 0 => 'MANUAL',
            $r['tipo'] === 'manual' => 'UNKNOWN',
            default => null,   // saludos y «¿qué puedes hacer?» no se registran
        };
        $id = null;
        // La sesión del soporte de GestionCarnica no deja rastro en la empresa (y en solo lectura no escribe).
        if ($resultado && $user->user_type !== Accesos::TIPO_USUARIO) {
            $id = (string) DB::table('assistant_questions')->insertGetId([
                'user_id' => $user->id,
                'intent' => $r['consulta'],
                'outcome' => $resultado,
                'question' => $resultado === 'UNKNOWN' ? self::sinNumeros($d['pregunta']) : null,
            ], 'id');
            if (random_int(1, 50) === 1) {
                DB::table('assistant_questions')->where('created_at', '<', now()->subDays((int) config('asistente.dias_registro', 90)))->delete();
            }
        }

        return response()->json(['id' => $id, ...$r]);
    }

    /** «¿Te sirvió?»: solo quien preguntó, y solo esa marca. */
    public function opinion(Request $request, string $pregunta)
    {
        $d = $request->validate(['util' => ['required', 'boolean']]);
        $hecho = DB::table('assistant_questions')->where('id', $pregunta)->where('user_id', $request->user()->id)->update(['helpful' => $d['util']]);
        abort_unless($hecho, 404);

        return response()->json(['ok' => true]);
    }

    /** Sin números (documentos, DNI, RUC, teléfonos, montos): se cambian por «#». */
    public static function sinNumeros(string $pregunta): string
    {
        return mb_substr(trim(preg_replace('/\s+/', ' ', preg_replace('/\d/', '#', $pregunta) ?? '') ?? ''), 0, 200);
    }
}
