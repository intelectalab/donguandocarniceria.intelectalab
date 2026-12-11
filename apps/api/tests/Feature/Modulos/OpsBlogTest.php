<?php

namespace Tests\Feature\Modulos;

use App\Modulos\Ops\Services\Blog;
use App\Modulos\Ops\Services\UsuariosPlataforma;
use App\Support\Totp;
use Illuminate\Http\UploadedFile;
use Illuminate\Routing\Middleware\ThrottleRequests;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

/** Blog de la página: la consola escribe, programa, publica y despublica; la página lee solo lo publicado; boletín con baja. */
class OpsBlogTest extends TestCase
{
    private const CLAVE_CONSOLA = 'Consola#Segura2026';

    protected function setUp(): void
    {
        parent::setUp();
        // Las rutas de la consola comparten un límite por IP; aquí se ingresa varias veces seguidas.
        $this->withoutMiddleware(ThrottleRequests::class);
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

        return $secreto;
    }

    private function entrar(string $email, string $secreto): string
    {
        $this->travel(31)->seconds();

        return $this->consola()->postJson('/api/v1/consola/ingreso', ['email' => $email, 'password' => self::CLAVE_CONSOLA,
            'codigo' => Totp::codigo($secreto, Totp::pasoActual())])->assertOk()->json('token');
    }

    private function admin(): string
    {
        return $this->entrar('ana.rios@intelectalab.com', $this->activar('ana.rios@intelectalab.com', UsuariosPlataforma::primeraCuenta('ana.rios@intelectalab.com', 'Ana Ríos Paredes')));
    }

    private function cuenta(string $admin, string $email, string $rol): string
    {
        $this->consola($admin)->postJson('/api/v1/consola/usuarios', ['email' => $email, 'full_name' => 'Persona de Prueba', 'role' => $rol])->assertCreated();

        return $this->entrar($email, $this->activar($email, UsuariosPlataforma::$ultimoCodigo));
    }

    public function test_escribir_limpiar_publicar_programar_y_despublicar(): void
    {
        $t = $this->admin();
        $l = $this->consola($t)->getJson('/api/v1/consola/blog')->assertOk();
        $this->assertSame(3, $l->json('cifras.borradores'), 'Los tres de ejemplo son borradores');
        $this->assertTrue($l->json('puede'));

        // El HTML se limpia: sin script, estilos ni imágenes de otros sitios; los enlaces externos abren aparte.
        $sucio = '<h1>Título</h1><p style="color:red" onclick="x()">Hola <script>alert(1)</script><a href="javascript:alert(1)">mal</a> '
            .'<a href="https://sunat.gob.pe">SUNAT</a></p><img src="https://otro.sitio/x.png"><iframe src="https://x"></iframe>';
        $p = $this->consola($t)->postJson('/api/v1/consola/blog', ['title' => 'Mermas: cómo medirlas cada semana', 'excerpt' => 'Qué medir y cómo actuar.',
            'category' => 'Mermas', 'body_html' => $sucio, 'author_name' => 'Equipo GestionCarnica', 'faqs' => [['q' => '¿Cada cuánto?', 'a' => 'Cada semana.'], ['q' => '', 'a' => 'sin pregunta']],
            'seo_title' => 'Mermas en la carnicería', 'featured' => true])->assertCreated()->json();
        $this->assertSame('mermas-como-medirlas-cada-semana', $p['slug']);
        $this->assertSame('DRAFT', $p['status']);
        $this->assertStringNotContainsString('script', $p['body_html']);
        $this->assertStringNotContainsString('style=', $p['body_html']);
        $this->assertStringNotContainsString('onclick', $p['body_html']);
        $this->assertStringNotContainsString('javascript:', $p['body_html']);
        $this->assertStringNotContainsString('iframe', $p['body_html']);
        $this->assertStringNotContainsString('otro.sitio', $p['body_html']);
        $this->assertStringContainsString('<h2>Título</h2>', $p['body_html']);
        $this->assertStringContainsString('rel="noopener noreferrer nofollow"', $p['body_html']);
        $this->assertEquals([['q' => '¿Cada cuánto?', 'a' => 'Cada semana.']], $p['faqs']);

        // Enlace único, y la versión evita pisar cambios de otra persona.
        $this->consola($t)->postJson('/api/v1/consola/blog', ['title' => 'Otro', 'slug' => $p['slug']])->assertUnprocessable()->assertJsonValidationErrors(['slug']);
        $this->consola($t)->putJson("/api/v1/consola/blog/{$p['id']}", ['title' => 'Mermas: cómo medirlas cada semana', 'body_html' => '<p>Texto</p>', 'excerpt' => 'Qué medir.',
            'lock_version' => $p['lock_version'] + 5])->assertStatus(409);

        // Sin texto no se publica; con texto, se programa para mañana y la página aún no lo ve.
        $vacio = $this->consola($t)->postJson('/api/v1/consola/blog', ['title' => 'Vacío'])->json('id');
        $this->consola($t)->postJson("/api/v1/consola/blog/{$vacio}/publicar")->assertUnprocessable();
        $prog = $this->consola($t)->postJson("/api/v1/consola/blog/{$p['id']}/publicar", ['published_at' => now()->addDay()->toIso8601String()])->assertOk();
        $this->assertSame('SCHEDULED', $prog->json('status'));
        $this->consola()->getJson("/api/v1/publico/blog/articulos/{$p['slug']}")->assertNotFound();
        $this->travel(2)->days();
        $pub = $this->consola()->getJson('/api/v1/publico/blog')->assertOk();
        $this->assertSame($p['slug'], $pub->json('destacado.slug'));
        $this->assertContains('Mermas', $pub->json('categorias'));
        $a = $this->consola()->getJson("/api/v1/publico/blog/articulos/{$p['slug']}")->assertOk();
        $this->assertSame(['Mermas en la carnicería', 'Equipo GestionCarnica'], [$a->json('seo_title'), $a->json('author')]);
        $this->assertArrayNotHasKey('lock_version', $a->json());
        $this->assertArrayNotHasKey('created_by', $a->json());
        $this->assertCount(0, $this->consola()->getJson('/api/v1/publico/blog?q=zzzz')->json('data'));
        $this->assertCount(1, $this->consola()->getJson('/api/v1/publico/blog?q=merma')->json('data'));

        // Publicado no se borra; despublicado sale de la página. Todo queda en la bitácora.
        $this->travelBack(); // la sesión de la consola vence con dos días sin uso
        $this->consola($t)->deleteJson("/api/v1/consola/blog/{$p['id']}")->assertStatus(422);
        $this->consola($t)->postJson("/api/v1/consola/blog/{$p['id']}/despublicar")->assertOk()->assertJsonPath('status', 'DRAFT');
        $this->consola()->getJson("/api/v1/publico/blog/articulos/{$p['slug']}")->assertNotFound();
        $this->consola($t)->deleteJson("/api/v1/consola/blog/{$vacio}")->assertOk();
        foreach (['BLOG_POST_CREATED', 'BLOG_POST_PUBLISHED', 'BLOG_POST_UNPUBLISHED', 'BLOG_POST_DELETED'] as $accion) {
            $this->assertDatabaseHas('platform_audit_log', ['action' => $accion]);
        }
    }

