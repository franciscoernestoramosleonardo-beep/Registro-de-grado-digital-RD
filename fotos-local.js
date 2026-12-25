// fotos-local.js
window.FotosLocal = (function() {
  const DB_NAME = 'FotosEstudiantes';
  const STORE_NAME = 'fotos';
  const DB_VERSION = 1;

  function abrirDB() {
    return new Promise((resolve, reject) => {
      const solicitud = indexedDB.open(DB_NAME, DB_VERSION);
      solicitud.onupgradeneeded = function(e) {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        }
      };
      solicitud.onsuccess = function(e) { resolve(e.target.result); };
      solicitud.onerror = function(e) { reject(e); };
    });
  }

  async function guardarFoto(cedulaDocente, uidEstudiante, base64, nombre, apellido) {
    const db = await abrirDB();
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const id = `${cedulaDocente}_${uidEstudiante}`;
    store.put({
      id,
      cedulaDocente,
      uidEstudiante,
      nombre,
      apellido,
      base64,
      fecha: new Date().toISOString()
    });
    return new Promise(resolve => tx.oncomplete = () => resolve(true));
  }

  async function obtenerFoto(cedulaDocente, uidEstudiante) {
    const db = await abrirDB();
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const id = `${cedulaDocente}_${uidEstudiante}`;
    const solicitud = store.get(id);
    return new Promise(resolve => solicitud.onsuccess = () => resolve(solicitud.result || null));
  }

  async function eliminarFoto(cedulaDocente, uidEstudiante) {
    const db = await abrirDB();
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const id = `${cedulaDocente}_${uidEstudiante}`;
    store.delete(id);
    return new Promise(resolve => tx.oncomplete = () => resolve(true));
  }

  return { guardarFoto, obtenerFoto, eliminarFoto };
})();
