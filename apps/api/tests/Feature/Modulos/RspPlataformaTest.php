<?php

namespace Tests\Feature\Modulos;

use App\Modulos\Ops\Services\UsuariosPlataforma;
use App\Support\Totp;
use Illuminate\Process\PendingProcess;
use Illuminate\Routing\Middleware\ThrottleRequests;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Process;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

/** RSP · consola: RSP-03 Respaldos de la plataforma y RSP-04 Mantenimiento. Los programas de PostgreSQL y tar se simulan. */
class RspPlataformaTest extends TestCase
{
    private const CLAVE_CONSOLA = 'Consola#Segura2026';

    private array $secretos = [];

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutMiddleware(ThrottleRequests::class);
        Storage::fake('local');
        $this->simularProgramas();
    }

    /** pg_dump y tar escriben su archivo; pg_restore --list devuelve el índice; si $falla, pg_dump termina con error. */
    private function simularProgramas(bool $falla = false): void
    {
        Process::fake(['*' => function (PendingProcess $p) use ($falla) {
            $c = (array) $p->command;
            $prog = basename((string) $c[0]);
            if ($prog === 'pg_dump') {
                if ($falla) {
                    return Process::result('', 'pg_dump: error: connection failed password='.config('database.connections.pgsql_owner.password'), 1);
                }
                file_put_contents($c[array_search('-f', $c, true) + 1], 'PGDMP respaldo de prueba');
            } elseif ($prog === 'tar' && in_array('-czf', $c, true)) {
                file_put_contents(rtrim($p->path, '/\\').'/'.$c[array_search('-czf', $c, true) + 1], 'paquete de archivos');
            } elseif ($prog === 'tar') {
                return Process::result("./private/adjuntos/a.pdf\n./private/adjuntos/\n./public/logo.png\n");
            } elseif ($prog === 'pg_restore') {
                return Process::result("; Archive\n1; 0 0 TABLE DATA public tenants aycha_owner\n2; 0 0 TABLE DATA public users aycha_owner\n");
            } elseif ($prog === 'git') {
                return Process::result(str_repeat('a', 40)."\n");
            }

            return Process::result('');
        }]);
    }

    private function consola(?string $token = null): static
    {
        $this->app['auth']->forgetGuards();
        $this->flushHeaders();

        return $this->withHeaders(['Accept' => 'application/json'] + ($token ? ['Authorization' => "Bearer {$token}"] : []));
    }

    private function activar(string $email, string $codigo): string
    {
        $prep = $this->consola()->postJson('/api/v1/consola/activar/preparar', ['email' => $email, 'codigo' => $codigo, 'password' => self::CLAVE_CONSOLA,
            'password_confirmation' => self::CLAVE_CONSOLA])->assertOk();
        $secreto = $prep->json('secreto');
        $this->consola()->postJson('/api/v1/consola/activar', ['email' => $email, 'codigo' => $codigo, 'password' => self::CLAVE_CONSOLA,
            'password_confirmation' => self::CLAVE_CONSOLA, 'totp' => Totp::codigo($secreto, Totp::pasoActual())])->assertOk();

        return $this->secretos[$email] = $secreto;
    }

    private function entrar(string $email): string
    {
        $this->travel(31)->seconds();

        return $this->consola()->postJson('/api/v1/consola/ingreso', ['email' => $email, 'password' => self::CLAVE_CONSOLA,
            'codigo' => Totp::codigo($this->secretos[$email], Totp::pasoActual())])->assertOk()->json('token');
    }

    /** Administración de plataforma y una cuenta de cada rol pedido. */
    private function cuentas(string ...$roles): array
    {
        $this->activar('ana.rios@intelectalab.com', UsuariosPlataforma::primeraCuenta('ana.rios@intelectalab.com', 'Ana Ríos Paredes'));
        $admin = $this->entrar('ana.rios@intelectalab.com');
        $out = ['admin' => $admin];
        foreach ($roles as $rol) {
            $email = strtolower($rol).'@intelectalab.com';
            $this->consola($admin)->postJson('/api/v1/consola/usuarios', ['email' => $email, 'full_name' => "Persona {$rol}", 'role' => $rol])->assertCreated();
            $this->activar($email, UsuariosPlataforma::$ultimoCodigo);
            $out[$rol] = $this->entrar($email);
        }

        return $out;
    }

    private function codigo(string $email): string
    {
        $this->travel(31)->seconds();

        return Totp::codigo($this->secretos[$email], Totp::pasoActual());
    }

    private function bajar(string $url)
    {
        $this->app['auth']->forgetGuards();
        $this->flushHeaders();

        return $this->call('GET', parse_url($url, PHP_URL_PATH).'?'.parse_url($url, PHP_URL_QUERY));
    }

    public function test_respaldo_a_pedido_descarga_con_codigo_y_prueba_de_restauracion(): void
    {
        $t = $this->cuentas('ENGINEER', 'READ_ONLY');
        $tab = $this->consola($t['READ_ONLY'])->getJson('/api/v1/consola/respaldos')->assertOk();
        $this->assertFalse($tab->json('puede.respaldar'));
        $this->assertGreaterThan(100, $tab->json('base.tablas'));
        $this->consola($t['READ_ONLY'])->postJson('/api/v1/consola/respaldos', ['motivo' => 'Antes de cambiar los planes'])->assertStatus(422)->assertJsonPath('code', 'RN-OPS-10');
        $this->consola($t['ENGINEER'])->postJson('/api/v1/consola/respaldos', ['motivo' => 'corto'])->assertStatus(422)->assertJsonValidationErrors('motivo');

        // Ingeniería lo pide: la cola lo hace (en las pruebas, al instante) con la base y los archivos.
        $r = $this->consola($t['ENGINEER'])->postJson('/api/v1/consola/respaldos', ['motivo' => 'Antes de cambiar los planes'])->assertCreated();
        $id = $r->json('id');
        $v = $this->consola($t['ENGINEER'])->getJson("/api/v1/consola/respaldos/{$id}")->assertOk();
        $this->assertSame(['OK', 'A pedido', 'Persona ENGINEER', 'aaaaaaa'], [$v->json('status'), $v->json('origin_name'), $v->json('requested_by'), $v->json('app_commit')]);
        $this->assertMatchesRegularExpression('/^RES-\d{4}$/', $v->json('number'));
        $this->assertSame(['base', 'archivos'], array_column($v->json('files'), 'parte'));
        $this->assertSame(64, strlen($v->json('files.0.sha256')));
        $this->assertFalse($v->json('puede_descargar'), 'Ingeniería no descarga: trae a todas las empresas');
        Process::assertRan(fn (PendingProcess $p) => basename((string) $p->command[0]) === 'pg_dump' && in_array('-Fc', $p->command, true)
            && in_array('--role=aycha_mantenimiento', $p->command, true)   // las tablas están en FORCE: solo ese rol ve todas las empresas
            && ($p->environment['PGPASSWORD'] ?? null) === config('database.connections.pgsql_owner.password'));

        // Descargar: solo administración, con el código de su app; el enlace vence en minutos.
        $this->consola($t['ENGINEER'])->postJson("/api/v1/consola/respaldos/{$id}/enlace", ['parte' => 'base', 'codigo' => $this->codigo('engineer@intelectalab.com')])
            ->assertStatus(422)->assertJsonPath('code', 'RN-OPS-10');
        $this->consola($t['admin'])->postJson("/api/v1/consola/respaldos/{$id}/enlace", ['parte' => 'base', 'codigo' => '000000'])
            ->assertStatus(422)->assertJsonValidationErrors('codigo');
        $e = $this->consola($t['admin'])->postJson("/api/v1/consola/respaldos/{$id}/enlace", ['parte' => 'base', 'codigo' => $this->codigo('ana.rios@intelectalab.com')])->assertOk();
        $b = $this->bajar($e->json('url'))->assertOk()->assertHeader('X-Content-Type-Options', 'nosniff');
        $this->assertStringContainsString('base_', $b->headers->get('Content-Disposition'));
        $this->bajar(str_replace('signature=', 'signature=x', $e->json('url')))->assertForbidden();
        $this->assertSame(1, $this->consola($t['admin'])->getJson("/api/v1/consola/respaldos/{$id}")->json('descargas'));
        $this->assertTrue(DB::table('platform_audit_log')->where('action', 'BACKUP_DOWNLOADED')->where('entity_id', $id)->exists());
        $this->travel(11)->minutes();
        $this->bajar($e->json('url'))->assertForbidden();

        // Con su segundo factor desactivado, descarga sin código.
        $admin = $this->entrar('ana.rios@intelectalab.com');
        $this->assertTrue($this->consola($admin)->getJson('/api/v1/consola/respaldos')->json('puede.pide_codigo'));
        $this->consola($admin)->postJson("/api/v1/consola/respaldos/{$id}/enlace", ['parte' => 'base'])->assertStatus(422)->assertJsonValidationErrors('codigo');
        $this->consola($admin)->postJson('/api/v1/consola/mi-segundo-factor/desactivar', ['codigo' => $this->codigo('ana.rios@intelectalab.com')])->assertOk();
        $this->assertFalse($this->consola($admin)->getJson('/api/v1/consola/respaldos')->json('puede.pide_codigo'));
        $e = $this->consola($admin)->postJson("/api/v1/consola/respaldos/{$id}/enlace", ['parte' => 'base'])->assertOk();
        $this->bajar($e->json('url'))->assertOk();

        // Probar la restauración: huellas y contenido (sin base de prueba configurada).
        $t = ['ENGINEER' => $this->entrar('engineer@intelectalab.com')];
        $p = $this->consola($t['ENGINEER'])->postJson("/api/v1/consola/respaldos/{$id}/probar")->assertOk();
        $this->assertSame('OK', $p->json('verify_status'));
        $pasos = collect($p->json('verification.pasos'));
        $this->assertTrue($pasos->every(fn ($x) => $x['ok']));
        $this->assertStringContainsString('2 tablas', $pasos->firstWhere('paso', 'Contenido de la base')['detalle']);
        $this->assertStringContainsString('2 archivos', $pasos->firstWhere('paso', 'Contenido de los archivos')['detalle']);

        // Si el archivo cambia, la prueba lo dice.
        $f = DB::table('platform_backups')->where('id', $id)->first();
        Storage::disk('local')->put($f->folder.'/'.json_decode($f->files, true)[0]['archivo'], 'alterado');
        $p = $this->consola($t['ENGINEER'])->postJson("/api/v1/consola/respaldos/{$id}/probar")->assertOk();
        $this->assertSame('FAILED', $p->json('verify_status'));

        // La lista: buscar, filtrar y paginar.
        $l = $this->consola($t['ENGINEER'])->getJson('/api/v1/consola/respaldos/lista?origen=MANUAL&search=planes')->assertOk();
        $this->assertSame([$id], array_column($l->json('data'), 'id'));
        $this->assertSame(0, $this->consola($t['ENGINEER'])->getJson('/api/v1/consola/respaldos/lista?search=zzqqxx')->json('total'));
        $this->consola($t['ENGINEER'])->getJson('/api/v1/consola/respaldos/lista?estado=NADA')->assertStatus(422);
    }

    public function test_respaldo_diario_conserva_los_ultimos_y_registra_fallas_sin_la_clave(): void
    {
        DB::table('platform_parameters')->where('key', 'rsp_platform_backup_keep')->update(['value' => json_encode(2)]);
        foreach (range(1, 3) as $i) {
            $this->travel(1)->days();
            $this->assertSame(0, Artisan::call('rsp:respaldar'));
        }
        $filas = DB::table('platform_backups')->orderBy('number')->get();
        $this->assertSame(['DELETED', 'OK', 'OK'], $filas->pluck('status')->all());
        $this->assertSame(['DAILY'], $filas->pluck('origin')->unique()->values()->all());
        $this->assertNull($filas[0]->folder);
        $this->assertCount(2, Storage::disk('local')->directories('respaldos-plataforma'));

        // La empresa solo ve la fecha del último respaldo correcto.
        $token = $this->ingresar(self::DG, 'rquispe@donguando.pe');
        $r = $this->desde(self::DG, $token)->getJson('/api/v1/rsp/resumen')->assertOk();
        $this->assertNotNull($r->json('respaldo_plataforma'));

        // Si pg_dump falla: queda «Falló», sin carpeta y sin la contraseña en el error.
        $this->simularProgramas(falla: true);
        $this->assertSame(1, Artisan::call('rsp:respaldar'));
        $f = DB::table('platform_backups')->orderByDesc('number')->first();
        $this->assertSame('FAILED', $f->status);
        $this->assertNull($f->folder);
        $pw = (string) config('database.connections.pgsql_owner.password');
        if ($pw !== '') {
            $this->assertStringNotContainsString($pw, $f->error);
        }
        $this->assertStringContainsString('pg_dump no terminó bien', $f->error);
    }

    public function test_mantenimiento_cola_fallidos_tareas_y_cache(): void
    {
        $t = $this->cuentas('ENGINEER', 'READ_ONLY');
        $uuid = (string) \Illuminate\Support\Str::uuid();
        DB::table('failed_jobs')->insert(['uuid' => $uuid, 'connection' => 'database', 'queue' => 'default',
            'payload' => json_encode(['uuid' => $uuid, 'displayName' => 'App\\Modulos\\Crm\\Jobs\\EnviarMensaje', 'job' => 'Illuminate\\Queue\\CallQueuedHandler@call', 'data' => ['command' => 'x'], 'attempts' => 3]),
            'exception' => "RuntimeException: El proveedor no respondió\n#0 trazas", 'failed_at' => now()]);

        $m = $this->consola($t['READ_ONLY'])->getJson('/api/v1/consola/mantenimiento')->assertOk();
        $this->assertFalse($m->json('puede'));
        $this->assertSame(1, $m->json('fallidos'));
        $this->assertContains('rsp:respaldar', array_column($m->json('tareas'), 'comando'));
        $this->assertNotNull(collect($m->json('tareas'))->firstWhere('comando', 'rsp:respaldar')['proxima']);

        // El detalle lleva datos de las empresas y trazas: solo quien maneja la cola (análisis GC-10 #128).
        $this->consola($t['READ_ONLY'])->getJson('/api/v1/consola/mantenimiento/fallidos')->assertStatus(422)->assertJsonPath('code', 'RN-OPS-10');
        $this->consola($t['READ_ONLY'])->getJson("/api/v1/consola/mantenimiento/fallidos/{$uuid}")->assertStatus(422)->assertJsonPath('code', 'RN-OPS-10');
        $l = $this->consola($t['ENGINEER'])->getJson('/api/v1/consola/mantenimiento/fallidos?search=proveedor')->assertOk();
        $this->assertSame(['EnviarMensaje', 'RuntimeException: El proveedor no respondió'], [$l->json('data.0.trabajo'), $l->json('data.0.error')]);
        $this->assertSame(0, $this->consola($t['ENGINEER'])->getJson('/api/v1/consola/mantenimiento/fallidos?search=zzqqxx')->json('total'));
        $this->assertStringContainsString('#0 trazas', $this->consola($t['ENGINEER'])->getJson("/api/v1/consola/mantenimiento/fallidos/{$uuid}")->json('error'));

        // Solo ingeniería y administración: reintentar, descartar y limpiar la caché, con motivo y en la bitácora.
        $this->consola($t['READ_ONLY'])->postJson('/api/v1/consola/mantenimiento/reintentar', ['uuid' => $uuid])->assertStatus(422)->assertJsonPath('code', 'RN-OPS-10');
        $this->consola($t['READ_ONLY'])->postJson('/api/v1/consola/mantenimiento/cache', ['tipo' => 'datos', 'motivo' => 'Los parámetros no se ven'])->assertStatus(422)->assertJsonPath('code', 'RN-OPS-10');
        $this->consola($t['ENGINEER'])->postJson('/api/v1/consola/mantenimiento/cache', ['tipo' => 'datos', 'motivo' => 'corto'])->assertStatus(422);
        cache()->put('prueba-mant', 'x', 600);
        $c = $this->consola($t['ENGINEER'])->postJson('/api/v1/consola/mantenimiento/cache', ['tipo' => 'datos', 'motivo' => 'Los parámetros nuevos no se ven'])->assertOk();
        $this->assertNotEmpty($c->json('hecho'));
        $this->assertNull(cache()->get('prueba-mant'));
        $this->assertSame('Los parámetros nuevos no se ven', DB::table('platform_audit_log')->where('action', 'CACHE_CLEARED')->value('reason'));

        $this->consola($t['ENGINEER'])->postJson("/api/v1/consola/mantenimiento/fallidos/{$uuid}/descartar", ['motivo' => 'El mensaje ya se envió a mano'])->assertOk();
        $this->assertSame(0, DB::table('failed_jobs')->count());
        $this->consola($t['ENGINEER'])->postJson('/api/v1/consola/mantenimiento/reintentar', [])->assertStatus(422)->assertJsonPath('code', 'RN-RSP-07');
        $this->assertTrue(DB::table('platform_audit_log')->where('action', 'QUEUE_FORGET')->where('entity_id', $uuid)->exists());
    }
}
