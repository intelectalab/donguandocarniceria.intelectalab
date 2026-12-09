<?php

namespace App\Modulos\Int\Services;

use App\Models\User;
use App\Modulos\Int\Services\Proveedores\Fcm;
use App\Support\RuleError;
use Illuminate\Support\Facades\DB;

/**
 * Notificaciones push (RN-INT-15): los avisos de la campana también llegan al navegador o al celular de cada persona
 * que activó los avisos en ese dispositivo, con el conector de Firebase de la empresa.
 *
 *  - Se manda a quien es el destinatario (la persona o las personas de su rol) y según su preferencia: los críticos
 *    siempre; los demás si activó el push de ese tipo o, sin preferencia del tipo, los avisos en el celular de Mi cuenta.
 *  - Solo título, texto y enlace dentro del sistema: sin datos del cliente fuera de lo que ya dice el aviso.
 *  - Un barrido cada minuto manda los avisos recientes que faltan; cada aviso sale una sola vez.
 */
final class Push
{
    /** Avisos más antiguos que esto ya no se mandan por push (llegarían tarde). */
    private const VENTANA_MINUTOS = 15;

    /** El primer conector de Firebase listo para usar (producción, activo o en error, con su cuenta de servicio), o null. */
    public static function delaEmpresa(): ?object
    {
        return DB::table('integration_connectors')->where('kind', 'PUSH')->where('adapter', 'FcmAdapter')->where('environment', 'PRODUCTION')
            ->whereIn('status', ['ACTIVE', 'ERROR'])->orderBy('created_at')->limit(10)->get()->first(fn ($c) => Fcm::listo($c));
    }

    /** Lo que el navegador necesita para pedir su token (datos públicos de la app web de Firebase), o null si no hay push. */
    public static function configWeb(): ?array
    {
        $c = self::delaEmpresa();
        if (! $c) {
            return null;
        }
        $cfg = Fcm::config($c);
        foreach (Fcm::WEB as $k) {
            if (empty($cfg[$k])) {
                return null;
            }
        }

        return ['apiKey' => $cfg['web_api_key'], 'projectId' => $cfg['project_id'], 'messagingSenderId' => (string) $cfg['messaging_sender_id'],
            'appId' => $cfg['app_id'], 'vapidKey' => $cfg['vapid_key']];
    }

    /** Este dispositivo recibe los avisos de la persona (si el token ya estaba, se renueva y queda de ella). */
    public static function registrar(string $token, ?string $agente, User $u): array
    {
        if (! self::delaEmpresa()) {
            RuleError::fail('RN-INT-15', 'Las notificaciones en el celular todavía no están conectadas en esta empresa.');
        }
        $token = trim($token);
        if (! preg_match('/^[A-Za-z0-9_:\-.]{20,4096}$/', $token)) {
            RuleError::fail('RN-INT-15', 'El dispositivo no dio un token válido.');
        }
        $huella = hash('sha256', $token);
        $datos = ['user_id' => $u->id, 'token' => $token, 'user_agent' => $agente ? mb_substr($agente, 0, 255) : null, 'last_seen_at' => now(), 'revoked_at' => null,
            'last_error' => null, 'updated_at' => now()];
        $ya = DB::table('push_devices')->where('token_hash', $huella)->first(['id']);
        $ya ? DB::table('push_devices')->where('id', $ya->id)->update($datos)
            : DB::table('push_devices')->insert($datos + ['token_hash' => $huella, 'platform' => 'WEB', 'created_at' => now()]);

        return ['activo' => true, 'dispositivos' => DB::table('push_devices')->where('user_id', $u->id)->whereNull('revoked_at')->count()];
    }

    /** Deja de recibir avisos en este dispositivo (solo los dispositivos de la propia persona). */
    public static function quitar(string $token, User $u): array
    {
        DB::table('push_devices')->where('token_hash', hash('sha256', trim($token)))->where('user_id', $u->id)->whereNull('revoked_at')
            ->update(['revoked_at' => now(), 'updated_at' => now()]);

        return ['activo' => false, 'dispositivos' => DB::table('push_devices')->where('user_id', $u->id)->whereNull('revoked_at')->count()];
    }

