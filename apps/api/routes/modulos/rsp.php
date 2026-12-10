<?php

use App\Modulos\Rsp\Http\Controllers\RespaldoController;
use Illuminate\Support\Facades\Route;

// RSP · Respaldos y mantenimiento (empresa): RSP-01 Respaldos y exportaciones, RSP-02 Copias descargadas.
// Lo ven quien puede pedir la copia completa y quien aprueba exportaciones. Los permisos van en Plataforma (núcleo).
Route::prefix('rsp')->middleware('permiso:plt.full_copy.request|aud.export.approve')->group(function () {
    Route::get('/resumen', [RespaldoController::class, 'resumen'])->middleware('throttle:60,1,rsp-resumen');
    Route::get('/copias', [RespaldoController::class, 'copias'])->middleware('throttle:60,1,rsp-copias');
    Route::get('/copias/{id}', [RespaldoController::class, 'copia'])->whereUuid('id');
    // Pedir la copia: contraseña (y código del segundo factor) cada vez; pocas por hora.
    Route::post('/copias', [RespaldoController::class, 'pedir'])->middleware(['permiso:plt.full_copy.request', 'throttle:5,60,rsp-pedir']);
    Route::post('/copias/{id}/aprobar', [RespaldoController::class, 'aprobar'])->middleware(['permiso:aud.export.approve', 'throttle:20,1,rsp-aprobar'])->whereUuid('id');
    Route::post('/copias/{id}/rechazar', [RespaldoController::class, 'rechazar'])->middleware(['permiso:aud.export.approve', 'throttle:20,1,rsp-rechazar'])->whereUuid('id');
    Route::post('/copias/{id}/enlace', [RespaldoController::class, 'enlace'])->middleware('throttle:30,1,rsp-enlace')->whereUuid('id');
    Route::post('/restauracion', [RespaldoController::class, 'restauracion'])->middleware(['permiso:plt.full_copy.request', 'throttle:3,60,rsp-restaurar']);
});
