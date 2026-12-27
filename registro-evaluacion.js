/**
============================================
REGISTRO-EVALUACION.JS - VERSIÓN FINAL
✅ 45 FILAS FIJAS (IGUAL QUE ASISTENCIA)
✅ FILAS SIN ESTUDIANTE BLOQUEADAS
✅ SIN BOTONES DE AGREGAR/ELIMINAR FILA
✅ DOCENTE DETECTADO POR CÉDULA DESDE LA SESIÓN
✅ GUARDADO/CARGA EN FIREBASE POR CÉDULA (COLECCIÓN "evaluaciones")
✅ BOTÓN "💾 GUARDAR EN LA NUBE" + AUTO-GUARDADO CADA 15 SEGUNDOS
✅ NOTAS ATADAS AL UID (SE MUEVEN CON EL ESTUDIANTE)
✅ PIPE / PARSER / GRADO / SECCIÓN / TANDA IGUAL QUE ASISTENCIA
✅ MODAL DE CALIFICACIONES POR ESTUDIANTE
============================================
*/

// ===== VARIABLES GLOBALES =====
let totalRows = 45;
const MAX_ROWS = 100;
const MIN_ROWS = 1;
let currentMonth = 0;              // índice de materia (0..N-1)
let currentSchoolYear = '2026-2027';
let currentGrade = 3;
let currentSection = 'A';
let currentTanda = 'Matutina';
let _grupoAnterior = '';
let _ultimoHashRegistros = '';
let _timerAutoGuardado = null;
let _datosModificados = false;

const MESES = [
    'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio'
];
const DIAS_SEMANA = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];

const NOTA_MINIMA_APROBATORIA = 65;

// Materias base (mismas que el sistema de evaluación)
const materiasBase = [
    { nombre: 'LENGUA ESPAÑOLA', c1: 'Comunicativa', c2: 'Pensamiento Lógico, Creativo y Crítico', c3: 'Ética y Ciudadana' },
    { nombre: 'MATEMÁTICA', c1: 'Comunicativa', c2: 'Pensamiento Lógico, Creativo y Crítico', c3: 'Ética y Ciudadana' },
    { nombre: 'CIENCIAS SOCIALES', c1: 'Comunicativa', c2: 'Pensamiento Lógico, Creativo y Crítico', c3: 'Ética y Ciudadana' },
    { nombre: 'CIENCIAS DE LA NATURALEZA', c1: 'Comunicativa', c2: 'Pensamiento Lógico, Creativo y Crítico', c3: 'Ética y Ciudadana' },
    { nombre: 'EDUCACIÓN FÍSICA', c1: 'Comunicativa', c2: 'Pensamiento Lógico, Creativo y Crítico', c3: 'Ética y Ciudadana' },
    { nombre: 'FORMACIÓN INTEGRAL HUMANA Y RELIGIOSA', c1: 'Comunicativa', c2: 'Pensamiento Lógico, Creativo y Crítico', c3: 'Ética y Ciudadana' },
    { nombre: 'EDUCACIÓN ARTÍSTICA', c1: 'Comunicativa', c2: 'Pensamiento Lógico, Creativo y Crítico', c3: 'Ética y Ciudadana' }
];
const materiaIngles = { nombre: 'INGLÉS (LENGUAS EXTRANJERAS)', c1: 'Comunicativa', c2: 'Pensamiento Lógico, Creativo y Crítico', c3: 'Ética y Ciudadana' };

const DEFAULT_GRADE_CONFIG = {
    subjects: {
        1: ['LENGUA ESPAÑOLA', 'MATEMÁTICA', 'CIENCIAS SOCIALES', 'CIENCIAS DE LA NATURALEZA', 'EDUCACIÓN FÍSICA', 'FORMACIÓN INTEGRAL HUMANA Y RELIGIOSA', 'EDUCACIÓN ARTÍSTICA'],
        2: ['LENGUA ESPAÑOLA', 'MATEMÁTICA', 'CIENCIAS SOCIALES', 'CIENCIAS DE LA NATURALEZA', 'EDUCACIÓN FÍSICA', 'FORMACIÓN INTEGRAL HUMANA Y RELIGIOSA', 'EDUCACIÓN ARTÍSTICA'],
        3: ['LENGUA ESPAÑOLA', 'MATEMÁTICA', 'CIENCIAS SOCIALES', 'CIENCIAS DE LA NATURALEZA', 'EDUCACIÓN FÍSICA', 'FORMACIÓN INTEGRAL HUMANA Y RELIGIOSA', 'EDUCACIÓN ARTÍSTICA'],
        4: ['LENGUA ESPAÑOLA', 'MATEMÁTICA', 'CIENCIAS SOCIALES', 'CIENCIAS DE LA NATURALEZA', 'INGLÉS (LENGUAS EXTRANJERAS)', 'EDUCACIÓN FÍSICA', 'FORMACIÓN INTEGRAL HUMANA Y RELIGIOSA', 'EDUCACIÓN ARTÍSTICA'],
        5: ['LENGUA ESPAÑOLA', 'MATEMÁTICA', 'CIENCIAS SOCIALES', 'CIENCIAS DE LA NATURALEZA', 'INGLÉS (LENGUAS EXTRANJERAS)', 'EDUCACIÓN FÍSICA', 'FORMACIÓN INTEGRAL HUMANA Y RELIGIOSA', 'EDUCACIÓN ARTÍSTICA'],
        6: ['LENGUA ESPAÑOLA', 'MATEMÁTICA', 'CIENCIAS SOCIALES', 'CIENCIAS DE LA NATURALEZA', 'INGLÉS (LENGUAS EXTRANJERAS)', 'EDUCACIÓN FÍSICA', 'FORMACIÓN INTEGRAL HUMANA Y RELIGIOSA', 'EDUCACIÓN ARTÍSTICA']
    },
    periods: { count: 4, names: ['P1', 'P2', 'P3', 'P4'], weights: [25, 25, 25, 25] }
};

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
        if (window.__datosFirebase && window.__datosFirebase.codigos) {
            const cod = window.__datosFirebase.codigos.find(c => String(c.cedula || '').trim() === cedula);
            if (cod && cod.nombre) return String(cod.nombre).trim().toUpperCase();
        }
        if (window.__datosFirebase && window.__datosFirebase.contrasenas) {
            const con = window.__datosFirebase.contrasenas.find(c => String(c.cedula || '').trim() === cedula);
            if (con && con.nombre) return String(con.nombre).trim().toUpperCase();
        }
        const sesionRaw = sessionStorage.getItem('minerd_session_activa');
        if (sesionRaw) {
            const sesion = JSON.parse(sesionRaw);
            if (sesion && sesion.nombre) return String(sesion.nombre).trim().toUpperCase();
        }
        return 'Docente';
    } catch (e) { return 'Docente'; }
}

