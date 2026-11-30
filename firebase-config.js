// ======================================================
// ARCHIVO ÚNICO DE CONEXIÓN A FIREBASE
// PROYECTO: Registro de Grado Digital RD
// ======================================================
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { 
    getFirestore, collection, doc, setDoc, getDocs, 
    deleteDoc, onSnapshot, addDoc
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

// ✅ TUS CREDENCIALES — Registro de Grado Digital RD
const firebaseConfig = {
    apiKey: "AIzaSyC0UNLtuESkEonapNUCTtkZNkNKDVRbj2Q",
    authDomain: "registro-de-grado-digital-rd.firebaseapp.com",
    projectId: "registro-de-grado-digital-rd",
    storageBucket: "registro-de-grado-digital-rd.firebasestorage.app",
    messagingSenderId: "500660...",
    appId: "1:500660...:web:..."
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

let firebaseDisponible = true;

export { 
    db, auth, firebaseDisponible, onAuthStateChanged,
    collection, doc, setDoc, addDoc, getDocs, deleteDoc, onSnapshot 
};

if (typeof window !== 'undefined') {
    window.db = db;
    window.auth = auth;
}
