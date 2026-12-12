<?php

namespace App\Modulos\Ops\Services;

use App\Support\RuleError;
use Illuminate\Support\Facades\DB;

/**
 * Términos del servicio y política de privacidad de GestionCarnica (de la plataforma). Cada cambio es una versión
 * nueva y lo publicado no se modifica (lo cuida la base). La página muestra la versión publicada, y el registro
 * guarda cuál aceptó cada empresa, con fecha, IP y navegador.
 */
final class DocumentosLegales
{
    /** Dirección de la página => tipo. */
    public const TIPOS = ['terminos' => 'TERMS', 'privacidad' => 'PRIVACY'];

    /** La versión publicada de la página (terminos o privacidad), o null si no hay. */
    public static function publico(string $pagina): ?array
    {
        $tipo = self::TIPOS[$pagina] ?? null;
        $d = $tipo ? self::vigente($tipo) : null;

        return $d ? [
            'tipo' => $pagina, 'titulo' => $d->title, 'version' => (int) $d->version, 'body_html' => $d->body_html,
            'publicado' => $d->published_at, 'revisado' => (bool) $d->legal_reviewed,
        ] : null;
    }

    /**
     * Registro desde la página: guarda que se aceptaron los términos y la privacidad publicados en este momento.
     * Va dentro de la transacción del registro: si falta alguno publicado, no se registra.
     */
    public static function aceptarEnRegistro(string $signupId, string $email, ?string $ip, ?string $agente): void
    {
        $ahora = now();
        foreach (self::TIPOS as $tipo) {
            $d = self::vigente($tipo);
            if (! $d) {
                RuleError::fail('RN-OPS-LEG-01', 'El registro no está disponible en este momento. Escríbenos por WhatsApp y te ayudamos.');
            }
            DB::table('legal_acceptances')->insert([
                'document_id' => $d->id, 'kind' => $tipo, 'version' => $d->version, 'signup_id' => $signupId, 'email' => $email,
                'ip' => $ip ? mb_substr($ip, 0, 45) : null, 'user_agent' => $agente ? mb_substr($agente, 0, 200) : null,
                'context' => 'SIGNUP', 'accepted_at' => $ahora,
            ]);
        }
    }

    private static function vigente(string $tipo): ?object
    {
        return DB::table('legal_documents')->where('kind', $tipo)->where('status', 'PUBLISHED')
            ->first(['id', 'kind', 'version', 'title', 'body_html', 'published_at', 'legal_reviewed']);
    }
}
