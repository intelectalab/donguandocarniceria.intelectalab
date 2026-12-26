<?php

namespace App\Support\Traspaso;

use Illuminate\Database\Connection;
use Illuminate\Support\Facades\DB;
use Ramsey\Uuid\Uuid;

/**
 * Traspaso de los datos de una empresa desde el sistema de RMD (respaldo MySQL) a GestionCarnica.
 *
 * Los id nuevos salen del id de RMD (UUID v5): repetir el traspaso con un respaldo más reciente da los
 * mismos id, y los pedidos (otra tanda) encuentran a su cliente y a su producto sin tabla de equivalencias.
 * Todo corre en una sola transacción: si algo falla, no queda nada a medias.
 */
class Rmd
{
    /** Espacio de nombres fijo para los UUID v5 del traspaso. */
    private const NS = '5b0f6f2e-8c1a-4f6b-9a63-3d2f7c1e9b40';

    /** Marcas de RMD (tabla `empresa`, que allá son marcas) → código y color en GestionCarnica. */
    public const MARCAS = [
        '1' => ['DG', 'Don Guando', '#B91C1C'],
        '7' => ['SP', 'Sallqa Pacha', '#15803D'],
        '3' => ['JU', 'Juanita', '#B45309'],
        '4' => ['AP', 'Apícola', '#CA8A04'],
    ];

    /**
     * Configuración de la empresa que se conserva al vaciarla: locales, almacenes, roles y permisos,
     * usuarios (la tanda de usuarios los reemplaza), parámetros, series, métodos de pago, plan contable…
     * Todo lo demás con tenant_id (productos, clientes, pedidos, lotes, entregas, CRM…) es de la demostración,
     * también los canales de mensajería, la telefonía y las integraciones (números y credenciales de prueba).
     */
    public const CONSERVAR = [
        'companies', 'establishments', 'establishment_qr_tokens', 'warehouses', 'units_of_measure', 'unit_conversions',
        'roles', 'role_permissions', 'role_module_access', 'permissions', 'tenant_modules', 'tenant_hostnames',
        'parameters', 'parameter_history', 'ui_themes', 'document_series', 'payment_methods', 'payment_method_fees',
        'order_cancel_reasons', 'order_time_slots', 'expense_categories', 'gl_accounts', 'journal_rules', 'journal_rule_lines',
        'cost_centers', 'calendar_holidays', 'waste_reasons', 'job_positions', 'kpi_definitions', 'audit_retention_policies',
        'discount_limits', 'cnt_fiscal_years', 'accounting_periods', 'users', 'user_roles', 'user_scopes',
        'notification_preferences', 'employees', 'employment_terms', 'employee_assignments', 'delivery_zones',
        'label_templates', 'fs_templates', 'fs_template_lines', 'dashboards', 'dashboard_widgets', 'control_alert_rules',
        'expense_approval_rules', 'shifts', 'official_identifiers',
        'user_devices',
    ];

    /** Línea de cada categoría de RMD (por palabras de su nombre). */
    private const LINEAS = [
        'POLLO' => 'AVES', 'GALLINA' => 'AVES', 'PATO' => 'AVES', 'PAVO' => 'AVES', 'CERDO' => 'CERDO', 'CUY' => 'CUY',
        'RES' => 'RES', 'CORDERO' => 'CORDERO', 'CABRITO' => 'CORDERO', 'CONEJO' => 'CONEJO', 'CALDO' => 'CALDOS',
        'MANTECA' => 'MANTECA', 'CAFE' => 'CAFE', 'EMBUTIDO' => 'EMBUTIDOS', 'FRUTOS SECOS' => 'FRUTOS_SECOS',
        'DESHIDRATADO' => 'FRUTOS_SECOS', 'SEMILLA' => 'FRUTOS_SECOS', 'SNACK' => 'FRUTOS_SECOS', 'MERMELADA' => 'MERMELADAS',
        'MIEL' => 'MERMELADAS', 'ALGARROBINA' => 'MERMELADAS', 'ESPECER' => 'ABARROTES', 'CONDIMENTO' => 'ABARROTES',
        'HARINA' => 'ABARROTES', 'PASTA' => 'ABARROTES', 'ACEITUNA' => 'ABARROTES', 'HUEVO' => 'ABARROTES',
        'QUESO' => 'ABARROTES', 'VINO' => 'ABARROTES',
    ];

    private const CARNES = ['CUY', 'CONEJO', 'AVES', 'CORDERO', 'CERDO', 'RES', 'CALDOS', 'EMBUTIDOS', 'MANTECA'];

    /** Productos de RMD que en realidad son cobros (delivery, adelantos): quedan inactivos, solo para el historial. */
    private const COBROS = ['DELIVERY', 'ADELANTO', 'COBRAR', 'PRODUCTO PRUEBA'];

    private Connection $db;

    /** @var array<string, int> */
    public array $conteo = [];

    /** Carpeta con los archivos bajados de RMD (vouchers/ y productos/), para la parte «archivos». */
    public ?string $carpetaArchivos = null;

    public function __construct(private DumpMysql $dump, private string $tenantId)
    {
        // Cruza empresas a propósito: las tablas están en FORCE, así que entra con el rol de mantenimiento.
        $this->db = \App\Support\Mantenimiento::db();
    }

    /** ALTER TABLE (apagar o prender disparadores) solo lo puede el dueño: se vuelve a él para esa sentencia. */
    private function comoDueno(string $sql): void
    {
        $rol = \App\Support\Mantenimiento::rolActual($this->db);
        \App\Support\Mantenimiento::salir($this->db);
        $this->db->statement($sql);
        \App\Support\Mantenimiento::volverA($rol, $this->db);
    }

    public static function id(string $tabla, string|int $id): string
    {
        return Uuid::uuid5(self::NS, "rmd:{$tabla}:{$id}")->toString();
    }

    /** @param list<string> $partes catalogo, clientes, usuarios, pedidos, caja, recetas, archivos, limpieza */
    public function ejecutar(array $partes, bool $vaciar): void
    {
        try {
            $this->db->transaction(fn () => $this->pasar($partes, $vaciar));
        } finally {
            \App\Support\Mantenimiento::entrar($this->db);
        }
    }

    private function pasar(array $partes, bool $vaciar): void
    {
        // Las columnas tenant_id toman la empresa de app.tenant_id (como en la aplicación).
        $this->db->select("SELECT set_config('app.tenant_id', ?, true)", [$this->tenantId]);
        if ($vaciar) {
            $this->vaciar();
        }
        // GC-10 #150 y #151: el resto corre como el dueño, que con FORCE ROW LEVEL SECURITY solo ve y escribe la
        // empresa de app.tenant_id: un id que ya fuera de otra empresa no se pisa (el upsert falla y no se hace
        // nada) y las búsquedas, cambios y borrados por id no salen de esta empresa.
        \App\Support\Mantenimiento::salir($this->db);
        $this->nombrarLocales();
        if (in_array('catalogo', $partes, true)) {
            $this->catalogo();
        }
        if (in_array('clientes', $partes, true)) {
            $this->clientes();
        }
        if (in_array('usuarios', $partes, true)) {
            $this->usuarios();
        }
        if (in_array('pedidos', $partes, true)) {
            $this->pedidos();
        }
        if (in_array('caja', $partes, true)) {
            $this->caja();
        }
        if (in_array('recetas', $partes, true)) {
            $this->recetas();
        }
        if (in_array('archivos', $partes, true)) {
            $this->archivos();
        }
        if (in_array('limpieza', $partes, true)) {
            $this->limpiarPruebas();
        }
    }