    /** El barrido (dentro de la empresa ya fijada): manda los avisos recientes que faltan. Devuelve cuántos push salieron. */
    public static function barrer(): int
    {
        $c = self::delaEmpresa();
        if (! $c) {
            return 0;
        }
        $avisos = DB::table('notifications')->whereNull('push_sent_at')->where('at', '>=', now()->subMinutes(self::VENTANA_MINUTOS))->where('at', '<=', now())
            ->orderBy('at')->limit(200)->get(['id', 'user_id', 'role', 'title', 'body', 'type', 'severity', 'tone', 'ref']);
        $enviados = 0;
        $fallas = 0;
        $ultimoError = null;
        foreach ($avisos as $n) {
            // Se marca antes de mandar: si otro barrido corre a la vez, no lo repite.
            if (! DB::table('notifications')->where('id', $n->id)->whereNull('push_sent_at')->update(['push_sent_at' => now()])) {
                continue;
            }
            $enlace = self::enlace($n->ref);
            foreach (self::dispositivos($n) as $d) {
                $r = Fcm::enviar($c, $d->token, Notificaciones::sinCodigos($n->title), Notificaciones::sinCodigos($n->body), $enlace, ['notification_id' => $n->id]);
                if ($r['ok']) {
                    $enviados++;
                    DB::table('push_devices')->where('id', $d->id)->update(['last_seen_at' => now(), 'last_error' => null, 'updated_at' => now()]);

                    continue;
                }
                DB::table('push_devices')->where('id', $d->id)->update(['last_error' => $r['error'], 'revoked_at' => $r['baja'] ? now() : null, 'updated_at' => now()]);
                if (! $r['baja']) {
                    $fallas++;
                    $ultimoError = $r['error'];
                }
            }
        }
        if ($avisos->isNotEmpty() && ($enviados > 0 || $fallas > 0)) {
            Conectores::reportar($c->id, $fallas === 0, $ultimoError);
        }

        return $enviados;
    }

    /** Los dispositivos activos de quienes deben recibir el aviso por push, según su preferencia. */
    private static function dispositivos(object $n): array
    {
        $critico = ($n->severity ?? null) === 'CRITICAL' || $n->tone === 'bad' || $n->type === 'CRITICAL';
        $q = DB::table('push_devices as d')->join('users as u', 'u.id', '=', 'd.user_id')->whereNull('d.revoked_at')->where('u.status', 'ACTIVE');
        if ($n->user_id) {
            $q->where('d.user_id', $n->user_id);
        } elseif ($n->role) {
            $q->whereExists(fn ($e) => $e->from('user_roles as ur')->join('roles as r', 'r.id', '=', 'ur.role_id')->whereColumn('ur.user_id', 'd.user_id')->where('r.code', $n->role));
        } else {
            return [];
        }
        if (! $critico) {
            $tipo = $n->type;
            $q->where(fn ($w) => $w
                ->whereExists(fn ($p) => $p->from('notification_preferences as p')->whereColumn('p.user_id', 'd.user_id')->where('p.type', $tipo)->where('p.push', true))
                ->orWhere(fn ($x) => $x->whereNotExists(fn ($p) => $p->from('notification_preferences as p')->whereColumn('p.user_id', 'd.user_id')->where('p.type', $tipo))
                    ->whereRaw("coalesce((u.notify_prefs->>'push')::boolean, false)")));
        }

        return $q->limit(50)->get(['d.id', 'd.token'])->all();
    }

    /** El enlace del aviso, solo dentro del sistema (ruta que empieza con «/»). */
    private static function enlace(mixed $ref): ?string
    {
        $href = (json_decode((string) $ref, true) ?: [])['href'] ?? null;
        if (! is_string($href) || ! preg_match('#^/[A-Za-z0-9/_\-?=&.%]*$#', $href) || str_starts_with($href, '//')) {
            return null;
        }
        // El dominio propio de la empresa si lo tiene; si no, la dirección de la web.
        $base = \App\Modulos\Plt\Services\Dominios::base();
        $web = $base !== rtrim((string) config('app.url'), '/') ? $base : rtrim((string) (config('app.frontend_url') ?: config('app.url')), '/');

        return $web.$href;
    }
}
