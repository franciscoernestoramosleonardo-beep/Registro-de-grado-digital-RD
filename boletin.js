// ========================================================================
// CÓDIGO JAVASCRIPT COMPLETO - BOLETÍN (INFORME DE APRENDIZAJE)
// ✅ 100% FIREBASE (sin localStorage de escritura)
// ✅ SOLO CARGA - no guarda el boletín
// ✅ RECORRE TODAS LAS COLECCIONES DE FIREBASE
// ✅ FILTRADO POR CÉDULA DEL DOCENTE CON SESIÓN ACTIVA
// ✅ TABLA SE GENERA SIEMPRE PRIMERO
// ✅ PORTADA MULTI-RUTA (misma carpeta / imagenes/)
// ✅ REINTENTO 60 INTENTOS (30s) + MENSAJE DE ERROR
// ✅ BADGE DE GRADO EN #boletinBadgeContainer
// ✅ CONSERVA TODAS LAS FUNCIONES ORIGINALES
// ========================================================================
(function() {
'use strict';

// ====================================================================
// VARIABLES GLOBALES
// ====================================================================
let currentGrade = 1;
let currentSeccion = 'A';
let currentTanda = 'Matutina';
let intervaloGrado = null;
let estudiantesLista = [];
let estudianteSeleccionado = null;
let indiceActual = -1;
let _procesando = false;
let _debugNotas = false;

let _cedulaDocenteActiva = null;
let _notasPorUID = {};
let _notasPorFila = {};
let _datosFirebaseLocal = null;

const ASISTENCIA_MINIMA_PORCENTAJE = 70;
const NOTA_MINIMA_APROBATORIA = 65;

// ====================================================================
// SESIÓN DOCENTE ACTIVA (búsqueda amplia, solo lectura)
// ====================================================================
function obtenerCedulaDocenteActiva() {
    try {
        // 1. AuthSystem (múltiples métodos)
        if (typeof AuthSystem !== 'undefined') {
            if (typeof AuthSystem.obtenerSesion === 'function') {
                const s = AuthSystem.obtenerSesion();
                if (s && s.cedula) return String(s.cedula).trim();
            }
            if (typeof AuthSystem.obtenerCedulaActiva === 'function') {
                const c = AuthSystem.obtenerCedulaActiva();
                if (c) return String(c).trim();
            }
            if (typeof AuthSystem.obtenerUsuarioActual === 'function') {
                const u = AuthSystem.obtenerUsuarioActual();
                if (u && u.cedula) return String(u.cedula).trim();
            }
            if (typeof AuthSystem.getSesion === 'function') {
                const s = AuthSystem.getSesion();
                if (s && s.cedula) return String(s.cedula).trim();
            }
            if (typeof AuthSystem.getUsuario === 'function') {
                const u = AuthSystem.getUsuario();
                if (u && u.cedula) return String(u.cedula).trim();
            }
        }

        // 2. Variables globales expuestas
        if (window.__sesion && window.__sesion.cedula) return String(window.__sesion.cedula).trim();
        if (window.__cedulaDocente) return String(window.__cedulaDocente).trim();
        if (window.cedulaDocente) return String(window.cedulaDocente).trim();
        if (window.docenteActual && window.docenteActual.cedula) return String(window.docenteActual.cedula).trim();

        // 3. sessionStorage (sesión de pestaña)
        try {
            const ss = sessionStorage.getItem('sesion_docente') ||
                       sessionStorage.getItem('sesionActual') ||
                       sessionStorage.getItem('cedulaDocenteActiva') ||
                       sessionStorage.getItem('docenteActivo') ||
                       sessionStorage.getItem('usuarioActual');
            if (ss) {
                try { const o = JSON.parse(ss); if (o && o.cedula) return String(o.cedula).trim(); }
                catch (e) { return String(ss).trim(); }
            }
        } catch (e) {}

        // 4. localStorage (SOLO LECTURA de la sesión que guarda el login)
        try {
            const ls = localStorage.getItem('sesion_docente') ||
                       localStorage.getItem('sesionActual') ||
                       localStorage.getItem('cedulaDocenteActiva') ||
                       localStorage.getItem('docenteActivo') ||
                       localStorage.getItem('minerd_sesion_actual') ||
                       localStorage.getItem('usuarioActual') ||
                       localStorage.getItem('sesion') ||
                       localStorage.getItem('usuario');
            if (ls) {
                try { const o = JSON.parse(ls); if (o && o.cedula) return String(o.cedula).trim(); }
                catch (e) { return String(ls).trim(); }
            }
        } catch (e) {}

        // 5. URL params
        const urlParams = new URLSearchParams(window.location.search);
        const cUrl = urlParams.get('cedula') || urlParams.get('docente');
        if (cUrl) return decodeURIComponent(cUrl).trim();

        return null;
    } catch (e) {
        console.error('❌ Error obteniendo cédula docente activa:', e);
        return null;
    }
}

// ====================================================================
// PARSEAR CLAVE ASISTENCIA (3 formatos)
// ====================================================================
function parsearClaveAsistenciaBoletin(key) {
    if (!key || !key.startsWith('att')) return null;

    let m = key.match(/^att\|g(\d+)\|s([A-F])\|uid(.+?)\|d(\d+)\|m(\d+)\|t(.+)$/);
    if (m) return { formato:'nuevo_pipe', grado:+m[1], seccion:m[2], uid:m[3], dia:+m[4], mes:+m[5], tanda:m[6] };

    m = key.match(/^att_g(\d+)_s([A-F])_t(.+?)_(.+)_d(\d+)_m(\d+)$/);
    if (m) return { formato:'intermedio', grado:+m[1], seccion:m[2], tanda:m[3], uid:m[4], dia:+m[5], mes:+m[6] };

    m = key.match(/^att_(.+)_d(\d+)_m(\d+)$/);
    if (m) return { formato:'viejo', grado:null, seccion:null, tanda:null, uid:m[1], dia:+m[2], mes:+m[3] };

    return null;
}

// ====================================================================
// CONSTRUIR MAPAS DE NOTAS DESDE FIREBASE (evaluaciones)
// ====================================================================
function construirMapasNotasDesdeFirebase() {
    _notasPorUID = {};
    _notasPorFila = {};

    try {
        const fb = _datosFirebaseLocal || window.__datosFirebase || {};
        const col = fb.evaluaciones || {};

        const absorber = (obj, uid) => {
            if (!obj || typeof obj !== 'object' || !uid) return;
            _notasPorUID[uid] = Object.assign({}, _notasPorUID[uid] || {}, obj);
        };

        Object.keys(col).forEach(docId => {
            const doc = col[docId] || {};

            if (doc.porUID && typeof doc.porUID === 'object') {
                Object.keys(doc.porUID).forEach(uid => absorber(doc.porUID[uid], uid));
            }
            if (doc.porFila && typeof doc.porFila === 'object') {
                Object.keys(doc.porFila).forEach(k => { _notasPorFila[k] = doc.porFila[k]; });
            }
            if (Array.isArray(doc.registros)) {
                doc.registros.forEach(reg => {
                    if (!reg || typeof reg !== 'object') return;
                    const uid = reg.uid || reg.uidEstudiante || '';
                    const grado = (reg.grado || doc.grado || '').toString();
                    const seccion = (reg.seccion || doc.seccion || '').toString();
                    const orden = reg.orden || reg.fila || reg.numeroOrden || '';
                    const notas = reg.notas || reg.calificaciones || {};

                    if (uid && notas && typeof notas === 'object') absorber(notas, uid);

                    if (notas && typeof notas === 'object' && grado && seccion && orden) {
                        const gNum = convertirGradoANumero(grado) || grado;
                        Object.keys(notas).forEach(k => {
                            const keyFila = `evalNota_g${gNum}_s${seccion}_${k.replace(/^m(\d+)c(\d+)(p|rp)(\d+)$/, 'm$1_r' + orden + '_c$2_$3$4')}`;
                            _notasPorFila[keyFila] = notas[k];
                        });
                    }
                });
            }
            if (doc.notas && typeof doc.notas === 'object') absorber(doc.notas, doc.uid || docId);

            if (Array.isArray(doc.recuperaciones)) {
                doc.recuperaciones.forEach(r => {
                    if (!r || typeof r !== 'object') return;
                    const uid = r.uid || r.uidEstudiante || '';
                    const mat = r.materia || r.m;
                    const val = r.valor || r.nota || r.puntaje;
                    const tipo = (r.tipo || 'rec_final').toLowerCase();
                    if (uid && mat && val !== undefined) {
                        const suf = tipo.includes('especial') ? 'rec_especial' : 'rec_final';
                        _notasPorUID[uid] = _notasPorUID[uid] || {};
                        _notasPorUID[uid][`m${mat}${suf}`] = String(val);
                    }
                });
            }
            if (doc.recFinalPorUID && typeof doc.recFinalPorUID === 'object') {
                Object.keys(doc.recFinalPorUID).forEach(uid => {
                    const obj = doc.recFinalPorUID[uid] || {};
                    _notasPorUID[uid] = _notasPorUID[uid] || {};
                    Object.keys(obj).forEach(m => { _notasPorUID[uid][`m${m}rec_final`] = String(obj[m]); });
                });
            }
            if (doc.recEspecialPorUID && typeof doc.recEspecialPorUID === 'object') {
                Object.keys(doc.recEspecialPorUID).forEach(uid => {
                    const obj = doc.recEspecialPorUID[uid] || {};
                    _notasPorUID[uid] = _notasPorUID[uid] || {};
                    Object.keys(obj).forEach(m => { _notasPorUID[uid][`m${m}rec_especial`] = String(obj[m]); });
                });
            }

            if (docId && !doc.cedulaDocente) {
                const llaves = Object.keys(doc).filter(k => /^m\d+c\d+(p|rp)\d+$/i.test(k));
                if (llaves.length > 0) absorber(doc, docId);
            }
        });

        console.log('✅ Mapas notas:', Object.keys(_notasPorUID).length, 'UID(s) |',
                    Object.keys(_notasPorFila).length, 'fila(s)');
    } catch (e) { console.error('❌ Error construyendo mapas de notas:', e); }
}

// ====================================================================
// LECTURA DE NOTAS
// ====================================================================
function leerNotaBoletin(uid, orden, materia, competencia, periodo, esRP) {
    const sufijo = esRP ? `rp${periodo}` : `p${periodo}`;
    if (_debugNotas) console.log('🔍', {uid, orden, materia, competencia, periodo, esRP});

    if (uid && _notasPorUID[uid]) {
        const map = _notasPorUID[uid];
        const k1 = `m${materia}c${competencia}${sufijo}`;
        if (map[k1] !== undefined && map[k1] !== '') return String(map[k1]);
        const k2 = `m${materia}_c${competencia}_${sufijo}`;
        if (map[k2] !== undefined && map[k2] !== '') return String(map[k2]);
    }
    if (uid) {
        const base = `evalNota_g${currentGrade}_s${currentSeccion}_m${materia}_r${orden}_c${competencia}`;
        const tries = [`${base}_${sufijo}`, `${base}_${periodo}`, `${base}_P${periodo}`];
        if (esRP) tries.push(`${base}_RP${periodo}`);
        tries.push(`${base}_p-${periodo}`);
        for (const k of tries) {
            if (_notasPorFila[k] !== undefined && _notasPorFila[k] !== '') return String(_notasPorFila[k]);
        }
    }
    return null;
}

function leerRecFinalBoletin(uid, orden, materia) {
    if (!uid) return null;
    const map = _notasPorUID[uid];
    if (map) {
        const k1 = `m${materia}rec_final`;
        if (map[k1] !== undefined && map[k1] !== '') return String(map[k1]);
        const k2 = `m${materia}_rec_final`;
        if (map[k2] !== undefined && map[k2] !== '') return String(map[k2]);
    }
    const kp = `evalRec_g${currentGrade}_s${currentSeccion}_m${materia}_r${orden}`;
    if (_notasPorFila[kp] !== undefined && _notasPorFila[kp] !== '') return String(_notasPorFila[kp]);
    return null;
}

function leerRecEspecialBoletin(uid, orden, materia) {
    if (!uid) return null;
    const map = _notasPorUID[uid];
    if (map) {
        const k1 = `m${materia}rec_especial`;
        if (map[k1] !== undefined && map[k1] !== '') return String(map[k1]);
        const k2 = `m${materia}_rec_especial`;
        if (map[k2] !== undefined && map[k2] !== '') return String(map[k2]);
    }
    const kp = `evalRecEsp_g${currentGrade}_s${currentSeccion}_m${materia}_r${orden}`;
    if (_notasPorFila[kp] !== undefined && _notasPorFila[kp] !== '') return String(_notasPorFila[kp]);
    return null;
}

// ====================================================================
// ASISTENCIA DESDE FIREBASE
// ====================================================================
function obtenerRegistrosAsistenciaFirebase() {
    const out = [];
    try {
        const fb = _datosFirebaseLocal || window.__datosFirebase || {};
        const col = fb.asistencia || {};

        Object.keys(col).forEach(docId => {
            const doc = col[docId] || {};

            if (_cedulaDocenteActiva &&
                doc.cedulaDocente &&
                doc.cedulaDocente !== _cedulaDocenteActiva &&
                docId !== _cedulaDocenteActiva) return;

            const regs = Array.isArray(doc.registros) ? doc.registros : [];
            regs.forEach(reg => {
                if (!reg) return;
                if (reg.key && typeof reg.key === 'string' && reg.key.startsWith('att')) {
                    const info = parsearClaveAsistenciaBoletin(reg.key);
                    if (info) out.push({...info, valor: String(reg.valor || reg.value || '').toUpperCase()});
                    return;
                }
                if (reg.uid && reg.mes !== undefined && reg.dia !== undefined) {
                    out.push({
                        formato:'estructurado',
                        uid: reg.uid,
                        grado: reg.grado !== undefined ? reg.grado : doc.grado,
                        seccion: reg.seccion !== undefined ? reg.seccion : doc.seccion,
                        tanda: reg.tanda !== undefined ? reg.tanda : doc.tanda,
                        dia: parseInt(reg.dia, 10),
                        mes: parseInt(reg.mes, 10),
                        valor: String(reg.valor || reg.value || reg.estado || '').toUpperCase()
                    });
                    return;
                }
                Object.keys(reg).forEach(k => {
                    if (!k.startsWith('att')) return;
                    const info = parsearClaveAsistenciaBoletin(k);
                    if (info) out.push({...info, valor: String(reg[k] || '').toUpperCase()});
                });
            });

            const mapa = doc.asistencia || doc.mapa;
            if (mapa && typeof mapa === 'object') {
                Object.keys(mapa).forEach(k => {
                    if (!k.startsWith('att')) return;
                    const info = parsearClaveAsistenciaBoletin(k);
                    if (info) out.push({...info, valor: String(mapa[k] || '').toUpperCase()});
                });
            }
        });
    } catch (e) { console.error('❌ Error obteniendo registros asistencia:', e); }
    return out;
}

// ====================================================================
// PERÍODOS / COMPETENCIAS
// ====================================================================
function obtenerValorPeriodoCompetencia(uid, orden, materia, competencia, periodo) {
    const pStr = leerNotaBoletin(uid, orden, materia, competencia, periodo, false);
    const pVal = (pStr !== null && pStr !== '') ? parseFloat(pStr) : null;

    if (currentGrade < 3) {
        if (pVal !== null && !isNaN(pVal)) return pVal > 100 ? 100 : pVal;
        return null;
    }
    if (pVal !== null && !isNaN(pVal)) {
        if (pVal >= NOTA_MINIMA_APROBATORIA) return pVal > 100 ? 100 : pVal;
        const rpStr = leerNotaBoletin(uid, orden, materia, competencia, periodo, true);
        const rpVal = (rpStr !== null && rpStr !== '') ? parseFloat(rpStr) : null;
        if (rpVal !== null && !isNaN(rpVal)) return rpVal > 100 ? 100 : rpVal;
        return null;
    }
    const rpStr2 = leerNotaBoletin(uid, orden, materia, competencia, periodo, true);
    const rpVal2 = (rpStr2 !== null && rpStr2 !== '') ? parseFloat(rpStr2) : null;
    if (rpVal2 !== null && !isNaN(rpVal2)) return rpVal2 > 100 ? 100 : rpVal2;
    return null;
}

function calcularCompetenciaSiCompleta(uid, orden, materia, competencia) {
    const vals = [];
    for (let p = 1; p <= 4; p++) {
        const v = obtenerValorPeriodoCompetencia(uid, orden, materia, competencia, p);
        if (v === null) return null;
        vals.push(v);
    }
    let prom = Math.round(vals.reduce((a,b)=>a+b,0) / 4);
    if (prom > 100) prom = 100;
    return prom;
}

function verificarPeriodoCompleto(uid, periodoNum, totalMaterias, orden) {
    try {
        if (!uid) return false;
        const ordenFinal = orden || parseInt(estudianteSeleccionado?.orden, 10) || 1;
        const periodo = parseInt(periodoNum, 10);
        if (isNaN(periodo) || periodo < 1 || periodo > 4) return false;

        for (let m = 1; m <= totalMaterias; m++) {
            for (let c = 1; c <= 3; c++) {
                const n = leerNotaBoletin(uid, ordenFinal, m, c, periodo, false);
                if (n === null || n === '' || n === undefined) return false;
                const num = parseFloat(n);
                if (isNaN(num) || num < 0 || num > 100) return false;
            }
        }
        return true;
    } catch (e) { return false; }
}

// ====================================================================
// MAYÚSCULAS
// ====================================================================
function aplicarMayusculasATodosLosCampos() {
    document.querySelectorAll('input[type="text"], input:not([type]), textarea').forEach(input => {
        if (input.readOnly || input.disabled) return;
        if (!input._mayusListener) {
            input._mayusListener = true;
            input.addEventListener('input', function() {
                const s = this.selectionStart, e = this.selectionEnd;
                const up = this.value.toUpperCase();
                if (this.value !== up) { this.value = up; this.setSelectionRange(s, e); }
            });
            input.addEventListener('blur', function() { if (this.value) this.value = this.value.toUpperCase(); });
        }
        if (input.value) input.value = input.value.toUpperCase();
    });
}

function aplicarMayusculasACamposDinamicos() {
    document.querySelectorAll('.input-observacion, .input-asistencia, .input-situacion').forEach(input => {
        if (input.readOnly || input.disabled) return;
        input.removeEventListener('input', convertirAMayusculas);
        input.addEventListener('input', convertirAMayusculas);
        if (input.value) input.value = input.value.toUpperCase();
    });
}

function convertirAMayusculas(e) {
    const i = e.target;
    const s = i.selectionStart, en = i.selectionEnd;
    const up = i.value.toUpperCase();
    if (i.value !== up) { i.value = up; i.setSelectionRange(s, en); }
}

// ====================================================================
// GRADO / SECCIÓN / TANDA
// ====================================================================
function convertirGradoANumero(gradoTexto) {
    if (!gradoTexto) return null;
    const mapa = {
        'Primer Grado':1, 'Segundo Grado':2, 'Tercer Grado':3,
        'Cuarto Grado':4, 'Quinto Grado':5, 'Sexto Grado':6,
        '1er Grado':1, '2do Grado':2, '3er Grado':3,
        '4to Grado':4, '5to Grado':5, '6to Grado':6,
        '1':1,'2':2,'3':3,'4':4,'5':5,'6':6,
        'PRIMER GRADO':1,'SEGUNDO GRADO':2,'TERCER GRADO':3,
        'CUARTO GRADO':4,'QUINTO GRADO':5,'SEXTO GRADO':6
    };
    return mapa[gradoTexto] || mapa[String(gradoTexto).trim()] || null;
}

function detectarGrupoDesdeFirebase() {
    try {
        const fb = _datosFirebaseLocal || window.__datosFirebase || {};
        const ced = _cedulaDocenteActiva;
        if (!ced) return null;

        const asigDoc = (fb.asignaciones || []).find(a => (a.cedula === ced) || (a.id === ced));
        if (asigDoc && Array.isArray(asigDoc.asignaciones) && asigDoc.asignaciones.length > 0) {
            const a = asigDoc.asignaciones[0];
            return { grado: (a.grado || '').trim(), seccion: (a.seccion || 'A').trim(), tanda: (a.tanda || 'Matutina').trim() };
        }

        const ct = (fb.contrasenas || []).find(c => (c.cedula === ced) || (c.id === ced));
        if (ct && (ct.grado || ct.seccion || ct.tanda)) {
            return { grado: (ct.grado || '').trim(), seccion: (ct.seccion || 'A').trim(), tanda: (ct.tanda || 'Matutina').trim() };
        }

        if (fb.portadas && typeof fb.portadas === 'object') {
            for (const k of Object.keys(fb.portadas)) {
                const p = fb.portadas[k];
                if (p && p.cedulaDocente === ced) {
                    const d = p.datos || p;
                    if (d.grado) return { grado: (d.grado || '').trim(), seccion: (d.seccion || 'A').trim(), tanda: (d.tanda || 'Matutina').trim() };
                }
            }
        }

        if (fb.estudiantes && fb.estudiantes[ced]) {
            const e = fb.estudiantes[ced];
            if (e.grado) return { grado: (e.grado||'').trim(), seccion: (e.seccion||'A').trim(), tanda: (e.tanda||'Matutina').trim() };
        }
    } catch (e) {}
    return null;
}

function obtenerGrupoActual() {
    try {
        const u = new URLSearchParams(window.location.search);
        const g = u.get('grado'), s = u.get('seccion'), t = u.get('tanda');
        if (g && s) return { grado: decodeURIComponent(g).trim(), seccion: decodeURIComponent(s).trim(), tanda: (t ? decodeURIComponent(t) : 'Matutina').trim() };
    } catch (e) {}

    if (window.__grupoActual && window.__grupoActual.grado) {
        return {
            grado: (window.__grupoActual.grado||'').trim(),
            seccion: (window.__grupoActual.seccion||'A').trim(),
            tanda: (window.__grupoActual.tanda||'Matutina').trim()
        };
    }

    const det = detectarGrupoDesdeFirebase();
    if (det && det.grado) return det;

    return { grado: 'Primer Grado', seccion: 'A', tanda: 'Matutina' };
}

function cargarGradoGuardado() {
    try {
        const g = obtenerGrupoActual();
        const n = convertirGradoANumero(g.grado);
        if (n && n >= 1 && n <= 6) { currentGrade = n; currentSeccion = g.seccion; currentTanda = g.tanda; return; }
        currentGrade = 1;
    } catch (e) { currentGrade = 1; }
}

// ✅ CORREGIDO: usa #boletinBadgeContainer (que sí existe en el HTML)
function inicializarGradoBloqueado() {
    actualizarGradoBloqueado();
}

function actualizarGradoBloqueado() {
    const cont = document.getElementById('boletinBadgeContainer');
    if (!cont) return;
    const nombres = {1:'1er Grado',2:'2do Grado',3:'3er Grado',4:'4to Grado',5:'5to Grado',6:'6to Grado'};
    const colores = {1:'#F7941D',2:'#1E78C2',3:'#299888',4:'#FD82B3',5:'#B9A044',6:'#793007'};
    cont.innerHTML = `<div class="badge-grado" style="background:${colores[currentGrade]};color:#fff;padding:8px 16px;border-radius:8px;font-weight:bold;font-size:16px;">📚 ${nombres[currentGrade]}</div>`;
}

function filtrarEstudiantes(registros) {
    const g = obtenerGrupoActual();
    const gA = g.grado.toUpperCase().trim();
    const sA = g.seccion.toUpperCase().trim();
    const tA = g.tanda.toUpperCase().trim();

    return registros.filter(r => {
        const gR = (r.grado||'').toUpperCase().trim();
        const sR = (r.seccion||'').toUpperCase().trim();
        const tR = (r.tanda||'').toUpperCase().trim();
        if (!gR) return false;
        return gR === gA && sR === sA && tR === tA;
    });
}

// ====================================================================
// CLAVES Y MEMORIA DE OBSERVACIONES
// ====================================================================
function getClaveSituacion(uid) { return uid ? `situacion_${uid}` : null; }
function getClaveObsGeneral(uid) { return uid ? `obs_general_${uid}` : null; }
function getClaveObsPeriodo(uid, p) { return uid ? `obs_${uid}_${p}` : null; }

const _memoriaObs = { situacion:{}, obsGeneral:{}, obsPeriodo:{}, obsSituacion:{} };
function getMemoriaSituacion(uid) { return _memoriaObs.situacion[uid] || ''; }
function setMemoriaSituacion(uid, v) { if (v) _memoriaObs.situacion[uid] = v; else delete _memoriaObs.situacion[uid]; }
function getMemoriaObsGeneral(uid) { return _memoriaObs.obsGeneral[uid] || ''; }
function setMemoriaObsGeneral(uid, v) { if (v) _memoriaObs.obsGeneral[uid] = v; else delete _memoriaObs.obsGeneral[uid]; }
function getMemoriaObsPeriodo(uid, p) { return _memoriaObs.obsPeriodo[`${uid}_${p}`] || ''; }
function setMemoriaObsPeriodo(uid, p, v) { const k = `${uid}_${p}`; if (v) _memoriaObs.obsPeriodo[k] = v; else delete _memoriaObs.obsPeriodo[k]; }
function getMemoriaObsSituacion(uid) { return _memoriaObs.obsSituacion[uid] || ''; }
function setMemoriaObsSituacion(uid, v) { if (v) _memoriaObs.obsSituacion[uid] = v; else delete _memoriaObs.obsSituacion[uid]; }

// ====================================================================
// MIGRACIÓN / LIMPIEZA EN MEMORIA
// ====================================================================
function migrarDatosViejosABoletin() {
    try {
        Object.keys(_notasPorUID).forEach(uid => {
            const map = _notasPorUID[uid];
            Object.keys(map).forEach(k => {
                if (/^m(\d+)c(\d+)(p|rp)(\d+)$/i.test(k)) {
                    const kk = k.toLowerCase();
                    if (kk !== k) { map[kk] = map[k]; delete map[k]; }
                }
            });
        });
    } catch (e) { console.warn('⚠️ migrarDatosViejosABoletin:', e); }
}

function eliminarDatosHuerfanosBoletin() {
    try {
        const uidsValidos = new Set(estudiantesLista.map(e => e.uid).filter(Boolean));
        if (!uidsValidos.size) return;
        Object.keys(_memoriaObs.situacion).forEach(uid => { if (!uidsValidos.has(uid)) delete _memoriaObs.situacion[uid]; });
        Object.keys(_memoriaObs.obsGeneral).forEach(uid => { if (!uidsValidos.has(uid)) delete _memoriaObs.obsGeneral[uid]; });
        Object.keys(_memoriaObs.obsPeriodo).forEach(k => {
            const uid = k.split('_')[0];
            if (!uidsValidos.has(uid)) delete _memoriaObs.obsPeriodo[k];
        });
    } catch (e) { console.warn('⚠️ eliminarDatosHuerfanosBoletin:', e); }
}

// ====================================================================
// ESTUDIANTES DESDE FIREBASE
// ====================================================================
function obtenerEstudiantesDesdeFirebase() {
    try {
        const fb = _datosFirebaseLocal || window.__datosFirebase || {};
        const ced = _cedulaDocenteActiva;
        if (!ced) { console.warn('⚠️ Sin cédula docente activa.'); return []; }

        const col = fb.estudiantes || {};
        const docEst = col[ced];
        if (!docEst) { console.log('📭 Sin estudiantes para', ced); return []; }

        const lista = Array.isArray(docEst.lista) ? docEst.lista : [];
        const enr = lista.map((est, idx) => ({
            ...est,
            grado: est.grado || docEst.grado || '',
            seccion: est.seccion || docEst.seccion || '',
            tanda: est.tanda || docEst.tanda || '',
            orden: est.orden !== undefined ? est.orden : (idx + 1),
            uid: est.uid || est.uidEstudiante || est.id || est.cedula || ''
        }));

        const filtrados = filtrarEstudiantes(enr);
        filtrados.sort((a,b) => (parseInt(a.orden,10)||0) - (parseInt(b.orden,10)||0));

        console.log(`✅ ${filtrados.length} estudiante(s) del docente ${ced}`);
        return filtrados;
    } catch (e) { console.error('❌ Error estudiantes:', e); return []; }
}

function cargarEstudiantesDesdeListado() {
    try {
        const regs = obtenerEstudiantesDesdeFirebase();
        if (regs.length === 0) {
            estudiantesLista = [];
            llenarSelectorEstudiantes();
            actualizarIndicadorPosicion();
            actualizarBotonesFlecha();
            return;
        }
        const uidPrev = estudianteSeleccionado ? estudianteSeleccionado.uid : null;
        estudiantesLista = regs;
        llenarSelectorEstudiantes();

        if (uidPrev) {
            const idx = estudiantesLista.findIndex(e => e.uid === uidPrev);
            if (idx >= 0) {
                indiceActual = idx;
                const sel = document.getElementById('selectorEstudiante');
                if (sel) sel.value = idx;
                const est = estudiantesLista[idx];
                estudianteSeleccionado = {
                    id: est.id || est.idEstudiante || est.cedula || 'SIN ID',
                    nombre: est.nombre || 'Sin nombre',
                    apellido: est.apellido || 'Sin apellido',
                    orden: parseInt(est.orden, 10) || (idx + 1),
                    uid: est.uid || '',
                    index: idx
                };
                actualizarInfoEstudiante();
            } else {
                estudianteSeleccionado = null;
                indiceActual = -1;
            }
        }
        actualizarIndicadorPosicion();
        actualizarBotonesFlecha();
    } catch (e) {
        console.error('❌ Error cargando estudiantes:', e);
        estudiantesLista = [];
        llenarSelectorEstudiantes();
        actualizarIndicadorPosicion();
        actualizarBotonesFlecha();
    }
}

function llenarSelectorEstudiantes() {
    const sel = document.getElementById('selectorEstudiante');
    if (!sel) return;
    const prev = sel.value;
    sel.innerHTML = '<option value="">-- Seleccionar estudiante --</option>';

    if (estudiantesLista.length === 0) {
        const g = obtenerGrupoActual();
        sel.innerHTML = `<option value="">-- No hay estudiantes para: ${g.grado}, Sección ${g.seccion}, ${g.tanda} --</option>`;
        actualizarInfoEstudiante();
        return;
    }

    estudiantesLista.forEach((est, i) => {
        const opt = document.createElement('option');
        const nombre = est.nombre || 'Sin nombre';
        const apellido = est.apellido || 'Sin apellido';
        const id = est.id || est.idEstudiante || est.cedula || 'SIN ID';
        const uid = est.uid || '';
        const orden = parseInt(est.orden, 10) || (i + 1);

        opt.value = i;
        opt.textContent = `${i+1}. ${nombre} ${apellido} (${id})`;
        opt.dataset.id = id;
        opt.dataset.nombre = nombre;
        opt.dataset.apellido = apellido;
        opt.dataset.orden = orden;
        opt.dataset.uid = uid;
        sel.appendChild(opt);
    });

    if (prev && sel.querySelector(`option[value="${prev}"]`)) sel.value = prev;
    else sel.value = '';
    actualizarInfoEstudiante();
}

function actualizarInfoEstudiante() {
    const sel = document.getElementById('selectorEstudiante');
    if (!sel) return;
    const v = sel.value;
    if (v === '' || v === null || v === undefined) {
        estudianteSeleccionado = null; indiceActual = -1;
        actualizarIndicadorPosicion(); actualizarBotonesFlecha();
        return;
    }
    const opt = sel.options[sel.selectedIndex];
    if (!opt || !opt.dataset) {
        estudianteSeleccionado = null; indiceActual = -1;
        actualizarIndicadorPosicion(); actualizarBotonesFlecha();
        return;
    }
    estudianteSeleccionado = {
        id: opt.dataset.id || 'SIN ID',
        nombre: opt.dataset.nombre || 'Sin nombre',
        apellido: opt.dataset.apellido || 'Sin apellido',
        orden: opt.dataset.orden || '?',
        uid: opt.dataset.uid || '',
        index: parseInt(v, 10)
    };
    indiceActual = parseInt(v, 10);
    actualizarIndicadorPosicion();
    actualizarBotonesFlecha();
}

function actualizarIndicadorPosicion() {
    const p = document.getElementById('posicionActual');
    const t = document.getElementById('totalEstudiantes');
    const ind = document.getElementById('indicadorPosicion');
    if (!p || !t || !ind) return;
    if (estudiantesLista.length === 0 || indiceActual < 0 || indiceActual >= estudiantesLista.length) {
        p.textContent = '0'; t.textContent = estudiantesLista.length.toString(); ind.style.display = 'none'; return;
    }
    p.textContent = (indiceActual + 1).toString();
    t.textContent = estudiantesLista.length.toString();
    ind.style.display = 'inline-block';
}

function actualizarBotonesFlecha() {
    const bA = document.getElementById('btnAnterior');
    const bS = document.getElementById('btnSiguiente');
    if (!bA || !bS) return;
    if (estudiantesLista.length === 0 || indiceActual < 0) { bA.disabled = true; bS.disabled = true; return; }
    bA.disabled = (indiceActual <= 0);
    bS.disabled = (indiceActual >= estudiantesLista.length - 1);
}

// ====================================================================
// NAVEGACIÓN
// ====================================================================
function navegarAnterior() {
    if (indiceActual <= 0 || estudiantesLista.length === 0) { mostrarMensaje('⚠️ Ya estás en el primer estudiante.', 'warning'); return; }
    cargarEstudiantePorIndice(indiceActual - 1, estudiantesLista[indiceActual - 1]);
}
function navegarSiguiente() {
    if (indiceActual >= estudiantesLista.length - 1 || estudiantesLista.length === 0) { mostrarMensaje('⚠️ Ya estás en el último estudiante.', 'warning'); return; }
    cargarEstudiantePorIndice(indiceActual + 1, estudiantesLista[indiceActual + 1]);
}
function cargarEstudiantePorIndice(indice, est) {
    if (!est) return;
    indiceActual = indice;
    const sel = document.getElementById('selectorEstudiante');
    if (sel) sel.value = indice;

    estudianteSeleccionado = {
        id: est.id || est.idEstudiante || est.cedula || 'SIN ID',
        nombre: est.nombre || 'Sin nombre',
        apellido: est.apellido || 'Sin apellido',
        orden: parseInt(est.orden, 10) || (indice + 1),
        uid: est.uid || '',
        index: indice
    };

    cargarEstudianteEnBoletin();
    actualizarIndicadorPosicion();
    actualizarBotonesFlecha();
    mostrarMensaje(`✅ Estudiante ${indice+1} de ${estudiantesLista.length}: ${estudianteSeleccionado.nombre} ${estudianteSeleccionado.apellido}`, 'info');
}
function cargarEstudiantePorDefecto() {
    if (estudiantesLista.length === 0) return;
    if (estudianteSeleccionado && estudianteSeleccionado.uid) {
        const idx = estudiantesLista.findIndex(e => e.uid === estudianteSeleccionado.uid);
        if (idx >= 0) {
            indiceActual = idx;
            const sel = document.getElementById('selectorEstudiante');
            if (sel) sel.value = idx;
            return;
        }
    }
    const est = estudiantesLista[0];
    if (!est) return;
    indiceActual = 0;
    estudianteSeleccionado = {
        id: est.id || est.idEstudiante || est.cedula || 'SIN ID',
        nombre: est.nombre || 'Sin nombre',
        apellido: est.apellido || 'Sin apellido',
        orden: parseInt(est.orden, 10) || 1,
        uid: est.uid || '',
        index: 0
    };
    const sel = document.getElementById('selectorEstudiante');
    if (sel) sel.value = 0;
    cargarEstudianteEnBoletin();
    actualizarIndicadorPosicion();
    actualizarBotonesFlecha();
}

// ====================================================================
// CARGAR ESTUDIANTE
// ====================================================================
function cargarEstudianteEnBoletin() {
    if (!estudianteSeleccionado) { mostrarMensaje('⚠️ Por favor, seleccione un estudiante primero.', 'warning'); return; }

    const cId = document.getElementById('campoIdEstudiante');
    const cN = document.getElementById('campoNombres');
    const cA = document.getElementById('campoApellidos');
    const cO = document.getElementById('campoNumeroOrden');

    if (cId) cId.value = String(estudianteSeleccionado.id || '').toUpperCase();
    if (cN) cN.value = String(estudianteSeleccionado.nombre || '').toUpperCase();
    if (cA) cA.value = String(estudianteSeleccionado.apellido || '').toUpperCase();
    if (cO) { cO.value = estudianteSeleccionado.orden; cO.readOnly = true; }

    const uid = estudianteSeleccionado.uid;
    const orden = parseInt(estudianteSeleccionado.orden, 10);

    if (!uid) {
        console.warn('⚠️ Estudiante sin UID.');
        limpiarCasillasCalificacion(); limpiarAsistencia();
        mostrarSituacionVacia(); limpiarTodasLasLineas(); limpiarObservacionesPorPeriodo();
        return;
    }

    cargarCalificacionesDesdeRegistro(uid, orden);
    cargarAsistenciaDesdeRegistro(uid, orden);
    calcularYMostrarSituacion(uid, orden);
    asignarYMostrarObservacion(uid, orden);

    requestAnimationFrame(() => {
        procesarObservacionesEstudianteIndividual(uid, orden);
        cargarObservacionesPorPeriodoUI(uid);
    });
}

function limpiarAsistencia() { document.querySelectorAll('.input-asistencia').forEach(i => i.value = ''); }
function limpiarObservacionesPorPeriodo() { document.querySelectorAll('.input-observacion').forEach(i => i.value = ''); }
function limpiarCasillasCalificacion() { document.querySelectorAll('.input-calificacion').forEach(i => i.value = ''); }

// ====================================================================
// CARGAR CALIFICACIONES
// ====================================================================
function cargarCalificacionesDesdeRegistro(uid, numeroOrden) {
    try {
        limpiarCasillasCalificacion();
        const hasRP = currentGrade >= 3;
        const total = (currentGrade >= 4) ? 8 : 7;
        let nEncontradas = 0;

        for (let m = 1; m <= total; m++) {
            const proms = {};
            for (let c = 1; c <= 3; c++) {
                for (let p = 1; p <= 4; p++) {
                    const pStr = leerNotaBoletin(uid, numeroOrden, m, c, p, false);
                    const pVal = (pStr !== null && pStr !== '') ? parseFloat(pStr) : null;
                    let rpVal = null;
                    if (hasRP) {
                        const rpStr = leerNotaBoletin(uid, numeroOrden, m, c, p, true);
                        rpVal = (rpStr !== null && rpStr !== '') ? parseFloat(rpStr) : null;
                    }
                    if (pVal !== null) nEncontradas++;

                    const pCell = document.getElementById(`bol_m${m}_c${c}_p${p}`);
                    if (pCell) pCell.value = (pVal !== null && !isNaN(pVal)) ? pVal : '';

                    if (hasRP) {
                        const rpCell = document.getElementById(`bol_m${m}_c${c}_rp${p}`);
                        if (rpCell) rpCell.value = (rpVal !== null && !isNaN(rpVal)) ? rpVal : '';
                    }
                }
                proms[c] = calcularCompetenciaSiCompleta(uid, numeroOrden, m, c);
            }
            const a1 = proms[1] !== null ? proms[1] : '';
            const a2 = proms[2] !== null ? proms[2] : '';
            const a3 = proms[3] !== null ? proms[3] : '';

            const c1 = document.getElementById(`bol_m${m}_avgc1`);
            const c2 = document.getElementById(`bol_m${m}_avgc2`);
            const c3 = document.getElementById(`bol_m${m}_avgc3`);
            if (c1) c1.value = a1; if (c2) c2.value = a2; if (c3) c3.value = a3;

            let finalGrade = '';
            if (a1 !== '' && a2 !== '' && a3 !== '') {
                finalGrade = Math.round((parseFloat(a1)+parseFloat(a2)+parseFloat(a3))/3);
                if (finalGrade > 100) finalGrade = 100;
            }
            const fCell = document.getElementById(`bol_m${m}_final`);
            if (fCell) fCell.value = finalGrade;

            const recVal = leerRecFinalBoletin(uid, numeroOrden, m);
            const rCell = document.getElementById(`bol_m${m}_recfinal`);
            if (rCell) rCell.value = (recVal !== null && recVal !== '') ? recVal : '';

            if (currentGrade >= 3) {
                const rEsp = leerRecEspecialBoletin(uid, numeroOrden, m);
                const reCell = document.getElementById(`bol_m${m}_recespecial`);
                if (reCell) reCell.value = (rEsp !== null && rEsp !== '') ? rEsp : '';
            }
        }
        console.log(`✅ ${nEncontradas} notas cargadas para UID ${uid}`);
        setTimeout(configurarListenersCalificaciones, 200);
    } catch (e) { console.error('❌ Error cargando calificaciones:', e); }
}

// ====================================================================
// CARGAR ASISTENCIA
// ====================================================================
function cargarAsistenciaDesdeRegistro(uid, numeroOrden) {
    try {
        limpiarAsistencia();
        const datos = [
            { asistencia:0, ausencia:0, diasReales:0 },
            { asistencia:0, ausencia:0, diasReales:0 },
            { asistencia:0, ausencia:0, diasReales:0 },
            { asistencia:0, ausencia:0, diasReales:0 }
        ];
        const mesAPeriodo = {0:1,1:1,2:1,3:2,4:2,5:2,6:3,7:3,8:4,9:4,10:4};
        const tandaNorm = (currentTanda || 'Matutina').replace(/\s+/g, '_');

        const regs = obtenerRegistrosAsistenciaFirebase();
        regs.forEach(info => {
            if (!info) return;
            if (uid && info.uid !== uid) return;
            if (info.formato !== 'viejo') {
                if (info.grado != null && parseInt(info.grado,10) !== currentGrade) return;
                if (info.seccion && info.seccion !== currentSeccion) return;
                if (info.tanda && info.tanda !== tandaNorm && info.tanda.replace(/\s+/g,'_') !== tandaNorm) return;
            }
            const per = mesAPeriodo[info.mes] || 0;
            if (!per) return;
            const v = String(info.valor || '').toUpperCase();
            if (v === 'P' || v === 'T' || v === 'A' || v === 'E') {
                datos[per-1].diasReales++;
                if (v === 'A') datos[per-1].ausencia++; else datos[per-1].asistencia++;
            }
        });

        let tA = 0, tAu = 0, tD = 0;
        for (let i = 0; i < 4; i++) { tA += datos[i].asistencia; tAu += datos[i].ausencia; tD += datos[i].diasReales; }

        const tbody = document.querySelector('.asistencia-tabla tbody');
        if (tbody) {
            const rows = tbody.querySelectorAll('tr');
            for (let i = 0; i < Math.min(4, rows.length); i++) {
                const ins = rows[i].querySelectorAll('input');
                if (ins.length >= 2) {
                    ins[0].value = datos[i].asistencia || '';
                    ins[1].value = datos[i].ausencia || '';
                }
            }
            if (rows.length > 0) {
                const ins = rows[0].querySelectorAll('input');
                if (ins.length >= 4 && tD > 0) {
                    const pa = Math.round((tA/tD)*100);
                    const pu = Math.round((tAu/tD)*100);
                    ins[2].value = pa > 0 ? pa + '%' : '';
                    ins[3].value = pu > 0 ? pu + '%' : '';
                }
            }
        }
        console.log(`✅ Asistencia cargada para UID ${uid}`);
    } catch (e) { console.error('❌ Error asistencia:', e); }
}

function calcularPorcentajeAsistenciaAnual(uid) {
    try {
        let tA = 0, tD = 0;
        const mesAPeriodo = {0:1,1:1,2:1,3:2,4:2,5:2,6:3,7:3,8:4,9:4,10:4};
        const tandaNorm = (currentTanda || 'Matutina').replace(/\s+/g, '_');

        const regs = obtenerRegistrosAsistenciaFirebase();
        regs.forEach(info => {
            if (!info) return;
            if (uid && info.uid !== uid) return;
            if (info.formato !== 'viejo') {
                if (info.grado != null && parseInt(info.grado,10) !== currentGrade) return;
                if (info.seccion && info.seccion !== currentSeccion) return;
                if (info.tanda && info.tanda !== tandaNorm && info.tanda.replace(/\s+/g,'_') !== tandaNorm) return;
            }
            if (!mesAPeriodo[info.mes]) return;
            const v = String(info.valor || '').toUpperCase();
            if (v === 'P' || v === 'T' || v === 'A' || v === 'E') {
                tD++; if (v !== 'A') tA++;
            }
        });
        if (tD === 0) return 0;
        return Math.round((tA/tD)*100);
    } catch (e) { return 0; }
}

// ====================================================================
// CALIFICACIÓN FINAL DE MATERIA
// ====================================================================
function obtenerCalificacionFinalMateria(uid, numeroOrden, materia) {
    try {
        const c1 = calcularCompetenciaSiCompleta(uid, numeroOrden, materia, 1);
        const c2 = calcularCompetenciaSiCompleta(uid, numeroOrden, materia, 2);
        const c3 = calcularCompetenciaSiCompleta(uid, numeroOrden, materia, 3);

        const r = { final:null, recuperacionFinal:null, recuperacionEspecial:null, aprobada:false, razon:'incompleta', finalOriginal:null };

        if (c1 === null || c2 === null || c3 === null) {
            const rf = leerRecFinalBoletin(uid, numeroOrden, materia);
            const re = leerRecEspecialBoletin(uid, numeroOrden, materia);
            if (rf !== null && rf !== '') { const n = parseFloat(rf); if (!isNaN(n)) r.recuperacionFinal = n > 100 ? 100 : n; }
            if (re !== null && re !== '') { const n = parseFloat(re); if (!isNaN(n)) r.recuperacionEspecial = n > 100 ? 100 : n; }
            return r;
        }

        let f = Math.round((c1+c2+c3)/3);
        if (f > 100) f = 100;
        r.final = f; r.finalOriginal = f;

        const rf = leerRecFinalBoletin(uid, numeroOrden, materia);
        if (rf !== null && rf !== '') { const n = parseFloat(rf); if (!isNaN(n)) r.recuperacionFinal = n > 100 ? 100 : n; }
        const re = leerRecEspecialBoletin(uid, numeroOrden, materia);
        if (re !== null && re !== '') { const n = parseFloat(re); if (!isNaN(n)) r.recuperacionEspecial = n > 100 ? 100 : n; }

        if (f >= NOTA_MINIMA_APROBATORIA) { r.aprobada = true; r.razon = 'final'; return r; }
        if (r.recuperacionFinal !== null && r.recuperacionFinal >= NOTA_MINIMA_APROBATORIA) { r.aprobada = true; r.razon = 'rec_final'; return r; }
        if (r.recuperacionEspecial !== null && r.recuperacionEspecial >= NOTA_MINIMA_APROBATORIA) { r.aprobada = true; r.razon = 'rec_especial'; return r; }
        r.razon = 'reprobada';
        return r;
    } catch (e) {
        return { final:null, recuperacionFinal:null, recuperacionEspecial:null, aprobada:false, razon:'incompleta', finalOriginal:null };
    }
}

function todasLasCalificacionesFinalesCompletas(uid, orden) {
    try {
        const total = (currentGrade >= 4) ? 8 : 7;
        for (let m = 1; m <= total; m++) {
            if (obtenerCalificacionFinalMateria(uid, orden, m).final === null) return false;
        }
        return true;
    } catch (e) { return false; }
}

// ====================================================================
// OBSERVACIÓN GENERAL
// ====================================================================
function dividirTextoEnLineas(texto, max) {
    if (!texto) return [];
    const lim = max || 55;
    if (texto.length <= lim) return [texto];
    const lines = []; let rest = texto.trim();
    while (rest.length > 0) {
        if (rest.length <= lim) { lines.push(rest); break; }
        let cut = lim;
        while (cut > 0 && rest[cut] !== ' ') cut--;
        if (cut === 0) { cut = lim; while (cut < rest.length && rest[cut] !== ' ') cut++; if (cut >= rest.length) cut = rest.length; }
        const l = rest.substring(0, cut).trim();
        if (l) lines.push(l);
        rest = rest.substring(cut).trim();
    }
    return lines;
}

function mostrarObservacionEnBoletin(uid) {
    try {
        if (!uid) return;
        const frase = getMemoriaObsGeneral(uid) || '';
        if (!frase) { limpiarTodasLasLineas(); return; }
        const lineas = dividirTextoEnLineas(frase, 55);
        if (currentGrade <= 2) {
            const ins = document.querySelectorAll('.avance-linea input');
            if (ins.length > 0) {
                ins.forEach(i => i.value = '');
                for (let i = 0; i < Math.min(lineas.length, ins.length); i++) ins[i].value = lineas[i];
            }
        } else {
            const ins = document.querySelectorAll('.observaciones-linea input');
            if (ins.length > 0) {
                ins.forEach(i => i.value = '');
                for (let i = 0; i < Math.min(lineas.length, ins.length); i++) ins[i].value = lineas[i];
            }
        }
    } catch (e) { console.error('❌ Error observación:', e); }
}

function limpiarTodasLasLineas() {
    document.querySelectorAll('.avance-linea input').forEach(i => i.value = '');
    document.querySelectorAll('.observaciones-linea input').forEach(i => i.value = '');
}

function asignarYMostrarObservacion(uid, numeroOrden) {
    try {
        if (!uid) return;
        if (!todasLasCalificacionesFinalesCompletas(uid, numeroOrden)) {
            setMemoriaObsGeneral(uid, '');
            limpiarTodasLasLineas();
            return;
        }
        const total = (currentGrade >= 4) ? 8 : 7;
        let suma = 0, cnt = 0;
        for (let m = 1; m <= total; m++) {
            const c = obtenerCalificacionFinalMateria(uid, numeroOrden, m);
            if (c.final !== null) { suma += c.final; cnt++; }
        }
        if (cnt === 0) { setMemoriaObsGeneral(uid, ''); limpiarTodasLasLineas(); return; }

        const prom = Math.round(suma / cnt);
        const sit = getMemoriaSituacion(uid) || '';
        let frase = '';
        if (typeof generadorObservaciones !== 'undefined') {
            frase = generadorObservaciones.obtenerFraseUnica(uid.toString(), prom, sit);
        } else {
            frase = obtenerFraseFallback(prom);
        }
        setMemoriaObsGeneral(uid, frase);
        mostrarObservacionEnBoletin(uid, numeroOrden);
    } catch (e) { console.error('❌ Error asignando observación:', e); }
}

function obtenerFraseFallback(c) {
    const n = parseFloat(c);
    if (n >= 90) return '✅ Excelente desempeño académico. Continúa así.';
    if (n >= 70) return '📚 Buen rendimiento académico. Sigue esforzándote.';
    return '📖 Requiere reforzar los contenidos. ¡Tú puedes lograrlo!';
}

// ====================================================================
// SITUACIÓN
// ====================================================================
function calcularYMostrarSituacion(uid, numeroOrden) {
    try {
        if (!uid) { mostrarSituacionVacia(); return; }

        const total = (currentGrade >= 4) ? 8 : 7;
        let aprob = 0, reprob = 0, sinNota = 0, sinFinal = 0;
        const detalle = [];

        for (let m = 1; m <= total; m++) {
            const c = obtenerCalificacionFinalMateria(uid, numeroOrden, m);
            if (c.final === null) {
                let tieneAlguna = false;
                for (let co = 1; co <= 3 && !tieneAlguna; co++) {
                    for (let p = 1; p <= 4 && !tieneAlguna; p++) {
                        const v = leerNotaBoletin(uid, numeroOrden, m, co, p, false);
                        if (v !== null && v !== '') tieneAlguna = true;
                    }
                }
                if (!tieneAlguna) { sinNota++; detalle.push({materia:m,nota:null,estado:'Sin nota',final:null,recFinal:null,recEspecial:null,razon:'sin_nota'}); }
                else { sinFinal++; detalle.push({materia:m,nota:null,estado:'Incompleta',final:null,recFinal:c.recuperacionFinal,recEspecial:c.recuperacionEspecial,razon:'incompleta'}); }
            } else {
                if (c.aprobada) { aprob++; detalle.push({materia:m,nota:c.final,estado:'Aprobada',final:c.final,recFinal:c.recuperacionFinal,recEspecial:c.recuperacionEspecial,razon:c.razon}); }
                else { reprob++; detalle.push({materia:m,nota:c.final,estado:'Reprobada',final:c.final,recFinal:c.recuperacionFinal,recEspecial:c.recuperacionEspecial,razon:c.razon}); }
            }
        }

        const conNotas = aprob + reprob;
        const pctAsis = calcularPorcentajeAsistenciaAnual(uid);

        if (conNotas === 0 && sinFinal === 0) {
            setMemoriaSituacion(uid, '');
            mostrarSituacionVacia();
            setMemoriaObsGeneral(uid, '');
            limpiarTodasLasLineas();
            return null;
        }

        if (sinNota > 0 || sinFinal > 0) {
            setMemoriaSituacion(uid, '');
            setMemoriaObsGeneral(uid, '');
            limpiarTodasLasLineas();
            mostrarSituacionIncompleta({ aprobadas:aprob, reprobadas:reprob, sinNota, sinCalificacionFinal:sinFinal, total, detalle, asistencia:pctAsis });
            return null;
        }

        let sit = '', msg = '', icon = '', color = '';
        if (pctAsis < ASISTENCIA_MINIMA_PORCENTAJE) {
            sit = 'repitente'; icon = '🔄'; color = '#dc3545';
            msg = `Repitente - Asistencia anual insuficiente (${pctAsis}% < 70%). No cumple con el requisito mínimo de asistencia.`;
        } else if (reprob === 0) {
            sit = 'promovido'; icon = '🎓'; color = '#28a745';
            msg = 'Promovido/a - Aprobó todas las áreas con calificaciones ≥ 65 (incluyendo recuperaciones).';
        } else if (reprob >= 1 && reprob <= 4) {
            sit = 'aplazado'; icon = '📝'; color = '#ffc107';
            msg = `Aplazado/a - Tiene ${reprob} área(s) reprobada(s) incluso después de recuperaciones. Tiene oportunidad de recuperación pedagógica.`;
        } else {
            sit = 'repitente'; icon = '🔄'; color = '#dc3545';
            msg = `Repitente - Tiene ${reprob} área(s) reprobada(s). No cumple con los requisitos mínimos de promoción.`;
        }

        setMemoriaSituacion(uid, sit);

        const result = {
            situacion: sit, mensaje: msg, icono: icon, color,
            aprobadas: aprob, reprobadas: reprob, sinNota: 0, sinCalificacionFinal: 0,
            total, totalConNotas: conNotas, detalle, asistencia: pctAsis
        };

        actualizarRadioSituacion(sit);
        mostrarDetalleSituacion(result);
        actualizarCondicionFinal(sit, currentGrade);
        actualizarObservacionPorSituacion(uid, numeroOrden);
        return result;
    } catch (e) {
        console.error('❌ Error situación:', e);
        mostrarSituacionVacia();
        return null;
    }
}

function actualizarCondicionFinal(sit, grado) {
    const l1 = document.getElementById('condicionFinalLinea1');
    const l2 = document.getElementById('condicionFinalLinea2');
    const l3 = document.getElementById('condicionFinalLinea3');
    if (!l1 || !l2 || !l3) return;
    l1.value = ''; l2.value = ''; l3.value = '';
    if (grado < 3) return;

    l1.style.fontWeight = 'bold'; l2.style.fontWeight = 'bold'; l3.style.fontWeight = 'bold'; l3.style.display = 'block';

    let txt = [];
    if (sit === 'promovido') {
        l1.style.color = l2.style.color = l3.style.color = '#28a745';
        txt = ['PROMOVIDO/A AL GRADO INMEDIATO SUPERIOR.', 'HA ALCANZADO SATISFACTORIAMENTE LAS COMPETENCIAS', 'ESTABLECIDAS PARA EL GRADO CURSADO.'];
    } else if (sit === 'aplazado') {
        l1.style.color = l2.style.color = l3.style.color = '#ffc107';
        txt = ['APLAZADO/A. PENDIENTE DE LA EVALUACIÓN COMPLEMENTARIA.', 'DEBE PRESENTARSE A LA RECUPERACIÓN PEDAGÓGICA PARA', 'SUPERAR LAS ÁREAS PENDIENTES.'];
    } else if (sit === 'repitente') {
        l1.style.color = l2.style.color = l3.style.color = '#dc3545';
        txt = ['REPITENTE. DEBE CURSAR NUEVAMENTE EL GRADO.', 'NO CUMPLE CON LOS REQUISITOS MÍNIMOS DE PROMOCIÓN', 'ESTABLECIDOS POR LA NORMATIVA MINERD.'];
    }
    l1.value = txt[0] || ''; l2.value = txt[1] || ''; l3.value = txt[2] || '';
}

function actualizarRadioSituacion(sit) {
    document.querySelectorAll('input[name="situacion"]').forEach(r => {
        r.checked = false; r.removeAttribute('checked');
        const lb = r.closest('.situacion-radio');
        if (lb) { lb.style.border = 'none'; lb.style.background = '#f8f9fa'; }
    });
    if (!sit) return;
    const map = { promovido:'radioPromovido', aplazado:'radioAplazado', repitente:'radioRepitente' };
    const id = map[sit]; if (!id) return;
    const r = document.getElementById(id);
    if (r) {
        r.checked = true;
        const lb = r.closest('.situacion-radio');
        if (lb) {
            const c = { promovido:'#28a745', aplazado:'#ffc107', repitente:'#dc3545' };
            lb.style.border = `2px solid ${c[sit]}`;
            lb.style.background = `${c[sit]}20`;
        }
        r.dispatchEvent(new Event('change'));
    }
}

function mostrarDetalleSituacion(res) {
    const p = document.getElementById('panelSituacionExterno');
    if (!p) return;
    if (!res || !res.situacion) { p.style.display = 'none'; return; }

    const sit = res.situacion;
    const nom = estudianteSeleccionado ? `${estudianteSeleccionado.nombre} ${estudianteSeleccionado.apellido}` : 'Estudiante';
    const icon = { promovido:'🎓', aplazado:'📝', repitente:'🔄' };
    const etiq = { promovido:'PROMOVIDO/A', aplazado:'APLAZADO/A', repitente:'REPITENTE' };
    const col = { promovido:'#28a745', aplazado:'#ffc107', repitente:'#dc3545' };
    const msg = { promovido:'Cumple con todos los requisitos de promoción según normativa MINERD.', aplazado:'Tiene oportunidad de recuperación pedagógica en las áreas reprobadas.', repitente:'Debe repetir el grado según normativa MINERD.' };

    const nombres = (currentGrade >= 4)
        ? ['Lengua Española','Matemática','Ciencias Sociales','Ciencias de la Naturaleza','Lenguas Extranjeras (Inglés)','Educación Física','Formación Integral Humana y Religiosa','Educación Artística']
        : ['Lengua Española','Matemática','Ciencias Sociales','Ciencias de la Naturaleza','Educación Física','Formación Integral, Humana y Religiosa','Educación Artística'];

    let grid = '';
    (res.detalle || []).forEach((it, idx) => {
        const nombre = nombres[idx] || `Área ${idx+1}`;
        const esAp = it.estado === 'Aprobada';
        const esSin = it.estado === 'Sin nota';
        const esInc = it.estado === 'Incompleta';
        let nd = '—'; if (it.nota !== null && !isNaN(it.nota)) nd = it.nota;
        let cls = 'sin-nota';
        if (esAp) cls = 'aprobada'; else if (!esSin && !esInc) cls = 'reprobada'; else if (esInc) cls = 'reprobada';

        let badge = '';
        if (it.razon === 'rec_final') badge = ' <span style="font-size:10px; color:#e65100; font-weight:bold;">🔄 RF</span>';
        else if (it.razon === 'rec_especial') badge = ' <span style="font-size:10px; color:#1565c0; font-weight:bold;">🌟 RE</span>';
        else if (it.razon === 'final') badge = ' <span style="font-size:10px; color:#28a745; font-weight:bold;">✓</span>';

        let recInfo = '';
        if (it.final !== null && it.final < NOTA_MINIMA_APROBATORIA) {
            if (it.recFinal !== null) recInfo += ` <span style="font-size:10px; color:#e65100;">RF:${it.recFinal}</span>`;
            if (it.recEspecial !== null) recInfo += ` <span style="font-size:10px; color:#1565c0;">RE:${it.recEspecial}</span>`;
        }
        grid += `<div class="materia-item ${cls}"><span class="nombre">${nombre}${badge}${recInfo}</span><span class="nota">${nd}</span></div>`;
    });

    const stats = `<span class="aprobadas">✅ Aprobadas: ${res.aprobadas}</span>
        <span class="reprobadas">❌ Reprobadas: ${res.reprobadas}</span>
        <span class="total">📚 Total: ${res.total}</span>
        <span class="asistencia-stat">📅 Asistencia: ${res.asistencia || 0}%</span>`;

    p.innerHTML = `<div class="panel-header"><div class="titulo">${icon[sit]} Situación Académica <span class="badge-situacion ${sit}">${etiq[sit]}</span></div><div class="estudiante-info">👨‍🎓 ${nom}</div></div>
        <div class="panel-body"><div class="resumen"><div class="estado ${sit}">${res.mensaje}</div><div class="stats">${stats}</div>
        <div style="font-size:11px; color:#666; margin-top:8px; padding:6px 8px; background:#f0f4f8; border-radius:6px; line-height:1.5;"><strong>Leyenda:</strong> ✓ Aprobada por final · 🔄 RF Aprobada por Rec. Final · 🌟 RE Aprobada por Rec. Especial</div></div>
        <div class="detalle-materias"><div style="font-size:12px; font-weight:600; color:#555; margin-bottom:6px;">📋 Detalle por áreas curriculares (calificación final):</div><div class="grid-materias">${grid}</div></div></div>
        <div class="panel-footer">${msg[sit]} ${sit==='aplazado' ? ' 📌 Las áreas reprobadas deben ser recuperadas.' : ''}</div>`;
    p.style.display = 'block';
    p.style.borderColor = col[sit];
}

function mostrarSituacionIncompleta(res) {
    const p = document.getElementById('panelSituacionExterno');
    if (!p) return;
    const nom = estudianteSeleccionado ? `${estudianteSeleccionado.nombre} ${estudianteSeleccionado.apellido}` : 'Estudiante';
    const nombres = (currentGrade >= 4)
        ? ['Lengua Española','Matemática','Ciencias Sociales','Ciencias de la Naturaleza','Lenguas Extranjeras (Inglés)','Educación Física','Formación Integral Humana y Religiosa','Educación Artística']
        : ['Lengua Española','Matemática','Ciencias Sociales','Ciencias de la Naturaleza','Educación Física','Formación Integral, Humana y Religiosa','Educación Artística'];

    let grid = '';
    (res.detalle || []).forEach((it, idx) => {
        const nombre = nombres[idx] || `Área ${idx+1}`;
        const esAp = it.estado === 'Aprobada';
        const esSin = it.estado === 'Sin nota';
        const esInc = it.estado === 'Incompleta';
        let nd = '—'; if (it.nota !== null && !isNaN(it.nota)) nd = it.nota;
        let cls = 'sin-nota';
        if (esAp) cls = 'aprobada'; else if (!esSin && !esInc) cls = 'reprobada'; else if (esInc) cls = 'reprobada';
        grid += `<div class="materia-item ${cls}"><span class="nombre">${nombre}</span><span class="nota">${nd}</span></div>`;
    });

    const partes = [];
    if (res.sinNota > 0) partes.push(`<strong>${res.sinNota}</strong> materia(s) sin calificar`);
    if (res.sinCalificacionFinal > 0) partes.push(`<strong>${res.sinCalificacionFinal}</strong> materia(s) con calificación final incompleta`);
    const mp = `⚠️ Aún no se puede determinar la situación del estudiante porque faltan ${partes.join(' y ')}.`;
    const rh = '📌 Complete las calificaciones de todas las materias (las 3 competencias) para determinar la situación académica.';

    p.innerHTML = `<div class="panel-header"><div class="titulo">⏳ Situación Pendiente <span class="badge-situacion pendiente">PENDIENTE</span></div><div class="estudiante-info">👨‍🎓 ${nom}</div></div>
        <div class="panel-body"><div class="resumen"><div class="estado pendiente">${mp}</div><div class="stats">
        <span class="aprobadas">✅ Aprobadas: ${res.aprobadas}</span>
        <span class="reprobadas">❌ Reprobadas: ${res.reprobadas}</span>
        ${res.sinNota > 0 ? `<span class="sin-nota-stat">⚪ Sin nota: ${res.sinNota}</span>` : ''}
        ${res.sinCalificacionFinal > 0 ? `<span class="sin-nota-stat">⚠️ Incompletas: ${res.sinCalificacionFinal}</span>` : ''}
        <span class="total">📚 Total: ${res.total}</span>
        <span class="asistencia-stat">📅 Asistencia: ${res.asistencia || 0}%</span></div></div>
        <div class="detalle-materias"><div style="font-size:12px; font-weight:600; color:#555; margin-bottom:6px;">📋 Detalle por áreas curriculares (calificación final):</div><div class="grid-materias">${grid}</div></div></div>
        <div class="panel-footer" style="background:#fff3cd; color:#856404;">${rh}</div>`;
    p.style.display = 'block';
    p.style.borderColor = '#ffc107';

    document.querySelectorAll('input[name="situacion"]').forEach(r => {
        r.checked = false; r.removeAttribute('checked');
        const lb = r.closest('.situacion-radio');
        if (lb) { lb.style.border = 'none'; lb.style.background = '#f8f9fa'; }
    });
    ['condicionFinalLinea1','condicionFinalLinea2','condicionFinalLinea3'].forEach(id => {
        const el = document.getElementById(id); if (el) el.value = '';
    });
}

function mostrarSituacionVacia() {
    const p = document.getElementById('panelSituacionExterno');
    if (p) p.style.display = 'none';
    ['condicionFinalLinea1','condicionFinalLinea2','condicionFinalLinea3'].forEach(id => {
        const el = document.getElementById(id); if (el) el.value = '';
    });
    document.querySelectorAll('input[name="situacion"]').forEach(r => {
        r.checked = false; r.removeAttribute('checked');
        const lb = r.closest('.situacion-radio');
        if (lb) { lb.style.border = 'none'; lb.style.background = '#f8f9fa'; }
    });
    limpiarTodasLasLineas();
}

function actualizarObservacionPorSituacion(uid, numeroOrden) {
    try {
        if (!uid) return;
        const sa = getMemoriaSituacion(uid) || '';
        const sp = getMemoriaObsSituacion(uid) || '';
        if (!getMemoriaObsGeneral(uid) || sa !== sp) {
            setMemoriaObsGeneral(uid, '');
            setMemoriaObsSituacion(uid, sa);
            asignarYMostrarObservacion(uid, numeroOrden);
        } else {
            mostrarObservacionEnBoletin(uid, numeroOrden);
        }
    } catch (e) { console.error('❌ Error obs situación:', e); }
}

// ====================================================================
// OBSERVACIONES POR PERÍODO (SOLO MEMORIA)
// ====================================================================
function guardarObservacionesPorPeriodo() {
    // ✅ SOLO CARGA: no persiste en localStorage ni Firestore.
    if (!estudianteSeleccionado || !estudianteSeleccionado.uid) return;
    const uid = estudianteSeleccionado.uid;
    const orden = parseInt(estudianteSeleccionado.orden, 10) || 1;
    const total = (currentGrade >= 4) ? 8 : 7;
    const ps = ['P1','P2','P3','P4'];
    const inputs = document.querySelectorAll('.input-observacion');

    inputs.forEach((inp, idx) => {
        if (idx >= ps.length) return;
        const p = ps[idx];
        const pNum = p.replace('P','');
        const completo = verificarPeriodoCompleto(uid, pNum, total, orden);
        if (completo && inp.value) setMemoriaObsPeriodo(uid, p, inp.value);
        else setMemoriaObsPeriodo(uid, p, '');
    });
}

function cargarObservacionesPorPeriodoUI(uid) {
    try {
        if (!uid) return;
        const ps = ['P1','P2','P3','P4'];
        const inputs = document.querySelectorAll('.input-observacion');
        if (inputs.length === 0) return;
        const total = (currentGrade >= 4) ? 8 : 7;
        const orden = parseInt(estudianteSeleccionado?.orden, 10) || 1;

        inputs.forEach((inp, idx) => {
            if (idx >= ps.length) return;
            const p = ps[idx];
            const pNum = p.replace('P','');
            const completo = verificarPeriodoCompleto(uid, pNum, total, orden);
            if (completo) inp.value = getMemoriaObsPeriodo(uid, p) || '';
            else { setMemoriaObsPeriodo(uid, p, ''); inp.value = ''; }
        });
    } catch (e) { console.error('❌ Error obs UI:', e); }
}

function procesarObservacionesEstudianteIndividual(uid, numeroOrden) {
    try {
        if (!uid || typeof generadorPeriodo === 'undefined') return null;
        const g = obtenerGrupoActual();
        const gn = convertirGradoANumero(g.grado) || currentGrade;
        const sec = g.seccion || currentSeccion;
        const tan = g.tanda || currentTanda;
        const total = (gn >= 4) ? 8 : 7;

        generadorPeriodo.cargarAsignaciones(gn, sec, tan);
        const res = generadorPeriodo.procesarEstudianteIndividualPorUid(uid, gn, sec, tan);
        if (!res) return null;

        const ps = ['P1','P2','P3','P4'];
        const inputs = document.querySelectorAll('.input-observacion');
        inputs.forEach((inp, idx) => {
            if (idx >= ps.length) return;
            const p = ps[idx];
            const pNum = p.replace('P','');
            const completo = verificarPeriodoCompleto(uid, pNum, total, numeroOrden);
            const r = res[p];
            if (completo && r && r.frase) { setMemoriaObsPeriodo(uid, p, r.frase); inp.value = r.frase; }
            else if (completo) inp.value = getMemoriaObsPeriodo(uid, p) || '';
            else { setMemoriaObsPeriodo(uid, p, ''); inp.value = ''; }
        });

        generadorPeriodo.guardarAsignaciones(gn, sec, tan);
        return res;
    } catch (e) { console.error('❌ Error obs período:', e); return null; }
}

function configurarListenersCalificaciones() {
    document.querySelectorAll('.input-calificacion').forEach(inp => {
        if (inp._listenerAdded) return;
        inp._listenerAdded = true;
        inp.addEventListener('change', () => {
            if (!estudianteSeleccionado || !estudianteSeleccionado.uid) return;
            const uid = estudianteSeleccionado.uid;
            const orden = parseInt(estudianteSeleccionado.orden, 10);
            setTimeout(() => {
                verificarYActualizarObservaciones(uid, orden);
                calcularYMostrarSituacion(uid, orden);
            }, 300);
        });
    });
}

function verificarYActualizarObservaciones(uid, numeroOrden) {
    try {
        if (!uid || typeof generadorPeriodo === 'undefined') return;
        const g = obtenerGrupoActual();
        const gn = convertirGradoANumero(g.grado) || currentGrade;
        const total = (gn >= 4) ? 8 : 7;
        const ps = ['P1','P2','P3','P4'];
        const comps = [];

        ps.forEach(p => {
            if (verificarPeriodoCompleto(uid, p.replace('P',''), total, numeroOrden)) comps.push(p);
        });

        if (comps.length > 0) procesarObservacionesEstudianteIndividual(uid, numeroOrden);
        else {
            document.querySelectorAll('.input-observacion').forEach((inp, idx) => {
                if (idx < ps.length) { setMemoriaObsPeriodo(uid, ps[idx], ''); inp.value = ''; }
            });
        }
    } catch (e) { console.error('❌ Error verificando obs:', e); }
}

function inicializarGeneradorObservaciones() {
    if (typeof generadorObservaciones === 'undefined') return;
    const g = obtenerGrupoActual();
    const gn = convertirGradoANumero(g.grado) || currentGrade;
    generadorObservaciones.cargarAsignaciones(gn, g.seccion || currentSeccion, g.tanda || currentTanda);
}

function reiniciarObservaciones() {
    const g = obtenerGrupoActual();
    const gn = convertirGradoANumero(g.grado) || currentGrade;
    const sec = g.seccion || currentSeccion;
    const tan = g.tanda || currentTanda;

    if (typeof generadorObservaciones !== 'undefined') {
        generadorObservaciones.reiniciar();
        generadorObservaciones.guardarAsignaciones(gn, sec, tan);
    }
    if (typeof generadorPeriodo !== 'undefined' && typeof generadorPeriodo.reiniciar === 'function') {
        generadorPeriodo.reiniciar(gn, sec, tan);
    }
    _memoriaObs.obsPeriodo = {};
    _memoriaObs.obsGeneral = {};
    _memoriaObs.obsSituacion = {};
    _memoriaObs.situacion = {};
}

function procesarObservacionesDeEstudiantes() {
    if (!estudiantesLista || estudiantesLista.length === 0) return;
    estudiantesLista.forEach((est, i) => {
        if (!est.uid) return;
        asignarYMostrarObservacion(est.uid, parseInt(est.orden, 10) || (i + 1));
    });
}

function procesarObservacionesPorPeriodoCompleto() {
    if (!estudiantesLista || estudiantesLista.length === 0) return;
    if (typeof generadorPeriodo === 'undefined') return;
    const g = obtenerGrupoActual();
    const gn = convertirGradoANumero(g.grado) || currentGrade;
    const sec = g.seccion || currentSeccion;
    const tan = g.tanda || currentTanda;
    const total = (gn >= 4) ? 8 : 7;

    generadorPeriodo.cargarAsignaciones(gn, sec, tan);
    estudiantesLista.forEach(est => {
        if (!est.uid) return;
        const orden = parseInt(est.orden, 10) || 1;
        const res = generadorPeriodo.procesarEstudianteIndividualPorUid(est.uid, gn, sec, tan);
        if (res) {
            ['P1','P2','P3','P4'].forEach(p => {
                const completo = verificarPeriodoCompleto(est.uid, p.replace('P',''), total, orden);
                if (completo && res[p] && res[p].frase) setMemoriaObsPeriodo(est.uid, p, res[p].frase);
                else setMemoriaObsPeriodo(est.uid, p, '');
            });
        }
    });
    generadorPeriodo.guardarAsignaciones(gn, sec, tan);
    if (estudianteSeleccionado && estudianteSeleccionado.uid) cargarObservacionesPorPeriodoUI(estudianteSeleccionado.uid);
}

function recargarDatosEstudianteSeleccionado() {
    if (!estudianteSeleccionado || !estudianteSeleccionado.uid) return;
    const uid = estudianteSeleccionado.uid;
    const est = estudiantesLista.find(e => e.uid === uid);
    if (!est) {
        estudianteSeleccionado = null; indiceActual = -1;
        actualizarIndicadorPosicion(); actualizarBotonesFlecha();
        return;
    }
    const orden = parseInt(est.orden, 10);

    const cId = document.getElementById('campoIdEstudiante');
    const cN = document.getElementById('campoNombres');
    const cA = document.getElementById('campoApellidos');
    const cO = document.getElementById('campoNumeroOrden');
    if (cId) cId.value = String(est.id || '').toUpperCase();
    if (cN) cN.value = String(est.nombre || '').toUpperCase();
    if (cA) cA.value = String(est.apellido || '').toUpperCase();
    if (cO) cO.value = orden;

    Object.assign(estudianteSeleccionado, {
        orden, id: est.id || est.idEstudiante || est.cedula || 'SIN ID',
        nombre: est.nombre || 'Sin nombre', apellido: est.apellido || 'Sin apellido'
    });

    cargarCalificacionesDesdeRegistro(uid, orden);
    cargarAsistenciaDesdeRegistro(uid, orden);
    calcularYMostrarSituacion(uid, orden);

    setTimeout(() => {
        procesarObservacionesEstudianteIndividual(uid, orden);
        cargarObservacionesPorPeriodoUI(uid);
        mostrarObservacionEnBoletin(uid, orden);
    }, 300);
}

function agregarBotonRecargarDatos() {
    const cont = document.querySelector('.botones-container');
    if (!cont || document.getElementById('btnRecargarDatos')) return;
    const btn = document.createElement('button');
    btn.id = 'btnRecargarDatos';
    btn.className = 'btn btn-info';
    btn.style.background = '#6f42c1';
    btn.innerHTML = '🔄 Recargar Datos';
    btn.title = 'Recarga los datos del estudiante seleccionado desde Firebase';
    btn.addEventListener('click', () => recargarDesdeFirebaseYRefrescar());
    cont.appendChild(btn);
}

// ====================================================================
// PDF
// ====================================================================
function generarPDFTodos() {
    if (estudiantesLista.length === 0) { mostrarMensaje('⚠️ No hay estudiantes registrados.', 'warning'); return; }
    const btn = document.getElementById('btnPDF');
    if (btn) { btn.disabled = true; btn.textContent = '⏳ Generando todos...'; }

    const uidOrig = estudianteSeleccionado ? estudianteSeleccionado.uid : null;
    const cola = estudiantesLista.slice();
    let n = 0;

    const sig = () => {
        if (cola.length === 0) {
            if (btn) { btn.disabled = false; btn.textContent = '📄 PDF Todos'; }
            mostrarMensaje(`✅ ${n} PDFs generados`, 'exito');
            if (uidOrig) {
                const idx = estudiantesLista.findIndex(e => e.uid === uidOrig);
                if (idx >= 0) cargarEstudiantePorIndice(idx, estudiantesLista[idx]);
            }
            return;
        }
        const est = cola.shift();
        const nombre = est.nombre || 'Sin nombre';
        const apellido = est.apellido || 'Sin apellido';
        const id = est.id || est.idEstudiante || est.cedula || 'SIN_ID';
        const uid = est.uid || '';
        const orden = parseInt(est.orden, 10) || (estudiantesLista.indexOf(est) + 1);

        const cId = document.getElementById('campoIdEstudiante');
        const cN = document.getElementById('campoNombres');
        const cA = document.getElementById('campoApellidos');
        const cO = document.getElementById('campoNumeroOrden');
        if (cId) cId.value = String(id).toUpperCase();
        if (cN) cN.value = String(nombre).toUpperCase();
        if (cA) cA.value = String(apellido).toUpperCase();
        if (cO) cO.value = orden;

        if (uid) {
            cargarCalificacionesDesdeRegistro(uid, orden);
            cargarAsistenciaDesdeRegistro(uid, orden);
            calcularYMostrarSituacion(uid, orden);
            asignarYMostrarObservacion(uid, orden);
            setTimeout(() => {
                procesarObservacionesEstudianteIndividual(uid, orden);
                cargarObservacionesPorPeriodoUI(uid);
            }, 200);
        }

        setTimeout(() => {
            exportarPDFSeleccionado(() => {
                n++;
                setTimeout(sig, 500);
            });
        }, 500);
    };
    sig();
}

function exportarPDFSeleccionado(cb) {
    const el = document.getElementById('documentoAExportar');
    if (!el) { if (cb) cb(); return; }

    const nombre = document.getElementById('campoNombres')?.value || 'Sin_nombre';
    const apellido = document.getElementById('campoApellidos')?.value || 'Sin_apellido';
    const id = document.getElementById('campoIdEstudiante')?.value || 'SIN_ID';

    if (typeof html2pdf === 'undefined') {
        mostrarMensaje('⚠️ Librería PDF no cargada.', 'warning');
        window.print();
        if (cb) cb();
        return;
    }

    const op = {
        margin: [0.15, 0.2, 0.15, 0.2],
        filename: `Boletin_${nombre}_${apellido}_${id}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, logging: false, backgroundColor: '#ffffff', letterRendering: true, allowTaint: true },
        jsPDF: { unit: 'in', format: 'letter', orientation: 'landscape', compress: true, putOnlyUsedFonts: true },
        pagebreak: { mode: ['css', 'legacy'], before: '.page2' }
    };
    html2pdf().set(op).from(el).save()
        .then(() => { if (cb) cb(); })
        .catch(err => { console.error('Error PDF:', err); if (cb) cb(); });
}

function exportarPDFSeleccionadoBtn() {
    if (!estudianteSeleccionado) { mostrarMensaje('⚠️ Seleccione un estudiante primero.', 'warning'); return; }
    const cN = document.getElementById('campoNombres');
    if (!cN || !cN.value) { mostrarMensaje('⚠️ Cargue el estudiante primero.', 'warning'); return; }

    const btn = document.getElementById('btnPDFSeleccionado');
    if (btn) { btn.disabled = true; btn.textContent = '⏳ Generando...'; }
    exportarPDFSeleccionado(() => {
        if (btn) { btn.disabled = false; btn.textContent = '📄 PDF Seleccionado'; }
        mostrarMensaje('✅ PDF generado', 'exito');
    });
}

// ====================================================================
// SINCRONIZACIÓN / DATOS DEL CENTRO
// ====================================================================
function sincronizarGradoDesdeRegistro() {
    try {
        const g = obtenerGrupoActual();
        const gn = convertirGradoANumero(g.grado);
        if (!gn || gn < 1 || gn > 6) return;

        if (currentGrade !== gn || currentSeccion !== g.seccion || currentTanda !== g.tanda) {
            currentGrade = gn; currentSeccion = g.seccion; currentTanda = g.tanda;
            actualizarGradoBloqueado();
            actualizarSegunGrado();
            aplicarClaseGrado();
            mostrarMensajeGrado('📚 Grado actualizado: ' + g.grado);

            if (estudianteSeleccionado && estudianteSeleccionado.uid) {
                const orden = parseInt(estudianteSeleccionado.orden, 10);
                cargarCalificacionesDesdeRegistro(estudianteSeleccionado.uid, orden);
                cargarAsistenciaDesdeRegistro(estudianteSeleccionado.uid, orden);
                calcularYMostrarSituacion(estudianteSeleccionado.uid, orden);
            }
        }
        sincronizarDatosDelRegistro();
    } catch (e) { console.error('❌ Error sincronizando grado:', e); }
}

function sincronizarDatosDelRegistro() {
    try {
        const fb = _datosFirebaseLocal || window.__datosFirebase || {};
        const ced = _cedulaDocenteActiva;

        let datosDocente = {};
        if (ced && Array.isArray(fb.contrasenas)) {
            const ct = fb.contrasenas.find(c => c.cedula === ced || c.id === ced);
            if (ct) datosDocente = ct;
        }
        let datosCentro = {};
        if (ced && fb.datosCentro && fb.datosCentro[ced]) datosCentro = fb.datosCentro[ced];

        let datosPortada = {};
        if (fb.portadas && typeof fb.portadas === 'object') {
            for (const k of Object.keys(fb.portadas)) {
                const p = fb.portadas[k];
                if (p && p.cedulaDocente === ced) { datosPortada = p.datos || p; break; }
            }
        }
        if (!datosPortada || Object.keys(datosPortada).length === 0) {
            if (fb.portadasDatos && typeof fb.portadasDatos === 'object') {
                for (const k of Object.keys(fb.portadasDatos)) {
                    const p = fb.portadasDatos[k];
                    if (p && p.datos && k.startsWith((ced || '') + '|')) { datosPortada = p.datos; break; }
                }
            }
        }

        let nombreDocente = datosDocente.nombreDocente || datosDocente.nombre || '';
        if (!nombreDocente && typeof AuthSystem !== 'undefined' && ced) {
            try { const n = AuthSystem.obtenerNombreDocente(ced); if (n) nombreDocente = n; } catch (e) {}
        }

        const g = obtenerGrupoActual();
        const mapa = {
            'campoSeccion': g.seccion || datosPortada.seccion || datosDocente.seccion || '',
            'campoDocente': nombreDocente,
            'campoCentroEducativo': datosCentro.centroEducativo || datosCentro.centro || datosPortada.centro || datosDocente.centroEducativo || '',
            'campoCodigoCentro': datosCentro.codigoCentro || datosCentro.codigo || datosPortada.codigo || datosDocente.codigoCentro || '',
            'campoTanda': g.tanda || datosPortada.tanda || datosDocente.tanda || '',
            'campoDistritoEducativo': datosCentro.distrito || datosCentro.distritoEducativo || datosPortada.distrito || '',
            'campoRegionalEducacion': datosCentro.regional || datosCentro.regionalEducacion || datosPortada.regional || ''
        };

        Object.keys(mapa).forEach(id => {
            const v = mapa[id];
            if (v) { const el = document.getElementById(id); if (el) el.value = String(v).toUpperCase(); }
        });

        sincronizarAnioEscolar(
            datosPortada.anioInicio && datosPortada.anioFin
                ? `${datosPortada.anioInicio}-${datosPortada.anioFin}`
                : (datosCentro.anioEscolar || datosDocente.anioEscolar || '')
        );
    } catch (e) { console.error('❌ Error sincronizando datos:', e); }
}

function sincronizarAnioEscolar(anio) {
    if (!anio) return;
    const p = String(anio).split('-');
    if (p.length !== 2) return;
    const u1 = p[0].trim().slice(-2), u2 = p[1].trim().slice(-2);
    const sec = document.querySelector('.anio-escolar');
    if (!sec) return;
    const ins = sec.querySelectorAll('input');
    if (ins.length >= 1) ins[0].value = u1;
    if (ins.length >= 2) ins[1].value = u2;
}

function aplicarDatosCentroAlBoletin() {
    try {
        const fb = _datosFirebaseLocal || window.__datosFirebase || {};
        const ced = _cedulaDocenteActiva;
        const d = (ced && fb.datosCentro && fb.datosCentro[ced]) || null;
        if (!d) return;
        if (d.provincia) { const c = document.getElementById('campoProvincia'); if (c) c.value = String(d.provincia).toUpperCase(); }
        if (d.municipio) { const c = document.getElementById('campoMunicipio'); if (c) c.value = String(d.municipio).toUpperCase(); }
        if (d.telefono || d.telefonoCentro) { const c = document.getElementById('campoTelefonoCentro'); if (c) c.value = d.telefono || d.telefonoCentro; }
    } catch (e) { console.error('❌ Error datos centro:', e); }
}

function aplicarClaseGrado() {
    document.querySelectorAll('.page, .document-wrapper').forEach(el => {
        el.classList.remove('grado-1','grado-2','grado-3','grado-4','grado-5','grado-6');
    });
    const w = document.querySelector('.document-wrapper');
    if (w) w.classList.add('grado-' + currentGrade);
    document.querySelectorAll('.page').forEach(p => p.classList.add('grado-' + currentGrade));
}

// ====================================================================
// DOM
// ====================================================================
function generarFirmaPeriodos() {
    const c = document.getElementById('firmaPeriodos');
    if (!c) return;
    c.innerHTML = '';
    ['Ago-Sept-Oct','Nov-Dic-Ene','Feb-Mar','Abr-May-Jun'].forEach(per => {
        const d = document.createElement('div');
        d.className = 'periodo-linea';
        d.innerHTML = `<span>${per}</span><div class="linea"><input type="text" placeholder=""></div>`;
        c.appendChild(d);
    });
}

function generarLineasAvance() {
    const c = document.getElementById('avanceLineas');
    if (!c) return;
    c.innerHTML = '';
    for (let i = 0; i < 12; i++) {
        const d = document.createElement('div');
        d.className = 'avance-linea';
        d.innerHTML = '<input type="text" placeholder="">';
        c.appendChild(d);
    }
}

function generarObservacionesLineas() {
    const c = document.getElementById('observacionesLineas');
    if (!c) return;
    c.innerHTML = '';
    for (let i = 0; i < 12; i++) {
        const d = document.createElement('div');
        d.className = 'observaciones-linea';
        d.innerHTML = '<input type="text" placeholder="">';
        c.appendChild(d);
    }
}

function generarCamposInfo() {
    const c = document.getElementById('camposInfo');
    if (!c) return;
    c.innerHTML = '';
    const campos = [
        { tipo:'dos', l1:'Sección:', id1:'campoSeccion', l2:'Número de orden:', id2:'campoNumeroOrden' },
        { tipo:'uno', l:'Nombre(s):', id:'campoNombres' },
        { tipo:'uno', l:'Apellido(s):', id:'campoApellidos' },
        { tipo:'uno', l:'ID estudiante', lExtra:'(Número de identificación SIGERD):', id:'campoIdEstudiante' },
        { tipo:'uno', l:'Docente:', id:'campoDocente' },
        { tipo:'uno', l:'Centro educativo:', id:'campoCentroEducativo' },
        { tipo:'uno', l:'Código del centro:', id:'campoCodigoCentro' },
        { tipo:'uno', l:'Tanda:', id:'campoTanda' },
        { tipo:'uno', l:'Teléfono del centro:', id:'campoTelefonoCentro' },
        { tipo:'uno', l:'Distrito educativo:', id:'campoDistritoEducativo' },
        { tipo:'uno', l:'Regional de educación:', id:'campoRegionalEducacion' },
        { tipo:'uno', l:'Provincia:', id:'campoProvincia' },
        { tipo:'uno', l:'Municipio:', id:'campoMunicipio' }
    ];
    campos.forEach(cp => {
        const row = document.createElement('div');
        if (cp.tipo === 'dos') {
            row.className = 'campo-row dos-campos';
            const g1 = document.createElement('div'); g1.className = 'campo-group';
            g1.innerHTML = `<label>${cp.l1}</label><div class="campo-linea"><input type="text" id="${cp.id1}" placeholder=""></div>`;
            const g2 = document.createElement('div'); g2.className = 'campo-group';
            g2.innerHTML = `<label>${cp.l2}</label><div class="campo-linea"><input type="text" id="${cp.id2}" placeholder="" readonly style="background:#f0f0f0; font-weight:bold;"></div>`;
            row.appendChild(g1); row.appendChild(g2);
        } else {
            row.className = 'campo-row';
            let lh = `<label>${cp.l}</label>`;
            if (cp.lExtra) lh += `<span class="label-extra">${cp.lExtra}</span>`;
            row.innerHTML = `${lh}<div class="campo-linea"><input type="text" id="${cp.id}" placeholder=""></div>`;
        }
        c.appendChild(row);
    });
}

function generarTablaDesempeno() {
    const cont = document.getElementById('tablaDesempenoContainer');
    if (!cont) { console.warn('⚠️ #tablaDesempenoContainer no existe.'); return; }
    if (currentGrade <= 2) generarTabla1ro2do(cont); else generarTabla3ro6to(cont);
    setTimeout(aplicarMayusculasACamposDinamicos, 100);
}

function generarTabla1ro2do(cont) {
    const areas = ['Lengua Española','Matemática','Ciencias Sociales','Ciencias de la Naturaleza','Educación Física','Formación Integral, Humana y Religiosa','Educación Artística'];
    let h = '<table class="tabla-1ro-2do"><thead><tr>';
    h += '<th colspan="2" class="competencia-header">COMPETENCIAS FUNDAMENTALES</th>';
    h += '<th colspan="4" class="competencia-header">Comunicativa</th>';
    h += '<th colspan="4" class="competencia-header">Pensamiento Lógico, Creativo y Crítico; Resolución de Problemas; Científica y Tecnológica</th>';
    h += '<th colspan="4" class="competencia-header">Ética y Ciudadana; Desarrollo Personal y Espiritual; Ambiental y de la Salud</th>';
    h += '<th colspan="3" class="calif-final-header">Calificación final por competencia</th>';
    h += '<th rowspan="2" class="th-vertical">Calificación<br>final del área</th>';
    h += '<th rowspan="2" class="th-vertical-ultima">Calificación<br>recuperación final</th>';
    h += '</tr><tr><th colspan="2" class="periodo-header">PERÍODOS</th>';
    for (let p = 1; p <= 4; p++) h += `<th>P${p}</th>`;
    for (let p = 1; p <= 4; p++) h += `<th>P${p}</th>`;
    for (let p = 1; p <= 4; p++) h += `<th>P${p}</th>`;
    h += '<th>C1</th><th>C2</th><th>C3</th></tr></thead><tbody>';

    areas.forEach((area, i) => {
        const mi = i + 1;
        h += '<tr>';
        if (i === 0) h += `<td class="area-label-cell" rowspan="${areas.length}">ÁREAS CURRICULARES</td>`;
        h += `<td class="area-nombre">${area}</td>`;
        for (let p = 1; p <= 4; p++) h += `<td class="celda-vacia${p===4?' borde-grueso-derecha':''}"><input type="text" class="input-calificacion" id="bol_m${mi}_c1_p${p}" readonly></td>`;
        for (let p = 1; p <= 4; p++) h += `<td class="celda-vacia${p===4?' borde-grueso-derecha':''}"><input type="text" class="input-calificacion" id="bol_m${mi}_c2_p${p}" readonly></td>`;
        for (let p = 1; p <= 4; p++) h += `<td class="celda-vacia${p===4?' borde-grueso-derecha':''}"><input type="text" class="input-calificacion" id="bol_m${mi}_c3_p${p}" readonly></td>`;
        for (let j = 1; j <= 3; j++) h += `<td class="celda-vacia calif-final-data${j<3?' borde-grueso-derecha':''}"><input type="text" class="input-calificacion" id="bol_m${mi}_avgc${j}" readonly></td>`;
        h += `<td class="celda-vacia calif-num-data"><input type="text" class="input-calificacion" id="bol_m${mi}_final" readonly></td>`;
        h += `<td class="celda-vacia calif-cual-data"><input type="text" class="input-calificacion" id="bol_m${mi}_recfinal" readonly></td></tr>`;
    });
    h += '</tbody></table>';
    cont.innerHTML = h;
}

function generarTabla3ro6to(cont) {
    const areas = (currentGrade >= 4)
        ? ['Lengua Española','Matemática','Ciencias Sociales','Ciencias de la Naturaleza','Lenguas Extranjeras (Inglés)','Educación Física','Formación Integral Humana y Religiosa','Educación Artística']
        : ['Lengua Española','Matemática','Ciencias Sociales','Ciencias de la Naturaleza','Educación Física','Formación Integral, Humana y Religiosa','Educación Artística'];

    let h = '<table class="tabla-3ro-6to"><thead><tr>';
    h += '<th colspan="2" class="competencia-header">COMPETENCIAS FUNDAMENTALES</th>';
    h += '<th colspan="8" class="competencia-header">Comunicativa</th>';
    h += '<th colspan="8" class="competencia-header">Pensamiento Lógico, Creativo y Crítico; Resolución de Problemas; Científica y Tecnológica</th>';
    h += '<th colspan="8" class="competencia-header">Ética y Ciudadana; Desarrollo Personal y Espiritual; Ambiental y de la Salud</th>';
    h += '<th colspan="3" class="calif-final-header">Calificación final por competencia</th>';
    h += '<th rowspan="2" class="th-vertical">Calificación<br>final del área</th>';
    h += '<th rowspan="2" class="th-vertical">Calificación<br>recuperación final</th>';
    h += '<th rowspan="2" class="th-vertical-ultima">Calificación<br>recuperación especial</th>';
    h += '</tr><tr><th colspan="2" class="periodo-header">PERÍODOS</th>';
    for (let c = 0; c < 3; c++) for (let p = 1; p <= 4; p++) h += `<th>P${p}</th><th class="rp-cell-header">RP${p}</th>`;
    h += '<th>C1</th><th>C2</th><th>C3</th></tr></thead><tbody>';

    areas.forEach((area, i) => {
        const mi = i + 1;
        h += '<tr>';
        if (i === 0) h += `<td class="area-label-cell" rowspan="${areas.length}">ÁREAS CURRICULARES</td>`;
        h += `<td class="area-nombre">${area}</td>`;
        for (let p = 1; p <= 4; p++) {
            h += `<td class="celda-vacia"><input type="text" class="input-calificacion" id="bol_m${mi}_c1_p${p}" readonly></td>`;
            h += `<td class="celda-vacia${p===4?' borde-grueso-derecha':''}"><input type="text" class="input-calificacion" id="bol_m${mi}_c1_rp${p}" readonly style="background:#fce8e6;"></td>`;
        }
        for (let p = 1; p <= 4; p++) {
            h += `<td class="celda-vacia"><input type="text" class="input-calificacion" id="bol_m${mi}_c2_p${p}" readonly></td>`;
            h += `<td class="celda-vacia${p===4?' borde-grueso-derecha':''}"><input type="text" class="input-calificacion" id="bol_m${mi}_c2_rp${p}" readonly style="background:#fce8e6;"></td>`;
        }
        for (let p = 1; p <= 4; p++) {
            h += `<td class="celda-vacia"><input type="text" class="input-calificacion" id="bol_m${mi}_c3_p${p}" readonly></td>`;
            h += `<td class="celda-vacia${p===4?' borde-grueso-derecha':''}"><input type="text" class="input-calificacion" id="bol_m${mi}_c3_rp${p}" readonly style="background:#fce8e6;"></td>`;
        }
        for (let j = 1; j <= 3; j++) h += `<td class="celda-vacia calif-final-data${j<3?' borde-grueso-derecha':''}"><input type="text" class="input-calificacion" id="bol_m${mi}_avgc${j}" readonly></td>`;
        h += `<td class="celda-vacia calif-num-data"><input type="text" class="input-calificacion" id="bol_m${mi}_final" readonly></td>`;
        h += `<td class="celda-vacia calif-cual-data"><input type="text" class="input-calificacion" id="bol_m${mi}_recfinal" readonly></td>`;
        h += `<td class="celda-vacia calif-cual-data"><input type="text" class="input-calificacion" id="bol_m${mi}_recespecial" readonly></td></tr>`;
    });
    h += '</tbody></table>';
    cont.innerHTML = h;
}

function generarObservaciones() {
    const c = document.getElementById('observacionesContainer');
    if (!c) return;
    const ps = ['P1','P2','P3','P4'];
    let h = '';
    if (currentGrade <= 2) h += '<div class="observaciones-section-1ro-2do"><div class="observaciones-label-1ro-2do">OBSERVACIONES</div><table class="observaciones-tabla-1ro-2do">';
    else h += '<div class="observaciones-section-3ro-6to"><div class="observaciones-label-3ro-6to">OBSERVACIONES</div><table class="observaciones-tabla-3ro-6to">';
    ps.forEach(p => { h += `<tr><td class="obs-label">${p}</td><td><input type="text" class="input-observacion" placeholder="" id="obs_${p}"></td></tr>`; });
    h += '</table></div>';
    c.innerHTML = h;
    setTimeout(aplicarMayusculasACamposDinamicos, 100);
}

function generarAsistencia() {
    const c = document.getElementById('asistenciaContainer');
    if (!c) return;
    const ps = ['P1','P2','P3','P4'];
    let h = '<div class="asistencia-box"><h4>Resumen de asistencia del/la estudiante</h4><table class="asistencia-tabla">';
    h += '<thead><tr><th rowspan="2">Períodos</th><th rowspan="2">Asistencia</th><th rowspan="2">Ausencia</th><th colspan="2">% de Anual</th></tr>';
    h += '<tr><th>Asistencia</th><th>Ausencia</th></tr></thead><tbody>';
    ps.forEach((p, i) => {
        h += `<tr><td class="asistencia-celda-periodo">${p}</td><td><input type="text" class="input-asistencia"></td><td><input type="text" class="input-asistencia"></td>`;
        if (i === 0) h += `<td rowspan="4"><input type="text" class="input-asistencia"></td><td rowspan="4"><input type="text" class="input-asistencia"></td>`;
        h += '</tr>';
    });
    h += '</tbody></table></div>';
    c.innerHTML = h;
    setTimeout(aplicarMayusculasACamposDinamicos, 100);
}

function generarLeyenda() {
    const c = document.getElementById('leyendaContainer');
    if (!c) return;
    const items = [
        {codigo:'P1',texto:'Período 1'},{codigo:'P2',texto:'Período 2'},
        {codigo:'P3',texto:'Período 3'},{codigo:'P4',texto:'Período 4'}
    ];
    if (currentGrade >= 3) {
        items.push({codigo:'RP1',texto:'Recuperación pedagógica 1'},{codigo:'RP2',texto:'Recuperación pedagógica 2'},
                   {codigo:'RP3',texto:'Recuperación pedagógica 3'},{codigo:'RP4',texto:'Recuperación pedagógica 4'});
    }
    items.push({codigo:'C1',texto:'Competencia 1'},{codigo:'C2',texto:'Competencia 2'},{codigo:'C3',texto:'Competencia 3'});

    let h = '<div class="leyenda-box"><h4>Leyenda:</h4><div class="leyenda-items-container">';
    items.forEach(it => { h += `<div class="leyenda-item"><div class="icono">${it.codigo}</div><span>${it.texto}</span></div>`; });
    h += '</div></div>';
    c.innerHTML = h;
}

function generarEscala() {
    const c = document.getElementById('escalaContainer');
    if (!c) return;
    const esc = [
        { rango:'89-100', desc:'Evidencia que el estudiante ha alcanzado un desempeño <strong>destacado</strong> con relación a los aspectos evaluados de las competencias de cada área, durante los períodos y al finalizar el año escolar.' },
        { rango:'77-88', desc:'Evidencia que el estudiante ha logrado, en general, los aprendizajes esperados con relación a los aspectos evaluados de las competencias de cada área, durante los períodos y al finalizar el año escolar.' },
        { rango:'65-76', desc:'Evidencia que el estudiante aún se encuentra en <strong>proceso</strong> con relación a los aspectos evaluados de las competencias de cada área, durante los períodos y al finalizar el año escolar, mostrando un logro muy básico.' },
        { rango:'Menos de 65', desc:'Evidencia que el estudiante ha alcanzado un desempeño <strong>insuficiente</strong> con relación a los aspectos evaluados de las competencias de cada área, durante los períodos y al finalizar el año escolar.' }
    ];
    let h = '<div class="escala-box"><table class="escala-tabla"><thead><tr><th>Escala numérica</th><th>Descripción</th></tr></thead><tbody>';
    esc.forEach(e => { h += `<tr><td class="rango">${e.rango}</td><td>${e.desc}</td></tr>`; });
    h += '</tbody></table></div>';
    c.innerHTML = h;
}

// ====================================================================
// PORTADA MULTI-RUTA
// ====================================================================
function generarPortadaCompleta() {
    const cont = document.getElementById('portadaCompletaContainer');
    if (!cont) return;
    cont.innerHTML = '';

    const bases = ['', './', '/', 'imagenes/', './imagenes/', '/imagenes/'];
    const mapas = {
        1: ['1RO_p1_recorte.png','1ro_p1_recorte.png','1er_p1_recorte.png','1ER_p1_recorte.png','1_grado.png','1RO.png','1.png'],
        2: ['2DO_p1_recorte.png','2do_p1_recorte.png','2do_grado.png','2_grado.png','2DO.png','2.png'],
        3: ['3RO_p1_recorte.png','3ro_p1_recorte.png','3er_p1_recorte.png','3er_grado.png','3_grado.png','3RO.png','3.png'],
        4: ['4TO_p1_recorte.png','4to_p1_recorte.png','4to_grado.png','4_grado.png','4TO.png','4.png'],
        5: ['5TO_p1_recorte.png','5to_p1_recorte.png','5to_grado.png','5_grado.png','5TO.png','5.png'],
        6: ['6TO_p1_recorte.png','6to_p1_recorte.png','6to_grado.png','6_grado.png','6TO.png','6.png']
    };
    const nombres = mapas[currentGrade] || mapas[1];
    const cands = [];
    bases.forEach(b => nombres.forEach(n => cands.push(b + n)));

    const img = document.createElement('img');
    img.alt = 'Portada - ' + currentGrade + 'to Grado';
    img.style.maxWidth = '100%';
    let idx = 0;

    const probar = () => {
        if (idx >= cands.length) {
            img.style.display = 'none';
            if (!cont.querySelector('.portada-error')) {
                const p = document.createElement('p');
                p.className = 'portada-error';
                p.style.cssText = 'color:red; font-size:11px; text-align:center; border:1px solid red; padding:5px; background:#fff0f0;';
                p.textContent = '⚠️ Imagen de portada no encontrada. Probé: ' + cands.slice(0, 6).join(', ') + '...';
                cont.appendChild(p);
            }
            return;
        }
        img.src = cands[idx++];
    };
    img.onload = () => {
        console.log('✅ Portada cargada:', img.src);
        const e = cont.querySelector('.portada-error'); if (e) e.remove();
    };
    img.onerror = probar;

    cont.appendChild(img);
    probar();
}

function actualizarSegunGrado() {
    actualizarSituacionBox();
    actualizarCajasContenido();
    generarTablaDesempeno();
    generarObservaciones();
    generarLeyenda();
    generarPortadaCompleta();
}

function actualizarSituacionBox() {
    const sb = document.getElementById('situacionBox');
    if (sb) sb.style.display = (currentGrade >= 3) ? 'block' : 'none';
}

function actualizarCajasContenido() {
    const av = document.getElementById('avanceBox');
    const ob = document.getElementById('observacionesBox');
    if (!av || !ob) return;
    if (currentGrade <= 2) { av.style.display = 'block'; ob.style.display = 'none'; }
    else { av.style.display = 'none'; ob.style.display = 'block'; }
}

// ====================================================================
// MENSAJES
// ====================================================================
function mostrarMensajeGrado(texto) {
    const prev = document.querySelector('.mensaje-grado-flotante'); if (prev) prev.remove();
    const m = document.createElement('div');
    m.className = 'mensaje-grado-flotante';
    m.textContent = texto;
    m.style.cssText = 'position:fixed;top:20px;left:50%;transform:translateX(-50%) translateY(-100px);background:#d4edda;color:#155724;padding:15px 30px;border-radius:10px;font-weight:bold;font-size:16px;z-index:9999;border:3px solid #28a745;box-shadow:0 4px 20px rgba(0,0,0,0.2);transition:all 0.5s ease;opacity:0;font-family:Arial,sans-serif;';
    document.body.appendChild(m);
    setTimeout(() => { m.style.transform='translateX(-50%) translateY(0)'; m.style.opacity='1'; }, 100);
    setTimeout(() => { m.style.transform='translateX(-50%) translateY(-100px)'; m.style.opacity='0'; setTimeout(() => m.remove(), 500); }, 3000);
}

function mostrarMensaje(texto, tipo) {
    const prev = document.querySelector('.mensaje-grado-flotante'); if (prev) prev.remove();
    const m = document.createElement('div');
    m.className = 'mensaje-grado-flotante';
    m.textContent = texto;
    const c = {
        exito:{bg:'#d4edda',b:'#28a745',t:'#155724'},
        error:{bg:'#f8d7da',b:'#dc3545',t:'#721c24'},
        warning:{bg:'#fff3cd',b:'#ffc107',t:'#856404'},
        info:{bg:'#d1ecf1',b:'#17a2b8',t:'#0c5460'}
    }[tipo] || {bg:'#d1ecf1',b:'#17a2b8',t:'#0c5460'};

    m.style.cssText = `position:fixed;top:20px;left:50%;transform:translateX(-50%) translateY(-100px);background:${c.bg};color:${c.t};padding:15px 30px;border-radius:10px;font-weight:bold;font-size:16px;z-index:9999;border:3px solid ${c.b};box-shadow:0 4px 20px rgba(0,0,0,0.2);transition:all 0.5s ease;opacity:0;font-family:Arial,sans-serif;`;
    document.body.appendChild(m);
    setTimeout(() => { m.style.transform='translateX(-50%) translateY(0)'; m.style.opacity='1'; }, 100);
    setTimeout(() => { m.style.transform='translateX(-50%) translateY(-100px)'; m.style.opacity='0'; setTimeout(() => m.remove(), 500); }, 3000);
}

// ====================================================================
// BOTONES
// ====================================================================
function configurarBotones() {
    const btnImprimir = document.getElementById('btnImprimir');
    const btnLimpiar = document.getElementById('btnLimpiar');
    const btnPDF = document.getElementById('btnPDF');
    const btnPDFSeleccionado = document.getElementById('btnPDFSeleccionado');
    const btnSeleccionar = document.getElementById('btnSeleccionar');
    const selector = document.getElementById('selectorEstudiante');
    const btnAnterior = document.getElementById('btnAnterior');
    const btnSiguiente = document.getElementById('btnSiguiente');
    const btnReiniciarObs = document.getElementById('btnReiniciarObservaciones');

    if (btnImprimir && !btnImprimir._bound) {
        btnImprimir._bound = true;
        btnImprimir.addEventListener('click', () => {
            if (!estudianteSeleccionado) { mostrarMensaje('⚠️ Seleccione un estudiante primero.', 'warning'); return; }
            const cN = document.getElementById('campoNombres');
            if (!cN || !cN.value) { mostrarMensaje('⚠️ Cargue el estudiante primero.', 'warning'); return; }
            window.print();
        });
    }
    if (btnLimpiar && !btnLimpiar._bound) {
        btnLimpiar._bound = true;
        btnLimpiar.addEventListener('click', () => { if (confirm('¿Limpiar el documento? Se recargará la página.')) location.reload(); });
    }
    if (btnPDF && !btnPDF._bound) {
        btnPDF._bound = true;
        btnPDF.addEventListener('click', () => {
            if (estudiantesLista.length === 0) { mostrarMensaje('⚠️ No hay estudiantes registrados.', 'warning'); return; }
            if (confirm(`¿Generar PDF para todos los ${estudiantesLista.length} estudiantes?`)) generarPDFTodos();
        });
    }
    if (btnPDFSeleccionado && !btnPDFSeleccionado._bound) {
        btnPDFSeleccionado._bound = true;
        btnPDFSeleccionado.addEventListener('click', exportarPDFSeleccionadoBtn);
    }
    if (btnSeleccionar && !btnSeleccionar._bound) {
        btnSeleccionar._bound = true;
        btnSeleccionar.addEventListener('click', () => {
            cargarEstudianteEnBoletin();
            actualizarIndicadorPosicion();
            actualizarBotonesFlecha();
        });
    }
    if (selector && !selector._bound) {
        selector._bound = true;
        selector.addEventListener('change', () => {
            if (estudianteSeleccionado) guardarObservacionesPorPeriodo();
            actualizarInfoEstudiante();
            if (estudianteSeleccionado) {
                cargarEstudianteEnBoletin();
                actualizarIndicadorPosicion();
                actualizarBotonesFlecha();
            }
        });
    }
    if (btnAnterior && !btnAnterior._bound) { btnAnterior._bound = true; btnAnterior.addEventListener('click', navegarAnterior); }
    if (btnSiguiente && !btnSiguiente._bound) { btnSiguiente._bound = true; btnSiguiente.addEventListener('click', navegarSiguiente); }
    if (btnReiniciarObs && !btnReiniciarObs._bound) {
        btnReiniciarObs._bound = true;
        btnReiniciarObs.addEventListener('click', () => {
            if (confirm('⚠️ ¿Reiniciar todas las observaciones (generales y por período)?')) {
                reiniciarObservaciones();
                setTimeout(() => {
                    procesarObservacionesDeEstudiantes();
                    procesarObservacionesPorPeriodoCompleto();
                    if (estudianteSeleccionado && estudianteSeleccionado.uid) {
                        const uid = estudianteSeleccionado.uid;
                        const orden = parseInt(estudianteSeleccionado.orden, 10);
                        procesarObservacionesEstudianteIndividual(uid, orden);
                        cargarObservacionesPorPeriodoUI(uid);
                        mostrarObservacionEnBoletin(uid, orden);
                    }
                    mostrarMensaje('✅ Observaciones reiniciadas correctamente.', 'exito');
                }, 300);
            }
        });
    }

    if (!document._boletinKeyBound) {
        document._boletinKeyBound = true;
        document.addEventListener('focusout', e => {
            if (e.target.classList.contains('input-observacion') && estudianteSeleccionado) guardarObservacionesPorPeriodo();
        });
        document.addEventListener('keydown', e => {
            if (e.key === 'Enter' && e.target.classList.contains('input-observacion')) {
                e.preventDefault();
                if (estudianteSeleccionado) {
                    guardarObservacionesPorPeriodo();
                    const ins = document.querySelectorAll('.input-observacion');
                    const i = Array.from(ins).indexOf(e.target);
                    if (i < ins.length - 1) ins[i + 1].focus();
                }
            }
            const tag = e.target.tagName.toLowerCase();
            if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
            if (e.key === 'ArrowLeft') { e.preventDefault(); navegarAnterior(); }
            else if (e.key === 'ArrowRight') { e.preventDefault(); navegarSiguiente(); }
        });
    }
}

// ====================================================================
// RECORRER TODAS LAS COLECCIONES
// ====================================================================
async function cargarTodasLasColeccionesDesdeFirebase() {
    try {
        console.log('🔥 [Boletín] Cargando TODAS las colecciones de Firebase...');
        if (typeof window.cargarDatosInicialesFirebase === 'function') await window.cargarDatosInicialesFirebase();

        const esperar = () => new Promise(res => {
            if (window.__datosFirebase && window.__datosFirebase.listo) { res(true); return; }
            let n = 0;
            const iv = setInterval(() => {
                n++;
                if ((window.__datosFirebase && window.__datosFirebase.listo) || n > 50) { clearInterval(iv); res(true); }
            }, 100);
        });
        await esperar();

        _datosFirebaseLocal = window.__datosFirebase || {};

        if (typeof window.getDocs === 'function' && typeof window.collection === 'function' && window.db) {
            const cols = ['contrasenas','codigos','asignaciones','huellas','portadas','portadas_datos','configuracion_sistema','estudiantes','asistencia','evaluaciones','datosCentro'];
            for (const nombre of cols) {
                const ya = _datosFirebaseLocal[nombre];
                const vacia = !ya || (Array.isArray(ya) && ya.length === 0) || (typeof ya === 'object' && !Array.isArray(ya) && Object.keys(ya).length === 0);
                if (vacia) {
                    try {
                        const snap = await window.getDocs(window.collection(window.db, nombre));
                        const docs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
                        window.__datosFirebase = window.__datosFirebase || {};
                        window.__datosFirebase[nombre] = docs;
                        _datosFirebaseLocal[nombre] = docs;
                        console.log(`📥 "${nombre}" directo: ${docs.length} doc(s)`);
                    } catch (err) { console.warn(`⚠️ No se pudo cargar "${nombre}":`, err.message); }
                }
            }
        }

        construirMapasNotasDesdeFirebase();
        _cedulaDocenteActiva = obtenerCedulaDocenteActiva();
        console.log('👤 Cédula docente activa:', _cedulaDocenteActiva);
        console.log('✅ Colecciones recorridas.');
        return true;
    } catch (e) {
        console.error('❌ Error cargando colecciones:', e);
        _datosFirebaseLocal = window.__datosFirebase || {};
        return false;
    }
}

async function recargarDesdeFirebaseYRefrescar() {
    try {
        mostrarMensaje('🔄 Recargando datos desde Firebase...', 'info');
        await cargarTodasLasColeccionesDesdeFirebase();
        _cedulaDocenteActiva = obtenerCedulaDocenteActiva();
        generarEstructuraDOMBoletin();
        sincronizarGradoDesdeRegistro();
        sincronizarDatosDelRegistro();
        aplicarDatosCentroAlBoletin();
        cargarEstudiantesDesdeListado();
        setTimeout(() => {
            recargarDatosEstudianteSeleccionado();
            mostrarMensaje('✅ Datos recargados desde Firebase', 'exito');
        }, 300);
    } catch (e) {
        console.error('❌ Error recargando:', e);
        mostrarMensaje('❌ Error al recargar datos', 'error');
    }
}

// ====================================================================
// ESTRUCTURA DOM + INIT
// ====================================================================
function generarEstructuraDOMBoletin() {
    generarFirmaPeriodos();
    generarLineasAvance();
    generarObservacionesLineas();
    generarCamposInfo();
    sincronizarDatosDelRegistro();
    generarTablaDesempeno();
    generarObservaciones();
    generarAsistencia();
    generarLeyenda();
    generarEscala();
    generarPortadaCompleta();
    configurarBotones();
    actualizarSegunGrado();
    aplicarClaseGrado();
    agregarBotonRecargarDatos();
    setTimeout(() => {
        aplicarMayusculasATodosLosCampos();
        aplicarMayusculasACamposDinamicos();
    }, 200);
}

// ✅ CORREGIDO: 60 intentos (30s) + mensaje de error al agotarse
let _reintentoInit = null;
function reintentarCargaHastaListo(intento) {
    intento = intento || 0;
    if (intento > 60) {
        console.error('❌ Tiempo de espera agotado para cargar sesión/Firebase');
        mostrarMensaje('❌ No se pudo cargar la sesión del docente. Refresque la página.', 'error');
        return;
    }

    const ced = obtenerCedulaDocenteActiva();
    const fbListo = !!(window.__datosFirebase && window.__datosFirebase.listo);

    if (ced && fbListo) {
        console.log('✅ SESIÓN DETECTADA:', ced);
        _cedulaDocenteActiva = ced;
        _datosFirebaseLocal = window.__datosFirebase || {};

        const grp = detectarGrupoDesdeFirebase();
        if (grp && grp.grado) {
            const gn = convertirGradoANumero(grp.grado);
            if (gn) { currentGrade = gn; currentSeccion = grp.seccion; currentTanda = grp.tanda; }
        }

        construirMapasNotasDesdeFirebase();
        sincronizarGradoDesdeRegistro();
        sincronizarDatosDelRegistro();
        aplicarDatosCentroAlBoletin();

        generarTablaDesempeno();
        actualizarSegunGrado();
        aplicarClaseGrado();

        cargarEstudiantesDesdeListado();
        setTimeout(() => {
            cargarEstudiantePorDefecto();
            setTimeout(() => {
                procesarObservacionesDeEstudiantes();
                procesarObservacionesPorPeriodoCompleto();
                if (estudianteSeleccionado && estudianteSeleccionado.uid) {
                    const uid = estudianteSeleccionado.uid;
                    const orden = parseInt(estudianteSeleccionado.orden, 10);
                    procesarObservacionesEstudianteIndividual(uid, orden);
                    cargarObservacionesPorPeriodoUI(uid);
                }
            }, 400);
        }, 200);
        return;
    }

    if (intento === 0) console.log('⏳ Esperando sesión / datos de Firebase...');
    _reintentoInit = setTimeout(() => reintentarCargaHastaListo(intento + 1), 500);
}

async function init() {
    console.log('🚀 ===== INICIANDO BOLETÍN (SOLO FIREBASE) =====');
    console.log('🔎 Debug: AuthSystem?', typeof AuthSystem, '| __datosFirebase?', !!window.__datosFirebase);

    // 1) DOM primero: tabla, portada, etc.
    generarEstructuraDOMBoletin();

    // 2) Cargar colecciones Firebase
    cargarTodasLasColeccionesDesdeFirebase().then(() => {
        _cedulaDocenteActiva = obtenerCedulaDocenteActiva();
        if (!_cedulaDocenteActiva) {
            console.warn('⚠️ Sesión no detectada aún. Se reintentará.');
            mostrarMensaje('⏳ Esperando sesión del docente...', 'warning');
        }

        const grp = detectarGrupoDesdeFirebase();
        if (grp && grp.grado) {
            const gn = convertirGradoANumero(grp.grado);
            if (gn) { currentGrade = gn; currentSeccion = grp.seccion; currentTanda = grp.tanda; }
        }

        inicializarGeneradorObservaciones();
        cargarGradoGuardado();
        inicializarGradoBloqueado();
        sincronizarGradoDesdeRegistro();
        sincronizarDatosDelRegistro();

        generarTablaDesempeno();
        actualizarSegunGrado();
        aplicarClaseGrado();

        reintentarCargaHastaListo(0);
        setTimeout(aplicarDatosCentroAlBoletin, 800);
    });

    if (intervaloGrado) clearInterval(intervaloGrado);
    intervaloGrado = setInterval(() => {
        if (_procesando) return;
        _procesando = true;
        try {
            _datosFirebaseLocal = window.__datosFirebase || {};
            const c = obtenerCedulaDocenteActiva();
            if (c) _cedulaDocenteActiva = c;
            sincronizarGradoDesdeRegistro();
            cargarEstudiantesDesdeListado();
            eliminarDatosHuerfanosBoletin();
        } finally { _procesando = false; }
    }, 3000);

    window.addEventListener('firebaseDatosListos', () => {
        _datosFirebaseLocal = window.__datosFirebase || {};
        const c = obtenerCedulaDocenteActiva();
        if (c) _cedulaDocenteActiva = c;
        construirMapasNotasDesdeFirebase();
        generarTablaDesempeno();
        actualizarSegunGrado();
        cargarEstudiantesDesdeListado();
        setTimeout(recargarDatosEstudianteSeleccionado, 300);
    });

    window.addEventListener('firebaseDatosActualizados', e => {
        const col = e && e.detail && e.detail.coleccion;
        _datosFirebaseLocal = window.__datosFirebase || {};

        if (col === 'evaluaciones') {
            construirMapasNotasDesdeFirebase();
            if (estudianteSeleccionado && estudianteSeleccionado.uid) {
                const uid = estudianteSeleccionado.uid;
                const orden = parseInt(estudianteSeleccionado.orden, 10);
                cargarCalificacionesDesdeRegistro(uid, orden);
                calcularYMostrarSituacion(uid, orden);
            }
        } else if (col === 'asistencia') {
            if (estudianteSeleccionado && estudianteSeleccionado.uid) {
                const uid = estudianteSeleccionado.uid;
                const orden = parseInt(estudianteSeleccionado.orden, 10);
                cargarAsistenciaDesdeRegistro(uid, orden);
                setTimeout(() => calcularYMostrarSituacion(uid, orden), 200);
            }
        } else if (col === 'estudiantes') {
            cargarEstudiantesDesdeListado();
            setTimeout(recargarDatosEstudianteSeleccionado, 400);
        } else if (col === 'datosCentro' || col === 'portadas' || col === 'contrasenas') {
            sincronizarDatosDelRegistro();
            aplicarDatosCentroAlBoletin();
        } else if (col === 'asignaciones') {
            const grp = detectarGrupoDesdeFirebase();
            if (grp && grp.grado) {
                const gn = convertirGradoANumero(grp.grado);
                if (gn) { currentGrade = gn; currentSeccion = grp.seccion; currentTanda = grp.tanda; }
            }
            sincronizarGradoDesdeRegistro();
            generarTablaDesempeno();
            actualizarSegunGrado();
            cargarEstudiantesDesdeListado();
        }
    });

    window.addEventListener('estudiantesActualizados', () => {
        cargarEstudiantesDesdeListado();
        setTimeout(recargarDatosEstudianteSeleccionado, 400);
    });

    window.addEventListener('asistenciaActualizada', () => {
        if (estudianteSeleccionado && estudianteSeleccionado.uid) {
            const uid = estudianteSeleccionado.uid;
            const orden = parseInt(estudianteSeleccionado.orden, 10);
            cargarAsistenciaDesdeRegistro(uid, orden);
            setTimeout(() => calcularYMostrarSituacion(uid, orden), 200);
        }
    });

    window.addEventListener('evaluacionesActualizadas', () => {
        construirMapasNotasDesdeFirebase();
        if (estudianteSeleccionado && estudianteSeleccionado.uid) {
            const uid = estudianteSeleccionado.uid;
            const orden = parseInt(estudianteSeleccionado.orden, 10);
            cargarCalificacionesDesdeRegistro(uid, orden);
            calcularYMostrarSituacion(uid, orden);
        }
    });

    window.addEventListener('nombreDocenteActualizado', () => sincronizarDatosDelRegistro());
    document.addEventListener('formulariosActualizado', () => {
        cargarEstudiantesDesdeListado();
        setTimeout(recargarDatosEstudianteSeleccionado, 500);
    });

    console.log('✅ ===== BOLETÍN INICIALIZADO =====');
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();

})();