// ============================================
// 🆕 INYECTAR INFO DEL DOCENTE DENTRO DE LA HOJA
// ============================================
function inyectarInfoDocenteEnHoja() {
    if (document.getElementById('infoDocenteHoja')) return;
    const nombreDocente = obtenerNombreDocente();
    const cedula = obtenerCedulaDocenteActual() || '---';
    const grupo = obtenerGrupoActual();

    const infoDocente = document.createElement('div');
    infoDocente.id = 'infoDocenteHoja';
    infoDocente.style.cssText = `
        display: flex; justify-content: space-between; align-items: center;
        margin: 10px 0 12px 0; padding: 10px 14px;
        background: linear-gradient(135deg, #f0f4f8 0%, #e8edf5 100%);
        border-radius: 8px; border-left: 4px solid #1a3a6b; border-right: 4px solid #ffd700;
        flex-wrap: wrap; gap: 10px; font-family: 'Times New Roman', Times, serif;
    `;
    infoDocente.innerHTML = `
        <div style="display: flex; align-items: center; gap: 10px; flex: 1; min-width: 200px;">
            <div style="width: 38px; height: 38px; background: #1a3a6b; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 18px; color: #ffd700; box-shadow: 0 2px 6px rgba(0,0,0,0.15); flex-shrink: 0;">👨‍🏫</div>
            <div>
                <div style="color: #6c757d; font-size: 9px; font-weight: 700; letter-spacing: 1.5px; text-transform: uppercase;">Docente Asignado</div>
                <div style="color: #1a2a4a; font-size: 14px; font-weight: 700; letter-spacing: 0.5px;">${nombreDocente}</div>
                <div style="color: #4a6a8a; font-size: 10px; margin-top: 1px;">📋 Cédula: ${cedula}</div>
            </div>
        </div>
        <div style="display: flex; gap: 6px; flex-wrap: wrap;">
            <div style="background: #1a3a6b; padding: 5px 10px; border-radius: 5px; color: white; font-size: 10px; font-weight: 600;">📚 ${grupo.grado}</div>
            <div style="background: #2a5a8b; padding: 5px 10px; border-radius: 5px; color: white; font-size: 10px; font-weight: 600;">📝 Sec. ${grupo.seccion}</div>
            <div style="background: #3a6a9b; padding: 5px 10px; border-radius: 5px; color: white; font-size: 10px; font-weight: 600;">🕐 ${grupo.tanda}</div>
        </div>
    `;
    const cartaPage = document.querySelector('.carta-page');
    const titulo = cartaPage ? cartaPage.querySelector('.page-title') : null;
    if (titulo && titulo.parentNode) titulo.parentNode.insertBefore(infoDocente, titulo.nextSibling);
    else if (cartaPage) cartaPage.insertBefore(infoDocente, cartaPage.firstChild);

    if (!document.getElementById('infoDocenteHojaStyles')) {
        const style = document.createElement('style');
        style.id = 'infoDocenteHojaStyles';
        style.textContent = `
            @media screen and (max-width: 768px) {
                #infoDocenteHoja { padding: 8px 10px; }
                #infoDocenteHoja > div:first-child > div:last-child > div:nth-child(2) { font-size: 12px !important; }
                #infoDocenteHoja > div:first-child > div:first-child { width: 32px !important; height: 32px !important; font-size: 16px !important; }
            }
            @media screen and (max-width: 480px) { #infoDocenteHoja { flex-direction: column; align-items: flex-start; } }
            @media print {
                #infoDocenteHoja { background: #f5f5f5 !important; border-left: 3px solid #000 !important; border-right: 3px solid #000 !important; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
                #infoDocenteHoja > div:last-child > div { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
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
    if (_timerAutoGuardado) clearTimeout(_timerAutoGuardado);
    _timerAutoGuardado = setTimeout(() => {
        if (_datosModificados) {
            console.log('⏰ [AUTO-GUARDADO] Ejecutando guardado automático...');
            ejecutarGuardadoSilencioso();
            _datosModificados = false;
        }
    }, 15000);
}

async function ejecutarGuardadoSilencioso() {
    const cedula = obtenerCedulaDocenteActual();
    if (!cedula) return;
    try {
        const registrosMateriaActual = [];
        const inputs = document.querySelectorAll('.att-day-input[data-uid]');
        inputs.forEach(input => {
            const uid = input.dataset.uid;
            const comp = parseInt(input.dataset.comp);
            const per = parseInt(input.dataset.dia);
            const esRP = input.dataset.rp === '1';
            const valor = input.value.toUpperCase().trim();
            if (uid && comp && per && valor && valor !== '-' && !input.classList.contains('att-bloqueado') && !input.classList.contains('att-feriado')) {
                registrosMateriaActual.push({ uid, materia: currentMonth, competencia: comp, periodo: per, esRP, valor });
            }
        });

        // Recuperaciones finales / especiales
        const recs = [];
        document.querySelectorAll('td.rec-final-input[data-uid], td.rec-especial-input[data-uid]').forEach(cell => {
            const uid = cell.dataset.uid;
            const val = (cell.innerText || '').trim();
            if (uid && val) {
                recs.push({ uid, materia: currentMonth, tipo: cell.classList.contains('rec-especial-input') ? 'especial' : 'final', valor: val });
            }
        });

        const datosActuales = (window.__datosFirebase && window.__datosFirebase.evaluaciones && window.__datosFirebase.evaluaciones[cedula]) || {};
        const registrosExistentes = datosActuales.registros || [];
        const otros = registrosExistentes.filter(r => r.materia !== currentMonth);
        const todos = [...otros, ...registrosMateriaActual];

        const recsExistentes = datosActuales.recuperaciones || [];
        const otrosRecs = recsExistentes.filter(r => r.materia !== currentMonth);
        const todosRecs = [...otrosRecs, ...recs];

        const payload = {
            registros: todos,
            recuperaciones: todosRecs,
            meta: {
                nombreDocente: obtenerNombreDocente(),
                grado: getGradeFullText(currentGrade),
                seccion: currentSection,
                tanda: currentTanda,
                anioEscolar: currentSchoolYear
            }
        };

        if (typeof window.guardarEvaluacionFirebase === 'function') {
            const resultado = await window.guardarEvaluacionFirebase(cedula, payload);
            if (resultado && resultado.exito) {
                console.log(`✅ [AUTO-GUARDADO] ${registrosMateriaActual.length} notas guardadas en Firebase a las ${new Date().toLocaleTimeString()}`);
                actualizarIndicadorAutoGuardado(true);
            } else {
                actualizarIndicadorAutoGuardado(false);
            }
        } else {
            // Fallback localStorage
            try {
                localStorage.setItem(`evaluaciones_${cedula}`, JSON.stringify(payload));
                console.log('💾 [AUTO-GUARDADO] Guardado en localStorage (fallback)');
                actualizarIndicadorAutoGuardado(true);
            } catch (e) { actualizarIndicadorAutoGuardado(false); }
        }
    } catch (error) {
        console.error('❌ [AUTO-GUARDADO] Error:', error);
        actualizarIndicadorAutoGuardado(false);
    }
}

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
    setTimeout(() => { if (indicador && indicador.parentNode) indicador.style.opacity = '0.6'; }, 5000);
}

// ============================================
// 📊 FUNCIONES DE NORMALIZACIÓN
// ============================================
function normalizarTexto(texto) {
    return String(texto || '')
        .toUpperCase().trim()
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/\s+/g, ' ').replace(/\./g, '').replace(/°/g, '').trim();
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
            if (item) { const datos = JSON.parse(item); if (datos && datos.grado) return datos.grado; }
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
            if (item) { const datos = JSON.parse(item); if (datos && datos.seccion) return datos.seccion; }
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
            if (item) { const datos = JSON.parse(item); if (datos && datos.tanda) return datos.tanda; }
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
                return lista.filter(est => {
                    const g = normalizarTexto(est.grado);
                    const s = normalizarTexto(est.seccion);
                    const t = normalizarTexto(est.tanda);
                    return g === gradoActual && s === seccionActual && (!t || t === tandaActual);
                });
            }
        }
        const stored = localStorage.getItem('registrosSigerd');
        if (stored) {
            const registros = JSON.parse(stored);
            if (Array.isArray(registros)) {
                return registros.filter(registro => {
                    const g = normalizarTexto(registro.grado);
                    const s = normalizarTexto(registro.seccion);
                    const t = normalizarTexto(registro.tanda);
                    return g === gradoActual && s === seccionActual && (!t || t === tandaActual);
                });
            }
        }
        return [];
    } catch (error) {
        console.error('❌ Error al leer estudiantes:', error);
        return [];
    }
}

function obtenerCantidadEstudiantes() { return obtenerEstudiantesDesdeRegistros().length; }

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
        const gradoMap = { 'Primer Grado': 1, 'Segundo Grado': 2, 'Tercer Grado': 3, 'Cuarto Grado': 4, 'Quinto Grado': 5, 'Sexto Grado': 6, '1ER': 1, '2DO': 2, '3ER': 3, '4TO': 4, '5TO': 5, '6TO': 6, '1': 1, '2': 2, '3': 3, '4': 4, '5': 5, '6': 6 };
        const gradoNormalizado = normalizarTexto(grupo.grado);
        currentGrade = gradoMap[gradoNormalizado] || gradoMap[grupo.grado] || 3;
        currentSection = grupo.seccion;
        currentTanda = grupo.tanda;
        const datosSync = localStorage.getItem('datosSincronizados');
        if (datosSync) {
            try { const datos = JSON.parse(datosSync); if (datos.anioEscolar) currentSchoolYear = datos.anioEscolar; } catch (e) {}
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

    const infoDocente = document.getElementById('infoDocenteHoja');
    if (infoDocente) { infoDocente.remove(); inyectarInfoDocenteEnHoja(); }
}

function syncData(grade, section, year, tanda) {
    if (grade !== undefined && grade >= 1 && grade <= 6) currentGrade = grade;
    if (section !== undefined) currentSection = section;
    if (year !== undefined) currentSchoolYear = year;
    if (tanda !== undefined) currentTanda = tanda;
    actualizarInfoSincronizada();
    generateEvaluationTable();
}

// ============================================
// FUNCIONES DE FECHAS / MATERIAS
// ============================================
function getCurrentSchoolYear() {
    const now = new Date();
    const beforeAugustFirst = (now.getMonth() < 7) || (now.getMonth() === 7 && now.getDate() < 1);
    return beforeAugustFirst ? `${now.getFullYear() - 1}-${now.getFullYear()}` : `${now.getFullYear()}-${now.getFullYear() + 1}`;
}

function getMateriasForGrade(grade) {
    const subjectNames = DEFAULT_GRADE_CONFIG.subjects[grade] || [];
    const materias = [];
    subjectNames.forEach(subjectName => {
        let found = materiasBase.find(m => normalizarTexto(m.nombre) === normalizarTexto(subjectName));
        if (!found && normalizarTexto(subjectName).includes('INGLES')) found = materiaIngles;
        if (found) materias.push(found);
        else materias.push({ nombre: subjectName, c1: 'Comunicativa', c2: 'Pensamiento Lógico, Creativo y Crítico', c3: 'Ética y Ciudadana' });
    });
    return materias;
}

function getPeriodsCount() { return DEFAULT_GRADE_CONFIG.periods.count || 4; }
function getPeriodNames() { return DEFAULT_GRADE_CONFIG.periods.names || ['P1', 'P2', 'P3', 'P4']; }

// ============================================
// 💾 CLAVES PARA LOCALSTORAGE (USA UID ÚNICO)
// ============================================
function getClaveEvaluacion(uid, comp, periodo, esRP) {
    if (!uid) return null;
    const tandaLimpia = (currentTanda || 'Matutina').replace(/\s+/g, '_');
    const sufijo = esRP ? `rp${periodo}` : `p${periodo}`;
    return `eval|g${currentGrade}|s${currentSection}|uid${uid}|m${currentMonth}|c${comp}|${sufijo}|t${tandaLimpia}`;
}

function parsearClaveEvaluacion(key) {
    if (!key || !key.startsWith('eval|')) return null;
    let match = key.match(/^eval\|g(\d+)\|s([A-F])\|uid(.+?)\|m(\d+)\|c(\d+)\|(p|rp)(\d+)\|t(.+)$/);
    if (match) return { formato: 'nuevo_uid', grado: parseInt(match[1]), seccion: match[2], uid: match[3], materia: parseInt(match[4]), competencia: parseInt(match[5]), esRP: match[6] === 'rp', periodo: parseInt(match[7]), tanda: match[8] };
    match = key.match(/^eval\|g(\d+)\|s([A-F])\|ord(\d+)\|m(\d+)\|c(\d+)\|(p|rp)(\d+)\|t(.+)$/);
    if (match) return { formato: 'viejo_orden', grado: parseInt(match[1]), seccion: match[2], orden: parseInt(match[3]), materia: parseInt(match[4]), competencia: parseInt(match[5]), esRP: match[6] === 'rp', periodo: parseInt(match[7]), tanda: match[8] };
    match = key.match(/^eval_(.+)_m(\d+)_c(\d+)_(p|rp)(\d+)$/);
    if (match) return { formato: 'legacy', uid: match[1], materia: parseInt(match[2]), competencia: parseInt(match[3]), esRP: match[4] === 'rp', periodo: parseInt(match[5]) };
    return null;
}

function getRecFinalClave(uid, materia) {
    if (!uid) return null;
    const tandaLimpia = (currentTanda || 'Matutina').replace(/\s+/g, '_');
    return `evalRecFinal|g${currentGrade}|s${currentSection}|uid${uid}|m${materia}|t${tandaLimpia}`;
}

function getRecEspecialClave(uid, materia) {
    if (!uid) return null;
    const tandaLimpia = (currentTanda || 'Matutina').replace(/\s+/g, '_');
    return `evalRecEsp|g${currentGrade}|s${currentSection}|uid${uid}|m${materia}|t${tandaLimpia}`;
}

// ============================================
// ☁️ GUARDAR EVALUACIÓN EN FIREBASE (MANUAL)
// ============================================
async function guardarEvaluacionEnFirebase() {
    const cedula = obtenerCedulaDocenteActual();
    if (!cedula) { mostrarToast('⚠️ No se detectó la cédula del docente.'); return; }

    mostrarToast('⏳ Guardando calificaciones en la nube...');
    const btn = document.getElementById('btnGuardarNube');
    if (btn) { btn.disabled = true; btn.innerHTML = '⏳ Guardando...'; }

    try {
        if (_timerAutoGuardado) { clearTimeout(_timerAutoGuardado); _timerAutoGuardado = null; }
        await ejecutarGuardadoSilencioso();
        _datosModificados = false;
        mostrarToast('✅ Calificaciones guardadas en la nube correctamente.');
        guardarDatosEvaluacion(currentMonth);
        actualizarIndicadorAutoGuardado(true);
    } catch (error) {
        console.error('❌ Error guardando en Firebase:', error);
        mostrarToast('❌ Error de conexión al guardar.');
    } finally {
        if (btn) { btn.disabled = false; btn.innerHTML = '💾 Guardar en la Nube'; }
    }
}

// ============================================
// 📊 CONTEO DE CALIFICACIONES (POR UID CON MIGRACIÓN)
// ============================================
function contarNotasMes(uid, materia) {
    const totales = { P: 0, T: 0, A: 0, E: 0, total: 0 };
    if (!uid) return totales;
    const tandaActualNorm = (currentTanda || 'Matutina').replace(/\s+/g, '_');
    try {
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (!key || !key.startsWith('eval|')) continue;
            const info = parsearClaveEvaluacion(key);
            if (!info) continue;
            if (info.formato === 'nuevo_uid' || info.formato === 'legacy') { if (info.uid !== uid) continue; }
            else if (info.formato === 'viejo_orden') {
                const est = obtenerEstudiantesDesdeRegistros().find(e => parseInt(e.orden) === info.orden);
                if (!est || est.uid !== uid) continue;
            }
            if (info.materia !== materia) continue;
            if (info.formato !== 'legacy' && (info.grado !== currentGrade || info.seccion !== currentSection || info.tanda !== tandaActualNorm)) continue;
            const val = (localStorage.getItem(key) || '').toUpperCase();
            if (totales[val] !== undefined) totales[val]++;
            if (['P', 'T', 'A', 'E'].includes(val)) totales.total++;
        }
    } catch (e) {}
    return totales;
}

function contarNotasTodosLosMeses(uid) {
    const totales = { P: 0, T: 0, A: 0, E: 0, total: 0 };
    const porMes = {};
    if (!uid) return { totales, porMes };
    const tandaActualNorm = (currentTanda || 'Matutina').replace(/\s+/g, '_');
    try {
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (!key || !key.startsWith('eval|')) continue;
            const info = parsearClaveEvaluacion(key);
            if (!info) continue;
            if (info.formato === 'nuevo_uid' || info.formato === 'legacy') { if (info.uid !== uid) continue; }
            else if (info.formato === 'viejo_orden') {
                const est = obtenerEstudiantesDesdeRegistros().find(e => parseInt(e.orden) === info.orden);
                if (!est || est.uid !== uid) continue;
            }
            if (info.formato !== 'legacy' && (info.grado !== currentGrade || info.seccion !== currentSection || info.tanda !== tandaActualNorm)) continue;
            const mes = info.materia;
            const val = (localStorage.getItem(key) || '').toUpperCase();
            if (!porMes[mes]) porMes[mes] = { P: 0, T: 0, A: 0, E: 0, total: 0 };
            if (totales[val] !== undefined) totales[val]++;
            if (['P', 'T', 'A', 'E'].includes(val)) { totales.total++; porMes[mes].total++; porMes[mes][val]++; }
        }
    } catch (e) {}
    return { totales, porMes };
}

// ============================================
// 👤 MODAL DE CALIFICACIONES DEL ESTUDIANTE
// ============================================
function mostrarModalEstudianteFila(row, nombre, uid) {
    const previo = document.getElementById('modalCalificacionesEstudiante');
    if (previo) previo.remove();

    let estudiante = null;
    try {
        const cedula = obtenerCedulaDocenteActual();
        if (window.__datosFirebase && window.__datosFirebase.listo && cedula && window.__datosFirebase.estudiantes[cedula]) {
            estudiante = window.__datosFirebase.estudiantes[cedula].lista.find(r => r.uid === uid);
        }
        if (!estudiante) {
            const stored = localStorage.getItem('registrosSigerd');
            if (stored) { const registros = JSON.parse(stored); if (Array.isArray(registros)) estudiante = registros.find(r => r.uid === uid); }
        }
    } catch (e) {}

    const nombreCompleto = estudiante ? `${estudiante.nombre || ''} ${estudiante.apellido || ''}`.trim() : (nombre || 'Sin nombre');
    const fotoBase64 = estudiante && estudiante.fotoBase64 ? estudiante.fotoBase64 : null;

    const overlay = document.createElement('div');
    overlay.id = 'modalCalificacionesEstudiante';
    overlay.style.cssText = 'position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(10, 20, 40, 0.75); backdrop-filter: blur(3px); display: flex; justify-content: center; align-items: flex-start; padding: 25px 20px; z-index: 99999; overflow-y: auto;';

    const box = document.createElement('div');
    box.style.cssText = 'background: #ffffff; border-radius: 16px; max-width: 900px; width: 100%; overflow: hidden; box-shadow: 0 20px 60px rgba(0,0,0,0.4); font-family: "Times New Roman", Times, serif;';

    box.innerHTML = `
        <div style="background: linear-gradient(135deg, #1a3a6b 0%, #2a5a8b 100%); padding: 14px 24px; display: flex; align-items: center; gap: 14px; border-bottom: 4px solid #ffd700;">
            <span style="font-size: 26px;">📊</span>
            <div style="flex: 1; color: #ffffff; font-size: 17px; font-weight: 700;">${nombreCompleto} <span style="font-size: 14px; opacity: 0.8;">(Fila: ${row})</span></div>
        </div>
        <div style="padding: 20px 24px; display: grid; grid-template-columns: 260px 1fr; gap: 22px;">
            <div style="display: flex; flex-direction: column; gap: 12px;">
                <div style="width: 140px; height: 140px; margin: 0 auto; border: 3px solid #1a3a6b; border-radius: 14px; background: #f0f4fa; display: flex; align-items: center; justify-content: center;">
                    ${fotoBase64 ? `<img src="${fotoBase64}" style="width: 100%; height: 100%; object-fit: cover; border-radius: 11px;">` : '<span style="font-size: 52px; color: #aabac8;">📷</span>'}
                </div>
                ${estudiante ? `<div style="font-size: 12px; color: #555; text-align: center;">${estudiante.id ? `<div>ID: ${estudiante.id}</div>` : ''}${estudiante.edad ? `<div>Edad: ${estudiante.edad} años</div>` : ''}</div>` : ''}
            </div>
            <div style="display: flex; flex-direction: column; gap: 14px;">
                <div style="font-size: 12px; font-weight: 700; color: #1a3a6b; margin-bottom: 8px;">📖 Materia actual: ${getMateriasForGrade(currentGrade)[currentMonth]?.nombre || 'Materia'}</div>
                <div style="font-size: 12px; color: #555;">Las calificaciones completas se muestran en la tabla principal.</div>
            </div>
        </div>
        <button onclick="document.getElementById('modalCalificacionesEstudiante').remove()" style="display: block; width: calc(100% - 48px); margin: 0 24px 20px; padding: 11px; background: #2a7a4a; color: white; border: none; border-radius: 50px; font-size: 14px; font-weight: 700; cursor: pointer;">✕ CERRAR</button>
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
        btn.innerHTML = '💾 Guardar en la Nube';
        btn.title = 'Guardado automático cada 15 segundos. Este botón fuerza el guardado inmediato.';
        btn.style.cssText = 'background: linear-gradient(135deg, #6f42c1 0%, #5a32a3 100%); color: white; border: none; padding: 8px 20px; border-radius: 8px; font-family: "Times New Roman", serif; font-size: 13px; font-weight: bold; cursor: pointer; transition: all 0.3s ease; box-shadow: 0 2px 8px rgba(111, 66, 193, 0.3); display: flex; align-items: center; gap: 6px;';
        btn.onmouseover = () => { btn.style.transform = 'translateY(-2px)'; btn.style.boxShadow = '0 6px 20px rgba(111, 66, 193, 0.4)'; };
        btn.onmouseout = () => { btn.style.transform = 'translateY(0)'; btn.style.boxShadow = '0 2px 8px rgba(111, 66, 193, 0.3)'; };
        btn.onclick = guardarEvaluacionEnFirebase;
        rowControls.appendChild(btn);
    }
}

