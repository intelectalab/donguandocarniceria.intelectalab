<?php

namespace App\Modulos\Ayu\Services\Asistente;

use App\Models\User;
use App\Modulos\Alm\Services\AlertasService;
use App\Modulos\Caj\Services\Base as Caj;
use App\Modulos\Caj\Services\Cobranzas;
use App\Modulos\Del\Services\Base as Del;
use App\Modulos\Fac\Services\Emision;
use App\Modulos\Gas\Services\Aprobaciones;
use App\Modulos\Gas\Services\Base as Gas;
use App\Modulos\Gas\Services\Gastos;
use App\Modulos\Ped\Services\Estados;
use App\Modulos\Ped\Services\Pedidos;
use App\Support\Access;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

/**
 * Catálogo de consultas con datos que el ayudante puede responder, ya marcadas con el bloqueo de la persona.
 *
 * Todas son de solo lectura y usan lo mismo que la pantalla de cada módulo: el acceso de su rol al módulo (o sus
 * permisos), su alcance (marcas y locales; la vendedora sin «ver todos», solo sus pedidos; el repartidor, solo sus
 * rutas) y su empresa (RLS). Sin el módulo encendido el bloqueo es «plan»; sin acceso, «rol»: en los dos casos no se
 * ejecuta nada y no sale ninguna cifra. Cada fila lleva a la pantalla donde está el dato.
 */
final class Consultas
{
    /** Permisos con los que se entra a Gastos (los mismos de sus rutas). */
    private const GASTOS = ['gas.expense.create', 'gas.expense.view_all', 'gas.expense.approve_area', 'gas.expense.approve_admin',
        'gas.expense.approve_management', 'gas.category.manage', 'gas.petty_cash.manage', 'gas.accounting.review'];

    private const APRUEBA_GASTOS = ['gas.expense.approve_area', 'gas.expense.approve_admin', 'gas.expense.approve_management'];

