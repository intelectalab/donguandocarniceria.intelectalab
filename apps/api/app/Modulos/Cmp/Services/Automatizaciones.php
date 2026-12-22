<?php

namespace App\Modulos\Cmp\Services;

use App\Models\User;
use App\Modulos\Canales\Soporte as S;
use App\Modulos\Crm\Services\Mensajes;
use App\Modulos\Crm\Services\Plantillas as PlantillasWhatsapp;
use App\Support\Events;
use App\Support\RuleError;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * CMP · motor de automatizaciones (paquete de gerencia del 19/12/2026, documento 01, cambio 4).
 *
 * Un flujo es «cuando pasa esto, espera tanto, si se cumple aquello, haz esto». El disparador es un evento que el
 * sistema ya guarda en domain_events y que lleva a un cliente; los pasos van en orden:
 *   esperar   {horas}                                   el cliente queda en espera y el flujo sigue a la hora.
 *   condicion {regla, segmento_id?, etiqueta?,          si no se cumple, el cliente sale del flujo o (si_no = saltar)
 *              si_no, ir_al_paso?}                      sigue en un paso de más abajo: así se arman dos caminos.
 *   enviar    {canal, texto?, plantilla_whatsapp_id?,   AUTO = por WhatsApp si su conversación está abierta (no se
 *              plantilla_correo_id?}                    cobra como plantilla), si no por correo.
 *   tarea     {nota, vence_horas, asignar, usuario_id?} una tarea de seguimiento para la vendedora.
 *   etiqueta  {etiqueta}                                le pone una etiqueta al cliente (customer_tags).
 *   segmento  {segmento_id}                             lo agrega a un segmento de lista fija.
 *   fin       {}                                        termina el flujo ahí (cierra el camino «si cumple»).
 *
 * RN-CMP-25 a 29. Los frenos de las campañas valen igual (no se saltan por ser automáticos): consentimiento del canal y
 * de la marca, tope de mensajes de marketing por semana (cmp_max_marketing_per_week, contando campañas y
 * automatizaciones), lista de supresión del correo y costo registrado. Y uno propio: no manda de madrugada
 * (cmp_automation_quiet_from / _to, de 21:00 a 8:00 por defecto): lo deja para las 8.
 */
class Automatizaciones
{
    public const ESTADOS = ['DRAFT' => 'Borrador', 'ACTIVE' => 'Activa', 'PAUSED' => 'Pausada', 'ARCHIVED' => 'Archivada'];

    /**
     * Disparadores: los eventos de domain_events que llevan a un cliente (paquete de gerencia, cambio 4.1), con la tabla
     * del agregado y para qué sirven. Los que no tienen marca (un cliente nuevo, una entrega en consignación) entran a
     * los flujos de cualquier marca.
     */
    public const DISPARADORES = [
        'conversation.closed' => ['Se cerró una conversación', 'conversations', 'El chat se cerró (atendido o sin respuesta). Sirve para el seguimiento a las 12 y 24 horas.'],
        'order.confirmed' => ['Se confirmó un pedido', 'sales_orders', 'El pedido pasó a confirmado. Sirve para la confirmación con la fecha estimada.'],
        'order.delivered_pod' => ['Se entregó un pedido', 'sales_orders', 'El repartidor marcó el pedido como entregado. Sirve para la encuesta o el agradecimiento.'],
        'order.not_delivered' => ['No se pudo entregar un pedido', 'sales_orders', 'El repartidor no lo pudo entregar. Sirve para avisarle al cliente y reprogramar.'],
        'order.cancelled' => ['Se canceló un pedido', 'sales_orders', 'El pedido se canceló. Sirve para recuperarlo a los 3 días.'],
        'customer.created' => ['Se registró un cliente nuevo', 'customers', 'Un cliente nuevo en el sistema (de cualquier marca). Sirve para la bienvenida.'],
        'coupon.redeemed' => ['Usó un cupón', 'coupon_redemptions', 'El cliente usó un cupón en un pedido. Sirve para agradecerle y darle el siguiente.'],
        'survey.answered' => ['Respondió la encuesta de entrega', 'delivery_surveys', 'Se registró su calificación. Con la condición «calificó con 3 o menos», sirve para avisar a supervisión.'],
        'web_order.received' => ['Llegó un pedido de la tienda web', 'web_order_inbox', 'Entró un pedido de la tienda en línea. Sirve para confirmarle que lo recibimos.'],
        'consignment.delivered' => ['Se entregó mercadería en consignación', 'consignment_deliveries', 'Se dejó mercadería en un punto de consignación. Sirve para recordarle la liquidación.'],
    ];

    public const PASOS = ['esperar' => 'Esperar', 'condicion' => 'Condición', 'enviar' => 'Enviar mensaje', 'tarea' => 'Crear tarea',
        'etiqueta' => 'Poner etiqueta', 'segmento' => 'Agregar a un segmento', 'fin' => 'Terminar el flujo'];

    public const CONDICIONES = [
        'sin_pedido' => 'No hizo un pedido desde que entró al flujo',
        'no_respondio' => 'No escribió a la marca desde que entró al flujo',
        'en_segmento' => 'Está en un segmento',
        'tiene_correo' => 'Tiene correo registrado',
        'tiene_etiqueta' => 'Tiene una etiqueta',
        'encuesta_baja' => 'Calificó la entrega con 3 o menos',
    ];

    /** Qué pasa si la condición no se cumple. */
    public const SI_NO = ['salir' => 'Sale del flujo', 'saltar' => 'Sigue en otro paso de más abajo'];

    public const CANALES = ['AUTO' => 'WhatsApp si su conversación está abierta; si no, correo', 'WHATSAPP' => 'WhatsApp', 'EMAIL' => 'Correo'];

