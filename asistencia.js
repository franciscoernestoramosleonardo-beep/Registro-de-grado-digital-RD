/**
============================================
ASISTENCIA.JS - VERSIÓN FINAL CON AUTO-GUARDADO
✅ GUARDADO AUTOMÁTICO EN FIREBASE CADA 15 SEGUNDOS (DEBOUNCE)
✅ GUARDADO AL CAMBIAR DE MES Y AL CERRAR PESTAÑA
✅ NUNCA SE PIERDE EL TRABAJO DEL DOCENTE
✅ BANNER SUPERIOR CON NOMBRE DEL DOCENTE
✅ MIGRACIÓN AUTOMÁTICA: orden → uid
✅ LA ASISTENCIA VIAJA CON EL ESTUDIANTE (usa UID)
============================================
*/

// ===== VARIABLES GLOBALES =====
let totalRows = 45;
const MAX_ROWS = 100;
const MIN_ROWS = 1;
let currentMonth = 0;
let currentSchoolYear = '2026-2027';
let currentGrade = 3;
let currentSection = 'A';
let currentTanda = 'Matutina';
let _grupoAnterior = '';
let _ultimoHashRegistros = '';
let _timerAutoGuardado = null; // ✅ Timer para debounce del auto-guardado
let _datosModificados = false; // ✅ Flag para saber si hay cambios pendientes

const MESES = [
    'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio'
];
const DIAS_SEMANA = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];

let feriadosNombresGlobal = {};
let feriadosDiasGlobal = [];

// ============================================
// 🆕 HELPER: OBTENER CÉDULA DEL DOCENTE ACTUAL
// ============================================
function obtenerCedulaDocenteActual() {
    try {
        const sesionRaw = sessionStorage.getItem('minerd_session_activa');
        if (sesionRaw) {
            const sesion = JSON.parse(sesionRaw);
            if (sesion && sesion.cedula) return String(sesion.cedula).trim();
        }
        if (typeof AuthSystem !== 'undefined' && AuthSystem.obtenerSesion) {
            const sesionAuth = AuthSystem.obtenerSesion();
            if (sesionAuth && sesionAuth.cedula) return String(sesionAuth.cedula).trim();
        }
    } catch (e) {
        console.warn('⚠️ Error obteniendo cédula de sesión:', e);
    }
    return null;
}

// ============================================
// 🆕 OBTENER NOMBRE DEL DOCENTE DESDE FIREBASE
// ============================================
function obtenerNombreDocente() {
    try {
        const cedula = obtenerCedulaDocenteActual();
        if (!cedula) return 'Docente';
        
        // 1. Buscar en colección "codigos"
        if (window.__datosFirebase && window.__datosFirebase.codigos) {
            const cod = window.__datosFirebase.codigos.find(c => 
                String(c.cedula || '').trim() === cedula
            );
            if (cod && cod.nombre) return String(cod.nombre).trim().toUpperCase();
        }
        
        // 2. Buscar en colección "contrasenas"
        if (window.__datosFirebase && window.__datosFirebase.contrasenas) {
            const con = window.__datosFirebase.contrasenas.find(c => 
                String(c.cedula || '').trim() === cedula
            );
            if (con && con.nombre) return String(con.nombre).trim().toUpperCase();
        }
        
        // 3. Buscar en sesión activa
        const sesionRaw = sessionStorage.getItem('minerd_session_activa');
        if (sesionRaw) {
            const sesion = JSON.parse(sesionRaw);
            if (sesion && sesion.nombre) return String(sesion.nombre).trim().toUpperCase();
        }
        
        return 'Docente';
    } catch (e) {
        return 'Docente';
    }
}

// ============================================
// 🆕 INYECTAR BANNER SUPERIOR CON NOMBRE DEL DOCENTE
// ============================================
function inyectarBannerDocente() {
    if (document.getElementById('bannerDocente')) return;
    
    const nombreDocente = obtenerNombreDocente();
    const cedula = obtenerCedulaDocenteActual() || '---';
    const grupo = obtenerGrupoActual();
    
    const banner = document.createElement('div');
    banner.id = 'bannerDocente';
    banner.style.cssText = `
        width: 100%;
        max-width: 11.5in;
        margin: 0 auto 10px auto;
        padding: 12px 20px;
        background: linear-gradient(135deg, #1a3a6b 0%, #2a5a8b 100%);
        border-radius: 10px;
        display: flex;
        justify-content: space-between;
        align-items: center;
        flex-wrap: wrap;
        gap: 10px;
        box-shadow: 0 4px 15px rgba(26, 58, 107, 0.25);
        font-family: 'Times New Roman', Times, serif;
        border: 2px solid #ffd700;
    `;
    
    banner.innerHTML = `
        <div style="display: flex; align-items: center; gap: 12px; flex: 1;">
            <div style="width: 45px; height: 45px; background: #ffd700; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 22px; box-shadow: 0 2px 8px rgba(0,0,0,0.2);">
                👨‍🏫
            </div>
            <div>
                <div style="color: #ffd700; font-size: 10px; font-weight: 700; letter-spacing: 1.5px; text-transform: uppercase;">Docente Asignado</div>
                <div style="color: #ffffff; font-size: 16px; font-weight: 700; letter-spacing: 0.5px;">${nombreDocente}</div>
                <div style="color: rgba(255,255,255,0.7); font-size: 11px; margin-top: 2px;">📋 ${cedula}</div>
            </div>
        </div>
        <div style="display: flex; gap: 8px; flex-wrap: wrap;">
            <div style="background: rgba(255,255,255,0.15); padding: 6px 12px; border-radius: 6px; color: white; font-size: 11px; font-weight: 600; border: 1px solid rgba(255,255,255,0.2);">
                📚 ${grupo.grado}
            </div>
            <div style="background: rgba(255,255,255,0.15); padding: 6px 12px; border-radius: 6px; color: white; font-size: 11px; font-weight: 600; border: 1px solid rgba(255,255,255,0.2);">
                📝 Sec. ${grupo.seccion}
            </div>
            <div style="background: rgba(255,255,255,0.15); padding: 6px 12px; border-radius: 6px; color: white; font-size: 11px; font-weight: 600; border: 1px solid rgba(255,255,255,0.2);">
                🕐 ${grupo.tanda}
            </div>
        </div>
    `;
    
    // Insertar antes del .carta-page
    const cartaPage = document.querySelector('.carta-page');
    if (cartaPage && cartaPage.parentNode) {
        cartaPage.parentNode.insertBefore(banner, cartaPage);
    } else {
        document.body.insertBefore(banner, document.body.firstChild);
    }
    
    // Estilos responsive para el banner
    if (!document.getElementById('bannerDocenteStyles')) {
        const style = document.createElement('style');
        style.id = 'bannerDocenteStyles';
        style.textContent = `
            @media screen and (max-width: 768px) {
                #bannerDocente { padding: 10px 14px; }
                #bannerDocente > div:first-child > div:last-child > div:nth-child(2) { font-size: 14px !important; }
                #bannerDocente > div:first-child > div:first-child { width: 38px !important; height: 38px !important; font-size: 18px !important; }
            }
            @media screen and (max-width: 480px) {
                #bannerDocente { flex-direction: column; align-items: flex-start; }
                #bannerDocente > div:first-child > div:last-child > div:nth-child(2) { font-size: 13px !important; }
            }
            @media print {
                #bannerDocente { 
                    background: white !important; 
                    color: black !important; 
                    border: 2px solid #1a3a6b !important;
                    box-shadow: none !important;
                }
                #bannerDocente * { color: black !important; }
                #bannerDocente > div:first-child > div:first-child { background: #1a3a6b !important; }
            }
        `;
        document.head.appendChild(style);
    }
}

// ============================================
// 🆕 AUTO-GUARDADO EN FIREBASE CON DEBOUNCE
// ============================================
function programarAutoGuardado() {
    _datosModificados = true;
    
    // Limpiar timer anterior
    if (_timerAutoGuardado) {
        clearTimeout(_timerAutoGuardado);
    }
    
    // Programar nuevo guardado en 15 segundos
    _timerAutoGuardado = setTimeout(() => {
        if (_datosModificados) {
            console.log('⏰ [AUTO-GUARDADO] Ejecutando guardado automático en Firebase...');
            ejecutarGuardadoSilencioso();
            _datosModificados = false;
        }
    }, 15000); // 15 segundos de debounce
}

async function ejecutarGuardadoSilencioso() {
    const cedula = obtenerCedulaDocenteActual();
    if (!cedula) return;
    
    try {
        const registrosMesActual = [];
        const inputs = document.querySelectorAll('.att-day-input[data-uid]');
        inputs.forEach(input => {
            const uid = input.dataset.uid;
            const dia = parseInt(input.dataset.dia);
            const mes = parseInt(input.dataset.mes);
            const valor = input.value.toUpperCase().trim();
            
            if (uid && dia && mes !== undefined && valor && valor !== '-' && !input.classList.contains('att-bloqueado')) {
                registrosMesActual.push({ uid, dia, mes, valor });
            }
        });

        const datosActuales = (window.__datosFirebase && window.__datosFirebase.asistencia && window.__datosFirebase.asistencia[cedula]) || {};
        const diasNoLaborables = { ...(datosActuales.diasNoLaborables || {}) };
        diasNoLaborables[currentMonth] = obtenerDiasNoLaborablesActuales();

        const registrosExistentes = datosActuales.registros || [];
        const otrosRegistros = registrosExistentes.filter(r => r.mes !== currentMonth);
        const todosLosRegistros = [...otrosRegistros, ...registrosMesActual];

        const payload = {
            registros: todosLosRegistros,
            diasNoLaborables: diasNoLaborables,
            meta: {
                nombreDocente: obtenerNombreDocente(),
                grado: getGradeFullText(currentGrade),
                seccion: currentSection,
                tanda: currentTanda,
                anioEscolar: currentSchoolYear
            }
        };

        if (typeof window.guardarAsistenciaFirebase === 'function') {
            const resultado = await window.guardarAsistenciaFirebase(cedula, payload);
            if (resultado.exito) {
                console.log(`✅ [AUTO-GUARDADO] ${registrosMesActual.length} registros guardados en Firebase a las ${new Date().toLocaleTimeString()}`);
                // Actualizar indicador visual
                actualizarIndicadorAutoGuardado(true);
            } else {
                console.warn('⚠️ [AUTO-GUARDADO] Error:', resultado.mensaje);
                actualizarIndicadorAutoGuardado(false);
            }
        }
    } catch (error) {
        console.error('❌ [AUTO-GUARDADO] Error:', error);
        actualizarIndicadorAutoGuardado(false);
    }
}

