<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    // Corre con el dueño de las tablas: php artisan db:seed --database=pgsql_owner
    // Cada módulo agrega aquí su seeder de demo, después de la base.
    public function run(): void
    {
        // Los datos de demostración nunca van a producción: ahí la empresa «Don Guando» es la real y las cuentas
        // sembradas tendrían la clave de ejemplo (GC-10 #171).
        if (app()->environment('production')) {
            throw new \RuntimeException('Los datos de demostración no se siembran en producción.');
        }
        // Las tablas están en FORCE: el sembrador escribe en todas las empresas, así que entra con el rol de
        // mantenimiento (BYPASSRLS) y al terminar vuelve al dueño.
        \App\Support\Mantenimiento::entrar();
        try {
            $this->sembrar();
        } finally {
            \App\Support\Mantenimiento::salir();
        }
    }

    private function sembrar(): void
    {
        $this->call(PrototipoSeeder::class);
        \App\Modulos\Equ\Permisos::asegurar(); // permisos de EQU que la spec no trae
        \App\Modulos\Rsp\Permisos::asegurar(); // RSP: pedir la copia completa de los datos
        \App\Modulos\Alm\Permisos::asegurar(); // ALM: fijar el stock mínimo por local
        \App\Modulos\Tab\Permisos::asegurar(); // TAB: los roles de campo abren su tablero por persona
        \App\Modulos\Tab\Unidades::aplicar(); // TAB: unidades corregidas de la plantilla (en mantenimiento: todas las empresas)
        \Illuminate\Support\Facades\DB::statement('UPDATE tenants t SET ruc = (SELECT c.ruc FROM companies c WHERE c.tenant_id = t.id ORDER BY c.created_at, c.id LIMIT 1) WHERE t.ruc IS NULL'); // OPS: RUC de cada empresa
        \Illuminate\Support\Facades\DB::statement(\App\Modulos\Cat\Services\Categorias::ORDEN_INICIAL); // CAT-13: orden y color de las categorías
        \Illuminate\Support\Facades\DB::statement(\App\Modulos\Del\Services\Pagos::VALIDADOS_INICIALES); // DEL-23: carga inicial validada
        $this->call(AlmDemoSeeder::class);
        $this->call(EquDemoSeeder::class);
        $this->call(CalDemoSeeder::class);
        $this->call(CanalesDemoSeeder::class);
        $this->call(WebDemoSeeder::class);
        $this->call(FloDemoSeeder::class);
        $this->call(PerDemoSeeder::class);
        $this->call(PrsDemoSeeder::class);
        $this->call(TabDemoSeeder::class);
    }
}