    public const ASIGNAR = ['responsable' => 'Quien lo atendió (chat, pedido o su vendedora)', 'usuario' => 'Una persona elegida'];

    public const RESULTADOS = [
        'MET' => 'Cumplió', 'NOT_MET' => 'No cumplió', 'DONE' => 'Hecho', 'SENT' => 'Enviado', 'DELIVERED' => 'Entregado', 'READ' => 'Leído',
        'FAILED' => 'Falló', 'SKIPPED_CONSENT' => 'Sin consentimiento', 'SKIPPED_FREQUENCY' => 'Tope de la semana', 'SKIPPED_NO_CHANNEL' => 'Sin canal para escribirle',
        'SKIPPED_NO_EMAIL' => 'Sin correo', 'SKIPPED_SUPPRESSED' => 'Correo en la lista de supresión',
    ];

    public const MAX_PASOS = 20;

    /* ------------------------------------------------------------ armar el flujo */

    /** Valida y limpia los pasos (RN-CMP-25). Devuelve la lista lista para guardar; con $avisos no frena, junta lo que falta. */
    public static function normalizar(mixed $pasos, string $brandId, ?string $disparador = null): array
    {
        is_array($pasos) || RuleError::fail('RN-CMP-25', 'Los pasos no tienen el formato esperado.');
        $pasos = array_values($pasos);
        count($pasos) <= self::MAX_PASOS || RuleError::fail('RN-CMP-25', 'Un flujo tiene como máximo '.self::MAX_PASOS.' pasos.');
        $limpios = [];
        foreach ($pasos as $i => $p) {
            $n = $i + 1;
            $p = is_array($p) ? $p : [];
            $falla = fn (string $m) => RuleError::fail('RN-CMP-25', "Paso {$n}: {$m}");
            $tipo = (string) ($p['tipo'] ?? '');
            $limpios[] = match ($tipo) {
                'esperar' => (function () use ($p, $falla) {
                    $h = filter_var($p['horas'] ?? null, FILTER_VALIDATE_INT);
                    ($h !== false && $h >= 1 && $h <= 720) || $falla('la espera va de 1 a 720 horas (30 días).');

                    return ['tipo' => 'esperar', 'horas' => $h];
                })(),
                'condicion' => (function () use ($p, $falla, $brandId, $disparador) {
                    $regla = (string) ($p['regla'] ?? '');
                    isset(self::CONDICIONES[$regla]) || $falla('elige qué condición revisar.');
                    $siNo = (string) ($p['si_no'] ?? 'salir');
                    isset(self::SI_NO[$siNo]) || $falla('elige qué pasa si no se cumple.');
                    $x = ['tipo' => 'condicion', 'regla' => $regla, 'si_no' => $siNo, 'ir_al_paso' => $siNo === 'saltar' ? filter_var($p['ir_al_paso'] ?? null, FILTER_VALIDATE_INT) : null];
                    if ($regla === 'tiene_etiqueta') {
                        $x['etiqueta'] = Etiquetas::normalizar($p['etiqueta'] ?? '') ?? $falla('escribe la etiqueta que debe tener.');
                    }
                    if ($regla === 'encuesta_baja' && $disparador !== 'survey.answered') {
                        $falla('«calificó la entrega con 3 o menos» solo sirve cuando el flujo se dispara al responder la encuesta.');
                    }
                    if ($regla === 'en_segmento') {
                        $seg = (string) ($p['segmento_id'] ?? '');
                        Str::isUuid($seg) && DB::table('customer_segments')->where('id', $seg)->where(fn ($w) => $w->whereNull('brand_id')->orWhere('brand_id', $brandId))->exists()
                            || $falla('elige un segmento de la marca.');
                        $x['segmento_id'] = $seg;
                    }

                    return $x;
                })(),
                'enviar' => (function () use ($p, $falla, $brandId) {
                    $canal = (string) ($p['canal'] ?? '');
                    isset(self::CANALES[$canal]) || $falla('elige por dónde enviar.');
                    $texto = trim(str_replace("\r", '', mb_substr((string) ($p['texto'] ?? ''), 0, 1000))) ?: null;
                    $wa = (string) ($p['plantilla_whatsapp_id'] ?? '') ?: null;
                    $correo = (string) ($p['plantilla_correo_id'] ?? '') ?: null;
                    if ($wa !== null) {
                        Str::isUuid($wa) && DB::table('message_templates')->where('id', $wa)->where(fn ($w) => $w->whereNull('brand_id')->orWhere('brand_id', $brandId))->exists()
                            || $falla('la plantilla de WhatsApp no es de la marca.');
                    }
                    if ($correo !== null) {
                        Str::isUuid($correo) && DB::table('email_templates')->where('id', $correo)->where('brand_id', $brandId)->where('status', '<>', 'ARCHIVED')->exists()
                            || $falla('la plantilla de correo no es de la marca o está archivada.');
                    }
                    if ($canal === 'EMAIL') {
                        $correo || $falla('elige la plantilla de correo.');
                        $texto = $wa = null;
                    } elseif ($canal === 'WHATSAPP') {
                        ($texto || $wa) || $falla('escribe el mensaje (para la conversación abierta) o elige una plantilla aprobada (para fuera de ella).');
                        $correo = null;
                    } else {
                        $texto || $falla('escribe el mensaje que sale por WhatsApp cuando la conversación está abierta.');
                        $correo || $falla('elige la plantilla de correo para cuando la conversación no está abierta.');
                        $wa = null;
                    }

                    return ['tipo' => 'enviar', 'canal' => $canal, 'texto' => $texto, 'plantilla_whatsapp_id' => $wa, 'plantilla_correo_id' => $correo];
                })(),
                'tarea' => (function () use ($p, $falla) {
                    $nota = trim(mb_substr((string) ($p['nota'] ?? ''), 0, 255));
                    $nota !== '' || $falla('escribe qué tiene que hacer la vendedora.');
                    $h = filter_var($p['vence_horas'] ?? 24, FILTER_VALIDATE_INT);
                    ($h !== false && $h >= 1 && $h <= 168) || $falla('la tarea vence entre 1 y 168 horas (7 días).');
                    $asignar = (string) ($p['asignar'] ?? 'responsable');
                    isset(self::ASIGNAR[$asignar]) || $falla('elige a quién se le asigna.');
                    $x = ['tipo' => 'tarea', 'nota' => $nota, 'vence_horas' => $h, 'asignar' => $asignar, 'usuario_id' => null];
                    if ($asignar === 'usuario') {
                        $u = (string) ($p['usuario_id'] ?? '');
                        Str::isUuid($u) && DB::table('users')->where('id', $u)->where('status', 'ACTIVE')->exists() || $falla('elige a una persona activa.');
                        $x['usuario_id'] = $u;
                    }

                    return $x;
                })(),
                'etiqueta' => ['tipo' => 'etiqueta', 'etiqueta' => Etiquetas::normalizar($p['etiqueta'] ?? '') ?? $falla('escribe la etiqueta.')],
                'segmento' => (function () use ($p, $falla, $brandId) {
                    $seg = (string) ($p['segmento_id'] ?? '');
                    Str::isUuid($seg) && DB::table('customer_segments')->where('id', $seg)->where('segment_type', 'STATIC')->where('status', 'ACTIVE')
                        ->where(fn ($w) => $w->whereNull('brand_id')->orWhere('brand_id', $brandId))->exists()
                        || $falla('elige un segmento de lista fija de la marca (los dinámicos se arman solos con sus reglas).');

                    return ['tipo' => 'segmento', 'segmento_id' => $seg];
                })(),
                'fin' => ['tipo' => 'fin'],
                default => $falla('tipo de paso no válido.'),
            };
        }
        // Los saltos van siempre hacia abajo (sin vueltas) y a un paso que existe.
        $total = count($limpios);
        foreach ($limpios as $i => $p) {
            if ($p['tipo'] === 'condicion' && $p['si_no'] === 'saltar') {
                $n = $i + 1;
                $ir = $p['ir_al_paso'];
                ($ir !== false && $ir !== null && $ir >= $n + 2 && $ir <= $total)
                    || RuleError::fail('RN-CMP-25', "Paso {$n}: si no se cumple, elige un paso de más abajo (del ".($n + 2)." al {$total}) para seguir.");
            }
        }

        return $limpios;
    }