// ============================================
// 🆕 OCULTAR BOTONES DE AGREGAR/ELIMINAR FILA
// ============================================
function ocultarBotonesInnecesarios() {
    const addBtn = document.getElementById('addRowBtn');
    const delBtn = document.getElementById('deleteRowBtn');
    if (addBtn) addBtn.style.display = 'none';
    if (delBtn) delBtn.style.display = 'none';
}

// ============================================
// GENERAR TABLA PRINCIPAL (CON data-uid)
// ============================================
function generateEvaluationTable() {
    const container = document.getElementById('tabla-container');
    if (!container) return;

    const materias = getMateriasForGrade(currentGrade);
    if (currentMonth >= materias.length) currentMonth = 0;
    const materiaActual = materias[currentMonth] || { nombre: 'Materia' };
    const periodsCount = getPeriodsCount();
    const periodNames = getPeriodNames();

    const estudiantes = obtenerEstudiantesDesdeRegistros();
    const mapaPorOrden = {};
    estudiantes.forEach(est => {
        const ord = parseInt(est.orden);
        if (!isNaN(ord) && ord >= 1 && ord <= totalRows) mapaPorOrden[ord] = est;
    });

    let html = '<table><thead><tr>';
    html += `<th rowspan="3" style="width:35px;">Nº</th>`;
    for (let c = 1; c <= 3; c++) {
        const compText = c === 1 ? materiaActual.c1 : (c === 2 ? materiaActual.c2 : materiaActual.c3);
        html += `<th colspan="${periodsCount * 2}" class="att-week-header-${(c % 6) + 1}" style="font-size:10px;">C${c}: ${compText}</th>`;
    }
    html += `<th colspan="3" class="att-summary-header-${(currentMonth % 6) + 1}">Promedio por competencia</th>`;
    html += `<th rowspan="3" class="att-day-header">Final del área</th>`;
    html += `<th rowspan="3" class="att-day-header">Recuperación final</th>`;
    if (currentGrade >= 3) html += `<th rowspan="3" class="att-day-header">Recuperación especial</th>`;
    html += '</tr><tr>';

    for (let c = 1; c <= 3; c++) {
        for (let p = 1; p <= periodsCount; p++) {
            html += `<th class="att-day-header">${periodNames[p - 1] || 'P' + p}</th>`;
            html += `<th class="att-day-header">RP${p}</th>`;
        }
    }
    html += `<th class="att-day-header">C1</th><th class="att-day-header">C2</th><th class="att-day-header">C3</th></tr></thead><tbody>`;

    for (let row = 1; row <= totalRows; row++) {
        const tieneEstudiante = !!mapaPorOrden[row];
        const est = tieneEstudiante ? mapaPorOrden[row] : null;
        const rowClass = tieneEstudiante ? '' : ' row-bloqueada';
        const uidEstudiante = est ? (est.uid || '') : '';

        html += `<tr class="${rowClass}" data-uid="${uidEstudiante}" data-orden="${tieneEstudiante ? row : ''}" data-row="${row}">`;
        const nombreEstudiante = est ? `${est.nombre || ''} ${est.apellido || ''}`.trim() : '';
        html += `<td class="num-col ${tieneEstudiante ? 'num-col-clickeable' : 'num-col-bloqueado'}" data-nombre="${nombreEstudiante.replace(/"/g, '&quot;')}" data-row="${row}" data-uid="${uidEstudiante}" data-orden="${tieneEstudiante ? row : ''}" title="${tieneEstudiante ? '👤 ' + nombreEstudiante : 'Sin estudiante registrado'}">${row}</td>`;

        for (let c = 1; c <= 3; c++) {
            for (let p = 1; p <= periodsCount; p++) {
                const idP = `att-r${row}-c${c}-p${p}-m${currentMonth}`;
                const idRP = `att-r${row}-c${c}-rp${p}-m${currentMonth}`;
                if (!tieneEstudiante) {
                    html += `<td class="bloqueado-cell"><input type="text" maxlength="3" class="att-day-input att-bloqueado" id="${idP}" readonly value="-" style="background:#f0f0f0!important;color:#999!important;cursor:not-allowed!important;" title="Sin estudiante"></td>`;
                    html += `<td class="bloqueado-cell"><input type="text" maxlength="3" class="att-day-input att-bloqueado" id="${idRP}" readonly value="-" style="background:#f0f0f0!important;color:#999!important;cursor:not-allowed!important;" title="Sin estudiante"></td>`;
                } else {
                    html += `<td><input type="text" maxlength="3" class="att-day-input" id="${idP}" data-uid="${uidEstudiante}" data-orden="${row}" data-dia="${p}" data-mes="${currentMonth}" data-comp="${c}" data-rp="0" placeholder="-" oninput="validateEval(this, ${row}, ${currentMonth})" onkeydown="handleEvalNav(event)"></td>`;
                    html += `<td style="background-color:#fce8e6;"><input type="text" maxlength="3" class="att-day-input" id="${idRP}" data-uid="${uidEstudiante}" data-orden="${row}" data-dia="${p}" data-mes="${currentMonth}" data-comp="${c}" data-rp="1" placeholder="RP" oninput="validateEval(this, ${row}, ${currentMonth})" onkeydown="handleEvalNav(event)"></td>`;
                }
            }
        }

        // Promedios por competencia + final + recuperaciones
        if (!tieneEstudiante) {
            html += `<td><input type="text" class="att-summary-input" id="avg-c1-r${row}-m${currentMonth}" readonly value="-" style="background:#f0f0f0!important;color:#999!important;"></td>`;
            html += `<td><input type="text" class="att-summary-input" id="avg-c2-r${row}-m${currentMonth}" readonly value="-" style="background:#f0f0f0!important;color:#999!important;"></td>`;
            html += `<td><input type="text" class="att-summary-input" id="avg-c3-r${row}-m${currentMonth}" readonly value="-" style="background:#f0f0f0!important;color:#999!important;"></td>`;
            html += `<td><input type="text" class="att-summary-input" id="final-r${row}-m${currentMonth}" readonly value="-" style="background:#f0f0f0!important;color:#999!important;"></td>`;
            html += `<td><input type="text" class="att-summary-input" id="recfinal-r${row}-m${currentMonth}" readonly value="-" style="background:#f0f0f0!important;color:#999!important;"></td>`;
            if (currentGrade >= 3) html += `<td><input type="text" class="att-summary-input" id="recesp-r${row}-m${currentMonth}" readonly value="-" style="background:#f0f0f0!important;color:#999!important;"></td>`;
        } else {
            html += `<td><input type="text" class="att-summary-input presente" id="avg-c1-r${row}-m${currentMonth}" readonly></td>`;
            html += `<td><input type="text" class="att-summary-input" id="avg-c2-r${row}-m${currentMonth}" readonly></td>`;
            html += `<td><input type="text" class="att-summary-input" id="avg-c3-r${row}-m${currentMonth}" readonly></td>`;
            html += `<td><input type="text" class="att-summary-input" id="final-r${row}-m${currentMonth}" readonly></td>`;
            html += `<td contenteditable="true" class="att-summary-input rec-final-input" id="recfinal-r${row}-m${currentMonth}" data-uid="${uidEstudiante}" data-orden="${row}" data-mes="${currentMonth}" data-last-valid-value="0"></td>`;
            if (currentGrade >= 3) html += `<td contenteditable="true" class="att-summary-input rec-especial-input" id="recesp-r${row}-m${currentMonth}" data-uid="${uidEstudiante}" data-orden="${row}" data-mes="${currentMonth}" data-last-valid-value="0"></td>`;
        }
        html += '</tr>';
    }

    // Fila de totales (conteo de aprobados por columna)
    html += `<tr class="total-row"><td>Total</td>`;
    for (let c = 1; c <= 3; c++) {
        for (let p = 1; p <= periodsCount; p++) {
            html += `<td><span class="total-col" id="total-p-r${p}-c${c}-m${currentMonth}">0</span></td>`;
            html += `<td><span class="total-col" id="total-rp-r${p}-c${c}-m${currentMonth}">0</span></td>`;
        }
    }
    html += `<td></td><td></td><td></td><td></td><td></td>`;
    if (currentGrade >= 3) html += `<td></td>`;
    html += `</tr></tbody></table>`;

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

    // Llenar selector de materias
    const sel = document.getElementById('monthSelector');
    if (sel) {
        sel.innerHTML = '';
        materias.forEach((m, idx) => {
            const opt = document.createElement('option');
            opt.value = idx;
            opt.textContent = m.nombre;
            if (idx === currentMonth) opt.selected = true;
            sel.appendChild(opt);
        });
    }

    cargarDatosEvaluacion();
    actualizarInfoSincronizada();

    for (let row = 1; row <= totalRows; row++) calculateRowEval(row, currentMonth);
    calculateColumnTotalsEval(currentMonth);
    bloquearFilasSinEstudiantes();

    inyectarBotonGuardarNube();
    ocultarBotonesInnecesarios();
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
        const inputs = document.querySelectorAll(`#tabla-container input[id^="att-r${row}-"]`);
        inputs.forEach(input => {
            if (!tieneEstudiante) {
                input.value = '-';
                input.className = 'att-day-input att-bloqueado';
                input.readOnly = true;
                input.style.cssText = 'background:#f0f0f0!important;color:#999!important;cursor:not-allowed!important;border:none!important;';
                input.title = 'Sin estudiante registrado';
                input.oninput = null;
                input.onkeydown = null;
            } else {
                if (input.classList.contains('att-bloqueado')) {
                    input.value = '';
                    input.className = 'att-day-input';
                    input.readOnly = false;
                    input.style.cssText = '';
                    input.title = '';
                    input.oninput = function() { validateEval(this, row, currentMonth); };
                    input.onkeydown = function(e) { handleEvalNav(e); };
                }
            }
        });
        if (!tieneEstudiante) {
            ['avg-c1', 'avg-c2', 'avg-c3', 'final', 'recfinal', 'recesp'].forEach(prefix => {
                const el = document.getElementById(`${prefix}-r${row}-m${currentMonth}`);
                if (el) { el.value = '-'; el.style.background = '#f0f0f0'; el.style.color = '#999'; }
            });
        }
    }
}

