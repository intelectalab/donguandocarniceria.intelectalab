<?php

namespace App\Modulos\Crm\Services;

use App\Models\User;
use App\Modulos\Int\Services\Conectores;
use App\Support\Access;
use App\Support\Events;
use App\Support\RuleError;
use App\Support\TenantContext;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;

/**
 * CRM-19 Formularios y popups de la web: cada formulario (Elementor, Contact Form 7, OptinMonster, Popup Maker o HTML
 * propio) tiene una dirección con token. Cada envío entra como lead en CRM-05 con nombre, teléfono, correo, mensaje,
 * página y campaña (utm). El mismo teléfono o correo en 24 horas se suma al lead abierto. Trampa para robots y límites
 * por IP (en la ruta) y por formulario (aquí).
 */
final class FormulariosWeb
{
    /** Envíos por formulario y hora (además de 20 cada 10 minutos por IP, en la ruta). */
    public const POR_HORA = 400;

    /** Campos ocultos que una persona no llena: si vienen con algo, es un robot. */
    private const TRAMPAS = ['website', 'hp', 'gc_hp', '_gc_hp'];

    private const CLAVES = [
        'name' => '/^(name|nombre|nombres|full_?name|your-name|first_?name|fname|nombre_?completo)$/i',
        'last' => '/^(last_?name|apellido|apellidos|lname)$/i',
        'phone' => '/^(phone|tel|telefono|teléfono|celular|movil|móvil|whatsapp|your-phone|your-tel|mobile)$/i',
        'email' => '/^(email|e-?mail|correo|your-email|mail)$/i',
        'message' => '/^(message|mensaje|comentario|comentarios|consulta|your-message|notes?)$/i',
        'district' => '/^(district|distrito|zona|ciudad|city)$/i',
    ];

