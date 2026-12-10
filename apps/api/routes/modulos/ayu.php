<?php

use App\Modulos\Ayu\Http\Controllers\ManualController;
use Illuminate\Support\Facades\Route;

// AYU · Manual y autoayuda. Lo usa todo el que entra: el manual no tiene datos de la empresa y la web solo muestra lo
// que la persona puede abrir (el PDF lo vuelve a revisar aquí).
Route::prefix('ayuda')->group(function () {
    Route::get('/ediciones', [ManualController::class, 'ediciones'])->middleware('throttle:60,1,ayuda-ediciones');
    Route::get('/perfiles', [ManualController::class, 'perfiles'])->middleware('throttle:30,1,ayuda-perfiles');
    Route::post('/pdf', [ManualController::class, 'pdf'])->middleware('throttle:6,1,ayuda-pdf');
});