    public function test_imagenes_permisos_y_boletin(): void
    {
        Storage::fake('local');
        $t = $this->admin();
        $img = $this->consola($t)->post('/api/v1/consola/blog/imagenes', ['image' => UploadedFile::fake()->image('portada.png', 2400, 1200)])->assertCreated()->json();
        $this->assertMatchesRegularExpression('#^/api/v1/publico/blog/imagenes/[0-9a-f-]{36}\.webp$#', $img['url']);
        [$w] = getimagesize(Storage::disk('local')->path('blog/'.$img['name']));
        $this->assertSame(1600, $w, 'Reducida a 1600 px');
        $this->consola()->get($img['url'])->assertOk()->assertHeader('Content-Type', 'image/webp');
        $this->consola($t)->post('/api/v1/consola/blog/imagenes', ['image' => UploadedFile::fake()->create('virus.php', 10, 'application/x-php')])->assertUnprocessable();
        // La imagen subida se conserva en el texto; la portada solo acepta un nombre de imagen del blog.
        $p = $this->consola($t)->postJson('/api/v1/consola/blog', ['title' => 'Con imagen', 'cover_image' => $img['name'], 'body_html' => '<p>x</p><img src="'.$img['url'].'" alt="Corte">'])->assertCreated()->json();
        $this->assertStringContainsString($img['url'], $p['body_html']);
        $this->consola($t)->postJson('/api/v1/consola/blog', ['title' => 'Mala', 'cover_image' => '../../.env'])->assertUnprocessable();

        // Solo la administración de la plataforma escribe; soporte ve la lista sin poder cambiar.
        $soporte = $this->cuenta($t, 'luis.soporte@intelectalab.com', 'SUPPORT_L1');
        $this->assertFalse($this->consola($soporte)->getJson('/api/v1/consola/blog')->assertOk()->json('puede'));
        $this->consola($soporte)->postJson('/api/v1/consola/blog', ['title' => 'No'])->assertStatus(422)->assertJsonPath('code', 'RN-OPS-10');
        // Sin sesión de consola, nada.
        $this->consola()->getJson('/api/v1/consola/blog')->assertUnauthorized();

        // Boletín: con consentimiento; el mismo correo no se duplica; la baja con su enlace; un robot no se suscribe.
        $this->consola()->postJson('/api/v1/publico/boletin', ['email' => 'rosa@correo.pe'])->assertUnprocessable()->assertJsonValidationErrors(['acepto']);
        $this->consola()->postJson('/api/v1/publico/boletin', ['email' => 'Rosa@Correo.pe', 'acepto' => true])->assertOk();
        $this->consola()->postJson('/api/v1/publico/boletin', ['email' => 'rosa@correo.pe', 'acepto' => true])->assertOk();
        $this->consola()->postJson('/api/v1/publico/boletin', ['email' => 'bot@spam.com', 'acepto' => true, 'website' => 'http://spam'])->assertOk();
        $this->assertSame(1, DB::table('newsletter_subscribers')->count());
        $token = DB::table('newsletter_subscribers')->value('unsubscribe_token');
        $this->consola()->postJson('/api/v1/publico/boletin/baja', ['token' => $token])->assertOk();
        $this->assertNotNull(DB::table('newsletter_subscribers')->value('unsubscribed_at'));
        // Los correos del boletín solo los ve quien administra el blog.
        $this->consola($soporte)->getJson('/api/v1/consola/blog/suscriptores')->assertStatus(422)->assertJsonPath('code', 'RN-OPS-10');
        $s = $this->consola($t)->getJson('/api/v1/consola/blog/suscriptores')->assertOk();
        $this->assertSame([0, 1], [$s->json('activos'), $s->json('bajas')]);
        $this->assertSame('', Blog::limpiar('<script>x</script>'));
    }
}