    /**
     * Borra los datos de la demostración de la empresa (solo su tenant_id). Las tablas se vacían en el orden
     * que permiten sus llaves: se intenta cada una y, si otra todavía la referencia, se reintenta en la vuelta
     * siguiente. Los disparadores propios (p. ej. los que impiden borrar el historial) se apagan solo dentro
     * de esta transacción.
     */
    private function vaciar(): void
    {
        $tablas = collect($this->db->select("SELECT c.table_name FROM information_schema.columns c
            JOIN information_schema.tables t ON t.table_schema = c.table_schema AND t.table_name = c.table_name AND t.table_type = 'BASE TABLE'
            WHERE c.table_schema = 'public' AND c.column_name = 'tenant_id' ORDER BY 1"))->pluck('table_name')
            ->reject(fn ($t) => in_array($t, self::CONSERVAR, true))->values()->all();

        foreach ($tablas as $t) {
            $this->comoDueno('ALTER TABLE "'.$t.'" DISABLE TRIGGER USER');
        }
        // Los colores de una marca de demostración se van con ella. Sin su marca quedarían como colores generales de la empresa.
        $n = $this->db->affectingStatement("DELETE FROM ui_themes WHERE tenant_id = ? AND brand_id IN (SELECT id FROM brands WHERE tenant_id = ? AND code <> 'DG')", [$this->tenantId, $this->tenantId]);
        if ($n) {
            $this->conteo['borrado ui_themes (de la demostración)'] = $n;
        }
        // Las referencias que se pueden dejar en blanco (columna opcional) se limpian antes: así se rompen los
        // ciclos entre tablas que se borran, y lo que se conserva deja de apuntar a datos de la demostración.
        $borrar = array_flip($tablas);
        $llaves = $this->db->select("SELECT con.conrelid::regclass::text AS tabla, con.confrelid::regclass::text AS destino,
                array_agg(att.attname::text ORDER BY att.attnum) AS columnas, bool_and(NOT att.attnotnull) AS opcional
            FROM pg_constraint con JOIN pg_attribute att ON att.attrelid = con.conrelid AND att.attnum = ANY (con.conkey)
            WHERE con.contype = 'f' AND con.connamespace = 'public'::regnamespace GROUP BY con.oid, con.conrelid, con.confrelid");
        $limpiar = function (bool $conservadas, ?array $soloEn = null) use ($llaves, $borrar) {
            foreach ($llaves as $k) {
                $tabla = trim($k->tabla, '"');
                $destino = trim($k->destino, '"');
                // Los colores que quedan son los generales y los de Don Guando, que se conserva: siguen siendo suyos.
                if ($tabla === 'ui_themes' && $destino === 'brands') {
                    continue;
                }
                if (! isset($borrar[$destino]) || ! $k->opcional || $tabla === $destino || isset($borrar[$tabla]) === $conservadas) {
                    continue;
                }
                if ($soloEn !== null && ! in_array($tabla, $soloEn, true)) {
                    continue;
                }
                if (! $this->db->table('information_schema.columns')->where('table_schema', 'public')->where('table_name', $tabla)->where('column_name', 'tenant_id')->exists()) {
                    continue;
                }
                $cols = array_map(fn ($c) => '"'.$c.'"', explode(',', trim($k->columnas, '{}')));
                $set = implode(', ', array_map(fn ($c) => "{$c} = NULL", $cols));
                $this->db->statement('SAVEPOINT limpiar');
                try {
                    if ($conservadas) {
                        $this->comoDueno('ALTER TABLE "'.$tabla.'" DISABLE TRIGGER USER');
                    }
                    $n = $this->db->affectingStatement('UPDATE "'.$tabla.'" SET '.$set.' WHERE tenant_id = ? AND '.$cols[0].' IS NOT NULL', [$this->tenantId]);
                    if ($conservadas) {
                        $this->comoDueno('ALTER TABLE "'.$tabla.'" ENABLE TRIGGER USER');
                        if ($n) {
                            $this->conteo["borrado referencia {$tabla}.".trim($k->columnas, '{}')] = $n;
                        }
                    }
                    $this->db->statement('RELEASE SAVEPOINT limpiar');
                } catch (\Illuminate\Database\QueryException) {
                    // Una regla de la tabla exige ese dato: se deja, y la fila se borra completa cuando toque.
                    $this->db->statement('ROLLBACK TO SAVEPOINT limpiar');
                }
            }
        };
        $limpiar(true);
        $apagadas = [];
        // Cada tarea es un DELETE; se reintentan en el orden que permitan las llaves.
        $tareas = [];
        foreach ($tablas as $t) {
            $tareas[$t] = ['tabla' => $t, 'sql' => 'DELETE FROM "'.$t.'" WHERE tenant_id = ?'.($t === 'brands' ? " AND code <> 'DG'" : ''), 'params' => [$this->tenantId]];
        }
        // Lo que se conserva pero depende sí o sí de un dato de la demostración (p. ej. una plantilla de mensaje
        // de una marca de demostración) se borra con él.
        foreach ($llaves as $k) {
            $tabla = trim($k->tabla, '"');
            $destino = trim($k->destino, '"');
            $cols = explode(',', trim($k->columnas, '{}'));
            if (! isset($borrar[$destino]) || isset($borrar[$tabla]) || $k->opcional || count($cols) !== 1) {
                continue;
            }
            $this->comoDueno('ALTER TABLE "'.$tabla.'" DISABLE TRIGGER USER');
            $apagadas[] = $tabla;
            $filtro = $destino === 'brands' ? " AND code <> 'DG'" : '';
            $tareas["{$tabla} → {$destino}"] = ['tabla' => "{$tabla} (de la demostración)",
                'sql' => 'DELETE FROM "'.$tabla.'" WHERE tenant_id = ? AND "'.$cols[0].'" IN (SELECT id FROM "'.$destino.'" WHERE tenant_id = ?'.$filtro.')',
                'params' => [$this->tenantId, $this->tenantId]];
        }

        $pendientes = array_keys($tareas);
        $errores = [];
        $ciclos = false;
        for ($vuelta = 0; $pendientes && $vuelta < 40; $vuelta++) {
            $siguen = [];
            foreach ($pendientes as $t) {
                $this->db->statement('SAVEPOINT vaciar');
                try {
                    $n = $this->db->affectingStatement($tareas[$t]['sql'], $tareas[$t]['params']);
                    $this->db->statement('RELEASE SAVEPOINT vaciar');
                    if ($n) {
                        $clave = "borrado {$tareas[$t]['tabla']}";
                        $this->conteo[$clave] = ($this->conteo[$clave] ?? 0) + $n;
                    }
                } catch (\Illuminate\Database\QueryException $e) {
                    $this->db->statement('ROLLBACK TO SAVEPOINT vaciar');
                    $siguen[] = $t;
                    $errores[$t] = strtok($e->getPrevious()?->getMessage() ?? $e->getMessage(), "\n");
                }
            }
            if (count($siguen) === count($pendientes)) {
                // Atascadas en un ciclo: se dejan en blanco sus referencias opcionales y se intenta otra vez.
                if (! empty($ciclos)) {
                    break;
                }
                $ciclos = true;
                $limpiar(false, array_values(array_intersect($siguen, $tablas)));
            } else {
                $ciclos = false;
            }
            $pendientes = $siguen;
        }
        foreach (array_unique([...$tablas, ...$apagadas]) as $t) {
            $this->comoDueno('ALTER TABLE "'.$t.'" ENABLE TRIGGER USER');
        }
        if ($pendientes) {
            $detalle = implode("\n", array_map(fn ($t) => "  {$t}: ".($errores[$t] ?? ''), $pendientes));
            throw new \RuntimeException("No se pudieron vaciar estas tablas (las referencia algo que se conserva):\n{$detalle}");
        }
    }

    private function catalogo(): void
    {
        $empresa = $this->db->table('brands')->where('tenant_id', $this->tenantId)->where('code', 'DG')->value('company_id')
            ?? $this->db->table('companies')->where('tenant_id', $this->tenantId)->orderBy('created_at')->value('id');

        // Marcas: Don Guando ya existe; las demás se crean (o se actualizan si se repite el traspaso).
        $marcas = [];
        $orden = 1;
        foreach (self::MARCAS as $rmd => [$code, $nombre, $color]) {
            $id = $this->db->table('brands')->where('tenant_id', $this->tenantId)->where('code', $code)->value('id');
            if (! $id) {
                $id = self::id('empresa', $rmd);
                $this->db->table('brands')->insert(['id' => $id, 'tenant_id' => $this->tenantId, 'company_id' => $empresa, 'code' => $code,
                    'name' => $nombre, 'primary_color' => $color, 'status' => 'ACTIVE', 'sort_order' => $orden]);
                $this->contar('marcas');
            }
            $marcas[$rmd] = ['id' => $id, 'code' => $code, 'name' => $nombre];
            $orden++;
        }

        // Categorías: en GestionCarnica son de toda la empresa; las de igual nombre se juntan.
        $categorias = [];
        $porNombre = [];
        foreach ($this->dump->filas('tb_categoria') as $c) {
            $nombre = self::nombreBonito($c['categoria']);
            $clave = self::clave($nombre);
            if (! isset($porNombre[$clave])) {
                $porNombre[$clave] = ['id' => self::id('tb_categoria', $c['id']), 'name' => $nombre, 'line' => self::linea($nombre)];
            }
            $categorias[$c['id']] = ['id' => $porNombre[$clave]['id'], 'marca' => $c['marca'], 'line' => $porNombre[$clave]['line']];
        }
        $sinCategoria = self::id('tb_categoria', 'sin');
        $porNombre['_sin'] = ['id' => $sinCategoria, 'name' => 'Otros', 'line' => 'OTROS'];
        $codigos = [];
        $orden = 10;
        foreach ($porNombre as $c) {
            $code = self::codigoUnico(self::clave($c['name']), $codigos);
            $this->db->table('product_categories')->upsert([['id' => $c['id'], 'tenant_id' => $this->tenantId, 'code' => $code,
                'name' => $c['name'], 'line' => $c['line'], 'sort_order' => $orden, 'status' => 'ACTIVE', 'source' => 'RMD']],
                ['id'], ['name', 'line', 'sort_order', 'updated_at' => now()]);
            $orden += 10;
            $this->contar('categorías');
        }

        $uom = $this->db->table('units_of_measure')->pluck('id', 'code');
        // Una lista de precios de público por marca, como las de la demostración.
        $listas = [];
        foreach ($marcas as $rmd => $m) {
            $listas[$rmd] = self::id('lista', $rmd);
            $this->db->table('price_lists')->upsert([['id' => $listas[$rmd], 'tenant_id' => $this->tenantId, 'code' => "{$m['code']}-PUB",
                'name' => "Público {$m['name']}", 'brand_id' => $m['id'], 'priority' => 100, 'currency' => 'PEN', 'includes_igv' => true,
                'status' => 'ACTIVE', 'customer_types' => '[]',
                'channels' => json_encode(['WEB', 'WHATSAPP', 'TIKTOK', 'FACEBOOK', 'INSTAGRAM', 'PHONE', 'COUNTER'])]],
                ['id'], ['name', 'updated_at' => now()]);
        }

        $productos = [];
        $variantes = [];
        $precios = [];
        $hoy = now()->toDateString();
        foreach ($this->dump->filas('tb_producto') as $p) {
            $cat = $categorias[$p['categoria_id']] ?? null;
            $rmdMarca = isset(self::MARCAS[$cat['marca'] ?? '']) ? $cat['marca'] : '1';
            $marca = $marcas[$rmdMarca];
            $linea = $cat['line'] ?? 'OTROS';
            $nombre = self::texto($p['nombre'], 255);
            $cobro = in_array(mb_strtoupper(trim($nombre)), self::COBROS, true);
            $carne = in_array($linea, self::CARNES, true);
            $porKilo = strtolower(trim($p['unidad_medida'])) === 'kg';
            $idP = self::id('tb_producto', $p['id']);
            $codigo = sprintf('%s-%04d', $marca['code'], $p['id']);
            $activo = $p['activo'] === '1' && ! $cobro;
            $productos[] = ['id' => $idP, 'tenant_id' => $this->tenantId, 'brand_id' => $marca['id'], 'category_id' => $cat['id'] ?? $sinCategoria,
                'code' => $codigo, 'name' => $nombre, 'line' => $linea, 'product_type' => $cobro ? 'SERVICE' : 'GOODS',
                'origin' => $carne ? 'PRODUCED' : 'RESALE', 'storage' => $linea === 'CALDOS' ? 'FROZEN' : ($carne ? 'CHILLED' : 'AMBIENT'),
                'shelf_life_days' => $linea === 'CALDOS' ? 90 : ($carne ? 5 : 180), 'igv_affectation' => '10', 'requires_lot' => false,
                'status' => $activo ? 'ACTIVE' : 'INACTIVE', 'source' => 'RMD', 'created_at' => $p['created_at'] ?? now(), 'updated_at' => $p['updated_at']];
            $idV = self::id('tb_producto:variante', $p['id']);
            $variantes[] = ['id' => $idV, 'tenant_id' => $this->tenantId, 'product_id' => $idP, 'brand_id' => $marca['id'], 'sku' => $codigo,
                'name' => $nombre, 'uom_id' => $porKilo ? $uom['KGM'] : $uom['NIU'], 'sale_mode' => $porKilo ? 'KG' : 'UNIT',
                'qty_step' => $porKilo ? 0.05 : 1, 'min_order_qty' => $porKilo ? 0.05 : 1, 'std_cost' => (float) $p['precio_compra'],
                'sellable' => ! $cobro, 'line' => $linea, 'status' => $activo ? 'ACTIVE' : 'INACTIVE',
                'created_at' => $p['created_at'] ?? now(), 'updated_at' => $p['updated_at']];
            if ((float) $p['precio_venta'] > 0) {
                $precios[] = ['id' => self::id('precio', $p['id']), 'tenant_id' => $this->tenantId, 'list_id' => $listas[$rmdMarca], 'variant_id' => $idV,
                    'price' => (float) $p['precio_venta'], 'basis' => $porKilo ? 'KG' : 'UNIT', 'valid_from' => $hoy, 'reason' => 'Traspaso desde RMD'];
            }
        }
        foreach (array_chunk($productos, 300) as $lote) {
            $this->db->table('products')->upsert($lote, ['id'], ['brand_id', 'category_id', 'name', 'line', 'status', 'updated_at']);
        }
        foreach (array_chunk($variantes, 300) as $lote) {
            $this->db->table('product_variants')->upsert($lote, ['id'], ['brand_id', 'name', 'uom_id', 'sale_mode', 'std_cost', 'line', 'status', 'updated_at']);
        }
        foreach (array_chunk($precios, 300) as $lote) {
            $this->db->table('price_list_items')->upsert($lote, ['id'], ['price', 'basis']);
        }
        $this->conteo['productos'] = count($productos);
        $this->conteo['precios'] = count($precios);
    }

    private function clientes(): void
    {
        // Direcciones de RMD por cliente (la principal primero).
        $direcciones = [];
        foreach ($this->dump->filas('client_direcciones') as $d) {
            $direcciones[$d['id_cliente']][] = $d;
        }

        $clientes = [];
        $dirs = [];
        $porDocumento = [];
        foreach ($this->dump->filas('client_guando') as $c) {
            $nombre = self::texto($c['Nombre/RazonSocial'], 255) ?: 'Cliente sin nombre';
            [$tipoDoc, $doc] = self::documento($c['RUC'], $c['DNI']);
            // Un documento identifica a un solo cliente: los repetidos en RMD se juntan en el primero.
            if ($doc && isset($porDocumento["{$tipoDoc}:{$doc}"])) {
                $this->equivalencias[$c['id']] = $porDocumento["{$tipoDoc}:{$doc}"];
                $this->contar('clientes repetidos juntados');

                continue;
            }
            $id = self::id('client_guando', $c['id']);
            if ($doc) {
                $porDocumento["{$tipoDoc}:{$doc}"] = $id;
            }
            $email = filter_var(trim((string) $c['correo']), FILTER_VALIDATE_EMAIL) ? mb_strtolower(trim($c['correo'])) : null;
            $clientes[] = ['id' => $id, 'tenant_id' => $this->tenantId, 'doc_type' => $tipoDoc, 'doc_number' => $doc, 'full_name' => $nombre,
                'phone' => self::telefono($c['Telefono']), 'email' => $email,
                'customer_type' => mb_strtolower(trim($c['Tipo'])) === 'empresa' ? 'BUSINESS' : 'PERSON', 'status' => 'ACTIVE',
                'created_by' => 'Traspaso RMD', 'notes' => "Traído del sistema anterior (cliente {$c['id']}).",
                'created_at' => $c['created_at'] ?? now(), 'updated_at' => $c['updated_at']];

            $lista = $direcciones[$c['id']] ?? [];
            usort($lista, fn ($a, $b) => (int) $b['es_principal'] <=> (int) $a['es_principal']);
            if (! $lista && trim((string) $c['direccion']) !== '') {
                $lista = [['id' => "c{$c['id']}", 'direccion' => $c['direccion'], 'link_google_maps' => $c['link_google_maps'], 'es_principal' => '1',
                    'created_at' => $c['created_at'], 'updated_at' => $c['updated_at']]];
            }
            foreach ($lista as $i => $d) {
                $linea = self::direccion($d['direccion']);
                if ($linea === '') {
                    continue;
                }
                $enlace = trim((string) $d['link_google_maps']);
                [$lat, $lng] = self::coordenadas($enlace);
                $dirs[] = ['id' => self::id('client_direcciones', $d['id']), 'tenant_id' => $this->tenantId, 'customer_id' => $id,
                    'label' => $i === 0 ? 'Principal' : 'Dirección '.($i + 1), 'address_line' => $linea,
                    'reference' => $enlace !== '' && strlen($enlace) <= 240 ? "Ubicación: {$enlace}" : '',
                    'lat' => $lat, 'lng' => $lng, 'pin_source' => $lat !== null ? 'MAP' : null, 'needs_pin' => $lat === null,
                    'is_default' => $i === 0, 'status' => 'ACTIVE', 'created_at' => $d['created_at'] ?? now(), 'updated_at' => $d['updated_at']];
            }
        }
        foreach (array_chunk($clientes, 500) as $lote) {
            $this->db->table('customers')->upsert($lote, ['id'], ['doc_type', 'doc_number', 'full_name', 'phone', 'email', 'customer_type', 'updated_at']);
        }
        foreach (array_chunk($dirs, 500) as $lote) {
            $this->db->table('customer_addresses')->upsert($lote, ['id'], ['label', 'address_line', 'reference', 'updated_at']);
        }
        $this->conteo['clientes'] = count($clientes);
        $this->conteo['direcciones'] = count($dirs);
        $this->conteo['direcciones con ubicación en el mapa'] = count(array_filter($dirs, fn ($d) => $d['lat'] !== null));
    }

    /** Estados de pedido de RMD: 0 borrador, 1 pendiente, 2 entregado, 3 anulado, 4 reprogramado, 5 reposición. */
    private const ESTADOS = ['0' => 'DRAFT', '1' => 'CONFIRMED', '2' => 'DELIVERED', '3' => 'CANCELLED', '4' => 'CONFIRMED', '5' => 'DELIVERED'];

    /** Forma de pago de RMD → método de pago de GestionCarnica y la cuenta donde entra el dinero. */
    private const PAGOS = [
        'yape' => ['YAPE', 'YAPE'], 'efectivo' => ['CASH', 'CAJA'], 'transferencia' => ['TRANSFER', 'BANCO'],
        'plin' => ['PLIN', 'PLIN'], 'tarjeta' => ['CARD', 'POS'], 'pago web' => ['MP', 'WEB'],
    ];

    /** Cuentas donde entra el dinero de los pedidos (se completan los datos del banco después, en Caja). */
    private const CUENTAS = [
        'CAJA' => ['Caja principal', 'CASH_REGISTER'], 'YAPE' => ['Yape', 'WALLET'], 'PLIN' => ['Plin', 'WALLET'],
        'BANCO' => ['Transferencias bancarias', 'BANK'], 'POS' => ['Tarjeta (POS)', 'CARD_ACQUIRER'], 'WEB' => ['Pagos web', 'GATEWAY'],
    ];

    /**
     * Historial de pedidos de RMD (tb_pedido y tb_pedido_detalle), marcados como importados. Cada pedido va a la
     * marca con más venta en sus productos; lo pagado entra como un pago aplicado al pedido.
     */
    private function pedidos(): void
    {
        $local = $this->locales()['1'];
        $locales = $this->locales();
        $usuarios = array_flip($this->db->table('users')->where('tenant_id', $this->tenantId)->pluck('id')->all());
        $usuario = fn ($rmd) => $rmd !== null && isset($usuarios[self::id('users', $rmd)]) ? self::id('users', $rmd) : null;
        $metodos = $this->db->table('payment_methods')->where('tenant_id', $this->tenantId)->pluck('id', 'code');
        $cuentas = [];
        foreach (self::CUENTAS as $code => [$nombre, $tipo]) {
            $id = $this->db->table('cash_accounts')->where('tenant_id', $this->tenantId)->where('code', $code)->value('id');
            if (! $id) {
                $id = self::id('cuenta', $code);
                $this->db->table('cash_accounts')->insert(['id' => $id, 'tenant_id' => $this->tenantId, 'code' => $code, 'name' => $nombre,
                    'account_type' => $tipo, 'establishment_id' => $tipo === 'CASH_REGISTER' ? $local : null, 'currency' => 'PEN', 'status' => 'ACTIVE']);
                $this->contar('cuentas de caja');
            }
            $cuentas[$code] = $id;
        }

        // Marca y forma de venta de cada producto, y la lista de precios de cada marca.
        $marcaDeCategoria = [];
        foreach ($this->dump->filas('tb_categoria') as $c) {
            $marcaDeCategoria[$c['id']] = isset(self::MARCAS[$c['marca']]) ? $c['marca'] : '1';
        }
        $productos = [];
        foreach ($this->dump->filas('tb_producto') as $p) {
            $productos[$p['id']] = ['marca' => $marcaDeCategoria[$p['categoria_id']] ?? '1', 'kg' => strtolower(trim($p['unidad_medida'])) === 'kg'];
        }
        $marcas = [];
        foreach (self::MARCAS as $rmd => [$code]) {
            $marcas[$rmd] = $this->db->table('brands')->where('tenant_id', $this->tenantId)->where('code', $code)->value('id');
        }
        $clientes = $this->idsDeClientes();
        $direcciones = [];
        foreach ($this->db->table('customer_addresses')->where('tenant_id', $this->tenantId)->get(['id', 'customer_id', 'address_line']) as $d) {
            $direcciones[$d->customer_id][self::clave($d->address_line)] = $d->id;
        }

        $lineas = [];
        foreach ($this->dump->filas('tb_pedido_detalle') as $l) {
            if ($l['id_pedido'] !== null && isset($productos[$l['id_producto']])) {
                $lineas[$l['id_pedido']][] = $l;
            } else {
                $this->contar('líneas sin pedido o sin producto (omitidas)');
            }
        }

        $ordenes = $filas = $pagos = $aplicaciones = [];
        $numeros = [];
        foreach ($this->dump->filas('tb_pedido') as $o) {
            $cliente = $clientes[$o['id_cliente']] ?? null;
            if (! $cliente) {
                $this->contar('pedidos sin cliente (omitidos)');

                continue;
            }
            $id = self::id('tb_pedido', $o['id']);
            $mias = $lineas[$o['id']] ?? [];
            // La marca del pedido: la de más venta entre sus productos.
            $porMarca = [];
            foreach ($mias as $l) {
                $m = $productos[$l['id_producto']]['marca'];
                $porMarca[$m] = ($porMarca[$m] ?? 0) + (float) $l['subtotal'];
            }
            arsort($porMarca);
            $rmdMarca = array_key_first($porMarca) ?? '1';
            $estado = self::ESTADOS[$o['estado']] ?? 'CONFIRMED';
            // En RMD «total» es lo que falta cobrar (queda en 0 al pagarse); el monto del pedido es «total_original»
            // (productos + delivery − descuento). Los pedidos antiguos no lo tienen: ahí «total» es el monto.
            $total = round((float) str_replace(',', '', (string) ($o['total_original'] ?? $o['total'])), 2);
            $suma = round(array_sum(array_map(fn ($l) => (float) $l['subtotal'], $mias)), 2);
            $pagado = match ((string) $o['E_Pago']) { '1' => $total, '2' => min($total, (float) $o['pago_parcial']), default => 0.0 };
            if ($estado === 'DELIVERED' && $pagado >= $total && $total > 0) {
                $estado = 'CLOSED';
            }
            $pagadoAnulado = $estado === 'CANCELLED' && $pagado > 0 ? $pagado : 0.0;
            if ($pagadoAnulado) {
                $pagado = 0.0; // anulado: no se registra un cobro que no queda
            }
            [$metodo, $cuenta] = self::PAGOS[mb_strtolower(trim((string) $o['T_Pago']))] ?? ['CASH', 'CAJA'];
            $numero = trim((string) $o['codigo']) !== '' ? trim($o['codigo']) : "RMD-{$o['id']}";
            if (isset($numeros[$numero])) {
                $numero .= "-{$o['id']}";
            }
            $numeros[$numero] = true;
            $textoDireccion = self::direccion($o['direccion']);
            $direccion = $direcciones[$cliente][self::clave($textoDireccion)] ?? null;
            $notas = array_filter([self::texto($o['comentario'], 300),
                $direccion || $textoDireccion === '' ? null : 'Dirección: '.$textoDireccion,
                trim((string) $o['link_google_maps']) !== '' ? 'Ubicación: '.trim($o['link_google_maps']) : null,
                $o['estado'] === '4' ? 'Reprogramado en el sistema anterior.' : null,
                $o['estado'] === '5' ? 'Reposición en el sistema anterior.' : null,
                $pagadoAnulado ? 'En el sistema anterior figuraba pagado S/ '.number_format($pagadoAnulado, 2).'.' : null]);
            $creado = $o['created_at'] ?? $o['fecha_entrega'];
            $cambio = $o['updated_at'] ?? $creado;
            $kg = 0.0;
            $unidades = 0;
            foreach ($mias as $n => $l) {
                $esKg = $productos[$l['id_producto']]['kg'];
                $esKg ? $kg += (float) $l['cantidad'] : $unidades += (int) ceil((float) $l['cantidad']);
                $precio = (float) $l['precio'];
                $filas[] = ['id' => self::id('tb_pedido_detalle', $l['id']), 'tenant_id' => $this->tenantId, 'sales_order_id' => $id, 'line_no' => $n + 1,
                    'variant_id' => self::id('tb_producto:variante', $l['id_producto']), 'qty' => (float) $l['cantidad'], 'unit_price' => $precio,
                    'list_price' => $precio, 'price_basis' => $esKg ? 'KG' : 'UNIT', 'price_list_id' => self::id('lista', $productos[$l['id_producto']]['marca']),
                    'discount_pct' => 0, 'discount_amount' => 0, 'est_amount' => (float) $l['subtotal'],
                    'final_amount' => in_array($estado, ['DELIVERED', 'CLOSED'], true) ? (float) $l['subtotal'] : null,
                    'created_at' => $l['created_at'] ?? $creado, 'updated_at' => $l['updated_at']];
            }
            $ordenes[] = ['id' => $id, 'tenant_id' => $this->tenantId, 'number' => mb_substr($numero, 0, 40), 'brand_id' => $marcas[$rmdMarca],
                'establishment_id' => $locales[$o['id_almacen']] ?? $local, 'channel' => 'WHATSAPP', 'customer_id' => $cliente, 'billing_customer_id' => $cliente,
                'seller_id' => $usuario($o['id_usuario']), 'driver_user_id' => $usuario($o['delivery']),
                'address_id' => $direccion, 'fulfillment' => 'DELIVERY', 'delivery_date' => substr((string) $o['fecha_entrega'], 0, 10),
                'requested_doc_type' => 'RECEIPT', 'payment_method_id' => $metodos[$metodo] ?? null, 'status' => $estado,
                'estimated_total' => max(0, $suma), 'final_total' => $total,
                'delivery_fee' => (int) $o['delivery_gratis'] === 1 ? 0 : max(0, (float) $o['costo_delivery']),
                'paid_amount' => max(0, $pagado), 'discount_total' => max(0, (float) $o['descuento']),
                'discount_status' => (float) $o['descuento'] > 0 ? 'APPLIED' : 'NONE', 'contact_phone' => self::telefono($o['telefono']),
                'notes' => $notas ? implode("\n", $notas) : null, 'reschedule_count' => $o['estado'] === '4' ? 1 : 0, 'units' => $unidades,
                'est_kg' => round($kg, 3), 'external_ref' => (string) $o['id'], 'origin_ref' => 'RMD', 'imported' => true, 'import_batch' => 'RMD',
                'returned_amount' => (float) $o['devolucion'] > 0 ? (float) $o['devolucion'] : null,
                'confirmed_at' => $estado === 'DRAFT' ? null : $creado,
                'delivered_at' => in_array($estado, ['DELIVERED', 'CLOSED'], true) ? $cambio : null,
                'closed_at' => $estado === 'CLOSED' ? $cambio : null,
                'cancelled_at' => $estado === 'CANCELLED' ? $cambio : null, 'cancel_reason' => $estado === 'CANCELLED' ? 'Anulado en el sistema anterior' : null,
                'created_at' => $creado, 'updated_at' => $cambio, 'last_activity_at' => $cambio];

            if ($pagado > 0 && $estado !== 'CANCELLED') {
                $idPago = self::id('pago', $o['id']);
                $pagos[] = ['id' => $idPago, 'tenant_id' => $this->tenantId, 'number' => "RMD-{$o['id']}", 'customer_id' => $cliente,
                    'payment_method_id' => $metodos[$metodo] ?? $metodos['CASH'], 'cash_account_id' => $cuentas[$cuenta], 'amount' => $pagado,
                    'paid_at' => $cambio, 'status' => 'CONFIRMED', 'brand_id' => $marcas[$rmdMarca], 'establishment_id' => $locales[$o['id_almacen']] ?? $local,
                    'received_by' => $usuario($o['id_usuario']),
                    'fee_amount' => max(0, (float) $o['comision_banco']), 'reconciliation_status' => 'NOT_APPLICABLE', 'source' => 'RMD',
                    'notes' => "Pago del pedido {$numero} en el sistema anterior.", 'created_at' => $cambio, 'updated_at' => $cambio];
                $aplicaciones[] = ['id' => self::id('aplicacion', $o['id']), 'tenant_id' => $this->tenantId, 'payment_id' => $idPago, 'line_no' => 1,
                    'order_id' => $id, 'amount' => $pagado, 'created_at' => $cambio];
            }
        }

        foreach (array_chunk($ordenes, 300) as $lote) {
            $this->db->table('sales_orders')->upsert($lote, ['id'], ['status', 'final_total', 'paid_amount', 'notes', 'seller_id', 'driver_user_id', 'establishment_id',
                'updated_at', 'delivered_at', 'closed_at', 'cancelled_at']);
        }
        foreach (array_chunk($filas, 500) as $lote) {
            $this->db->table('sales_order_lines')->upsert($lote, ['id'], ['qty', 'unit_price', 'est_amount', 'final_amount', 'updated_at']);
        }
        foreach (array_chunk($pagos, 500) as $lote) {
            $this->db->table('payments')->upsert($lote, ['id'], ['amount', 'paid_at', 'updated_at']);
        }
        foreach (array_chunk($aplicaciones, 500) as $lote) {
            $this->db->table('payment_allocations')->upsert($lote, ['id'], ['amount']);
        }
        // Fechas de primer y último pedido y cantidad de pedidos de cada cliente (para Clientes y la recompra).
        $this->db->update("UPDATE customers c SET first_order_at = s.primero, last_order_at = s.ultimo, orders_count = s.n
            FROM (SELECT customer_id, min(created_at) primero, max(created_at) ultimo, count(*) n FROM sales_orders
                  WHERE tenant_id = ? AND status <> 'CANCELLED' GROUP BY customer_id) s
            WHERE c.id = s.customer_id AND c.tenant_id = ?", [$this->tenantId, $this->tenantId]);

        $this->conteo['pedidos'] = count($ordenes);
        $this->conteo['líneas de pedido'] = count($filas);
        $this->conteo['pagos'] = count($pagos);
        foreach (array_count_values(array_column($ordenes, 'status')) as $st => $n) {
            $this->conteo["pedidos {$st}"] = $n;
        }
    }

    /** Rol de RMD → rol de GestionCarnica. */
    private const ROLES = [
        'ADMINISTRADOR' => 'GERENTE', 'VENTAS' => 'VENDEDORA', 'SUPERVISION COMERCIAL' => 'SUPERVISORA_VENTAS',
        'ALMACEN' => 'ALMACENERO', 'DELIVERY' => 'REPARTIDOR', 'COMPRAS' => 'COMPRAS', 'MATANZA' => 'OPERARIO_PRODUCCION',
    ];

    /** Concepto de egreso de RMD → categoría de gasto de GestionCarnica. */
    private const GASTOS = [
        'PUBLICIDAD' => 'PUB-ANUN', 'ENVIO' => 'DEL-EMP', 'ALQUILER' => 'ALQ-LOC', 'COMPRA' => 'PRO-INS',
    ];

    /** Almacén de RMD (1 Lima, 3 Lunahuaná) → local de la empresa (el primero y el segundo). */
    /**
     * Los dos locales y sus almacenes toman los nombres de los almacenes de RMD (Lima y Lunahuaná). La dirección
     * de la demostración se quita: queda «Por confirmar» hasta tener la real.
     */
    /** Almacenes que eran solo de la demostración: vehículos con placas inventadas y consignaciones de clientes de ejemplo. */
    private const ALMACENES_DEMO = ['VEH-BXR-871', 'VEH-MTA-123', 'VEH-MTB-456', 'CSG-B009', 'CSG-B010', 'CSG-B011'];

    private function nombrarLocales(): void
    {
        foreach ($this->db->table('warehouses')->where('tenant_id', $this->tenantId)->whereIn('code', self::ALMACENES_DEMO)->get(['id', 'code']) as $w) {
            try {
                $this->db->transaction(fn () => $this->db->table('warehouses')->where('id', $w->id)->delete());
                $this->contar('almacenes de demostración quitados');
            } catch (\Illuminate\Database\QueryException) {
                // Algo lo usa: no se borra, se desactiva.
                $this->db->table('warehouses')->where('id', $w->id)->update(['status' => 'INACTIVE', 'updated_at' => now()]);
                $this->contar('almacenes de demostración desactivados');
            }
        }
        foreach ($this->locales() as $alm => $id) {
            $nombre = (string) $alm === '1' ? 'Lima' : 'Lunahuaná';
            $antes = $this->db->table('establishments')->where('id', $id)->value('short');
            if ($this->db->table('establishments')->where('id', $id)->value('name') !== $nombre) {
                $this->db->table('establishments')->where('id', $id)->update(['name' => $nombre, 'short' => $nombre,
                    'address' => 'Por confirmar', 'ubigeo' => null, 'lat' => null, 'lng' => null, 'updated_at' => now()]);
            }
            foreach ($this->db->table('warehouses')->where('establishment_id', $id)->get(['id', 'name']) as $w) {
                $nuevo = str_replace(['Almacén principal '.$antes, $antes], ['Almacén '.$nombre, $nombre], $w->name);
                if ($nuevo !== $w->name) {
                    $this->db->table('warehouses')->where('id', $w->id)->update(['name' => $nuevo, 'updated_at' => now()]);
                }
            }
        }
    }

    private function locales(): array
    {
        $ids = $this->db->table('establishments')->where('tenant_id', $this->tenantId)->orderBy('code')->pluck('id')->all();

        return ['1' => $ids[0], '3' => $ids[1] ?? $ids[0]];
    }

    /**
     * Usuarios de RMD con su rol. Entran como «invitados» sin contraseña utilizable y SIN mandar ningún correo:
     * la invitación se manda después, desde Seguridad › Usuarios. Los inactivos en RMD quedan inactivos.
     */
    private function usuarios(): void
    {
        $roles = $this->db->table('roles')->where('tenant_id', $this->tenantId)->pluck('id', 'code');
        $nombresRol = [];
        foreach ($this->dump->filas('roles') as $r) {
            $nombresRol[$r['id']] = strtoupper(\Illuminate\Support\Str::ascii(trim($r['rol_name'])));
        }
        $rolesDe = [];
        foreach ($this->dump->filas('users_roles') as $ur) {
            if ($ur['active'] === '1' && isset(self::ROLES[$nombresRol[$ur['role']] ?? ''])) {
                $rolesDe[$ur['user']][] = self::ROLES[$nombresRol[$ur['role']]];
            }
        }
        $existentes = $this->db->table('users')->where('tenant_id', $this->tenantId)->pluck('id', 'email');
        $usuarios = $asignaciones = [];
        foreach ($this->dump->filas('users') as $u) {
            $email = mb_strtolower(trim((string) $u['user_email']));
            if (! filter_var($email, FILTER_VALIDATE_EMAIL)) {
                $this->contar('usuarios sin correo válido (omitidos)');

                continue;
            }
            $id = self::id('users', $u['id']);
            if (isset($existentes[$email]) && $existentes[$email] !== $id) {
                $this->contar('usuarios que ya existían con ese correo (omitidos)');

                continue;
            }
            $codigos = array_values(array_unique($rolesDe[$u['id']] ?? ['VENDEDORA']));
            $activo = $u['user_status'] === '1';
            $usuarios[] = ['id' => $id, 'tenant_id' => $this->tenantId, 'name' => self::texto(trim($u['user_name'].' '.$u['user_last_name']), 120),
                'email' => $email, 'role' => $codigos[0], 'status' => $activo ? 'INVITED' : 'INACTIVE',
                // Contraseña al azar que nadie conoce: entra solo con el código de su invitación.
                'password' => \Illuminate\Support\Facades\Hash::make(\Illuminate\Support\Str::random(48)),
                'must_change_password' => true, 'twofa_enabled' => false, 'failed_logins' => 0, 'menu_favs' => '[]',
                'deactivated_at' => $activo ? null : now(), 'deactivated_reason' => $activo ? null : 'Inactivo en el sistema anterior',
                'created_at' => $u['created_at'] ?? now(), 'updated_at' => $u['updated_at']];
            foreach ($codigos as $code) {
                if (isset($roles[$code])) {
                    $asignaciones[] = ['id' => self::id('users_roles', "{$u['id']}:{$code}"), 'tenant_id' => $this->tenantId, 'user_id' => $id, 'role_id' => $roles[$code]];
                }
            }
            $this->contar($activo ? 'usuarios activos (invitados, sin correo enviado)' : 'usuarios inactivos');
        }
        if ($usuarios) {
            $this->db->table('users')->upsert($usuarios, ['id'], ['name', 'role', 'updated_at']);
            $this->db->table('user_roles')->upsert($asignaciones, ['id'], ['role_id']);
        }
    }

    /**
     * Caja de RMD: los egresos como gastos pagados; cada sesión de caja como un turno cerrado de una caja
     * «del sistema anterior» (inactiva), con sus ingresos, egresos y cuadres de pedidos como movimientos.
     */
    private function caja(): void
    {
        $locales = $this->locales();
        $usuarios = array_flip($this->db->table('users')->where('tenant_id', $this->tenantId)->pluck('id')->all());
        $nombres = $this->db->table('users')->where('tenant_id', $this->tenantId)->pluck('name', 'id');
        $usuario = fn ($rmd) => $rmd !== null && isset($usuarios[self::id('users', $rmd)]) ? self::id('users', $rmd) : null;
        $gerentes = $this->db->table('users')->where('tenant_id', $this->tenantId)->where('role', 'GERENTE')->orderBy('created_at')->pluck('id')->all();
        $respaldo = $gerentes[0] ?? null;
        $empresa = $this->db->table('brands')->where('tenant_id', $this->tenantId)->where('code', 'DG')->value('company_id');
        $cuentaCaja = $this->db->table('cash_accounts')->where('tenant_id', $this->tenantId)->where('code', 'CAJA')->value('id')
            ?? throw new \RuntimeException('Falta la cuenta «CAJA»: pasa antes los pedidos.');
        $metodoEfectivo = $this->db->table('payment_methods')->where('tenant_id', $this->tenantId)->where('code', 'CASH')->value('id');
        $marcas = [];
        foreach (self::MARCAS as $rmd => [$code]) {
            $marcas[$rmd] = $this->db->table('brands')->where('tenant_id', $this->tenantId)->where('code', $code)->value('id');
        }
        $categorias = $this->db->table('expense_categories')->where('tenant_id', $this->tenantId)->get(['id', 'code', 'default_cost_center_id'])->keyBy('code');
        $otros = $categorias['OTR'] ?? $categorias->first() ?? throw new \RuntimeException('La empresa no tiene categorías de gasto.');

        // Egresos → gastos pagados desde la caja.
        $gastos = [];
        foreach ($this->dump->filas('tb_egreso_caja') as $e) {
            $monto = round((float) $e['monto'], 2);
            if ($monto <= 0) {
                $this->contar('egresos en cero (omitidos)');

                continue;
            }
            $cat = $categorias[self::GASTOS[$e['concepto']] ?? 'OTR'] ?? $otros;
            $desc = self::texto(implode(' · ', array_filter([$e['descripcion'], $e['observacion']])), 500) ?: 'Egreso de caja';
            $fecha = $e['created_at'] ?? $e['fecha'];
            $gastos[] = ['id' => self::id('tb_egreso_caja', $e['id']), 'tenant_id' => $this->tenantId, 'number' => "RMD-G{$e['id']}",
                'company_id' => $empresa, 'establishment_id' => $locales[$e['id_almacen']] ?? $locales['1'], 'cost_center_id' => $cat->default_cost_center_id,
                'brand_id' => $marcas[$e['id_empresa'] ?? '1'] ?? $marcas['1'], 'category_id' => $cat->id, 'category_code' => $cat->code,
                'doc_type' => 'NONE', 'issue_date' => $e['fecha'], 'currency' => 'PEN', 'exchange_rate' => 1, 'subtotal' => $monto, 'igv' => 0,
                'other_taxes' => 0, 'total' => $monto, 'withholding_amount' => 0, 'amount_pen' => $monto, 'net_pen' => $monto,
                'description' => $desc.' ('.mb_strtolower(str_replace('_', ' ', $e['concepto'])).')', 'status' => 'PAID', 'source_module' => 'RMD',
                'payment_method_id' => $metodoEfectivo, 'created_by' => $usuario($e['id_usuario']), 'submitted_at' => $fecha, 'approved_at' => $fecha,
                'paid_at' => $fecha, 'paid_from_account_id' => $cuentaCaja, 'paid_amount' => $monto, 'created_at' => $fecha, 'updated_at' => $e['updated_at']];
        }
        foreach (array_chunk($gastos, 300) as $lote) {
            $this->db->table('expenses')->upsert($lote, ['id'], ['description', 'total', 'subtotal', 'amount_pen', 'net_pen', 'paid_amount', 'updated_at']);
        }
        $this->conteo['gastos'] = count($gastos);

        // Una caja «del sistema anterior» por local, inactiva: solo guarda el historial de turnos.
        $terminales = [];
        foreach (['1' => 'Lima', '3' => 'Lunahuaná'] as $alm => $nombre) {
            $local = $locales[$alm];
            $serie = $this->db->table('document_series')->where('tenant_id', $this->tenantId)->where('doc_type', 'RECEIPT')
                ->orderByRaw('establishment_id = ? desc nulls last', [$local])->value('id')
                ?? $this->db->table('document_series')->where('tenant_id', $this->tenantId)->value('id');
            $almacen = $this->db->table('warehouses')->where('tenant_id', $this->tenantId)->where('establishment_id', $local)->orderBy('code')->value('id')
                ?? $this->db->table('warehouses')->where('tenant_id', $this->tenantId)->orderBy('code')->value('id');
            $terminales[$alm] = self::id('terminal', $alm);
            $this->db->table('pos_terminals')->upsert([['id' => $terminales[$alm], 'tenant_id' => $this->tenantId, 'code' => "RMD-{$alm}",
                'name' => "Caja {$nombre} (sistema anterior)", 'establishment_id' => $local, 'warehouse_id' => $almacen, 'cash_account_id' => $cuentaCaja,
                'receipt_series_id' => $serie, 'status' => 'INACTIVE']], ['id'], ['updated_at']); // si ya existe no se toca: la empresa puede activarla y renombrarla
        }

        $turnos = [];
        foreach ($this->dump->filas('tb_sesion_caja') as $t) {
            $cajera = $usuario($t['id_usuario_apertura']) ?? $respaldo;
            $cierre = $usuario($t['id_usuario_cierre']);
            $abierta = $t['estado'] !== 'cerrada';
            $saldo = round((float) $t['saldo_final'], 2);
            $id = self::id('tb_sesion_caja', $t['id']);
            $turnos[$t['id']] = ['id' => $id, 'tenant_id' => $this->tenantId, 'number' => "RMD-S{$t['id']}", 'terminal_id' => $terminales[$t['id_almacen']] ?? $terminales['1'],
                'establishment_id' => $locales[$t['id_almacen']] ?? $locales['1'], 'cashier_user_id' => $cajera, 'cashier_name' => mb_substr($nombres[$cajera] ?? 'Usuario', 0, 80),
                'opened_at' => $t['created_at'] ?? $t['fecha'], 'opening_float' => max(0, (float) $t['monto_apertura']),
                // Ya no se puede contar el efectivo de entonces: el turno cierra con el saldo que calculó RMD.
                'status' => 'APPROVED', 'closed_at' => $t['updated_at'] ?? $t['created_at'] ?? $t['fecha'], 'expected_cash' => $saldo, 'counted_cash' => $saldo,
                'difference' => 0, 'total_difference' => 0, 'closed_by' => $cierre, 'closed_by_name' => $cierre ? mb_substr($nombres[$cierre] ?? '', 0, 80) : null,
                'difference_reason' => $abierta ? 'Quedó abierta en el sistema anterior' : null,
                // Ya se cerró allá: entra aprobado (por alguien distinto de la cajera) para no llenar la bandeja de cierres.
                'approved_by' => $cierre !== null && $cierre !== $cajera ? $cierre : (array_values(array_diff($gerentes, [$cajera]))[0] ?? null),
                'approved_at' => $t['updated_at'] ?? $t['created_at'] ?? $t['fecha'], 'approval_note' => 'Cerrado en el sistema anterior', 'created_at' => $t['created_at'] ?? now(), 'updated_at' => $t['updated_at']];
        }
        if ($turnos) {
            $this->db->table('pos_shifts')->upsert(array_values($turnos), ['id'], ['status', 'expected_cash', 'counted_cash', 'closed_at', 'approved_by', 'approved_at', 'approval_note', 'updated_at']);
        }

        // Movimientos de cada sesión (el libro de caja de RMD); la apertura ya es el fondo inicial del turno.
        $movs = [];
        $enLibro = [];
        $etiqueta = ['INGRESO_MANUAL' => 'Ingreso', 'EGRESO_MANUAL' => 'Egreso', 'CUADRE' => 'Cuadre de pedidos'];
        foreach ($this->dump->filas('tb_caja_transaccion') as $m) {
            if ($m['concepto'] === 'INGRESO_MANUAL') {
                $enLibro[$m['referencia_id']] = true;
            }
            $monto = round((float) $m['monto'], 2);
            if (! isset($etiqueta[$m['concepto']]) || ! isset($turnos[$m['id_sesion']]) || $monto <= 0) {
                continue;
            }
            $quien = $usuario($m['id_usuario']) ?? $turnos[$m['id_sesion']]['cashier_user_id'];
            $movs[] = ['id' => self::id('tb_caja_transaccion', $m['id']), 'tenant_id' => $this->tenantId, 'shift_id' => $turnos[$m['id_sesion']]['id'],
                'moved_at' => $m['created_at'] ?? $m['fecha'], 'user_id' => $quien, 'user_name' => mb_substr($nombres[$quien] ?? 'Usuario', 0, 80),
                'movement_type' => $m['tipo'] === 'EGRESO' ? 'CASH_OUT' : 'CASH_IN', 'amount' => $monto,
                'reason' => mb_substr($etiqueta[$m['concepto']].': '.(self::texto($m['descripcion'], 200) ?: ($m['referencia_cod'] ?? '')), 0, 250),
                'created_at' => $m['created_at'] ?? now()];
        }
        // Los ingresos que RMD registró fuera de toda sesión no entraron en el saldo de ninguna: no se inventa un
        // turno para ellos. Se cuentan para revisarlos aparte.
        foreach ($this->dump->filas('tb_ingreso_caja') as $i) {
            if (! isset($enLibro[$i['id']]) && (float) $i['monto'] > 0) {
                $this->contar('ingresos fuera de las sesiones (repiten los cuadres, no se pasan)');
                $this->conteo['monto de esos ingresos repetidos'] = ($this->conteo['monto de ingresos fuera de las sesiones'] ?? 0) + (int) round((float) $i['monto']);
            }
        }
        foreach (array_chunk($movs, 500) as $lote) {
            $this->db->table('pos_cash_movements')->upsert($lote, ['id'], ['amount', 'reason']);
        }
        $this->conteo['turnos de caja'] = count($turnos);
        $this->conteo['movimientos de caja'] = count($movs);
    }

    /** Ficha técnica de RMD → producto que produce (por su nombre en RMD). */
    private const RECETAS = ['CHORIZO' => 'Chorizo de Carne de Cuy', 'HAMBURGUESA' => 'Hamburguesa de Cuy - 4 unidades', 'NUGGETS' => 'Nuggets de Cuy - 10 Unidades'];

    /** Insumos de RMD que son empaque (van aparte en la receta, por unidad). */
    private const EMPAQUES = ['BOLSA', 'PAPEL MANTECA ( SEPARADOR)', 'PABILO'];

    /**
     * Fichas técnicas de RMD → recetas (una versión aprobada cada una), con sus insumos como productos de tipo insumo o
     * empaque. Las cantidades en g, ml o l pasan a kg (los líquidos, 1 l = 1 kg); los empaques van por unidad.
     */
    private function recetas(): void
    {
        $marca = $this->db->table('brands')->where('tenant_id', $this->tenantId)->where('code', 'DG')->first(['id']);
        $uom = $this->db->table('units_of_measure')->pluck('id', 'code');
        $gerentes = $this->db->table('users')->where('tenant_id', $this->tenantId)->where('role', 'GERENTE')->orderBy('created_at')->pluck('id')->all();
        $usuarios = array_flip($this->db->table('users')->where('tenant_id', $this->tenantId)->pluck('id')->all());
        $categoria = self::id('tb_categoria', 'insumos');
        $this->db->table('product_categories')->upsert([['id' => $categoria, 'tenant_id' => $this->tenantId, 'code' => 'INSUMOS-PRODUCCION',
            'name' => 'Insumos de producción', 'line' => 'OTROS', 'sort_order' => 990, 'status' => 'ACTIVE', 'source' => 'RMD']], ['id'], ['name', 'updated_at' => now()]);

        // Insumos → productos de tipo insumo (o empaque), con su costo.
        $insumos = [];
        foreach ($this->dump->filas('tb_insumo') as $i) {
            $nombre = self::texto($i['nombre'], 255);
            $empaque = in_array(mb_strtoupper(trim($i['nombre'])), self::EMPAQUES, true);
            $unidad = mb_strtolower(trim($i['unidad']));
            $porKilo = ! $empaque && in_array($unidad, ['kg', 'g', 'l', 'ml'], true);
            $carne = str_contains(mb_strtoupper($nombre), 'CARNE') || str_contains(mb_strtoupper($nombre), 'PIERNA');
            $idP = self::id('tb_insumo', $i['id']);
            $idV = self::id('tb_insumo:variante', $i['id']);
            $codigo = sprintf('IN-%03d', $i['id']);
            // El costo de RMD es por su unidad; en g o ml se pasa a kg.
            $costo = (float) $i['costo_unitario'] * (in_array($unidad, ['g', 'ml'], true) ? 1000 : 1);
            $this->db->table('products')->upsert([['id' => $idP, 'tenant_id' => $this->tenantId, 'brand_id' => $marca->id, 'category_id' => $categoria,
                'code' => $codigo, 'name' => $nombre, 'line' => 'OTROS', 'product_type' => $empaque ? 'PACKAGING' : 'INPUT', 'origin' => 'RAW_MATERIAL',
                'storage' => $carne ? 'CHILLED' : 'AMBIENT', 'shelf_life_days' => $carne ? 5 : 180, 'igv_affectation' => '10', 'requires_lot' => false,
                'status' => $i['activo'] === '1' ? 'ACTIVE' : 'INACTIVE', 'source' => 'RMD', 'created_at' => $i['created_at'] ?? now(), 'updated_at' => $i['updated_at']]],
                ['id'], ['name', 'product_type', 'status', 'updated_at']);
            $this->db->table('product_variants')->upsert([['id' => $idV, 'tenant_id' => $this->tenantId, 'product_id' => $idP, 'brand_id' => $marca->id,
                'sku' => $codigo, 'name' => $nombre, 'uom_id' => $porKilo ? $uom['KGM'] : $uom['NIU'], 'sale_mode' => $porKilo ? 'KG' : 'UNIT',
                'qty_step' => $porKilo ? 0.001 : 1, 'min_order_qty' => $porKilo ? 0.001 : 1, 'std_cost' => round($costo, 4), 'sellable' => false, 'line' => 'OTROS',
                'status' => 'ACTIVE', 'created_at' => $i['created_at'] ?? now(), 'updated_at' => $i['updated_at']]], ['id'], ['name', 'std_cost', 'updated_at']);
            $insumos[$i['id']] = ['variante' => $idV, 'empaque' => $empaque];
            $this->contar('insumos');
        }

        $productos = [];
        foreach ($this->dump->filas('tb_producto') as $p) {
            $productos[trim($p['nombre'])] = self::id('tb_producto', $p['id']);
        }
        $ingredientes = $pasos = [];
        foreach ($this->dump->filas('tb_ficha_ingrediente') as $g) {
            $ingredientes[$g['id_ficha']][] = $g;
        }
        foreach ($this->dump->filas('tb_ficha_paso') as $x) {
            $pasos[$x['id_ficha']][] = $x;
        }
        foreach ($this->dump->filas('tb_ficha_tecnica') as $f) {
            $clave = strtoupper(strtok(trim($f['nombre']), ' '));
            $producto = isset(self::RECETAS[$clave]) ? ($productos[self::RECETAS[$clave]] ?? null) : null;
            $p = $producto ? $this->db->table('products')->where('id', $producto)->first(['id', 'brand_id', 'line', 'shelf_life_days']) : null;
            if (! $p) {
                $this->contar('fichas sin producto que producir (no pasadas)');

                continue;
            }
            // Una versión aprobada ya no cambia (la regla del sistema pide una versión nueva): si ya se pasó, se deja como está.
            if ($this->db->table('recipe_versions')->where('id', self::id('tb_ficha_tecnica:version', $f['id']))->exists()) {
                $this->contar('recetas que ya estaban');

                continue;
            }
            $kg = $empaques = $lineas = [];
            foreach ($ingredientes[$f['id']] ?? [] as $n => $g) {
                $ins = $insumos[$g['id_insumo']] ?? null;
                if (! $ins) {
                    continue;
                }
                $cant = (float) $g['cantidad'];
                $unidad = mb_strtolower(trim($g['unidad']));
                if ($ins['empaque'] || ! in_array($unidad, ['kg', 'g', 'l', 'ml'], true)) {
                    $empaques[] = ['variant_id' => $ins['variante'], 'per' => 'UNIT', 'qty' => (string) $cant];

                    continue;
                }
                $q = round($cant / (in_array($unidad, ['g', 'ml'], true) ? 1000 : 1), 6);
                $kg[] = $q;
                $lineas[] = ['id' => self::id('tb_ficha_ingrediente', $g['id']), 'tenant_id' => $this->tenantId, 'seq' => count($lineas) + 1,
                    'variant_id' => $ins['variante'], 'qty_kg' => $q, 'weighing_tolerance_pct' => 2, 'is_additive' => false];
            }
            $base = round(array_sum($kg), 3);
            if ($base <= 0) {
                $this->contar('fichas sin ingredientes en kg (no pasadas)');

                continue;
            }
            $autor = isset($usuarios[self::id('users', $f['created_by'])]) ? self::id('users', $f['created_by']) : ($gerentes[0] ?? null);
            $aprueba = array_values(array_diff($gerentes, [$autor]))[0] ?? $autor;
            $idR = self::id('tb_ficha_tecnica', $f['id']);
            $idVer = self::id('tb_ficha_tecnica:version', $f['id']);
            $variante = $this->db->table('product_variants')->where('product_id', $p->id)->orderBy('sku')->value('id');
            $this->db->table('recipes')->upsert([['id' => $idR, 'tenant_id' => $this->tenantId, 'product_id' => $p->id, 'code' => "REC-RMD-{$f['id']}",
                'name' => self::texto(rtrim(trim($f['nombre']), ' -'), 80), 'recipe_type' => $clave === 'CHORIZO' ? 'SAUSAGE' : 'OTHER', 'brand_id' => $p->brand_id,
                'status' => $f['activo'] === '1' ? 'ACTIVE' : 'INACTIVE', 'output_variant_id' => $variante, 'line_code' => $p->line, 'source' => 'RMD',
                'created_at' => $f['created_at'] ?? now(), 'updated_at' => $f['updated_at']]], ['id'], ['name', 'status', 'updated_at']);
            $nota = self::texto(trim($f['descripcion'].' · '.$f['porciones'].' '.$f['unidad_porcion'].' por tanda'), 2000);
            $this->db->table('recipe_versions')->upsert([['id' => $idVer, 'tenant_id' => $this->tenantId, 'recipe_id' => $idR, 'version' => 1,
                'base_output_kg' => $base, 'shelf_life_days' => $p->shelf_life_days ?: null, 'storage' => 'CHILLED', 'allergens' => '[]',
                'standard_cost_per_kg' => round((float) $f['costo_estimado'] / $base, 4), 'status' => 'APPROVED', 'notes' => $nota,
                'packaging' => json_encode($empaques), 'created_by' => $autor, 'approved_by' => $aprueba, 'approved_at' => $f['updated_at'] ?? now(),
                'history' => json_encode([['at' => now('America/Lima')->format('Y-m-d\TH:i'), 'action' => 'Traída del sistema anterior', 'user' => 'Traspaso']]),
                'created_at' => $f['created_at'] ?? now(), 'updated_at' => $f['updated_at']]],
                ['id'], ['base_output_kg', 'standard_cost_per_kg', 'notes', 'packaging', 'updated_at']);
            $this->db->table('recipe_ingredients')->where('version_id', $idVer)->delete();
            $this->db->table('recipe_ingredients')->insert(array_map(fn ($l) => $l + ['version_id' => $idVer], $lineas));
            $this->db->table('recipe_steps')->where('version_id', $idVer)->delete();
            $orden = 1;
            foreach ($pasos[$f['id']] ?? [] as $x) {
                $detalle = trim(preg_replace('/^\?\s*/u', '', (string) $x['duracion']));
                $this->db->table('recipe_steps')->insert(['id' => self::id('tb_ficha_paso', $x['id']), 'tenant_id' => $this->tenantId, 'version_id' => $idVer,
                    'seq' => $orden++, 'description' => self::texto($x['descripcion'].($detalle !== '' && $detalle !== 'NULL' ? " ({$detalle})" : ''), 1000)]);
            }
            $this->contar('recetas');
        }
    }

    /**
     * Vouchers de pago de los pedidos (enlazados al cobro del pedido, o al pedido si no tiene cobro) e imágenes de
     * productos. Los archivos se bajan antes de RMD a una carpeta (--archivos): vouchers/ y productos/.
     */
    private function archivos(): void
    {
        $dir = rtrim((string) $this->carpetaArchivos, '/\\');
        if ($dir === '' || ! is_dir($dir)) {
            throw new \RuntimeException('Para la parte «archivos» indica la carpeta con --archivos.');
        }
        $guardar = function (string $local, string $entidad, string $idEntidad, string $clase, string $id): ?string {
            $mime = (string) (new \finfo(FILEINFO_MIME_TYPE))->file($local);
            $ext = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'application/pdf' => 'pdf', 'image/webp' => 'webp'][$mime] ?? null;
            if (! $ext) {
                $this->contar('archivos de tipo no permitido (omitidos)');

                return null;
            }
            $existente = $this->db->table('file_attachments')->where('id', $id)->value('storage_key');
            $clave = $existente ?: \App\Support\Almacen::guardar("adjuntos/{$this->tenantId}/rmd/{$id}.{$ext}", $local, $mime);
            $this->db->table('file_attachments')->upsert([['id' => $id, 'tenant_id' => $this->tenantId, 'entity' => $entidad, 'entity_id' => $idEntidad,
                'file_name' => mb_substr(basename($local), 0, 255), 'ext' => strtoupper($ext), 'mime' => $mime, 'size_bytes' => filesize($local),
                'sha256' => hash_file('sha256', $local), 'classification' => $clase, 'storage_key' => $clave, 'status' => 'ACTIVE',
                'uploaded_by' => 'Traspaso desde RMD', 'uploaded_at' => now(), 'links' => '[]', 'module_code' => 'RMD']], ['id'], ['entity', 'entity_id', 'updated_at' => now()]);

            return $clave;
        };

        foreach ($this->dump->filas('pedido_vouchers') as $v) {
            $local = $dir.'/vouchers/'.basename(parse_url($v['url_voucher'], PHP_URL_PATH) ?: $v['url_voucher']);
            if (! is_file($local)) {
                $this->contar('vouchers que ya no existen en RMD');

                continue;
            }
            $pedido = self::id('tb_pedido', $v['pedido_id']);
            $pago = self::id('pago', $v['pedido_id']);
            $hayPago = $this->db->table('payments')->where('id', $pago)->exists();
            if (! $hayPago && ! $this->db->table('sales_orders')->where('id', $pedido)->exists()) {
                $this->contar('vouchers de pedidos que no se pasaron');

                continue;
            }
            $id = self::id('pedido_vouchers', $v['id']);
            if ($guardar($local, $hayPago ? 'payments' : 'sales_orders', $hayPago ? $pago : $pedido, 'INTERNAL', $id) === null) {
                continue;
            }
            if ($hayPago) {
                $this->db->table('payments')->where('id', $pago)->whereNull('voucher_file_id')->update(['voucher_file_id' => $id]);
            }
            $this->contar('vouchers');
        }

        foreach ($this->dump->filas('tb_producto') as $p) {
            $url = (string) $p['imagen'];
            $local = $url !== '' ? $dir.'/productos/'.basename((string) parse_url($url, PHP_URL_PATH)) : '';
            if ($url === '' || $url === 'NULL') {
                continue;
            }
            if (! is_file($local)) {
                $this->contar('imágenes que ya no existen en RMD');

                continue;
            }
            $producto = self::id('tb_producto', $p['id']);
            $clave = $guardar($local, 'products', $producto, 'PUBLIC', self::id('tb_producto:imagen', $p['id']));
            if ($clave) {
                $this->db->table('products')->where('id', $producto)->update(['image_url' => mb_substr($clave, 0, 500)]);
                $this->contar('imágenes de productos');
            }
        }
    }

    /**
     * Empresas (RUC) que nada usa, como las de la demostración: RMD no tiene empresas, todo lo traspasado va a la de
     * las marcas. Se quitan con sus locales vacíos; si algo las usa (series, gastos, un alta en curso…), se quedan.
     */
    private function quitarEmpresasSinUso(): void
    {
        $principal = $this->db->table('brands')->where('tenant_id', $this->tenantId)->where('code', 'DG')->value('company_id');
        $refs = fn (string $tabla) => collect($this->db->select("select cl.relname tabla, a.attname col from pg_constraint k join pg_class cl on cl.oid = k.conrelid
            join pg_attribute a on a.attrelid = k.conrelid and a.attnum = any(k.conkey) where k.contype = 'f' and k.confrelid = ?::regclass", [$tabla]))
            ->merge($tabla === 'companies' ? $this->db->select("select c.table_name tabla, c.column_name col from information_schema.columns c
                join information_schema.tables t on t.table_name = c.table_name and t.table_schema = c.table_schema
                where c.table_schema = 'public' and c.column_name = 'company_id' and t.table_type = 'BASE TABLE'") : [])
            ->map(fn ($r) => [$r->tabla, $r->col])->unique(fn ($r) => $r[0].'.'.$r[1])->values();
        $deEmpresa = $refs('companies');
        $deLocal = $refs('establishments');
        $usado = fn ($lista, string $id, array $salvo = []) => $lista->contains(fn ($r) => ! in_array($r[0], $salvo, true) && $this->db->table($r[0])->where($r[1], $id)->exists());

        foreach ($this->db->table('companies')->where('tenant_id', $this->tenantId)->where('id', '!=', $principal)->get(['id']) as $c) {
            $locales = $this->db->table('establishments')->where('company_id', $c->id)->pluck('id')->all();
            if ($usado($deEmpresa, $c->id, ['establishments']) || collect($locales)->contains(fn ($l) => $usado($deLocal, $l))) {
                $this->contar('empresas que se quedan (algo las usa)');

                continue;
            }
            try {
                $this->db->transaction(function () use ($c, $locales) {
                    $this->db->table('establishments')->whereIn('id', $locales)->delete();
                    $this->db->table('companies')->where('id', $c->id)->delete();
                });
                $this->contar('empresas sin uso quitadas');
            } catch (\Illuminate\Database\QueryException) {
                $this->contar('empresas que se quedan (algo las usa)');
            }
        }
    }

    /** Registros de prueba de RMD. Se quitan solo si nada los usa; si algo los usa, se quedan. */
    private const PRUEBAS = [
        'usuarios' => ['ventas1234@gmail.com', 'delivery@gmail.com', 'admin@gmail.com'],
        'productos' => ['ADELANTO', 'PRODUCTO PRUEBA', 'DELIVERY', 'COBRAR'],
        'clientes' => ['prueba tener'],
    ];

    private function limpiarPruebas(): void
    {
        $this->quitarEmpresasSinUso();
        $quitar = function (callable $borrar, string $que): void {
            try {
                $this->db->transaction($borrar);
                $this->contar("{$que} de prueba quitados");
            } catch (\Illuminate\Database\QueryException) {
                $this->contar("{$que} de prueba que se quedan (algo los usa)");
            }
        };
        $usos = fn (string $tabla, array $columnas, string $id) => collect($columnas)->sum(fn ($c) => $this->db->table($tabla)->where($c, $id)->count());

        foreach ($this->db->table('users')->where('tenant_id', $this->tenantId)->whereIn('email', self::PRUEBAS['usuarios'])->get(['id']) as $u) {
            $n = $usos('sales_orders', ['seller_id', 'driver_user_id'], $u->id) + $usos('payments', ['received_by', 'collected_by_user_id'], $u->id)
                + $usos('expenses', ['created_by'], $u->id) + $usos('pos_shifts', ['cashier_user_id', 'closed_by', 'approved_by'], $u->id)
                + $usos('pos_cash_movements', ['user_id'], $u->id) + $usos('recipe_versions', ['created_by', 'approved_by'], $u->id);
            if ($n > 0) {
                $this->contar('usuarios de prueba que se quedan (algo los usa)');

                continue;
            }
            $quitar(function () use ($u) {
                $this->db->table('user_roles')->where('user_id', $u->id)->delete();
                $this->db->table('user_scopes')->where('user_id', $u->id)->delete();
                $this->db->table('users')->where('id', $u->id)->delete();
            }, 'usuarios');
        }

        $productos = $this->db->table('products')->where('tenant_id', $this->tenantId)->where('source', 'RMD')
            ->whereIn($this->db->raw('upper(trim(name))'), self::PRUEBAS['productos'])->get(['id']);
        foreach ($productos as $p) {
            $variantes = $this->db->table('product_variants')->where('product_id', $p->id)->pluck('id')->all();
            if ($this->db->table('sales_order_lines')->whereIn('variant_id', $variantes)->exists()) {
                $this->contar('productos de prueba que se quedan (algo los usa)');

                continue;
            }
            $quitar(function () use ($p, $variantes) {
                $this->db->table('price_list_items')->whereIn('variant_id', $variantes)->delete();
                $this->db->table('product_variants')->whereIn('id', $variantes)->delete();
                $this->db->table('products')->where('id', $p->id)->delete();
            }, 'productos');
        }

        foreach ($this->db->table('customers')->where('tenant_id', $this->tenantId)->whereIn('full_name', self::PRUEBAS['clientes'])->get(['id']) as $c) {
            if ($this->db->table('sales_orders')->where('customer_id', $c->id)->exists() || $this->db->table('payments')->where('customer_id', $c->id)->exists()) {
                $this->contar('clientes de prueba que se quedan (algo los usa)');

                continue;
            }
            $quitar(function () use ($c) {
                $this->db->table('customer_addresses')->where('customer_id', $c->id)->delete();
                $this->db->table('customers')->where('id', $c->id)->delete();
            }, 'clientes');
        }
    }

    /** Id nuevo de cada cliente de RMD (los repetidos por documento apuntan al primero, como en clientes()). */
    private function idsDeClientes(): array
    {
        $ids = [];
        $porDocumento = [];
        foreach ($this->dump->filas('client_guando') as $c) {
            [$tipo, $doc] = self::documento($c['RUC'], $c['DNI']);
            if ($doc && isset($porDocumento["{$tipo}:{$doc}"])) {
                $ids[$c['id']] = $porDocumento["{$tipo}:{$doc}"];

                continue;
            }
            $ids[$c['id']] = self::id('client_guando', $c['id']);
            if ($doc) {
                $porDocumento["{$tipo}:{$doc}"] = $ids[$c['id']];
            }
        }

        return $ids;
    }

    /** @var array<string, string> cliente de RMD juntado → id del cliente que queda */
    public array $equivalencias = [];

    private function contar(string $que): void
    {
        $this->conteo[$que] = ($this->conteo[$que] ?? 0) + 1;
    }

    private static function texto(?string $s, int $max): string
    {
        $s = trim(preg_replace('/\s+/u', ' ', (string) $s));

        return mb_substr($s, 0, $max);
    }

    /** Dirección sin los «null» que RMD pega al armarla («Breña, Lima, Lima, null»). */
    private static function direccion(?string $s): string
    {
        $s = preg_replace('/\s*,?\s*\bnull\b/i', '', (string) $s);

        return trim(self::texto($s, 255), " ,-");
    }

    /** «CARNE DE  POLLO» → «Carne de pollo». */
    private static function nombreBonito(string $s): string
    {
        $s = self::texto($s, 120);

        return mb_strtoupper(mb_substr($s, 0, 1)).mb_strtolower(mb_substr($s, 1));
    }

    private static function clave(string $s): string
    {
        $s = strtoupper(\Illuminate\Support\Str::ascii($s));

        return trim(preg_replace('/[^A-Z0-9]+/', '_', $s), '_') ?: 'CAT';
    }

    private static function codigoUnico(string $base, array &$usados): string
    {
        $base = substr($base, 0, 40);
        $code = $base;
        for ($n = 2; isset($usados[$code]); $n++) {
            $code = "{$base}_{$n}";
        }
        $usados[$code] = true;

        return $code;
    }

    private static function linea(string $nombre): string
    {
        $n = strtoupper(\Illuminate\Support\Str::ascii($nombre));
        foreach (self::LINEAS as $palabra => $linea) {
            // Las palabras cortas van completas («RES» no es «RESTAURANTE»); las largas, como inicio de palabra.
            if (preg_match('/\b'.preg_quote($palabra, '/').(strlen($palabra) <= 3 ? '\b' : '').'/', $n)) {
                return $linea;
            }
        }

        return 'OTROS';
    }

    /** @return array{0: string, 1: ?string} */
    private static function documento(?string $ruc, ?string $dni): array
    {
        $ruc = preg_replace('/\D/', '', (string) $ruc);
        $dni = preg_replace('/\D/', '', (string) $dni);
        if (strlen($ruc) === 11 && ! preg_match('/^0+$/', $ruc)) {
            return ['RUC', $ruc];
        }
        if (strlen($dni) === 8 && ! preg_match('/^0+$/', $dni)) {
            return ['DNI', $dni];
        }

        return ['NONE', null];
    }

    /** Celulares del Perú como +51 y 9 dígitos; lo demás tal cual (sin espacios), o nada si no hay número. */
    private static function telefono(?string $t): ?string
    {
        $d = preg_replace('/\D/', '', (string) $t);
        if (strlen($d) === 11 && str_starts_with($d, '51')) {
            $d = substr($d, 2);
        }
        if (strlen($d) === 9 && $d[0] === '9') {
            return "+51{$d}";
        }

        return strlen($d) >= 6 ? $d : null;
    }

    /** Coordenadas de un enlace largo de Google Maps (dentro del Perú); los enlaces cortos no las traen. */
    private static function coordenadas(string $enlace): array
    {
        foreach (['/@(-?\d+\.\d+),(-?\d+\.\d+)/', '/[?&](?:q|query|ll)=(-?\d+\.\d+),\s*(-?\d+\.\d+)/', '/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/'] as $re) {
            if (preg_match($re, $enlace, $m)) {
                $lat = (float) $m[1];
                $lng = (float) $m[2];
                if ($lat >= -18.4 && $lat <= -0.03 && $lng >= -81.4 && $lng <= -68.6) {
                    return [round($lat, 6), round($lng, 6)];
                }
            }
        }

        return [null, null];
    }
}
