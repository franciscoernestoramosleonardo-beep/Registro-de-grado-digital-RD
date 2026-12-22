// ======================================================
// ARCHIVO ÚNICO DE CONEXIÓN A FIREBASE
// PROYECTO: Registro de Grado Digital RD
// ✅ CONEXIÓN CENTRALIZADA + TODAS LAS FUNCIONES DE SYNC
// ✅ MIGRACIÓN: Todo va directo a Firestore (sin SyncQueue)
// ✅ EXPORTA TAMBIÉN doc, setDoc, etc. para admin.html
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
  contrasenas: [],   // colección "contrasenas"
  codigos: [],       // colección "codigos"
  asignaciones: [],  // colección "asignaciones"
  huellas: {},       // colección "huellas" → { cedula: [huella1, huella2] }
  portadas: {},      // colección "portadas" → { "grado|seccion|tanda": {...} }
  portadasDatos: {}, // colección "portadas_datos" → { "grado|seccion|tanda": {...} }
  config: {},        // colección "configuracion_sistema"
  listo: false       // true cuando la carga inicial terminó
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
// 🔥 FUNCIONES DE SINCRONIZACIÓN
// ======================================================

/** Convierte un doc de Firestore a objeto plano con id */
function _docToObj(d) {
  return { id: d.id, ...d.data() };
}

/**
 * Carga TODOS los datos iniciales de Firestore a window.__datosFirebase.
 * Se llama al cargar cualquier página (login, portada, admin, registro).
 */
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

    // huellas: { cedula: [huella1, huella2, ...] }
    const huellasObj = {};
    snapHuellas.docs.forEach(d => {
      const data = d.data();
      huellasObj[d.id] = Array.isArray(data.huellas) ? data.huellas : [];
    });
    window.__datosFirebase.huellas = huellasObj;

    // portadas: { "grado|seccion|tanda": {...} }
    const portadasObj = {};
    snapPortadas.docs.forEach(d => {
      portadasObj[d.id] = d.data();
    });
    window.__datosFirebase.portadas = portadasObj;

    // portadas_datos: { "grado|seccion|tanda": {...} }
    const portadasDatosObj = {};
    snapPortadasDatos.docs.forEach(d => {
      portadasDatosObj[d.id] = d.data();
    });
    window.__datosFirebase.portadasDatos = portadasDatosObj;

    // config: { estado: {...}, admin_password: {...} }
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

    // Disparar evento para que las páginas se enteren
    window.dispatchEvent(new CustomEvent('firebaseDatosListos'));
    return true;
  } catch (error) {
    console.error('❌ [Firebase] Error cargando datos iniciales:', error);
    window.__datosFirebase.listo = true;
    window.dispatchEvent(new CustomEvent('firebaseDatosListos'));
    return false;
  }
}

/**
 * Escucha cambios en tiempo real de todas las colecciones.
 * Mantiene window.__datosFirebase actualizado sin recargar.
 */
