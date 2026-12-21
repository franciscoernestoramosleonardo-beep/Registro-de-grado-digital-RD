// ======================================================
// ARCHIVO ÚNICO DE CONEXIÓN A FIREBASE
// PROYECTO: Registro de Grado Digital RD
// ✅ CONEXIÓN CENTRALIZADA DISPONIBLE PARA TODO EL SISTEMA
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

// ======== MARCADOR DE DISPONIBILIDAD ========
const firebaseDisponible = true;

// ======================================================
// ✅ EXPOSICIÓN GLOBAL PARA TODOS LOS ARCHIVOS
// ======================================================
window.db = db;
window.auth = auth;
window.storage = storage;
window.firebaseDisponible = firebaseDisponible;

// Firestore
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

// Autenticación
window.onAuthStateChanged = onAuthStateChanged;
window.signInWithEmailAndPassword = signInWithEmailAndPassword;
window.signOut = signOut;
window.createUserWithEmailAndPassword = createUserWithEmailAndPassword;

// Storage (fotos)
window.ref = ref;
window.uploadBytes = uploadBytes;
window.getDownloadURL = getDownloadURL;
window.deleteObject = deleteObject;

// ✅ AVISAR QUE FIREBASE ESTÁ LISTO
document.dispatchEvent(new CustomEvent('firebaseListo'));
console.log('✅ Firebase Centralizado: CARGADO Y DISPONIBLE');

export { db, auth, storage, firebaseDisponible };