    private const UTM = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'gclid', 'fbclid'];

    private const ABIERTOS = ['NEW', 'CONTACTED', 'QUALIFIED'];

    /* ------------------------------------------------------------------ receptor público */

    /**
     * Un envío del formulario. Devuelve [código HTTP, cuerpo]. Nunca devuelve datos de la empresa.
     *
     * @param  array<string, mixed>  $cuerpo
     */
    public static function recibir(string $token, array $cuerpo, ?string $referer): array
    {
        if (collect(self::TRAMPAS)->contains(fn ($k) => filled($cuerpo[$k] ?? null))) {
            return [200, ['ok' => true]]; // al robot se le dice que salió bien, y no se guarda nada
        }
        $empresa = DB::selectOne('SELECT crm_lead_form_tenant(?) AS t', [$token])?->t;
        if (! $empresa) {
            return [404, ['error' => 'Formulario no encontrado o pausado.']];
        }
        TenantContext::set(TenantContext::find($empresa));
        try {
            $form = DB::table('crm_lead_forms')->where('token', $token)->where('status', 'ACTIVE')->first();
            if (! $form || ! Conectores::moduloEncendido('CRM')) {
                return [404, ['error' => 'Formulario no encontrado o pausado.']];
            }
            if (RateLimiter::tooManyAttempts('crm-form:'.$form->id, self::POR_HORA)) {
                return [429, ['error' => 'Demasiados envíos. Vuelve a intentarlo más tarde.']];
            }
            RateLimiter::hit('crm-form:'.$form->id, 3600);

            $f = self::campos($cuerpo);
            if (! $f['phone'] && ! $f['email']) {
                return [422, ['error' => 'Falta un teléfono o un correo.']];
            }
            $utm = [];
            foreach (self::UTM as $k) {
                $v = $cuerpo[$k] ?? $f['extra'][$k] ?? null;
                if (is_scalar($v) && trim((string) $v) !== '') {
                    $utm[$k] = mb_substr(trim((string) $v), 0, 200);
                }
                unset($f['extra'][$k]);
            }
            $pagina = $cuerpo['page_url'] ?? $cuerpo['referer'] ?? $f['extra']['referer'] ?? $referer;
            $pagina = is_scalar($pagina) && preg_match('#^https?://#i', (string) $pagina) ? mb_substr((string) $pagina, 0, 500) : null;
            unset($f['extra']['referer'], $f['extra']['page_url']);

            $extra = collect($f['extra'])->take(12)->map(fn ($v, $k) => "{$k}: {$v}")->implode(' · ');
            $nota = implode(' · ', array_filter([$f['message'], $f['district'] ? 'Zona: '.$f['district'] : null, $extra ?: null])) ?: null;

            return DB::transaction(function () use ($form, $f, $utm, $pagina, $nota) {
                // El mismo contacto en las últimas 24 horas: se suma al lead que ya está abierto.
                $previo = DB::table('leads')->whereIn('status', self::ABIERTOS)->where('first_contact_at', '>', now()->subDay())
                    ->where(fn ($q) => $q->when($f['phone'], fn ($w) => $w->orWhere('phone', $f['phone']))
                        ->when($f['email'], fn ($w) => $w->orWhereRaw('lower(email) = ?', [mb_strtolower($f['email'])])))
                    ->orderByDesc('first_contact_at')->lockForUpdate()->first();
                DB::table('crm_lead_forms')->where('id', $form->id)->update(['received' => DB::raw('received + 1'), 'last_at' => now(), 'updated_at' => now()]);
                if ($previo) {
                    $linea = now('America/Lima')->format('d/m H:i').' · '.$form->name.($nota ? ': '.$nota : '');
                    DB::table('leads')->where('id', $previo->id)->update([
                        'notes' => mb_substr(implode("\n", array_filter([$previo->notes, $linea])), -2000),
                        'forms_count' => DB::raw('forms_count + 1'), 'email' => $previo->email ?? $f['email'], 'phone' => $previo->phone ?? $f['phone'],
                        'updated_at' => now(),
                    ]);
                    Events::emit('lead.web_form_merged', 'leads', $previo->id, ['form_id' => $form->id]);

                    return [201, ['ok' => true, 'merged' => true]];
                }
                $cliente = $f['phone'] ? DB::table('customers')->where('phone', $f['phone'])->value('id') : null;
                $id = DB::table('leads')->insertGetId([
                    'brand_id' => $form->brand_id, 'channel_id' => null, 'customer_id' => null, 'existing_customer_id' => $cliente,
                    'full_name' => mb_substr($f['name'] ?: ($f['phone'] ?: $f['email']), 0, 120), 'phone' => $f['phone'], 'email' => $f['email'],
                    'source' => 'WEB_FORM', 'owner_user_id' => null, 'status' => 'NEW', 'first_contact_at' => now(),
                    'notes' => $nota ? mb_substr($nota, 0, 2000) : null, 'ad_code' => isset($utm['utm_campaign']) ? mb_substr($utm['utm_campaign'], 0, 20) : null,
                    'utm' => json_encode($utm, JSON_UNESCAPED_UNICODE), 'page_url' => $pagina, 'form_id' => $form->id, 'form_name' => $form->name,
                    'forms_count' => 1, 'created_at' => now(), 'updated_at' => now(),
                ], 'id');
                Events::emit('lead.created', 'leads', $id, ['source' => 'WEB_FORM', 'form_id' => $form->id]);

                return [201, ['ok' => true, 'merged' => false]];
            });
        } finally {
            TenantContext::set(null);
        }
    }

    /**
     * Lee los campos con los nombres que usan Elementor (form_fields[...] o fields[x][value]), Contact Form 7
     * (your-name…), OptinMonster, Popup Maker o un formulario propio. Lo que no reconoce va como «extra».
     *
     * @return array{name: ?string, phone: ?string, email: ?string, message: ?string, district: ?string, extra: array<string, string>}
     */
    public static function campos(array $cuerpo): array
    {
        $plano = [];
        $poner = function (string $k, $v) use (&$plano) {
            if ($v === null || is_array($v) || is_object($v)) {
                return;
            }
            $k = trim(preg_replace(['/^(form_)?fields?\[/', '/\]\[value\]$/', '/\]$/'], '', $k));
            if ($k !== '' && ! array_key_exists($k, $plano)) {
                $plano[$k] = mb_substr(trim((string) $v), 0, 2000);
            }
        };
        $recorrer = function (array $o) use (&$recorrer, $poner) {
            foreach ($o as $k => $v) {
                if (is_array($v) && ! array_is_list($v)) {
                    array_key_exists('value', $v) ? $poner((string) ($v['id'] ?? $v['title'] ?? $k), $v['value']) : $recorrer($v);
                } else {
                    $poner((string) $k, is_array($v) ? implode(', ', array_filter($v, 'is_scalar')) : $v);
                }
            }
        };
        $recorrer($cuerpo);

        $out = ['name' => null, 'last' => null, 'phone' => null, 'email' => null, 'message' => null, 'district' => null, 'extra' => []];
        foreach ($plano as $k => $v) {
            $campo = collect(self::CLAVES)->search(fn ($re) => preg_match($re, $k));
            if ($campo && ! $out[$campo] && $v !== '') {
                $out[$campo] = $v;
            } elseif (! preg_match('/^(_|website$|hp$|gc_hp$|form_id$|post_id$|referer_title$|queried_id$)/i', $k) && $v !== '' && count($out['extra']) < 30) {
                $out['extra'][mb_substr($k, 0, 40)] = mb_substr($v, 0, 300);
            }
        }
        if ($out['last']) {
            $out['name'] = trim(($out['name'] ?? '').' '.$out['last']);
        }
        unset($out['last']);
        if ($out['phone']) {
            $crudo = $out['phone'];
            $d = preg_replace('/\D/', '', $crudo);
            $out['phone'] = strlen($d) === 9 && $d[0] === '9' ? '+51'.$d : (strlen($d) === 11 && str_starts_with($d, '51') ? '+'.$d
                : (strlen($d) >= 8 && strlen($d) <= 15 ? '+'.$d : null));
            if (! $out['phone']) {
                $out['extra']['telefono'] = mb_substr($crudo, 0, 40); // no parece un número: se guarda en la nota
            }
        }
        if ($out['email'] && ! filter_var($out['email'], FILTER_VALIDATE_EMAIL)) {
            $out['extra']['correo'] = $out['email'];
            $out['email'] = null;
        }
        if ($out['email']) {
            $out['email'] = mb_substr(mb_strtolower($out['email']), 0, 160);
        }
        $out['name'] = $out['name'] ? mb_substr($out['name'], 0, 120) : null;

        return $out;
    }

    /* ------------------------------------------------------------------ CRM-19 en la app */

    public static function pantalla(User $u): array
    {
        $marcas = Access::for($u)['brands'];
        $forms = DB::table('crm_lead_forms as f')->join('brands as b', 'b.id', '=', 'f.brand_id')
            ->when($marcas, fn ($q) => $q->whereIn('f.brand_id', $marcas))
            ->orderBy('f.created_at')->get(['f.id', 'f.name', 'f.brand_id', 'b.name as marca', 'f.token', 'f.status', 'f.received', 'f.last_at', 'f.created_at']);
        $leads = DB::table('leads as l')->leftJoin('brands as b', 'b.id', '=', 'l.brand_id')->where('l.source', 'WEB_FORM')
            ->when($marcas, fn ($q) => $q->whereIn('l.brand_id', $marcas));
        $hace30 = now()->subDays(30);

        return [
            'formularios' => $forms->map(fn ($f) => [
                'id' => $f->id, 'name' => $f->name, 'brand_id' => $f->brand_id, 'marca' => $f->marca, 'url' => self::url($f->token),
                'status' => $f->status, 'received' => (int) $f->received, 'last_at' => $f->last_at, 'created_at' => $f->created_at,
            ])->values(),
            'cifras' => [
                'formularios' => $forms->count(),
                'activos' => $forms->where('status', 'ACTIVE')->count(),
                'leads_30' => (clone $leads)->where('l.first_contact_at', '>=', $hace30)->count(),
                'sin_atender' => (clone $leads)->where('l.status', 'NEW')->count(),
                'sin_atender_vencidos' => (clone $leads)->where('l.status', 'NEW')->where('l.first_contact_at', '<', now()->subDay())->count(),
                'convertidos' => (clone $leads)->where(fn ($q) => $q->where('l.status', 'WON')->orWhereNotNull('l.customer_id'))->count(),
            ],
            'ultimos' => (clone $leads)->orderByDesc('l.first_contact_at')->limit(30)
                ->get(['l.id', 'l.full_name', 'l.phone', 'l.email', 'l.form_name', 'l.utm', 'l.page_url', 'l.status', 'l.first_contact_at', 'l.forms_count', 'b.name as marca'])
                ->map(fn ($l) => [
                    'id' => $l->id, 'full_name' => $l->full_name, 'phone' => $l->phone, 'email' => $l->email, 'form_name' => $l->form_name, 'marca' => $l->marca,
                    'campana' => (fn ($x) => $x['utm_campaign'] ?? $x['utm_source'] ?? null)(json_decode((string) $l->utm, true) ?: []),
                    'page_url' => $l->page_url, 'status' => $l->status, 'status_name' => Leads::ESTADOS[$l->status] ?? $l->status,
                    'first_contact_at' => $l->first_contact_at, 'forms_count' => (int) $l->forms_count,
                ])->values(),
            'marcas' => DB::table('brands')->when($marcas, fn ($q) => $q->whereIn('id', $marcas))->orderBy('name')->get(['id as value', 'name as label']),
            'limites' => ['por_ip' => 20, 'minutos_ip' => 10, 'por_hora' => self::POR_HORA],
        ];
    }

    public static function crear(array $d, User $u): array
    {
        self::marcaDelAlcance($d['brand_id'], $u);
        $id = DB::table('crm_lead_forms')->insertGetId([
            'name' => trim($d['name']), 'brand_id' => $d['brand_id'], 'token' => Str::random(32), 'status' => 'ACTIVE',
            'created_by' => $u->id, 'created_at' => now(), 'updated_at' => now(),
        ], 'id');
        Events::emit('lead_form.created', 'crm_lead_forms', $id, ['by' => $u->id]);
        $f = DB::table('crm_lead_forms')->where('id', $id)->first();

        return ['id' => $id, 'name' => $f->name, 'url' => self::url($f->token)];
    }

    public static function editar(string $id, array $d, User $u): void
    {
        $f = self::delAlcance($id, $u);
        $fila = ['updated_at' => now()];
        if (isset($d['name'])) {
            $fila['name'] = trim($d['name']);
        }
        if (isset($d['status'])) {
            $fila['status'] = $d['status'];
        }
        if (isset($d['brand_id'])) {
            self::marcaDelAlcance($d['brand_id'], $u);
            $fila['brand_id'] = $d['brand_id'];
        }
        DB::table('crm_lead_forms')->where('id', $f->id)->update($fila);
        Events::emit('lead_form.changed', 'crm_lead_forms', $f->id, ['status' => $fila['status'] ?? $f->status, 'by' => $u->id]);
    }

    /** Quitar: la dirección deja de recibir. Los leads que ya entraron se quedan (con el nombre del formulario). */
    public static function quitar(string $id, User $u): void
    {
        $f = self::delAlcance($id, $u);
        DB::table('crm_lead_forms')->where('id', $f->id)->delete();
        Events::emit('lead_form.removed', 'crm_lead_forms', $f->id, ['name' => $f->name, 'by' => $u->id]);
    }

    public static function url(string $token): string
    {
        return rtrim((string) config('app.url'), '/').'/api/formularios/'.$token;
    }

    private static function delAlcance(string $id, User $u): object
    {
        $marcas = Access::for($u)['brands'];

        return DB::table('crm_lead_forms')->where('id', $id)->when($marcas, fn ($q) => $q->whereIn('brand_id', $marcas))->first() ?? abort(404);
    }

    private static function marcaDelAlcance(string $marca, User $u): void
    {
        $marcas = Access::for($u)['brands'];
        if (($marcas && ! in_array($marca, $marcas, true)) || ! DB::table('brands')->where('id', $marca)->exists()) {
            RuleError::fail('RN-CRM-10', 'Elige una marca de tu alcance.');
        }
    }
}
