<?php

namespace App\Modulos\Tab\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modulos\Tab\Services\Analisis;
use App\Modulos\Tab\Services\Base;
use App\Modulos\Tab\Services\Catalogo;
use App\Modulos\Tab\Services\Cierre;
use App\Modulos\Tab\Services\Detalle;
use App\Modulos\Tab\Services\Metas;
use App\Modulos\Tab\Services\Motor;
use App\Modulos\Tab\Services\Tableros;
use App\Support\Exportar;
use App\Support\RuleError;
use Illuminate\Http\Request;

/** TAB · Tablero e indicadores (TAB-01 a TAB-10). Las reglas RN-TAB-01 a 10 están en App\Modulos\Tab\Services. */
class TableroController extends Controller
{
    private const SEMAFORO = ['GREEN' => 'Verde', 'AMBER' => 'Ámbar', 'RED' => 'Rojo'];

    private const ORIGEN = ['SNAPSHOT' => 'Congelado', 'LIVE' => 'En vivo', 'CACHE' => 'En vivo', 'NONE' => 'Sin cálculo', 'HIDDEN' => 'Módulo apagado'];

    private function filtros(Request $request): array
    {
        return $request->validate([
            'mes' => ['nullable', 'date_format:Y-m'], 'marca' => ['nullable', 'uuid'], 'local' => ['nullable', 'uuid'],
        ]) + ['mes' => null, 'marca' => null, 'local' => null];
    }

    /** Los tableros que el usuario puede abrir. */
    public function tableros(Request $request)
    {
        return response()->json(['tableros' => Tableros::delUsuario($request->user()), 'meses' => Tableros::meses(),
            'puede' => ['congelar' => \App\Support\Access::can($request->user(), 'tab.snapshot.run')]]);
    }

    // TAB-01 a TAB-06
    public function tablero(Request $request, string $codigo)
    {
        $f = $this->filtros($request);

        return response()->json(Tableros::datos(strtoupper($codigo), $f['mes'], $request->user(), $f['marca'], $f['local']));
    }

    /** «Actualizar»: borra la caché de los valores en vivo (tab_cache_minutes). Los meses congelados no cambian. */
    public function actualizar()
    {
        Motor::refrescar();

        return response()->json(['ok' => true]);
    }

    public function exportarTablero(Request $request, string $codigo)
    {
        $f = $this->filtros($request);
        $t = Tableros::datos(strtoupper($codigo), $f['mes'], $request->user(), $f['marca'], $f['local']);
        $filas = array_map(fn ($x) => [$x['code'], $x['name'], $x['value'], $x['unidad'], $x['meta'], self::SEMAFORO[$x['semaforo'] ?? ''] ?? '—',
            $x['anterior'], self::ORIGEN[$x['source']] ?? $x['source'], $x['formula']], $t['tabla']);
        $verde = count(array_filter($t['tabla'], fn ($x) => ($x['semaforo'] ?? null) === 'GREEN'));
        $rojo = count(array_filter($t['tabla'], fn ($x) => ($x['semaforo'] ?? null) === 'RED'));

        return Exportar::libro($t['tablero']['name'], $request->user())
            ->hoja('Indicadores', columnas: [['titulo' => 'Código', 'ancho' => 10], ['titulo' => 'Indicador', 'ancho' => 36], ['titulo' => 'Valor', 'ancho' => 13, 'tipo' => 'numero'],
                ['titulo' => 'Unidad', 'ancho' => 12], ['titulo' => 'Meta', 'ancho' => 11, 'tipo' => 'numero'], ['titulo' => 'Semáforo', 'ancho' => 10, 'tipo' => 'centro'],
                ['titulo' => 'Mes anterior', 'ancho' => 13, 'tipo' => 'numero'], ['titulo' => 'Origen', 'ancho' => 13], ['titulo' => 'Cómo se calcula', 'ancho' => 60]],
                filas: $filas, descripcion: ucfirst($t['nombre_mes']).' · '.$t['nombre_marca'].' · '.$t['nombre_local']
                    .($t['corrida'] ? ' · congelado (corrida '.$t['corrida']['run_no'].')' : ' · valores en vivo'),
                resumen: ['Indicadores' => count($filas), 'En verde' => $verde, 'En rojo' => $rojo], fijas: 2)
            ->descargar('tablero-'.strtolower($t['tablero']['code']).'-'.substr($t['mes'], 0, 7));
    }