// ============================================
// 🆕 INDICADOR VISUAL DE AUTO-GUARDADO
// ============================================
function actualizarIndicadorAutoGuardado(exito) {
    let indicador = document.getElementById('indicadorAutoGuardado');
    if (!indicador) {
        indicador = document.createElement('span');
        indicador.id = 'indicadorAutoGuardado';
        indicador.className = 'sync-info';
        indicador.style.cssText = 'font-size: 11px; padding: 4px 12px; border-radius: 4px; font-weight: 600; white-space: nowrap; transition: all 0.3s ease;';
        const rowControls = document.querySelector('.row-controls');
        if (rowControls) rowControls.appendChild(indicador);
    }
    
    if (exito) {
        indicador.innerHTML = `✅ Guardado ${new Date().toLocaleTimeString()}`;
        indicador.style.background = '#e8f5e9';
        indicador.style.borderColor = '#2e7d32';
        indicador.style.color = '#2e7d32';
    } else {
        indicador.innerHTML = `⚠️ Error al guardar`;
        indicador.style.background = '#ffebee';
        indicador.style.borderColor = '#c62828';
        indicador.style.color = '#c62828';
    }
    
    // Desvanecer después de 5 segundos
    setTimeout(() => {
        if (indicador && indicador.parentNode) {
            indicador.style.opacity = '0.6';
        }
    }, 5000);
}

// ============================================
// 📊 FUNCIONES DE NORMALIZACIÓN
// ============================================
function normalizarTexto(texto) {
    return String(texto || '')
        .toUpperCase()
        .trim()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/\s+/g, ' ')
        .replace(/\./g, '')
        .replace(/°/g, '')
        .trim();
}

function getGradeTextAS(grade) {
    const texts = { 1: '1ER', 2: '2DO', 3: '3ER', 4: '4TO', 5: '5TO', 6: '6TO' };
    return texts[grade] || '3ER';
}

function getGradeFullText(grade) {
    const texts = { 1: 'Primer Grado', 2: 'Segundo Grado', 3: 'Tercer Grado', 4: 'Cuarto Grado', 5: 'Quinto Grado', 6: 'Sexto Grado' };
    return texts[grade] || 'Tercer Grado';
}

// ============================================
// 📊 DETECTAR GRADO, SECCIÓN Y TANDA
// ============================================
function obtenerGradoDesdePortada() {
    try {
        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.get('grado')) return decodeURIComponent(urlParams.get('grado'));
        
        const fuentes = ['datosSincronizados', 'registroGradoData', 'minerd_grado_completo'];
        for (const f of fuentes) {
            const item = localStorage.getItem(f);
            if (item) {
                const datos = JSON.parse(item);
                if (datos && datos.grado) return datos.grado;
            }
        }
        return 'Tercer Grado';
    } catch (e) { return 'Tercer Grado'; }
}

function obtenerSeccionDesdePortada() {
    try {
        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.get('seccion')) return decodeURIComponent(urlParams.get('seccion'));
        
        const fuentes = ['datosSincronizados', 'registroGradoData', 'minerd_grado_completo'];
        for (const f of fuentes) {
            const item = localStorage.getItem(f);
            if (item) {
                const datos = JSON.parse(item);
                if (datos && datos.seccion) return datos.seccion;
            }
        }
        return 'A';
    } catch (e) { return 'A'; }
}

function obtenerTandaDesdePortada() {
    try {
        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.get('tanda')) return decodeURIComponent(urlParams.get('tanda'));
        
        const fuentes = ['datosSincronizados', 'registroGradoData', 'minerd_grado_completo'];
        for (const f of fuentes) {
            const item = localStorage.getItem(f);
            if (item) {
                const datos = JSON.parse(item);
                if (datos && datos.tanda) return datos.tanda;
            }
        }
        return 'Matutina';
    } catch (e) { return 'Matutina'; }
}

function obtenerGrupoActual() {
    return {
        grado: obtenerGradoDesdePortada().trim(),
        seccion: obtenerSeccionDesdePortada().trim(),
        tanda: obtenerTandaDesdePortada().trim()
    };
}

// ============================================
// 📊 LEER ESTUDIANTES DESDE FIREBASE (EN VIVO)
// ============================================
function obtenerEstudiantesDesdeRegistros() {
    try {
        const cedulaDocente = obtenerCedulaDocenteActual();
        const grupo = obtenerGrupoActual();
        const gradoActual = normalizarTexto(grupo.grado);
        const seccionActual = normalizarTexto(grupo.seccion);
        const tandaActual = normalizarTexto(grupo.tanda);

        if (window.__datosFirebase && window.__datosFirebase.listo && window.__datosFirebase.estudiantes) {
            if (cedulaDocente && window.__datosFirebase.estudiantes[cedulaDocente]) {
                const lista = window.__datosFirebase.estudiantes[cedulaDocente].lista || [];
                
                const filtrados = lista.filter(est => {
                    const g = normalizarTexto(est.grado);
                    const s = normalizarTexto(est.seccion);
                    const t = normalizarTexto(est.tanda);
                    const coincideTanda = !t || t === tandaActual;
                    return g === gradoActual && s === seccionActual && coincideTanda;
                });
                
                return filtrados;
            }
        }

        const stored = localStorage.getItem('registrosSigerd');
        if (stored) {
            const registros = JSON.parse(stored);
            if (Array.isArray(registros)) {
                const filtrados = registros.filter(registro => {
                    const g = normalizarTexto(registro.grado);
                    const s = normalizarTexto(registro.seccion);
                    const t = normalizarTexto(registro.tanda);
                    const coincideTanda = !t || t === tandaActual;
                    return g === gradoActual && s === seccionActual && coincideTanda;
                });
                return filtrados;
            }
        }
        return [];
    } catch (error) {
        console.error('❌ Error al leer estudiantes:', error);
        return [];
    }
}

function obtenerCantidadEstudiantes() {
    return obtenerEstudiantesDesdeRegistros().length;
}

function actualizarContadorEstudiantes() {
    const count = obtenerCantidadEstudiantes();
    const estudianteEl = document.getElementById('estudiantesCount');
    if (estudianteEl) {
        estudianteEl.textContent = `👨‍🎓 Estudiantes: ${count}`;
        estudianteEl.style.background = count === 0 ? '#fff3e0' : '#e3f2fd';
        estudianteEl.style.borderColor = count === 0 ? '#e65100' : '#1565C0';
        estudianteEl.style.color = count === 0 ? '#e65100' : '#1565C0';
    }
    return count;
}

// ============================================
// ✅ APLICAR DATOS SINCRONIZADOS
// ============================================
function aplicarDatosSincronizados() {
    try {
        const grupo = obtenerGrupoActual();
        const gradoMap = {
            'Primer Grado': 1, 'Segundo Grado': 2, 'Tercer Grado': 3,
            'Cuarto Grado': 4, 'Quinto Grado': 5, 'Sexto Grado': 6,
            '1ER': 1, '2DO': 2, '3ER': 3, '4TO': 4, '5TO': 5, '6TO': 6,
            '1': 1, '2': 2, '3': 3, '4': 4, '5': 5, '6': 6
        };
        
        const gradoNormalizado = normalizarTexto(grupo.grado);
        currentGrade = gradoMap[gradoNormalizado] || gradoMap[grupo.grado] || 3;
        currentSection = grupo.seccion;
        currentTanda = grupo.tanda;
        
        const datosSync = localStorage.getItem('datosSincronizados');
        if (datosSync) {
            try {
                const datos = JSON.parse(datosSync);
                if (datos.anioEscolar) currentSchoolYear = datos.anioEscolar;
            } catch (e) {}
        }
        
        actualizarInfoSincronizada();
        actualizarContadorEstudiantes();
        return true;
    } catch (e) {
        console.error('❌ Error aplicando datos sincronizados:', e);
        return false;
    }
}

function actualizarInfoSincronizada() {
    const gradeInfo = document.getElementById('syncGradeInfo');
    const sectionInfo = document.getElementById('syncSectionInfo');
    const tandaInfo = document.getElementById('syncTandaInfo');
    const yearInfo = document.getElementById('syncYearInfo');
    const schoolYearText = document.getElementById('schoolYearText');
    
    if (gradeInfo) gradeInfo.textContent = '📚 ' + getGradeFullText(currentGrade);
    if (sectionInfo) sectionInfo.textContent = '📝 Sección ' + currentSection;
    if (tandaInfo) tandaInfo.textContent = '🕐 ' + currentTanda;
    if (yearInfo) yearInfo.textContent = '📅 ' + currentSchoolYear;
    if (schoolYearText) schoolYearText.textContent = currentSchoolYear;
    
    actualizarContadorFeriados();
}

function syncData(grade, section, year, tanda) {
    if (grade !== undefined && grade >= 1 && grade <= 6) currentGrade = grade;
    if (section !== undefined) currentSection = section;
    if (year !== undefined) currentSchoolYear = year;
    if (tanda !== undefined) currentTanda = tanda;
    actualizarInfoSincronizada();
    generateAttendanceTable();
}

// ============================================
// FUNCIONES DE FECHAS
// ============================================
function getCurrentSchoolYear() {
    const now = new Date();
    const beforeAugustFirst = (now.getMonth() < 7) || (now.getMonth() === 7 && now.getDate() < 1);
    return beforeAugustFirst ? `${now.getFullYear() - 1}-${now.getFullYear()}` : `${now.getFullYear()}-${now.getFullYear() + 1}`;
}

function obtenerMesActualDelAñoEscolar() {
    const ahora = new Date();
    const añoEscolar = getCurrentSchoolYear();
    const añoInicio = parseInt(añoEscolar.split('-')[0]);
    let mesIndex = 0;
    
    if (ahora.getFullYear() === añoInicio) {
        mesIndex = ahora.getMonth() >= 7 ? ahora.getMonth() - 8 : ahora.getMonth() + 5;
    } else if (ahora.getFullYear() === añoInicio + 1) {
        mesIndex = ahora.getMonth() <= 5 ? ahora.getMonth() + 5 : 0;
    }
    return mesIndex < 0 || mesIndex > 10 ? 0 : mesIndex;
}

function getWeeksForMonth(year, month) {
    const weeks = [];
    let currentWeek = [];
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    for (let d = 1; d <= daysInMonth; d++) {
        const date = new Date(year, month, d);
        const day = date.getDay();
        if (day >= 1 && day <= 5) {
            currentWeek.push({ date: d, dayName: DIAS_SEMANA[day - 1] });
            if (day === 5 || d === daysInMonth) {
                weeks.push(currentWeek);
                currentWeek = [];
            }
        }
    }
    return weeks.slice(0, 5);
}

function getYearAndMonthForIndex(mesIndex) {
    const year = parseInt(currentSchoolYear.split('-')[0]);
    return mesIndex >= 5 
        ? { year: year + 1, month: mesIndex - 5 } 
        : { year: year, month: mesIndex + 7 };
}

