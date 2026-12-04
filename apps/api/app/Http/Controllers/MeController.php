<?php

namespace App\Http\Controllers;

use App\Modulos\Ops\Services\Accesos;
use App\Modulos\Sus\Services\Suscripcion;
use App\Support\Access;
use App\Support\PasswordPolicy;
use App\Support\TenantContext;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Lo que el frontend necesita al entrar: quién soy, mi empresa, mis marcas y locales (según mi
 * alcance), los módulos que puedo usar con sus acciones y mis permisos especiales.
 * El menú y los botones se arman con esto; la API vuelve a validar cada acción.
 */
class MeController extends Controller
{
    public function __invoke(Request $request)
    {
        $user = $request->user();
        $access = Access::for($user);

        $brands = DB::table('brands')->where('status', 'ACTIVE')
            ->when($access['brands'], fn ($q) => $q->whereIn('id', $access['brands']))
            ->orderBy('sort_order')->get(['id', 'code', 'name', 'primary_color', 'logo_url']);
        $establishments = DB::table('establishments')->where('status', 'ACTIVE')
            ->when($access['establishments'], fn ($q) => $q->whereIn('id', $access['establishments']))
            ->orderBy('code')->get(['id', 'code', 'name', 'short', 'has_counter']);

        $modules = DB::table('platform_modules')->orderBy('phase')->orderBy('sort_order')->get(['code', 'name', 'phase'])
            ->map(function ($m) use ($access) {
                $actions = $access['modules'][$m->code] ?? $access['modules']['*'] ?? '';

                return [
                    'code' => $m->code,
                    'name' => $m->name,
                    'phase' => $m->phase,
                    'enabled' => in_array($m->code, $access['enabled_modules'], true) || in_array($m->code, Access::MODULOS_DEL_SERVICIO, true),
                    'actions' => $actions,
                ];
            })
            // El módulo se ve en el menú con la letra L (leer) o C (crear).
            ->filter(fn ($m) => (bool) preg_match('/[LC]/', $m['actions']))
            ->values();

        // Colores (PLT-06): el de la empresa y el propio de cada marca visible. La web pinta el sistema
        // con el de la marca elegida arriba, o con el de la empresa (RN-PLT-23).
        $temas = DB::table('ui_themes')->where('status', 'ACTIVE')
            ->where(fn ($q) => $q->whereNull('brand_id')->orWhereIn('brand_id', $brands->pluck('id')))
            ->orderBy('created_at')->get(['brand_id', 'light', 'dark']);
        $tema = fn ($t) => ['light' => json_decode($t->light, true), 'dark' => json_decode($t->dark, true)];
        $empresa = $temas->whereNull('brand_id')->last();

        return response()->json([
            'themes' => [
                'empresa' => $empresa ? $tema($empresa) : null,
                'brands' => $temas->whereNotNull('brand_id')->keyBy('brand_id')->map($tema),
            ],
            // must_change_password: se le pidió cambiarla o venció (RN-SEG-02); la web lo lleva a Mi cuenta.
            'user' => $user->only(['id', 'name', 'email', 'role', 'default_brand_id', 'ui_theme_mode'])
                + ['must_change_password' => PasswordPolicy::debeCambiar($user), 'password_vencida' => PasswordPolicy::vencida($user),
                    'menu_favs' => $user->menu_favs ?? [], 'menu_corto' => $user->menu_corto],   // estrellas y menú corto o completo
            'tenant' => TenantContext::tenant() + ['logo_url' => TenantController::urlLogo()],
            'roles' => $access['roles'],
            // Pantallas que no existen en este ambiente: el simulador de integraciones solo fuera de producción.
            'pantallas_ocultas' => \App\Modulos\Int\Services\Simulador::disponible() ? [] : ['INT-13'],
            // Sin los permisos de los módulos apagados (RN-PLT-07): la web los oculta igual que la API.
            'permissions' => collect($access['all_permissions'] ? array_keys($access['permission_modules']) : $access['permissions'])
                ->filter(fn ($p) => ($m = $access['permission_modules'][$p] ?? null) === null || in_array($m, $access['enabled_modules'], true) || in_array($p, Access::DEL_SERVICIO, true))
                ->values(),
            'modules' => $modules,
            'brands' => $brands,
            'establishments' => $establishments,
            // OPS-06: en una sesión de soporte, la franja con el nivel y el tiempo que queda.
            'soporte' => Accesos::paraMe($user),
            // SUS-08: franja de mora, solo lectura, cancelación o prueba por vencer.
            'suscripcion' => Suscripcion::paraMe(),
        ]);
    }

