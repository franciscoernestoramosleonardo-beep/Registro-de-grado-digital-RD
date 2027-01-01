// ======================================================
// ARCHIVO ÚNICO DE CONEXIÓN A FIREBASE
// PROYECTO: Registro de Grado Digital RD
// ✅ CONEXIÓN CENTRALIZADA + TODAS LAS FUNCIONES DE SYNC
// ✅ Portada dentro de "contrasenas" como campo "portada"
// ✅ Colección "portadas" ahora guarda datos COMPLETOS con cédula en la clave
// ✅ Validaciones estrictas contra documentos fantasma
// ✅ Colección "estudiantes" guardada por CÉDULA del docente
// ✅ Firebase Storage para fotos 2x2
// ✅ Colección "asistencia" guardada por CÉDULA del docente
// ✅ Colección "evaluaciones" guardada por CÉDULA del docente
// ✅ Colección "datosCentro" cargada, escuchada, guardada y eliminada por CÉDULA
// ======================================================

import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import {
  getFirestore, collection, doc, setDoc, getDoc, getDocs,
  deleteDoc, onSnapshot, addDoc, updateDoc, query, where
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import {
  getAuth, onAuthStateChanged, signInWithEmailAndPassword,
  signOut, createUserWithEmailAndPassword
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import {
  getStorage, ref, uploadBytes, getDownloadURL, deleteObject,
  listAll
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-storage.js";

const firebaseConfig = {
  apiKey: "AIzaSyDSQ0_y8OhvWlBYWSelUaagCcYeeZhXBVg",
  authDomain: "registro-de-grado-digita-63b66.firebaseapp.com",
  projectId: "registro-de-grado-digita-63b66",
  storageBucket: "registro-de-grado-digita-63b66.firebasestorage.app",
  messagingSenderId: "770955552264",
  appId: "1:770955552264:web:fa6f048b33077d222e93bd"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);
const storage = getStorage(app);
const firebaseDisponible = true;

window.__datosFirebase = {
  contrasenas: [],
  codigos: [],
  asignaciones: [],
  huellas: {},
  portadas: {},
  portadasDatos: {},
  config: {},
  estudiantes: {},
  datosPadres: {},
  asistencia: {},
  evaluaciones: {},
  datosCentro: {},
  listo: false
};

window.db = db;
window.auth = auth;
window.storage = storage;
window.firebaseDisponible = firebaseDisponible;
window.collection = collection;
window.doc = doc;
window.setDoc = setDoc;
window.getDoc = getDoc;
window.getDocs = getDocs;
window.deleteDoc = deleteDoc;
window.onSnapshot = onSnapshot;
window.addDoc = addDoc;
window.updateDoc = updateDoc;
window.query = query;
window.where = where;
window.onAuthStateChanged = onAuthStateChanged;
window.signInWithEmailAndPassword = signInWithEmailAndPassword;
window.signOut = signOut;
window.createUserWithEmailAndPassword = createUserWithEmailAndPassword;
window.ref = ref;
window.uploadBytes = uploadBytes;
window.getDownloadURL = getDownloadURL;
window.deleteObject = deleteObject;
window.listAll = listAll;

function _docToObj(d) {
  const data = d.data() || {};
  const obj = { id: d.id, ...data };
  if (!obj.cedula && d.id && /^\d{3}-\d{7}-\d{1}$/.test(d.id)) {
    obj.cedula = d.id;
  }
  return obj;
}

async function cargarDatosInicialesFirebase() {
  try {
    console.log('🔥 [Firebase] Cargando datos iniciales...');
    const [snapContrasenas, snapCodigos, snapAsignaciones, snapHuellas, snapPortadas, snapPortadasDatos, snapConfig, snapEstudiantes, snapAsistencia, snapEvaluaciones, snapDatosCentro] = await Promise.all([
      getDocs(collection(db, 'contrasenas')),
      getDocs(collection(db, 'codigos')),
      getDocs(collection(db, 'asignaciones')),
      getDocs(collection(db, 'huellas')),
      getDocs(collection(db, 'portadas')),
      getDocs(collection(db, 'portadas_datos')),
      getDocs(collection(db, 'configuracion_sistema')),
      getDocs(collection(db, 'estudiantes')),
      getDocs(collection(db, 'asistencia')),
      getDocs(collection(db, 'evaluaciones')),
      getDocs(collection(db, 'datosCentro'))
    ]);

    window.__datosFirebase.contrasenas = snapContrasenas.docs.map(_docToObj);
    window.__datosFirebase.codigos = snapCodigos.docs.map(_docToObj);
    window.__datosFirebase.asignaciones = snapAsignaciones.docs.map(_docToObj);

    const huellasObj = {};
    snapHuellas.docs.forEach(d => {
      const data = d.data();
      huellasObj[d.id] = Array.isArray(data.huellas) ? data.huellas : [];
    });
    window.__datosFirebase.huellas = huellasObj;

    const portadasObj = {};
    snapPortadas.docs.forEach(d => { portadasObj[d.id] = d.data(); });
    window.__datosFirebase.portadas = portadasObj;

    const portadasDatosObj = {};
    snapPortadasDatos.docs.forEach(d => { portadasDatosObj[d.id] = d.data(); });
    window.__datosFirebase.portadasDatos = portadasDatosObj;

    const configObj = {};
    snapConfig.docs.forEach(d => { configObj[d.id] = d.data(); });
    window.__datosFirebase.config = configObj;

    const estudiantesObj = {};
    snapEstudiantes.docs.forEach(d => {
      const data = d.data();
      estudiantesObj[d.id] = {
        cedula: data.cedula || d.id,
        nombreDocente: data.nombreDocente || '',
        grado: data.grado || '',
        seccion: data.seccion || '',
        tanda: data.tanda || '',
        lista: Array.isArray(data.lista) ? data.lista : [],
        totalEstudiantes: data.totalEstudiantes || (Array.isArray(data.lista) ? data.lista.length : 0),
        fechaCreacion: data.fechaCreacion || null,
        fechaActualizacion: data.fechaActualizacion || null
      };
    });
    window.__datosFirebase.estudiantes = estudiantesObj;
    console.log('👨‍🎓 [Firebase] Estudiantes cargados para', Object.keys(estudiantesObj).length, 'docente(s)');

    const asistenciaObj = {};
    snapAsistencia.docs.forEach(d => {
      const data = d.data();
      asistenciaObj[d.id] = {
        cedulaDocente: data.cedulaDocente || d.id,
        nombreDocente: data.nombreDocente || '',
        grado: data.grado || '',
        seccion: data.seccion || '',
        tanda: data.tanda || '',
        anioEscolar: data.anioEscolar || '',
        registros: Array.isArray(data.registros) ? data.registros : [],
        diasNoLaborables: data.diasNoLaborables || {},
        fechaCreacion: data.fechaCreacion || null,
        fechaActualizacion: data.fechaActualizacion || null
      };
    });
    window.__datosFirebase.asistencia = asistenciaObj;
    console.log('📊 [Firebase] Asistencia cargada para', Object.keys(asistenciaObj).length, 'docente(s)');

    const evaluacionesObj = {};
    snapEvaluaciones.docs.forEach(d => {
      const data = d.data();
      evaluacionesObj[d.id] = {
        cedulaDocente: data.cedulaDocente || d.id,
        nombreDocente: data.nombreDocente || '',
        grado: data.grado || '',
        seccion: data.seccion || '',
        tanda: data.tanda || '',
        anioEscolar: data.anioEscolar || '',
        registros: Array.isArray(data.registros) ? data.registros : [],
        recuperaciones: Array.isArray(data.recuperaciones) ? data.recuperaciones : [],
        fechaCreacion: data.fechaCreacion || null,
        fechaActualizacion: data.fechaActualizacion || null
      };
    });
    window.__datosFirebase.evaluaciones = evaluacionesObj;
    console.log('📝 [Firebase] Evaluaciones cargadas para', Object.keys(evaluacionesObj).length, 'docente(s)');

    const datosCentroObj = {};
    snapDatosCentro.docs.forEach(d => { datosCentroObj[d.id] = d.data(); });
    window.__datosFirebase.datosCentro = datosCentroObj;
    console.log('🏫 [Firebase] Datos de centro cargados para', Object.keys(datosCentroObj).length, 'docente(s)');

    window.__datosFirebase.listo = true;
    console.log('✅ [Firebase] Datos iniciales cargados');
    window.dispatchEvent(new CustomEvent('firebaseDatosListos'));
    return true;
  } catch (error) {
    console.error('❌ [Firebase] Error cargando datos iniciales:', error);
    window.__datosFirebase.listo = true;
    window.dispatchEvent(new CustomEvent('firebaseDatosListos'));
    return false;
  }
}

function escucharCambiosFirebase() {
  try {
    console.log('👂 [Firebase] Iniciando listeners en tiempo real...');

    onSnapshot(collection(db, 'contrasenas'), (snap) => {
      window.__datosFirebase.contrasenas = snap.docs.map(_docToObj);
      window.dispatchEvent(new CustomEvent('firebaseDatosActualizados', { detail: { coleccion: 'contrasenas' } }));
    });

    onSnapshot(collection(db, 'codigos'), (snap) => {
      window.__datosFirebase.codigos = snap.docs.map(_docToObj);
      window.dispatchEvent(new CustomEvent('firebaseDatosActualizados', { detail: { coleccion: 'codigos' } }));
    });

    onSnapshot(collection(db, 'asignaciones'), (snap) => {
      window.__datosFirebase.asignaciones = snap.docs.map(_docToObj);
      window.dispatchEvent(new CustomEvent('firebaseDatosActualizados', { detail: { coleccion: 'asignaciones' } }));
    });

    onSnapshot(collection(db, 'huellas'), (snap) => {
      const huellasObj = {};
      snap.docs.forEach(d => {
        const data = d.data();
        huellasObj[d.id] = Array.isArray(data.huellas) ? data.huellas : [];
      });
      window.__datosFirebase.huellas = huellasObj;
      window.dispatchEvent(new CustomEvent('firebaseDatosActualizados', { detail: { coleccion: 'huellas' } }));
    });

    onSnapshot(collection(db, 'portadas'), (snap) => {
      const portadasObj = {};
      snap.docs.forEach(d => { portadasObj[d.id] = d.data(); });
      window.__datosFirebase.portadas = portadasObj;
      window.dispatchEvent(new CustomEvent('firebaseDatosActualizados', { detail: { coleccion: 'portadas' } }));
    });

    onSnapshot(collection(db, 'portadas_datos'), (snap) => {
      const portadasDatosObj = {};
      snap.docs.forEach(d => { portadasDatosObj[d.id] = d.data(); });
      window.__datosFirebase.portadasDatos = portadasDatosObj;
      window.dispatchEvent(new CustomEvent('firebaseDatosActualizados', { detail: { coleccion: 'portadas_datos' } }));
    });

    onSnapshot(collection(db, 'configuracion_sistema'), (snap) => {
      const configObj = {};
      snap.docs.forEach(d => { configObj[d.id] = d.data(); });
      window.__datosFirebase.config = configObj;
      window.dispatchEvent(new CustomEvent('firebaseDatosActualizados', { detail: { coleccion: 'configuracion_sistema' } }));
    });

    onSnapshot(collection(db, 'estudiantes'), (snap) => {
      const estudiantesObj = {};
      snap.docs.forEach(d => {
        const data = d.data();
        estudiantesObj[d.id] = {
          cedula: data.cedula || d.id,
          nombreDocente: data.nombreDocente || '',
          grado: data.grado || '',
          seccion: data.seccion || '',
          tanda: data.tanda || '',
          lista: Array.isArray(data.lista) ? data.lista : [],
          totalEstudiantes: data.totalEstudiantes || (Array.isArray(data.lista) ? data.lista.length : 0),
          fechaCreacion: data.fechaCreacion || null,
          fechaActualizacion: data.fechaActualizacion || null
        };
      });
      window.__datosFirebase.estudiantes = estudiantesObj;
      window.dispatchEvent(new CustomEvent('firebaseDatosActualizados', { detail: { coleccion: 'estudiantes' } }));
      window.dispatchEvent(new CustomEvent('estudiantesActualizados', { detail: { timestamp: Date.now() } }));
    });

    onSnapshot(collection(db, 'asistencia'), (snap) => {
      const asistenciaObj = {};
      snap.docs.forEach(d => {
        const data = d.data();
        asistenciaObj[d.id] = {
          cedulaDocente: data.cedulaDocente || d.id,
          nombreDocente: data.nombreDocente || '',
          grado: data.grado || '',
          seccion: data.seccion || '',
          tanda: data.tanda || '',
          anioEscolar: data.anioEscolar || '',
          registros: Array.isArray(data.registros) ? data.registros : [],
          diasNoLaborables: data.diasNoLaborables || {},
          fechaCreacion: data.fechaCreacion || null,
          fechaActualizacion: data.fechaActualizacion || null
        };
      });
      window.__datosFirebase.asistencia = asistenciaObj;
      window.dispatchEvent(new CustomEvent('firebaseDatosActualizados', { detail: { coleccion: 'asistencia' } }));
      window.dispatchEvent(new CustomEvent('asistenciaActualizada', { detail: { timestamp: Date.now() } }));
      console.log('📊 [Firebase] Asistencia actualizada en tiempo real');
    });

    onSnapshot(collection(db, 'evaluaciones'), (snap) => {
      const evaluacionesObj = {};
      snap.docs.forEach(d => {
        const data = d.data();
        evaluacionesObj[d.id] = {
          cedulaDocente: data.cedulaDocente || d.id,
          nombreDocente: data.nombreDocente || '',
          grado: data.grado || '',
          seccion: data.seccion || '',
          tanda: data.tanda || '',
          anioEscolar: data.anioEscolar || '',
          registros: Array.isArray(data.registros) ? data.registros : [],
          recuperaciones: Array.isArray(data.recuperaciones) ? data.recuperaciones : [],
          fechaCreacion: data.fechaCreacion || null,
          fechaActualizacion: data.fechaActualizacion || null
        };
      });
      window.__datosFirebase.evaluaciones = evaluacionesObj;
      window.dispatchEvent(new CustomEvent('firebaseDatosActualizados', { detail: { coleccion: 'evaluaciones' } }));
      window.dispatchEvent(new CustomEvent('evaluacionesActualizadas', { detail: { timestamp: Date.now() } }));
      console.log('📝 [Firebase] Evaluaciones actualizadas en tiempo real');
    });

    onSnapshot(collection(db, 'datosCentro'), (snap) => {
      const datosCentroObj = {};
      snap.docs.forEach(d => { datosCentroObj[d.id] = d.data(); });
      window.__datosFirebase.datosCentro = datosCentroObj;
      window.dispatchEvent(new CustomEvent('firebaseDatosActualizados', { detail: { coleccion: 'datosCentro' } }));
      console.log('🏫 [Firebase] Datos de centro actualizados en tiempo real');
    });

    console.log('✅ [Firebase] Listeners activos (incluye estudiantes + asistencia + evaluaciones + datosCentro)');
  } catch (error) {
    console.error('❌ [Firebase] Error iniciando listeners:', error);
  }
}

// ======================================================
// 💾 FUNCIONES DE GUARDADO CON VALIDACIÓN ESTRICTA
// ======================================================
async function guardarCodigoFirebase(cedula, payload) {
  try {
    if (!cedula || cedula === 'undefined' || cedula === 'null' || String(cedula).trim() === '') {
      console.error('🚫 [BLOQUEO] Cédula inválida:', cedula);
      return { exito: false, mensaje: 'Cédula inválida' };
    }
    const refDoc = doc(db, 'codigos', cedula);
    await setDoc(refDoc, { ...payload, cedula: cedula }, { merge: true });
    console.log('✅ [Firebase] Código guardado:', cedula);
    if (window.__datosFirebase) {
      const codigoObj = { id: cedula, cedula: cedula, ...payload };
      const codigos = window.__datosFirebase.codigos || [];
      const indice = codigos.findIndex(c => c.cedula === cedula);
      if (indice >= 0) codigos[indice] = { ...codigos[indice], ...codigoObj };
      else codigos.push(codigoObj);
      window.__datosFirebase.codigos = codigos;
    }
    return { exito: true };
  } catch (error) {
    console.error('❌ [Firebase] Error guardando código:', error);
    throw error;
  }
}

async function guardarContrasenaFirebase(cedula, payload) {
  try {
    if (!cedula || cedula === 'undefined' || cedula === 'null' || String(cedula).trim() === '') {
      console.error('🚫 [BLOQUEO] Cédula inválida:', cedula);
      return { exito: false, mensaje: 'Cédula inválida' };
    }
    const refDoc = doc(db, 'contrasenas', cedula);
    await setDoc(refDoc, { ...payload, cedula: cedula }, { merge: true });
    console.log('✅ [Firebase] Contraseña guardada:', cedula);
    return { exito: true };
  } catch (error) {
    console.error('❌ [Firebase] Error guardando contraseña:', error);
    throw error;
  }
}

async function guardarAsignacionesFirebase(cedula, asignaciones) {
  try {
    if (!cedula || cedula === 'undefined' || cedula === 'null' || String(cedula).trim() === '') {
      console.error('🚫 [BLOQUEO] Cédula inválida:', cedula);
      return { exito: false, mensaje: 'Cédula inválida' };
    }
    const refDoc = doc(db, 'asignaciones', cedula);
    await setDoc(refDoc, {
      cedula: cedula,
      asignaciones: asignaciones || [],
      fechaActualizacion: new Date().toISOString()
    }, { merge: true });
    console.log('✅ [Firebase] Asignaciones guardadas:', cedula);
    return { exito: true };
  } catch (error) {
    console.error('❌ [Firebase] Error guardando asignaciones:', error);
    throw error;
  }
}

async function eliminarContrasenaFirebase(cedula) {
  try {
    if (!cedula || cedula === 'undefined' || cedula === 'null' || String(cedula).trim() === '') {
      return { exito: false, mensaje: 'Cédula inválida' };
    }
    await deleteDoc(doc(db, 'contrasenas', cedula));
    console.log('✅ [Firebase] Contraseña eliminada:', cedula);
    return { exito: true };
  } catch (error) {
    console.error('❌ [Firebase] Error eliminando contraseña:', error);
    throw error;
  }
}

async function eliminarDocenteCompleto(cedula) {
  try {
    const cedulaLimpia = (cedula || '').trim();
    if (!cedulaLimpia || cedulaLimpia === 'undefined' || cedulaLimpia === 'null') {
      console.error('🚫 [BLOQUEO] Cédula inválida:', cedula);
      return { exito: false, mensaje: 'Cédula inválida' };
    }

    console.log('🔥 [Firebase] Eliminando docente COMPLETO:', cedulaLimpia);
    const resultados = {
      contrasenas: false,
      codigos: false,
      asignaciones: false,
      huellas: false,
      portadas: 0,
      portadasDatos: 0,
      estudiantes: false,
      cantidadEstudiantes: 0,
      fotosStorage: 0,
      asistencia: false,
      evaluaciones: false,
      datosCentro: false,
      errores: []
    };

    let asignacionesDelDocente = [];
    try {
      const asigRef = doc(db, 'asignaciones', cedulaLimpia);
      const asigSnap = await getDoc(asigRef);
      if (asigSnap.exists()) {
        const data = asigSnap.data();
        asignacionesDelDocente = Array.isArray(data.asignaciones) ? data.asignaciones : [];
        console.log(`📋 Docente tiene ${asignacionesDelDocente.length} asignaciones para limpiar portadas`);
      }
    } catch (e) {
      console.warn('⚠️ No se pudieron leer asignaciones del docente:', e);
    }

    for (const asig of asignacionesDelDocente) {
      const grado = (asig.grado || '').trim();
      const seccion = (asig.seccion || '').trim();
      const tanda = (asig.tanda || '').trim();
      if (grado) {
        const clave = `${cedulaLimpia}|${grado}|${seccion}|${tanda}`;
        try {
          await deleteDoc(doc(db, 'portadas', clave));
          resultados.portadas++;
          console.log(`✅ Portada eliminada: ${clave}`);
        } catch (e) {
          console.warn(`⚠️ No se pudo eliminar portada: ${clave}`, e);
        }
        try {
          await deleteDoc(doc(db, 'portadas_datos', clave));
          resultados.portadasDatos++;
          console.log(`✅ Datos de portada eliminados: ${clave}`);
        } catch (e) {
          console.warn(`⚠️ No se pudieron eliminar datos de portada: ${clave}`, e);
        }
      }
    }

    try {
      if (typeof eliminarFotosDocenteDeStorage === 'function') {
        const resultadoStorage = await eliminarFotosDocenteDeStorage(cedulaLimpia);
        if (resultadoStorage && resultadoStorage.exito) {
          resultados.fotosStorage = resultadoStorage.cantidad || 0;
          console.log(`✅ 📸 Eliminadas ${resultados.fotosStorage} fotos de Storage para ${cedulaLimpia}`);
        }
      }
    } catch (e) {
      console.warn('⚠️ No se pudieron eliminar fotos de Storage:', e);
    }

    try {
      const asisRef = doc(db, 'asistencia', cedulaLimpia);
      const asisSnap = await getDoc(asisRef);
      if (asisSnap.exists()) {
        await deleteDoc(asisRef);
        resultados.asistencia = true;
        console.log(`✅ 📊 Asistencia eliminada para ${cedulaLimpia}`);
      } else {
        console.log('📭 No había asistencia para esta cédula');
      }
    } catch (e) {
      console.warn('⚠️ No se pudo eliminar asistencia:', e);
      resultados.errores.push('asistencia: ' + e.message);
    }

    try {
      const evalRef = doc(db, 'evaluaciones', cedulaLimpia);
      const evalSnap = await getDoc(evalRef);
      if (evalSnap.exists()) {
        await deleteDoc(evalRef);
        resultados.evaluaciones = true;
        console.log(`✅ 📝 Evaluaciones eliminadas para ${cedulaLimpia}`);
      } else {
        console.log('📭 No había evaluaciones para esta cédula');
      }
    } catch (e) {
      console.warn('⚠️ No se pudo eliminar evaluaciones:', e);
      resultados.errores.push('evaluaciones: ' + e.message);
    }

    try {
      const refDatosCentro = doc(db, 'datosCentro', cedulaLimpia);
      const snapDatosCentro = await getDoc(refDatosCentro);
      if (snapDatosCentro.exists()) {
        await deleteDoc(refDatosCentro);
        resultados.datosCentro = true;
        console.log(`✅ 🏫 Datos del centro eliminados para ${cedulaLimpia}`);
      } else {
        console.log('📭 No había datos del centro para esta cédula');
      }
    } catch (e) {
      console.warn('⚠️ No se pudieron eliminar datos del centro:', e);
      resultados.errores.push('datosCentro: ' + e.message);
    }

    try {
      const estRef = doc(db, 'estudiantes', cedulaLimpia);
      const estSnap = await getDoc(estRef);
      if (estSnap.exists()) {
        const estData = estSnap.data();
        resultados.cantidadEstudiantes = Array.isArray(estData.lista) ? estData.lista.length : 0;
        await deleteDoc(estRef);
        resultados.estudiantes = true;
        console.log(`✅ 🎓 Eliminado documento de estudiantes: ${cedulaLimpia} (${resultados.cantidadEstudiantes} estudiantes)`);
      } else {
        console.log('📭 No había estudiantes para esta cédula');
      }
    } catch (e) {
      console.warn('⚠️ No se pudo eliminar estudiantes:', e);
      resultados.errores.push('estudiantes: ' + e.message);
    }

    try {
      await deleteDoc(doc(db, 'contrasenas', cedulaLimpia));
      resultados.contrasenas = true;
      console.log('✅ Eliminado de contrasenas:', cedulaLimpia);
    } catch (e) { resultados.errores.push('contrasenas: ' + e.message); }

    try {
      await deleteDoc(doc(db, 'codigos', cedulaLimpia));
      resultados.codigos = true;
      console.log('✅ Eliminado de codigos:', cedulaLimpia);
    } catch (e) { resultados.errores.push('codigos: ' + e.message); }

    try {
      await deleteDoc(doc(db, 'asignaciones', cedulaLimpia));
      resultados.asignaciones = true;
      console.log('✅ Eliminado de asignaciones:', cedulaLimpia);
    } catch (e) { resultados.errores.push('asignaciones: ' + e.message); }

    try {
      await deleteDoc(doc(db, 'huellas', cedulaLimpia));
      resultados.huellas = true;
      console.log('✅ Eliminado de huellas:', cedulaLimpia);
    } catch (e) { resultados.errores.push('huellas: ' + e.message); }

    if (window.__datosFirebase) {
      window.__datosFirebase.contrasenas = window.__datosFirebase.contrasenas.filter(c => c.cedula !== cedulaLimpia);
      window.__datosFirebase.codigos = window.__datosFirebase.codigos.filter(c => c.cedula !== cedulaLimpia);
      window.__datosFirebase.asignaciones = window.__datosFirebase.asignaciones.filter(a => a.cedula !== cedulaLimpia);
      delete window.__datosFirebase.huellas[cedulaLimpia];
      delete window.__datosFirebase.estudiantes[cedulaLimpia];
      delete window.__datosFirebase.asistencia[cedulaLimpia];
      delete window.__datosFirebase.evaluaciones[cedulaLimpia];
      delete window.__datosFirebase.datosCentro[cedulaLimpia];
      for (const asig of asignacionesDelDocente) {
        const grado = (asig.grado || '').trim();
        const seccion = (asig.seccion || '').trim();
        const tanda = (asig.tanda || '').trim();
        if (grado) {
          const clave = `${cedulaLimpia}|${grado}|${seccion}|${tanda}`;
          delete window.__datosFirebase.portadas[clave];
          delete window.__datosFirebase.portadasDatos[clave];
        }
      }
    }

    console.log('✅ [Firebase] Docente ELIMINADO COMPLETAMENTE:', cedulaLimpia, resultados);
    return {
      exito: true,
      resultados,
      mensaje: `Docente eliminado: ${resultados.contrasenas ? 'contrasenas ✓' : '✗'}, ${resultados.codigos ? 'codigos ✓' : '✗'}, ${resultados.asignaciones ? 'asignaciones ✓' : '✗'}, ${resultados.huellas ? 'huellas ✓' : '✗'}, ${resultados.estudiantes ? 'estudiantes ✓ (' + resultados.cantidadEstudiantes + ')' : '✗'}, ${resultados.asistencia ? 'asistencia ✓' : '✗'}, ${resultados.evaluaciones ? 'evaluaciones ✓' : '✗'}, ${resultados.datosCentro ? 'datosCentro ✓' : '✗'}, ${resultados.fotosStorage} fotos de Storage, ${resultados.portadas} portadas, ${resultados.portadasDatos} datos de portada`
    };
  } catch (error) {
    console.error('❌ [Firebase] Error eliminando docente completo:', error);
    throw error;
  }
}

async function guardarHuellaFirebase(cedula, huella) {
  try {
    if (!cedula || cedula === 'undefined' || cedula === 'null' || String(cedula).trim() === '') {
      return { exito: false, mensaje: 'Cédula inválida' };
    }
    const refDoc = doc(db, 'huellas', cedula);
    const snap = await getDoc(refDoc);
    let huellas = [];
    if (snap.exists()) {
      const data = snap.data();
      huellas = Array.isArray(data.huellas) ? data.huellas : [];
    }
    if (!huellas.includes(huella)) {
      huellas.push(huella);
      await setDoc(refDoc, { cedula, huellas }, { merge: true });
      console.log('✅ [Firebase] Huella agregada:', cedula, huella);
    }
    return { exito: true };
  } catch (error) {
    console.error('❌ [Firebase] Error guardando huella:', error);
    throw error;
  }
}

// ======================================================
// ✅ PORTADAS
// ======================================================
async function guardarPortadaCompletaFirebase(grado, seccion, tanda, datosPortada = null, cedulaDocente = null) {
  try {
    const clave = `${cedulaDocente || ''}|${(grado || '').trim()}|${(seccion || '').trim()}|${(tanda || '').trim()}`;
    const refDoc = doc(db, 'portadas', clave);
    const payload = {
      completa: true,
      fecha: new Date().toISOString(),
      grado: grado || '',
      seccion: seccion || '',
      tanda: tanda || ''
    };
    if (datosPortada) {
      payload.datos = {
        centro: datosPortada.centro || datosPortada.centroEducativo || '',
        codigo: datosPortada.codigo || datosPortada.codigoCentro || '',
        regional: datosPortada.regional || '',
        distrito: datosPortada.distrito || '',
        anioInicio: datosPortada.anioInicio || '',
        anioFin: datosPortada.anioFin || '',
        grado: datosPortada.grado || grado || '',
        seccion: datosPortada.seccion || seccion || '',
        tanda: datosPortada.tanda || tanda || ''
      };
    }
    if (cedulaDocente) payload.cedulaDocente = cedulaDocente;
    await setDoc(refDoc, payload, { merge: true });
    console.log('✅ [Firebase] Portada guardada con datos completos:', clave);
    return { exito: true };
  } catch (error) {
    console.error('❌ [Firebase] Error marcando portada:', error);
    throw error;
  }
}

async function desmarcarPortadaCompletaFirebase(grado, seccion, tanda, cedulaDocente = null) {
  try {
    const clave = `${cedulaDocente || ''}|${(grado || '').trim()}|${(seccion || '').trim()}|${(tanda || '').trim()}`;
    await deleteDoc(doc(db, 'portadas', clave));
    console.log('✅ [Firebase] Portada desmarcada:', clave);
    return { exito: true };
  } catch (error) {
    console.error('❌ [Firebase] Error desmarcando portada:', error);
    throw error;
  }
}

async function guardarDatosPortadaFirebase(grado, seccion, tanda, datos, cedulaDocente = null) {
  try {
    const clave = `${cedulaDocente || ''}|${(grado || '').trim()}|${(seccion || '').trim()}|${(tanda || '').trim()}`;
    const refDoc = doc(db, 'portadas_datos', clave);
    await setDoc(refDoc, {
      datos: datos || {},
      fechaCompletada: new Date().toISOString(),
      completa: true
    }, { merge: true });
    console.log('✅ [Firebase] Datos de portada guardados:', clave);
    return { exito: true };
  } catch (error) {
    console.error('❌ [Firebase] Error guardando datos de portada:', error);
    throw error;
  }
}

async function guardarConfigSistemaFirebase(docId, payload) {
  try {
    const refDoc = doc(db, 'configuracion_sistema', docId);
    await setDoc(refDoc, payload, { merge: true });
    console.log('✅ [Firebase] Config guardada:', docId);
    return { exito: true };
  } catch (error) {
    console.error('❌ [Firebase] Error guardando config:', error);
    throw error;
  }
}

async function obtenerPasswordAdminFirebase() {
  try {
    const snap = await getDoc(doc(db, 'configuracion_sistema', 'admin_password'));
    if (snap.exists()) return snap.data().hash || null;
    return null;
  } catch (error) {
    console.error('❌ [Firebase] Error obteniendo password admin:', error);
    return null;
  }
}

async function guardarPasswordAdminFirebase(hash) {
  try {
    await setDoc(doc(db, 'configuracion_sistema', 'admin_password'), {
      hash: hash,
      fechaActualizacion: new Date().toISOString()
    }, { merge: true });
    console.log('✅ [Firebase] Password admin guardado');
    return { exito: true };
  } catch (error) {
    console.error('❌ [Firebase] Error guardando password admin:', error);
    throw error;
  }
}

async function cargarContrasenasDesdeFirebase() {
  try {
    const snap = await getDocs(collection(db, 'contrasenas'));
    window.__datosFirebase.contrasenas = snap.docs.map(_docToObj);
    return window.__datosFirebase.contrasenas;
  } catch (error) {
    console.error('❌ [Firebase] Error cargando contraseñas:', error);
    return [];
  }
}

// ======================================================
// ✅ PORTADA DOCENTE (CORREGIDO PARA COLECCIÓN "portadas")
// ======================================================

/**
 * OBTENER portada del docente.
 * Busca en la colección "portadas" por cedulaDocente.
 * Devuelve { id, cedulaDocente, completa, datos: {...} }
 */
async function obtenerPortadaDocenteFirebase(cedula) {
  try {
    if (!cedula || cedula === 'undefined' || cedula === 'null' || String(cedula).trim() === '') return null;
    const cedulaLimpia = String(cedula).trim();

    const q = query(
      collection(db, 'portadas'),
      where('cedulaDocente', '==', cedulaLimpia)
    );
    const snapshot = await getDocs(q);

    if (snapshot.empty) {
      console.log('📭 [Firebase] No hay portada para:', cedulaLimpia);
      return null;
    }

    const docs = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
    const docCompleto = docs.find(d => d.completa === true);
    const docFinal = docCompleto || docs[0];

    console.log('✅ [Firebase] Portada encontrada:', docFinal.id);
    return {
      id: docFinal.id,
      cedulaDocente: docFinal.cedulaDocente || cedulaLimpia,
      completa: docFinal.completa === true,
      datos: docFinal.datos || {}
    };
  } catch (error) {
    console.error('❌ [Firebase] Error obteniendo portada:', error);
    return null;
  }
}

/**
 * GUARDAR portada del docente.
 * Crea/actualiza en "portadas/{cedula}|{grado}|{seccion}|{tanda}"
 * Estructura: { cedulaDocente, completa, datos: {...} }
 */
async function guardarPortadaDocenteFirebase(cedula, datosCompletos) {
  try {
    if (!cedula || cedula === 'undefined' || cedula === 'null' || String(cedula).trim() === '') {
      console.error('🚫 [BLOQUEO] Cédula inválida:', cedula);
      return { exito: false, mensaje: 'Cédula inválida' };
    }
    const cedulaLimpia = String(cedula).trim();
    if (!/^\d{3}-\d{7}-\d{1}$/.test(cedulaLimpia)) {
      console.error('🚫 [BLOQUEO] Formato de cédula inválido:', cedulaLimpia);
      return { exito: false, mensaje: 'Formato de cédula inválido' };
    }

    const d = datosCompletos || {};
    const grado = (d.grado || '').trim();
    const seccion = (d.seccion || '').trim();
    const tanda = (d.tanda || '').trim();

    if (!grado) {
      console.error('🚫 [BLOQUEO] Falta el grado para construir el ID');
      return { exito: false, mensaje: 'Falta el grado' };
    }

    const documentoId = `${cedulaLimpia}|${grado}|${seccion}|${tanda}`;
    const refDoc = doc(db, 'portadas', documentoId);

    const payload = {
      cedulaDocente: cedulaLimpia,
      completa: d.formularioValidado === true || d.completa === true,
      datos: {
        centro: d.centro || d.centroEducativo || '',
        codigo: d.codigo || d.codigoCentro || '',
        grado: grado,
        seccion: seccion,
        tanda: tanda,
        regional: d.regional || '',
        distrito: d.distrito || '',
        anioInicio: d.anioInicio || '',
        anioFin: d.anioFin || '',
        formularioValidado: d.formularioValidado === true,
        timestamp: new Date().toISOString()
      }
    };

    await setDoc(refDoc, payload, { merge: true });
    console.log('✅ [Firebase] Portada guardada:', documentoId);
    return { exito: true, id: documentoId };
  } catch (error) {
    console.error('❌ [Firebase] Error guardando portada:', error);
    return { exito: false, error: error.message };
  }
}

/**
 * ELIMINAR portada del docente.
 * Busca en "portadas" por cedulaDocente y elimina todos los documentos.
 */
async function eliminarPortadaDocenteFirebase(cedula) {
  try {
    if (!cedula || cedula === 'undefined' || cedula === 'null' || String(cedula).trim() === '') return { exito: false };
    const cedulaLimpia = String(cedula).trim();

    const q = query(
      collection(db, 'portadas'),
      where('cedulaDocente', '==', cedulaLimpia)
    );
    const snapshot = await getDocs(q);

    if (snapshot.empty) {
      console.log('📭 [Firebase] No hay portadas para eliminar de:', cedulaLimpia);
      return { exito: true, eliminadas: 0 };
    }

    let eliminadas = 0;
    for (const documento of snapshot.docs) {
      await deleteDoc(doc(db, 'portadas', documento.id));
      eliminadas++;
    }
    console.log(`🧹 [Firebase] ${eliminadas} portada(s) eliminadas de:`, cedulaLimpia);
    return { exito: true, eliminadas };
  } catch (error) {
    console.error('❌ [Firebase] Error eliminando portada:', error);
    return { exito: false, error: error.message };
  }
}

async function togglePortadaDocenteFirebase(cedula, activa) {
  try {
    if (!cedula || cedula === 'undefined' || cedula === 'null' || String(cedula).trim() === '') {
      return { exito: false, mensaje: 'Cédula inválida' };
    }
    const refDoc = doc(db, 'contrasenas', cedula);
    await setDoc(refDoc, {
      cedula: cedula,
      portadaActiva: activa,
      portadaActivaFecha: new Date().toISOString()
    }, { merge: true });
    console.log(`✅ [Firebase] Portada ${activa ? 'ACTIVADA' : 'DESACTIVADA'} para docente:`, cedula);
    return { exito: true, portadaActiva: activa };
  } catch (error) {
    console.error('❌ [Firebase] Error toggleando portada:', error);
    throw error;
  }
}

async function togglePortadaGlobalFirebase(activa) {
  try {
    const contrasenasRef = collection(db, 'contrasenas');
    const snap = await getDocs(contrasenasRef);
    let actualizados = 0;
    let errores = 0;
    for (const docSnap of snap.docs) {
      try {
        const cedula = docSnap.id;
        if (!cedula || cedula === 'undefined' || cedula === 'null' || String(cedula).trim() === '') {
          console.warn('⚠️ [Firebase] Omitiendo documento inválido:', cedula);
          continue;
        }
        await setDoc(docSnap.ref, {
          cedula: cedula,
          portadaActiva: activa,
          portadaActivaFecha: new Date().toISOString()
        }, { merge: true });
        actualizados++;
      } catch (e) {
        console.error('❌ Error actualizando docente:', docSnap.id, e);
        errores++;
      }
    }
    console.log(`✅ [Firebase] Portada ${activa ? 'ACTIVADA' : 'DESACTIVADA'} globalmente. Actualizados: ${actualizados}, Errores: ${errores}`);
    return { exito: true, actualizados, errores, portadaActiva: activa };
  } catch (error) {
    console.error('❌ [Firebase] Error en toggle global:', error);
    throw error;
  }
}

// ======================================================
// 🎓 ESTUDIANTES GUARDADOS POR CÉDULA DEL DOCENTE
// ======================================================
async function cargarEstudiantesFirebase(cedula) {
  try {
    const cedulaLimpia = String(cedula || '').trim();
    if (!cedulaLimpia || cedulaLimpia === 'undefined' || cedulaLimpia === 'null') {
      console.error('🚫 [BLOQUEO] Cédula inválida:', cedula);
      return { lista: [], cedula: '', grado: '', seccion: '', tanda: '' };
    }
    const refDoc = doc(db, 'estudiantes', cedulaLimpia);
    const snap = await getDoc(refDoc);
    if (!snap.exists()) {
      console.log('📭 [Firebase] No hay estudiantes para:', cedulaLimpia);
      return { lista: [], cedula: cedulaLimpia, grado: '', seccion: '', tanda: '' };
    }
    const data = snap.data();
    const resultado = {
      cedula: data.cedula || cedulaLimpia,
      nombreDocente: data.nombreDocente || '',
      grado: data.grado || '',
      seccion: data.seccion || '',
      tanda: data.tanda || '',
      lista: Array.isArray(data.lista) ? data.lista : [],
      fechaCreacion: data.fechaCreacion || null,
      fechaActualizacion: data.fechaActualizacion || null
    };
    console.log(`✅ [Firebase] ${resultado.lista.length} estudiante(s) cargados para ${cedulaLimpia}`);
    return resultado;
  } catch (error) {
    console.error('❌ [Firebase] Error cargando estudiantes:', error);
    return { lista: [], cedula: String(cedula || ''), grado: '', seccion: '', tanda: '' };
  }
}

async function guardarEstudiantesFirebase(cedula, lista, meta = {}) {
  try {
    const cedulaLimpia = String(cedula || '').trim();
    if (!cedulaLimpia || cedulaLimpia === 'undefined' || cedulaLimpia === 'null') {
      console.error('🚫 [BLOQUEO] Cédula inválida:', cedula);
      return { exito: false, mensaje: 'Cédula inválida' };
    }
    if (!Array.isArray(lista)) lista = [];
    const refDoc = doc(db, 'estudiantes', cedulaLimpia);
    const payload = {
      cedula: cedulaLimpia,
      nombreDocente: meta.nombreDocente || '',
      grado: meta.grado || '',
      seccion: meta.seccion || '',
      tanda: meta.tanda || '',
      lista: lista,
      totalEstudiantes: lista.length,
      fechaActualizacion: new Date().toISOString()
    };
    await setDoc(refDoc, payload, { merge: true });
    console.log(`✅ [Firebase] ${lista.length} estudiante(s) guardados para ${cedulaLimpia}`);
    if (window.__datosFirebase) {
      window.__datosFirebase.estudiantes[cedulaLimpia] = { ...payload };
    }
    return { exito: true, cantidad: lista.length };
  } catch (error) {
    console.error('❌ [Firebase] Error guardando estudiantes:', error);
    throw error;
  }
}

async function eliminarEstudiantesFirebase(cedula) {
  try {
    const cedulaLimpia = String(cedula || '').trim();
    if (!cedulaLimpia || cedulaLimpia === 'undefined' || cedulaLimpia === 'null') {
      return { exito: false, mensaje: 'Cédula inválida' };
    }
    await deleteDoc(doc(db, 'estudiantes', cedulaLimpia));
    console.log('✅ [Firebase] Estudiantes eliminados para:', cedulaLimpia);
    if (window.__datosFirebase) {
      delete window.__datosFirebase.estudiantes[cedulaLimpia];
    }
    return { exito: true };
  } catch (error) {
    console.error('❌ [Firebase] Error eliminando estudiantes:', error);
    throw error;
  }
}

// ======================================================
// 📸 FUNCIONES PARA FIREBASE STORAGE (FOTOS 2x2)
// ======================================================
async function subirFotoAFirebaseStorage(uid, cedulaDocente, base64Data) {
  try {
    if (!uid || !cedulaDocente || !base64Data) {
      console.error('🚫 [Storage] Datos incompletos para subir foto');
      return null;
    }
    const response = await fetch(base64Data);
    const blob = await response.blob();
    const ruta = `estudiantes/${cedulaDocente}/fotos/${uid}.jpg`;
    const storageRef = ref(storage, ruta);
    const metadata = {
      contentType: 'image/jpeg',
      customMetadata: {
        cedulaDocente: cedulaDocente,
        uidEstudiante: uid,
        fechaSubida: new Date().toISOString()
      }
    };
    const snapshot = await uploadBytes(storageRef, blob, metadata);
    const url = await getDownloadURL(snapshot.ref);
    console.log('✅ [Storage] Foto subida:', url);
    return url;
  } catch (error) {
    console.error('❌ [Storage] Error subiendo foto:', error);
    return null;
  }
}

async function eliminarFotoDeFirebaseStorage(uid, cedulaDocente) {
  try {
    if (!uid || !cedulaDocente) return false;
    const ruta = `estudiantes/${cedulaDocente}/fotos/${uid}.jpg`;
    const storageRef = ref(storage, ruta);
    await deleteObject(storageRef);
    console.log('✅ [Storage] Foto eliminada:', ruta);
    return true;
  } catch (error) {
    console.warn('⚠️ [Storage] No se pudo eliminar la foto (quizás no existe):', error.message);
    return false;
  }
}

async function eliminarFotosDocenteDeStorage(cedulaDocente) {
  try {
    if (!cedulaDocente) return { exito: false, cantidad: 0 };
    const carpeta = `estudiantes/${cedulaDocente}/fotos/`;
    const carpetaRef = ref(storage, carpeta);
    let eliminados = 0;
    try {
      const res = await listAll(carpetaRef);
      if (res && res.items) {
        for (const itemRef of res.items) {
          try { await deleteObject(itemRef); eliminados++; } catch (e) { console.warn('⚠️ No se pudo eliminar:', itemRef.fullPath); }
        }
      }
    } catch (e) {
      if (e.code !== 'storage/object-not-found') console.warn('⚠️ Error listando fotos:', e.message);
    }
    console.log(`✅ [Storage] Eliminadas ${eliminados} fotos del docente ${cedulaDocente}`);
    return { exito: true, cantidad: eliminados };
  } catch (error) {
    console.error('❌ [Storage] Error eliminando fotos del docente:', error);
    return { exito: false, cantidad: 0 };
  }
}

// ======================================================
// 📊 FUNCIONES PARA ASISTENCIA POR CÉDULA
// ======================================================
async function cargarAsistenciaFirebase(cedula) {
  try {
    const cedulaLimpia = String(cedula || '').trim();
    if (!cedulaLimpia || cedulaLimpia === 'undefined' || cedulaLimpia === 'null') {
      console.error('🚫 [BLOQUEO] Cédula inválida:', cedula);
      return null;
    }
    const refDoc = doc(db, 'asistencia', cedulaLimpia);
    const snap = await getDoc(refDoc);
    if (!snap.exists()) {
      console.log('📭 [Firebase] No hay asistencia para:', cedulaLimpia);
      return null;
    }
    const data = snap.data();
    const resultado = {
      cedulaDocente: data.cedulaDocente || cedulaLimpia,
      nombreDocente: data.nombreDocente || '',
      grado: data.grado || '',
      seccion: data.seccion || '',
      tanda: data.tanda || '',
      anioEscolar: data.anioEscolar || '',
      registros: Array.isArray(data.registros) ? data.registros : [],
      diasNoLaborables: data.diasNoLaborables || {},
      fechaCreacion: data.fechaCreacion || null,
      fechaActualizacion: data.fechaActualizacion || null
    };
    console.log(`✅ [Firebase] Asistencia cargada para ${cedulaLimpia}: ${resultado.registros.length} estudiante(s)`);
    return resultado;
  } catch (error) {
    console.error('❌ [Firebase] Error cargando asistencia:', error);
    return null;
  }
}

async function guardarAsistenciaFirebase(cedula, data) {
  try {
    const cedulaLimpia = String(cedula || '').trim();
    if (!cedulaLimpia || cedulaLimpia === 'undefined' || cedulaLimpia === 'null') {
      console.error('🚫 [BLOQUEO] Cédula inválida:', cedula);
      return { exito: false, mensaje: 'Cédula inválida' };
    }
    const refDoc = doc(db, 'asistencia', cedulaLimpia);
    const payload = {
      cedulaDocente: cedulaLimpia,
      nombreDocente: (data.meta && data.meta.nombreDocente) || '',
      grado: (data.meta && data.meta.grado) || '',
      seccion: (data.meta && data.meta.seccion) || '',
      tanda: (data.meta && data.meta.tanda) || '',
      anioEscolar: (data.meta && data.meta.anioEscolar) || '',
      registros: Array.isArray(data.registros) ? data.registros : [],
      diasNoLaborables: data.diasNoLaborables || {},
      fechaActualizacion: new Date().toISOString()
    };
    await setDoc(refDoc, payload, { merge: true });
    console.log(`✅ [Firebase] Asistencia guardada para ${cedulaLimpia}: ${payload.registros.length} estudiante(s)`);
    if (window.__datosFirebase) window.__datosFirebase.asistencia[cedulaLimpia] = { ...payload };
    return { exito: true, cantidad: payload.registros.length };
  } catch (error) {
    console.error('❌ [Firebase] Error guardando asistencia:', error);
    return { exito: false, mensaje: error.message };
  }
}

async function eliminarAsistenciaFirebase(cedula) {
  try {
    const cedulaLimpia = String(cedula || '').trim();
    if (!cedulaLimpia || cedulaLimpia === 'undefined' || cedulaLimpia === 'null') {
      return { exito: false, mensaje: 'Cédula inválida' };
    }
    await deleteDoc(doc(db, 'asistencia', cedulaLimpia));
    console.log('✅ [Firebase] Asistencia eliminada para:', cedulaLimpia);
    if (window.__datosFirebase) delete window.__datosFirebase.asistencia[cedulaLimpia];
    return { exito: true };
  } catch (error) {
    console.error('❌ [Firebase] Error eliminando asistencia:', error);
    return { exito: false, mensaje: error.message };
  }
}

// ======================================================
// 📝 FUNCIONES PARA EVALUACIONES POR CÉDULA
// ======================================================
async function cargarEvaluacionFirebase(cedula) {
  try {
    const cedulaLimpia = String(cedula || '').trim();
    if (!cedulaLimpia || cedulaLimpia === 'undefined' || cedulaLimpia === 'null') {
      console.error('🚫 [BLOQUEO] Cédula inválida:', cedula);
      return null;
    }
    const refDoc = doc(db, 'evaluaciones', cedulaLimpia);
    const snap = await getDoc(refDoc);
    if (!snap.exists()) {
      console.log('📭 [Firebase] No hay evaluaciones para:', cedulaLimpia);
      return null;
    }
    const data = snap.data();
    const resultado = {
      cedulaDocente: data.cedulaDocente || cedulaLimpia,
      nombreDocente: data.nombreDocente || '',
      grado: data.grado || '',
      seccion: data.seccion || '',
      tanda: data.tanda || '',
      anioEscolar: data.anioEscolar || '',
      registros: Array.isArray(data.registros) ? data.registros : [],
      recuperaciones: Array.isArray(data.recuperaciones) ? data.recuperaciones : [],
      fechaCreacion: data.fechaCreacion || null,
      fechaActualizacion: data.fechaActualizacion || null
    };
    console.log(`✅ [Firebase] Evaluaciones cargadas para ${cedulaLimpia}: ${resultado.registros.length} registro(s)`);
    return resultado;
  } catch (error) {
    console.error('❌ [Firebase] Error cargando evaluaciones:', error);
    return null;
  }
}

async function guardarEvaluacionFirebase(cedula, data) {
  try {
    const cedulaLimpia = String(cedula || '').trim();
    if (!cedulaLimpia || cedulaLimpia === 'undefined' || cedulaLimpia === 'null') {
      console.error('🚫 [BLOQUEO] Cédula inválida:', cedula);
      return { exito: false, mensaje: 'Cédula inválida' };
    }
    const refDoc = doc(db, 'evaluaciones', cedulaLimpia);
    const payload = {
      cedulaDocente: cedulaLimpia,
      nombreDocente: (data.meta && data.meta.nombreDocente) || '',
      grado: (data.meta && data.meta.grado) || '',
      seccion: (data.meta && data.meta.seccion) || '',
      tanda: (data.meta && data.meta.tanda) || '',
      anioEscolar: (data.meta && data.meta.anioEscolar) || '',
      registros: Array.isArray(data.registros) ? data.registros : [],
      recuperaciones: Array.isArray(data.recuperaciones) ? data.recuperaciones : [],
      fechaActualizacion: new Date().toISOString()
    };
    await setDoc(refDoc, payload, { merge: true });
    console.log(`✅ [Firebase] Evaluaciones guardadas para ${cedulaLimpia}: ${payload.registros.length} registro(s)`);
    if (window.__datosFirebase) window.__datosFirebase.evaluaciones[cedulaLimpia] = { ...payload };
    return { exito: true, cantidad: payload.registros.length };
  } catch (error) {
    console.error('❌ [Firebase] Error guardando evaluaciones:', error);
    return { exito: false, mensaje: error.message };
  }
}

async function eliminarEvaluacionFirebase(cedula) {
  try {
    const cedulaLimpia = String(cedula || '').trim();
    if (!cedulaLimpia || cedulaLimpia === 'undefined' || cedulaLimpia === 'null') {
      return { exito: false, mensaje: 'Cédula inválida' };
    }
    await deleteDoc(doc(db, 'evaluaciones', cedulaLimpia));
    console.log('✅ [Firebase] Evaluaciones eliminadas para:', cedulaLimpia);
    if (window.__datosFirebase) delete window.__datosFirebase.evaluaciones[cedulaLimpia];
    return { exito: true };
  } catch (error) {
    console.error('❌ [Firebase] Error eliminando evaluaciones:', error);
    return { exito: false, mensaje: error.message };
  }
}

// ======================================================
// 🏫 FUNCIONES PARA DATOS DEL CENTRO POR CÉDULA
// ======================================================
async function cargarDatosCentroFirebase(cedula) {
  try {
    const cedulaLimpia = String(cedula || '').trim();
    if (!cedulaLimpia || cedulaLimpia === 'undefined' || cedulaLimpia === 'null') {
      console.error('🚫 [BLOQUEO] Cédula inválida:', cedula);
      return null;
    }
    const refDoc = doc(db, 'datosCentro', cedulaLimpia);
    const snap = await getDoc(refDoc);
    if (!snap.exists()) {
      console.log('📭 [Firebase] No hay datos del centro para:', cedulaLimpia);
      return null;
    }
    const data = snap.data();
    console.log(`✅ [Firebase] Datos del centro cargados para ${cedulaLimpia}`);
    return data;
  } catch (error) {
    console.error('❌ [Firebase] Error cargando datos del centro:', error);
    return null;
  }
}

async function guardarDatosCentroFirebase(cedula, datos) {
  try {
    const cedulaLimpia = String(cedula || '').trim();
    if (!cedulaLimpia || cedulaLimpia === 'undefined' || cedulaLimpia === 'null') {
      console.error('🚫 [BLOQUEO] Cédula inválida:', cedula);
      return { exito: false, mensaje: 'Cédula inválida' };
    }
    const refDoc = doc(db, 'datosCentro', cedulaLimpia);
    const payload = {
      ...datos,
      cedula: cedulaLimpia,
      fechaActualizacion: new Date().toISOString()
    };
    await setDoc(refDoc, payload, { merge: true });
    console.log(`✅ [Firebase] Datos del centro guardados para ${cedulaLimpia}`);
    if (window.__datosFirebase) window.__datosFirebase.datosCentro[cedulaLimpia] = { ...payload };
    return { exito: true };
  } catch (error) {
    console.error('❌ [Firebase] Error guardando datos del centro:', error);
    return { exito: false, mensaje: error.message };
  }
}

// ======================================================
// ✅ EXPOSICIÓN DE FUNCIONES EN WINDOW
// ======================================================
window.cargarDatosInicialesFirebase = cargarDatosInicialesFirebase;
window.escucharCambiosFirebase = escucharCambiosFirebase;
window.guardarCodigoFirebase = guardarCodigoFirebase;
window.guardarContrasenaFirebase = guardarContrasenaFirebase;
window.guardarAsignacionesFirebase = guardarAsignacionesFirebase;
window.eliminarContrasenaFirebase = eliminarContrasenaFirebase;
window.eliminarDocenteCompleto = eliminarDocenteCompleto;
window.guardarHuellaFirebase = guardarHuellaFirebase;
window.guardarPortadaCompletaFirebase = guardarPortadaCompletaFirebase;
window.desmarcarPortadaCompletaFirebase = desmarcarPortadaCompletaFirebase;
window.guardarDatosPortadaFirebase = guardarDatosPortadaFirebase;
window.guardarConfigSistemaFirebase = guardarConfigSistemaFirebase;
window.obtenerPasswordAdminFirebase = obtenerPasswordAdminFirebase;
window.guardarPasswordAdminFirebase = guardarPasswordAdminFirebase;
window.cargarContrasenasDesdeFirebase = cargarContrasenasDesdeFirebase;
window.guardarPortadaDocenteFirebase = guardarPortadaDocenteFirebase;
window.obtenerPortadaDocenteFirebase = obtenerPortadaDocenteFirebase;
window.eliminarPortadaDocenteFirebase = eliminarPortadaDocenteFirebase;
window.togglePortadaDocenteFirebase = togglePortadaDocenteFirebase;
window.togglePortadaGlobalFirebase = togglePortadaGlobalFirebase;
window.cargarEstudiantesFirebase = cargarEstudiantesFirebase;
window.guardarEstudiantesFirebase = guardarEstudiantesFirebase;
window.eliminarEstudiantesFirebase = eliminarEstudiantesFirebase;
window.subirFotoAFirebaseStorage = subirFotoAFirebaseStorage;
window.eliminarFotoDeFirebaseStorage = eliminarFotoDeFirebaseStorage;
window.eliminarFotosDocenteDeStorage = eliminarFotosDocenteDeStorage;
window.cargarAsistenciaFirebase = cargarAsistenciaFirebase;
window.guardarAsistenciaFirebase = guardarAsistenciaFirebase;
window.eliminarAsistenciaFirebase = eliminarAsistenciaFirebase;
window.cargarEvaluacionFirebase = cargarEvaluacionFirebase;
window.guardarEvaluacionFirebase = guardarEvaluacionFirebase;
window.eliminarEvaluacionFirebase = eliminarEvaluacionFirebase;
window.cargarDatosCentroFirebase = cargarDatosCentroFirebase;
window.guardarDatosCentroFirebase = guardarDatosCentroFirebase;

document.dispatchEvent(new CustomEvent('firebaseListo'));
console.log('✅ Firebase Centralizado: CARGADO (estudiantes + asistencia + evaluaciones + fotos + portadas + datosCentro)');

// ======================================================
// ✅ EXPORTACIONES
// ======================================================
export {
  db, auth, storage, firebaseDisponible,
  collection, doc, setDoc, getDoc, getDocs, deleteDoc,
  onSnapshot, addDoc, updateDoc, query, where,
  ref, uploadBytes, getDownloadURL, deleteObject, listAll,
  cargarDatosInicialesFirebase,
  escucharCambiosFirebase,
  guardarCodigoFirebase,
  guardarContrasenaFirebase,
  guardarAsignacionesFirebase,
  eliminarContrasenaFirebase,
  eliminarDocenteCompleto,
  guardarHuellaFirebase,
  guardarPortadaCompletaFirebase,
  desmarcarPortadaCompletaFirebase,
  guardarDatosPortadaFirebase,
  guardarConfigSistemaFirebase,
  obtenerPasswordAdminFirebase,
  guardarPasswordAdminFirebase,
  cargarContrasenasDesdeFirebase,
  guardarPortadaDocenteFirebase,
  obtenerPortadaDocenteFirebase,
  eliminarPortadaDocenteFirebase,
  togglePortadaDocenteFirebase,
  togglePortadaGlobalFirebase,
  cargarEstudiantesFirebase,
  guardarEstudiantesFirebase,
  eliminarEstudiantesFirebase,
  subirFotoAFirebaseStorage,
  eliminarFotoDeFirebaseStorage,
  eliminarFotosDocenteDeStorage,
  cargarAsistenciaFirebase,
  guardarAsistenciaFirebase,
  eliminarAsistenciaFirebase,
  cargarEvaluacionFirebase,
  guardarEvaluacionFirebase,
  eliminarEvaluacionFirebase,
  cargarDatosCentroFirebase,
  guardarDatosCentroFirebase
};