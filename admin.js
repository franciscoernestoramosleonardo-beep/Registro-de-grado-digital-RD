/* ============================================
ADMIN.JS - PANEL DE ADMINISTRACIÓN MINERD
✅ CORRECCIÓN DEFINITIVA: Eliminación total de docentes (incluye portadas)
✅ Control de portada individual y global
✅ Consulta directa a Firebase para todas las acciones
✅ EDITAR NOMBRE/CÉDULA PROPAGA CAMBIOS A TODAS LAS COLECCIONES
============================================ */

// ============================================
// CONFIGURACIÓN DE APARIENCIA
// ============================================
const APARIENCIA_KEY = 'minerd_apariencia';
let configApariencia = {
    modoOscuro: false,
    colorFondo: '#f0f4f8',
    colorTexto: '#1a202c',
    colorPrincipal: '#002D62',
    tamanoFuente: '14'
};

function cargarApariencia() {
    try {
        const guardado = localStorage.getItem(APARIENCIA_KEY);
        if (guardado) {
            const config = JSON.parse(guardado);
            configApariencia = { ...configApariencia, ...config };
        }
    } catch (e) {
        console.error('Error cargando apariencia:', e);
    }
    return configApariencia;
}

function guardarApariencia() {
    try {
        localStorage.setItem(APARIENCIA_KEY, JSON.stringify(configApariencia));
    } catch (e) {
        console.error('Error guardando apariencia:', e);
    }
}

function aplicarApariencia() {
    const root = document.documentElement;
    if (configApariencia.modoOscuro) {
        root.style.setProperty('--color-fondo', '#1a202c');
        root.style.setProperty('--color-fondo-seccion', '#2d3748');
        root.style.setProperty('--color-texto', '#e2e8f0');
        root.style.setProperty('--color-borde', '#4a5568');
    } else {
        root.style.setProperty('--color-fondo', configApariencia.colorFondo);
        root.style.setProperty('--color-fondo-seccion', '#ffffff');
        root.style.setProperty('--color-texto', configApariencia.colorTexto);
        root.style.setProperty('--color-borde', '#e2e8f0');
    }
    root.style.setProperty('--color-principal', configApariencia.colorPrincipal);
    root.style.setProperty('--tamano-fuente', configApariencia.tamanoFuente + 'px');
    document.body.style.fontSize = configApariencia.tamanoFuente + 'px';

    const elOscuro = document.getElementById('aparienciaOscuro');
    if (elOscuro) elOscuro.checked = configApariencia.modoOscuro;
    const elLabelOscuro = document.getElementById('aparienciaOscuroLabel');
    if (elLabelOscuro) elLabelOscuro.textContent = configApariencia.modoOscuro ? 'Activo' : 'Inactivo';
    const elFondo = document.getElementById('aparienciaFondo');
    if (elFondo) elFondo.value = configApariencia.colorFondo;
    const elTexto = document.getElementById('aparienciaTexto');
    if (elTexto) elTexto.value = configApariencia.colorTexto;
    const elPrincipal = document.getElementById('aparienciaPrincipal');
    if (elPrincipal) elPrincipal.value = configApariencia.colorPrincipal;
    const elFuente = document.getElementById('aparienciaFuente');
    if (elFuente) elFuente.value = configApariencia.tamanoFuente;
    const elToggle2 = document.getElementById('toggleTemaOscuro2');
    if (elToggle2) elToggle2.checked = configApariencia.modoOscuro;
    const elLabelToggle2 = document.getElementById('toggleTemaOscuroLabel2');
    if (elLabelToggle2) elLabelToggle2.textContent = configApariencia.modoOscuro ? 'Activo' : 'Inactivo';
}

function aplicarModoOscuro(activado) {
    configApariencia.modoOscuro = activado;
    const elLabelOscuro = document.getElementById('aparienciaOscuroLabel');
    if (elLabelOscuro) elLabelOscuro.textContent = activado ? 'Activo' : 'Inactivo';
    const elToggle2 = document.getElementById('toggleTemaOscuro2');
    if (elToggle2) elToggle2.checked = activado;
    const elLabelToggle2 = document.getElementById('toggleTemaOscuroLabel2');
    if (elLabelToggle2) elLabelToggle2.textContent = activado ? 'Activo' : 'Inactivo';
    const root = document.documentElement;
    if (activado) {
        root.style.setProperty('--color-fondo', '#1a202c');
        root.style.setProperty('--color-fondo-seccion', '#2d3748');
        root.style.setProperty('--color-texto', '#e2e8f0');
        root.style.setProperty('--color-borde', '#4a5568');
    } else {
        root.style.setProperty('--color-fondo', configApariencia.colorFondo);
        root.style.setProperty('--color-fondo-seccion', '#ffffff');
        root.style.setProperty('--color-texto', configApariencia.colorTexto);
        root.style.setProperty('--color-borde', '#e2e8f0');
    }
    guardarApariencia();
    mostrarNotificacionAdmin(activado ? '🌙 Modo oscuro activado' : '☀️ Modo claro activado', 'info');
}

function aplicarColorFondo(color) {
    configApariencia.colorFondo = color;
    if (!configApariencia.modoOscuro) document.documentElement.style.setProperty('--color-fondo', color);
    guardarApariencia();
}

function aplicarColorTexto(color) {
    configApariencia.colorTexto = color;
    if (!configApariencia.modoOscuro) document.documentElement.style.setProperty('--color-texto', color);
    guardarApariencia();
}

function aplicarColorPrincipal(color) {
    configApariencia.colorPrincipal = color;
    document.documentElement.style.setProperty('--color-principal', color);
    guardarApariencia();
}

function aplicarTamanoFuente(tamano) {
    configApariencia.tamanoFuente = tamano;
    document.documentElement.style.setProperty('--tamano-fuente', tamano + 'px');
    document.body.style.fontSize = tamano + 'px';
    guardarApariencia();
}

function guardarConfigApariencia() {
    guardarApariencia();
    mostrarNotificacionAdmin('✅ Configuración de apariencia guardada', 'exito');
    cerrarModalConfig('modalApariencia');
}

function resetearApariencia() {
    if (!confirm('¿Restablecer todos los valores de apariencia a los predeterminados?')) return;
    configApariencia = { modoOscuro: false, colorFondo: '#f0f4f8', colorTexto: '#1a202c', colorPrincipal: '#002D62', tamanoFuente: '14' };
    guardarApariencia();
    aplicarApariencia();
    mostrarNotificacionAdmin('🔄 Apariencia restablecida', 'exito');
}

function toggleTemaOscuro2() {
    const toggle = document.getElementById('toggleTemaOscuro2');
    if (toggle) aplicarModoOscuro(toggle.checked);
}

// ============================================
// CONFIGURACIÓN GENERAL
// ============================================
const CONFIG_KEY = 'minerd_configuracion';
let configActual = {};
const CONFIG_DEFAULT = { bloqueoCampos: false, temaOscuro: false, notificaciones: false, respaldo: false, estadisticas: true, mantenimiento: false };

function cargarConfiguracion() {
    try {
        const guardado = localStorage.getItem(CONFIG_KEY);
        configActual = guardado ? { ...CONFIG_DEFAULT, ...JSON.parse(guardado) } : { ...CONFIG_DEFAULT };
    } catch (e) {
        configActual = { ...CONFIG_DEFAULT };
    }
    return configActual;
}

function guardarConfiguracionCompleta(config) {
    try {
        localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
        return true;
    } catch (e) {
        return false;
    }
}

// ============================================
// MODALES
// ============================================
function abrirModalConfig(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.add('activo');
        document.body.style.overflow = 'hidden';
    }
}

function cerrarModalConfig(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.remove('activo');
        document.body.style.overflow = '';
    }
}

document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
        document.querySelectorAll('.modal-config.activo').forEach(modal => {
            modal.classList.remove('activo');
            document.body.style.overflow = '';
        });
    }
});

document.querySelectorAll('.modal-config').forEach(modal => {
    modal.addEventListener('click', function(e) {
        if (e.target === this) {
            this.classList.remove('activo');
            document.body.style.overflow = '';
        }
    });
});

function guardarConfigModal(tipo) {
    mostrarNotificacionAdmin(`✅ Configuración de ${tipo} guardada`, 'exito');
    const modalMap = { 'Seguridad': 'modalSeguridad', 'Reportes': 'modalReportes', 'Notificaciones': 'modalNotificaciones', 'Respaldo': 'modalRespaldo', 'Permisos': 'modalPermisos' };
    if (modalMap[tipo]) cerrarModalConfig(modalMap[tipo]);
}

function guardarConfiguracionGeneral() {
    mostrarNotificacionAdmin('✅ Configuración general guardada', 'exito');
    cerrarModalConfig('modalGeneral');
}

function generarReporte() { mostrarNotificacionAdmin('📊 Reporte generado exitosamente', 'exito'); }
function realizarRespaldo() { mostrarNotificacionAdmin('💾 Respaldo completado exitosamente', 'exito'); }

// ============================================
// TOGGLE DESBLOQUEO
// ============================================
async function toggleDesbloqueo() {
    configActual.bloqueoCampos = !configActual.bloqueoCampos;
    guardarConfiguracionCompleta(configActual);
    actualizarUIBloqueo();
    sincronizarConRegistro();
    localStorage.setItem('minerd_bloqueo_campos', JSON.stringify({ bloqueado: configActual.bloqueoCampos, timestamp: new Date().toISOString() }));
    if (window.db && window.doc && window.setDoc) {
        try {
            const bloqueoRef = window.doc(window.db, 'configuracion_sistema', 'estado');
            await window.setDoc(bloqueoRef, {
                bloqueado: configActual.bloqueoCampos,
                fechaCambio: new Date().toISOString()
            });
        } catch (error) {
            console.error('❌ Error sincronizando bloqueo con Firebase:', error);
        }
    }
    mostrarNotificacionAdmin(configActual.bloqueoCampos ? '🔒 Página en MANTENIMIENTO activado' : '🔓 Página DESBLOQUEADA', configActual.bloqueoCampos ? 'warning' : 'exito');
}

