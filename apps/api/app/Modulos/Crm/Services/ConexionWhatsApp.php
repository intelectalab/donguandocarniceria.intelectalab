<?php

namespace App\Modulos\Crm\Services;

use App\Models\User;
use App\Modulos\Int\Services\Adaptadores;
use App\Modulos\Int\Services\Conectores;
use App\Modulos\Int\Services\Credenciales;
use App\Modulos\Int\Services\Webhooks;
use App\Support\Events;
use App\Support\RuleError;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use RuntimeException;

/**
 * «Conectar WhatsApp»: un solo formulario que deja cada dato en su sitio de siempre, con sus mismas reglas:
 *  - el número, los identificadores de Meta y el aviso de registro, en CRM-07 (Canales);
 *  - la clave de acceso y la frase de verificación, cifradas en INT-03 (Credenciales);
 *  - la clave secreta de la app, cifrada en el webhook de entrada (INT-04).
 * Antes de dejar nada guardado se prueba con Meta: si no responde con esos datos, no cambia nada (lo que ya funcionaba sigue igual).
 */
final class ConexionWhatsApp
{
    private const PROVEEDOR = 'WHATSAPP_CLOUD';

    /** Los modos en que el número se atiende desde el sistema («solo app» no conecta nada). */
    public const MODOS = ['CLOUD_API_COEXISTENCE' => 'En el sistema y en el celular', 'CLOUD_API' => 'Solo en el sistema'];

    /** Los números de WhatsApp de la persona y los conectores reales que todavía no tienen número. */
    public static function ver(User $u): array
    {
        Canales::enlazarConectores();
        $canales = Canales::visibles($u)->where('c.kind', 'WHATSAPP')->orderBy('c.display_name')->get(['c.*']);
        $conectores = DB::table('integration_connectors')->whereIn('id', $canales->pluck('connector_id')->filter())->get()->keyBy('id');

        return [
            'conexiones' => $canales->map(fn ($c) => self::presentar($c, $c->connector_id ? ($conectores[$c->connector_id] ?? null) : null))
                ->concat(self::sinNumero()->map(fn ($i) => self::presentar(null, $i)))->values(),
            'marcas' => Canales::opciones()['marcas'],
            'modos' => collect(self::MODOS)->map(fn ($l, $v) => ['value' => $v, 'label' => $l])->values(),
        ];
    }