function escucharCambiosFirebase() {
  try {
    console.log('👂 [Firebase] Iniciando listeners en tiempo real...');

    // contrasenas
    onSnapshot(collection(db, 'contrasenas'), (snap) => {
      window.__datosFirebase.contrasenas = snap.docs.map(_docToObj);
      window.dispatchEvent(new CustomEvent('firebaseDatosActualizados', { detail: { coleccion: 'contrasenas' } }));
    });

    // codigos
    onSnapshot(collection(db, 'codigos'), (snap) => {
      window.__datosFirebase.codigos = snap.docs.map(_docToObj);
      window.dispatchEvent(new CustomEvent('firebaseDatosActualizados', { detail: { coleccion: 'codigos' } }));
    });

    // asignaciones
    onSnapshot(collection(db, 'asignaciones'), (snap) => {
      window.__datosFirebase.asignaciones = snap.docs.map(_docToObj);
      window.dispatchEvent(new CustomEvent('firebaseDatosActualizados', { detail: { coleccion: 'asignaciones' } }));
    });

    // huellas
    onSnapshot(collection(db, 'huellas'), (snap) => {
      const huellasObj = {};
      snap.docs.forEach(d => {
        const data = d.data();
        huellasObj[d.id] = Array.isArray(data.huellas) ? data.huellas : [];
      });
      window.__datosFirebase.huellas = huellasObj;
      window.dispatchEvent(new CustomEvent('firebaseDatosActualizados', { detail: { coleccion: 'huellas' } }));
    });

    // portadas
    onSnapshot(collection(db, 'portadas'), (snap) => {
      const portadasObj = {};
      snap.docs.forEach(d => { portadasObj[d.id] = d.data(); });
      window.__datosFirebase.portadas = portadasObj;
      window.dispatchEvent(new CustomEvent('firebaseDatosActualizados', { detail: { coleccion: 'portadas' } }));
    });

    // portadas_datos
    onSnapshot(collection(db, 'portadas_datos'), (snap) => {
      const portadasDatosObj = {};
      snap.docs.forEach(d => { portadasDatosObj[d.id] = d.data(); });
      window.__datosFirebase.portadasDatos = portadasDatosObj;
      window.dispatchEvent(new CustomEvent('firebaseDatosActualizados', { detail: { coleccion: 'portadas_datos' } }));
    });

    // configuracion_sistema
    onSnapshot(collection(db, 'configuracion_sistema'), (snap) => {
      const configObj = {};
      snap.docs.forEach(d => { configObj[d.id] = d.data(); });
      window.__datosFirebase.config = configObj;
      window.dispatchEvent(new CustomEvent('firebaseDatosActualizados', { detail: { coleccion: 'configuracion_sistema' } }));
    });

    console.log('✅ [Firebase] Listeners activos');
  } catch (error) {
    console.error('❌ [Firebase] Error iniciando listeners:', error);
  }
}

// ======================================================
// 💾 GUARDAR CÓDIGO (colección "codigos")
// ======================================================
async function guardarCodigoFirebase(cedula, payload) {
  try {
    const ref = doc(db, 'codigos', cedula);
    await setDoc(ref, payload, { merge: true });
    console.log('✅ [Firebase] Código guardado:', cedula);
    return { exito: true };
  } catch (error) {
    console.error('❌ [Firebase] Error guardando código:', error);
    throw error;
  }
}

// ======================================================
// 💾 GUARDAR CONTRASEÑA (colección "contrasenas")
// ======================================================
async function guardarContrasenaFirebase(cedula, payload) {
  try {
    const ref = doc(db, 'contrasenas', cedula);
    await setDoc(ref, payload, { merge: true });
    console.log('✅ [Firebase] Contraseña guardada:', cedula);
    return { exito: true };
  } catch (error) {
    console.error('❌ [Firebase] Error guardando contraseña:', error);
    throw error;
  }
}

