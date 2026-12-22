/* ============================================
ADMIN.JS - VERSIÓN CORREGIDA Y ESTABLE
✅ ELIMINACIÓN COMPLETA EN LOCAL + FIREBASE
✅ GUARDADO DE GRADOS CON AWAIT CORRECTO
✅ VALIDACIÓN DE CÉDULAS NULAS EN LISTA
✅ SINCRONIZACIÓN DE CONTRASEÑA ADMIN A FIRESTORE
============================================ */

// ============================================
// CONFIGURACIÓN DE APARIENCIA (localStorage)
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
        if (guardado) configApariencia = { ...configApariencia, ...JSON.parse(guardado) };
    } catch (e) { console.error('Error cargando apariencia:', e); }
}

function guardarApariencia() {
    try { localStorage.setItem(APARIENCIA_KEY, JSON.stringify(configApariencia)); } 
    catch (e) { console.error('Error guardando apariencia:', e); }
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

    // Sincronizar inputs UI
    const syncVal = (id, val) => { const el = document.getElementById(id); if(el) el.value = val; };
    const syncCheck = (id, checked) => { const el = document.getElementById(id); if(el) el.checked = checked; };
    const syncText = (id, text) => { const el = document.getElementById(id); if(el) el.textContent = text; };

    syncCheck('aparienciaOscuro', configApariencia.modoOscuro);
    syncText('aparienciaOscuroLabel', configApariencia.modoOscuro ? 'Activo' : 'Inactivo');
    syncCheck('toggleTemaOscuro2', configApariencia.modoOscuro);
    syncText('toggleTemaOscuroLabel2', configApariencia.modoOscuro ? 'Activo' : 'Inactivo');
    
    syncVal('aparienciaFondo', configApariencia.colorFondo);
    syncVal('aparienciaTexto', configApariencia.colorTexto);
    syncVal('aparienciaPrincipal', configApariencia.colorPrincipal);
    syncVal('aparienciaFuente', configApariencia.tamanoFuente);
}

function aplicarModoOscuro(activado) {
    configApariencia.modoOscuro = activado;
    guardarApariencia();
    aplicarApariencia();
    mostrarNotificacionAdmin(activado ? '🌙 Modo oscuro activado' : '☀️ Modo claro activado', 'info');
}

function aplicarColorFondo(color) { configApariencia.colorFondo = color; if(!configApariencia.modoOscuro) document.documentElement.style.setProperty('--color-fondo', color); guardarApariencia(); }
function aplicarColorTexto(color) { configApariencia.colorTexto = color; if(!configApariencia.modoOscuro) document.documentElement.style.setProperty('--color-texto', color); guardarApariencia(); }
function aplicarColorPrincipal(color) { configApariencia.colorPrincipal = color; document.documentElement.style.setProperty('--color-principal', color); guardarApariencia(); }
function aplicarTamanoFuente(tamano) { configApariencia.tamanoFuente = tamano; document.documentElement.style.setProperty('--tamano-fuente', tamano+'px'); document.body.style.fontSize = tamano+'px'; guardarApariencia(); }

function guardarConfigApariencia() { guardarApariencia(); aplicarApariencia(); mostrarNotificacionAdmin('✅ Apariencia guardada', 'exito'); cerrarModalConfig('modalApariencia'); }
function resetearApariencia() {
    if (!confirm('¿Restablecer apariencia?')) return;
    configApariencia = { modoOscuro: false, colorFondo: '#f0f4f8', colorTexto: '#1a202c', colorPrincipal: '#002D62', tamanoFuente: '14' };
    guardarApariencia(); aplicarApariencia(); mostrarNotificacionAdmin('🔄 Apariencia restablecida', 'exito');
}
function toggleTemaOscuro2() { const t = document.getElementById('toggleTemaOscuro2'); if(t) aplicarModoOscuro(t.checked); }

// ============================================
// CONFIGURACIÓN GENERAL Y BLOQUEO
// ============================================
let configActual = {};
const CONFIG_DEFAULT = { bloqueoCampos: false, temaOscuro: false, notificaciones: false };

async function cargarConfiguracion() {
    try {
        const estado = (window.__datosFirebase?.config?.estado) || {};
        configActual = { ...CONFIG_DEFAULT, ...estado };
    } catch (e) { configActual = { ...CONFIG_DEFAULT }; }
}

async function toggleDesbloqueo() {
    configActual.bloqueoCampos = !configActual.bloqueoCampos;
    actualizarUIBloqueo();
    
    try {
        // Guardar en Firestore
        if (window.guardarConfigSistemaFirebase) {
            await window.guardarConfigSistemaFirebase('estado', {
                bloqueado: configActual.bloqueoCampos,
                fechaCambio: new Date().toISOString()
            });
        }
        // Espejo local rápido
        localStorage.setItem('minerd_bloqueo_campos', JSON.stringify({
            bloqueado: configActual.bloqueoCampos, timestamp: new Date().toISOString()
        }));
    } catch (e) {
        console.error('❌ Error guardando bloqueo:', e);
        mostrarNotificacionAdmin('❌ Error al conectar con Firebase', 'error');
        return;
    }
    mostrarNotificacionAdmin(
        configActual.bloqueoCampos ? '🔒 MANTENIMIENTO ACTIVADO' : '🔓 SISTEMA DESBLOQUEADO',
        configActual.bloqueoCampos ? 'warning' : 'exito'
    );
}

function actualizarUIBloqueo() {
    const btn = document.getElementById('btnDesbloqueo');
    const txt = document.getElementById('estadoBloqueoTexto');
    if (!btn || !txt) return;
    
    if (configActual.bloqueoCampos) {
        btn.textContent = '🔓 DESBLOQUEAR CAMPOS';
        btn.className = 'btn-desbloqueo desbloqueado';
        txt.innerHTML = '🔒 BLOQUEADO';
        txt.style.color = '#dc3545';
    } else {
        btn.textContent = '🔒 BLOQUEAR CAMPOS';
        btn.className = 'btn-desbloqueo';
        txt.innerHTML = '🔓 DESBLOQUEADO';
        txt.style.color = '#28a745';
    }
}

