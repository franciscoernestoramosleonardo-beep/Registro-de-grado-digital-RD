// ======================================================
// FIREBASE-CONFIG.JS — REGISTRO DE GRADO DIGITAL RD
// Versión completa y limpia — Todo en su lugar ✅
// ======================================================

// 🔹 Importaciones de Firebase
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { 
  getFirestore, 
  collection, 
  onSnapshot, 
  addDoc,
  doc,
  setDoc,
  deleteDoc,
  getDocs,
  query,
  orderBy
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

// 🔹 Configuración del proyecto
const firebaseConfig = {
    apiKey: "AIzaSyC0UNLtuESkEonapNUCTtkZNkNKDVRbj2Q",
    authDomain: "registro-de-grado-digital-rd.firebaseapp.com",
    projectId: "registro-de-grado-digital-rd",
    storageBucket: "registro-de-grado-digital-rd.firebasestorage.app",
    messagingSenderId: "500660434683",
    appId: "1:500660434683:web:2f48c5e87264a02f7d0b3c"
};

// 🔹 Inicialización
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

// ======================================================
// ESTADO GLOBAL
// ======================================================
let usuarioActual = null;
let escuchasActivas = {};

// ======================================================
// AUTENTICACIÓN — Saber quién está conectado
// ======================================================
export function vigilarSesion(callback) {
  return onAuthStateChanged(auth, (usuario) => {
    usuarioActual = usuario;
    callback(usuario);
  });
}

export function obtenerUsuarioActual() {
  return usuarioActual;
}

// ======================================================
// SINCRONIZACIÓN — ESTUDIANTES (colección principal)
// ======================================================
export function sincronizarEstudiantes(callback) {
  if (escuchasActivas.estudiantes) escuchasActivas.estudiantes();

  const ref = collection(db, "estudiantes");
  escuchasActivas.estudiantes = onSnapshot(ref, (snapshot) => {
    const lista = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    localStorage.setItem('estudiantes_sincronizados', JSON.stringify(lista));
    console.log(`📥 ${lista.length} estudiantes sincronizados`);
    callback(lista);
  }, (error) => {
    console.error('❌ Error sincronizando estudiantes:', error);
  });
}

// ======================================================
// SINCRONIZACIÓN — GRADOS
// ======================================================
export function sincronizarGrados(callback) {
  if (escuchasActivas.grados) escuchasActivas.grados();

  const ref = query(collection(db, "minerd_grados"), orderBy("nombre"));
  escuchasActivas.grados = onSnapshot(ref, (snapshot) => {
    const lista = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    localStorage.setItem('grados_sincronizados', JSON.stringify(lista));
    console.log(`📥 ${lista.length} grados sincronizados`);
    callback(lista);
  }, (error) => {
    console.error('❌ Error sincronizando grados:', error);
  });
}

// ======================================================
// FUNCIONES — ESTUDIANTES
// ======================================================
export async function guardarEstudiante(datos) {
  try {
    const ref = await addDoc(collection(db, "estudiantes"), {
      ...datos,
      fechaCreacion: new Date(),
      fechaActualizacion: new Date()
    });
    console.log(`✅ Estudiante guardado: ${ref.id}`);
    return ref.id;
  } catch (e) {
    console.error('❌ Error guardando estudiante:', e);
    throw e;
  }
}

export async function actualizarEstudiante(id, datos) {
  try {
    await setDoc(doc(db, "estudiantes", id), {
      ...datos,
      fechaActualizacion: new Date()
    }, { merge: true });
    console.log(`✅ Estudiante ${id} actualizado`);
  } catch (e) {
    console.error('❌ Error actualizando estudiante:', e);
    throw e;
  }
}

export async function eliminarEstudiante(id) {
  try {
    await deleteDoc(doc(db, "estudiantes", id));
    console.log(`🗑️ Estudiante ${id} eliminado`);
  } catch (e) {
    console.error('❌ Error eliminando estudiante:', e);
    throw e;
  }
}

export async function obtenerEstudiantes() {
  const snap = await getDocs(collection(db, "estudiantes"));
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

// ======================================================
// FUNCIONES — GRADOS
// ======================================================
export async function guardarGrado(datos) {
  try {
    const ref = await addDoc(collection(db, "minerd_grados"), {
      ...datos,
      fechaCreacion: new Date()
    });
    console.log(`✅ Grado guardado: ${ref.id}`);
    return ref.id;
  } catch (e) {
    console.error('❌ Error guardando grado:', e);
    throw e;
  }
}

export async function actualizarGrado(id, datos) {
  try {
    await setDoc(doc(db, "minerd_grados", id), {
      ...datos,
      fechaActualizacion: new Date()
    }, { merge: true });
    console.log(`✅ Grado ${id} actualizado`);
  } catch (e) {
    console.error('❌ Error actualizando grado:', e);
    throw e;
  }
}

export async function eliminarGrado(id) {
  try {
    await deleteDoc(doc(db, "minerd_grados", id));
    console.log(`🗑️ Grado ${id} eliminado`);
  } catch (e) {
    console.error('❌ Error eliminando grado:', e);
    throw e;
  }
}

// ======================================================
// UTILIDADES GENERALES
// ======================================================
export function detenerTodaSincronizacion() {
  Object.values(escuchasActivas).forEach(desuscribir => desuscribir?.());
  escuchasActivas = {};
  console.log('🛑 Todas las sincronizaciones detenidas');
}

// ======================================================
// EXPORTACIONES PRINCIPALES
// ======================================================
export { db, auth, app };