    public static function guardar(array $d, ?string $id, User $quien): object
    {
        return S::base(fn () => DB::transaction(function () use ($d, $id, $quien) {
            $actual = $id ? (DB::table('automations')->where('id', $id)->lockForUpdate()->first() ?? abort(404)) : null;
            $actual && $actual->status !== 'DRAFT' && RuleError::fail('RN-CMP-26', 'Solo se edita un flujo en borrador: páusalo y duplícalo para cambiarlo.');
            $marca = $actual->brand_id ?? ($d['brand_id'] ?? null);
            $marca && DB::table('brands')->where('id', $marca)->exists() || RuleError::fail('RN-CMP-25', 'Elige la marca.');
            $nombre = trim(mb_substr((string) ($d['name'] ?? ''), 0, 120));
            $nombre !== '' || RuleError::fail('RN-CMP-25', 'Ponle nombre al flujo.');
            isset(self::DISPARADORES[$d['trigger_event'] ?? '']) || RuleError::fail('RN-CMP-25', 'Elige qué lo dispara.');
            $reingreso = (int) ($d['reentry_days'] ?? 30);
            ($reingreso >= 0 && $reingreso <= 365) || RuleError::fail('RN-CMP-25', 'Los días para volver a entrar van de 0 a 365.');
            $fila = ['name' => $nombre, 'trigger_event' => $d['trigger_event'], 'reentry_days' => $reingreso,
                'steps' => json_encode(self::normalizar($d['steps'] ?? [], $marca, $d['trigger_event']), JSON_UNESCAPED_UNICODE), 'updated_at' => now()];
            if ($actual) {
                DB::table('automations')->where('id', $actual->id)->update($fila);
                $id = $actual->id;
            } else {
                $id = DB::table('automations')->insertGetId($fila + ['brand_id' => $marca, 'code' => S::numero('automations', 'AUT-', 4, 'code'), 'status' => 'DRAFT',
                    'created_by' => $quien->id, 'created_at' => now(), 'history' => S::historial(null, self::entrada('DRAFT', $quien))], 'id');
                Events::emit('automation.created', 'automations', $id, ['brand_id' => $marca, 'trigger' => $d['trigger_event']]);
            }

            return self::fila($id);
        }));
    }