// ============================================
// MODALES Y UTILIDADES
// ============================================
function abrirModalConfig(id) { 
    const m = document.getElementById(id); 
    if(m) { m.classList.add('activo'); document.body.style.overflow='hidden'; } 
}
function cerrarModalConfig(id) { 
    const m = document.getElementById(id); 
    if(m) { m.classList.remove('activo'); document.body.style.overflow=''; } 
}

document.addEventListener('keydown', e => {
    if (e.key === 'Escape') document.querySelectorAll('.modal-config.activo').forEach(m => { m.classList.remove('activo'); document.body.style.overflow=''; });
});
document.querySelectorAll('.modal-config').forEach(m => {
    m.addEventListener('click', e => { if(e.target===m) { m.classList.remove('activo'); document.body.style.overflow=''; } });
});

function mostrarNotificacionAdmin(texto, tipo) {
    const ant = document.querySelector('.mensaje-flotante-admin');
    if (ant) ant.remove();
    const msg = document.createElement('div');
    msg.className = `mensaje-flotante-admin ${tipo} mostrar`;
    msg.textContent = texto;
    document.body.appendChild(msg);
    setTimeout(() => { msg.classList.remove('mostrar'); setTimeout(() => msg.remove(), 500); }, 4000);
}

function generarCodigoAccesoAutomatico() {
    let codigo = '';
    for (let i = 0; i < Math.floor(Math.random() * 10) + 6; i++) codigo += Math.floor(Math.random() * 10);
    return codigo;
}

// ============================================
// ESTADÍSTICAS Y TABLAS
// ============================================
function actualizarEstadisticas() {
    try {
        const con = AuthSystem.obtenerContrasenas();
        const his = AuthSystem.obtenerHistorial();
        const el = id => document.getElementById(id);
        
        if(el('statActivos')) el('statActivos').textContent = con.filter(c => !['bloqueado','pausado'].includes(c.estado||'activo')).length;
        if(el('statUsados')) el('statUsados').textContent = his.filter(h => h.estado==='usado').length;
        if(el('statConPassword')) el('statConPassword').textContent = con.length;
        if(el('statPausados')) el('statPausados').textContent = con.filter(c => c.estado==='pausado').length;
    } catch(e) { console.error('Err stats:', e); }
}

function actualizarTablaContrasenas(filtro='') {
    const tbody = document.getElementById('tablaContrasenas');
    const cont = document.getElementById('contadorResultadosContrasenas');
    if(!tbody) return;

    let datos = AuthSystem.obtenerContrasenas();
    if(filtro) {
        const t = filtro.toLowerCase();
        datos = datos.filter(c => (c.cedula||'').includes(t) || (c.nombre||'').toLowerCase().includes(t) || (c.codigoAcceso||'').includes(t));
    }
    
    if(cont) cont.innerHTML = `Mostrando <strong>${datos.length}</strong> de <strong>${AuthSystem.obtenerContrasenas().length}</strong>`;
    
    if(datos.length === 0) {
        tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;color:#718096;">${filtro?'Sin resultados':'No hay contraseñas'}</td></tr>`;
        return;
    }

    tbody.innerHTML = datos.map(c => {
        const est = c.estado||'activo';
        const badge = est==='bloqueado'?'<span class="estado-badge bloqueado">🔒 Bloqueado</span>':
                      est==='pausado'?'<span class="estado-badge pausado">⏸️ Pausado</span>':
                      '<span class="estado-badge activo">✅ Activo</span>';
        
        const btnBloq = est==='bloqueado' ? 
            `<button class="btn-bloqueo-tabla desbloquear" onclick="desbloquearDocenteTabla('${c.cedula}')">🔓 Desbloquear</button>` :
            `<button class="btn-bloqueo-tabla" onclick="bloquearDocenteTabla('${c.cedula}')">🔒 Bloquear</button>`;

        const passAlt = c.contrasenaAlternativa ? '<span class="estado-badge usado">🔑 Sí</span>' : '<span style="color:#a0aec0;font-size:11px;">— Sin —</span>';
        const nomEsc = (c.nombre||'').replace(/'/g, "\\'");

        return `<tr>
            <td><strong>${c.cedula}</strong></td>
            <td>${c.nombre||'Sin nombre'}</td>
            <td><code>${c.codigoAcceso||'N/A'}</code></td>
            <td style="text-align:center">${passAlt}</td>
            <td>${badge}</td>
            <td>${AuthSystem.formatearFecha(c.fechaCreacion)}</td>
            <td>${AuthSystem.formatearFecha(c.fechaActualizacion)}</td>
            <td>
                <button class="btn-editar-nombre" onclick="editarNombreDocente('${c.cedula}','${nomEsc}')">✏️</button>
                <button class="btn-cambiar-cedula" onclick="editarCedulaDocente('${c.cedula}')">🆔</button>
                <button class="btn-cambiar" onclick="cambiarPassword('${c.cedula}')">🔑</button>
                <button class="btn-cambiar" style="background:#6f42c1" onclick="cambiarPasswordAlternativa('${c.cedula}')">🔐</button>
                <button class="btn-pausar" onclick="pausarDocente('${c.cedula}')">${est==='pausado'?'▶️':'⏸️'}</button>
                ${btnBloq}
                <button class="btn-eliminar-password" onclick="eliminarPassword('${c.cedula}')">🗑️</button>
            </td>
        </tr>`;
    }).join('');
}

function actualizarTablaHistorial(filtro='') {
    const tbody = document.getElementById('tablaHistorial');
    const cont = document.getElementById('contadorResultadosHistorial');
    if(!tbody) return;

    let datos = AuthSystem.obtenerHistorial();
    if(filtro) {
        const t = filtro.toLowerCase();
        datos = datos.filter(c => (c.codigo||'').includes(t) || (c.cedula||'').includes(t) || (c.nombre||'').toLowerCase().includes(t));
    }

    if(cont) cont.innerHTML = `Mostrando <strong>${datos.length}</strong> de <strong>${AuthSystem.obtenerHistorial().length}</strong>`;
    
    if(datos.length===0) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;color:#718096;">${filtro?'Sin resultados':'No hay códigos'}</td></tr>`;
        return;
    }

    tbody.innerHTML = datos.map(c => `<tr>
        <td><code>${c.codigo}</code></td>
        <td><strong>${c.cedula}</strong></td>
        <td>${c.nombre||'Sin nombre'}</td>
        <td>${AuthSystem.formatearFecha(c.fechaGeneracion)}</td>
        <td>${AuthSystem.formatearFecha(c.fechaUso)}</td>
        <td><span class="estado-badge ${c.estado}">${c.estado}</span></td>
        <td>
            <button class="btn-revocar" onclick="revocarCodigo('${c.codigo}')">🚫</button>
            <button class="btn-eliminar" onclick="eliminarCodigo('${c.codigo}')">🗑️</button>
        </td>
    </tr>`).join('');
}

