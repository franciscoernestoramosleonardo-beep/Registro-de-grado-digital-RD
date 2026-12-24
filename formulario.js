// ======== FORMULARIO.js (VERSIÓN FIREBASE ONLY - ID PERSONALIZADO Y TIEMPO REAL) ========
// Script principal para el formulario de registro
// ✅ ALMACENAMIENTO EXCLUSIVO EN FIREBASE (NO LOCALSTORAGE)
// ✅ ID personalizado: Nombre-Apellido-Fecha (ej: JUAN-PEREZ-20261215)
// ✅ Carga en TIEMPO REAL con onSnapshot
// ✅ Compatible con documentos antiguos (no filtra por cedulaDocente)
// ✅ GRADO/SECCIÓN/TANDA solo desde URL params (NO localStorage)

const FormularioSigerd = (function() {
'use strict';

// ============================================
// VARIABLES PRIVADAS
// ============================================
let datosParajeBarrio = null;
let contadorOrden = 1;
let registros = [];
let modoEdicion = false;
let indiceEdicion = -1;
let busquedaActual = '';
let ordenAZActivo = false;
let archivoFotoSeleccionado = null;
let sistemaFotoInicializado = false;
let edadConfirmada = false;
let edadActualDetectada = null;
let elementos = {};

// ============================================
// CONSTANTES
// ============================================
const NACIONALIDAD_POR_DEFECTO = 'DOMINICANO/A';
const NACIONALIDADES_PRINCIPALES = ['DOMINICANO/A', 'HAITIANO/A'];
const NACIONALIDADES_RESTO = [
    'AFRICANO/A', 'ANTIGUANO/A', 'ARGENTINO/A', 'ASIÁTICO/A',
    'BAHAMEÑO/A', 'BARBADENSE', 'BELICEÑO/A', 'BOLIVIANO/A',
    'BRASILEÑO/A', 'CANADIENSE', 'CHILENO/A', 'COLOMBIANO/A',
    'COSTARRICENSE', 'CUBANO/A', 'DOMINIQUÉS/A', 'ECUATORIANO/A',
    'EUROPEO/A', 'GRANADINO/A', 'GUATEMALTECO/A', 'GUYANÉS/A',
    'HONDUREÑO/A', 'JAMAICANO/A', 'MEXICANO/A', 'NICARAGÜENSE',
    'OCEANIANO/A', 'OTRO', 'PANAMEÑO/A', 'PARAGUAYO/A',
    'PERUANO/A', 'SALVADOREÑO/A', 'SANCRISTOBALEÑO/A',
    'SANTALUCENSE/A', 'SANVICENTINO/A', 'SURINAMÉS/A',
    'TRINITARIO/A', 'URUGUAYO/A', 'VENEZOLANO/A'
];
const NACIONALIDADES = [...NACIONALIDADES_PRINCIPALES, ...NACIONALIDADES_RESTO];

const PARENTESCOS = [
    'PADRE', 'MADRE', 'TUTOR(A)', 'ABUELO(A)', 'HERMANO(A)',
    'TÍO(A)', 'PRIMO(A)', 'VECINO(A)', 'AMIGO(A)', 'ENCARGADO(A)', 'OTRO'
];

const NEAE_VALORES_VALIDOS = [
    'VISUAL', 'AUDITIVA', 'FISICO-MOTORA', 'INTELECTUAL', 'ASOCIADA-OTRA',
    'APRENDIZAJE', 'SOCIOAFECTIVA', 'NO-ASOCIADA-OTRA'
];

const ESCOLARIDAD_VALORES_VALIDOS = [
    'SIN ESCOLARIDAD', 'PRIMARIA INCOMPLETA', 'PRIMARIA COMPLETA',
    'SECUNDARIA INCOMPLETA', 'SECUNDARIA COMPLETA', 'SUPERIOR INCOMPLETO',
    'SUPERIOR COMPLETO', 'DESCONOCIDO'
];

const OCUPACION_VALORES_VALIDOS = [
    'MÉDICO', 'MÉDICA', 'MAESTRO', 'MAESTRA', 'OBRERO', 'OBRERA',
    'VASTENDER', 'HOTELERO', 'HOTELERA', 'ALBAÑIL',
    'INGENIERO', 'INGENIERA', 'AMA DE CASA', 'ESTUDIANTE',
    'ENFERMERO', 'ENFERMERA', 'MOTO TAXI', 'OTROS OFICIO'
];

const EDADES_POR_GRADO = {
    1: { oficial: 6, min: 5, max: 7, nombre: '1er Grado' },
    2: { oficial: 7, min: 6, max: 8, nombre: '2do Grado' },
    3: { oficial: 8, min: 7, max: 9, nombre: '3er Grado' },
    4: { oficial: 9, min: 8, max: 10, nombre: '4to Grado' },
    5: { oficial: 10, min: 9, max: 11, nombre: '5to Grado' },
    6: { oficial: 11, min: 10, max: 12, nombre: '6to Grado' }
};

// ============================================
// UTILIDADES
// ============================================
function esc(valor) {
    if (!valor && valor !== 0) return '';
    return String(valor)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function generarUID() {
    return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
}

// ✅ ID personalizado: Nombre-Apellido-FechaActual
function generarIdEstudiante(nombre, apellido) {
    const clean = (str) => str.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9\s]/g, "").trim().replace(/\s+/g, "-").toUpperCase();
    const nom = clean(nombre || "SIN-NOMBRE");
    const ape = clean(apellido || "SIN-APELLIDO");
    const hoy = new Date();
    const fecha = `${hoy.getFullYear()}${String(hoy.getMonth() + 1).padStart(2, '0')}${String(hoy.getDate()).padStart(2, '0')}`;
    return `${nom}-${ape}-${fecha}`;
}

function esFechaValida(dia, mes, ano) {
    const d = parseInt(dia, 10);
    const m = parseInt(mes, 10);
    const a = parseInt(ano, 10);
    if (!d || !m || !a) return false;
    if (m < 1 || m > 12) return false;
    const ultimoDia = new Date(a, m, 0).getDate();
    return d >= 1 && d <= ultimoDia;
}

function obtenerFecha() {
    const now = new Date();
    const dia = String(now.getDate()).padStart(2, '0');
    const mes = String(now.getMonth() + 1).padStart(2, '0');
    const anio = now.getFullYear();
    const hora = String(now.getHours()).padStart(2, '0');
    const min = String(now.getMinutes()).padStart(2, '0');
    return `${dia}/${mes}/${anio} ${hora}:${min}`;
}

function obtenerCampo(item, campo) {
    if (!item || typeof item !== 'object') return '';
    const clave = Object.keys(item).find(k => k.trim().toLowerCase() === campo.trim().toLowerCase());
    return clave ? String(item[clave] || '').trim() : '';
}

function obtenerSeleccionTexto(select) {
    if (!select || select.selectedIndex <= 0) return '';
    return select.options[select.selectedIndex]?.text || '';
}

function normalizarTexto(texto) {
    if (!texto) return '';
    return texto.toUpperCase().trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

// ============================================
// NORMALIZACIONES
// ============================================
function normalizarNEAE(valorGuardado) {
    const valor = String(valorGuardado || '').toUpperCase().trim();
    if (valor === '') return '';
    if (NEAE_VALORES_VALIDOS.includes(valor)) return valor;
    if (valor.includes('VISUAL') || valor.includes('CIEGO')) return 'VISUAL';
    if (valor.includes('AUDITIV') || valor.includes('SORDO')) return 'AUDITIVA';
    if (valor.includes('MOTORA') || valor.includes('FISIC')) return 'FISICO-MOTORA';
    if (valor.includes('INTELECTUAL') || valor.includes('COGNITIV')) return 'INTELECTUAL';
    if (valor.includes('APRENDIZAJE') || valor.includes('DISLEXIA')) return 'APRENDIZAJE';
    if (valor.includes('SOCIOAFECTIVA') || valor.includes('CONDUCTA')) return 'SOCIOAFECTIVA';
    if (valor.includes('NO ASOCIADA')) return 'NO-ASOCIADA-OTRA';
    return 'ASOCIADA-OTRA';
}

function normalizarEscolaridad(valorGuardado) {
    const valor = String(valorGuardado || '').toUpperCase().trim();
    if (valor === '') return '';
    if (ESCOLARIDAD_VALORES_VALIDOS.includes(valor)) return valor;
    if (valor.includes('SIN') && valor.includes('ESCOLARIDAD')) return 'SIN ESCOLARIDAD';
    if (valor.includes('PRIMARIA') && valor.includes('INC')) return 'PRIMARIA INCOMPLETA';
    if (valor.includes('PRIMARIA') && valor.includes('COMP')) return 'PRIMARIA COMPLETA';
    if (valor.includes('SECUNDARIA') && valor.includes('INC')) return 'SECUNDARIA INCOMPLETA';
    if (valor.includes('SECUNDARIA') && valor.includes('COMP')) return 'SECUNDARIA COMPLETA';
    if (valor.includes('SUPERIOR') && valor.includes('INC')) return 'SUPERIOR INCOMPLETO';
    if (valor.includes('SUPERIOR') && valor.includes('COMP')) return 'SUPERIOR COMPLETO';
    return 'DESCONOCIDO';
}

function normalizarOcupacion(valorGuardado) {
    const valor = String(valorGuardado || '').toUpperCase().trim();
    if (valor === '') return '';
    if (OCUPACION_VALORES_VALIDOS.includes(valor)) return valor;
    if (valor.includes('MEDIC') || valor.includes('DOCTOR')) return valor.endsWith('A') ? 'MÉDICA' : 'MÉDICO';
    if (valor.includes('MAESTR') || valor.includes('PROFESOR')) return valor.endsWith('A') ? 'MAESTRA' : 'MAESTRO';
    if (valor.includes('OBRER')) return valor.endsWith('A') ? 'OBRERA' : 'OBRERO';
    if (valor.includes('INGENIER')) return valor.endsWith('A') ? 'INGENIERA' : 'INGENIERO';
    if (valor.includes('ENFERMER')) return valor.endsWith('A') ? 'ENFERMERA' : 'ENFERMERO';
    if (valor.includes('HOTELER')) return valor.endsWith('A') ? 'HOTELERA' : 'HOTELERO';
    if (valor.includes('AMA DE CASA')) return 'AMA DE CASA';
    if (valor.includes('ESTUDIANTE')) return 'ESTUDIANTE';
    if (valor.includes('VASTENDER')) return 'VASTENDER';
    if (valor.includes('ALBAÑIL')) return 'ALBAÑIL';
    if (valor.includes('MOTO') || valor.includes('TAXI')) return 'MOTO TAXI';
    return 'OTROS OFICIO';
}

// ============================================
// CHECKLISTS DE SALUD
// ============================================
function obtenerValoresChecklist(tipo) {
    const checks = document.querySelectorAll(`input[data-tipo="${tipo}"]:checked`);
    const valores = [];
    checks.forEach(chk => {
        if (chk.value === 'OTRA') return;
        valores.push(chk.value);
    });
    const otraCheck = document.querySelector(`input[data-tipo="${tipo}"][value="OTRA"]`);
    const otraInput = tipo === 'enfermedad' ? elementos.enfermedadesOtra : elementos.medicamentosOtra;
    if (otraCheck && otraCheck.checked && otraInput) {
        const texto = otraInput.value.trim().toUpperCase();
        if (texto !== '') valores.push(texto);
        else valores.push('OTRA');
    }
    return valores.join(', ');
}

function aplicarValoresChecklist(tipo, valorGuardado) {
    document.querySelectorAll(`input[data-tipo="${tipo}"]`).forEach(chk => chk.checked = false);
    const otraInput = tipo === 'enfermedad' ? elementos.enfermedadesOtra : elementos.medicamentosOtra;
    if (otraInput) {
        otraInput.value = '';
        otraInput.style.display = 'none';
    }
    if (!valorGuardado || String(valorGuardado).trim() === '') return;
    const valores = String(valorGuardado).toUpperCase().split(',').map(s => s.trim()).filter(Boolean);
    valores.forEach(val => {
        const match = Array.from(document.querySelectorAll(`input[data-tipo="${tipo}"]`))
            .find(chk => chk.value === val);
        if (match) {
            match.checked = true;
        } else {
            const otraCheck = document.querySelector(`input[data-tipo="${tipo}"][value="OTRA"]`);
            if (otraCheck) {
                otraCheck.checked = true;
                if (otraInput) {
                    if (otraInput.value.trim() !== '') {
                        otraInput.value = otraInput.value.trim() + ', ' + val;
                    } else {
                        otraInput.value = val;
                    }
                    otraInput.style.display = 'block';
                }
            }
        }
    });
}

function inicializarChecklistsSalud() {
    if (elementos.checkEnfermedadOtra && elementos.enfermedadesOtra) {
        elementos.checkEnfermedadOtra.addEventListener('change', function() {
            elementos.enfermedadesOtra.style.display = this.checked ? 'block' : 'none';
            if (!this.checked) elementos.enfermedadesOtra.value = '';
            else elementos.enfermedadesOtra.focus();
        });
    }
    if (elementos.checkMedicamentoOtra && elementos.medicamentosOtra) {
        elementos.checkMedicamentoOtra.addEventListener('change', function() {
            elementos.medicamentosOtra.style.display = this.checked ? 'block' : 'none';
            if (!this.checked) elementos.medicamentosOtra.value = '';
            else elementos.medicamentosOtra.focus();
        });
    }
    if (elementos.enfermedadesOtra) formatearMayusculas(elementos.enfermedadesOtra);
    if (elementos.medicamentosOtra) formatearMayusculas(elementos.medicamentosOtra);
}

// ============================================
// ✅ GESTIÓN DE GRUPO (SOLO URL - SIN LOCALSTORAGE)
// ============================================
function obtenerGradoDesdePortada() {
    try {
        const urlParams = new URLSearchParams(window.location.search);
        const gradoUrl = urlParams.get('grado');
        if (gradoUrl) return decodeURIComponent(gradoUrl);
        return null;
    } catch (e) { return null; }
}

function obtenerSeccionDesdePortada() {
    try {
        const urlParams = new URLSearchParams(window.location.search);
        const seccionUrl = urlParams.get('seccion');
        if (seccionUrl) return decodeURIComponent(seccionUrl);
        return null;
    } catch (e) { return null; }
}

function obtenerTandaDesdePortada() {
    try {
        const urlParams = new URLSearchParams(window.location.search);
        const tandaUrl = urlParams.get('tanda');
        if (tandaUrl) return decodeURIComponent(tandaUrl);
        return null;
    } catch (e) { return null; }
}

function obtenerGrupoActual() {
    const grado = obtenerGradoDesdePortada();
    const seccion = obtenerSeccionDesdePortada();
    const tanda = obtenerTandaDesdePortada();
    
    if (!grado) {
        console.error('❌ No se especificó grado en la URL');
        mostrarMensaje('❌ Error: No se especificó el grado. Vuelva a la portada.', 'error');
    }
    
    return {
        grado: (grado || '').trim().toUpperCase(),
        seccion: (seccion || '').trim().toUpperCase(),
        tanda: (tanda || '').trim().toUpperCase()
    };
}

function obtenerRegistrosFiltrados() {
    const grupo = obtenerGrupoActual();
    const gradoActual = grupo.grado;
    const seccionActual = grupo.seccion;
    const tandaActual = grupo.tanda;
    
    if (!gradoActual || !seccionActual || !tandaActual) {
        console.warn('⚠️ Grupo incompleto:', grupo);
        return registros;
    }
    
    return registros.filter(r => {
        const gradoRegistro = (r.grado || '').trim().toUpperCase();
        const seccionRegistro = (r.seccion || '').trim().toUpperCase();
        const tandaRegistro = (r.tanda || '').trim().toUpperCase();
        
        return gradoRegistro === gradoActual &&
               seccionRegistro === seccionActual &&
               tandaRegistro === tandaActual;
    });
}

function obtenerGrupoActualRegistro(registro) {
    return {
        grado: (registro.grado || '').trim().toUpperCase(),
        seccion: (registro.seccion || '').trim().toUpperCase(),
        tanda: (registro.tanda || '').trim().toUpperCase()
    };
}

function convertirGradoANumero(gradoTexto) {
    if (!gradoTexto) return null;
    const normalizado = String(gradoTexto).toUpperCase().trim();
    const mapa = {
        'PRIMER GRADO': 1, 'SEGUNDO GRADO': 2, 'TERCER GRADO': 3,
        'CUARTO GRADO': 4, 'QUINTO GRADO': 5, 'SEXTO GRADO': 6,
        '1ER GRADO': 1, '2DO GRADO': 2, '3ER GRADO': 3,
        '4TO GRADO': 4, '5TO GRADO': 5, '6TO GRADO': 6,
        '1': 1, '2': 2, '3': 3, '4': 4, '5': 5, '6': 6
    };
    return mapa[normalizado] || null;
}

function estaOrdenadoAlfabeticamente() {
    const filtrados = obtenerRegistrosFiltrados();
    if (filtrados.length < 2) return true;
    const copia = [...filtrados].sort((a, b) => {
        const nombreA = `${(a.nombre || '').toUpperCase()} ${(a.apellido || '').toUpperCase()}`.trim();
        const nombreB = `${(b.nombre || '').toUpperCase()} ${(b.apellido || '').toUpperCase()}`.trim();
        return nombreA.localeCompare(nombreB, 'es');
    });
    for (let i = 0; i < filtrados.length; i++) {
        if (filtrados[i].docId !== copia[i].docId) return false;
    }
    return true;
}

function actualizarBotonOrdenarAZ() {
    if (!elementos.btnOrdenarAZ) return;
    const filtrados = obtenerRegistrosFiltrados();
    if (filtrados.length === 0) {
        elementos.btnOrdenarAZ.disabled = false;
        elementos.btnOrdenarAZ.classList.remove('activo');
        elementos.btnOrdenarAZ.textContent = '🔤 Ordenar A-Z (Nombre)';
        return;
    }
    const yaOrdenado = estaOrdenadoAlfabeticamente();
    if (yaOrdenado && ordenAZActivo) {
        elementos.btnOrdenarAZ.disabled = true;
        elementos.btnOrdenarAZ.classList.add('activo');
        elementos.btnOrdenarAZ.textContent = '✅ Ordenado A-Z';
    } else {
        elementos.btnOrdenarAZ.disabled = false;
        elementos.btnOrdenarAZ.classList.remove('activo');
        elementos.btnOrdenarAZ.textContent = '🔤 Ordenar A-Z (Nombre)';
    }
}

function actualizarBadges() {
    const grupo = obtenerGrupoActual();
    const badgeGrado = document.getElementById('gradoMostrado');
    const badgeSeccion = document.getElementById('seccionMostrado');
    const badgeTanda = document.getElementById('tandaMostrado');
    if (badgeGrado) badgeGrado.textContent = grupo.grado;
    if (badgeSeccion) badgeSeccion.textContent = grupo.seccion;
    if (badgeTanda) badgeTanda.textContent = grupo.tanda;
}

// ============================================
// NORMALIZACIÓN DE NACIONALIDAD
// ============================================
function normalizarNacionalidad(valor) {
    if (!valor) return NACIONALIDAD_POR_DEFECTO;
    const nac = valor.trim().toUpperCase();
    if (NACIONALIDADES.includes(nac)) return nac;
    const encontradaExacta = NACIONALIDADES.find(n => n.toUpperCase() === nac);
    if (encontradaExacta) return encontradaExacta;
    const conSufijo = nac + '/A';
    if (NACIONALIDADES.includes(conSufijo)) return conSufijo;
    if (nac.endsWith('/A')) {
        const sinSufijo = nac.slice(0, -2);
        if (NACIONALIDADES.includes(sinSufijo)) return sinSufijo;
    }
    const nacNorm = normalizarTexto(nac);
    const encontradaParcial = NACIONALIDADES.find(n =>
        normalizarTexto(n).includes(nacNorm) || nacNorm.includes(normalizarTexto(n))
    );
    if (encontradaParcial) return encontradaParcial;
    return NACIONALIDAD_POR_DEFECTO;
}

function aplicarNacionalidad(valorGuardado) {
    const nacGuardada = (valorGuardado || '').trim();
    const opciones = elementos.nacionalidadSelect.options;
    for (let i = 0; i < opciones.length; i++) {
        if (opciones[i].value === nacGuardada) {
            elementos.nacionalidadSelect.selectedIndex = i;
            return true;
        }
    }
    const nacNorm = normalizarTexto(nacGuardada);
    for (let i = 0; i < opciones.length; i++) {
        const optText = normalizarTexto(opciones[i].text);
        const optVal = normalizarTexto(opciones[i].value);
        if (optText === nacNorm || optVal === nacNorm) {
            elementos.nacionalidadSelect.selectedIndex = i;
            return true;
        }
    }
    const norm = normalizarNacionalidad(nacGuardada);
    for (let i = 0; i < opciones.length; i++) {
        if (opciones[i].value === norm) {
            elementos.nacionalidadSelect.selectedIndex = i;
            return true;
        }
    }
    elementos.nacionalidadSelect.selectedIndex = 1;
    return false;
}

// ============================================
// VALIDACIÓN DE ID EN TIEMPO REAL
// ============================================
function validarIDEnTiempoReal() {
    const id = elementos.idInput.value.trim();
    const grupo = obtenerGrupoActual();
    if (id === '') {
        limpiarValidacionID();
        return true;
    }
    if (!/^\d+$/.test(id)) {
        mostrarErrorID('❌ Solo se permiten dígitos numéricos', 'Solo números');
        return false;
    }
    if (id.length < 6 || id.length > 8) {
        const msg = id.length < 6 ?
            `❌ Mínimo 6 dígitos (actual: ${id.length})` :
            `❌ Máximo 8 dígitos (actual: ${id.length})`;
        mostrarErrorID(`❌ El ID debe tener entre 6 y 8 dígitos (actual: ${id.length})`, msg);
        return false;
    }
    const idDuplicado = registros.some((r, idx) => {
        if (idx === indiceEdicion) return false;
        const rGrupo = obtenerGrupoActualRegistro(r);
        return r.id === id &&
               rGrupo.grado === grupo.grado &&
               rGrupo.seccion === grupo.seccion &&
               rGrupo.tanda === grupo.tanda;
    });
    if (idDuplicado) {
        mostrarErrorID(`❌ El ID "${id}" ya está registrado en este grupo.`, `❌ ID duplicado: "${id}"`);
        return false;
    }
    mostrarExitoID();
    return true;
}

function mostrarErrorID(errorMsg, hintMsg) {
    const input = elementos.idInput;
    input.classList.add('error');
    input.classList.remove('valido');
    input.style.borderColor = '#b33c3c';
    input.style.boxShadow = '0 0 0 4px rgba(179, 60, 60, 0.12)';
    elementos.idError.textContent = errorMsg;
    elementos.idError.style.display = 'block';
    elementos.idHint.style.color = '#b33c3c';
    elementos.idHint.textContent = hintMsg;
    input.setCustomValidity('Error en ID');
    input.title = errorMsg;
}

function mostrarExitoID() {
    const input = elementos.idInput;
    input.classList.remove('error');
    input.classList.add('valido');
    input.style.borderColor = '#28a745';
    input.style.boxShadow = '0 0 0 4px rgba(40, 167, 69, 0.15)';
    elementos.idError.style.display = 'none';
    elementos.idError.textContent = '';
    elementos.idHint.style.color = '#28a745';
    elementos.idHint.textContent = '✅ ID válido';
    input.setCustomValidity('');
    input.title = '';
}

function limpiarValidacionID() {
    const input = elementos.idInput;
    input.classList.remove('error', 'valido');
    input.style.borderColor = '#d3e0ea';
    input.style.boxShadow = 'none';
    elementos.idError.style.display = 'none';
    elementos.idError.textContent = '';
    elementos.idHint.style.color = '#4c7a94';
    elementos.idHint.textContent = '6 a 8 dígitos numéricos (opcional)';
    input.setCustomValidity('');
    input.title = '';
}

function verificarIDValido() {
    const id = elementos.idInput.value.trim();
    if (id === '') {
        limpiarValidacionID();
        return true;
    }
    const valido = validarIDEnTiempoReal();
    if (!valido) elementos.idInput.focus();
    return valido;
}

// ============================================
// VALIDACIONES DE TELÉFONO Y CÉDULA
// ============================================
function validarTelefono(valor) {
    const limpio = valor.replace(/\D/g, '');
    if (limpio.length === 0) return { valido: true };
    if (limpio.length !== 10) {
        return { valido: false, mensaje: 'El teléfono debe tener 10 dígitos' };
    }
    const prefijo = limpio.slice(0, 3);
    if (!['809', '829', '849'].includes(prefijo)) {
        return { valido: false, mensaje: 'El teléfono debe comenzar con 809, 829 o 849' };
    }
    return { valido: true };
}

function validarCedula(valor) {
    const limpio = valor.replace(/\D/g, '');
    if (limpio.length === 0) return { valido: true };
    if (limpio.length !== 11) {
        return { valido: false, mensaje: 'La cédula debe tener 11 dígitos (formato: 000-0000000-0)' };
    }
    return { valido: true };
}

// ============================================
// VALIDACIÓN COMPLETA DEL FORMULARIO
// ============================================
function validarFormularioCompleto() {
    if (elementos.idInput.value.trim() !== '') {
        if (!verificarIDValido()) return false;
    }
    const nombre = elementos.nombreInput.value.trim();
    if (!nombre) {
        mostrarMensaje('❌ El campo "Nombre" es obligatorio.', 'error');
        elementos.nombreInput.focus();
        return false;
    }
    const apellido = elementos.apellidoInput.value.trim();
    if (!apellido) {
        mostrarMensaje('❌ El campo "Apellido" es obligatorio.', 'error');
        elementos.apellidoInput.focus();
        return false;
    }
    const telEstudiante = validarTelefono(elementos.telefonoInput.value);
    if (!telEstudiante.valido) {
        mostrarMensaje(`❌ Teléfono del estudiante: ${telEstudiante.mensaje}`, 'error');
        elementos.telefonoInput.focus();
        return false;
    }
    const emergenciaTelefono = elementos.emergenciaTelefonoInput.value.trim();
    if (emergenciaTelefono !== '') {
        const telEmergencia = validarTelefono(emergenciaTelefono);
        if (!telEmergencia.valido) {
            mostrarMensaje(`❌ Teléfono de emergencia: ${telEmergencia.mensaje}`, 'error');
            elementos.emergenciaTelefonoInput.focus();
            return false;
        }
    }
    const tutorTelefono = elementos.tutorTelefono.value.trim();
    if (tutorTelefono !== '') {
        const telTutor = validarTelefono(tutorTelefono);
        if (!telTutor.valido) {
            mostrarMensaje(`❌ Teléfono del tutor: ${telTutor.mensaje}`, 'error');
            elementos.tutorTelefono.focus();
            return false;
        }
    }
    const cedula = validarCedula(elementos.tutorCedula.value);
    if (!cedula.valido) {
        mostrarMensaje(`❌ ${cedula.mensaje}`, 'error');
        elementos.tutorCedula.focus();
        return false;
    }
    const diaNac = elementos.diaNacimiento.value;
    const mesNac = elementos.mesNacimiento.value;
    const anoNac = elementos.anoNacimiento.value;
    const algunComponenteFecha = diaNac || mesNac || anoNac;
    if (algunComponenteFecha) {
        if (!esFechaValida(diaNac, mesNac, anoNac)) {
            mostrarMensaje('❌ La fecha de nacimiento está incompleta o no es válida.', 'error');
            return false;
        }
    }
    return true;
}

// ============================================
// ORDENAMIENTO
// ============================================
function reasignarOrdenes() {
    const filtrados = obtenerRegistrosFiltrados();
    if (filtrados.length === 0) return;
    filtrados.sort((a, b) => {
        const nombreA = `${(a.nombre || '').toUpperCase()} ${(a.apellido || '').toUpperCase()}`.trim();
        const nombreB = `${(b.nombre || '').toUpperCase()} ${(b.apellido || '').toUpperCase()}`.trim();
        return nombreA.localeCompare(nombreB, 'es');
    });
    filtrados.forEach((registro, idx) => {
        registro.orden = (idx + 1).toString();
    });
}

function actualizarContadorOrden() {
    const registrosFiltrados = obtenerRegistrosFiltrados();
    if (registrosFiltrados.length === 0) {
        contadorOrden = 1;
    } else {
        const maxOrden = Math.max(...registrosFiltrados.map(r => parseInt(r.orden) || 0));
        contadorOrden = maxOrden + 1;
    }
    elementos.ordenInput.value = contadorOrden;
}

function guardarEstadoOrden() {
    ordenAZActivo = false;
}

function cargarEstadoOrden() {
    ordenAZActivo = false;
    actualizarBotonOrdenarAZ();
    return ordenAZActivo;
}

// ============================================
// ✅ CARGA DESDE FIREBASE (TIEMPO REAL)
// ============================================
async function cargarRegistrosDesdeFirebase() {
    try {
        const db = window.db;
        if (!db) throw new Error("Firebase no inicializado");
        
        const grupo = obtenerGrupoActual();
        
        if (!grupo.grado || !grupo.seccion || !grupo.tanda) {
            console.error('❌ Grupo incompleto:', grupo);
            mostrarMensaje('❌ Error: Datos de grupo incompletos. Vuelva a la portada.', 'error');
            registros = [];
            renderizarTabla();
            return;
        }
        
        mostrarMensaje(`🔄 Cargando estudiantes de ${grupo.grado} ${grupo.seccion} ${grupo.tanda}...`, 'info');
        
        const { collection, query, where, onSnapshot } = await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js");
        
        const q = query(
            collection(db, "estudiantes"),
            where("grado", "==", grupo.grado),
            where("seccion", "==", grupo.seccion),
            where("tanda", "==", grupo.tanda)
        );
        
        onSnapshot(q, (querySnapshot) => {
            registros = [];
            querySnapshot.forEach((docSnapshot) => {
                let data = docSnapshot.data();
                data.docId = docSnapshot.id;
                if (!data.uid) data.uid = generarUID();
                
                if (data.neae) data.neae = normalizarNEAE(data.neae);
                if (data.tutorEscolaridad) data.tutorEscolaridad = normalizarEscolaridad(data.tutorEscolaridad);
                if (data.tutorOcupacion) data.tutorOcupacion = normalizarOcupacion(data.tutorOcupacion);
                
                registros.push(data);
            });
            
            reasignarOrdenes();
            renderizarTabla();
            actualizarContadorOrden();
            actualizarBotonOrdenarAZ();
            
            if (!window.firebaseLoaded) {
                window.firebaseLoaded = true;
                mostrarMensaje(`✅ ${registros.length} estudiantes cargados en tiempo real.`, 'success');
            }
        }, (error) => {
            console.error("❌ Error escuchando cambios en Firebase:", error);
            mostrarMensaje('❌ Error de conexión en tiempo real.', 'error');
        });
        
    } catch (error) {
        console.error("❌ Error cargando de Firebase:", error);
        mostrarMensaje('❌ Error de conexión. Verifique su internet.', 'error');
        registros = [];
        renderizarTabla();
    }
}

function eliminarNotasDeEstudiante(uid) {
    console.log("ℹ️ Notas asociadas al estudiante UID:", uid);
}

async function eliminarRegistro(index) {
    if (index < 0 || index >= registros.length) return;
    const reg = registros[index];
    const nombreCompleto = `${reg.nombre || ''} ${reg.apellido || ''}`.trim() || 'Sin nombre';
    
    if (confirm(`¿Estás seguro de que deseas eliminar el registro #${reg.orden} - ${nombreCompleto}?`)) {
        try {
            mostrarMensaje('🗑️ Eliminando de la base de datos...', 'info');
            
            if (reg.docId) {
                const db = window.db;
                const { doc, deleteDoc } = await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js");
                await deleteDoc(doc(db, "estudiantes", reg.docId));
            }
            
            if (reg.fotoUrl && window.borrarFotoDeFirebase) {
                await window.borrarFotoDeFirebase(reg.fotoUrl);
            }

            registros.splice(index, 1);
            reasignarOrdenes();
            renderizarTabla();
            actualizarContadorOrden();
            actualizarBotonOrdenarAZ();
            emitirEventoActualizacion();
            
            if (modoEdicion && indiceEdicion === index) {
                cancelarEdicion();
            } else if (modoEdicion && indiceEdicion > index) {
                indiceEdicion--;
            }
            
            mostrarMensaje(`✅ Registro eliminado exitosamente.`, 'success');
        } catch (error) {
            console.error("Error eliminando:", error);
            mostrarMensaje('❌ Error al eliminar el registro.', 'error');
        }
    }
}

function limpiarHistorial() {
    if (registros.length === 0) {
        mostrarMensaje('No hay registros para eliminar.', 'info');
        return;
    }
    if (confirm('⚠️ ¿Estás seguro de que deseas eliminar TODOS los estudiantes de este grupo?')) {
        mostrarMensaje('Para eliminar masivamente, use el panel de administración o elimine individualmente.', 'warning');
    }
}

// ============================================
// RENDERIZADO DE TABLA
// ============================================
function renderizarTabla() {
    const registrosFiltrados = obtenerRegistrosFiltrados();
    if (registrosFiltrados.length === 0) {
        elementos.totalRegistros.textContent = 'Total: 0 registros';
        const mensaje = 'No hay registros para este grado, sección y tanda';
        elementos.tablaBody.innerHTML = `<tr class="fila-vacia"><td colspan="37">${mensaje}</td></tr>`;
        actualizarContadorOrden();
        actualizarBotonOrdenarAZ();
        return;
    }
    elementos.totalRegistros.textContent = `Total: ${registrosFiltrados.length} registros`;
    elementos.tablaBody.innerHTML = '';
    let registrosMostrar = [...registrosFiltrados];
    if (ordenAZActivo) {
        registrosMostrar.sort((a, b) => {
            const nombreA = `${(a.nombre || '').toUpperCase()} ${(a.apellido || '').toUpperCase()}`.trim();
            const nombreB = `${(b.nombre || '').toUpperCase()} ${(b.apellido || '').toUpperCase()}`.trim();
            return nombreA.localeCompare(nombreB, 'es');
        });
    } else {
        registrosMostrar.sort((a, b) => (parseInt(a.orden) || 0) - (parseInt(b.orden) || 0));
    }
    registrosMostrar.forEach((reg, posicionVisual) => {
        const tr = document.createElement('tr');
        const idxReal = registros.findIndex(r => r.docId === reg.docId);
        tr.dataset.idx = idxReal;
        
        const miniaturaHTML = obtenerMiniaturaFoto(reg.uid, reg.nombre, reg.apellido, reg.fotoUrl);
        
        const nuevoInscrito = reg.nuevoInscrito || '-';
        const retirado = reg.retirado || '-';
        const condicion = reg.condicion || '-';
        const preprimario = reg.preprimario || '-';
        
        tr.innerHTML = `
            <td><strong>${posicionVisual + 1}</strong></td>
            <td>${esc(reg.id)}</td>
            <td>${miniaturaHTML}</td>
            <td>${esc(reg.nombre)}</td>
            <td>${esc(reg.apellido)}</td>
            <td>${esc(reg.grado)}</td>
            <td>${esc(reg.seccion)}</td>
            <td>${esc(reg.tanda)}</td>
            <td>${esc(reg.nacionalidad)}</td>
            <td>${esc(reg.parentesco)}</td>
            <td>${esc(reg.sexo)}</td>
            <td>${esc(reg.fechaNac)}</td>
            <td>${esc(reg.edad)}</td>
            <td>${esc(reg.libro)}</td>
            <td>${esc(reg.folio)}</td>
            <td>${esc(reg.direccion)}</td>
            <td>${esc(reg.provincia)}</td>
            <td>${esc(reg.municipio)}</td>
            <td>${esc(reg.barrio)}</td>
            <td>${esc(reg.telefono)}</td>
            <td>${nuevoInscrito}</td>
            <td>${retirado}</td>
            <td>${condicion}</td>
            <td>${preprimario}</td>
            <td>${esc(reg.neae)}</td>
            <td>${esc(reg.enfermedades)}</td>
            <td>${esc(reg.medicamentos)}</td>
            <td>${esc(reg.emergenciaNombre)}</td>
            <td>${esc(reg.emergenciaTelefono)}</td>
            <td>${esc(reg.tutorTipo)}</td>
            <td>${esc(reg.tutorCedula)}</td>
            <td>${esc(reg.tutorTelefono)}</td>
            <td>${esc(reg.tutorDireccion)}</td>
            <td>${esc(reg.tutorEscolaridad || '-')}</td>
            <td>${esc(reg.tutorOcupacion || '-')}</td>
            <td style="font-size:0.65rem;color:#6b8a9e;">${esc(reg.fecha)}</td>
            <td>
                <button type="button" class="btn-eliminar-fila" data-idx="${idxReal}" title="Eliminar este registro">🗑️</button>
            </td>
        `;
        tr.addEventListener('click', function(e) {
            if (e.target.closest('.btn-eliminar-fila')) return;
            const idx = parseInt(this.dataset.idx);
            if (!isNaN(idx) && idx >= 0 && idx < registros.length) {
                cargarRegistroParaEditar(idx);
            }
        });
        const btnEliminar = tr.querySelector('.btn-eliminar-fila');
        btnEliminar.addEventListener('click', function(e) {
            e.stopPropagation();
            const idx = parseInt(this.dataset.idx);
            if (!isNaN(idx) && idx >= 0 && idx < registros.length) {
                eliminarRegistro(idx);
            }
        });
        elementos.tablaBody.appendChild(tr);
    });
    actualizarContadorOrden();
    actualizarBotonOrdenarAZ();
}

// ============================================
// CARGAR REGISTRO PARA EDITAR
// ============================================
function cargarRegistroParaEditar(index) {
    if (index < 0 || index >= registros.length) return;
    const reg = registros[index];
    modoEdicion = true;
    indiceEdicion = index;
    elementos.ordenInput.value = reg.orden;
    elementos.idInput.value = reg.id || '';
    elementos.nombreInput.value = reg.nombre || '';
    elementos.apellidoInput.value = reg.apellido || '';
    aplicarNacionalidad(reg.nacionalidad);
    elementos.parentescoSelect.value = reg.parentesco || '';
    if (reg.sexo === 'FEMENINO') {
        elementos.sexoFemenino.checked = true;
        elementos.sexoMasculino.checked = false;
    } else if (reg.sexo === 'MASCULINO') {
        elementos.sexoFemenino.checked = false;
        elementos.sexoMasculino.checked = true;
    } else {
        elementos.sexoFemenino.checked = false;
        elementos.sexoMasculino.checked = false;
    }
    elementos.telefonoInput.value = reg.telefono || '';
    elementos.direccionEstudianteInput.value = reg.direccion || '';
    elementos.tutorTipo.value = reg.tutorTipo || '';
    elementos.tutorCedula.value = reg.tutorCedula || '';
    elementos.tutorDireccion.value = reg.tutorDireccion || '';
    elementos.tutorTelefono.value = reg.tutorTelefono || '';
    if (elementos.tutorEscolaridad) elementos.tutorEscolaridad.value = reg.tutorEscolaridad || '';
    if (elementos.tutorOcupacion) elementos.tutorOcupacion.value = reg.tutorOcupacion || '';
    elementos.libroInput.value = reg.libro || '';
    elementos.folioInput.value = reg.folio || '';
    if (elementos.neaeInput) elementos.neaeInput.value = reg.neae || '';
    aplicarValoresChecklist('enfermedad', reg.enfermedades);
    aplicarValoresChecklist('medicamento', reg.medicamentos);
    elementos.emergenciaNombreInput.value = reg.emergenciaNombre || '';
    elementos.emergenciaTelefonoInput.value = reg.emergenciaTelefono || '';
    elementos.nuevoDiaSelect.value = reg.nuevoDia || '';
    elementos.nuevoMesSelect.value = reg.nuevoMes || '';
    elementos.nuevoAnioSelect.value = reg.nuevoAnio || '';
    elementos.retiradoDiaSelect.value = reg.retiradoDia || '';
    elementos.retiradoMesSelect.value = reg.retiradoMes || '';
    elementos.retiradoAnioSelect.value = reg.retiradoAnio || '';
    document.querySelectorAll('input[name="condicion"]').forEach(cb => {
        cb.checked = (cb.value === reg.condicion);
    });
    document.querySelectorAll('input[name="preprimario"]').forEach(cb => {
        cb.checked = (cb.value === reg.preprimario);
    });
    if (reg.fechaNac) {
        const partes = reg.fechaNac.split('/');
        if (partes.length === 3) {
            elementos.diaNacimiento.value = partes[0];
            elementos.mesNacimiento.value = String(parseInt(partes[1], 10));
            elementos.anoNacimiento.value = parseInt(partes[2], 10);
            calcularEdad();
        }
    }
    if (reg.provincia) {
        elementos.provinciaSelect.value = reg.provincia;
        cargarMunicipios(reg.provincia);
        setTimeout(() => {
            if (reg.municipio) {
                elementos.municipioSelect.value = reg.municipio;
                cargarBarrios(reg.municipio);
                setTimeout(() => {
                    if (reg.barrio) elementos.barrioSelect.value = reg.barrio;
                }, 50);
            }
        }, 50);
    }
    
    if (reg.fotoUrl) {
        const img = document.getElementById('fotoImagen');
        const placeholder = document.querySelector('.foto-placeholder');
        if (img) {
            img.src = reg.fotoUrl;
            img.style.display = 'block';
            img.classList.add('mostrar');
        }
        if (placeholder) placeholder.style.display = 'none';
    }

    const container = document.querySelector('.form-container');
    if (container) container.classList.add('modo-edicion');
    elementos.btnGuardar.style.display = 'none';
    elementos.btnActualizar.style.display = 'inline-flex';
    elementos.btnCancelarEdicion.style.display = 'inline-flex';
    mostrarFormulario();
    setTimeout(() => aplicarNacionalidad(reg.nacionalidad), 100);
    setTimeout(() => aplicarNacionalidad(reg.nacionalidad), 400);
    document.querySelectorAll('#tablaBody tr').forEach(tr => {
        tr.classList.remove('seleccionado');
        if (parseInt(tr.dataset.idx) === index) tr.classList.add('seleccionado');
    });
    setTimeout(validarIDEnTiempoReal, 100);
}

function cancelarEdicion() {
    modoEdicion = false;
    indiceEdicion = -1;
    const container = document.querySelector('.form-container');
    if (container) container.classList.remove('modo-edicion');
    elementos.btnGuardar.style.display = 'inline-flex';
    elementos.btnActualizar.style.display = 'none';
    elementos.btnCancelarEdicion.style.display = 'none';
    limpiarFormulario();
    limpiarValidacionID();
    elementos.sexoFemenino.checked = false;
    elementos.sexoMasculino.checked = false;
    document.querySelectorAll('input[name="condicion"]').forEach(cb => cb.checked = false);
    document.querySelectorAll('input[name="preprimario"]').forEach(cb => cb.checked = false);
    actualizarContadorOrden();
    document.querySelectorAll('#tablaBody tr').forEach(tr => tr.classList.remove('seleccionado'));
}

// ============================================
// CONSTRUIR OBJETO REGISTRO
// ============================================
function construirObjetoRegistro() {
    const grupo = obtenerGrupoActual();
    const sexo = elementos.sexoFemenino.checked ? 'FEMENINO' :
                 elementos.sexoMasculino.checked ? 'MASCULINO' : '';
    const diaNac = elementos.diaNacimiento.value;
    const mesNac = elementos.mesNacimiento.value;
    const anoNac = elementos.anoNacimiento.value;
    const fechaNac = (diaNac && mesNac && anoNac)
        ? `${diaNac}/${String(parseInt(mesNac, 10)).padStart(2, '0')}/${anoNac}`
        : '';
    let condicion = '';
    document.querySelectorAll('input[name="condicion"]').forEach(cb => {
        if (cb.checked) condicion = cb.value;
    });
    let preprimario = '';
    document.querySelectorAll('input[name="preprimario"]').forEach(cb => {
        if (cb.checked) preprimario = cb.value;
    });
    const nuevoDia = elementos.nuevoDiaSelect.value || '';
    const nuevoMes = elementos.nuevoMesSelect.value || '';
    const nuevoAnio = elementos.nuevoAnioSelect.value || '';
    const retiradoDia = elementos.retiradoDiaSelect.value || '';
    const retiradoMes = elementos.retiradoMesSelect.value || '';
    const retiradoAnio = elementos.retiradoAnioSelect.value || '';
    const nuevoInscrito = (nuevoDia && nuevoMes && nuevoAnio) ?
        `${nuevoDia}/${nuevoMes}/${nuevoAnio}` : '';
    const retirado = (retiradoDia && retiradoMes && retiradoAnio) ?
        `${retiradoDia}/${retiradoMes}/${retiradoAnio}` : '';
    return {
        id: elementos.idInput.value.trim(),
        grado: grupo.grado,
        seccion: grupo.seccion,
        tanda: grupo.tanda,
        aceptaEdad: edadConfirmada,
        edadDetectada: edadActualDetectada ? edadActualDetectada.edad : null,
        nombre: elementos.nombreInput.value.trim().toUpperCase(),
        apellido: elementos.apellidoInput.value.trim().toUpperCase(),
        nacionalidad: elementos.nacionalidadSelect.value,
        sexo: sexo,
        parentesco: elementos.parentescoSelect.value,
        fechaNac: fechaNac,
        edad: elementos.edadInput.value,
        direccion: elementos.direccionEstudianteInput.value.trim().toUpperCase(),
        provincia: obtenerSeleccionTexto(elementos.provinciaSelect),
        municipio: obtenerSeleccionTexto(elementos.municipioSelect),
        barrio: obtenerSeleccionTexto(elementos.barrioSelect),
        telefono: elementos.telefonoInput.value,
        tutorTipo: elementos.tutorTipo.value.trim().toUpperCase(),
        tutorCedula: elementos.tutorCedula.value,
        tutorDireccion: elementos.tutorDireccion.value.trim().toUpperCase(),
        tutorTelefono: elementos.tutorTelefono.value,
        tutorEscolaridad: (elementos.tutorEscolaridad?.value || '').trim().toUpperCase(),
        tutorOcupacion: (elementos.tutorOcupacion?.value || '').trim().toUpperCase(),
        libro: elementos.libroInput.value.trim().toUpperCase(),
        folio: elementos.folioInput.value.trim().toUpperCase(),
        nuevoDia: nuevoDia,
        nuevoMes: nuevoMes,
        nuevoAnio: nuevoAnio,
        nuevoInscrito: nuevoInscrito,
        retiradoDia: retiradoDia,
        retiradoMes: retiradoMes,
        retiradoAnio: retiradoAnio,
        retirado: retirado,
        condicion: condicion,
        preprimario: preprimario,
        neae: (elementos.neaeInput?.value || '').trim().toUpperCase(),
        enfermedades: obtenerValoresChecklist('enfermedad'),
        medicamentos: obtenerValoresChecklist('medicamento'),
        emergenciaNombre: elementos.emergenciaNombreInput.value.trim().toUpperCase(),
        emergenciaTelefono: elementos.emergenciaTelefonoInput.value
    };
}

// ============================================
// GUARDAR REGISTRO
// ============================================
async function guardarRegistro() {
    if (!validarFormularioCompleto()) return;
    if (!edadConfirmada && edadActualDetectada && edadActualDetectada.tipo !== 'ok') {
        mostrarMensaje('❌ Debe aceptar la edad del estudiante antes de guardar.', 'error');
        mostrarModalEdad(
            edadActualDetectada.edad,
            edadActualDetectada.config,
            edadActualDetectada.tipo,
            edadActualDetectada.diferencia
        );
        return;
    }

    const datos = construirObjetoRegistro();
    
    let urlFotoFirebase = null;
    if (archivoFotoSeleccionado) {
        mostrarMensaje('📤 Subiendo foto a Firebase...', 'info');
        const rutaFoto = `fotos_estudiantes/${generarUID()}.jpg`;
        if (window.subirFotoAFirebase) {
            const resultado = await window.subirFotoAFirebase(archivoFotoSeleccionado, rutaFoto);
            if (resultado.exito) urlFotoFirebase = resultado.url;
        }
    }

    const customId = generarIdEstudiante(datos.nombre, datos.apellido);
    const registro = { 
        ...datos, 
        uid: generarUID(), 
        orden: '0', 
        fecha: obtenerFecha(),
        fotoUrl: urlFotoFirebase,
        docId: customId
    };

    try {
        mostrarMensaje('💾 Guardando en la base de datos...', 'info');
        const respuesta = await window.guardarEstudianteEnFirebase(registro, customId);
        
        if (respuesta.exito) {
            registro.docId = respuesta.id;
            registros.push(registro);
            reasignarOrdenes();
            renderizarTabla();
            actualizarContadorOrden();
            actualizarBotonOrdenarAZ();
            emitirEventoActualizacion();
            
            mostrarMensaje(`✅ Registro guardado exitosamente.\n\nNúmero de orden: ${registro.orden}\nNombre: ${registro.nombre} ${registro.apellido}`, 'success');
            limpiarFormulario();
            limpiarValidacionID();
        } else {
            throw new Error(respuesta.error || "Error desconocido");
        }
    } catch (error) {
        console.error(error);
        mostrarMensaje('❌ Error al guardar en Firebase: ' + error.message, 'error');
    }
}

// ============================================
// ACTUALIZAR REGISTRO
// ============================================
async function actualizarRegistro() {
    if (indiceEdicion < 0 || indiceEdicion >= registros.length) {
        mostrarMensaje('❌ Error: No se encontró el registro a actualizar.', 'error');
        return;
    }
    if (!validarFormularioCompleto()) return;
    if (!edadConfirmada && edadActualDetectada && edadActualDetectada.tipo !== 'ok') {
        mostrarMensaje('❌ Debe aceptar la edad del estudiante antes de actualizar.', 'error');
        mostrarModalEdad(
            edadActualDetectada.edad,
            edadActualDetectada.config,
            edadActualDetectada.tipo,
            edadActualDetectada.diferencia
        );
        return;
    }
    const original = registros[indiceEdicion];
    const datos = construirObjetoRegistro();

    let urlFotoFirebase = original.fotoUrl || null;
    if (archivoFotoSeleccionado) {
        mostrarMensaje('📤 Actualizando foto en Firebase...', 'info');
        if (original.fotoUrl && window.borrarFotoDeFirebase) {
            await window.borrarFotoDeFirebase(original.fotoUrl);
        }
        const rutaFoto = `fotos_estudiantes/${original.uid || generarUID()}.jpg`;
        if (window.subirFotoAFirebase) {
            const resultado = await window.subirFotoAFirebase(archivoFotoSeleccionado, rutaFoto);
            if (resultado.exito) urlFotoFirebase = resultado.url;
        }
    }
    
    const registroActualizado = { 
        ...datos, 
        uid: original.uid || generarUID(), 
        orden: original.orden, 
        fecha: original.fecha || obtenerFecha(),
        fotoUrl: urlFotoFirebase,
        _oldDocId: original.docId 
    };

    try {
        mostrarMensaje('💾 Actualizando en la base de datos...', 'info');
        const respuesta = await window.guardarEstudianteEnFirebase(registroActualizado);
        
        if (respuesta.exito) {
            registroActualizado.docId = respuesta.id;
            registros[indiceEdicion] = registroActualizado;
            reasignarOrdenes();
            renderizarTabla();
            actualizarContadorOrden();
            actualizarBotonOrdenarAZ();
            emitirEventoActualizacion();
            
            mostrarMensaje(`✅ Registro #${registroActualizado.orden} actualizado exitosamente.`, 'success');
            cancelarEdicion();
        } else {
            throw new Error(respuesta.error);
        }
    } catch (error) {
        console.error(error);
        mostrarMensaje('❌ Error al actualizar: ' + error.message, 'error');
    }
}

// ============================================
// BÚSQUEDA
// ============================================
function buscarEstudiante(termino) {
    if (!termino || termino.trim() === '') {
        limpiarFormulario();
        limpiarValidacionID();
        actualizarContadorOrden();
        return;
    }
    const busq = normalizarTexto(termino);
    const registrosFiltrados = obtenerRegistrosFiltrados();
    const encontrados = registrosFiltrados.filter(r =>
        normalizarTexto(r.id || '').includes(busq) ||
        normalizarTexto(r.nombre || '').includes(busq) ||
        normalizarTexto(r.apellido || '').includes(busq)
    );
    if (encontrados.length === 0) {
        mostrarMensaje(`No se encontró ningún estudiante con: "${termino}"`, 'info');
        return;
    }
    if (encontrados.length === 1) {
        const index = registros.findIndex(r => r.docId === encontrados[0].docId);
        cargarRegistroParaEditar(index);
    } else {
        mostrarTabla();
        document.querySelectorAll('#tablaBody tr').forEach(tr => {
            tr.classList.remove('seleccionado');
            const idx = parseInt(tr.dataset.idx);
            if (!isNaN(idx) && idx >= 0 && idx < registros.length) {
                const reg = registros[idx];
                if (normalizarTexto(reg.id || '').includes(busq) ||
                    normalizarTexto(reg.nombre || '').includes(busq) ||
                    normalizarTexto(reg.apellido || '').includes(busq)) {
                    tr.classList.add('seleccionado');
                }
            }
        });
        mostrarMensaje(`Se encontraron ${encontrados.length} coincidencias. Selecciona una en la tabla.`, 'info');
    }
}

// ============================================
// FORMATEO DE CAMPOS
// ============================================
function formatearCedula(input) {
    let val = input.value.replace(/\D/g, '');
    if (val.length > 11) val = val.slice(0, 11);
    let formatted = '';
    if (val.length > 0) {
        formatted = val.slice(0, 3);
        if (val.length > 3) formatted += '-' + val.slice(3, 10);
        if (val.length > 10) formatted += '-' + val.slice(10, 11);
    }
    input.value = formatted;
    const validacion = validarCedula(val);
    if (!validacion.valido && val.length > 0) input.setCustomValidity(validacion.mensaje);
    else input.setCustomValidity('');
}

function formatearTelefono(input) {
    let val = input.value.replace(/\D/g, '');
    if (val.length > 10) val = val.slice(0, 10);
    let formatted = '';
    if (val.length > 0) {
        formatted = val.slice(0, 3);
        if (val.length > 3) formatted += '-' + val.slice(3, 6);
        if (val.length > 6) formatted += '-' + val.slice(6, 10);
    }
    input.value = formatted;
    const validacion = validarTelefono(val);
    if (!validacion.valido && val.length > 0) input.setCustomValidity(validacion.mensaje);
    else input.setCustomValidity('');
}

function formatearMayusculas(input) {
    if (!input) return;
    input.addEventListener('input', function() {
        const start = this.selectionStart;
        const end = this.selectionEnd;
        this.value = this.value.toUpperCase();
        this.setSelectionRange(start, end);
    });
    input.addEventListener('blur', function() {
        this.value = this.value.toUpperCase();
    });
}

// ============================================
// CÁLCULO Y VALIDACIÓN DE EDAD
// ============================================
function calcularEdad() {
    const dia = elementos.diaNacimiento.value;
    const mes = elementos.mesNacimiento.value;
    const ano = elementos.anoNacimiento.value;
    if (!dia || !mes || !ano) {
        elementos.edadInput.value = '';
        edadConfirmada = false;
        edadActualDetectada = null;
        return;
    }
    if (!esFechaValida(dia, mes, ano)) {
        elementos.edadInput.value = 'Fecha inválida';
        edadConfirmada = false;
        edadActualDetectada = null;
        return;
    }
    const fechaNac = new Date(parseInt(ano, 10), parseInt(mes, 10) - 1, parseInt(dia, 10));
    const hoy = new Date();
    let edad = hoy.getFullYear() - fechaNac.getFullYear();
    const mesActual = hoy.getMonth();
    const diaActual = hoy.getDate();
    if (mesActual < fechaNac.getMonth() ||
        (mesActual === fechaNac.getMonth() && diaActual < fechaNac.getDate())) {
        edad--;
    }
    elementos.edadInput.value = edad + ' años';
    validarEdadContraGrado(edad);
}

function validarEdadContraGrado(edad) {
    const grupo = obtenerGrupoActual();
    const gradoNum = convertirGradoANumero(grupo.grado);
    if (!gradoNum || !EDADES_POR_GRADO[gradoNum]) {
        edadConfirmada = true;
        return;
    }
    const config = EDADES_POR_GRADO[gradoNum];
    const enRango = edad >= config.min && edad <= config.max;
    if (enRango) {
        edadConfirmada = true;
        edadActualDetectada = { edad, config, tipo: 'ok' };
        actualizarEstadoEdadVerde(edad, config);
        habilitarBotonGuardar();
        return;
    }
    const tipo = edad < config.min ? 'bajo' : 'sobre';
    const diferencia = Math.abs(edad - config.oficial);
    edadActualDetectada = { edad, config, tipo, diferencia };
    edadConfirmada = false;
    bloquearBotonGuardar();
    mostrarModalEdad(edad, config, tipo, diferencia);
}

function mostrarModalEdad(edad, config, tipo, diferencia) {
    const modal = document.getElementById('modalEdadOverlay');
    if (!modal) return;
    const nombreEl = document.getElementById('modalEdadNombre');
    const gradoEl = document.getElementById('modalEdadGrado');
    const edadEl = document.getElementById('modalEdadEdad');
    const esperadaEl = document.getElementById('modalEdadEsperada');
    const rangoEl = document.getElementById('modalEdadRango');
    const diferenciaEl = document.getElementById('modalEdadDiferencia');
    const tipoEl = document.getElementById('modalEdadTipo');
    const iconoEl = document.getElementById('modalEdadIcono');
    const tituloEl = document.getElementById('modalEdadTitulo');
    const checkbox = document.getElementById('modalEdadCheckbox');
    const btnAceptar = document.getElementById('modalEdadAceptar');
    const btnCancelar = document.getElementById('modalEdadCancelar');
    const nombreEstudiante = elementos.nombreInput.value.trim() || '(sin nombre)';
    if (nombreEl) nombreEl.textContent = nombreEstudiante;
    if (gradoEl) gradoEl.textContent = config.nombre;
    if (edadEl) edadEl.textContent = edad + ' años';
    if (esperadaEl) esperadaEl.textContent = config.oficial + ' años';
    if (rangoEl) rangoEl.textContent = `${config.min} - ${config.max} años`;
    if (diferenciaEl) {
        const signo = tipo === 'sobre' ? '+' : '-';
        diferenciaEl.textContent = `${signo}${diferencia} año(s)`;
    }
    if (tipo === 'sobre') {
        if (tipoEl) { tipoEl.textContent = '⚠️ SOBRE-EDAD'; tipoEl.style.color = '#dc3545'; }
        if (iconoEl) iconoEl.textContent = '⚠️';
        if (tituloEl) { tituloEl.textContent = 'Advertencia: Estudiante en SOBRE-EDAD'; tituloEl.style.color = '#dc3545'; }
    } else {
        if (tipoEl) { tipoEl.textContent = '⚠️ BAJO-EDAD'; tipoEl.style.color = '#f0a500'; }
        if (iconoEl) iconoEl.textContent = '⚠️';
        if (tituloEl) { tituloEl.textContent = 'Advertencia: Estudiante en BAJO-EDAD'; tituloEl.style.color = '#f0a500'; }
    }
    if (checkbox) checkbox.checked = false;
    if (btnAceptar) { btnAceptar.disabled = true; btnAceptar.style.opacity = '0.5'; btnAceptar.style.cursor = 'not-allowed'; }
    if (checkbox) {
        checkbox.onchange = function() {
            if (btnAceptar) {
                btnAceptar.disabled = !this.checked;
                btnAceptar.style.opacity = this.checked ? '1' : '0.5';
                btnAceptar.style.cursor = this.checked ? 'pointer' : 'not-allowed';
            }
        };
    }
    if (btnAceptar) {
        btnAceptar.onclick = function() {
            if (!checkbox || !checkbox.checked) return;
            edadConfirmada = true;
            habilitarBotonGuardar();
            cerrarModalEdad();
            mostrarMensaje('✅ Edad aceptada. Puede guardar el registro.', 'success');
        };
    }
    if (btnCancelar) {
        btnCancelar.onclick = function() {
            edadConfirmada = false;
            cerrarModalEdad();
            mostrarMensaje('❌ Debe aceptar la edad para continuar con el registro.', 'error');
        };
    }
    modal.classList.add('active');
}

function cerrarModalEdad() {
    const modal = document.getElementById('modalEdadOverlay');
    if (modal) modal.classList.remove('active');
}

function bloquearBotonGuardar() {
    if (elementos.btnGuardar) {
        elementos.btnGuardar.disabled = true;
        elementos.btnGuardar.style.opacity = '0.5';
        elementos.btnGuardar.style.cursor = 'not-allowed';
    }
}

function habilitarBotonGuardar() {
    if (elementos.btnGuardar) {
        elementos.btnGuardar.disabled = false;
        elementos.btnGuardar.style.opacity = '1';
        elementos.btnGuardar.style.cursor = 'pointer';
    }
}

function actualizarEstadoEdadVerde(edad, config) {
    const hint = document.getElementById('edadHint');
    if (!hint) return;
    hint.textContent = `✅ Edad correcta para ${config.nombre} (${config.min}-${config.max} años)`;
    hint.style.color = '#28a745';
    hint.style.fontWeight = '600';
    setTimeout(() => {
        if (hint) {
            hint.textContent = 'Selecciona día, mes y año (opcional)';
            hint.style.color = '';
            hint.style.fontWeight = '';
        }
    }, 3000);
}

// ============================================
// GEOGRÁFICOS (PROVINCIAS/MUNICIPIOS/BARRIOS)
// ============================================
function cargarProvincias() {
    if (!datosParajeBarrio || datosParajeBarrio.length === 0) {
        elementos.provinciaSelect.innerHTML = '<option value="" disabled selected>No hay datos disponibles</option>';
        return 0;
    }
    const provincias = [...new Set(datosParajeBarrio.map(item => obtenerCampo(item, 'Provincia')).filter(Boolean))].sort();
    elementos.provinciaSelect.innerHTML = '<option value="" disabled selected>Seleccionar provincia</option>';
    provincias.forEach(p => {
        const opt = document.createElement('option');
        opt.value = p;
        opt.textContent = p;
        elementos.provinciaSelect.appendChild(opt);
    });
    return provincias.length;
}

function cargarMunicipios(provincia) {
    elementos.municipioSelect.innerHTML = '<option value="" disabled selected>Seleccionar municipio</option>';
    elementos.barrioSelect.innerHTML = '<option value="" disabled selected>Primero selecciona municipio</option>';
    if (!provincia || !datosParajeBarrio || datosParajeBarrio.length === 0) return;
    const municipios = [...new Set(datosParajeBarrio.filter(item => obtenerCampo(item, 'Provincia') === provincia).map(item => obtenerCampo(item, 'Municipio')).filter(Boolean))].sort();
    municipios.forEach(m => {
        const opt = document.createElement('option');
        opt.value = m;
        opt.textContent = m;
        elementos.municipioSelect.appendChild(opt);
    });
}

function cargarBarrios(municipio) {
    elementos.barrioSelect.innerHTML = '<option value="" disabled selected>Seleccionar barrio</option>';
    if (!municipio || !datosParajeBarrio || datosParajeBarrio.length === 0) return;
    const barrios = [...new Set(datosParajeBarrio.filter(item => obtenerCampo(item, 'Municipio') === municipio).map(item => obtenerCampo(item, 'Barrio/Paraje')).filter(Boolean))].sort();
    barrios.forEach(b => {
        const opt = document.createElement('option');
        opt.value = b;
        opt.textContent = b;
        elementos.barrioSelect.appendChild(opt);
    });
}

// ============================================
// SELECTS DE FECHAS
// ============================================
function llenarSelectDias(selectId) {
    const select = document.getElementById(selectId);
    if (!select) return;
    select.innerHTML = '<option value="">Día</option>';
    for (let i = 1; i <= 31; i++) {
        const opt = document.createElement('option');
        const valor = String(i).padStart(2, '0');
        opt.value = valor;
        opt.textContent = valor;
        select.appendChild(opt);
    }
}

function llenarSelectMeses(selectId) {
    const select = document.getElementById(selectId);
    if (!select) return;
    select.innerHTML = '<option value="">Mes</option>';
    const meses = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
    meses.forEach((mes, index) => {
        const opt = document.createElement('option');
        opt.value = String(index + 1);
        opt.textContent = mes;
        select.appendChild(opt);
    });
}

function llenarSelectAnios(selectId) {
    const select = document.getElementById(selectId);
    if (!select) return;
    select.innerHTML = '<option value="">Año</option>';
    const anoActual = new Date().getFullYear();
    for (let i = anoActual; i >= 1900; i--) {
        const opt = document.createElement('option');
        opt.value = i;
        opt.textContent = i;
        select.appendChild(opt);
    }
}

function llenarTodosLosSelectsDeFechas() {
    llenarSelectDias('diaNacimiento');
    llenarSelectMeses('mesNacimiento');
    llenarSelectAnios('anoNacimiento');
    llenarSelectDias('nuevoDia');
    llenarSelectMeses('nuevoMes');
    llenarSelectAnios('nuevoAnio');
    llenarSelectDias('retiradoDia');
    llenarSelectMeses('retiradoMes');
    llenarSelectAnios('retiradoAnio');
}

function configurarRadiosExclusivos(nombreGrupo) {
    const radios = document.querySelectorAll(`input[name="${nombreGrupo}"]`);
    radios.forEach(radio => {
        radio.addEventListener('change', function() {
            if (this.checked) {
                radios.forEach(other => {
                    if (other !== this) other.checked = false;
                });
            }
        });
    });
}

// ============================================
// MENSAJES
// ============================================
function mostrarMensaje(mensaje, tipo = 'info') {
    let contenedor = document.getElementById('mensajesSistema');
    if (!contenedor) {
        contenedor = document.createElement('div');
        contenedor.id = 'mensajesSistema';
        contenedor.style.cssText = 'position: fixed; bottom: 20px; left: 50%; transform: translateX(-50%); z-index: 10000; max-width: 90%; text-align: center; pointer-events: none;';
        document.body.appendChild(contenedor);
    }
    const div = document.createElement('div');
    div.style.cssText = 'padding: 12px 24px; border-radius: 8px; font-family: "Segoe UI", sans-serif; font-size: 14px; font-weight: 600; box-shadow: 0 4px 15px rgba(0, 0, 0, 0.2); margin-bottom: 10px; pointer-events: auto; animation: slideUp 0.3s ease; white-space: pre-line; text-align: left; max-width: 500px;';
    const colores = {
        error: { bg: '#f8d7da', border: '#dc3545', text: '#721c24' },
        success: { bg: '#d4edda', border: '#28a745', text: '#155724' },
        warning: { bg: '#fff3cd', border: '#ffc107', text: '#856404' },
        info: { bg: '#d1ecf1', border: '#17a2b8', text: '#0c5460' }
    };
    const estilo = colores[tipo] || colores.info;
    div.style.background = estilo.bg;
    div.style.border = `3px solid ${estilo.border}`;
    div.style.color = estilo.text;
    div.textContent = mensaje;
    contenedor.appendChild(div);
    setTimeout(() => {
        div.style.opacity = '0';
        div.style.transition = 'opacity 0.3s ease';
        setTimeout(() => { if (div.parentNode) div.remove(); }, 300);
    }, 4000);
}

// ============================================
// MANEJO DE FOTO (FIREBASE STORAGE)
// ============================================
function inicializarInputFotoFirebase() {
    const inputFoto = document.getElementById('inputFotoEstudiante');
    const preview = document.getElementById('previewFoto');
    const estado = document.getElementById('estadoFoto');

    if (inputFoto) {
        inputFoto.addEventListener('change', function(e) {
            const file = e.target.files[0];
            if (file) {
                archivoFotoSeleccionado = file;
                const reader = new FileReader();
                reader.onload = function(event) {
                    if (preview) {
                        preview.src = event.target.result;
                        preview.style.display = 'block';
                    }
                    if (estado) estado.textContent = `📷 ${file.name} listo para subir`;
                };
                reader.readAsDataURL(file);
            }
        });
    }
}

function inicializarSistemaFoto() {
    if (sistemaFotoInicializado) return;
    inicializarInputFotoFirebase();

    const fotoInput = document.getElementById('inputFoto');
    const fotoImagen = document.getElementById('fotoImagen');
    const btnEliminarFoto = document.getElementById('btnEliminarFoto');
    
    if (fotoInput && fotoImagen) {
        fotoInput.addEventListener('change', async function(e) {
            if (this.files && this.files[0]) {
                archivoFotoSeleccionado = this.files[0];
                const reader = new FileReader();
                reader.onload = function(ev) {
                    fotoImagen.src = ev.target.result;
                    fotoImagen.style.display = 'block';
                    fotoImagen.classList.add('mostrar');
                    if (document.querySelector('.foto-placeholder')) document.querySelector('.foto-placeholder').style.display = 'none';
                };
                reader.readAsDataURL(this.files[0]);
            }
        });
    }

    if (btnEliminarFoto) {
        btnEliminarFoto.addEventListener('click', function() {
            if (confirm('¿Eliminar la foto seleccionada?')) {
                archivoFotoSeleccionado = null;
                const img = document.getElementById('fotoImagen');
                const previewNuevo = document.getElementById('previewFoto');
                const inputNuevo = document.getElementById('inputFotoEstudiante');
                
                if (img) { img.src = ''; img.style.display = 'none'; }
                if (previewNuevo) { previewNuevo.src = ''; previewNuevo.style.display = 'none'; }
                if (inputNuevo) inputNuevo.value = '';
                if (fotoInput) fotoInput.value = '';
                
                const placeholder = document.querySelector('.foto-placeholder');
                if (placeholder) placeholder.style.display = 'block';
            }
        });
    }
    sistemaFotoInicializado = true;
}

function obtenerMiniaturaFoto(uid, nombre, apellido, fotoUrl) {
    const container = document.createElement('div');
    container.style.cssText = 'display: flex; align-items: center; justify-content: center; width: 50px; height: 50px; margin: 0 auto;';
    
    if (fotoUrl) {
        const img = document.createElement('img');
        img.src = fotoUrl;
        img.style.cssText = 'width: 40px; height: 40px; border-radius: 4px; object-fit: cover; border: 1px solid #d3e0ea;';
        img.alt = `Foto ${nombre} ${apellido}`;
        img.title = `${nombre} ${apellido}`;
        container.appendChild(img);
        return container;
    }

    const div = document.createElement('div');
    div.textContent = '📷';
    div.style.cssText = 'width: 40px; height: 40px; border-radius: 4px; border: 1px dashed #d3e0ea; display: flex; align-items: center; justify-content: center; font-size: 18px; color: #b0c8d8; background: #fafbfc;';
    container.appendChild(div);
    return container;
}

// ============================================
// NAVEGACIÓN FORMULARIO/TABLA
// ============================================
function mostrarTabla() {
    elementos.seccionFormulario.style.display = 'none';
    elementos.seccionTabla.style.display = 'block';
    renderizarTabla();
}

function mostrarFormulario() {
    elementos.seccionTabla.style.display = 'none';
    elementos.seccionFormulario.style.display = 'block';
}

// ============================================
// LIMPIAR FORMULARIO
// ============================================
function limpiarFormulario() {
    edadConfirmada = false;
    edadActualDetectada = null;
    habilitarBotonGuardar();
    cerrarModalEdad();
    elementos.idInput.value = '';
    limpiarValidacionID();
    elementos.nombreInput.value = '';
    elementos.apellidoInput.value = '';
    elementos.nacionalidadSelect.value = NACIONALIDAD_POR_DEFECTO;
    elementos.parentescoSelect.value = '';
    elementos.sexoFemenino.checked = false;
    elementos.sexoMasculino.checked = false;
    elementos.telefonoInput.value = '';
    elementos.direccionEstudianteInput.value = '';
    elementos.tutorTipo.value = '';
    elementos.tutorCedula.value = '';
    elementos.tutorDireccion.value = '';
    elementos.tutorTelefono.value = '';
    if (elementos.tutorEscolaridad) elementos.tutorEscolaridad.value = '';
    if (elementos.tutorOcupacion) elementos.tutorOcupacion.value = '';
    elementos.diaNacimiento.value = '';
    elementos.mesNacimiento.value = '';
    elementos.anoNacimiento.value = '';
    elementos.edadInput.value = '';
    elementos.provinciaSelect.value = '';
    elementos.municipioSelect.innerHTML = '<option value="" disabled selected>Primero selecciona provincia</option>';
    elementos.barrioSelect.innerHTML = '<option value="" disabled selected>Selecciona municipio primero</option>';
    if (elementos.libroInput) elementos.libroInput.value = '';
    if (elementos.folioInput) elementos.folioInput.value = '';
    if (elementos.neaeInput) elementos.neaeInput.value = '';
    document.querySelectorAll('input[data-tipo="enfermedad"], input[data-tipo="medicamento"]').forEach(chk => chk.checked = false);
    if (elementos.enfermedadesOtra) { elementos.enfermedadesOtra.value = ''; elementos.enfermedadesOtra.style.display = 'none'; }
    if (elementos.medicamentosOtra) { elementos.medicamentosOtra.value = ''; elementos.medicamentosOtra.style.display = 'none'; }
    if (elementos.emergenciaNombreInput) elementos.emergenciaNombreInput.value = '';
    if (elementos.emergenciaTelefonoInput) elementos.emergenciaTelefonoInput.value = '';
    if (elementos.nuevoDiaSelect) elementos.nuevoDiaSelect.value = '';
    if (elementos.nuevoMesSelect) elementos.nuevoMesSelect.value = '';
    if (elementos.nuevoAnioSelect) elementos.nuevoAnioSelect.value = '';
    if (elementos.retiradoDiaSelect) elementos.retiradoDiaSelect.value = '';
    if (elementos.retiradoMesSelect) elementos.retiradoMesSelect.value = '';
    if (elementos.retiradoAnioSelect) elementos.retiradoAnioSelect.value = '';
    document.querySelectorAll('input[name="condicion"]').forEach(cb => cb.checked = false);
    document.querySelectorAll('input[name="preprimario"]').forEach(cb => cb.checked = false);
    elementos.idInput.setCustomValidity('');
    elementos.tutorCedula.setCustomValidity('');
    elementos.telefonoInput.setCustomValidity('');
    elementos.tutorTelefono.setCustomValidity('');
    elementos.busquedaInput.value = '';
    busquedaActual = '';
    elementos.idInput.title = '';
    document.querySelectorAll('#tablaBody tr').forEach(tr => tr.classList.remove('seleccionado'));
    
    archivoFotoSeleccionado = null;
    const previewNuevo = document.getElementById('previewFoto');
    const estadoNuevo = document.getElementById('estadoFoto');
    const inputNuevo = document.getElementById('inputFotoEstudiante');
    if (previewNuevo) { previewNuevo.src = ''; previewNuevo.style.display = 'none'; }
    if (estadoNuevo) estadoNuevo.textContent = '';
    if (inputNuevo) inputNuevo.value = '';

    const imgPrincipal = document.getElementById('fotoImagen');
    if (imgPrincipal) {
        imgPrincipal.src = '';
        imgPrincipal.style.display = 'none';
        imgPrincipal.classList.remove('mostrar');
    }
    const placeholder = document.querySelector('.foto-placeholder');
    if (placeholder) placeholder.style.display = 'block';
    const inputOld = document.getElementById('inputFoto');
    if (inputOld) inputOld.value = '';
}

// ============================================
// VERIFICAR ORIGEN (CUMPLEAÑOS)
// ============================================
function verificarOrigen() {
    const urlParams = new URLSearchParams(window.location.search);
    const origen = urlParams.get('origen');
    const accion = urlParams.get('accion');
    const grado = urlParams.get('grado');
    const seccion = urlParams.get('seccion');
    const tanda = urlParams.get('tanda');
    const nombre = urlParams.get('nombre');
    const fecha = urlParams.get('fecha');
    const btnRetornar = document.getElementById('btnRetornarCumple');
    const badgeEstado = document.getElementById('badgeEstado');
    const badgeGrupo = document.getElementById('badgeGrupo');
    const gradoMostrado = document.getElementById('gradoMostrado');
    const seccionMostrado = document.getElementById('seccionMostrado');
    const tandaMostrado = document.getElementById('tandaMostrado');
    if (origen === 'cumpleaños') {
        if (btnRetornar) { btnRetornar.classList.add('visible'); btnRetornar.classList.remove('oculto'); }
        if (badgeEstado) { badgeEstado.textContent = '🎂 Desde Cumpleaños'; badgeEstado.classList.add('badge-cumple'); }
        if (badgeGrupo) badgeGrupo.classList.add('badge-grupo-cumple');
        if (grado && gradoMostrado) gradoMostrado.textContent = decodeURIComponent(grado);
        if (seccion && seccionMostrado) seccionMostrado.textContent = decodeURIComponent(seccion);
        if (tanda && tandaMostrado) tandaMostrado.textContent = decodeURIComponent(tanda);
        if (accion === 'editar' && nombre) {
            const nombreInput = document.getElementById('nombre');
            const apellidoInput = document.getElementById('apellido');
            if (nombreInput) {
                const nombreCompleto = decodeURIComponent(nombre);
                const partes = nombreCompleto.split(' ');
                nombreInput.value = partes[0] || '';
                if (apellidoInput) apellidoInput.value = partes.slice(1).join(' ') || '';
            }
            if (fecha) {
                const fechaParts = decodeURIComponent(fecha).split('-');
                if (fechaParts.length === 3) {
                    const diaSelect = document.getElementById('diaNacimiento');
                    const mesSelect = document.getElementById('mesNacimiento');
                    const anioSelect = document.getElementById('anoNacimiento');
                    if (diaSelect) diaSelect.value = parseInt(fechaParts[2], 10);
                    if (mesSelect) mesSelect.value = parseInt(fechaParts[1], 10);
                    if (anioSelect) anioSelect.value = parseInt(fechaParts[0], 10);
                    calcularEdad();
                }
            }
            mostrarMensaje('✏️ Editando estudiante desde Alertas de Cumpleaños', 'info');
        } else if (accion === 'agregar') {
            mostrarMensaje('📝 Agregando estudiante desde Alertas de Cumpleaños', 'info');
        }
    } else {
        if (btnRetornar) { btnRetornar.classList.remove('visible'); btnRetornar.classList.add('oculto'); btnRetornar.style.display = 'none'; }
        if (badgeEstado) { badgeEstado.textContent = '📋 NUEVO REGISTRO'; badgeEstado.classList.remove('badge-cumple'); }
        if (badgeGrupo) badgeGrupo.classList.remove('badge-grupo-cumple');
    }
    if (btnRetornar) {
        btnRetornar.addEventListener('click', function() {
            const gradoText = gradoMostrado?.textContent || 'No asignado';
            const seccionText = seccionMostrado?.textContent || 'A';
            const tandaText = tandaMostrado?.textContent || 'Matutina';
            window.location.href = `ALERTAS DE CUMPLEANOS.html?grado=${encodeURIComponent(gradoText)}&seccion=${encodeURIComponent(seccionText)}&tanda=${encodeURIComponent(tandaText)}`;
        });
    }
}

// ============================================
// CARGAR SELECTS
// ============================================
function cargarNacionalidades() {
    elementos.nacionalidadSelect.innerHTML = '<option value="" disabled>Seleccionar nacionalidad</option>';
    NACIONALIDADES.forEach(function(nac) {
        const opt = document.createElement('option');
        opt.value = nac;
        opt.textContent = nac;
        elementos.nacionalidadSelect.appendChild(opt);
    });
    elementos.nacionalidadSelect.value = NACIONALIDAD_POR_DEFECTO;
}

function cargarParentescos() {
    elementos.parentescoSelect.innerHTML = '<option value="" disabled selected>Seleccionar parentesco</option>';
    PARENTESCOS.forEach(function(parentesco) {
        const opt = document.createElement('option');
        opt.value = parentesco;
        opt.textContent = parentesco;
        elementos.parentescoSelect.appendChild(opt);
    });
}

function llenarDias() {
    elementos.diaNacimiento.innerHTML = '<option value="">Día</option>';
    for (let i = 1; i <= 31; i++) {
        const opt = document.createElement('option');
        opt.value = String(i).padStart(2, '0');
        opt.textContent = String(i).padStart(2, '0');
        elementos.diaNacimiento.appendChild(opt);
    }
}

function llenarAnos() {
    elementos.anoNacimiento.innerHTML = '<option value="">Año</option>';
    const anoActual = new Date().getFullYear();
    for (let i = anoActual; i >= 1900; i--) {
        const opt = document.createElement('option');
        opt.value = i;
        opt.textContent = i;
        elementos.anoNacimiento.appendChild(opt);
    }
}

// ============================================
// DATOS DE EJEMPLO (FALLBACK)
// ============================================
function cargarDatosEjemplo() {
    datosParajeBarrio = [
        { "Provincia": "AZUA", "Municipio": "AZUA", "Barrio/Paraje": "LOS CARTONES" },
        { "Provincia": "AZUA", "Municipio": "PADRE LAS CASAS", "Barrio/Paraje": "LAS CAÑAS" },
        { "Provincia": "DISTRITO NACIONAL", "Municipio": "SANTO DOMINGO", "Barrio/Paraje": "GAZCUE" },
        { "Provincia": "SANTO DOMINGO", "Municipio": "SANTO DOMINGO NORTE", "Barrio/Paraje": "VILLA MELLA" },
        { "Provincia": "SANTIAGO", "Municipio": "SANTIAGO", "Barrio/Paraje": "LOS PRADOS" },
        { "Provincia": "LA ALTAGRACIA", "Municipio": "HIGUEY", "Barrio/Paraje": "EL TAMARINDO" },
        { "Provincia": "PUERTO PLATA", "Municipio": "PUERTO PLATA", "Barrio/Paraje": "LOS DOMINGUEZ" },
        { "Provincia": "SAN CRISTOBAL", "Municipio": "SAN CRISTOBAL", "Barrio/Paraje": "LAVAPIE" },
        { "Provincia": "SAN PEDRO DE MACORIS", "Municipio": "SAN PEDRO DE MACORIS", "Barrio/Paraje": "PLACER BONITO" },
        { "Provincia": "LA ROMANA", "Municipio": "LA ROMANA", "Barrio/Paraje": "VILLA VERDE" },
        { "Provincia": "DUARTE", "Municipio": "SAN FRANCISCO DE MACORIS", "Barrio/Paraje": "VILLA OLIMPICA" },
        { "Provincia": "MONTE PLATA", "Municipio": "MONTE PLATA", "Barrio/Paraje": "VIETNAM" },
        { "Provincia": "HATO MAYOR", "Municipio": "HATO MAYOR", "Barrio/Paraje": "PUERTO RICO" },
        { "Provincia": "EL SEIBO", "Municipio": "EL SEIBO", "Barrio/Paraje": "LOS CAJULIES" },
        { "Provincia": "PERAVIA", "Municipio": "BANI", "Barrio/Paraje": "30 DE MAYO" }
    ];
    inicializarFormulario();
}

function cargarDatosDesdeVariable() {
    if (typeof window.parajebarrio !== 'undefined' && Array.isArray(window.parajebarrio) && window.parajebarrio.length > 0) {
        datosParajeBarrio = window.parajebarrio;
        inicializarFormulario();
        return true;
    }
    if (typeof parajebarrio !== 'undefined' && Array.isArray(parajebarrio) && parajebarrio.length > 0) {
        datosParajeBarrio = parajebarrio;
        inicializarFormulario();
        return true;
    }
    return false;
}

// ============================================
// INICIALIZACIÓN DEL FORMULARIO
// ============================================
function inicializarFormulario() {
    elementos = {
        seccionFormulario: document.getElementById('seccionFormulario'),
        seccionTabla: document.getElementById('seccionTabla'),
        ordenInput: document.getElementById('orden'),
        idInput: document.getElementById('idEstudiante'),
        nombreInput: document.getElementById('nombre'),
        apellidoInput: document.getElementById('apellido'),
        nacionalidadSelect: document.getElementById('nacionalidad'),
        parentescoSelect: document.getElementById('parentescoEstudiante'),
        idError: document.getElementById('idError'),
        idHint: document.getElementById('idHint'),
        sexoFemenino: document.getElementById('sexoFemenino'),
        sexoMasculino: document.getElementById('sexoMasculino'),
        diaNacimiento: document.getElementById('diaNacimiento'),
        mesNacimiento: document.getElementById('mesNacimiento'),
        anoNacimiento: document.getElementById('anoNacimiento'),
        edadInput: document.getElementById('edad'),
        provinciaSelect: document.getElementById('provincia'),
        municipioSelect: document.getElementById('municipio'),
        barrioSelect: document.getElementById('barrio'),
        telefonoInput: document.getElementById('telefono'),
        direccionEstudianteInput: document.getElementById('direccionEstudiante'),
        tutorTipo: document.getElementById('tutorTipo'),
        tutorCedula: document.getElementById('tutorCedula'),
        tutorDireccion: document.getElementById('tutorDireccion'),
        tutorTelefono: document.getElementById('tutorTelefono'),
        tutorEscolaridad: document.getElementById('tutorEscolaridad'),
        tutorOcupacion: document.getElementById('tutorOcupacion'),
        tablaBody: document.getElementById('tablaBody'),
        totalRegistros: document.getElementById('totalRegistros'),
        busquedaInput: document.getElementById('busquedaEstudiante'),
        btnGuardar: document.getElementById('btnGuardar'),
        btnActualizar: document.getElementById('btnActualizar'),
        btnCancelarEdicion: document.getElementById('btnCancelarEdicion'),
        btnOrdenarAZ: document.getElementById('btnOrdenarAZ'),
        libroInput: document.getElementById('libro'),
        folioInput: document.getElementById('folio'),
        neaeInput: document.getElementById('neae'),
        checklistEnfermedades: document.getElementById('checklistEnfermedades'),
        checklistMedicamentos: document.getElementById('checklistMedicamentos'),
        enfermedadesOtra: document.getElementById('enfermedadesOtra'),
        medicamentosOtra: document.getElementById('medicamentosOtra'),
        checkEnfermedadOtra: document.getElementById('checkEnfermedadOtra'),
        checkMedicamentoOtra: document.getElementById('checkMedicamentoOtra'),
        emergenciaNombreInput: document.getElementById('emergenciaNombre'),
        emergenciaTelefonoInput: document.getElementById('emergenciaTelefono'),
        nuevoDiaSelect: document.getElementById('nuevoDia'),
        nuevoMesSelect: document.getElementById('nuevoMes'),
        nuevoAnioSelect: document.getElementById('nuevoAnio'),
        retiradoDiaSelect: document.getElementById('retiradoDia'),
        retiradoMesSelect: document.getElementById('retiradoMes'),
        retiradoAnioSelect: document.getElementById('retiradoAnio')
    };
    for (const [key, el] of Object.entries(elementos)) {
        if (!el) console.warn(`⚠️ Elemento no encontrado: ${key}`);
    }
    if (!datosParajeBarrio || datosParajeBarrio.length === 0) datosParajeBarrio = [];
    cargarNacionalidades();
    cargarParentescos();
    llenarDias();
    llenarAnos();
    llenarTodosLosSelectsDeFechas();
    elementos.diaNacimiento.addEventListener('change', calcularEdad);
    elementos.mesNacimiento.addEventListener('change', calcularEdad);
    elementos.anoNacimiento.addEventListener('change', calcularEdad);
    
    cargarRegistrosDesdeFirebase();
    
    const totalProvincias = cargarProvincias();
    if (totalProvincias === 0) {
        elementos.provinciaSelect.innerHTML = '<option value="" disabled selected>Provincias no disponibles</option>';
        elementos.municipioSelect.innerHTML = '<option value="" disabled selected>No disponible</option>';
        elementos.barrioSelect.innerHTML = '<option value="" disabled selected>No disponible</option>';
    }
    elementos.provinciaSelect.addEventListener('change', function() { cargarMunicipios(this.value); });
    elementos.municipioSelect.addEventListener('change', function() { cargarBarrios(this.value); });
    const camposMayusculas = [
        elementos.nombreInput, elementos.apellidoInput, elementos.tutorTipo,
        elementos.tutorDireccion, elementos.direccionEstudianteInput,
        elementos.libroInput, elementos.folioInput,
        elementos.emergenciaNombreInput
    ];
    camposMayusculas.forEach(input => { if (input) formatearMayusculas(input); });
    inicializarChecklistsSalud();
    elementos.tutorCedula.addEventListener('input', function() { formatearCedula(this); });
    elementos.telefonoInput.addEventListener('input', function() { formatearTelefono(this); });
    elementos.tutorTelefono.addEventListener('input', function() { formatearTelefono(this); });
    if (elementos.emergenciaTelefonoInput) {
        elementos.emergenciaTelefonoInput.addEventListener('input', function() { formatearTelefono(this); });
    }
    elementos.idInput.addEventListener('input', function() {
        this.value = this.value.replace(/\D/g, '').slice(0, 8);
        if (this.value.trim() === '') limpiarValidacionID();
        else validarIDEnTiempoReal();
    });
    elementos.idInput.addEventListener('blur', function() {
        if (this.value.trim() === '') limpiarValidacionID();
        else validarIDEnTiempoReal();
        this.title = '';
    });
    elementos.idInput.addEventListener('focus', function() { this.title = ''; });
    elementos.idInput.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            this.value = '';
            limpiarValidacionID();
            this.title = '';
            this.blur();
        }
        if (e.key === 'Enter') {
            e.preventDefault();
            if (this.value.trim() === '' || validarIDEnTiempoReal()) elementos.nombreInput.focus();
        }
    });
    elementos.busquedaInput.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') buscarEstudiante(this.value);
    });
    document.getElementById('btnBuscar')?.addEventListener('click', function() {
        buscarEstudiante(elementos.busquedaInput.value);
    });
    document.getElementById('btnLimpiarBusqueda')?.addEventListener('click', function() {
        elementos.busquedaInput.value = '';
        busquedaActual = '';
        limpiarFormulario();
        limpiarValidacionID();
        actualizarContadorOrden();
        document.querySelectorAll('#tablaBody tr').forEach(tr => tr.classList.remove('seleccionado'));
    });
    document.getElementById('btnVerHistorial')?.addEventListener('click', mostrarTabla);
    document.getElementById('btnVolverFormulario')?.addEventListener('click', function() {
        mostrarFormulario();
        cancelarEdicion();
        limpiarValidacionID();
    });
    elementos.btnGuardar.addEventListener('click', guardarRegistro);
    elementos.btnActualizar.addEventListener('click', actualizarRegistro);
    elementos.btnCancelarEdicion.addEventListener('click', cancelarEdicion);
    document.getElementById('btnResetOrden')?.addEventListener('click', function() {
        const registrosFiltrados = obtenerRegistrosFiltrados();
        if (registrosFiltrados.length > 0) {
            mostrarMensaje('❌ No se puede reiniciar el conteo porque existen registros guardados.', 'error');
            return;
        }
        if (confirm('¿Reiniciar el conteo del número de orden a 1?')) {
            contadorOrden = 1;
            elementos.ordenInput.value = contadorOrden;
            mostrarMensaje('Contador reiniciado a 1', 'success');
        }
    });
    elementos.btnOrdenarAZ.addEventListener('click', function() {
        if (this.disabled) return;
        const registrosFiltrados = obtenerRegistrosFiltrados();
        if (registrosFiltrados.length === 0) {
            mostrarMensaje('No hay registros para ordenar.', 'info');
            return;
        }
        if (estaOrdenadoAlfabeticamente()) {
            ordenAZActivo = true;
            guardarEstadoOrden();
            actualizarBotonOrdenarAZ();
            mostrarMensaje('✅ Los registros ya están ordenados alfabéticamente.', 'info');
            return;
        }
        ordenAZActivo = true;
        guardarEstadoOrden();
        renderizarTabla();
        actualizarBotonOrdenarAZ();
        emitirEventoActualizacion();
        mostrarMensaje('🔤 Registros ordenados alfabéticamente.', 'success');
    });
    document.getElementById('btnLimpiarTabla')?.addEventListener('click', limpiarHistorial);
    configurarRadiosExclusivos('condicion');
    configurarRadiosExclusivos('preprimario');
    elementos.btnActualizar.style.display = 'none';
    elementos.btnCancelarEdicion.style.display = 'none';
    actualizarBadges();
    verificarOrigen();
    setTimeout(inicializarSistemaFoto, 300);
    setTimeout(actualizarBotonOrdenarAZ, 100);
    console.log('✅ formulario.js inicializado correctamente (Modo Firebase - ID Personalizado)');
}

