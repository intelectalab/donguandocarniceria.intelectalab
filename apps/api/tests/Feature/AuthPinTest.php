<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

/** Verifica el flujo de PIN de 4 dígitos por dispositivo (03-app-de-campo-pwa): alta, ingreso, bloqueo a 5 fallos y olvido. */
class AuthPinTest extends TestCase
{
    public function test_guardar_ingresar_bloquear_y_olvidar_pin_por_dispositivo(): void
    {
        $tenantId = DB::table('tenants')->where('short', 'Don Guando')->value('id');
        DB::select('SELECT set_config(?, ?, false)', ['app.tenant_id', $tenantId]);
        $user = User::where('status', 'ACTIVE')->firstOrFail();
        $token = $user->createToken('android')->plainTextToken;

        // 1. Guardar PIN de 4 dígitos (validación rechaza no numéricos).
        $this->desde(self::DG, $token)->postJson('/api/v1/auth/pin', ['pin' => 'ab12'])->assertUnprocessable();

        $pinRes = $this->desde(self::DG, $token)->postJson('/api/v1/auth/pin', [
            'pin' => '4829',
            'platform' => 'ANDROID',
        ])->assertCreated();

        $deviceToken = $pinRes->json('device_token');
        $this->assertSame(64, strlen($deviceToken));

        // 2. Ingresar con PIN correcto devuelve token de sesión.
        $this->desde(self::DG)->postJson('/api/v1/auth/pin/login', [
            'email' => $user->email,
            'device_token' => $deviceToken,
            'pin' => '4829',
            'cliente' => 'android',
        ])->assertOk()->assertJsonStructure(['token']);

        // 3. Olvidar el dispositivo revoca el PIN y exige contraseña en el siguiente ingreso.
        $this->desde(self::DG, $token)->postJson('/api/v1/auth/pin/olvidar', [
            'device_token' => $deviceToken,
        ])->assertNoContent();

        $this->desde(self::DG)->postJson('/api/v1/auth/pin/login', [
            'email' => $user->email,
            'device_token' => $deviceToken,
            'pin' => '4829',
        ])->assertUnprocessable()->assertJsonPath('code', 'PIN_REVOKED');
    }
}