    /**
     * RN-CMP-27: activar. Un flujo activo manda solo, sin que nadie lo apruebe cada vez: se revisa que tenga una acción
     * y que sus plantillas sigan vigentes. Solo cuenta lo que pase desde ahora.
     */
    public static function activar(string $id, User $quien): object
    {
        return DB::transaction(function () use ($id, $quien) {
            $a = DB::table('automations')->where('id', $id)->lockForUpdate()->first() ?? abort(404);
            in_array($a->status, ['DRAFT', 'PAUSED'], true) || RuleError::fail('RN-CMP-27', 'Solo se activa un flujo en borrador o pausado.');
            $pasos = json_decode((string) $a->steps, true) ?: [];
            collect($pasos)->whereIn('tipo', ['enviar', 'tarea', 'etiqueta', 'segmento'])->isNotEmpty()
                || RuleError::fail('RN-CMP-27', 'Agrega al menos un paso que haga algo: enviar un mensaje, crear una tarea, poner una etiqueta o agregar a un segmento.');
            foreach ($pasos as $i => $p) {
                if (($p['tipo'] ?? '') === 'segmento' && DB::table('customer_segments')->where('id', $p['segmento_id'])->value('status') !== 'ACTIVE') {
                    RuleError::fail('RN-CMP-27', 'Paso '.($i + 1).': el segmento ya no está activo.');
                }
                if (($p['tipo'] ?? '') !== 'enviar') {
                    continue;
                }
                if ($p['plantilla_correo_id']) {
                    DB::table('email_templates')->where('id', $p['plantilla_correo_id'])->value('status') === 'ACTIVE'
                        || RuleError::fail('RN-CMP-27', 'Paso '.($i + 1).': activa antes la plantilla de correo.');
                }
                if ($p['plantilla_whatsapp_id']) {
                    DB::table('message_templates')->where('id', $p['plantilla_whatsapp_id'])->value('provider_status') === 'APPROVED'
                        || RuleError::fail('RN-CMP-27', 'Paso '.($i + 1).': la plantilla de WhatsApp todavía no está aprobada por Meta.');
                }
            }
            // Al activar o reanudar se lee desde el último evento que hay: lo que pasó mientras no estaba activo no la dispara.
            DB::table('automations')->where('id', $id)->update(['status' => 'ACTIVE', 'cursor_event_id' => (int) DB::table('domain_events')->max('id'),
                'activated_at' => $a->activated_at ?? now(), 'history' => S::historial($a->history, self::entrada('ACTIVE', $quien)), 'updated_at' => now()]);
            Events::emit('automation.activated', 'automations', $id, ['by' => $quien->id, 'resumed' => $a->status === 'PAUSED']);

            return self::fila($id);
        });
    }

    /** Pausar: no entran clientes nuevos y los que están dentro esperan donde van hasta que se reanude. */
    public static function pausar(string $id, User $quien): object
    {
        return self::cambiar($id, ['ACTIVE'], 'PAUSED', $quien, 'Solo se pausa un flujo activo.');
    }

    /** Archivar: los clientes que estaban dentro salen del flujo. */
    public static function archivar(string $id, User $quien): object
    {
        return DB::transaction(function () use ($id, $quien) {
            $a = self::cambiar($id, ['DRAFT', 'ACTIVE', 'PAUSED'], 'ARCHIVED', $quien, 'El flujo ya está archivado.');
            DB::table('automation_runs')->where('automation_id', $id)->where('status', 'WAITING')
                ->update(['status' => 'STOPPED', 'stop_reason' => 'ARCHIVED', 'next_at' => null, 'finished_at' => now(), 'updated_at' => now()]);

            return $a;
        });
    }

    public static function duplicar(string $id, User $quien): object
    {
        return DB::transaction(function () use ($id, $quien) {
            $a = DB::table('automations')->where('id', $id)->first() ?? abort(404);
            $nuevo = DB::table('automations')->insertGetId(['brand_id' => $a->brand_id, 'code' => S::numero('automations', 'AUT-', 4, 'code'), 'status' => 'DRAFT',
                'name' => mb_substr($a->name.' (copia)', 0, 120), 'trigger_event' => $a->trigger_event, 'steps' => $a->steps, 'reentry_days' => $a->reentry_days,
                'created_by' => $quien->id, 'created_at' => now(), 'updated_at' => now(), 'history' => S::historial(null, self::entrada('DRAFT', $quien, "Copia de {$a->code}"))], 'id');
            Events::emit('automation.created', 'automations', $nuevo, ['brand_id' => $a->brand_id, 'copy_of' => $id]);

            return self::fila($nuevo);
        });
    }

    private static function cambiar(string $id, array $desde, string $a, User $quien, string $error): object
    {
        return DB::transaction(function () use ($id, $desde, $a, $quien, $error) {
            $x = DB::table('automations')->where('id', $id)->lockForUpdate()->first() ?? abort(404);
            in_array($x->status, $desde, true) || RuleError::fail('RN-CMP-27', $error);
            DB::table('automations')->where('id', $id)->update(['status' => $a, 'history' => S::historial($x->history, self::entrada($a, $quien)), 'updated_at' => now()]);
            Events::emit('automation.'.strtolower($a === 'PAUSED' ? 'paused' : 'archived'), 'automations', $id, ['by' => $quien->id]);

            return self::fila($id);
        });
    }

    private static function entrada(string $estado, User $quien, ?string $nota = null): array
    {
        return array_filter(['status' => $estado, 'at' => now()->toIso8601String(), 'by' => $quien->id, 'by_name' => $quien->name, 'note' => $nota]);
    }

    public static function fila(string $id): object
    {
        $a = DB::table('automations')->where('id', $id)->first() ?? abort(404);
        $a->steps = json_decode((string) $a->steps, true) ?: [];
        $a->history = json_decode((string) $a->history, true) ?: [];

        return $a;
    }

    /* ------------------------------------------------------------ el motor (cada minuto, dentro de la empresa ya fijada) */

    /** Mete a los clientes de los eventos nuevos y avanza a los que les toca. Devuelve [entraron, pasos hechos]. */
    public static function correr(?Carbon $ahora = null): array
    {
        // Las fechas van a la base sin zona: siempre en la de la app, como now().
        $ahora = ($ahora ?? now())->copy()->setTimezone(config('app.timezone'));
        $entraron = 0;
        foreach (DB::table('automations')->where('status', 'ACTIVE')->orderBy('code')->get() as $a) {
            $entraron += self::leerEventos($a, $ahora);
        }
        $hechos = 0;
        $ids = DB::table('automation_runs as r')->join('automations as a', 'a.id', '=', 'r.automation_id')->where('a.status', 'ACTIVE')
            ->where('r.status', 'WAITING')->where('r.next_at', '<=', $ahora)->orderBy('r.next_at')->limit(300)->pluck('r.id');
        foreach ($ids as $id) {
            $hechos += self::avanzar($id, $ahora);
        }

        return [$entraron, $hechos];
    }