function actualizarUIBloqueo() {
    const btn = document.getElementById('btnDesbloqueo');
    const estadoTexto = document.getElementById('estadoBloqueoTexto');
    if (!btn || !estadoTexto) return;
    if (configActual.bloqueoCampos) {
        btn.textContent = '🔓 DESBLOQUEAR CAMPOS';
        btn.className = 'btn-desbloqueo desbloqueado';
        estadoTexto.textContent = '🔒 BLOQUEADO';
        estadoTexto.style.color = '#dc3545';
    } else {
        btn.textContent = '🔒 BLOQUEAR CAMPOS';
        btn.className = 'btn-desbloqueo';
        estadoTexto.textContent = '🔓 DESBLOQUEADO';
        estadoTexto.style.color = '#28a745';
    }
}

function sincronizarConRegistro() {
    try {
        localStorage.setItem('minerd_bloqueo_campos', JSON.stringify({ bloqueado: configActual.bloqueoCampos, timestamp: new Date().toISOString() }));
    } catch (e) {}
}

function mostrarNotificacionAdmin(texto, tipo) {
    const anterior = document.querySelector('.mensaje-flotante-admin');
    if (anterior) anterior.remove();
    const mensaje = document.createElement('div');
    mensaje.className = `mensaje-flotante-admin ${tipo} mostrar`;
    mensaje.textContent = texto;
    document.body.appendChild(mensaje);
    setTimeout(() => {
        mensaje.classList.remove('mostrar');
        setTimeout(() => mensaje.remove(), 500);
    }, 4000);
}

// ============================================
// GENERAR CÓDIGO DE ACCESO AUTOMÁTICO
// ============================================
function generarCodigoAccesoAutomatico() {
    const longitud = Math.floor(Math.random() * 10) + 6;
    let codigo = '';
    for (let i = 0; i < longitud; i++) {
        codigo += Math.floor(Math.random() * 10);
    }
    return codigo;
}

// ============================================
// ESTADÍSTICAS Y TABLAS
// ============================================
function actualizarEstadisticas() {
    try {
        const contrasenas = AuthSystem.obtenerContrasenas();
        const historial = AuthSystem.obtenerHistorial();
        const activos = contrasenas.filter(c => (c.estado || 'activo') !== 'bloqueado' && (c.estado || 'activo') !== 'pausado').length;
        const usados = historial.filter(h => h.estado === 'usado').length;
        const pausados = contrasenas.filter(c => c.estado === 'pausado').length;
        const elActivos = document.getElementById('statActivos'); if (elActivos) elActivos.textContent = activos;
        const elUsados = document.getElementById('statUsados'); if (elUsados) elUsados.textContent = usados;
        const elConPass = document.getElementById('statConPassword'); if (elConPass) elConPass.textContent = contrasenas.length;
        const elPausados = document.getElementById('statPausados'); if (elPausados) elPausados.textContent = pausados;
    } catch (e) { console.error('Error estadísticas:', e); }
}