    /**
     * Guarda, prueba con Meta y activa. Las claves en blanco conservan las guardadas.
     *
     * @return array{mensaje: string, conexion: array, verify_token: ?string} La frase solo vuelve si se acaba de crear o cambiar.
     */
    public static function conectar(array $d, User $u): array
    {
        $canal = ! empty($d['channel_id'])
            ? (Canales::visibles($u)->where('c.kind', 'WHATSAPP')->where('c.id', $d['channel_id'])->first(['c.*']) ?? abort(404)) : null;
        $actual = self::conectorDe($canal, $d['connector_id'] ?? null);

        $falta = [];
        if (empty($d['access_token']) && ! ($actual && self::tieneToken($actual->id))) {
            $falta[] = 'la clave de acceso';
        }
        if (empty($d['app_secret']) && ! ($actual && self::conSecreto(self::webhook($actual->id)))) {
            $falta[] = 'la clave secreta de la aplicación';
        }
        if ($falta) {
            RuleError::fail('RN-CRM-01', 'Falta '.implode(' y ', $falta).': cópiala de Meta y pégala aquí.');
        }

        try {
            return DB::transaction(function () use ($canal, $actual, $d, $u) {
                $id = $actual->id ?? Conectores::crear(['provider' => self::PROVEEDOR, 'environment' => 'PRODUCTION',
                    'name' => mb_substr('WhatsApp · '.trim($d['display_name']), 0, 80), 'brand_id' => $d['brand_id']], $u->name, ['by' => $u->id])['id'];
                $webhook = self::webhook($id) ?? Conectores::crearWebhook($id, self::PROVEEDOR, false, 'CRM');

                if (! empty($d['access_token'])) {
                    self::credencial($id, 'access_token', $d['access_token'], $u);
                }
                $frase = null;
                if (! empty($d['verify_token']) || ! Credenciales::secreto($id, 'verify_token')) {
                    $frase = ! empty($d['verify_token']) ? $d['verify_token'] : 'gestioncarnica-'.Str::lower(Str::random(12));
                    self::credencial($id, 'verify_token', $frase, $u);
                }
                if (! empty($d['app_secret'])) {
                    Webhooks::cargarSecreto($webhook->id, $d['app_secret'], $u);
                }

                $fila = ['display_name' => $d['display_name'], 'brand_id' => $d['brand_id'], 'connection_mode' => $d['connection_mode'], 'connector_id' => $id,
                    'external_id' => $d['external_id'], 'waba_id' => $d['waba_id'] ?? null, 'recording_notice_text' => $d['recording_notice_text'],
                    'assignment_mode' => $canal->assignment_mode ?? 'SHIFT_ROUND_ROBIN', 'status' => $canal->status ?? 'ACTIVE', 'auto_greeting' => $canal->auto_greeting ?? null];
                $guardado = Canales::guardar($canal->id ?? null, $canal ? $fila : $fila + ['kind' => 'WHATSAPP', 'number' => self::numero($d['number'] ?? '')], $u);

                // Con lo que se acaba de guardar: si Meta no lo acepta, se deshace todo.
                $r = Adaptadores::probar(Conectores::fila($id));
                if ($r['ok'] !== true) {
                    throw new RuntimeException(self::enPalabras((string) ($r['error'] ?? $r['mensaje'])), self::FALLO);
                }
                if (Conectores::fila($id)->status !== 'ACTIVE') {
                    Conectores::cambiarEstado($id, true, 'Conectado desde «Conectar WhatsApp»', $u);
                }
                Conectores::reportar($id, true, null, $r['latencia']);
                Events::emit('channel.whatsapp_connected', 'messaging_channels', $guardado['id'], ['by' => $u->id, 'connector' => $id]);

                return ['mensaje' => 'WhatsApp conectado: Meta reconoció el número.', 'verify_token' => $frase,
                    'conexion' => self::presentar(DB::table('messaging_channels')->where('id', $guardado['id'])->first(), Conectores::fila($id))];
            });
        } catch (RuntimeException $e) {
            if ($e->getCode() !== self::FALLO) {
                throw $e;
            }
            RuleError::fail('RN-CRM-01', 'No se guardó nada: '.$e->getMessage());
        }
    }

    /** Marca de la excepción que deshace lo guardado cuando Meta no acepta los datos. */
    private const FALLO = 7301;

    /**
     * El conector real que se va a usar: el del número o el elegido (sin número todavía). Uno de prueba no sirve: no sale a
     * internet, así que se crea uno real y el número pasa a ese.
     */
    private static function conectorDe(?object $canal, ?string $elegido): ?object
    {
        if ($canal) {
            $c = $canal->connector_id ? Conectores::fila($canal->connector_id) : null;

            return $c && self::real($c) ? $c : null;
        }
        if (! $elegido) {
            return null;
        }

        return self::sinNumero()->firstWhere('id', $elegido)
            ?? RuleError::fail('RN-CRM-01', 'Ese conector ya atiende otro número o no es de WhatsApp: vuelve a abrir la pantalla.');
    }

    private static function sinNumero()
    {
        return DB::table('integration_connectors as i')->where('i.provider', self::PROVEEDOR)->where('i.environment', 'PRODUCTION')->where('i.adapter', '<>', 'FAKE')
            ->whereNotExists(fn ($q) => $q->from('messaging_channels as m')->whereColumn('m.connector_id', 'i.id'))->orderBy('i.code')->get(['i.*']);
    }

    private static function real(object $c): bool
    {
        return $c->environment === 'PRODUCTION' && $c->adapter !== 'FAKE';
    }

    private static function webhook(string $conector): ?object
    {
        return DB::table('webhook_endpoints')->where('connector_id', $conector)->orderByRaw("CASE status WHEN 'ACTIVE' THEN 0 ELSE 1 END")->orderBy('created_at')->first();
    }

    private static function conSecreto(?object $w): bool
    {
        return $w !== null && str_starts_with((string) $w->secret_enc, 'enc:v2:');
    }