// ============================================
// API PÚBLICA
// ============================================
return {
    inicializar: function() {
        if (!cargarDatosDesdeVariable()) {
            let intentos = 0;
            const maxIntentos = 20;
            const intervalo = setInterval(function() {
                intentos++;
                if (cargarDatosDesdeVariable()) {
                    clearInterval(intervalo);
                } else if (intentos >= maxIntentos) {
                    clearInterval(intervalo);
                    console.warn('⚠️ No se pudieron cargar los datos de parajebarrio, usando datos de ejemplo');
                    if (elementos.provinciaSelect) {
                        elementos.provinciaSelect.innerHTML = '<option value="" disabled selected>Error: No se pudieron cargar los datos</option>';
                    }
                    cargarDatosEjemplo();
                }
            }, 500);
        }
    },
    obtenerRegistros: function() { return registros; },
    obtenerRegistrosFiltrados: obtenerRegistrosFiltrados,
    guardarRegistro: guardarRegistro,
    actualizarRegistro: actualizarRegistro,
    eliminarRegistro: eliminarRegistro,
    cancelarEdicion: cancelarEdicion,
    limpiarFormulario: limpiarFormulario,
    renderizarTabla: renderizarTabla,
    inicializarSistemaFoto: inicializarSistemaFoto,
    verificarOrigen: verificarOrigen,
    estaOrdenadoAlfabeticamente: estaOrdenadoAlfabeticamente,
    actualizarBotonOrdenarAZ: actualizarBotonOrdenarAZ,
    eliminarNotasDeEstudiante: eliminarNotasDeEstudiante,
    normalizarNEAE: normalizarNEAE,
    normalizarEscolaridad: normalizarEscolaridad,
    normalizarOcupacion: normalizarOcupacion,
    obtenerValoresChecklist: obtenerValoresChecklist,
    aplicarValoresChecklist: aplicarValoresChecklist
};
})();

