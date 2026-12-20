/* ============================================
   SYNC-QUEUE.JS
   Cola de sincronización persistente para Firebase
   - Guarda tareas pendientes en localStorage
   - Reintenta automáticamente cada X segundos
   - Procesa la cola al cargar la página
   - Retrocompatible: envuelve funciones existentes
   ============================================ */

(function () {
    'use strict';

    // ---------- Configuración ----------
    const QUEUE_KEY = 'minerd_sync_queue_v1';
    const RETRY_INTERVAL_MS = 15000;        // Reintento cada 15 segundos
    const MAX_REINTENTOS_POR_TAREA = 20;    // Tras 20 fallos, la tarea se marca como "fallida" (no se borra)
    const BATCH_SIZE = 5;                   // Procesar hasta 5 tareas por ciclo

    // ---------- Estado en memoria ----------
    let cola = [];
    let procesando = false;
    let intervaloId = null;

    // ---------- Utilidades ----------
    function log(...args) {
        console.log('[SYNC-QUEUE]', ...args);
    }

    function logError(...args) {
        console.error('[SYNC-QUEUE]', ...args);
    }

    function generarId() {
        return 't_' + Date.now() + '_' + Math.random().toString(36).slice(2, 10);
    }

    // ---------- Persistencia de la cola ----------
    function cargarCola() {
        try {
            const raw = localStorage.getItem(QUEUE_KEY);
            cola = raw ? JSON.parse(raw) : [];
            if (!Array.isArray(cola)) cola = [];
        } catch (e) {
            logError('Error cargando cola, se reinicia:', e);
            cola = [];
        }
        return cola;
    }

    function guardarCola() {
        try {
            localStorage.setItem(QUEUE_KEY, JSON.stringify(cola));
        } catch (e) {
            logError('Error guardando cola (posible cuota llena):', e);
        }
    }

    // ---------- API pública: encolar ----------
    /**
     * Encola una tarea de sincronización.
     * @param {Object} tarea
     * @param {string} tarea.tipo        - 'codigo' | 'contrasena' | 'asignaciones' | 'eliminarDocente' | 'eliminarContrasena' | 'config'
     * @param {string} tarea.clave       - identificador del documento (cédula, ID config, etc.)
     * @param {Object} tarea.payload     - datos a enviar
     * @param {string} [tarea.descripcion] - texto para debugging
     * @returns {Object} la tarea encolada (con id)
     */
    function encolarSincronizacion(tarea) {
        cargarCola();

        const nueva = {
            id: generarId(),
            tipo: tarea.tipo,
            clave: tarea.clave,
            payload: tarea.payload,
            descripcion: tarea.descripcion || `${tarea.tipo}:${tarea.clave}`,
            intentos: 0,
            estado: 'pendiente',        // 'pendiente' | 'enviando' | 'fallida'
            ultimoError: null,
            creadaEn: new Date().toISOString(),
            ultimoIntento: null
        };

        cola.push(nueva);
        guardarCola();
        log('Tarea encolada:', nueva.descripcion, 'Total en cola:', cola.length);

        // Disparar procesamiento inmediato (sin esperar al intervalo)
        // pero con un pequeño delay para no bloquear la UI
        setTimeout(() => procesarCola(), 0);

        return nueva;
    }

    // ---------- Mapeo tipo → función de Firebase ----------
    // Se resuelven dinámicamente desde window para respetar el orden de carga
    function obtenerEjecutor(tipo) {
        const mapa = {
            codigo:            () => window.guardarCodigoFirebase,
            contrasena:        () => window.guardarContrasenaFirebase,
            asignaciones:      () => window.guardarAsignacionesFirebase,
            eliminarDocente:   () => window.eliminarDocenteCompleto,
            eliminarContrasena:() => window.eliminarContrasenaFirebase,
            config:            () => {
                // setDoc(db, 'configuracion_sistema', 'estado', payload)
                if (window.db && window.doc && window.setDoc) {
                    return (clave, payload) => {
                        const ref = window.doc(window.db, 'configuracion_sistema', clave);
                        return window.setDoc(ref, payload);
                    };
                }
                return null;
            }
        };
        const resolver = mapa[tipo];
        return resolver ? resolver() : null;
    }

    // ---------- Procesamiento de la cola ----------
    async function procesarCola() {
        if (procesando) return;
        if (cola.length === 0) return;

        procesando = true;
        log('Procesando cola. Pendientes:', cola.length);

        // Tomar un lote de tareas pendientes (no fallidas)
        const lote = cola
            .filter(t => t.estado !== 'fallida')
            .slice(0, BATCH_SIZE);

        for (const tarea of lote) {
            // Marcar como "enviando" temporalmente (no se persiste el estado "enviando"
            // para evitar que un cierre de pestaña deje tareas colgadas)
            await procesarTarea(tarea);
        }

        guardarCola();
        procesando = false;

        // Si quedan tareas pendientes, programar el siguiente ciclo
        if (cola.some(t => t.estado === 'pendiente')) {
            programarSiguienteCiclo();
        }
    }

    async function procesarTarea(tarea) {
        const ejecutor = obtenerEjecutor(tarea.tipo);

        if (!ejecutor) {
            logError(`No hay ejecutor para tipo "${tarea.tipo}". Tarea queda pendiente.`);
            tarea.ultimoError = `Sin ejecutor para tipo ${tarea.tipo}`;
            return;
        }

        tarea.intentos += 1;
        tarea.ultimoIntento = new Date().toISOString();

        try {
            // El ejecutor puede ser síncrono o asíncrono
            await Promise.resolve(ejecutor(tarea.clave, tarea.payload));

            // Éxito: eliminar de la cola
            log('✅ Tarea enviada:', tarea.descripcion);
            eliminarTarea(tarea.id);
        } catch (error) {
            tarea.ultimoError = (error && error.message) ? error.message : String(error);
            logError(`❌ Fallo (intento ${tarea.intentos}/${MAX_REINTENTOS_POR_TAREA}) en "${tarea.descripcion}":`, tarea.ultimoError);

            if (tarea.intentos >= MAX_REINTENTOS_POR_TAREA) {
                tarea.estado = 'fallida';
                logError(`Tarea marcada como FALLIDA tras ${MAX_REINTENTOS_POR_TAREA} intentos:`, tarea.descripcion);
                // No se elimina: queda visible para inspección manual
            } else {
                tarea.estado = 'pendiente';
            }
        }
    }

    function eliminarTarea(id) {
        const idx = cola.findIndex(t => t.id === id);
        if (idx !== -1) {
            cola.splice(idx, 1);
            guardarCola();
        }
    }

    // ---------- Programación de reintentos ----------
    function programarSiguienteCiclo() {
        if (intervaloId) clearTimeout(intervaloId);
        intervaloId = setTimeout(() => {
            intervaloId = null;
            procesarCola();
        }, RETRY_INTERVAL_MS);
    }

    function iniciarAutoSync() {
        if (intervaloId) return;
        log('Auto-sync iniciado. Intervalo:', RETRY_INTERVAL_MS, 'ms');
        programarSiguienteCiclo();
    }

    // ---------- API de inspección / mantenimiento ----------
    function obtenerCola() {
        cargarCola();
        return cola.slice();
    }

    function obtenerPendientes() {
        return obtenerCola().filter(t => t.estado === 'pendiente');
    }

    function obtenerFallidas() {
        return obtenerCola().filter(t => t.estado === 'fallida');
    }

    function reintentarFallidas() {
        cargarCola();
        cola.forEach(t => {
            if (t.estado === 'fallida') {
                t.estado = 'pendiente';
                t.intentos = 0;
                t.ultimoError = null;
            }
        });
        guardarCola();
        log('Tareas fallidas marcadas como pendientes para reintento');
        procesarCola();
    }

    function limpiarCola() {
        if (!confirm('¿Vaciar TODA la cola de sincronización? Los cambios pendientes NO se enviarán a Firebase.')) return;
        cola = [];
        guardarCola();
        log('Cola vaciada manualmente');
    }

    function vaciarFallidas() {
        cargarCola();
        cola = cola.filter(t => t.estado !== 'fallida');
        guardarCola();
    }

    // ---------- Forzar flush inmediato ----------
    async function flushCola() {
        cargarCola();
        await procesarCola();
    }

    // ---------- Inicialización ----------
    // Esperar a que las funciones de Firebase estén expuestas en window
    function esperarFirebaseListo(timeoutMs = 5000) {
        return new Promise((resolve) => {
            const inicio = Date.now();
            const check = () => {
                const listo = !!(
                    window.db && window.doc && window.setDoc &&
                    (window.guardarContrasenaFirebase || window.guardarCodigoFirebase)
                );
                if (listo) return resolve(true);
                if (Date.now() - inicio >= timeoutMs) return resolve(false);
                setTimeout(check, 100);
            };
            check();
        });
    }

    async function inicializar() {
        cargarCola();
        log('Cola cargada. Pendientes:', obtenerPendientes().length, 'Fallidas:', obtenerFallidas().length);

        const firebaseListo = await esperarFirebaseListo();
        if (!firebaseListo) {
            logError('Firebase no está listo tras timeout. La cola se procesará de todos modos.');
        }

        // 1) Procesar cola pendiente ANTES de nada
        await procesarCola();

        // 2) Iniciar ciclo automático de reintentos
        iniciarAutoSync();
    }

    // ---------- Exponer en window ----------
    window.SyncQueue = {
        encolar: encolarSincronizacion,
        procesar: procesarCola,
        flush: flushCola,
        obtenerCola,
        obtenerPendientes,
        obtenerFallidas,
        reintentarFallidas,
        limpiarCola,
        vaciarFallidas,
        iniciarAutoSync,
        // Configuración ajustable en caliente (útil para tests)
        _config: {
            get retryIntervalMs() { return RETRY_INTERVAL_MS; },
            get maxReintentos() { return MAX_REINTENTOS_POR_TAREA; },
            get batchSize() { return BATCH_SIZE; }
        }
    };

    // Arrancar cuando el DOM esté listo
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', inicializar);
    } else {
        inicializar();
    }

    log('Módulo cargado. API disponible en window.SyncQueue');
})();