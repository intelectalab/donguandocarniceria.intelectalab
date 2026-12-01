<?php

namespace App\Modulos\Web\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Modulos\Web\Services\Conexiones;
use Illuminate\Http\Request;

/** WEB-09 Conexión con las tiendas. Las claves llegan una vez y nunca vuelven: ninguna respuesta las incluye. */
class ConexionController extends Controller
{
    public function index(Request $request)
    {
        return response()->json(Conexiones::pantalla($request->user()));
    }

    public function conectar(Request $request, string $id)
    {
        $d = $request->validate([
            'url' => ['required', 'string', 'max:80'],
            'consumer_key' => ['nullable', 'string', 'regex:/^ck_[A-Za-z0-9]{20,80}$/'],
            'consumer_secret' => ['nullable', 'string', 'regex:/^cs_[A-Za-z0-9]{20,80}$/'],
            'webhook_secret' => ['nullable', 'string', 'min:12', 'max:120'],
        ], [
            'url.required' => 'Escribe la dirección de la tienda (https://…).',
            'consumer_key.regex' => 'La consumer key empieza con ck_ (cópiala completa de WooCommerce → Ajustes → Avanzado → API REST).',
            'consumer_secret.regex' => 'El consumer secret empieza con cs_ (cópialo completo).',
            'webhook_secret.min' => 'La clave secreta de los webhooks tiene al menos 12 caracteres (o déjala vacía y se genera una).',
        ]);

        return response()->json(Conexiones::conectar($id, $d, $request->user()));
    }

    public function pedidos(Request $request, string $id)
    {
        return response()->json(Conexiones::traerPedidos($id, $request->user()));
    }

    public function productos(Request $request, string $id)
    {
        return response()->json(Conexiones::traerProductos($id, $request->user()));
    }

    public function desconectar(Request $request, string $id)
    {
        $d = $request->validate(['motivo' => ['required', 'string', 'min:10', 'max:255']], [
            'motivo.required' => 'Escribe el motivo (al menos 10 caracteres).', 'motivo.min' => 'Escribe el motivo (al menos 10 caracteres).',
        ]);
        Conexiones::desconectar($id, $d['motivo'], $request->user());

        return response()->json(['ok' => true]);
    }
}