    /** PDF gerencial del tablero (Dompdf), con los colores de la empresa, resumen de semáforos y tabla completa. */
    public function exportarTableroPdf(Request $request, string $codigo)
    {
        $f = $this->filtros($request);
        $t = Tableros::datos(strtoupper($codigo), $f['mes'], $request->user(), $f['marca'], $f['local']);
        $col = Exportar::coloresDeLaEmpresa();
        $empresa = \App\Support\TenantContext::tenant()['name'] ?? 'GestionCarnica';
        $verde = count(array_filter($t['tabla'], fn ($x) => ($x['semaforo'] ?? null) === 'GREEN'));
        $amarillo = count(array_filter($t['tabla'], fn ($x) => ($x['semaforo'] ?? null) === 'YELLOW'));
        $rojo = count(array_filter($t['tabla'], fn ($x) => ($x['semaforo'] ?? null) === 'RED'));
        $subtitulo = ucfirst($t['nombre_mes']).' · '.$t['nombre_marca'].' · '.$t['nombre_local']
            .($t['corrida'] ? ' · Congelado (corrida '.$t['corrida']['run_no'].')' : ' · Valores en vivo');

        $fmtVal = function ($val, ?string $unit, int $dec = 2): string {
            if ($val === null || $val === '') {
                return '—';
            }
            $n = number_format((float) $val, $dec, '.', ',');

            return match ($unit) {
                'PEN' => 'S/ '.$n,
                'PCT' => $n.' %',
                'KG' => $n.' kg',
                'MIN' => $n.' min',
                'HOURS', 'H' => $n.' h',
                'DAYS', 'D' => $n.' d',
                default => $n,
            };
        };

        $e = fn ($s) => htmlspecialchars((string) $s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        $filasHtml = '';
        foreach ($t['tabla'] as $x) {
            $sem = $x['semaforo'] ?? '';
            $semTxt = self::SEMAFORO[$sem] ?? '—';
            $semBg = match ($sem) {
                'GREEN' => '#dcfce7;color:#166534',
                'YELLOW' => '#fef9c3;color:#854d0e',
                'RED' => '#fee2e2;color:#991b1b',
                default => '#f3f4f6;color:#4b5563',
            };
            $dec = (int) ($x['decimals'] ?? 2);
            $valTxt = ($x['value'] === null && ! empty($x['nocalc'])) ? 'Sin cálculo' : $fmtVal($x['value'], $x['unit'] ?? null, $dec);
            $metaTxt = $fmtVal($x['meta'], $x['unit'] ?? null, $dec);
            $antTxt = $fmtVal($x['anterior'], $x['unit'] ?? null, $dec);
            $origTxt = self::ORIGEN[$x['source']] ?? $x['source'];

            $filasHtml .= '<tr>'
                .'<td><strong>'.$e($x['name']).'</strong><div class="sub">'.$e($x['formula'] ?? '').'</div></td>'
                .'<td class="num"><strong>'.$e($valTxt).'</strong></td>'
                .'<td class="num">'.$e($metaTxt).'</td>'
                .'<td class="ctr"><span class="pill" style="background:'.$semBg.'">'.$e($semTxt).'</span></td>'
                .'<td class="num">'.$e($antTxt).'</td>'
                .'<td>'.$e($origTxt).'</td>'
                .'</tr>';
        }

        $ahora = now('America/Lima')->format('d/m/Y H:i');
        $usuario = $request->user()?->name ?? '';
        $prim = '#'.$col['primary'];
        $osc = '#'.$col['primary_dark'];

        $html = <<<HTML
<!doctype html>
<html lang="es"><head><meta charset="utf-8"><style>
@page { margin: 16mm 14mm; }
body { font-family: DejaVu Sans, sans-serif; font-size: 9.5px; color: #1f2937; margin: 0; }
.header { background: {$osc}; color: #fff; padding: 14px 16px; border-radius: 6px; margin-bottom: 12px; }
.header .emp { font-size: 9px; text-transform: uppercase; letter-spacing: 0.6px; color: #f3e8ee; }
.header h1 { margin: 2px 0 4px; font-size: 16px; color: #ffffff; }
.header .sub { font-size: 10px; color: #f3e8ee; }
.kpis { width: 100%; border-collapse: separate; border-spacing: 8px 0; margin: 0 -8px 12px; }
.kpis td { border: 1px solid #e5e7eb; border-top: 3px solid {$prim}; border-radius: 5px; padding: 7px 10px; width: 25%; }
.kpis .lbl { font-size: 8px; text-transform: uppercase; color: #6b7280; }
.kpis .val { font-size: 15px; font-weight: bold; color: #111827; margin-top: 2px; }
table.data { width: 100%; border-collapse: collapse; }
table.data th { background: {$prim}; color: #fff; text-align: left; padding: 6px 7px; font-size: 8.5px; text-transform: uppercase; }
table.data th.num, table.data td.num { text-align: right; white-space: nowrap; }
table.data th.ctr, table.data td.ctr { text-align: center; }
table.data td { border-bottom: 1px solid #e5e7eb; padding: 6px 7px; vertical-align: top; }
table.data tr:nth-child(even) td { background: #fafafa; }
table.data .sub { font-size: 7.5px; color: #6b7280; margin-top: 2px; }
.pill { display: inline-block; padding: 2px 7px; border-radius: 99px; font-size: 8px; font-weight: bold; }
.footer { margin-top: 14px; font-size: 8px; color: #6b7280; border-top: 1px solid #e5e7eb; padding-top: 6px; }
</style></head><body>
<div class="header">
  <div class="emp">{$e($empresa)}</div>
  <h1>{$e($t['tablero']['name'])}</h1>
  <div class="sub">{$e($subtitulo)}</div>
</div>
<table class="kpis"><tr>
  <td><div class="lbl">Indicadores</div><div class="val">{$e(count($t['tabla']))}</div></td>
  <td><div class="lbl">En verde</div><div class="val" style="color:#166534">{$e($verde)}</div></td>
  <td><div class="lbl">En amarillo</div><div class="val" style="color:#854d0e">{$e($amarillo)}</div></td>
  <td><div class="lbl">En rojo</div><div class="val" style="color:#991b1b">{$e($rojo)}</div></td>
</tr></table>
<table class="data">
  <thead><tr>
    <th style="width:44%">Indicador</th>
    <th class="num" style="width:12%">Valor</th>
    <th class="num" style="width:12%">Meta</th>
    <th class="ctr" style="width:10%">Semáforo</th>
    <th class="num" style="width:12%">Mes anterior</th>
    <th style="width:10%">Origen</th>
  </tr></thead>
  <tbody>{$filasHtml}</tbody>
</table>
<div class="footer">Generado el {$e($ahora)} por {$e($usuario)} · {$e($empresa)}</div>
</body></html>
HTML;

        $pdf = new \Dompdf\Dompdf(['isRemoteEnabled' => false]);
        $pdf->loadHtml($html, 'UTF-8');
        $pdf->setPaper('A4', 'landscape');
        $pdf->render();

        $archivo = 'tablero-'.strtolower($t['tablero']['code']).'-'.substr($t['mes'], 0, 7).'.pdf';

        return response($pdf->output(), 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'inline; filename="'.$archivo.'"',
        ]);
    }

    // TAB-07 Catálogo de indicadores
    public function catalogo()
    {
        // Solo las definiciones (cómo se calcula cada indicador), sin cifras: lo abre también la vendedora.
        return response()->json(Catalogo::lista());
    }

    public function editarIndicador(Request $request, string $codigo)
    {
        $d = $request->validate([
            'status' => ['nullable', 'in:ACTIVE,INACTIVE'], 'visible_roles' => ['nullable', 'array'], 'visible_roles.*' => ['string', 'max:40'],
            'drilldown' => ['nullable', 'string', 'max:40'], 'decimals' => ['nullable', 'integer', 'between:0,6'], 'frequency' => ['nullable', 'string', 'max:20'],
        ]);
        $cambios = array_filter($d, fn ($v) => $v !== null);
        if ($request->exists('visible_roles')) {
            $cambios['visible_roles'] = $d['visible_roles'] ?? [];
        }

        return response()->json(Catalogo::editar(strtoupper($codigo), $cambios));
    }

    public function exportarCatalogo(Request $request)
    {
        $c = Catalogo::lista();
        $filas = array_map(fn ($x) => [$x['code'], $x['module_code'], $x['name'], $x['unidad'], $x['sentido'],
            $x['frecuencia'], $x['status'] === 'ACTIVE' ? 'Activo' : 'Inactivo', $x['con_calculo'] ? 'Sí' : 'No', $x['formula']], $c['filas']);

        return Exportar::libro('Catálogo de indicadores', $request->user())
            ->hoja('Indicadores', columnas: [['titulo' => 'Código', 'ancho' => 10], ['titulo' => 'Módulo', 'ancho' => 8], ['titulo' => 'Indicador', 'ancho' => 36],
                ['titulo' => 'Unidad', 'ancho' => 12], ['titulo' => 'Mejor si', 'ancho' => 12], ['titulo' => 'Frecuencia', 'ancho' => 12], ['titulo' => 'Estado', 'ancho' => 10],
                ['titulo' => 'Se calcula', 'ancho' => 10, 'tipo' => 'centro'], ['titulo' => 'Cómo se calcula', 'ancho' => 60]],
                filas: $filas, resumen: ['Indicadores' => count($filas)], fijas: 1)
            ->descargar('catalogo-indicadores');
    }

    // TAB-08 Metas
    public function metas(Request $request)
    {
        Base::soloSuTablero($request->user());
        $f = $request->validate(['marca' => ['nullable', 'uuid']]);

        return response()->json(Metas::lista($request->user(), $f['marca'] ?? null));
    }

    public function guardarMeta(Request $request)
    {
        $d = $request->validate([
            'code' => ['required', 'string', 'max:20'], 'target' => ['required', 'numeric'], 'tolerance_pct' => ['nullable', 'numeric', 'between:0,100'],
            'valid_from' => ['required', 'date_format:Y-m-d'], 'valid_to' => ['nullable', 'date_format:Y-m-d'],
            'brand_id' => ['nullable', 'uuid'], 'establishment_id' => ['nullable', 'uuid'], 'note' => ['nullable', 'string', 'max:80'],
        ]);

        return response()->json(Metas::guardar($d, $request->user()), 201);
    }

    public function cerrarMeta(Request $request, string $id)
    {
        $d = $request->validate(['fecha' => ['nullable', 'date_format:Y-m-d']]);

        return response()->json(Metas::cerrar($id, $d['fecha'] ?? null, $request->user()));
    }

    public function propuestas(Request $request)
    {
        return response()->json(Metas::propuestas($request->user()));
    }

    /** Vista previa del semáforo con una meta y tolerancia (RN-TAB-04), sin guardar nada. */
    public function simular(Request $request)
    {
        $d = $request->validate(['valor' => ['required', 'numeric'], 'meta' => ['required', 'numeric'], 'sentido' => ['required', 'in:HIGHER_BETTER,LOWER_BETTER,TARGET'],
            'tolerancia' => ['nullable', 'numeric', 'between:0,100']]);

        return response()->json(['semaforo' => Metas::semaforo((float) $d['valor'], (float) $d['meta'], $d['sentido'], isset($d['tolerancia']) ? (float) $d['tolerancia'] : null)]);
    }

    // TAB-09 Cierre mensual
    public function cierre(Request $request)
    {
        Base::soloSuTablero($request->user());

        return response()->json(Cierre::meses(12));
    }

    public function congelar(Request $request)
    {
        $d = $request->validate(['mes' => ['required', 'date_format:Y-m'], 'motivo' => ['nullable', 'string', 'max:500']]);
        $run = Cierre::congelar($d['mes'].'-01', $d['motivo'] ?? null, $request->user());

        return response()->json(['corrida' => $run, 'mensaje' => 'Se congelaron '.$run->kpis_count.' valores de '.Base::nombreMes($run->period).' (corrida '.$run->run_no.').'], 201);
    }

    // TAB-10 Detalle de un indicador
    public function detalle(Request $request, string $codigo)
    {
        $f = $this->filtros($request);

        return response()->json(Detalle::datos(strtoupper($codigo), $f['mes'], $request->user(), $f['marca'], $f['local']));
    }

    public function exportarDetalle(Request $request, string $codigo)
    {
        $f = $this->filtros($request);
        $codigo = strtoupper($codigo);
        $x = Detalle::datos($codigo, $f['mes'], $request->user(), $f['marca'], $f['local']);
        $sc = ['marca' => $x['marca'], 'local' => $x['local']];
        $i = $x['indicador'];
        $libro = Exportar::libro("{$codigo} · {$i['name']}", $request->user());
        $desc = ucfirst($x['nombre_mes']).' · '.$x['nombre_marca'].' · '.$x['nombre_local'].' · '.$i['formula'];
        $libro->hoja('Tendencia', columnas: [['titulo' => 'Mes', 'ancho' => 18], ['titulo' => 'Valor', 'ancho' => 13, 'tipo' => 'numero'], ['titulo' => 'Meta', 'ancho' => 12, 'tipo' => 'numero'],
            ['titulo' => 'Semáforo', 'ancho' => 10, 'tipo' => 'centro'], ['titulo' => 'Origen', 'ancho' => 18]],
            filas: array_map(fn ($t) => [ucfirst($t['nombre']), $t['value'], $t['meta'], self::SEMAFORO[$t['semaforo'] ?? ''] ?? '—',
                (self::ORIGEN[$t['source']] ?? $t['source']).($t['run_no'] ? ' (corrida '.$t['run_no'].')' : '')], $x['tendencia']),
            descripcion: $desc, resumen: ['Valor' => $i['value'] ?? '—', 'Meta' => $i['meta'] ?? '—', 'Semáforo' => self::SEMAFORO[$i['semaforo'] ?? ''] ?? '—']);
        $det = Detalle::filas($codigo, $x['mes'], $sc['marca'], $sc['local']);
        if ($det) {
            $tipos = ['texto' => null, 'fecha' => 'fecha', 'soles' => 'soles', 'numero' => 'numero', 'porcentaje' => 'porcentaje'];
            $cols = array_map(fn ($c) => array_filter(['titulo' => $c[1], 'ancho' => $c[2] === 'texto' ? 26 : 14, 'tipo' => $tipos[$c[2]] ?? null]), $det['columnas']);
            $filas = array_map(fn ($r) => array_map(fn ($c) => $c[2] === 'porcentaje' && isset($r[$c[0]]) ? $r[$c[0]] / 100 : ($r[$c[0]] ?? null), $det['columnas']),
                array_slice($det['filas'], 0, Detalle::LIMITE));
            $tot = Detalle::totales($det);
            $resumen = ['Filas' => count($det['filas'])];
            foreach ($det['columnas'] as $c) {
                if (isset($tot[$c[0]])) {
                    $resumen[$c[1]] = $c[2] === 'soles' ? 'S/ '.number_format($tot[$c[0]], 2) : $tot[$c[0]];
                }
            }
            $libro->hoja('Detalle', columnas: $cols, filas: $filas, descripcion: $det['nota'] ?? 'Las filas que forman el valor del indicador.', resumen: array_slice($resumen, 0, 4, true));
        }

        return $libro->descargar('indicador-'.strtolower($codigo).'-'.substr($x['mes'], 0, 7));
    }

    /** PDF gerencial del detalle de un indicador (TAB-10): valor, meta, tendencia 6 meses y filas de respaldo. */
    public function exportarDetallePdf(Request $request, string $codigo)
    {
        $f = $this->filtros($request);
        $codigo = strtoupper($codigo);
        $x = Detalle::datos($codigo, $f['mes'], $request->user(), $f['marca'], $f['local']);
        $i = $x['indicador'];
        $col = Exportar::coloresDeLaEmpresa();
        $empresa = \App\Support\TenantContext::tenant()['name'] ?? 'GestionCarnica';
        $e = fn ($s) => htmlspecialchars((string) $s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');

        $fmtVal = function ($val, ?string $unit, int $dec = 2): string {
            if ($val === null || $val === '') {
                return '—';
            }
            $n = number_format((float) $val, $dec, '.', ',');

            return match ($unit) {
                'PEN' => 'S/ '.$n,
                'PCT' => $n.' %',
                'KG' => $n.' kg',
                'MIN' => $n.' min',
                'HOURS', 'H' => $n.' h',
                'DAYS', 'D' => $n.' d',
                default => $n,
            };
        };

        $dec = (int) ($i['decimals'] ?? 2);
        $valTxt = ($i['value'] === null && ! empty($i['nocalc'])) ? 'Sin cálculo' : $fmtVal($i['value'], $i['unit'] ?? null, $dec);
        $metaTxt = $i['meta'] !== null ? $fmtVal($i['meta'], $i['unit'] ?? null, $dec).' ± '.($i['tolerancia'] ?? 0).' %' : 'Sin meta';
        $antTxt = $fmtVal($i['anterior'] ?? null, $i['unit'] ?? null, $dec);
        $semTxt = self::SEMAFORO[$i['semaforo'] ?? ''] ?? 'Sin meta';

        $tendHtml = '';
        foreach ($x['tendencia'] as $p) {
            $tendHtml .= '<tr>'
                .'<td>'.$e(ucfirst($p['nombre'])).'</td>'
                .'<td class="num"><strong>'.$e($fmtVal($p['value'], $i['unit'] ?? null, $dec)).'</strong></td>'
                .'<td class="num">'.$e($fmtVal($p['meta'], $i['unit'] ?? null, $dec)).'</td>'
                .'<td class="ctr">'.$e(self::SEMAFORO[$p['semaforo'] ?? ''] ?? '—').'</td>'
                .'<td>'.$e((self::ORIGEN[$p['source']] ?? $p['source']).($p['run_no'] ? ' (corrida '.$p['run_no'].')' : '')).'</td>'
                .'</tr>';
        }

        $det = Detalle::filas($codigo, $x['mes'], $x['marca'], $x['local']);
        $detHtml = '';
        if ($det && ! empty($det['filas'])) {
            $th = '';
            foreach ($det['columnas'] as [$ck, $ct, $ctipo]) {
                $cls = in_array($ctipo, ['texto', 'fecha'], true) ? '' : ' class="num"';
                $th .= '<th'.$cls.'>'.$e($ct).'</th>';
            }
            $tb = '';
            foreach (array_slice($det['filas'], 0, 200) as $r) {
                $tb .= '<tr>';
                foreach ($det['columnas'] as [$ck, , $ctipo]) {
                    $v = $r[$ck] ?? null;
                    $txt = match ($ctipo) {
                        'soles' => $v === null ? '—' : 'S/ '.number_format((float) $v, 2, '.', ','),
                        'porcentaje' => $v === null ? '—' : number_format((float) $v, 1, '.', ',').' %',
                        'kg' => $v === null ? '—' : number_format((float) $v, 3, '.', ',').' kg',
                        'numero' => $v === null ? '—' : number_format((float) $v, 2, '.', ','),
                        default => ($v === null || $v === '') ? '—' : (string) $v,
                    };
                    $cls = in_array($ctipo, ['texto', 'fecha'], true) ? '' : ' class="num"';
                    $tb .= '<td'.$cls.'>'.$e($txt).'</td>';
                }
                $tb .= '</tr>';
            }
            $aviso = count($det['filas']) > 200 ? '<p class="nota-tabla">Mostrando las primeras 200 de '.count($det['filas']).' filas (descarga el Excel para ver todas).</p>' : '';
            $detHtml = '<h2>Detalle de respaldo ('.count($det['filas']).' filas)</h2>'.$aviso.'<table class="data"><thead><tr>'.$th.'</tr></thead><tbody>'.$tb.'</tbody></table>';
        }

        $ahora = now('America/Lima')->format('d/m/Y H:i');
        $usuario = $request->user()?->name ?? '';
        $prim = '#'.$col['primary'];
        $osc = '#'.$col['primary_dark'];
        $subtitulo = ucfirst($x['nombre_mes']).' · '.$x['nombre_marca'].' · '.$x['nombre_local'];

        $html = <<<HTML
<!doctype html>
<html lang="es"><head><meta charset="utf-8"><style>
@page { margin: 16mm 14mm; }
body { font-family: DejaVu Sans, sans-serif; font-size: 9.5px; color: #1f2937; margin: 0; }
.header { background: {$osc}; color: #fff; padding: 14px 16px; border-radius: 6px; margin-bottom: 12px; }
.header .emp { font-size: 9px; text-transform: uppercase; letter-spacing: 0.6px; color: #f3e8ee; }
.header h1 { margin: 2px 0 4px; font-size: 16px; color: #ffffff; }
.header .sub { font-size: 10px; color: #f3e8ee; }
.formula { font-size: 9px; color: #4b5563; margin: 0 0 10px; }
.kpis { width: 100%; border-collapse: separate; border-spacing: 8px 0; margin: 0 -8px 12px; }
.kpis td { border: 1px solid #e5e7eb; border-top: 3px solid {$prim}; border-radius: 5px; padding: 7px 10px; width: 25%; }
.kpis .lbl { font-size: 8px; text-transform: uppercase; color: #6b7280; }
.kpis .val { font-size: 14px; font-weight: bold; color: #111827; margin-top: 2px; }
h2 { font-size: 11.5px; color: {$osc}; margin: 14px 0 6px; }
table.data { width: 100%; border-collapse: collapse; margin-bottom: 8px; }
table.data th { background: {$prim}; color: #fff; text-align: left; padding: 5px 7px; font-size: 8.5px; text-transform: uppercase; }
table.data th.num, table.data td.num { text-align: right; white-space: nowrap; }
table.data th.ctr, table.data td.ctr { text-align: center; }
table.data td { border-bottom: 1px solid #e5e7eb; padding: 5px 7px; }
table.data tr:nth-child(even) td { background: #fafafa; }
.nota-tabla { font-size: 8px; color: #6b7280; margin: 0 0 6px; }
.footer { margin-top: 14px; font-size: 8px; color: #6b7280; border-top: 1px solid #e5e7eb; padding-top: 6px; }
</style></head><body>
<div class="header">
  <div class="emp">{$e($empresa)}</div>
  <h1>{$e($i['name'])}</h1>
  <div class="sub">{$e($subtitulo)}</div>
</div>
<p class="formula"><strong>Cálculo:</strong> {$e($i['formula'] ?? '')}</p>
<table class="kpis"><tr>
  <td><div class="lbl">Valor</div><div class="val">{$e($valTxt)}</div></td>
  <td><div class="lbl">Meta</div><div class="val">{$e($metaTxt)}</div></td>
  <td><div class="lbl">Semáforo</div><div class="val">{$e($semTxt)}</div></td>
  <td><div class="lbl">Mes anterior</div><div class="val">{$e($antTxt)}</div></td>
</tr></table>
<h2>Tendencia (últimos 6 meses)</h2>
<table class="data">
  <thead><tr><th>Mes</th><th class="num">Valor</th><th class="num">Meta</th><th class="ctr">Semáforo</th><th>Origen</th></tr></thead>
  <tbody>{$tendHtml}</tbody>
</table>
{$detHtml}
<div class="footer">Generado el {$e($ahora)} por {$e($usuario)} · {$e($empresa)}</div>
</body></html>
HTML;

        $pdf = new \Dompdf\Dompdf(['isRemoteEnabled' => false]);
        $pdf->loadHtml($html, 'UTF-8');
        $pdf->setPaper('A4', 'landscape');
        $pdf->render();

        $archivo = 'indicador-'.strtolower($codigo).'-'.substr($x['mes'], 0, 7).'.pdf';

        return response($pdf->output(), 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'inline; filename="'.$archivo.'"',
        ]);
    }

    // TAB-11 Análisis de ventas
    private function filtrosAnalisis(Request $request): array
    {
        return $request->validate([
            'rango' => ['nullable', 'string', 'max:20'], 'desde' => ['nullable', 'date_format:Y-m-d'], 'hasta' => ['nullable', 'date_format:Y-m-d'],
            'comparar' => ['nullable', 'string', 'max:10'], 'dim' => ['nullable', 'string', 'max:10'], 'canal' => ['nullable', 'string', 'max:20'],
            'marca' => ['nullable', 'uuid'], 'local' => ['nullable', 'uuid'],
        ]);
    }

    /** TAB-11 filtra a la vendedora a sus propias ventas; los demás roles de campo no lo abren (verían las de todos). */
    private function analisisPropio(Request $request): void
    {
        if (! in_array('VENDEDORA', Base::roles($request->user()), true)) {
            Base::soloSuTablero($request->user());
        }
    }

    public function analisis(Request $request)
    {
        $this->analisisPropio($request);

        return response()->json(Analisis::datos($this->filtrosAnalisis($request), $request->user()));
    }

    public function exportarAnalisis(Request $request)
    {
        $this->analisisPropio($request);
        $x = Analisis::datos($this->filtrosAnalisis($request), $request->user());
        $dim = Analisis::DIMENSIONES[$x['filtros']['dim']];
        $fecha = fn (string $d) => \Carbon\Carbon::parse($d)->format('d/m/Y');
        $desc = 'Ventas sin IGV del '.$fecha($x['desde']).' al '.$fecha($x['hasta'])
            .($x['comparacion'] ? ' frente al '.$fecha($x['comparacion']['desde']).' al '.$fecha($x['comparacion']['hasta']) : '')
            .' · '.$x['alcance']['marca'].' · '.$x['alcance']['local'].($x['filtros']['canal'] ? ' · canal '.Analisis::CANALES[$x['filtros']['canal']] : '')
            .($x['alcance']['solo_mias'] ? ' · solo tus ventas' : '');
        $A = $x['A'];
        $pct = fn ($v) => $v === null ? null : $v / 100;
        $libro = Exportar::libro('Análisis de ventas', $request->user());
        $libro->hoja("Por {$dim}", columnas: [
            ['titulo' => $dim, 'ancho' => 32], ['titulo' => 'Venta neta', 'ancho' => 14, 'tipo' => 'soles'], ['titulo' => 'Costo', 'ancho' => 13, 'tipo' => 'soles'],
            ['titulo' => 'Margen', 'ancho' => 13, 'tipo' => 'soles'], ['titulo' => 'Margen %', 'ancho' => 10, 'tipo' => 'porcentaje'], ['titulo' => 'Kg', 'ancho' => 10, 'tipo' => 'numero'],
            ['titulo' => 'Comprobantes', 'ancho' => 12, 'tipo' => 'numero'], ['titulo' => 'Ticket', 'ancho' => 12, 'tipo' => 'soles'],
            ['titulo' => 'Comparación', 'ancho' => 14, 'tipo' => 'soles'], ['titulo' => 'Variación', 'ancho' => 13, 'tipo' => 'soles'], ['titulo' => 'Variación %', 'ancho' => 11, 'tipo' => 'porcentaje'],
            ['titulo' => 'Participación', 'ancho' => 12, 'tipo' => 'porcentaje'],
        ], filas: array_map(fn ($f) => [$f['name'], $f['a']['net'], $f['a']['cost'], $f['a']['margin'], $pct($f['a']['margin_pct']), $f['a']['kg'], $f['a']['docs'], $f['a']['ticket'],
            $f['b']['net'] ?? null, $f['delta'], $pct($f['delta_pct']), $pct($f['share'])], $x['filas']),
            descripcion: $desc, resumen: ['Venta neta' => 'S/ '.number_format($A['net'], 2), 'Margen' => 'S/ '.number_format($A['margin'], 2),
                'Margen %' => $A['margin_pct'] === null ? '—' : number_format($A['margin_pct'], 1).' %', 'Comprobantes' => $A['docs'], 'Kilos' => number_format($A['kg'], 1)]);
        if ($x['abc']) {
            $libro->hoja('Productos ABC', columnas: [['titulo' => 'Clase', 'ancho' => 8, 'tipo' => 'centro'], ['titulo' => 'Producto', 'ancho' => 40],
                ['titulo' => 'Venta neta', 'ancho' => 14, 'tipo' => 'soles'], ['titulo' => 'Acumulado', 'ancho' => 11, 'tipo' => 'porcentaje'],
                ['titulo' => 'Margen %', 'ancho' => 10, 'tipo' => 'porcentaje'], ['titulo' => 'Kg', 'ancho' => 10, 'tipo' => 'numero']],
                filas: array_map(fn ($p) => [$p['cls'], $p['name'], $p['net'], $pct($p['cum']), $pct($p['margin_pct']), $p['kg']], $x['abc']),
                descripcion: 'A: hasta el 80 % de la venta · B: el siguiente 15 % · C: el último 5 %', resumen: [
                    'A' => count(array_filter($x['abc'], fn ($p) => $p['cls'] === 'A')), 'B' => count(array_filter($x['abc'], fn ($p) => $p['cls'] === 'B')),
                    'C' => count(array_filter($x['abc'], fn ($p) => $p['cls'] === 'C'))]);
        }

        return $libro->descargar('analisis-ventas-'.strtolower($x['filtros']['dim']).'-'.$x['desde'].'-a-'.$x['hasta']);
    }
}
