<?php

namespace App\Modulos\Cmp\Services;

use App\Models\User;
use App\Modulos\Canales\Soporte as S;
use App\Modulos\Int\Services\Salientes;
use App\Modulos\Plt\Services\Dominios;
use App\Support\Almacen;
use App\Support\Events;
use App\Support\RuleError;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * CMP-14 y CMP-15 · constructor de plantillas de correo (paquete de gerencia del 19/12/2026, documento 01, cambio 2).
 *  - RN-CMP-23: la plantilla se arma con bloques (título, texto, imagen, botón, cupón, separador, espacio), sin escribir
 *    HTML. El servidor valida cada bloque y arma el HTML y la versión de solo texto: nada de lo que manda la pantalla
 *    llega al correo sin escapar. Los enlaces solo http(s).
 *  - RN-CMP-24: se edita en borrador. Una plantilla activa no cambia (una campaña aprobada mandaría otra cosa de la que
 *    se aprobó): se duplica y se edita la copia. No se archiva si una campaña por enviar la usa.
 *  - RN-CMP-25: las imágenes son PNG, JPG o GIF de hasta 2 MB, comprobadas como imagen, de la marca. El correo las
 *    muestra por un enlace público con token, sin la ruta del archivo.
 */
final class Plantillas
{
    public const TIPOS = ['titulo' => 'Título', 'texto' => 'Texto', 'imagen' => 'Imagen', 'boton' => 'Botón', 'cupon' => 'Cupón',
        'separador' => 'Separador', 'espacio' => 'Espacio'];

    public const VARIABLES = ['{{nombre}}' => 'Nombre del cliente', '{{cupon}}' => 'Código del cupón de la campaña', '{{marca}}' => 'Nombre de la marca'];

    public const ESTADOS = ['DRAFT' => 'Borrador', 'ACTIVE' => 'Activa', 'ARCHIVED' => 'Archivada'];

    private const ALINEACIONES = ['left', 'center', 'right'];

    private const MAX_BLOQUES = 40;

    private const FUENTE = "Arial,'Helvetica Neue',Helvetica,sans-serif";

    /* ------------------------------------------------------------ bloques */

    /** Estilo por omisión: el color de la marca (o el vino de la plataforma) y un fondo claro. */
    public static function estiloDe(?object $marca): array
    {
        $color = self::color($marca->primary_color ?? null) ?? '#6E1423';

        return ['color' => $color, 'fondo' => '#F4F1EC'];
    }

    private static function color(?string $c): ?string
    {
        $c = trim((string) $c);

        return preg_match('/^#[0-9A-Fa-f]{6}$/', $c) ? strtoupper($c) : null;
    }

    private static function falla(int $i, string $msg): never
    {
        RuleError::fail('RN-CMP-23', $i >= 0 ? 'Bloque '.($i + 1).": {$msg}" : $msg);
    }

    private static function texto(mixed $v, int $max): string
    {
        $v = is_string($v) ? str_replace(["\r\n", "\r"], "\n", $v) : '';
        $v = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', $v) ?? '';

        return mb_substr(trim($v), 0, $max);
    }

    private static function enlace(mixed $v, int $i): string
    {
        $u = trim(is_string($v) ? $v : '');
        if ($u === '' || mb_strlen($u) > 500 || ! preg_match('#^https?://#i', $u) || ! filter_var(str_replace(['{{cupon}}', '{{marca}}'], 'x', $u), FILTER_VALIDATE_URL)) {
            self::falla($i, 'el enlace debe empezar con https:// y ser una dirección válida.');
        }

        return $u;
    }

