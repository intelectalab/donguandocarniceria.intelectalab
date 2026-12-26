<?php

namespace App\Modulos\Ops\Services;

use App\Support\Correo;
use App\Support\RuleError;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Libro de Reclamaciones virtual de GestionCarnica: la hoja que se registra en la página (numerada, con copia al
 * correo de la persona) y su respuesta desde la consola, que también le llega por correo. La hoja no se modifica.
 */
final class Reclamaciones
{
    /** Plazo máximo de respuesta, en días hábiles. */
    public const DIAS = 15;

    public const TIPOS = ['RECLAMO' => 'Reclamo', 'QUEJA' => 'Queja'];

    public const DOCUMENTOS = ['DNI' => 'DNI', 'CE' => 'Carné de extranjería', 'PASSPORT' => 'Pasaporte', 'RUC' => 'RUC'];

    public const SERVICIOS = ['INICIAL' => 'Plan Inicial', 'CRECIMIENTO' => 'Plan Crecimiento', 'MULTIMARCA' => 'Plan Multimarca', 'OTRO' => 'Otro servicio'];

    /* ------------------------------------------------------------------ página pública */

    public static function registrar(array $d, ?string $ip, ?string $navegador): array
    {
        $ahora = now();
        $vence = self::vencimiento($ahora);
        $id = (string) Str::uuid();
        // El correlativo sale de la secuencia: la página no puede leer las hojas para contar cuántas hay.
        $n = (int) DB::selectOne("SELECT nextval('complaint_sheets_number_seq') AS n")->n;
        $numero = sprintf('%s-%06d', $ahora->copy()->timezone('America/Lima')->format('Y'), $n);
        $hoja = ['number' => $numero, 'kind' => $d['kind'], 'full_name' => $d['full_name'], 'doc_type' => $d['doc_type'], 'doc_number' => $d['doc_number'],
            'phone' => $d['phone'], 'email' => mb_strtolower($d['email']), 'address' => $d['address'], 'is_minor' => $d['is_minor'], 'guardian_name' => $d['guardian_name'],
            'service' => $d['service'], 'service_detail' => $d['service_detail'], 'amount_pen' => $d['amount_pen'], 'detail' => $d['detail'], 'request' => $d['request'],
            'due_date' => $vence->toDateString()];
        DB::table('complaint_sheets')->insert(['id' => $id, ...$hoja, 'ip' => $ip, 'user_agent' => $navegador, 'created_at' => $ahora]);
        // En la bitácora, sin datos personales.
        Consola::bitacora('COMPLAINT_RECEIVED', null, ['actor' => 'Libro de Reclamaciones', 'entity' => 'complaint_sheets', 'entity_id' => $id,
            'detail' => ['number' => $numero, 'kind' => $d['kind']]]);

        return ['number' => $numero, 'created_at' => $ahora->toIso8601String(), 'due_date' => $vence->toDateString(), 'copia' => self::enviarCopias($hoja, $ahora)];
    }

    /**
     * Suma los días hábiles de lunes a viernes. No descuenta feriados: así la fecha que se promete nunca pasa del plazo
     * de ley (con feriados de por medio, cae antes).
     */
    public static function vencimiento(Carbon $desde): Carbon
    {
        return $desde->copy()->timezone('America/Lima')->startOfDay()->addWeekdays(self::DIAS);
    }

    /** La copia a la persona y el aviso al equipo. Si el correo falla, la hoja ya quedó guardada: se avisa en pantalla. */
    private static function enviarCopias(array $h, Carbon $ahora): bool
    {
        $tipo = mb_strtolower(self::TIPOS[$h['kind']]);
        $datos = array_values(array_filter([
            "Hoja N.º {$h['number']}, registrada el ".$ahora->copy()->timezone('America/Lima')->format('d/m/Y H:i').'.',
            "Nombre: {$h['full_name']}. ".self::DOCUMENTOS[$h['doc_type']].": {$h['doc_number']}.",
            $h['is_minor'] ? "Menor de edad. Madre, padre o apoderado: {$h['guardian_name']}." : null,
            "Teléfono: {$h['phone']}. Correo: {$h['email']}. Domicilio: {$h['address']}.",
            'Servicio: '.self::SERVICIOS[$h['service']].". {$h['service_detail']}",
            $h['amount_pen'] !== null ? 'Monto reclamado: S/ '.number_format((float) $h['amount_pen'], 2) : null,
            self::TIPOS[$h['kind']].": {$h['detail']}",
            "Pedido: {$h['request']}",
        ]));
        $vence = Carbon::parse($h['due_date'])->format('d/m/Y');

        $equipo = config('services.libro_reclamaciones.correo');
        if ($equipo) {
            rescue(fn () => Correo::enviar($equipo, "Libro de Reclamaciones: hoja {$h['number']}", [
                'titulo' => "Nuevo {$tipo}: hoja {$h['number']}",
                'parrafos' => ["Hay que responder a más tardar el {$vence}.", ...$datos],
                'boton' => ['texto' => 'Responder en la consola', 'ruta' => '/consola/reclamaciones'],
            ]));
        }

        return rescue(function () use ($h, $datos, $vence, $tipo) {
            Correo::enviar($h['email'], "Copia de tu hoja de reclamación {$h['number']}", [
                'titulo' => "Hoja de reclamación {$h['number']}",
                'saludo' => "Hola {$h['full_name']}:",
                'parrafos' => ["Registramos tu {$tipo}. Te respondemos a este correo a más tardar el {$vence}. Esta es la copia de tu hoja:", ...$datos],
                'nota' => 'Presentar un reclamo no impide acudir a otras vías de solución de controversias ni es requisito previo para denunciar ante el Indecopi.',
            ]);

            return true;
        }, false);
    }

