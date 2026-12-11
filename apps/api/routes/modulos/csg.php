<?php

use App\Modulos\Csg\Http\Controllers\EntregaController;
use App\Modulos\Csg\Http\Controllers\LiquidacionController;
use App\Modulos\Csg\Http\Controllers\PuntoController;
use App\Modulos\Csg\Http\Controllers\VisitaController;
use Illuminate\Support\Facades\Route;

// CSG · Consignación. Reglas en app/Modulos/Csg/Services. El visitador ve solo sus puntos (RN-CSG-24).
// Puntos, contratos y productos: csg.point.manage. Aprobar contratos, escalas y metas: csg.contract.approve.
// Entregas: csg.delivery.dispatch (el almacenero las despacha con solo lectura del módulo).
// Visitas desde la app: csg.visit.perform. Liquidaciones: csg.settlement.approve y csg.settlement.invoice.
// Registro: lo leen todos los del módulo; exportarlo exige csg.register.export.
Route::prefix('csg')->middleware('portal.fuera')->group(function () {
    Route::get('/opciones', [PuntoController::class, 'opciones'])->middleware('modulo:CSG');

    // CSG-01 Puntos, CSG-02 Ficha
    Route::get('/puntos', [PuntoController::class, 'index'])->middleware('modulo:CSG');
    Route::get('/puntos/{id}', [PuntoController::class, 'show'])->middleware('modulo:CSG')->whereUuid('id');
    Route::post('/puntos', [PuntoController::class, 'store'])->middleware(['modulo:CSG,C', 'permiso:csg.point.manage']);
    Route::put('/puntos/{id}', [PuntoController::class, 'update'])->middleware(['modulo:CSG,E', 'permiso:csg.point.manage'])->whereUuid('id');
    Route::post('/puntos/{id}/estado', [PuntoController::class, 'estado'])->middleware(['modulo:CSG,E', 'permiso:csg.point.manage'])->whereUuid('id');

    // CSG-03 Contratos, CSG-04 Productos permitidos
    Route::get('/contratos', [PuntoController::class, 'contratos'])->middleware('modulo:CSG');
    Route::post('/contratos', [PuntoController::class, 'guardarContrato'])->middleware(['modulo:CSG,C', 'permiso:csg.point.manage']);
    Route::put('/contratos/{id}', [PuntoController::class, 'guardarContrato'])->middleware(['modulo:CSG,E', 'permiso:csg.point.manage'])->whereUuid('id');
    Route::post('/contratos/{id}/aprobar', [PuntoController::class, 'aprobarContrato'])->middleware(['modulo:CSG,A', 'permiso:csg.contract.approve'])->whereUuid('id');
    Route::post('/contratos/{id}/terminar', [PuntoController::class, 'terminarContrato'])->middleware(['modulo:CSG,E', 'permiso:csg.point.manage'])->whereUuid('id');
    Route::get('/contratos/{id}/productos', [PuntoController::class, 'productos'])->middleware('modulo:CSG')->whereUuid('id');
    Route::post('/productos', [PuntoController::class, 'guardarProducto'])->middleware(['modulo:CSG,C', 'permiso:csg.point.manage']);
    Route::put('/productos/{id}', [PuntoController::class, 'guardarProducto'])->middleware(['modulo:CSG,E', 'permiso:csg.point.manage'])->whereUuid('id');

    // CSG-05 Equipos prestados
    Route::get('/equipos', [PuntoController::class, 'equipos'])->middleware('modulo:CSG');
    Route::post('/equipos', [PuntoController::class, 'prestar'])->middleware(['modulo:CSG', 'permiso:csg.equipment.manage']);
    Route::post('/equipos/{id}/cerrar', [PuntoController::class, 'cerrarPrestamo'])->middleware(['modulo:CSG', 'permiso:csg.equipment.manage'])->whereUuid('id');

    // CSG-06 Nueva entrega
    Route::get('/entregas', [EntregaController::class, 'index'])->middleware('modulo:CSG');
    Route::get('/entregas/lotes', [EntregaController::class, 'lotes'])->middleware('modulo:CSG');
    Route::get('/entregas/{id}', [EntregaController::class, 'show'])->middleware('modulo:CSG')->whereUuid('id');
    Route::post('/entregas', [EntregaController::class, 'store'])->middleware(['modulo:CSG', 'permiso:csg.delivery.dispatch|csg.point.manage']);
    Route::post('/entregas/{id}/guia', [EntregaController::class, 'guia'])->middleware(['modulo:CSG', 'permiso:csg.delivery.dispatch'])->whereUuid('id');
    Route::post('/entregas/{id}/despachar', [EntregaController::class, 'despachar'])->middleware(['modulo:CSG', 'permiso:csg.delivery.dispatch'])->whereUuid('id');
    Route::post('/entregas/{id}/anular', [EntregaController::class, 'anular'])->middleware(['modulo:CSG', 'permiso:csg.delivery.dispatch|csg.point.manage'])->whereUuid('id');

    // CSG-07 Registro de consignaciones (solo inserción: se corrige con reverso)
    Route::get('/registro', [EntregaController::class, 'libro'])->middleware('modulo:CSG');
    Route::get('/registro/exportar', [EntregaController::class, 'exportar'])->middleware(['modulo:CSG', 'permiso:csg.register.export']);
    Route::post('/registro/{id}/reversar', [EntregaController::class, 'reversar'])->middleware(['modulo:CSG,E', 'permiso:csg.point.manage'])->whereUuid('id');

    // CSG-08 Plan de visitas
    Route::get('/visitas', [VisitaController::class, 'index'])->middleware('modulo:CSG');
    Route::get('/visitas/hoy', [VisitaController::class, 'hoy'])->middleware('modulo:CSG');
    Route::post('/visitas/planificar', [VisitaController::class, 'planificar'])->middleware(['modulo:CSG,C', 'permiso:csg.point.manage|csg.visit.view_all', 'throttle:10,1,csg-visitas-planificar-post']);
    Route::post('/visitas/{id}/reprogramar', [VisitaController::class, 'reprogramar'])->middleware(['modulo:CSG,E', 'permiso:csg.visit.perform|csg.visit.view_all'])->whereUuid('id');
    Route::post('/visitas/{id}/no-cumplida', [VisitaController::class, 'noCumplida'])->middleware(['modulo:CSG,E', 'permiso:csg.visit.perform|csg.visit.view_all'])->whereUuid('id');

    // CSG-09 a CSG-12 App del visitador
    Route::get('/visitas/{id}', [VisitaController::class, 'show'])->middleware('modulo:CSG')->whereUuid('id');
    Route::post('/visitas/{id}/llegada', [VisitaController::class, 'llegada'])->middleware(['modulo:CSG', 'permiso:csg.visit.perform'])->whereUuid('id');
    Route::put('/visitas/{id}/borrador', [VisitaController::class, 'borrador'])->middleware(['modulo:CSG', 'permiso:csg.visit.perform'])->whereUuid('id');
    Route::get('/visitas/{id}/fotos/{foto}', [VisitaController::class, 'verFoto'])->middleware('modulo:CSG')->whereUuid(['id', 'foto']);
    Route::post('/visitas/{id}/fotos', [VisitaController::class, 'foto'])->middleware(['modulo:CSG', 'permiso:csg.visit.perform'])->whereUuid('id');
    Route::post('/visitas/{id}/cerrar', [VisitaController::class, 'cerrar'])->middleware(['modulo:CSG', 'permiso:csg.visit.perform'])->whereUuid('id');
    Route::post('/visitas/{id}/reponer', [VisitaController::class, 'reponer'])->middleware(['modulo:CSG', 'permiso:csg.visit.perform', 'permiso:csg.delivery.dispatch'])->whereUuid('id');

    // CSG-13 Liquidaciones, CSG-14 Detalle
    Route::get('/liquidaciones', [LiquidacionController::class, 'index'])->middleware('modulo:CSG');
    Route::get('/liquidaciones/{id}', [LiquidacionController::class, 'show'])->middleware('modulo:CSG')->whereUuid('id');
    Route::post('/liquidaciones', [LiquidacionController::class, 'store'])->middleware(['modulo:CSG', 'permiso:csg.settlement.approve']);
    Route::post('/liquidaciones/{id}/aprobar', [LiquidacionController::class, 'aprobar'])->middleware(['modulo:CSG', 'permiso:csg.settlement.approve'])->whereUuid('id');
    Route::post('/liquidaciones/{id}/facturar', [LiquidacionController::class, 'facturar'])->middleware(['modulo:CSG', 'permiso:csg.settlement.invoice'])->whereUuid('id');
    Route::post('/liquidaciones/{id}/anular', [LiquidacionController::class, 'anular'])->middleware(['modulo:CSG', 'permiso:csg.settlement.approve|csg.settlement.invoice'])->whereUuid('id');
    Route::post('/feriados', [PuntoController::class, 'feriado'])->middleware(['modulo:CSG', 'permiso:csg.point.manage']);
    Route::delete('/feriados/{id}', [PuntoController::class, 'quitarFeriado'])->middleware(['modulo:CSG', 'permiso:csg.point.manage'])->whereUuid('id');

    // CSG-15 Incentivos
    Route::get('/incentivos', [PuntoController::class, 'incentivos'])->middleware('modulo:CSG');
    Route::post('/contratos/{id}/tramos', [PuntoController::class, 'tramo'])->middleware(['modulo:CSG', 'permiso:csg.contract.approve'])->whereUuid('id');
    Route::delete('/tramos/{id}', [PuntoController::class, 'quitarTramo'])->middleware(['modulo:CSG', 'permiso:csg.contract.approve'])->whereUuid('id');
    Route::post('/metas', [PuntoController::class, 'meta'])->middleware(['modulo:CSG', 'permiso:csg.contract.approve']);

    // CSG-16 Rentabilidad, CSG-17 Stock en puntos
    Route::get('/rentabilidad', [LiquidacionController::class, 'rentabilidad'])->middleware('modulo:CSG');
    Route::get('/stock', [LiquidacionController::class, 'stock'])->middleware('modulo:CSG');
});