    /**
     * RN-CMP-23: limpia el documento de la pantalla ({estilo, bloques}) y devuelve solo lo que el constructor conoce. Lo
     * desconocido se descarta; lo inválido se rechaza con el número de bloque.
     *
     * @return array{estilo: array{color: string, fondo: string}, bloques: list<array>}
     */
    public static function normalizar(mixed $doc, string $brandId, ?array &$avisos = null): array
    {
        $doc = is_array($doc) ? $doc : [];
        $marca = DB::table('brands')->where('id', $brandId)->first();
        $base = self::estiloDe($marca);
        $estilo = ['color' => self::color($doc['estilo']['color'] ?? null) ?? $base['color'], 'fondo' => self::color($doc['estilo']['fondo'] ?? null) ?? $base['fondo']];
        $bloques = array_values(is_array($doc['bloques'] ?? null) ? $doc['bloques'] : []);
        count($bloques) <= self::MAX_BLOQUES || self::falla(-1, 'Una plantilla tiene hasta '.self::MAX_BLOQUES.' bloques.');
        $limpios = [];
        foreach ($bloques as $i => $b) {
            $b = is_array($b) ? $b : [];
            if ($avisos !== null) {
                // Vista previa: un bloque a medio llenar no frena el resto; se avisa cuál falta.
                try {
                    $una = self::normalizar(['estilo' => $estilo, 'bloques' => [$b]], $brandId);
                    $limpios[] = $una['bloques'][0];
                } catch (RuleError $e) {
                    $avisos[] = preg_replace('/^Bloque 1:/', 'Bloque '.($i + 1).':', $e->getMessage());
                }

                continue;
            }
            $tipo = (string) ($b['tipo'] ?? '');
            isset(self::TIPOS[$tipo]) || self::falla($i, 'tipo de bloque desconocido.');
            $al = in_array($b['alineacion'] ?? '', self::ALINEACIONES, true) ? $b['alineacion'] : 'left';
            $limpios[] = match ($tipo) {
                'titulo' => (function () use ($b, $i, $al) {
                    $t = self::texto($b['texto'] ?? '', 150);
                    $t !== '' || self::falla($i, 'escribe el título.');

                    return ['tipo' => 'titulo', 'texto' => $t, 'tamano' => ($b['tamano'] ?? '') === 'chico' ? 'chico' : 'grande', 'alineacion' => $al];
                })(),
                'texto' => (function () use ($b, $i, $al) {
                    $t = self::texto($b['texto'] ?? '', 3000);
                    $t !== '' || self::falla($i, 'escribe el texto.');

                    return ['tipo' => 'texto', 'texto' => $t, 'alineacion' => $al];
                })(),
                'imagen' => (function () use ($b, $i, $brandId) {
                    $id = (string) ($b['imagen_id'] ?? '');
                    $img = Str::isUuid($id) ? DB::table('email_images')->where('id', $id)->first() : null;
                    ($img && $img->brand_id === $brandId) || self::falla($i, 'elige una imagen de la marca.');
                    $ancho = in_array((int) ($b['ancho'] ?? 100), [100, 75, 50], true) ? (int) $b['ancho'] : 100;
                    $enlace = trim((string) ($b['enlace'] ?? '')) !== '' ? self::enlace($b['enlace'], $i) : null;

                    return ['tipo' => 'imagen', 'imagen_id' => $img->id, 'alt' => self::texto($b['alt'] ?? '', 150), 'ancho' => $ancho, 'enlace' => $enlace];
                })(),
                'boton' => (function () use ($b, $i, $al) {
                    $t = self::texto($b['texto'] ?? '', 60);
                    $t !== '' || self::falla($i, 'escribe el texto del botón.');

                    return ['tipo' => 'boton', 'texto' => str_replace("\n", ' ', $t), 'enlace' => self::enlace($b['enlace'] ?? '', $i), 'alineacion' => $al === 'left' ? 'center' : $al];
                })(),
                'cupon' => ['tipo' => 'cupon', 'texto' => self::texto($b['texto'] ?? '', 120) ?: 'Usa este código en tu pedido'],
                'separador' => ['tipo' => 'separador'],
                'espacio' => ['tipo' => 'espacio', 'alto' => max(8, min(64, (int) ($b['alto'] ?? 24)))],
            };
        }

        return ['estilo' => $estilo, 'bloques' => $limpios];
    }

