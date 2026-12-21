<?php

namespace App\Modulos\Del\Services;

use App\Support\Exportar;
use App\Support\TenantContext;
use Dompdf\Dompdf;
use Dompdf\Options;

/**
 * PDFs de Delivery (Dompdf): Hoja de ruta (DEL-03) y Ticket de entrega (DEL-18).
 */
class Pdf
{
    private const ESTADO_RUTA = [
        'PLANNED' => 'Planificada',
        'LOADING' => 'Cargando',
        'IN_ROUTE' => 'En ruta',
        'RETURNED' => 'De vuelta',
        'SETTLED' => 'Liquidada',
        'CANCELLED' => 'Cancelada',
    ];

    private const ESTADO_PARADA = [
        'PENDING' => 'Pendiente',
        'ARRIVED' => 'En el punto',
        'DELIVERED' => 'Entregado',
        'PARTIAL' => 'Parcial',
        'FAILED' => 'No entregado',
        'NOT_DELIVERED' => 'No entregado',
        'SKIPPED' => 'Omitido',
        'REASSIGNED' => 'Reasignado',
    ];

    public static function hojaDeRuta(array $h): string
    {
        $col = Exportar::coloresDeLaEmpresa();
        $p = '#'.ltrim((string) ($col['primario'] ?? '7C1D38'), '#');
        $empresa = e((string) (TenantContext::tenant()['name'] ?? 'GestionCarnica'));
        $r = $h['ruta'];
        $paradas = $h['paradas'] ?? [];

        $fecha = e(self::fecha($r['route_date'] ?? null));
        $estado = e(self::ESTADO_RUTA[$r['status'] ?? ''] ?? ($r['status'] ?? '—'));
        $asignado = e(($r['mode'] ?? '') === 'THIRD_PARTY'
            ? ('Tercero: '.($r['empresa'] ?? 'Sin empresa'))
            : (($r['plate'] ?? 'Sin vehículo').' · '.($r['repartidor'] ?? 'Sin repartidor')));

        $filasHtml = '';
        foreach ($paradas as $s) {
            $bolsas = is_array($s['bolsas'] ?? null) ? $s['bolsas'] : [];
            $etiqBolsas = implode(', ', array_map(fn ($b) => (string) ($b['label'] ?? ''), $bolsas));
            $dir = trim(implode(', ', array_filter([$s['direccion'] ?? null, $s['distrito'] ?? null])));
            $ref = $s['referencia'] ? '<div class="muted">Ref.: '.e($s['referencia']).'</div>' : '';
            $cobro = ($s['pendiente'] ?? 0) > 0
                ? '<b>Cobrar '.self::soles((float) $s['pendiente']).'</b>'
                : (($s['cobrar'] ?? 0) > 0 ? 'Pagado ('.self::soles((float) ($s['cobrado'] ?? 0)).')' : 'Pagado');
            $estParada = self::ESTADO_PARADA[$s['status'] ?? ''] ?? ($s['status'] ?? '');
            $eta = ! empty($s['eta']) ? substr((string) $s['eta'], 11, 5) : '—';

            $filasHtml .= '<tr>'
                .'<td class="num center"><b>'.(int) ($s['seq'] ?? 0).'</b></td>'
                .'<td><div><b>'.e((string) ($s['pedido'] ?? '')).'</b></div>'
                .'<div>'.e((string) ($s['cliente'] ?? '—')).'</div>'
                .'<div class="muted">'.e($estParada).'</div></td>'
                .'<td><div>'.e($dir ?: 'Sin dirección').'</div>'.$ref.'</td>'
                .'<td><div>'.e((string) ($s['franja'] ?? 'Sin franja')).'</div>'
                .'<div class="muted">~'.e($eta).' · Tel. '.e((string) ($s['telefono'] ?? '—')).'</div></td>'
                .'<td class="right"><div><b>'.count($bolsas).' bolsa(s)</b></div>'
                .'<div>'.self::kg((float) ($s['kg'] ?? 0)).'</div>'
                .($etiqBolsas !== '' ? '<div class="muted">'.e($etiqBolsas).'</div>' : '').'</td>'
                .'<td class="right">'.$cobro.'</td>'
                .'<td class="firma"></td>'
                .'</tr>';
        }

        if ($filasHtml === '') {
            $filasHtml = '<tr><td colspan="7" class="center muted" style="padding:18px">La ruta no tiene paradas registradas.</td></tr>';
        }

        $impreso = now('America/Lima')->format('d/m/Y H:i');
        $thisKg = self::kg((float) ($r['kg'] ?? 0));
        $thisKm = number_format((float) ($r['planned_km'] ?? 0), 1).' km';
        $thisCobrar = self::soles((float) ($r['cobrar'] ?? 0));
        $franja = e((string) ($r['franja'] ?? 'Sin franja'));
        $localNombre = e((string) ($r['local_nombre'] ?? ''));
        $codigoRuta = e((string) ($r['code'] ?? ''));

        $html = <<<HTML
<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<style>
  @page { margin: 14mm 12mm; }
  body { font-family: DejaVu Sans, sans-serif; color: #1c1917; font-size: 9.5px; line-height: 1.35; }
  .header { background: {$p}; color: #fff; padding: 14px 16px; border-radius: 8px; margin-bottom: 12px; }
  .header .emp { font-size: 8.5px; text-transform: uppercase; letter-spacing: 0.8px; color: rgba(255,255,255,0.82); }
  .header h1 { margin: 3px 0 4px; font-size: 16px; font-weight: bold; color: #fff; }
  .header .sub { font-size: 9.5px; color: rgba(255,255,255,0.92); }
  .kpis { width: 100%; border-collapse: separate; border-spacing: 6px 0; margin: 0 -6px 12px; }
  .kpi { background: #faf7f4; border: 1px solid #e7e0d8; border-radius: 6px; padding: 8px 10px; width: 25%; }
  .kpi .lbl { font-size: 7.5px; text-transform: uppercase; color: #6b625b; letter-spacing: 0.4px; }
  .kpi .val { font-size: 13px; font-weight: bold; color: #1c1917; margin-top: 2px; }
  .kpi .det { font-size: 8px; color: #6b625b; }
  table.lista { width: 100%; border-collapse: collapse; margin-top: 6px; }
  table.lista th { background: #f3ede6; color: #443b34; font-size: 8px; text-transform: uppercase; text-align: left; padding: 6px 6px; border-bottom: 1.5px solid #d6cdc4; }
  table.lista td { padding: 7px 6px; border-bottom: 1px solid #ece5dd; vertical-align: top; }
  table.lista tr:nth-child(even) td { background: #fcfaf8; }
  .right { text-align: right; }
  .center { text-align: center; }
  .num { width: 22px; }
  .firma { width: 72px; border-left: 1px dashed #d6cdc4; }
  .muted { color: #6b625b; font-size: 8.2px; }
  .pie { margin-top: 14px; font-size: 8px; color: #6b625b; border-top: 1px solid #e7e0d8; padding-top: 6px; }
  .firmas { width: 100%; margin-top: 22px; border-collapse: collapse; }
  .firmas td { width: 33.3%; text-align: center; padding-top: 24px; font-size: 8.5px; color: #443b34; }
  .firmas .linea { border-top: 1px solid #78716c; margin: 0 18px 4px; }
</style>
</head>
<body>
  <div class="header">
    <div class="emp">{$empresa} · HOJA DE RUTA</div>
    <h1>{$codigoRuta} — {$estado}</h1>
    <div class="sub">{$localNombre} · {$fecha} · {$franja} · {$asignado}</div>
  </div>

  <table class="kpis">
    <tr>
      <td class="kpi"><div class="lbl">Paradas</div><div class="val">{$r['paradas']}</div><div class="det">{$r['entregadas']} entregada(s)</div></td>
      <td class="kpi"><div class="lbl">Bolsas / Peso</div><div class="val">{$r['bolsas']} bolsa(s)</div><div class="det">{$thisKg}</div></td>
      <td class="kpi"><div class="lbl">Distancia estimada</div><div class="val">{$thisKm}</div><div class="det">Recorrido sugerido</div></td>
      <td class="kpi"><div class="lbl">Por cobrar en ruta</div><div class="val">{$thisCobrar}</div><div class="det">Saldo pendiente</div></td>
    </tr>
  </table>

  <table class="lista">
    <thead>
      <tr>
        <th class="center">#</th>
        <th>Pedido / Cliente</th>
        <th>Dirección y referencia</th>
        <th>Franja / Contacto</th>
        <th class="right">Bolsas / Peso</th>
        <th class="right">Cobro</th>
        <th class="center">Firma / Obs.</th>
      </tr>
    </thead>
    <tbody>{$filasHtml}</tbody>
  </table>

  <table class="firmas">
    <tr>
      <td><div class="linea"></div>Despacho / Almacén</td>
      <td><div class="linea"></div>Repartidor</td>
      <td><div class="linea"></div>Recepción al retorno</td>
    </tr>
  </table>

  <div class="pie">Generado el {$impreso} · {$empresa}</div>
</body>
</html>
HTML;

        return self::render($html, 'A4', 'portrait');
    }

    public static function ticketEntrega(array $t): string
    {
        $empresa = e((string) (TenantContext::tenant()['name'] ?? 'GestionCarnica'));
        $marca = ! empty($t['marca']) ? e((string) $t['marca']) : $empresa;
        $fecha = self::fecha($t['fecha'] ?? null);

        $lineasHtml = '';
        foreach ($t['lineas'] ?? [] as $l) {
            $det = ! empty($l['por_kg'])
                ? ($l['kg_pesado'] !== null
                    ? 'Pedido '.self::kg((float) $l['kg_pedido']).' -> Real '.self::kg((float) $l['kg_pesado'])
                    : self::kg((float) $l['kg_pedido']).' (sin pesar)')
                : number_format((float) ($l['cantidad'] ?? 0), 0).' und';

            $lineasHtml .= '<tr>'
                .'<td><div><b>'.e((string) ($l['nombre'] ?? '')).'</b></div>'
                .'<div class="muted">'.e($det).' · '.self::soles((float) ($l['precio'] ?? 0)).(! empty($l['por_kg']) ? '/kg' : '').'</div></td>'
                .'<td class="right"><b>'.self::soles((float) ($l['monto'] ?? 0)).'</b></td>'
                .'</tr>';
        }

        $extra = '';
        if (abs((float) ($t['diferencia_peso'] ?? 0)) > 0.004) {
            $dif = (float) $t['diferencia_peso'];
            $extra .= '<tr><td class="muted">Ajuste por peso real</td><td class="right">'.($dif > 0 ? '+' : '').self::soles($dif).'</td></tr>';
        }
        if ((float) ($t['delivery'] ?? 0) > 0) {
            $extra .= '<tr><td class="muted">Delivery</td><td class="right">'.self::soles((float) $t['delivery']).'</td></tr>';
        }

        $total = self::soles((float) ($t['total'] ?? 0));
        $pagado = self::soles((float) ($t['pagado'] ?? 0));
        $porCobrar = (float) ($t['por_cobrar'] ?? 0);
        $bloqueCobro = $porCobrar > 0
            ? '<div class="cobro">POR COBRAR: '.self::soles($porCobrar).'</div>'
            : '<div class="pagado">PEDIDO PAGADO</div>';

        $impreso = now('America/Lima')->format('d/m/Y H:i');
        $pedidoEsc = e((string) ($t['pedido'] ?? ''));
        $clienteEsc = e((string) ($t['cliente'] ?? ''));

        $html = <<<HTML
<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<style>
  @page { margin: 6mm 5mm; }
  body { font-family: DejaVu Sans, sans-serif; color: #1c1917; font-size: 9px; line-height: 1.3; }
  .center { text-align: center; }
  .right { text-align: right; }
  .muted { color: #57534e; font-size: 7.8px; }
  h1 { margin: 2px 0; font-size: 12px; }
  .sep { border-top: 1px dashed #a8a29e; margin: 7px 0; }
  table { width: 100%; border-collapse: collapse; }
  td { padding: 3px 0; vertical-align: top; }
  .totales td { padding: 2px 0; }
  .total { font-size: 11px; font-weight: bold; }
  .cobro { margin-top: 8px; padding: 6px; text-align: center; font-size: 11px; font-weight: bold; border: 1.5px solid #1c1917; border-radius: 4px; }
  .pagado { margin-top: 8px; padding: 5px; text-align: center; font-size: 10px; font-weight: bold; background: #ecfdf5; color: #166534; border: 1px solid #86efac; border-radius: 4px; }
  .nota { margin-top: 8px; font-size: 7.5px; color: #57534e; text-align: center; }
</style>
</head>
<body>
  <div class="center">
    <div class="muted">{$empresa}</div>
    <h1>{$marca}</h1>
    <div><b>TICKET DE ENTREGA</b></div>
    <div>Pedido {$pedidoEsc} · {$fecha}</div>
  </div>
  <div class="sep"></div>
  <div><b>Cliente:</b> {$clienteEsc}</div>
  <div class="sep"></div>
  <table>{$lineasHtml}</table>
  <div class="sep"></div>
  <table class="totales">
    {$extra}
    <tr class="total"><td>TOTAL</td><td class="right">{$total}</td></tr>
    <tr><td class="muted">Pagado</td><td class="right">{$pagado}</td></tr>
  </table>
  {$bloqueCobro}
  <div class="nota">El peso final corresponde al corte manual pesado en balanza antes del despacho.<br>Impreso {$impreso}</div>
</body>
</html>
HTML;

        // 80mm thermal width (~226.77pt) x 560pt height
        return self::render($html, [0, 0, 226.77, 560], 'portrait');
    }

    private static function render(string $html, string|array $paper, string $orientation): string
    {
        $opt = new Options;
        $opt->set('isRemoteEnabled', false);
        $opt->set('defaultFont', 'DejaVu Sans');
        $pdf = new Dompdf($opt);
        $pdf->loadHtml($html, 'UTF-8');
        $pdf->setPaper($paper, $orientation);
        $pdf->render();

        return $pdf->output();
    }

    private static function soles(float $n): string
    {
        return 'S/ '.number_format($n, 2, '.', ',');
    }

    private static function kg(float $n): string
    {
        return number_format($n, 3, '.', ',').' kg';
    }

    private static function fecha(?string $iso): string
    {
        if (! $iso) {
            return '—';
        }
        $p = explode('-', substr($iso, 0, 10));

        return count($p) === 3 ? "{$p[2]}/{$p[1]}/{$p[0]}" : $iso;
    }
}