    /**
     * Los eventos del disparador desde el último leído. Deja dos minutos de margen: un evento se guarda dentro de la
     * transacción de su cambio y puede aparecer con un número menor que otro ya leído.
     */
    private static function leerEventos(object $a, Carbon $ahora): int
    {
        return DB::transaction(function () use ($a, $ahora) {
            $a = DB::table('automations')->where('id', $a->id)->lockForUpdate()->first();
            if ($a->status !== 'ACTIVE') {
                return 0;
            }
            $evs = DB::table('domain_events')->where('event_name', $a->trigger_event)->where('id', '>', (int) $a->cursor_event_id)
                ->where('occurred_at', '<=', $ahora->copy()->subMinutes(2))->orderBy('id')->limit(500)->get(['id', 'event_name', 'aggregate_type', 'aggregate_id']);
            $n = 0;
            foreach ($evs as $ev) {
                $n += self::entrar($a, $ev, $ahora) ? 1 : 0;
            }
            if ($evs->isNotEmpty()) {
                DB::table('automations')->where('id', $a->id)->update(['cursor_event_id' => $evs->last()->id]);
            }

            return $n;
        });
    }

    /** RN-CMP-28: el cliente del evento entra al flujo si es de la marca, no está ya dentro y no entró en los últimos días. */
    private static function entrar(object $a, object $ev, Carbon $ahora): bool
    {
        $ctx = self::contexto($ev);
        if (! $ctx || ($ctx['brand_id'] !== null && $ctx['brand_id'] !== $a->brand_id)) {
            return false;
        }
        $c = DB::table('customers')->where('id', $ctx['customer_id'])->first(['id', 'full_name', 'status', 'merged_into_id']);
        if (! $c || $c->merged_into_id || $c->status === 'BLOCKED' || str_starts_with(mb_strtolower((string) $c->full_name), 'clientes varios')) {
            return false;
        }
        $dentro = DB::table('automation_runs')->where('automation_id', $a->id)->where('customer_id', $c->id)
            ->where(fn ($w) => $w->where('status', 'WAITING')->when($a->reentry_days > 0, fn ($q) => $q->orWhere('entered_at', '>=', $ahora->copy()->subDays($a->reentry_days))))
            ->exists();
        if ($dentro) {
            return false;
        }

        return DB::table('automation_runs')->insertOrIgnore([
            'automation_id' => $a->id, 'customer_id' => $c->id, 'brand_id' => $a->brand_id, 'event_id' => $ev->id, 'event_name' => $ev->event_name,
            'source_type' => $ev->aggregate_type, 'source_id' => $ev->aggregate_id, 'conversation_id' => $ctx['conversation_id'], 'order_id' => $ctx['order_id'],
            'step_index' => 0, 'status' => 'WAITING', 'next_at' => $ahora, 'entered_at' => $ahora, 'created_at' => $ahora, 'updated_at' => $ahora,
        ]) > 0;
    }

    /** Cliente, marca, conversación y pedido del evento. */
    private static function contexto(object $ev): ?array
    {
        if (! $ev->aggregate_id) {
            return null;
        }
        if ($ev->aggregate_type === 'conversations') {
            $cv = DB::table('conversations')->where('id', $ev->aggregate_id)->first(['id', 'customer_id', 'brand_id']);

            return $cv && $cv->customer_id ? ['customer_id' => $cv->customer_id, 'brand_id' => $cv->brand_id, 'conversation_id' => $cv->id, 'order_id' => null] : null;
        }
        $pedido = function (?string $orderId, ?string $customerId = null, ?string $brandId = null): ?array {
            $o = $orderId ? DB::table('sales_orders')->where('id', $orderId)->first(['id', 'customer_id', 'brand_id', 'conversation_id']) : null;
            $cliente = $customerId ?? $o?->customer_id;
            if (! $cliente) {
                return null;
            }

            return ['customer_id' => $cliente, 'brand_id' => $brandId ?? $o?->brand_id, 'order_id' => $o?->id,
                'conversation_id' => $o ? ($o->conversation_id ?? DB::table('conversation_orders')->where('order_id', $o->id)->value('conversation_id')) : null];
        };
        $id = $ev->aggregate_id;

        return match ($ev->aggregate_type) {
            'sales_orders' => $pedido($id),
            'customers' => DB::table('customers')->where('id', $id)->exists() ? ['customer_id' => $id, 'brand_id' => null, 'conversation_id' => null, 'order_id' => null] : null,
            'coupon_redemptions' => ($x = DB::table('coupon_redemptions')->where('id', $id)->first(['customer_id', 'order_id'])) ? $pedido($x->order_id, $x->customer_id) : null,
            'delivery_surveys' => ($x = DB::table('delivery_surveys')->where('id', $id)->first(['customer_id', 'order_id', 'brand_id'])) ? $pedido($x->order_id, $x->customer_id, $x->brand_id) : null,
            'web_order_inbox' => ($x = DB::table('web_order_inbox as w')->join('web_stores as s', 's.id', '=', 'w.store_id')->where('w.id', $id)->first(['w.customer_id', 'w.order_ids', 's.brand_id']))
                ? $pedido((json_decode((string) $x->order_ids, true) ?: [])[0] ?? null, $x->customer_id, $x->brand_id) : null,
            'consignment_deliveries' => ($x = DB::table('consignment_deliveries as d')->join('consignment_points as p', 'p.id', '=', 'd.point_id')->where('d.id', $id)->value('p.customer_id'))
                ? ['customer_id' => $x, 'brand_id' => null, 'conversation_id' => null, 'order_id' => null] : null,
            default => null,
        };
    }