// ============================================
// INICIALIZACIÓN AL CARGAR DOM
// ============================================
document.addEventListener('DOMContentLoaded', function() {
    console.log('📄 DOM cargado, inicializando formulario...');
    setTimeout(function() {
        if (typeof FormularioSigerd !== 'undefined') {
            FormularioSigerd.inicializar();
        }
    }, 100);
});

// ============================================
// EVENTO DE ACTUALIZACIÓN GLOBAL
// ============================================
function emitirEventoActualizacion() {
    try {
        const registrosActuales = typeof FormularioSigerd !== 'undefined' ? FormularioSigerd.obtenerRegistros() : [];
        let grupo = { grado: 'Primer Grado', seccion: 'A', tanda: 'Matutina' };
        try {
            const urlParams = new URLSearchParams(window.location.search);
            grupo.grado = urlParams.get('grado') || 'Primer Grado';
            grupo.seccion = urlParams.get('seccion') || 'A';
            grupo.tanda = urlParams.get('tanda') || 'Matutina';
        } catch (e) {}
        const evento = new CustomEvent('formulariosActualizado', {
            detail: { timestamp: Date.now(), registros: registrosActuales, grupo: grupo }
        });
        document.dispatchEvent(evento);
        console.log('📢 Evento "formulariosActualizado" emitido con', registrosActuales.length, 'registros');
    } catch (e) {
        console.warn('⚠️ Error al emitir evento:', e);
    }
}