// ============================================
// VALIDACIÓN Y GUARDADO LOCAL (POR UID) + AUTO-GUARDADO
// ============================================
function validateEval(input, row, month) {
    if (input.classList.contains('att-bloqueado')) { input.value = '-'; return; }
    let val = input.value.replace(/[^0-9]/g, '');
    if (val !== '') {
        let num = parseInt(val, 10);
        if (num > 100) num = 100;
        val = String(num);
    }
    input.value = val;

    const uid = input.dataset.uid;
    const comp = parseInt(input.dataset.comp);
    const per = parseInt(input.dataset.dia);
    const esRP = input.dataset.rp === '1';
    if (uid && comp && per) {
        const key = getClaveEvaluacion(uid, comp, per, esRP);
        if (key) {
            if (val && val !== '-') localStorage.setItem(key, val);
            else localStorage.removeItem(key);
        }
    }

    input.classList.toggle('att-hyphen', val === '-');
    calculateRowEval(row, month);
    calculateColumnTotalsEval(month);
    guardarDatosEvaluacion(month);
    programarAutoGuardado();
}

function calculateRowEval(row, month) {
    const periodsCount = getPeriodsCount();
    let promediosComp = [null, null, null];

    for (let c = 1; c <= 3; c++) {
        let sum = 0, validos = 0;
        for (let p = 1; p <= periodsCount; p++) {
            const pInput = document.getElementById(`att-r${row}-c${c}-p${p}-m${month}`);
            const rpInput = document.getElementById(`att-r${row}-c${c}-rp${p}-m${month}`);
            if (!pInput) continue;
            let pVal = pInput.value !== '' && pInput.value !== '-' ? parseFloat(pInput.value) : null;
            let rpVal = rpInput && rpInput.value !== '' && rpInput.value !== '-' ? parseFloat(rpInput.value) : null;
            let valorUsar = null;
            if (pVal !== null && pVal >= NOTA_MINIMA_APROBATORIA) valorUsar = pVal;
            else if (pVal !== null && pVal < NOTA_MINIMA_APROBATORIA && rpVal !== null) valorUsar = rpVal;
            else if (pVal !== null && pVal < NOTA_MINIMA_APROBATORIA) valorUsar = pVal;
            else if (pVal === null && rpVal !== null) valorUsar = rpVal;
            if (valorUsar !== null && !isNaN(valorUsar)) {
                if (valorUsar > 100) valorUsar = 100;
                sum += valorUsar; validos++;
            }
        }
        if (validos > 0) promediosComp[c - 1] = Math.round(sum / validos);
    }

    ['avg-c1', 'avg-c2', 'avg-c3'].forEach((prefix, idx) => {
        const el = document.getElementById(`${prefix}-r${row}-m${month}`);
        if (el && !el.classList.contains('att-bloqueado')) {
            el.value = promediosComp[idx] !== null ? promediosComp[idx] : '';
            el.style.color = promediosComp[idx] !== null && promediosComp[idx] < NOTA_MINIMA_APROBATORIA ? '#c5221f' : '';
        }
    });

    const finalEl = document.getElementById(`final-r${row}-m${month}`);
    if (finalEl && !finalEl.classList.contains('att-bloqueado')) {
        if (promediosComp.every(v => v !== null)) {
            let finalGrade = Math.round((promediosComp[0] + promediosComp[1] + promediosComp[2]) / 3);
            if (finalGrade > 100) finalGrade = 100;
            finalEl.value = finalGrade;
            finalEl.style.color = finalGrade < NOTA_MINIMA_APROBATORIA ? '#c5221f' : '#137333';
        } else {
            finalEl.value = '';
        }
    }
}

