// ======================================================
// ARCHIVO ÚNICO DE CONEXIÓN A FIREBASE
// PROYECTO: Registro de Grado Digital RD
// ✅ CÓDIGO DE ACCESO DE 6-15 DÍGITOS
// ✅ Sincronización de Estudiantes por Grado/Sección/Tanda
// ✅ NUEVO: Sincronización de PORTADAS por docente
// ✅ NUEVO: Sincronización de BOLETINES por docente
// ✅ NUEVO: Eliminación completa de docentes en TODAS las colecciones
// ✅ NUEVO: INTEGRACIÓN CON FIREBASE STORAGE PARA FOTOS
// ======================================================
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import {
    getFirestore, collection, doc, setDoc, getDoc, getDocs,
    deleteDoc, onSnapshot, addDoc, updateDoc, query, where
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import {
    getAuth, onAuthStateChanged,
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    updateProfile
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
// ✅ IMPORTAR FIREBASE STORAGE
import {
    getStorage, ref, uploadBytes, getDownloadURL, deleteObject
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-storage.js";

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
// ✅ INICIALIZAR STORAGE
const storage = getStorage(app);

let firebaseDisponible = true;

// 🔹 Colecciones del sistema (TODAS las que necesita Francisco)
const COLECCIONES_AUTH = {
    codigos: "codigos_docentes",
    contrasenas: "contrasenas_docentes",
    huellas: "huellas_equipo",
    asignaciones: "asignaciones_completas",
    config: "config_sistema",
    estudiantes: "estudiantes",
    portadas: "portadas_docentes",       // ✅ NUEVA: portada por docente
    boletines: "boletines_docentes"      // ✅ NUEVA: boletines por docente
};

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
export async function guardarContrasenaFirebase(cedula, datos) {
    try {
        const docRef = doc(db, 'contrasenas_docentes', cedula);
        console.log("📥 datos completos recibidos: ", datos);
        console.log("🔑 valor de datos.codigoAcceso: ", datos.codigoAcceso, "| tipo: ", typeof datos.codigoAcceso);

        const datosParaGuardar = {
            nombre: datos.nombre || '',
            codigo: datos.codigo || '',
            estado: datos.estado || 'activo',
            tieneCodigoAcceso: datos.tieneCodigoAcceso || !!datos.codigoAcceso,
            huellaEquipo: datos.huellaEquipo || '',
            fechaActualizacion: datos.fechaActualizacion || new Date().toISOString(),
            fechaCreacion: datos.fechaCreacion || new Date().toISOString()
        };

        console.log("📦 antes de agregar codigoAcceso: ", datosParaGuardar);

        if (datos.codigoAcceso) {
            datosParaGuardar.codigoAcceso = datos.codigoAcceso;
            console.log("✅ Código de Acceso GUARDADO: ", datos.codigoAcceso);
        } else {
            console.log("⚠️ NO se recibió un valor válido para codigoAcceso");
        }

        if (datos.ultimoAcceso) {
            datosParaGuardar.ultimoAcceso = datos.ultimoAcceso;
        }

        // ✅ NUEVO: Guardar contraseña alternativa si viene
        if (datos.contrasenaAlternativa !== undefined) {
            datosParaGuardar.contrasenaAlternativa = datos.contrasenaAlternativa;
            datosParaGuardar.tieneContrasenaAlternativa = !!datos.contrasenaAlternativa;
        }

        console.log("📤 enviando a Firebase: ", datosParaGuardar);
        await setDoc(docRef, datosParaGuardar, { merge: true });
        console.log(`✅ Código de acceso guardado en Firebase para: ${cedula}`);
        return { exito: true };
    } catch (error) {
        console.error('❌ Error guardando código de acceso en Firebase:', error);
        throw error;
    }
}

export async function obtenerContrasenaFirebase(cedula) {
    try {
        const docRef = doc(db, 'contrasenas_docentes', cedula);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            return { exito: true, datos: docSnap.data() };
        }
        return { exito: false, mensaje: "No encontrado" };
    } catch (error) {
        console.error('❌ Error leyendo código de acceso desde Firebase:', error);
        return { exito: false, error: error.message };
    }
}

// ======================================================
// 👈 ELIMINAR DOCENTE COMPLETO DE TODAS LAS COLECCIONES
// ✅ AHORA ELIMINA DE: contraseñas, códigos, asignaciones,
//    huellas, estudiantes, portadas Y boletines
// ======================================================
export async function eliminarDocenteCompleto(cedula) {
    try {
        const cedulaLimpia = cedula.trim();
        const resultados = [];

        // 1. Eliminar de contraseñas_docentes
        await deleteDoc(doc(db, "contrasenas_docentes", cedulaLimpia));
        resultados.push("códigos de acceso");

        // 2. Eliminar de codigos_docentes
        await deleteDoc(doc(db, "codigos_docentes", cedulaLimpia));
        resultados.push("códigos");

        // 3. Eliminar de asignaciones_completas
        await deleteDoc(doc(db, "asignaciones_completas", cedulaLimpia));
        resultados.push("asignaciones");

        // 4. ✅ NUEVO: Eliminar huellas de equipo de este docente
        try {
            const docHuellaRef = doc(db, COLECCIONES_AUTH.huellas, cedulaLimpia);
            const docHuellaSnap = await getDoc(docHuellaRef);
            if (docHuellaSnap.exists()) {
                await deleteDoc(docHuellaRef);
                resultados.push("huellas de equipo");
            }
        } catch (errHuella) {
            console.warn('⚠️ No se pudo eliminar huella en Firebase:', errHuella);
        }

        // 5. ✅ NUEVO: Eliminar TODOS los estudiantes de este docente
        try {
            const qEstudiantes = query(collection(db, COLECCIONES_AUTH.estudiantes), where("docenteUid", "==", cedulaLimpia));
            const snapshotEstudiantes = await getDocs(qEstudiantes);
            let estudiantesEliminados = 0;
            const promesasBorradoEst = [];
            snapshotEstudiantes.forEach((docSnap) => {
                promesasBorradoEst.push(deleteDoc(doc(db, COLECCIONES_AUTH.estudiantes, docSnap.id)));
                estudiantesEliminados++;
            });
            if (promesasBorradoEst.length > 0) {
                await Promise.all(promesasBorradoEst);
                console.log(`🗑️ ${estudiantesEliminados} documento(s) de estudiantes eliminados (docente ${cedulaLimpia})`);
                resultados.push(`${estudiantesEliminados} grupos de estudiantes`);
            }
        } catch (errorEstudiantes) {
            console.error('⚠️ Error eliminando estudiantes del docente:', errorEstudiantes);
        }

        // 6. ✅ NUEVO: Eliminar portada del docente
        try {
            const docPortadaRef = doc(db, COLECCIONES_AUTH.portadas, cedulaLimpia);
            const docPortadaSnap = await getDoc(docPortadaRef);
            if (docPortadaSnap.exists()) {
                await deleteDoc(docPortadaRef);
                resultados.push("portada");
            }
        } catch (errPortada) {
            console.warn('⚠️ No se pudo eliminar portada en Firebase:', errPortada);
        }

        // 7. ✅ NUEVO: Eliminar boletines del docente
        try {
            const docBoletinRef = doc(db, COLECCIONES_AUTH.boletines, cedulaLimpia);
            const docBoletinSnap = await getDoc(docBoletinRef);
            if (docBoletinSnap.exists()) {
                await deleteDoc(docBoletinRef);
                resultados.push("boletines");
            }
        } catch (errBoletin) {
            console.warn('⚠️ No se pudo eliminar boletines en Firebase:', errBoletin);
        }

        console.log(`🗑️ Docente eliminado COMPLETAMENTE de Firebase: ${cedulaLimpia}`);
        return { exito: true, eliminadoDe: resultados };
    } catch (error) {
        console.error('❌ Error eliminando docente en Firebase:', error);
        return { exito: false, error: error.message };
    }
}

export async function eliminarContrasenaFirebase(cedula) {
    try {
        const docRef = doc(db, 'contrasenas_docentes', cedula);
        await deleteDoc(docRef);
        console.log(`🗑️ Código de acceso eliminado de Firebase para: ${cedula}`);
        return { exito: true };
    } catch (error) {
        console.error('❌ Error eliminando código de acceso de Firebase:', error);
        throw error;
    }
}

export async function guardarCodigoFirebase(cedula, datos) {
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

export async function guardarAsignacionesFirebase(cedula, asignaciones) {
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

export async function cargarContrasenasDesdeFirebase() {
    try {
        const snapshot = await getDocs(collection(db, 'contrasenas_docentes'));
        const contrasenas = [];
        snapshot.forEach((doc) => {
            contrasenas.push({
                cedula: doc.id,
                ...doc.data()
            });
        });
        localStorage.setItem('minerd_contrasenas_docentes', JSON.stringify(contrasenas));
        console.log(`✅ Cargados ${contrasenas.length} códigos de acceso desde Firebase`);
        return contrasenas;
    } catch (error) {
        console.error('❌ Error cargando códigos de acceso:', error);
        return [];
    }
}

// ======================================================
// ✅ CARGAR TODOS LOS DATOS DESDE FIREBASE AL INICIAR
//    AHORA INCLUYE: portadas, boletines y estudiantes
// ======================================================
export async function cargarDatosInicialesFirebase() {
    try {
        console.log('🔄 Descargando datos desde Firebase...');

        // 1. Contraseñas / códigos de acceso
        const contrasenasSnap = await getDocs(collection(db, COLECCIONES_AUTH.contrasenas));
        const contrasenas = contrasenasSnap.docs.map(d => ({ cedula: d.id, ...d.data() }));
        localStorage.setItem('minerd_contrasenas_docentes', JSON.stringify(contrasenas));
        console.log(`📥 ${contrasenas.length} códigos de acceso cargados`);

        // 2. Códigos
        const codigosSnap = await getDocs(collection(db, COLECCIONES_AUTH.codigos));
        const codigos = codigosSnap.docs.map(d => ({ cedula: d.id, ...d.data() }));
        localStorage.setItem('minerd_codigos_docentes', JSON.stringify(codigos));
        console.log(`📥 ${codigos.length} códigos cargados`);

        // 3. Asignaciones
        const asignacionesSnap = await getDocs(collection(db, COLECCIONES_AUTH.asignaciones));
        const asignaciones = asignacionesSnap.docs.map(d => ({ cedula: d.id, ...d.data() }));
        localStorage.setItem('minerd_asignaciones_completas', JSON.stringify(asignaciones));
        console.log(`📥 ${asignaciones.length} asignaciones cargadas`);

        // 4. ✅ NUEVO: Estudiantes (por grupo)
        try {
            const estudiantesSnap = await getDocs(collection(db, COLECCIONES_AUTH.estudiantes));
            const estudiantes = estudiantesSnap.docs.map(d => ({
                docId: d.id,
                ...d.data()
            }));
            localStorage.setItem('minerd_estudiantes_firebase', JSON.stringify(estudiantes));
            console.log(`📥 ${estudiantes.length} grupos de estudiantes cargados`);
        } catch (errorEst) {
            console.error('⚠️ Error cargando estudiantes desde Firebase:', errorEst);
        }

        // 5. ✅ NUEVO: Portadas (una por docente, docId = cédula)
        try {
            const portadasSnap = await getDocs(collection(db, COLECCIONES_AUTH.portadas));
            const portadas = portadasSnap.docs.map(d => ({
                cedula: d.id,
                ...d.data()
            }));
            localStorage.setItem('minerd_portadas_firebase', JSON.stringify(portadas));
            console.log(`📥 ${portadas.length} portadas cargadas`);
        } catch (errorPort) {
            console.error('⚠️ Error cargando portadas desde Firebase:', errorPort);
        }

        // 6. ✅ NUEVO: Boletines (uno por docente, docId = cédula)
        try {
            const boletinesSnap = await getDocs(collection(db, COLECCIONES_AUTH.boletines));
            const boletines = boletinesSnap.docs.map(d => ({
                cedula: d.id,
                ...d.data()
            }));
            localStorage.setItem('minerd_boletines_firebase', JSON.stringify(boletines));
            console.log(`📥 ${boletines.length} boletines cargados`);
        } catch (errorBol) {
            console.error('⚠️ Error cargando boletines desde Firebase:', errorBol);
        }

        // 7. Huellas de equipo
        try {
            const huellasSnap = await getDocs(collection(db, COLECCIONES_AUTH.huellas));
            const huellas = {};
            huellasSnap.docs.forEach(d => {
                huellas[d.id] = d.data();
            });
            localStorage.setItem('minerd_huellas_equipo', JSON.stringify(huellas));
            console.log(`📥 ${Object.keys(huellas).length} huellas cargadas`);
        } catch (errorHue) {
            console.error('⚠️ Error cargando huellas desde Firebase:', errorHue);
        }

        // 8. Bloqueo de sistema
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

// ======================================================
// ✅ ESCUCHAR CAMBIOS EN TIEMPO REAL (onSnapshot)
//    AHORA INCLUYE: portadas, boletines, estudiantes
// ======================================================
export function escucharCambiosFirebase() {
    // Contraseñas
    onSnapshot(collection(db, COLECCIONES_AUTH.contrasenas), (snapshot) => {
        const datos = snapshot.docs.map(d => ({ cedula: d.id, ...d.data() }));
        localStorage.setItem('minerd_contrasenas_docentes', JSON.stringify(datos));
        console.log('🔄 Códigos de acceso actualizados desde Firebase');

        // ✅ COMPROBAR SI EL DOCENTE ACTUAL FUE ELIMINADO
        try {
            const sesionActual = localStorage.getItem('minerd_session_activa');
            if (sesionActual) {
                const sesion = JSON.parse(sesionActual);
                const existe = datos.some(docente => docente.cedula === sesion.cedula);

                if (!existe) {
                    console.log('🚨 ESTE DOCENTE FUE ELIMINADO DESDE EL ADMINISTRADOR, CERRANDO SESIÓN...');
                    localStorage.removeItem('minerd_session_activa');
                    window.location.href = 'index.html';
                }

                document.dispatchEvent(new CustomEvent('contrasenasFirebaseActualizadas', {
                    detail: { timestamp: Date.now(), total: datos.length }
                }));
            }
        } catch (e) {
            console.error('Error comprobando sesión:', e);
        }
    }); 

    // Códigos
    onSnapshot(collection(db, COLECCIONES_AUTH.codigos), (snapshot) => {
        const datos = snapshot.docs.map(d => ({ cedula: d.id, ...d.data() }));
        localStorage.setItem('minerd_codigos_docentes', JSON.stringify(datos));
        console.log('🔄 Códigos actualizados desde Firebase');
    });

    // Asignaciones
    onSnapshot(collection(db, COLECCIONES_AUTH.asignaciones), (snapshot) => {
        const datos = snapshot.docs.map(d => ({ cedula: d.id, ...d.data() }));
        localStorage.setItem('minerd_asignaciones_completas', JSON.stringify(datos));
        console.log('🔄 Asignaciones actualizadas desde Firebase');
    });

    // Bloqueo del sistema
    onSnapshot(doc(db, COLECCIONES_AUTH.config, 'estado'), (docSnap) => {
        if (docSnap.exists()) {
            localStorage.setItem('minerd_bloqueo_campos', JSON.stringify(docSnap.data()));
            console.log('🔄 Estado de sistema actualizado');
        }
    });

    // ✅ NUEVO: Estudiantes
    onSnapshot(collection(db, COLECCIONES_AUTH.estudiantes), (snapshot) => {
        const datos = snapshot.docs.map(d => ({
            docId: d.id,
            ...d.data()
        }));
        localStorage.setItem('minerd_estudiantes_firebase', JSON.stringify(datos));
        console.log(`🔄 Estudiantes actualizados desde Firebase (${datos.length} grupos)`);
        try {
            document.dispatchEvent(new CustomEvent('estudiantesFirebaseActualizados', {
                detail: { timestamp: Date.now(), total: datos.length }
            }));
            localStorage.setItem('estudiantesFirebaseTimestamp', Date.now().toString());
        } catch (e) {}
    });

    // ✅ NUEVO: Portadas (una por docente)
    onSnapshot(collection(db, COLECCIONES_AUTH.portadas), (snapshot) => {
        const datos = snapshot.docs.map(d => ({
            cedula: d.id,
            ...d.data()
        }));
        localStorage.setItem('minerd_portadas_firebase', JSON.stringify(datos));
        console.log(`🔄 Portadas actualizadas desde Firebase (${datos.length} docentes)`);
        try {
            document.dispatchEvent(new CustomEvent('portadasFirebaseActualizadas', {
                detail: { timestamp: Date.now(), total: datos.length }
            }));
        } catch (e) {}
    });

    // ✅ NUEVO: Boletines (uno por docente)
    onSnapshot(collection(db, COLECCIONES_AUTH.boletines), (snapshot) => {
        const datos = snapshot.docs.map(d => ({
            cedula: d.id,
            ...d.data()
        }));
        localStorage.setItem('minerd_boletines_firebase', JSON.stringify(datos));
        console.log(`🔄 Boletines actualizados desde Firebase (${datos.length} docentes)`);
        try {
            document.dispatchEvent(new CustomEvent('boletinesFirebaseActualizados', {
                detail: { timestamp: Date.now(), total: datos.length }
            }));
        } catch (e) {}
    });

    // ✅ NUEVO: Huellas de equipo
    onSnapshot(collection(db, COLECCIONES_AUTH.huellas), (snapshot) => {
        const huellas = {};
        snapshot.docs.forEach(d => {
            huellas[d.id] = d.data();
        });
        localStorage.setItem('minerd_huellas_equipo', JSON.stringify(huellas));
        console.log(`🔄 Huellas actualizadas desde Firebase`);
    });
}

// ======================================================
// ✅ NUEVAS FUNCIONES: PORTADAS POR DOCENTE
// ======================================================
export async function guardarPortadaFirebase(cedulaDocente, datosPortada) {
    try {
        const cedulaLimpia = (cedulaDocente || '').trim();
        if (!cedulaLimpia) {
            console.warn('⚠️ No se puede guardar portada sin cédula de docente');
            return { exito: false, mensaje: 'Cédula requerida' };
        }
        const docRef = doc(db, COLECCIONES_AUTH.portadas, cedulaLimpia);
        const datosParaGuardar = {
            cedula: cedulaLimpia,
            datos: datosPortada || {},
            fechaActualizacion: new Date().toISOString()
        };
        await setDoc(docRef, datosParaGuardar, { merge: true });
        console.log(`✅ Portada guardada en Firebase para docente: ${cedulaLimpia}`);
        return { exito: true };
    } catch (error) {
        console.error('❌ Error guardando portada en Firebase:', error);
        return { exito: false, error: error.message };
    }
}

export async function cargarPortadaFirebase(cedulaDocente) {
    try {
        const cedulaLimpia = (cedulaDocente || '').trim();
        if (!cedulaLimpia) {
            return { exito: false, mensaje: 'Cédula requerida' };
        }
        const docRef = doc(db, COLECCIONES_AUTH.portadas, cedulaLimpia);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            console.log(`✅ Portada cargada desde Firebase para: ${cedulaLimpia}`);
            return { exito: true, datos: docSnap.data() };
        } else {
            console.log(`ℹ️ No hay portada en Firebase para: ${cedulaLimpia} (docente nuevo, portada vacía)`);
            return { exito: false, mensaje: 'No encontrado' };
        }
    } catch (error) {
        console.error('❌ Error cargando portada desde Firebase:', error);
        return { exito: false, error: error.message };
    }
}

// ======================================================
// ✅ NUEVAS FUNCIONES: BOLETINES POR DOCENTE
// ======================================================
export async function guardarBoletinFirebase(cedulaDocente, datosBoletin) {
    try {
        const cedulaLimpia = (cedulaDocente || '').trim();
        if (!cedulaLimpia) {
            console.warn('⚠️ No se puede guardar boletín sin cédula de docente');
            return { exito: false, mensaje: 'Cédula requerida' };
        }
        const docRef = doc(db, COLECCIONES_AUTH.boletines, cedulaLimpia);
        const datosParaGuardar = {
            cedula: cedulaLimpia,
            datos: datosBoletin || {},
            fechaActualizacion: new Date().toISOString()
        };
        await setDoc(docRef, datosParaGuardar, { merge: true });
        console.log(`✅ Boletín guardado en Firebase para docente: ${cedulaLimpia}`);
        return { exito: true };
    } catch (error) {
        console.error('❌ Error guardando boletín en Firebase:', error);
        return { exito: false, error: error.message };
    }
}

export async function cargarBoletinFirebase(cedulaDocente) {
    try {
        const cedulaLimpia = (cedulaDocente || '').trim();
        if (!cedulaLimpia) {
            return { exito: false, mensaje: 'Cédula requerida' };
        }
        const docRef = doc(db, COLECCIONES_AUTH.boletines, cedulaLimpia);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            console.log(`✅ Boletín cargado desde Firebase para: ${cedulaLimpia}`);
            return { exito: true, datos: docSnap.data() };
        } else {
            console.log(`ℹ️ No hay boletín en Firebase para: ${cedulaLimpia} (docente nuevo, boletín vacío)`);
            return { exito: false, mensaje: 'No encontrado' };
        }
    } catch (error) {
        console.error('❌ Error cargando boletín desde Firebase:', error);
        return { exito: false, error: error.message };
    }
}

// ======================================================
// ✅ NUEVAS FUNCIONES: HUELLAS DE EQUIPO POR DOCENTE
// ======================================================
export async function guardarHuellasFirebase(cedulaDocente, listaHuellas) {
    try {
        const cedulaLimpia = (cedulaDocente || '').trim();
        if (!cedulaLimpia) {
            return { exito: false, mensaje: 'Cédula requerida' };
        }
        const docRef = doc(db, COLECCIONES_AUTH.huellas, cedulaLimpia);
        await setDoc(docRef, {
            cedula: cedulaLimpia,
            huellas: listaHuellas || [],
            fechaActualizacion: new Date().toISOString()
        }, { merge: true });
        console.log(`✅ Huellas guardadas en Firebase para: ${cedulaLimpia}`);
        return { exito: true };
    } catch (error) {
        console.error('❌ Error guardando huellas en Firebase:', error);
        return { exito: false, error: error.message };
    }
}

// ======================================================
// ✅ GESTIÓN DE ESTUDIANTES POR GRADO (ESQUEMA UNIFICADO)
// ======================================================
export async function guardarEstudiantesFirebase(grado, seccion, tanda, listaEstudiantes) {
    try {
        const g = (grado || '').trim();
        const s = (seccion || '').trim();
        const t = (tanda || '').trim();
        const docId = `${g}|${s}|${t}`;
        if (!g) {
            console.warn('⚠️ No se puede guardar estudiantes sin grado definido');
            return { exito: false, mensaje: 'Grado requerido' };
        }
        const docRef = doc(db, COLECCIONES_AUTH.estudiantes, docId);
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
        return { exito: true, docId: docId };
    } catch (error) {
        console.error('❌ Error guardando estudiantes en Firebase:', error);
        return { exito: false, error: error.message };
    }
}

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
// ✅ NUEVAS FUNCIONES: FIREBASE STORAGE (FOTOS)
// ======================================================

/**
 * Sube una imagen (File o Base64) a Firebase Storage.
 * @param {File|string} archivo - El archivo File o string Base64
 * @param {string} ruta - Ruta dentro de Storage (ej: 'fotos_estudiantes/uid.jpg')
 */
export async function subirFotoAFirebase(archivo, ruta) {
    try {
        if (!archivo) throw new Error("No hay archivo para subir");
        
        let blob;
        // Si es base64, convertir a Blob
        if (typeof archivo === 'string' && archivo.startsWith('data:image')) {
            const response = await fetch(archivo);
            blob = await response.blob();
        } else if (archivo instanceof File) {
            blob = archivo;
        } else {
            throw new Error("Formato de archivo no soportado");
        }

        const storageRef = ref(storage, ruta);
        const snapshot = await uploadBytes(storageRef, blob);
        const downloadURL = await getDownloadURL(snapshot.ref);
        
        console.log(`✅ Foto subida a: ${ruta}`);
        return { exito: true, url: downloadURL };
    } catch (error) {
        console.error('❌ Error subiendo foto:', error);
        return { exito: false, error: error.message };
    }
}

/**
 * Borra una imagen de Firebase Storage usando su URL.
 */
export async function borrarFotoDeFirebase(url) {
    try {
        if (!url) return { exito: true };
        const imageRef = ref(storage, url);
        await deleteObject(imageRef);
        console.log('🗑️ Foto borrada de Storage');
        return { exito: true };
    } catch (error) {
        console.error('❌ Error borrando foto:', error);
        return { exito: false, error: error.message };
    }
}

// ======================================================
// 🌐 DEJAR TODO DISPONIBLE GLOBALMENTE (window)
// ======================================================
if (typeof window !== 'undefined') {
    window.db = db;
    window.auth = auth;
    window.storage = storage; // ✅ Exponer Storage
    window.doc = doc;
    window.getDoc = getDoc;
    window.setDoc = setDoc;
    window.getDocs = getDocs;
    window.deleteDoc = deleteDoc;
    window.onSnapshot = onSnapshot;
    window.query = query;
    window.where = where;
    window.collection = collection;

    // Auth / contraseñas
    window.guardarContrasenaFirebase = guardarContrasenaFirebase;
    window.obtenerContrasenaFirebase = obtenerContrasenaFirebase;
    window.eliminarDocenteCompleto = eliminarDocenteCompleto;
    window.eliminarContrasenaFirebase = eliminarContrasenaFirebase;
    window.cargarContrasenasDesdeFirebase = cargarContrasenasDesdeFirebase;

    // Códigos y asignaciones
    window.guardarCodigoFirebase = guardarCodigoFirebase;
    window.guardarAsignacionesFirebase = guardarAsignacionesFirebase;

    // Carga inicial y escucha
    window.cargarDatosInicialesFirebase = cargarDatosInicialesFirebase;
    window.escucharCambiosFirebase = escucharCambiosFirebase;

    // ✅ NUEVAS: Estudiantes
    window.guardarEstudiantesFirebase = guardarEstudiantesFirebase;
    window.cargarEstudiantesFirebase = cargarEstudiantesFirebase;

    // ✅ NUEVAS: Portadas
    window.guardarPortadaFirebase = guardarPortadaFirebase;
    window.cargarPortadaFirebase = cargarPortadaFirebase;

    // ✅ NUEVAS: Boletines
    window.guardarBoletinFirebase = guardarBoletinFirebase;
    window.cargarBoletinFirebase = cargarBoletinFirebase;

    // ✅ NUEVAS: Huellas
    window.guardarHuellasFirebase = guardarHuellasFirebase;

    // ✅ NUEVAS: Storage (Fotos)
    window.subirFotoAFirebase = subirFotoAFirebase;
    window.borrarFotoDeFirebase = borrarFotoDeFirebase;

    // Colecciones
    window.COLECCIONES_AUTH = COLECCIONES_AUTH;

    console.log('✅ Módulo de Firebase cargado y TODAS las funciones expuestas en window');
}

// 🔹 Exportaciones básicas
export {
    db, auth, storage, firebaseDisponible, onAuthStateChanged,
    collection, doc, setDoc, getDoc, addDoc, getDocs, deleteDoc, onSnapshot, updateDoc, query, where,
    createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, updateProfile,
    COLECCIONES_AUTH
};