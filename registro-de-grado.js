document.addEventListener('DOMContentLoaded', function() {
// ============================================
// 1. MOSTRAR GRADO + SECCIÓN + TANDA EN LA BARRA
// ============================================
function mostrarGradoEnBarra() {
const gradoDisplay = document.getElementById('gradoActualDisplay');
if (!gradoDisplay) return;
let grado = window.__gradoActual || '';
let seccion = window.__seccionActual || '';
let tanda = window.__tandaActual || '';
// Fallback: URL
try {
const urlParams = new URLSearchParams(window.location.search);
if (!grado && urlParams.get('grado'))     grado = decodeURIComponent(urlParams.get('grado'));
if (!seccion && urlParams.get('seccion')) seccion = decodeURIComponent(urlParams.get('seccion'));
if (!tanda && urlParams.get('tanda'))     tanda = decodeURIComponent(urlParams.get('tanda'));
} catch (e) {}
// Fallback: localStorage
if (!grado)   grado   = localStorage.getItem('minerd_grado_actual') || '';
if (!seccion) seccion = localStorage.getItem('minerd_seccion_actual') || '';
if (!tanda)   tanda   = localStorage.getItem('minerd_tanda_actual') || '';
// Fallback: minerd_grado_completo
if ((!grado || !seccion || !tanda)) {
try {
const completo = JSON.parse(localStorage.getItem('minerd_grado_completo') || 'null');
if (completo) {
if (!grado && completo.grado) grado = completo.grado;
if (!seccion && completo.seccion) seccion = completo.seccion;
if (!tanda && completo.tanda) tanda = completo.tanda;
}
} catch (e) {}
}
// Fallback: sesión
if ((!grado || !seccion || !tanda) && typeof AuthSystem !== 'undefined') {
try {
const sesion = AuthSystem.obtenerSesion();
if (sesion) {
if (!grado) grado = sesion.grado || '';
if (!grado && sesion.cedula) {
grado = AuthSystem.obtenerGradoSeleccionado(sesion.cedula) || '';
}
if (!seccion) seccion = sesion.seccion || '';
if (!tanda) tanda = sesion.tanda || sesion.turno || '';
}
} catch (e) {}
}
// Construir texto final
let texto = '🎓 ';
if (grado) {
texto += grado;
if (seccion) texto += ' · Sec. ' + seccion;
if (tanda)   texto += ' · ' + tanda;
} else {
texto += 'Sin grado seleccionado';
}
gradoDisplay.textContent = texto;
console.log('📌 Barra superior:', texto);
}
mostrarGradoEnBarra();
// ============================================
// 2. CARGAR LOGO PERSONALIZADO
// ============================================
function cargarLogoPersonalizado() {
const logoImg = document.getElementById('logoPersonalizado');
try {
const guardado = localStorage.getItem('logoPersonalizado');
if (guardado) {
const data = JSON.parse(guardado);
if (data && data.logoBase64) {
logoImg.src = data.logoBase64;
logoImg.classList.add('visible');
if (data.config && data.config.colorFondo) {
const topBar = document.querySelector('.top-bar');
if (topBar) {
topBar.style.background = data.config.colorFondo;
}
}
return;
}
}
} catch (e) { /* Ignorar */ }
logoImg.classList.remove('visible');
}
cargarLogoPersonalizado();
document.addEventListener('logoPersonalizadoActualizado', function(e) {
const logoImg = document.getElementById('logoPersonalizado');
if (e.detail && e.detail.logoBase64) {
logoImg.src = e.detail.logoBase64;
logoImg.classList.add('visible');
if (e.detail.config && e.detail.config.colorFondo) {
const topBar = document.querySelector('.top-bar');
if (topBar) {
topBar.style.background = e.detail.config.colorFondo;
}
}
} else {
logoImg.classList.remove('visible');
}
});
// ============================================
// 3. TOAST
// ============================================
const toast = document.getElementById('toastMensaje');
function mostrarToast(texto) {
toast.textContent = texto || '📌 Función seleccionada';
toast.classList.add('visible');
clearTimeout(toast._timer);
toast._timer = setTimeout(() => {
toast.classList.remove('visible');
}, 2800);
}
// ============================================
// 4. FUNCIONES DE PESTAÑAS
// ============================================
const tabs = document.querySelectorAll('.tab-btn');
const panels = document.querySelectorAll('.tab-panel');
function activarTab(tabId) {
tabs.forEach(t => t.classList.remove('active'));
panels.forEach(p => p.classList.remove('activo'));
var tabActivo = document.querySelector('.tab-btn[data-tab="' + tabId + '"]');
if (tabActivo) tabActivo.classList.add('active');
var panelActivo = document.getElementById(tabId);
if (panelActivo) panelActivo.classList.add('activo');
document.querySelectorAll('.contenido-pagina').forEach(c => {
c.style.display = 'none';
c.classList.remove('activo');
});
document.querySelectorAll('.lista-funciones').forEach(l => l.style.display = 'block');
const contenedorIndice = document.getElementById('contenedorIndice3x3');
if (contenedorIndice) contenedorIndice.style.display = 'none';
ocultarBotonRetornar();
}
tabs.forEach(function(tab) {
tab.addEventListener('click', function(e) {
e.preventDefault();
var tabId = this.getAttribute('data-tab');
activarTab(tabId);
});
});
// ============================================
// 5. FUNCIONES DEL BOTÓN RETORNAR
// ============================================
const btnRetornar = document.getElementById('btnRetornar');
function mostrarBotonRetornar() {
if (btnRetornar) btnRetornar.classList.add('visible');
}
function ocultarBotonRetornar() {
if (btnRetornar) btnRetornar.classList.remove('visible');
}
function mostrarIndice3x3() {
document.querySelectorAll('.lista-funciones').forEach(l => l.style.display = 'none');
document.querySelectorAll('.contenido-pagina').forEach(c => {
c.style.display = 'none';
c.classList.remove('activo');
});
const contenedor = document.getElementById('contenedorIndice3x3');
if (contenedor) contenedor.style.display = 'block';
tabs.forEach(t => t.classList.remove('active'));
const tabInicio = document.querySelector('.tab-btn[data-tab="tab-inicio"]');
if (tabInicio) tabInicio.classList.add('active');
panels.forEach(p => p.classList.remove('activo'));
const panelInicio = document.getElementById('tab-inicio');
if (panelInicio) panelInicio.classList.add('activo');
mostrarBotonRetornar();
}
if (btnRetornar) {
btnRetornar.addEventListener('click', function() {
const contenidoActivo = document.querySelector('.contenido-pagina.activo');
if (contenidoActivo) {
document.querySelectorAll('.contenido-pagina').forEach(c => {
c.style.display = 'none';
c.classList.remove('activo');
});
mostrarIndice3x3();
mostrarToast('↩️ Retornando al Índice');
} else {
mostrarIndice3x3();
mostrarToast('📑 Índice 3×3');
}
});
}
// ============================================
// 6. MENÚ DE ENGRANAJE
// ============================================
var btnEngranaje = document.getElementById('btnEngranaje');
var menuDropdown = document.getElementById('menuDropdown');
if (btnEngranaje && menuDropdown) {
btnEngranaje.addEventListener('click', function(e) {
e.stopPropagation();
menuDropdown.classList.toggle('active');
});
document.addEventListener('click', function(e) {
if (!e.target.closest('.menu-engranaje')) {
menuDropdown.classList.remove('active');
}
});
document.querySelectorAll('.menu-item').forEach(function(item) {
item.addEventListener('click', function(e) {
e.stopPropagation();
var action = this.getAttribute('data-action');
menuDropdown.classList.remove('active');
switch(action) {
case 'inicio':
window.location.href = 'index.html';
break;
case 'cerrar-sesion':
if (confirm('¿Está seguro que desea cerrar sesión?')) {
if (typeof AuthSystem !== 'undefined') AuthSystem.cerrarSesion();
window.location.href = 'index.html';
}
break;
case 'ayuda':
abrirModalAyuda();
break;
case 'acerca':
mostrarToast('ℹ️ Registro de Grado - Nivel Primario v1.0 · MINERD RD');
break;
case 'configuracion':
mostrarToast('⚙️ Configuración - Función disponible próximamente');
break;
default:
mostrarToast('Función en desarrollo...');
}
});
});
}
// ============================================
// 7. FUNCIONES DE MENSAJES
// ============================================
function mostrarMensajeNoDisponible(funcionNombre) {
var div = document.createElement('div');
div.className = 'mensaje-no-disponible';
div.innerHTML = '<span class="icono-grande">🚧</span><h3>No está disponible</h3>' +
'<p>La función "<strong>' + funcionNombre + '</strong>" aún no está disponible.</p>' +
'<button class="cerrar-btn">✕ Cerrar</button>';
document.body.appendChild(div);
div.querySelector('.cerrar-btn').addEventListener('click', function() { div.remove(); });
div.addEventListener('click', function(e) { if (e.target === div) div.remove(); });
}
// ============================================
// 8. MOSTRAR CONTENIDO DE PÁGINAS
// ============================================
function mostrarContenido(targetId) {
document.querySelectorAll('.contenido-pagina').forEach(function(content) {
content.style.display = 'none';
content.classList.remove('activo');
});
var target = document.getElementById(targetId);
if (!target) {
console.warn('⚠️ No se encontró:', targetId);
return;
}
target.style.display = 'block';
target.classList.add('activo');
mostrarBotonRetornar();
}
// ============================================
// 9. MANEJADORES DE CLICK EN LISTA DE FUNCIONES
// ============================================
const RUTAS_PAGINAS = {
'Generación de Informes': 'contenido-boletin',
'Informe individual': 'contenido-boletin',
'Reporte automático': 'contenido-boletin',
'Exportar a PDF': 'contenido-boletin',
'Calendario escolar': 'contenido-calendario',
'Contraseña': 'contenido-cambio-password',
'Agenda de citas': 'contenido-agenda-citas',
'Formulario': 'contenido-formulario',
'Lista de estudiantes': 'contenido-lista-estudiantes',
'Búsqueda rápida': 'contenido-busqueda-rapida',
'Acta de rendimiento': 'contenido-acta',
'Datos del Centro Educativo': 'contenido-datos-centro',
'Datos del Maestro o Maestra': 'contenido-datos-maestro',
'Resumen de matrícula inicial al 15 de octubre': 'contenido-rmi-15oct',
'Datos del Estudiante': 'contenido-estudiante',
'Datos relativos al padre, madre, tutor o tutora': 'contenido-datos-pmt',
'Control de asistencia y puntualidad': 'contenido-asistencia',
'Resumen anual de asistencia': 'contenido-resumen-anual',
'Resumen de inscritos e inscritas de la sección': 'contenido-resumen-inscritos',
'Inscritos por sección': 'contenido-resumen-inscritos',
'Registro de evaluación': 'contenido-evaluacion',
'Cronómetro de períodos': 'contenido-cronometro',
'Alertas de cumpleaños': 'contenido-cumpleanos',
'Notificaciones activas': 'contenido-notificaciones',
'Estadísticas rápidas': 'contenido-estadisticas',
'Dashboard del docente': 'contenido-dashboard-docente',
'Top de estudiantes': 'contenido-top-estudiantes',
'Estudiantes en riesgo': 'contenido-riesgo',
'Foto del estudiante': 'contenido-foto-estudiante',
'Datos generales': 'contenido-datos-generales',
'Condición inicial': 'contenido-condicion-inicial',
'Preprimario': 'contenido-preprimario',
'Control de movimiento': 'contenido-control-movimiento',
'Datos de padres/tutores': 'contenido-datos-padres',
'Historial médico': 'contenido-historial-medico',
'Directorio de padres': 'contenido-directorio-padres',
'Mapa de procedencia': 'contenido-mapa-procedencia',
'NEAE': 'contenido-neae',
'Ajustes curriculares': 'contenido-ajustes-curriculares',
'Estadísticas de sobreedad': 'contenido-estadisticas-sobreedad',
'Vista responsiva': 'contenido-vista-responsiva',
'Modo offline': 'contenido-modo-offline',
'Logo personalizado': 'contenido-logo-personalizado',
'Selector de mes': 'contenido-selector-mes',
'Leyenda': 'contenido-leyenda-asistencia',
'Tabla mensual': 'contenido-tabla-mensual',
'Escanear asistencia': 'contenido-escanear-asistencia',
'Resumen del mes': 'contenido-resumen-mes',
'Alertas automáticas': 'contenido-alertas-automaticas',
'Cálculo automático': 'contenido-calculo-automatico',
'Trazo azul': 'contenido-trazo-azul',
'Notificaciones push': 'contenido-notificaciones-push',
'Fechas de recuperaciones': 'contenido-fechas-recuperaciones',
'Alertas de cierre': 'contenido-alertas-cierre',
// NUEVA RUTA SIGERD
'Formulario SIGERD': 'contenido-formulario-sigerd'
};
document.querySelectorAll('.lista-item').forEach(function(item) {
item.addEventListener('click', function(e) {
e.stopPropagation();
var funcionNombre = this.getAttribute('data-funcion') || this.textContent.trim();
var nombreLimpio = funcionNombre.replace(/^[^\w]+/, '').trim();
if (nombreLimpio === 'indice' || this.id === 'itemIndice3x3') {
mostrarIndice3x3();
mostrarToast('📑 Índice 3×3');
return;
}
if (nombreLimpio === 'Colores institucionales' || this.id === 'btnColoresInstitucionales') {
abrirModalColores();
return;
}
if (RUTAS_PAGINAS[nombreLimpio]) {
var destino = RUTAS_PAGINAS[nombreLimpio];
mostrarToast('📄 Abriendo: ' + nombreLimpio);
setTimeout(function() {
document.querySelectorAll('.lista-funciones').forEach(l => l.style.display = 'none');
const contenedor = document.getElementById('contenedorIndice3x3');
if (contenedor) contenedor.style.display = 'none';
mostrarContenido(destino);
}, 200);
return;
}
var encontrado = false;
for (var clave in RUTAS_PAGINAS) {
if (nombreLimpio.includes(clave) || clave.includes(nombreLimpio)) {
var destino2 = RUTAS_PAGINAS[clave];
mostrarToast('📄 Abriendo: ' + clave);
setTimeout(function() {
document.querySelectorAll('.lista-funciones').forEach(l => l.style.display = 'none');
const contenedor = document.getElementById('contenedorIndice3x3');
if (contenedor) contenedor.style.display = 'none';
mostrarContenido(destino2);
}, 200);
encontrado = true;
break;
}
}
if (encontrado) return;
mostrarMensajeNoDisponible(funcionNombre);
});
});
// ============================================
// 10. ITEM ÍNDICE
// ============================================
document.querySelector('.item-indice')?.addEventListener('click', function(e) {
e.stopPropagation();
mostrarIndice3x3();
mostrarToast('📑 Índice 3×3');
});
// ============================================
// 11. NAVEGACIÓN POR ÍNDICE CLÁSICO
// ============================================
document.querySelectorAll('.indice-item.clickable').forEach(function(item) {
item.addEventListener('click', function() {
var targetId = this.getAttribute('data-target');
if (targetId) {
document.querySelectorAll('.lista-funciones').forEach(l => l.style.display = 'none');
const contenedor = document.getElementById('contenedorIndice3x3');
if (contenedor) contenedor.style.display = 'none';
mostrarContenido(targetId);
}
});
});
// ============================================
// 12. MANEJADOR DE ÍTEMS DEL GRID 3×3
// ============================================
function manejarGridItem(e) {
var item = e.currentTarget;
var target = item.getAttribute('data-target');
var funcion = item.getAttribute('data-funcion') || 'Función';
if (!target) return;
if (target === 'tab-inicio') {
activarTab('tab-inicio');
const contenedor = document.getElementById('contenedorIndice3x3');
if (contenedor) contenedor.style.display = 'none';
document.querySelectorAll('.lista-funciones').forEach(l => l.style.display = 'block');
ocultarBotonRetornar();
mostrarToast('🏠 Volviendo al Inicio');
return;
}
if (target.startsWith('contenido-')) {
mostrarToast('📄 ' + funcion);
setTimeout(function() {
document.querySelectorAll('.lista-funciones').forEach(l => l.style.display = 'none');
const contenedor = document.getElementById('contenedorIndice3x3');
if (contenedor) contenedor.style.display = 'none';
mostrarContenido(target);
}, 200);
} else {
mostrarToast('📌 ' + funcion);
}
}
document.querySelectorAll('.grid-item[data-target]').forEach(function(item) {
item.addEventListener('click', manejarGridItem);
});
// ============================================
// 13. MODAL DE COLORES INSTITUCIONALES
// ============================================
const modalColores = document.getElementById('modalColores');
const btnCerrarColores = document.getElementById('btnCerrarColores');
const btnGuardarColores = document.getElementById('btnGuardarColores');
const btnRestablecerColores = document.getElementById('btnRestablecerColores');
const VALORES_DEFAULT = {
colorFondoPrincipal: '#e8ecf1',
colorFondoTarjetas: '#ffffff',
colorFondoSecciones: '#f5f6f8',
colorTextoPrincipal: '#1a2a4a',
colorTextoSecundario: '#718096',
colorTextoClaro: '#ffffff',
colorPrincipal: '#1a2a4a',
colorPrincipalClaro: '#2a4a7a',
colorBotones: '#1a2a4a',
colorHover: '#2a3a5a',
colorBorde: '#d0d8e0',
colorBordeDestacado: '#1a3a6b',
colorLinea: '#e8ecf1',
colorBarraFondo: '#1a2a4a',
colorBarraTexto: '#ffffff',
colorBarraBorde: '#1a3a6b',
colorTabsFondo: '#1a2a4a',
colorTabsTextoInactivo: '#a0b0c0',
colorTabsTextoActivo: '#ffffff',
colorTabsBordeActivo: '#4a8ab5'
};
function cargarColoresGuardados() {
try {
const guardado = localStorage.getItem('coloresInstitucionales');
if (guardado) {
const colores = JSON.parse(guardado);
Object.keys(VALORES_DEFAULT).forEach(key => {
if (colores[key] !== undefined) {
const input = document.getElementById(key);
if (input) input.value = colores[key];
}
});
actualizarPreview();
}
} catch(e) {}
}
function guardarColores() {
const colores = {};
Object.keys(VALORES_DEFAULT).forEach(key => {
const input = document.getElementById(key);
if (input) colores[key] = input.value;
});
localStorage.setItem('coloresInstitucionales', JSON.stringify(colores));
aplicarColores();
mostrarToast('✅ Colores institucionales guardados correctamente');
cerrarModalColores();
}
function aplicarColores() {
try {
const guardado = localStorage.getItem('coloresInstitucionales');
if (!guardado) return;
const colores = JSON.parse(guardado);
document.documentElement.style.setProperty('--color-fondo-principal', colores.colorFondoPrincipal || '#e8ecf1');
document.documentElement.style.setProperty('--color-fondo-tarjetas', colores.colorFondoTarjetas || '#ffffff');
document.documentElement.style.setProperty('--color-texto-principal', colores.colorTextoPrincipal || '#1a2a4a');
document.documentElement.style.setProperty('--color-principal', colores.colorPrincipal || '#1a2a4a');
document.documentElement.style.setProperty('--color-borde', colores.colorBorde || '#d0d8e0');
document.documentElement.style.setProperty('--color-barra-fondo', colores.colorBarraFondo || '#1a2a4a');
document.documentElement.style.setProperty('--color-barra-texto', colores.colorBarraTexto || '#ffffff');
document.documentElement.style.setProperty('--color-tabs-fondo', colores.colorTabsFondo || '#1a2a4a');
document.body.style.background = colores.colorFondoPrincipal || '#e8ecf1';
const topBar = document.querySelector('.top-bar');
if (topBar) {
topBar.style.background = colores.colorBarraFondo || '#1a2a4a';
topBar.style.borderBottomColor = colores.colorBarraBorde || '#1a3a6b';
}
const tabsContainer = document.querySelector('.tabs-container');
if (tabsContainer) {
tabsContainer.style.background = colores.colorTabsFondo || '#1a2a4a';
tabsContainer.style.borderBottomColor = colores.colorTabsBordeActivo || '#4a8ab5';
}
document.querySelectorAll('.tab-btn').forEach(tab => {
tab.style.color = colores.colorTabsTextoInactivo || '#a0b0c0';
if (tab.classList.contains('active')) {
tab.style.color = colores.colorTabsTextoActivo || '#ffffff';
tab.style.borderBottomColor = colores.colorTabsBordeActivo || '#4a8ab5';
}
});
} catch(e) { console.error('Error aplicando colores:', e); }
}
function restablecerColores() {
if (!confirm('¿Restablecer todos los colores a los valores predeterminados?')) return;
Object.keys(VALORES_DEFAULT).forEach(key => {
const input = document.getElementById(key);
if (input) input.value = VALORES_DEFAULT[key];
});
localStorage.removeItem('coloresInstitucionales');
actualizarPreview();
aplicarColores();
mostrarToast('🔄 Colores restablecidos a valores predeterminados');
}
function actualizarPreview() {
const previewFondo = document.getElementById('previewFondo');
const previewTexto = document.getElementById('previewTexto');
const previewPrincipal = document.getElementById('previewPrincipal');
const previewBorde = document.getElementById('previewBorde');
const previewBarra = document.getElementById('previewBarra');
if (previewFondo) previewFondo.style.background = document.getElementById('colorFondoPrincipal').value;
if (previewTexto) previewTexto.style.background = document.getElementById('colorTextoPrincipal').value;
if (previewPrincipal) previewPrincipal.style.background = document.getElementById('colorPrincipal').value;
if (previewBorde) previewBorde.style.background = document.getElementById('colorBorde').value;
if (previewBarra) previewBarra.style.background = document.getElementById('colorBarraFondo').value;
}
function abrirModalColores() {
cargarColoresGuardados();
modalColores.classList.add('activo');
document.body.style.overflow = 'hidden';
actualizarPreview();
}
function cerrarModalColores() {
modalColores.classList.remove('activo');
document.body.style.overflow = '';
}
btnCerrarColores.addEventListener('click', cerrarModalColores);
modalColores.addEventListener('click', function(e) {
if (e.target === this) cerrarModalColores();
});
document.addEventListener('keydown', function(e) {
if (e.key === 'Escape' && modalColores.classList.contains('activo')) cerrarModalColores();
});
btnGuardarColores.addEventListener('click', guardarColores);
btnRestablecerColores.addEventListener('click', restablecerColores);
document.querySelectorAll('#modalColores input[type="color"]').forEach(input => {
input.addEventListener('input', actualizarPreview);
});
document.querySelectorAll('.color-opcion').forEach(opcion => {
opcion.addEventListener('click', function() {
const targetId = this.getAttribute('data-target');
const color = this.getAttribute('data-color');
const input = document.getElementById(targetId);
if (input) {
input.value = color;
actualizarPreview();
}
document.querySelectorAll('.color-opcion').forEach(o => o.classList.remove('seleccionada'));
this.classList.add('seleccionada');
setTimeout(() => this.classList.remove('seleccionada'), 1500);
});
});
// ============================================
// 14. INICIALIZACIÓN
// ============================================
activarTab('tab-inicio');
cargarColoresGuardados();
aplicarColores();
// ============================================
// 15. CONEXIÓN CON ALERTAS DE CUMPLEAÑOS
// ============================================
window.cargarEstudiantesACumpleanos = function(datosEstudiantes) {
const iframeCumple = document.querySelector('#contenido-cumpleanos iframe');
if (iframeCumple && iframeCumple.contentWindow) {
if (typeof iframeCumple.contentWindow.cargarEstudiantes === 'function') {
iframeCumple.contentWindow.cargarEstudiantes(datosEstudiantes);
console.log('✅ Datos enviados a Alertas de Cumpleaños');
return true;
} else {
console.warn('⚠️ La función cargarEstudiantes no está disponible en el iframe');
return false;
}
} else {
console.warn('⚠️ No se encontró el iframe de Alertas de Cumpleaños');
return false;
}
};
// ============================================
// 16. MODAL DE AYUDA (NUEVO)
// ============================================
const modalAyuda = document.getElementById('modalAyuda');
const btnCerrarAyuda = document.getElementById('btnCerrarAyuda');
const btnEntendidoAyuda = document.getElementById('btnEntendidoAyuda');
const btnAbrirAyudaCompleta = document.getElementById('btnAbrirAyudaCompleta');
window.abrirModalAyuda = function() {
if (!modalAyuda) return;
modalAyuda.classList.add('activo');
document.body.style.overflow = 'hidden';
};
function cerrarModalAyuda() {
if (!modalAyuda) return;
modalAyuda.classList.remove('activo');
document.body.style.overflow = '';
}
if (btnCerrarAyuda) btnCerrarAyuda.addEventListener('click', cerrarModalAyuda);
if (btnEntendidoAyuda) btnEntendidoAyuda.addEventListener('click', cerrarModalAyuda);
if (modalAyuda) {
modalAyuda.addEventListener('click', function(e) {
if (e.target === modalAyuda) cerrarModalAyuda();
});
}
// Botón "Ver guía completa" → abre ayuda.html en el iframe interno
if (btnAbrirAyudaCompleta) {
btnAbrirAyudaCompleta.addEventListener('click', function() {
cerrarModalAyuda();
document.querySelectorAll('.lista-funciones').forEach(l => l.style.display = 'none');
const cont = document.getElementById('contenedorIndice3x3');
if (cont) cont.style.display = 'none';
mostrarContenido('contenido-ayuda-completa');
mostrarToast('📖 Abriendo guía completa');
});
}
// Cerrar con tecla ESC
document.addEventListener('keydown', function(e) {
if (e.key === 'Escape' && modalAyuda && modalAyuda.classList.contains('activo')) {
cerrarModalAyuda();
}
});
// ============================================
// 17. LOGS DE CONFIRMACIÓN
// ============================================
console.log('✅ registro-de-grado.html cargado correctamente');
console.log('🎓 Barra superior ahora muestra: Grado · Sección · Tanda');
console.log('🎨 Colores institucionales listos');
console.log('❓ Botón de Ayuda ACTIVADO - abre modal con guía rápida');
console.log('📖 Guía completa disponible en ayuda.html (iframe interno)');
console.log('↩️ Botón Retornar CORREGIDO - ahora funciona en todas las páginas de contenido');
console.log('📌 Botón "Inscritos por sección" → carga resumen-inscritos.html');
console.log('⏰ Cronómetro de períodos ACTIVADO - carga conometro de periodo.html');
console.log('🎂 Alertas de cumpleaños ACTIVADO - carga alertas de cumpleanos.html');
console.log('🔔 Notificaciones activas ACTIVADO - carga notificaciones activas.html');
console.log('📊 Estadísticas rápidas ACTIVADO - carga estaditica rapida.html');
console.log('📈 Dashboard del docente ACTIVADO - carga dashboard del docente.html');
console.log('🏆 Top de estudiantes ACTIVADO - carga top de estudiantes.html');
console.log('⚠️ Estudiantes en riesgo ACTIVADO - carga estudiantes en riesgo.html');
console.log('📸 Foto del estudiante ACTIVADO - carga galeria-estudiantes.html');
console.log('📋 Datos generales ACTIVADO - carga datos generales.html');
console.log('📝 Condición inicial ACTIVADO - carga condicion-inicial.html');
console.log('🧒 Preprimario ACTIVADO - carga preprimario.html');
console.log('🔄 Control de movimiento ACTIVADO - carga control-movimiento.html');
console.log('👨‍👩‍👧 Datos de padres/tutores ACTIVADO - carga datos-padres.html');
console.log('🏥 Historial médico ACTIVADO - carga historial-medico.html');
console.log('📞 Directorio de padres ACTIVADO - carga directorio-padres.html');
console.log('📍 Mapa de procedencia ACTIVADO - carga mapa-procedencia.html');
console.log('🧩 NEAE ACTIVADO - carga neae.html');
console.log('🎯 Ajustes curriculares ACTIVADO - carga ajustes-curriculares.html');
console.log('📊 Estadísticas de sobreedad ACTIVADO - carga estadisticas-sobreedad.html');
console.log('📄 Reporte automático ACTIVADO - carga reporte-automatico.html');
console.log('📱 Vista responsiva ACTIVADO - carga vista-responsiva.html');
console.log('📶 Modo offline ACTIVADO - carga modo-offline.html');
console.log('🖼️ Logo personalizado ACTIVADO - carga logo-personalizado.html');
console.log('📅 Selector de mes ACTIVADO - carga selector-de-mes.html');
console.log('📝 Leyenda ACTIVADO - carga leyenda-asistencia.html');
console.log('📊 Tabla mensual ACTIVADO - carga tabla-mensual-asistencia.html');
console.log('📷 Escanear asistencia ACTIVADO - carga escanear-asistencia.html');
console.log('📊 Resumen del mes ACTIVADO - carga resumen-mes-asistencia.html');
console.log('🔔 Alertas automáticas ACTIVADO - carga alertas-automaticas.html');
console.log('🧮 Cálculo automático ACTIVADO - carga calculo-automatico.html');
console.log('🔵 Trazo azul ACTIVADO - carga trazo-azul.html');
console.log('🔔 Notificaciones push ACTIVADO - carga notificaciones-push.html');
console.log('📝 Fechas de recuperaciones ACTIVADO - carga fechas-recuperaciones.html');
console.log('🔔 Alertas de cierre ACTIVADO - carga alertas-cierre.html');
console.log('📋 SIGERD ACTIVADO - carga formulario-sigerd.html');
console.log('📥 Usa window.cargarEstudiantesACumpleanos(datos) para enviar estudiantes');
});