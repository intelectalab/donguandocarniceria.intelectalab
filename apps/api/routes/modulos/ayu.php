<?php

use App\Modulos\Ayu\Http\Controllers\AsistenteController;
use App\Modulos\Ayu\Http\Controllers\ManualController;
use Illuminate\Support\Facades\Route;

// AYU · Manual y autoayuda. Lo usa todo el que entra: el manual no tiene datos de la empresa y la web solo muestra lo
// que la persona puede abrir (el PDF lo vuelve a revisar aquí).
Route::prefix('ayuda')->group(function () {
    Route::get('/ediciones', [ManualController::class, 'ediciones'])->middleware('throttle:60,1,ayuda-ediciones');
    Route::get('/perfiles', [ManualController::class, 'perfiles'])->middleware('throttle:30,1,ayuda-perfiles');
    Route::post('/pdf', [ManualController::class, 'pdf'])->middleware('throttle:6,1,ayuda-pdf');
});

// AYU · Ayudante (Alt+K): solo consulta; las respuestas con datos usan los permisos y el alcance de quien pregunta.
Route::prefix('asistente')->group(function () {
    Route::get('/', [AsistenteController::class, 'inicio'])->middleware('throttle:30,1,asistente-inicio');
    Route::post('/preguntar', [AsistenteController::class, 'preguntar'])->middleware('throttle:30,1,asistente-preguntar');
    Route::post('/preguntas/{pregunta}/opinion', [AsistenteController::class, 'opinion'])->middleware('throttle:30,1,asistente-opinion')->whereUuid('pregunta');
    // Palabras propias de la empresa y lo que no se encontró: quien administra usuarios o roles (en el controlador).
    Route::get('/ensenar', [AsistenteController::class, 'ensenar'])->middleware('throttle:30,1,asistente-ensenar');
    Route::post('/sinonimos', [AsistenteController::class, 'guardarSinonimo'])->middleware('throttle:20,1,asistente-sinonimo-nuevo');
    Route::delete('/sinonimos/{sinonimo}', [AsistenteController::class, 'quitarSinonimo'])->middleware('throttle:20,1,asistente-sinonimo-quitar')->whereUuid('sinonimo');
});