    /** Avanza a un cliente desde el paso en que va hasta la próxima espera o el final. Devuelve los pasos hechos. */
    private static function avanzar(string $runId, Carbon $ahora): int
    {
        return DB::transaction(function () use ($runId, $ahora) {
            $r = DB::table('automation_runs')->where('id', $runId)->where('status', 'WAITING')->lock('FOR UPDATE SKIP LOCKED')->first();
            if (! $r || Carbon::parse($r->next_at)->gt($ahora)) {
                return 0;
            }
            $a = DB::table('automations')->where('id', $r->automation_id)->first();
            if ($a->status !== 'ACTIVE') {
                return 0;
            }
            $pasos = json_decode((string) $a->steps, true) ?: [];
            $hechos = 0;
            for ($i = (int) $r->step_index; $i < count($pasos); $i++) {
                $p = $pasos[$i];
                if ($p['tipo'] === 'esperar') {
                    self::seguir($r->id, $i + 1, $ahora->copy()->addHours((int) $p['horas']));

                    return $hechos;
                }
                if ($p['tipo'] === 'enviar' && ($despues = self::fueraDeHora($ahora))) {
                    self::seguir($r->id, $i, $despues);

                    return $hechos;
                }
                if ($p['tipo'] === 'fin') {
                    break;
                }
                $hechos++;
                if ($p['tipo'] === 'condicion') {
                    $si = self::cumple($p, $r);
                    $saltar = ! $si && ($p['si_no'] ?? 'salir') === 'saltar' && ($p['ir_al_paso'] ?? 0) > $i + 1;
                    self::registrar($r, $i, 'condicion', $si ? 'MET' : 'NOT_MET', self::CONDICIONES[$p['regla']].($p['regla'] === 'tiene_etiqueta' ? " «{$p['etiqueta']}»" : '')
                        .($saltar ? " · sigue en el paso {$p['ir_al_paso']}" : ''));
                    if ($saltar) {
                        $i = (int) $p['ir_al_paso'] - 2;   // el for suma uno: sigue en ese paso

                        continue;
                    }
                    if (! $si) {
                        DB::table('automation_runs')->where('id', $r->id)->update(['status' => 'STOPPED', 'stop_reason' => 'CONDITION_NOT_MET', 'step_index' => $i,
                            'next_at' => null, 'finished_at' => $ahora, 'updated_at' => now()]);

                        return $hechos;
                    }
                } elseif ($p['tipo'] === 'enviar') {
                    self::enviar($a, $r, $i, $p, $ahora);
                } elseif ($p['tipo'] === 'tarea') {
                    self::tarea($r, $i, $p, $ahora);
                } elseif ($p['tipo'] === 'etiqueta') {
                    $puesta = Etiquetas::poner($r->customer_id, $p['etiqueta'], 'AUTOMATION', $r->automation_id);
                    self::registrar($r, $i, 'etiqueta', 'DONE', ($puesta ? 'Etiqueta puesta: ' : 'Ya tenía la etiqueta: ').$p['etiqueta']);
                } elseif ($p['tipo'] === 'segmento') {
                    self::alSegmento($r, $i, $p['segmento_id']);
                }
            }
            DB::table('automation_runs')->where('id', $r->id)->update(['status' => 'DONE', 'step_index' => count($pasos), 'next_at' => null, 'finished_at' => $ahora, 'updated_at' => now()]);

            return $hechos;
        });
    }

    private static function seguir(string $runId, int $paso, Carbon $cuando): void
    {
        DB::table('automation_runs')->where('id', $runId)->update(['step_index' => $paso, 'next_at' => $cuando, 'updated_at' => now()]);
    }

    /** No se manda de madrugada: devuelve cuándo mandar (hoy o mañana a la hora de inicio, en Lima) o null si ya se puede. */
    public static function fueraDeHora(Carbon $ahora): ?Carbon
    {
        $desde = (int) S::num('cmp_automation_quiet_to', 8);
        $hasta = (int) S::num('cmp_automation_quiet_from', 21);
        $lima = $ahora->copy()->setTimezone('America/Lima');
        if ($lima->hour >= $desde && $lima->hour < $hasta) {
            return null;
        }
        $cuando = $lima->copy()->setTime($desde, 0);

        return ($lima->hour >= $hasta ? $cuando->addDay() : $cuando)->setTimezone(config('app.timezone'));
    }

    private static function cumple(array $p, object $r): bool
    {
        return match ($p['regla']) {
            'sin_pedido' => ! DB::table('sales_orders')->where('customer_id', $r->customer_id)->where('created_at', '>', $r->entered_at)
                ->whereNotIn('status', ['CANCELLED', 'DRAFT'])->when($r->order_id, fn ($q, $o) => $q->where('id', '<>', $o))->exists(),
            'no_respondio' => ! DB::table('conversation_messages as m')->join('conversations as c', 'c.id', '=', 'm.conversation_id')
                ->where('c.customer_id', $r->customer_id)->where('c.brand_id', $r->brand_id)->where('m.direction', 'IN')->where('m.created_at', '>', $r->entered_at)->exists(),
            'en_segmento' => DB::table('customer_segment_members')->where('segment_id', $p['segmento_id'] ?? null)->where('customer_id', $r->customer_id)->exists(),
            'tiene_correo' => Correo::normalizar(DB::table('customers')->where('id', $r->customer_id)->value('email')) !== null,
            'tiene_etiqueta' => Etiquetas::tiene($r->customer_id, (string) ($p['etiqueta'] ?? '')),
            // La encuesta del evento (o, si el flujo no entró por una, la última del cliente): servicio o producto con 3 o menos.
            'encuesta_baja' => (bool) DB::table('delivery_surveys')->where($r->source_type === 'delivery_surveys' ? ['id' => $r->source_id] : ['customer_id' => $r->customer_id])
                ->whereNotNull('answered_at')->orderByDesc('answered_at')
                ->first([DB::raw('(coalesce(rating_service, 5) <= 3 OR coalesce(rating_product, 5) <= 3) AS baja')])?->baja,
            default => false,
        };
    }