function calculateColumnTotalsEval(month) {
    const estudiantes = obtenerEstudiantesDesdeRegistros();
    const mapaPorOrden = {};
    estudiantes.forEach(est => { const o = parseInt(est.orden); if (o) mapaPorOrden[o] = est; });
    const periodsCount = getPeriodsCount();

    for (let c = 1; c <= 3; c++) {
        for (let p = 1; p <= periodsCount; p++) {
            let pCount = 0, rpCount = 0;
            Object.keys(mapaPorOrden).forEach(row => {
                const pInput = document.getElementById(`att-r${row}-c${c}-p${p}-m${month}`);
                const rpInput = document.getElementById(`att-r${row}-c${c}-rp${p}-m${month}`);
                if (pInput && parseFloat(pInput.value) >= NOTA_MINIMA_APROBATORIA) pCount++;
                if (rpInput && parseFloat(rpInput.value) >= NOTA_MINIMA_APROBATORIA) rpCount++;
            });
            const totalP = document.getElementById(`total-p-r${p}-c${c}-m${month}`);
            const totalRP = document.getElementById(`total-rp-r${p}-c${c}-m${month}`);
            if (totalP) totalP.textContent = pCount;
            if (totalRP) totalRP.textContent = rpCount;
        }
    }
}

function guardarDatosEvaluacion(month) {
    const inputs = document.querySelectorAll('.att-day-input[data-uid]');
    inputs.forEach(input => {
        const uid = input.dataset.uid;
        const comp = parseInt(input.dataset.comp);
        const per = parseInt(input.dataset.dia);
        const esRP = input.dataset.rp === '1';
        if (!uid || !comp || !per || input.classList.contains('att-bloqueado')) return;
        const key = getClaveEvaluacion(uid, comp, per, esRP);
        if (!key) return;
        const val = input.value ? input.value.toUpperCase().trim() : '';
        if (val && val !== '-') localStorage.setItem(key, val);
        else localStorage.removeItem(key);
    });

    document.querySelectorAll('td.rec-final-input[data-uid], td.rec-especial-input[data-uid]').forEach(cell => {
        const uid = cell.dataset.uid;
        const val = (cell.innerText || '').trim();
        const esEsp = cell.classList.contains('rec-especial-input');
        const key = esEsp ? getRecEspecialClave(uid, month) : getRecFinalClave(uid, month);
        if (!key) return;
        if (val) localStorage.setItem(key, val);
        else localStorage.removeItem(key);
    });
}

