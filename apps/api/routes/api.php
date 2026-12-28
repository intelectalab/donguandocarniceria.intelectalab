<?php

use App\Modulos\Rsp\Http\Controllers\ConsolaRespaldoController;
use App\Modulos\Ayu\Http\Controllers\ConsolaManualController;
use App\Http\Controllers\Auth\AuthController;
use App\Http\Controllers\Auth\PasswordResetController;
use App\Http\Controllers\MeController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\PublicoController;
use App\Http\Controllers\TenantController;
use App\Modulos\Aud\Http\Controllers\AuditoriaController;
use App\Modulos\Cli\Http\Controllers\EnlaceController;
use App\Modulos\Int\Http\Controllers\AvisoArchivoController;
use App\Modulos\Int\Http\Controllers\WebhookController;
use App\Modulos\Onb\Http\Controllers\RegistroController;
use App\Modulos\Ops\Http\Controllers\AccesoConsolaController;
use App\Modulos\Ops\Http\Controllers\BandejaController;
use App\Modulos\Ops\Http\Controllers\ConsolaController;
use App\Modulos\Ops\Http\Controllers\EmpresaController;
use App\Modulos\Ops\Http\Controllers\ErrorPlataformaController;
use App\Modulos\Ops\Http\Controllers\MetricaController;
use App\Modulos\Ops\Http\Controllers\OperacionController;
use App\Modulos\Ops\Http\Controllers\PlanController;
use App\Modulos\Ops\Http\Controllers\PlataformaController;
use App\Modulos\Sus\Http\Controllers\CobroController;
use App\Modulos\Sus\Http\Controllers\ComplementoController;
use App\Modulos\Sus\Http\Controllers\PasarelaController;
use Illuminate\Support\Facades\Route;

/*
| API v1. Toda ruta de empresa pasa por:
|   tenant      → resuelve la empresa (por el correo al ingresar, luego por el token) y fija app.tenant_id (RLS)
|   auth:sanctum → token de esa empresa
|   usuario     → fija app.user_id (bitácora) y corta usuarios inactivos
| Cada módulo agrega sus rutas en routes/modulos/<codigo>.php (se cargan solas, abajo; ver _ejemplo.php)
| y protege cada una con 'modulo:PED,C' o 'permiso:ped.discount.approve'.
*/

