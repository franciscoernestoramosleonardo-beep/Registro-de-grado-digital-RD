// ======================================================
// ARCHIVO ÚNICO DE CONEXIÓN A FIREBASE
// PROYECTO: Registro de Grado Digital RD
// ✅ CONEXIÓN CENTRALIZADA + TODAS LAS FUNCIONES DE SYNC
// ✅ MIGRACIÓN: Todo va directo a Firestore (sin SyncQueue)
// ✅ EXPORTA TAMBIÉN doc, setDoc, etc. para admin.html
// ✅ CORREGIDO: búsqueda/borrado por campo 'cedula' (no asume ID = cédula)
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
  getStorage, ref, uploadBytes, getDownloadURL, deleteObject
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-storage.js";

// ======== TU CONFIGURACIÓN REAL DE FIREBASE ========
const firebaseConfig = {
  apiKey: "AIzaSyDSQ0_y8OhvWlBYWSelUaagCcYeeZhXBVg",
  authDomain: "registro-de-grado-digita-63b66.firebaseapp.com",
  projectId: "registro-de-grado-digita-63b66",
  storageBucket: "registro-de-grado-digita-63b66.firebasestorage.app",
  messagingSenderId: "770955552264",
  appId: "1:770955552264:web:fa6f048b33077d222e93bd"
};

// ======== INICIALIZAR FIREBASE ========
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);
const storage = getStorage(app);
const firebaseDisponible = true;

// ======================================================
// ✅ ESTADO EN MEMORIA (fuente de verdad para toda la app)
// Se actualiza con onSnapshot en tiempo real.
// ======================================================
window.__datosFirebase = {
  contrasenas: [],
  codigos: [],
  asignaciones: [],
  huellas: {},
  portadas: {},
  portadasDatos: {},
  config: {},
  listo: false
};

// ======================================================
// ✅ EXPOSICIÓN GLOBAL
// ======================================================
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

// ======================================================
// 🔎 HELPERS DE BÚSQUEDA POR CÉDULA (ROBUSTOS)
// No asumen que el ID del documento sea la cédula.
// ======================================================

function _docToObj(d) {
  return { id: d.id, ...d.data() };
}

/**
 * Busca TODOS los documentos cuyo campo 'cedula' coincida.
 * Devuelve array de { ref, data, id }.
 */
async function buscarTodosPorCedula(coleccionNombre, cedula) {
  try {
    const q = query(
      collection(db, coleccionNombre),
      where('cedula', '==', String(cedula).trim())
    );
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ ref: d.ref, data: d.data(), id: d.id }));
  } catch (error) {
    console.error(`❌ [Firebase] Error buscando en ${coleccionNombre} por cédula ${cedula}:`, error);
    return [];
  }
}

/**
 * Busca el PRIMER documento cuyo campo 'cedula' coincida.
 * Devuelve { ref, data, id } o null.
 */
async function buscarDocPorCedula(coleccionNombre, cedula) {
  const todos = await buscarTodosPorCedula(coleccionNombre, cedula);
  return todos.length > 0 ? todos[0] : null;
}

/**
 * Busca el docente en 'contrasenas' y, si no existe, en 'codigos'.
 * Devuelve { ref, data, id, coleccion } o null.
 */
async function buscarDocentePorCedula(cedula) {
  let enc = await buscarDocPorCedula('contrasenas', cedula);
  if (enc) return { ...enc, coleccion: 'contrasenas' };
  enc = await buscarDocPorCedula('codigos', cedula);
  if (enc) return { ...enc, coleccion: 'codigos' };
  return null;
}

window.buscarTodosPorCedula = buscarTodosPorCedula;
window.buscarDocPorCedula = buscarDocPorCedula;
window.buscarDocentePorCedula = buscarDocentePorCedula;

// ======================================================
// 🔥 FUNCIONES DE SINCRONIZACIÓN
// ======================================================

