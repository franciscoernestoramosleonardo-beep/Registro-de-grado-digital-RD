// ======================================================
// ARCHIVO ÚNICO DE CONEXIÓN A FIREBASE
// PROYECTO: Registro de Grado Digital RD
// ======================================================
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import {
    getFirestore, collection, doc, setDoc, getDoc, getDocs,
    deleteDoc, onSnapshot, addDoc, updateDoc
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import {
    getAuth, onAuthStateChanged,
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    updateProfile
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

// ✅ TUS CREDENCIALES COMPLETAS — Registro de Grado Digital RD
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
let firebaseDisponible = true;

// 🔹 Colecciones del sistema de autenticación
const COLECCIONES_AUTH = {
    codigos: "codigos_docentes",
    contrasenas: "contrasenas_docentes",
    huellas: "huellas_equipo",
    asignaciones: "asignaciones_completas",
    config: "config_sistema" // ✅ Nombre unificado y centralizado
};

// 🔹 Exportaciones básicas
export {
    db, auth, firebaseDisponible, onAuthStateChanged,
    collection, doc, setDoc, getDoc, addDoc, getDocs, deleteDoc, onSnapshot, updateDoc,
    createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, updateProfile,
    COLECCIONES_AUTH
};

if (typeof window !== 'undefined') {
    window.db = db;
    window.auth = auth;
}

// ======================================================
// 👤 GESTIÓN DE USUARIOS / PROFESORES (General)
// ======================================================
export async function guardarUsuario(uid, datosUsuario) {
    try {
        await setDoc(doc(db, "usuarios", uid), {
            uid: uid,
            ...datosUsuario,
            fechaCreacion: new Date()
        });
        console.log(`✅ Usuario guardado en Firestore: ${uid}`);
        return true;
    } catch (error) {
        console.error('❌ Error guardando usuario:', error);
        return false;
    }
}

export async function registrarUsuarioDesdeAdmin(email, contrasena, datosPersonales) {
    try {
        const credenciales = await createUserWithEmailAndPassword(auth, email, contrasena);
        const uid = credenciales.user.uid;
        if (datosPersonales.nombreCompleto) {
            await updateProfile(credenciales.user, {
                displayName: datosPersonales.nombreCompleto
            });
        }
        await guardarUsuario(uid, {
            email: email,
            ...datosPersonales
        });
        return { ok: true, uid: uid };
    } catch (error) {
        console.error('❌ Error registrando usuario:', error.code);
        return { ok: false, codigo: error.code, mensaje: error.message };
    }
}

export async function obtenerTodosLosUsuarios() {
    try {
        const snapshot = await getDocs(collection(db, "usuarios"));
        return snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));
    } catch (error) {
        console.error('❌ Error obteniendo usuarios:', error);
        return [];
    }
}

export async function eliminarUsuario(uid) {
    try {
        await deleteDoc(doc(db, "usuarios", uid));
        console.log(`🗑️ Usuario eliminado: ${uid}`);
        return true;
    } catch (error) {
        console.error('❌ Error eliminando usuario:', error);
        return false;
    }
}

// ======================================================
// ✅ FUNCIONES DE SINCRONIZACIÓN PARA LOGIN Y ADMIN
// ======================================================

// Guardar o actualizar contraseña de docente en Firebase
export async function guardarContrasenaFirebase(cedula, datos) {
  if (!window.db) return { exito: false, error: 'Firebase no conectado' };
  try {
    const docRef = doc(db, COLECCIONES_AUTH.contrasenas, cedula);
    await setDoc(docRef, {
      ...datos,
      fechaActualizacion: new Date().toISOString()
    }, { merge: true });
    console.log('✅ Contraseña/datos guardados en Firebase:', cedula);
    return { exito: true };
  } catch (error) {
    console.error('❌ Error guardando contraseña:', error);
    return { exito: false, error: error.message };
  }
}

// Guardar código de docente en Firebase
export async function guardarCodigoFirebase(cedula, datos) {
  if (!window.db) return { exito: false, error: 'Firebase no conectado' };
  try {
    const docRef = doc(db, COLECCIONES_AUTH.codigos, cedula);
    await setDoc(docRef, {
      ...datos,
      fechaGeneracion: new Date().toISOString()
    }, { merge: true });
    console.log('✅ Código guardado en Firebase:', cedula);
    return { exito: true };
  } catch (error) {
    console.error('❌ Error guardando código:', error);
    return { exito: false, error: error.message };
  }
}

// Guardar asignaciones en Firebase
export async function guardarAsignacionesFirebase(cedula, asignaciones) {
  if (!window.db) return { exito: false, error: 'Firebase no conectado' };
  try {
    const docRef = doc(db, COLECCIONES_AUTH.asignaciones, cedula);
    await setDoc(docRef, {
      asignaciones: asignaciones,
      fechaActualizacion: new Date().toISOString()
    }, { merge: true });
    console.log('✅ Asignaciones guardadas en Firebase:', cedula);
    return { exito: true };
  } catch (error) {
    console.error('❌ Error guardando asignaciones:', error);
    return { exito: false, error: error.message };
  }
}

