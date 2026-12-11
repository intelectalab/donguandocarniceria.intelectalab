<?php

namespace App\Modulos\Int\Services\Proveedores;

use App\Modulos\Int\Services\Credenciales;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Symfony\Component\Mailer\Transport\Smtp\EsmtpTransport;

/**
 * Adaptador de correo SMTP propio de la empresa (SmtpAdapter). Con él, los correos que la empresa manda a sus clientes
 * (comprobantes, avisos) salen desde su dominio; sin él, salen por el correo de la plataforma.
 *
 * Qué necesita: en la configuración del conector host, port, scheme (smtps para el puerto 465, smtp para 587 con
 * STARTTLS), username, from_address y from_name; en Credenciales, «password».
 */
final class Smtp
{
    public static function dePrueba(object $c): bool
    {
        return $c->environment === 'SANDBOX' || $c->adapter === 'FAKE';
    }

    public function probar(object $c): array
    {
        if (self::dePrueba($c)) {
            return $c->simulate_down ? ['ok' => false, 'error' => 'El servidor de correo no respondió'] : ['ok' => true];
        }
        try {
            $cfg = self::config($c);
            $t = new EsmtpTransport($cfg['host'], $cfg['port'], $cfg['scheme'] === 'smtps');
            $t->setUsername($cfg['username']);
            $t->setPassword($cfg['password']);
            $t->getStream()->setTimeout(10);
            $t->start();   // conecta, cifra y se autentica: si la clave está mal, falla aquí
            $t->stop();

            return ['ok' => true];
        } catch (\Throwable $e) {
            return ['ok' => false, 'error' => mb_substr(self::sinClave($e->getMessage()), 0, 200)];
        }
    }

    /** El conector de correo de la empresa, listo para enviar (producción, activo y con su clave), o null. */
    public static function delaEmpresa(): ?object
    {
        $c = DB::table('integration_connectors')->where('kind', 'EMAIL')->where('adapter', 'SmtpAdapter')->where('environment', 'PRODUCTION')
            ->whereIn('status', ['ACTIVE', 'ERROR'])->orderBy('created_at')->first();

        return $c && DB::table('integration_credentials')->where('connector_id', $c->id)->where('name', 'password')->where('status', 'ACTIVE')
            ->where(fn ($q) => $q->whereNull('expires_at')->orWhere('expires_at', '>', now()))->where('secret_enc', 'like', 'enc:v2:%')->exists() ? $c : null;
    }

    /** Un mailer de Laravel armado con el SMTP del conector (no toca la configuración global de la plataforma). */
    public static function mailer(object $c): \Illuminate\Contracts\Mail\Mailer
    {
        $cfg = self::config($c);

        return Mail::build([
            'transport' => 'smtp', 'scheme' => $cfg['scheme'], 'host' => $cfg['host'], 'port' => $cfg['port'],
            'username' => $cfg['username'], 'password' => $cfg['password'], 'timeout' => 15,
            'from' => ['address' => $cfg['from_address'], 'name' => $cfg['from_name']],
        ]);
    }

    /** @return array{host: string, port: int, scheme: string, username: string, password: string, from_address: string, from_name: string} */
    public static function config(object $c): array
    {
        $cfg = json_decode((string) ($c->config ?? '{}'), true) ?: [];
        $host = (string) ($cfg['host'] ?? '');
        if (! preg_match('/^[A-Za-z0-9.-]{3,253}$/', $host)) {
            throw new \RuntimeException('Falta el servidor de correo (host) en la configuración del conector');
        }
        $puerto = (int) ($cfg['port'] ?? 465);
        $clave = Credenciales::secreto($c->id, 'password');
        if (! $clave) {
            throw new \RuntimeException('Falta la credencial password del correo: cárgala en Integraciones › Credenciales');
        }
        $de = (string) ($cfg['from_address'] ?? $cfg['from'] ?? $cfg['username'] ?? '');
        if (! filter_var($de, FILTER_VALIDATE_EMAIL)) {
            throw new \RuntimeException('Falta el correo remitente (from_address) en la configuración del conector');
        }

        return [
            'host' => $host, 'port' => $puerto > 0 && $puerto < 65536 ? $puerto : 465,
            'scheme' => ($cfg['scheme'] ?? ($puerto === 465 ? 'smtps' : 'smtp')) === 'smtps' ? 'smtps' : 'smtp',
            'username' => (string) ($cfg['username'] ?? $de), 'password' => $clave,
            'from_address' => $de, 'from_name' => mb_substr((string) ($cfg['from_name'] ?? config('mail.from.name')), 0, 80),
        ];
    }

    /** Los servidores a veces repiten el usuario o la respuesta de autenticación: nada de eso va a la bitácora. */
    private static function sinClave(string $m): string
    {
        return preg_replace('/(AUTH|PLAIN|LOGIN)\s+\S+/i', '$1 ••••', $m);
    }
}