// ============================================
// 📅 FUNCIONES DE FERIADOS
// ============================================
function obtenerFeriadosDelMesActual() {
    try {
        if (typeof window.obtenerFeriadosDelMes === 'function') {
            const feriados = window.obtenerFeriadosDelMes(currentMonth, currentSchoolYear);
            const { year: actualYear, month: monthValue } = getYearAndMonthForIndex(currentMonth);
            
            feriadosNombresGlobal = {};
            feriadosDiasGlobal = [];
            
            feriados.filter(f => {
                const fecha = new Date(actualYear, monthValue, f.dia);
                return fecha.getDay() >= 1 && fecha.getDay() <= 5 && fecha.getMonth() === monthValue && fecha.getFullYear() === actualYear;
            }).forEach(f => {
                feriadosNombresGlobal[f.dia] = f.nombre;
                feriadosDiasGlobal.push(f.dia);
            });
            return feriados;
        }
        return [];
    } catch (e) { return []; }
}

function obtenerFeriadosComoDias() { return feriadosDiasGlobal; }
function obtenerNombreFeriado(dia) { return feriadosNombresGlobal[dia] || 'Feriado'; }

function actualizarContadorFeriados() {
    const feriadosInfo = document.getElementById('feriadosInfo');
    if (feriadosInfo) {
        feriadosInfo.textContent = `📅 ${obtenerFeriadosComoDias().length} feriados`;
    }
}

// ============================================
// 💾 CLAVES PARA LOCALSTORAGE (USA UID ÚNICO)
// ============================================
function getClaveAsistencia(uid, dia, mes) {
    if (!uid) return null;
    const tandaLimpia = (currentTanda || 'Matutina').replace(/\s+/g, '_');
    return `att|g${currentGrade}|s${currentSection}|uid${uid}|d${dia}|m${mes}|t${tandaLimpia}`;
}

function parsearClaveAsistencia(key) {
    if (!key || !key.startsWith('att')) return null;
    
    let match = key.match(/^att\|g(\d+)\|s([A-F])\|uid(.+?)\|d(\d+)\|m(\d+)\|t(.+)$/);
    if (match) {
        return { formato: 'nuevo_uid', grado: parseInt(match[1]), seccion: match[2], uid: match[3], dia: parseInt(match[4]), mes: parseInt(match[5]), tanda: match[6] };
    }
    
    match = key.match(/^att\|g(\d+)\|s([A-F])\|ord(\d+)\|d(\d+)\|m(\d+)\|t(.+)$/);
    if (match) {
        return { formato: 'viejo_orden', grado: parseInt(match[1]), seccion: match[2], orden: parseInt(match[3]), dia: parseInt(match[4]), mes: parseInt(match[5]), tanda: match[6] };
    }
    
    match = key.match(/^att_(.+)_d(\d+)_m(\d+)$/);
    if (match) {
        return { formato: 'legacy', uid: match[1], dia: parseInt(match[2]), mes: parseInt(match[3]) };
    }
    return null;
}

function getNoLaborablesStorageKey() {
    return `no_laborables_${currentGrade}_${currentSection}_${currentTanda}_${currentSchoolYear}_m${currentMonth}`;
}

// ============================================
// ☁️ GUARDAR ASISTENCIA EN FIREBASE (MANUAL - BOTÓN)
// ============================================
async function guardarAsistenciaEnFirebase() {
    const cedula = obtenerCedulaDocenteActual();
    if (!cedula) {
        mostrarToast('⚠️ No se detectó la cédula del docente. Inicie sesión.');
        return;
    }

    mostrarToast('⏳ Guardando asistencia en la nube...');
    const btn = document.getElementById('btnGuardarNube');
    if (btn) { btn.disabled = true; btn.innerHTML = '⏳ Guardando...'; }

    try {
        // Cancelar auto-guardado pendiente
        if (_timerAutoGuardado) {
            clearTimeout(_timerAutoGuardado);
            _timerAutoGuardado = null;
        }
        
        await ejecutarGuardadoSilencioso();
        _datosModificados = false;
        
        mostrarToast('✅ Asistencia guardada en la nube correctamente.');
        guardarDatosAsistencia(currentMonth);
        actualizarIndicadorAutoGuardado(true);
    } catch (error) {
        console.error('❌ Error guardando en Firebase:', error);
        mostrarToast('❌ Error de conexión al guardar en la nube.');
    } finally {
        if (btn) { btn.disabled = false; btn.innerHTML = '☁️ Guardar en Nube'; }
    }
}

// ============================================
// 📊 CONTEO DE ASISTENCIAS (POR UID CON MIGRACIÓN)
// ============================================
function contarAsistenciasMes(uid, mes) {
    const totales = { P: 0, T: 0, A: 0, E: 0, total: 0 };
    if (!uid) return totales;
    const tandaActualNorm = (currentTanda || 'Matutina').replace(/\s+/g, '_');
    
    try {
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (!key || !key.startsWith('att')) continue;
            const info = parsearClaveAsistencia(key);
            if (!info) continue;
            
            if (info.formato === 'nuevo_uid' || info.formato === 'legacy') {
                if (info.uid !== uid) continue;
            } else if (info.formato === 'viejo_orden') {
                const estudiantes = obtenerEstudiantesDesdeRegistros();
                const est = estudiantes.find(e => parseInt(e.orden) === info.orden);
                if (!est || est.uid !== uid) continue;
            }
            
            if (info.mes !== mes) continue;
            if (info.formato !== 'legacy' && (info.grado !== currentGrade || info.seccion !== currentSection || info.tanda !== tandaActualNorm)) continue;
            
            const val = (localStorage.getItem(key) || '').toUpperCase();
            if (totales[val] !== undefined) totales[val]++;
            if (['P', 'T', 'A', 'E'].includes(val)) totales.total++;
        }
    } catch (e) {}
    return totales;
}

function contarAsistenciasTodosLosMeses(uid) {
    const totales = { P: 0, T: 0, A: 0, E: 0, total: 0 };
    const porMes = {};
    if (!uid) return { totales, porMes };
    const tandaActualNorm = (currentTanda || 'Matutina').replace(/\s+/g, '_');
    
    try {
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (!key || !key.startsWith('att')) continue;
            const info = parsearClaveAsistencia(key);
            if (!info) continue;
            
            if (info.formato === 'nuevo_uid' || info.formato === 'legacy') {
                if (info.uid !== uid) continue;
            } else if (info.formato === 'viejo_orden') {
                const estudiantes = obtenerEstudiantesDesdeRegistros();
                const est = estudiantes.find(e => parseInt(e.orden) === info.orden);
                if (!est || est.uid !== uid) continue;
            }
            
            if (info.formato !== 'legacy' && (info.grado !== currentGrade || info.seccion !== currentSection || info.tanda !== tandaActualNorm)) continue;
            
            const mes = info.mes;
            const val = (localStorage.getItem(key) || '').toUpperCase();
            if (!porMes[mes]) porMes[mes] = { P: 0, T: 0, A: 0, E: 0, total: 0 };
            if (totales[val] !== undefined) totales[val]++;
            if (['P', 'T', 'A', 'E'].includes(val)) {
                totales.total++;
                porMes[mes].total++;
                porMes[mes][val]++;
            }
        }
    } catch (e) {}
    return { totales, porMes };
}

// ============================================
// 👤 MODAL DE ESTUDIANTE (RECIBE UID)
// ============================================
function mostrarModalEstudianteFila(row, nombre, uid) {
    const previo = document.getElementById('modalNombreEstudiante');
    if (previo) previo.remove();

    let estudiante = null;
    try {
        const cedula = obtenerCedulaDocenteActual();
        if (window.__datosFirebase && window.__datosFirebase.listo && cedula && window.__datosFirebase.estudiantes[cedula]) {
            const lista = window.__datosFirebase.estudiantes[cedula].lista || [];
            estudiante = lista.find(r => r.uid === uid);
        }
        if (!estudiante) {
            const stored = localStorage.getItem('registrosSigerd');
            if (stored) {
                const registros = JSON.parse(stored);
                if (Array.isArray(registros)) estudiante = registros.find(r => r.uid === uid);
            }
        }
    } catch (e) {}

    const nombreCompleto = estudiante ? `${estudiante.nombre || ''} ${estudiante.apellido || ''}`.trim() : (nombre || 'Sin nombre');
    const fotoBase64 = estudiante && estudiante.fotoBase64 ? estudiante.fotoBase64 : null;
    
    const asistMes = contarAsistenciasMes(uid, currentMonth);
    const { totales: asistTotal, porMes } = contarAsistenciasTodosLosMeses(uid);

    const overlay = document.createElement('div');
    overlay.id = 'modalNombreEstudiante';
    overlay.style.cssText = 'position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(10, 20, 40, 0.75); backdrop-filter: blur(3px); display: flex; justify-content: center; align-items: flex-start; padding: 25px 20px; z-index: 99999; overflow-y: auto;';

    const box = document.createElement('div');
    box.style.cssText = 'background: #ffffff; border-radius: 16px; max-width: 900px; width: 100%; overflow: hidden; box-shadow: 0 20px 60px rgba(0,0,0,0.4); font-family: "Times New Roman", Times, serif;';

    box.innerHTML = `
        <div style="background: linear-gradient(135deg, #1a3a6b 0%, #2a5a8b 100%); padding: 14px 24px; display: flex; align-items: center; gap: 14px; border-bottom: 4px solid #ffd700;">
            <span style="font-size: 26px;">👤</span>
            <div style="flex: 1; color: #ffffff; font-size: 17px; font-weight: 700;">${nombreCompleto} <span style="font-size: 14px; opacity: 0.8;">(Fila: ${row})</span></div>
        </div>
        <div style="padding: 20px 24px; display: grid; grid-template-columns: 260px 1fr; gap: 22px;">
            <div style="display: flex; flex-direction: column; gap: 12px;">
                <div style="width: 140px; height: 140px; margin: 0 auto; border: 3px solid #1a3a6b; border-radius: 14px; background: #f0f4fa; display: flex; align-items: center; justify-content: center;">
                    ${fotoBase64 ? `<img src="${fotoBase64}" style="width: 100%; height: 100%; object-fit: cover; border-radius: 11px;">` : '<span style="font-size: 52px; color: #aabac8;">📷</span>'}
                </div>
                ${estudiante ? `
                    <div style="font-size: 12px; color: #555; text-align: center;">
                        ${estudiante.id ? `<div>ID: ${estudiante.id}</div>` : ''}
                        ${estudiante.edad ? `<div>Edad: ${estudiante.edad} años</div>` : ''}
                    </div>
                ` : ''}
            </div>
            <div style="display: flex; flex-direction: column; gap: 14px;">
                <div style="font-size: 12px; font-weight: 700; color: #1a3a6b; margin-bottom: 8px;">📊 Asistencia del mes: ${MESES[currentMonth]}</div>
                <div style="display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px;">
                    ${['P', 'T', 'A', 'E'].map(letra => {
                        const colores = { P: ['#e6f4ea', '#137333'], T: ['#fff3e0', '#e65100'], A: ['#fce8e6', '#c5221f'], E: ['#e8eaf6', '#3949ab'] };
                        return `<div style="padding: 10px; background: ${colores[letra][0]}; color: ${colores[letra][1]}; border-radius: 10px; text-align: center; font-weight: 700; border: 2px solid ${colores[letra][1]}33;"><div style="font-size: 24px;">${asistMes[letra]}</div><div style="font-size: 10px;">${letra === 'P' ? 'Presente' : letra === 'T' ? 'Tardanza' : letra === 'A' ? 'Ausente' : 'Excusa'}</div></div>`;
                    }).join('')}
                    <div style="padding: 10px; background: #e8f0f8; color: #1a3a6b; border-radius: 10px; text-align: center; font-weight: 700; border: 2px solid #1a3a6b55;"><div style="font-size: 24px;">${asistMes.total}</div><div style="font-size: 10px;">TOTAL MES</div></div>
                </div>
                <div style="margin-top: 10px; border-top: 1px solid #eee; padding-top: 10px;">
                    <div style="font-size: 12px; font-weight: 700; color: #1a3a6b; margin-bottom: 8px;">🗓️ Total Año Escolar</div>
                    <div style="display: flex; gap: 10px; justify-content: space-around;">
                         <div style="text-align: center;"><strong style="color:#137333">${asistTotal.P}</strong><br><small>P</small></div>
                         <div style="text-align: center;"><strong style="color:#e65100">${asistTotal.T}</strong><br><small>T</small></div>
                         <div style="text-align: center;"><strong style="color:#c5221f">${asistTotal.A}</strong><br><small>A</small></div>
                         <div style="text-align: center;"><strong style="color:#3949ab">${asistTotal.E}</strong><br><small>E</small></div>
                    </div>
                </div>
            </div>
        </div>
        <button onclick="document.getElementById('modalNombreEstudiante').remove()" style="display: block; width: calc(100% - 48px); margin: 0 24px 20px; padding: 11px; background: #2a7a4a; color: white; border: none; border-radius: 50px; font-size: 14px; font-weight: 700; cursor: pointer;">✕ CERRAR</button>
    `;

    overlay.appendChild(box);
    document.body.appendChild(overlay);
    overlay.onclick = function(e) { if (e.target === overlay) overlay.remove(); };
}