    private static function registrar(object $r, int $i, string $tipo, string $estado, ?string $detalle = null, array $extra = []): string
    {
        return DB::table('automation_actions')->insertGetId(array_merge(['run_id' => $r->id, 'automation_id' => $r->automation_id, 'customer_id' => $r->customer_id,
            'step_index' => $i, 'step_type' => $tipo, 'status' => $estado, 'detail' => $detalle ? mb_substr($detalle, 0, 255) : null, 'created_at' => now(), 'updated_at' => now()], $extra), 'id');
    }

    /** RN-CMP-29: un paso de envío pasa por los mismos frenos que una campaña. */
    private static function enviar(object $a, object $r, int $i, array $p, Carbon $ahora): void
    {
        $cv = self::conversacion($r);
        $abierta = $cv && $cv->service_window_expires_at && Carbon::parse($cv->service_window_expires_at)->gt($ahora);
        $canal = match ($p['canal']) {
            'AUTO' => $abierta ? 'WHATSAPP' : 'EMAIL',
            default => $p['canal'],
        };
        if (! Audiencia::tieneConsentimiento($r->customer_id, $r->brand_id, $canal)) {
            self::registrar($r, $i, 'enviar', 'SKIPPED_CONSENT', 'Sin consentimiento de '.($canal === 'EMAIL' ? 'correo' : 'WhatsApp').' para la marca', ['channel' => $canal]);

            return;
        }
        $max = (int) S::num('cmp_max_marketing_per_week', 2);
        $semana = Audiencia::enLaSemana($ahora->copy()->setTimezone('America/Lima')->toDateString(), [$r->customer_id])[$r->customer_id] ?? 0;
        if ($semana >= $max) {
            self::registrar($r, $i, 'enviar', 'SKIPPED_FREQUENCY', "Ya recibió {$semana} mensajes de marketing esta semana (máximo {$max})", ['channel' => $canal]);

            return;
        }
        $canal === 'EMAIL' ? self::porCorreo($a, $r, $i, $p) : self::porWhatsapp($r, $i, $p, $cv, $abierta);
    }

    /** La conversación de WhatsApp del flujo o, si no, la última del cliente con la marca. */
    private static function conversacion(object $r): ?object
    {
        $q = DB::table('conversations as c')->join('messaging_channels as ch', 'ch.id', '=', 'c.channel_id')->where('ch.kind', 'WHATSAPP')
            ->where('ch.connection_mode', '<>', 'APP_ONLY')->where('c.customer_id', $r->customer_id)->where('c.brand_id', $r->brand_id);

        return ($r->conversation_id ? (clone $q)->where('c.id', $r->conversation_id)->first(['c.*']) : null) ?? $q->orderByDesc('c.opened_at')->first(['c.*']);
    }

    private static function porWhatsapp(object $r, int $i, array $p, ?object $cv, bool $abierta): void
    {
        if (! $cv) {
            self::registrar($r, $i, 'enviar', 'SKIPPED_NO_CHANNEL', 'El cliente no tiene un chat de WhatsApp con la marca', ['channel' => 'WHATSAPP']);

            return;
        }
        $ch = DB::table('messaging_channels')->where('id', $cv->channel_id)->first();
        $o = $r->order_id ? DB::table('sales_orders')->where('id', $r->order_id)->first() : null;
        $vars = PlantillasWhatsapp::variables($cv, $o);
        if ($abierta && $p['texto']) {
            $t = PlantillasWhatsapp::rellenar($p['texto'], $vars);
            if ($t['faltan']) {
                self::registrar($r, $i, 'enviar', 'FAILED', 'Faltan datos para el mensaje: '.implode(', ', $t['faltan']), ['channel' => 'WHATSAPP']);

                return;
            }
            $m = Mensajes::salir($cv, $ch, ['body' => $t['texto'], 'msg_type' => 'TEXT', 'category' => 'SERVICE', 'origin' => 'SYSTEM', 'order_id' => $o?->id]);
            self::registrar($r, $i, 'enviar', 'SENT', 'Mensaje en la conversación abierta (sin costo de plantilla)'.($m['estado'] === 'NOT_SENT' ? ' · el número no tiene el proveedor conectado' : ''),
                ['channel' => 'WHATSAPP', 'conversation_message_id' => $m['id'], 'sent_at' => now()]);

            return;
        }
        $t = $p['plantilla_whatsapp_id'] ? DB::table('message_templates')->where('id', $p['plantilla_whatsapp_id'])->first() : null;
        if (! $t || $t->provider_status !== 'APPROVED') {
            self::registrar($r, $i, 'enviar', 'SKIPPED_NO_CHANNEL', $t ? 'La plantilla de WhatsApp ya no está aprobada' : 'La conversación no está abierta y el paso no tiene plantilla aprobada',
                ['channel' => 'WHATSAPP']);

            return;
        }
        $x = PlantillasWhatsapp::rellenar($t->body, $vars);
        if ($x['faltan']) {
            self::registrar($r, $i, 'enviar', 'FAILED', 'Faltan datos para la plantilla: '.implode(', ', $x['faltan']), ['channel' => 'WHATSAPP']);

            return;
        }
        $texto = $x['texto'].($t->category === 'MARKETING' ? PlantillasWhatsapp::BAJA : '');
        $m = Mensajes::salir($cv, $ch, ['body' => $texto, 'msg_type' => 'TEMPLATE', 'category' => $t->category, 'template_id' => $t->id, 'template_params' => $vars,
            'origin' => 'SYSTEM', 'order_id' => $o?->id]);
        $costo = $m['estado'] === 'NOT_SENT' ? 0 : Campanas::tarifa() + Campanas::comision();
        self::registrar($r, $i, 'enviar', 'SENT', "Plantilla {$t->name}".($m['estado'] === 'NOT_SENT' ? ' · el número no tiene el proveedor conectado' : ''),
            ['channel' => 'WHATSAPP', 'conversation_message_id' => $m['id'], 'cost' => $costo, 'sent_at' => now()]);
    }