// Funciones auxiliares de búsqueda
function filtrarContrasenas() { actualizarTablaContrasenas(document.getElementById('buscadorContrasenas').value.trim()); }
function limpiarBusquedaContrasenas() { document.getElementById('buscadorContrasenas').value=''; actualizarTablaContrasenas(''); }
function filtrarHistorial() { actualizarTablaHistorial(document.getElementById('buscadorHistorial').value.trim()); }
function limpiarBusquedaHistorial() { document.getElementById('buscadorHistorial').value=''; actualizarTablaHistorial(''); }

// ============================================
// GESTIÓN DE DOCENTES (ASYNC CORRECTO)
// ============================================
async function bloquearDocenteTabla(cedula) {
    const motivo = prompt('Motivo del bloqueo:', 'Bloqueado por admin');
    if(motivo===null) return;
    const res = await AuthSystem.bloquearDocente(cedula, motivo);
    mostrarNotificacionAdmin(res.exito?'✅ '+res.mensaje:'❌ '+res.mensaje, res.exito?'exito':'error');
    actualizarTablaContrasenas(document.getElementById('buscadorContrasenas').value.trim());
    actualizarEstadisticas(); cargarListaDocentesAsignacion();
}

async function desbloquearDocenteTabla(cedula) {
    if(!confirm('¿Desbloquear docente?')) return;
    const res = await AuthSystem.desbloquearDocente(cedula);
    mostrarNotificacionAdmin(res.exito?'✅ '+res.mensaje:'❌ '+res.mensaje, res.exito?'exito':'error');
    actualizarTablaContrasenas(document.getElementById('buscadorContrasenas').value.trim());
    actualizarEstadisticas(); cargarListaDocentesAsignacion();
}

async function editarNombreDocente(cedula, nombreActual) {
    const nuevo = prompt(`Editar nombre (${cedula}):`, nombreActual||'');
    if(!nuevo || !nuevo.trim()) return;
    const limpio = nuevo.trim().toUpperCase();
    if(limpio === (nombreActual||'').toUpperCase()) return;
    if(!confirm(`¿Cambiar a "${limpio}"?`)) return;
    
    const res = await AuthSystem.actualizarNombreDocente(cedula, limpio);
    mostrarNotificacionAdmin(res.exito?'✅ '+res.mensaje:'❌ '+res.mensaje, res.exito?'exito':'error');
    if(res.exito) {
        actualizarTablaContrasenas(document.getElementById('buscadorContrasenas').value.trim());
        actualizarTablaHistorial(document.getElementById('buscadorHistorial').value.trim());
        cargarListaDocentesAsignacion(busquedaActual); actualizarEstadisticas();
    }
}

async function editarCedulaDocente(cedulaActual) {
    const nueva = prompt(`Nueva cédula (000-0000000-0):`, cedulaActual);
    if(!nueva) return;
    let nums = nueva.replace(/\D/g,'').substring(0,11);
    let fmt = nums.substring(0,3);
    if(nums.length>3) fmt += '-'+nums.substring(3,10);
    if(nums.length>10) fmt += '-'+nums.substring(10,11);
    
    if(fmt===cedulaActual) return;
    if(!/^\d{3}-\d{7}-\d{1}$/.test(fmt)) { alert('Formato inválido'); return; }
    if(!confirm(`⚠️ Cambiar cédula?\nDE: ${cedulaActual}\nA: ${fmt}`)) return;
    
    const res = await AuthSystem.actualizarCedulaDocente(cedulaActual, fmt);
    mostrarNotificacionAdmin(res.exito?'✅ '+res.mensaje:'❌ '+res.mensaje, res.exito?'exito':'error');
    if(res.exito) {
        if(cedulaAsignacionActual===cedulaActual) cedulaAsignacionActual=fmt;
        actualizarTablaContrasenas(document.getElementById('buscadorContrasenas').value.trim());
        actualizarTablaHistorial(document.getElementById('buscadorHistorial').value.trim());
        cargarListaDocentesAsignacion(busquedaActual); actualizarEstadisticas();
    }
}

async function cambiarPassword(cedula) {
    const nueva = prompt('Nueva contraseña (mín 6 car.):');
    if(nueva && nueva.length>=6) {
        const res = await AuthSystem.cambiarPasswordAdmin(cedula, nueva);
        mostrarNotificacionAdmin(res.exito?'✅ '+res.mensaje:'❌ '+res.mensaje, res.exito?'exito':'error');
        actualizarTablaContrasenas(document.getElementById('buscadorContrasenas').value.trim());
    } else if(nueva) alert('Mínimo 6 caracteres');
}

async function cambiarPasswordAlternativa(cedula) {
    const nueva = prompt(`Contraseña Alternativa para ${cedula}\n(Deje vacío para eliminar):\n\nMínimo 6 caracteres.`);
    if(nueva===null) return;
    
    if(nueva.trim()==='') {
        if(!confirm('¿Eliminar contraseña alternativa?')) return;
        const res = await AuthSystem.eliminarPasswordAlternativa(cedula);
        mostrarNotificacionAdmin(res.exito?'✅ '+res.mensaje:'❌ '+res.mensaje, res.exito?'exito':'error');
        actualizarTablaContrasenas(document.getElementById('buscadorContrasenas').value.trim());
        return;
    }
    
    if(nueva.length<6) { alert('Mínimo 6 caracteres'); return; }
    const res = await AuthSystem.cambiarPasswordAlternativa(cedula, nueva);
    mostrarNotificacionAdmin(res.exito?'✅ '+res.mensaje:'❌ '+res.mensaje, res.exito?'exito':'error');
    actualizarTablaContrasenas(document.getElementById('buscadorContrasenas').value.trim());
}