// Página pública de GestionCarnica (landing): sin empresa ni sesión. Solo el catálogo de planes y pedidos de demo,
// con límite por IP (los pedidos, además, con trampa contra robots y solo inserción en la base).
Route::prefix('v1/publico')->group(function () {
    Route::get('/planes', [PublicoController::class, 'planes'])->middleware('throttle:60,1,publico-planes-get');
    Route::post('/demo', [PublicoController::class, 'demo'])->middleware('throttle:5,1,publico-demo-post');
    // ONB-01: registro de una empresa desde la página (código al correo y alta en prueba al verificarlo).
    Route::post('/registro', [RegistroController::class, 'registrar'])->middleware('throttle:5,1,publico-registro-post');
    Route::post('/registro/verificar', [RegistroController::class, 'verificar'])->middleware('throttle:10,1,publico-registro-verificar-post');
    Route::get('/ruc/{ruc}', [RegistroController::class, 'consultarRuc'])->middleware('throttle:20,1,publico-ruc')->where('ruc', '[0-9]{11}');
    // CLI-07: el cliente abre su enlace de ubicación (de un solo uso) y marca su pin. La empresa sale del enlace.
    Route::get('/ubicacion/{token}', [EnlaceController::class, 'publico'])->middleware('throttle:30,1,publico-ubicacion-token-get')->where('token', '[A-Za-z0-9]{32}');
    Route::post('/ubicacion/{token}/buscar', [EnlaceController::class, 'buscar'])->middleware('throttle:15,1,publico-ubicacion-buscar-post')->where('token', '[A-Za-z0-9]{32}');
    Route::post('/ubicacion/{token}', [EnlaceController::class, 'completar'])->middleware('throttle:10,1,publico-ubicacion-token-post')->where('token', '[A-Za-z0-9]{32}');
    // SUS · aviso firmado de la pasarela de cobro (RN-SUS-20): sin firma válida no tiene efecto.
    Route::post('/pasarela/{gateway}', PasarelaController::class)->middleware('throttle:120,1,publico-pasarela-gateway-post')->where('gateway', '[a-z]{3,12}');
    // CMP · baja con un clic del correo de campaña (RN-CMP-22): la empresa sale del enlace. El POST también lo usa el botón
    // «Cancelar suscripción» del programa de correo (List-Unsubscribe-Post).
    Route::get('/correo/baja/{token}', [\App\Modulos\Cmp\Http\Controllers\CorreoController::class, 'baja'])->middleware('throttle:30,1,publico-correo-baja-get')->where('token', '[A-Za-z0-9]{40}');
    Route::post('/correo/baja/{token}', [\App\Modulos\Cmp\Http\Controllers\CorreoController::class, 'darDeBaja'])->middleware('throttle:20,1,publico-correo-baja-post')->where('token', '[A-Za-z0-9]{40}');
    // CMP · imágenes de los correos de campaña (RN-CMP-25): las pide el programa de correo del cliente, sin sesión.
    Route::get('/correo/imagen/{token}', [\App\Modulos\Cmp\Http\Controllers\PlantillaCorreoController::class, 'imagen'])->middleware('throttle:600,1,publico-correo-imagen')->where('token', '[A-Za-z0-9]{40}');
    // ETQ-08: página pública del QR de un lote (sin sesión, RN-ETQ-09).
    Route::get('/lotes/{token}', [\App\Modulos\Etq\Http\Controllers\PublicoController::class, 'show'])->middleware('throttle:60,1,publico-lotes-token-get')->where('token', '[A-Za-z0-9]{8,64}');
    // Términos del servicio y política de privacidad: la versión publicada (sin sesión).
    Route::get('/legal/{pagina}', [\App\Modulos\Ops\Http\Controllers\DocumentoLegalController::class, 'publico'])->middleware('throttle:120,1,publico-legal')->where('pagina', 'terminos|privacidad');
    // Datos del negocio (RUC, dirección, WhatsApp…): los pide el servidor de la web en cada página, por eso el límite es alto.
    Route::get('/negocio', [\App\Modulos\Ops\Http\Controllers\DatosNegocioController::class, 'publico'])->middleware('throttle:1200,1,publico-negocio');
    // Libro de Reclamaciones virtual: la hoja se registra sin sesión, con límite por IP y trampa contra robots.
    Route::post('/reclamaciones', [\App\Modulos\Ops\Http\Controllers\ReclamacionController::class, 'registrar'])->middleware('throttle:5,10,publico-reclamaciones-post');
    // Blog de la página y boletín (sin sesión): solo lo publicado; la suscripción con límite por IP y trampa contra robots.
    Route::get('/blog',[\App\Modulos\Ops\Http\Controllers\BlogController::class, 'publicados'])->middleware('throttle:120,1,blog-leer');
    Route::get('/blog/articulos/{slug}', [\App\Modulos\Ops\Http\Controllers\BlogController::class, 'articulo'])->middleware('throttle:120,1,blog-leer')->where('slug', '[a-z0-9-]{1,120}');
    Route::get('/blog/imagenes/{nombre}', [\App\Modulos\Ops\Http\Controllers\BlogController::class, 'verImagen'])->middleware('throttle:600,1,blog-imagenes')->where('nombre', '[0-9a-f-]{36}\.(webp|jpg|png)');
    Route::post('/boletin', [\App\Modulos\Ops\Http\Controllers\BlogController::class, 'suscribir'])->middleware('throttle:5,10,boletin');
    Route::post('/boletin/baja', [\App\Modulos\Ops\Http\Controllers\BlogController::class, 'baja'])->middleware('throttle:20,10,boletin-baja');
    // DEL-08: enlace público de seguimiento del reparto (sin sesión, RN-DEL-08).
    Route::get('/seguimiento/{token}', [\App\Modulos\Del\Http\Controllers\SeguimientoController::class, 'publico'])->middleware('throttle:60,1,del-seguimiento-publico')->where('token', '[A-Za-z0-9]{16,64}');
});

// API · la API pública v1 para los sistemas de los clientes (/api/publica/v1), con su clave de API y sin sesión.
require __DIR__.'/publica.php';

// INT-04 · webhooks de entrada de los proveedores: públicos, sin sesión. La empresa sale del token de la URL y sin firma
// válida no se procesan (RN-INT-04). Responden 200 a todo evento firmado, también a uno repetido (RN-INT-05).
Route::post('/hooks/{token}', [WebhookController::class, 'recibir'])->middleware('throttle:120,1,hooks-recibir-post')->where('token', '[A-Za-z0-9]{16,80}');
Route::get('/hooks/{token}', [WebhookController::class, 'verificar'])->middleware('throttle:20,1,hooks-verificar')->where('token', '[A-Za-z0-9]{16,80}');
// TEL · avisos de Twilio (formulario firmado con X-Twilio-Signature); responden TwiML.
Route::post('/hooks/{token}/twilio/{evento}', [WebhookController::class, 'twilio'])->middleware('throttle:240,1,hooks-twilio')
    ->where('token', '[A-Za-z0-9]{16,80}')->where('evento', 'voz|contesto|estado|saliente|aviso|grabacion');

