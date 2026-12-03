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
    config: "config_sistema"
};

// 🔹 Exportaciones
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
// 👤 GESTIÓN DE USUARIOS / PROFESORES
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
// 🔐 FUNCIONES PARA AUTENTICACIÓN DE DOCENTES (AUTH)
// ======================================================

// 🔹 Guardar código generado en Firebase
export async function guardarCodigoFirebase(codigoData) {
    try {
        await setDoc(doc(db, COLECCIONES_AUTH.codigos, codigoData.codigo), {
            codigo: codigoData.codigo,
            cedula: codigoData.cedula,
            nombre: codigoData.nombre,
            fechaGeneracion: codigoData.fechaGeneracion || new Date().toISOString(),
            fechaUso: codigoData.fechaUso || null,
            estado: codigoData.estado || 'activo',
            huellaEquipo: codigoData.huellaEquipo || '',
            correlativo: codigoData.correlativo || 0
        });
        console.log(`✅ Código guardado en Firebase: ${codigoData.codigo}`);
        return true;
    } catch (e) {
        console.error('❌ Error guardando código:', e);
        return false;
    }
}

// 🔹 Actualizar código en Firebase
export async function actualizarCodigoFirebase(codigo, cambios) {
    try {
        await updateDoc(doc(db, COLECCIONES_AUTH.codigos, codigo), {
            ...cambios,
            fechaActualizacion: new Date().toISOString()
        });
        return true;
    } catch (e) {
        console.error('❌ Error actualizando código:', e);
        return false;
    }
}

// 🔹 Eliminar código de Firebase
export async function eliminarCodigoFirebase(codigo) {
    try {
        await deleteDoc(doc(db, COLECCIONES_AUTH.codigos, codigo));
        return true;
    } catch (e) {
        console.error('❌ Error eliminando código:', e);
        return false;
    }
}

// 🔹 Guardar contraseña en Firebase
export async function guardarContrasenaFirebase(cedula, data) {
    try {
        await setDoc(doc(db, COLECCIONES_AUTH.contrasenas, cedula), {
            cedula: cedula,
            ...data,
            fechaActualizacion: new Date().toISOString()
        }, { merge: true });
        console.log(`✅ Contraseña guardada en Firebase: ${cedula}`);
        return true;
    } catch (e) {
        console.error('❌ Error guardando contraseña:', e);
        return false;
    }
}

// 🔹 Eliminar contraseña de Firebase
export async function eliminarContrasenaFirebase(cedula) {
    try {
        await deleteDoc(doc(db, COLECCIONES_AUTH.contrasenas, cedula));
        return true;
    } catch (e) {
        console.error('❌ Error eliminando contraseña:', e);
        return false;
    }
}

// 🔹 Guardar huella en Firebase
export async function guardarHuellaFirebase(cedula, huella) {
    try {
        const ref = doc(db, COLECCIONES_AUTH.huellas, cedula);
        const snap = await getDoc(ref);
        let huellas = [];
        if (snap.exists()) {
            huellas = snap.data().huellas || [];
        }
        if (!huellas.includes(huella)) {
            huellas.push(huella);
        }
        await setDoc(ref, {
            cedula: cedula,
            huellas: huellas,
            fechaActualizacion: new Date().toISOString()
        }, { merge: true });
        return true;
    } catch (e) {
        console.error('❌ Error guardando huella:', e);
        return false;
    }
}

// 🔹 Guardar asignaciones en Firebase
export async function guardarAsignacionesFirebase(cedula, asignaciones) {
    try {
        await setDoc(doc(db, COLECCIONES_AUTH.asignaciones, cedula), {
            cedula: cedula,
            asignaciones: asignaciones || [],
            fechaActualizacion: new Date().toISOString()
        }, { merge: true });
        return true;
    } catch (e) {
        console.error('❌ Error guardando asignaciones:', e);
        return false;
    }
}

// 🔹 Eliminar asignaciones de Firebase
export async function eliminarAsignacionesFirebase(cedula) {
    try {
        await deleteDoc(doc(db, COLECCIONES_AUTH.asignaciones, cedula));
        return true;
    } catch (e) {
        console.error('❌ Error eliminando asignaciones:', e);
        return false;
    }
}

// 🔹 Incrementar correlativo en Firebase
export async function incrementarCorrelativoFirebase() {
    try {
        const ref = doc(db, COLECCIONES_AUTH.config, "correlativo");
        const snap = await getDoc(ref);
        let valor = 0;
        if (snap.exists()) {
            valor = snap.data().valor || 0;
        }
        valor++;
        await setDoc(ref, {
            valor: valor,
            fechaActualizacion: new Date().toISOString()
        });
        return valor;
    } catch (e) {
        console.error('❌ Error incrementando correlativo:', e);
        return parseInt(localStorage.getItem('minerd_correlativo_actual') || '0') + 1;
    }
}

// 🔹 Cargar TODOS los datos iniciales desde Firebase
export async function cargarDatosInicialesFirebase() {
    try {
        // Códigos
        const codigosSnap = await getDocs(collection(db, COLECCIONES_AUTH.codigos));
        const codigos = codigosSnap.docs.map(d => d.data());
        localStorage.setItem('minerd_codigos_docentes', JSON.stringify(codigos));
        console.log(`📥 ${codigos.length} códigos cargados desde Firebase`);

        // Contraseñas
        const contrasenasSnap = await getDocs(collection(db, COLECCIONES_AUTH.contrasenas));
        const contrasenas = contrasenasSnap.docs.map(d => d.data());
        localStorage.setItem('minerd_contrasenas_docentes', JSON.stringify(contrasenas));
        console.log(`📥 ${contrasenas.length} contraseñas cargadas desde Firebase`);

        // Huellas
        const huellasSnap = await getDocs(collection(db, COLECCIONES_AUTH.huellas));
        const huellas = {};
        huellasSnap.docs.forEach(d => {
            const data = d.data();
            huellas[data.cedula] = data.huellas || [];
        });
        localStorage.setItem('minerd_huellas_equipo', JSON.stringify(huellas));
        console.log(`📥 ${Object.keys(huellas).length} huellas cargadas desde Firebase`);

        // Asignaciones
        const asignacionesSnap = await getDocs(collection(db, COLECCIONES_AUTH.asignaciones));
        const asignaciones = asignacionesSnap.docs.map(d => d.data());
        localStorage.setItem('minerd_asignaciones_completas', JSON.stringify(asignaciones));
        console.log(`📥 ${asignaciones.length} asignaciones cargadas desde Firebase`);

        // Correlativo
        const correlativoSnap = await getDoc(doc(db, COLECCIONES_AUTH.config, "correlativo"));
        if (correlativoSnap.exists()) {
            const valor = correlativoSnap.data().valor || 0;
            localStorage.setItem('minerd_correlativo_actual', valor.toString());
            console.log(`📥 Correlativo: ${valor}`);
        }

        return true;
    } catch (e) {
        console.error('❌ Error cargando datos iniciales:', e);
        return false;
    }
}