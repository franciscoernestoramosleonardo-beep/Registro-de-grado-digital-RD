/* ============================================
SISTEMA DE AUTENTICACIÓN - MINERD
Registro de Grado - Nivel Primario
✅ Código de Acceso: hasta 15 caracteres (cualquier tipo)
✅ MODIFICACIÓN 1: Código corto automático (6-15 dígitos numéricos)
✅ MODIFICACIÓN 2: Contraseña alternativa del docente
✅ MODIFICACIÓN 3: Gestión de portadas completas (flujo inteligente)
✅ NUEVO: Sincronización de PORTADAS con Firebase (por cédula)
✅ NUEVO: Sincronización de BOLETINES con Firebase (por cédula)
✅ NUEVO: Sincronización de HUELLAS con Firebase
✅ NUEVO: Verificación de sesión en tiempo real
============================================ */
const AuthSystem = {
STORAGE_KEY: 'minerd_codigos_docentes',
SESSION_KEY: 'minerd_session_activa',
CORRELATIVO_KEY: 'minerd_correlativo_actual',
CONTRASENAS_KEY: 'minerd_contrasenas_docentes',
HUELLAS_EQUIPO_KEY: 'minerd_huellas_equipo',
ASIGNACIONES_COMPLETAS_KEY: 'minerd_asignaciones_completas',
PORTADAS_COMPLETAS_KEY: 'minerd_portadas_completas',
// ✅ NUEVO: Claves para sincronización con Firebase
PORTADAS_FIREBASE_KEY: 'minerd_portadas_firebase_sync',
BOLETINES_FIREBASE_KEY: 'minerd_boletines_firebase_sync',
ESTUDIANTES_FIREBASE_KEY: 'minerd_estudiantes_firebase',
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
try {
const datos = localStorage.getItem(this.HUELLAS_EQUIPO_KEY);
return datos ? JSON.parse(datos) : {};
} catch (e) {
console.error('Error obteniendo huellas:', e);
return {};
}
},
guardarHuellas(huellas) {
try {
localStorage.setItem(this.HUELLAS_EQUIPO_KEY, JSON.stringify(huellas));
// ✅ NUEVO: Sincronizar huellas con Firebase
this.sincronizarHuellasConFirebase();
} catch (e) {
console.error('Error guardando huellas:', e);
}
},
// ✅ NUEVO: Sincroniza todas las huellas con Firebase
async sincronizarHuellasConFirebase() {
try {
if (!window.guardarHuellasFirebase) return;
const huellas = this.obtenerHuellas();
// Enviar cada cédula con sus huellas
const promesas = [];
for (const [cedula, listaHuellas] of Object.entries(huellas)) {
promesas.push(window.guardarHuellasFirebase(cedula, listaHuellas));
}
if (promesas.length > 0) {
await Promise.all(promesas);
console.log(`✅ Huellas sincronizadas con Firebase (${promesas.length} docentes)`);
}
} catch (e) {
console.warn('⚠️ Error sincronizando huellas con Firebase:', e);
}
},
agregarHuellaUsuario(cedula, huella) {
const huellas = this.obtenerHuellas();
if (!huellas[cedula]) {
huellas[cedula] = [];
}
if (!huellas[cedula].includes(huella)) {
huellas[cedula].push(huella);
this.guardarHuellas(huellas);
console.log(`✅ Huella agregada para ${cedula}: ${huella}`);
return true;
}
return false;
},
obtenerHuellasUsuario(cedula) {
const huellas = this.obtenerHuellas();
return huellas[cedula] || [];
},
verificarHuellaUsuario(cedula, huella) {
const huellas = this.obtenerHuellasUsuario(cedula);
return huellas.includes(huella);
},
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
obtenerCodigos() {
const datos = localStorage.getItem(this.STORAGE_KEY);
return datos ? JSON.parse(datos) : [];
},
guardarCodigos(codigos, cedula = null) {
localStorage.setItem(this.STORAGE_KEY, JSON.stringify(codigos));
if (window.guardarCodigoFirebase && cedula) {
const cod = codigos.find(c => c.cedula === cedula);
if (cod) {
window.guardarCodigoFirebase(cedula, {
nombre: cod.nombre,
codigo: cod.codigo,
estado: cod.estado
});
}
}
},
obtenerCorrelativo() {
return parseInt(localStorage.getItem(this.CORRELATIVO_KEY) || '0');
},
incrementarCorrelativo() {
let correlativo = this.obtenerCorrelativo();
correlativo++;
localStorage.setItem(this.CORRELATIVO_KEY, correlativo.toString());
return correlativo;
},
obtenerContrasenas() {
const datos = localStorage.getItem(this.CONTRASENAS_KEY);
return datos ? JSON.parse(datos) : [];
},
guardarContrasenas(contrasenas, cedula = null) {
localStorage.setItem(this.CONTRASENAS_KEY, JSON.stringify(contrasenas));
if (window.guardarContrasenaFirebase && cedula) {
const con = contrasenas.find(c => c.cedula === cedula);
if (con) {
window.guardarContrasenaFirebase(cedula, {
nombre: con.nombre || '',
codigo: con.codigo || '',
codigoAcceso: con.codigoAcceso || '',
contrasenaAlternativa: con.contrasenaAlternativa || null,
tieneContrasenaAlternativa: !!con.contrasenaAlternativa,
huellaEquipo: con.huellaEquipo || '',
tieneCodigoAcceso: !!con.codigoAcceso,
estado: con.estado || 'activo',
fechaCreacion: con.fechaCreacion,
fechaActualizacion: con.fechaActualizacion
}).catch(err => console.error('❌ Error guardando en Firebase:', err));
}
}
window.dispatchEvent(new Event('passwordChanged'));
},
async guardarCodigoAccesoDocente(cedula, codigoRegistro, codigoAcceso, huellaEquipo, nombre) {
if (!this.validarCodigoAcceso(codigoAcceso)) {
return { exito: false, mensaje: 'El código de acceso debe tener entre 1 y 15 caracteres' };
}
const contrasenas = this.obtenerContrasenas();
const existente = contrasenas.find(c => c.cedula === cedula);
if (existente) {
existente.codigoAcceso = codigoAcceso;
existente.codigo = codigoRegistro;
existente.huellaEquipo = huellaEquipo;
existente.fechaActualizacion = new Date().toISOString();
existente.estado = 'activo';
if (nombre) existente.nombre = nombre;
} else {
contrasenas.push({
cedula: cedula,
codigo: codigoRegistro,
codigoAcceso: codigoAcceso,
contrasenaAlternativa: null,
huellaEquipo: huellaEquipo,
nombre: nombre || '',
fechaCreacion: new Date().toISOString(),
fechaActualizacion: new Date().toISOString(),
estado: 'activo'
});
}
try {
await this.guardarContrasenas(contrasenas, cedula);
console.log('✅ Código de acceso guardado localmente y sincronizado con Firebase');
} catch (error) {
console.error('❌ Fallo crítico al sincronizar con Firebase:', error);
}
this.agregarHuellaUsuario(cedula, huellaEquipo);
return { exito: true, mensaje: 'Código de acceso guardado exitosamente' };
},
cambiarPasswordAdmin(cedula, nuevaPassword) {
const contrasenas = this.obtenerContrasenas();
const existente = contrasenas.find(c => c.cedula === cedula);
if (!existente) {
return { exito: false, mensaje: 'No se encontró registro para esta cédula' };
}
existente.password = this.hashPassword(nuevaPassword);
existente.fechaActualizacion = new Date().toISOString();
this.guardarContrasenas(contrasenas, cedula);
return { exito: true, mensaje: 'Contraseña actualizada por el administrador' };
},
cambiarPasswordAlternativa(cedula, nuevaPassword) {
const contrasenas = this.obtenerContrasenas();
const existente = contrasenas.find(c => c.cedula === cedula);
if (!existente) {
return { exito: false, mensaje: 'No se encontró registro para esta cédula' };
}
if (!nuevaPassword || nuevaPassword.length < 6) {
return { exito: false, mensaje: 'La contraseña alternativa debe tener mínimo 6 caracteres' };
}
existente.contrasenaAlternativa = this.hashPassword(nuevaPassword);
existente.fechaActualizacion = new Date().toISOString();
this.guardarContrasenas(contrasenas, cedula);
return { exito: true, mensaje: 'Contraseña alternativa guardada. El docente puede entrar con el código de acceso O la contraseña alternativa.' };
},
eliminarPasswordAlternativa(cedula) {
const contrasenas = this.obtenerContrasenas();
const existente = contrasenas.find(c => c.cedula === cedula);
if (!existente) {
return { exito: false, mensaje: 'No se encontró registro para esta cédula' };
}
if (!existente.contrasenaAlternativa) {
return { exito: false, mensaje: 'El docente no tiene contraseña alternativa' };
}
existente.contrasenaAlternativa = null;
existente.fechaActualizacion = new Date().toISOString();
this.guardarContrasenas(contrasenas, cedula);
return { exito: true, mensaje: 'Contraseña alternativa eliminada. El docente solo podrá entrar con su código de acceso original.' };
},
obtenerPasswordAlternativa(cedula) {
const contrasenas = this.obtenerContrasenas();
const existente = contrasenas.find(c => c.cedula === cedula);
if (!existente) return null;
return existente.contrasenaAlternativa || null;
},
tienePasswordAlternativa(cedula) {
const contrasenas = this.obtenerContrasenas();
const existente = contrasenas.find(c => c.cedula === cedula);
if (!existente) return false;
return !!existente.contrasenaAlternativa;
},
pausarAccesoDocente(cedula) {
const contrasenas = this.obtenerContrasenas();
const existente = contrasenas.find(c => c.cedula === cedula);
if (!existente) {
return { exito: false, mensaje: 'No se encontró registro para esta cédula' };
}
if (existente.estado === 'activo') {
existente.estado = 'pausado';
this.guardarContrasenas(contrasenas, cedula);
return { exito: true, mensaje: 'Acceso pausado. El docente no podrá ingresar.' };
} else if (existente.estado === 'pausado') {
existente.estado = 'activo';
this.guardarContrasenas(contrasenas, cedula);
return { exito: true, mensaje: 'Acceso reactivado.' };
}
return { exito: false, mensaje: 'Estado no válido' };
},
async eliminarPasswordDocente(cedula) {
const contrasenas = this.obtenerContrasenas();
const indice = contrasenas.findIndex(c => c.cedula === cedula);
if (indice === -1) {
return { exito: false, mensaje: 'No se encontró registro para esta cédula' };
}
contrasenas.splice(indice, 1);
this.guardarContrasenas(contrasenas, null);
if (window.eliminarContrasenaFirebase) {
window.eliminarContrasenaFirebase(cedula).catch(err => console.error('❌ Error borrando en Firebase:', err));
}
return { exito: true, mensaje: 'Código de acceso eliminado. El administrador debe asignar uno nuevo.' };
},
bloquearDocente(cedula, motivo) {
const contrasenas = this.obtenerContrasenas();
const existente = contrasenas.find(c => c.cedula === cedula);
if (!existente) {
return { exito: false, mensaje: 'Docente no encontrado' };
}
existente.estado = 'bloqueado';
existente.motivoBloqueo = motivo || 'Bloqueado por el administrador';
existente.fechaBloqueo = new Date().toISOString();
existente.fechaActualizacion = new Date().toISOString();
this.guardarContrasenas(contrasenas, cedula);
return {
exito: true,
mensaje: `Docente bloqueado: ${motivo || 'Sin motivo especificado'}`,
estado: 'bloqueado'
};
},
desbloquearDocente(cedula) {
const contrasenas = this.obtenerContrasenas();
const existente = contrasenas.find(c => c.cedula === cedula);
if (!existente) {
return { exito: false, mensaje: 'Docente no encontrado' };
}
if (existente.estado === 'pausado') {
existente.estado = 'pausado';
} else {
existente.estado = 'activo';
}
existente.motivoBloqueo = null;
existente.fechaBloqueo = null;
existente.fechaActualizacion = new Date().toISOString();
this.guardarContrasenas(contrasenas, cedula);
return {
exito: true,
mensaje: 'Docente desbloqueado correctamente',
estado: existente.estado
};
},
obtenerEstadoDocente(cedula) {
const contrasenas = this.obtenerContrasenas();
const existente = contrasenas.find(c => c.cedula === cedula);
if (!existente) {
return { existe: false };
}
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
const contrasenas = this.obtenerContrasenas();
const enContrasenas = contrasenas.find(c => c.cedula === cedula);
if (enContrasenas && enContrasenas.nombre) {
return enContrasenas.nombre;
}
const codigos = this.obtenerCodigos();
const enCodigos = codigos.find(c => c.cedula === cedula);
if (enCodigos && enCodigos.nombre) {
return enCodigos.nombre;
}
return null;
},
actualizarNombreDocente(cedula, nombre) {
if (!cedula) {
return { exito: false, mensaje: 'Cédula requerida' };
}
if (!nombre || nombre.trim() === '') {
return { exito: false, mensaje: 'El nombre no puede estar vacío' };
}
const nombreLimpio = nombre.trim().toUpperCase();
let actualizado = false;
const contrasenas = this.obtenerContrasenas();
const enContrasenas = contrasenas.find(c => c.cedula === cedula);
if (enContrasenas) {
enContrasenas.nombre = nombreLimpio;
enContrasenas.fechaActualizacion = new Date().toISOString();
this.guardarContrasenas(contrasenas, cedula);
actualizado = true;
}
const codigos = this.obtenerCodigos();
let codigosActualizados = 0;
codigos.forEach(c => {
if (c.cedula === cedula) {
c.nombre = nombreLimpio;
codigosActualizados++;
}
});
if (codigosActualizados > 0) {
this.guardarCodigos(codigos, cedula);
actualizado = true;
}
try {
const asignaciones = this.obtenerAsignacionesCompletas();
const enAsignaciones = asignaciones.find(a => a.cedula === cedula);
if (enAsignaciones) {
enAsignaciones.nombre = nombreLimpio;
enAsignaciones.fechaActualizacion = new Date().toISOString();
this.guardarAsignacionesCompletas(asignaciones, cedula);
actualizado = true;
}
} catch (e) {
console.warn('⚠️ No se pudo actualizar en asignaciones:', e);
}
try {
const sesion = this.obtenerSesion();
if (sesion && sesion.cedula === cedula) {
sesion.nombre = nombreLimpio;
localStorage.setItem(this.SESSION_KEY, JSON.stringify(sesion));
}
} catch (e) {}
if (!actualizado) {
return { exito: false, mensaje: 'No se encontró al docente en el sistema' };
}
window.dispatchEvent(new Event('passwordChanged'));
window.dispatchEvent(new CustomEvent('nombreDocenteActualizado', {
detail: { cedula, nombre: nombreLimpio }
}));
return {
exito: true,
mensaje: `Nombre actualizado a "${nombreLimpio}"`,
nombre: nombreLimpio
};
},
actualizarCedulaDocente(cedulaVieja, cedulaNueva) {
if (!cedulaVieja || !cedulaNueva) {
return { exito: false, mensaje: 'Cédula actual y nueva son requeridas' };
}
const cedulaViejaLimpia = cedulaVieja.trim();
const cedulaNuevaLimpia = cedulaNueva.trim();
if (!this.validarCedula(cedulaNuevaLimpia)) {
return { exito: false, mensaje: 'Formato de cédula inválido. Use el formato: 000-0000000-0' };
}
if (cedulaViejaLimpia === cedulaNuevaLimpia) {
return { exito: false, mensaje: 'La cédula nueva es igual a la actual' };
}
const contrasenasCheck = this.obtenerContrasenas();
const codigosCheck = this.obtenerCodigos();
const existeEnContrasenas = contrasenasCheck.some(c => c.cedula === cedulaNuevaLimpia);
const existeEnCodigos = codigosCheck.some(c => c.cedula === cedulaNuevaLimpia);
if (existeEnContrasenas || existeEnCodigos) {
return {
exito: false,
mensaje: `La cédula ${cedulaNuevaLimpia} ya está registrada para otro docente. No se puede duplicar.`
};
}
let actualizado = false;
const cambios = [];
const contrasenas = this.obtenerContrasenas();
const enContrasenas = contrasenas.find(c => c.cedula === cedulaViejaLimpia);
if (enContrasenas) {
enContrasenas.cedula = cedulaNuevaLimpia;
enContrasenas.fechaActualizacion = new Date().toISOString();
this.guardarContrasenas(contrasenas, cedulaNuevaLimpia);
actualizado = true;
cambios.push('códigos de acceso');
}
const codigos = this.obtenerCodigos();
let codigosActualizados = 0;
codigos.forEach(c => {
if (c.cedula === cedulaViejaLimpia) {
c.cedula = cedulaNuevaLimpia;
codigosActualizados++;
}
});
if (codigosActualizados > 0) {
this.guardarCodigos(codigos, cedulaNuevaLimpia);
actualizado = true;
cambios.push(`${codigosActualizados} código(s)`);
}
try {
const asignaciones = this.obtenerAsignacionesCompletas();
const enAsignaciones = asignaciones.find(a => a.cedula === cedulaViejaLimpia);
if (enAsignaciones) {
enAsignaciones.cedula = cedulaNuevaLimpia;
enAsignaciones.fechaActualizacion = new Date().toISOString();
this.guardarAsignacionesCompletas(asignaciones, cedulaNuevaLimpia);
actualizado = true;
cambios.push('asignaciones');
}
} catch (e) {
console.warn('⚠️ No se pudo actualizar en asignaciones:', e);
}
try {
const asignacionesLegacy = this.obtenerAsignaciones();
const enLegacy = asignacionesLegacy.find(a => a.cedula === cedulaViejaLimpia);
if (enLegacy) {
enLegacy.cedula = cedulaNuevaLimpia;
enLegacy.fechaActualizacion = new Date().toISOString();
this.guardarAsignaciones(asignacionesLegacy);
cambios.push('grados legacy');
}
} catch (e) {
console.warn('⚠️ No se pudo actualizar en asignaciones legacy:', e);
}
try {
const huellas = this.obtenerHuellas();
if (huellas[cedulaViejaLimpia]) {
huellas[cedulaNuevaLimpia] = huellas[cedulaViejaLimpia];
delete huellas[cedulaViejaLimpia];
this.guardarHuellas(huellas);
cambios.push('huellas de equipo');
}
} catch (e) {
console.warn('⚠️ No se pudo actualizar huellas:', e);
}
try {
const sesion = this.obtenerSesion();
if (sesion && sesion.cedula === cedulaViejaLimpia) {
sesion.cedula = cedulaNuevaLimpia;
localStorage.setItem(this.SESSION_KEY, JSON.stringify(sesion));
cambios.push('sesión activa');
}
} catch (e) {}
try {
const gradoActual = localStorage.getItem(`minerd_grado_actual_${cedulaViejaLimpia}`);
if (gradoActual) {
localStorage.setItem(`minerd_grado_actual_${cedulaNuevaLimpia}`, gradoActual);
localStorage.removeItem(`minerd_grado_actual_${cedulaViejaLimpia}`);
cambios.push('grado actual');
}
} catch (e) {}
try {
const clavesBoletin = [];
for (let i = 0; i < localStorage.length; i++) {
const key = localStorage.key(i);
if (key && key.startsWith(`boletin_${cedulaViejaLimpia}_`)) {
clavesBoletin.push(key);
}
}
clavesBoletin.forEach(key => {
const valor = localStorage.getItem(key);
const nuevaKey = key.replace(`boletin_${cedulaViejaLimpia}_`, `boletin_${cedulaNuevaLimpia}_`);
localStorage.setItem(nuevaKey, valor);
localStorage.removeItem(key);
});
if (clavesBoletin.length > 0) {
cambios.push(`${clavesBoletin.length} boletín(es)`);
}
} catch (e) {}
if (!actualizado) {
return { exito: false, mensaje: 'No se encontró al docente en el sistema' };
}
window.dispatchEvent(new Event('passwordChanged'));
window.dispatchEvent(new CustomEvent('cedulaDocenteActualizada', {
detail: { cedulaVieja: cedulaViejaLimpia, cedulaNueva: cedulaNuevaLimpia }
}));
return {
exito: true,
mensaje: `Cédula actualizada: ${cedulaViejaLimpia} → ${cedulaNuevaLimpia}`,
cedulaVieja: cedulaViejaLimpia,
cedulaNueva: cedulaNuevaLimpia,
cambios: cambios
};
},
async eliminarDocenteCompleto(cedula) {
if (!cedula) {
return { exito: false, mensaje: 'Cédula requerida' };
}
const cedulaLimpia = cedula.trim();
const cambios = [];
let encontrado = false;
try {
const contrasenas = this.obtenerContrasenas();
const indice = contrasenas.findIndex(c => c.cedula === cedulaLimpia);
if (indice !== -1) {
contrasenas.splice(indice, 1);
this.guardarContrasenas(contrasenas, null);
cambios.push('código de acceso');
encontrado = true;
}
} catch (e) {
console.warn('⚠️ Error eliminando código de acceso:', e);
}
try {
const codigos = this.obtenerCodigos();
const codigosOriginales = codigos.length;
const codigosFiltrados = codigos.filter(c => c.cedula !== cedulaLimpia);
if (codigosFiltrados.length !== codigosOriginales) {
this.guardarCodigos(codigosFiltrados, null);
cambios.push(`${codigosOriginales - codigosFiltrados.length} código(s)`);
encontrado = true;
}
} catch (e) {
console.warn('⚠️ Error eliminando códigos:', e);
}
try {
const asignaciones = this.obtenerAsignacionesCompletas();
const asigOriginales = asignaciones.length;
const asigFiltradas = asignaciones.filter(a => a.cedula !== cedulaLimpia);
if (asigFiltradas.length !== asigOriginales) {
this.guardarAsignacionesCompletas(asigFiltradas, null);
cambios.push('asignaciones de grados');
encontrado = true;
}
} catch (e) {
console.warn('⚠️ Error eliminando asignaciones:', e);
}
try {
const asignacionesLegacy = this.obtenerAsignaciones();
const legOriginales = asignacionesLegacy.length;
const legFiltradas = asignacionesLegacy.filter(a => a.cedula !== cedulaLimpia);
if (legFiltradas.length !== legOriginales) {
this.guardarAsignaciones(legFiltradas);
cambios.push('asignaciones legacy');
encontrado = true;
}
} catch (e) {
console.warn('⚠️ Error eliminando asignaciones legacy:', e);
}
try {
const huellas = this.obtenerHuellas();
if (huellas[cedulaLimpia]) {
delete huellas[cedulaLimpia];
this.guardarHuellas(huellas);
cambios.push('huellas de equipo');
encontrado = true;
}
} catch (e) {
console.warn('⚠️ Error eliminando huellas:', e);
}
// ✅ NUEVO: Eliminar portadas del docente del localStorage
try {
const portadas = this.obtenerPortadasCompletas();
let portadasEliminadas = 0;
Object.keys(portadas).forEach(clave => {
if (clave.includes(`|${cedulaLimpia}|`) || clave.startsWith(`${cedulaLimpia}_`)) {
delete portadas[clave];
portadasEliminadas++;
}
});
if (portadasEliminadas > 0) {
this.guardarPortadasCompletas(portadas);
cambios.push(`${portadasEliminadas} portada(s)`);
}
} catch (e) {
console.warn('⚠️ Error eliminando portadas locales:', e);
}
try {
const sesion = this.obtenerSesion();
if (sesion && sesion.cedula === cedulaLimpia) {
this.cerrarSesion();
cambios.push('sesión activa cerrada');
}
} catch (e) {}
try {
const gradoActualKey = `minerd_grado_actual_${cedulaLimpia}`;
if (localStorage.getItem(gradoActualKey)) {
localStorage.removeItem(gradoActualKey);
cambios.push('grado actual');
}
} catch (e) {}
try {
const clavesBoletin = [];
for (let i = 0; i < localStorage.length; i++) {
const key = localStorage.key(i);
if (key && key.startsWith(`boletin_${cedulaLimpia}_`)) {
clavesBoletin.push(key);
}
}
clavesBoletin.forEach(key => localStorage.removeItem(key));
if (clavesBoletin.length > 0) {
cambios.push(`${clavesBoletin.length} boletín(es)`);
}
} catch (e) {}
// ✅ NUEVO: Eliminar estudiantes locales del docente
try {
const registrosSigerd = JSON.parse(localStorage.getItem('registrosSigerd') || '[]');
const filtrados = registrosSigerd.filter(r => {
const gradoReg = (r.grado || '').trim().toUpperCase();
const seccionReg = (r.seccion || '').trim().toUpperCase();
const tandaReg = (r.tanda || '').trim().toUpperCase();
// Buscar si este grupo pertenece al docente eliminado
const asignaciones = this.obtenerAsignacionesDocente(cedulaLimpia);
const pertenece = asignaciones.some(a =>
a.grado === gradoReg && a.seccion === seccionReg && a.tanda === tandaReg
);
return !pertenece;
});
if (filtrados.length !== registrosSigerd.length) {
localStorage.setItem('registrosSigerd', JSON.stringify(filtrados));
cambios.push(`${registrosSigerd.length - filtrados.length} estudiante(s) locales`);
}
} catch (e) {
console.warn('⚠️ Error eliminando estudiantes locales:', e);
}
// ✅ FIREBASE: eliminar de TODAS las colecciones (contraseñas, códigos, asignaciones, huellas, estudiantes, portadas, boletines)
if (window.eliminarDocenteCompleto) {
try {
console.log('🔥 Iniciando eliminación en Firebase para:', cedulaLimpia);
const resultado = await window.eliminarDocenteCompleto(cedulaLimpia);
console.log('✅ Docente eliminado de TODAS las colecciones en Firebase');
if (resultado && resultado.eliminadoDe) {
cambios.push(`Firebase: ${resultado.eliminadoDe.join(', ')}`);
}
} catch (error) {
console.error('❌ Error eliminando de Firebase:', error);
cambios.push('error en Firebase: ' + error.message);
}
} else {
console.warn('⚠️ La función eliminarDocenteCompleto no está disponible en window');
}
window.dispatchEvent(new Event('passwordChanged'));
window.dispatchEvent(new CustomEvent('docenteEliminado', {
detail: { cedula: cedulaLimpia }
}));
if (!encontrado && !cambios.some(c => c.includes('Firebase'))) {
return { exito: false, mensaje: 'No se encontró al docente en el sistema' };
}
return {
exito: true,
mensaje: `Docente ${cedulaLimpia} eliminado completamente del sistema (Local + Firebase)`,
cedula: cedulaLimpia,
cambios: cambios
};
},
validarAccesoDocente(cedula, codigoIngresado) {
const estadoDocente = this.obtenerEstadoDocente(cedula);
if (estadoDocente.existe && estadoDocente.estado === 'bloqueado') {
return {
exito: false,
mensaje: `🔒 Su acceso ha sido bloqueado por el administrador. Motivo: ${estadoDocente.motivoBloqueo || 'Sin motivo especificado'} Contacte al administrador.`
};
}
if (!this.validarCedula(cedula)) {
return { exito: false, mensaje: 'Formato de cédula inválido. Use el formato: 000-0000000-0' };
}
if (!codigoIngresado || codigoIngresado.length < 1 || codigoIngresado.length > 15) {
return { exito: false, mensaje: 'El código de acceso debe tener entre 1 y 15 caracteres' };
}
const contrasenas = this.obtenerContrasenas();
const existente = contrasenas.find(c => c.cedula === cedula);
if (!existente) {
return { exito: false, mensaje: 'No se encontró un código de acceso para esta cédula. Contacte al administrador.' };
}
if (existente.estado === 'pausado') {
return { exito: false, mensaje: 'Su acceso ha sido pausado por el administrador. Contacte al administrador.' };
}
if (existente.estado === 'bloqueado') {
return {
exito: false,
mensaje: `🔒 Su acceso ha sido bloqueado por el administrador. Motivo: ${existente.motivoBloqueo || 'Sin motivo'} Contacte al administrador.`
};
}
let accesoValido = false;
let tipoAcceso = '';
if (existente.codigoAcceso && existente.codigoAcceso === codigoIngresado) {
accesoValido = true;
tipoAcceso = 'codigoAcceso';
}
if (!accesoValido && existente.contrasenaAlternativa) {
const hashIngresado = this.hashPassword(codigoIngresado);
if (existente.contrasenaAlternativa === hashIngresado) {
accesoValido = true;
tipoAcceso = 'contrasenaAlternativa';
}
}
if (!accesoValido) {
return { exito: false, mensaje: 'Código de acceso o contraseña alternativa incorrectos' };
}
const huellaActual = this.generarHuellaEquipo();
const huellasAutorizadas = this.obtenerHuellasUsuario(cedula);
if (huellasAutorizadas.length > 0 && !huellasAutorizadas.includes(huellaActual)) {
const autorizar = confirm(
`⚠️ Este equipo no está autorizado para el usuario ${cedula}.` +
`¿Desea autorizar este equipo para acceder?` +
`(Si selecciona "Cancelar", el acceso será denegado)`
);
if (!autorizar) {
return {
exito: false,
mensaje: '❌ Acceso denegado. Este equipo no está autorizado para su usuario.'
};
}
this.agregarHuellaUsuario(cedula, huellaActual);
console.log(`✅ Equipo autorizado para ${cedula}: ${huellaActual}`);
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
localStorage.setItem(this.SESSION_KEY, JSON.stringify(session));

// ✅ NUEVO: Cargar datos del docente desde Firebase al iniciar sesión
this.cargarDatosDocenteDesdeFirebase(cedula);

return {
exito: true,
mensaje: 'Acceso exitoso. Bienvenido.',
session: session
};
},
// ✅ NUEVO: Carga portada, boletines y estudiantes del docente desde Firebase
async cargarDatosDocenteDesdeFirebase(cedula) {
try {
if (!cedula) return;
console.log(`🔄 Cargando datos del docente ${cedula} desde Firebase...`);

// 1. Cargar portada
if (window.cargarPortadaFirebase) {
try {
const resPortada = await window.cargarPortadaFirebase(cedula);
if (resPortada && resPortada.exito && resPortada.datos && resPortada.datos.datos) {
// Guardar portada en localStorage bajo la clave del docente
localStorage.setItem(`portada_docente_${cedula}`, JSON.stringify(resPortada.datos.datos));
console.log(`✅ Portada cargada desde Firebase para ${cedula}`);
} else {
console.log(`ℹ️ Docente ${cedula} no tiene portada en Firebase (docente nuevo, portada vacía)`);
// Asegurar que la portada esté vacía para docentes nuevos
localStorage.removeItem(`portada_docente_${cedula}`);
}
} catch (errPort) {
console.warn('⚠️ Error cargando portada desde Firebase:', errPort);
}
}

// 2. Cargar boletines
if (window.cargarBoletinFirebase) {
try {
const resBoletin = await window.cargarBoletinFirebase(cedula);
if (resBoletin && resBoletin.exito && resBoletin.datos && resBoletin.datos.datos) {
localStorage.setItem(`boletines_docente_${cedula}`, JSON.stringify(resBoletin.datos.datos));
console.log(`✅ Boletines cargados desde Firebase para ${cedula}`);
} else {
console.log(`ℹ️ Docente ${cedula} no tiene boletines en Firebase`);
localStorage.removeItem(`boletines_docente_${cedula}`);
}
} catch (errBol) {
console.warn('⚠️ Error cargando boletines desde Firebase:', errBol);
}
}

// 3. Cargar estudiantes (filtrar por docenteUid)
try {
const estudiantesFirebase = JSON.parse(localStorage.getItem(this.ESTUDIANTES_FIREBASE_KEY) || '[]');
const estudiantesDelDocente = estudiantesFirebase.filter(e => e.docenteUid === cedula);
if (estudiantesDelDocente.length > 0) {
// Combinar con registros locales existentes
const registrosLocales = JSON.parse(localStorage.getItem('registrosSigerd') || '[]');
const gruposDocente = this.obtenerAsignacionesDocente(cedula);
// Para cada grupo asignado al docente, traer sus estudiantes
gruposDocente.forEach(asig => {
const grupo = estudiantesDelDocente.find(e =>
e.grado === asig.grado && e.seccion === asig.seccion && e.tanda === asig.tanda
);
if (grupo && grupo.estudiantes && Array.isArray(grupo.estudiantes)) {
// Filtrar registros locales de este grupo y reemplazar con los de Firebase
const otrosRegistros = registrosLocales.filter(r =>
!(r.grado === asig.grado && r.seccion === asig.seccion && r.tanda === asig.tanda)
);
const nuevosRegistros = [...otrosRegistros, ...grupo.estudiantes];
localStorage.setItem('registrosSigerd', JSON.stringify(nuevosRegistros));
console.log(`✅ ${grupo.estudiantes.length} estudiantes cargados para ${asig.grado}-${asig.seccion}-${asig.tanda}`);
}
});
}
} catch (errEst) {
console.warn('⚠️ Error cargando estudiantes desde Firebase:', errEst);
}

// Emitir evento para que otras páginas se actualicen
window.dispatchEvent(new CustomEvent('datosDocenteCargados', {
detail: { cedula, timestamp: Date.now() }
}));

console.log(`✅ Datos del docente ${cedula} cargados completamente`);
} catch (e) {
console.error('❌ Error general cargando datos del docente:', e);
}
},
generarCodigo(cedula, nombre) {
if (!this.validarCedula(cedula)) {
return { exito: false, mensaje: 'Formato de cédula inválido. Use el formato: 000-0000000-0' };
}
if (!nombre || nombre.trim() === '') {
return { exito: false, mensaje: 'El nombre del docente es obligatorio' };
}
const codigos = this.obtenerCodigos();
const codigoExistente = codigos.find(c =>
c.cedula === cedula && (c.estado === 'activo' || c.estado === 'pendiente')
);
if (codigoExistente) {
return { exito: false, mensaje: `Ya existe un código activo para esta cédula: ${codigoExistente.codigo}` };
}
const correlativo = this.incrementarCorrelativo();
const correlativoStr = correlativo.toString().padStart(6, '0');
const longitud = Math.floor(Math.random() * 10) + 6;
let codigo = '';
for (let i = 0; i < longitud; i++) {
codigo += Math.floor(Math.random() * 10);
}
const huellaEquipo = this.generarHuellaEquipo();
const nuevoCodigo = {
codigo: codigo,
cedula: cedula,
nombre: nombre.trim(),
fechaGeneracion: new Date().toISOString(),
fechaUso: null,
estado: 'activo',
huellaEquipo: huellaEquipo,
correlativo: correlativo
};
codigos.push(nuevoCodigo);
this.guardarCodigos(codigos, cedula);
return {
exito: true,
mensaje: 'Código generado exitosamente',
codigo: codigo,
huellaEquipo: huellaEquipo,
nombre: nombre.trim()
};
},
obtenerSesion() {
const session = localStorage.getItem(this.SESSION_KEY);
return session ? JSON.parse(session) : null;
},
cerrarSesion() {
localStorage.removeItem(this.SESSION_KEY);
},
estaAutenticado() {
return this.obtenerSesion() !== null;
},
validarSesionActiva() {
const session = this.obtenerSesion();
if (!session) {
return { valido: false, motivo: 'No hay sesión activa' };
}
const codigos = this.obtenerCodigos();
const codigoEncontrado = codigos.find(c => c.codigo === session.codigo);
if (!codigoEncontrado) {
this.cerrarSesion();
return { valido: false, motivo: 'Su código ha sido eliminado por el administrador.' };
}
if (codigoEncontrado.estado === 'revocado') {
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
// ✅ NUEVO: Verificar que el docente siga existiendo en contraseñas
const contrasenas = this.obtenerContrasenas();
const docenteExiste = contrasenas.find(c => c.cedula === session.cedula);
if (!docenteExiste) {
this.cerrarSesion();
return { valido: false, motivo: 'Su usuario ha sido eliminado del sistema.' };
}
if (docenteExiste.estado === 'pausado') {
this.cerrarSesion();
return { valido: false, motivo: 'Su acceso ha sido pausado por el administrador.' };
}
if (docenteExiste.estado === 'bloqueado') {
this.cerrarSesion();
return { valido: false, motivo: `Su acceso ha sido bloqueado. Motivo: ${docenteExiste.motivoBloqueo || 'Sin motivo'}` };
}
return { valido: true, session: session };
},
// ✅ NUEVO: Verificación reforzada en tiempo real (para usar con setInterval)
verificarSesionEnTiempoReal() {
const session = this.obtenerSesion();
if (!session) return { valido: false, motivo: 'No hay sesión activa', accion: 'logout' };

// Releer directamente del localStorage (por si onSnapshot lo actualizó)
const contrasenasRaw = localStorage.getItem(this.CONTRASENAS_KEY);
let contrasenas = [];
try { contrasenas = contrasenasRaw ? JSON.parse(contrasenasRaw) : []; } catch (e) {}

const docente = contrasenas.find(c => c.cedula === session.cedula);
if (!docente) {
this.cerrarSesion();
return { valido: false, motivo: 'Su usuario fue ELIMINADO por el administrador.', accion: 'logout' };
}
if (docente.estado === 'bloqueado') {
this.cerrarSesion();
return { valido: false, motivo: `Su acceso fue BLOQUEADO. Motivo: ${docente.motivoBloqueo || 'Sin motivo'}`, accion: 'logout' };
}
if (docente.estado === 'pausado') {
this.cerrarSesion();
return { valido: false, motivo: 'Su acceso fue PAUSADO por el administrador.', accion: 'logout' };
}
return { valido: true, session, docente };
},
// ✅ NUEVO: Inicia el monitoreo en tiempo real de la sesión
iniciarMonitoreoSesion(intervaloMs = 3000) {
if (this._intervaloMonitoreo) return;
console.log('👁️ Iniciando monitoreo de sesión en tiempo real...');

// Listener para cambios en contraseñas (cuando el admin modifica algo)
this._listenerContrasenas = () => {
const session = this.obtenerSesion();
if (!session) return;
const resultado = this.verificarSesionEnTiempoReal();
if (!resultado.valido) {
console.warn('⚠️ Sesión invalidada:', resultado.motivo);
this._mostrarAlertaCierreSesion(resultado.motivo);
}
};
document.addEventListener('contrasenasFirebaseActualizadas', this._listenerContrasenas);
document.addEventListener('passwordChanged', this._listenerContrasenas);
document.addEventListener('docenteEliminado', (e) => {
const session = this.obtenerSesion();
if (session && e.detail && e.detail.cedula === session.cedula) {
this._mostrarAlertaCierreSesion('Su usuario fue eliminado del sistema.');
}
});

this._intervaloMonitoreo = setInterval(() => {
const session = this.obtenerSesion();
if (!session) {
this.detenerMonitoreoSesion();
return;
}
const resultado = this.verificarSesionEnTiempoReal();
if (!resultado.valido) {
this._mostrarAlertaCierreSesion(resultado.motivo);
}
}, intervaloMs);
},
// ✅ NUEVO: Detiene el monitoreo
detenerMonitoreoSesion() {
if (this._intervaloMonitoreo) {
clearInterval(this._intervaloMonitoreo);
this._intervaloMonitoreo = null;
}
if (this._listenerContrasenas) {
document.removeEventListener('contrasenasFirebaseActualizadas', this._listenerContrasenas);
document.removeEventListener('passwordChanged', this._listenerContrasenas);
this._listenerContrasenas = null;
}
console.log('🛑 Monitoreo de sesión detenido');
},
// ✅ NUEVO: Muestra alerta y redirige al login
_mostrarAlertaCierreSesion(motivo) {
this.detenerMonitoreoSesion();
this.cerrarSesion();
alert(`⚠️ SESIÓN CERRADA\n\n${motivo}\n\nSerá redirigido al login.`);
// Intentar redirigir al login si existe
if (window.location && !window.location.href.includes('login')) {
window.location.href = 'login.html';
}
},
obtenerHistorial() {
return this.obtenerCodigos();
},
revocarCodigo(codigo) {
const codigos = this.obtenerCodigos();
const codigoEncontrado = codigos.find(c => c.codigo === codigo);
if (!codigoEncontrado) {
return { exito: false, mensaje: 'Código no encontrado' };
}
if (codigoEncontrado.estado === 'usado') {
return { exito: false, mensaje: 'No se puede revocar un código ya utilizado' };
}
codigoEncontrado.estado = 'revocado';
this.guardarCodigos(codigos, codigoEncontrado.cedula);
return { exito: true, mensaje: 'Código revocado exitosamente' };
},
eliminarCodigo(codigo) {
const codigos = this.obtenerCodigos();
const indice = codigos.findIndex(c => c.codigo === codigo);
if (indice === -1) {
return { exito: false, mensaje: 'Código no encontrado' };
}
const cedulaDelCodigo = codigos[indice].cedula;
codigos.splice(indice, 1);
this.guardarCodigos(codigos, cedulaDelCodigo);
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
year: 'numeric',
month: '2-digit',
day: '2-digit',
hour: '2-digit',
minute: '2-digit'
});
},
GRADOS_DISPONIBLES: ['Primer Grado', 'Segundo Grado', 'Tercer Grado', 'Cuarto Grado', 'Quinto Grado', 'Sexto Grado'],
ASIGNACION_KEY: 'minerd_asignacion_grados',
asignarGradosDocente(cedula, listaGrados) {
if (!cedula) {
return { exito: false, mensaje: 'Cédula requerida' };
}
if (listaGrados && listaGrados.length > 8) {
return { exito: false, mensaje: 'Máximo 8 grados por docente' };
}
const asignaciones = this.obtenerAsignaciones();
const existente = asignaciones.find(a => a.cedula === cedula);
if (existente) {
existente.grados = listaGrados || [];
existente.fechaActualizacion = new Date().toISOString();
} else {
asignaciones.push({
cedula: cedula,
grados: listaGrados || [],
fechaAsignacion: new Date().toISOString(),
fechaActualizacion: new Date().toISOString()
});
}
this.guardarAsignaciones(asignaciones);
return {
exito: true,
mensaje: `Grados asignados correctamente (${(listaGrados || []).length}/8)`,
grados: listaGrados || []
};
},
obtenerAsignaciones() {
try {
const datos = localStorage.getItem(this.ASIGNACION_KEY);
return datos ? JSON.parse(datos) : [];
} catch (e) {
console.error('Error obteniendo asignaciones:', e);
return [];
}
},
guardarAsignaciones(asignaciones) {
try {
localStorage.setItem(this.ASIGNACION_KEY, JSON.stringify(asignaciones));
} catch (e) {
console.error('Error guardando asignaciones:', e);
}
},
obtenerGradosAsignados(cedula) {
if (!cedula) return [];
const asignaciones = this.obtenerAsignaciones();
const encontrado = asignaciones.find(a => a.cedula === cedula);
return encontrado ? encontrado.grados : [];
},
agregarGradoDocente(cedula, grado) {
if (!cedula || !grado) {
return { exito: false, mensaje: 'Cédula y grado requeridos' };
}
if (!this.GRADOS_DISPONIBLES.includes(grado)) {
return { exito: false, mensaje: 'Grado no válido' };
}
const asignaciones = this.obtenerAsignaciones();
const existente = asignaciones.find(a => a.cedula === cedula);
if (!existente) {
return this.asignarGradosDocente(cedula, [grado]);
}
if (existente.grados.includes(grado)) {
return { exito: false, mensaje: `El docente ya tiene asignado "${grado}"` };
}
if (existente.grados.length >= 8) {
return { exito: false, mensaje: 'Máximo 8 grados por docente' };
}
existente.grados.push(grado);
existente.fechaActualizacion = new Date().toISOString();
this.guardarAsignaciones(asignaciones);
return {
exito: true,
mensaje: `Grado "${grado}" agregado correctamente`,
grados: existente.grados
};
},
quitarGradoDocente(cedula, grado) {
if (!cedula || !grado) {
return { exito: false, mensaje: 'Cédula y grado requeridos' };
}
const asignaciones = this.obtenerAsignaciones();
const existente = asignaciones.find(a => a.cedula === cedula);
if (!existente) {
return { exito: false, mensaje: 'Docente no encontrado' };
}
const index = existente.grados.indexOf(grado);
if (index === -1) {
return { exito: false, mensaje: `El docente no tiene asignado "${grado}"` };
}
existente.grados.splice(index, 1);
existente.fechaActualizacion = new Date().toISOString();
this.guardarAsignaciones(asignaciones);
return {
exito: true,
mensaje: `Grado "${grado}" eliminado correctamente`,
grados: existente.grados
};
},
// ✅ MODIFICADO: Ahora también sincroniza boletines con Firebase
guardarDatosGrado(cedula, grado, datos) {
if (!cedula || !grado) {
return { exito: false, mensaje: 'Cédula y grado requeridos' };
}
const key = `boletin_${cedula}_${grado}`;
const dataToSave = {
cedula: cedula,
grado: grado,
datos: datos || {},
fechaActualizacion: new Date().toISOString()
};
try {
localStorage.setItem(key, JSON.stringify(dataToSave));
// ✅ NUEVO: Sincronizar TODOS los boletines del docente con Firebase
this.sincronizarBoletinesConFirebase(cedula);
return { exito: true, mensaje: 'Datos guardados correctamente' };
} catch (e) {
console.error('Error guardando datos del grado:', e);
return { exito: false, mensaje: 'Error al guardar los datos' };
}
},
// ✅ NUEVO: Sincroniza todos los boletines del docente con Firebase
async sincronizarBoletinesConFirebase(cedula) {
try {
if (!window.guardarBoletinFirebase || !cedula) return;
// Recolectar todos los boletines del docente del localStorage
const boletines = {};
for (let i = 0; i < localStorage.length; i++) {
const key = localStorage.key(i);
if (key && key.startsWith(`boletin_${cedula}_`)) {
try {
const data = JSON.parse(localStorage.getItem(key));
const grado = key.replace(`boletin_${cedula}_`, '');
boletines[grado] = data;
} catch (e) {}
}
}
await window.guardarBoletinFirebase(cedula, boletines);
console.log(`✅ Boletines sincronizados con Firebase para ${cedula} (${Object.keys(boletines).length} grados)`);
} catch (e) {
console.warn('⚠️ Error sincronizando boletines con Firebase:', e);
}
},
obtenerDatosGrado(cedula, grado) {
if (!cedula || !grado) return null;
const key = `boletin_${cedula}_${grado}`;
try {
const datos = localStorage.getItem(key);
return datos ? JSON.parse(datos) : null;
} catch (e) {
console.error('Error obteniendo datos del grado:', e);
return null;
}
},
guardarGradoSeleccionado(cedula, grado) {
try {
localStorage.setItem(`minerd_grado_actual_${cedula}`, grado);
} catch (e) {
console.error('Error guardando grado seleccionado:', e);
}
},
obtenerGradoSeleccionado(cedula) {
try {
return localStorage.getItem(`minerd_grado_actual_${cedula}`) || null;
} catch (e) {
console.error('Error obteniendo grado seleccionado:', e);
return null;
}
},
eliminarGradoSeleccionado(cedula) {
try {
localStorage.removeItem(`minerd_grado_actual_${cedula}`);
} catch (e) {
console.error('Error eliminando grado seleccionado:', e);
}
},
obtenerAsignacionesCompletas() {
try {
const datos = localStorage.getItem(this.ASIGNACIONES_COMPLETAS_KEY);
return datos ? JSON.parse(datos) : [];
} catch (e) {
console.error('Error obteniendo asignaciones completas:', e);
return [];
}
},
guardarAsignacionesCompletas(asignaciones, cedula = null) {
try {
localStorage.setItem(this.ASIGNACIONES_COMPLETAS_KEY, JSON.stringify(asignaciones));
if (window.guardarAsignacionesFirebase) {
if (cedula) {
const asigDocente = asignaciones.find(a => a.cedula === cedula);
if (asigDocente) {
window.guardarAsignacionesFirebase(cedula, asigDocente.asignaciones);
}
} else {
asignaciones.forEach(a => {
window.guardarAsignacionesFirebase(a.cedula, a.asignaciones);
});
}
}
this.sincronizarAsignacionesLegacy(asignaciones);
return { exito: true, mensaje: 'Asignaciones guardadas correctamente' };
} catch (e) {
console.error('Error guardando asignaciones completas:', e);
return { exito: false, mensaje: 'Error al guardar las asignaciones' };
}
},
sincronizarAsignacionesLegacy(asignacionesCompletas) {
const legacy = asignacionesCompletas.map(a => ({
cedula: a.cedula,
grados: a.asignaciones.map(item => item.grado),
fechaAsignacion: a.fechaAsignacion || new Date().toISOString(),
fechaActualizacion: a.fechaActualizacion || new Date().toISOString()
}));
this.guardarAsignaciones(legacy);
},
obtenerAsignacionesDocente(cedula) {
if (!cedula) return [];
const todas = this.obtenerAsignacionesCompletas();
const encontrado = todas.find(a => a.cedula === cedula);
return encontrado ? encontrado.asignaciones : [];
},
guardarAsignacionesDocente(cedula, asignaciones) {
if (!cedula) {
return { exito: false, mensaje: 'Cédula requerida' };
}
if (asignaciones && asignaciones.length > 8) {
return { exito: false, mensaje: 'Máximo 8 asignaciones por docente' };
}
const todas = this.obtenerAsignacionesCompletas();
const existente = todas.find(a => a.cedula === cedula);
if (existente) {
existente.asignaciones = asignaciones || [];
existente.fechaActualizacion = new Date().toISOString();
} else {
todas.push({
cedula: cedula,
asignaciones: asignaciones || [],
fechaAsignacion: new Date().toISOString(),
fechaActualizacion: new Date().toISOString()
});
}
return this.guardarAsignacionesCompletas(todas, cedula);
},
asignarGradoCompleto(cedula, grado, seccion, tanda) {
if (!cedula || !grado) {
return { exito: false, mensaje: 'Cédula y grado requeridos' };
}
if (!this.GRADOS_DISPONIBLES.includes(grado)) {
return { exito: false, mensaje: 'Grado no válido' };
}
if (!seccion) {
return { exito: false, mensaje: 'Sección requerida (A-F)' };
}
if (!tanda) {
return { exito: false, mensaje: 'Tanda requerida' };
}
const todas = this.obtenerAsignacionesCompletas();
let existente = todas.find(a => a.cedula === cedula);
if (!existente) {
existente = {
cedula: cedula,
asignaciones: [],
fechaAsignacion: new Date().toISOString(),
fechaActualizacion: new Date().toISOString()
};
todas.push(existente);
}
if (existente.asignaciones.length >= 8) {
return { exito: false, mensaje: 'Máximo 8 asignaciones por docente' };
}
const duplicado = existente.asignaciones.some(item =>
item.grado === grado &&
item.seccion === seccion &&
item.tanda === tanda
);
if (duplicado) {
return { exito: false, mensaje: `Ya existe "${grado} - Sección ${seccion} - ${tanda}"` };
}
existente.asignaciones.push({ grado, seccion, tanda });
existente.fechaActualizacion = new Date().toISOString();
return this.guardarAsignacionesCompletas(todas, cedula);
},
quitarAsignacionCompleta(cedula, index) {
if (!cedula) {
return { exito: false, mensaje: 'Cédula requerida' };
}
const todas = this.obtenerAsignacionesCompletas();
const existente = todas.find(a => a.cedula === cedula);
if (!existente) {
return { exito: false, mensaje: 'Docente no encontrado' };
}
if (index < 0 || index >= existente.asignaciones.length) {
return { exito: false, mensaje: 'Índice de asignación no válido' };
}
const removida = existente.asignaciones[index];
existente.asignaciones.splice(index, 1);
existente.fechaActualizacion = new Date().toISOString();
const resultado = this.guardarAsignacionesCompletas(todas, cedula);
if (resultado.exito) {
resultado.mensaje = `Asignación "${removida.grado} - Sec. ${removida.seccion} - ${removida.tanda}" eliminada`;
}
return resultado;
},
obtenerAsignacionesFormateadas(cedula) {
const asignaciones = this.obtenerAsignacionesDocente(cedula);
return asignaciones.map(item => {
let texto = item.grado;
if (item.seccion) texto += `- Sección ${item.seccion}`;
if (item.tanda) texto += `- ${item.tanda}`;
return {
...item,
textoCompleto: texto
};
});
},
docenteTieneAsignaciones(cedula) {
const asignaciones = this.obtenerAsignacionesDocente(cedula);
return asignaciones && asignaciones.length > 0;
},
obtenerDocentesConAsignacionesCompletas() {
const asignaciones = this.obtenerAsignacionesCompletas();
const contrasenas = this.obtenerContrasenas();
const codigos = this.obtenerCodigos();
const docentesMap = {};
contrasenas.forEach(c => {
if (!docentesMap[c.cedula]) {
docentesMap[c.cedula] = {
cedula: c.cedula,
nombre: c.nombre || 'Sin nombre',
asignaciones: [],
estado: c.estado || 'activo',
tieneCodigoAcceso: true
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
cedula: c.cedula,
nombre: c.nombre || 'Sin nombre',
asignaciones: [],
estado: 'pendiente',
tieneCodigoAcceso: false
};
} else {
if (c.nombre) docentesMap[c.cedula].nombre = c.nombre;
}
});
asignaciones.forEach(a => {
if (docentesMap[a.cedula]) {
docentesMap[a.cedula].asignaciones = a.asignaciones || [];
docentesMap[a.cedula].fechaAsignacion = a.fechaAsignacion || null;
docentesMap[a.cedula].fechaActualizacion = a.fechaActualizacion || null;
} else {
docentesMap[a.cedula] = {
cedula: a.cedula,
nombre: 'Sin nombre',
asignaciones: a.asignaciones || [],
estado: 'activo',
tieneCodigoAcceso: false,
fechaAsignacion: a.fechaAsignacion || null,
fechaActualizacion: a.fechaActualizacion || null
};
const codigoDocente = codigos.find(c => c.cedula === a.cedula);
if (codigoDocente && codigoDocente.nombre) {
docentesMap[a.cedula].nombre = codigoDocente.nombre;
}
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
cedula: cedula,
nombre: docente.nombre || 'Sin nombre',
estado: docente.estado || 'activo',
ultimoAcceso: docente.fechaActualizacion || new Date().toISOString()
});
}
}
}
usuarios.sort((a, b) => {
return new Date(b.ultimoAcceso) - new Date(a.ultimoAcceso);
});
return usuarios;
},
// ============================================
// ✅ MODIFICACIÓN 3: GESTIÓN DE PORTADAS COMPLETAS
// Permite saber si la portada de un grado ya fue completada
// para redirigir directamente al registro de grado
// ✅ AHORA SINCRONIZADO CON FIREBASE (por cédula del docente)
// ============================================
obtenerPortadasCompletas() {
try {
// ✅ NUEVO: Primero intentar cargar desde la sesión activa del docente
const sesion = this.obtenerSesion();
if (sesion && sesion.cedula) {
const portadaDocente = localStorage.getItem(`portada_docente_${sesion.cedula}`);
if (portadaDocente) {
try {
return JSON.parse(portadaDocente);
} catch (e) {}
}
}
// Fallback: portadas globales legacy
const datos = localStorage.getItem(this.PORTADAS_COMPLETAS_KEY);
return datos ? JSON.parse(datos) : {};
} catch (e) {
console.error('Error obteniendo portadas completas:', e);
return {};
}
},
guardarPortadasCompletas(portadas) {
try {
// ✅ NUEVO: Si hay sesión activa, guardar portada específica del docente en Firebase
const sesion = this.obtenerSesion();
if (sesion && sesion.cedula && window.guardarPortadaFirebase) {
localStorage.setItem(`portada_docente_${sesion.cedula}`, JSON.stringify(portadas));
window.guardarPortadaFirebase(sesion.cedula, portadas)
.then(() => console.log(`✅ Portadas del docente ${sesion.cedula} sincronizadas con Firebase`))
.catch(err => console.warn('⚠️ Error sincronizando portadas con Firebase:', err));
} else {
// Fallback legacy
localStorage.setItem(this.PORTADAS_COMPLETAS_KEY, JSON.stringify(portadas));
}
} catch (e) {
console.error('Error guardando portadas completas:', e);
}
},
_generarClavePortada(grado, seccion, tanda) {
const g = (grado || '').toString().trim();
const s = (seccion || '').toString().trim();
const t = (tanda || '').toString().trim();
return `${g}|${s}|${t}`;
},
marcarPortadaCompleta(grado, seccion, tanda) {
if (!grado) {
return { exito: false, mensaje: 'Grado requerido' };
}
const portadas = this.obtenerPortadasCompletas();
const clave = this._generarClavePortada(grado, seccion, tanda);
portadas[clave] = {
completa: true,
fecha: new Date().toISOString(),
grado: grado,
seccion: seccion || '',
tanda: tanda || ''
};
this.guardarPortadasCompletas(portadas);
console.log(`✅ Portada marcada como completa: ${clave}`);
window.dispatchEvent(new CustomEvent('portadaCompletada', {
detail: { grado, seccion, tanda, clave }
}));
return { exito: true, mensaje: 'Portada marcada como completada' };
},
desmarcarPortadaCompleta(grado, seccion, tanda) {
const portadas = this.obtenerPortadasCompletas();
const clave = this._generarClavePortada(grado, seccion, tanda);
if (portadas[clave]) {
delete portadas[clave];
this.guardarPortadasCompletas(portadas);
console.log(`🗑️ Portada desmarcada: ${clave}`);
return { exito: true, mensaje: 'Portada desmarcada' };
}
return { exito: false, mensaje: 'La portada no estaba marcada' };
},
verificarPortadaLlena(grado, seccion, tanda) {
if (!grado) return false;
const portadas = this.obtenerPortadasCompletas();
const clave = this._generarClavePortada(grado, seccion, tanda);
const resultado = portadas[clave] && portadas[clave].completa === true;
console.log(`🔍 Verificando portada [${clave}]:`, resultado ? 'LLENA ✅' : 'VACÍA 📝');
return resultado;
},
obtenerInfoPortada(grado, seccion, tanda) {
if (!grado) return null;
const portadas = this.obtenerPortadasCompletas();
const clave = this._generarClavePortada(grado, seccion, tanda);
return portadas[clave] || null;
},
listarPortadasCompletas() {
const portadas = this.obtenerPortadasCompletas();
return Object.values(portadas).filter(p => p.completa === true);
},
// ✅ NUEVO: Cargar portada específica de un docente desde Firebase
async cargarPortadaDocenteDesdeFirebase(cedula) {
try {
if (!window.cargarPortadaFirebase || !cedula) return null;
const resultado = await window.cargarPortadaFirebase(cedula);
if (resultado && resultado.exito && resultado.datos && resultado.datos.datos) {
localStorage.setItem(`portada_docente_${cedula}`, JSON.stringify(resultado.datos.datos));
console.log(`✅ Portada de ${cedula} cargada desde Firebase`);
return resultado.datos.datos;
} else {
// Docente nuevo → portada vacía
localStorage.removeItem(`portada_docente_${cedula}`);
console.log(`ℹ️ Docente ${cedula} no tiene portada en Firebase (vacía)`);
return {};
}
} catch (e) {
console.warn('⚠️ Error cargando portada desde Firebase:', e);
return null;
}
},
// ✅ NUEVO: Guardar portada específica de un docente en Firebase
async guardarPortadaDocenteEnFirebase(cedula, portadas) {
try {
if (!window.guardarPortadaFirebase || !cedula) return false;
localStorage.setItem(`portada_docente_${cedula}`, JSON.stringify(portadas));
await window.guardarPortadaFirebase(cedula, portadas);
console.log(`✅ Portada de ${cedula} guardada en Firebase`);
return true;
} catch (e) {
console.warn('⚠️ Error guardando portada en Firebase:', e);
return false;
}
}
};
// ✅ NUEVO: Auto-iniciar monitoreo de sesión si hay sesión activa
document.addEventListener('DOMContentLoaded', function() {
if (AuthSystem.estaAutenticado()) {
AuthSystem.iniciarMonitoreoSesion(3000);
console.log('👁️ Monitoreo de sesión iniciado automáticamente');
}
// ✅ NUEVO: Escuchar evento de datos cargados desde Firebase
document.addEventListener('estudiantesFirebaseActualizados', function(e) {
const sesion = AuthSystem.obtenerSesion();
if (sesion && sesion.cedula) {
console.log('🔄 Estudiantes actualizados desde Firebase, recargando datos del docente...');
AuthSystem.cargarDatosDocenteDesdeFirebase(sesion.cedula);
}
});
document.addEventListener('portadasFirebaseActualizadas', function(e) {
const sesion = AuthSystem.obtenerSesion();
if (sesion && sesion.cedula) {
console.log('🔄 Portadas actualizadas desde Firebase, recargando...');
AuthSystem.cargarPortadaDocenteDesdeFirebase(sesion.cedula);
}
});
});
if (typeof module !== 'undefined' && module.exports) {
module.exports = AuthSystem;
}