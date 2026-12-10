<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

// El rol «Supervisora de ventas» pasa a un nombre neutro: «Supervisión de ventas» (como Administración o Caja). Solo
// cambia lo que se ve; el código SUPERVISORA_VENTAS sigue igual. No toca nombres que la empresa ya haya cambiado.
return new class extends Migration
{
    private const CAMBIOS = [
        ['roles', 'name', 'Supervisora de ventas', 'Supervisión de ventas'],
        ['job_positions', 'name', 'Supervisora de ventas', 'Supervisión de ventas'],
        ['employees', 'position', 'Supervisora de ventas', 'Supervisión de ventas'],
        ['dashboards', 'name', 'Tablero de la supervisora', 'Tablero de supervisión de ventas'],
        ['parameter_definitions', 'description', 'Diferencia de arqueo que dispara aviso a la supervisora', 'Diferencia de arqueo que dispara aviso a supervisión de ventas'],
    ];

    public function up(): void
    {
        $db = DB::connection();
        foreach (self::CAMBIOS as [$tabla, $col, $antes, $ahora]) {
            $db->table($tabla)->where($col, $antes)->update([$col => $ahora]);
        }
    }

    public function down(): void
    {
        $db = DB::connection();
        foreach (self::CAMBIOS as [$tabla, $col, $antes, $ahora]) {
            $db->table($tabla)->where($col, $ahora)->update([$col => $antes]);
        }
    }
};
