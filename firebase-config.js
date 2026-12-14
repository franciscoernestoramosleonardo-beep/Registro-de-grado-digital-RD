// ======================================================
// ARCHIVO ÚNICO DE CONEXIÓN A FIREBASE
// PROYECTO: Registro de Grado Digital RD
// ✅ AHORA CON CÓDIGO DE ACCESO DE 6 DÍGITOS
// ✅ NUEVO: Sincronización de Estudiantes por Grado/Sección/Tanda
// ✅ NUEVO: Sincronización en tiempo real de estudiantes (como docentes)
// ======================================================
import { initializeApp } from  "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js ";
import {
getFirestore, collection, doc, setDoc, getDoc, getDocs,
deleteDoc, onSnapshot, addDoc, updateDoc, query, where
} from  "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js ";
import {
getAuth, onAuthStateChanged,
createUserWithEmailAndPassword,
signInWithEmailAndPassword,
signOut,
updateProfile
} from  "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js ";
// ✅ TUS CREDENCIALES COMPLETAS — Registro de Grado Digital RD
const firebaseConfig = {
apiKey:  "AIzaSyC0UNLtuESkEonapNUCTtkZNkNKDVRbj2Q ",
authDomain:  "registro-de-grado-digital-rd.firebaseapp.com ",
projectId:  "registro-de-grado-digital-rd ",
storageBucket:  "registro-de-grado-digital-rd.firebasestorage.app ",
messagingSenderId:  "500660434683 ",
appId:  "1:500660434683:web:2f48c5e87264a02f7d0b3c "
};
// 🔹 Inicialización
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);
let firebaseDisponible = true;
// 🔹 Colecciones del s istema de autenticación
const COLECCIONES_AUTH = {
codigos:  "codigos_docentes ",
contrasenas:  "contrasenas_docentes ",
huellas:  "huellas_equipo ",
asignaciones:  "asignaciones_completas ",
config:  "config_sistema ",
estudiantes:  "estudiantes " // ✅ Nueva colección para estudiantes
};
// ======================================================
// 👤 GESTIÓN DE USUARIOS / PROFESORES (General)
// =========================== ===========================
export async function guardarUsuario(uid, datosUsuario) {
try {
await setDoc(doc(db,  "usuarios ", uid), {
uid: uid,
...datosUsuario,
fechaCreacion: new Date()
});
console.log( `✅ Usuario guardado en Firestore: ${uid}` );
return true;
} catch (error) {
console.error('❌ Error guardando usuario:', error);
return false;
}
}
export async function registrarUsuarioDesdeAdmin(email, contrasena, datosPer sonales) {
try {
const credenciales = await createUserWithEmailAndPassword(auth, email, contrasena);
const uid = credenciales.user.uid;
if (datosPersonales.nombreCompleto) {
await  updateProfile(credenciales.user, {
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
export async function obtenerTod osLosUsuarios() {
try {
const snapshot = await getDocs(collection(db,  "usuarios "));
return snapshot.docs.map(doc = > ({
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
await  deleteDoc(doc(db,  "usuarios ", uid));
console.log( `🗑️ Usuario eliminado: ${uid}` );
return true;
} catch (error) {
console.error('❌ Error eliminando usuario:', error);
return false;
}
}
// ======================================================
// ✅ FUNCIONES DE  SINCRONIZACIÓN PARA LOGIN Y ADMIN
//    AHORA CON CÓDIGO DE ACCESO (en lugar de contraseña)
// ======================================================
// 1️⃣ GUARDAR el código de a cceso en Firebase
export async function guardarContrasenaFirebase(cedula, datos) {
try {
const docRef = doc(db, 'contrasenas_docentes', cedula);
// 📥 DIAGNÓSTICO: Ver qué está lle gando
console.log( "📥 datos completos recibidos: ", datos);
console.log( "🔑 valor de datos.codigoAcceso: ", datos.codigoAcceso,  "| tipo: ", typeof datos.codigoAcceso);
const datosParaGuardar = {
nombre: datos.nombre || '',
codigo: datos.codigo || '',
estado: datos.estado || 'activo',
tieneCodigoAcceso: datos.tieneCo digoAcceso || !!datos.codigoAcceso,
huellaEquipo: datos.huellaEquipo || '',
fechaActualizacion: datos.fechaActualizacion || new Date().toISOString(),
fechaCreacion: datos.fechaCrea cion || new Date().toISOString()
};
console.log( "📦 antes de agregar codigoAcceso: ", datosParaGuardar);
// ✅ Agregar el codigoAcceso si existe (SIN HASHEAR)
if (datos.codigoAcceso) {
datosParaGuardar.codigoAcceso = datos.codigoAcceso;
console.log( "✅ Código de Acceso GUARDADO: ", datos.codigoAcceso);
} else {
console.log( "⚠️ NO se recibió un valor válido para codigoAcceso ");
}
// ✅ Si se envía un último acceso, guardarlo también
if (datos.ultimoAcceso) {
datosParaGuardar.ultimoAcceso = datos.ultimoAcceso;
}
console.log( "📤 enviando a Firebase: ", datosParaGuardar);
await setDoc(docRef, datosParaGuardar, { merge: true });
console.log( `✅ Código de acceso guardado en Firebase para: ${cedula}` );
return { exito: true };
} catch (error) {
console.error('❌ Error guardando código de acceso en Firebase:', error);
throw error;
}
}
// ✅ LEER el código de acceso desde Firebase
 export async function obtenerContrasenaFirebase(cedula) {
try {
const docRef = doc(db, 'contrasenas_docentes', cedula);
const docSnap = await getDoc(docRef);
if (docSnap.exists())  {
return { exito: true, datos: docSnap.data() };
}
return { exito: false, mensaje:  "No encontrado " };
} catch (error) {
console.error('❌ Error leyendo código de acceso desde Firebase:', error);
return { exito: false, error: error.message };
}
}
// 👈 Eliminar docente completo  de todas las colecciones
// ✅ CAMBIO 3: AHORA TAMBIÉN ELIMINA TODOS LOS ESTUDIANTES DEL DOCENTE
export async function eliminarDocenteCompleto(cedula) {
try {
const cedulaLimpia = cedula.trim();
const resultados = [];
// Eliminar de contraseñas_docente s (ahora contiene códigos de acceso)
await deleteDoc(doc(db,  "contrasenas_docentes ", cedulaLimpia));
resultados.push( "códigos de acceso ");
// Eliminar de codigos_docentes
await deleteDoc(doc(db,  "codigos_docentes ", cedulaLimpia));
resultados.push( "códigos ");
// Eliminar de asignaciones_completas
await deleteDoc(doc(db,  "asignaciones_completas ", cedulaLimpia));
resultados.push( "asignaciones ");

// ✅ NUEVO: Buscar y eliminar TODOS los estudiantes cuyo docenteUid sea esta cédula
try {
    const q = query(collection(db, COLECCIONES_AUTH.estudiantes), where("docenteUid", "==", cedulaLimpia));
    const snapshotEstudiantes = await getDocs(q);
    let estudiantesEliminados = 0;
    const promesasBorrado = [];
    snapshotEstudiantes.forEach((docSnap) => {
        promesasBorrado.push(deleteDoc(doc(db, COLECCIONES_AUTH.estudiantes, docSnap.id)));
        estudiantesEliminados++;
    });
    if (promesasBorrado.length > 0) {
        await Promise.all(promesasBorrado);
        console.log(`🗑️ ${estudiantesEliminados} estudiante(s) eliminados de Firebase (pertenecían al docente ${cedulaLimpia})`);
        resultados.push(`${estudiantesEliminados} estudiantes`);
    }
} catch (errorEstudiantes) {
    console.error('⚠️ Error eliminando estudiantes del docente:', errorEstudiantes);
}

console.log( `🗑️ Docente eliminado de Firebase: ${cedulaLimpia}` );
return { exito: true, eliminadoDe: resultados };
} catch (error) {
console.error('❌ Error eliminando docente en Firebase:', error);
return { exito: false, error: error.message } ;
}
}
// 👈 Nueva función para eliminar solo el código de acceso (usada por auth.js)
export async function eliminarContrasenaFirebase(cedula) {
try {
const docRef = doc(db, 'contra senas_docentes', cedula);
await deleteDoc(docRef);
console.log( `🗑️ Código de acceso eliminado de Firebase para: ${cedula}` );
return { exito: true };
} catch (error) {
console.error('❌ Error eliminando código de acceso de Firebase:', error);
throw error;
}
}
// Guardar código de docente en Firebase
exp ort async function guardarCodigoFirebase(cedula, datos) {
try {
const docRef = doc(db, COLECCIONES_AUTH.codigos, cedula);
await setDoc(docRef, {
...datos,
fechaGeneracion: new Date ().toISOString()
}, { merge: true });
console.log('✅ Código guardado en Firebase:', cedula);
return { exito: true };
} catch (error) {
console.error('❌ Error guardando código:', er ror);
return { exito: false, error: error.message };
}
}
// Guardar asignaciones en Firebase
export async function guardarAsignacionesFirebase(cedula, asignaciones) {
try {
const d ocRef = doc(db, COLECCIONES_AUTH.asignaciones, cedula);
await setDoc(docRef, {
asignaciones: asignaciones,
fechaActualizacion: new Date().toISOString()
}, { merge: true });
console .log('✅ Asignaciones guardadas en Firebase:', cedula);
return { exito: true };
} catch (error) {
console.error('❌ Error guardando asignaciones:', error);
return { exito: false, err or: error.message };
}
}
// 2️⃣ CARGAR los códigos de acceso desde Firebase al localStorage
export async function cargarContrasenasDesdeFirebase() {
try {
const snapshot = await ge tDocs(collection(db, 'contrasenas_docentes'));
const contrasenas = [];
snapshot.forEach((doc) = > {
contrasenas.push({
cedula: doc.id,
...doc.data()
});
});
localStorage.setItem('minerd_contrasenas_docentes', JSON.stringify(contrasenas));
console.log( `✅ Cargados ${contrasenas.length} códigos de acceso desde Firebase` );
return contrasenas;
} catch (error) {
console.error('❌ Error cargando códigos de acceso:', error);
return [];
}
}
// Cargar todos los datos desde Firebase al iniciar
// ✅ CAMBIO 2: AHORA TAMBIÉN CARGA TODOS LOS ESTUDIANTES
export asyn c function cargarDatosInicialesFirebase() {
try {
console.log('🔄 Descargando datos desde Firebase...');
const contrasenasSnap = await getDocs(collection(db, COLECCIONES_AUTH.contr asenas));
const contrasenas = contrasenasSnap.docs.map(d = > ({ cedula: d.id, ...d.data() }));
localStorage.setItem('minerd_contrasenas_docentes', JSON.stringify(contrasenas));
console.log( `📥 ${contrasenas.length} códigos de acceso cargados` );

const codigosSnap = await getDocs(collection(db, COLECCIONES_AUTH.codigos));
const codigos = codigosSnap.docs.map(d = > ({ cedula: d.id, ...d.data() }));
localStorage.setItem('minerd_codigos_docentes', JSON.stringify(codigos));
console.log( `📥 ${codigos.length} códigos cargados` );

const asignacionesSnap = await getDocs(collection(db, COLECCIONES_AUTH.asignaciones));
const asignaciones = asignacionesSnap.docs.map(d = > ({ cedula: d.id, ...d.data() }));
localStorage.setItem('minerd_asignaciones_completas', JSON.stringify(asignaciones));
console.log( `📥 ${asignaciones.length} asignaciones cargadas` );

// ✅ NUEVO: Cargar TODOS los estudiantes desde Firebase
try {
    const estudiantesSnap = await getDocs(collection(db, COLECCIONES_AUTH.estudiantes));
    const estudiantes = estudiantesSnap.docs.map(d => ({
        docId: d.id,
        ...d.data()
    }));
    localStorage.setItem('minerd_estudiantes_firebase', JSON.stringify(estudiantes));
    console.log(`📥 ${estudiantes.length} estudiantes cargados desde Firebase`);
} catch (errorEst) {
    console.error('⚠️ Error cargando estudiantes desde Firebase:', errorEst);
}

const bloqueoRef = doc(db, COLECCIONES_AUTH.config, 'estado');
const bloqueoSnap = await getDoc(bloqueoRef);
if (bloqueoSnap.exists()) {
localStorage.setItem('minerd_bloqueo_cam pos', JSON.stringify(bloqueoSnap.data()));
}
console.log('✅ TODOS los datos sincronizados con Firebase');
return { exito: true };
} catch (error) {
console.error('❌ Error cargando  datos de Firebase:', error);
return { exito: false, error: error.message };
}
}
// Sincronizar cambios en tiempo real desde Firebase
// ✅ CAMBIO 1: AHORA TAMBIÉN ESCUCHA CAMBIOS EN LA COLECCIÓN "estudiantes"
export function escucharCambiosFirebase() {
onS napshot(collection(db, COLECCIONES_AUTH.contrasenas), (snapshot) = > {
const datos = snapshot.docs.map(d = > ({ cedula: d.id, ...d.data() }));
localStorage.setItem('minerd_contrasenas_docentes', JSON.stringify(datos));
console.log('🔄 Códigos de acceso actualizados desde Firebase');
}); 
onSnapshot(collection(db, COLECCIONES_AUTH.codigos), (snapshot) = > {
const datos = snapshot.docs.map(d = > ({ cedula: d.id, ...d.data() }));
localStorage.setItem('minerd_codigos_docentes', JSON.stringify(datos));
console.log('🔄 Códigos actualizados desde Firebase');
});
onSnapshot(co llection(db, COLECCIONES_AUTH.asignaciones), (snapshot) = > {
const datos = snapshot.docs.map(d = > ({ cedula: d.id, ...d.data() }));
localStorage.setItem('minerd_asignaciones_completas', JSON.stringify(datos));
console.log('🔄 Asignaciones actualizadas desde Firebase');
});
on Snapshot(doc(db, COLECCIONES_AUTH.config, 'estado'), (docSnap) = > {
if (docSnap.exists()) {
localStorage.setItem('minerd_bloqueo_campos', JSON.stringify(docSnap.data()));
console.log('🔄 Estado de sistema actualizado');
}
});

// ✅ NUEVO: Escuchar cambios en la colección "estudiantes" en tiempo real
onSnapshot(collection(db, COLECCIONES_AUTH.estudiantes), (snapshot) => {
    const datos = snapshot.docs.map(d => ({
        docId: d.id,
        ...d.data()
    }));
    localStorage.setItem('minerd_estudiantes_firebase', JSON.stringify(datos));
    console.log(`🔄 Estudiantes actualizados desde Firebase (${datos.length} documentos)`);
    // Emitir evento para que otras páginas (formulario, listado, etc.) se actualicen
    try {
        document.dispatchEvent(new CustomEvent('estudiantesFirebaseActualizados', {
            detail: { timestamp: Date.now(), total: datos.length }
        }));
        localStorage.setItem('estudiantesFirebaseTimestamp', Date.now().toString());
    } catch (e) {}
});
}
// ======================================================
// ✅ NUEVAS FUNCIONES: GESTIÓN DE ESTUDIANTES POR GRADO
// ======================================================
/**
Guarda la lista completa de estudiantes de un grado/sección/tanda en Firebase.
ID del documento: "grado|seccion|tanda"
*/
export async function guardarEstudiantesFirebase(grado, seccion, tanda, listaEstudiantes) {
try {
// Generar clave única
const g = (grado || '').trim();
const s = (seccion || '').trim();
const t = (tanda || '').trim();
const docId = `${g}|${s}|${t}`;
 if (!g) {
      console.warn('⚠️ No se puede guardar estudiantes sin grado definido');
      return { exito: false, mensaje: 'Grado requerido' };
  }
  const docRef = doc(db, COLECCIONES_AUTH.estudiantes, docId);
  // Obtener sesión para saber quién guarda
  let docenteUid = 'anonimo';
  try {
      const sesionData = localStorage.getItem('minerd_session_activa');
      if (sesionData) {
          const sesion = JSON.parse(sesionData);
          if (sesion && sesion.cedula) docenteUid = sesion.cedula;
      }
  } catch (e) {}
  const datosParaGuardar = {
      grado: g,
      seccion: s,
      tanda: t,
      estudiantes: listaEstudiantes || [],
      docenteUid: docenteUid,
      fechaActualizacion: new Date().toISOString()
  };
  await setDoc(docRef, datosParaGuardar, { merge: true });
  console.log(`✅ Estudiantes guardados en Firebase: ${docId} (${listaEstudiantes ? listaEstudiantes.length : 0} estudiantes)`);
  return { exito: true };
} catch (error) {
console.error('❌ Error guardando estudiantes en Firebase:', error);
return { exito: false, error: error.message };
}
}
/**
Carga los estudiantes de un grado/sección/tanda desde Firebase.
*/
export async function cargarEstudiantesFirebase(grado, seccion, tanda) {
try {
const g = (grado || '').trim();
const s = (seccion || '').trim();
const t = (tanda || '').trim();
const docId = `${g}|${s}|${t}`;
 if (!g) {
     return { exito: false, mensaje: 'Grado requerido' };
 }
 const docRef = doc(db, COLECCIONES_AUTH.estudiantes, docId);
 const docSnap = await getDoc(docRef);
 if (docSnap.exists()) {
     console.log(`✅ Estudiantes cargados desde Firebase: ${docId}`);
     return { exito: true, datos: docSnap.data() };
 } else {
     console.log(`ℹ️ No hay estudiantes en Firebase para: ${docId}`);
     return { exito: false, mensaje: 'No encontrado' };
 }
} catch (error) {
console.error('❌ Error cargando estudiantes desde Firebase:', error);
return { exito: false, error: error.message };
}
}
// ======================================================
// 🌐 DEJAR TODO DISPONIBLE GLOBALMENTE (window)
// ======================================================
if (typeof window !== 'undefined') {
window.db = db;
window.auth = auth;
window.doc = doc;
window.getDoc = getDoc;
window.setDoc = setDoc;
window.getDocs = getDocs;
window.deleteDoc = deleteDoc;
window.onSnapshot = onSnapshot;
window.query = query;
window.where = where;
window.guardarContrasenaFirebase = guardarContrasenaFirebase;
window.obtenerContrasenaFirebase = obtenerContrasenaFirebase;
window.eliminarDocenteCompleto = eliminarDocenteCompleto;
window.eliminarContrasenaFirebase = eliminarContrasenaFirebase;
window.cargarContrasenasDesdeFirebase = cargarContrasenasDesdeFirebase;
window.guardarCodigoFirebase = guardarCodigoFirebase;
window.guardarAsignacionesFirebase = guardarAsignacionesFirebase;
window.cargarDatosInicialesFirebase = cargarDatosInicialesFirebase;
window.escucharCambiosFirebase = escucharCambiosFirebase;
// ✅ Exponer nuevas funciones de estudiantes
window.guardarEstudiantesFirebase = guardarEstudiantesFirebase;
window.cargarEstudiantesFirebase = cargarEstudiantesFirebase;
console.log('✅ Módulo de Firebase cargado y funciones expuestas en window');
}
// 🔹 Exportaciones básicas
export {
db, auth, firebaseDisponible, onAuthStateChanged,
collection, doc, setDoc, getDoc, addDoc, getDocs, deleteDoc, onSnapshot, updateDoc, query, where,
createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, updateProfile,
COLECCIONES_AUTH
};