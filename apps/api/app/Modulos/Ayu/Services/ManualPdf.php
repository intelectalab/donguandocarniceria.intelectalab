<?php

namespace App\Modulos\Ayu\Services;

use App\Models\User;
use App\Support\Access;
use App\Support\Exportar;
use App\Support\TenantContext;
use Dompdf\Dompdf;
use Dompdf\Options;
use Illuminate\Support\Facades\Validator;

/**
 * AYU-03 · Manual en PDF. La web arma el manual de la persona (el texto del sistema más lo editado en la consola, solo de
 * lo que ve) y la API lo pasa a PDF con el diseño de los PDF del sistema. Igual se revisa aquí que cada módulo esté
 * encendido en la empresa y que el rol lo pueda abrir: no se describe lo que la persona no puede usar.
 */
class ManualPdf
{
    /** Pantallas que se abren sin el módulo: las de la cuenta (todos) y las que da un permiso (igual que el menú de la web). */
    private const DE_LA_CUENTA = ['SEG-06', 'SEG-07'];

    private const POR_PERMISO = ['SEG-13' => 'seg.device.approve', 'MAE-05' => 'mae.exchange_rate.edit', 'ADS-07' => 'ads.invoice.reconcile'];

    /** Valida el manual que manda la web y lo deja solo con lo que la persona puede ver. */
    public static function datos(array $entrada, User $user): array
    {
        $d = Validator::make($entrada, [
            'alcance' => ['required', 'string', 'max:120'],
            'modulos' => ['present', 'array', 'max:60'],
            'modulos.*.codigo' => ['required', 'string', 'regex:/^[A-Z0-9]{3}$/'],
            'modulos.*.nombre' => ['required', 'string', 'max:120'],
            'modulos.*.resumen' => ['nullable', 'string', 'max:600'],
            'modulos.*.pantallas' => ['present', 'array', 'max:60'],
            'modulos.*.pantallas.*.codigo' => ['required', 'string', 'regex:/^[A-Z0-9]{3}-\d{2}$/'],
            'modulos.*.pantallas.*.nombre' => ['required', 'string', 'max:160'],
            'modulos.*.pantallas.*.queHaces' => ['required', 'string', 'max:3000'],
            'modulos.*.pantallas.*.acciones' => ['present', 'array', 'max:30'],
            'modulos.*.pantallas.*.acciones.*.boton' => ['required', 'string', 'max:200'],
            'modulos.*.pantallas.*.acciones.*.hace' => ['required', 'string', 'max:1500'],
            'modulos.*.pantallas.*.pasos' => ['present', 'array', 'max:30'],
            'modulos.*.pantallas.*.pasos.*' => ['required', 'string', 'max:800'],
            'modulos.*.pantallas.*.dudas' => ['nullable', 'array', 'max:30'],
            'modulos.*.pantallas.*.dudas.*.pregunta' => ['required', 'string', 'max:300'],
            'modulos.*.pantallas.*.dudas.*.respuesta' => ['required', 'string', 'max:2500'],
            'modulos.*.preguntas' => ['nullable', 'array', 'max:50'],
            'modulos.*.preguntas.*.pregunta' => ['required', 'string', 'max:300'],
            'modulos.*.preguntas.*.respuesta' => ['required', 'string', 'max:2500'],
            'generales' => ['nullable', 'array', 'max:80'],
            'generales.*.pregunta' => ['required', 'string', 'max:300'],
            'generales.*.respuesta' => ['required', 'string', 'max:2500'],
        ], [], ['alcance' => 'alcance', 'modulos' => 'módulos'])->validate();

        $access = Access::for($user);
        $abiertos = collect($access['modules'])->filter(fn ($a) => (bool) preg_match('/[LC]/', (string) $a))->keys();
        $todos = $abiertos->contains('*');
        $encendidos = array_merge($access['enabled_modules'], Access::MODULOS_DEL_SERVICIO);
        $puedeVer = function (string $modulo, string $pantalla) use ($todos, $abiertos, $encendidos, $user): bool {
            if (in_array($pantalla, self::DE_LA_CUENTA, true)) {
                return true;
            }
            if (isset(self::POR_PERMISO[$pantalla]) && Access::can($user, self::POR_PERMISO[$pantalla])) {
                return true;
            }

            return str_starts_with($pantalla, $modulo.'-') && in_array($modulo, $encendidos, true) && ($todos || $abiertos->contains($modulo));
        };

        $d['modulos'] = collect($d['modulos'])->map(function ($m) use ($puedeVer) {
            $m['pantallas'] = array_values(array_filter($m['pantallas'], fn ($p) => $puedeVer($m['codigo'], $p['codigo'])));

            return $m;
        })->filter(fn ($m) => $m['pantallas'] !== [])->values()->all();

        return $d;
    }

