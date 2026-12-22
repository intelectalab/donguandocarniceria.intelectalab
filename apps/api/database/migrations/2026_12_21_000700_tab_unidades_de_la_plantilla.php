<?php

use App\Modulos\Tab\Unidades;
use Illuminate\Database\Migrations\Migration;

/** Unidades corregidas en las empresas creadas después del 02/12/2026 (ver App\Modulos\Tab\Unidades). */
return new class extends Migration
{
    public function up(): void
    {
        Unidades::asegurar();
    }

    public function down(): void
    {
        // Las unidades de la plantilla eran un error: no se vuelve a ellas.
    }
};