// ✅ CARGAR DATOS CON MIGRACIÓN AUTOMÁTICA (orden → uid)
function cargarDatosEvaluacion() {
    const cedula = obtenerCedulaDocenteActual();
    let datosCargadosDeFirebase = false;

    if (window.__datosFirebase && window.__datosFirebase.listo && cedula) {
        const datosEval = window.__datosFirebase.evaluaciones && window.__datosFirebase.evaluaciones[cedula];
        if (datosEval && Array.isArray(datosEval.registros)) {
            const registrosMateria = datosEval.registros.filter(r => r.materia === currentMonth);
            if (registrosMateria.length > 0) {
                const estudiantes = obtenerEstudiantesDesdeRegistros();
                registrosMateria.forEach(reg => {
                    let uidBuscado = reg.uid;
                    if (!uidBuscado && reg.orden) {
                        const est = estudiantes.find(e => parseInt(e.orden) === parseInt(reg.orden));
                        if (est) uidBuscado = est.uid;
                    }
                    if (!uidBuscado) return;
                    const input = document.querySelector(`.att-day-input[data-uid="${uidBuscado}"][data-comp="${reg.competencia}"][data-dia="${reg.periodo}"][data-rp="${reg.esRP ? '1' : '0'}"]`);
                    if (input && !input.classList.contains('att-bloqueado')) {
                        input.value = reg.valor;
                        datosCargadosDeFirebase = true;
                    }
                });
            }
            if (Array.isArray(datosEval.recuperaciones)) {
                datosEval.recuperaciones.filter(r => r.materia === currentMonth).forEach(rec => {
                    const cell = document.querySelector(`td.${rec.tipo === 'especial' ? 'rec-especial-input' : 'rec-final-input'}[data-uid="${rec.uid}"]`);
                    if (cell) { cell.innerText = rec.valor; cell.dataset.lastValidValue = rec.valor; }
                });
            }
        }
    }

    if (!datosCargadosDeFirebase) {
        const inputs = document.querySelectorAll('.att-day-input[data-uid]');
        inputs.forEach(input => {
            const uid = input.dataset.uid;
            const comp = parseInt(input.dataset.comp);
            const per = parseInt(input.dataset.dia);
            const esRP = input.dataset.rp === '1';
            if (!uid || !comp || !per || input.classList.contains('att-bloqueado')) return;
            const key = getClaveEvaluacion(uid, comp, per, esRP);
            if (!key) return;
            const val = localStorage.getItem(key);
            if (val) input.value = val;
        });

        document.querySelectorAll('td.rec-final-input[data-uid], td.rec-especial-input[data-uid]').forEach(cell => {
            const uid = cell.dataset.uid;
            const esEsp = cell.classList.contains('rec-especial-input');
            const key = esEsp ? getRecEspecialClave(uid, currentMonth) : getRecFinalClave(uid, currentMonth);
            if (!key) return;
            const val = localStorage.getItem(key);
            if (val) { cell.innerText = val; cell.dataset.lastValidValue = val; }
        });
    }
}

