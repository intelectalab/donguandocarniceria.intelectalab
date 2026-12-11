<?php

namespace App\Modulos\Ayu\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modulos\Ayu\Services\Asistente\Asistente;
use App\Modulos\Ayu\Services\Asistente\Consultas;
use App\Modulos\Ayu\Services\Asistente\MotorDeReglas;
use App\Modulos\Ops\Services\Accesos;
use App\Support\Access;
use App\Support\RuleError;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * AYU · Ayudante (botón redondo abajo a la derecha, Alt+K). Responde con las consultas que la persona puede usar; lo
 * demás lo busca la web en el manual de la persona (ya recortado por su menú). Registra qué se respondió y si sirvió:
 * el texto solo de lo que no se encontró, sin números, y se borra a los 90 días.
 */
class AsistenteController extends Controller
{
    /** Quien enseña palabras y ve lo que no se encontró: quien administra usuarios o roles (como el manual por rol). */
    private const ENSENAN = ['seg.user.manage', 'seg.role.manage'];

    public static function puedeEnsenar($user): bool
    {
        return $user->user_type !== Accesos::TIPO_USUARIO && collect(self::ENSENAN)->contains(fn ($p) => Access::can($user, $p));
    }

    public function inicio(Request $request)
    {
        return response()->json(['sugerencias' => Asistente::sugerencias(Consultas::de($request->user())), 'puede_ensenar' => self::puedeEnsenar($request->user())]);
    }

    public function preguntar(Request $request)
    {
        $d = $request->validate([
            'pregunta' => ['required', 'string', 'max:200'],
            // Cuántos temas del manual encontró la web (solo para saber si la pregunta quedó sin respuesta).
            'en_manual' => ['nullable', 'integer', 'min:0', 'max:20'],
        ]);
        $user = $request->user();
        $r = Asistente::responder($d['pregunta'], Consultas::de($user), DB::table('assistant_aliases')->pluck('meaning', 'term')->all());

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

    /** Palabras de la empresa, lo que no se encontró en 30 días y cuánto se respondió. */
    public function ensenar(Request $request)
    {
        abort_unless(self::puedeEnsenar($request->user()), 403, 'Solo quien administra usuarios o roles enseña al ayudante.');
        $desde = now()->subDays(30);

        return response()->json([
            'sinonimos' => DB::table('assistant_aliases as a')->leftJoin('users as u', 'u.id', '=', 'a.created_by')->orderBy('a.term')
                ->get(['a.id', 'a.term', 'a.meaning', 'a.created_at', 'u.name as por']),
            'no_encontradas' => DB::table('assistant_questions')->where('outcome', 'UNKNOWN')->where('created_at', '>=', $desde)->whereNotNull('question')
                ->selectRaw('question, count(*) as veces, max(created_at) as ultima')->groupBy('question')->orderByDesc('veces')->orderByDesc('ultima')->limit(30)->get(),
            'resumen' => DB::table('assistant_questions')->where('created_at', '>=', $desde)
                ->selectRaw("count(*) as total, count(*) filter (where outcome in ('ANSWERED', 'MANUAL')) as respondidas, count(*) filter (where outcome = 'UNKNOWN') as no_encontradas,
                    count(*) filter (where helpful) as utiles, count(*) filter (where helpful = false) as no_utiles")->first(),
        ]);
    }

    public function guardarSinonimo(Request $request)
    {
        abort_unless(self::puedeEnsenar($request->user()), 403, 'Solo quien administra usuarios o roles enseña al ayudante.');
        $d = $request->validate([
            'termino' => ['required', 'string', 'min:2', 'max:60', 'regex:/[\p{L}\p{N}]{2}/u'],
            'significa' => ['required', 'string', 'min:2', 'max:80', 'regex:/[\p{L}\p{N}]{2}/u'],
        ], [], ['termino' => 'palabra', 'significa' => 'significado']);
        $termino = trim(preg_replace('/\s+/', ' ', $d['termino']));
        $significa = trim(preg_replace('/\s+/', ' ', $d['significa']));
        if (DB::table('assistant_aliases')->whereRaw('lower(term) = lower(?)', [$termino])->exists()) {
            RuleError::fail('RN-AYU-03', 'Esa palabra ya tiene un significado. Quítala primero si quieres cambiarlo.');
        }
        if (MotorDeReglas::normalizar($termino) === MotorDeReglas::normalizar($significa)) {
            RuleError::fail('RN-AYU-03', 'La palabra y su significado son iguales.');
        }
        $id = DB::table('assistant_aliases')->insertGetId(['term' => $termino, 'meaning' => $significa, 'created_by' => $request->user()->id], 'id');

        return response()->json(DB::table('assistant_aliases')->where('id', $id)->first(['id', 'term', 'meaning', 'created_at']), 201);
    }

    public function quitarSinonimo(Request $request, string $sinonimo)
    {
        abort_unless(self::puedeEnsenar($request->user()), 403, 'Solo quien administra usuarios o roles enseña al ayudante.');
        abort_unless(DB::table('assistant_aliases')->where('id', $sinonimo)->delete(), 404);

        return response()->json(['ok' => true]);
    }

    /** Sin números (documentos, DNI, RUC, teléfonos, montos): se cambian por «#». */
    public static function sinNumeros(string $pregunta): string
    {
        return mb_substr(trim(preg_replace('/\s+/', ' ', preg_replace('/\d/', '#', $pregunta) ?? '') ?? ''), 0, 200);
    }
}
