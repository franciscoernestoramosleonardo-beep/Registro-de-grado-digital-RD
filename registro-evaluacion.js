/**
============================================
REGISTRO-EVALUACION.JS - VERSIÓN FINAL CORREGIDA
✅ 45 FILAS FIJAS
✅ FILAS SIN ESTUDIANTE BLOQUEADAS
✅ SIN BOTONES DE AGREGAR/ELIMINAR FILA
✅ DOCENTE DETECTADO POR CÉDULA DESDE LA SESIÓN
✅ CARGA ROBUSTA DE ESTUDIANTES DESDE FIREBASE
✅ FORMATO DE TABLA POR GRADO:
   - 1RO Y 2DO: SIN RP por periodo, SIN Rec. Especial
   - 3RO A 6TO: CON RP por periodo, CON Rec. Especial
✅ BORDE DERECHO DE LA TABLA REFORZADO
✅ GUARDADO/CARGA EN FIREBASE POR CÉDULA (COLECCIÓN "evaluaciones")
✅ BOTÓN "💾 GUARDAR EN LA NUBE" + AUTO-GUARDADO CADA 15 SEGUNDOS
✅ NOTAS ATADAS AL UID
✅ MODAL COMPLETO DE CALIFICACIONES
✅ VALIDACIÓN: Rec Final / Rec Especial >= Final del Área
✅ ARRANQUE GARANTIZADO (con o sin Firebase)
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
let _timerAutoGuardado = null;
let _datosModificados = false;
let totalPages = 7;

const MESES = ['Agosto','Septiembre','Octubre','Noviembre','Diciembre','Enero','Febrero','Marzo','Abril','Mayo','Junio'];
const DIAS_SEMANA = ['Lunes','Martes','Miércoles','Jueves','Viernes'];
const NOTA_MINIMA_APROBATORIA = 65;

const materiasBase = [
    { nombre: 'LENGUA ESPAÑOLA', c1: 'Comunicativa: Expresa y comprende, de forma oral y escrita en contextos variados', c2: 'Pensamiento Lógico, Creativo y Crítico: Expone con creatividad y de manera crítica', c3: 'Ética y Ciudadana: Describe problemas sociales de manera colectiva' },
    { nombre: 'MATEMÁTICA', c1: 'Comunicativa: Representa su comprensión de los enunciados de problemas matemáticos', c2: 'Pensamiento Lógico, Creativo y Crítico: Utiliza en forma sistemática estrategias', c3: 'Ética y Ciudadana: Interpreta posibles soluciones a situaciones del entorno' },
    { nombre: 'CIENCIAS SOCIALES', c1: 'Comunicativa: Comunica sus ideas sobre acontecimientos, a partir del análisis', c2: 'Pensamiento Lógico, Creativo y Crítico: Utiliza procedimientos científicos', c3: 'Ética y Ciudadana: Integra en su vida el respeto a sí mismo y a las demás' },
    { nombre: 'CIENCIAS DE LA NATURALEZA', c1: 'Comunicativa: Ofrece explicaciones de observaciones, exploraciones e inferencias', c2: 'Pensamiento Lógico, Creativo y Crítico: Aplica sencillos y organizados procedimientos', c3: 'Ética y Ciudadana: Asume una actitud preventiva, interrogativa y en armonía' },
    { nombre: 'EDUCACIÓN FÍSICA', c1: 'Comunicativa: Establece comunicación armónica con las demás personas', c2: 'Pensamiento Lógico, Creativo y Crítico: Maneja la noción de su esquema corporal', c3: 'Ética y Ciudadana: Realiza actividades motrices en interacción con el grupo' },
    { nombre: 'FORMACIÓN INTEGRAL HUMANA Y RELIGIOSA', c1: 'Comunicativa: Plantea sus ideas sobre las diferentes etapas de la vida', c2: 'Pensamiento Lógico, Creativo y Crítico: Practica normas de convivencia', c3: 'Ética y Ciudadana: Demuestra valoración de la vida humana y de la creación' },
    { nombre: 'EDUCACIÓN ARTÍSTICA', c1: 'Comunicativa: Intercambia ideas, conceptos y sentimientos', c2: 'Pensamiento Lógico, Creativo y Crítico: Incorpora en sus expresiones artísticas', c3: 'Ética y Ciudadana: Participa en actividades artísticas grupales' }
];
const materiaIngles = { nombre: 'INGLÉS (LENGUAS EXTRANJERAS)', c1: 'Comunicativa: Comprende y expresa información, ideas, sentimientos', c2: 'Pensamiento Lógico, Creativo y Crítico: Identifica, organiza y comparte información', c3: 'Ética y Ciudadana: Interactúa con cortesía, aceptación, asertividad' };

const DEFAULT_GRADE_CONFIG = {
    subjects: {
        1: ['LENGUA ESPAÑOLA','MATEMÁTICA','CIENCIAS SOCIALES','CIENCIAS DE LA NATURALEZA','EDUCACIÓN FÍSICA','FORMACIÓN INTEGRAL HUMANA Y RELIGIOSA','EDUCACIÓN ARTÍSTICA'],
        2: ['LENGUA ESPAÑOLA','MATEMÁTICA','CIENCIAS SOCIALES','CIENCIAS DE LA NATURALEZA','EDUCACIÓN FÍSICA','FORMACIÓN INTEGRAL HUMANA Y RELIGIOSA','EDUCACIÓN ARTÍSTICA'],
        3: ['LENGUA ESPAÑOLA','MATEMÁTICA','CIENCIAS SOCIALES','CIENCIAS DE LA NATURALEZA','EDUCACIÓN FÍSICA','FORMACIÓN INTEGRAL HUMANA Y RELIGIOSA','EDUCACIÓN ARTÍSTICA'],
        4: ['LENGUA ESPAÑOLA','MATEMÁTICA','CIENCIAS SOCIALES','CIENCIAS DE LA NATURALEZA','INGLÉS (LENGUAS EXTRANJERAS)','EDUCACIÓN FÍSICA','FORMACIÓN INTEGRAL HUMANA Y RELIGIOSA','EDUCACIÓN ARTÍSTICA'],
        5: ['LENGUA ESPAÑOLA','MATEMÁTICA','CIENCIAS SOCIALES','CIENCIAS DE LA NATURALEZA','INGLÉS (LENGUAS EXTRANJERAS)','EDUCACIÓN FÍSICA','FORMACIÓN INTEGRAL HUMANA Y RELIGIOSA','EDUCACIÓN ARTÍSTICA'],
        6: ['LENGUA ESPAÑOLA','MATEMÁTICA','CIENCIAS SOCIALES','CIENCIAS DE LA NATURALEZA','INGLÉS (LENGUAS EXTRANJERAS)','EDUCACIÓN FÍSICA','FORMACIÓN INTEGRAL HUMANA Y RELIGIOSA','EDUCACIÓN ARTÍSTICA']
    },
    periods: { count: 4, names: ['P1','P2','P3','P4'], weights: [25,25,25,25] }
};

// ============================================
// CÉDULA DEL DOCENTE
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
    } catch (e) { console.warn('⚠️ Error obteniendo cédula de sesión:', e); }
    return null;
}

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
// INYECTAR INFO DEL DOCENTE EN LA HOJA
// ============================================
function inyectarInfoDocenteEnHoja() {
    if (document.getElementById('infoDocenteHoja')) return;
    const nombreDocente = obtenerNombreDocente();
    const cedula = obtenerCedulaDocenteActual() || '---';
    const grupo = obtenerGrupoActual();
    const infoDocente = document.createElement('div');
    infoDocente.id = 'infoDocenteHoja';
    infoDocente.style.cssText = `display:flex;justify-content:space-between;align-items:center;margin:10px 0 12px 0;padding:10px 14px;background:linear-gradient(135deg,#f0f4f8 0%,#e8edf5 100%);border-radius:8px;border-left:4px solid #1a3a6b;border-right:4px solid #ffd700;flex-wrap:wrap;gap:10px;font-family:'Times New Roman',Times,serif;`;
    infoDocente.innerHTML = `
        <div style="display:flex;align-items:center;gap:10px;flex:1;min-width:200px;">
            <div style="width:38px;height:38px;background:#1a3a6b;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:18px;color:#ffd700;box-shadow:0 2px 6px rgba(0,0,0,0.15);flex-shrink:0;">👨‍🏫</div>
            <div>
                <div style="color:#6c757d;font-size:9px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;">Docente Asignado</div>
                <div style="color:#1a2a4a;font-size:14px;font-weight:700;letter-spacing:0.5px;">${nombreDocente}</div>
                <div style="color:#4a6a8a;font-size:10px;margin-top:1px;">📋 Cédula: ${cedula}</div>
            </div>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <div style="background:#1a3a6b;padding:5px 10px;border-radius:5px;color:white;font-size:10px;font-weight:600;">📚 ${grupo.grado}</div>
            <div style="background:#2a5a8b;padding:5px 10px;border-radius:5px;color:white;font-size:10px;font-weight:600;">📝 Sec. ${grupo.seccion}</div>
            <div style="background:#3a6a9b;padding:5px 10px;border-radius:5px;color:white;font-size:10px;font-weight:600;">🕐 ${grupo.tanda}</div>
        </div>`;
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
            }`;
        document.head.appendChild(style);
    }
}

// ============================================
// AUTO-GUARDADO EN FIREBASE (DEBOUNCE 15s)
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
        const conRP = llevaRP(currentGrade);
        document.querySelectorAll('.att-day-input[data-uid]').forEach(input => {
            const uid = input.dataset.uid;
            const comp = parseInt(input.dataset.comp);
            const per = parseInt(input.dataset.dia);
            const esRP = input.dataset.rp === '1';
            if (esRP && !conRP) return;
            const valor = input.value.toUpperCase().trim();
            if (uid && comp && per && valor && valor !== '-' && !input.classList.contains('att-bloqueado') && !input.classList.contains('att-feriado')) {
                registrosMateriaActual.push({ uid, materia: currentMonth, competencia: comp, periodo: per, esRP, valor });
            }
        });

        const recs = [];
        document.querySelectorAll('td.rec-final-input[data-uid], td.rec-especial-input[data-uid]').forEach(cell => {
            const uid = cell.dataset.uid;
            const val = (cell.innerText || '').trim();
            const esEsp = cell.classList.contains('rec-especial-input');
            if (esEsp && !llevaRecEspecial(currentGrade)) return;
            if (uid && val) recs.push({ uid, materia: currentMonth, tipo: esEsp ? 'especial' : 'final', valor: val });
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
            } else actualizarIndicadorAutoGuardado(false);
        } else {
            try {
                localStorage.setItem(`evaluaciones_${cedula}`, JSON.stringify(payload));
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
        indicador.style.cssText = 'font-size:11px;padding:4px 12px;border-radius:4px;font-weight:600;white-space:nowrap;transition:all 0.3s ease;';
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
// NORMALIZACIÓN
// ============================================
function normalizarTexto(texto) {
    return String(texto || '').toUpperCase().trim()
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/\s+/g, ' ').replace(/\./g, '').replace(/°/g, '').trim();
}

function normalizarGradoNumero(texto) {
    if (texto === null || texto === undefined) return null;
    const s = String(texto).trim();
    if (/^[1-6]$/.test(s)) return parseInt(s, 10);
    const n = normalizarTexto(s);
    const map = {
        'PRIMER GRADO': 1, 'PRIMERO': 1, '1ER': 1, '1RO': 1, '1°': 1,
        'SEGUNDO GRADO': 2, 'SEGUNDO': 2, '2DO': 2, '2RO': 2, '2°': 2,
        'TERCER GRADO': 3, 'TERCERO': 3, '3ER': 3, '3RO': 3, '3°': 3,
        'CUARTO GRADO': 4, 'CUARTO': 4, '4TO': 4, '4RO': 4, '4°': 4,
        'QUINTO GRADO': 5, 'QUINTO': 5, '5TO': 5, '5RO': 5, '5°': 5,
        'SEXTO GRADO': 6, 'SEXTO': 6, '6TO': 6, '6RO': 6, '6°': 6
    };
    return map[n] || null;
}

function getGradeTextAS(grade) {
    const texts = { 1: '1ER', 2: '2DO', 3: '3ER', 4: '4TO', 5: '5TO', 6: '6TO' };
    return texts[grade] || '3ER';
}
function getGradeFullText(grade) {
    const texts = { 1: 'Primer Grado', 2: 'Segundo Grado', 3: 'Tercer Grado', 4: 'Cuarto Grado', 5: 'Quinto Grado', 6: 'Sexto Grado' };
    return texts[grade] || 'Tercer Grado';
}

// 🆕 REGLAS POR GRADO (con Number() para evitar fallos con strings)
// - 1ro y 2do: NO llevan RP por periodo, NO llevan Rec. Especial
// - 3ro a 6to: SÍ llevan RP por periodo, SÍ llevan Rec. Especial
function getGradoNum() {
    const n = Number(currentGrade);
    return (!isNaN(n) && n >= 1 && n <= 6) ? n : 3;
}
function llevaRP(grade) {
    const g = (grade === undefined || grade === null) ? getGradoNum() : Number(grade);
    return g >= 3;
}
function llevaRecEspecial(grade) {
    const g = (grade === undefined || grade === null) ? getGradoNum() : Number(grade);
    return g >= 3;
}
function getColumnasFinalesPorGrado(grade) {
    const g = (grade === undefined || grade === null) ? getGradoNum() : Number(grade);
    return g >= 3 ? 3 : 2;
}

// ============================================
// DETECTAR GRADO / SECCIÓN / TANDA
// ============================================
function obtenerGradoDesdePortada() {
    try {
        const ss = sessionStorage.getItem('gradoSeleccionado');
        if (ss) return ss;
        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.get('grado')) return decodeURIComponent(urlParams.get('grado'));
        const fuentes = ['datosSincronizados', 'registroGradoData', 'minerd_grado_completo'];
        for (const f of fuentes) {
            const item = localStorage.getItem(f);
            if (item) { try { const datos = JSON.parse(item); if (datos && datos.grado) return datos.grado; } catch (e) {} }
        }
        return 'Tercer Grado';
    } catch (e) { return 'Tercer Grado'; }
}
function obtenerSeccionDesdePortada() {
    try {
        const ss = sessionStorage.getItem('seccionSeleccionada');
        if (ss) return ss;
        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.get('seccion')) return decodeURIComponent(urlParams.get('seccion'));
        const fuentes = ['datosSincronizados', 'registroGradoData', 'minerd_grado_completo'];
        for (const f of fuentes) {
            const item = localStorage.getItem(f);
            if (item) { try { const datos = JSON.parse(item); if (datos && datos.seccion) return datos.seccion; } catch (e) {} }
        }
        return 'A';
    } catch (e) { return 'A'; }
}
function obtenerTandaDesdePortada() {
    try {
        const ss = sessionStorage.getItem('tandaSeleccionada');
        if (ss) return ss;
        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.get('tanda')) return decodeURIComponent(urlParams.get('tanda'));
        const fuentes = ['datosSincronizados', 'registroGradoData', 'minerd_grado_completo'];
        for (const f of fuentes) {
            const item = localStorage.getItem(f);
            if (item) { try { const datos = JSON.parse(item); if (datos && datos.tanda) return datos.tanda; } catch (e) {} }
        }
        return 'Matutina';
    } catch (e) { return 'Matutina'; }
}
function obtenerGrupoActual() {
    return { grado: obtenerGradoDesdePortada().trim(), seccion: obtenerSeccionDesdePortada().trim(), tanda: obtenerTandaDesdePortada().trim() };
}

// ============================================
// ESTUDIANTES: LECTURA ROBUSTA (FIREBASE + LOCALSTORAGE)
// ============================================
function obtenerEstudiantesDesdeRegistros() {
    try {
        const cedulaDocente = obtenerCedulaDocenteActual();
        const grupo = obtenerGrupoActual();
        const gradoNumActual = normalizarGradoNumero(grupo.grado);
        const seccionActual = normalizarTexto(grupo.seccion);
        const tandaActual = normalizarTexto(grupo.tanda);

        console.log('🔎 [EVAL] Buscando estudiantes:', { cedulaDocente, grupo, gradoNumActual, seccionActual, tandaActual });

        let listaBase = [];
        let fuente = 'ninguna';

        if (window.__datosFirebase && window.__datosFirebase.listo && window.__datosFirebase.estudiantes && cedulaDocente) {
            const todosDocs = window.__datosFirebase.estudiantes;
            const cedulaNorm = normalizarTexto(cedulaDocente);

            console.log('📚 [EVAL] Documentos en Firebase.estudiantes:', Object.keys(todosDocs).length);

            let docEncontrado = todosDocs[cedulaDocente] || null;

            if (!docEncontrado) {
                for (const clave in todosDocs) {
                    const d = todosDocs[clave];
                    if (!d) continue;
                    const cedDoc = normalizarTexto(d.cedula || '');
                    const claveNorm = normalizarTexto(clave);
                    if (cedDoc === cedulaNorm || claveNorm === cedulaNorm) {
                        docEncontrado = d;
                        console.log('🔎 [EVAL] Documento encontrado por campo cedula/clave:', clave);
                        break;
                    }
                }
            }

            if (!docEncontrado) {
                const cedulaSinGuiones = cedulaDocente.replace(/[^0-9]/g, '');
                for (const clave in todosDocs) {
                    const d = todosDocs[clave];
                    if (!d) continue;
                    const cedDocSinGuiones = String(d.cedula || clave || '').replace(/[^0-9]/g, '');
                    if (cedDocSinGuiones && cedDocSinGuiones === cedulaSinGuiones) {
                        docEncontrado = d;
                        console.log('🔎 [EVAL] Documento encontrado por cédula sin guiones:', clave);
                        break;
                    }
                }
            }

            if (docEncontrado && Array.isArray(docEncontrado.lista) && docEncontrado.lista.length > 0) {
                listaBase = docEncontrado.lista;
                fuente = 'Firebase';
                console.log(`🔥 [EVAL] Firebase tiene ${listaBase.length} estudiantes en doc "${docEncontrado.cedula || '(sin cedula)"}`, {
                    gradoDoc: docEncontrado.grado, seccionDoc: docEncontrado.seccion, tandaDoc: docEncontrado.tanda
                });
            } else if (docEncontrado) {
                console.log('📭 [EVAL] Documento encontrado pero lista vacía o inexistente');
            } else {
                console.log('📭 [EVAL] No se encontró documento de estudiantes para la cédula', cedulaDocente);
                console.log('📚 [EVAL] Claves disponibles:', Object.keys(todosDocs).slice(0, 10));
            }
        } else {
            console.log('⚠️ [EVAL] Firebase no listo, sin cédula o sin colección estudiantes');
        }

        if (listaBase.length === 0) {
            const stored = localStorage.getItem('registrosSigerd');
            if (stored) {
                try {
                    const registros = JSON.parse(stored);
                    if (Array.isArray(registros) && registros.length > 0) {
                        listaBase = registros;
                        fuente = 'localStorage';
                        console.log(`💾 [EVAL] localStorage tiene ${listaBase.length} estudiantes`);
                    }
                } catch (e) { console.warn('⚠️ Error parseando registrosSigerd:', e); }
            }
        }

        if (listaBase.length === 0) {
            console.log('❌ [EVAL] No hay estudiantes en ninguna fuente');
            return [];
        }

        const filtrados = listaBase.filter(est => {
            const gNum = normalizarGradoNumero(est.grado);
            const s = normalizarTexto(est.seccion);
            const t = normalizarTexto(est.tanda);
            const coincideGrado = gradoNumActual !== null ? (gNum === gradoNumActual) : (normalizarTexto(est.grado) === normalizarTexto(grupo.grado));
            const coincideSeccion = s === seccionActual;
            const coincideTanda = (!t || t === tandaActual);
            return coincideGrado && coincideSeccion && coincideTanda;
        });

        console.log(`✅ [EVAL] Filtrados (${fuente}): ${filtrados.length} de ${listaBase.length}`);

        if (filtrados.length === 0 && listaBase.length > 0) {
            console.log('🔍 [EVAL] Muestra de la listaBase para depurar:', listaBase.slice(0, 5).map(e => ({
                orden: e.orden, grado: e.grado, seccion: e.seccion, tanda: e.tanda,
                nombre: `${e.nombre || ''} ${e.apellido || ''}`.trim()
            })));
        }

        const normalizados = filtrados.map((est, idx) => {
            const ord = parseInt(est.orden);
            return { ...est, orden: (!isNaN(ord) && ord > 0) ? ord : (idx + 1) };
        });
        normalizados.sort((a, b) => (parseInt(a.orden) || 0) - (parseInt(b.orden) || 0));

        if (normalizados.length > 0) {
            console.log('📋 [EVAL] Primeros 3:', normalizados.slice(0, 3).map(e => ({
                orden: e.orden, uid: e.uid, nombre: `${e.nombre || ''} ${e.apellido || ''}`.trim(),
                grado: e.grado, seccion: e.seccion, tanda: e.tanda
            })));
        }

        return normalizados;
    } catch (error) {
        console.error('❌ [EVAL] Error al leer estudiantes:', error);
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
// APLICAR DATOS SINCRONIZADOS
// ============================================
function aplicarDatosSincronizados() {
    try {
        const grupo = obtenerGrupoActual();
        const gradoNum = normalizarGradoNumero(grupo.grado);
        currentGrade = gradoNum || 3;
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

    const feriadosInfo = document.getElementById('feriadosInfo');
    if (feriadosInfo) feriadosInfo.textContent = `📚 ${getMateriasForGrade(currentGrade).length} materias`;

    const infoDocente = document.getElementById('infoDocenteHoja');
    if (infoDocente) { infoDocente.remove(); inyectarInfoDocenteEnHoja(); }
}

function syncData(grade, section, year, tanda) {
    if (grade !== undefined && grade >= 1 && grade <= 6) currentGrade = Number(grade);
    if (section !== undefined) currentSection = section;
    if (year !== undefined) currentSchoolYear = year;
    if (tanda !== undefined) currentTanda = tanda;
    actualizarInfoSincronizada();
    generateEvaluationTable();
}

// ============================================
// MATERIAS / PERIODOS
// ============================================
function getCurrentSchoolYear() {
    const now = new Date();
    const beforeAugustFirst = (now.getMonth() < 7) || (now.getMonth() === 7 && now.getDate() < 1);
    return beforeAugustFirst ? `${now.getFullYear() - 1}-${now.getFullYear()}` : `${now.getFullYear()}-${now.getFullYear() + 1}`;
}

function getMateriasForGrade(grade) {
    const g = Number(grade) || 3;
    const subjectNames = DEFAULT_GRADE_CONFIG.subjects[g] || [];
    const materias = [];
    subjectNames.forEach(subjectName => {
        const norm = normalizarTexto(subjectName);
        let found = materiasBase.find(m => normalizarTexto(m.nombre) === norm);
        if (!found && norm.includes('INGLES')) found = materiaIngles;
        if (found) materias.push(found);
        else materias.push({ nombre: subjectName, c1: 'Comunicativa', c2: 'Pensamiento Lógico, Creativo y Crítico', c3: 'Ética y Ciudadana' });
    });
    return materias;
}
function getPeriodsCount() { return DEFAULT_GRADE_CONFIG.periods.count || 4; }
function getPeriodNames() { return DEFAULT_GRADE_CONFIG.periods.names || ['P1','P2','P3','P4']; }

// ============================================
// CLAVES LOCALSTORAGE (POR UID)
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
    if (match) return { formato:'nuevo_uid', grado:parseInt(match[1]), seccion:match[2], uid:match[3], materia:parseInt(match[4]), competencia:parseInt(match[5]), esRP:match[6]==='rp', periodo:parseInt(match[7]), tanda:match[8] };
    match = key.match(/^eval\|g(\d+)\|s([A-F])\|ord(\d+)\|m(\d+)\|c(\d+)\|(p|rp)(\d+)\|t(.+)$/);
    if (match) return { formato:'viejo_orden', grado:parseInt(match[1]), seccion:match[2], orden:parseInt(match[3]), materia:parseInt(match[4]), competencia:parseInt(match[5]), esRP:match[6]==='rp', periodo:parseInt(match[7]), tanda:match[8] };
    match = key.match(/^eval_(.+)_m(\d+)_c(\d+)_(p|rp)(\d+)$/);
    if (match) return { formato:'legacy', uid:match[1], materia:parseInt(match[2]), competencia:parseInt(match[3]), esRP:match[4]==='rp', periodo:parseInt(match[5]) };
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
// GUARDAR EN FIREBASE (MANUAL)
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
// MODAL COMPLETO DE CALIFICACIONES
// ============================================
function mostrarModalEstudianteFila(row, nombre, uid) {
    const previo = document.getElementById('modalCalificacionesEstudiante');
    if (previo) previo.remove();

    let estudiante = null;
    try {
        if (window.__datosFirebase && window.__datosFirebase.listo && window.__datosFirebase.estudiantes) {
            const todosDocs = window.__datosFirebase.estudiantes;
            for (const clave in todosDocs) {
                const d = todosDocs[clave];
                if (d && Array.isArray(d.lista)) {
                    const encontrado = d.lista.find(r => r.uid === uid);
                    if (encontrado) { estudiante = encontrado; break; }
                }
            }
        }
        if (!estudiante) {
            const stored = localStorage.getItem('registrosSigerd');
            if (stored) { const registros = JSON.parse(stored); if (Array.isArray(registros)) estudiante = registros.find(r => r.uid === uid); }
        }
    } catch (e) {}

    const nombreCompleto = estudiante ? `${estudiante.nombre || ''} ${estudiante.apellido || ''}`.trim() : (nombre || 'Sin nombre');
    const fotoBase64 = estudiante && estudiante.fotoBase64 ? estudiante.fotoBase64 : null;
    const grado = estudiante ? (estudiante.grado || '') : '';
    const seccion = estudiante ? (estudiante.seccion || '') : '';
    const tanda = estudiante ? (estudiante.tanda || '') : '';
    const idEstudiante = estudiante ? (estudiante.id || '') : '';
    const edad = estudiante ? (estudiante.edad || '') : '';
    const telefono = estudiante ? (estudiante.telefono || '') : '';

    const materias = getMateriasForGrade(currentGrade);
    const materiaActual = materias[currentMonth] || { nombre: 'Materia' };
    const periodsCount = getPeriodsCount();
    const periodNames = getPeriodNames();
    const conRP = llevaRP(currentGrade);
    const conRecEsp = llevaRecEspecial(currentGrade);

    const califActual = leerCalificacionesMateria(uid, currentMonth);
    const todasMaterias = leerTodasLasMaterias(uid);

    let sumaFinales = 0, contadorFinales = 0;
    todasMaterias.forEach(m => { if (m.final !== null) { sumaFinales += m.final; contadorFinales++; } });
    const promedioGeneral = contadorFinales > 0 ? Math.round(sumaFinales / contadorFinales) : null;

    const overlay = document.createElement('div');
    overlay.id = 'modalCalificacionesEstudiante';
    overlay.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(10,20,40,0.75);backdrop-filter:blur(3px);display:flex;justify-content:center;align-items:flex-start;padding:25px 20px;z-index:99999;overflow-y:auto;';

    const box = document.createElement('div');
    box.style.cssText = 'background:#fff;border-radius:16px;max-width:950px;width:100%;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,0.4),0 0 0 3px rgba(26,58,107,0.15);font-family:"Times New Roman",Times,serif;';

    const header = document.createElement('div');
    header.style.cssText = 'background:linear-gradient(135deg,#1a3a6b 0%,#2a5a8b 100%);padding:14px 24px;display:flex;align-items:center;gap:14px;border-bottom:4px solid #ffd700;';
    header.innerHTML = `<span style="font-size:26px;">📚</span><div style="flex:1;display:flex;align-items:baseline;gap:14px;flex-wrap:wrap;"><div style="color:#ffd700;font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;">Estudiante Nº ${row}</div><div style="color:#fff;font-size:17px;font-weight:700;">${nombreCompleto}</div></div>`;
    box.appendChild(header);

    const body = document.createElement('div');
    body.style.cssText = 'padding:20px 24px;display:grid;grid-template-columns:260px 1fr;gap:22px;align-items:start;';

    const colIzq = document.createElement('div');
    colIzq.style.cssText = 'display:flex;flex-direction:column;gap:12px;';

    const fotoCont = document.createElement('div');
    fotoCont.style.cssText = 'width:140px;height:140px;margin:0 auto;border:3px solid #1a3a6b;border-radius:14px;background:#f0f4fa;overflow:hidden;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 12px rgba(26,58,107,0.2);';
    if (fotoBase64) { const img = document.createElement('img'); img.src = fotoBase64; img.style.cssText = 'width:100%;height:100%;object-fit:cover;'; fotoCont.appendChild(img); }
    else { const ph = document.createElement('div'); ph.textContent = '📷'; ph.style.cssText = 'font-size:52px;color:#aabac8;'; fotoCont.appendChild(ph); }
    colIzq.appendChild(fotoCont);

    const datos = [];
    if (idEstudiante) datos.push({ label: '🆔 ID', valor: idEstudiante });
    if (edad) datos.push({ label: '🎂 Edad', valor: edad });
    if (grado || seccion || tanda) datos.push({ label: '📚 Grupo', valor: `${grado}${seccion ? ' · ' + seccion : ''}${tanda ? ' · ' + tanda : ''}` });
    datos.push({ label: '📞 Teléfono', valor: telefono || 'No registrado' });
    datos.forEach(d => {
        const linea = document.createElement('div');
        linea.style.cssText = 'display:flex;flex-direction:column;gap:2px;padding:7px 10px;background:#f8fafc;border-radius:8px;border-left:3px solid #1a3a6b;font-size:12px;';
        linea.innerHTML = `<span style="color:#4a6a8a;font-weight:600;font-size:10px;text-transform:uppercase;letter-spacing:0.5px;">${d.label}</span><span style="color:#1a2a4a;font-weight:700;word-break:break-word;">${d.valor}</span>`;
        colIzq.appendChild(linea);
    });

    const finalActual = califActual.finalMateria;
    const colorFinal = finalActual === null ? '#6a8a9e' : (califActual.aprobada ? '#137333' : '#c5221f');
    const bgFinal = finalActual === null ? '#f0f4f8' : (califActual.aprobada ? '#e6f4ea' : '#fce8e6');
    let razonTexto = '';
    if (finalActual !== null) {
        if (califActual.razon === 'final') razonTexto = '✓ Aprobada por final';
        else if (califActual.razon === 'rec_final') razonTexto = '🔄 Aprobada por Rec. Final';
        else if (califActual.razon === 'rec_especial') razonTexto = '🌟 Aprobada por Rec. Especial';
        else razonTexto = '✗ Reprobada';
    } else razonTexto = 'Sin calificaciones';
    const bloqueFinal = document.createElement('div');
    bloqueFinal.style.cssText = `margin-top:8px;padding:12px;border-radius:10px;background:${bgFinal};border:2px solid ${colorFinal};text-align:center;`;
    bloqueFinal.innerHTML = `<div style="font-size:10px;font-weight:700;color:${colorFinal};text-transform:uppercase;letter-spacing:0.5px;">Final de esta materia</div><div style="font-size:32px;font-weight:900;color:${colorFinal};line-height:1.1;margin-top:4px;">${finalActual !== null ? finalActual : '—'}</div><div style="font-size:10px;color:${colorFinal};margin-top:2px;">${razonTexto}</div>`;
    colIzq.appendChild(bloqueFinal);
    body.appendChild(colIzq);

    const colDer = document.createElement('div');
    colDer.style.cssText = 'display:flex;flex-direction:column;gap:16px;';

    const tituloMateria = document.createElement('div');
    tituloMateria.style.cssText = 'font-size:12px;font-weight:700;color:#1a3a6b;text-transform:uppercase;letter-spacing:0.5px;padding:8px 12px;background:#e8f0f8;border-radius:8px;border-left:4px solid #1a3a6b;display:flex;align-items:center;gap:8px;';
    tituloMateria.innerHTML = `📖 Materia actual: <span style="color:#e65100;">${materiaActual.nombre.trim()}</span>`;
    colDer.appendChild(tituloMateria);

    // Tabla actual: con o sin RP según grado
    const tablaActualDiv = document.createElement('div');
    tablaActualDiv.style.cssText = 'overflow-x:auto;';
    let htmlTabla = `<table style="width:100%;border-collapse:collapse;font-size:11px;font-family:'Times New Roman',Times,serif;"><thead><tr style="background:#1a3a6b;color:white;"><th style="padding:6px 4px;border:1px solid #0f2a52;text-align:center;">Competencia</th>`;
    for (let p = 1; p <= periodsCount; p++) {
        htmlTabla += `<th style="padding:6px 4px;border:1px solid #0f2a52;text-align:center;">${periodNames[p-1] || 'P'+p}</th>`;
        if (conRP) htmlTabla += `<th style="padding:6px 4px;border:1px solid #0f2a52;text-align:center;background:#7a1f1a;">RP${p}</th>`;
    }
    htmlTabla += `<th style="padding:6px 4px;border:1px solid #0f2a52;text-align:center;background:#2a5a8b;">Promedio</th></tr></thead><tbody>`;
    califActual.competencias.forEach((comp, idx) => {
        const bg = idx % 2 === 0 ? '#fff' : '#f8fafc';
        const colorProm = comp.promedio === null ? '#6a8a9e' : (comp.promedio >= NOTA_MINIMA_APROBATORIA ? '#137333' : '#c5221f');
        const bgProm = comp.promedio === null ? '#f0f4f8' : (comp.promedio >= NOTA_MINIMA_APROBATORIA ? '#e6f4ea' : '#fce8e6');
        htmlTabla += `<tr style="background:${bg};"><td style="padding:6px 8px;border:1px solid #dce4ec;font-weight:700;color:#1a2a4a;">C${comp.numero}</td>`;
        comp.periodos.forEach(per => {
            const colorP = per.p === null ? '#aabac8' : (per.p >= NOTA_MINIMA_APROBATORIA ? '#137333' : '#c5221f');
            const bgP = per.p === null ? 'transparent' : (per.p >= NOTA_MINIMA_APROBATORIA ? '#e6f4ea' : '#fce8e6');
            htmlTabla += `<td style="padding:6px 4px;border:1px solid #dce4ec;text-align:center;background:${bgP};color:${colorP};font-weight:700;">${per.p !== null ? per.p : '—'}</td>`;
            if (conRP) {
                const colorRP = per.rp === null ? '#aabac8' : (per.rp >= NOTA_MINIMA_APROBATORIA ? '#137333' : '#c5221f');
                const bgRP = per.rp === null ? 'transparent' : (per.rp >= NOTA_MINIMA_APROBATORIA ? '#e6f4ea' : '#fce8e6');
                htmlTabla += `<td style="padding:6px 4px;border:1px solid #dce4ec;text-align:center;background:${bgRP};color:${colorRP};font-weight:700;">${per.rp !== null ? per.rp : '—'}</td>`;
            }
        });
        htmlTabla += `<td style="padding:6px 4px;border:1px solid #dce4ec;text-align:center;background:${bgProm};color:${colorProm};font-weight:900;font-size:13px;">${comp.promedio !== null ? comp.promedio : '—'}</td></tr>`;
    });
    htmlTabla += `</tbody></table>`;
    tablaActualDiv.innerHTML = htmlTabla;
    colDer.appendChild(tablaActualDiv);

    if (califActual.recuperacionFinal) {
        const recF = document.createElement('div');
        recF.style.cssText = 'padding:10px 14px;background:#fff3e0;border-radius:8px;border-left:4px solid #e65100;font-size:12px;';
        recF.innerHTML = `<span style="color:#e65100;font-weight:700;">📝 Recuperación Final:</span><span style="color:#1a2a4a;font-weight:900;margin-left:8px;">${califActual.recuperacionFinal}</span>`;
        colDer.appendChild(recF);
    }
    if (conRecEsp && califActual.recuperacionEspecial) {
        const recE = document.createElement('div');
        recE.style.cssText = 'padding:10px 14px;background:#e3f2fd;border-radius:8px;border-left:4px solid #1565c0;font-size:12px;';
        recE.innerHTML = `<span style="color:#1565c0;font-weight:700;">🌟 Recuperación Especial:</span><span style="color:#1a2a4a;font-weight:900;margin-left:8px;">${califActual.recuperacionEspecial}</span>`;
        colDer.appendChild(recE);
    }

    const tituloTodas = document.createElement('div');
    tituloTodas.style.cssText = 'font-size:12px;font-weight:700;color:#1a3a6b;text-transform:uppercase;letter-spacing:0.5px;padding:8px 12px;background:#e8f0f8;border-radius:8px;border-left:4px solid #1a3a6b;margin-top:6px;';
    tituloTodas.innerHTML = '🎓 Calificaciones de TODAS las materias';
    colDer.appendChild(tituloTodas);

    const tablaTodasDiv = document.createElement('div');
    tablaTodasDiv.style.cssText = 'overflow-x:auto;';
    let htmlTodas = `<table style="width:100%;border-collapse:collapse;font-size:11px;font-family:'Times New Roman',Times,serif;"><thead><tr style="background:#2a5a8b;color:white;"><th style="padding:6px 8px;border:1px solid #1a3a6b;text-align:left;width:45%;">Materia</th><th style="padding:6px 4px;border:1px solid #1a3a6b;text-align:center;">C1</th><th style="padding:6px 4px;border:1px solid #1a3a6b;text-align:center;">C2</th><th style="padding:6px 4px;border:1px solid #1a3a6b;text-align:center;">C3</th><th style="padding:6px 4px;border:1px solid #1a3a6b;text-align:center;background:#1a3a6b;">FINAL</th></tr></thead><tbody>`;
    todasMaterias.forEach((m, idx) => {
        const esActual = m.pageIndex === currentMonth + 1;
        const bg = esActual ? '#fff8e1' : (idx % 2 === 0 ? '#fff' : '#f8fafc');
        const colorFinal = m.final === null ? '#6a8a9e' : (m.aprobada ? '#137333' : '#c5221f');
        const bgFinalM = m.final === null ? '#f0f4f8' : (m.aprobada ? '#e6f4ea' : '#fce8e6');
        let badge = '';
        if (m.razon === 'rec_final') badge = ' <span style="font-size:9px;color:#e65100;font-weight:bold;">🔄 RF</span>';
        else if (m.razon === 'rec_especial') badge = ' <span style="font-size:9px;color:#1565c0;font-weight:bold;">🌟 RE</span>';
        else if (m.razon === 'final') badge = ' <span style="font-size:9px;color:#137333;font-weight:bold;">✓</span>';
        htmlTodas += `<tr style="background:${bg};"><td style="padding:6px 8px;border:1px solid #dce4ec;font-weight:${esActual?'900':'600'};color:#1a2a4a;">${esActual?'★ ':''}${m.nombre.trim()}${badge}</td>`;
        m.promedio.forEach(p => {
            const colorP = p === null ? '#aabac8' : (p >= NOTA_MINIMA_APROBATORIA ? '#137333' : '#c5221f');
            htmlTodas += `<td style="padding:6px 4px;border:1px solid #dce4ec;text-align:center;color:${colorP};font-weight:700;">${p !== null ? p : '—'}</td>`;
        });
        htmlTodas += `<td style="padding:6px 4px;border:1px solid #dce4ec;text-align:center;background:${bgFinalM};color:${colorFinal};font-weight:900;font-size:13px;">${m.final !== null ? m.final : '—'}</td></tr>`;
    });
    if (promedioGeneral !== null) {
        const colorProm = promedioGeneral >= NOTA_MINIMA_APROBATORIA ? '#137333' : '#c5221f';
        const bgProm = promedioGeneral >= NOTA_MINIMA_APROBATORIA ? '#e6f4ea' : '#fce8e6';
        htmlTodas += `<tr style="background:#e8f0f8;font-weight:900;"><td style="padding:8px;border:2px solid #1a3a6b;color:#1a3a6b;text-transform:uppercase;">📊 Promedio General (${contadorFinales} materias)</td><td colspan="3" style="padding:8px;border:2px solid #1a3a6b;text-align:center;color:#4a6a8a;">—</td><td style="padding:8px;border:2px solid #1a3a6b;text-align:center;background:${bgProm};color:${colorProm};font-size:16px;">${promedioGeneral}</td></tr>`;
    }
    htmlTodas += `</tbody></table>`;
    tablaTodasDiv.innerHTML = htmlTodas;
    colDer.appendChild(tablaTodasDiv);

    if (contadorFinales === 0) {
        const vacio = document.createElement('div');
        vacio.style.cssText = 'text-align:center;padding:10px;background:#fff3cd;border-radius:8px;color:#856404;font-size:12px;font-weight:600;';
        vacio.textContent = '⚠️ Este estudiante aún no tiene calificaciones registradas.';
        colDer.appendChild(vacio);
    }
    body.appendChild(colDer);
    box.appendChild(body);

    const barraBotones = document.createElement('div');
    barraBotones.style.cssText = 'display:flex;gap:12px;padding:0 24px 20px 24px;';
    const btnCerrar = document.createElement('button');
    btnCerrar.textContent = '✕ CERRAR';
    btnCerrar.style.cssText = 'flex:1;padding:11px 20px;background:linear-gradient(135deg,#6c757d,#495057);color:white;border:none;border-radius:50px;font-size:14px;font-weight:700;cursor:pointer;letter-spacing:0.5px;font-family:"Times New Roman",Times,serif;box-shadow:0 4px 14px rgba(108,117,125,0.35);';
    btnCerrar.onclick = () => overlay.remove();
    barraBotones.appendChild(btnCerrar);
    box.appendChild(barraBotones);

    overlay.appendChild(box);
    document.body.appendChild(overlay);
    overlay.onclick = (e) => { if (e.target === overlay) overlay.remove(); };
    const escHandler = (e) => { if (e.key === 'Escape') { overlay.remove(); document.removeEventListener('keydown', escHandler); } };
    document.addEventListener('keydown', escHandler);
}

// ============================================
// LEER CALIFICACIONES (por UID) - RESPETA SI LLEVA RP
// ============================================
function leerCalificacionesMateria(uid, materiaIdx) {
    const resultado = { competencias: [], promedioCompetencias: [null,null,null], finalMateria: null, recuperacionFinal: null, recuperacionEspecial: null, aprobada: false, razon: 'incompleta' };
    if (!uid) return resultado;
    const periodsCount = getPeriodsCount();
    const conRP = llevaRP(currentGrade);
    const conRecEsp = llevaRecEspecial(currentGrade);

    for (let c = 1; c <= 3; c++) {
        const comp = { numero: c, periodos: [], promedio: null };
        let validos = 0, sum = 0;
        for (let p = 1; p <= periodsCount; p++) {
            const keyP = getClaveEvaluacion(uid, c, p, false);
            const pVal = keyP ? localStorage.getItem(keyP) : null;
            let pNum = pVal !== null && pVal !== '' ? parseFloat(pVal) : null;
            let rpNum = null;

            if (conRP) {
                const keyRP = getClaveEvaluacion(uid, c, p, true);
                const rpVal = keyRP ? localStorage.getItem(keyRP) : null;
                rpNum = rpVal !== null && rpVal !== '' ? parseFloat(rpVal) : null;
            }

            let valorUsar = null, estado = 'vacio';
            if (conRP) {
                if (pNum !== null && pNum >= NOTA_MINIMA_APROBATORIA) { valorUsar = pNum; estado = 'aprobado'; }
                else if (pNum !== null && pNum < NOTA_MINIMA_APROBATORIA && rpNum !== null) { valorUsar = rpNum; estado = 'recuperado'; }
                else if (pNum !== null && pNum < NOTA_MINIMA_APROBATORIA) { valorUsar = pNum; estado = 'reprobado_sin_rp'; }
                else if (pNum === null && rpNum !== null) { valorUsar = rpNum; estado = 'solo_rp'; }
            } else {
                if (pNum !== null) {
                    valorUsar = pNum;
                    estado = pNum >= NOTA_MINIMA_APROBATORIA ? 'aprobado' : 'reprobado';
                }
            }
            if (valorUsar !== null && !isNaN(valorUsar)) { if (valorUsar > 100) valorUsar = 100; sum += valorUsar; validos++; }
            comp.periodos.push({ periodo: p, p: pNum, rp: rpNum, valor: valorUsar, estado });
        }
        if (validos > 0) { comp.promedio = Math.round(sum / validos); resultado.promedioCompetencias[c-1] = comp.promedio; }
        resultado.competencias.push(comp);
    }
    if (resultado.promedioCompetencias.every(v => v !== null)) {
        resultado.finalMateria = Math.round((resultado.promedioCompetencias[0] + resultado.promedioCompetencias[1] + resultado.promedioCompetencias[2]) / 3);
    }
    const kRF = getRecFinalClave(uid, materiaIdx); resultado.recuperacionFinal = kRF ? localStorage.getItem(kRF) : null;
    if (conRecEsp) {
        const kRE = getRecEspecialClave(uid, materiaIdx); resultado.recuperacionEspecial = kRE ? localStorage.getItem(kRE) : null;
    }

    if (resultado.finalMateria !== null) {
        if (resultado.finalMateria >= NOTA_MINIMA_APROBATORIA) { resultado.aprobada = true; resultado.razon = 'final'; }
        else {
            const rf = resultado.recuperacionFinal !== null && resultado.recuperacionFinal !== '' ? parseFloat(resultado.recuperacionFinal) : null;
            const re = resultado.recuperacionEspecial !== null && resultado.recuperacionEspecial !== '' ? parseFloat(resultado.recuperacionEspecial) : null;
            if (rf !== null && !isNaN(rf) && rf >= NOTA_MINIMA_APROBATORIA) { resultado.aprobada = true; resultado.razon = 'rec_final'; }
            else if (conRecEsp && re !== null && !isNaN(re) && re >= NOTA_MINIMA_APROBATORIA) { resultado.aprobada = true; resultado.razon = 'rec_especial'; }
            else { resultado.aprobada = false; resultado.razon = 'reprobada'; }
        }
    }
    return resultado;
}

function leerTodasLasMaterias(uid) {
    const materias = getMateriasForGrade(currentGrade);
    const res = [];
    if (!uid) return res;
    materias.forEach((m, idx) => {
        const calif = leerCalificacionesMateria(uid, idx);
        res.push({ nombre: m.nombre, pageIndex: idx + 1, final: calif.finalMateria, promedio: calif.promedioCompetencias, recuperacion: calif.recuperacionFinal, recuperacionEspecial: calif.recuperacionEspecial, aprobada: calif.aprobada, razon: calif.razon });
    });
    return res;
}

// ============================================
// BOTÓN GUARDAR EN NUBE + OCULTAR BOTONES
// ============================================
function inyectarBotonGuardarNube() {
    if (document.getElementById('btnGuardarNube')) return;
    const rowControls = document.querySelector('.row-controls');
    if (rowControls) {
        const btn = document.createElement('button');
        btn.id = 'btnGuardarNube';
        btn.innerHTML = '💾 Guardar en la Nube';
        btn.title = 'Guardado automático cada 15 segundos. Este botón fuerza el guardado inmediato.';
        btn.style.cssText = 'background:linear-gradient(135deg,#6f42c1 0%,#5a32a3 100%);color:white;border:none;padding:8px 20px;border-radius:8px;font-family:"Times New Roman",serif;font-size:13px;font-weight:bold;cursor:pointer;transition:all 0.3s ease;box-shadow:0 2px 8px rgba(111,66,193,0.3);display:flex;align-items:center;gap:6px;';
        btn.onmouseover = () => { btn.style.transform = 'translateY(-2px)'; btn.style.boxShadow = '0 6px 20px rgba(111,66,193,0.4)'; };
        btn.onmouseout = () => { btn.style.transform = 'translateY(0)'; btn.style.boxShadow = '0 2px 8px rgba(111,66,193,0.3)'; };
        btn.onclick = guardarEvaluacionEnFirebase;
        rowControls.appendChild(btn);
    }
}

function ocultarBotonesInnecesarios() {
    const addBtn = document.getElementById('addRowBtn');
    const delBtn = document.getElementById('deleteRowBtn');
    if (addBtn) addBtn.style.display = 'none';
    if (delBtn) delBtn.style.display = 'none';
}

// ============================================
// REFORZAR BORDE DERECHO DE LA TABLA
// ============================================
function reforzarBordesTabla() {
    const container = document.getElementById('tabla-container');
    if (!container) return;
    // padding-right para que el borde de la última columna no se corte
    container.style.paddingRight = '4px';
    container.style.overflowX = 'auto';
    const table = container.querySelector('table');
    if (!table) return;
    table.style.borderCollapse = 'collapse';
    table.style.borderRight = '1px solid #000';
    // forzar borde derecho en última celda de cada fila
    table.querySelectorAll('tr').forEach(tr => {
        const celdas = tr.children;
        if (celdas && celdas.length > 0) {
            const ultima = celdas[celdas.length - 1];
            ultima.style.borderRight = '1px solid #000';
        }
    });
    // borde derecho del thead también
    table.querySelectorAll('thead tr').forEach(tr => {
        const celdas = tr.children;
        if (celdas && celdas.length > 0) {
            const ultima = celdas[celdas.length - 1];
            ultima.style.borderRight = '1px solid #000';
        }
    });
}

// ============================================
// GENERAR TABLA PRINCIPAL (FORMATO POR GRADO + RP SOLO 3RO-6TO)
// ============================================
function generateEvaluationTable() {
    const container = document.getElementById('tabla-container');
    if (!container) { console.error('❌ No existe #tabla-container'); return; }

    // Asegurar grado numérico actualizado
    const gNum = getGradoNum();
    currentGrade = gNum;

    const materias = getMateriasForGrade(gNum);
    if (materias.length === 0) { container.innerHTML = '<p style="text-align:center;padding:20px;">No hay materias configuradas.</p>'; return; }
    totalPages = materias.length;
    if (currentMonth >= totalPages) currentMonth = 0;
    const materiaActual = materias[currentMonth];
    const periodsCount = getPeriodsCount();
    const periodNames = getPeriodNames();
    const columnasFinales = getColumnasFinalesPorGrado(gNum);
    const conRP = llevaRP(gNum);

    console.log(`📋 [EVAL] Generando tabla: grado=${gNum}, conRP=${conRP}, columnasFinales=${columnasFinales}`);

    const estudiantes = obtenerEstudiantesDesdeRegistros();
    const mapaPorOrden = {};
    estudiantes.forEach(est => {
        const ord = parseInt(est.orden);
        if (!isNaN(ord) && ord >= 1 && ord <= totalRows) mapaPorOrden[ord] = est;
    });

    const colsPorComp = periodsCount * (conRP ? 2 : 1);
    const totalCols = 1 + (3 * colsPorComp) + 3 + columnasFinales;

    let html = '<table><thead>';
    html += `<tr><th colspan="${totalCols}" class="att-week-header-${(currentMonth % 6) + 1}" style="font-size:12px;text-align:center;">📖 ${materiaActual.nombre}</th></tr>`;
    html += '<tr>';
    html += `<th rowspan="2" style="width:35px;">Nº</th>`;
    for (let c = 1; c <= 3; c++) {
        const compText = c === 1 ? materiaActual.c1 : (c === 2 ? materiaActual.c2 : materiaActual.c3);
        html += `<th colspan="${colsPorComp}" class="att-week-header-${(c % 6) + 1}" style="font-size:10px;">C${c}: ${compText}</th>`;
    }
    html += `<th colspan="3" class="att-summary-header-${(currentMonth % 6) + 1}">Promedio por competencia</th>`;
    html += `<th rowspan="2" class="att-day-header">Final del área</th>`;
    html += `<th rowspan="2" class="att-day-header">Recuperación final</th>`;
    if (columnasFinales === 3) html += `<th rowspan="2" class="att-day-header">Recuperación especial</th>`;
    html += '</tr>';
    html += '<tr>';
    for (let c = 1; c <= 3; c++) {
        for (let p = 1; p <= periodsCount; p++) {
            html += `<th class="att-day-header">${periodNames[p-1] || 'P'+p}</th>`;
            if (conRP) html += `<th class="att-day-header">RP${p}</th>`;
        }
    }
    html += `<th class="att-day-header">C1</th><th class="att-day-header">C2</th><th class="att-day-header">C3</th>`;
    html += '</tr></thead><tbody>';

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
                if (!tieneEstudiante) {
                    html += `<td class="bloqueado-cell"><input type="text" maxlength="3" class="att-day-input att-bloqueado" id="${idP}" readonly value="-" style="background:#f0f0f0!important;color:#999!important;cursor:not-allowed!important;" title="Sin estudiante"></td>`;
                    if (conRP) {
                        const idRP = `att-r${row}-c${c}-rp${p}-m${currentMonth}`;
                        html += `<td class="bloqueado-cell"><input type="text" maxlength="3" class="att-day-input att-bloqueado" id="${idRP}" readonly value="-" style="background:#f0f0f0!important;color:#999!important;cursor:not-allowed!important;" title="Sin estudiante"></td>`;
                    }
                } else {
                    html += `<td><input type="text" maxlength="3" class="att-day-input" id="${idP}" data-uid="${uidEstudiante}" data-orden="${row}" data-dia="${p}" data-mes="${currentMonth}" data-comp="${c}" data-rp="0" placeholder="-" oninput="validateEval(this, ${row}, ${currentMonth})" onkeydown="handleEvalNav(event)"></td>`;
                    if (conRP) {
                        const idRP = `att-r${row}-c${c}-rp${p}-m${currentMonth}`;
                        html += `<td style="background-color:#fce8e6;"><input type="text" maxlength="3" class="att-day-input" id="${idRP}" data-uid="${uidEstudiante}" data-orden="${row}" data-dia="${p}" data-mes="${currentMonth}" data-comp="${c}" data-rp="1" placeholder="RP" oninput="validateEval(this, ${row}, ${currentMonth})" onkeydown="handleEvalNav(event)"></td>`;
                    }
                }
            }
        }

        if (!tieneEstudiante) {
            html += `<td><input type="text" class="att-summary-input" id="avg-c1-r${row}-m${currentMonth}" readonly value="-" style="background:#f0f0f0!important;color:#999!important;"></td>`;
            html += `<td><input type="text" class="att-summary-input" id="avg-c2-r${row}-m${currentMonth}" readonly value="-" style="background:#f0f0f0!important;color:#999!important;"></td>`;
            html += `<td><input type="text" class="att-summary-input" id="avg-c3-r${row}-m${currentMonth}" readonly value="-" style="background:#f0f0f0!important;color:#999!important;"></td>`;
            html += `<td><input type="text" class="att-summary-input" id="final-r${row}-m${currentMonth}" readonly value="-" style="background:#f0f0f0!important;color:#999!important;"></td>`;
            html += `<td><input type="text" class="att-summary-input" id="recfinal-r${row}-m${currentMonth}" readonly value="-" style="background:#f0f0f0!important;color:#999!important;"></td>`;
            if (columnasFinales === 3) html += `<td><input type="text" class="att-summary-input" id="recesp-r${row}-m${currentMonth}" readonly value="-" style="background:#f0f0f0!important;color:#999!important;"></td>`;
        } else {
            html += `<td><input type="text" class="att-summary-input presente" id="avg-c1-r${row}-m${currentMonth}" readonly></td>`;
            html += `<td><input type="text" class="att-summary-input" id="avg-c2-r${row}-m${currentMonth}" readonly></td>`;
            html += `<td><input type="text" class="att-summary-input" id="avg-c3-r${row}-m${currentMonth}" readonly></td>`;
            html += `<td><input type="text" class="att-summary-input" id="final-r${row}-m${currentMonth}" readonly></td>`;
            html += `<td contenteditable="true" class="att-summary-input rec-final-input" id="recfinal-r${row}-m${currentMonth}" data-uid="${uidEstudiante}" data-orden="${row}" data-mes="${currentMonth}" data-last-valid-value="0"></td>`;
            if (columnasFinales === 3) html += `<td contenteditable="true" class="att-summary-input rec-especial-input" id="recesp-r${row}-m${currentMonth}" data-uid="${uidEstudiante}" data-orden="${row}" data-mes="${currentMonth}" data-last-valid-value="0"></td>`;
        }
        html += '</tr>';
    }

    html += `<tr class="total-row"><td>Total</td>`;
    for (let c = 1; c <= 3; c++) {
        for (let p = 1; p <= periodsCount; p++) {
            html += `<td><span class="total-col" id="total-p-r${p}-c${c}-m${currentMonth}">0</span></td>`;
            if (conRP) html += `<td><span class="total-col" id="total-rp-r${p}-c${c}-m${currentMonth}">0</span></td>`;
        }
    }
    html += `<td></td><td></td><td></td><td></td><td></td>`;
    if (columnasFinales === 3) html += `<td></td>`;
    html += `</tr></tbody></table>`;

    container.innerHTML = html;

    // Reforzar borde derecho
    reforzarBordesTabla();

    container._numColHandler = function(e) {
        const celdaNum = e.target.closest('.num-col-clickeable');
        if (celdaNum) {
            e.stopPropagation();
            mostrarModalEstudianteFila(celdaNum.dataset.row, celdaNum.dataset.nombre, celdaNum.dataset.uid);
        }
    };
    container.removeEventListener('click', container._numColHandler);
    container.addEventListener('click', container._numColHandler);

    const rc = document.getElementById('rowCountDisplay');
    if (rc) rc.textContent = `Filas: ${totalRows}`;
    actualizarContadorEstudiantes();

    const sel = document.getElementById('monthSelector');
    if (sel) {
        sel.innerHTML = '';
        materias.forEach((m, idx) => {
            const opt = document.createElement('option');
            opt.value = idx; opt.textContent = m.nombre;
            if (idx === currentMonth) opt.selected = true;
            sel.appendChild(opt);
        });
    }

    attachRecoveryListeners();

    cargarDatosEvaluacion();
    actualizarInfoSincronizada();
    for (let row = 1; row <= totalRows; row++) calculateRowEval(row, currentMonth);
    calculateColumnTotalsEval(currentMonth);
    bloquearFilasSinEstudiantes();

    inyectarBotonGuardarNube();
    ocultarBotonesInnecesarios();
}

// ============================================
// BLOQUEAR FILAS SIN ESTUDIANTES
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
                input.oninput = null; input.onkeydown = null;
            } else if (input.classList.contains('att-bloqueado')) {
                input.value = '';
                input.className = 'att-day-input';
                input.readOnly = false;
                input.style.cssText = '';
                input.title = '';
                input.oninput = function() { validateEval(this, row, currentMonth); };
                input.onkeydown = function(e) { handleEvalNav(e); };
            }
        });
        if (!tieneEstudiante) {
            ['avg-c1','avg-c2','avg-c3','final','recfinal','recesp'].forEach(prefix => {
                const el = document.getElementById(`${prefix}-r${row}-m${currentMonth}`);
                if (el) { el.value = '-'; el.style.background = '#f0f0f0'; el.style.color = '#999'; }
            });
        }
    }
}

// ============================================
// VALIDACIÓN Y GUARDADO LOCAL
// ============================================
function validateEval(input, row, month) {
    if (input.classList.contains('att-bloqueado')) { input.value = '-'; return; }
    let val = input.value.replace(/[^0-9]/g, '');
    if (val !== '') { let num = parseInt(val, 10); if (num > 100) num = 100; val = String(num); }
    input.value = val;

    const uid = input.dataset.uid;
    const comp = parseInt(input.dataset.comp);
    const per = parseInt(input.dataset.dia);
    const esRP = input.dataset.rp === '1';
    if (uid && comp && per) {
        const key = getClaveEvaluacion(uid, comp, per, esRP);
        if (key) { if (val && val !== '-') localStorage.setItem(key, val); else localStorage.removeItem(key); }
    }
    input.classList.toggle('att-hyphen', val === '-');
    calculateRowEval(row, month);
    calculateColumnTotalsEval(month);
    guardarDatosEvaluacion(month);
    programarAutoGuardado();
}

function calculateRowEval(row, month) {
    const periodsCount = getPeriodsCount();
    const conRP = llevaRP(currentGrade);
    let promediosComp = [null, null, null];
    for (let c = 1; c <= 3; c++) {
        let sum = 0, validos = 0;
        for (let p = 1; p <= periodsCount; p++) {
            const pInput = document.getElementById(`att-r${row}-c${c}-p${p}-m${month}`);
            const rpInput = conRP ? document.getElementById(`att-r${row}-c${c}-rp${p}-m${month}`) : null;
            if (!pInput) continue;
            let pVal = pInput.value !== '' && pInput.value !== '-' ? parseFloat(pInput.value) : null;
            let rpVal = rpInput && rpInput.value !== '' && rpInput.value !== '-' ? parseFloat(rpInput.value) : null;
            let valorUsar = null;
            if (conRP) {
                if (pVal !== null && pVal >= NOTA_MINIMA_APROBATORIA) valorUsar = pVal;
                else if (pVal !== null && pVal < NOTA_MINIMA_APROBATORIA && rpVal !== null) valorUsar = rpVal;
                else if (pVal !== null && pVal < NOTA_MINIMA_APROBATORIA) valorUsar = pVal;
                else if (pVal === null && rpVal !== null) valorUsar = rpVal;
            } else {
                if (pVal !== null) valorUsar = pVal;
            }
            if (valorUsar !== null && !isNaN(valorUsar)) { if (valorUsar > 100) valorUsar = 100; sum += valorUsar; validos++; }
        }
        if (validos > 0) promediosComp[c-1] = Math.round(sum / validos);
    }
    ['avg-c1','avg-c2','avg-c3'].forEach((prefix, idx) => {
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
        } else finalEl.value = '';
    }
}

function calculateColumnTotalsEval(month) {
    const estudiantes = obtenerEstudiantesDesdeRegistros();
    const mapaPorOrden = {};
    estudiantes.forEach(est => { const o = parseInt(est.orden); if (o) mapaPorOrden[o] = est; });
    const periodsCount = getPeriodsCount();
    const conRP = llevaRP(currentGrade);
    for (let c = 1; c <= 3; c++) {
        for (let p = 1; p <= periodsCount; p++) {
            let pCount = 0, rpCount = 0;
            Object.keys(mapaPorOrden).forEach(row => {
                const pInput = document.getElementById(`att-r${row}-c${c}-p${p}-m${month}`);
                if (pInput && parseFloat(pInput.value) >= NOTA_MINIMA_APROBATORIA) pCount++;
                if (conRP) {
                    const rpInput = document.getElementById(`att-r${row}-c${c}-rp${p}-m${month}`);
                    if (rpInput && parseFloat(rpInput.value) >= NOTA_MINIMA_APROBATORIA) rpCount++;
                }
            });
            const totalP = document.getElementById(`total-p-r${p}-c${c}-m${month}`);
            if (totalP) totalP.textContent = pCount;
            if (conRP) {
                const totalRP = document.getElementById(`total-rp-r${p}-c${c}-m${month}`);
                if (totalRP) totalRP.textContent = rpCount;
            }
        }
    }
}

function guardarDatosEvaluacion(month) {
    const conRP = llevaRP(currentGrade);
    document.querySelectorAll('.att-day-input[data-uid]').forEach(input => {
        const uid = input.dataset.uid;
        const comp = parseInt(input.dataset.comp);
        const per = parseInt(input.dataset.dia);
        const esRP = input.dataset.rp === '1';
        if (!uid || !comp || !per || input.classList.contains('att-bloqueado')) return;
        if (esRP && !conRP) return;
        const key = getClaveEvaluacion(uid, comp, per, esRP);
        if (!key) return;
        const val = input.value ? input.value.toUpperCase().trim() : '';
        if (val && val !== '-') localStorage.setItem(key, val); else localStorage.removeItem(key);
    });
    document.querySelectorAll('td.rec-final-input[data-uid], td.rec-especial-input[data-uid]').forEach(cell => {
        const uid = cell.dataset.uid;
        const val = (cell.innerText || '').trim();
        const esEsp = cell.classList.contains('rec-especial-input');
        if (esEsp && !llevaRecEspecial(currentGrade)) return;
        const key = esEsp ? getRecEspecialClave(uid, month) : getRecFinalClave(uid, month);
        if (!key) return;
        if (val) localStorage.setItem(key, val); else localStorage.removeItem(key);
    });
}

function cargarDatosEvaluacion() {
    const cedula = obtenerCedulaDocenteActual();
    let datosCargadosDeFirebase = false;
    const conRP = llevaRP(currentGrade);

    if (window.__datosFirebase && window.__datosFirebase.listo && cedula) {
        const datosEval = window.__datosFirebase.evaluaciones && window.__datosFirebase.evaluaciones[cedula];
        if (datosEval && Array.isArray(datosEval.registros)) {
            const registrosMateria = datosEval.registros.filter(r => r.materia === currentMonth);
            if (registrosMateria.length > 0) {
                const estudiantes = obtenerEstudiantesDesdeRegistros();
                registrosMateria.forEach(reg => {
                    if (reg.esRP && !conRP) return;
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
                    if (rec.tipo === 'especial' && !llevaRecEspecial(currentGrade)) return;
                    const cell = document.querySelector(`td.${rec.tipo === 'especial' ? 'rec-especial-input' : 'rec-final-input'}[data-uid="${rec.uid}"]`);
                    if (cell) { cell.innerText = rec.valor; cell.dataset.lastValidValue = rec.valor; }
                });
            }
        }
    }

    if (!datosCargadosDeFirebase) {
        document.querySelectorAll('.att-day-input[data-uid]').forEach(input => {
            const uid = input.dataset.uid;
            const comp = parseInt(input.dataset.comp);
            const per = parseInt(input.dataset.dia);
            const esRP = input.dataset.rp === '1';
            if (!uid || !comp || !per || input.classList.contains('att-bloqueado')) return;
            if (esRP && !conRP) return;
            const key = getClaveEvaluacion(uid, comp, per, esRP);
            if (!key) return;
            const val = localStorage.getItem(key);
            if (val) input.value = val;
        });
        document.querySelectorAll('td.rec-final-input[data-uid], td.rec-especial-input[data-uid]').forEach(cell => {
            const uid = cell.dataset.uid;
            const esEsp = cell.classList.contains('rec-especial-input');
            if (esEsp && !llevaRecEspecial(currentGrade)) return;
            const key = esEsp ? getRecEspecialClave(uid, currentMonth) : getRecFinalClave(uid, currentMonth);
            if (!key) return;
            const val = localStorage.getItem(key);
            if (val) { cell.innerText = val; cell.dataset.lastValidValue = val; }
        });
    }
}

// ============================================
// LISTENERS RECUPERACIONES (VALIDACIÓN >= FINAL)
// ============================================
function attachRecoveryListeners() {
    document.querySelectorAll('td.rec-final-input, td.rec-especial-input').forEach(cell => {
        cell.onblur = function() { validarRecuperacion(this); };
        cell.onkeydown = function(e) {
            if (e.key === 'Backspace' || e.key === 'Delete') {
                e.preventDefault();
                this.innerText = '';
                this.dataset.lastValidValue = '0';
                guardarDatosEvaluacion(currentMonth);
                const row = this.closest('tr');
                const idx = Array.from(row.parentNode.querySelectorAll('tr')).indexOf(row) + 1;
                calculateRowEval(idx, currentMonth);
                programarAutoGuardado();
                return;
            }
            if (e.key === 'Enter') { e.preventDefault(); this.blur(); return; }
            if (e.key.length === 1 && !/[0-9]/.test(e.key)) e.preventDefault();
        };
        cell.oninput = function() {
            let v = this.innerText.replace(/[^0-9]/g, '');
            if (v !== '' && parseInt(v) > 100) v = '100';
            if (this.innerText !== v) this.innerText = v;
        };
    });
}

function validarRecuperacion(cell) {
    const val = (cell.innerText || '').replace(/[^0-9]/g, '');
    const row = cell.closest('tr');
    if (!row) return;
    const idx = Array.from(row.parentNode.querySelectorAll('tr')).indexOf(row) + 1;
    const finalEl = document.getElementById(`final-r${idx}-m${currentMonth}`);
    const finalNum = finalEl && finalEl.value !== '' && finalEl.value !== '-' ? parseFloat(finalEl.value) : null;

    if (val === '') {
        cell.innerText = '';
        cell.dataset.lastValidValue = '0';
        guardarDatosEvaluacion(currentMonth);
        calculateRowEval(idx, currentMonth);
        programarAutoGuardado();
        return;
    }
    let num = parseInt(val, 10); if (isNaN(num)) num = 0; if (num > 100) num = 100;
    if (finalNum !== null && num < finalNum) {
        const anterior = parseInt(cell.dataset.lastValidValue || '0', 10) || 0;
        cell.innerText = anterior >= finalNum ? String(anterior) : '';
        cell.dataset.lastValidValue = anterior >= finalNum ? String(anterior) : '0';
        cell.style.transition = 'background-color 0.3s';
        cell.style.backgroundColor = '#ffcdd2';
        setTimeout(() => { cell.style.backgroundColor = ''; }, 500);
        mostrarToast(`⚠️ La recuperación no puede ser menor al Final del Área (${finalNum}).`);
        guardarDatosEvaluacion(currentMonth);
        calculateRowEval(idx, currentMonth);
        programarAutoGuardado();
        return;
    }
    cell.innerText = String(num);
    cell.dataset.lastValidValue = String(num);
    guardarDatosEvaluacion(currentMonth);
    calculateRowEval(idx, currentMonth);
    programarAutoGuardado();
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
    aplicarDatosSincronizados();
    generateEvaluationTable();
}

// ============================================
// NAVEGACIÓN TECLADO
// ============================================
function handleEvalNav(e) {
    if (!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Enter'].includes(e.key)) return;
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
    toast.style.cssText = 'position:fixed;top:20px;left:50%;transform:translateX(-50%);background:#1a2a4a;color:white;padding:12px 28px;border-radius:60px;font-family:serif;font-size:0.9rem;box-shadow:0 8px 30px rgba(0,0,0,0.2);z-index:99999;font-weight:500;';
    toast.textContent = mensaje;
    document.body.appendChild(toast);
    setTimeout(() => { toast.style.opacity = '0'; toast.style.transition = 'opacity 0.3s'; setTimeout(() => toast.remove(), 300); }, 3000);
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
    console.log('📚 Grado numérico:', getGradoNum(), '| Columnas finales:', getColumnasFinalesPorGrado(), '| Lleva RP:', llevaRP(), '| Lleva RecEsp:', llevaRecEspecial());
    console.log('📚 Materias del grado:', getMateriasForGrade(currentGrade).map(m => m.nombre));
    console.log('🔄 Auto-guardado activo: cada 15 segundos');
    const cedula = obtenerCedulaDocenteActual();
    if (window.__datosFirebase && window.__datosFirebase.estudiantes && cedula) {
        const todosDocs = window.__datosFirebase.estudiantes;
        console.log('📋 Documentos en estudiantes:', Object.keys(todosDocs));
        const doc = todosDocs[cedula];
        console.log('📋 Documento directo por cédula:', doc ? (doc.lista ? doc.lista.length : 0) : 'NO EXISTE');
    }
    console.log('📋 Estudiantes filtrados (obtenerEstudiantesDesdeRegistros):', obtenerEstudiantesDesdeRegistros().length);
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
window.leerCalificacionesMateria = leerCalificacionesMateria;
window.leerTodasLasMaterias = leerTodasLasMaterias;
window.mostrarModalEstudianteFila = mostrarModalEstudianteFila;
window.normalizarGradoNumero = normalizarGradoNumero;
window.llevaRP = llevaRP;
window.llevaRecEspecial = llevaRecEspecial;

// ============================================
// INICIALIZACIÓN (CON ARRANQUE GARANTIZADO)
// ============================================
function iniciarSistemaEvaluacion() {
    if (window.__evaluacionYaIniciada) {
        console.log('ℹ️ Evaluación ya iniciada, evitando doble arranque');
        return;
    }
    window.__evaluacionYaIniciada = true;

    console.log('🚀 [EVALUACIÓN] Iniciando sistema...');
    aplicarDatosSincronizados();
    currentGrade = getGradoNum();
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
            let docEncontrado = window.__datosFirebase.estudiantes[cedulaDocente];
            if (!docEncontrado) {
                for (const clave in window.__datosFirebase.estudiantes) {
                    const d = window.__datosFirebase.estudiantes[clave];
                    if (d && normalizarTexto(d.cedula || '') === normalizarTexto(cedulaDocente)) { docEncontrado = d; break; }
                }
            }
            const lista = docEncontrado?.lista || [];
            const filtrados = lista.filter(est => {
                const grupo = obtenerGrupoActual();
                const gNum = normalizarGradoNumero(est.grado);
                const gAct = normalizarGradoNumero(grupo.grado);
                return gNum === gAct && normalizarTexto(est.seccion) === normalizarTexto(grupo.seccion) && (!normalizarTexto(est.tanda) || normalizarTexto(est.tanda) === normalizarTexto(grupo.tanda));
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
                    const gAct = normalizarGradoNumero(grupo.grado);
                    const filtrados = registros.filter(r => {
                        const gNum = normalizarGradoNumero(r.grado);
                        return gNum === gAct && normalizarTexto(r.seccion) === normalizarTexto(grupo.seccion) && (!normalizarTexto(r.tanda) || normalizarTexto(r.tanda) === normalizarTexto(grupo.tanda));
                    });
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
    setTimeout(() => {
        console.log('===== DIAGNÓSTICO ESTUDIANTES =====');
        console.log('__datosFirebase.listo:', window.__datosFirebase?.listo);
        console.log('Cédula:', obtenerCedulaDocenteActual());
        const ced = obtenerCedulaDocenteActual();
        if (ced && window.__datosFirebase?.estudiantes) {
            const todosDocs = window.__datosFirebase.estudiantes;
            console.log('Claves de estudiantes:', Object.keys(todosDocs));
            let doc = todosDocs[ced];
            if (!doc) {
                for (const k in todosDocs) {
                    if (todosDocs[k] && normalizarTexto(todosDocs[k].cedula || '') === normalizarTexto(ced)) { doc = todosDocs[k]; break; }
                }
            }
            if (doc) {
                console.log('Doc encontrado:', {
                    cedula: doc.cedula, grado: doc.grado, seccion: doc.seccion, tanda: doc.tanda,
                    totalLista: doc.lista?.length,
                    primeros3: doc.lista?.slice(0, 3).map(e => ({
                        orden: e.orden, grado: e.grado, seccion: e.seccion, tanda: e.tanda,
                        nombre: `${e.nombre || ''} ${e.apellido || ''}`.trim()
                    }))
                });
            } else {
                console.log('❌ No hay doc de estudiantes para la cédula');
            }
        }
        console.log('Grupo actual:', obtenerGrupoActual());
        console.log('Estudiantes filtrados:', obtenerEstudiantesDesdeRegistros().length);
        console.log('===================================');
    }, 3000);

    console.log('✅ [EVALUACIÓN] Inicialización completada.');
    console.log('🔄 [AUTO-GUARDADO] Activo: cada 15 segundos con cambios pendientes.');
}

function arrancarEvaluacion() {
    try {
        console.log('🚀 [EVALUACIÓN] Arrancando...');
        if (!document.getElementById('tabla-container')) {
            console.error('❌ No existe #tabla-container en el HTML');
            return;
        }
        iniciarSistemaEvaluacion();
    } catch (e) {
        console.error('❌ Error en arrancarEvaluacion:', e);
    }
}

if (window.__datosFirebase && window.__datosFirebase.listo) {
    console.log('✅ Firebase ya listo al cargar el JS');
    arrancarEvaluacion();
} else {
    window.addEventListener('firebaseDatosListos', arrancarEvaluacion, { once: true });
    setTimeout(() => {
        if (!window.__evaluacionYaIniciada) {
            console.warn('⚠️ Timeout de Firebase. Arrancando con fallback (localStorage).');
            arrancarEvaluacion();
        }
    }, 4000);
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        if (!window.__evaluacionYaIniciada) {
            console.log('📄 DOMContentLoaded: arrancando evaluación');
            arrancarEvaluacion();
        }
    });
} else {
    if (!window.__evaluacionYaIniciada) {
        arrancarEvaluacion();
    }
}

setTimeout(function() {
    if (!document.getElementById('btnSyncFlotante')) {
        const btn = document.createElement('button');
        btn.id = 'btnSyncFlotante';
        btn.textContent = '🔄 FORZAR SINCRONIZACIÓN';
        btn.style.cssText = 'position:fixed;bottom:20px;right:20px;z-index:9999;background:#C8102E;color:white;border:none;padding:12px 24px;border-radius:50px;font-family:serif;font-size:14px;font-weight:bold;cursor:pointer;box-shadow:0 4px 15px rgba(200,16,46,0.4);';
        btn.onclick = forzarSincronizacion;
        document.body.appendChild(btn);
    }
}, 1000);

console.log('📚 REGISTRO-EVALUACION.js cargado - 45 filas + bloqueo + 1ro-2do SIN RP / 3ro-6to CON RP + borde derecho reforzado + Firebase por cédula + auto-guardado 15s');