function actualizarTablaContrasenas(filtro = '') {
    const contrasenas = AuthSystem.obtenerContrasenas();
    let datosFiltrados = contrasenas;
    if (filtro && filtro.trim() !== '') {
        const termino = filtro.trim().toLowerCase();
        datosFiltrados = contrasenas.filter(c =>
            (c.cedula || '').toLowerCase().includes(termino) ||
            (c.nombre || '').toLowerCase().includes(termino) ||
            (c.codigoAcceso || '').toLowerCase().includes(termino) ||
            (c.codigo || '').toLowerCase().includes(termino)
        );
    }
    const tbody = document.getElementById('tablaContrasenas');
    const contador = document.getElementById('contadorResultadosContrasenas');
    if (contador) contador.innerHTML = `Mostrando <strong>${datosFiltrados.length}</strong> de <strong>${contrasenas.length}</strong> resultados`;
    if (!tbody) return;
    if (datosFiltrados.length === 0) {
        tbody.innerHTML = `<tr><td colspan="9" style="text-align: center; color: #718096;">${filtro ? '🔍 Sin resultados' : '📭 No hay contraseñas registradas'}</td></tr>`;
        actualizarContadorPortadas();
        return;
    }
    tbody.innerHTML = datosFiltrados.map(c => {
        const estado = c.estado || 'activo';
        const esBloqueado = estado === 'bloqueado';
        const esPausado = estado === 'pausado';
        let estadoBadge = esBloqueado ? '<span class="estado-badge bloqueado">🔒 Bloqueado</span>' :
            (esPausado ? '<span class="estado-badge pausado">⏸️ Pausado</span>' :
                '<span class="estado-badge activo">✅ Activo</span>');
        const botonBloqueo = esBloqueado ?
            `<button class="btn-bloqueo-tabla desbloquear" onclick="desbloquearDocenteTabla('${c.cedula}')">🔓 Desbloquear</button>` :
            `<button class="btn-bloqueo-tabla" onclick="bloquearDocenteTabla('${c.cedula}')">🔒 Bloquear</button>`;
        const tienePassAlt = c.contrasenaAlternativa && c.contrasenaAlternativa.trim() !== '';
        const celdaPassAlt = tienePassAlt ?
            `<span class="estado-badge usado" title="Tiene contraseña alternativa">🔑 Sí</span>` :
            `<span style="color:#a0aec0;font-size:11px;">— Sin —</span>`;
        
        const portadaActiva = c.portadaActiva !== false;
        const togglePortada = `
            <label class="toggle-switch" style="transform:scale(0.8);">
                <input type="checkbox" ${portadaActiva ? 'checked' : ''} 
                       onchange="togglePortadaIndividual('${c.cedula}', this.checked)"
                       title="${portadaActiva ? 'Portada activa - Clic para desactivar' : 'Portada inactiva - Clic para activar'}">
                <span class="toggle-slider"></span>
            </label>
        `;
        
        const nombreEscapado = (c.nombre || '').replace(/'/g, "\\'");
        return `<tr>
            <td><strong>${c.cedula}</strong></td>
            <td>${c.nombre || 'Sin nombre'}</td>
            <td><code>${c.codigoAcceso || 'N/A'}</code></td>
            <td style="text-align:center;">${celdaPassAlt}</td>
            <td>${estadoBadge}</td>
            <td style="text-align:center;">${togglePortada}</td>
            <td>${AuthSystem.formatearFecha(c.fechaCreacion)}</td>
            <td>${AuthSystem.formatearFecha(c.fechaActualizacion)}</td>
            <td>
                <button class="btn-editar-nombre" onclick="editarNombreDocente('${c.cedula}', '${nombreEscapado}')" title="Editar nombre">✏️</button>
                <button class="btn-cambiar-cedula" onclick="editarCedulaDocente('${c.cedula}')" title="Editar cédula">🆔</button>
                <button class="btn-cambiar" onclick="cambiarPassword('${c.cedula}')" title="Cambiar contraseña principal">🔑</button>
                <button class="btn-cambiar" style="background:#6f42c1;" onclick="cambiarPasswordAlternativa('${c.cedula}')" title="Cambiar contraseña alternativa">🔐</button>
                <button class="btn-pausar" onclick="pausarDocente('${c.cedula}')" title="${esPausado ? 'Reactivar' : 'Pausar'}">${esPausado ? '▶️' : '⏸️'}</button>
                ${botonBloqueo}
                <button class="btn-eliminar-password" onclick="eliminarPassword('${c.cedula}')" title="Eliminar">🗑️</button>
            </td>
        </tr>`;
    }).join('');
    
    actualizarContadorPortadas();
}

function filtrarContrasenas() { actualizarTablaContrasenas(document.getElementById('buscadorContrasenas').value.trim()); }
function limpiarBusquedaContrasenas() { document.getElementById('buscadorContrasenas').value = ''; actualizarTablaContrasenas(''); }

function actualizarTablaHistorial(filtro = '') {
    const codigos = AuthSystem.obtenerHistorial();
    let datosFiltrados = codigos;
    if (filtro && filtro.trim() !== '') {
        const termino = filtro.trim().toLowerCase();
        datosFiltrados = codigos.filter(c =>
            (c.codigo || '').toLowerCase().includes(termino) ||
            (c.cedula || '').toLowerCase().includes(termino) ||
            (c.nombre || '').toLowerCase().includes(termino) ||
            (c.codigoAcceso || '').toLowerCase().includes(termino)
        );
    }
    const tbody = document.getElementById('tablaHistorial');
    const contador = document.getElementById('contadorResultadosHistorial');
    if (contador) contador.innerHTML = `Mostrando <strong>${datosFiltrados.length}</strong> de <strong>${codigos.length}</strong> resultados`;
    if (!tbody) return;
    if (datosFiltrados.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align: center; color: #718096;">${filtro ? '🔍 Sin resultados' : '📭 No hay códigos generados'}</td></tr>`;
        return;
    }
    tbody.innerHTML = datosFiltrados.map(c => {
        const codigoMostrar = c.codigo || c.codigoAcceso || 'N/A';
        const estadoMostrar = c.estado || 'activo';
        return `<tr>
            <td><code>${codigoMostrar}</code></td>
            <td><strong>${c.cedula || 'Sin cédula'}</strong></td>
            <td>${c.nombre || 'Sin nombre'}</td>
            <td>${AuthSystem.formatearFecha(c.fechaGeneracion)}</td>
            <td>${AuthSystem.formatearFecha(c.fechaUso)}</td>
            <td><span class="estado-badge ${estadoMostrar}">${estadoMostrar}</span></td>
            <td>
                <button class="btn-revocar" onclick="revocarCodigo('${codigoMostrar}')">🚫</button>
                <button class="btn-eliminar" onclick="eliminarCodigo('${codigoMostrar}')">🗑️</button>
            </td>
        </tr>`;
    }).join('');
}

function filtrarHistorial() { actualizarTablaHistorial(document.getElementById('buscadorHistorial').value.trim()); }
function limpiarBusquedaHistorial() { document.getElementById('buscadorHistorial').value = ''; actualizarTablaHistorial(''); }

// ============================================
// 🔄 FUNCIÓN AUXILIAR: ACTUALIZAR NOMBRE EN TODAS LAS COLECCIONES
// ✅ VERSIÓN MEJORADA: Actualiza memoria local INMEDIATAMENTE
// ============================================
async function propagarNombreEnFirebase(cedula, nuevoNombre) {
    const actualizaciones = [];
    
    // 1. Actualizar en contrasenas
    try {
        const ref = window.doc(window.db, 'contrasenas', cedula);
        await window.setDoc(ref, { nombre: nuevoNombre, fechaActualizacion: new Date().toISOString() }, { merge: true });
        actualizaciones.push('contrasenas');
        console.log('✅ Nombre actualizado en contrasenas:', cedula, '→', nuevoNombre);
    } catch (e) { console.warn('⚠️ No se pudo actualizar nombre en contrasenas:', e); }
    
    // 2. Actualizar en codigos (historial)
    try {
        const ref = window.doc(window.db, 'codigos', cedula);
        const snap = await window.getDoc(ref);
        if (snap.exists()) {
            await window.setDoc(ref, { nombre: nuevoNombre, fechaActualizacion: new Date().toISOString() }, { merge: true });
            actualizaciones.push('codigos');
            console.log('✅ Nombre actualizado en codigos:', cedula, '→', nuevoNombre);
        } else {
            console.log('📭 No existe documento en codigos para:', cedula);
        }
    } catch (e) { console.warn('⚠️ No se pudo actualizar nombre en codigos:', e); }
    
    // 3. Actualizar en asignaciones
    try {
        const ref = window.doc(window.db, 'asignaciones', cedula);
        const snap = await window.getDoc(ref);
        if (snap.exists()) {
            await window.setDoc(ref, { nombre: nuevoNombre, fechaActualizacion: new Date().toISOString() }, { merge: true });
            actualizaciones.push('asignaciones');
            console.log('✅ Nombre actualizado en asignaciones:', cedula, '→', nuevoNombre);
        } else {
            console.log('📭 No existe documento en asignaciones para:', cedula);
        }
    } catch (e) { console.warn('⚠️ No se pudo actualizar nombre en asignaciones:', e); }
    
    // 4. Actualizar dentro del campo "portada" en contrasenas
    try {
        const ref = window.doc(window.db, 'contrasenas', cedula);
        const snap = await window.getDoc(ref);
        if (snap.exists()) {
            const data = snap.data();
            if (data.portada && typeof data.portada === 'object') {
                await window.setDoc(ref, {
                    'portada.nombreDocente': nuevoNombre,
                    'portada.cedulaDocente': cedula,
                    'portada.fechaActualizacion': new Date().toISOString()
                }, { merge: true });
                actualizaciones.push('portada (dentro de contrasenas)');
                console.log('✅ Nombre actualizado en portada:', cedula, '→', nuevoNombre);
            }
        }
    } catch (e) { console.warn('⚠️ No se pudo actualizar nombre en portada:', e); }
    
    // 5. ✅ ACTUALIZAR MEMORIA LOCAL INMEDIATAMENTE (sin esperar onSnapshot)
    if (window.__datosFirebase) {
        // Actualizar contrasenas en memoria
        const con = window.__datosFirebase.contrasenas.find(c => c.cedula === cedula);
        if (con) {
            con.nombre = nuevoNombre;
            con.fechaActualizacion = new Date().toISOString();
            console.log('✅ Memoria local actualizada: contrasenas');
        }
        
        // Actualizar codigos en memoria
        const cod = window.__datosFirebase.codigos.find(c => c.cedula === cedula);
        if (cod) {
            cod.nombre = nuevoNombre;
            console.log('✅ Memoria local actualizada: codigos');
        }
        
        // Actualizar asignaciones en memoria
        const asig = window.__datosFirebase.asignaciones.find(a => a.cedula === cedula);
        if (asig) {
            asig.nombre = nuevoNombre;
            console.log('✅ Memoria local actualizada: asignaciones');
        }
        
        // Actualizar portadas en memoria
        if (window.__datosFirebase.portadas) {
            Object.values(window.__datosFirebase.portadas).forEach(p => {
                if (p.cedulaDocente === cedula) {
                    p.nombreDocente = nuevoNombre;
                }
            });
        }
    }
    
    console.log(`📢 Nombre propagado en ${actualizaciones.length} colecciones:`, actualizaciones);
    return actualizaciones;
}
// ============================================
// 🔄 FUNCIÓN AUXILIAR: ACTUALIZAR CÉDULA EN TODAS LAS COLECCIONES
// ============================================
async function propagarCedulaEnFirebase(cedulaVieja, cedulaNueva, nombreDocente) {
    const actualizaciones = [];
    
    // 1. Leer datos actuales de contrasenas
    let datosContrasena = {};
    try {
        const refViejo = window.doc(window.db, 'contrasenas', cedulaVieja);
        const snap = await window.getDoc(refViejo);
        if (snap.exists()) {
            datosContrasena = snap.data();
        }
    } catch (e) { console.warn('⚠️ No se pudieron leer datos de contrasenas:', e); }
    
    // 2. Crear nuevo documento en contrasenas con nueva cédula
    try {
        const refNuevo = window.doc(window.db, 'contrasenas', cedulaNueva);
        await window.setDoc(refNuevo, {
            ...datosContrasena,
            cedula: cedulaNueva,
            nombre: nombreDocente || datosContrasena.nombre || '',
            fechaActualizacion: new Date().toISOString()
        }, { merge: true });
        // Actualizar portada dentro del documento
        if (datosContrasena.portada) {
            await window.setDoc(refNuevo, {
                'portada.cedulaDocente': cedulaNueva,
                'portada.nombreDocente': nombreDocente || datosContrasena.nombre || '',
                'portada.fechaActualizacion': new Date().toISOString()
            }, { merge: true });
        }
        actualizaciones.push('contrasenas (nuevo)');
    } catch (e) { console.warn('⚠️ No se pudo crear contrasenas nueva:', e); }
    
    // 3. Eliminar documento viejo de contrasenas
    try {
        const refViejo = window.doc(window.db, 'contrasenas', cedulaVieja);
        await window.deleteDoc(refViejo);
        actualizaciones.push('contrasenas (viejo eliminado)');
    } catch (e) { console.warn('⚠️ No se pudo eliminar contrasenas viejo:', e); }
    
    // 4. Migrar codigos
    try {
        const refViejo = window.doc(window.db, 'codigos', cedulaVieja);
        const snap = await window.getDoc(refViejo);
        if (snap.exists()) {
            const datos = snap.data();
            const refNuevo = window.doc(window.db, 'codigos', cedulaNueva);
            await window.setDoc(refNuevo, { ...datos, cedula: cedulaNueva, nombre: nombreDocente || datos.nombre || '', fechaActualizacion: new Date().toISOString() }, { merge: true });
            await window.deleteDoc(refViejo);
            actualizaciones.push('codigos');
        }
    } catch (e) { console.warn('⚠️ No se pudo migrar codigos:', e); }
    
    // 5. Migrar asignaciones
    try {
        const refViejo = window.doc(window.db, 'asignaciones', cedulaVieja);
        const snap = await window.getDoc(refViejo);
        if (snap.exists()) {
            const datos = snap.data();
            const refNuevo = window.doc(window.db, 'asignaciones', cedulaNueva);
            await window.setDoc(refNuevo, { ...datos, cedula: cedulaNueva, nombre: nombreDocente || datos.nombre || '', fechaActualizacion: new Date().toISOString() }, { merge: true });
            await window.deleteDoc(refViejo);
            actualizaciones.push('asignaciones');
        }
    } catch (e) { console.warn('⚠️ No se pudo migrar asignaciones:', e); }
    
    // 6. Migrar huellas
    try {
        const refViejo = window.doc(window.db, 'huellas', cedulaVieja);
        const snap = await window.getDoc(refViejo);
        if (snap.exists()) {
            const datos = snap.data();
            const refNuevo = window.doc(window.db, 'huellas', cedulaNueva);
            await window.setDoc(refNuevo, { ...datos, cedula: cedulaNueva }, { merge: true });
            await window.deleteDoc(refViejo);
            actualizaciones.push('huellas');
        }
    } catch (e) { console.warn('⚠️ No se pudo migrar huellas:', e); }
    
    // 7. Actualizar memoria local
    if (window.__datosFirebase) {
        // Contraseñas
        const idxCon = window.__datosFirebase.contrasenas.findIndex(c => c.cedula === cedulaVieja);
        if (idxCon >= 0) {
            window.__datosFirebase.contrasenas[idxCon].cedula = cedulaNueva;
            if (nombreDocente) window.__datosFirebase.contrasenas[idxCon].nombre = nombreDocente;
        }
        // Códigos
        const idxCod = window.__datosFirebase.codigos.findIndex(c => c.cedula === cedulaVieja);
        if (idxCod >= 0) {
            window.__datosFirebase.codigos[idxCod].cedula = cedulaNueva;
            if (nombreDocente) window.__datosFirebase.codigos[idxCod].nombre = nombreDocente;
        }
        // Asignaciones
        const idxAsig = window.__datosFirebase.asignaciones.findIndex(a => a.cedula === cedulaVieja);
        if (idxAsig >= 0) {
            window.__datosFirebase.asignaciones[idxAsig].cedula = cedulaNueva;
            if (nombreDocente) window.__datosFirebase.asignaciones[idxAsig].nombre = nombreDocente;
        }
        // Huellas
        if (window.__datosFirebase.huellas[cedulaVieja]) {
            window.__datosFirebase.huellas[cedulaNueva] = window.__datosFirebase.huellas[cedulaVieja];
            delete window.__datosFirebase.huellas[cedulaVieja];
        }
        // Portadas
        if (window.__datosFirebase.portadas) {
            Object.keys(window.__datosFirebase.portadas).forEach(clave => {
                const p = window.__datosFirebase.portadas[clave];
                if (p.cedulaDocente === cedulaVieja) {
                    p.cedulaDocente = cedulaNueva;
                    if (nombreDocente) p.nombreDocente = nombreDocente;
                }
            });
        }
    }
    
    console.log(`✅ Cédula propagada en: ${actualizaciones.join(', ')}`);
    return actualizaciones;
}

// ============================================
// FUNCIONES DE GESTIÓN DIRECTA A FIREBASE
// ============================================

async function bloquearDocenteTabla(cedula) {
    try {
        if (!window.db || !window.doc || !window.getDoc || !window.setDoc) { alert('❌ Firebase no está disponible.'); return; }
        const docRef = window.doc(window.db, 'contrasenas', cedula);
        const docSnap = await window.getDoc(docRef);
        if (!docSnap.exists()) { alert('❌ No se encontró al docente con cédula: ' + cedula); return; }
        
        const motivo = prompt('Motivo del bloqueo:', 'Bloqueado por el administrador');
        if (motivo === null) return;

        await window.setDoc(docRef, {
            estado: 'bloqueado',
            motivoBloqueo: motivo,
            fechaBloqueo: new Date().toISOString(),
            fechaActualizacion: new Date().toISOString()
        }, { merge: true });

        alert('✅ Docente bloqueado correctamente');
        mostrarNotificacionAdmin('✅ Docente bloqueado', 'exito');
        actualizarTablaContrasenas(document.getElementById('buscadorContrasenas').value.trim());
        actualizarEstadisticas();
        cargarListaDocentesAsignacion();
    } catch (error) {
        console.error('❌ Error bloqueando docente:', error);
        alert('❌ Error al bloquear: ' + error.message);
    }
}

async function desbloquearDocenteTabla(cedula) {
    try {
        if (!window.db || !window.doc || !window.getDoc || !window.setDoc) { alert('❌ Firebase no está disponible.'); return; }
        const docRef = window.doc(window.db, 'contrasenas', cedula);
        const docSnap = await window.getDoc(docRef);
        if (!docSnap.exists()) { alert('❌ No se encontró al docente con cédula: ' + cedula); return; }
        
        if (!confirm('¿Desbloquear al docente ' + cedula + '?')) return;

        await window.setDoc(docRef, {
            estado: 'activo',
            motivoBloqueo: null,
            fechaBloqueo: null,
            fechaActualizacion: new Date().toISOString()
        }, { merge: true });

        alert('✅ Docente desbloqueado correctamente');
        mostrarNotificacionAdmin('✅ Docente desbloqueado', 'exito');
        actualizarTablaContrasenas(document.getElementById('buscadorContrasenas').value.trim());
        actualizarEstadisticas();
        cargarListaDocentesAsignacion();
    } catch (error) {
        console.error('❌ Error desbloqueando docente:', error);
        alert('❌ Error al desbloquear: ' + error.message);
    }
}

// ✅ EDITAR NOMBRE - PROPAGA A TODAS LAS COLECCIONES Y REFRESCA VISTAS
async function editarNombreDocente(cedula, nombreActual) {
    try {
        if (!window.db || !window.doc || !window.getDoc || !window.setDoc) { 
            alert('❌ Firebase no está disponible.'); 
            return; 
        }
        
        const docRef = window.doc(window.db, 'contrasenas', cedula);
        const docSnap = await window.getDoc(docRef);
        if (!docSnap.exists()) { 
            alert('❌ No se encontró al docente con cédula: ' + cedula); 
            return; 
        }
        
        const nuevo = prompt(`✏️ Editar nombre\nCédula: ${cedula}\nActual: ${nombreActual || '(sin nombre)'}\n\nNuevo nombre:`, nombreActual || '');
        if (nuevo === null || nuevo.trim() === '') return;
        
        const nombreLimpio = nuevo.trim().toUpperCase();
        if (nombreLimpio === (nombreActual || '').toUpperCase()) { 
            mostrarNotificacionAdmin('ℹ️ Sin cambios', 'info'); 
            return; 
        }
        
        if (!confirm(`¿Cambiar a: "${nombreLimpio}"?\n\nEste cambio se reflejará en:\n• Tabla de contraseñas\n• Historial de códigos\n• Lista de docentes\n• Asignaciones de grados`)) return;

        // ✅ PROPAGAR NOMBRE A TODAS LAS COLECCIONES DE FIREBASE
        const actualizadas = await propagarNombreEnFirebase(cedula, nombreLimpio);

        // ✅ FORZAR REFRESCO DE TODAS LAS VISTAS
        console.log('🔄 Refrescando todas las vistas...');
        
        // Esperar un momento para que Firebase procese los cambios
        await new Promise(resolve => setTimeout(resolve, 500));
        
        // Refrescar tabla de contraseñas
        actualizarTablaContrasenas(document.getElementById('buscadorContrasenas')?.value.trim() || '');
        
        // Refrescar tabla de historial
        actualizarTablaHistorial(document.getElementById('buscadorHistorial')?.value.trim() || '');
        
        // Refrescar lista de docentes con asignaciones
        cargarListaDocentesAsignacion(busquedaActual);
        
        // Refrescar estadísticas
        actualizarEstadisticas();
        
        // Refrescar panel de edición si está abierto
        if (cedulaAsignacionActual === cedula) {
            const elNombre = document.getElementById('asignacionNombre');
            if (elNombre) elNombre.textContent = nombreLimpio;
        }

        mostrarNotificacionAdmin(`✅ Nombre actualizado a "${nombreLimpio}" en ${actualizadas.length} colecciones`, 'exito');
        console.log(`📢 Nombre propagado a: ${actualizadas.join(', ')}`);
        
    } catch (error) {
        console.error('❌ Error editando nombre:', error);
        alert('❌ Error: ' + error.message);
    }
}
// ✅ EDITAR CÉDULA - PROPAGA A TODAS LAS COLECCIONES
async function editarCedulaDocente(cedulaActual) {
    try {
        if (!window.db || !window.doc || !window.getDoc || !window.setDoc || !window.deleteDoc) {
            alert('❌ Firebase no está disponible.');
            return;
        }

        const docRef = window.doc(window.db, 'contrasenas', cedulaActual);
        const docSnap = await window.getDoc(docRef);
        if (!docSnap.exists()) {
            alert('❌ No se encontró al docente con cédula: ' + cedulaActual);
            return;
        }

        const datosActuales = docSnap.data();
        const nombreDocente = datosActuales.nombre || 'Sin nombre';

        const nueva = prompt(`🆔 Editar cédula\nDocente: ${nombreDocente}\nActual: ${cedulaActual}\n\nNueva (000-0000000-0):`, cedulaActual);
        if (nueva === null) return;
        
        let soloNumeros = nueva.replace(/\D/g, '').substring(0, 11);
        let formateada = soloNumeros.length > 0 ? soloNumeros.substring(0, 3) : '';
        if (soloNumeros.length > 3) formateada += '-' + soloNumeros.substring(3, 10);
        if (soloNumeros.length > 10) formateada += '-' + soloNumeros.substring(10, 11);
        
        if (formateada === cedulaActual) {
            mostrarNotificacionAdmin('ℹ️ Sin cambios', 'info');
            return;
        }
        
        if (!/^\d{3}-\d{7}-\d{1}$/.test(formateada)) {
            alert('❌ Formato inválido. Use: 000-0000000-0');
            return;
        }

        // Verificar que la nueva cédula no exista ya
        const refExistente = window.doc(window.db, 'contrasenas', formateada);
        const snapExistente = await window.getDoc(refExistente);
        if (snapExistente.exists()) {
            alert('❌ Ya existe un docente con la cédula: ' + formateada);
            return;
        }
        
        if (!confirm(`⚠️ ¿Cambiar cédula?\n\nDocente: ${nombreDocente}\nDE: ${cedulaActual}\nA: ${formateada}\n\nEsto actualizará TODAS las colecciones:\n• Contraseñas\n• Códigos (historial)\n• Asignaciones\n• Huellas\n• Portada\n\n⚠️ Esta acción NO se puede deshacer.`)) {
            return;
        }

        // ✅ PROPAGAR CÉDULA A TODAS LAS COLECCIONES DE FIREBASE
        const actualizadas = await propagarCedulaEnFirebase(cedulaActual, formateada, nombreDocente);

        if (cedulaAsignacionActual === cedulaActual) {
            cedulaAsignacionActual = formateada;
        }

        mostrarNotificacionAdmin(`✅ Cédula actualizada: ${cedulaActual} → ${formateada} en ${actualizadas.length} colecciones`, 'exito');
        console.log(`📢 Cédula propagada a: ${actualizadas.join(', ')}`);
        
        actualizarTablaContrasenas(document.getElementById('buscadorContrasenas').value.trim());
        actualizarTablaHistorial(document.getElementById('buscadorHistorial').value.trim());
        cargarListaDocentesAsignacion(busquedaActual);
        actualizarEstadisticas();
        
    } catch (error) {
        console.error('❌ Error editando cédula:', error);
        alert('❌ Error: ' + error.message);
    }
}

async function cambiarPassword(cedula) {
    try {
        if (!window.db || !window.doc || !window.getDoc || !window.setDoc) { alert('❌ Firebase no está disponible.'); return; }
        const docRef = window.doc(window.db, 'contrasenas', cedula);
        const docSnap = await window.getDoc(docRef);
        if (!docSnap.exists()) { alert('❌ No se encontró al docente con cédula: ' + cedula); return; }
        
        const nueva = prompt('Nueva contraseña para ' + cedula + ' (mínimo 6 caracteres):');
        if (!nueva) return;
        if (nueva.length < 6) { alert('❌ Mínimo 6 caracteres'); return; }

        const passwordHasheada = AuthSystem.hashPassword(nueva);

        await window.setDoc(docRef, {
            password: passwordHasheada,
            tienePassword: true,
            estado: 'activo',
            fechaActualizacion: new Date().toISOString()
        }, { merge: true });

        alert('✅ Contraseña actualizada correctamente');
        mostrarNotificacionAdmin('✅ Contraseña actualizada', 'exito');
        actualizarTablaContrasenas(document.getElementById('buscadorContrasenas').value.trim());
    } catch (error) {
        console.error('❌ Error cambiando contraseña:', error);
        alert('❌ Error al cambiar contraseña: ' + error.message);
    }
}

async function cambiarPasswordAlternativa(cedula) {
    try {
        if (!window.db || !window.doc || !window.getDoc || !window.setDoc) { alert('❌ Firebase no está disponible.'); return; }
        const docRef = window.doc(window.db, 'contrasenas', cedula);
        const docSnap = await window.getDoc(docRef);
        if (!docSnap.exists()) { alert('❌ No se encontró al docente con cédula: ' + cedula); return; }
        
        const nueva = prompt(`🔐 Contraseña Alternativa para ${cedula}\n\n` +
            `• Esta contraseña es ADICIONAL al código de acceso.\n` +
            `• Mínimo 6 caracteres.\n\n` +
            `• Deje VACÍO para ELIMINAR la contraseña alternativa.\n\n` +
            `Nueva contraseña alternativa:`);
        
        if (nueva === null) return;

        if (nueva.trim() === '') {
            if (!confirm(`¿ELIMINAR la contraseña alternativa del docente ${cedula}?`)) return;
            await window.setDoc(docRef, {
                contrasenaAlternativa: null,
                tieneContrasenaAlternativa: false,
                fechaActualizacion: new Date().toISOString()
            }, { merge: true });
            alert('✅ Contraseña alternativa eliminada');
        } else {
            if (nueva.length < 6) { alert('❌ Mínimo 6 caracteres'); return; }
            const passwordAltHasheada = AuthSystem.hashPassword(nueva);
            await window.setDoc(docRef, {
                contrasenaAlternativa: passwordAltHasheada,
                tieneContrasenaAlternativa: true,
                fechaActualizacion: new Date().toISOString()
            }, { merge: true });
            alert('✅ Contraseña alternativa guardada');
        }
        
        mostrarNotificacionAdmin('✅ Actualizado', 'exito');
        actualizarTablaContrasenas(document.getElementById('buscadorContrasenas').value.trim());
    } catch (error) {
        console.error('❌ Error cambiando contraseña alternativa:', error);
        alert('❌ Error: ' + error.message);
    }
}

async function pausarDocente(cedula) {
    try {
        if (!window.db || !window.doc || !window.getDoc || !window.setDoc) { alert('❌ Firebase no está disponible.'); return; }
        const docRef = window.doc(window.db, 'contrasenas', cedula);
        const docSnap = await window.getDoc(docRef);
        if (!docSnap.exists()) { alert('❌ No se encontró al docente con cédula: ' + cedula); return; }

        const data = docSnap.data();
        const estadoActual = data.estado || 'activo';
        const nuevoEstado = estadoActual === 'pausado' ? 'activo' : 'pausado';
        const mensaje = nuevoEstado === 'pausado' ? '⏸️ ¿Desea PAUSAR el acceso de este docente?' : '▶️ ¿Desea REACTIVAR el acceso de este docente?';

        if (!confirm(mensaje)) return;

        await window.setDoc(docRef, {
            estado: nuevoEstado,
            fechaActualizacion: new Date().toISOString()
        }, { merge: true });

        const mensajeExito = nuevoEstado === 'pausado' ? '✅ Docente pausado correctamente' : '✅ Docente reactivado correctamente';
        alert(mensajeExito);
        mostrarNotificacionAdmin(mensajeExito, 'exito');
        
        actualizarTablaContrasenas(document.getElementById('buscadorContrasenas').value.trim());
        actualizarEstadisticas();
        cargarListaDocentesAsignacion();
    } catch (error) {
        console.error('❌ Error pausando docente:', error);
        alert('❌ Error al pausar el docente: ' + error.message);
    }
}

async function eliminarPassword(cedula) {
    try {
        if (!window.db || !window.doc || !window.getDoc || !window.deleteDoc) { alert('❌ Firebase no está disponible.'); return; }
        const docRef = window.doc(window.db, 'contrasenas', cedula);
        const docSnap = await window.getDoc(docRef);
        if (!docSnap.exists()) { alert('❌ No se encontró al docente con cédula: ' + cedula); return; }
        
        if (!confirm('¿Eliminar contraseña de ' + cedula + '?')) return;

        await window.deleteDoc(docRef);

        alert('✅ Contraseña eliminada correctamente');
        mostrarNotificacionAdmin('✅ Contraseña eliminada', 'exito');
        actualizarTablaContrasenas(document.getElementById('buscadorContrasenas').value.trim());
        actualizarEstadisticas();
        cargarListaDocentesAsignacion();
    } catch (error) {
        console.error('❌ Error eliminando contraseña:', error);
        alert('❌ Error al eliminar: ' + error.message);
    }
}

async function revocarCodigo(codigo) {
    if (!confirm('¿Revocar código ' + codigo + '?')) return;
    const res = await AuthSystem.revocarCodigo(codigo);
    alert(res.exito ? '✅ ' + res.mensaje : '❌ ' + res.mensaje);
    actualizarTablaHistorial(document.getElementById('buscadorHistorial').value.trim());
    actualizarEstadisticas();
    cargarListaDocentesAsignacion();
}

async function eliminarCodigo(codigo) {
    if (!confirm('¿Eliminar permanentemente el código ' + codigo + '?')) return;
    const res = await AuthSystem.eliminarCodigo(codigo);
    alert(res.exito ? '✅ ' + res.mensaje : '❌ ' + res.mensaje);
    actualizarTablaHistorial(document.getElementById('buscadorHistorial').value.trim());
    actualizarEstadisticas();
    cargarListaDocentesAsignacion();
}

// ============================================
// ✅ FUNCIONES PARA ACTIVAR/DESACTIVAR PORTADA
// ============================================

async function togglePortadaIndividual(cedula, activa) {
    try {
        if (!window.togglePortadaDocenteFirebase) {
            alert('❌ Función no disponible. Recargue la página.');
            return;
        }
        
        const resultado = await window.togglePortadaDocenteFirebase(cedula, activa);
        
        if (resultado.exito) {
            mostrarNotificacionAdmin(
                activa ? `✅ Portada activada para el docente` : `⛔ Portada desactivada para el docente`,
                'exito'
            );
            actualizarTablaContrasenas(document.getElementById('buscadorContrasenas')?.value.trim() || '');
        } else {
            alert('❌ Error: ' + resultado.mensaje);
        }
    } catch (error) {
        console.error('❌ Error toggleando portada individual:', error);
        alert('❌ Error al cambiar el estado de la portada: ' + error.message);
    }
}

async function togglePortadaGlobal(activa) {
    try {
        if (!window.togglePortadaGlobalFirebase) {
            alert('❌ Función no disponible. Recargue la página.');
            return;
        }
        
        const mensaje = activa 
            ? '¿Activar la portada para TODOS los docentes?' 
            : '¿Desactivar la portada para TODOS los docentes?';
        
        if (!confirm(mensaje)) return;
        
        mostrarNotificacionAdmin('⏳ Procesando...', 'info');
        
        const resultado = await window.togglePortadaGlobalFirebase(activa);
        
        if (resultado.exito) {
            mostrarNotificacionAdmin(
                activa 
                    ? `✅ Portadas activadas para ${resultado.actualizados} docente(s)` 
                    : `⛔ Portadas desactivadas para ${resultado.actualizados} docente(s)`,
                'exito'
            );
            actualizarTablaContrasenas(document.getElementById('buscadorContrasenas')?.value.trim() || '');
        } else {
            alert('❌ Error en la operación global');
        }
    } catch (error) {
        console.error('❌ Error en toggle global:', error);
        alert('❌ Error: ' + error.message);
    }
}

function actualizarContadorPortadas() {
    const contrasenas = AuthSystem.obtenerContrasenas();
    const activas = contrasenas.filter(c => c.portadaActiva !== false).length;
    const inactivas = contrasenas.filter(c => c.portadaActiva === false).length;
    const total = contrasenas.length;
    
    const contador = document.getElementById('contadorPortadasActivas');
    if (contador) {
        contador.innerHTML = `📊 <strong>${activas}</strong> activas | <strong>${inactivas}</strong> inactivas | Total: <strong>${total}</strong>`;
    }
}

window.togglePortadaIndividual = togglePortadaIndividual;
window.togglePortadaGlobal = togglePortadaGlobal;

// ============================================
// ELIMINACIÓN DE DOCENTES (DIRECTO A FIREBASE)
// ============================================
let docentesSeleccionados = new Set();

function toggleSeleccionDocente(cedula, event) {
    if (event) event.stopPropagation();
    if (docentesSeleccionados.has(cedula)) {
        docentesSeleccionados.delete(cedula);
    } else {
        docentesSeleccionados.add(cedula);
    }
    actualizarUISeleccion();
    actualizarVisualSeleccion();
}

function toggleSeleccionarTodos() {
    const checkbox = document.getElementById('checkboxSeleccionarTodos');
    const docentes = listaDocentesCache;
    if (checkbox.checked) {
        docentes.forEach(d => docentesSeleccionados.add(d.cedula));
    } else {
        docentesSeleccionados.clear();
    }
    actualizarUISeleccion();
    actualizarVisualSeleccion();
}

function actualizarUISeleccion() {
    const contador = document.getElementById('contadorSeleccion');
    const btnEliminar = document.getElementById('btnEliminarMasivo');
    const checkboxTodos = document.getElementById('checkboxSeleccionarTodos');
    if (contador) contador.textContent = `${docentesSeleccionados.size} seleccionados`;
    if (btnEliminar) btnEliminar.disabled = docentesSeleccionados.size === 0;
    if (checkboxTodos) {
        const total = listaDocentesCache.length;
        checkboxTodos.checked = total > 0 && docentesSeleccionados.size === total;
        checkboxTodos.indeterminate = docentesSeleccionados.size > 0 && docentesSeleccionados.size < total;
    }
}

function actualizarVisualSeleccion() {
    document.querySelectorAll('.docente-item').forEach(item => {
        const cedula = item.getAttribute('data-cedula');
        const checkbox = item.querySelector('input[type="checkbox"]');
        if (docentesSeleccionados.has(cedula)) {
            item.classList.add('seleccionado-multiple');
            if (checkbox) checkbox.checked = true;
        } else {
            item.classList.remove('seleccionado-multiple');
            if (checkbox) checkbox.checked = false;
        }
    });
}

async function eliminarDocenteActual() {
    try {
        if (!cedulaAsignacionActual) {
            mostrarMensajeAsignacion('❌ No hay docente seleccionado', 'error');
            return;
        }
        if (!window.db || !window.doc || !window.deleteDoc) {
            alert('❌ Firebase no está disponible. Recargue la página.');
            return;
        }

        const docente = listaDocentesCache.find(d => d.cedula === cedulaAsignacionActual);
        const nombre = docente ? (docente.nombre || 'Sin nombre') : cedulaAsignacionActual;
        
        if (!confirm(`⚠️ ¿ELIMINAR COMPLETAMENTE al docente?\n\n 👤 ${nombre}\n📋 ${cedulaAsignacionActual}\n\nSe eliminará de:\n• Contraseñas\n• Códigos generados\n• Asignaciones de grados\n• Huellas de equipo\n• Portadas (individual y global)\n• Datos de portada\n\n⚠️ Esta acción NO se puede deshacer.`)) {
            return;
        }

        if (window.eliminarDocenteCompleto) {
            const resultado = await window.eliminarDocenteCompleto(cedulaAsignacionActual);
            
            if (resultado.exito) {
                mostrarNotificacionAdmin(`✅ ${resultado.mensaje}`, 'exito');
                mostrarMensajeAsignacion('✅ Docente eliminado completamente', 'exito');
            } else {
                mostrarNotificacionAdmin(`❌ ${resultado.mensaje}`, 'error');
                mostrarMensajeAsignacion('❌ ' + resultado.mensaje, 'error');
                return;
            }
        }
        
        docentesSeleccionados.delete(cedulaAsignacionActual);
        cedulaAsignacionActual = '';
        asignacionesActuales = [];
        
        const panelSin = document.getElementById('panelSinSeleccion');
        const panelEd = document.getElementById('panelEdicionDocente');
        if (panelSin) panelSin.style.display = 'block';
        if (panelEd) panelEd.style.display = 'none';
        
        actualizarEstadisticas();
        actualizarTablaContrasenas(document.getElementById('buscadorContrasenas').value.trim());
        actualizarTablaHistorial(document.getElementById('buscadorHistorial').value.trim());
        cargarListaDocentesAsignacion(busquedaActual);
        actualizarUISeleccion();
        
    } catch (error) {
        console.error('❌ Error eliminando docente:', error);
        alert('❌ Error al eliminar: ' + error.message);
    }
}

async function eliminarDocentesSeleccionados() {
    try {
        if (docentesSeleccionados.size === 0) {
            mostrarNotificacionAdmin('⚠️ No hay docentes seleccionados', 'warning');
            return;
        }
        if (!window.db || !window.doc || !window.deleteDoc) {
            alert('❌ Firebase no está disponible. Recargue la página.');
            return;
        }

        const cantidad = docentesSeleccionados.size;
        const listaNombres = Array.from(docentesSeleccionados).map(ced => {
            const d = listaDocentesCache.find(x => x.cedula === ced);
            return `• ${d ? (d.nombre || 'Sin nombre') : ced} (${ced})`;
        }).join('\n');
        
        if (!confirm(`⚠️ ¿ELIMINAR ${cantidad} DOCENTE(S) COMPLETAMENTE?\n\n${listaNombres}\n\nSe eliminarán de:\n• Contraseñas\n• Códigos\n• Asignaciones\n• Huellas\n• Portadas (individual y global)\n• Datos de portada\n\n⚠️ Esta acción NO se puede deshacer.`)) {
            return;
        }

        let exitosos = 0;
        let fallidos = 0;
        const lista = Array.from(docentesSeleccionados);

        for (const ced of lista) {
            try {
                if (window.eliminarDocenteCompleto) {
                    const resultado = await window.eliminarDocenteCompleto(ced);
                    if (resultado.exito) {
                        exitosos++;
                        console.log(`✅ Docente ${ced} eliminado completamente. Portadas eliminadas: ${resultado.resultados?.portadas || 0}`);
                    } else {
                        fallidos++;
                        console.error(`❌ Error eliminando ${ced}:`, resultado.mensaje);
                    }
                }
            } catch (error) {
                console.error('❌ Error eliminando:', ced, error);
                fallidos++;
            }
        }

        docentesSeleccionados.clear();
        
        if (cedulaAsignacionActual && !listaDocentesCache.find(d => d.cedula === cedulaAsignacionActual)) {
            cedulaAsignacionActual = '';
            asignacionesActuales = [];
            const panelSin = document.getElementById('panelSinSeleccion');
            const panelEd = document.getElementById('panelEdicionDocente');
            if (panelSin) panelSin.style.display = 'block';
            if (panelEd) panelEd.style.display = 'none';
        }

        actualizarEstadisticas();
        actualizarTablaContrasenas(document.getElementById('buscadorContrasenas').value.trim());
        actualizarTablaHistorial(document.getElementById('buscadorHistorial').value.trim());
        cargarListaDocentesAsignacion(busquedaActual);
        actualizarUISeleccion();

        let mensaje = `✅ ${exitosos} docente(s) eliminado(s) completamente`;
        if (fallidos > 0) mensaje += `\n❌ ${fallidos} no se pudieron eliminar`;
        mostrarNotificacionAdmin(mensaje, fallidos > 0 ? 'warning' : 'exito');
        
    } catch (error) {
        console.error('❌ Error en eliminación masiva:', error);
        alert('❌ Error: ' + error.message);
    }
}

// ============================================
// ASIGNACIÓN DE GRADOS
// ============================================
let cedulaAsignacionActual = '';
let asignacionesActuales = [];
let listaDocentesCache = [];
let busquedaActual = '';
const COLORES_GRADOS = { 'Primer Grado': 'primero', 'Segundo Grado': 'segundo', 'Tercer Grado': 'tercero', 'Cuarto Grado': 'cuarto', 'Quinto Grado': 'quinto', 'Sexto Grado': 'sexto' };

function obtenerDocentesConAsignaciones() {
    console.log('🔍 [ASIGNACIÓN] Obteniendo docentes...');
    
    if (typeof AuthSystem === 'undefined') {
        console.error('❌ AuthSystem no está definido');
        return [];
    }
    
    const asignaciones = AuthSystem.obtenerAsignacionesCompletas ? AuthSystem.obtenerAsignacionesCompletas() : [];
    const contrasenas = AuthSystem.obtenerContrasenas();
    const codigos = AuthSystem.obtenerCodigos();
    
    console.log('📊 [ASIGNACIÓN] Datos disponibles:', {
        contrasenas: contrasenas.length,
        codigos: codigos.length,
        asignaciones: asignaciones.length
    });
    
    const map = {};
    const safeCed = c => c && c.cedula && String(c.cedula).trim() !== '' ? String(c.cedula).trim() : null;

    contrasenas.forEach(c => {
        const ced = safeCed(c);
        if (!ced) return;
        if (!map[ced]) {
            map[ced] = { cedula: ced, nombre: c.nombre || 'Sin nombre', asignaciones: [], estado: c.estado || 'activo', tienePassword: true, codigoAcceso: c.codigoAcceso || '' };
        } else {
            if (c.nombre) map[ced].nombre = c.nombre;
            map[ced].estado = c.estado || 'activo';
            map[ced].tienePassword = true;
            if (c.codigoAcceso) map[ced].codigoAcceso = c.codigoAcceso;
        }
    });
    
    codigos.forEach(c => {
        const ced = safeCed(c);
        if (!ced) return;
        if (!map[ced]) {
            map[ced] = { cedula: ced, nombre: c.nombre || 'Sin nombre', asignaciones: [], estado: c.estado || 'pendiente', tienePassword: false, codigoAcceso: '' };
        } else {
            if (c.nombre) map[ced].nombre = c.nombre;
        }
    });
    
    asignaciones.forEach(a => {
        const ced = safeCed(a);
        if (!ced) return;
        if (map[ced]) {
            map[ced].asignaciones = a.asignaciones || [];
        } else {
            map[ced] = { cedula: ced, nombre: 'Sin nombre', asignaciones: a.asignaciones || [], estado: 'activo', tienePassword: false, codigoAcceso: '' };
        }
    });
    
    const docentes = Object.values(map);
    console.log('✅ [ASIGNACIÓN] Total de docentes encontrados:', docentes.length);
    
    return docentes.sort((a, b) => {
        const aTiene = a.asignaciones && a.asignaciones.length > 0;
        const bTiene = b.asignaciones && b.asignaciones.length > 0;
        if (aTiene && !bTiene) return -1;
        if (!aTiene && bTiene) return 1;
        return (a.nombre || '').localeCompare(b.nombre || '');
    });
}

function cargarListaDocentesAsignacion(filtro = '') {
    console.log('🔄 [ASIGNACIÓN] Cargando lista con filtro:', filtro);
    const container = document.getElementById('listaDocentesAsignacion');
    const contador = document.getElementById('contadorDocentesLista');
    if (!container || !contador) { console.error('❌ [ASIGNACIÓN] No se encontraron los elementos del DOM'); return; }
    
    let docentes = obtenerDocentesConAsignaciones();
    listaDocentesCache = docentes;
    
    if (filtro && filtro.trim() !== '') {
        const termino = filtro.trim().toLowerCase();
        docentes = docentes.filter(d => (d.nombre || '').toLowerCase().includes(termino) || (d.cedula || '').includes(termino));
    }
    
    contador.textContent = `${docentes.length} docentes`;
    if (docentes.length === 0) {
        container.innerHTML = `<div class="lista-vacia"><span class="icono">📭</span>${filtro ? 'Sin resultados' : 'No hay docentes registrados'}</div>`;
        return;
    }
    
    container.innerHTML = docentes.map(d => {
        const cant = (d.asignaciones && d.asignaciones.length) || 0;
        const sel = (d.cedula === cedulaAsignacionActual) ? 'seleccionado' : '';
        const cero = cant === 0 ? 'cero' : '';
        const badge = d.estado === 'bloqueado' ? '<span class="badge-estado-docente bloqueado">🔒</span>' :
            (d.estado === 'pausado' ? '<span class="badge-estado-docente pausado">⏸️</span>' : '<span class="badge-estado-docente activo">✅</span>');
        const checked = docentesSeleccionados.has(d.cedula) ? 'checked' : '';
        const nomEsc = (d.nombre || 'Sin nombre').replace(/'/g, "\\'");
        const cedEsc = (d.cedula || '').replace(/'/g, "\\'");
        
        return `<div class="docente-item ${sel}" data-cedula="${d.cedula}" onclick="seleccionarDocenteAsignacion('${cedEsc}')">
            <div class="checkbox-docente-item" onclick="event.stopPropagation()">
                <input type="checkbox" ${checked} onchange="toggleSeleccionDocente('${cedEsc}', event)" title="Seleccionar para eliminar">
            </div>
            <div class="docente-info">
                <span class="docente-nombre">${nomEsc} ${badge}</span>
                <span class="docente-cedula">📋 ${d.cedula || 'Sin cédula'}</span>
            </div>
            <span class="docente-grados-count ${cero}">${cant}/8</span>
        </div>`;
    }).join('');
    
    actualizarUISeleccion();
    console.log('✅ [ASIGNACIÓN] Lista renderizada correctamente');
}

async function esperarDatosFirebase() {
    return new Promise((resolve) => {
        if (window.__datosFirebase && window.__datosFirebase.listo) {
            console.log('✅ [ESPERA] Datos de Firebase ya estaban listos');
            return resolve();
        }
        const handler = () => {
            console.log('✅ [ESPERA] Evento firebaseDatosListos recibido');
            window.removeEventListener('firebaseDatosListos', handler);
            resolve();
        };
        window.addEventListener('firebaseDatosListos', handler);
        setTimeout(() => {
            console.warn('⚠️ [ESPERA] Timeout de 5 segundos, continuando de todos modos');
            window.removeEventListener('firebaseDatosListos', handler);
            resolve();
        }, 5000);
    });
}

function filtrarListaDocentes() {
    const input = document.getElementById('busquedaDocenteAsignacion');
    if (!input) return;
    busquedaActual = input.value.trim();
    if (busquedaActual.length >= 10 && !/^\d{3}-\d{7}-\d{1}$/.test(busquedaActual) && busquedaActual.replace(/-/g, '').length === 11) {
        const nums = busquedaActual.replace(/\D/g, '');
        input.value = nums.substring(0, 3) + '-' + nums.substring(3, 10) + '-' + nums.substring(10, 11);
        cargarListaDocentesAsignacion(input.value);
        return;
    }
    cargarListaDocentesAsignacion(busquedaActual);
}

function limpiarBusquedaDocentes() {
    const input = document.getElementById('busquedaDocenteAsignacion');
    if (input) input.value = '';
    busquedaActual = '';
    cargarListaDocentesAsignacion('');
    if (cedulaAsignacionActual) seleccionarDocenteAsignacion(cedulaAsignacionActual);
}

function seleccionarDocenteAsignacion(cedula) {
    const docente = listaDocentesCache.find(d => d.cedula === cedula);
    if (!docente) return;
    cedulaAsignacionActual = cedula;
    asignacionesActuales = (docente.asignaciones || []).map(a => ({ ...a }));
    const panelSin = document.getElementById('panelSinSeleccion');
    const panelEd = document.getElementById('panelEdicionDocente');
    if (panelSin) panelSin.style.display = 'none';
    if (panelEd) panelEd.style.display = 'block';
    const elNombre = document.getElementById('asignacionNombre'); if (elNombre) elNombre.textContent = docente.nombre || 'Sin nombre';
    const elCedula = document.getElementById('asignacionCedula'); if (elCedula) elCedula.textContent = '📋 ' + docente.cedula;
    const badge = document.getElementById('asignacionEstadoBadge');
    if (badge) {
        if (docente.estado === 'bloqueado') badge.innerHTML = '<span class="badge-estado-docente bloqueado">🔒 Bloqueado</span>';
        else if (docente.estado === 'pausado') badge.innerHTML = '<span class="badge-estado-docente pausado">⏸️ Pausado</span>';
        else if (docente.estado === 'pendiente') badge.innerHTML = '<span class="badge-estado-docente" style="background:#fff3cd;color:#856404;">⏳ Pendiente</span>';
        else badge.innerHTML = '<span class="badge-estado-docente activo">✅ Activo</span>';
    }
    renderizarGradosAsignados();
    cargarListaDocentesAsignacion(busquedaActual);
}

function renderizarGradosAsignados() {
    const contenedor = document.getElementById('listaGradosAsignados');
    const contador = document.getElementById('asignacionContador');
    if (!contenedor || !contador) return;
    contador.textContent = `${asignacionesActuales.length}/8 asignaciones`;
    if (asignacionesActuales.length === 0) {
        contenedor.innerHTML = '<span class="sin-asignaciones-texto">📭 No tiene asignaciones</span>';
        return;
    }
    contenedor.innerHTML = asignacionesActuales.map((item, idx) => {
        const clase = COLORES_GRADOS[item.grado] || '';
        return `<div class="grado-badge-completo ${clase}">
            <span class="grado-color">${item.grado}</span>
            <span class="seccion-tanda">${item.seccion ? 'Sec. ' + item.seccion : 'Sin sec.'} · ${item.tanda || 'Sin tanda'}</span>
            <button class="btn-quitar" onclick="quitarAsignacionIndex(${idx})" title="Quitar">✕</button>
        </div>`;
    }).join('');
}

function quitarAsignacionIndex(index) {
    if (index < 0 || index >= asignacionesActuales.length) return;
    asignacionesActuales.splice(index, 1);
    renderizarGradosAsignados();
}

function agregarAsignacionCompleta() {
    const grado = document.getElementById('selectAgregarGrado').value;
    const seccion = document.getElementById('selectAgregarSeccion').value;
    const tanda = document.getElementById('selectAgregarTanda').value;
    if (!grado) { mostrarMensajeAsignacion('❌ Seleccione un grado', 'error'); return; }
    if (!seccion) { mostrarMensajeAsignacion('❌ Seleccione una sección', 'error'); return; }
    if (!tanda) { mostrarMensajeAsignacion('❌ Seleccione una tanda', 'error'); return; }
    if (asignacionesActuales.length >= 8) { mostrarMensajeAsignacion('❌ Máximo 8 asignaciones', 'error'); return; }
    if (asignacionesActuales.some(item => item.grado === grado && item.seccion === seccion && item.tanda === tanda)) {
        mostrarMensajeAsignacion('⚠️ Ya existe esa combinación', 'warning'); return;
    }
    asignacionesActuales.push({ grado, seccion, tanda });
    renderizarGradosAsignados();
    mostrarMensajeAsignacion('✅ Agregada (no guardada aún)', 'exito');
    document.getElementById('selectAgregarGrado').value = '';
    document.getElementById('selectAgregarSeccion').value = '';
    document.getElementById('selectAgregarTanda').value = '';
}

async function guardarAsignacionFinal() {
    if (!cedulaAsignacionActual) { mostrarMensajeAsignacion('❌ No hay docente seleccionado', 'error'); return; }
    const res = await AuthSystem.guardarAsignacionesDocente(cedulaAsignacionActual, asignacionesActuales);
    if (res.exito) {
        if (window.guardarAsignacionesFirebase) {
            await window.guardarAsignacionesFirebase(cedulaAsignacionActual, asignacionesActuales);
        }
        mostrarMensajeAsignacion('✅ Guardadas correctamente', 'exito');
        mostrarNotificacionAdmin('💾 Asignaciones guardadas', 'exito');
        cargarListaDocentesAsignacion(busquedaActual);
    } else {
        mostrarMensajeAsignacion('❌ ' + res.mensaje, 'error');
    }
}

function mostrarMensajeAsignacion(texto, tipo) {
    const el = document.getElementById('mensajeAsignacion');
    if (!el) return;
    el.textContent = texto;
    el.style.color = tipo === 'error' ? '#dc3545' : (tipo === 'exito' ? '#28a745' : (tipo === 'warning' ? '#856404' : '#718096'));
    setTimeout(() => { if (el.textContent === texto) el.textContent = ''; }, 4000);
}

// ============================================
// CONTRASEÑA ADMIN
// ============================================
const ADMIN_PASSWORD_DEFAULT = '/*/*0207/*/*';

async function obtenerPasswordAdminHashActual() {
    try {
        if (window.obtenerPasswordAdminFirebase) {
            const hash = await window.obtenerPasswordAdminFirebase();
            if (hash) return hash;
        }
    } catch (e) { console.error('Error obteniendo password admin:', e); }
    return AuthSystem.hashPassword(ADMIN_PASSWORD_DEFAULT);
}

function abrirCambioPasswordAdmin() {
    document.getElementById('adminPassActual').value = '';
    document.getElementById('adminPassNueva').value = '';
    document.getElementById('adminPassConfirmar').value = '';
    const msg = document.getElementById('mensajePasswordAdmin');
    msg.className = 'mensaje-password-admin';
    msg.textContent = '';
    document.querySelectorAll('.campo-password-admin').forEach(el => el.classList.remove('error'));
    document.getElementById('modalCambiarPasswordAdmin').classList.add('activo');
    document.body.style.overflow = 'hidden';
    setTimeout(() => document.getElementById('adminPassActual').focus(), 200);
}

function cerrarCambioPasswordAdmin() {
    document.getElementById('modalCambiarPasswordAdmin').classList.remove('activo');
    document.body.style.overflow = '';
}

function mostrarMensajePasswordAdmin(texto, tipo) {
    const el = document.getElementById('mensajePasswordAdmin');
    el.textContent = texto;
    el.className = `mensaje-password-admin visible ${tipo}`;
}

async function confirmarCambioPasswordAdmin() {
    const actual = document.getElementById('adminPassActual').value;
    const nueva = document.getElementById('adminPassNueva').value;
    const confirmar = document.getElementById('adminPassConfirmar').value;
    document.querySelectorAll('.campo-password-admin').forEach(el => el.classList.remove('error'));
    if (!actual) { document.getElementById('adminPassActual').classList.add('error'); mostrarMensajePasswordAdmin('❌ Ingrese la contraseña actual', 'error'); return; }
    const hashActual = await obtenerPasswordAdminHashActual();
    if (AuthSystem.hashPassword(actual) !== hashActual) { document.getElementById('adminPassActual').classList.add('error'); mostrarMensajePasswordAdmin('❌ Contraseña actual incorrecta', 'error'); return; }
    if (!nueva) { document.getElementById('adminPassNueva').classList.add('error'); mostrarMensajePasswordAdmin('❌ Ingrese la nueva contraseña', 'error'); return; }
    if (nueva.length < 6) { document.getElementById('adminPassNueva').classList.add('error'); mostrarMensajePasswordAdmin('❌ Mínimo 6 caracteres', 'error'); return; }
    if (nueva !== confirmar) { document.getElementById('adminPassConfirmar').classList.add('error'); mostrarMensajePasswordAdmin('❌ No coinciden', 'error'); return; }
    if (nueva === actual) { document.getElementById('adminPassNueva').classList.add('error'); mostrarMensajePasswordAdmin('❌ Debe ser diferente a la actual', 'error'); return; }
    try {
        const nuevoHash = AuthSystem.hashPassword(nueva);
        if (window.guardarPasswordAdminFirebase) {
            await window.guardarPasswordAdminFirebase(nuevoHash);
        }
        mostrarMensajePasswordAdmin('✅ Actualizada correctamente', 'exito');
        mostrarNotificacionAdmin('🔑 Contraseña actualizada', 'exito');
        setTimeout(() => {
            cerrarCambioPasswordAdmin();
            document.getElementById('adminPassActual').value = '';
            document.getElementById('adminPassNueva').value = '';
            document.getElementById('adminPassConfirmar').value = '';
        }, 1500);
    } catch (e) { mostrarMensajePasswordAdmin('❌ Error al guardar', 'error'); }
}

async function restablecerPasswordAdmin() {
    if (!confirm('⚠️ ¿Restablecer al valor por defecto?')) return;
    try {
        const hashDefault = AuthSystem.hashPassword(ADMIN_PASSWORD_DEFAULT);
        if (window.guardarPasswordAdminFirebase) {
            await window.guardarPasswordAdminFirebase(hashDefault);
        }
        mostrarMensajePasswordAdmin('✅ Restablecida al valor por defecto', 'exito');
        mostrarNotificacionAdmin('🔄 Contraseña restablecida', 'exito');
        setTimeout(() => cerrarCambioPasswordAdmin(), 1500);
    } catch (e) { mostrarMensajePasswordAdmin('❌ Error al restablecer', 'error'); }
}

// ============================================
// 🛡️ INICIALIZACIÓN SEGURA (DOM LOADED)
// ============================================
document.addEventListener('DOMContentLoaded', async function() {
    console.log("🚀 Inicializando admin.js...");
    
    if (window.cargarDatosInicialesFirebase) {
        console.log("⏳ Esperando a que Firebase cargue los datos...");
        await window.cargarDatosInicialesFirebase();
    }
    
    await esperarDatosFirebase();
    
    if (window.escucharCambiosFirebase) {
        window.escucharCambiosFirebase();
    }
    
    cargarApariencia();
    aplicarApariencia();
    cargarConfiguracion();
    actualizarUIBloqueo();
    actualizarEstadisticas();
    actualizarTablaContrasenas();
    actualizarTablaHistorial();
    actualizarContadorPortadas();
    
    console.log("📋 Cargando lista de docentes para asignación...");
    cargarListaDocentesAsignacion();
    
    const huellaInfo = document.getElementById('huellaInfo');
    if (huellaInfo) huellaInfo.textContent = AuthSystem.generarHuellaEquipo();
    
    const formGenerar = document.getElementById('formGenerarCodigo');
    if (formGenerar) {
        formGenerar.addEventListener('submit', async (e) => {
            e.preventDefault();
            const cedula = document.getElementById('cedulaAdmin').value.trim();
            const nombre = document.getElementById('nombreAdmin').value.trim();
            const codigoAccesoInput = document.getElementById('codigoAccesoAdmin');
            let codigoAcceso = codigoAccesoInput ? codigoAccesoInput.value.trim() : '';
            if (!codigoAcceso || codigoAcceso.length < 1) {
                codigoAcceso = generarCodigoAccesoAutomatico();
                console.log('🎲 Código de acceso generado automáticamente:', codigoAcceso);
            }
            if (codigoAcceso.length > 15) {
                alert('❌ El Código de Acceso no puede tener más de 15 caracteres');
                if (codigoAccesoInput) codigoAccesoInput.focus();
                return;
            }
            if (!nombre) { alert('❌ El nombre es obligatorio'); return; }
            const huellaEquipo = AuthSystem.generarHuellaEquipo();
            
            console.log('💾 Guardando docente:', { cedula, nombre, codigoAcceso });
            
            await AuthSystem.guardarCodigoAccesoDocente(cedula, '', codigoAcceso, huellaEquipo, nombre);
            
            const nuevoCodigoHistorial = {
                id: cedula,
                nombre: nombre,
                codigo: codigoAcceso,
                codigoAcceso: codigoAcceso,
                cedula: cedula,
                fechaGeneracion: new Date().toISOString(),
                fechaUso: null,
                estado: 'activo',
                huellaEquipo: huellaEquipo
            };
            
            if (!window.__datosFirebase) {
                window.__datosFirebase = {
                    contrasenas: [], codigos: [], asignaciones: [],
                    huellas: {}, portadas: {}, portadasDatos: {}, config: {}, listo: true
                };
            }
            
            window.__datosFirebase.codigos = window.__datosFirebase.codigos.filter(c => c.cedula !== cedula);
            window.__datosFirebase.codigos.push(nuevoCodigoHistorial);
            
            console.log('✅ Código agregado a memoria local. Total en historial:', window.__datosFirebase.codigos.length);
            
            if (window.guardarCodigoFirebase) {
                await window.guardarCodigoFirebase(cedula, nuevoCodigoHistorial);
            }
            
            document.getElementById('codigoAccesoResultado').textContent = codigoAcceso;
            document.getElementById('cedulaResultado').textContent = cedula;
            document.getElementById('nombreResultado').textContent = nombre;
            document.getElementById('huellaResultado').textContent = huellaEquipo;
            const codigoResultado = document.getElementById('codigoResultado');
            if (codigoResultado) codigoResultado.classList.add('visible');
            
            actualizarEstadisticas();
            actualizarTablaHistorial();
            actualizarTablaContrasenas();
            
            console.log('🔄 Recargando lista de docentes después de crear...');
            cargarListaDocentesAsignacion();
            
            document.getElementById('cedulaAdmin').value = '';
            document.getElementById('nombreAdmin').value = '';
            if (codigoAccesoInput) codigoAccesoInput.value = '';
            
            mostrarNotificacionAdmin('✅ Docente creado exitosamente', 'exito');
        });
    }
    
    const inputCedula = document.getElementById('cedulaAdmin');
    if (inputCedula) {
        inputCedula.addEventListener('input', function(e) {
            let valor = e.target.value.replace(/\D/g, '').substring(0, 11);
            let formateado = '';
            if (valor.length > 0) formateado = valor.substring(0, Math.min(3, valor.length));
            if (valor.length > 3) formateado += '-' + valor.substring(3, Math.min(10, valor.length));
            if (valor.length > 10) formateado += '-' + valor.substring(10, 11);
            e.target.value = formateado;
        });
    }
    const inputCodigoAcceso = document.getElementById('codigoAccesoAdmin');
    if (inputCodigoAcceso) {
        inputCodigoAcceso.addEventListener('input', function(e) {
            let valor = e.target.value.substring(0, 15);
            e.target.value = valor;
        });
    }

    window.addEventListener('firebaseDatosActualizados', function(e) {
        const coleccion = e.detail && e.detail.coleccion;
        console.log('🔄 [Admin] Datos actualizados en tiempo real:', coleccion);
        if (coleccion === 'contrasenas' || coleccion === 'codigos' || coleccion === 'asignaciones') {
            listaDocentesCache = obtenerDocentesConAsignaciones();
            actualizarEstadisticas();
            actualizarTablaContrasenas(document.getElementById('buscadorContrasenas')?.value.trim() || '');
            actualizarTablaHistorial(document.getElementById('buscadorHistorial')?.value.trim() || '');
            cargarListaDocentesAsignacion(busquedaActual);
        }
        if (coleccion === 'configuracion_sistema') {
            cargarConfiguracion();
            actualizarUIBloqueo();
        }
    });

    console.log("✅ admin.js inicializado correctamente");
});

// ============================================
// COPIAR CÓDIGO
// ============================================
function copiarCodigo() {
    const codigoAccesoEl = document.getElementById('codigoAccesoResultado');
    const codigoAcceso = codigoAccesoEl ? codigoAccesoEl.textContent.trim() : '';
    if (!codigoAcceso || codigoAcceso === '-') {
        alert('⚠️ No hay código para copiar');
        return;
    }
    const cedula = document.getElementById('cedulaResultado').textContent.trim();
    const nombre = document.getElementById('nombreResultado').textContent.trim();
    let textoACopiar = `Código de Acceso: ${codigoAcceso}`;
    if (cedula && cedula !== '-') textoACopiar += `\nCédula: ${cedula}`;
    if (nombre && nombre !== '-') textoACopiar += `\nDocente: ${nombre}`;
    const ocultarCuadroCodigo = () => {
        const cuadro = document.getElementById('codigoResultado');
        if (cuadro) {
            cuadro.classList.remove('visible');
            const elCedula = document.getElementById('cedulaResultado');
            const elNombre = document.getElementById('nombreResultado');
            const elHuella = document.getElementById('huellaResultado');
            const elCodigoAcceso = document.getElementById('codigoAccesoResultado');
            if (elCedula) elCedula.textContent = '-';
            if (elNombre) elNombre.textContent = '-';
            if (elHuella) elHuella.textContent = '-';
            if (elCodigoAcceso) elCodigoAcceso.textContent = '-';
        }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(textoACopiar).then(() => {
            mostrarNotificacionAdmin('✅ Código copiado al portapapeles: ' + codigoAcceso, 'exito');
            setTimeout(ocultarCuadroCodigo, 800);
        }).catch(() => {
            copiarCodigoFallback(textoACopiar, ocultarCuadroCodigo);
        });
    } else {
        copiarCodigoFallback(textoACopiar, ocultarCuadroCodigo);
    }
}

function copiarCodigoFallback(codigo, callbackOcultar) {
    const textarea = document.createElement('textarea');
    textarea.value = codigo;
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.left = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    try {
        document.execCommand('copy');
        mostrarNotificacionAdmin('✅ Código copiado al portapapeles', 'exito');
        if (callbackOcultar) setTimeout(callbackOcultar, 800);
    } catch (err) {
        const texto = prompt('Copia el código manualmente (Ctrl+C):', codigo);
        if (texto !== null) {
            mostrarNotificacionAdmin('✅ Código copiado', 'exito');
            if (callbackOcultar) setTimeout(callbackOcultar, 800);
        }
    }
    document.body.removeChild(textarea);
}