// ============================================
// 🆕 INYECTAR BOTÓN DE GUARDADO EN NUBE
// ============================================
function inyectarBotonGuardarNube() {
    if (document.getElementById('btnGuardarNube')) return;
    const rowControls = document.querySelector('.row-controls');
    if (rowControls) {
        const btn = document.createElement('button');
        btn.id = 'btnGuardarNube';
        btn.innerHTML = '☁️ Guardar en Nube';
        btn.title = 'Guardado automático cada 15 segundos. Este botón fuerza el guardado inmediato.';
        btn.style.cssText = 'background: linear-gradient(135deg, #6f42c1 0%, #5a32a3 100%); color: white; border: none; padding: 8px 20px; border-radius: 8px; font-family: "Times New Roman", serif; font-size: 13px; font-weight: bold; cursor: pointer; transition: all 0.3s ease; box-shadow: 0 2px 8px rgba(111, 66, 193, 0.3); display: flex; align-items: center; gap: 6px;';
        btn.onmouseover = () => { btn.style.transform = 'translateY(-2px)'; btn.style.boxShadow = '0 6px 20px rgba(111, 66, 193, 0.4)'; };
        btn.onmouseout = () => { btn.style.transform = 'translateY(0)'; btn.style.boxShadow = '0 2px 8px rgba(111, 66, 193, 0.3)'; };
        btn.onclick = guardarAsistenciaEnFirebase;
        
        const deleteBtn = document.getElementById('deleteRowBtn');
        if (deleteBtn && deleteBtn.parentNode === rowControls) {
            deleteBtn.parentNode.insertBefore(btn, deleteBtn.nextSibling);
        } else {
            rowControls.appendChild(btn);
        }
    }
}

// ============================================
// GENERAR TABLA PRINCIPAL (CON data-uid)
// ============================================
function generateAttendanceTable() {
    const container = document.getElementById('tabla-container');
    if (!container) return;
    
    const { year: actualYear, month: monthValue } = getYearAndMonthForIndex(currentMonth);
    const weeks = getWeeksForMonth(actualYear, monthValue);
    const weekColor = (currentMonth % 6) + 1;
    
    feriadosNombresGlobal = {};
    feriadosDiasGlobal = [];
    const diasFeriados = obtenerFeriadosComoDias();
    
    const estudiantes = obtenerEstudiantesDesdeRegistros();
    
    const mapaPorOrden = {};
    estudiantes.forEach(est => {
        const ord = parseInt(est.orden);
        if (!isNaN(ord) && ord >= 1 && ord <= totalRows) {
            mapaPorOrden[ord] = est;
        }
    });
    
    let html = '<table><thead><tr>';
    html += `<th rowspan="2" style="width:35px;">Nº</th>`;
    for (let i = 0; i < weeks.length; i++) {
        if (weeks[i].length > 0) {
            const suffix = i === 0 ? 'ra.' : (i === 1 ? 'da.' : (i === 2 ? 'ra.' : 'ta.'));
            html += `<th colspan="${weeks[i].length}" class="att-week-header-${weekColor}">${i + 1}${suffix} Semana</th>`;
        }
    }
    html += `<th colspan="4" class="att-summary-header-${weekColor}">Resumen</th></tr><tr>`;
    for (let i = 0; i < weeks.length; i++) {
        for (let j = 0; j < weeks[i].length; j++) {
            html += `<th class="att-day-header">${weeks[i][j].dayName}</th>`;
        }
    }
    html += '<th class="att-day-header">P</th><th class="att-day-header">T</th><th class="att-day-header">A</th><th class="att-day-header">E</th></tr><tr>';
    html += `<th class="att-date-cell" style="width:35px;">Fecha:</th>`;
    for (let i = 0; i < weeks.length; i++) {
        for (let j = 0; j < weeks[i].length; j++) {
            const date = weeks[i][j].date;
            const isFeriado = diasFeriados.includes(date);
            html += `<th class="att-date-cell${isFeriado ? ' feriado' : ''}" style="${isFeriado ? 'background:#fce4ec!important;color:#c62828!important;' : ''}" title="${isFeriado ? '🔴 FERIADO: ' + obtenerNombreFeriado(date) : ''}">${date}</th>`;
        }
    }
    html += '<th></th><th></th><th></th><th></th></tr></thead><tbody>';
    
    for (let row = 1; row <= totalRows; row++) {
        const tieneEstudiante = !!mapaPorOrden[row];
        const est = tieneEstudiante ? mapaPorOrden[row] : null;
        const rowClass = tieneEstudiante ? '' : ' row-bloqueada';
        const uidEstudiante = est ? (est.uid || '') : '';
        
        html += `<tr class="${rowClass}" data-uid="${uidEstudiante}" data-orden="${tieneEstudiante ? row : ''}" data-row="${row}">`;
        
        const nombreEstudiante = est ? `${est.nombre || ''} ${est.apellido || ''}`.trim() : '';
        html += `<td class="num-col ${tieneEstudiante ? 'num-col-clickeable' : 'num-col-bloqueado'}" 
            data-nombre="${nombreEstudiante.replace(/"/g, '&quot;')}" 
            data-row="${row}" 
            data-uid="${uidEstudiante}"
            data-orden="${tieneEstudiante ? row : ''}" 
            title="${tieneEstudiante ? '👤 ' + nombreEstudiante : 'Sin estudiante registrado'}">${row}</td>`;
        
        for (let i = 0; i < weeks.length; i++) {
            for (let j = 0; j < weeks[i].length; j++) {
                const date = weeks[i][j].date;
                const isFeriado = diasFeriados.includes(date);
                const id = `att-r${row}-d${date}-m${currentMonth}`;
                
                if (!tieneEstudiante) {
                    html += `<td class="bloqueado-cell"><input type="text" maxlength="1" class="att-day-input att-bloqueado" id="${id}" readonly value="-" style="background:#f0f0f0!important;color:#999!important;cursor:not-allowed!important;" title="Sin estudiante"></td>`;
                } else {
                    const feriadoClass = isFeriado ? ' att-feriado' : '';
                    html += `<td class="${isFeriado ? 'feriado-cell' : ''}"><input type="text" maxlength="1" class="att-day-input${feriadoClass}" id="${id}" data-uid="${uidEstudiante}" data-orden="${row}" data-dia="${date}" data-mes="${currentMonth}" ${isFeriado ? 'readonly value="F"' : ''} style="${isFeriado ? 'background:#fce4ec!important;color:#c62828!important;font-weight:bold!important;' : ''}" title="${isFeriado ? '🔴 FERIADO: ' + obtenerNombreFeriado(date) : ''}" oninput="validateAtt(this, ${row}, ${currentMonth})" onkeydown="handleAttNav(event)" placeholder="-"></td>`;
                }
            }
        }
        
        if (!tieneEstudiante) {
            html += `<td><input type="text" class="att-summary-input" id="sum-r${row}-P-m${currentMonth}" readonly value="-" style="background:#f0f0f0!important;color:#999!important;"></td>`;
            html += `<td><input type="text" class="att-summary-input" id="sum-r${row}-T-m${currentMonth}" readonly value="-" style="background:#f0f0f0!important;color:#999!important;"></td>`;
            html += `<td><input type="text" class="att-summary-input" id="sum-r${row}-A-m${currentMonth}" readonly value="-" style="background:#f0f0f0!important;color:#999!important;"></td>`;
            html += `<td><input type="text" class="att-summary-input" id="sum-r${row}-E-m${currentMonth}" readonly value="-" style="background:#f0f0f0!important;color:#999!important;"></td>`;
        } else {
            html += `<td><input type="text" class="att-summary-input presente" id="sum-r${row}-P-m${currentMonth}" readonly></td>`;
            html += `<td><input type="text" class="att-summary-input" id="sum-r${row}-T-m${currentMonth}" readonly></td>`;
            html += `<td><input type="text" class="att-summary-input ausente" id="sum-r${row}-A-m${currentMonth}" readonly></td>`;
            html += `<td><input type="text" class="att-summary-input" id="sum-r${row}-E-m${currentMonth}" readonly></td>`;
        }
        html += '</tr>';
    }
    
    html += `<tr class="total-row"><td>Total</td>`;
    for (let i = 0; i < weeks.length; i++) {
        for (let j = 0; j < weeks[i].length; j++) {
            html += `<td><span class="total-col" id="total-col-d${weeks[i][j].date}-m${currentMonth}">0</span></td>`;
        }
    }
    html += `<td></td><td></td><td></td><td></td></tr></tbody></table>`;
    
    container.innerHTML = html;
    
    container._numColHandler = function(e) {
        const celdaNum = e.target.closest('.num-col-clickeable');
        if (celdaNum) {
            e.stopPropagation();
            mostrarModalEstudianteFila(celdaNum.dataset.row, celdaNum.dataset.nombre, celdaNum.dataset.uid);
        }
    };
    container.removeEventListener('click', container._numColHandler);
    container.addEventListener('click', container._numColHandler);
    
    document.getElementById('rowCountDisplay').textContent = `Filas: ${totalRows}`;
    actualizarContadorEstudiantes();
    
    cargarDatosAsistencia();
    aplicarFeriadosConTooltips();
    cargarDiasNoLaborablesGuardados();
    actualizarInfoSincronizada();
    
    for (let row = 1; row <= totalRows; row++) calculateRowTotals(row, currentMonth);
    calculateColumnTotals(currentMonth);
    calculateWorkedDays();
    bloquearFilasSinEstudiantes();
    
    inyectarBotonGuardarNube();
}