// ============================================
// CAMBIAR MATERIA
// ============================================
function cambiarMes() {
    if (_datosModificados) {
        console.log('💾 [CAMBIO MATERIA] Guardando datos pendientes...');
        ejecutarGuardadoSilencioso();
        _datosModificados = false;
        if (_timerAutoGuardado) { clearTimeout(_timerAutoGuardado); _timerAutoGuardado = null; }
    }
    guardarDatosEvaluacion(currentMonth);
    currentMonth = parseInt(document.getElementById('monthSelector').value);
    generateEvaluationTable();
    setTimeout(() => { actualizarContadorFeriados(); }, 100);
}

// ============================================
// NAVEGACIÓN CON TECLADO
// ============================================
function handleEvalNav(e) {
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
        if (nextCol >= 0 && nextCol < targetInputs.length) { targetInputs[nextCol].focus(); targetInputs[nextCol].select(); }
    }
}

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
// CONTADOR DE FERIADOS (compatibilidad)
// ============================================
function actualizarContadorFeriados() {
    const feriadosInfo = document.getElementById('feriadosInfo');
    if (feriadosInfo) {
        feriadosInfo.textContent = `📅 ${getMateriasForGrade(currentGrade).length} materias`;
    }
}

// ============================================
// DIAGNÓSTICO Y SINCRONIZACIÓN
// ============================================
function diagnosticarSincronizacion() {
    console.log('========== DIAGNÓSTICO EVALUACIÓN ==========');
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
    generateEvaluationTable();
    mostrarToast('🔄 Sincronización forzada completada');
}

