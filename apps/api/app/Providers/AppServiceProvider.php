<?php

namespace App\Providers;

use App\Models\PersonalAccessToken;
use App\Modulos\Seg\Services\Sesiones;
use Illuminate\Support\ServiceProvider;
use Laravel\Sanctum\Sanctum;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        // MAE · RN-MAE-14: fuente del tipo de cambio. El conector real (SUNAT) llega con INT; hasta entonces se carga a mano.
        // Tipo de cambio: SUNAT por el proveedor de consultas cuando la plataforma tiene su token; si no, se carga a mano.
        $this->app->bind(\App\Modulos\Mae\Services\TipoCambio\FuenteTipoCambio::class, fn () => \App\Modulos\Int\Services\Proveedores\Decolecta::configurado()
            ? new \App\Modulos\Mae\Services\TipoCambio\SunatPorDecolecta : new \App\Modulos\Mae\Services\TipoCambio\SinConector);
        // FAC · GRE electrónica para las transferencias entre locales de ALM.
        $this->app->bind(\App\Modulos\Alm\Services\Guias\EmisorGuiaRemision::class, \App\Modulos\Fac\Services\GuiaElectronicaFac::class);
    }

    public function boot(): void
    {
        Sanctum::usePersonalAccessTokenModel(PersonalAccessToken::class);
        // PLT · la conexión de mantenimiento entra siempre con el rol que se salta RLS (ver App\Support\Mantenimiento).
        \Illuminate\Support\Facades\Event::listen(\Illuminate\Database\Events\ConnectionEstablished::class, function ($e) {
            if ($e->connectionName === \App\Support\Mantenimiento::CONEXION) {
                $e->connection->statement('SET ROLE '.\App\Support\Mantenimiento::ROL);
            }
        });
        // CRM instala en INT el procesador de los webhooks de WhatsApp y lo que pasa cuando el proveedor acepta un mensaje.
        \App\Modulos\Int\Services\Webhooks::$procesadores['WHATSAPP_CLOUD'] = [\App\Modulos\Crm\Services\Recepcion::class, 'webhookWhatsApp'];
        \App\Modulos\Int\Services\Webhooks::$procesadores['META_MESSAGING'] = [\App\Modulos\Crm\Services\Recepcion::class, 'webhookMeta'];
        \App\Modulos\Int\Services\Webhooks::$procesadores['TIKTOK'] = [\App\Modulos\Crm\Services\Recepcion::class, 'webhookTikTok'];
        // TEL · Twilio: avisos por formulario firmados con el Auth Token; se responde TwiML.
        \App\Modulos\Int\Services\Webhooks::$procesadores['TWILIO'] = [\App\Modulos\Tel\Services\Voz::class, 'reprocesar'];
        \App\Modulos\Int\Services\Webhooks::$formularios['TWILIO'] = [
            'firma' => function (string $url, array $params, ?string $firma, object $c): bool {
                $token = \App\Modulos\Int\Services\Credenciales::secreto($c->id, 'auth_token');

                return $firma !== null && $token !== null && \App\Modulos\Tel\Services\Proveedores\Twilio::firmaValida($url, $params, $firma, $token);
            },
            'procesar' => [\App\Modulos\Tel\Services\Voz::class, 'atender'],
            'vacio' => '<?xml version="1.0" encoding="UTF-8"?>'."\n".'<Response><Hangup/></Response>', 'tipo' => 'text/xml',
        ];
        // INT · avisos firmados de la granja (envíos a GRJ), del GPS (posiciones de la ruta) y de las empresas de delivery (estados).
        \App\Modulos\Int\Services\Webhooks::$procesadores['GRANJA_API'] = [\App\Modulos\Int\Services\Proveedores\Granja::class, 'webhook'];
        \App\Modulos\Int\Services\Webhooks::$procesadores['GPS_TRACKER'] = [\App\Modulos\Int\Services\Proveedores\Gps::class, 'webhook'];
        \App\Modulos\Int\Services\Webhooks::$procesadores['DELIVERY_COMPANY'] = [\App\Modulos\Int\Services\Proveedores\EmpresaDelivery::class, 'webhook'];
        // INT · propuestas del SIRE de SUNAT para Contabilidad (la ejecuta la contadora desde Corridas).
        \App\Modulos\Int\Services\Corridas::$procesos['SIRE_PROPOSALS'] = [\App\Modulos\Int\Services\Proveedores\SunatSire::class, 'corrida'];
        // ADS · gasto diario desde las APIs de Meta, Google y TikTok (INT-08).
        \App\Modulos\Int\Services\Corridas::$procesos['ADS_SPEND_IMPORT'] = [\App\Modulos\Ads\Services\Publicidad::class, 'corridaDelConector'];
        \App\Modulos\Int\Services\Salientes::$alEnviar['CRM'] = [\App\Modulos\Crm\Services\Mensajes::class, 'aceptado'];
        // CMP · correo de campañas (Elastic Email): el id del proveedor al aceptar y los avisos de entrega, rebote, queja y baja.
        \App\Modulos\Int\Services\Salientes::$alEnviar['CMP'] = [\App\Modulos\Cmp\Services\Correo::class, 'aceptado'];
        \App\Modulos\Int\Services\Webhooks::$procesadores['ELASTIC_EMAIL'] = [\App\Modulos\Cmp\Services\Correo::class, 'webhook'];
        // WEB instala en INT los procesadores de WooCommerce y Mercado Pago y las corridas de catálogo y stock.
        \App\Modulos\Web\Services\Procesadores::instalar();
        // RN-SEG-09: una sesión sin uso por más del límite se cierra (antes de anotar este uso).
        Sanctum::authenticateAccessTokensUsing(function (PersonalAccessToken $token, bool $valido) {
            if (! $valido) {
                // Vencida por su duración: se archiva como vencida y se borra.
                if ($token->expires_at?->isPast()) {
                    Sesiones::cerrando('EXPIRED', 'Venció por duración', fn () => $token->delete(), $token->expires_at);
                }

                return false;
            }

            return Sesiones::vigente($token);
        });
    }
}