    /** **negrita** y [texto](https://…), sobre el texto ya escapado. */
    private static function enLinea(string $t, string $color): string
    {
        $e = htmlspecialchars($t, ENT_QUOTES | ENT_HTML5, 'UTF-8');
        $e = preg_replace('/\*\*(.+?)\*\*/s', '<strong>$1</strong>', $e) ?? $e;
        $e = preg_replace_callback('/\[([^\]\n]{1,200})\]\((https?:\/\/[^\s)]{1,500})\)/i', fn ($m) => '<a href="'.$m[2].'" style="color:'.$color.';text-decoration:underline">'.$m[1].'</a>', $e) ?? $e;

        return nl2br($e, false);
    }

    private static function sinFormato(string $t): string
    {
        $t = preg_replace('/\*\*(.+?)\*\*/s', '$1', $t) ?? $t;

        return preg_replace('/\[([^\]\n]{1,200})\]\((https?:\/\/[^\s)]{1,500})\)/i', '$1 ($2)', $t) ?? $t;
    }

    /** Enlace público de una imagen del correo (lo abre el programa de correo, sin sesión). */
    public static function urlImagen(string $token, ?string $base = null): string
    {
        return ($base ?? Dominios::base())."/api/v1/publico/correo/imagen/{$token}";
    }

    /**
     * Arma el HTML del correo (tablas y estilos en línea, 600 px) y su versión de solo texto. Las variables quedan como
     * {{nombre}}, {{cupon}} y {{marca}}: las reemplaza Correo::armar al enviar, ya escapadas. El pie con la baja va en
     * la marca <!--pie-->.
     *
     * @return array{html: string, text: string}
     */
    public static function renderizar(array $doc, string $asunto, ?string $preencabezado): array
    {
        $e = fn ($s) => htmlspecialchars((string) $s, ENT_QUOTES | ENT_HTML5, 'UTF-8');
        $color = $doc['estilo']['color'];
        $fondo = $doc['estilo']['fondo'];
        $f = self::FUENTE;
        $ids = collect($doc['bloques'])->where('tipo', 'imagen')->pluck('imagen_id')->all();
        $imgs = $ids ? DB::table('email_images')->whereIn('id', $ids)->get()->keyBy('id') : collect();
        $base = Dominios::base();
        $filas = [];
        $texto = [];
        foreach ($doc['bloques'] as $b) {
            $al = $b['alineacion'] ?? 'left';
            switch ($b['tipo']) {
                case 'titulo':
                    $tam = $b['tamano'] === 'chico' ? '20px' : '26px';
                    $filas[] = "<tr><td style=\"padding:8px 32px;text-align:{$al};font:bold {$tam}/1.25 {$f};color:#1F1A17\">".$e($b['texto']).'</td></tr>';
                    $texto[] = $b['texto'];
                    break;
                case 'texto':
                    $filas[] = "<tr><td style=\"padding:8px 32px;text-align:{$al};font:16px/1.55 {$f};color:#3A3330\">".self::enLinea($b['texto'], $color).'</td></tr>';
                    $texto[] = self::sinFormato($b['texto']);
                    break;
                case 'imagen':
                    $img = $imgs[$b['imagen_id']] ?? null;
                    if (! $img) {
                        break;
                    }
                    $ancho = (int) round(536 * $b['ancho'] / 100);
                    $alto = (int) round($img->height * min($ancho, $img->width) / max(1, $img->width));
                    $tag = '<img src="'.$e(self::urlImagen($img->token, $base)).'" width="'.min($ancho, $img->width).'" height="'.$alto.'" alt="'.$e($b['alt']).'" style="display:block;margin:0 auto;max-width:100%;height:auto;border:0">';
                    if ($b['enlace']) {
                        $tag = '<a href="'.$e($b['enlace']).'">'.$tag.'</a>';
                        $texto[] = ($b['alt'] !== '' ? $b['alt'].': ' : '').$b['enlace'];
                    } elseif ($b['alt'] !== '') {
                        $texto[] = "[{$b['alt']}]";
                    }
                    $filas[] = "<tr><td style=\"padding:8px 32px;text-align:center\">{$tag}</td></tr>";
                    break;
                case 'boton':
                    $filas[] = "<tr><td style=\"padding:16px 32px;text-align:{$al}\"><a href=\"".$e($b['enlace'])."\" style=\"display:inline-block;padding:13px 26px;border-radius:6px;background:{$color};color:#FFFFFF;font:bold 16px/1.2 {$f};text-decoration:none\">".$e($b['texto']).'</a></td></tr>';
                    $texto[] = "{$b['texto']}: {$b['enlace']}";
                    break;
                case 'cupon':
                    $filas[] = "<tr><td style=\"padding:12px 32px\"><table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" style=\"border:2px dashed {$color};border-radius:8px\"><tr><td style=\"padding:16px;text-align:center;font:14px/1.4 {$f};color:#3A3330\">"
                        .$e($b['texto'])."<br><span style=\"display:inline-block;margin-top:6px;font:bold 24px/1.2 'Courier New',monospace;letter-spacing:2px;color:{$color}\">{{cupon}}</span></td></tr></table></td></tr>";
                    $texto[] = "{$b['texto']}: {{cupon}}";
                    break;
                case 'separador':
                    $filas[] = '<tr><td style="padding:12px 32px"><div style="border-top:1px solid #E4DED6;font-size:0;line-height:0">&nbsp;</div></td></tr>';
                    $texto[] = '———';
                    break;
                case 'espacio':
                    $filas[] = "<tr><td style=\"height:{$b['alto']}px;font-size:0;line-height:0\">&nbsp;</td></tr>";
                    break;
            }
        }
        $pre = $preencabezado ? '<div style="display:none;max-height:0;overflow:hidden;opacity:0">'.$e($preencabezado).'</div>' : '';
        $html = '<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'.$e($asunto).'</title></head>'
            ."<body style=\"margin:0;padding:0;background:{$fondo}\">{$pre}"
            ."<table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" style=\"background:{$fondo}\"><tr><td align=\"center\" style=\"padding:24px 12px\">"
            .'<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#FFFFFF;border-radius:8px">'
            ."<tr><td style=\"height:6px;background:{$color};border-radius:8px 8px 0 0;font-size:0;line-height:0\">&nbsp;</td></tr>"
            .'<tr><td style="height:16px;font-size:0;line-height:0">&nbsp;</td></tr>'
            .implode('', $filas)
            .'<tr><td style="padding:8px 32px 24px">'.Correo::MARCA_PIE.'</td></tr>'
            .'</table></td></tr></table></body></html>';

        return ['html' => $html, 'text' => trim(implode("\n\n", array_filter($texto, fn ($x) => $x !== '')))];
    }