// CRM-19 · envíos de los formularios y popups de la web: públicos, sin sesión. La empresa sale del token de la URL.
// 20 envíos cada 10 minutos por IP (su propia cuenta); el límite por formulario lo lleva el servicio.
Route::post('/formularios/{token}', [\App\Modulos\Crm\Http\Controllers\FormularioController::class, 'recibir'])
    ->middleware('throttle:20,10,crm-formularios-ip')->where('token', '[A-Za-z0-9]{32,40}');

// AUD-05 · descarga de una exportación con su enlace firmado (vence a las 24 horas, RN-AUD-05): sin sesión; la firma
// lleva la exportación, la empresa, quién la pidió y el vencimiento.
Route::get('/v1/exportaciones/{id}', [AuditoriaController::class, 'descargarExportacion'])->name('aud.exportacion')
    ->middleware(['signed:relative', 'throttle:30,1,aud-exportaciones-descargar-get'])->whereUuid('id');

// INT-11 · descarga de un archivo adjunto con su enlace firmado y temporal (RN-INT-17): sin sesión; la firma lleva el
// archivo, la empresa y el vencimiento. Se firma la ruta relativa para que valga detrás del proxy.
Route::get('/v1/archivos/{id}', [AvisoArchivoController::class, 'descargar'])->name('int.archivo')
    ->middleware(['signed:relative', 'throttle:60,1,int-archivos-descargar-get'])->whereUuid('id');
// TEL · audio de una grabación guardada en Twilio, con su enlace firmado y temporal (la escucha ya quedó en la bitácora).
Route::get('/v1/tel/audio/{id}', [\App\Modulos\Tel\Http\Controllers\GrabacionController::class, 'audio'])->name('tel.audio')
    ->middleware(['signed:relative', 'throttle:30,1,tel-audio'])->whereUuid('id');

// Errores del navegador (Next.js): rate-limit estricto, sin datos de otra empresa, registrados en Consola → Errores.
Route::post('/v1/errores-web', [ErrorPlataformaController::class, 'reportarWeb'])
    ->middleware('throttle:20,1,errores-web-post');