async function pausarDocente(cedula) {
    const res = await AuthSystem.pausarAccesoDocente(cedula);
    mostrarNotificacionAdmin(res.exito?'✅ '+res.mensaje:'❌ '+res.mensaje, res.exito?'exito':'error');
    actualizarTablaContrasenas(document.getElementById('buscadorContrasenas').value.trim());
    actualizarEstadisticas(); cargarListaDocentesAsignacion();
}

async function eliminarPassword(cedula) {
    if(!confirm('¿Eliminar acceso de este docente?')) return;
    const res = await AuthSystem.eliminarPasswordDocente(cedula);
    mostrarNotificacionAdmin(res.exito?'✅ '+res.mensaje:'❌ '+res.mensaje, res.exito?'exito':'error');
    actualizarTablaContrasenas(document.getElementById('buscadorContrasenas').value.trim());
    actualizarEstadisticas(); cargarListaDocentesAsignacion();
}

async function revocarCodigo(codigo) {
    if(!confirm('¿Revocar código?')) return;
    const res = await AuthSystem.revocarCodigo(codigo);
    mostrarNotificacionAdmin(res.exito?'✅ '+res.mensaje:'❌ '+res.mensaje, res.exito?'exito':'error');
    actualizarTablaHistorial(document.getElementById('buscadorHistorial').value.trim());
    actualizarEstadisticas(); cargarListaDocentesAsignacion();
}

async function eliminarCodigo(codigo) {
    if(!confirm('¿Eliminar código permanentemente?')) return;
    const res = await AuthSystem.eliminarCodigo(codigo);
    mostrarNotificacionAdmin(res.exito?'✅ '+res.mensaje:'❌ '+res.mensaje, res.exito?'exito':'error');
    actualizarTablaHistorial(document.getElementById('buscadorHistorial').value.trim());
    actualizarEstadisticas(); cargarListaDocentesAsignacion();
}

// ============================================
// ELIMINACIÓN MASIVA E INDIVIDUAL (CORREGIDO)
// ============================================
let docentesSeleccionados = new Set();

function toggleSeleccionDocente(cedula, event) {
    if(event) event.stopPropagation();
    docentesSeleccionados.has(cedula) ? docentesSeleccionados.delete(cedula) : docentesSeleccionados.add(cedula);
    actualizarUISeleccion(); actualizarVisualSeleccion();
}

function toggleSeleccionarTodos() {
    const chk = document.getElementById('checkboxSeleccionarTodos');
    if(chk.checked) listaDocentesCache.forEach(d => docentesSeleccionados.add(d.cedula));
    else docentesSeleccionados.clear();
    actualizarUISeleccion(); actualizarVisualSeleccion();
}

function actualizarUISeleccion() {
    const cnt = document.getElementById('contadorSeleccion');
    const btn = document.getElementById('btnEliminarMasivo');
    const chk = document.getElementById('checkboxSeleccionarTodos');
    if(cnt) cnt.textContent = `${docentesSeleccionados.size} seleccionados`;
    if(btn) btn.disabled = docentesSeleccionados.size === 0;
    if(chk) {
        const tot = listaDocentesCache.length;
        chk.checked = tot > 0 && docentesSeleccionados.size === tot;
        chk.indeterminate = docentesSeleccionados.size > 0 && docentesSeleccionados.size < tot;
    }
}

function actualizarVisualSeleccion() {
    document.querySelectorAll('.docente-item').forEach(item => {
        const ced = item.getAttribute('data-cedula');
        const chk = item.querySelector('input[type="checkbox"]');
        if(docentesSeleccionados.has(ced)) {
            item.classList.add('seleccionado-multiple');
            if(chk) chk.checked = true;
        } else {
            item.classList.remove('seleccionado-multiple');
            if(chk) chk.checked = false;
        }
    });
}

// ✅ CORRECCIÓN CRÍTICA: Eliminación completa en Local + Firebase
async function eliminarDocenteActual() {
    if(!cedulaAsignacionActual) { mostrarMensajeAsignacion('❌ No hay docente seleccionado', 'error'); return; }
    const doc = listaDocentesCache.find(d => d.cedula === cedulaAsignacionActual);
    const nom = doc ? (doc.nombre||'Sin nombre') : cedulaAsignacionActual;
    
    if(!confirm(`⚠️ ¿ELIMINAR COMPLETAMENTE?\n\n👤 ${nom}\n📋 ${cedulaAsignacionActual}\n\nSe borrará de:\n• Contraseñas\n• Códigos\n• Asignaciones\n• Huellas\n• Sesiones\n\n⚠️ IRREVERSIBLE.`)) return;
    
    // 1. Eliminar en sistema local (AuthSystem)
    const resLocal = await AuthSystem.eliminarDocenteCompleto(cedulaAsignacionActual);
    
    // 2. Eliminar en Firebase directamente
    let resFire = { exito: true };
    if(window.eliminarDocenteCompleto) {
        try { await window.eliminarDocenteCompleto(cedulaAsignacionActual); }
        catch(e) { resFire.exito = false; console.error('Err Firebase delete:', e); }
    }

    if(resLocal.exito && resFire.exito) {
        mostrarNotificacionAdmin('✅ Docente eliminado completamente', 'exito');
        docentesSeleccionados.delete(cedulaAsignacionActual);
        cedulaAsignacionActual = ''; asignacionesActuales = [];
        
        document.getElementById('panelSinSeleccion').style.display = 'block';
        document.getElementById('panelEdicionDocente').style.display = 'none';
        
        actualizarEstadisticas();
        actualizarTablaContrasenas(document.getElementById('buscadorContrasenas').value.trim());
        actualizarTablaHistorial(document.getElementById('buscadorHistorial').value.trim());
        cargarListaDocentesAsignacion(busquedaActual);
        actualizarUISeleccion();
    } else {
        mostrarNotificacionAdmin('❌ Error al eliminar. Revise conexión.', 'error');
    }
}

