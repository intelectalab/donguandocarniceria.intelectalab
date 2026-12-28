<?php

namespace App\Modulos\Crm\Services;

use App\Models\User;
use App\Modulos\Int\Services\Adaptadores;
use App\Modulos\Int\Services\Conectores;
use App\Modulos\Int\Services\Credenciales;
use App\Modulos\Int\Services\Webhooks;
use App\Support\Events;
use App\Support\RuleError;
use App\Modulos\Crm\Services\Proveedores\WhatsAppCloud;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Crypt;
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
     * Guarda, prueba con Meta y activa. Las claves en blanco conservan las guardadas. Con «copiar_de» se usan las de otro número
     * ya conectado (misma app de Meta): se copian aquí, nunca pasan por la pantalla.
     *
     * @return array{mensaje: string, conexion: array, verify_token: ?string} La frase solo vuelve si se acaba de crear o cambiar.
     */
    public static function conectar(array $d, User $u): array
    {
        $canal = ! empty($d['channel_id'])
            ? (Canales::visibles($u)->where('c.kind', 'WHATSAPP')->where('c.id', $d['channel_id'])->first(['c.*']) ?? abort(404)) : null;
        $actual = self::conectorDe($canal, $d['connector_id'] ?? null);

        [$d, $vence] = self::conClavesDe($d, $u);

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
            return DB::transaction(function () use ($canal, $actual, $d, $u, $vence) {
                $id = $actual->id ?? Conectores::crear(['provider' => self::PROVEEDOR, 'environment' => 'PRODUCTION',
                    'name' => mb_substr('WhatsApp · '.trim($d['display_name']), 0, 80), 'brand_id' => $d['brand_id']], $u->name, ['by' => $u->id])['id'];
                $webhook = self::webhook($id) ?? Conectores::crearWebhook($id, self::PROVEEDOR, false, 'CRM');

                if (! empty($d['access_token'])) {
                    self::credencial($id, 'access_token', $d['access_token'], $u, $vence);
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
                $corregida = self::dejarRecibiendo(Conectores::fila($id), $guardado['id'], $d['external_id'], $d['waba_id'] ?? null);
                if (Conectores::fila($id)->status !== 'ACTIVE') {
                    Conectores::cambiarEstado($id, true, 'Conectado desde «Conectar WhatsApp»', $u);
                }
                Conectores::reportar($id, true, null, $r['latencia']);
                Events::emit('channel.whatsapp_connected', 'messaging_channels', $guardado['id'], ['by' => $u->id, 'connector' => $id]
                    + (empty($d['copiar_de']) ? [] : ['claves_de' => $d['copiar_de']]));

                return ['mensaje' => 'WhatsApp conectado: Meta reconoció el número y la clave secreta, y la cuenta quedó enlazada.'
                    .($corregida ? ' El «Identificador de la cuenta» no era el de este número: se puso el correcto.' : ''), 'verify_token' => $frase,
                    'conexion' => self::presentar(DB::table('messaging_channels')->where('id', $guardado['id'])->first(), Conectores::fila($id))];
            });
        } catch (RuntimeException $e) {
            if ($e->getCode() !== self::FALLO) {
                throw $e;
            }
            RuleError::fail('RN-CRM-01', 'No se guardó nada: '.$e->getMessage());
        }
    }

    /**
     * Las claves del número elegido en «copiar_de», si la persona lo ve y está conectado de verdad. Devuelve los datos con las
     * claves puestas y la fecha en que vence la de acceso (la copia vence el mismo día).
     *
     * @return array{0: array, 1: ?string}
     */
    private static function conClavesDe(array $d, User $u): array
    {
        if (empty($d['copiar_de'])) {
            return [$d, null];
        }
        $c = Canales::visibles($u)->where('c.kind', 'WHATSAPP')->where('c.id', $d['copiar_de'])->first(['c.*']) ?? abort(404);
        $i = $c->connector_id ? Conectores::fila($c->connector_id) : null;
        $w = $i ? self::webhook($i->id) : null;
        if (! $i || ! self::real($i) || ! self::tieneToken($i->id) || ! self::conSecreto($w)) {
            RuleError::fail('RN-CRM-01', 'Ese número no tiene sus claves guardadas: elige otro o escribe las claves.');
        }
        $nombre = Credenciales::secreto($i->id, 'access_token') !== null ? 'access_token' : 'system_user_token';
        $vence = DB::table('integration_credentials')->where('connector_id', $i->id)->where('name', $nombre)->where('status', 'ACTIVE')->value('expires_at');

        return [['access_token' => self::token($i->id), 'app_secret' => self::secretoDe($w)] + $d, $vence];
    }

    /**
     * Lo que hace falta para recibir: que la clave secreta sea la de la app (con ella se comprueba que los avisos son de
     * Meta), que la cuenta sea la del número y que esté enlazada con la app. Devuelve si corrigió el identificador de la cuenta.
     */
    private static function dejarRecibiendo(object $i, string $canal, string $numeroId, ?string $escrita): bool
    {
        try {
            $token = self::token($i->id);
            if (! WhatsAppCloud::claveSecretaValida($i, $numeroId, $token, self::secretoDe(self::webhook($i->id)))) {
                throw new RuntimeException(self::SECRETA_MAL, self::FALLO);
            }
            $cuenta = WhatsAppCloud::cuentaDelNumero($i, $numeroId, $escrita, $token);
            if (! $cuenta) {
                throw new RuntimeException('no encontramos la cuenta de WhatsApp de ese número. Revisa el «Identificador de la cuenta» y que el usuario del sistema tenga acceso a esa cuenta en Meta.', self::FALLO);
            }
            WhatsAppCloud::enlazarCuenta($i, $cuenta);
        } catch (RuntimeException|ConnectionException $e) {
            if ($e->getCode() === self::FALLO) {
                throw $e;
            }
            throw new RuntimeException('el número responde, pero no se pudo dejar listo para recibir mensajes. Revisa que la clave de acceso tenga los permisos de WhatsApp y acceso a la cuenta. (Detalle: '.self::detalle($e).')', self::FALLO);
        }
        if ($cuenta !== $escrita) {
            DB::table('messaging_channels')->where('id', $canal)->update(['waba_id' => $cuenta, 'updated_at' => now()]);
        }

        return $escrita !== null && $cuenta !== $escrita;
    }

    /** «Probar conexión»: con lo guardado, dice si sirve para enviar y para recibir. No cambia nada en Meta. */
    public static function probar(string $canal, User $u): array
    {
        $c = Canales::visibles($u)->where('c.kind', 'WHATSAPP')->where('c.id', $canal)->first(['c.*']) ?? abort(404);
        $r = Canales::probar($canal, $u);
        $i = $c->connector_id ? Conectores::fila($c->connector_id) : null;
        if (! $r['ok'] || ! $i || ! self::real($i)) {
            return $r;
        }
        $mal = fn (string $m) => ['ok' => false, 'mensaje' => 'Puedes enviar, pero no recibir: '.$m];
        $w = self::webhook($i->id);
        if (! self::conSecreto($w)) {
            return $mal('falta la clave secreta de la aplicación.');
        }
        try {
            $token = self::token($i->id);
            if (! WhatsAppCloud::claveSecretaValida($i, (string) $c->external_id, $token, self::secretoDe($w))) {
                return $mal(self::SECRETA_MAL);
            }
            if (! $c->waba_id || WhatsAppCloud::cuentaDelNumero($i, (string) $c->external_id, $c->waba_id, $token) !== $c->waba_id || ! WhatsAppCloud::cuentaEnlazada($i, $c->waba_id)) {
                return $mal('la cuenta de WhatsApp no está enlazada con tu app. Pulsa «Probar y guardar» para enlazarla.');
            }
        } catch (RuntimeException|ConnectionException $e) {
            return $mal('Meta respondió con un error. (Detalle: '.self::detalle($e).')');
        }
        if (! self::verificado($w)) {
            return $mal('falta pegar en Meta la dirección y la frase de verificación.');
        }

        return ['ok' => true, 'mensaje' => 'Todo listo: puedes enviar y recibir mensajes.'];
    }

    private const SECRETA_MAL = 'la «Clave secreta de la aplicación» no es la de esta app. Es corta, de 32 letras y números, y no es la clave de acceso: está en tu app de Meta › Configuración › Básica.';

    /** Un corte de conexión trae en su mensaje la dirección completa, con la clave: nunca se muestra. */
    private static function detalle(\Throwable $e): string
    {
        return $e instanceof ConnectionException ? 'Meta no respondió a tiempo' : mb_substr($e->getMessage(), 0, 160);
    }

    private static function token(string $conector): string
    {
        return Credenciales::secreto($conector, 'access_token') ?? (string) Credenciales::secreto($conector, 'system_user_token');
    }

    private static function secretoDe(object $webhook): string
    {
        return Crypt::decryptString(substr((string) $webhook->secret_enc, strlen('enc:v2:')));
    }

    /**
     * Meta ya abrió la dirección con la frase (o ya mandó avisos). Cada app de Meta tiene una sola dirección: basta con la de
     * cualquiera de los números que usan la misma app (la misma clave secreta).
     */
    private static function verificado(object $w): bool
    {
        $secreto = self::conSecreto($w) ? self::secretoDe($w) : null;
        $mismos = $secreto === null ? collect([$w]) : DB::table('webhook_endpoints as w')->join('integration_connectors as i', 'i.id', '=', 'w.connector_id')
            ->where('i.provider', self::PROVEEDOR)->where('i.environment', 'PRODUCTION')->where('w.status', 'ACTIVE')->where('w.secret_enc', 'like', 'enc:v2:%')
            ->get(['w.id', 'w.secret_enc', 'w.received_count'])->filter(fn ($x) => $x->id === $w->id || hash_equals($secreto, self::secretoDe($x)));

        return $mismos->contains(fn ($x) => (int) $x->received_count > 0)
            || DB::table('domain_events')->where('event_name', 'webhook_endpoint.verified')->whereIn('aggregate_id', $mismos->pluck('id'))->exists();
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

    private static function credencial(string $conector, string $nombre, string $secreto, User $u, ?string $vence = null): void
    {
        $vigente = DB::table('integration_credentials')->where('connector_id', $conector)->where('name', $nombre)->where('status', 'ACTIVE')->value('id');
        $vigente ? Credenciales::rotar($vigente, ['secret' => $secreto, 'expires_at' => $vence], $u)
            : Credenciales::cargar(['connector_id' => $conector, 'name' => $nombre, 'secret' => $secreto, 'expires_at' => $vence], $u);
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
        $verificado = $w && self::verificado($w);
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
            'miembros' => $c ? DB::table('channel_members')->where('channel_id', $c->id)->where('active', true)->count() : 0,
            'ultima_respuesta' => $real ? $i->last_ok_at : null, 'ultimo_error' => $real && $i->status === 'ERROR' ? $i->last_error : null, 'estado' => $estado,
        ];
    }
}
