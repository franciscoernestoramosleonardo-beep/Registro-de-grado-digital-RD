/* ============================================
SISTEMA DE AUTENTICACIÓN - MINERD
Registro de Grado - Nivel Primario
✅ MIGRACIÓN: Datos críticos en Firestore (window.__datosFirebase)
✅ Sesión del docente en sessionStorage (se borra al cerrar pestaña)
✅ Grado/sección/tanda en sessionStorage + espejo en localStorage (para iframes)
✅ NUNCA se guardan contraseñas/códigos en localStorage
============================================ */
const AuthSystem = {
    // Claves de sessionStorage (se borran al cerrar pestaña)
    SESSION_KEY: 'minerd_session_activa',
    GRADO_COMPLETO_KEY: 'minerd_grado_completo',
    DATOS_SINCRONIZADOS_KEY: 'datosSincronizados',
    SECCION_ACTUAL_KEY: 'minerd_seccion_actual',
    TANDA_ACTUAL_KEY: 'minerd_tanda_actual',
    GRADO_ACTUAL_KEY: 'minerd_grado_actual',
    GRADO_POR_CEDULA_KEY: 'minerd_grado_actual_',

    // Claves de localStorage SOLO para espejo de iframes (NO contraseñas)
    // y para apariencia (UI)
    ADMIN_SESION_KEY: 'adminSesion',
    APARIENCIA_KEY: 'minerd_apariencia',

    // ============================================
    // 🔥 HELPERS DE DATOS (Firestore en memoria)
    // ============================================
    _datos() {
        // Inicialización segura si window.__datosFirebase no existe aún
        if (!window.__datosFirebase) {
            window.__datosFirebase = {
                contrasenas: [], codigos: [], asignaciones: [],
                huellas: {}, portadas: {}, portadasDatos: {}, config: {}, listo: false
            };
        }
        return window.__datosFirebase;
    },

    _esperarDatosFirebase() {
        return new Promise((resolve) => {
            if (window.__datosFirebase && window.__datosFirebase.listo) return resolve();
            const handler = () => { window.removeEventListener('firebaseDatosListos', handler); resolve(); };
            window.addEventListener('firebaseDatosListos', handler);
            setTimeout(() => { window.removeEventListener('firebaseDatosListos', handler); resolve(); }, 5000);
        });
    },

    // ============================================
    // 👑 SESIÓN DE ADMINISTRADOR (sessionStorage)
    // ============================================
    guardarSesionAdmin(datosAdmin = {}) {
        const sesionAdmin = {
            cedula: datosAdmin.cedula || 'ADMIN',
            usuario: datosAdmin.usuario || 'admin',
            nombre: datosAdmin.nombre || 'Administrador',
            grado: datosAdmin.grado || '',
            seccion: datosAdmin.seccion || '',
            tanda: datosAdmin.tanda || '',
            fechaLogin: new Date().toISOString(),
            esAdmin: true
        };
        try {
            sessionStorage.setItem(this.ADMIN_SESION_KEY, JSON.stringify(sesionAdmin));
            window.__adminLogueado = true;
            window.__esAdmin = true;
            console.log('✅ Sesión de administrador guardada (sessionStorage):', sesionAdmin);
        } catch (e) {
            console.error('❌ Error guardando sesión admin:', e);
        }
        return sesionAdmin;
    },

    cerrarSesionAdmin() {
        try {
            sessionStorage.removeItem(this.ADMIN_SESION_KEY);
            window.__adminLogueado = false;
            window.__esAdmin = false;
            console.log('🔒 Sesión de administrador cerrada');
        } catch (e) {
            console.error('❌ Error cerrando sesión admin:', e);
        }
    },

    obtenerSesionAdmin() {
        try {
            const raw = sessionStorage.getItem(this.ADMIN_SESION_KEY);
            if (raw) return JSON.parse(raw);
        } catch (e) {}
        return null;
    },

    esAdminLogueado() {
        const sesion = this.obtenerSesionAdmin();
        if (sesion && sesion.esAdmin) return true;
        return window.__adminLogueado === true || window.__esAdmin === true;
    },

    // ============================================
    // 🖥️ HUELLA DE EQUIPO
    // ============================================
    generarHuellaEquipo() {
        const userAgent = navigator.userAgent;
        const screenResolution = `${screen.width}x${screen.height}`;
        const language = navigator.language;
        const platform = navigator.platform;
        const colorDepth = screen.colorDepth;
        const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
        const datosHuella = `${userAgent}|${screenResolution}|${language}|${platform}|${colorDepth}|${timezone}`;
        let hash = 0;
        for (let i = 0; i < datosHuella.length; i++) {
            const char = datosHuella.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash;
        }
        return `EQ-${Math.abs(hash).toString(16).toUpperCase().padStart(8, '0')}`;
    },

    obtenerHuellas() {
        return { ...this._datos().huellas };
    },

    async agregarHuellaUsuario(cedula, huella) {
        try {
            // Actualizar memoria local primero
            const huellas = this._datos().huellas;
            if (!huellas[cedula]) huellas[cedula] = [];
            if (!huellas[cedula].includes(huella)) {
                huellas[cedula].push(huella);
            }
            
            if (window.guardarHuellaFirebase) {
                await window.guardarHuellaFirebase(cedula, huella);
            }
            return true;
        } catch (e) {
            console.error('Error agregando huella:', e);
            return false;
        }
    },

    obtenerHuellasUsuario(cedula) {
        const huellas = this.obtenerHuellas();
        return huellas[cedula] || [];
    },

    verificarHuellaUsuario(cedula, huella) {
        const huellas = this.obtenerHuellasUsuario(cedula);
        return huellas.includes(huella);
    },

    // ============================================
    // ✅ VALIDACIONES
    // ============================================
    validarCedula(cedula) {
        const regex = /^\d{3}-\d{7}-\d{1}$/;
        return regex.test(cedula);
    },

    validarCodigo(codigo) {
        if (!codigo || typeof codigo !== 'string') return false;
        if (codigo.length < 6 || codigo.length > 15) return false;
        return /^\d+$/.test(codigo);
    },

    validarCodigoAcceso(codigoAcceso) {
        if (!codigoAcceso || typeof codigoAcceso !== 'string') return false;
        if (codigoAcceso.length < 1) return false;
        if (codigoAcceso.length > 15) return false;
        return true;
    },

    hashPassword(password) {
        let hash = 0;
        for (let i = 0; i < password.length; i++) {
            const char = password.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash;
        }
        return 'hash_' + Math.abs(hash).toString(36);
    },

    // ============================================
    // 📚 CÓDIGOS (historial) — leen de Firestore
    // ============================================
    obtenerCodigos() {
        return [...this._datos().codigos];
    },

    async guardarCodigos(codigos, cedula = null) {
        // 1. ACTUALIZAR MEMORIA GLOBAL INMEDIATAMENTE
        window.__datosFirebase.codigos = codigos;
        
        // 2. SINCRONIZAR CON FIREBASE
        if (window.SyncQueue && window.SyncQueue.encolar && cedula) {
            const cod = codigos.find(c => c.cedula === cedula);
            if (cod) {
                window.SyncQueue.encolar({
                    tipo: 'codigo', clave: cedula,
                    payload: { nombre: cod.nombre, codigo: cod.codigo, estado: cod.estado },
                    descripcion: `Código de ${cedula}`
                });
            }
        } else if (window.guardarCodigoFirebase && cedula) {
            const cod = codigos.find(c => c.cedula === cedula);
            if (cod) {
                try {
                    await window.guardarCodigoFirebase(cedula, {
                        id: cedula,
                        nombre: cod.nombre || '',
                        codigo: cod.codigo || '',
                        codigoAcceso: cod.codigoAcceso || cod.codigo || '',
                        cedula: cod.cedula || cedula,
                        fechaGeneracion: cod.fechaGeneracion || new Date().toISOString(),
                        fechaUso: cod.fechaUso || null,
                        estado: cod.estado || 'activo',
                        huellaEquipo: cod.huellaEquipo || ''
                    });
                } catch (e) { console.error('❌ Error guardando código en Firebase:', e); }
            }
        }
    },

    // ============================================
    // 🔑 CONTRASEÑAS / CÓDIGOS DE ACCESO — leen de Firestore
    // ============================================
    obtenerContrasenas() {
        return [...this._datos().contrasenas];
    },

    async guardarContrasenas(contrasenas, cedula = null) {
        // 1. ACTUALIZAR MEMORIA GLOBAL INMEDIATAMENTE
        window.__datosFirebase.contrasenas = contrasenas;
        
        // Disparar evento para UI
        window.dispatchEvent(new Event('passwordChanged'));

        // 2. SINCRONIZAR CON FIREBASE
        if (window.SyncQueue && window.SyncQueue.encolar && cedula) {
            const con = contrasenas.find(c => c.cedula === cedula);
            if (con) {
                window.SyncQueue.encolar({
                    tipo: 'contrasena', clave: cedula,
                    payload: {
                        nombre: con.nombre || '', codigo: con.codigo || '',
                        codigoAcceso: con.codigoAcceso || '',
                        contrasenaAlternativa: con.contrasenaAlternativa || null,
                        tieneContrasenaAlternativa: !!con.contrasenaAlternativa,
                        huellaEquipo: con.huellaEquipo || '',
                        tieneCodigoAcceso: !!con.codigoAcceso,
                        estado: con.estado || 'activo',
                        fechaCreacion: con.fechaCreacion,
                        fechaActualizacion: con.fechaActualizacion
                    },
                    descripcion: `Contraseña de ${cedula}`
                });
            }
        } else if (window.guardarContrasenaFirebase && cedula) {
            const con = contrasenas.find(c => c.cedula === cedula);
            if (con) {
                try {
                    await window.guardarContrasenaFirebase(cedula, {
                        nombre: con.nombre || '', codigo: con.codigo || '',
                        codigoAcceso: con.codigoAcceso || '',
                        contrasenaAlternativa: con.contrasenaAlternativa || null,
                        tieneContrasenaAlternativa: !!con.contrasenaAlternativa,
                        huellaEquipo: con.huellaEquipo || '',
                        tieneCodigoAcceso: !!con.codigoAcceso,
                        estado: con.estado || 'activo',
                        fechaCreacion: con.fechaCreacion,
                        fechaActualizacion: con.fechaActualizacion
                    });
                } catch (e) { console.error('❌ Error guardando contraseña en Firebase:', e); }
            }
        }
    },

    // ✅ FUNCIÓN CRÍTICA CORREGIDA PARA CREAR DOCENTES
    async guardarCodigoAccesoDocente(cedula, codigoRegistro, codigoAcceso, huellaEquipo, nombre) {
        if (!this.validarCodigoAcceso(codigoAcceso)) {
            return { exito: false, mensaje: 'El código de acceso debe tener entre 1 y 15 caracteres' };
        }
        
        const contrasenas = this.obtenerContrasenas();
        const existente = contrasenas.find(c => c.cedula === cedula);
        
        if (existente) {
            // Actualizar existente
            existente.codigoAcceso = codigoAcceso;
            existente.codigo = codigoRegistro;
            existente.huellaEquipo = huellaEquipo;
            existente.fechaActualizacion = new Date().toISOString();
            existente.estado = 'activo';
            if (nombre) existente.nombre = nombre;
        } else {
            // Crear nuevo registro
            contrasenas.push({
                cedula, 
                codigo: codigoRegistro, 
                codigoAcceso,
                contrasenaAlternativa: null, 
                huellaEquipo,
                nombre: nombre || '',
                fechaCreacion: new Date().toISOString(),
                fechaActualizacion: new Date().toISOString(),
                estado: 'activo'
            });
        }
        
        try {
            // Esto actualiza window.__datosFirebase.contrasenas inmediatamente
            await this.guardarContrasenas(contrasenas, cedula);
            console.log('✅ Código de acceso guardado en memoria y sincronizado');
        } catch (error) {
            console.error('❌ Fallo al sincronizar con Firebase:', error);
            // Aunque falle Firebase, queda en memoria local para esta sesión
        }
        
        await this.agregarHuellaUsuario(cedula, huellaEquipo);
        return { exito: true, mensaje: 'Código de acceso guardado exitosamente' };
    },

    async cambiarPasswordAdmin(cedula, nuevaPassword) {
        const contrasenas = this.obtenerContrasenas();
        const existente = contrasenas.find(c => c.cedula === cedula);
        if (!existente) return { exito: false, mensaje: 'No se encontró registro para esta cédula' };
        existente.password = this.hashPassword(nuevaPassword);
        existente.fechaActualizacion = new Date().toISOString();
        await this.guardarContrasenas(contrasenas, cedula);
        return { exito: true, mensaje: 'Contraseña actualizada por el administrador' };
    },

    async cambiarPasswordAlternativa(cedula, nuevaPassword) {
        const contrasenas = this.obtenerContrasenas();
        const existente = contrasenas.find(c => c.cedula === cedula);
        if (!existente) return { exito: false, mensaje: 'No se encontró registro para esta cédula' };
        if (!nuevaPassword || nuevaPassword.length < 6) {
            return { exito: false, mensaje: 'La contraseña alternativa debe tener mínimo 6 caracteres' };
        }
        existente.contrasenaAlternativa = this.hashPassword(nuevaPassword);
        existente.fechaActualizacion = new Date().toISOString();
        await this.guardarContrasenas(contrasenas, cedula);
        return { exito: true, mensaje: 'Contraseña alternativa guardada. El docente puede entrar con el código de acceso O la contraseña alternativa.' };
    },

    async eliminarPasswordAlternativa(cedula) {
        const contrasenas = this.obtenerContrasenas();
        const existente = contrasenas.find(c => c.cedula === cedula);
        if (!existente) return { exito: false, mensaje: 'No se encontró registro para esta cédula' };
        if (!existente.contrasenaAlternativa) {
            return { exito: false, mensaje: 'El docente no tiene contraseña alternativa' };
        }
        existente.contrasenaAlternativa = null;
        existente.fechaActualizacion = new Date().toISOString();
        await this.guardarContrasenas(contrasenas, cedula);
        return { exito: true, mensaje: 'Contraseña alternativa eliminada. El docente solo podrá entrar con su código de acceso original.' };
    },

    obtenerPasswordAlternativa(cedula) {
        const existente = this.obtenerContrasenas().find(c => c.cedula === cedula);
        return existente ? (existente.contrasenaAlternativa || null) : null;
    },

    tienePasswordAlternativa(cedula) {
        const existente = this.obtenerContrasenas().find(c => c.cedula === cedula);
        return existente ? !!existente.contrasenaAlternativa : false;
    },

    async pausarAccesoDocente(cedula) {
        const contrasenas = this.obtenerContrasenas();
        const existente = contrasenas.find(c => c.cedula === cedula);
        if (!existente) return { exito: false, mensaje: 'No se encontró registro para esta cédula' };
        if (existente.estado === 'activo') {
            existente.estado = 'pausado';
            await this.guardarContrasenas(contrasenas, cedula);
            return { exito: true, mensaje: 'Acceso pausado. El docente no podrá ingresar.' };
        } else if (existente.estado === 'pausado') {
            existente.estado = 'activo';
            await this.guardarContrasenas(contrasenas, cedula);
            return { exito: true, mensaje: 'Acceso reactivado.' };
        }
        return { exito: false, mensaje: 'Estado no válido' };
    },

    async eliminarPasswordDocente(cedula) {
        const contrasenas = this.obtenerContrasenas();
        const indice = contrasenas.findIndex(c => c.cedula === cedula);
        if (indice === -1) return { exito: false, mensaje: 'No se encontró registro para esta cédula' };
        contrasenas.splice(indice, 1);
        
        // Actualizar memoria global
        window.__datosFirebase.contrasenas = contrasenas;
        
        if (window.SyncQueue && window.SyncQueue.encolar) {
            window.SyncQueue.encolar({
                tipo: 'eliminarContrasena', clave: cedula, payload: null,
                descripcion: `Eliminar contraseña de ${cedula}`
            });
        } else if (window.eliminarContrasenaFirebase) {
            try { await window.eliminarContrasenaFirebase(cedula); } catch (e) { console.error('❌ Error borrando en Firebase:', e); }
        }
        return { exito: true, mensaje: 'Código de acceso eliminado. El administrador debe asignar uno nuevo.' };
    },

    async bloquearDocente(cedula, motivo) {
        const contrasenas = this.obtenerContrasenas();
        const existente = contrasenas.find(c => c.cedula === cedula);
        if (!existente) return { exito: false, mensaje: 'Docente no encontrado' };
        existente.estado = 'bloqueado';
        existente.motivoBloqueo = motivo || 'Bloqueado por el administrador';
        existente.fechaBloqueo = new Date().toISOString();
        existente.fechaActualizacion = new Date().toISOString();
        await this.guardarContrasenas(contrasenas, cedula);
        return { exito: true, mensaje: `Docente bloqueado: ${motivo || 'Sin motivo especificado'}`, estado: 'bloqueado' };
    },

    async desbloquearDocente(cedula) {
        const contrasenas = this.obtenerContrasenas();
        const existente = contrasenas.find(c => c.cedula === cedula);
        if (!existente) return { exito: false, mensaje: 'Docente no encontrado' };
        existente.estado = existente.estado === 'pausado' ? 'pausado' : 'activo';
        existente.motivoBloqueo = null;
        existente.fechaBloqueo = null;
        existente.fechaActualizacion = new Date().toISOString();
        await this.guardarContrasenas(contrasenas, cedula);
        return { exito: true, mensaje: 'Docente desbloqueado correctamente', estado: existente.estado };
    },

    obtenerEstadoDocente(cedula) {
        const existente = this.obtenerContrasenas().find(c => c.cedula === cedula);
        if (!existente) return { existe: false };
        return {
            existe: true,
            estado: existente.estado || 'activo',
            motivoBloqueo: existente.motivoBloqueo || null,
            fechaBloqueo: existente.fechaBloqueo || null,
            fechaActualizacion: existente.fechaActualizacion || null,
            nombre: existente.nombre || null
        };
    },

    obtenerNombreDocente(cedula) {
        const enContrasenas = this.obtenerContrasenas().find(c => c.cedula === cedula);
        if (enContrasenas && enContrasenas.nombre) return enContrasenas.nombre;
        const enCodigos = this.obtenerCodigos().find(c => c.cedula === cedula);
        if (enCodigos && enCodigos.nombre) return enCodigos.nombre;
        return null;
    },

    async actualizarNombreDocente(cedula, nombre) {
        if (!cedula) return { exito: false, mensaje: 'Cédula requerida' };
        if (!nombre || nombre.trim() === '') return { exito: false, mensaje: 'El nombre no puede estar vacío' };
        const nombreLimpio = nombre.trim().toUpperCase();
        let actualizado = false;

        const contrasenas = this.obtenerContrasenas();
        const enContrasenas = contrasenas.find(c => c.cedula === cedula);
        if (enContrasenas) {
            enContrasenas.nombre = nombreLimpio;
            enContrasenas.fechaActualizacion = new Date().toISOString();
            await this.guardarContrasenas(contrasenas, cedula);
            actualizado = true;
        }

        const codigos = this.obtenerCodigos();
        let codigosActualizados = 0;
        codigos.forEach(c => { if (c.cedula === cedula) { c.nombre = nombreLimpio; codigosActualizados++; } });
        if (codigosActualizados > 0) { await this.guardarCodigos(codigos, cedula); actualizado = true; }

        try {
            const asignaciones = this.obtenerAsignacionesCompletas();
            const enAsignaciones = asignaciones.find(a => a.cedula === cedula);
            if (enAsignaciones) {
                enAsignaciones.nombre = nombreLimpio;
                enAsignaciones.fechaActualizacion = new Date().toISOString();
                await this.guardarAsignacionesCompletas(asignaciones, cedula);
                actualizado = true;
            }
        } catch (e) { console.warn('⚠️ No se pudo actualizar en asignaciones:', e); }

        try {
            const sesion = this.obtenerSesion();
            if (sesion && sesion.cedula === cedula) {
                sesion.nombre = nombreLimpio;
                sessionStorage.setItem(this.SESSION_KEY, JSON.stringify(sesion));
            }
        } catch (e) {}

        if (!actualizado) return { exito: false, mensaje: 'No se encontró al docente en el sistema' };
        window.dispatchEvent(new Event('passwordChanged'));
        window.dispatchEvent(new CustomEvent('nombreDocenteActualizado', { detail: { cedula, nombre: nombreLimpio } }));
        return { exito: true, mensaje: `Nombre actualizado a "${nombreLimpio}"`, nombre: nombreLimpio };
    },

    async actualizarCedulaDocente(cedulaVieja, cedulaNueva) {
        if (!cedulaVieja || !cedulaNueva) return { exito: false, mensaje: 'Cédula actual y nueva son requeridas' };
        const cedulaViejaLimpia = cedulaVieja.trim();
        const cedulaNuevaLimpia = cedulaNueva.trim();
        if (!this.validarCedula(cedulaNuevaLimpia)) return { exito: false, mensaje: 'Formato de cédula inválido. Use el formato: 000-0000000-0' };
        if (cedulaViejaLimpia === cedulaNuevaLimpia) return { exito: false, mensaje: 'La cédula nueva es igual a la actual' };

        const contrasenasCheck = this.obtenerContrasenas();
        const codigosCheck = this.obtenerCodigos();
        if (contrasenasCheck.some(c => c.cedula === cedulaNuevaLimpia) || codigosCheck.some(c => c.cedula === cedulaNuevaLimpia)) {
            return { exito: false, mensaje: `La cédula ${cedulaNuevaLimpia} ya está registrada para otro docente. No se puede duplicar.` };
        }

        let actualizado = false;
        const cambios = [];

        const contrasenas = this.obtenerContrasenas();
        const enContrasenas = contrasenas.find(c => c.cedula === cedulaViejaLimpia);
        if (enContrasenas) {
            enContrasenas.cedula = cedulaNuevaLimpia;
            enContrasenas.fechaActualizacion = new Date().toISOString();
            await this.guardarContrasenas(contrasenas, cedulaNuevaLimpia);
            // Eliminar la vieja en Firebase
            if (window.eliminarContrasenaFirebase) {
                try { await window.eliminarContrasenaFirebase(cedulaViejaLimpia); } catch (e) {}
            }
            actualizado = true;
            cambios.push('códigos de acceso');
        }

        const codigos = this.obtenerCodigos();
        let codigosActualizados = 0;
        codigos.forEach(c => { if (c.cedula === cedulaViejaLimpia) { c.cedula = cedulaNuevaLimpia; codigosActualizados++; } });
        if (codigosActualizados > 0) { await this.guardarCodigos(codigos, cedulaNuevaLimpia); actualizado = true; cambios.push(`${codigosActualizados} código(s)`); }

        try {
            const asignaciones = this.obtenerAsignacionesCompletas();
            const enAsignaciones = asignaciones.find(a => a.cedula === cedulaViejaLimpia);
            if (enAsignaciones) {
                enAsignaciones.cedula = cedulaNuevaLimpia;
                enAsignaciones.fechaActualizacion = new Date().toISOString();
                await this.guardarAsignacionesCompletas(asignaciones, cedulaNuevaLimpia);
                actualizado = true;
                cambios.push('asignaciones');
            }
        } catch (e) { console.warn('⚠️ No se pudo actualizar en asignaciones:', e); }

        try {
            const huellas = this.obtenerHuellas();
            if (huellas[cedulaViejaLimpia]) {
                huellas[cedulaNuevaLimpia] = huellas[cedulaViejaLimpia];
                delete huellas[cedulaViejaLimpia];
                if (window.guardarHuellaFirebase) {
                    for (const h of huellas[cedulaNuevaLimpia]) {
                        try { await window.guardarHuellaFirebase(cedulaNuevaLimpia, h); } catch (e) {}
                    }
                }
                cambios.push('huellas de equipo');
            }
        } catch (e) { console.warn('⚠️ No se pudo actualizar huellas:', e); }

        try {
            const sesion = this.obtenerSesion();
            if (sesion && sesion.cedula === cedulaViejaLimpia) {
                sesion.cedula = cedulaNuevaLimpia;
                sessionStorage.setItem(this.SESSION_KEY, JSON.stringify(sesion));
                cambios.push('sesión activa');
            }
        } catch (e) {}

        try {
            const gradoActual = sessionStorage.getItem(this.GRADO_POR_CEDULA_KEY + cedulaViejaLimpia);
            if (gradoActual) {
                sessionStorage.setItem(this.GRADO_POR_CEDULA_KEY + cedulaNuevaLimpia, gradoActual);
                sessionStorage.removeItem(this.GRADO_POR_CEDULA_KEY + cedulaViejaLimpia);
                cambios.push('grado actual');
            }
        } catch (e) {}

        if (!actualizado) return { exito: false, mensaje: 'No se encontró al docente en el sistema' };
        window.dispatchEvent(new Event('passwordChanged'));
        window.dispatchEvent(new CustomEvent('cedulaDocenteActualizada', { detail: { cedulaVieja: cedulaViejaLimpia, cedulaNueva: cedulaNuevaLimpia } }));
        return { exito: true, mensaje: `Cédula actualizada: ${cedulaViejaLimpia} → ${cedulaNuevaLimpia}`, cedulaVieja: cedulaViejaLimpia, cedulaNueva: cedulaNuevaLimpia, cambios };
    },

    async eliminarDocenteCompleto(cedula) {
        if (!cedula) return { exito: false, mensaje: 'Cédula requerida' };
        const cedulaLimpia = cedula.trim();
        const cambios = [];
        let encontrado = false;

        try {
            const contrasenas = this.obtenerContrasenas();
            const indice = contrasenas.findIndex(c => c.cedula === cedulaLimpia);
            if (indice !== -1) {
                contrasenas.splice(indice, 1);
                window.__datosFirebase.contrasenas = contrasenas;
                cambios.push('código de acceso'); encontrado = true;
            }
        } catch (e) { console.warn('⚠️ Error eliminando código de acceso:', e); }

        try {
            const codigos = this.obtenerCodigos();
            const filtrados = codigos.filter(c => c.cedula !== cedulaLimpia);
            if (filtrados.length !== codigos.length) {
                window.__datosFirebase.codigos = filtrados;
                cambios.push(`${codigos.length - filtrados.length} código(s)`); encontrado = true;
            }
        } catch (e) { console.warn('⚠️ Error eliminando códigos:', e); }

        try {
            const asignaciones = this.obtenerAsignacionesCompletas();
            const filtradas = asignaciones.filter(a => a.cedula !== cedulaLimpia);
            if (filtradas.length !== asignaciones.length) {
                window.__datosFirebase.asignaciones = filtradas;
                cambios.push('asignaciones de grados'); encontrado = true;
            }
        } catch (e) { console.warn('⚠️ Error eliminando asignaciones:', e); }

        try {
            const huellas = this.obtenerHuellas();
            if (huellas[cedulaLimpia]) {
                delete huellas[cedulaLimpia];
                window.__datosFirebase.huellas = huellas;
                cambios.push('huellas de equipo'); encontrado = true;
            }
        } catch (e) { console.warn('⚠️ Error eliminando huellas:', e); }

        try {
            const sesion = this.obtenerSesion();
            if (sesion && sesion.cedula === cedulaLimpia) { this.cerrarSesion(); cambios.push('sesión activa cerrada'); }
        } catch (e) {}

        // Encolar eliminación en Firebase
        if (window.SyncQueue && window.SyncQueue.encolar) {
            window.SyncQueue.encolar({
                tipo: 'eliminarDocente', clave: cedulaLimpia, payload: null,
                descripcion: `Eliminar docente ${cedulaLimpia}`
            });
            cambios.push('eliminación encolada para Firebase');
        } else if (window.eliminarDocenteCompleto) {
            try {
                await window.eliminarDocenteCompleto(cedulaLimpia);
                cambios.push('eliminado de Firebase');
            } catch (error) {
                console.error('❌ Error eliminando de Firebase:', error);
                cambios.push('error en Firebase: ' + error.message);
            }
        }

        window.dispatchEvent(new Event('passwordChanged'));
        window.dispatchEvent(new CustomEvent('docenteEliminado', { detail: { cedula: cedulaLimpia } }));
        if (!encontrado && !cambios.some(c => c.includes('Firebase'))) {
            return { exito: false, mensaje: 'No se encontró al docente en el sistema' };
        }
        return { exito: true, mensaje: `Docente ${cedulaLimpia} eliminado completamente del sistema (Local + Firebase)`, cedula: cedulaLimpia, cambios };
    },

    // ============================================
    // ✅ VALIDAR ACCESO DEL DOCENTE
    // ============================================
    validarAccesoDocente(cedula, codigoIngresado) {
        const estadoDocente = this.obtenerEstadoDocente(cedula);
        if (estadoDocente.existe && estadoDocente.estado === 'bloqueado') {
            return { exito: false, mensaje: `🔒 Su acceso ha sido bloqueado por el administrador.\nMotivo: ${estadoDocente.motivoBloqueo || 'Sin motivo especificado'}\nContacte al administrador.` };
        }
        if (!this.validarCedula(cedula)) {
            return { exito: false, mensaje: 'Formato de cédula inválido. Use el formato: 000-0000000-0' };
        }
        if (!codigoIngresado || codigoIngresado.length < 1 || codigoIngresado.length > 15) {
            return { exito: false, mensaje: 'El código de acceso debe tener entre 1 y 15 caracteres' };
        }
        const existente = this.obtenerContrasenas().find(c => c.cedula === cedula);
        if (!existente) {
            return { exito: false, mensaje: 'No se encontró un código de acceso para esta cédula. Contacte al administrador.' };
        }
        if (existente.estado === 'pausado') {
            return { exito: false, mensaje: 'Su acceso ha sido pausado por el administrador. Contacte al administrador.' };
        }
        if (existente.estado === 'bloqueado') {
            return { exito: false, mensaje: `🔒 Su acceso ha sido bloqueado por el administrador.\nMotivo: ${existente.motivoBloqueo || 'Sin motivo'}\nContacte al administrador.` };
        }

        let accesoValido = false;
        let tipoAcceso = '';
        if (existente.codigoAcceso && existente.codigoAcceso === codigoIngresado) {
            accesoValido = true; tipoAcceso = 'codigoAcceso';
        }
        if (!accesoValido && existente.contrasenaAlternativa) {
            const hashIngresado = this.hashPassword(codigoIngresado);
            if (existente.contrasenaAlternativa === hashIngresado) {
                accesoValido = true; tipoAcceso = 'contrasenaAlternativa';
            }
        }
        if (!accesoValido) {
            return { exito: false, mensaje: 'Código de acceso o contraseña alternativa incorrectos' };
        }

        const huellaActual = this.generarHuellaEquipo();
        const huellasAutorizadas = this.obtenerHuellasUsuario(cedula);
        if (huellasAutorizadas.length > 0 && !huellasAutorizadas.includes(huellaActual)) {
            const autorizar = confirm(`⚠️ Este equipo no está autorizado para el usuario ${cedula}.\n¿Desea autorizar este equipo para acceder?\n(Si selecciona "Cancelar", el acceso será denegado)`);
            if (!autorizar) {
                return { exito: false, mensaje: '❌ Acceso denegado. Este equipo no está autorizado para su usuario.' };
            }
            this.agregarHuellaUsuario(cedula, huellaActual);
        }

        const codigos = this.obtenerCodigos();
        const codigoDocente = codigos.find(c => c.cedula === cedula);
        if (codigoDocente && codigoDocente.estado === 'activo') {
            codigoDocente.estado = 'usado';
            codigoDocente.fechaUso = new Date().toISOString();
            this.guardarCodigos(codigos, cedula);
        }

        const session = {
            cedula: cedula,
            codigo: codigoDocente ? codigoDocente.codigo : '',
            nombre: existente.nombre || (codigoDocente ? codigoDocente.nombre : ''),
            fechaAcceso: new Date().toISOString(),
            huellaEquipo: huellaActual,
            tipoAcceso: tipoAcceso
        };
        sessionStorage.setItem(this.SESSION_KEY, JSON.stringify(session));
        return { exito: true, mensaje: 'Acceso exitoso. Bienvenido.', session: session };
    },

    // ============================================
    // ✅ GENERAR CÓDIGO (admin)
    // ============================================
    async generarCodigo(cedula, nombre) {
        if (!this.validarCedula(cedula)) return { exito: false, mensaje: 'Formato de cédula inválido. Use el formato: 000-0000000-0' };
        if (!nombre || nombre.trim() === '') return { exito: false, mensaje: 'El nombre del docente es obligatorio' };
        const codigos = this.obtenerCodigos();
        const existente = codigos.find(c => c.cedula === cedula && (c.estado === 'activo' || c.estado === 'pendiente'));
        if (existente) return { exito: false, mensaje: `Ya existe un código activo para esta cédula: ${existente.codigo}` };
        const longitud = Math.floor(Math.random() * 10) + 6;
        let codigo = '';
        for (let i = 0; i < longitud; i++) codigo += Math.floor(Math.random() * 10);
        const huellaEquipo = this.generarHuellaEquipo();
        const nuevoCodigo = {
            codigo: codigo, cedula: cedula, nombre: nombre.trim(),
            fechaGeneracion: new Date().toISOString(), fechaUso: null,
            estado: 'activo', huellaEquipo: huellaEquipo
        };
        codigos.push(nuevoCodigo);
        await this.guardarCodigos(codigos, cedula);
        return { exito: true, mensaje: 'Código generado exitosamente', codigo: codigo, huellaEquipo: huellaEquipo, nombre: nombre.trim() };
    },

    // ============================================
    // ✅ SESIÓN DEL DOCENTE (sessionStorage)
    // ============================================
    obtenerSesion() {
        try {
            const session = sessionStorage.getItem(this.SESSION_KEY);
            return session ? JSON.parse(session) : null;
        } catch (e) { return null; }
    },

    cerrarSesion() {
        try {
            sessionStorage.removeItem(this.SESSION_KEY);
            sessionStorage.removeItem(this.GRADO_COMPLETO_KEY);
            sessionStorage.removeItem(this.DATOS_SINCRONIZADOS_KEY);
            sessionStorage.removeItem(this.SECCION_ACTUAL_KEY);
            sessionStorage.removeItem(this.TANDA_ACTUAL_KEY);
            sessionStorage.removeItem(this.GRADO_ACTUAL_KEY);
            // Espejo en localStorage para iframes
            localStorage.removeItem('minerd_grado_actual');
            localStorage.removeItem('minerd_seccion_actual');
            localStorage.removeItem('minerd_tanda_actual');
            localStorage.removeItem('minerd_grado_completo');
            localStorage.removeItem('datosSincronizados');
        } catch (e) {}
    },

    estaAutenticado() {
        return this.obtenerSesion() !== null;
    },

    validarSesionActiva() {
        const session = this.obtenerSesion();
        if (!session) return { valido: false, motivo: 'No hay sesión activa' };
        const codigos = this.obtenerCodigos();
        const codigoEncontrado = codigos.find(c => c.codigo === session.codigo);
        if (!codigoEncontrado && session.codigo) {
            this.cerrarSesion();
            return { valido: false, motivo: 'Su código ha sido eliminado por el administrador.' };
        }
        if (codigoEncontrado && codigoEncontrado.estado === 'revocado') {
            this.cerrarSesion();
            return { valido: false, motivo: 'Su código ha sido revocado.' };
        }
        const huellaActual = this.generarHuellaEquipo();
        const huellasAutorizadas = this.obtenerHuellasUsuario(session.cedula);
        if (huellasAutorizadas.length > 0 && !huellasAutorizadas.includes(huellaActual)) {
            this.cerrarSesion();
            return { valido: false, motivo: 'Este equipo no está autorizado para su usuario.' };
        }
        const estadoDocente = this.obtenerEstadoDocente(session.cedula);
        if (estadoDocente.existe && estadoDocente.estado === 'bloqueado') {
            this.cerrarSesion();
            return { valido: false, motivo: `Su acceso ha sido bloqueado por el administrador.` };
        }
        return { valido: true, session: session };
    },

    obtenerHistorial() {
        return this.obtenerCodigos();
    },

    async revocarCodigo(codigo) {
        const codigos = this.obtenerCodigos();
        const codigoEncontrado = codigos.find(c => c.codigo === codigo);
        if (!codigoEncontrado) return { exito: false, mensaje: 'Código no encontrado' };
        if (codigoEncontrado.estado === 'usado') return { exito: false, mensaje: 'No se puede revocar un código ya utilizado' };
        codigoEncontrado.estado = 'revocado';
        await this.guardarCodigos(codigos, codigoEncontrado.cedula);
        return { exito: true, mensaje: 'Código revocado exitosamente' };
    },

    async eliminarCodigo(codigo) {
        const codigos = this.obtenerCodigos();
        const indice = codigos.findIndex(c => c.codigo === codigo);
        if (indice === -1) return { exito: false, mensaje: 'Código no encontrado' };
        const cedulaDelCodigo = codigos[indice].cedula;
        codigos.splice(indice, 1);
        await this.guardarCodigos(codigos, cedulaDelCodigo);
        return { exito: true, mensaje: 'Registro del docente eliminado permanentemente' };
    },

    obtenerEstadisticas() {
        const codigos = this.obtenerCodigos();
        const contrasenas = this.obtenerContrasenas();
        const huellas = this.obtenerHuellas();
        return {
            total: codigos.length,
            activos: codigos.filter(c => c.estado === 'activo').length,
            usados: codigos.filter(c => c.estado === 'usado').length,
            caducados: codigos.filter(c => c.estado === 'caducado').length,
            revocados: codigos.filter(c => c.estado === 'revocado').length,
            conCodigoAcceso: contrasenas.filter(c => c.estado === 'activo' || c.estado === 'pausado').length,
            conPasswordAlternativa: contrasenas.filter(c => c.contrasenaAlternativa).length,
            pausados: contrasenas.filter(c => c.estado === 'pausado').length,
            bloqueados: contrasenas.filter(c => c.estado === 'bloqueado').length,
            equiposRegistrados: Object.keys(huellas).length
        };
    },

    formatearFecha(fechaISO) {
        if (!fechaISO) return 'N/A';
        const fecha = new Date(fechaISO);
        return fecha.toLocaleString('es-DO', {
            year: 'numeric', month: '2-digit', day: '2-digit',
            hour: '2-digit', minute: '2-digit'
        });
    },

    // ============================================
    // 📚 ASIGNACIONES (legacy) — leen de Firestore
    // ============================================
    GRADOS_DISPONIBLES: ['Primer Grado', 'Segundo Grado', 'Tercer Grado', 'Cuarto Grado', 'Quinto Grado', 'Sexto Grado'],

    obtenerAsignaciones() {
        // Legacy: convertir asignaciones completas a grados planos
        const completas = this.obtenerAsignacionesCompletas();
        return completas.map(a => ({
            cedula: a.cedula,
            grados: (a.asignaciones || []).map(item => item.grado),
            fechaAsignacion: a.fechaAsignacion || new Date().toISOString(),
            fechaActualizacion: a.fechaActualizacion || new Date().toISOString()
        }));
    },

    async guardarAsignaciones(asignaciones) {
        // Legacy: ignorar (la fuente es asignaciones completas)
        console.warn('⚠️ guardarAsignaciones (legacy) llamada. Use guardarAsignacionesCompletas.');
    },

    obtenerGradosAsignados(cedula) {
        if (!cedula) return [];
        const encontrado = this.obtenerAsignaciones().find(a => a.cedula === cedula);
        return encontrado ? encontrado.grados : [];
    },

    // ============================================
    // ✅ ASIGNACIONES COMPLETAS (Firestore)
    // ============================================
    obtenerAsignacionesCompletas() {
        return [...this._datos().asignaciones];
    },

    async guardarAsignacionesCompletas(asignaciones, cedula = null) {
        window.__datosFirebase.asignaciones = asignaciones;
        if (window.SyncQueue && window.SyncQueue.encolar) {
            if (cedula) {
                const asigDocente = asignaciones.find(a => a.cedula === cedula);
                if (asigDocente) {
                    window.SyncQueue.encolar({
                        tipo: 'asignaciones', clave: cedula,
                        payload: asigDocente.asignaciones,
                        descripcion: `Asignaciones de ${cedula}`
                    });
                }
            } else {
                asignaciones.forEach(a => {
                    window.SyncQueue.encolar({
                        tipo: 'asignaciones', clave: a.cedula,
                        payload: a.asignaciones,
                        descripcion: `Asignaciones de ${a.cedula}`
                    });
                });
            }
        } else if (window.guardarAsignacionesFirebase) {
            if (cedula) {
                const asigDocente = asignaciones.find(a => a.cedula === cedula);
                if (asigDocente) {
                    try { await window.guardarAsignacionesFirebase(cedula, asigDocente.asignaciones); }
                    catch (e) { console.error('❌ Error guardando asignaciones:', e); }
                }
            } else {
                for (const a of asignaciones) {
                    try { await window.guardarAsignacionesFirebase(a.cedula, a.asignaciones); }
                    catch (e) { console.error('❌ Error guardando asignaciones:', e); }
                }
            }
        }
        return { exito: true, mensaje: 'Asignaciones guardadas correctamente' };
    },

    obtenerAsignacionesDocente(cedula) {
        if (!cedula) return [];
        const encontrado = this.obtenerAsignacionesCompletas().find(a => a.cedula === cedula);
        return encontrado ? encontrado.asignaciones : [];
    },

    async guardarAsignacionesDocente(cedula, asignaciones) {
        if (!cedula) return { exito: false, mensaje: 'Cédula requerida' };
        if (asignaciones && asignaciones.length > 8) return { exito: false, mensaje: 'Máximo 8 asignaciones por docente' };
        const todas = this.obtenerAsignacionesCompletas();
        const existente = todas.find(a => a.cedula === cedula);
        if (existente) {
            existente.asignaciones = asignaciones || [];
            existente.fechaActualizacion = new Date().toISOString();
        } else {
            todas.push({
                cedula, asignaciones: asignaciones || [],
                fechaAsignacion: new Date().toISOString(),
                fechaActualizacion: new Date().toISOString()
            });
        }
        return await this.guardarAsignacionesCompletas(todas, cedula);
    },

    obtenerAsignacionesFormateadas(cedula) {
        return this.obtenerAsignacionesDocente(cedula).map(item => {
            let texto = item.grado;
            if (item.seccion) texto += `- Sección ${item.seccion}`;
            if (item.tanda) texto += `- ${item.tanda}`;
            return { ...item, textoCompleto: texto };
        });
    },

    docenteTieneAsignaciones(cedula) {
        const asignaciones = this.obtenerAsignacionesDocente(cedula);
        return asignaciones && asignaciones.length > 0;
    },

    // ============================================
    // 📝 GRADO SELECCIONADO (sessionStorage + espejo localStorage)
    // ============================================
    guardarGradoSeleccionado(cedula, grado) {
        try {
            sessionStorage.setItem(this.GRADO_POR_CEDULA_KEY + cedula, grado);
            sessionStorage.setItem(this.GRADO_ACTUAL_KEY, grado);
            // Espejo para iframes
            localStorage.setItem('minerd_grado_actual', grado);
        } catch (e) { console.error('Error guardando grado seleccionado:', e); }
    },

    obtenerGradoSeleccionado(cedula) {
        try {
            return sessionStorage.getItem(this.GRADO_POR_CEDULA_KEY + cedula)
                || sessionStorage.getItem(this.GRADO_ACTUAL_KEY)
                || localStorage.getItem('minerd_grado_actual')
                || null;
        } catch (e) { return null; }
    },

    eliminarGradoSeleccionado(cedula) {
        try {
            sessionStorage.removeItem(this.GRADO_POR_CEDULA_KEY + cedula);
            sessionStorage.removeItem(this.GRADO_ACTUAL_KEY);
            localStorage.removeItem('minerd_grado_actual');
        } catch (e) {}
    },

    guardarGradoCompleto(grado, seccion, tanda) {
        try {
            const completo = { grado, seccion, tanda };
            sessionStorage.setItem(this.GRADO_COMPLETO_KEY, JSON.stringify(completo));
            sessionStorage.setItem(this.SECCION_ACTUAL_KEY, seccion || '');
            sessionStorage.setItem(this.TANDA_ACTUAL_KEY, tanda || '');
            // Espejo para iframes
            localStorage.setItem('minerd_grado_completo', JSON.stringify(completo));
            localStorage.setItem('minerd_seccion_actual', seccion || '');
            localStorage.setItem('minerd_tanda_actual', tanda || '');
            localStorage.setItem('minerd_grado_actual', grado || '');
        } catch (e) {}
    },

    obtenerGradoCompleto() {
        try {
            const raw = sessionStorage.getItem(this.GRADO_COMPLETO_KEY);
            if (raw) return JSON.parse(raw);
            const raw2 = localStorage.getItem('minerd_grado_completo');
            if (raw2) return JSON.parse(raw2);
        } catch (e) {}
        return null;
    },

    guardarDatosSincronizados(datos) {
        try {
            sessionStorage.setItem(this.DATOS_SINCRONIZADOS_KEY, JSON.stringify(datos));
            localStorage.setItem('datosSincronizados', JSON.stringify(datos));
        } catch (e) {}
    },

    obtenerDatosSincronizados() {
        try {
            const raw = sessionStorage.getItem(this.DATOS_SINCRONIZADOS_KEY);
            if (raw) return JSON.parse(raw);
            const raw2 = localStorage.getItem('datosSincronizados');
            if (raw2) return JSON.parse(raw2);
        } catch (e) {}
        return null;
    },

    // ============================================
    // 🎨 PORTADAS COMPLETAS (Firestore)
    // ============================================
    _generarClavePortada(grado, seccion, tanda) {
        return `${(grado || '').trim()}|${(seccion || '').trim()}|${(tanda || '').trim()}`;
    },

    obtenerPortadasCompletas() {
        return { ...this._datos().portadas };
    },

    async marcarPortadaCompleta(grado, seccion, tanda) {
        if (!grado) return { exito: false, mensaje: 'Grado requerido' };
        const clave = this._generarClavePortada(grado, seccion, tanda);
        const portadas = this.obtenerPortadasCompletas();
        portadas[clave] = {
            completa: true, fecha: new Date().toISOString(),
            grado, seccion: seccion || '', tanda: tanda || ''
        };
        window.__datosFirebase.portadas = portadas;
        if (window.guardarPortadaCompletaFirebase) {
            try { await window.guardarPortadaCompletaFirebase(grado, seccion, tanda); }
            catch (e) { console.error('❌ Error guardando portada en Firebase:', e); }
        }
        window.dispatchEvent(new CustomEvent('portadaCompletada', { detail: { grado, seccion, tanda, clave } }));
        return { exito: true, mensaje: 'Portada marcada como completada' };
    },

    async desmarcarPortadaCompleta(grado, seccion, tanda) {
        const clave = this._generarClavePortada(grado, seccion, tanda);
        const portadas = this.obtenerPortadasCompletas();
        if (portadas[clave]) {
            delete portadas[clave];
            window.__datosFirebase.portadas = portadas;
            if (window.desmarcarPortadaCompletaFirebase) {
                try { await window.desmarcarPortadaCompletaFirebase(grado, seccion, tanda); }
                catch (e) { console.error('❌ Error desmarcando portada:', e); }
            }
            return { exito: true, mensaje: 'Portada desmarcada' };
        }
        return { exito: false, mensaje: 'La portada no estaba marcada' };
    },

    verificarPortadaLlena(grado, seccion, tanda) {
        if (!grado) return false;
        const clave = this._generarClavePortada(grado, seccion, tanda);
        const portadas = this.obtenerPortadasCompletas();
        return !!(portadas[clave] && portadas[clave].completa === true);
    },

    obtenerInfoPortada(grado, seccion, tanda) {
        if (!grado) return null;
        const clave = this._generarClavePortada(grado, seccion, tanda);
        const portadas = this.obtenerPortadasCompletas();
        return portadas[clave] || null;
    },

    listarPortadasCompletas() {
        const portadas = this.obtenerPortadasCompletas();
        return Object.values(portadas).filter(p => p.completa === true);
    },

    // ============================================
    // 📋 DATOS DE PORTADA (Firestore)
    // ============================================
    obtenerDatosPortadaCompleta(grado, seccion, tanda) {
        const clave = this._generarClavePortada(grado, seccion, tanda);
        return this._datos().portadasDatos[clave] || null;
    },

    async guardarDatosPortadaCompleta(grado, seccion, tanda, datos) {
        const clave = this._generarClavePortada(grado, seccion, tanda);
        window.__datosFirebase.portadasDatos[clave] = {
            datos, fechaCompletada: new Date().toISOString(), completa: true
        };
        if (window.guardarDatosPortadaFirebase) {
            try { await window.guardarDatosPortadaFirebase(grado, seccion, tanda, datos); }
            catch (e) { console.error('❌ Error guardando datos de portada:', e); }
        }
        return { exito: true };
    },

    // ============================================
    // 👥 DOCENTES CON ASIGNACIONES
    // ============================================
    obtenerDocentesConAsignacionesCompletas() {
        const asignaciones = this.obtenerAsignacionesCompletas();
        const contrasenas = this.obtenerContrasenas();
        const codigos = this.obtenerCodigos();
        const docentesMap = {};

        contrasenas.forEach(c => {
            if (!docentesMap[c.cedula]) {
                docentesMap[c.cedula] = {
                    cedula: c.cedula, nombre: c.nombre || 'Sin nombre',
                    asignaciones: [], estado: c.estado || 'activo', tieneCodigoAcceso: true
                };
            } else {
                if (c.nombre) docentesMap[c.cedula].nombre = c.nombre;
                docentesMap[c.cedula].estado = c.estado || 'activo';
                docentesMap[c.cedula].tieneCodigoAcceso = true;
            }
        });

        codigos.forEach(c => {
            if (!docentesMap[c.cedula]) {
                docentesMap[c.cedula] = {
                    cedula: c.cedula, nombre: c.nombre || 'Sin nombre',
                    asignaciones: [], estado: 'pendiente', tieneCodigoAcceso: false
                };
            } else if (c.nombre) {
                docentesMap[c.cedula].nombre = c.nombre;
            }
        });

        asignaciones.forEach(a => {
            if (docentesMap[a.cedula]) {
                docentesMap[a.cedula].asignaciones = a.asignaciones || [];
                docentesMap[a.cedula].fechaAsignacion = a.fechaAsignacion || null;
                docentesMap[a.cedula].fechaActualizacion = a.fechaActualizacion || null;
            } else {
                docentesMap[a.cedula] = {
                    cedula: a.cedula, nombre: 'Sin nombre',
                    asignaciones: a.asignaciones || [], estado: 'activo',
                    tieneCodigoAcceso: false,
                    fechaAsignacion: a.fechaAsignacion || null,
                    fechaActualizacion: a.fechaActualizacion || null
                };
                const cod = codigos.find(c => c.cedula === a.cedula);
                if (cod && cod.nombre) docentesMap[a.cedula].nombre = cod.nombre;
            }
        });

        let docentes = Object.values(docentesMap);
        docentes.sort((a, b) => {
            const aTiene = a.asignaciones && a.asignaciones.length > 0;
            const bTiene = b.asignaciones && b.asignaciones.length > 0;
            if (aTiene && !bTiene) return -1;
            if (!aTiene && bTiene) return 1;
            return (a.nombre || '').localeCompare(b.nombre || '');
        });
        return docentes;
    },

    obtenerUsuariosEquipo() {
        const huellas = this.obtenerHuellas();
        const contrasenas = this.obtenerContrasenas();
        const huellaActual = this.generarHuellaEquipo();
        const usuarios = [];
        for (const [cedula, huellasLista] of Object.entries(huellas)) {
            if (huellasLista.includes(huellaActual)) {
                const docente = contrasenas.find(c => c.cedula === cedula);
                if (docente) {
                    usuarios.push({
                        cedula, nombre: docente.nombre || 'Sin nombre',
                        estado: docente.estado || 'activo',
                        ultimoAcceso: docente.fechaActualizacion || new Date().toISOString()
                    });
                }
            }
        }
        usuarios.sort((a, b) => new Date(b.ultimoAcceso) - new Date(a.ultimoAcceso));
        return usuarios;
    }
};

if (typeof module !== 'undefined' && module.exports) {
    module.exports = AuthSystem;
}