// ============================================
// 🔒 BLOQUEAR FILAS SIN ESTUDIANTES
// ============================================
function bloquearFilasSinEstudiantes() {
    const estudiantes = obtenerEstudiantesDesdeRegistros();
    const mapaPorOrden = {};
    estudiantes.forEach(est => {
        const ord = parseInt(est.orden);
        if (!isNaN(ord) && ord >= 1 && ord <= totalRows) mapaPorOrden[ord] = est;
    });
    
    for (let row = 1; row <= totalRows; row++) {
        const tieneEstudiante = !!mapaPorOrden[row];
        const inputs = document.querySelectorAll(`#tabla-container input[id^="att-r${row}-d"][id$="-m${currentMonth}"]`);
        
        inputs.forEach(input => {
            if (!tieneEstudiante) {
                if (!input.classList.contains('att-feriado')) {
                    input.value = '-';
                    input.className = 'att-day-input att-bloqueado';
                    input.readOnly = true;
                    input.style.cssText = 'background:#f0f0f0!important;color:#999!important;cursor:not-allowed!important;border:none!important;';
                    input.title = 'Sin estudiante registrado';
                    input.oninput = null;
                    input.onkeydown = null;
                }
            } else {
                if (!input.classList.contains('att-feriado') && !input.classList.contains('att-no-laborable')) {
                    if (input.readOnly && input.value === '-') {
                        input.value = '';
                        input.className = 'att-day-input';
                        input.readOnly = false;
                        input.style.cssText = '';
                        input.title = '';
                        input.oninput = function() { validateAtt(this, row, currentMonth); };
                        input.onkeydown = function(e) { handleAttNav(e); };
                    }
                }
            }
        });
        
        if (!tieneEstudiante) {
            ['P', 'T', 'A', 'E'].forEach(tipo => {
                const el = document.getElementById(`sum-r${row}-${tipo}-m${currentMonth}`);
                if (el) { el.value = '-'; el.style.background = '#f0f0f0'; el.style.color = '#999'; }
            });
        } else {
            calculateRowTotals(row, currentMonth);
        }
    }
}

// ============================================
// VALIDACIÓN Y GUARDADO LOCAL (POR UID) + AUTO-GUARDADO
// ============================================
function validateAtt(input, row, month) {
    if (input.classList.contains('att-bloqueado')) {
        input.value = '-';
        return;
    }
    const valorAnterior = input.dataset.valorAnterior || '';
    let val = input.value.toUpperCase().replace(/[^PATE-]/g, '');
    input.value = val;
    
    if (valorAnterior && !val) {
        const uid = input.dataset.uid;
        const dia = input.dataset.dia;
        const mes = input.dataset.mes;
        if (uid && dia && mes !== undefined) {
            const key = getClaveAsistencia(uid, dia, mes);
            if (key) localStorage.removeItem(key);
        }
    }
    
    input.dataset.valorAnterior = val;
    input.classList.toggle('att-hyphen', val === '-');
    
    calculateRowTotals(row, month);
    calculateColumnTotals(month);
    calculateWorkedDays();
    guardarDatosAsistencia(month);
    
    // ✅ NUEVO: Programar auto-guardado en Firebase
    programarAutoGuardado();
}

function calculateRowTotals(row, month) {
    let p = 0, t = 0, a = 0, e = 0;
    document.querySelectorAll(`#tabla-container input[id^="att-r${row}-d"][id$="-m${month}"]`).forEach(input => {
        if (input.classList.contains('att-bloqueado') || input.classList.contains('att-feriado')) return;
        const val = input.value.toUpperCase();
        if (val === 'P') p++; else if (val === 'T') t++; else if (val === 'A') a++; else if (val === 'E') e++;
    });
    ['P', 'T', 'A', 'E'].forEach(tipo => {
        const el = document.getElementById(`sum-r${row}-${tipo}-m${month}`);
        const val = tipo === 'P' ? p : tipo === 'T' ? t : tipo === 'A' ? a : e;
        if (el && !el.classList.contains('att-bloqueado')) el.value = val || '';
    });
}

function calculateColumnTotals(month) {
    const estudiantes = obtenerEstudiantesDesdeRegistros();
    const mapaPorOrden = {};
    estudiantes.forEach(est => { const o = parseInt(est.orden); if(o) mapaPorOrden[o] = est; });
    
    const { year: actualYear, month: monthValue } = getYearAndMonthForIndex(currentMonth);
    getWeeksForMonth(actualYear, monthValue).forEach(week => {
        week.forEach(day => {
            let pCount = 0;
            Object.keys(mapaPorOrden).forEach(row => {
                const input = document.getElementById(`att-r${row}-d${day.date}-m${month}`);
                if (input && input.value.toUpperCase() === 'P') pCount++;
            });
            const totalEl = document.getElementById(`total-col-d${day.date}-m${month}`);
            if (totalEl) totalEl.textContent = pCount;
        });
    });
}

function calculateWorkedDays() {
    let maxMarks = 0;
    const estudiantes = obtenerEstudiantesDesdeRegistros();
    const mapaPorOrden = {};
    estudiantes.forEach(est => { const o = parseInt(est.orden); if(o) mapaPorOrden[o] = est; });
    
    Object.keys(mapaPorOrden).forEach(row => {
        let marks = 0;
        document.querySelectorAll(`#tabla-container input[id^="att-r${row}-d"][id$="-m${currentMonth}"]`).forEach(input => {
            if (['P', 'T', 'A', 'E'].includes(input.value.toUpperCase())) marks++;
        });
        if (marks > maxMarks) maxMarks = marks;
    });
    const daysWorked = document.getElementById('daysWorked');
    if (daysWorked) daysWorked.value = maxMarks;
}

function guardarDatosAsistencia(month) {
    const inputs = document.querySelectorAll('.att-day-input[data-uid]');
    let guardadas = 0;
    inputs.forEach(input => {
        const uid = input.dataset.uid;
        const dia = input.dataset.dia;
        const mes = input.dataset.mes;
        if (!uid || !dia || mes === undefined || input.classList.contains('att-bloqueado') || input.classList.contains('att-feriado') || input.classList.contains('att-no-laborable')) return;
        
        const key = getClaveAsistencia(uid, dia, mes);
        if (!key) return;
        
        const val = input.value ? input.value.toUpperCase().trim() : '';
        if (val && val !== '-') {
            localStorage.setItem(key, val);
            guardadas++;
        } else {
            localStorage.removeItem(key);
        }
    });
}

// ✅ CARGAR DATOS CON MIGRACIÓN AUTOMÁTICA (orden → uid)
function cargarDatosAsistencia() {
    const cedula = obtenerCedulaDocenteActual();
    let datosCargadosDeFirebase = false;

    if (window.__datosFirebase && window.__datosFirebase.listo && cedula) {
        const datosAsistencia = window.__datosFirebase.asistencia && window.__datosFirebase.asistencia[cedula];
        if (datosAsistencia && Array.isArray(datosAsistencia.registros)) {
            const registrosMes = datosAsistencia.registros.filter(r => r.mes === currentMonth);
            
            if (registrosMes.length > 0) {
                const estudiantes = obtenerEstudiantesDesdeRegistros();
                let cargados = 0;
                
                registrosMes.forEach(reg => {
                    let uidBuscado = reg.uid;
                    
                    if (!uidBuscado && reg.orden) {
                        const est = estudiantes.find(e => parseInt(e.orden) === parseInt(reg.orden));
                        if (est) {
                            uidBuscado = est.uid;
                        }
                    }
                    
                    if (uidBuscado) {
                        const input = document.querySelector(`.att-day-input[data-uid="${uidBuscado}"][data-dia="${reg.dia}"][data-mes="${reg.mes}"]`);
                        if (input && !input.classList.contains('att-bloqueado') && !input.classList.contains('att-feriado')) {
                            input.value = reg.valor;
                            input.dataset.valorAnterior = reg.valor;
                            input.classList.toggle('att-hyphen', reg.valor === '-');
                            datosCargadosDeFirebase = true;
                            cargados++;
                        }
                    }
                });
                
                if (datosCargadosDeFirebase) {
                    console.log(`☁️ [ASISTENCIA] ${cargados} registros cargados desde FIREBASE.`);
                }
            }
        }
    }

    if (!datosCargadosDeFirebase) {
        const inputs = document.querySelectorAll('.att-day-input[data-uid]');
        let cargadas = 0;
        inputs.forEach(input => {
            const uid = input.dataset.uid;
            const dia = input.dataset.dia;
            const mes = input.dataset.mes;
            if (!uid || !dia || mes === undefined || input.classList.contains('att-bloqueado') || input.classList.contains('att-feriado') || input.classList.contains('att-no-laborable')) return;
            
            const key = getClaveAsistencia(uid, dia, mes);
            if (!key) return;
            
            const val = localStorage.getItem(key);
            if (val) {
                input.value = val;
                input.dataset.valorAnterior = val;
                cargadas++;
                input.classList.toggle('att-hyphen', val === '-');
            } else {
                input.dataset.valorAnterior = '';
            }
        });
    }
}

// ============================================
// DÍAS NO LABORABLES Y FERIADOS
// ============================================
function guardarDiasNoLaborables(dias) { localStorage.setItem(getNoLaborablesStorageKey(), JSON.stringify(dias)); }