// OPS · Consola de Intelectalab: sin empresa (no pasa por «tenant» ni por Sanctum). Usuarios de plataforma con
// su propio ingreso, segundo factor (al activar la cuenta; luego se puede desactivar por persona) y sesión «gcc_…» (middleware «consola»). Ver docs/cambios.
Route::prefix('v1/consola')->group(function () {
    Route::post('/ingreso', [ConsolaController::class, 'ingresar'])->middleware('throttle:10,1,consola-ingreso-post');
    Route::post('/activar/preparar', [ConsolaController::class, 'prepararActivacion'])->middleware('throttle:10,1,consola-activar-preparar-post');
    Route::post('/activar', [ConsolaController::class, 'activar'])->middleware('throttle:10,1,consola-activar-post');

    Route::middleware(['consola', 'throttle:120,1'])->group(function () {
        Route::get('/yo', [ConsolaController::class, 'yo']);
        Route::post('/salir', [ConsolaController::class, 'salir']);
        Route::get('/inicio', [ConsolaController::class, 'inicio']);
        Route::get('/pendientes', [ConsolaController::class, 'pendientes']);
        // OPS-12 Usuarios de plataforma (solo PLATFORM_ADMIN cambia; lo valida el servicio, RN-OPS-10)
        Route::get('/usuarios', [ConsolaController::class, 'usuarios']);
        Route::post('/usuarios', [ConsolaController::class, 'crearUsuario'])->middleware('throttle:20,1,consola-usuarios-post');
        Route::put('/usuarios/{id}', [ConsolaController::class, 'editarUsuario'])->whereUuid('id');
        Route::post('/usuarios/{id}/estado', [ConsolaController::class, 'estadoUsuario'])->whereUuid('id');
        Route::post('/usuarios/{id}/reiniciar-2fa', [ConsolaController::class, 'reiniciarSegundoFactor'])->whereUuid('id');
        Route::post('/usuarios/{id}/desactivar-2fa', [ConsolaController::class, 'desactivarSegundoFactor'])->whereUuid('id');
        Route::post('/mi-segundo-factor/preparar', [ConsolaController::class, 'prepararMiSegundoFactor'])->middleware('throttle:10,1,consola-mi-2fa-preparar-post');
        Route::post('/mi-segundo-factor/activar', [ConsolaController::class, 'activarMiSegundoFactor'])->middleware('throttle:10,1,consola-mi-2fa-activar-post');
        Route::post('/mi-segundo-factor/desactivar', [ConsolaController::class, 'desactivarMiSegundoFactor'])->middleware('throttle:10,1,consola-mi-2fa-desactivar-post');
        Route::post('/usuarios/{id}/reenviar', [ConsolaController::class, 'reenviarInvitacion'])->middleware('throttle:10,1,consola-usuarios-reenviar-post')->whereUuid('id');
        // OPS-02 Empresas, OPS-03 Ficha y alta de empresa (solo PLATFORM_ADMIN da de alta; lo valida el servicio)
        Route::get('/empresas', [EmpresaController::class, 'index']);
        Route::post('/empresas/salud', [EmpresaController::class, 'recalcularSalud'])->middleware('throttle:5,1,consola-empresas-salud-post');
        Route::get('/empresas/opciones', [EmpresaController::class, 'opciones']);
        Route::get('/empresas/{id}', [EmpresaController::class, 'show'])->whereUuid('id');
        Route::post('/empresas', [EmpresaController::class, 'store'])->middleware('throttle:10,1,consola-empresas-post');
        // OPS-03 «Editar datos» de la empresa y, de su administrador, «Corregir datos», deshabilitar/habilitar y «Reenviar acceso»
        Route::put('/empresas/{id}', [EmpresaController::class, 'editar'])->middleware('throttle:30,1,consola-empresas-put')->whereUuid('id');
        Route::put('/empresas/{id}/administradores/{usuario}', [EmpresaController::class, 'corregirAdministrador'])->middleware('throttle:30,1,consola-empresas-admin-put')->whereUuid(['id', 'usuario']);
        Route::post('/empresas/{id}/administradores/{usuario}/acceso', [EmpresaController::class, 'accesoAdministrador'])->middleware('throttle:20,1,consola-empresas-admin-acceso')->whereUuid(['id', 'usuario']);
        Route::post('/empresas/{id}/administradores/{usuario}/reenviar', [EmpresaController::class, 'reenviarAcceso'])->middleware('throttle:10,1,consola-empresas-admin-reenviar')->whereUuid(['id', 'usuario']);
        // SUS-09 Catálogo de planes, SUS-11 Suscripciones y OPS-04 Suspender o reactivar (roles: lo valida el servicio)
        Route::get('/planes', [PlanController::class, 'catalogo']);
        Route::post('/planes/borradores', [PlanController::class, 'nuevoBorrador']);
        Route::put('/planes/borradores/{id}', [PlanController::class, 'editarBorrador'])->whereUuid('id');
        Route::delete('/planes/borradores/{id}', [PlanController::class, 'borrarBorrador'])->whereUuid('id');
        Route::post('/planes/borradores/{id}/publicar', [PlanController::class, 'publicar'])->whereUuid('id');
        Route::post('/planes/{codigo}/retirar', [PlanController::class, 'retirar'])->where('codigo', '[A-Z][A-Z0-9_]{1,19}');
        Route::get('/suscripciones', [PlanController::class, 'suscripciones']);
        Route::post('/suscripciones', [PlanController::class, 'crearSuscripcion'])->middleware('throttle:20,1,consola-suscripcion-nueva');
        Route::get('/suscripciones/cambios-estado', [PlanController::class, 'cambiosEstado']);
        Route::get('/suscripciones/{id}', [PlanController::class, 'suscripcion'])->whereUuid('id');
        Route::post('/suscripciones/{id}/estado', [PlanController::class, 'estado'])->whereUuid('id');
        Route::post('/suscripciones/{id}/extender', [PlanController::class, 'extender'])->whereUuid('id');
        Route::post('/suscripciones/{id}/descuento', [PlanController::class, 'descuento'])->whereUuid('id');
        // OPS-13 Bitácora, OPS-16 Parámetros de plataforma y catálogos globales (RN-MAE-11)
        Route::get('/bitacora', [PlataformaController::class, 'bitacora']);
        Route::get('/parametros', [PlataformaController::class, 'parametros']);
        Route::get('/negocio', [\App\Modulos\Ops\Http\Controllers\DatosNegocioController::class, 'ver']);
        Route::put('/negocio', [\App\Modulos\Ops\Http\Controllers\DatosNegocioController::class, 'guardar'])->middleware('throttle:20,1,consola-negocio');
        Route::put('/parametros/{key}', [PlataformaController::class, 'cambiarParametro'])->where('key', '[a-z0-9_]{3,60}');
        Route::post('/catalogos/revisar', [PlataformaController::class, 'revisarCatalogo'])->middleware('throttle:20,1,consola-catalogos-revisar-post');
        Route::post('/catalogos/importar', [PlataformaController::class, 'importarCatalogo'])->middleware('throttle:10,1,consola-catalogos-importar-post');
        // ONB-16 Registros y altas, y pedidos de demo de la página
        Route::get('/registros', [RegistroController::class, 'lista']);
        Route::get('/registros/altas', [RegistroController::class, 'altas']);
        Route::post('/registros/altas/{tenant}/recordar', [RegistroController::class, 'recordar'])->middleware('throttle:20,1,consola-onb-recordar')->whereUuid('tenant');
        Route::post('/registros/{id}/rechazar', [RegistroController::class, 'rechazar'])->whereUuid('id');
        Route::get('/demos', [RegistroController::class, 'demos']);
        Route::post('/demos/{id}/atender', [RegistroController::class, 'atenderDemo'])->whereUuid('id');
        // OPS-09 Bandeja de tickets de todas las empresas (responder y asignar: rol de soporte; lo valida el servicio)
        Route::get('/tickets', [BandejaController::class, 'index']);
        Route::get('/tickets/{id}', [BandejaController::class, 'show'])->whereUuid('id');
        Route::get('/tickets/{id}/adjuntos/{archivo}', [BandejaController::class, 'adjunto'])->middleware('throttle:60,1,consola-ticket-adjunto')->whereUuid(['id', 'archivo']);
        Route::post('/tickets/{id}/responder', [BandejaController::class, 'responder'])->whereUuid('id');
        Route::post('/tickets/{id}/asignar', [BandejaController::class, 'asignar'])->whereUuid('id');
        // OPS-05 y OPS-06 Accesos de soporte: pedir (según el rol y el nivel), cancelar, terminar y entrar (solo la persona del acceso)
        Route::get('/accesos', [AccesoConsolaController::class, 'index']);
        Route::get('/accesos/opciones', [AccesoConsolaController::class, 'opciones']);
        Route::get('/accesos/bitacora', [AccesoConsolaController::class, 'bitacora']);
        Route::get('/accesos/{id}', [AccesoConsolaController::class, 'show'])->whereUuid('id');
        Route::post('/accesos', [AccesoConsolaController::class, 'store'])->middleware('throttle:20,1,consola-accesos-post');
        Route::post('/accesos/{id}/cancelar', [AccesoConsolaController::class, 'cancelar'])->whereUuid('id');
        Route::post('/accesos/{id}/terminar', [AccesoConsolaController::class, 'terminar'])->whereUuid('id');
        Route::post('/accesos/{id}/entrar', [AccesoConsolaController::class, 'entrar'])->middleware('throttle:10,1,consola-accesos-entrar-post')->whereUuid('id');
        // OPS-07 Salud, OPS-08 Incidentes y OPS-11 Anuncios (registrar y gestionar: ingeniería y administración; lo valida el servicio)
        Route::get('/salud', [OperacionController::class, 'salud']);
        Route::get('/salud/{codigo}', [OperacionController::class, 'componente'])->where('codigo', '[A-Z]{2,20}');
        Route::post('/salud/{codigo}/lecturas', [OperacionController::class, 'registrarLectura'])->where('codigo', '[A-Z]{2,20}');
        Route::get('/incidentes', [OperacionController::class, 'incidentes']);
        Route::get('/incidentes/para-vincular', [OperacionController::class, 'incidentesParaVincular']);
        Route::get('/incidentes/{id}', [OperacionController::class, 'incidente'])->whereUuid('id');
        Route::post('/incidentes', [OperacionController::class, 'crearIncidente']);
        Route::put('/incidentes/{id}', [OperacionController::class, 'editarIncidente'])->whereUuid('id');
        Route::post('/incidentes/{id}/actualizaciones', [OperacionController::class, 'actualizarIncidente'])->whereUuid('id');
        Route::post('/incidentes/{id}/resolver', [OperacionController::class, 'resolverIncidente'])->whereUuid('id');
        Route::post('/incidentes/{id}/avisar', [OperacionController::class, 'avisarIncidente'])->middleware('throttle:10,1,consola-incidente-avisar')->whereUuid('id');
        Route::put('/incidentes/{id}/postmortem', [OperacionController::class, 'postmortem'])->whereUuid('id');
        Route::post('/tickets/{ticket}/incidente', [OperacionController::class, 'vincularTicket'])->whereUuid('ticket');
        // Errores de la plataforma (web y API): listado, detalle con stack trace y resolución
        Route::get('/errores', [ErrorPlataformaController::class, 'index']);
        Route::get('/errores/{id}', [ErrorPlataformaController::class, 'show'])->whereUuid('id');
        Route::post('/errores/{id}/estado', [ErrorPlataformaController::class, 'estado'])->whereUuid('id');
        // Términos del servicio y política de privacidad (versiones, publicar y revisión del abogado: PLATFORM_ADMIN; lo valida el servicio)
        Route::get('/legales/{tipo}', [\App\Modulos\Ops\Http\Controllers\DocumentoLegalController::class, 'index'])->where('tipo', 'terminos|privacidad');
        Route::get('/legales/{tipo}/aceptaciones', [\App\Modulos\Ops\Http\Controllers\DocumentoLegalController::class, 'aceptaciones'])->where('tipo', 'terminos|privacidad');
        Route::post('/legales/{tipo}/versiones', [\App\Modulos\Ops\Http\Controllers\DocumentoLegalController::class, 'nuevaVersion'])->where('tipo', 'terminos|privacidad');
        Route::get('/legales/versiones/{id}', [\App\Modulos\Ops\Http\Controllers\DocumentoLegalController::class, 'show'])->whereUuid('id');
        Route::put('/legales/versiones/{id}', [\App\Modulos\Ops\Http\Controllers\DocumentoLegalController::class, 'update'])->whereUuid('id');
        Route::post('/legales/versiones/{id}/publicar', [\App\Modulos\Ops\Http\Controllers\DocumentoLegalController::class, 'publicar'])->whereUuid('id');
        Route::post('/legales/versiones/{id}/revisado', [\App\Modulos\Ops\Http\Controllers\DocumentoLegalController::class, 'revisado'])->whereUuid('id');
        Route::delete('/legales/versiones/{id}', [\App\Modulos\Ops\Http\Controllers\DocumentoLegalController::class, 'destroy'])->whereUuid('id');
        // Blog de la página (escribir y publicar: PLATFORM_ADMIN; lo valida el servicio)
        // Libro de Reclamaciones: ver las hojas y responderlas (soporte y administración; lo valida el servicio)
        Route::get('/reclamaciones', [\App\Modulos\Ops\Http\Controllers\ReclamacionController::class, 'index']);
        Route::post('/reclamaciones/{id}/responder', [\App\Modulos\Ops\Http\Controllers\ReclamacionController::class, 'responder'])->middleware('throttle:20,1,consola-reclamaciones-responder')->whereUuid('id');
        Route::get('/blog', [\App\Modulos\Ops\Http\Controllers\BlogController::class, 'index']);
        Route::get('/blog/suscriptores', [\App\Modulos\Ops\Http\Controllers\BlogController::class, 'suscriptores']);
        Route::post('/blog/imagenes', [\App\Modulos\Ops\Http\Controllers\BlogController::class, 'imagen'])->middleware('throttle:30,1,consola-blog-imagen');
        Route::get('/blog/{id}', [\App\Modulos\Ops\Http\Controllers\BlogController::class, 'show'])->whereUuid('id');
        Route::post('/blog', [\App\Modulos\Ops\Http\Controllers\BlogController::class, 'store']);
        Route::put('/blog/{id}', [\App\Modulos\Ops\Http\Controllers\BlogController::class, 'update'])->whereUuid('id');
        Route::post('/blog/{id}/publicar', [\App\Modulos\Ops\Http\Controllers\BlogController::class, 'publicar'])->whereUuid('id');
        Route::post('/blog/{id}/despublicar', [\App\Modulos\Ops\Http\Controllers\BlogController::class, 'despublicar'])->whereUuid('id');
        Route::delete('/blog/{id}', [\App\Modulos\Ops\Http\Controllers\BlogController::class, 'destroy'])->whereUuid('id');
        Route::get('/anuncios', [OperacionController::class, 'anuncios']);
        Route::post('/anuncios', [OperacionController::class, 'guardarAnuncio']);
        Route::put('/anuncios/{id}', [OperacionController::class, 'guardarAnuncio'])->whereUuid('id');
        Route::post('/anuncios/{id}/publicar', [OperacionController::class, 'publicarAnuncio'])->whereUuid('id');
        Route::post('/anuncios/{id}/cancelar', [OperacionController::class, 'cancelarAnuncio'])->whereUuid('id');
        // SUS-12 Facturación, SUS-13 Cobros y SUS-14 Mora (cambiar: cobranza y administración; lo valida el servicio)
        Route::get('/facturacion', [CobroController::class, 'facturacion']);
        Route::get('/facturacion/{id}', [CobroController::class, 'comprobante'])->whereUuid('id');
        Route::post('/facturacion/corridas', [CobroController::class, 'corrida'])->middleware('throttle:10,1,consola-facturacion-corridas-post');
        Route::get('/facturacion/vista-previa', [CobroController::class, 'vistaPrevia']);
        Route::post('/facturacion/{id}/emitir', [CobroController::class, 'emitir'])->whereUuid('id');
        Route::delete('/facturacion/{id}', [CobroController::class, 'borrar'])->whereUuid('id');
        Route::post('/facturacion/{id}/nota-credito', [CobroController::class, 'notaCredito'])->whereUuid('id');
        Route::post('/facturacion/{id}/cobrar', [CobroController::class, 'cobrar'])->middleware('throttle:20,1,consola-facturacion-cobrar-post')->whereUuid('id');
        Route::get('/cobros', [CobroController::class, 'cobros']);
        Route::post('/cobros/conciliar', [CobroController::class, 'conciliar']);
        Route::get('/cobros/eventos', [CobroController::class, 'eventos']);
        Route::get('/cobros/abonos', [CobroController::class, 'abonos']);
        Route::get('/cobros/{id}', [CobroController::class, 'cobro'])->whereUuid('id');
        Route::post('/cobros/{id}/reenviar-aviso', [CobroController::class, 'reenviarAviso'])->whereUuid('id')->middleware('throttle:20,1,consola-cobro-reenviar');
        Route::get('/mora', [CobroController::class, 'mora']);
        // OPS-10 Métricas del negocio (congelar un mes: administración y cobranza; lo valida el servicio)
        Route::get('/metricas', [MetricaController::class, 'index']);
        Route::post('/metricas/congelar', [MetricaController::class, 'congelar'])->middleware('throttle:10,1,consola-metricas-congelar-post');
        // SUS-10 Complementos (cambiar: administración y cobranza; lo valida el servicio)
        Route::get('/complementos', [ComplementoController::class, 'index']);
        Route::post('/complementos', [ComplementoController::class, 'guardar']);
        Route::put('/complementos/{code}', [ComplementoController::class, 'guardar'])->where('code', '[A-Z0-9_]{2,20}');
        Route::post('/complementos/{code}/publicar', [ComplementoController::class, 'publicar'])->where('code', '[A-Z0-9_]{2,20}');
        Route::post('/complementos/{code}/retirar', [ComplementoController::class, 'retirar'])->where('code', '[A-Z0-9_]{2,20}');
        Route::post('/mora/proceso', [CobroController::class, 'procesar'])->middleware('throttle:5,1,consola-mora-proceso-post');
        Route::post('/mora/{sub}/recordatorio', [CobroController::class, 'recordatorio'])->middleware('throttle:20,1,consola-mora-recordatorio-post')->whereUuid('sub');
        Route::post('/mora/{sub}/prorroga', [CobroController::class, 'prorroga'])->whereUuid('sub');
        Route::post('/mora/{sub}/cobrar', [CobroController::class, 'cobrarAhora'])->middleware('throttle:20,1,consola-mora-cobrar-post')->whereUuid('sub');
        // RSP-03 Respaldos de la plataforma y RSP-04 Mantenimiento (hacer y probar: ingeniería y administración; descargar: solo
        // administración con el código de su app; lo valida el servicio)
        Route::get('/respaldos', [ConsolaRespaldoController::class, 'tablero']);
        Route::get('/respaldos/lista', [ConsolaRespaldoController::class, 'lista']);
        Route::get('/respaldos/{id}', [ConsolaRespaldoController::class, 'ver'])->whereUuid('id');
        Route::post('/respaldos', [ConsolaRespaldoController::class, 'pedir'])->middleware('throttle:6,60,consola-respaldo-pedir');
        Route::post('/respaldos/{id}/probar', [ConsolaRespaldoController::class, 'probar'])->middleware('throttle:6,60,consola-respaldo-probar')->whereUuid('id');
        Route::post('/respaldos/{id}/enlace', [ConsolaRespaldoController::class, 'enlace'])->middleware('throttle:10,10,consola-respaldo-enlace')->whereUuid('id');
        Route::get('/mantenimiento', [ConsolaRespaldoController::class, 'mantenimiento']);
        Route::get('/mantenimiento/fallidos', [ConsolaRespaldoController::class, 'fallidos']);
        Route::get('/mantenimiento/fallidos/{uuid}', [ConsolaRespaldoController::class, 'fallido'])->whereUuid('uuid');
        Route::post('/mantenimiento/cache', [ConsolaRespaldoController::class, 'limpiarCache'])->middleware('throttle:6,10,consola-mant-cache');
        Route::post('/mantenimiento/reintentar', [ConsolaRespaldoController::class, 'reintentar'])->middleware('throttle:20,1,consola-mant-reintentar');
        Route::post('/mantenimiento/fallidos/{uuid}/descartar', [ConsolaRespaldoController::class, 'descartar'])->middleware('throttle:30,1,consola-mant-descartar')->whereUuid('uuid');
        // AYU-04 · Contenido del manual: lo ven todos los roles; editar pide help.manage (en el servicio).
        Route::get('/ayuda', [ConsolaManualController::class, 'lista']);
        Route::get('/ayuda/{clave}', [ConsolaManualController::class, 'ver'])->where('clave', '[A-Z0-9-]{3,10}');
        Route::put('/ayuda/{clave}', [ConsolaManualController::class, 'guardar'])->middleware('throttle:60,1,consola-ayuda-guardar')->where('clave', '[A-Z0-9-]{3,10}');
        Route::post('/ayuda/{clave}/quitar', [ConsolaManualController::class, 'quitar'])->middleware('throttle:30,1,consola-ayuda-quitar')->where('clave', '[A-Z0-9-]{3,10}');
        // AYU · Ayudante de la consola (Alt+K): solo consulta datos de control; lo ven todos los roles, como sus pantallas.
        Route::get('/asistente', [\App\Modulos\Ayu\Http\Controllers\ConsolaAsistenteController::class, 'inicio'])->middleware('throttle:30,1,consola-asistente-inicio');
        Route::post('/asistente/preguntar', [\App\Modulos\Ayu\Http\Controllers\ConsolaAsistenteController::class, 'preguntar'])->middleware('throttle:30,1,consola-asistente-preguntar');
    });
    // RSP-03 · descarga de un respaldo de la plataforma con su enlace firmado (minutos): sin sesión; la firma lleva el
    // respaldo, la parte y quién lo pidió (debe seguir siendo administración de plataforma).
    Route::get('/respaldos/{id}/descargar/{parte}', [ConsolaRespaldoController::class, 'descargar'])->name('consola.respaldo')
        ->middleware(['signed:relative', 'throttle:10,1,consola-respaldo-bajar'])->whereUuid('id')->where('parte', 'base|archivos');
});