async function eliminarDocentesSeleccionados() {
    if(docentesSeleccionados.size===0) { mostrarNotificacionAdmin('⚠️ Seleccione docentes', 'warning'); return; }
    
    const lista = Array.from(docentesSeleccionados);
    const nombres = lista.map(c => {
        const d = listaDocentesCache.find(x=>x.cedula===c);
        return `• ${d?(d.nombre||'Sin nombre'):c} (${c})`;
    }).join('\n');
    
    if(!confirm(`⚠️ ¿ELIMINAR ${lista.length} DOCENTES?\n\n${nombres}\n\n⚠️ IRREVERSIBLE.`)) return;
    
    let ok=0, fail=0;
    for(const ced of lista) {
        await AuthSystem.eliminarDocenteCompleto(ced);
        if(window.eliminarDocenteCompleto) {
            try { await window.eliminarDocenteCompleto(ced); ok++; }
            catch(e) { fail++; }
        } else ok++;
    }
    
    docentesSeleccionados.clear();
    if(cedulaAsignacionActual && !listaDocentesCache.find(d=>d.cedula===cedulaAsignacionActual)) {
        cedulaAsignacionActual=''; asignacionesActuales=[];
        document.getElementById('panelSinSeleccion').style.display='block';
        document.getElementById('panelEdicionDocente').style.display='none';
    }
    
    actualizarEstadisticas();
    actualizarTablaContrasenas(document.getElementById('buscadorContrasenas').value.trim());
    actualizarTablaHistorial(document.getElementById('buscadorHistorial').value.trim());
    cargarListaDocentesAsignacion(busquedaActual);
    actualizarUISeleccion();
    
    mostrarNotificacionAdmin(`✅ ${ok} eliminados${fail>0?`\n❌ ${fail} errores`:''}`, fail>0?'warning':'exito');
}

// ============================================
// ASIGNACIÓN DE GRADOS (CORREGIDO)
// ============================================
let cedulaAsignacionActual = '';
let asignacionesActuales = [];
let listaDocentesCache = [];
let busquedaActual = '';
const COLORES_GRADOS = { 'Primer Grado':'primero', 'Segundo Grado':'segundo', 'Tercer Grado':'tercero', 'Cuarto Grado':'cuarto', 'Quinto Grado':'quinto', 'Sexto Grado':'sexto' };

// ✅ CORRECCIÓN: Validación estricta de cédulas nulas/vacías
function obtenerDocentesConAsignaciones() {
    const asig = AuthSystem.obtenerAsignacionesCompletas?.() || [];
    const con = AuthSystem.obtenerContrasenas();
    const cod = AuthSystem.obtenerCodigos();
    const map = {};
    
    const safeCed = c => c && c.cedula && String(c.cedula).trim() !== '' ? String(c.cedula).trim() : null;

    con.forEach(c => {
        const ced = safeCed(c); if(!ced) return;
        if(!map[ced]) map[ced] = { cedula:ced, nombre:c.nombre||'Sin nombre', asignaciones:[], estado:c.estado||'activo', tienePassword:true };
        else { if(c.nombre) map[ced].nombre=c.nombre; map[ced].estado=c.estado||'activo'; map[ced].tienePassword=true; }
    });
    
    cod.forEach(c => {
        const ced = safeCed(c); if(!ced) return;
        if(!map[ced]) map[ced] = { cedula:ced, nombre:c.nombre||'Sin nombre', asignaciones:[], estado:'pendiente', tienePassword:false };
        else if(c.nombre) map[ced].nombre=c.nombre;
    });
    
    asig.forEach(a => {
        const ced = safeCed(a); if(!ced) return;
        if(map[ced]) map[ced].asignaciones = a.asignaciones||[];
        else map[ced] = { cedula:ced, nombre:'Sin nombre', asignaciones:a.asignaciones||[], estado:'activo', tienePassword:false };
    });
    
    return Object.values(map).sort((a,b) => {
        const aT = a.asignaciones?.length > 0;
        const bT = b.asignaciones?.length > 0;
        if(aT && !bT) return -1;
        if(!aT && bT) return 1;
        return (a.nombre||'').localeCompare(b.nombre||'');
    });
}