window.sincronizarPaginasEstudiante = function() {
    emitirEventoActualizacion();
    console.log('🔄 Sincronización forzada de páginas de estudiante');
};

document.getElementById('btnCancelarFormulario')?.addEventListener('click', function() {
    if (confirm('¿Estás seguro de que deseas cancelar y limpiar todo el formulario?')) {
        FormularioSigerd.limpiarFormulario();
        document.querySelector('.form-container').classList.remove('modo-edicion');
        document.getElementById('btnGuardar').style.display = 'inline-flex';
        document.getElementById('btnActualizar').style.display = 'none';
        document.getElementById('btnCancelarEdicion').style.display = 'none';
        document.getElementById('seccionFormulario').style.display = 'block';
        document.getElementById('seccionTabla').style.display = 'none';
        mostrarMensaje('🗑️ Formulario limpiado. Puedes comenzar de nuevo.', 'info');
    }
});

// ============================================
// ✅ FUNCIÓN GLOBAL: GUARDAR ESTUDIANTE EN FIREBASE
// ============================================
window.guardarEstudianteEnFirebase = async function(datosEstudiante, customIdOverride = null) {
    try {
        const db = window.db;
        if (!db) {
            console.warn("⚠️ Firestore no disponible. Verifica la inicialización en el HTML.");
            return { exito: false, error: "Firebase no inicializado" };
        }
        const { doc, setDoc, deleteDoc } = await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js");

        let docId = customIdOverride;
        if (!docId) {
            const clean = (str) => str.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9\s]/g, "").trim().replace(/\s+/g, "-").toUpperCase();
            const nom = clean(datosEstudiante.nombre || "SIN-NOMBRE");
            const ape = clean(datosEstudiante.apellido || "SIN-APELLIDO");
            const hoy = new Date();
            const fecha = `${hoy.getFullYear()}${String(hoy.getMonth() + 1).padStart(2, '0')}${String(hoy.getDate()).padStart(2, '0')}`;
            docId = `${nom}-${ape}-${fecha}`;
        }

        const datosParaGuardar = {
            ...datosEstudiante,
            docId: docId,
            sincronizadoEnFirebase: new Date().toISOString()
        };

        if (datosEstudiante._oldDocId && datosEstudiante._oldDocId !== docId) {
            await deleteDoc(doc(db, "estudiantes", datosEstudiante._oldDocId));
        }

        await setDoc(doc(db, "estudiantes", docId), datosParaGuardar, { merge: true });
        console.log("✅ Estudiante guardado/actualizado en Firebase con ID:", docId);
        return { exito: true, id: docId };
    } catch (error) {
        console.error("❌ Error al guardar en Firebase:", error);
        return { exito: false, error: error };
    }
};

console.log('✅ formulario.js cargado - MODO FIREBASE (ID Personalizado + Tiempo Real)');