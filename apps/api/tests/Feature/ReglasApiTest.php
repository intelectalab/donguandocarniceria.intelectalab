<?php

namespace Tests\Feature;

use App\Support\ReglasApi;
use Tests\TestCase;

/** La web oculta los botones con apps/web/src/lib/reglas-api.json: tiene que decir lo mismo que las rutas. */
class ReglasApiTest extends TestCase
{
    public function test_el_mapa_de_la_web_esta_al_dia_con_las_rutas(): void
    {
        $archivo = base_path().ReglasApi::ARCHIVO;
        $this->assertFileExists($archivo);
        $this->assertSame(ReglasApi::mapa(), json_decode((string) file_get_contents($archivo), true),
            'Cambió lo que exige alguna ruta: corre «php artisan permisos:mapa» y sube apps/web/src/lib/reglas-api.json.');
        $this->assertSame(['CAL', 'C', ['cal.inspection.record']], ReglasApi::mapa()['POST /v1/cal/inspecciones']);
    }
}