function cargarListaDocentesAsignacion(filtro='') {
    const container = document.getElementById('listaDocentesAsignacion');
    const contador = document.getElementById('contadorDocentesLista');
    if(!container || !contador) return;
    
    let docs = obtenerDocentesConAsignaciones();
    listaDocentesCache = docs;
    
    if(filtro) {
        const t = filtro.toLowerCase();
        docs = docs.filter(d => (d.nombre||'').toLowerCase().includes(t) || (d.cedula||'').includes(t));
    }
    
    contador.textContent = `${docs.length} docentes`;
    if(docs.length===0) {
        container.innerHTML = `<div class="lista-vacia"><span class="icono">📭</span>${filtro?'Sin resultados':'No hay docentes'}</div>`;
        return;
    }
    
    container.innerHTML = docs.map(d => {
        const cant = d.asignaciones?.length || 0;
        const sel = d.cedula === cedulaAsignacionActual ? 'seleccionado' : '';
        const cero = cant===0 ? 'cero' : '';
        const badge = d.estado==='bloqueado'?'<span class="badge-estado-docente bloqueado">🔒</span>':
                      d.estado==='pausado'?'<span class="badge-estado-docente pausado">⏸️</span>':
                      '<span class="badge-estado-docente activo">✅</span>';
        const chk = docentesSeleccionados.has(d.cedula) ? 'checked' : '';
        const nomEsc = (d.nombre||'Sin nombre').replace(/'/g,"\\'");
        const cedEsc = (d.cedula||'').replace(/'/g,"\\'");
        
        return `<div class="docente-item ${sel}" data-cedula="${d.cedula}" onclick="seleccionarDocenteAsignacion('${cedEsc}')">
            <div class="checkbox-docente-item" onclick="event.stopPropagation()">
                <input type="checkbox" ${chk} onchange="toggleSeleccionDocente('${cedEsc}', event)">
            </div>
            <div class="docente-info">
                <span class="docente-nombre">${nomEsc} ${badge}</span>
                <span class="docente-cedula">📋 ${d.cedula||'Sin cédula'}</span>
            </div>
            <span class="docente-grados-count ${cero}">${cant}/8</span>
        </div>`;
    }).join('');
    actualizarUISeleccion();
}

function filtrarListaDocentes() {
    const inp = document.getElementById('busquedaDocenteAsignacion');
    if(!inp) return;
    busquedaActual = inp.value.trim();
    if(busquedaActual.length>=10 && !/^\d{3}-\d{7}-\d{1}$/.test(busquedaActual) && busquedaActual.replace(/-/g,'').length===11) {
        const n = busquedaActual.replace(/\D/g,'');
        inp.value = n.substring(0,3)+'-'+n.substring(3,10)+'-'+n.substring(10,11);
        cargarListaDocentesAsignacion(inp.value); return;
    }
    cargarListaDocentesAsignacion(busquedaActual);
}

function limpiarBusquedaDocentes() {
    const inp = document.getElementById('busquedaDocenteAsignacion');
    if(inp) inp.value='';
    busquedaActual='';
    cargarListaDocentesAsignacion('');
    if(cedulaAsignacionActual) seleccionarDocenteAsignacion(cedulaAsignacionActual);
}

function seleccionarDocenteAsignacion(cedula) {
    console.log("👆 Seleccionando:", cedula);
    const doc = listaDocentesCache.find(d => d.cedula === cedula);
    if(!doc) { console.error("❌ No encontrado:", cedula); return; }
    
    cedulaAsignacionActual = cedula;
    asignacionesActuales = (doc.asignaciones||[]).map(a => ({...a}));
    
    document.getElementById('panelSinSeleccion').style.display = 'none';
    const panEd = document.getElementById('panelEdicionDocente');
    if(panEd) { panEd.style.display='block'; panEd.scrollTop=0; }
    
    const elNom = document.getElementById('asignacionNombre'); if(elNom) elNom.textContent = doc.nombre||'Sin nombre';
    const elCed = document.getElementById('asignacionCedula'); if(elCed) elCed.textContent = '📋 '+doc.cedula;
    
    const badge = document.getElementById('asignacionEstadoBadge');
    if(badge) {
        if(doc.estado==='bloqueado') badge.innerHTML='<span class="badge-estado-docente bloqueado">🔒 Bloqueado</span>';
        else if(doc.estado==='pausado') badge.innerHTML='<span class="badge-estado-docente pausado">⏸️ Pausado</span>';
        else if(doc.estado==='pendiente') badge.innerHTML='<span class="badge-estado-docente" style="background:#fff3cd;color:#856404">⏳ Pendiente</span>';
        else badge.innerHTML='<span class="badge-estado-docente activo">✅ Activo</span>';
    }
    
    renderizarGradosAsignados();
    cargarListaDocentesAsignacion(busquedaActual);
}

function renderizarGradosAsignados() {
    const cont = document.getElementById('listaGradosAsignados');
    const cnt = document.getElementById('asignacionContador');
    if(!cont||!cnt) return;
    
    cnt.textContent = `${asignacionesActuales.length}/8 asignaciones`;
    if(asignacionesActuales.length===0) {
        cont.innerHTML='<span class="sin-asignaciones-texto">📭 No tiene asignaciones</span>'; return;
    }
    
    cont.innerHTML = asignacionesActuales.map((item,idx) => {
        const cls = COLORES_GRADOS[item.grado]||'';
        return `<div class="grado-badge-completo ${cls}">
            <span class="grado-color">${item.grado}</span>
            <span class="seccion-tanda">${item.seccion?'Sec.'+item.seccion:'Sin sec.'} · ${item.tanda||'Sin tanda'}</span>
            <button class="btn-quitar" onclick="quitarAsignacionIndex(${idx})">✕</button>
        </div>`;
    }).join('');
}

function quitarAsignacionIndex(idx) {
    if(idx<0||idx>=asignacionesActuales.length) return;
    asignacionesActuales.splice(idx,1);
    renderizarGradosAsignados();
}

function agregarAsignacionCompleta() {
    const g = document.getElementById('selectAgregarGrado').value;
    const s = document.getElementById('selectAgregarSeccion').value;
    const t = document.getElementById('selectAgregarTanda').value;
    
    if(!g) { mostrarMensajeAsignacion('❌ Seleccione grado','error'); return; }
    if(!s) { mostrarMensajeAsignacion('❌ Seleccione sección','error'); return; }
    if(!t) { mostrarMensajeAsignacion('❌ Seleccione tanda','error'); return; }
    if(asignacionesActuales.length>=8) { mostrarMensajeAsignacion('❌ Máximo 8','error'); return; }
    if(asignacionesActuales.some(i => i.grado===g && i.seccion===s && i.tanda===t)) {
        mostrarMensajeAsignacion('⚠️ Ya existe','warning'); return;
    }
    
    asignacionesActuales.push({grado:g, seccion:s, tanda:t});
    renderizarGradosAsignados();
    mostrarMensajeAsignacion('✅ Agregada (pendiente de guardar)','exito');
    document.getElementById('selectAgregarGrado').value='';
    document.getElementById('selectAgregarSeccion').value='';
    document.getElementById('selectAgregarTanda').value='';
}

// ✅ CORRECCIÓN CRÍTICA: AWAIT en guardarAsignacionesDocente
async function guardarAsignacionFinal() {
    if(!cedulaAsignacionActual) { mostrarMensajeAsignacion('❌ Seleccione docente','error'); return; }
    
    console.log('💾 Guardando asignaciones...', cedulaAsignacionActual, asignacionesActuales);
    
    // Esperar la respuesta real de AuthSystem
    const res = await AuthSystem.guardarAsignacionesDocente(cedulaAsignacionActual, asignacionesActuales);
    
    console.log('📡 Respuesta AuthSystem:', res);
    
    if(res.exito) {
        // Forzar escritura directa a Firebase como respaldo
        if(window.guardarAsignacionesFirebase) {
            try { await window.guardarAsignacionesFirebase(cedulaAsignacionActual, asignacionesActuales); }
            catch(e) { console.error('Err Firebase asignaciones:', e); }
        }
        mostrarMensajeAsignacion('✅ Guardadas correctamente','exito');
        mostrarNotificacionAdmin('💾 Asignaciones guardadas','exito');
        cargarListaDocentesAsignacion(busquedaActual);
    } else {
        mostrarMensajeAsignacion('❌ '+res.mensaje,'error');
    }
}

function mostrarMensajeAsignacion(txt, tipo) {
    const el = document.getElementById('mensajeAsignacion');
    if(!el) return;
    el.textContent = txt;
    el.style.color = tipo==='error'?'#dc3545':tipo==='exito'?'#28a745':tipo==='warning'?'#856404':'#718096';
    setTimeout(() => { if(el.textContent===txt) el.textContent=''; }, 4000);
}

// ============================================
// CONTRASEÑA ADMIN (FIRESTORE)
// ============================================
const ADMIN_PASSWORD_DEFAULT = '/*/*0207/*/*';

async function obtenerPasswordAdminHashActual() {
    try {
        if(window.obtenerPasswordAdminFirebase) {
            const h = await window.obtenerPasswordAdminFirebase();
            if(h) return h;
        }
    } catch(e) {}
    return AuthSystem.hashPassword(ADMIN_PASSWORD_DEFAULT);
}

function abrirCambioPasswordAdmin() {
    ['adminPassActual','adminPassNueva','adminPassConfirmar'].forEach(id => document.getElementById(id).value='');
    const msg = document.getElementById('mensajePasswordAdmin');
    msg.className='mensaje-password-admin'; msg.textContent='';
    document.querySelectorAll('.campo-password-admin').forEach(el => el.classList.remove('error'));
    document.getElementById('modalCambiarPasswordAdmin').classList.add('activo');
    document.body.style.overflow='hidden';
    setTimeout(() => document.getElementById('adminPassActual').focus(), 200);
}

function cerrarCambioPasswordAdmin() {
    document.getElementById('modalCambiarPasswordAdmin').classList.remove('activo');
    document.body.style.overflow='';
}

function mostrarMensajePasswordAdmin(txt, tipo) {
    const el = document.getElementById('mensajePasswordAdmin');
    el.textContent = txt; el.className=`mensaje-password-admin visible ${tipo}`;
}

async function confirmarCambioPasswordAdmin() {
    const act = document.getElementById('adminPassActual').value;
    const nue = document.getElementById('adminPassNueva').value;
    const conf = document.getElementById('adminPassConfirmar').value;
    document.querySelectorAll('.campo-password-admin').forEach(el => el.classList.remove('error'));

    if(!act) { document.getElementById('adminPassActual').classList.add('error'); mostrarMensajePasswordAdmin('❌ Contraseña actual requerida','error'); return; }
    
    const hashAct = await obtenerPasswordAdminHashActual();
    if(AuthSystem.hashPassword(act) !== hashAct) {
        document.getElementById('adminPassActual').classList.add('error');
        mostrarMensajePasswordAdmin('❌ Contraseña actual incorrecta','error'); return;
    }
    if(!nue) { document.getElementById('adminPassNueva').classList.add('error'); mostrarMensajePasswordAdmin('❌ Nueva contraseña requerida','error'); return; }
    if(nue.length<6) { document.getElementById('adminPassNueva').classList.add('error'); mostrarMensajePasswordAdmin('❌ Mínimo 6 caracteres','error'); return; }
    if(nue!==conf) { document.getElementById('adminPassConfirmar').classList.add('error'); mostrarMensajePasswordAdmin('❌ No coinciden','error'); return; }
    if(nue===act) { document.getElementById('adminPassNueva').classList.add('error'); mostrarMensajePasswordAdmin('❌ Debe ser diferente','error'); return; }

    try {
        const nuevoHash = AuthSystem.hashPassword(nue);
        if(window.guardarPasswordAdminFirebase) {
            await window.guardarPasswordAdminFirebase(nuevoHash);
        }
        mostrarMensajePasswordAdmin('✅ Actualizada correctamente','exito');
        mostrarNotificacionAdmin('🔑 Contraseña actualizada','exito');
        setTimeout(() => { cerrarCambioPasswordAdmin(); ['adminPassActual','adminPassNueva','adminPassConfirmar'].forEach(id=>document.getElementById(id).value=''); }, 1500);
    } catch(e) {
        mostrarMensajePasswordAdmin('❌ Error al guardar en Firebase','error');
    }
}

async function restablecerPasswordAdmin() {
    if(!confirm('¿Restablecer a valor por defecto?')) return;
    try {
        const defHash = AuthSystem.hashPassword(ADMIN_PASSWORD_DEFAULT);
        if(window.guardarPasswordAdminFirebase) await window.guardarPasswordAdminFirebase(defHash);
        mostrarMensajePasswordAdmin('✅ Restablecida','exito');
        mostrarNotificacionAdmin('🔄 Contraseña restablecida','exito');
        setTimeout(() => cerrarCambioPasswordAdmin(), 1500);
    } catch(e) { mostrarMensajePasswordAdmin('❌ Error','error'); }
}

// ============================================
// INICIALIZACIÓN
// ============================================
document.addEventListener('DOMContentLoaded', async function() {
    console.log("🚀 Iniciando admin.js...");
    
    if(window.cargarDatosInicialesFirebase) await window.cargarDatosInicialesFirebase();
    if(window.escucharCambiosFirebase) window.escucharCambiosFirebase();
    
    cargarApariencia(); aplicarApariencia();
    await cargarConfiguracion(); actualizarUIBloqueo();
    
    actualizarEstadisticas();
    actualizarTablaContrasenas();
    actualizarTablaHistorial();
    cargarListaDocentesAsignacion();
    
    const huellaInfo = document.getElementById('huellaInfo');
    if(huellaInfo) huellaInfo.textContent = AuthSystem.generarHuellaEquipo();

    // Formulario generar código
    const formGen = document.getElementById('formGenerarCodigo');
    if(formGen) {
        formGen.addEventListener('submit', async (e) => {
            e.preventDefault();
            const ced = document.getElementById('cedulaAdmin').value.trim();
            const nom = document.getElementById('nombreAdmin').value.trim();
            const inpCod = document.getElementById('codigoAccesoAdmin');
            let cod = inpCod ? inpCod.value.trim() : '';
            
            if(!cod || cod.length<1) { cod = generarCodigoAccesoAutomatico(); console.log('🎲 Auto:', cod); }
            if(cod.length>15) { alert('Máx 15 caracteres'); if(inpCod) inpCod.focus(); return; }
            if(!nom) { alert('Nombre obligatorio'); return; }
            
            const huella = AuthSystem.generarHuellaEquipo();
            await AuthSystem.guardarCodigoAccesoDocente(ced, '', cod, huella, nom);
            
            try {
                if(window.guardarCodigoFirebase) {
                    await window.guardarCodigoFirebase(ced, { nombre:nom, codigoAcceso:cod, estado:'activo' });
                }
            } catch(err) {
                console.error('Err Firebase código:', err);
                mostrarNotificacionAdmin('❌ Error guardando en Firebase','error'); return;
            }
            
            document.getElementById('codigoAccesoResultado').textContent = cod;
            document.getElementById('cedulaResultado').textContent = ced;
            document.getElementById('nombreResultado').textContent = nom;
            document.getElementById('huellaResultado').textContent = huella;
            document.getElementById('codigoResultado').classList.add('visible');
            
            actualizarEstadisticas(); actualizarTablaHistorial(); actualizarTablaContrasenas();
            cargarListaDocentesAsignacion();
            
            document.getElementById('cedulaAdmin').value='';
            document.getElementById('nombreAdmin').value='';
            if(inpCod) inpCod.value='';
        });
    }

    // Formato cédula
    const inpCed = document.getElementById('cedulaAdmin');
    if(inpCed) {
        inpCed.addEventListener('input', function(e) {
            let v = e.target.value.replace(/\D/g,'').substring(0,11);
            let f = v.substring(0,3);
            if(v.length>3) f+='-'+v.substring(3,10);
            if(v.length>10) f+='-'+v.substring(10,11);
            e.target.value = f;
        });
    }

    // Límite código acceso
    const inpCodAcc = document.getElementById('codigoAccesoAdmin');
    if(inpCodAcc) inpCodAcc.addEventListener('input', e => { e.target.value = e.target.value.substring(0,15); });

    // Listener tiempo real
    window.addEventListener('firebaseDatosActualizados', function(e) {
        const col = e.detail?.coleccion;
        console.log('🔄 Update:', col);
        if(['contrasenas','codigos'].includes(col)) {
            actualizarEstadisticas();
            actualizarTablaContrasenas(document.getElementById('buscadorContrasenas')?.value.trim()||'');
            actualizarTablaHistorial(document.getElementById('buscadorHistorial')?.value.trim()||'');
            cargarListaDocentesAsignacion(busquedaActual);
        }
        if(col==='asignaciones') cargarListaDocentesAsignacion(busquedaActual);
        if(col==='configuracion_sistema') { cargarConfiguracion().then(actualizarUIBloqueo); }
    });
    
    console.log("✅ admin.js listo");
});

// ============================================
// COPIAR CÓDIGO
// ============================================
function copiarCodigo() {
    const elCod = document.getElementById('codigoAccesoResultado');
    const cod = elCod ? elCod.textContent.trim() : '';
    if(!cod || cod==='-') { alert('No hay código'); return; }
    
    const ced = document.getElementById('cedulaResultado').textContent.trim();
    const nom = document.getElementById('nombreResultado').textContent.trim();
    let txt = `Código: ${cod}`;
    if(ced && ced!=='-') txt+=`\nCédula: ${ced}`;
    if(nom && nom!=='-') txt+=`\nDocente: ${nom}`;
    
    const ocultar = () => {
        const c = document.getElementById('codigoResultado');
        if(c) {
            c.classList.remove('visible');
            ['cedulaResultado','nombreResultado','huellaResultado','codigoAccesoResultado'].forEach(id => {
                const el=document.getElementById(id); if(el) el.textContent='-';
            });
        }
    };
    
    if(navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(() => {
            mostrarNotificacionAdmin('✅ Copiado: '+cod,'exito');
            setTimeout(ocultar, 800);
        }).catch(() => copiarFallback(txt, ocultar));
    } else copiarFallback(txt, ocultar);
}

function copiarFallback(txt, cb) {
    const ta = document.createElement('textarea');
    ta.value=txt; ta.style.position='fixed'; ta.style.top='-9999px'; ta.style.opacity='0';
    document.body.appendChild(ta); ta.focus(); ta.select();
    try {
        document.execCommand('copy');
        mostrarNotificacionAdmin('✅ Copiado','exito');
        if(cb) setTimeout(cb, 800);
    } catch(e) {
        const p = prompt('Copie manualmente:', txt);
        if(p!==null) { mostrarNotificacionAdmin('✅ Copiado','exito'); if(cb) setTimeout(cb,800); }
    }
    document.body.removeChild(ta);
}

// ============================================
// SESIÓN ADMIN
// ============================================
function guardarSesionAdmin(d={}) { return AuthSystem.guardarSesionAdmin(d); }
function cerrarSesionAdmin() { AuthSystem.cerrarSesionAdmin(); }
function esAdminLogueado() { return AuthSystem.esAdminLogueado(); }
window.guardarSesionAdmin = guardarSesionAdmin;
window.cerrarSesionAdmin = cerrarSesionAdmin;
window.esAdminLogueado = esAdminLogueado;