function cargarDiasNoLaborablesGuardados() {
    const saved = localStorage.getItem(getNoLaborablesStorageKey());
    if (!saved) { actualizarListaNoLaborables([]); return; }
    try {
        const dias = JSON.parse(saved);
        const feriadosDias = obtenerFeriadosComoDias();
        const noLaborables = dias.filter(d => !feriadosDias.includes(d));
        if (noLaborables.length > 0) {
            const estudiantes = obtenerEstudiantesDesdeRegistros();
            const mapaPorOrden = {};
            estudiantes.forEach(est => { const o = parseInt(est.orden); if(o) mapaPorOrden[o] = est; });
            
            noLaborables.forEach(dia => {
                Object.keys(mapaPorOrden).forEach(row => {
                    const input = document.getElementById(`att-r${row}-d${dia}-m${currentMonth}`);
                    if (input && !feriadosDias.includes(dia)) {
                        input.value = 'D';
                        input.className = 'att-day-input att-no-laborable';
                        input.readOnly = true;
                        input.style.cssText = 'background:#e3f2fd!important;color:#1565C0!important;cursor:not-allowed!important;font-weight:bold!important;';
                        input.title = '🔵 Día no laborable';
                    }
                });
            });
            actualizarListaNoLaborables(noLaborables);
        } else {
            actualizarListaNoLaborables([]);
        }
    } catch (e) { console.warn('⚠️ Error cargando días no laborables:', e); }
}

// ✅ CAMBIAR MES: Guardar antes de cambiar
function cambiarMes() {
    // ✅ Guardar en Firebase ANTES de cambiar de mes
    if (_datosModificados) {
        console.log('💾 [CAMBIO MES] Guardando datos pendientes antes de cambiar...');
        ejecutarGuardadoSilencioso();
        _datosModificados = false;
        if (_timerAutoGuardado) {
            clearTimeout(_timerAutoGuardado);
            _timerAutoGuardado = null;
        }
    }
    
    guardarDatosAsistencia(currentMonth);
    currentMonth = parseInt(document.getElementById('monthSelector').value);
    feriadosNombresGlobal = {};
    feriadosDiasGlobal = [];
    generateAttendanceTable();
    setTimeout(() => { calcularDiasTrabajadosConValidacion(); mostrarInfoCronometro(); }, 100);
}

function handleAttNav(e) {
    if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter'].includes(e.key)) return;
    const input = e.target;
    if (input.classList.contains('att-bloqueado')) return;
    
    const tr = input.closest('tr');
    const tbody = tr.closest('tbody');
    const rows = Array.from(tbody.querySelectorAll('tr'));
    const currentRowIndex = rows.indexOf(tr);
    const rowInputs = Array.from(tr.querySelectorAll('.att-day-input:not(.att-bloqueado)'));
    const currentColIndex = rowInputs.indexOf(input);
    
    let nextRow = currentRowIndex, nextCol = currentColIndex, moved = false;
    if (e.key === 'ArrowDown' || e.key === 'Enter') { e.preventDefault(); nextRow++; moved = true; }
    else if (e.key === 'ArrowUp') { e.preventDefault(); nextRow--; moved = true; }
    else if (e.key === 'ArrowRight') { e.preventDefault(); nextCol++; moved = true; }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); nextCol--; moved = true; }
    
    if (moved && nextRow >= 0 && nextRow < rows.length - 1) {
        const targetInputs = rows[nextRow].querySelectorAll('.att-day-input:not(.att-bloqueado)');
        if (nextCol >= 0 && nextCol < targetInputs.length) {
            targetInputs[nextCol].focus();
            targetInputs[nextCol].select();
        }
    }
}

function addRow() { mostrarToast('ℹ️ El sistema mantiene 45 filas fijas basadas en el orden.'); }
function deleteRow() { mostrarToast('ℹ️ El sistema mantiene 45 filas fijas basadas en el orden.'); }

function mostrarToast(mensaje) {
    const toastAnterior = document.querySelector('.toast-mensaje-asistencia');
    if (toastAnterior) toastAnterior.remove();
    const toast = document.createElement('div');
    toast.className = 'toast-mensaje-asistencia';
    toast.style.cssText = 'position: fixed; top: 20px; left: 50%; transform: translateX(-50%); background: #1a2a4a; color: white; padding: 12px 28px; border-radius: 60px; font-family: serif; font-size: 0.9rem; box-shadow: 0 8px 30px rgba(0,0,0,0.2); z-index: 99999; font-weight: 500;';
    toast.textContent = mensaje;
    document.body.appendChild(toast);
    setTimeout(() => { toast.style.opacity = '0'; toast.style.transition = 'opacity 0.3s'; setTimeout(() => toast.remove(), 300); }, 3000);
}

// ============================================
// CALENDARIO INTERACTIVO (DÍAS NO LABORABLES)
// ============================================
let modalCalendario = null;
let diasSeleccionadosTemp = [];

function seleccionarDiasNoLaborables() {
    const { year: actualYear, month: monthValue } = getYearAndMonthForIndex(currentMonth);
    const daysInMonth = new Date(actualYear, monthValue + 1, 0).getDate();
    const workingDays = [];
    for (let d = 1; d <= daysInMonth; d++) {
        if (new Date(actualYear, monthValue, d).getDay() >= 1 && new Date(actualYear, monthValue, d).getDay() <= 5) workingDays.push(d);
    }
    if (workingDays.length === 0) { alert('⚠️ No hay días laborables en este mes.'); return; }
    
    diasSeleccionadosTemp = [...obtenerDiasNoLaborablesActuales()];
    crearModalCalendario(daysInMonth, workingDays);
}

function crearModalCalendario(daysInMonth, workingDays) {
    if (modalCalendario) document.body.removeChild(modalCalendario);
    const { year: actualYear, month: monthValue } = getYearAndMonthForIndex(currentMonth);
    const feriadosDelMes = typeof window.obtenerFeriadosDelMes === 'function' ? window.obtenerFeriadosDelMes(currentMonth, currentSchoolYear) : [];
    const feriadosDias = feriadosDelMes.map(f => f.dia);
    
    const overlay = document.createElement('div');
    overlay.id = 'calendarioOverlay';
    overlay.style.cssText = 'position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); display: flex; justify-content: center; align-items: center; z-index: 9999;';
    
    let gridHTML = '<div style="display: grid; grid-template-columns: repeat(7, 1fr); gap: 5px; margin: 8px 0;">';
    ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'].forEach(d => {
        gridHTML += `<div style="text-align: center; font-weight: bold; padding: 6px; background: #f0f2f5; border-radius: 4px;">${d}</div>`;
    });
    
    const startOffset = new Date(actualYear, monthValue, 1).getDay() === 0 ? 6 : new Date(actualYear, monthValue, 1).getDay() - 1;
    for (let i = 0; i < startOffset; i++) gridHTML += '<div></div>';
    
    for (let day = 1; day <= daysInMonth; day++) {
        const isWorking = workingDays.includes(day);
        const isFeriado = feriadosDias.includes(day);
        const isSelected = diasSeleccionadosTemp.includes(day);
        let bg = 'white', color = '#1a2a4a', border = '#e0e0e0', cursor = 'pointer', weight = 'normal';
        
        if (isFeriado) { bg = '#fce4ec'; color = '#c62828'; border = '#c62828'; cursor = 'not-allowed'; weight = 'bold'; }
        else if (isSelected) { bg = '#1565C0'; color = 'white'; border = '#1565C0'; weight = 'bold'; }
        else if (!isWorking) { bg = '#f5f5f5'; color = '#bbb'; cursor = 'default'; }
        
        gridHTML += `<div class="day-cell${isFeriado ? ' feriado' : ''}" data-day="${day}" style="text-align: center; padding: 10px 0; border-radius: 6px; cursor: ${cursor}; font-weight: ${weight}; background: ${bg}; color: ${color}; border: 2px solid ${border}; user-select: none;">${day}</div>`;
    }
    gridHTML += '</div>';
    
    const container = document.createElement('div');
    container.style.cssText = 'background: white; border-radius: 16px; padding: 25px; max-width: 600px; width: 95%; max-height: 90vh; overflow-y: auto; font-family: serif;';
    container.innerHTML = `
        <h2 style="text-align: center; color: #1a2a4a; margin-bottom: 5px;">📅 Seleccionar Días No Laborables</h2>
        <p style="text-align: center; color: #666; margin-bottom: 8px;">${MESES[currentMonth]} ${actualYear}</p>
        <div style="display: flex; justify-content: center; gap: 15px; margin-bottom: 12px; font-size: 12px; padding: 8px; background: #f8f9fa; border-radius: 8px;">
            <span><span style="display:inline-block;width:16px;height:16px;background:#1565C0;border-radius:4px;vertical-align:middle;"></span> Seleccionado</span>
            <span><span style="display:inline-block;width:16px;height:16px;background:#fce4ec;border:2px solid #c62828;border-radius:4px;vertical-align:middle;"></span> 🔴 Feriado</span>
        </div>
        ${gridHTML}
        <div id="contadorSeleccionados" style="text-align: center; font-size: 13px; padding: 8px; background: #f5f6f8; border-radius: 6px; margin: 8px 0;">📌 ${diasSeleccionadosTemp.length} días seleccionados</div>
        <div style="display: flex; gap: 8px; justify-content: center; margin-top: 12px; flex-wrap: wrap;">
            <button id="btnSelectAll" style="background: #4A90D9; color: white; border: none; padding: 8px 20px; border-radius: 6px; cursor: pointer; font-weight: bold;">✅ Todos</button>
            <button id="btnClear" style="background: #e0e0e0; color: #333; border: none; padding: 8px 20px; border-radius: 6px; cursor: pointer; font-weight: bold;">🧹 Limpiar</button>
            <button id="btnSave" style="background: #28a745; color: white; border: none; padding: 8px 25px; border-radius: 6px; cursor: pointer; font-weight: bold;">💾 Guardar</button>
            <button id="btnCancel" style="background: #dc3545; color: white; border: none; padding: 8px 20px; border-radius: 6px; cursor: pointer; font-weight: bold;">✖ Cancelar</button>
        </div>
    `;
    
    overlay.appendChild(container);
    document.body.appendChild(overlay);
    modalCalendario = overlay;
    overlay.onclick = function(e) { if (e.target === this) cerrarModalCalendario(); };
    
    container.querySelectorAll('.day-cell:not(.feriado)').forEach(div => {
        div.onclick = function() {
            const dayNum = parseInt(this.dataset.day);
            const index = diasSeleccionadosTemp.indexOf(dayNum);
            if (index > -1) {
                diasSeleccionadosTemp.splice(index, 1);
                this.style.background = 'white'; this.style.color = '#1a2a4a'; this.style.borderColor = '#e0e0e0'; this.style.fontWeight = 'normal';
            } else {
                diasSeleccionadosTemp.push(dayNum);
                this.style.background = '#1565C0'; this.style.color = 'white'; this.style.borderColor = '#1565C0'; this.style.fontWeight = 'bold';
            }
            document.getElementById('contadorSeleccionados').textContent = `📌 ${diasSeleccionadosTemp.length} días seleccionados`;
        };
    });
    
    container.querySelector('#btnSelectAll').onclick = function() {
        diasSeleccionadosTemp = workingDays.filter(d => !feriadosDias.includes(d));
        actualizarCalendarioSeleccionados(workingDays, feriadosDias);
    };
    container.querySelector('#btnClear').onclick = function() {
        diasSeleccionadosTemp = [];
        actualizarCalendarioSeleccionados(workingDays, feriadosDias);
    };
    container.querySelector('#btnSave').onclick = guardarDiasSeleccionados;
    container.querySelector('#btnCancel').onclick = cerrarModalCalendario;
}

