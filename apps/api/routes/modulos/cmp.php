<?php

use App\Modulos\Cmp\Http\Controllers\AudienciaController;
use App\Modulos\Cmp\Http\Controllers\AutomatizacionController;
use App\Modulos\Cmp\Http\Controllers\CampanaController;
use App\Modulos\Cmp\Http\Controllers\CorreoController;
use App\Modulos\Cmp\Http\Controllers\PlantillaCorreoController;
use App\Modulos\Cmp\Http\Controllers\FidelizacionController;
use Illuminate\Support\Facades\Route;

// CMP · Campañas y fidelización. Reglas en app/Modulos/Cmp/Services.
// Segmentos: cmp.segment.manage. Campañas: cmp.campaign.manage. Aprobar: cmp.campaign.approve (sobre el umbral,
// cmp.campaign.approve_over_threshold). Cupones: cmp.coupon.manage. Ajustar puntos: cmp.loyalty.adjust.
// Administración aprueba campañas y ajusta puntos sin tener el módulo: esas rutas piden solo el permiso.
Route::prefix('cmp')->middleware('portal.fuera')->group(function () {
    Route::get('/opciones', [AudienciaController::class, 'opciones'])->middleware('permiso:cmp.campaign.approve|cmp.loyalty.adjust|cmp.campaign.manage|cmp.segment.manage|cmp.coupon.manage|crm.consent.manage');
    Route::get('/clientes/buscar', [AudienciaController::class, 'buscarClientes'])->middleware('modulo:CMP');

    // CMP-01 segmentos, CMP-02 constructor
    Route::get('/segmentos', [AudienciaController::class, 'segmentos'])->middleware('modulo:CMP');
    Route::get('/segmentos/{id}', [AudienciaController::class, 'segmento'])->middleware('modulo:CMP')->whereUuid('id');
    Route::post('/segmentos/vista-previa', [AudienciaController::class, 'vistaPrevia'])->middleware('modulo:CMP');
    Route::post('/segmentos', [AudienciaController::class, 'guardarSegmento'])->middleware(['modulo:CMP,C', 'permiso:cmp.segment.manage']);
    Route::put('/segmentos/{id}', [AudienciaController::class, 'actualizarSegmento'])->middleware(['modulo:CMP,E', 'permiso:cmp.segment.manage'])->whereUuid('id');
    Route::post('/segmentos/{id}/actualizar', [AudienciaController::class, 'refrescar'])->middleware(['modulo:CMP', 'permiso:cmp.segment.manage|cmp.campaign.manage'])->whereUuid('id');

    // CMP-03 a CMP-06 campañas
    Route::get('/campanas', [CampanaController::class, 'index'])->middleware('permiso:cmp.campaign.approve|cmp.campaign.manage|cmp.segment.manage|cmp.coupon.manage');
    Route::get('/campanas/{id}', [CampanaController::class, 'show'])->middleware('permiso:cmp.campaign.approve|cmp.campaign.manage|cmp.segment.manage|cmp.coupon.manage')->whereUuid('id');
    Route::post('/campanas', [CampanaController::class, 'store'])->middleware(['modulo:CMP,C', 'permiso:cmp.campaign.manage']);
    Route::put('/campanas/{id}', [CampanaController::class, 'update'])->middleware(['modulo:CMP,E', 'permiso:cmp.campaign.manage'])->whereUuid('id');
    Route::post('/campanas/{id}/estimar', [CampanaController::class, 'estimar'])->middleware('permiso:cmp.campaign.manage|cmp.campaign.approve')->whereUuid('id');
    Route::post('/campanas/{id}/solicitar', [CampanaController::class, 'enviarAAprobacion'])->middleware(['modulo:CMP,E', 'permiso:cmp.campaign.manage'])->whereUuid('id');
    Route::post('/campanas/{id}/aprobar', [CampanaController::class, 'aprobar'])->middleware('permiso:cmp.campaign.approve')->whereUuid('id');
    Route::post('/campanas/{id}/cancelar', [CampanaController::class, 'cancelar'])->middleware('permiso:cmp.campaign.manage|cmp.campaign.approve')->whereUuid('id');
    Route::post('/campanas/{id}/enviar', [CampanaController::class, 'enviar'])->middleware(['modulo:CMP,E', 'permiso:cmp.campaign.manage'])->whereUuid('id');
    Route::post('/atribuir', [CampanaController::class, 'atribuir'])->middleware(['modulo:CMP,E', 'permiso:cmp.campaign.manage']);
    Route::get('/calendario', [CampanaController::class, 'calendario'])->middleware('modulo:CMP');      // CMP-13

    // CMP-07 cupones
    Route::get('/cupones', [FidelizacionController::class, 'cupones'])->middleware('modulo:CMP');
    Route::post('/cupones', [FidelizacionController::class, 'guardarCupon'])->middleware(['modulo:CMP,C', 'permiso:cmp.coupon.manage']);
    Route::put('/cupones/{id}', [FidelizacionController::class, 'actualizarCupon'])->middleware(['modulo:CMP,E', 'permiso:cmp.coupon.manage'])->whereUuid('id');
    Route::post('/cupones/probar', [FidelizacionController::class, 'probarCupon'])->middleware('modulo:CMP');

    // CMP-08 programa, CMP-09 puntos del cliente
    Route::get('/puntos', [FidelizacionController::class, 'programa'])->middleware('permiso:cmp.loyalty.adjust|cmp.campaign.manage|cmp.coupon.manage|cmp.segment.manage');
    Route::put('/puntos', [FidelizacionController::class, 'guardarPrograma'])->middleware(['modulo:CMP,E', 'permiso:cmp.coupon.manage']);
    Route::get('/puntos/clientes', [FidelizacionController::class, 'clientes'])->middleware('permiso:cmp.loyalty.adjust|cmp.campaign.manage|cmp.coupon.manage|cmp.segment.manage');
    Route::get('/puntos/clientes/{id}', [FidelizacionController::class, 'cliente'])->middleware('permiso:cmp.loyalty.adjust|cmp.campaign.manage|cmp.coupon.manage|cmp.segment.manage')->whereUuid('id');
    Route::post('/puntos/clientes/{id}/canje', [FidelizacionController::class, 'canjear'])->middleware(['modulo:CMP,E', 'permiso:cmp.coupon.manage|cmp.loyalty.adjust'])->whereUuid('id');
    Route::post('/puntos/clientes/{id}/ajuste', [FidelizacionController::class, 'ajustar'])->middleware('permiso:cmp.loyalty.adjust')->whereUuid('id');
    Route::post('/puntos/movimientos/{id}/reverso', [FidelizacionController::class, 'reversar'])->middleware('permiso:cmp.loyalty.adjust')->whereUuid('id');

    // CMP-10 referidos
    Route::get('/referidos', [FidelizacionController::class, 'referidos'])->middleware('modulo:CMP');
    Route::post('/referidos', [FidelizacionController::class, 'registrarReferido'])->middleware(['modulo:CMP,C', 'permiso:cmp.coupon.manage|cmp.campaign.manage']);
    Route::post('/referidos/{id}/rechazar', [FidelizacionController::class, 'rechazarReferido'])->middleware(['modulo:CMP,E', 'permiso:cmp.coupon.manage|cmp.campaign.manage'])->whereUuid('id');

    // CMP-11 consentimientos por marca (registro de CRM), CMP-12 recompra esperada
    Route::get('/consentimientos', [AudienciaController::class, 'consentimientos'])->middleware('modulo:CMP');
    Route::post('/consentimientos', [AudienciaController::class, 'registrarConsentimiento'])->middleware(['modulo:CMP', 'permiso:crm.consent.manage|cmp.campaign.manage']);
    Route::post('/mensajes/entrante', [AudienciaController::class, 'entrante'])->middleware(['modulo:CMP', 'permiso:crm.consent.manage|cmp.campaign.manage']);
    Route::get('/recompra', [AudienciaController::class, 'recompra'])->middleware('modulo:CMP');

    // CMP-14 plantillas de correo y CMP-15 constructor (RN-CMP-23 a 25)
    $plantillas = 'permiso:cmp.campaign.manage|cmp.campaign.approve';
    Route::get('/plantillas-correo', [PlantillaCorreoController::class, 'index'])->middleware($plantillas);
    Route::get('/plantillas-correo/opciones', [PlantillaCorreoController::class, 'opciones'])->middleware($plantillas);
    Route::get('/plantillas-correo/imagenes', [PlantillaCorreoController::class, 'imagenes'])->middleware($plantillas);
    Route::get('/plantillas-correo/{id}', [PlantillaCorreoController::class, 'show'])->middleware($plantillas)->whereUuid('id');
    Route::post('/plantillas-correo', [PlantillaCorreoController::class, 'store'])->middleware(['modulo:CMP,C', 'permiso:cmp.campaign.manage']);
    Route::put('/plantillas-correo/{id}', [PlantillaCorreoController::class, 'update'])->middleware(['modulo:CMP,E', 'permiso:cmp.campaign.manage'])->whereUuid('id');
    Route::post('/plantillas-correo/previa', [PlantillaCorreoController::class, 'previa'])->middleware(['permiso:cmp.campaign.manage', 'throttle:60,1,cmp-plantillas-previa']);
    Route::post('/plantillas-correo/imagenes', [PlantillaCorreoController::class, 'subirImagen'])->middleware(['modulo:CMP,C', 'permiso:cmp.campaign.manage', 'throttle:30,1,cmp-plantillas-imagen']);
    Route::post('/plantillas-correo/{id}/activar', [PlantillaCorreoController::class, 'activar'])->middleware(['modulo:CMP,E', 'permiso:cmp.campaign.manage'])->whereUuid('id');
    Route::post('/plantillas-correo/{id}/archivar', [PlantillaCorreoController::class, 'archivar'])->middleware(['modulo:CMP,E', 'permiso:cmp.campaign.manage'])->whereUuid('id');
    Route::post('/plantillas-correo/{id}/duplicar', [PlantillaCorreoController::class, 'duplicar'])->middleware(['modulo:CMP,C', 'permiso:cmp.campaign.manage'])->whereUuid('id');
    Route::post('/plantillas-correo/{id}/prueba', [PlantillaCorreoController::class, 'prueba'])->middleware(['permiso:cmp.campaign.manage', 'throttle:5,1,cmp-plantillas-prueba'])->whereUuid('id');

    // Automatizaciones (RN-CMP-25 a 29). Activar o reanudar un flujo, que manda solo, es de quien aprueba campañas.
    $flujos = 'permiso:cmp.campaign.manage|cmp.campaign.approve';
    Route::get('/automatizaciones', [AutomatizacionController::class, 'index'])->middleware($flujos);
    Route::get('/automatizaciones/opciones', [AutomatizacionController::class, 'opciones'])->middleware($flujos);
    Route::get('/automatizaciones/{id}', [AutomatizacionController::class, 'show'])->middleware($flujos)->whereUuid('id');
    Route::get('/automatizaciones/{id}/clientes', [AutomatizacionController::class, 'clientes'])->middleware($flujos)->whereUuid('id');
    Route::post('/automatizaciones', [AutomatizacionController::class, 'store'])->middleware(['modulo:CMP,C', 'permiso:cmp.campaign.manage']);
    Route::put('/automatizaciones/{id}', [AutomatizacionController::class, 'update'])->middleware(['modulo:CMP,E', 'permiso:cmp.campaign.manage'])->whereUuid('id');
    Route::post('/automatizaciones/{id}/activar', [AutomatizacionController::class, 'activar'])->middleware(['modulo:CMP,E', 'permiso:cmp.campaign.approve'])->whereUuid('id');
    Route::post('/automatizaciones/{id}/pausar', [AutomatizacionController::class, 'pausar'])->middleware(['modulo:CMP,E', 'permiso:cmp.campaign.manage|cmp.campaign.approve'])->whereUuid('id');
    Route::post('/automatizaciones/{id}/archivar', [AutomatizacionController::class, 'archivar'])->middleware(['modulo:CMP,E', 'permiso:cmp.campaign.manage'])->whereUuid('id');
    Route::post('/automatizaciones/{id}/duplicar', [AutomatizacionController::class, 'duplicar'])->middleware(['modulo:CMP,C', 'permiso:cmp.campaign.manage'])->whereUuid('id');

    // CMP-11 lista de supresión del correo (RN-CMP-21): rebotes, quejas y bajas por marca.
    Route::get('/supresiones', [CorreoController::class, 'supresiones'])->middleware('modulo:CMP');
    Route::post('/supresiones', [CorreoController::class, 'suprimir'])->middleware(['modulo:CMP', 'permiso:crm.consent.manage|cmp.campaign.manage']);
    Route::post('/supresiones/{id}/reactivar', [CorreoController::class, 'reactivar'])->middleware(['modulo:CMP', 'permiso:crm.consent.manage|cmp.campaign.manage'])->whereUuid('id');
});