// Cargar todos los datos desde Firebase al iniciar
export async function cargarDatosInicialesFirebase() {
  if (!window.db) return;
  try {
    console.log('🔄 Descargando datos desde Firebase...');
    
    // Cargar contraseñas
    const contrasenasSnap = await getDocs(collection(db, COLECCIONES_AUTH.contrasenas));
    const contrasenas = contrasenasSnap.docs.map(d => ({ cedula: d.id, ...d.data() }));
    localStorage.setItem('minerd_contrasenas_docentes', JSON.stringify(contrasenas));
    console.log(`📥 ${contrasenas.length} contraseñas cargadas`);
    
    // Cargar códigos
    const codigosSnap = await getDocs(collection(db, COLECCIONES_AUTH.codigos));
    const codigos = codigosSnap.docs.map(d => ({ cedula: d.id, ...d.data() }));
    localStorage.setItem('minerd_codigos_docentes', JSON.stringify(codigos));
    console.log(`📥 ${codigos.length} códigos cargados`);
    
    // Cargar asignaciones
    const asignacionesSnap = await getDocs(collection(db, COLECCIONES_AUTH.asignaciones));
    const asignaciones = asignacionesSnap.docs.map(d => ({ cedula: d.id, ...d.data() }));
    localStorage.setItem('minerd_asignaciones_completas', JSON.stringify(asignaciones));
    console.log(`📥 ${asignaciones.length} asignaciones cargadas`);
    
    // Cargar estado de bloqueo/mantenimiento
    const bloqueoRef = doc(db, COLECCIONES_AUTH.config, 'estado');
    const bloqueoSnap = await getDoc(bloqueoRef);
    if (bloqueoSnap.exists()) {
      localStorage.setItem('minerd_bloqueo_campos', JSON.stringify(bloqueoSnap.data()));
    }
    
    console.log('✅ TODOS los datos sincronizados con Firebase');
    return { exito: true };
  } catch (error) {
    console.error('❌ Error cargando datos de Firebase:', error);
    return { exito: false, error: error.message };
  }
}

// Sincronizar cambios en tiempo real desde Firebase
export function escucharCambiosFirebase() {
  if (!window.db) return;
  
  // Escuchar cambios en contraseñas
  onSnapshot(collection(db, COLECCIONES_AUTH.contrasenas), (snapshot) => {
    const datos = snapshot.docs.map(d => ({ cedula: d.id, ...d.data() }));
    localStorage.setItem('minerd_contrasenas_docentes', JSON.stringify(datos));
    console.log('🔄 Contraseñas actualizadas desde Firebase');
  });
  
  // Escuchar cambios en códigos
  onSnapshot(collection(db, COLECCIONES_AUTH.codigos), (snapshot) => {
    const datos = snapshot.docs.map(d => ({ cedula: d.id, ...d.data() }));
    localStorage.setItem('minerd_codigos_docentes', JSON.stringify(datos));
    console.log('🔄 Códigos actualizados desde Firebase');
  });
  
  // Escuchar cambios en asignaciones
  onSnapshot(collection(db, COLECCIONES_AUTH.asignaciones), (snapshot) => {
    const datos = snapshot.docs.map(d => ({ cedula: d.id, ...d.data() }));
    localStorage.setItem('minerd_asignaciones_completas', JSON.stringify(datos));
    console.log('🔄 Asignaciones actualizadas desde Firebase');
  });
  
  // ✅ CORREGIDO: Escuchar cambios en mantenimiento/bloqueo usando la constante
  onSnapshot(doc(db, COLECCIONES_AUTH.config, 'estado'), (docSnap) => {
    if (docSnap.exists()) {
      localStorage.setItem('minerd_bloqueo_campos', JSON.stringify(docSnap.data()));
      console.log('🔄 Estado de sistema actualizado');
    }
  });
}

// ======================================================
// 🗑️ ELIMINAR DOCENTE COMPLETO EN TODAS LAS COLECCIONES
// ======================================================
export async function eliminarDocenteCompleto(cedula) {
  if (!window.db) return { exito: false, error: 'Firebase no conectado' };
  
  try {
    // Borrar de códigos_docentes
    await deleteDoc(doc(db, COLECCIONES_AUTH.codigos, cedula));
    console.log(`🗑️ Código eliminado: ${cedula}`);
    
    // Borrar de contrasenas_docentes
    await deleteDoc(doc(db, COLECCIONES_AUTH.contrasenas, cedula));
    console.log(`🗑️ Contraseña eliminada: ${cedula}`);
    
    // Borrar de asignaciones_completas
    await deleteDoc(doc(db, COLECCIONES_AUTH.asignaciones, cedula));
    console.log(`🗑️ Asignaciones eliminadas: ${cedula}`);
    
    // Borrar de huellas_equipo
    await deleteDoc(doc(db, COLECCIONES_AUTH.huellas, cedula));
    console.log(`🗑️ Huella eliminada: ${cedula}`);
    
    return { exito: true };
  } catch (error) {
    console.error('❌ Error eliminando docente:', error);
    return { exito: false, error: error.message };
  }
}

// Dejar disponibles globalmente
if (typeof window !== 'undefined') {
    window.guardarContrasenaFirebase = guardarContrasenaFirebase;
    window.guardarCodigoFirebase = guardarCodigoFirebase;
    window.guardarAsignacionesFirebase = guardarAsignacionesFirebase;
    window.cargarDatosInicialesFirebase = cargarDatosInicialesFirebase;
    window.escucharCambiosFirebase = escucharCambiosFirebase;
    window.eliminarDocenteCompleto = eliminarDocenteCompleto; // ✅ NUEVA LÍNEA
    
    console.log('✅ Módulo de Firebase cargado y funciones expuestas en window');
}