    /* ------------------------------------------------------------------ consola */

    public static function lista(array $quien): array
    {
        // Son datos personales: solo quien atiende reclamos.
        Consola::exigir($quien, 'complaint.manage');
        $hoy = now('America/Lima')->toDateString();
        $filas = DB::table('complaint_sheets as c')->leftJoin('platform_users as u', 'u.id', '=', 'c.answered_by')
            ->orderByRaw('c.answered_at IS NOT NULL')->orderByRaw('CASE WHEN c.answered_at IS NULL THEN c.due_date END')->orderByDesc('c.created_at')
            ->get(['c.id', 'c.number', 'c.kind', 'c.full_name', 'c.doc_type', 'c.doc_number', 'c.phone', 'c.email', 'c.address', 'c.is_minor', 'c.guardian_name',
                'c.service', 'c.service_detail', 'c.amount_pen', 'c.detail', 'c.request', 'c.due_date', 'c.created_at', 'c.answer', 'c.answered_at', 'u.full_name as answered_by_name'])
            ->map(fn ($c) => array_merge((array) $c, ['kind_name' => self::TIPOS[$c->kind], 'doc_type_name' => self::DOCUMENTOS[$c->doc_type], 'service_name' => self::SERVICIOS[$c->service],
                'amount_pen' => $c->amount_pen === null ? null : (float) $c->amount_pen, 'status' => $c->answered_at ? 'ANSWERED' : ($c->due_date < $hoy ? 'OVERDUE' : 'PENDING')]));

        return ['data' => $filas->values(), 'cifras' => ['pendientes' => $filas->where('status', 'PENDING')->count(), 'vencidas' => $filas->where('status', 'OVERDUE')->count(),
            'respondidas' => $filas->where('status', 'ANSWERED')->count()]];
    }

    /** Guarda la respuesta y la envía. Si el correo no sale, no se guarda: una hoja «respondida» siempre le llegó a la persona. */
    public static function responder(string $id, string $respuesta, array $quien): array
    {
        Consola::exigir($quien, 'complaint.manage');

        return DB::transaction(function () use ($id, $respuesta, $quien) {
            $c = DB::table('complaint_sheets')->where('id', $id)->lockForUpdate()->first();
            abort_if(! $c, 404, 'Hoja no encontrada.');
            if ($c->answered_at) {
                RuleError::fail('RN-OPS-21', 'Esta hoja ya fue respondida: la respuesta no se cambia.');
            }
            DB::table('complaint_sheets')->where('id', $id)->update(['answer' => $respuesta, 'answered_at' => now(), 'answered_by' => $quien['id']]);
            Consola::bitacora('COMPLAINT_ANSWERED', $quien, ['entity' => 'complaint_sheets', 'entity_id' => $id, 'detail' => ['number' => $c->number]]);
            try {
                Correo::enviar($c->email, "Respuesta a tu hoja de reclamación {$c->number}", [
                    'titulo' => "Respuesta a tu hoja {$c->number}",
                    'saludo' => "Hola {$c->full_name}:",
                    'parrafos' => preg_split('/\R{2,}/', trim($respuesta)),
                    'nota' => 'Si no estás conforme con la respuesta, puedes acudir al Indecopi.',
                ]);
            } catch (\Throwable $e) {
                report($e);
                RuleError::fail('RN-OPS-22', 'No se pudo enviar el correo, así que la respuesta no se guardó. Intenta de nuevo en unos minutos.');
            }

            return ['answered' => true];
        });
    }
}