    public static function generar(array $d, User $user): string
    {
        $col = Exportar::coloresDeLaEmpresa();
        $p = '#'.ltrim((string) ($col['primary'] ?? '922242'), '#');
        $empresa = e((string) (TenantContext::tenant()['name'] ?? 'GestionCarnica'));
        $persona = e((string) $user->name);
        $alcance = e($d['alcance']);
        $impreso = now('America/Lima')->format('d/m/Y H:i');
        $nPantallas = collect($d['modulos'])->sum(fn ($m) => count($m['pantallas']));

        $indice = '';
        $cuerpo = '';
        foreach ($d['modulos'] as $i => $m) {
            $n = $i + 1;
            $indice .= '<tr><td class="n">'.$n.'</td><td><b>'.e($m['nombre']).'</b><div class="muted">'
                .e(implode(' · ', array_map(fn ($x) => $x['nombre'], $m['pantallas']))).'</div></td></tr>';

            $cuerpo .= '<div class="modulo"><div class="mod-titulo"><span class="mod-n">'.$n.'</span> '.e($m['nombre']).'</div>'
                .(! empty($m['resumen']) ? '<p class="resumen">'.self::txt($m['resumen']).'</p>' : '');
            foreach ($m['pantallas'] as $j => $s) {
                $cuerpo .= '<div class="pantalla"><h3>'.$n.'.'.($j + 1).' '.e($s['nombre']).'</h3>'
                    .'<div class="que"><div class="que-t">¿Qué estás haciendo en «'.e($s['nombre']).'»?</div>'.self::txt($s['queHaces']).'</div>';
                if ($s['acciones'] !== []) {
                    $cuerpo .= '<div class="sec">Acciones clave y botones</div><table class="acc">';
                    foreach ($s['acciones'] as $a) {
                        $cuerpo .= '<tr><td class="boton">'.e($a['boton']).'</td><td>'.self::txt($a['hace']).'</td></tr>';
                    }
                    $cuerpo .= '</table>';
                }
                if ($s['pasos'] !== []) {
                    $cuerpo .= '<div class="sec">Paso a paso</div><table class="pasos">';
                    foreach ($s['pasos'] as $k => $paso) {
                        $cuerpo .= '<tr><td class="pn">'.($k + 1).'</td><td>'.self::txt($paso).'</td></tr>';
                    }
                    $cuerpo .= '</table>';
                }
                if (! empty($s['dudas'])) {
                    $cuerpo .= '<div class="sec">Dudas frecuentes de esta pantalla</div>'.self::preguntas($s['dudas']);
                }
                $cuerpo .= '</div>';
            }
            if (! empty($m['preguntas'])) {
                $cuerpo .= '<div class="sec">Preguntas frecuentes de '.e($m['nombre']).'</div>'.self::preguntas($m['preguntas']);
            }
            $cuerpo .= '</div>';
        }
        if (! empty($d['generales'])) {
            $indice .= '<tr><td class="n">'.(count($d['modulos']) + 1).'</td><td><b>Preguntas frecuentes del sistema</b></td></tr>';
            $cuerpo .= '<div class="modulo"><div class="mod-titulo"><span class="mod-n">'.(count($d['modulos']) + 1).'</span> Preguntas frecuentes del sistema</div>'
                .self::preguntas($d['generales']).'</div>';
        }
        if ($cuerpo === '') {
            $cuerpo = '<p class="muted">Todavía no hay ayuda escrita para los módulos que usas.</p>';
        }
        $resumen = count($d['modulos']).' '.(count($d['modulos']) === 1 ? 'módulo' : 'módulos').' · '.$nPantallas.' '.($nPantallas === 1 ? 'pantalla' : 'pantallas');

        $html = <<<HTML
<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<style>
  @page { margin: 16mm 14mm 18mm; }
  body { font-family: DejaVu Sans, sans-serif; color: #1c1917; font-size: 9.5px; line-height: 1.45; }
  .portada { background: {$p}; color: #fff; padding: 26px 22px; border-radius: 10px; margin-bottom: 16px; }
  .portada .emp { font-size: 9px; text-transform: uppercase; letter-spacing: 0.9px; color: rgba(255,255,255,0.85); }
  .portada h1 { margin: 6px 0 6px; font-size: 24px; font-weight: bold; color: #fff; }
  .portada .sub { font-size: 10.5px; color: rgba(255,255,255,0.92); }
  .datos { width: 100%; border-collapse: separate; border-spacing: 6px 0; margin: 0 -6px 14px; }
  .dato { background: #faf7f4; border: 1px solid #e7e0d8; border-radius: 6px; padding: 8px 10px; width: 33%; }
  .dato .lbl { font-size: 7.5px; text-transform: uppercase; color: #6b625b; letter-spacing: 0.4px; }
  .dato .val { font-size: 11px; font-weight: bold; margin-top: 2px; }
  h2 { font-size: 13px; color: {$p}; margin: 6px 0 6px; }
  table.indice { width: 100%; border-collapse: collapse; }
  table.indice td { padding: 6px 6px; border-bottom: 1px solid #ece5dd; vertical-align: top; }
  table.indice td.n { width: 22px; color: {$p}; font-weight: bold; }
  .modulo { page-break-before: always; }
  .mod-titulo { font-size: 16px; font-weight: bold; color: {$p}; border-bottom: 2px solid {$p}; padding-bottom: 5px; margin-bottom: 8px; }
  .mod-n { display: inline-block; background: {$p}; color: #fff; border-radius: 4px; padding: 0 6px; font-size: 13px; }
  .resumen { color: #443b34; font-size: 10px; margin: 0 0 10px; }
  .pantalla { margin: 12px 0 16px; }
  .pantalla h3 { font-size: 12px; margin: 0 0 6px; color: #1c1917; }
  .que { background: #fbf3f5; border: 1px solid #ecd3da; border-radius: 6px; padding: 8px 10px; }
  .que-t { font-weight: bold; color: {$p}; margin-bottom: 2px; }
  .sec { font-size: 8px; text-transform: uppercase; letter-spacing: 0.6px; color: #6b625b; font-weight: bold; margin: 10px 0 4px; }
  table.acc, table.pasos { width: 100%; border-collapse: collapse; }
  table.acc td { padding: 5px 6px; border-bottom: 1px solid #ece5dd; vertical-align: top; }
  table.acc td.boton { width: 32%; font-weight: bold; }
  table.pasos td { padding: 3px 4px; vertical-align: top; }
  table.pasos td.pn { width: 18px; color: {$p}; font-weight: bold; text-align: right; }
  .preg { border: 1px solid #ece5dd; border-radius: 6px; padding: 6px 9px; margin-bottom: 5px; page-break-inside: avoid; }
  .preg b { display: block; margin-bottom: 2px; }
  .muted { color: #6b625b; font-size: 8.3px; }
</style>
</head>
<body>
  <div class="portada">
    <div class="emp">{$empresa} · MANUAL DE USO</div>
    <h1>Manual y autoayuda</h1>
    <div class="sub">{$alcance}</div>
  </div>
  <table class="datos"><tr>
    <td class="dato"><div class="lbl">Preparado para</div><div class="val">{$persona}</div></td>
    <td class="dato"><div class="lbl">Contenido</div><div class="val">{$resumen}</div></td>
    <td class="dato"><div class="lbl">Generado</div><div class="val">{$impreso}</div></td>
  </tr></table>
  <p class="muted">Este manual trae solo los módulos y pantallas que puedes abrir con tu usuario. La versión al día está siempre en «Manual y autoayuda», dentro del sistema.</p>
  <h2>Contenido</h2>
  <table class="indice">{$indice}</table>
  {$cuerpo}
</body>
</html>
HTML;

        $opt = new Options;
        $opt->set('isRemoteEnabled', false);
        $opt->set('isPhpEnabled', false);
        $opt->set('defaultFont', 'DejaVu Sans');
        $pdf = new Dompdf($opt);
        $pdf->loadHtml($html, 'UTF-8');
        $pdf->setPaper('A4', 'portrait');
        $pdf->render();
        $pdf->getCanvas()->page_text(500, 815, 'Página {PAGE_NUM} de {PAGE_COUNT}', 'DejaVu Sans', 7, [0.42, 0.38, 0.36]);
        $pdf->getCanvas()->page_text(40, 815, html_entity_decode($empresa).' · Manual de uso', 'DejaVu Sans', 7, [0.42, 0.38, 0.36]);

        return $pdf->output();
    }

    private static function preguntas(array $l): string
    {
        return implode('', array_map(fn ($q) => '<div class="preg"><b>'.e($q['pregunta']).'</b>'.self::txt($q['respuesta']).'</div>', $l));
    }

    /** Texto plano escapado; los saltos de línea se respetan. */
    private static function txt(string $s): string
    {
        return nl2br(e($s), false);
    }
}
