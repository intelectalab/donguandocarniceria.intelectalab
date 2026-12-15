<?php

namespace Tests;

use App\Support\Access;
use App\Support\TenantContext;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use Illuminate\Support\Facades\Artisan;

/**
 * Las pruebas corren contra Postgres (aycha_test) porque RLS es parte de lo que se prueba.
 * La base se migra y se siembra una vez por corrida con el dueño (pgsql_owner); cada prueba
 * entra como aycha_app dentro de una transacción que se deshace al terminar.
 */
abstract class TestCase extends BaseTestCase
{
    use DatabaseTransactions;

    private static bool $preparada = false;

    protected array $connectionsToTransact = ['pgsql'];

    protected const DG = 'donguando.localhost';
    protected const CS = 'cs.localhost';
    protected const CLAVE = 'DonGuando2026';

    protected function setUp(): void
    {
        parent::setUp();
        if (! self::$preparada) {
            // Con más de 300 tablas, políticas RLS y disparadores, borrarlas todas en una sola sentencia supera max_locks_per_transaction (64) en Postgres por defecto.
            $db = \Illuminate\Support\Facades\DB::connection('pgsql_owner');
            // Seguro: las pruebas borran y vuelven a crear todo; nunca en otra base que no sea la de pruebas.
            if ($db->getDatabaseName() !== 'aycha_test' || \Illuminate\Support\Facades\DB::connection()->getDatabaseName() !== 'aycha_test') {
                throw new \RuntimeException('Las pruebas solo corren sobre aycha_test y esta conexión apunta a «'.$db->getDatabaseName()
                    .'». No se borró nada. Corre «php artisan test» sin --env.');
            }
            // Un superusuario se salta RLS aunque esté en FORCE: las pruebas no verían lo que se rompe para el dueño
            // del servidor (que no lo es). En aycha_test se entra con DB_OWNER_TEST_USERNAME, sin superusuario.
            if ($db->selectOne('SELECT rolsuper FROM pg_roles WHERE rolname = current_user')->rolsuper) {
                throw new \RuntimeException('El dueño de aycha_test es superusuario. Configura DB_OWNER_TEST_USERNAME y DB_OWNER_TEST_PASSWORD '
                    .'con un dueño sin superusuario (ver docs/base-de-datos.md). No se borró nada.');
            }
            $db->statement('DROP SCHEMA IF EXISTS audit CASCADE');
            foreach (array_chunk($db->select("SELECT tablename FROM pg_tables WHERE schemaname = 'public'"), 40) as $lote) {
                $tablas = implode(', ', array_map(fn ($t) => '"'.$t->tablename.'"', $lote));
                $db->statement("DROP TABLE IF EXISTS {$tablas} CASCADE");
            }
            Artisan::call('migrate:fresh', ['--database' => 'pgsql_owner', '--seed' => true, '--force' => true]);
            self::$preparada = true;
        }
        Access::forget();
        TenantContext::set(null);
        config(['aycha.tenant_por_dominio' => false]);
    }

    /** Petición a la API desde el dominio de una empresa (en modo general la API lo ignora). */
    protected function desde(string $host, ?string $token = null): static
    {
        $this->app['auth']->forgetGuards();
        // withHeaders acumula: sin esto, el token de una petición anterior viajaría en la siguiente.
        $this->flushHeaders();
        $headers = ['X-Tenant-Host' => $host, 'Accept' => 'application/json'];

        return $this->withHeaders($token ? $headers + ['Authorization' => "Bearer {$token}"] : $headers);
    }

    protected function ingresar(string $host, string $email, string $clave = self::CLAVE): string
    {
        return $this->desde($host)->postJson('/api/v1/auth/login', ['email' => $email, 'password' => $clave])
            ->assertOk()->json('token');
    }
}