async function cargarDatosInicialesFirebase() {
  try {
    console.log('🔥 [Firebase] Cargando datos iniciales...');

    const [snapContrasenas, snapCodigos, snapAsignaciones, snapHuellas, snapPortadas, snapPortadasDatos, snapConfig] = await Promise.all([
      getDocs(collection(db, 'contrasenas')),
      getDocs(collection(db, 'codigos')),
      getDocs(collection(db, 'asignaciones')),
      getDocs(collection(db, 'huellas')),
      getDocs(collection(db, 'portadas')),
      getDocs(collection(db, 'portadas_datos')),
      getDocs(collection(db, 'configuracion_sistema'))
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
    snapPortadas.docs.forEach(d => {
      portadasObj[d.id] = d.data();
    });
    window.__datosFirebase.portadas = portadasObj;

    const portadasDatosObj = {};
    snapPortadasDatos.docs.forEach(d => {
      portadasDatosObj[d.id] = d.data();
    });
    window.__datosFirebase.portadasDatos = portadasDatosObj;

    const configObj = {};
    snapConfig.docs.forEach(d => {
      configObj[d.id] = d.data();
    });
    window.__datosFirebase.config = configObj;

    window.__datosFirebase.listo = true;
    console.log('✅ [Firebase] Datos iniciales cargados:', {
      contrasenas: window.__datosFirebase.contrasenas.length,
      codigos: window.__datosFirebase.codigos.length,
      asignaciones: window.__datosFirebase.asignaciones.length,
      huellas: Object.keys(window.__datosFirebase.huellas).length,
      portadas: Object.keys(window.__datosFirebase.portadas).length,
      config: Object.keys(window.__datosFirebase.config).length
    });

    // ⚠️ admin.js escucha 'firebaseDatosListos' en window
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

    const manejarError = (nombre) => (error) => {
      console.error(`❌ [Firebase] onSnapshot error en ${nombre}:`, error);
    };

    onSnapshot(collection(db, 'contrasenas'), (snap) => {
      window.__datosFirebase.contrasenas = snap.docs.map(_docToObj);
      window.dispatchEvent(new CustomEvent('firebaseDatosActualizados', { detail: { coleccion: 'contrasenas' } }));
    }, manejarError('contrasenas'));

    onSnapshot(collection(db, 'codigos'), (snap) => {
      window.__datosFirebase.codigos = snap.docs.map(_docToObj);
      window.dispatchEvent(new CustomEvent('firebaseDatosActualizados', { detail: { coleccion: 'codigos' } }));
    }, manejarError('codigos'));

    onSnapshot(collection(db, 'asignaciones'), (snap) => {
      window.__datosFirebase.asignaciones = snap.docs.map(_docToObj);
      window.dispatchEvent(new CustomEvent('firebaseDatosActualizados', { detail: { coleccion: 'asignaciones' } }));
    }, manejarError('asignaciones'));

    onSnapshot(collection(db, 'huellas'), (snap) => {
      const huellasObj = {};
      snap.docs.forEach(d => {
        const data = d.data();
        huellasObj[d.id] = Array.isArray(data.huellas) ? data.huellas : [];
      });
      window.__datosFirebase.huellas = huellasObj;
      window.dispatchEvent(new CustomEvent('firebaseDatosActualizados', { detail: { coleccion: 'huellas' } }));
    }, manejarError('huellas'));

    onSnapshot(collection(db, 'portadas'), (snap) => {
      const portadasObj = {};
      snap.docs.forEach(d => { portadasObj[d.id] = d.data(); });
      window.__datosFirebase.portadas = portadasObj;
      window.dispatchEvent(new CustomEvent('firebaseDatosActualizados', { detail: { coleccion: 'portadas' } }));
    }, manejarError('portadas'));

    onSnapshot(collection(db, 'portadas_datos'), (snap) => {
      const portadasDatosObj = {};
      snap.docs.forEach(d => { portadasDatosObj[d.id] = d.data(); });
      window.__datosFirebase.portadasDatos = portadasDatosObj;
      window.dispatchEvent(new CustomEvent('firebaseDatosActualizados', { detail: { coleccion: 'portadas_datos' } }));
    }, manejarError('portadas_datos'));

    onSnapshot(collection(db, 'configuracion_sistema'), (snap) => {
      const configObj = {};
      snap.docs.forEach(d => { configObj[d.id] = d.data(); });
      window.__datosFirebase.config = configObj;
      window.dispatchEvent(new CustomEvent('firebaseDatosActualizados', { detail: { coleccion: 'configuracion_sistema' } }));
    }, manejarError('configuracion_sistema'));

    console.log('✅ [Firebase] Listeners activos');
  } catch (error) {
    console.error('❌ [Firebase] Error iniciando listeners:', error);
  }
}

// ======================================================
// 💾 GUARDAR CÓDIGO (colección "codigos")
// ✅ También actualiza memoria local
// ======================================================
async function guardarCodigoFirebase(cedula, payload) {
  try {
    const refDoc = doc(db, 'codigos', cedula);
    await setDoc(refDoc, payload, { merge: true });
    console.log('✅ [Firebase] Código guardado:', cedula);

    if (window.__datosFirebase) {
      const codigoObj = { id: cedula, cedula: cedula, ...payload };
      const codigos = window.__datosFirebase.codigos || [];
      const indice = codigos.findIndex(c => c.cedula === cedula);
      if (indice >= 0) {
        codigos[indice] = { ...codigos[indice], ...codigoObj };
      } else {
        codigos.push(codigoObj);
      }
      window.__datosFirebase.codigos = codigos;
      console.log('✅ [Firebase] Memoria local actualizada. Total códigos:', codigos.length);
    }

    return { exito: true };
  } catch (error) {
    console.error('❌ [Firebase] Error guardando código:', error);
    throw error;
  }
}

async function guardarContrasenaFirebase(cedula, payload) {
  try {
    const refDoc = doc(db, 'contrasenas', cedula);
    await setDoc(refDoc, payload, { merge: true });
    console.log('✅ [Firebase] Contraseña guardada:', cedula);
    return { exito: true };
  } catch (error) {
    console.error('❌ [Firebase] Error guardando contraseña:', error);
    throw error;
  }
}

async function guardarAsignacionesFirebase(cedula, asignaciones) {
  try {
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

// ======================================================
// ✅ ACTUALIZAR ESTADO (pausar / bloquear / activar)
// Busca por campo 'cedula' en ambas colecciones y sincroniza.
// ======================================================
async function actualizarEstadoDocenteFirebase(cedula, nuevoEstado, extras = {}) {
  try {
    const cedulaLimpia = String(cedula).trim();
    const timestamp = new Date().toISOString();
    const payload = {
      estado: nuevoEstado,
      fechaActualizacion: timestamp,
      ...extras
    };

    let actualizados = 0;

    // 1) contrasenas
    const docsContrasenas = await buscarTodosPorCedula('contrasenas', cedulaLimpia);
    for (const d of docsContrasenas) {
      await setDoc(d.ref, payload, { merge: true });
      actualizados++;
    }

    // 2) codigos
    const docsCodigos = await buscarTodosPorCedula('codigos', cedulaLimpia);
    for (const d of docsCodigos) {
      await setDoc(d.ref, payload, { merge: true });
      actualizados++;
    }

    console.log(`✅ [Firebase] Estado '${nuevoEstado}' aplicado a ${actualizados} doc(s) de ${cedulaLimpia}`);
    return { exito: true, actualizados };
  } catch (error) {
    console.error('❌ [Firebase] Error actualizando estado:', error);
    return { exito: false, error: error.message };
  }
}

// ======================================================
// ✅ ELIMINAR CONTRASEÑA (por campo cedula, robusto)
// ======================================================
async function eliminarContrasenaFirebase(cedula) {
  try {
    const cedulaLimpia = String(cedula).trim();
    const docs = await buscarTodosPorCedula('contrasenas', cedulaLimpia);
    if (docs.length === 0) {
      console.warn('⚠️ [Firebase] No se encontró contraseña para:', cedulaLimpia);
      return { exito: false, mensaje: 'No se encontró la contraseña' };
    }
    for (const d of docs) {
      await deleteDoc(d.ref);
    }
    console.log('✅ [Firebase] Contraseña(s) eliminada(s):', cedulaLimpia);
    return { exito: true };
  } catch (error) {
    console.error('❌ [Firebase] Error eliminando contraseña:', error);
    throw error;
  }
}

// ======================================================
// ✅ ELIMINAR DOCENTE COMPLETO (por campo cedula en 4 colecciones)
// ======================================================
async function eliminarDocenteCompleto(cedula) {
  try {
    const cedulaLimpia = String(cedula || '').trim();
    if (!cedulaLimpia) throw new Error('Cédula requerida');

    console.log('🔥 [Firebase] Eliminando docente completo:', cedulaLimpia);

    const colecciones = ['contrasenas', 'codigos', 'asignaciones', 'huellas'];
    let totalEliminados = 0;
    let fallidos = 0;

    for (const col of colecciones) {
      try {
        const docs = await buscarTodosPorCedula(col, cedulaLimpia);
        if (docs.length === 0) continue;
        for (const d of docs) {
          try {
            await deleteDoc(d.ref);
            totalEliminados++;
            console.log(`✅ [Firebase] Eliminado de ${col}:`, d.id, '→', cedulaLimpia);
          } catch (e) {
            console.warn(`⚠️ [Firebase] No se pudo eliminar de ${col}:`, d.id, e);
            fallidos++;
          }
        }
      } catch (e) {
        console.warn(`⚠️ [Firebase] Error buscando en ${col} por cédula ${cedulaLimpia}:`, e);
      }
    }

    console.log('✅ [Firebase] Docente eliminado. Total docs:', totalEliminados, 'Fallidos:', fallidos);
    return { exito: true, eliminados: totalEliminados, fallidos };
  } catch (error) {
    console.error('❌ [Firebase] Error eliminando docente completo:', error);
    throw error;
  }
}

async function guardarHuellaFirebase(cedula, huella) {
  try {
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

async function guardarPortadaCompletaFirebase(grado, seccion, tanda) {
  try {
    const clave = `${(grado || '').trim()}|${(seccion || '').trim()}|${(tanda || '').trim()}`;
    const refDoc = doc(db, 'portadas', clave);
    await setDoc(refDoc, {
      completa: true,
      fecha: new Date().toISOString(),
      grado: grado || '',
      seccion: seccion || '',
      tanda: tanda || ''
    }, { merge: true });
    console.log('✅ [Firebase] Portada marcada completa:', clave);
    return { exito: true };
  } catch (error) {
    console.error('❌ [Firebase] Error marcando portada:', error);
    throw error;
  }
}

async function desmarcarPortadaCompletaFirebase(grado, seccion, tanda) {
  try {
    const clave = `${(grado || '').trim()}|${(seccion || '').trim()}|${(tanda || '').trim()}`;
    await deleteDoc(doc(db, 'portadas', clave));
    console.log('✅ [Firebase] Portada desmarcada:', clave);
    return { exito: true };
  } catch (error) {
    console.error('❌ [Firebase] Error desmarcando portada:', error);
    throw error;
  }
}

async function guardarDatosPortadaFirebase(grado, seccion, tanda, datos) {
  try {
    const clave = `${(grado || '').trim()}|${(seccion || '').trim()}|${(tanda || '').trim()}`;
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
    if (snap.exists()) {
      return snap.data().hash || null;
    }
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
// ✅ EXPOSICIÓN DE FUNCIONES EN WINDOW
// ======================================================
window.cargarDatosInicialesFirebase = cargarDatosInicialesFirebase;
window.escucharCambiosFirebase = escucharCambiosFirebase;
window.guardarCodigoFirebase = guardarCodigoFirebase;
window.guardarContrasenaFirebase = guardarContrasenaFirebase;
window.guardarAsignacionesFirebase = guardarAsignacionesFirebase;
window.actualizarEstadoDocenteFirebase = actualizarEstadoDocenteFirebase;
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

// ⚠️ Este evento es para módulos que importan firebase-config.js directamente.
// admin.js escucha 'firebaseDatosListos' (disparado tras cargarDatosInicialesFirebase).
document.dispatchEvent(new CustomEvent('firebaseListo'));
console.log('✅ firebase centralizado: cargado y disponible (con todas las funciones de sync)');

export {
  db, auth, storage, firebaseDisponible,
  collection, doc, setDoc, getDoc, getDocs, deleteDoc,
  onSnapshot, addDoc, updateDoc, query, where,
  buscarTodosPorCedula,
  buscarDocPorCedula,
  buscarDocentePorCedula,
  cargarDatosInicialesFirebase,
  escucharCambiosFirebase,
  guardarCodigoFirebase,
  guardarContrasenaFirebase,
  guardarAsignacionesFirebase,
  actualizarEstadoDocenteFirebase,
  eliminarContrasenaFirebase,
  eliminarDocenteCompleto,
  guardarHuellaFirebase,
  guardarPortadaCompletaFirebase,
  desmarcarPortadaCompletaFirebase,
  guardarDatosPortadaFirebase,
  guardarConfigSistemaFirebase,
  obtenerPasswordAdminFirebase,
  guardarPasswordAdminFirebase,
  cargarContrasenasDesdeFirebase
};