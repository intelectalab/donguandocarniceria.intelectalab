<?php

namespace App\Modulos\Int\Services;

use App\Support\Correo;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

/**
 * Avisos por correo (INT-10): los avisos de la campana también llegan al correo de quien lo pidió en sus preferencias.
 *
 *  - Se manda al destinatario (la persona o las personas activas de su rol) según su preferencia: los críticos siempre;
 *    los demás si activó el correo de ese tipo o, sin preferencia del tipo, los «avisos por correo» de Mi cuenta.
 *  - Sale con el correo del sistema (App\Support\Correo: el SMTP propio de la empresa si lo tiene, si no el de la
 *    plataforma). Solo título, texto y un botón al aviso dentro del sistema.
 *  - Lo manda el barrido de cada minuto (int:enviar-push), nunca la operación que crea el aviso: no la hace esperar ni la
 *    rompe si el correo falla o no está configurado. Cada aviso sale una sola vez.
 */
final class CorreoAvisos
{
    /** Avisos más antiguos que esto ya no se mandan por correo. */
    private const VENTANA_MINUTOS = 60;

    /** Tope de destinatarios por aviso (un aviso de rol en una empresa grande). */
    private const MAX_DESTINATARIOS = 50;

    /** El barrido (dentro de la empresa ya fijada): manda los avisos recientes que faltan. Devuelve cuántos correos salieron. */
    public static function barrer(): int
    {
        if (! config('aycha.avisos_por_correo')) {
            return 0;   // apagados en este servidor (config/aycha.php): no se marcan, y al encender no sale lo atrasado
        }
        $avisos = DB::table('notifications')->whereNull('email_sent_at')->where('at', '>=', now()->subMinutes(self::VENTANA_MINUTOS))->where('at', '<=', now())
            ->orderBy('at')->limit(200)->get(['id', 'user_id', 'role', 'title', 'body', 'type', 'severity', 'tone', 'ref']);
        $enviados = 0;
        foreach ($avisos as $n) {
            // Se marca antes de mandar: si otro barrido corre a la vez, no lo repite.
            if (! DB::table('notifications')->where('id', $n->id)->whereNull('email_sent_at')->update(['email_sent_at' => now()])) {
                continue;
            }
            $titulo = Notificaciones::sinCodigos($n->title);
            $texto = Notificaciones::sinCodigos($n->body);
            $ruta = self::ruta($n->ref);
            foreach (self::destinatarios($n) as $p) {
                try {
                    Correo::enviar($p->email, mb_substr($titulo, 0, 150), [
                        'titulo' => $titulo,
                        'saludo' => 'Hola '.strtok((string) $p->name, ' ').':',
                        'parrafos' => array_values(array_filter([$texto])),
                        'boton' => $ruta ? ['texto' => 'Ver en GestionCarnica', 'ruta' => $ruta] : null,
                        'nota' => 'Recibes este correo por tus preferencias de notificación. Puedes cambiarlas en Integraciones › Preferencias.',
                    ]);
                    $enviados++;
                } catch (\Throwable $e) {
                    // Sin correo configurado o con el servidor caído: el aviso sigue en la campana y la operación no se entera.
                    Log::warning('No se pudo enviar un aviso por correo: '.mb_substr($e->getMessage(), 0, 200), ['notification_id' => $n->id]);
                }
            }
        }

        return $enviados;
    }

    /** Las personas activas con correo que deben recibir el aviso, según su preferencia (los críticos, todas). */
    public static function destinatarios(object $n): array
    {
        $critico = ($n->severity ?? null) === 'CRITICAL' || ($n->tone ?? null) === 'bad' || ($n->type ?? null) === 'CRITICAL';
        $q = DB::table('users as u')->where('u.status', 'ACTIVE')->whereNotNull('u.email')->where('u.email', '<>', '');
        if ($n->user_id) {
            $q->where('u.id', $n->user_id);
        } elseif ($n->role) {
            $q->whereExists(fn ($e) => $e->from('user_roles as ur')->join('roles as r', 'r.id', '=', 'ur.role_id')->whereColumn('ur.user_id', 'u.id')->where('r.code', $n->role));
        } else {
            return [];
        }
        if (! $critico) {
            $tipo = $n->type;
            // Sin tipo: solo quien activó los avisos por correo en Mi cuenta.
            $tipo === null ? $q->whereRaw("coalesce((u.notify_prefs->>'email')::boolean, false)") : $q->where(fn ($w) => $w
                ->whereExists(fn ($p) => $p->from('notification_preferences as p')->whereColumn('p.user_id', 'u.id')->where('p.type', $tipo)->where('p.email', true))
                ->orWhere(fn ($x) => $x->whereNotExists(fn ($p) => $p->from('notification_preferences as p')->whereColumn('p.user_id', 'u.id')->where('p.type', $tipo))
                    ->whereRaw("coalesce((u.notify_prefs->>'email')::boolean, false)")));
        }

        return $q->orderBy('u.name')->limit(self::MAX_DESTINATARIOS)->get(['u.id', 'u.name', 'u.email'])->all();
    }

    /** La ruta del aviso, solo dentro del sistema (empieza con «/»); el correo la une al dominio de la empresa. */
    private static function ruta(mixed $ref): ?string
    {
        $href = (json_decode((string) $ref, true) ?: [])['href'] ?? null;

        return is_string($href) && preg_match('#^/[A-Za-z0-9/_\-?=&.%]*$#', $href) && ! str_starts_with($href, '//') ? $href : null;
    }
}
