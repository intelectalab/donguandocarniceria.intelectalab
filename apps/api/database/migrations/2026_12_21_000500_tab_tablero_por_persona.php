<?php

use App\Modulos\Tab\Permisos;
use Illuminate\Database\Migrations\Migration;

/** Tablero por persona: los roles de campo abren su tablero (ver App\Modulos\Tab\Permisos). */
return new class extends Migration
{
    public function up(): void
    {
        Permisos::asegurar();
    }

    public function down(): void
    {
        Permisos::quitar();
    }
};