Route::prefix('v1')->middleware('tenant')->group(function () {
    Route::get('/tenant', TenantController::class);
    Route::get('/tenant/logo', [TenantController::class, 'logo'])->middleware('throttle:60,1,empresa-tenant-logo-get');
    Route::post('/auth/login', [AuthController::class, 'login'])->middleware('throttle:10,1,empresa-auth-login-post');
    Route::post('/auth/pin/login', [AuthController::class, 'loginConPin'])->middleware('throttle:10,1,empresa-auth-pin-login-post');
    // SEG-02 y SEG-03: el paso del segundo factor, con el desafío que entregó el ingreso (sin sesión todavía).
    Route::post('/auth/mfa/verificar', [AuthController::class, 'verificarSegundoFactor'])->middleware('throttle:10,1,empresa-auth-mfa-verificar-post');
    Route::post('/auth/mfa/preparar', [AuthController::class, 'prepararSegundoFactor'])->middleware('throttle:10,1,empresa-auth-mfa-preparar-post');
    Route::post('/auth/mfa/activar', [AuthController::class, 'activarSegundoFactor'])->middleware('throttle:10,1,empresa-auth-mfa-activar-post');
    Route::post('/auth/forgot', [PasswordResetController::class, 'forgot'])->middleware('throttle:5,1,empresa-auth-forgot-post');
    Route::post('/auth/reset', [PasswordResetController::class, 'reset'])->middleware('throttle:10,1,empresa-auth-reset-post');
    Route::get('/auth/password-rule', [ProfileController::class, 'passwordRule']);

    // suscripcion: en solo lectura o cancelada, la empresa no registra nada (RN-SUS-07).
    // soporte: la sesión del soporte de GestionCarnica, dentro de su acceso aprobado (RN-OPS-04).
    Route::middleware(['auth:sanctum', 'usuario', 'soporte', 'suscripcion'])->group(function () {
        Route::post('/auth/logout', [AuthController::class, 'logout']);
        Route::post('/auth/pin', [AuthController::class, 'guardarPin'])->middleware('throttle:10,1,empresa-auth-pin-post');
        Route::post('/auth/pin/olvidar', [AuthController::class, 'olvidarPin'])->middleware('throttle:10,1,empresa-auth-pin-olvidar-post');
        Route::get('/me', MeController::class);
        Route::get('/me/inicio', [MeController::class, 'inicio']);
        Route::get('/me/direccion', [MeController::class, 'direccion']);
        Route::post('/me/password', [ProfileController::class, 'password'])->middleware('throttle:10,1,empresa-me-password-post');

        Route::get('/me/notifications/summary', [NotificationController::class, 'summary']);
        Route::get('/me/notifications', [NotificationController::class, 'index']);
        Route::post('/me/notifications/read-all', [NotificationController::class, 'readAll']);
        Route::post('/me/notifications/{id}/read', [NotificationController::class, 'read'])->whereUuid('id');

        foreach (glob(__DIR__.'/modulos/*.php') as $archivo) {
            if (! str_starts_with(basename($archivo), '_')) {   // _ejemplo.php no se carga
                require $archivo;
            }
        }
    });
});