    /** @return Consulta[] */
    public static function de(User $u): array
    {
        $ped = self::bloqueo($u, 'PED');
        $caj = self::bloqueo($u, 'CAJ');

        return [
            new Consulta('pedidos_hoy', 'Pedidos de hoy', ['pedidos de hoy', 'pedidos hoy', 'entregas de hoy', 'entregamos hoy', 'pedidos', '~hoy', '~entregas'],
                ['¿Cuántos pedidos tenemos hoy?'], $ped, fn () => self::pedidosDeHoy($u)),
            new Consulta('pedidos_borradores', 'Pedidos en borrador', ['borrador', 'borradores', 'sin confirmar', 'por confirmar', 'confirmar', '~pedidos'],
                ['¿Qué pedidos faltan confirmar?'], $ped, fn () => self::borradores($u)),
            new Consulta('pedidos_alertas', 'Pedidos con algo pendiente', ['descuento por aprobar', 'descuentos', 'diferencia de peso', 'falta stock', 'sin stock',
                'pedidos con alertas', 'alertas', 'pendiente', 'pendientes', '~pedidos'], ['¿Qué pedidos tienen algo pendiente?'], $ped, fn () => self::alertasDePedidos($u)),
            new Consulta('pedido', 'Estado de un pedido', ['como va el pedido', 'estado del pedido', '~pedido'], ['¿Cómo va el pedido P-000123?'], $ped,
                fn (array $p) => self::pedido($u, $p['codigo']), prefijo: 'P', necesita: 'codigo'),
            new Consulta('por_cobrar', 'Cuentas por cobrar', ['por cobrar', 'cuentas por cobrar', 'cobranza', 'cobranzas', 'vencido', 'vencidas', 'nos deben',
                'deudas', '~cobrar'], ['¿Cuánto tenemos vencido por cobrar?'], $caj, fn () => self::porCobrar($u)),
            new Consulta('saldo_cliente', 'Saldo de un cliente', ['saldo', 'cuanto debe', 'debe', 'deuda de', 'saldo de'], ['¿Cuánto debe Carnes Lima?'], $caj,
                fn (array $p) => self::saldoDe($u, $p['nombre']), necesita: 'nombre'),
            new Consulta('cliente', 'Datos de un cliente', ['telefono de', 'celular de', 'datos de', 'documento de', 'ruc de', 'dni de', 'ficha de', '~cliente'],
                ['¿Cuál es el celular de Carnes Lima?'], self::bloqueo($u, 'CLI'), fn (array $p) => self::cliente($p['nombre']), necesita: 'nombre'),
            new Consulta('gastos_mes', 'Gastos del mes', ['gastos del mes', 'gastamos', 'gasto del mes', 'cuanto gastamos', '~gastos'], ['¿Cuánto gastamos este mes?'],
                self::bloqueo($u, 'GAS', self::GASTOS), fn () => self::gastosDelMes($u)),
            new Consulta('gastos_por_aprobar', 'Gastos por aprobar', ['gastos por aprobar', 'aprobar gastos', 'gastos pendientes', 'por aprobar', '~gastos', '~aprobar'],
                ['¿Qué gastos tengo por aprobar?'], self::bloqueo($u, 'GAS', self::APRUEBA_GASTOS), fn () => self::gastosPorAprobar($u)),
            new Consulta('lotes_por_vencer', 'Lotes por vencer', ['por vencer', 'vencen', 'vencimiento', 'vencimientos', 'lotes vencidos', 'caducan', '~lotes', '~stock'],
                ['¿Qué lotes están por vencer?'], self::bloqueo($u, 'ALM'), fn () => self::lotesPorVencer($u)),
            new Consulta('rutas_hoy', 'Rutas de reparto de hoy', ['rutas de hoy', 'rutas', 'reparto', 'repartos', 'en ruta', 'repartidores', '~delivery'],
                ['¿Cómo van las rutas de hoy?'], self::bloqueo($u, 'DEL'), fn () => self::rutasDeHoy($u)),
            new Consulta('comprobantes_sunat', 'Comprobantes con problemas en SUNAT', ['rechazados', 'rechazado', 'sunat', 'sin enviar', 'pendientes de envio',
                'comprobantes', '~facturas', '~boletas'], ['¿Hay comprobantes rechazados por SUNAT?'], self::bloqueo($u, 'FAC'), fn () => self::comprobantesSunat($u)),
            new Consulta('turnos_abiertos', 'Cajas abiertas', ['turnos abiertos', 'cajas abiertas', 'caja abierta', 'turno abierto', 'quien tiene caja', 'cajas', 'abiertas', 'abierta', 'abiertos', '~turnos',
                '~caja'], ['¿Qué cajas están abiertas?'], self::bloqueo($u, 'POS'), fn () => self::turnosAbiertos($u)),
        ];
    }

    /** «plan» sin el módulo encendido; «rol» sin acceso de lectura al módulo (o sin ninguno de los permisos dados). */
    private static function bloqueo(User $u, string $modulo, ?array $permisos = null): ?string
    {
        if (! in_array($modulo, Access::for($u)['enabled_modules'], true)) {
            return 'plan';
        }
        $puede = $permisos === null ? Access::module($u, $modulo, 'L') : collect($permisos)->contains(fn ($p) => Access::can($u, $p));

        return $puede ? null : 'rol';
    }

    private static function hoy(): CarbonImmutable
    {
        return CarbonImmutable::now('America/Lima')->startOfDay();
    }

    private static function soles(float $n): string
    {
        return Caj::soles($n);
    }

    private static function fecha(?string $f): string
    {
        return $f ? CarbonImmutable::parse(substr($f, 0, 10))->format('d/m/Y') : '';
    }

    private static function plural(int $n, string $uno, string $varios): string
    {
        return $n === 1 ? "1 {$uno}" : "{$n} {$varios}";
    }

