// ======================================================
// AUTH-FIREBASE.JS
// Sincronización en tiempo real entre AuthSystem y Firebase
// ======================================================

import {
    db, firebaseDisponible,
    collection, doc, onSnapshot,
    COLECCIONES_AUTH
} from "./firebase-config.js";

// ======================================================
// 🔹 SINCRONIZACIÓN EN TIEMPO REAL (onSnapshot)
// ======================================================
let escuchas = {};

export function iniciarSincronizacionFirebase() {
    if (!firebaseDisponible) {
        console.warn("⚠️ Firebase no disponible, usando solo localStorage");
        return;
    }

    // 1. Códigos
    escuchas.codigos = onSnapshot(collection(db, COLECCIONES_AUTH.codigos), (snapshot) => {
        const codigos = snapshot.docs.map(d => d.data());
        localStorage.setItem('minerd_codigos_docentes', JSON.stringify(codigos));
        window.dispatchEvent(new Event('storage'));
        console.log(`🔄 ${codigos.length} códigos sincronizados`);
    }, (err) => console.error('Error escuchando códigos:', err));

    // 2. Contraseñas
    escuchas.contrasenas = onSnapshot(collection(db, COLECCIONES_AUTH.contrasenas), (snapshot) => {
        const contrasenas = snapshot.docs.map(d => d.data());
        localStorage.setItem('minerd_contrasenas_docentes', JSON.stringify(contrasenas));
        window.dispatchEvent(new Event('passwordChanged'));
        console.log(`🔄 ${contrasenas.length} contraseñas sincronizadas`);
    }, (err) => console.error('Error escuchando contraseñas:', err));

    // 3. Huellas
    escuchas.huellas = onSnapshot(collection(db, COLECCIONES_AUTH.huellas), (snapshot) => {
        const huellas = {};
        snapshot.docs.forEach(d => {
            const data = d.data();
            huellas[data.cedula] = data.huellas || [];
        });
        localStorage.setItem('minerd_huellas_equipo', JSON.stringify(huellas));
        console.log(`🔄 Huellas sincronizadas`);
    }, (err) => console.error('Error escuchando huellas:', err));

    // 4. Asignaciones
    escuchas.asignaciones = onSnapshot(collection(db, COLECCIONES_AUTH.asignaciones), (snapshot) => {
        const asignaciones = snapshot.docs.map(d => d.data());
        localStorage.setItem('minerd_asignaciones_completas', JSON.stringify(asignaciones));
        window.dispatchEvent(new Event('storage'));
        console.log(`🔄 ${asignaciones.length} asignaciones sincronizadas`);
    }, (err) => console.error('Error escuchando asignaciones:', err));

    // 5. Correlativo
    escuchas.config = onSnapshot(doc(db, COLECCIONES_AUTH.config, "correlativo"), (docSnap) => {
        if (docSnap.exists()) {
            const valor = docSnap.data().valor || 0;
            localStorage.setItem('minerd_correlativo_actual', valor.toString());
        }
    }, (err) => console.error('Error escuchando correlativo:', err));

    console.log("✅ Sincronización Firebase iniciada");
}

export function detenerSincronizacion() {
    Object.values(escuchas).forEach(unsub => unsub && unsub());
    console.log("🛑 Sincronización Firebase detenida");
}