    /** KPIs operativos del Inicio (respetando el alcance de marcas y locales del usuario). */
    public function inicio(Request $request)
    {
        $user = $request->user();
        $access = Access::for($user);
        $hoy = now('America/Lima')->toDateString();
        $inicioMes = now('America/Lima')->startOfMonth()->toDateString();
        $finMes = now('America/Lima')->endOfMonth()->toDateString();

        $pedidosBase = fn () => DB::table('sales_orders')
            ->when($access['brands'], fn ($q) => $q->whereIn('brand_id', $access['brands']))
            ->when($access['establishments'], fn ($q) => $q->whereIn('establishment_id', $access['establishments']));

        $hoyFilas = $pedidosBase()
            ->where('status', '<>', 'CANCELLED')
            ->where(fn ($q) => $q->where('delivery_date', $hoy)->orWhere(fn ($x) => $x->whereNull('delivery_date')->whereDate('created_at', $hoy)))
            ->selectRaw("count(*) as total,
                count(*) filter (where status in ('CONFIRMED','IN_PREPARATION','WEIGHED','READY')) as por_preparar,
                count(*) filter (where status = 'IN_ROUTE') as en_ruta")
            ->first();

        $borradores = (int) $pedidosBase()->where('status', 'DRAFT')->count();

        $mesFilas = $pedidosBase()
            ->whereIn('status', ['DELIVERED', 'CLOSED'])
            ->whereBetween(DB::raw('coalesce(delivery_date, created_at::date)'), [$inicioMes, $finMes])
            ->selectRaw('count(*) as cantidad, coalesce(sum(coalesce(final_total, estimated_total, 0)), 0) as total')
            ->first();

        $mesCant = (int) ($mesFilas->cantidad ?? 0);
        $mesTotal = round((float) ($mesFilas->total ?? 0), 2);
        $ticket = $mesCant > 0 ? round($mesTotal / $mesCant, 2) : 0.0;

        $notifNoLeidas = (int) DB::table('notifications')
            ->whereNull('read_at')
            ->where(fn ($q) => $q->where('user_id', $user->id)->orWhere(fn ($x) => $x->whereNull('user_id')->whereIn('role', $access['roles'])))
            ->count();

        $lotesAlerta = (int) DB::table('lots')
            ->whereIn('qc_status', ['QUARANTINE', 'BLOCKED'])
            ->count();

        $cobrosVencidos = (int) DB::table('sales_documents')
            ->where('status', 'ISSUED')
            ->where('balance', '>', 0)
            ->whereNotNull('due_date')
            ->where('due_date', '<', $hoy)
            ->when($access['brands'], fn ($q) => $q->whereIn('brand_id', $access['brands']))
            ->when($access['establishments'], fn ($q) => $q->whereIn('establishment_id', $access['establishments']))
            ->count();

        return response()->json([
            'pedidos_hoy' => (int) ($hoyFilas->total ?? 0),
            'por_preparar' => (int) ($hoyFilas->por_preparar ?? 0),
            'en_ruta' => (int) ($hoyFilas->en_ruta ?? 0),
            'borradores' => $borradores,
            'ventas_mes_total' => $mesTotal,
            'ventas_mes_pedidos' => $mesCant,
            'ticket_promedio' => $ticket,
            'alertas' => $notifNoLeidas + $lotesAlerta + $cobrosVencidos,
        ]);
    }
}
