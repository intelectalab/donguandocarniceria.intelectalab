<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\DB;
use Tests\TestCase;

/**
 * PIN de 4 dígitos por dispositivo (03-app-de-campo-pwa): crearlo pide la contraseña, desbloquear es solo PIN
 * (sin segundo factor), cambiarlo deja sin efecto el anterior, revocar el teléfono cierra su sesión y olvidarlo
 * vuelve a la contraseña. Corre en modo general (sin empresa por el dominio), como el ingreso con contraseña.
 */
class AuthPinTest extends TestCase
{
    private const REPARTIDOR = 'pcondori@donguando.pe';

    private function pinLogin(string $deviceToken, string $pin): \Illuminate\Testing\TestResponse
    {
        return $this->desde(self::DG)->postJson('/api/v1/auth/pin/login', [
            'email' => self::REPARTIDOR, 'device_token' => $deviceToken, 'pin' => $pin, 'cliente' => 'android',
        ]);
    }

    public function test_guardar_ingresar_bloquear_y_olvidar_pin_por_dispositivo(): void
    {
        $token = $this->ingresar(self::DG, self::REPARTIDOR);

        // 1. Crear el PIN: solo números y con la contraseña correcta.
        $this->desde(self::DG, $token)->postJson('/api/v1/auth/pin', ['pin' => 'ab12', 'password' => self::CLAVE])->assertUnprocessable();
        $this->desde(self::DG, $token)->postJson('/api/v1/auth/pin', ['pin' => '4829'])->assertUnprocessable()->assertJsonValidationErrors('password');
        $this->desde(self::DG, $token)->postJson('/api/v1/auth/pin', ['pin' => '4829', 'password' => 'otra-clave'])
            ->assertUnprocessable()->assertJsonPath('code', 'PIN_PASSWORD');

        $pinRes = $this->desde(self::DG, $token)->postJson('/api/v1/auth/pin', [
            'pin' => '4829', 'password' => self::CLAVE, 'platform' => 'ANDROID',
        ])->assertCreated();
        $deviceToken = $pinRes->json('device_token');
        $this->assertSame(64, strlen($deviceToken));

        // 2. Desbloquear con el PIN correcto da sesión directa, aunque la cuenta tenga segundo factor.
        DB::table('users')->where('email', self::REPARTIDOR)->update(['twofa_enabled' => true, 'totp_secret_enc' => 'x']);
        $sesion = $this->pinLogin($deviceToken, '4829')->assertOk()->assertJsonStructure(['token'])->assertJsonMissingPath('mfa');
        DB::table('users')->where('email', self::REPARTIDOR)->update(['twofa_enabled' => false, 'totp_secret_enc' => null]);
        // La sesión queda ligada al teléfono (SEG-09 puede cerrarla al revocarlo).
        $deviceId = $pinRes->json('device_id');
        $this->assertSame(1, DB::table('personal_access_tokens')->where('device_id', $deviceId)
            ->where('id', explode('|', $sesion->json('token'))[0])->count());

        // 3. PIN incorrecto: cuenta los intentos.
        $this->pinLogin($deviceToken, '0000')->assertUnprocessable()->assertJsonPath('code', 'PIN_INVALID');

        // 4. Cambiar el PIN en el mismo teléfono deja sin efecto el anterior.
        $nuevo = $this->desde(self::DG, $token)->postJson('/api/v1/auth/pin', [
            'pin' => '1357', 'password' => self::CLAVE, 'device_token' => $deviceToken,
        ])->assertCreated()->json('device_token');
        $this->pinLogin($deviceToken, '4829')->assertUnprocessable()->assertJsonPath('code', 'PIN_REVOKED');
        $this->pinLogin($nuevo, '1357')->assertOk();

        // 5. Olvidar el dispositivo revoca el PIN y exige contraseña en el siguiente ingreso.
        $this->desde(self::DG, $token)->postJson('/api/v1/auth/pin/olvidar', ['device_token' => $nuevo])->assertNoContent();
        $this->pinLogin($nuevo, '1357')->assertUnprocessable()->assertJsonPath('code', 'PIN_REVOKED');
    }

    public function test_cinco_fallos_borran_el_pin(): void
    {
        $token = $this->ingresar(self::DG, self::REPARTIDOR);
        $deviceToken = $this->desde(self::DG, $token)->postJson('/api/v1/auth/pin', ['pin' => '2468', 'password' => self::CLAVE])
            ->assertCreated()->json('device_token');

        foreach (range(1, 4) as $i) {
            $this->pinLogin($deviceToken, '1111')->assertJsonPath('code', 'PIN_INVALID');
        }
        $this->pinLogin($deviceToken, '1111')->assertJsonPath('code', 'PIN_LOCKED');
        $this->pinLogin($deviceToken, '2468')->assertJsonPath('code', 'PIN_REVOKED');
    }
}