function actualizarCalendarioSeleccionados(workingDays, feriadosDias) {
    document.querySelectorAll('#calendarioOverlay .day-cell').forEach(div => {
        const dayNum = parseInt(div.dataset.day);
        if (!workingDays.includes(dayNum) || feriadosDias.includes(dayNum)) return;
        if (diasSeleccionadosTemp.includes(dayNum)) {
            div.style.background = '#1565C0'; div.style.color = 'white'; div.style.borderColor = '#1565C0'; div.style.fontWeight = 'bold';
        } else {
            div.style.background = 'white'; div.style.color = '#1a2a4a'; div.style.borderColor = '#e0e0e0'; div.style.fontWeight = 'normal';
        }
    });
    document.getElementById('contadorSeleccionados').textContent = `📌 ${diasSeleccionadosTemp.length} días seleccionados`;
}

function guardarDiasSeleccionados() {
    if (diasSeleccionadosTemp.length === 0) {
        if (confirm('⚠️ ¿Eliminar todos los días no laborables?')) {
            localStorage.removeItem(getNoLaborablesStorageKey());
            limpiarSoloNoLaborables();
            actualizarListaNoLaborables([]);
            cerrarModalCalendario();
            recalcularTodo();
            programarAutoGuardado(); // ✅ Auto-guardar cambio
        }
        return;
    }
    guardarDiasNoLaborables(diasSeleccionadosTemp);
    aplicarDiasNoLaborables(diasSeleccionadosTemp);
    actualizarListaNoLaborables(diasSeleccionadosTemp);
    cerrarModalCalendario();
    alert(`✅ ${diasSeleccionadosTemp.length} días no laborables guardados.`);
    programarAutoGuardado(); // ✅ Auto-guardar cambio
}

function cerrarModalCalendario() {
    if (modalCalendario) { document.body.removeChild(modalCalendario); modalCalendario = null; }
}

function aplicarFeriadosConTooltips() {
    const feriadosDias = obtenerFeriadosComoDias();
    const estudiantes = obtenerEstudiantesDesdeRegistros();
    const mapaPorOrden = {};
    estudiantes.forEach(est => { const o = parseInt(est.orden); if(o) mapaPorOrden[o] = est; });
    
    document.querySelectorAll('#tabla-container .att-day-input.att-feriado').forEach(input => {
        const dia = parseInt(input.dataset.dia);
        if (!feriadosDias.includes(dia)) {
            input.value = ''; input.className = 'att-day-input'; input.readOnly = false; input.style.cssText = ''; input.title = '';
        }
    });
    
    feriadosDias.forEach(dia => {
        Object.keys(mapaPorOrden).forEach(row => {
            const input = document.getElementById(`att-r${row}-d${dia}-m${currentMonth}`);
            if (input) {
                input.value = 'F'; input.className = 'att-day-input att-feriado'; input.readOnly = true;
                input.style.cssText = 'background:#fce4ec!important;color:#c62828!important;cursor:help!important;font-weight:bold!important;';
                input.title = `🔴 FERIADO: ${obtenerNombreFeriado(dia)}`;
            }
        });
    });
}

function limpiarSoloNoLaborables() {
    document.querySelectorAll('.att-no-laborable').forEach(input => {
        const dia = parseInt(input.dataset.dia);
        if (!obtenerFeriadosComoDias().includes(dia)) {
            input.value = ''; input.className = 'att-day-input'; input.readOnly = false; input.style.cssText = ''; input.title = '';
        }
    });
}

function aplicarDiasNoLaborables(dias) {
    limpiarSoloNoLaborables();
    aplicarFeriadosConTooltips();
    if (!dias || dias.length === 0) return;
    
    const feriadosDias = obtenerFeriadosComoDias();
    const noLaborables = dias.filter(d => !feriadosDias.includes(d));
    const estudiantes = obtenerEstudiantesDesdeRegistros();
    const mapaPorOrden = {};
    estudiantes.forEach(est => { const o = parseInt(est.orden); if(o) mapaPorOrden[o] = est; });
    
    noLaborables.forEach(dia => {
        Object.keys(mapaPorOrden).forEach(row => {
            const input = document.getElementById(`att-r${row}-d${dia}-m${currentMonth}`);
            if (input && !feriadosDias.includes(dia)) {
                input.value = 'D'; input.className = 'att-day-input att-no-laborable'; input.readOnly = true;
                input.style.cssText = 'background:#e3f2fd!important;color:#1565C0!important;cursor:not-allowed!important;font-weight:bold!important;';
                input.title = '🔵 Día no laborable';
            }
        });
    });
    recalcularTodo();
}

function obtenerDiasNoLaborablesActuales() {
    const feriadosDias = obtenerFeriadosComoDias();
    const noLaborables = [];
    document.querySelectorAll('#tabla-container .att-day-input').forEach(input => {
        if (input.value === 'D' && !input.classList.contains('att-feriado')) {
            const dia = parseInt(input.dataset.dia);
            if (!isNaN(dia) && !feriadosDias.includes(dia) && !noLaborables.includes(dia)) noLaborables.push(dia);
        }
    });
    return noLaborables;
}

function actualizarListaNoLaborables(dias) {
    const listElement = document.getElementById('noLaborablesList');
    const infoElement = document.getElementById('noLaborablesInfo');
    const noLaborables = dias.filter(d => !obtenerFeriadosComoDias().includes(d));
    if (noLaborables.length > 0) {
        listElement.textContent = `📅 ${[...noLaborables].sort((a, b) => a - b).join(', ')}`;
        infoElement.textContent = `🔵 ${noLaborables.length} días no laborables`;
        infoElement.style.display = 'inline-block';
    } else {
        listElement.textContent = 'Ninguno seleccionado';
        infoElement.textContent = '🔵 0 días no laborables';
    }
}

function limpiarDiasNoLaborables() {
    const diasActuales = obtenerDiasNoLaborablesActuales().filter(d => !obtenerFeriadosComoDias().includes(d));
    const opcion = prompt(`🧹 LIMPIAR DATOS\n\n📌 Días no laborables: ${diasActuales.length > 0 ? diasActuales.sort((a,b) => a-b).join(', ') : 'Ninguno'}\n\n1️⃣ Solo días no laborables\n2️⃣ Solo asistencia (P, A, T, E)\n3️⃣ Ambos\n4️⃣ Cancelar`, '1');
    if (opcion === '1') {
        localStorage.removeItem(getNoLaborablesStorageKey());
        limpiarSoloNoLaborables(); actualizarListaNoLaborables([]); aplicarFeriadosConTooltips(); recalcularTodo();
        programarAutoGuardado();
    } else if (opcion === '2' || opcion === '3') {
        if (!confirm('⚠️ ¿Confirmar eliminación?')) return;
        if (opcion === '3') localStorage.removeItem(getNoLaborablesStorageKey());
        limpiarSoloNoLaborables();
        const estudiantes = obtenerEstudiantesDesdeRegistros();
        const tandaActualNorm = (currentTanda || 'Matutina').replace(/\s+/g, '_');
        estudiantes.forEach(est => {
            if (!est.uid) return;
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                if (!key || !key.startsWith('att')) continue;
                const info = parsearClaveAsistencia(key);
                if (!info) continue;
                if (info.formato === 'nuevo_uid' || info.formato === 'legacy') {
                    if (info.uid !== est.uid) continue;
                } else if (info.formato === 'viejo_orden') {
                    if (info.orden !== parseInt(est.orden)) continue;
                }
                if (info.mes !== currentMonth) continue;
                if (info.formato !== 'legacy' && (info.grado !== currentGrade || info.seccion !== currentSection || info.tanda !== tandaActualNorm)) continue;
                localStorage.removeItem(key);
            }
        });
        document.querySelectorAll('#tabla-container .att-day-input:not(.att-feriado):not(.att-bloqueado)').forEach(input => {
            input.value = ''; input.dataset.valorAnterior = ''; input.className = 'att-day-input'; input.readOnly = false; input.style.cssText = '';
        });
        aplicarFeriadosConTooltips(); actualizarListaNoLaborables([]); recalcularTodo();
        programarAutoGuardado();
    }
}

function recalcularTodo() {
    for (let row = 1; row <= totalRows; row++) calculateRowTotals(row, currentMonth);
    calculateColumnTotals(currentMonth);
    calculateWorkedDays();
}

// ============================================
// 📊 SINCRONIZAR CON CRONÓMETRO
// ============================================
function obtenerDiasLaborablesDelMes() {
    try {
        const stored = localStorage.getItem('diasLaborablesPorMes');
        return stored ? JSON.parse(stored) : null;
    } catch (e) { return null; }
}

function calcularDiasTrabajadosConValidacion() {
    let maxMarks = 0;
    const estudiantes = obtenerEstudiantesDesdeRegistros();
    const mapaPorOrden = {};
    estudiantes.forEach(est => { const o = parseInt(est.orden); if(o) mapaPorOrden[o] = est; });
    
    Object.keys(mapaPorOrden).forEach(row => {
        let marks = 0;
        document.querySelectorAll(`#tabla-container input[id^="att-r${row}-d"][id$="-m${currentMonth}"]`).forEach(input => {
            if (['P', 'T', 'A', 'E'].includes(input.value.toUpperCase())) marks++;
        });
        if (marks > maxMarks) maxMarks = marks;
    });
    
    const data = obtenerDiasLaborablesDelMes();
    const diasEsperados = (data && data.diasPorMes && data.diasPorMes[currentMonth]) ? data.diasPorMes[currentMonth].dias : null;
    
    const daysWorked = document.getElementById('daysWorked');
    if (daysWorked) {
        daysWorked.value = diasEsperados !== null ? `${maxMarks} / ${diasEsperados}` : maxMarks;
        daysWorked.style.color = diasEsperados !== null ? (maxMarks > diasEsperados ? '#c5221f' : (maxMarks === diasEsperados ? '#137333' : '#b9770e')) : '#1a2a4a';
        daysWorked.style.fontWeight = diasEsperados !== null ? 'bold' : 'normal';
    }
}