// ============================================
// EXPORTAR FUNCIONES
// ============================================
window.syncData = syncData;
window.aplicarDatosSincronizados = aplicarDatosSincronizados;
window.actualizarInfoSincronizada = actualizarInfoSincronizada;
window.cambiarMes = cambiarMes;
window.forzarSincronizacion = forzarSincronizacion;
window.diagnosticarSincronizacion = diagnosticarSincronizacion;
window.obtenerEstudiantesDesdeRegistros = obtenerEstudiantesDesdeRegistros;
window.validateEval = validateEval;
window.handleEvalNav = handleEvalNav;
window.calculateRowEval = calculateRowEval;
window.calculateColumnTotalsEval = calculateColumnTotalsEval;
window.guardarDatosEvaluacion = guardarDatosEvaluacion;
window.cargarDatosEvaluacion = cargarDatosEvaluacion;
window.guardarEvaluacionEnFirebase = guardarEvaluacionEnFirebase;
window.getClaveEvaluacion = getClaveEvaluacion;
window.parsearClaveEvaluacion = parsearClaveEvaluacion;
window.obtenerCedulaDocenteActual = obtenerCedulaDocenteActual;
window.obtenerNombreDocente = obtenerNombreDocente;

// ============================================
// 🛡️ INICIALIZACIÓN A PRUEBA DE BALAS
// ============================================
function iniciarSistemaEvaluacion() {
    console.log('🚀 [EVALUACIÓN] Iniciando sistema...');
    aplicarDatosSincronizados();
    currentMonth = 0;
    const schoolYearText = document.getElementById('schoolYearText');
    if (schoolYearText) schoolYearText.textContent = currentSchoolYear;
    const monthSelector = document.getElementById('monthSelector');
    if (monthSelector) monthSelector.value = currentMonth;

    generateEvaluationTable();
    inyectarInfoDocenteEnHoja();

    window.addEventListener('beforeunload', () => {
        guardarDatosEvaluacion(currentMonth);
        if (_datosModificados) console.log('💾 [CIERRE] Guardando datos locales antes de cerrar...');
    });

    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') {
            guardarDatosEvaluacion(currentMonth);
            if (_datosModificados) {
                console.log('💾 [OCULTAR] Guardando en Firebase al ocultar pestaña...');
                ejecutarGuardadoSilencioso();
                _datosModificados = false;
            }
        }
    });

    window.addEventListener('firebaseDatosActualizados', function(e) {
        if (e.detail && (e.detail.coleccion === 'estudiantes' || e.detail.coleccion === 'asignaciones' || e.detail.coleccion === 'evaluaciones')) {
            console.log('🔄 [EVALUACIÓN] Datos actualizados en Firebase en tiempo real.');
            aplicarDatosSincronizados();
            generateEvaluationTable();
        }
    });

    document.addEventListener('formulariosActualizado', () => { setTimeout(() => { aplicarDatosSincronizados(); generateEvaluationTable(); }, 300); });

    setInterval(function() {
        let hashFirebase = '';
        const cedulaDocente = obtenerCedulaDocenteActual();
        if (window.__datosFirebase && window.__datosFirebase.listo && window.__datosFirebase.estudiantes && cedulaDocente) {
            const lista = window.__datosFirebase.estudiantes[cedulaDocente]?.lista || [];
            const filtrados = lista.filter(est => {
                const grupo = obtenerGrupoActual();
                return normalizarTexto(est.grado) === normalizarTexto(grupo.grado) && normalizarTexto(est.seccion) === normalizarTexto(grupo.seccion) && (!normalizarTexto(est.tanda) || normalizarTexto(est.tanda) === normalizarTexto(grupo.tanda));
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
                    const filtrados = registros.filter(r => normalizarTexto(r.grado) === normalizarTexto(grupo.grado) && normalizarTexto(r.seccion) === normalizarTexto(grupo.seccion) && (!normalizarTexto(r.tanda) || normalizarTexto(r.tanda) === normalizarTexto(grupo.tanda)));
                    hashLocal = filtrados.length + '|' + filtrados.map(r => (r.uid || r.orden || '')).join(',');
                }
            } catch (e) {}
        }
        const hashTotal = 'FB:' + hashFirebase + '||LS:' + hashLocal;
        if (hashTotal !== _ultimoHashRegistros) {
            _ultimoHashRegistros = hashTotal;
            aplicarDatosSincronizados();
            generateEvaluationTable();
        }
        const grupo = obtenerGrupoActual();
        const grupoActual = `${grupo.grado}|${grupo.seccion}|${grupo.tanda}`;
        if (grupoActual !== _grupoAnterior) {
            _grupoAnterior = grupoActual;
            aplicarDatosSincronizados();
            generateEvaluationTable();
        }
    }, 3000);

    setTimeout(diagnosticarSincronizacion, 2000);
    console.log('✅ [EVALUACIÓN] Inicialización completada.');
    console.log('🔄 [AUTO-GUARDADO] Activo: cada 15 segundos con cambios pendientes.');
}

if (window.__datosFirebase && window.__datosFirebase.listo) {
    iniciarSistemaEvaluacion();
} else {
    window.addEventListener('firebaseDatosListos', iniciarSistemaEvaluacion, { once: true });
    setTimeout(() => {
        if (!window.__datosFirebase || !window.__datosFirebase.listo) {
            console.warn('⚠️ [EVALUACIÓN] Timeout de Firebase. Iniciando con fallback.');
            iniciarSistemaEvaluacion();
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

console.log('📚 REGISTRO-EVALUACION.js cargado - 45 filas fijas + filas bloqueadas + sin botones agregar/eliminar + Firebase por cédula + auto-guardado 15s');