    private static function porCorreo(object $a, object $r, int $i, array $p): void
    {
        $correo = Correo::normalizar(DB::table('customers')->where('id', $r->customer_id)->value('email'));
        if (! $correo) {
            self::registrar($r, $i, 'enviar', 'SKIPPED_NO_EMAIL', 'El cliente no tiene correo registrado', ['channel' => 'EMAIL']);

            return;
        }
        if (Correo::suprimidos($r->brand_id, [$correo])) {
            self::registrar($r, $i, 'enviar', 'SKIPPED_SUPPRESSED', null, ['channel' => 'EMAIL', 'email' => $correo]);

            return;
        }
        $t = DB::table('email_templates')->where('id', $p['plantilla_correo_id'])->first();
        if (! Correo::plantillaValida($t, $r->brand_id)) {
            self::registrar($r, $i, 'enviar', 'FAILED', 'La plantilla de correo ya no está activa', ['channel' => 'EMAIL', 'email' => $correo]);

            return;
        }
        $conector = Correo::conector($r->brand_id);
        if (! $conector) {
            self::registrar($r, $i, 'enviar', 'FAILED', 'La marca no tiene un conector de correo activo', ['channel' => 'EMAIL', 'email' => $correo]);

            return;
        }
        $token = Str::random(40);
        $id = self::registrar($r, $i, 'enviar', 'SENT', "Plantilla {$t->code}", ['channel' => 'EMAIL', 'email' => $correo, 'unsubscribe_token' => $token,
            'cost' => Campanas::tarifa('EMAIL'), 'sent_at' => now()]);
        $marca = DB::table('brands')->where('id', $r->brand_id)->first();
        $nombre = strtok((string) DB::table('customers')->where('id', $r->customer_id)->value('full_name'), ' ') ?: null;
        Correo::encolar($a, $t, $conector, $marca, $id, $correo, $nombre, '', $token);
    }

    /** Lo agrega al segmento de lista fija (si ya estaba, no se repite) y actualiza cuántos tiene. */
    private static function alSegmento(object $r, int $i, string $segmentoId): void
    {
        $seg = DB::table('customer_segments')->where('id', $segmentoId)->first(['id', 'name', 'status', 'segment_type']);
        if (! $seg || $seg->status !== 'ACTIVE' || $seg->segment_type !== 'STATIC') {
            self::registrar($r, $i, 'segmento', 'FAILED', 'El segmento ya no está activo');

            return;
        }
        $nuevo = DB::table('customer_segment_members')->insertOrIgnore(['segment_id' => $seg->id, 'customer_id' => $r->customer_id, 'added_at' => now()]) > 0;
        if ($nuevo) {
            DB::table('customer_segments')->where('id', $seg->id)->update(['member_count' => DB::table('customer_segment_members')->where('segment_id', $seg->id)->count(), 'updated_at' => now()]);
        }
        self::registrar($r, $i, 'segmento', 'DONE', ($nuevo ? 'Agregado a ' : 'Ya estaba en ').$seg->name);
    }

    /** Tarea de seguimiento para quien atendió al cliente (o la persona elegida). */
    private static function tarea(object $r, int $i, array $p, Carbon $ahora): void
    {
        $quien = $p['asignar'] === 'usuario' ? $p['usuario_id'] : null;
        if (! $quien) {
            $quien = ($r->conversation_id ? DB::table('conversations')->where('id', $r->conversation_id)->value('assigned_user_id') : null)
                ?? ($r->order_id ? DB::table('sales_orders')->where('id', $r->order_id)->value('seller_id') : null)
                ?? DB::table('customers')->where('id', $r->customer_id)->value('seller_user_id');
        }
        $quien = $quien && DB::table('users')->where('id', $quien)->where('status', 'ACTIVE')->exists() ? $quien : null;
        $codigo = DB::table('automations')->where('id', $r->automation_id)->value('code');
        $tarea = (string) Str::uuid();
        DB::table('crm_tasks')->insert(['id' => $tarea, 'task_type' => 'FOLLOW_UP', 'status' => 'OPEN', 'customer_id' => $r->customer_id, 'order_id' => $r->order_id,
            'conversation_id' => $r->conversation_id, 'brand_id' => $r->brand_id, 'assigned_user_id' => $quien, 'due_at' => $ahora->copy()->addHours((int) $p['vence_horas']),
            'note' => mb_substr("{$p['nota']} ({$codigo})", 0, 255), 'created_at' => now(), 'updated_at' => now()]);
        Events::emit('crm.task_created', 'crm_tasks', $tarea, ['type' => 'FOLLOW_UP', 'automation' => $codigo]);
        self::registrar($r, $i, 'tarea', 'DONE', $quien ? 'Asignada a '.DB::table('users')->where('id', $quien)->value('name') : 'Sin asignar: la toma la supervisión',
            ['task_id' => $tarea]);
    }

    /* ------------------------------------------------------------ resultados */

    /** Por paso: cuántos pasaron y con qué resultado. */
    public static function porPaso(string $id): array
    {
        $m = [];
        foreach (DB::table('automation_actions')->where('automation_id', $id)->groupBy('step_index', 'status')->selectRaw('step_index, status, count(*) AS n, sum(cost) AS costo')->get() as $x) {
            $m[$x->step_index][$x->status] = (int) $x->n;
            $m[$x->step_index]['_costo'] = round(($m[$x->step_index]['_costo'] ?? 0) + (float) $x->costo, 4);
        }

        return $m;
    }
}