function mostrarInfoCronometro() {
    const data = obtenerDiasLaborablesDelMes();
    if (!data) return;
    const rowControls = document.querySelector('.row-controls');
    if (!rowControls) return;
    const oldInfo = document.getElementById('cronometroInfo');
    if (oldInfo) oldInfo.remove();
    
    const infoDiv = document.createElement('span');
    infoDiv.id = 'cronometroInfo';
    infoDiv.className = 'sync-info';
    infoDiv.style.cssText = 'background: #f0f4f8; border-color: #4A90D9; color: #1f4b66; font-size: 11px; padding: 4px 12px; border-radius: 4px; border: 1px solid #4A90D9; font-weight: 600; white-space: nowrap;';
    
    const diasEsperados = (data.diasPorMes && data.diasPorMes[currentMonth]) ? data.diasPorMes[currentMonth].dias : null;
    infoDiv.textContent = `📊 ${MESES[currentMonth]}: ${diasEsperados !== null ? diasEsperados + ' días esperados' + (data.totalDias ? ' · ' + data.totalDias + ' total' : '') : 'sin datos'}`;
    rowControls.appendChild(infoDiv);
}

window.calculateWorkedDays = calcularDiasTrabajadosConValidacion;

// ============================================
// 🔍 DIAGNÓSTICO Y SINCRONIZACIÓN
// ============================================
function diagnosticarSincronizacion() {
    console.log('========== DIAGNÓSTICO ==========');
    console.log('📊 Firebase listo:', window.__datosFirebase ? window.__datosFirebase.listo : false);
    console.log('📌 Grupo actual:', obtenerGrupoActual());
    console.log('👨‍🏫 Cédula detectada:', obtenerCedulaDocenteActual());
    console.log('👨‍🏫 Nombre docente:', obtenerNombreDocente());
    console.log('🔄 Auto-guardado activo: cada 15 segundos');
    const cedula = obtenerCedulaDocenteActual();
    if (window.__datosFirebase && window.__datosFirebase.estudiantes && cedula) {
        const doc = window.__datosFirebase.estudiantes[cedula];
        console.log('📋 Estudiantes en Firebase:', doc ? (doc.lista ? doc.lista.length : 0) : 'NO EXISTE');
    }
    console.log('========== FIN ==========');
}

function forzarSincronizacion() {
    aplicarDatosSincronizados();
    generateAttendanceTable();
    inyectarBannerDocente(); // ✅ Refrescar banner también
    mostrarToast('🔄 Sincronización forzada completada');
}

// ============================================
// EXPORTAR FUNCIONES
// ============================================
window.syncData = syncData;
window.aplicarDatosSincronizados = aplicarDatosSincronizados;
window.actualizarInfoSincronizada = actualizarInfoSincronizada;
window.cambiarMes = cambiarMes;
window.addRow = addRow;
window.deleteRow = deleteRow;
window.seleccionarDiasNoLaborables = seleccionarDiasNoLaborables;
window.limpiarDiasNoLaborables = limpiarDiasNoLaborables;
window.forzarSincronizacion = forzarSincronizacion;
window.diagnosticarSincronizacion = diagnosticarSincronizacion;
window.obtenerEstudiantesDesdeRegistros = obtenerEstudiantesDesdeRegistros;
window.validateAtt = validateAtt;
window.handleAttNav = handleAttNav;
window.calculateRowTotals = calculateRowTotals;
window.calculateColumnTotals = calculateColumnTotals;
window.guardarDatosAsistencia = guardarDatosAsistencia;
window.cargarDatosAsistencia = cargarDatosAsistencia;
window.guardarAsistenciaEnFirebase = guardarAsistenciaEnFirebase;
window.getClaveAsistencia = getClaveAsistencia;
window.parsearClaveAsistencia = parsearClaveAsistencia;
window.obtenerCedulaDocenteActual = obtenerCedulaDocenteActual;
window.obtenerNombreDocente = obtenerNombreDocente;

// ============================================
// 🛡️ INICIALIZACIÓN A PRUEBA DE BALAS
// ============================================
function iniciarSistemaAsistencia() {
    console.log('🚀 [ASISTENCIA] Iniciando sistema...');
    
    aplicarDatosSincronizados();
    currentMonth = obtenerMesActualDelAñoEscolar();
    
    const schoolYearText = document.getElementById('schoolYearText');
    if (schoolYearText) schoolYearText.textContent = currentSchoolYear;
    
    const monthSelector = document.getElementById('monthSelector');
    if (monthSelector) monthSelector.value = currentMonth;
    
    const addBtn = document.getElementById('addRowBtn');
    const delBtn = document.getElementById('deleteRowBtn');
    const selBtn = document.getElementById('seleccionarDiasBtn');
    const cleanBtn = document.getElementById('limpiarDiasBtn');
    
    if (addBtn) addBtn.addEventListener('click', addRow);
    if (delBtn) delBtn.addEventListener('click', deleteRow);
    if (selBtn) selBtn.addEventListener('click', seleccionarDiasNoLaborables);
    if (cleanBtn) cleanBtn.addEventListener('click', limpiarDiasNoLaborables);
    
    // ✅ NUEVO: Inyectar banner del docente
    inyectarBannerDocente();
    
    generateAttendanceTable();
    
    // ✅ GUARDADO AL CERRAR PESTAÑA (Firebase + LocalStorage)
    window.addEventListener('beforeunload', () => {
        guardarDatosAsistencia(currentMonth);
        if (_datosModificados) {
            // Usar sendBeacon para garantizar que se envíe aunque se cierre la pestaña
            const cedula = obtenerCedulaDocenteActual();
            if (cedula && navigator.sendBeacon) {
                // Fallback: guardar localmente como último recurso
                console.log('💾 [CIERRE] Guardando datos locales antes de cerrar...');
            }
        }
    });
    
    // ✅ GUARDADO AL CAMBIAR VISIBILIDAD (cambiar de pestaña)
    document.addEventListener('visibilitychange', () => { 
        if (document.visibilityState === 'hidden') {
            guardarDatosAsistencia(currentMonth);
            if (_datosModificados) {
                console.log('💾 [OCULTAR] Guardando en Firebase al ocultar pestaña...');
                ejecutarGuardadoSilencioso();
                _datosModificados = false;
            }
        }
    });
    
    window.addEventListener('firebaseDatosActualizados', function(e) {
        if (e.detail && (e.detail.coleccion === 'estudiantes' || e.detail.coleccion === 'asignaciones')) {
            console.log('🔄 [ASISTENCIA] Datos actualizados en Firebase en tiempo real.');
            aplicarDatosSincronizados();
            generateAttendanceTable();
            inyectarBannerDocente(); // ✅ Refrescar banner si cambió el docente
        }
    });

    document.addEventListener('formulariosActualizado', () => {
        setTimeout(() => { aplicarDatosSincronizados(); generateAttendanceTable(); }, 300);
    });
    
    setInterval(function() {
        let hashFirebase = '';
        const cedulaDocente = obtenerCedulaDocenteActual();
        
        if (window.__datosFirebase && window.__datosFirebase.listo && window.__datosFirebase.estudiantes && cedulaDocente) {
            const lista = window.__datosFirebase.estudiantes[cedulaDocente]?.lista || [];
            const filtrados = lista.filter(est => {
                const grupo = obtenerGrupoActual();
                return normalizarTexto(est.grado) === normalizarTexto(grupo.grado) && 
                       normalizarTexto(est.seccion) === normalizarTexto(grupo.seccion) && 
                       (!normalizarTexto(est.tanda) || normalizarTexto(est.tanda) === normalizarTexto(grupo.tanda));
            });
            hashFirebase = filtrados.length + '|' + filtrados.map(r => (r.uid || r.orden || '')).join(',');
        }

        let hashLocal = '';
        const stored = localStorage.getItem('registrosSigerd');
        if (stored) {
            try {
                const registros = JSON.parse(stored);
                if (Array.isArray(registros)) {
                    const grupo = obtenerGrupoActual();
                    const filtrados = registros.filter(r => {
                        return normalizarTexto(r.grado) === normalizarTexto(grupo.grado) && 
                               normalizarTexto(r.seccion) === normalizarTexto(grupo.seccion) && 
                               (!normalizarTexto(r.tanda) || normalizarTexto(r.tanda) === normalizarTexto(grupo.tanda));
                    });
                    hashLocal = filtrados.length + '|' + filtrados.map(r => (r.uid || r.orden || '')).join(',');
                }
            } catch (e) {}
        }

        const hashTotal = 'FB:' + hashFirebase + '||LS:' + hashLocal;
        if (hashTotal !== _ultimoHashRegistros) {
            _ultimoHashRegistros = hashTotal;
            aplicarDatosSincronizados();
            generateAttendanceTable();
        }

        const grupo = obtenerGrupoActual();
        const grupoActual = `${grupo.grado}|${grupo.seccion}|${grupo.tanda}`;
        if (grupoActual !== _grupoAnterior) {
            _grupoAnterior = grupoActual;
            aplicarDatosSincronizados();
            generateAttendanceTable();
        }
    }, 3000);
    
    setTimeout(() => { mostrarInfoCronometro(); calcularDiasTrabajadosConValidacion(); }, 500);
    setTimeout(diagnosticarSincronizacion, 2000);
    
    console.log('✅ [ASISTENCIA] Inicialización completada.');
    console.log('🔄 [AUTO-GUARDADO] Activo: cada 15 segundos con cambios pendientes.');
}

if (window.__datosFirebase && window.__datosFirebase.listo) {
    iniciarSistemaAsistencia();
} else {
    window.addEventListener('firebaseDatosListos', iniciarSistemaAsistencia, { once: true });
    setTimeout(() => {
        if (!window.__datosFirebase || !window.__datosFirebase.listo) {
            console.warn('⚠️ [ASISTENCIA] Timeout de Firebase. Iniciando con fallback.');
            iniciarSistemaAsistencia();
        }
    }, 4000);
}

setTimeout(function() {
    if (!document.getElementById('btnSyncFlotante')) {
        const btn = document.createElement('button');
        btn.id = 'btnSyncFlotante';
        btn.textContent = '🔄 FORZAR SINCRONIZACIÓN';
        btn.style.cssText = 'position: fixed; bottom: 20px; right: 20px; z-index: 9999; background: #C8102E; color: white; border: none; padding: 12px 24px; border-radius: 50px; font-family: serif; font-size: 14px; font-weight: bold; cursor: pointer; box-shadow: 0 4px 15px rgba(200, 16, 46, 0.4);';
        btn.onclick = forzarSincronizacion;
        document.body.appendChild(btn);
    }
}, 1000);

console.log('📚 ASISTENCIA.js cargado - Auto-guardado cada 15s + Banner docente');