// ======================================================
// 💾 GUARDAR ASIGNACIONES (colección "asignaciones")
// ======================================================
async function guardarAsignacionesFirebase(cedula, asignaciones) {
  try {
    const ref = doc(db, 'asignaciones', cedula);
    await setDoc(ref, {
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
// 🗑️ ELIMINAR CONTRASEÑA (colección "contrasenas")
// ======================================================
async function eliminarContrasenaFirebase(cedula) {
  try {
    await deleteDoc(doc(db, 'contrasenas', cedula));
    console.log('✅ [Firebase] Contraseña eliminada:', cedula);
    return { exito: true };
  } catch (error) {
    console.error('❌ [Firebase] Error eliminando contraseña:', error);
    throw error;
  }
}

// ======================================================
// 🗑️ ELIMINAR DOCENTE COMPLETO (todas las colecciones)
// ======================================================
async function eliminarDocenteCompleto(cedula) {
  try {
    const cedulaLimpia = (cedula || '').trim();
    if (!cedulaLimpia) throw new Error('Cédula requerida');

    console.log('🔥 [Firebase] Eliminando docente completo:', cedulaLimpia);

    // 1) contrasenas
    await deleteDoc(doc(db, 'contrasenas', cedulaLimpia)).catch(() => {});
    // 2) codigos
    await deleteDoc(doc(db, 'codigos', cedulaLimpia)).catch(() => {});
    // 3) asignaciones
    await deleteDoc(doc(db, 'asignaciones', cedulaLimpia)).catch(() => {});
    // 4) huellas
    await deleteDoc(doc(db, 'huellas', cedulaLimpia)).catch(() => {});

    console.log('✅ [Firebase] Docente eliminado de todas las colecciones:', cedulaLimpia);
    return { exito: true };
  } catch (error) {
    console.error('❌ [Firebase] Error eliminando docente completo:', error);
    throw error;
  }
}

// ======================================================
// 💾 GUARDAR HUELLA (colección "huellas")
// ======================================================
async function guardarHuellaFirebase(cedula, huella) {
  try {
    const ref = doc(db, 'huellas', cedula);
    const snap = await getDoc(ref);
    let huellas = [];
    if (snap.exists()) {
      const data = snap.data();
      huellas = Array.isArray(data.huellas) ? data.huellas : [];
    }
    if (!huellas.includes(huella)) {
      huellas.push(huella);
      await setDoc(ref, { cedula, huellas }, { merge: true });
      console.log('✅ [Firebase] Huella agregada:', cedula, huella);
    }
    return { exito: true };
  } catch (error) {
    console.error('❌ [Firebase] Error guardando huella:', error);
    throw error;
  }
}

// ======================================================
// 💾 GUARDAR PORTADA COMPLETA (colección "portadas")
// ======================================================
async function guardarPortadaCompletaFirebase(grado, seccion, tanda) {
  try {
    const clave = `${(grado || '').trim()}|${(seccion || '').trim()}|${(tanda || '').trim()}`;
    const ref = doc(db, 'portadas', clave);
    await setDoc(ref, {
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

// ======================================================
// 🗑️ DESMARCAR PORTADA COMPLETA
// ======================================================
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

// ======================================================
// 💾 GUARDAR DATOS DE PORTADA (colección "portadas_datos")
// ======================================================
async function guardarDatosPortadaFirebase(grado, seccion, tanda, datos) {
  try {
    const clave = `${(grado || '').trim()}|${(seccion || '').trim()}|${(tanda || '').trim()}`;
    const ref = doc(db, 'portadas_datos', clave);
    await setDoc(ref, {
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

// ======================================================
// 💾 GUARDAR CONFIGURACIÓN DEL SISTEMA
// ======================================================
async function guardarConfigSistemaFirebase(docId, payload) {
  try {
    const ref = doc(db, 'configuracion_sistema', docId);
    await setDoc(ref, payload, { merge: true });
    console.log('✅ [Firebase] Config guardada:', docId);
    return { exito: true };
  } catch (error) {
    console.error('❌ [Firebase] Error guardando config:', error);
    throw error;
  }
}

// ======================================================
// 🔑 CONTRASEÑA DEL ADMIN
// ======================================================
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

// ======================================================
// 🔄 COMPATIBILIDAD: cargarContrasenasDesdeFirebase
// ======================================================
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

// ✅ AVISAR QUE FIREBASE ESTÁ LISTO
document.dispatchEvent(new CustomEvent('firebaseListo'));
console.log('✅ Firebase Centralizado: CARGADO Y DISPONIBLE (con todas las funciones de sync)');

// ======================================================
// ✅ EXPORTACIONES (para import { ... } from './firebase-config.js')
// ======================================================
export {
  // Servicios
  db, auth, storage, firebaseDisponible,
  // Funciones de Firestore (para admin.html y otros)
  collection, doc, setDoc, getDoc, getDocs, deleteDoc,
  onSnapshot, addDoc, updateDoc, query, where,
  // Funciones de sincronización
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
  cargarContrasenasDesdeFirebase
};