    /** Texto para buscar sin mayúsculas ni tildes, con los comodines escapados. */
    private static function parecido(string $nombre): string
    {
        return '%'.str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], MotorDeReglas::normalizar($nombre)).'%';
    }

    /** Pedidos: el mismo alcance de la lista (marcas, locales y, sin «ver todos», solo los suyos). */
    private static function pedidos()
    {
        return DB::table('sales_orders as o')->leftJoin('customers as c', 'c.id', '=', 'o.customer_id');
    }

    private static function filaPedido(object $o, ?string $valor = null, ?string $tono = null): array
    {
        return Asistente::fila("{$o->number} · ".($o->cliente ?? 'Sin cliente'), Estados::nombre($o->status).($o->delivery_date ? ' · entrega '.self::fecha($o->delivery_date) : ''),
            $valor, $tono, '/m/ped/ped-03?id='.$o->id);
    }

    private static function pedidosDeHoy(User $u): array
    {
        $hoy = self::hoy()->toDateString();
        $por = Pedidos::alcance(self::pedidos(), $u)->where('o.delivery_date', $hoy)->where('o.status', '<>', 'CANCELLED')
            ->groupBy('o.status')->selectRaw('o.status, count(*) as n')->pluck('n', 'status')->map(fn ($n) => (int) $n);
        $total = $por->sum();
        $orden = ['DRAFT', 'CONFIRMED', 'IN_PREPARATION', 'WEIGHED', 'READY', 'IN_ROUTE', 'DELIVERED', 'NOT_DELIVERED', 'CLOSED'];
        $filas = collect($orden)->filter(fn ($s) => ($por[$s] ?? 0) > 0)
            ->map(fn ($s) => Asistente::fila(ucfirst(Estados::nombre($s)), null, (string) $por[$s],
                match ($s) { 'DRAFT' => 'alerta', 'NOT_DELIVERED' => 'peligro', 'DELIVERED', 'CLOSED' => 'ok', default => 'info' }))->values()->all();

        return Asistente::tarjeta('Pedidos de hoy', $total ? self::plural($total, 'pedido', 'pedidos').' con entrega hoy, '.self::fecha($hoy).'.' : 'No hay pedidos con entrega hoy.',
            $filas, '/m/ped/ped-14', 'Ver el tablero del día');
    }

    private static function borradores(User $u): array
    {
        $q = Pedidos::alcance(self::pedidos(), $u)->where('o.status', 'DRAFT');
        $n = (clone $q)->count();
        $filas = $q->orderBy('o.delivery_date')->orderBy('o.created_at')->limit(6)
            ->get(['o.id', 'o.number', 'o.status', 'o.delivery_date', DB::raw('coalesce(c.trade_name, c.full_name) as cliente')])
            ->map(fn ($o) => self::filaPedido($o))->all();

        return Asistente::tarjeta('Pedidos en borrador', $n ? self::plural($n, 'pedido falta', 'pedidos faltan').' confirmar.' : 'No hay pedidos en borrador.',
            $filas, '/m/ped/ped-01', 'Ver los pedidos');
    }

    private static function alertasDePedidos(User $u): array
    {
        $base = fn () => Pedidos::alcance(self::pedidos(), $u)->whereNotIn('o.status', ['CLOSED', 'CANCELLED']);
        $grupos = [
            ['Descuento por aprobar', $base()->where('o.discount_status', 'PENDING_APPROVAL'), 'alerta'],
            ['Avisar diferencia de peso al cliente', $base()->where('o.weight_diff_status', 'NOTICE_REQUIRED'), 'alerta'],
            ['Falta stock', $base()->where('o.needs_stock', true)->whereIn('o.status', ['CONFIRMED', 'IN_PREPARATION']), 'peligro'],
        ];
        $filas = [];
        foreach ($grupos as [$titulo, $q, $tono]) {
            $n = (clone $q)->count();
            if ($n) {
                $filas[] = Asistente::fila($titulo, null, (string) $n, $tono);
                foreach ($q->orderBy('o.delivery_date')->limit(3)->get(['o.id', 'o.number', 'o.status', 'o.delivery_date', DB::raw('coalesce(c.trade_name, c.full_name) as cliente')]) as $o) {
                    $filas[] = self::filaPedido($o);
                }
            }
        }

        return Asistente::tarjeta('Pedidos con algo pendiente', $filas ? null : 'Ningún pedido abierto tiene descuentos por aprobar, avisos de peso ni falta de stock.',
            $filas, '/m/ped/ped-01', 'Ver los pedidos');
    }

    private static function pedido(User $u, ?string $codigo): array
    {
        if (! $codigo || ! preg_match('/^P-(\d{1,10})$/', $codigo, $m)) {
            return Asistente::tarjeta('Estado de un pedido', 'Escribe el número del pedido, por ejemplo: «¿Cómo va el pedido P-000123?».');
        }
        $numero = 'P-'.str_pad(ltrim($m[1], '0') ?: '0', 6, '0', STR_PAD_LEFT);
        $o = Pedidos::alcance(self::pedidos(), $u)->where('o.number', $numero)
            ->first(['o.id', 'o.number', 'o.status', 'o.delivery_date', 'o.slot_from', 'o.slot_to', 'o.estimated_total', 'o.final_total', 'o.paid_amount',
                DB::raw('coalesce(c.trade_name, c.full_name) as cliente')]);
        // Lo que no está en su alcance responde igual que lo que no existe.
        if (! $o) {
            return Asistente::tarjeta("Pedido {$numero}", 'No encontré ese pedido entre los que puedes ver.');
        }
        $total = (float) ($o->final_total ?? $o->estimated_total ?? 0);
        $filas = [
            Asistente::fila('Estado', null, ucfirst(Estados::nombre($o->status)), in_array($o->status, ['DELIVERED', 'CLOSED'], true) ? 'ok' : ($o->status === 'CANCELLED' || $o->status === 'NOT_DELIVERED' ? 'peligro' : 'info')),
            Asistente::fila('Cliente', null, $o->cliente ?? 'Sin cliente'),
        ];
        if ($o->delivery_date) {
            $filas[] = Asistente::fila('Entrega', null, self::fecha($o->delivery_date).($o->slot_from ? ' · '.substr($o->slot_from, 0, 5).'–'.substr((string) $o->slot_to, 0, 5) : ''));
        }
        $filas[] = Asistente::fila($o->final_total !== null ? 'Total' : 'Total estimado', null, self::soles($total));
        $filas[] = Asistente::fila('Pagado', null, self::soles((float) $o->paid_amount), (float) $o->paid_amount + 0.005 >= $total ? 'ok' : 'alerta');

        return Asistente::tarjeta("Pedido {$o->number}", null, $filas, '/m/ped/ped-03?id='.$o->id, 'Abrir el pedido');
    }

    private static function porCobrar(User $u): array
    {
        $r = Cobranzas::resumen($u);
        $filas = [
            Asistente::fila('Vencido', $r['vencido_pct'].' % del total', self::soles($r['vencido']), $r['vencido'] > 0 ? 'peligro' : 'ok'),
        ];
        foreach (Cobranzas::TRAMOS as $clave => $nombre) {
            $filas[] = Asistente::fila($nombre, null, self::soles($r['tramos'][$clave]));
        }
        foreach (collect($r['clientes'])->take(3) as $c) {
            $filas[] = Asistente::fila($c['cliente'] ?? 'Sin cliente', self::plural($c['n'], 'comprobante', 'comprobantes'), self::soles($c['saldo']), $c['vencido'] > 0 ? 'alerta' : null, '/m/caj/caj-11');
        }

        return Asistente::tarjeta('Cuentas por cobrar', 'Por cobrar: '.self::soles($r['total']).' en '.self::plural($r['n'], 'comprobante', 'comprobantes').'.'
            .($r['todos'] ? '' : ' Solo tus ventas.'), $r['n'] ? $filas : [], '/m/caj/caj-11', 'Ver cuentas por cobrar');
    }

    /** El nombre buscado, solo si le quedan al menos dos letras o números (un «%» suelto no lista a todos). */
    private static function nombreValido(?string $nombre): ?string
    {
        return $nombre !== null && mb_strlen(str_replace(' ', '', MotorDeReglas::normalizar($nombre))) >= 2 ? $nombre : null;
    }

    /** Clientes activos por nombre o nombre comercial (sin tildes). */
    private static function clientesPorNombre(string $nombre, int $limite)
    {
        return DB::table('customers as c')->whereNull('c.merged_into_id')->where('c.status', '<>', 'INACTIVE')
            ->whereRaw("translate(lower(coalesce(c.trade_name, '') || ' ' || c.full_name), 'áéíóúüñ', 'aeiouun') like ?", [self::parecido($nombre)])
            ->orderBy('c.full_name')->limit($limite);
    }

    private static function saldoDe(User $u, ?string $nombre): array
    {
        $nombre = self::nombreValido($nombre);
        if (! $nombre) {
            return Asistente::tarjeta('Saldo de un cliente', 'Escribe el nombre del cliente, por ejemplo: «¿Cuánto debe Carnes Lima?».');
        }
        $clientes = self::clientesPorNombre($nombre, 4)->get(['c.id', 'c.full_name', 'c.trade_name']);
        if ($clientes->isEmpty()) {
            return Asistente::tarjeta('Saldo de un cliente', "No encontré clientes con «{$nombre}».");
        }
        $filas = $clientes->map(function ($c) use ($u) {
            $t = DB::query()->fromSub(Cobranzas::consulta($u, ['cliente' => $c->id]), 'x')
                ->selectRaw('coalesce(sum(balance), 0) as saldo, coalesce(sum(balance) filter (where dias_vencido > 0), 0) as vencido, count(*) as n')->first();

            return Asistente::fila($c->trade_name ?: $c->full_name, $t->n ? self::plural((int) $t->n, 'comprobante', 'comprobantes').($t->vencido > 0 ? ' · vencido '.self::soles((float) $t->vencido) : '') : 'Sin deuda',
                self::soles((float) $t->saldo), $t->vencido > 0 ? 'peligro' : ($t->saldo > 0 ? 'alerta' : 'ok'), '/m/caj/caj-11');
        })->all();

        return Asistente::tarjeta('Saldo de un cliente', Access::can($u, 'caj.receivable.view') ? null : 'Solo cuenta tus ventas.', $filas, '/m/caj/caj-11', 'Ver cuentas por cobrar');
    }

    private static function cliente(?string $nombre): array
    {
        $nombre = self::nombreValido($nombre);
        if (! $nombre) {
            return Asistente::tarjeta('Datos de un cliente', 'Escribe el nombre del cliente, por ejemplo: «¿Cuál es el celular de Carnes Lima?».');
        }
        $clientes = self::clientesPorNombre($nombre, 5)->get(['c.id', 'c.full_name', 'c.trade_name', 'c.doc_type', 'c.doc_number', 'c.phone', 'c.status']);

        return Asistente::tarjeta('Datos de un cliente', $clientes->isEmpty() ? "No encontré clientes con «{$nombre}»." : null,
            $clientes->map(fn ($c) => Asistente::fila($c->trade_name ?: $c->full_name,
                trim(($c->doc_number ? "{$c->doc_type} {$c->doc_number}" : '').($c->phone ? " · {$c->phone}" : ''), ' ·'),
                $c->status === 'BLOCKED' ? 'Bloqueado' : null, $c->status === 'BLOCKED' ? 'peligro' : null, '/m/cli/cli-02?id='.$c->id))->all(),
            '/m/cli/cli-01', 'Ver los clientes');
    }

    private static function gastosDelMes(User $u): array
    {
        $mes = self::hoy()->startOfMonth();
        $q = Gastos::consulta()->whereBetween('e.issue_date', [$mes->toDateString(), $mes->endOfMonth()->toDateString()])->whereNotIn('e.status', ['VOIDED', 'REJECTED']);
        // Como la lista: sin «ver todos», solo los suyos.
        $q = Gas::veTodo($u) ? Gas::alcance($q, $u) : $q->where('e.created_by', $u->id);
        $por = (clone $q)->groupBy('e.status')->select(DB::raw('e.status, count(*) as n, coalesce(sum(e.amount_pen), 0) as monto'))->get()->keyBy('status');
        $total = (float) $por->sum('monto');
        $nombres = ['DRAFT' => 'Borrador', 'SUBMITTED' => 'Enviado, por aprobar', 'APPROVED' => 'Aprobado, por pagar', 'PAID' => 'Pagado'];
        $filas = collect($nombres)->filter(fn ($n, $s) => isset($por[$s]))
            ->map(fn ($n, $s) => Asistente::fila($n, self::plural((int) $por[$s]->n, 'gasto', 'gastos'), self::soles((float) $por[$s]->monto), $s === 'PAID' ? 'ok' : ($s === 'SUBMITTED' ? 'alerta' : null)))
            ->values()->all();
        $categorias = (clone $q)->groupBy(DB::raw('coalesce(c.name, e.category_code)'))->select(DB::raw('coalesce(c.name, e.category_code) as categoria, sum(e.amount_pen) as monto'))->orderByDesc('monto')->limit(3)->get();
        foreach ($categorias as $c) {
            $filas[] = Asistente::fila($c->categoria ?? 'Sin categoría', 'Categoría', self::soles((float) $c->monto));
        }

        return Asistente::tarjeta('Gastos de '.$mes->locale('es')->isoFormat('MMMM'), ($total ? 'Total del mes: '.self::soles($total).'.' : 'No hay gastos este mes.')
            .(Gas::veTodo($u) ? '' : ' Solo los tuyos.'), $total ? $filas : [], '/m/gas/gas-02', 'Ver los gastos');
    }

    private static function gastosPorAprobar(User $u): array
    {
        $q = Aprobaciones::bandeja($u);
        $n = (clone $q)->count();
        $filas = $q->orderBy('e.submitted_at')->limit(6)->select(['e.id', 'e.number', 'e.amount_pen', 'e.submitted_at', 'e.description', DB::raw('coalesce(c.name, e.category_code) as cat')])->get()
            ->map(fn ($g) => Asistente::fila("{$g->number} · ".($g->cat ?? 'Gasto'), $g->description ? mb_strimwidth($g->description, 0, 60, '…') : null,
                self::soles((float) $g->amount_pen), 'alerta', '/m/gas/gas-03'))->all();

        return Asistente::tarjeta('Gastos por aprobar', $n ? self::plural($n, 'gasto espera', 'gastos esperan').' tu aprobación.' : 'No tienes gastos por aprobar.',
            $filas, '/m/gas/gas-03', 'Abrir la bandeja de aprobación');
    }

    private static function lotesPorVencer(User $u): array
    {
        $a = Access::for($u);
        $lotes = AlertasService::vencimientos(['establishments' => $a['establishments'] ?: null])
            ->filter(fn ($l) => ! $a['brands'] || in_array($l->brand_id, $a['brands'], true))->values();
        $vencidos = $lotes->where('days_left', '<', 0)->count();
        $filas = $lotes->take(6)->map(fn ($l) => Asistente::fila("{$l->variant_name} · lote {$l->lot_code}", "{$l->action_label} · {$l->warehouses}",
            $l->days_left < 0 ? 'Vencido' : ($l->days_left === 0 ? 'Vence hoy' : "{$l->days_left} d"), $l->days_left < 0 ? 'peligro' : ($l->days_left <= 3 ? 'alerta' : 'info'), '/m/alm/alm-11'))->all();

        return Asistente::tarjeta('Lotes por vencer', $lotes->isEmpty() ? 'No hay lotes por vencer en los próximos días.'
            : self::plural($lotes->count(), 'lote', 'lotes').' por vencer'.($vencidos ? ', '.self::plural($vencidos, 'ya vencido', 'ya vencidos') : '').'.', $filas, '/m/alm/alm-11', 'Ver las alertas de vencimiento');
    }

    private static function rutasDeHoy(User $u): array
    {
        $hoy = self::hoy()->toDateString();
        $rutas = Del::alcance(DB::table('delivery_routes as r'), $u)->where('r.route_date', $hoy)->where('r.status', '<>', 'CANCELLED')
            ->when(Del::soloSusRutas($u), fn ($w) => $w->where('r.driver_user_id', $u->id))
            ->leftJoin('users as d', 'd.id', '=', 'r.driver_user_id')
            ->orderBy('r.slot_from')->orderBy('r.code')
            ->get(['r.id', 'r.code', 'r.status', 'd.name as repartidor',
                DB::raw("(select count(*) from delivery_stops s where s.route_id = r.id and s.status <> 'CANCELLED') as paradas"),
                DB::raw("(select count(*) from delivery_stops s where s.route_id = r.id and s.status = 'DELIVERED') as entregadas"),
                DB::raw("(select count(*) from delivery_stops s where s.route_id = r.id and s.status = 'FAILED') as fallidas")]);
        $estados = ['PLANNED' => 'Planificada', 'LOADING' => 'Cargando', 'IN_ROUTE' => 'En ruta', 'RETURNED' => 'De vuelta', 'SETTLED' => 'Liquidada'];

        return Asistente::tarjeta('Rutas de hoy', $rutas->isEmpty() ? 'No hay rutas de reparto para hoy.' : self::plural($rutas->count(), 'ruta', 'rutas').' hoy.',
            $rutas->take(8)->map(fn ($r) => Asistente::fila("{$r->code} · ".($r->repartidor ?? 'Sin repartidor'),
                ($estados[$r->status] ?? $r->status)." · {$r->entregadas} de {$r->paradas} entregadas".($r->fallidas ? " · {$r->fallidas} no entregadas" : ''),
                $r->paradas ? round($r->entregadas / $r->paradas * 100).' %' : null, $r->fallidas ? 'alerta' : ($r->paradas && $r->entregadas == $r->paradas ? 'ok' : 'info'),
                '/m/del/del-03?id='.$r->id))->all(),
            '/m/del/del-01?fecha='.$hoy, 'Abrir el planificador');
    }

    private static function comprobantesSunat(User $u): array
    {
        $base = fn () => Emision::filtrar(DB::table('sales_documents as d'), $u);
        $rechazados = $base()->where('d.sunat_status', 'REJECTED')->whereNull('d.reissued_by');
        $pendientes = $base()->where('d.sunat_status', 'PENDING')->where('d.status', 'ISSUED');
        $nr = (clone $rechazados)->count();
        $np = (clone $pendientes)->count();
        $filas = $rechazados->orderByDesc('d.issue_date')->limit(5)->get(['d.id', 'd.full_number', 'd.customer_name', 'd.sunat_message', 'd.total'])
            ->map(fn ($d) => Asistente::fila("{$d->full_number} · ".($d->customer_name ?? ''), $d->sunat_message ? mb_strimwidth($d->sunat_message, 0, 70, '…') : 'Rechazado',
                self::soles((float) $d->total), 'peligro', '/m/fac/fac-04?id='.$d->id))->all();
        array_unshift($filas, Asistente::fila('Rechazados por SUNAT', null, (string) $nr, $nr ? 'peligro' : 'ok'), Asistente::fila('Pendientes de envío', null, (string) $np, $np ? 'alerta' : 'ok'));

        return Asistente::tarjeta('Comprobantes en SUNAT', $nr || $np ? null : 'Todo enviado y aceptado: no hay rechazados ni pendientes.', $filas, '/m/fac/fac-07', 'Abrir la cola de envío');
    }

    private static function turnosAbiertos(User $u): array
    {
        $locales = Access::for($u)['establishments'];
        $turnos = DB::table('pos_shifts as s')->leftJoin('pos_terminals as t', 't.id', '=', 's.terminal_id')->where('s.status', 'OPEN')
            ->when($locales, fn ($w) => $w->whereIn('s.establishment_id', $locales))
            ->orderBy('s.opened_at')->get(['s.id', 's.number', 's.cashier_name', 's.opened_at', 't.name as caja']);

        return Asistente::tarjeta('Cajas abiertas', $turnos->isEmpty() ? 'No hay cajas abiertas ahora.' : self::plural($turnos->count(), 'caja abierta', 'cajas abiertas').'.',
            $turnos->take(8)->map(fn ($s) => Asistente::fila(($s->caja ?? 'Caja')." · {$s->number}", ($s->cashier_name ?? '').' · desde '
                .CarbonImmutable::parse($s->opened_at)->setTimezone('America/Lima')->format('d/m H:i'), null, 'info', '/m/pos/pos-07?id='.$s->id))->all(),
            '/m/pos/pos-08', 'Ver los turnos');
    }
}