    private static function tieneToken(string $conector): bool
    {
        return Credenciales::secreto($conector, 'access_token') !== null || Credenciales::secreto($conector, 'system_user_token') !== null;
    }

    private static function credencial(string $conector, string $nombre, string $secreto, User $u): void
    {
        $vigente = DB::table('integration_credentials')->where('connector_id', $conector)->where('name', $nombre)->where('status', 'ACTIVE')->value('id');
        $vigente ? Credenciales::rotar($vigente, ['secret' => $secreto], $u)
            : Credenciales::cargar(['connector_id' => $conector, 'name' => $nombre, 'secret' => $secreto], $u);
    }

    /** «987 654 321» o «+51 987-654-321» → «+51987654321» (lo demás lo revisa CRM-07). */
    private static function numero(string $n): string
    {
        $n = preg_replace('/[\s().-]+/', '', $n) ?? '';

        return match (true) {
            (bool) preg_match('/^9\d{8}$/', $n) => "+51{$n}",
            (bool) preg_match('/^519\d{8}$/', $n) => "+{$n}",
            default => $n,
        };
    }

    /** El error de Meta, dicho para quien no es de tecnología (con el detalle original al final). */
    private static function enPalabras(string $error): string
    {
        $codigo = preg_match('/^Meta (\d+):/', $error, $m) ? (int) $m[1] : null;
        $texto = match (true) {
            $codigo === 190 => 'Meta no aceptó la clave de acceso: está mal copiada o ya venció. Genera una permanente con un «usuario del sistema».',
            $codigo === 100 => 'Meta no encontró ese «Identificador del número», o la clave de acceso no tiene permiso sobre él. Revisa que no lo hayas cambiado con el «Identificador de la cuenta».',
            in_array($codigo, [10, 200], true) => 'La clave de acceso no tiene permiso para WhatsApp: al generarla, marca los permisos de WhatsApp y dale acceso a la cuenta.',
            $codigo === null => 'no se pudo hablar con Meta. Inténtalo de nuevo en unos minutos.',
            default => 'Meta no aceptó los datos.',
        };

        return "{$texto} (Detalle: ".mb_substr($error, 0, 160).')';
    }

    private static function presentar(?object $c, ?object $i): array
    {
        $real = $i && self::real($i);
        $w = $real ? self::webhook($i->id) : null;
        $token = $real && self::tieneToken($i->id);
        $secreto = self::conSecreto($w);
        // Meta ya abrió la dirección con la frase (o ya mandó avisos).
        $verificado = $w && ((int) $w->received_count > 0 || DB::table('domain_events')->where('event_name', 'webhook_endpoint.verified')->where('aggregate_id', $w->id)->exists());
        $estado = match (true) {
            ! $c || ! $real || ! $token || ! $secreto || ! $c->external_id || $c->connection_mode === 'APP_ONLY' => 'SIN_CONECTAR',
            $i->status === 'ERROR' => 'CON_ERROR',
            $i->status !== 'ACTIVE' => 'APAGADO',
            ! $verificado => 'FALTA_META',
            default => 'CONECTADO',
        };

        return [
            'channel_id' => $c->id ?? null, 'connector_id' => $real ? $i->id : null, 'conector_nombre' => $i->name ?? null, 'prueba' => $i !== null && ! $real,
            'number' => $c->number ?? null, 'display_name' => $c->display_name ?? null, 'brand_id' => $c->brand_id ?? ($i->brand_id ?? null),
            'connection_mode' => $c && isset(self::MODOS[$c->connection_mode]) ? $c->connection_mode : null,
            'external_id' => $c->external_id ?? null, 'waba_id' => $c->waba_id ?? null, 'recording_notice_text' => $c->recording_notice_text ?? null,
            'con_token' => $token, 'con_secreto' => $secreto, 'con_frase' => $real && Credenciales::secreto($i->id, 'verify_token') !== null,
            'webhook_url' => $w ? Webhooks::url($w->token) : null, 'verificado' => $verificado, 'ultimo_aviso' => $w->last_received_at ?? null,
            'ultima_respuesta' => $real ? $i->last_ok_at : null, 'ultimo_error' => $real && $i->status === 'ERROR' ? $i->last_error : null, 'estado' => $estado,
        ];
    }
}
