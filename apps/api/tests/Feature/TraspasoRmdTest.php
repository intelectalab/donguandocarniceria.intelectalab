<?php

namespace Tests\Feature;

use App\Support\Mantenimiento;
use App\Support\Traspaso\DumpMysql;
use App\Support\Traspaso\Rmd;
use Tests\TestCase;

/** Traspaso desde el sistema de RMD: lectura del respaldo MySQL (con datos inventados, sin datos reales). */
class TraspasoRmdTest extends TestCase
{
    private string $archivo;

    protected function setUp(): void
    {
        parent::setUp();
        $this->archivo = tempnam(sys_get_temp_dir(), 'rmd');
        file_put_contents($this->archivo, implode("\n", [
            '-- MySQL dump',
            "/*!40103 SET TIME_ZONE='+00:00' */;",
            'CREATE TABLE `client_guando` (',
            '  `id` bigint unsigned NOT NULL AUTO_INCREMENT,',
            '  `Nombre/RazonSocial` varchar(255) NOT NULL,',
            '  `correo` varchar(255) DEFAULT NULL,',
            '  `created_at` timestamp NULL DEFAULT NULL,',
            '  PRIMARY KEY (`id`)',
            ') ENGINE=InnoDB;',
            "INSERT INTO `client_guando` VALUES (1,'Ana D\\'Souza',NULL,'2026-12-01 15:30:00'),(2,'Bodega, La Esquina','x@y.pe',NULL),(3,'Línea\\nDos','NULL','0000-00-00 00:00:00');",
            "INSERT INTO `client_guando` VALUES (4,'Café ñandú',NULL,NULL);",
        ]));
    }

    protected function tearDown(): void
    {
        @unlink($this->archivo);
        parent::tearDown();
    }

    public function test_lee_las_filas_con_comillas_comas_saltos_y_nulos(): void
    {
        $filas = iterator_to_array((new DumpMysql($this->archivo))->filas('client_guando'), false);

        $this->assertCount(4, $filas);
        // Las columnas TIMESTAMP vienen en UTC; una fecha en ceros es vacía.
        $this->assertSame(['id' => '1', 'Nombre/RazonSocial' => "Ana D'Souza", 'correo' => null, 'created_at' => '2026-12-01 15:30:00+00:00'], $filas[0]);
        $this->assertNull($filas[2]['created_at']);
        $this->assertSame('Bodega, La Esquina', $filas[1]['Nombre/RazonSocial']);
        $this->assertSame("Línea\nDos", $filas[2]['Nombre/RazonSocial']);
        $this->assertSame('NULL', $filas[2]['correo']); // entre comillas es texto, no nulo
        $this->assertSame('Café ñandú', $filas[3]['Nombre/RazonSocial']);
    }

    public function test_una_tabla_que_no_trae_el_respaldo_avisa(): void
    {
        $this->expectException(\InvalidArgumentException::class);
        iterator_to_array((new DumpMysql($this->archivo))->filas('tb_pedido'));
    }

    public function test_los_id_salen_del_id_de_rmd_y_se_repiten_igual(): void
    {
        $this->assertSame(Rmd::id('client_guando', 7), Rmd::id('client_guando', '7'));
        $this->assertNotSame(Rmd::id('client_guando', 7), Rmd::id('tb_producto', 7));
        $this->assertMatchesRegularExpression('/^[0-9a-f-]{36}$/', Rmd::id('tb_producto', 1));
    }

    public function test_al_vaciar_los_colores_de_una_marca_de_demostracion_no_quedan_como_generales(): void
    {
        $db = Mantenimiento::db();
        Mantenimiento::entrar($db);
        $empresa = $db->table('brands')->where('code', 'DG')->value('tenant_id');
        $db->beginTransaction();
        try {
            $activos = fn () => $db->table('ui_themes')->where(['tenant_id' => $empresa, 'status' => 'ACTIVE'])->get();
            $this->assertCount(3, $activos(), 'La siembra trae los generales, los de Don Guando y los de Gourmet');
            (new Rmd(new DumpMysql($this->archivo), $empresa))->ejecutar([], true);
            Mantenimiento::entrar($db);
            $this->assertSame(['Tema de la empresa'], $activos()->whereNull('brand_id')->pluck('name')->all());
            $this->assertSame([$db->table('brands')->where(['tenant_id' => $empresa, 'code' => 'DG'])->value('id')], $activos()->whereNotNull('brand_id')->pluck('brand_id')->all());
        } finally {
            $db->rollBack();
            Mantenimiento::entrar($db);
        }
    }

    public function test_el_comando_no_escribe_si_la_base_no_es_la_indicada(): void
    {
        $this->artisan('traspaso:rmd', ['archivo' => $this->archivo, '--empresa' => 'x', '--base' => 'otra_base'])
            ->assertFailed();
    }
}