    /* ------------------------------------------------------------ plantillas */

    public static function fila(string $id): object
    {
        return DB::table('email_templates')->where('id', $id)->first() ?? abort(404);
    }

    /** RN-CMP-23/24: crea o cambia un borrador. */
    public static function guardar(array $d, ?string $id, User $quien): object
    {
        return S::base(fn () => DB::transaction(function () use ($d, $id, $quien) {
            $actual = $id ? (DB::table('email_templates')->where('id', $id)->lockForUpdate()->first() ?? abort(404)) : null;
            $actual && $actual->status !== 'DRAFT' && RuleError::fail('RN-CMP-24', 'Solo se edita una plantilla en borrador: duplícala para cambiarla.');
            $marca = $actual->brand_id ?? ($d['brand_id'] ?? null);
            $marca && DB::table('brands')->where('id', $marca)->exists() || RuleError::fail('RN-CMP-19', 'Elige la marca.');
            $nombre = self::texto($d['name'] ?? '', 120);
            $nombre !== '' || RuleError::fail('RN-CMP-23', 'Ponle nombre a la plantilla.');
            $asunto = str_replace("\n", ' ', self::texto($d['subject'] ?? '', 150));
            $asunto !== '' || RuleError::fail('RN-CMP-23', 'Escribe el asunto del correo.');
            $pre = str_replace("\n", ' ', self::texto($d['preheader'] ?? '', 150)) ?: null;
            $doc = self::normalizar($d['blocks'] ?? [], $marca);
            ['html' => $html, 'text' => $txt] = self::renderizar($doc, $asunto, $pre);
            $fila = ['name' => $nombre, 'subject' => $asunto, 'preheader' => $pre, 'blocks' => json_encode($doc, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
                'html' => $html, 'text_body' => $txt, 'updated_at' => now()];
            if ($actual) {
                DB::table('email_templates')->where('id', $actual->id)->update($fila);
                $id = $actual->id;
            } else {
                $id = DB::table('email_templates')->insertGetId($fila + ['brand_id' => $marca, 'code' => S::numero('email_templates', 'EML-', 4, 'code'), 'status' => 'DRAFT',
                    'created_by' => $quien->id, 'created_at' => now()], 'id');
                Events::emit('email_template.created', 'email_templates', $id, ['brand_id' => $marca]);
            }

            return self::fila($id);
        }));
    }

    /** Pasa a activa: con asunto y al menos un título o texto. Desde ahí la pueden elegir las campañas. */
    public static function activar(string $id, User $quien): object
    {
        return DB::transaction(function () use ($id, $quien) {
            $t = DB::table('email_templates')->where('id', $id)->lockForUpdate()->first() ?? abort(404);
            $t->status === 'DRAFT' || RuleError::fail('RN-CMP-24', 'Solo se activa una plantilla en borrador.');
            $doc = json_decode((string) $t->blocks, true) ?: [];
            collect($doc['bloques'] ?? [])->whereIn('tipo', ['titulo', 'texto'])->isNotEmpty()
                || RuleError::fail('RN-CMP-23', 'Agrega al menos un título o un texto antes de activarla.');
            DB::table('email_templates')->where('id', $id)->update(['status' => 'ACTIVE', 'updated_at' => now()]);
            Events::emit('email_template.activated', 'email_templates', $id, ['by' => $quien->id]);

            return self::fila($id);
        });
    }

    public static function archivar(string $id, User $quien): object
    {
        return DB::transaction(function () use ($id, $quien) {
            $t = DB::table('email_templates')->where('id', $id)->lockForUpdate()->first() ?? abort(404);
            $t->status === 'ARCHIVED' && RuleError::fail('RN-CMP-24', 'La plantilla ya está archivada.');
            $usada = DB::table('campaigns')->where('email_template_id', $id)->whereIn('status', ['DRAFT', 'PENDING_APPROVAL', 'APPROVED'])->value('code');
            $usada && RuleError::fail('RN-CMP-24', "La campaña {$usada} la usa y todavía no sale: cámbiale la plantilla o cancélala antes.");
            DB::table('email_templates')->where('id', $id)->update(['status' => 'ARCHIVED', 'updated_at' => now()]);
            Events::emit('email_template.archived', 'email_templates', $id, ['by' => $quien->id]);

            return self::fila($id);
        });
    }

    /** Copia en borrador, para cambiar una activa sin tocar lo que ya se aprobó. */
    public static function duplicar(string $id, User $quien): object
    {
        $t = self::fila($id);

        return self::guardar(['brand_id' => $t->brand_id, 'name' => mb_substr("{$t->name} (copia)", 0, 120), 'subject' => $t->subject, 'preheader' => $t->preheader,
            'blocks' => json_decode((string) $t->blocks, true)], null, $quien);
    }

    /** Vista previa sin guardar: el HTML como lo verá el cliente, con datos de ejemplo. */
    public static function previa(array $d, string $brandId): array
    {
        $marca = DB::table('brands')->where('id', $brandId)->first() ?? abort(404);
        $avisos = [];
        $doc = self::normalizar($d['blocks'] ?? [], $brandId, $avisos);
        $asunto = str_replace("\n", ' ', self::texto($d['subject'] ?? '', 150));
        $pre = str_replace("\n", ' ', self::texto($d['preheader'] ?? '', 150)) ?: null;
        $r = self::renderizar($doc, $asunto, $pre);
        $t = (object) ['subject' => $asunto, 'preheader' => $pre, 'html' => $r['html'], 'text_body' => $r['text']];

        return Correo::armar($t, $marca, 'María', 'VUELVE10', '#baja') + ['doc' => $doc, 'warnings' => $avisos];
    }

    /** Manda la plantilla a quien la está armando (solo a su propio correo), por el conector de correo de la marca. */
    public static function enviarPrueba(string $id, User $quien): array
    {
        $t = self::fila($id);
        $correo = Correo::normalizar($quien->email) ?? RuleError::fail('RN-CMP-20', 'Tu usuario no tiene un correo válido.');
        $conector = Correo::conector($t->brand_id) ?? RuleError::fail('RN-CMP-20',
            'La marca no tiene un conector de correo activo: créalo en Integraciones › Conectores (Correo de campañas, Elastic Email).');
        $marca = DB::table('brands')->where('id', $t->brand_id)->first();
        // La prueba no tiene destinatario real: su «Darte de baja» abre la vista de ejemplo, que no da de baja a nadie.
        $cuerpo = Correo::armar($t, $marca, strtok((string) $quien->name, ' ') ?: null, 'PRUEBA10',
            Dominios::base().'/baja/prueba?marca='.rawurlencode(mb_substr((string) $marca->name, 0, 80)));
        $cuerpo['subject'] = mb_substr('[Prueba] '.$cuerpo['subject'], 0, 150);
        $ref = DB::transaction(fn () => Salientes::encolar($conector->id, 'CMP', 'MESSAGE', 'campaign.email_test', $cuerpo + ['to' => $correo, 'campaign' => $t->code],
            $t->code, 'cmp-prueba-'.Str::uuid()));

        return ['to' => $correo, 'outbox_id' => $ref];
    }

    /* ------------------------------------------------------------ imágenes */

    /** RN-CMP-25: guarda una imagen de la marca para usarla en las plantillas. */
    public static function subirImagen(UploadedFile $f, string $brandId, User $quien): object
    {
        DB::table('brands')->where('id', $brandId)->exists() || RuleError::fail('RN-CMP-19', 'Elige la marca.');
        $info = @getimagesize($f->getRealPath());
        $tipos = [IMAGETYPE_PNG => ['image/png', 'png'], IMAGETYPE_JPEG => ['image/jpeg', 'jpg'], IMAGETYPE_GIF => ['image/gif', 'gif']];
        ($info && isset($tipos[$info[2]])) || RuleError::fail('RN-CMP-25', 'La imagen debe ser PNG, JPG o GIF.');
        ($info[0] <= 4000 && $info[1] <= 4000) || RuleError::fail('RN-CMP-25', 'La imagen es muy grande: hasta 4000 × 4000 píxeles.');
        [$mime, $ext] = $tipos[$info[2]];
        $token = Str::random(40);
        $tenant = DB::selectOne('SELECT app_tenant_id() AS t')->t;
        $clave = Almacen::guardar("empresas/{$tenant}/correo/{$brandId}/{$token}.{$ext}", $f->getRealPath(), $mime);
        $nombre = mb_substr(pathinfo($f->getClientOriginalName(), PATHINFO_FILENAME), 0, 100) ?: 'imagen';
        $id = DB::table('email_images')->insertGetId(['brand_id' => $brandId, 'token' => $token, 'storage_key' => $clave, 'mime' => $mime, 'size_bytes' => (int) $f->getSize(),
            'width' => $info[0], 'height' => $info[1], 'name' => preg_replace('/[^\pL\pN ._\-]/u', '', $nombre) ?: 'imagen', 'created_by' => $quien->id, 'created_at' => now(), 'updated_at' => now()], 'id');

        return self::imagen(DB::table('email_images')->where('id', $id)->first());
    }

    public static function imagen(object $i): object
    {
        return (object) ['id' => $i->id, 'brand_id' => $i->brand_id, 'name' => $i->name, 'width' => $i->width, 'height' => $i->height, 'size_bytes' => $i->size_bytes,
            'url' => self::urlImagen($i->token), 'created_at' => $i->created_at];
    }

    /** La imagen pública del correo: solo con el token, del tipo guardado y sin que el navegador adivine otro. */
    public static function servirImagen(string $token)
    {
        preg_match('/^[A-Za-z0-9]{40}$/', $token) || abort(404);
        $t = DB::selectOne('SELECT cmp_imagen_tenant(?) AS t', [$token])?->t ?? abort(404);
        \App\Support\TenantContext::set(\App\Support\TenantContext::find($t));
        $i = DB::table('email_images')->where('token', $token)->first() ?? abort(404);

        return Almacen::mostrar($i->storage_key, $i->mime);
    }
}
