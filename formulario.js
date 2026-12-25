// ============================================================
// FORMULARIO.js — JS unificado
// ✅ Guarda estudiantes en Firebase por cédula del docente
// ✅ Muestra nombre del docente (desde colección "codigos")
// ✅ Fotos 2x2 en IndexedDB (local del ordenador)
// ✅ Cada docente ve SOLO sus estudiantes
// ✅ Botón 📷 para subir foto desde la tabla
// ✅ FIX: Miniaturas se muestran correctamente
// ============================================================

// ==================== BLOQUEO Y CUMPLEAÑOS ====================
document.addEventListener('DOMContentLoaded', function() {
  'use strict';
  const btnRetornar = document.getElementById('btnRetornarCumple');
  const badgeEstado = document.getElementById('badgeEstado');
  const badgeGrupo = document.getElementById('badgeGrupo');
  const gradoMostrado = document.getElementById('gradoMostrado');
  const seccionMostrado = document.getElementById('seccionMostrado');
  const tandaMostrado = document.getElementById('tandaMostrado');
  const btnBloquearOrden = document.getElementById('btnBloquearOrden');
  const indicadorBloqueo = document.getElementById('indicadorBloqueoOrden');
  const btnOrdenarAZ = document.getElementById('btnOrdenarAZ');
  const btnResetOrden = document.getElementById('btnResetOrden');
  const urlParams = new URLSearchParams(window.location.search);
  const origen = urlParams.get('origen');
  const grado = urlParams.get('grado');
  const seccion = urlParams.get('seccion');
  const tanda = urlParams.get('tanda');
  const PASSWORD_HASH = '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9';

  let bloqueoOrden = false;

  function hashPassword(password) {
    let hash = 0;
    for (let i = 0; i < password.length; i++) {
      const char = password.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return 'hash_' + Math.abs(hash).toString(16).padStart(8, '0');
  }
  function verificarPassword(password) { return hashPassword(password) === PASSWORD_HASH; }

  function actualizarUI() {
    if (btnBloquearOrden) {
      if (bloqueoOrden) {
        btnBloquearOrden.textContent = '🔓 Desbloquear Orden';
        btnBloquearOrden.className = 'btn-bloquear-orden bloqueado';
        btnBloquearOrden.style.background = '#dc3545';
        btnBloquearOrden.style.color = 'white';
      } else {
        btnBloquearOrden.textContent = '🔒 Bloquear Orden';
        btnBloquearOrden.className = 'btn-bloquear-orden';
        btnBloquearOrden.style.background = '#6c757d';
        btnBloquearOrden.style.color = 'white';
      }
    }
    if (indicadorBloqueo) indicadorBloqueo.style.display = bloqueoOrden ? 'inline-block' : 'none';
    if (btnOrdenarAZ) {
      btnOrdenarAZ.disabled = bloqueoOrden;
      btnOrdenarAZ.style.opacity = bloqueoOrden ? '0.5' : '1';
      btnOrdenarAZ.style.cursor = bloqueoOrden ? 'not-allowed' : 'pointer';
    }
    if (btnResetOrden) {
      btnResetOrden.disabled = bloqueoOrden;
      btnResetOrden.style.opacity = bloqueoOrden ? '0.5' : '1';
      btnResetOrden.style.cursor = bloqueoOrden ? 'not-allowed' : 'pointer';
    }
    if (badgeEstado && bloqueoOrden) {
      badgeEstado.textContent = '🔒 ORDEN BLOQUEADO';
      badgeEstado.style.background = '#dc3545';
      badgeEstado.style.color = 'white';
    } else if (badgeEstado && origen !== 'cumpleaños') {
      badgeEstado.textContent = '📋 NUEVO REGISTRO';
      badgeEstado.style.background = '#e8f0f8';
      badgeEstado.style.color = '#1a3a6b';
    }
  }

  function toggleBloqueo() {
    const mensaje = bloqueoOrden ? '🔓 Ingrese la contraseña para DESBLOQUEAR:' : '🔒 Ingrese la contraseña para BLOQUEAR:';
    const password = prompt(mensaje);
    if (password === null) return;
    if (!verificarPassword(password)) { mostrarToast('❌ Contraseña incorrecta.'); return; }
    bloqueoOrden = !bloqueoOrden;
    mostrarToast(!bloqueoOrden ? '🔒 Orden BLOQUEADO' : '✅ Orden DESBLOQUEADO');
    actualizarUI();
  }

  function mostrarToast(mensaje) {
    const toastAnterior = document.querySelector('.toast-mensaje-formulario');
    if (toastAnterior) toastAnterior.remove();
    const toast = document.createElement('div');
    toast.className = 'toast-mensaje-formulario';
    toast.textContent = mensaje;
    document.body.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 3500);
  }

  actualizarUI();
  if (btnBloquearOrden) btnBloquearOrden.addEventListener('click', toggleBloqueo);

  if (origen === 'cumpleaños') {
    if (btnRetornar) { btnRetornar.classList.add('visible'); btnRetornar.classList.remove('oculto'); }
    if (badgeEstado) { badgeEstado.textContent = '🎂 Desde Cumpleaños'; badgeEstado.classList.add('badge-cumple'); }
    if (badgeGrupo) badgeGrupo.classList.add('badge-grupo-cumple');
    if (grado && gradoMostrado) gradoMostrado.textContent = decodeURIComponent(grado);
    if (seccion && seccionMostrado) seccionMostrado.textContent = decodeURIComponent(seccion);
    if (tanda && tandaMostrado) tandaMostrado.textContent = decodeURIComponent(tanda);
  } else {
    if (btnRetornar) { btnRetornar.classList.remove('visible'); btnRetornar.classList.add('oculto'); btnRetornar.style.display = 'none'; }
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

  window.mostrarToastFormulario = mostrarToast;
});

// ==================== FORMULARIO PRINCIPAL ====================
const FormularioSigerd = (function() {
  'use strict';

  let datosParajeBarrio = null;
  let contadorOrden = 1;
  let registros = [];
  let modoEdicion = false;
  let indiceEdicion = -1;
  let busquedaActual = '';
  let ordenAZActivo = false;
  let fotoBase64Global = null;
  let fotoProcesadaGlobal = false;
  let fotoModificadaGlobal = false;
  let fotoNombreArchivoGlobal = null;
  let sistemaFotoInicializado = false;

  let cedulaDocenteActual = '';
  let nombreDocenteActual = '';
  let gradoDocenteActual = '';
  let seccionDocenteActual = '';
  let tandaDocenteActual = '';
  let firebaseSyncActivo = false;
  let nombreRefrescoRegistrado = false;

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
    'SECUNDARIA INCOMPLETA', 'SECUNDARIA COMPLETA',
    'SUPERIOR INCOMPLETO', 'SUPERIOR COMPLETO', 'DESCONOCIDO'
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

  let edadConfirmada = false;
  let edadActualDetectada = null;
  let elementos = {};

  // ========== SINCRONIZACIÓN FIREBASE + NOMBRE DEL DOCENTE ==========
  function obtenerDatosDocente() {
    cedulaDocenteActual = window.__cedulaDocente || '';
    gradoDocenteActual = window.__gradoActual || '';
    seccionDocenteActual = window.__seccionActual || '';
    tandaDocenteActual = window.__tandaActual || '';

    if (cedulaDocenteActual && window.__datosFirebase && Array.isArray(window.__datosFirebase.codigos)) {
      const cod = window.__datosFirebase.codigos.find(c =>
        String(c.cedula || '').trim() === cedulaDocenteActual
      );
      if (cod && cod.nombre) {
        nombreDocenteActual = String(cod.nombre).trim().toUpperCase();
        console.log('📛 [FORMULARIO] Nombre obtenido de Firebase (codigos):', nombreDocenteActual);
      }
    }

    if (!nombreDocenteActual) {
      try {
        if (typeof AuthSystem !== 'undefined' && AuthSystem.obtenerSesion) {
          const sesion = AuthSystem.obtenerSesion();
          if (sesion) {
            nombreDocenteActual = sesion.nombre || '';
            if (!cedulaDocenteActual) cedulaDocenteActual = sesion.cedula || '';
          }
        }
      } catch (e) {}
    }

    if (!nombreDocenteActual && cedulaDocenteActual && window.__datosFirebase && Array.isArray(window.__datosFirebase.contrasenas)) {
      const con = window.__datosFirebase.contrasenas.find(c =>
        String(c.cedula || '').trim() === cedulaDocenteActual
      );
      if (con && con.nombre) {
        nombreDocenteActual = String(con.nombre).trim().toUpperCase();
        console.log('📛 [FORMULARIO] Nombre obtenido de Firebase (contrasenas):', nombreDocenteActual);
      }
    }

    mostrarNombreDocenteEnEncabezado();

    console.log('📋 [FORMULARIO] Datos del docente:', {
      cedula: cedulaDocenteActual,
      nombre: nombreDocenteActual || '(sin nombre)',
      grado: gradoDocenteActual,
      seccion: seccionDocenteActual,
      tanda: tandaDocenteActual
    });
  }

  function mostrarNombreDocenteEnEncabezado() {
    const elNombre = document.getElementById('nombreDocenteMostrado');
    if (elNombre) {
      elNombre.textContent = nombreDocenteActual || 'Sin docente';
      if (nombreDocenteActual) console.log('📛 [FORMULARIO] Nombre mostrado en encabezado:', nombreDocenteActual);
      return;
    }
    const badgeGrupo = document.getElementById('badgeGrupo');
    if (badgeGrupo && !document.getElementById('badgeDocentePortada')) {
      const span = document.createElement('span');
      span.className = 'badge-grado-item';
      span.id = 'badgeDocentePortada';
      span.style.cssText = 'background:#002D62; color:white;';
      span.innerHTML = '👨‍🏫 <span id="nombreDocenteMostrado">' + (nombreDocenteActual || 'Sin docente') + '</span>';
      badgeGrupo.insertBefore(span, badgeGrupo.firstChild);
    }
  }

  async function cargarEstudiantesDesdeFirebase() {
    if (!cedulaDocenteActual) {
      console.log('⚠️ [FORMULARIO] No hay cédula de docente. No se cargan estudiantes de Firebase.');
      return;
    }
    if (!window.cargarEstudiantesFirebase) {
      console.warn('⚠️ [FORMULARIO] Función cargarEstudiantesFirebase no disponible.');
      return;
    }
    try {
      console.log('🔄 [FORMULARIO] Cargando estudiantes desde Firebase para:', cedulaDocenteActual);
      const resultado = await window.cargarEstudiantesFirebase(cedulaDocenteActual);

      if (resultado && Array.isArray(resultado.lista) && resultado.lista.length > 0) {
        registros = resultado.lista;
        console.log(`✅ [FORMULARIO] ${registros.length} estudiante(s) cargados desde Firebase`);

        const conFoto = registros.filter(r => r.fotoLocal).length;
        console.log(`📸 [FORMULARIO] ${conFoto} estudiante(s) con foto local`);

        if (resultado.grado) gradoDocenteActual = resultado.grado;
        if (resultado.seccion) seccionDocenteActual = resultado.seccion;
        if (resultado.tanda) tandaDocenteActual = resultado.tanda;
        if (resultado.nombreDocente && !nombreDocenteActual) nombreDocenteActual = resultado.nombreDocente;
        firebaseSyncActivo = true;
      } else {
        console.log('📭 [FORMULARIO] No hay estudiantes guardados para este docente.');
        firebaseSyncActivo = true;
      }
      renderizarTabla();
      actualizarContadorOrden();
      mostrarNombreDocenteEnEncabezado();
    } catch (error) {
      console.error('❌ [FORMULARIO] Error cargando estudiantes:', error);
    }
  }

  async function sincronizarConFirebase() {
    if (!firebaseSyncActivo || !cedulaDocenteActual) return;
    if (!window.guardarEstudiantesFirebase) {
      console.warn('⚠️ [FORMULARIO] Función guardarEstudiantesFirebase no disponible.');
      return;
    }
    try {
      await window.guardarEstudiantesFirebase(cedulaDocenteActual, registros, {
        nombreDocente: nombreDocenteActual,
        grado: gradoDocenteActual,
        seccion: seccionDocenteActual,
        tanda: tandaDocenteActual
      });
      console.log('✅ [FORMULARIO] Sincronizado con Firebase:', registros.length, 'estudiante(s)');
    } catch (error) {
      console.error('❌ [FORMULARIO] Error sincronizando con Firebase:', error);
    }
  }

  function inicializarFirebaseSync() {
    obtenerDatosDocente();

    if (!nombreRefrescoRegistrado) {
      nombreRefrescoRegistrado = true;
      window.addEventListener('firebaseDatosListos', function() {
        console.log('🔔 [FORMULARIO] Firebase listo → refrescando datos del docente');
        obtenerDatosDocente();
      });
      window.addEventListener('firebaseDatosActualizados', function(e) {
        if (e.detail && (e.detail.coleccion === 'codigos' || e.detail.coleccion === 'contrasenas')) {
          console.log('🔄 [FORMULARIO] Colección de docentes actualizada → refrescando nombre');
          obtenerDatosDocente();
        }
      });
    }

    var intentosCedula = 0;
    function esperarCedula() {
      intentosCedula++;
      obtenerDatosDocente();
      if (cedulaDocenteActual) {
        firebaseSyncActivo = true;
        cargarEstudiantesDesdeFirebase();
        console.log('🔗 [FORMULARIO] Sincronización Firebase ACTIVA para:', cedulaDocenteActual);
      } else if (intentosCedula < 20) {
        setTimeout(esperarCedula, 300);
      } else {
        console.warn('⚠️ [FORMULARIO] No se detectó cédula del docente. Guardado solo en memoria.');
      }
    }
    esperarCedula();
  }

  // ========== UTILIDADES ==========
  function esc(valor) {
    if (!valor && valor !== 0) return '';
    return String(valor)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function generarUID() {
    return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  }
  function esFechaValida(dia, mes, ano) {
    const d = parseInt(dia, 10), m = parseInt(mes, 10), a = parseInt(ano, 10);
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

  // ========== NORMALIZACIONES ==========
  function normalizarNEAE(valorGuardado) {
    const valor = String(valorGuardado || '').toUpperCase().trim();
    if (valor === '') return '';
    if (NEAE_VALORES_VALIDOS.includes(valor)) return valor;
    if (valor.includes('VISUAL') || valor.includes('CIEGO')) return 'VISUAL';
    if (valor.includes('AUDITIV') || valor.includes('SORDO')) return 'AUDITIVA';
    if (valor.includes('MOTORA') || valor.includes('FISIC')) return 'FISICO-MOTORA';
    if (valor.includes('INTELECTUAL') || valor.includes('COGNITIV')) return 'INTELECTUAL';
    if (valor.includes('APRENDIZAJE') || valor.includes('DISLEXIA') || valor.includes('DISCALCULIA')) return 'APRENDIZAJE';
    if (valor.includes('SOCIOAFECTIVA') || valor.includes('CONDUCTA') || valor.includes('EMOCIONAL')) return 'SOCIOAFECTIVA';
    if (valor.includes('NO ASOCIADA') || valor.includes('NO-ASOCIADA')) return 'NO-ASOCIADA-OTRA';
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
    if (valor.includes('DESCONOCIDO') || valor.includes('NO SE')) return 'DESCONOCIDO';
    return '';
  }
  function normalizarOcupacion(valorGuardado) {
    const valor = String(valorGuardado || '').toUpperCase().trim();
    if (valor === '') return '';
    if (OCUPACION_VALORES_VALIDOS.includes(valor)) return valor;
    if (valor.includes('MEDIC') || valor.includes('DOCTOR')) return valor.endsWith('A') ? 'MÉDICA' : 'MÉDICO';
    if (valor.includes('MAESTR') || valor.includes('PROFESOR') || valor.includes('DOCENTE')) return valor.endsWith('A') ? 'MAESTRA' : 'MAESTRO';
    if (valor.includes('OBRER')) return valor.endsWith('A') ? 'OBRERA' : 'OBRERO';
    if (valor.includes('INGENIER')) return valor.endsWith('A') ? 'INGENIERA' : 'INGENIERO';
    if (valor.includes('ENFERMER')) return valor.endsWith('A') ? 'ENFERMERA' : 'ENFERMERO';
    if (valor.includes('HOTELER')) return valor.endsWith('A') ? 'HOTELERA' : 'HOTELERO';
    if (valor.includes('AMA DE CASA')) return 'AMA DE CASA';
    if (valor.includes('ESTUDIANTE')) return 'ESTUDIANTE';
    if (valor.includes('VASTENDER')) return 'VASTENDER';
    if (valor.includes('ALBAÑIL') || valor.includes('ALBANIL')) return 'ALBAÑIL';
    if (valor.includes('MOTO') || valor.includes('TAXI')) return 'MOTO TAXI';
    return 'OTROS OFICIO';
  }

  // ========== CHECKLISTS SALUD ==========
  function obtenerValoresChecklist(tipo) {
    const checks = document.querySelectorAll(`input[data-tipo="${tipo}"]:checked`);
    const valores = [];
    checks.forEach(chk => { if (chk.value !== 'OTRA') valores.push(chk.value); });
    const otraCheck = document.querySelector(`input[data-tipo="${tipo}"][value="OTRA"]`);
    const otraInput = tipo === 'enfermedad' ? elementos.enfermedadesOtra : elementos.medicamentosOtra;
    if (otraCheck && otraCheck.checked && otraInput) {
      const texto = otraInput.value.trim().toUpperCase();
      valores.push(texto !== '' ? texto : 'OTRA');
    }
    return valores.join(', ');
  }
  function aplicarValoresChecklist(tipo, valorGuardado) {
    document.querySelectorAll(`input[data-tipo="${tipo}"]`).forEach(chk => chk.checked = false);
    const otraInput = tipo === 'enfermedad' ? elementos.enfermedadesOtra : elementos.medicamentosOtra;
    if (otraInput) { otraInput.value = ''; otraInput.style.display = 'none'; }
    if (!valorGuardado || String(valorGuardado).trim() === '') return;
    const valores = String(valorGuardado).toUpperCase().split(',').map(s => s.trim()).filter(Boolean);
    valores.forEach(val => {
      const match = Array.from(document.querySelectorAll(`input[data-tipo="${tipo}"]`)).find(chk => chk.value === val);
      if (match) match.checked = true;
      else {
        const otraCheck = document.querySelector(`input[data-tipo="${tipo}"][value="OTRA"]`);
        if (otraCheck) {
          otraCheck.checked = true;
          if (otraInput) {
            otraInput.value = otraInput.value.trim() !== '' ? otraInput.value.trim() + ', ' + val : val;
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

  // ========== GRUPO ==========
  function obtenerGradoDesdePortada() {
    if (gradoDocenteActual) return gradoDocenteActual;
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const gradoUrl = urlParams.get('grado');
      if (gradoUrl) return decodeURIComponent(gradoUrl);
      return null;
    } catch (e) { return null; }
  }
  function obtenerSeccionDesdePortada() {
    if (seccionDocenteActual) return seccionDocenteActual;
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const seccionUrl = urlParams.get('seccion');
      if (seccionUrl) return decodeURIComponent(seccionUrl);
      return null;
    } catch (e) { return null; }
  }
  function obtenerTandaDesdePortada() {
    if (tandaDocenteActual) return tandaDocenteActual;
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
    return {
      grado: (grado || 'PRIMER GRADO').trim().toUpperCase(),
      seccion: (seccion || 'A').trim().toUpperCase(),
      tanda: (tanda || 'MATUTINA').trim().toUpperCase()
    };
  }
  function obtenerRegistrosFiltrados() {
    const grupo = obtenerGrupoActual();
    return registros.filter(r => {
      const g = (r.grado || '').trim().toUpperCase();
      const s = (r.seccion || '').trim().toUpperCase();
      const t = (r.tanda || '').trim().toUpperCase();
      if (!g) return false;
      return g === grupo.grado && s === grupo.seccion && t === grupo.tanda;
    });
  }
  function convertirGradoANumero(gradoTexto) {
    if (!gradoTexto) return null;
    const n = String(gradoTexto).toUpperCase().trim();
    const mapa = {
      'PRIMER GRADO': 1, 'SEGUNDO GRADO': 2, 'TERCER GRADO': 3,
      'CUARTO GRADO': 4, 'QUINTO GRADO': 5, 'SEXTO GRADO': 6,
      '1ER GRADO': 1, '2DO GRADO': 2, '3ER GRADO': 3,
      '4TO GRADO': 4, '5TO GRADO': 5, '6TO GRADO': 6,
      '1': 1, '2': 2, '3': 3, '4': 4, '5': 5, '6': 6
    };
    return mapa[n] || null;
  }

  function estaOrdenadoAlfabeticamente() {
    const filtrados = obtenerRegistrosFiltrados();
    if (filtrados.length < 2) return true;
    const copia = [...filtrados].sort((a, b) => {
      const na = `${(a.nombre || '').toUpperCase()} ${(a.apellido || '').toUpperCase()}`.trim();
      const nb = `${(b.nombre || '').toUpperCase()} ${(b.apellido || '').toUpperCase()}`.trim();
      return na.localeCompare(nb, 'es');
    });
    for (let i = 0; i < filtrados.length; i++) {
      const a = filtrados[i], b = copia[i];
      const ua = a.uid || `${a.nombre}|${a.apellido}|${a.id}`;
      const ub = b.uid || `${b.nombre}|${b.apellido}|${b.id}`;
      if (ua !== ub) return false;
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
    const bg = document.getElementById('gradoMostrado');
    const bs = document.getElementById('seccionMostrado');
    const bt = document.getElementById('tandaMostrado');
    if (bg) bg.textContent = grupo.grado;
    if (bs) bs.textContent = grupo.seccion;
    if (bt) bt.textContent = grupo.tanda;
  }
  function normalizarNacionalidad(valor) {
    if (!valor) return NACIONALIDAD_POR_DEFECTO;
    const nac = valor.trim().toUpperCase();
    if (NACIONALIDADES.includes(nac)) return nac;
    const exacta = NACIONALIDADES.find(n => n.toUpperCase() === nac);
    if (exacta) return exacta;
    const conSufijo = nac + '/A';
    if (NACIONALIDADES.includes(conSufijo)) return conSufijo;
    if (nac.endsWith('/A')) {
      const sin = nac.slice(0, -2);
      if (NACIONALIDADES.includes(sin)) return sin;
    }
    const nNorm = normalizarTexto(nac);
    const parcial = NACIONALIDADES.find(n => normalizarTexto(n).includes(nNorm) || nNorm.includes(normalizarTexto(n)));
    if (parcial) return parcial;
    return NACIONALIDAD_POR_DEFECTO;
  }
  function aplicarNacionalidad(valorGuardado) {
    const nacGuardada = (valorGuardado || '').trim();
    const opciones = elementos.nacionalidadSelect.options;
    for (let i = 0; i < opciones.length; i++) if (opciones[i].value === nacGuardada) { elementos.nacionalidadSelect.selectedIndex = i; return true; }
    const nNorm = normalizarTexto(nacGuardada);
    for (let i = 0; i < opciones.length; i++) {
      if (normalizarTexto(opciones[i].text) === nNorm || normalizarTexto(opciones[i].value) === nNorm) { elementos.nacionalidadSelect.selectedIndex = i; return true; }
    }
    const norm = normalizarNacionalidad(nacGuardada);
    for (let i = 0; i < opciones.length; i++) if (opciones[i].value === norm) { elementos.nacionalidadSelect.selectedIndex = i; return true; }
    elementos.nacionalidadSelect.selectedIndex = 1;
    return false;
  }
  function obtenerGrupoActualRegistro(registro) {
    return { grado: (registro.grado || '').trim().toUpperCase(), seccion: (registro.seccion || '').trim().toUpperCase(), tanda: (registro.tanda || '').trim().toUpperCase() };
  }

  // ========== VALIDACIONES ==========
  function validarIDEnTiempoReal() {
    const id = elementos.idInput.value.trim();
    const grupo = obtenerGrupoActual();
    if (id === '') { limpiarValidacionID(); return true; }
    if (!/^\d+$/.test(id)) { mostrarErrorID('❌ Solo se permiten dígitos numéricos', 'Solo números'); return false; }
    if (id.length < 6 || id.length > 8) {
      const msg = id.length < 6 ? `❌ Mínimo 6 dígitos (actual: ${id.length})` : `❌ Máximo 8 dígitos (actual: ${id.length})`;
      mostrarErrorID(`❌ El ID debe tener entre 6 y 8 dígitos (actual: ${id.length})`, msg);
      return false;
    }
    const dup = registros.some((r, idx) => {
      if (idx === indiceEdicion) return false;
      const rg = obtenerGrupoActualRegistro(r);
      return r.id === id && rg.grado === grupo.grado && rg.seccion === grupo.seccion && rg.tanda === grupo.tanda;
    });
    if (dup) { mostrarErrorID(`❌ El ID "${id}" ya está registrado en este grupo.`, `❌ ID duplicado: "${id}"`); return false; }
    mostrarExitoID();
    return true;
  }
  function mostrarErrorID(errorMsg, hintMsg) {
    const input = elementos.idInput;
    input.classList.add('error'); input.classList.remove('valido');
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
    input.classList.remove('error'); input.classList.add('valido');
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
    if (id === '') { limpiarValidacionID(); return true; }
    const ok = validarIDEnTiempoReal();
    if (!ok) elementos.idInput.focus();
    return ok;
  }
  function validarTelefono(valor) {
    const l = valor.replace(/\D/g, '');
    if (l.length === 0) return { valido: true };
    if (l.length !== 10) return { valido: false, mensaje: 'El teléfono debe tener 10 dígitos' };
    if (!['809', '829', '849'].includes(l.slice(0, 3))) return { valido: false, mensaje: 'El teléfono debe comenzar con 809, 829 o 849' };
    return { valido: true };
  }
  function validarCedula(valor) {
    const l = valor.replace(/\D/g, '');
    if (l.length === 0) return { valido: true };
    if (l.length !== 11) return { valido: false, mensaje: 'La cédula debe tener 11 dígitos (formato: 000-0000000-0)' };
    return { valido: true };
  }
  function validarFormularioCompleto() {
    if (elementos.idInput.value.trim() !== '') { if (!verificarIDValido()) return false; }
    const nombre = elementos.nombreInput.value.trim();
    if (!nombre) { mostrarMensaje('❌ El campo "Nombre" es obligatorio.', 'error'); elementos.nombreInput.focus(); return false; }
    const apellido = elementos.apellidoInput.value.trim();
    if (!apellido) { mostrarMensaje('❌ El campo "Apellido" es obligatorio.', 'error'); elementos.apellidoInput.focus(); return false; }
    const tE = validarTelefono(elementos.telefonoInput.value);
    if (!tE.valido) { mostrarMensaje(`❌ Teléfono del estudiante: ${tE.mensaje}`, 'error'); elementos.telefonoInput.focus(); return false; }
    const em = elementos.emergenciaTelefonoInput.value.trim();
    if (em !== '') { const t = validarTelefono(em); if (!t.valido) { mostrarMensaje(`❌ Teléfono de emergencia: ${t.mensaje}`, 'error'); elementos.emergenciaTelefonoInput.focus(); return false; } }
    const tt = elementos.tutorTelefono.value.trim();
    if (tt !== '') { const t = validarTelefono(tt); if (!t.valido) { mostrarMensaje(`❌ Teléfono del tutor: ${t.mensaje}`, 'error'); elementos.tutorTelefono.focus(); return false; } }
    const ced = validarCedula(elementos.tutorCedula.value);
    if (!ced.valido) { mostrarMensaje(`❌ ${ced.mensaje}`, 'error'); elementos.tutorCedula.focus(); return false; }
    const d = elementos.diaNacimiento.value, m = elementos.mesNacimiento.value, a = elementos.anoNacimiento.value;
    if (d || m || a) { if (!esFechaValida(d, m, a)) { mostrarMensaje('❌ La fecha de nacimiento está incompleta o no es válida.', 'error'); return false; } }
    return true;
  }

  // ========== ÓRDENES ==========
  function reasignarOrdenes() {
    const f = obtenerRegistrosFiltrados();
    if (f.length === 0) return;
    f.sort((a, b) => {
      const na = `${(a.nombre || '').toUpperCase()} ${(a.apellido || '').toUpperCase()}`.trim();
      const nb = `${(b.nombre || '').toUpperCase()} ${(b.apellido || '').toUpperCase()}`.trim();
      return na.localeCompare(nb, 'es');
    });
    f.forEach((r, i) => { r.orden = (i + 1).toString(); });
  }
  function actualizarContadorOrden() {
    const f = obtenerRegistrosFiltrados();
    if (f.length === 0) contadorOrden = 1;
    else contadorOrden = Math.max(...f.map(r => parseInt(r.orden) || 0)) + 1;
    elementos.ordenInput.value = contadorOrden;
  }
  function guardarEstadoOrden() { ordenAZActivo = false; }
  function cargarEstadoOrden() { ordenAZActivo = false; actualizarBotonOrdenarAZ(); return ordenAZActivo; }

  function cargarRegistros() {
    registros = [];
    contadorOrden = 1;
    elementos.ordenInput.value = 1;
    actualizarContadorOrden();
    cargarEstadoOrden();
    renderizarTabla();
  }

  // ✅ NUEVO: Eliminar registro con foto de IndexedDB
  async function eliminarRegistro(index) {
    if (index < 0 || index >= registros.length) return;
    const reg = registros[index];
    const nombreCompleto = `${reg.nombre || ''} ${reg.apellido || ''}`.trim() || 'Sin nombre';

    if (confirm(`¿Estás seguro de que deseas eliminar el registro #${reg.orden} - ${nombreCompleto}?`)) {
      if (reg.fotoLocal && reg.uid && cedulaDocenteActual && window.FotosLocal) {
        try {
          await window.FotosLocal.eliminarFoto(cedulaDocenteActual, reg.uid);
          console.log('✅ [FORMULARIO] Foto local eliminada:', reg.uid);
        } catch (e) {
          console.warn('⚠️ No se pudo eliminar la foto local:', e);
        }
      }

      registros.splice(index, 1);
      reasignarOrdenes();
      renderizarTabla();
      if (modoEdicion && indiceEdicion === index) cancelarEdicion();
      else if (modoEdicion && indiceEdicion > index) indiceEdicion--;
      actualizarContadorOrden();
      actualizarBotonOrdenarAZ();
      emitirEventoActualizacion();
      sincronizarConFirebase();
      mostrarMensaje(`✅ Registro #${reg.orden} eliminado exitosamente.`, 'success');
    }
  }

  function limpiarHistorial() {
    if (registros.length === 0) { mostrarMensaje('No hay registros para eliminar.', 'info'); return; }
    if (confirm('¿Estás seguro de que deseas eliminar TODOS los registros del historial?')) {
      registros = [];
      contadorOrden = 1;
      elementos.ordenInput.value = 1;
      ordenAZActivo = false;
      guardarEstadoOrden();
      if (elementos.btnOrdenarAZ) {
        elementos.btnOrdenarAZ.classList.remove('activo');
        elementos.btnOrdenarAZ.disabled = false;
        elementos.btnOrdenarAZ.textContent = '🔤 Ordenar A-Z (Nombre)';
        elementos.btnOrdenarAZ.title = '';
      }
      renderizarTabla();
      emitirEventoActualizacion();
      sincronizarConFirebase();
      mostrarMensaje('✅ Historial eliminado completamente.', 'success');
    }
  }

  // ✅ CORREGIDA: Renderizar tabla con miniaturas que cargan asíncronamente
  function renderizarTabla() {
    const f = obtenerRegistrosFiltrados();
    if (f.length === 0) {
      elementos.totalRegistros.textContent = 'Total: 0 registros';
      elementos.tablaBody.innerHTML = `<tr class="fila-vacia"><td colspan="37">No hay registros para este grado, sección y tanda</td></tr>`;
      actualizarContadorOrden();
      actualizarBotonOrdenarAZ();
      return;
    }
    elementos.totalRegistros.textContent = `Total: ${f.length} registros`;
    elementos.tablaBody.innerHTML = '';
    let mostrar = [...f];
    if (ordenAZActivo) mostrar.sort((a, b) => (`${(a.nombre || '').toUpperCase()} ${(a.apellido || '').toUpperCase()}`.trim()).localeCompare(`${(b.nombre || '').toUpperCase()} ${(b.apellido || '').toUpperCase()}`.trim(), 'es'));
    else mostrar.sort((a, b) => (parseInt(a.orden) || 0) - (parseInt(b.orden) || 0));
    mostrar.forEach((reg, pos) => {
      const tr = document.createElement('tr');
      const idxReal = registros.indexOf(reg);
      tr.dataset.idx = idxReal;
      const mini = obtenerMiniaturaFoto(reg.uid, reg.nombre, reg.apellido);
      tr.innerHTML = `
        <td><strong>${pos + 1}</strong></td>
        <td>${esc(reg.id)}</td>
        <td><div class="celda-foto-placeholder" style="display:flex;align-items:center;justify-content:center;width:50px;height:50px;margin:0 auto;"></div></td>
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
        <td>${reg.nuevoInscrito || '-'}</td>
        <td>${reg.retirado || '-'}</td>
        <td>${reg.condicion || '-'}</td>
        <td>${reg.preprimario || '-'}</td>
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
          <button type="button" class="btn-subir-fila" data-idx="${idxReal}" title="Subir foto" style="background:#002D62;color:white;border:none;padding:4px 8px;border-radius:4px;cursor:pointer;font-size:14px;margin-right:4px;">📷</button>
          <button type="button" class="btn-eliminar-fila" data-idx="${idxReal}" title="Eliminar" style="background:#dc3545;color:white;border:none;padding:4px 8px;border-radius:4px;cursor:pointer;font-size:14px;">🗑️</button>
        </td>`;
      // ✅ FIX: insertar el elemento real (no HTML string) para que la carga asíncrona funcione
      const contenedorFoto = tr.querySelector('.celda-foto-placeholder');
      if (contenedorFoto) contenedorFoto.appendChild(mini);

      tr.addEventListener('click', function(e) {
        if (e.target.closest('.btn-eliminar-fila') || e.target.closest('.btn-subir-fila')) return;
        const idx = parseInt(this.dataset.idx);
        if (!isNaN(idx) && idx >= 0 && idx < registros.length) cargarRegistroParaEditar(idx);
      });
      const btnEliminar = tr.querySelector('.btn-eliminar-fila');
      btnEliminar.addEventListener('click', function(e) {
        e.stopPropagation();
        const idx = parseInt(this.dataset.idx);
        if (!isNaN(idx) && idx >= 0 && idx < registros.length) eliminarRegistro(idx);
      });
      // ✅ NUEVO: Listener para botón de subir foto
      const btnSubir = tr.querySelector('.btn-subir-fila');
      if (btnSubir) {
        btnSubir.addEventListener('click', function(e) {
          e.stopPropagation();
          const idx = parseInt(this.dataset.idx);
          if (!isNaN(idx) && idx >= 0 && idx < registros.length) subirFotoDesdeTabla(idx);
        });
      }
      elementos.tablaBody.appendChild(tr);
    });
    actualizarContadorOrden();
    actualizarBotonOrdenarAZ();
  }

  // ✅ NUEVO: Subir foto a un estudiante existente desde la tabla
  async function subirFotoDesdeTabla(index) {
    if (index < 0 || index >= registros.length) return;
    const reg = registros[index];
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = async function(e) {
      const file = e.target.files[0];
      if (!file) return;
      if (!window.FotosLocal || !cedulaDocenteActual) {
        mostrarMensaje('❌ Sistema de fotos no disponible.', 'error');
        return;
      }
      try {
        mostrarMensaje('📤 Procesando foto...', 'info');
        const base64 = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = ev => {
            const img = new Image();
            img.onload = () => {
              const canvas = document.createElement('canvas');
              const ctx = canvas.getContext('2d');
              const t = 130; canvas.width = t; canvas.height = t;
              const lado = Math.min(img.width, img.height);
              const ox = (img.width - lado) / 2, oy = (img.height - lado) / 2;
              ctx.drawImage(img, ox, oy, lado, lado, 0, 0, t, t);
              resolve(canvas.toDataURL('image/jpeg', 0.85));
            };
            img.onerror = reject;
            img.src = ev.target.result;
          };
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
        const ok = await window.FotosLocal.guardarFoto(cedulaDocenteActual, reg.uid, base64, reg.nombre, reg.apellido);
        if (ok) {
          registros[index].fotoLocal = true;
          sincronizarConFirebase();
          renderizarTabla();
          mostrarMensaje('✅ Foto guardada localmente.', 'success');
        } else {
          mostrarMensaje('❌ No se pudo guardar la foto.', 'error');
        }
      } catch (err) {
        console.error('Error subiendo foto:', err);
        mostrarMensaje('❌ Error al procesar la imagen.', 'error');
      }
    };
    input.click();
  }

  // ✅ NUEVO: Cargar registro para editar con foto desde IndexedDB
  function cargarRegistroParaEditar(index) {
    if (index < 0 || index >= registros.length) return;
    const reg = registros[index];
    modoEdicion = true; indiceEdicion = index;
    elementos.ordenInput.value = reg.orden;
    elementos.idInput.value = reg.id || '';
    elementos.nombreInput.value = reg.nombre || '';
    elementos.apellidoInput.value = reg.apellido || '';
    aplicarNacionalidad(reg.nacionalidad);
    elementos.parentescoSelect.value = reg.parentesco || '';
    if (reg.sexo === 'FEMENINO') { elementos.sexoFemenino.checked = true; elementos.sexoMasculino.checked = false; }
    else if (reg.sexo === 'MASCULINO') { elementos.sexoFemenino.checked = false; elementos.sexoMasculino.checked = true; }
    else { elementos.sexoFemenino.checked = false; elementos.sexoMasculino.checked = false; }
    elementos.telefonoInput.value = reg.telefono || '';
    elementos.direccionEstudianteInput.value = reg.direccion || '';
    elementos.tutorTipo.value = reg.tutorTipo || '';
    elementos.tutorCedula.value = reg.tutorCedula || '';
    elementos.tutorDireccion.value = reg.tutorDireccion || '';
    elementos.tutorTelefono.value = reg.tutorTelefono || '';
    if (elementos.tutorEscolaridad) elementos.tutorEscolaridad.value = normalizarEscolaridad(reg.tutorEscolaridad) || '';
    if (elementos.tutorOcupacion) elementos.tutorOcupacion.value = normalizarOcupacion(reg.tutorOcupacion) || '';
    elementos.libroInput.value = reg.libro || '';
    elementos.folioInput.value = reg.folio || '';
    if (elementos.neaeInput) {
      const n = normalizarNEAE(reg.neae);
      elementos.neaeInput.value = n || '';
      if (!Array.from(elementos.neaeInput.options).some(o => o.value === n) && n !== '') elementos.neaeInput.value = '';
    }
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
    document.querySelectorAll('input[name="condicion"]').forEach(cb => cb.checked = (cb.value === reg.condicion));
    document.querySelectorAll('input[name="preprimario"]').forEach(cb => cb.checked = (cb.value === reg.preprimario));
    if (reg.fechaNac) {
      const p = reg.fechaNac.split('/');
      if (p.length === 3) {
        elementos.diaNacimiento.value = p[0];
        elementos.mesNacimiento.value = String(parseInt(p[1], 10));
        elementos.anoNacimiento.value = parseInt(p[2], 10);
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
          setTimeout(() => { if (reg.barrio) elementos.barrioSelect.value = reg.barrio; }, 50);
        }
      }, 50);
    }

    // ✅ NUEVO: Cargar foto desde IndexedDB (local)
    if (reg.fotoLocal && reg.uid && cedulaDocenteActual && window.FotosLocal) {
      window.FotosLocal.obtenerFoto(cedulaDocenteActual, reg.uid).then(fotoData => {
        if (fotoData && fotoData.base64) {
          const fotoImagen = document.getElementById('fotoImagen');
          const fotoPlaceholder = document.querySelector('.foto-placeholder');
          if (fotoImagen) {
            fotoImagen.src = fotoData.base64;
            fotoImagen.style.display = 'block';
            fotoImagen.classList.add('mostrar');
          }
          if (fotoPlaceholder) fotoPlaceholder.style.display = 'none';
          fotoBase64Global = fotoData.base64;
          fotoProcesadaGlobal = true;
          fotoModificadaGlobal = false;
          console.log('📸 [FORMULARIO] Foto cargada desde IndexedDB:', reg.uid);
        }
      }).catch(e => {
        console.warn('⚠️ No se pudo cargar la foto local:', e);
      });
    }

    const container = document.querySelector('.form-container');
    if (container) container.classList.add('modo-edicion');
    elementos.btnGuardar.style.display = 'none';
    elementos.btnActualizar.style.display = 'inline-flex';
    elementos.btnCancelarEdicion.style.display = 'inline-flex';
    mostrarFormulario();
    setTimeout(() => aplicarNacionalidad(reg.nacionalidad), 100);
    setTimeout(() => aplicarNacionalidad(reg.nacionalidad), 400);
    document.querySelectorAll('#tablaBody tr').forEach(tr => { tr.classList.remove('seleccionado'); if (parseInt(tr.dataset.idx) === index) tr.classList.add('seleccionado'); });
    setTimeout(validarIDEnTiempoReal, 100);
  }

  function cancelarEdicion() {
    modoEdicion = false; indiceEdicion = -1;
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

  function construirObjetoRegistro() {
    const grupo = obtenerGrupoActual();
    const sexo = elementos.sexoFemenino.checked ? 'FEMENINO' : elementos.sexoMasculino.checked ? 'MASCULINO' : '';
    const d = elementos.diaNacimiento.value, m = elementos.mesNacimiento.value, a = elementos.anoNacimiento.value;
    const fechaNac = (d && m && a) ? `${d}/${String(parseInt(m, 10)).padStart(2, '0')}/${a}` : '';
    let condicion = ''; document.querySelectorAll('input[name="condicion"]').forEach(cb => { if (cb.checked) condicion = cb.value; });
    let preprimario = ''; document.querySelectorAll('input[name="preprimario"]').forEach(cb => { if (cb.checked) preprimario = cb.value; });
    const nd = elementos.nuevoDiaSelect.value || '', nm = elementos.nuevoMesSelect.value || '', na = elementos.nuevoAnioSelect.value || '';
    const rd = elementos.retiradoDiaSelect.value || '', rm = elementos.retiradoMesSelect.value || '', ra = elementos.retiradoAnioSelect.value || '';
    const nuevoInscrito = (nd && nm && na) ? `${nd}/${nm}/${na}` : '';
    const retirado = (rd && rm && ra) ? `${rd}/${rm}/${ra}` : '';
    return {
      id: elementos.idInput.value.trim(), grado: grupo.grado, seccion: grupo.seccion, tanda: grupo.tanda,
      aceptaEdad: edadConfirmada, edadDetectada: edadActualDetectada ? edadActualDetectada.edad : null,
      nombre: elementos.nombreInput.value.trim().toUpperCase(),
      apellido: elementos.apellidoInput.value.trim().toUpperCase(),
      nacionalidad: elementos.nacionalidadSelect.value, sexo: sexo,
      parentesco: elementos.parentescoSelect.value, fechaNac: fechaNac, edad: elementos.edadInput.value,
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
      nuevoDia: nd, nuevoMes: nm, nuevoAnio: na, nuevoInscrito: nuevoInscrito,
      retiradoDia: rd, retiradoMes: rm, retiradoAnio: ra, retirado: retirado,
      condicion: condicion, preprimario: preprimario,
      neae: (elementos.neaeInput?.value || '').trim().toUpperCase(),
      enfermedades: obtenerValoresChecklist('enfermedad'),
      medicamentos: obtenerValoresChecklist('medicamento'),
      emergenciaNombre: elementos.emergenciaNombreInput.value.trim().toUpperCase(),
      emergenciaTelefono: elementos.emergenciaTelefonoInput.value,
      cedulaDocente: cedulaDocenteActual,
      nombreDocente: nombreDocenteActual
    };
  }

  // ✅ NUEVO: Guardar registro con foto en IndexedDB (local)
  async function guardarRegistro() {
    if (!validarFormularioCompleto()) return;
    if (!edadConfirmada && edadActualDetectada && edadActualDetectada.tipo !== 'ok') {
      mostrarMensaje('❌ Debe aceptar la edad del estudiante antes de guardar.', 'error');
      mostrarModalEdad(edadActualDetectada.edad, edadActualDetectada.config, edadActualDetectada.tipo, edadActualDetectada.diferencia);
      return;
    }

    const datos = construirObjetoRegistro();
    const uid = generarUID();
    const registro = { ...datos, uid: uid, orden: '0', fecha: obtenerFecha() };

    if (window.fotoSistema && window.fotoSistema.getBase64 && window.fotoSistema.getProcesada()) {
      const base64 = window.fotoSistema.getBase64();
      if (base64 && cedulaDocenteActual && window.FotosLocal) {
        mostrarMensaje('💾 Guardando foto localmente...', 'info');
        const ok = await window.FotosLocal.guardarFoto(
          cedulaDocenteActual,
          uid,
          base64,
          registro.nombre,
          registro.apellido
        );
        if (ok) {
          console.log('✅ [FORMULARIO] Foto guardada localmente (IndexedDB)');
          registro.fotoLocal = true;
        } else {
          console.warn('⚠️ No se pudo guardar la foto localmente');
          registro.fotoLocal = false;
        }
      } else {
        registro.fotoLocal = false;
      }
    } else {
      registro.fotoLocal = false;
    }

    registro.fotoUrl = null;
    registro.foto = false;

    registros.push(registro);
    reasignarOrdenes();
    renderizarTabla();
    emitirEventoActualizacion();
    sincronizarConFirebase();

    const rg = registros.find(r => r.uid === uid);
    const ordenFinal = rg ? rg.orden : '?';
    mostrarMensaje(
      `✅ Registro guardado exitosamente.\n\nNúmero de orden: ${ordenFinal}\nID: ${registro.id || '(sin ID)'}\nNombre: ${registro.nombre} ${registro.apellido}\nDocente: ${registro.nombreDocente || '(sin nombre)'} (${registro.cedulaDocente || '(sin cédula)'})`,
      'success'
    );
    limpiarFormulario();
    limpiarValidacionID();
    actualizarBotonOrdenarAZ();
  }

  // ✅ NUEVO: Actualizar registro con foto en IndexedDB
  async function actualizarRegistro() {
    if (indiceEdicion < 0 || indiceEdicion >= registros.length) { mostrarMensaje('❌ Error: No se encontró el registro a actualizar.', 'error'); return; }
    if (!validarFormularioCompleto()) return;
    if (!edadConfirmada && edadActualDetectada && edadActualDetectada.tipo !== 'ok') {
      mostrarMensaje('❌ Debe aceptar la edad del estudiante antes de actualizar.', 'error');
      mostrarModalEdad(edadActualDetectada.edad, edadActualDetectada.config, edadActualDetectada.tipo, edadActualDetectada.diferencia);
      return;
    }

    const original = registros[indiceEdicion];
    const datos = construirObjetoRegistro();
    const uid = original.uid || generarUID();

    if (window.fotoSistema && window.fotoSistema.getBase64 && window.fotoSistema.getProcesada() && window.fotoSistema.getModificada()) {
      const base64 = window.fotoSistema.getBase64();
      if (base64 && cedulaDocenteActual && window.FotosLocal) {
        await window.FotosLocal.guardarFoto(
          cedulaDocenteActual,
          uid,
          base64,
          datos.nombre,
          datos.apellido
        );
        console.log('✅ [FORMULARIO] Foto actualizada en IndexedDB:', uid);
      }
    }

    const actualizado = { ...datos, uid: uid, orden: original.orden, fecha: original.fecha || obtenerFecha(), fotoLocal: original.fotoLocal || false };
    registros[indiceEdicion] = actualizado;
    reasignarOrdenes();
    renderizarTabla();
    emitirEventoActualizacion();
    sincronizarConFirebase();
    mostrarMensaje(`✅ Registro #${actualizado.orden} actualizado y reordenado exitosamente.`, 'success');
    cancelarEdicion();
    actualizarBotonOrdenarAZ();
  }

  function buscarEstudiante(termino) {
    if (!termino || termino.trim() === '') { limpiarFormulario(); limpiarValidacionID(); actualizarContadorOrden(); return; }
    const busq = normalizarTexto(termino);
    const f = obtenerRegistrosFiltrados();
    const enc = f.filter(r => normalizarTexto(r.id || '').includes(busq) || normalizarTexto(r.nombre || '').includes(busq) || normalizarTexto(r.apellido || '').includes(busq));
    if (enc.length === 0) { mostrarMensaje(`No se encontró ningún estudiante con: "${termino}"`, 'info'); return; }
    if (enc.length === 1) cargarRegistroParaEditar(registros.indexOf(enc[0]));
    else {
      mostrarTabla();
      document.querySelectorAll('#tablaBody tr').forEach(tr => {
        tr.classList.remove('seleccionado');
        const idx = parseInt(tr.dataset.idx);
        if (!isNaN(idx) && idx >= 0 && idx < registros.length) {
          const reg = registros[idx];
          if (normalizarTexto(reg.id || '').includes(busq) || normalizarTexto(reg.nombre || '').includes(busq) || normalizarTexto(reg.apellido || '').includes(busq)) tr.classList.add('seleccionado');
        }
      });
      mostrarMensaje(`Se encontraron ${enc.length} coincidencias. Selecciona una en la tabla.`, 'info');
    }
  }

  function formatearCedula(input) {
    let v = input.value.replace(/\D/g, ''); if (v.length > 11) v = v.slice(0, 11);
    let f = ''; if (v.length > 0) { f = v.slice(0, 3); if (v.length > 3) f += '-' + v.slice(3, 10); if (v.length > 10) f += '-' + v.slice(10, 11); }
    input.value = f;
    const val = validarCedula(v);
    if (!val.valido && v.length > 0) input.setCustomValidity(val.mensaje); else input.setCustomValidity('');
  }
  function formatearTelefono(input) {
    let v = input.value.replace(/\D/g, ''); if (v.length > 10) v = v.slice(0, 10);
    let f = ''; if (v.length > 0) { f = v.slice(0, 3); if (v.length > 3) f += '-' + v.slice(3, 6); if (v.length > 6) f += '-' + v.slice(6, 10); }
    input.value = f;
    const val = validarTelefono(v);
    if (!val.valido && v.length > 0) input.setCustomValidity(val.mensaje); else input.setCustomValidity('');
  }
  function formatearMayusculas(input) {
    if (!input) return;
    input.addEventListener('input', function() { const s = this.selectionStart, e = this.selectionEnd; this.value = this.value.toUpperCase(); this.setSelectionRange(s, e); });
    input.addEventListener('blur', function() { this.value = this.value.toUpperCase(); });
  }

  function calcularEdad() {
    const dia = elementos.diaNacimiento.value, mes = elementos.mesNacimiento.value, ano = elementos.anoNacimiento.value;
    if (!dia || !mes || !ano) { elementos.edadInput.value = ''; edadConfirmada = false; edadActualDetectada = null; return; }
    if (!esFechaValida(dia, mes, ano)) { elementos.edadInput.value = 'Fecha inválida'; edadConfirmada = false; edadActualDetectada = null; return; }
    const fN = new Date(parseInt(ano, 10), parseInt(mes, 10) - 1, parseInt(dia, 10));
    const hoy = new Date();
    let edad = hoy.getFullYear() - fN.getFullYear();
    const m = hoy.getMonth(), d = hoy.getDate();
    if (m < fN.getMonth() || (m === fN.getMonth() && d < fN.getDate())) edad--;
    elementos.edadInput.value = edad + ' años';
    validarEdadContraGrado(edad);
  }
  function validarEdadContraGrado(edad) {
    const grupo = obtenerGrupoActual();
    const gN = convertirGradoANumero(grupo.grado);
    if (!gN || !EDADES_POR_GRADO[gN]) { edadConfirmada = true; return; }
    const config = EDADES_POR_GRADO[gN];
    const enRango = edad >= config.min && edad <= config.max;
    if (enRango) { edadConfirmada = true; edadActualDetectada = { edad, config, tipo: 'ok' }; actualizarEstadoEdadVerde(edad, config); habilitarBotonGuardar(); return; }
    const tipo = edad < config.min ? 'bajo' : 'sobre';
    const dif = Math.abs(edad - config.oficial);
    edadActualDetectada = { edad, config, tipo, diferencia: dif };
    edadConfirmada = false;
    bloquearBotonGuardar();
    mostrarModalEdad(edad, config, tipo, dif);
  }
  function mostrarModalEdad(edad, config, tipo, diferencia) {
    const modal = document.getElementById('modalEdadOverlay'); if (!modal) return;
    const nombreEl = document.getElementById('modalEdadNombre');
    const gradoEl = document.getElementById('modalEdadGrado');
    const edadEl = document.getElementById('modalEdadEdad');
    const esperadaEl = document.getElementById('modalEdadEsperada');
    const rangoEl = document.getElementById('modalEdadRango');
    const difEl = document.getElementById('modalEdadDiferencia');
    const tipoEl = document.getElementById('modalEdadTipo');
    const iconoEl = document.getElementById('modalEdadIcono');
    const tituloEl = document.getElementById('modalEdadTitulo');
    const checkbox = document.getElementById('modalEdadCheckbox');
    const btnA = document.getElementById('modalEdadAceptar');
    const btnC = document.getElementById('modalEdadCancelar');
    const nombreEst = elementos.nombreInput.value.trim() || '(sin nombre)';
    if (nombreEl) nombreEl.textContent = nombreEst;
    if (gradoEl) gradoEl.textContent = config.nombre;
    if (edadEl) edadEl.textContent = edad + ' años';
    if (esperadaEl) esperadaEl.textContent = config.oficial + ' años';
    if (rangoEl) rangoEl.textContent = `${config.min} - ${config.max} años`;
    if (difEl) difEl.textContent = `${tipo === 'sobre' ? '+' : '-'}${diferencia} año(s)`;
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
    if (btnA) { btnA.disabled = true; btnA.style.opacity = '0.5'; btnA.style.cursor = 'not-allowed'; }
    if (checkbox) checkbox.onchange = function() { if (btnA) { btnA.disabled = !this.checked; btnA.style.opacity = this.checked ? '1' : '0.5'; btnA.style.cursor = this.checked ? 'pointer' : 'not-allowed'; } };
    if (btnA) btnA.onclick = function() { if (!checkbox || !checkbox.checked) return; edadConfirmada = true; habilitarBotonGuardar(); cerrarModalEdad(); mostrarMensaje('✅ Edad aceptada. Puede guardar el registro.', 'success'); };
    if (btnC) btnC.onclick = function() { edadConfirmada = false; cerrarModalEdad(); mostrarMensaje('❌ Debe aceptar la edad para continuar con el registro.', 'error'); };
    modal.classList.add('active');
  }
  function cerrarModalEdad() { const m = document.getElementById('modalEdadOverlay'); if (m) m.classList.remove('active'); }
  function bloquearBotonGuardar() { if (elementos.btnGuardar) { elementos.btnGuardar.disabled = true; elementos.btnGuardar.style.opacity = '0.5'; elementos.btnGuardar.style.cursor = 'not-allowed'; } }
  function habilitarBotonGuardar() { if (elementos.btnGuardar) { elementos.btnGuardar.disabled = false; elementos.btnGuardar.style.opacity = '1'; elementos.btnGuardar.style.cursor = 'pointer'; } }
  function actualizarEstadoEdadVerde(edad, config) {
    const hint = document.getElementById('edadHint'); if (!hint) return;
    hint.textContent = `✅ Edad correcta para ${config.nombre} (${config.min}-${config.max} años)`;
    hint.style.color = '#28a745'; hint.style.fontWeight = '600';
    setTimeout(() => { if (hint) { hint.textContent = 'Selecciona día, mes y año (opcional)'; hint.style.color = ''; hint.style.fontWeight = ''; } }, 3000);
  }

  // ========== PROVINCIAS / MUNICIPIOS / BARRIOS ==========
  function cargarProvincias() {
    if (!datosParajeBarrio || datosParajeBarrio.length === 0) {
      elementos.provinciaSelect.innerHTML = '<option value="" disabled selected>No hay datos disponibles</option>';
      return 0;
    }
    const provincias = [...new Set(datosParajeBarrio.map(item => obtenerCampo(item, 'Provincia')).filter(Boolean))].sort();
    elementos.provinciaSelect.innerHTML = '<option value="" disabled selected>Seleccionar provincia</option>';
    provincias.forEach(p => { const opt = document.createElement('option'); opt.value = p; opt.textContent = p; elementos.provinciaSelect.appendChild(opt); });
    return provincias.length;
  }
  function cargarMunicipios(provincia) {
    elementos.municipioSelect.innerHTML = '<option value="" disabled selected>Seleccionar municipio</option>';
    elementos.barrioSelect.innerHTML = '<option value="" disabled selected>Primero selecciona municipio</option>';
    if (!provincia || !datosParajeBarrio || datosParajeBarrio.length === 0) return;
    const muns = [...new Set(datosParajeBarrio.filter(i => obtenerCampo(i, 'Provincia') === provincia).map(i => obtenerCampo(i, 'Municipio')).filter(Boolean))].sort();
    muns.forEach(m => { const opt = document.createElement('option'); opt.value = m; opt.textContent = m; elementos.municipioSelect.appendChild(opt); });
  }
  function cargarBarrios(municipio) {
    elementos.barrioSelect.innerHTML = '<option value="" disabled selected>Seleccionar barrio</option>';
    if (!municipio || !datosParajeBarrio || datosParajeBarrio.length === 0) return;
    const barrios = [...new Set(datosParajeBarrio.filter(i => obtenerCampo(i, 'Municipio') === municipio).map(i => obtenerCampo(i, 'Barrio/Paraje')).filter(Boolean))].sort();
    barrios.forEach(b => { const opt = document.createElement('option'); opt.value = b; opt.textContent = b; elementos.barrioSelect.appendChild(opt); });
  }

  // ========== SELECTS DE FECHA ==========
  function llenarSelectDias(id) {
    const s = document.getElementById(id); if (!s) return;
    s.innerHTML = '<option value="">Día</option>';
    for (let i = 1; i <= 31; i++) { const o = document.createElement('option'); const v = String(i).padStart(2, '0'); o.value = v; o.textContent = v; s.appendChild(o); }
  }
  function llenarSelectMeses(id) {
    const s = document.getElementById(id); if (!s) return;
    s.innerHTML = '<option value="">Mes</option>';
    const meses = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
    meses.forEach((m, i) => { const o = document.createElement('option'); o.value = String(i + 1); o.textContent = m; s.appendChild(o); });
  }
  function llenarSelectAnios(id) {
    const s = document.getElementById(id); if (!s) return;
    s.innerHTML = '<option value="">Año</option>';
    const a = new Date().getFullYear();
    for (let i = a; i >= 1900; i--) { const o = document.createElement('option'); o.value = i; o.textContent = i; s.appendChild(o); }
  }
  function llenarTodosLosSelectsDeFechas() {
    llenarSelectDias('diaNacimiento'); llenarSelectMeses('mesNacimiento'); llenarSelectAnios('anoNacimiento');
    llenarSelectDias('nuevoDia'); llenarSelectMeses('nuevoMes'); llenarSelectAnios('nuevoAnio');
    llenarSelectDias('retiradoDia'); llenarSelectMeses('retiradoMes'); llenarSelectAnios('retiradoAnio');
  }
  function configurarRadiosExclusivos(nombreGrupo) {
    const radios = document.querySelectorAll(`input[name="${nombreGrupo}"]`);
    radios.forEach(r => r.addEventListener('change', function() { if (this.checked) radios.forEach(o => { if (o !== this) o.checked = false; }); }));
  }

  function mostrarMensaje(mensaje, tipo = 'info') {
    let cont = document.getElementById('mensajesSistema');
    if (!cont) {
      cont = document.createElement('div'); cont.id = 'mensajesSistema';
      cont.style.cssText = 'position:fixed;bottom:20px;left:50%;transform:translateX(-50%);z-index:10000;max-width:90%;text-align:center;pointer-events:none;';
      document.body.appendChild(cont);
    }
    const div = document.createElement('div');
    div.style.cssText = 'padding:12px 24px;border-radius:8px;font-family:"Segoe UI",sans-serif;font-size:14px;font-weight:600;box-shadow:0 4px 15px rgba(0,0,0,0.2);margin-bottom:10px;pointer-events:auto;animation:slideUp 0.3s ease;white-space:pre-line;text-align:left;max-width:500px;';
    const colores = { error: {bg:'#f8d7da',border:'#dc3545',text:'#721c24'}, success: {bg:'#d4edda',border:'#28a745',text:'#155724'}, warning: {bg:'#fff3cd',border:'#ffc107',text:'#856404'}, info: {bg:'#d1ecf1',border:'#17a2b8',text:'#0c5460'} };
    const e = colores[tipo] || colores.info;
    div.style.background = e.bg; div.style.border = `3px solid ${e.border}`; div.style.color = e.text;
    div.textContent = mensaje;
    cont.appendChild(div);
    setTimeout(() => { div.style.opacity = '0'; div.style.transition = 'opacity 0.3s ease'; setTimeout(() => { if (div.parentNode) div.remove(); }, 300); }, 4000);
  }

  // ========== SISTEMA FOTO (en memoria) ==========
  const fotosEnMemoria = {};
  function inicializarSistemaFoto() {
    if (sistemaFotoInicializado) return;
    const fotoInput = document.getElementById('inputFoto');
    const fotoImagen = document.getElementById('fotoImagen');
    const fotoPreview = document.getElementById('fotoPreview');
    const btnEliminarFoto = document.getElementById('btnEliminarFoto');
    if (!fotoInput || !fotoImagen || !fotoPreview) { setTimeout(inicializarSistemaFoto, 500); return; }

    function redimensionarImagen2x2(file) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = function(e) {
          const img = new Image();
          img.onload = function() {
            try {
              const canvas = document.createElement('canvas'); const ctx = canvas.getContext('2d');
              const t = 130; canvas.width = t; canvas.height = t;
              const lado = Math.min(img.width, img.height);
              const ox = (img.width - lado) / 2, oy = (img.height - lado) / 2;
              ctx.clearRect(0, 0, t, t);
              ctx.drawImage(img, ox, oy, lado, lado, 0, 0, t, t);
              resolve(canvas.toDataURL('image/jpeg', 0.92));
            } catch (err) { reject(err); }
          };
          img.onerror = function() { reject(new Error('Error al cargar la imagen')); };
          img.src = e.target.result;
        };
        reader.onerror = function() { reject(new Error('Error al leer el archivo')); };
        reader.readAsDataURL(file);
      });
    }
    async function procesarFoto(file) {
      const tipos = ['image/jpeg', 'image/png', 'image/jpg', 'image/webp'];
      if (!tipos.includes(file.type)) { mostrarMensaje('❌ Solo se permiten JPG, JPEG, PNG o WEBP.', 'error'); return false; }
      if (file.size > 5 * 1024 * 1024) { mostrarMensaje('❌ La imagen no debe superar los 5MB.', 'error'); return false; }
      try {
        const img = await redimensionarImagen2x2(file);
        fotoBase64Global = img; fotoProcesadaGlobal = true; fotoModificadaGlobal = true; fotoNombreArchivoGlobal = file.name;
        const imgEl = document.getElementById('fotoImagen');
        const ph = document.querySelector('.foto-placeholder');
        if (imgEl) { imgEl.src = img; imgEl.style.display = 'block'; imgEl.classList.add('mostrar'); }
        if (ph) ph.style.display = 'none';
        mostrarMensaje('✅ Foto 2x2 lista', 'success');
        return true;
      } catch (e) { mostrarMensaje('❌ Error al procesar la imagen.', 'error'); return false; }
    }
    function eliminarFoto() {
      fotoBase64Global = null; fotoProcesadaGlobal = false; fotoModificadaGlobal = false; fotoNombreArchivoGlobal = null;
      const imgEl = document.getElementById('fotoImagen');
      const ph = document.querySelector('.foto-placeholder');
      if (imgEl) { imgEl.src = ''; imgEl.style.display = 'none'; imgEl.classList.remove('mostrar'); }
      if (ph) ph.style.display = 'block';
      const inp = document.getElementById('inputFoto'); if (inp) inp.value = '';
    }
    function guardarFotoEnMemoria(uid, orden, nombre, apellido, base64Data) {
      fotosEnMemoria[uid] = { uid, orden, nombre: (nombre || '').toUpperCase(), apellido: (apellido || '').toUpperCase(), base64: base64Data, fecha: new Date().toISOString() };
      return true;
    }
    function leerFotoDeMemoria(uid) {
      const d = fotosEnMemoria[uid];
      if (d && d.base64) return d.base64;
      return null;
    }
    function cargarFotoDeMemoria(uid) {
      const b64 = leerFotoDeMemoria(uid);
      if (b64) {
        const imgEl = document.getElementById('fotoImagen'); const ph = document.querySelector('.foto-placeholder');
        if (imgEl) { imgEl.src = b64; imgEl.style.display = 'block'; imgEl.classList.add('mostrar'); fotoBase64Global = b64; fotoProcesadaGlobal = true; fotoModificadaGlobal = false; }
        if (ph) ph.style.display = 'none';
        return true;
      }
      return false;
    }
    function eliminarFotoDeMemoria(uid) { delete fotosEnMemoria[uid]; return true; }
    function crearMiniaturaFoto(uid, nombre, apellido) {
      const c = document.createElement('div');
      c.style.cssText = 'display:flex;align-items:center;justify-content:center;width:50px;height:50px;margin:0 auto;';
      const b64 = uid ? leerFotoDeMemoria(uid) : null;
      if (b64) { const i = document.createElement('img'); i.src = b64; i.style.cssText = 'width:40px;height:40px;border-radius:4px;object-fit:cover;border:1px solid #d3e0ea;'; i.alt = `Foto ${nombre} ${apellido}`; c.appendChild(i); return c; }
      const d = document.createElement('div'); d.textContent = '📷'; d.style.cssText = 'width:40px;height:40px;border-radius:4px;border:1px dashed #d3e0ea;display:flex;align-items:center;justify-content:center;font-size:18px;color:#b0c8d8;background:#fafbfc;'; c.appendChild(d); return c;
    }
    fotoInput.addEventListener('change', async function(e) { if (this.files && this.files[0]) await procesarFoto(this.files[0]); });
    if (btnEliminarFoto) btnEliminarFoto.addEventListener('click', function() { if (confirm('¿Eliminar la foto?')) eliminarFoto(); });
    if (fotoPreview) {
      fotoPreview.addEventListener('dragover', function(e) { e.preventDefault(); this.style.borderColor = '#28a745'; this.style.boxShadow = '0 0 0 4px rgba(40, 167, 69, 0.2)'; });
      fotoPreview.addEventListener('dragleave', function(e) { e.preventDefault(); this.style.borderColor = '#1a4e69'; this.style.boxShadow = 'none'; });
      fotoPreview.addEventListener('drop', async function(e) { e.preventDefault(); this.style.borderColor = '#1a4e69'; this.style.boxShadow = 'none'; const files = e.dataTransfer.files; if (files && files[0]) { fotoInput.files = files; await procesarFoto(files[0]); } });
    }
    window.fotoSistema = {
      getBase64: () => fotoBase64Global, getProcesada: () => fotoProcesadaGlobal, getModificada: () => fotoModificadaGlobal, getNombre: () => fotoNombreArchivoGlobal,
      procesarFoto, eliminarFoto, guardarEnMemoria: guardarFotoEnMemoria, leerBase64: leerFotoDeMemoria, cargarDesdeMemoria: cargarFotoDeMemoria, eliminarDeMemoria: eliminarFotoDeMemoria, crearMiniatura: crearMiniaturaFoto, mostrarMensaje
    };
    sistemaFotoInicializado = true;
  }
  function cargarFotoAlEditar(uid) { try { if (uid && window.fotoSistema && window.fotoSistema.cargarDesdeMemoria) return window.fotoSistema.cargarDesdeMemoria(uid); } catch (e) {} return false; }
  function eliminarFotoAlEliminar(uid) { try { if (uid && window.fotoSistema && window.fotoSistema.eliminarDeMemoria) return window.fotoSistema.eliminarDeMemoria(uid); } catch (e) {} return false; }

  // ✅ CORREGIDA: Obtener miniatura desde IndexedDB (limpia el "⏳" al cargar)
  function obtenerMiniaturaFoto(uid, nombre, apellido) {
    const c = document.createElement('div');
    c.style.cssText = 'display:flex;align-items:center;justify-content:center;width:50px;height:50px;margin:0 auto;';

    const reg = registros.find(r => r.uid === uid);
    const tieneFotoLocal = reg && reg.fotoLocal;

    if (tieneFotoLocal && uid && cedulaDocenteActual && window.FotosLocal) {
      // Mostrar placeholder mientras carga
      const d = document.createElement('div');
      d.textContent = '⏳';
      d.style.cssText = 'width:40px;height:40px;border-radius:4px;border:1px dashed #d3e0ea;display:flex;align-items:center;justify-content:center;font-size:18px;color:#b0c8d8;background:#fafbfc;';
      c.appendChild(d);

      // Cargar foto de IndexedDB
      window.FotosLocal.obtenerFoto(cedulaDocenteActual, uid).then(fotoData => {
        if (fotoData && fotoData.base64) {
          c.innerHTML = ''; // ✅ Limpiar el "⏳"
          const i = document.createElement('img');
          i.src = fotoData.base64;
          i.style.cssText = 'width:40px;height:40px;border-radius:4px;object-fit:cover;border:1px solid #d3e0ea;';
          i.alt = `Foto ${nombre} ${apellido}`;
          i.onerror = function() {
            this.style.display = 'none';
            const placeholder = document.createElement('div');
            placeholder.textContent = '📷';
            placeholder.style.cssText = 'width:40px;height:40px;border-radius:4px;border:1px dashed #d3e0ea;display:flex;align-items:center;justify-content:center;font-size:18px;color:#b0c8d8;background:#fafbfc;';
            c.appendChild(placeholder);
          };
          c.appendChild(i);
        }
      }).catch(() => {
        c.innerHTML = '';
        const placeholder = document.createElement('div');
        placeholder.textContent = '📷';
        placeholder.style.cssText = 'width:40px;height:40px;border-radius:4px;border:1px dashed #d3e0ea;display:flex;align-items:center;justify-content:center;font-size:18px;color:#b0c8d8;background:#fafbfc;';
        c.appendChild(placeholder);
      });

      return c;
    }

    const d = document.createElement('div');
    d.textContent = '📷';
    d.style.cssText = 'width:40px;height:40px;border-radius:4px;border:1px dashed #d3e0ea;display:flex;align-items:center;justify-content:center;font-size:18px;color:#b0c8d8;background:#fafbfc;';
    c.appendChild(d);
    return c;
  }

  function mostrarTabla() { elementos.seccionFormulario.style.display = 'none'; elementos.seccionTabla.style.display = 'block'; renderizarTabla(); }
  function mostrarFormulario() { elementos.seccionTabla.style.display = 'none'; elementos.seccionFormulario.style.display = 'block'; }

  function limpiarFormulario() {
    edadConfirmada = false; edadActualDetectada = null; habilitarBotonGuardar(); cerrarModalEdad();
    elementos.idInput.value = ''; limpiarValidacionID();
    elementos.nombreInput.value = ''; elementos.apellidoInput.value = '';
    elementos.nacionalidadSelect.value = NACIONALIDAD_POR_DEFECTO;
    elementos.parentescoSelect.value = '';
    elementos.sexoFemenino.checked = false; elementos.sexoMasculino.checked = false;
    elementos.telefonoInput.value = ''; elementos.direccionEstudianteInput.value = '';
    elementos.tutorTipo.value = ''; elementos.tutorCedula.value = ''; elementos.tutorDireccion.value = ''; elementos.tutorTelefono.value = '';
    if (elementos.tutorEscolaridad) elementos.tutorEscolaridad.value = '';
    if (elementos.tutorOcupacion) elementos.tutorOcupacion.value = '';
    elementos.diaNacimiento.value = ''; elementos.mesNacimiento.value = ''; elementos.anoNacimiento.value = '';
    elementos.edadInput.value = '';
    elementos.provinciaSelect.value = '';
    elementos.municipioSelect.innerHTML = '<option value="" disabled selected>Primero selecciona provincia</option>';
    elementos.barrioSelect.innerHTML = '<option value="" disabled selected>Selecciona municipio primero</option>';
    if (elementos.libroInput) elementos.libroInput.value = '';
    if (elementos.folioInput) elementos.folioInput.value = '';
    if (elementos.neaeInput) elementos.neaeInput.value = '';
    document.querySelectorAll('input[data-tipo="enfermedad"], input[data-tipo="medicamento"]').forEach(c => c.checked = false);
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
    elementos.idInput.setCustomValidity(''); elementos.tutorCedula.setCustomValidity('');
    elementos.telefonoInput.setCustomValidity(''); elementos.tutorTelefono.setCustomValidity('');
    elementos.busquedaInput.value = ''; busquedaActual = '';
    elementos.idInput.title = '';
    document.querySelectorAll('#tablaBody tr').forEach(tr => tr.classList.remove('seleccionado'));
    if (window.fotoSistema && window.fotoSistema.getBase64 && window.fotoSistema.getBase64()) window.fotoSistema.eliminarFoto();
  }

  function verificarOrigen() {
    const urlParams = new URLSearchParams(window.location.search);
    const origen = urlParams.get('origen'), accion = urlParams.get('accion'), grado = urlParams.get('grado'), seccion = urlParams.get('seccion'), tanda = urlParams.get('tanda'), nombre = urlParams.get('nombre'), fecha = urlParams.get('fecha');
    const btnRetornar = document.getElementById('btnRetornarCumple');
    const badgeEstado = document.getElementById('badgeEstado');
    const badgeGrupo = document.getElementById('badgeGrupo');
    const gm = document.getElementById('gradoMostrado'), sm = document.getElementById('seccionMostrado'), tm = document.getElementById('tandaMostrado');
    if (origen === 'cumpleaños') {
      if (btnRetornar) { btnRetornar.classList.add('visible'); btnRetornar.classList.remove('oculto'); }
      if (badgeEstado) { badgeEstado.textContent = '🎂 Desde Cumpleaños'; badgeEstado.classList.add('badge-cumple'); }
      if (badgeGrupo) badgeGrupo.classList.add('badge-grupo-cumple');
      if (grado && gm) gm.textContent = decodeURIComponent(grado);
      if (seccion && sm) sm.textContent = decodeURIComponent(seccion);
      if (tanda && tm) tm.textContent = decodeURIComponent(tanda);
      if (accion === 'editar' && nombre) {
        const ni = document.getElementById('nombre'); const ai = document.getElementById('apellido');
        if (ni) { const nc = decodeURIComponent(nombre); const p = nc.split(' '); ni.value = p[0] || ''; if (ai) ai.value = p.slice(1).join(' ') || ''; }
        if (fecha) {
          const fp = decodeURIComponent(fecha).split('-');
          if (fp.length === 3) {
            const ds = document.getElementById('diaNacimiento'), ms = document.getElementById('mesNacimiento'), as = document.getElementById('anoNacimiento');
            if (ds) ds.value = parseInt(fp[2], 10); if (ms) ms.value = parseInt(fp[1], 10); if (as) as.value = parseInt(fp[0], 10);
            calcularEdad();
          }
        }
        mostrarMensaje('✏️ Editando estudiante desde Alertas de Cumpleaños', 'info');
      } else if (accion === 'agregar') { mostrarMensaje('📝 Agregando estudiante desde Alertas de Cumpleaños', 'info'); }
    } else {
      if (btnRetornar) { btnRetornar.classList.remove('visible'); btnRetornar.classList.add('oculto'); btnRetornar.style.display = 'none'; }
      if (badgeEstado) { badgeEstado.textContent = '📋 NUEVO REGISTRO'; badgeEstado.classList.remove('badge-cumple'); }
      if (badgeGrupo) badgeGrupo.classList.remove('badge-grupo-cumple');
    }
    if (btnRetornar) btnRetornar.addEventListener('click', function() {
      const g = gm?.textContent || 'No asignado'; const s = sm?.textContent || 'A'; const t = tm?.textContent || 'Matutina';
      window.location.href = `ALERTAS DE CUMPLEANOS.html?grado=${encodeURIComponent(g)}&seccion=${encodeURIComponent(s)}&tanda=${encodeURIComponent(t)}`;
    });
  }

  function cargarNacionalidades() {
    elementos.nacionalidadSelect.innerHTML = '<option value="" disabled>Seleccionar nacionalidad</option>';
    NACIONALIDADES.forEach(n => { const o = document.createElement('option'); o.value = n; o.textContent = n; elementos.nacionalidadSelect.appendChild(o); });
    elementos.nacionalidadSelect.value = NACIONALIDAD_POR_DEFECTO;
  }
  function cargarParentescos() {
    elementos.parentescoSelect.innerHTML = '<option value="" disabled selected>Seleccionar parentesco</option>';
    PARENTESCOS.forEach(p => { const o = document.createElement('option'); o.value = p; o.textContent = p; elementos.parentescoSelect.appendChild(o); });
  }
  function llenarDias() { elementos.diaNacimiento.innerHTML = '<option value="">Día</option>'; for (let i = 1; i <= 31; i++) { const o = document.createElement('option'); o.value = String(i).padStart(2, '0'); o.textContent = String(i).padStart(2, '0'); elementos.diaNacimiento.appendChild(o); } }
  function llenarAnos() { elementos.anoNacimiento.innerHTML = '<option value="">Año</option>'; const a = new Date().getFullYear(); for (let i = a; i >= 1900; i--) { const o = document.createElement('option'); o.value = i; o.textContent = i; elementos.anoNacimiento.appendChild(o); } }

  function cargarDatosEjemplo() {
    datosParajeBarrio = [
      { "Provincia": "AZUA", "Municipio": "AZUA", "Barrio/Paraje": "LOS CARTONES" },
      { "Provincia": "AZUA", "Municipio": "PADRE LAS CASAS", "Barrio/Paraje": "LAS CAÑAS" },
      { "Provincia": "DISTRITO NACIONAL", "Municipio": "SANTO DOMINGO", "Barrio/Paraje": "GAZCUE" },
      { "Provincia": "SANTO DOMINGO", "Municipio": "SANTO DOMINGO NORTE", "Barrio/Paraje": "VILLA MELLA" },
      { "Provincia": "SANTIAGO", "Municipio": "SANTIAGO", "Barrio/Paraje": "LOS PRADOS" }
    ];
    inicializarFormulario();
  }
  function cargarDatosDesdeVariable() {
    if (typeof window.parajebarrio !== 'undefined' && Array.isArray(window.parajebarrio) && window.parajebarrio.length > 0) { datosParajeBarrio = window.parajebarrio; inicializarFormulario(); return true; }
    if (typeof parajebarrio !== 'undefined' && Array.isArray(parajebarrio) && parajebarrio.length > 0) { datosParajeBarrio = parajebarrio; inicializarFormulario(); return true; }
    return false;
  }

  function inicializarFormulario() {
    elementos = {
      seccionFormulario: document.getElementById('seccionFormulario'), seccionTabla: document.getElementById('seccionTabla'),
      ordenInput: document.getElementById('orden'), idInput: document.getElementById('idEstudiante'),
      nombreInput: document.getElementById('nombre'), apellidoInput: document.getElementById('apellido'),
      nacionalidadSelect: document.getElementById('nacionalidad'), parentescoSelect: document.getElementById('parentescoEstudiante'),
      idError: document.getElementById('idError'), idHint: document.getElementById('idHint'),
      sexoFemenino: document.getElementById('sexoFemenino'), sexoMasculino: document.getElementById('sexoMasculino'),
      diaNacimiento: document.getElementById('diaNacimiento'), mesNacimiento: document.getElementById('mesNacimiento'),
      anoNacimiento: document.getElementById('anoNacimiento'), edadInput: document.getElementById('edad'),
      provinciaSelect: document.getElementById('provincia'), municipioSelect: document.getElementById('municipio'), barrioSelect: document.getElementById('barrio'),
      telefonoInput: document.getElementById('telefono'), direccionEstudianteInput: document.getElementById('direccionEstudiante'),
      tutorTipo: document.getElementById('tutorTipo'), tutorCedula: document.getElementById('tutorCedula'),
      tutorDireccion: document.getElementById('tutorDireccion'), tutorTelefono: document.getElementById('tutorTelefono'),
      tutorEscolaridad: document.getElementById('tutorEscolaridad'), tutorOcupacion: document.getElementById('tutorOcupacion'),
      tablaBody: document.getElementById('tablaBody'), totalRegistros: document.getElementById('totalRegistros'),
      busquedaInput: document.getElementById('busquedaEstudiante'),
      btnGuardar: document.getElementById('btnGuardar'), btnActualizar: document.getElementById('btnActualizar'),
      btnCancelarEdicion: document.getElementById('btnCancelarEdicion'), btnOrdenarAZ: document.getElementById('btnOrdenarAZ'),
      libroInput: document.getElementById('libro'), folioInput: document.getElementById('folio'), neaeInput: document.getElementById('neae'),
      checklistEnfermedades: document.getElementById('checklistEnfermedades'), checklistMedicamentos: document.getElementById('checklistMedicamentos'),
      enfermedadesOtra: document.getElementById('enfermedadesOtra'), medicamentosOtra: document.getElementById('medicamentosOtra'),
      checkEnfermedadOtra: document.getElementById('checkEnfermedadOtra'), checkMedicamentoOtra: document.getElementById('checkMedicamentoOtra'),
      emergenciaNombreInput: document.getElementById('emergenciaNombre'), emergenciaTelefonoInput: document.getElementById('emergenciaTelefono'),
      nuevoDiaSelect: document.getElementById('nuevoDia'), nuevoMesSelect: document.getElementById('nuevoMes'), nuevoAnioSelect: document.getElementById('nuevoAnio'),
      retiradoDiaSelect: document.getElementById('retiradoDia'), retiradoMesSelect: document.getElementById('retiradoMes'), retiradoAnioSelect: document.getElementById('retiradoAnio')
    };

    if (!datosParajeBarrio || datosParajeBarrio.length === 0) datosParajeBarrio = [];
    cargarNacionalidades(); cargarParentescos(); llenarDias(); llenarAnos(); llenarTodosLosSelectsDeFechas();
    elementos.diaNacimiento.addEventListener('change', calcularEdad);
    elementos.mesNacimiento.addEventListener('change', calcularEdad);
    elementos.anoNacimiento.addEventListener('change', calcularEdad);
    cargarRegistros();
    const tp = cargarProvincias();
    if (tp === 0) { elementos.provinciaSelect.innerHTML = '<option value="" disabled selected>Provincias no disponibles</option>'; }
    elementos.provinciaSelect.addEventListener('change', function() { cargarMunicipios(this.value); });
    elementos.municipioSelect.addEventListener('change', function() { cargarBarrios(this.value); });

    [elementos.nombreInput, elementos.apellidoInput, elementos.tutorTipo, elementos.tutorDireccion, elementos.direccionEstudianteInput, elementos.libroInput, elementos.folioInput, elementos.emergenciaNombreInput].forEach(i => { if (i) formatearMayusculas(i); });
    inicializarChecklistsSalud();

    elementos.tutorCedula.addEventListener('input', function() { formatearCedula(this); });
    elementos.telefonoInput.addEventListener('input', function() { formatearTelefono(this); });
    elementos.tutorTelefono.addEventListener('input', function() { formatearTelefono(this); });
    if (elementos.emergenciaTelefonoInput) elementos.emergenciaTelefonoInput.addEventListener('input', function() { formatearTelefono(this); });

    elementos.idInput.addEventListener('input', function() { this.value = this.value.replace(/\D/g, '').slice(0, 8); if (this.value.trim() === '') limpiarValidacionID(); else validarIDEnTiempoReal(); });
    elementos.idInput.addEventListener('blur', function() { if (this.value.trim() === '') limpiarValidacionID(); else validarIDEnTiempoReal(); this.title = ''; });
    elementos.idInput.addEventListener('focus', function() { this.title = ''; });
    elementos.idInput.addEventListener('keydown', function(e) { if (e.key === 'Escape') { this.value = ''; limpiarValidacionID(); this.title = ''; this.blur(); } if (e.key === 'Enter') { e.preventDefault(); if (this.value.trim() === '' || validarIDEnTiempoReal()) elementos.nombreInput.focus(); } });

    elementos.busquedaInput.addEventListener('keydown', function(e) { if (e.key === 'Enter') buscarEstudiante(this.value); });
    document.getElementById('btnBuscar')?.addEventListener('click', function() { buscarEstudiante(elementos.busquedaInput.value); });
    document.getElementById('btnLimpiarBusqueda')?.addEventListener('click', function() { elementos.busquedaInput.value = ''; busquedaActual = ''; limpiarFormulario(); limpiarValidacionID(); actualizarContadorOrden(); document.querySelectorAll('#tablaBody tr').forEach(tr => tr.classList.remove('seleccionado')); });
    document.getElementById('btnVerHistorial')?.addEventListener('click', mostrarTabla);
    document.getElementById('btnVolverFormulario')?.addEventListener('click', function() { mostrarFormulario(); cancelarEdicion(); limpiarValidacionID(); });
    elementos.btnGuardar.addEventListener('click', guardarRegistro);
    elementos.btnActualizar.addEventListener('click', actualizarRegistro);
    elementos.btnCancelarEdicion.addEventListener('click', cancelarEdicion);

    document.getElementById('btnResetOrden')?.addEventListener('click', function() {
      const f = obtenerRegistrosFiltrados();
      if (f.length > 0) { mostrarMensaje('❌ No se puede reiniciar el conteo porque existen registros guardados para este grado.', 'error'); return; }
      if (confirm('¿Reiniciar el conteo del número de orden a 1?')) {
        contadorOrden = 1; elementos.ordenInput.value = 1;
        mostrarMensaje('Contador reiniciado a 1', 'success');
      }
    });

    elementos.btnOrdenarAZ.addEventListener('click', function() {
      if (this.disabled) return;
      const f = obtenerRegistrosFiltrados();
      if (f.length === 0) { mostrarMensaje('No hay registros para ordenar.', 'info'); return; }
      if (estaOrdenadoAlfabeticamente()) { ordenAZActivo = true; guardarEstadoOrden(); actualizarBotonOrdenarAZ(); mostrarMensaje('✅ Los registros ya están ordenados alfabéticamente.', 'info'); return; }
      ordenAZActivo = true; guardarEstadoOrden(); renderizarTabla(); actualizarBotonOrdenarAZ(); emitirEventoActualizacion(); mostrarMensaje('🔤 Registros ordenados alfabéticamente.', 'success');
    });

    document.getElementById('btnLimpiarTabla')?.addEventListener('click', limpiarHistorial);
    configurarRadiosExclusivos('condicion'); configurarRadiosExclusivos('preprimario');
    elementos.btnActualizar.style.display = 'none'; elementos.btnCancelarEdicion.style.display = 'none';
    actualizarBadges(); verificarOrigen();
    setTimeout(inicializarSistemaFoto, 300);
    setTimeout(actualizarBotonOrdenarAZ, 100);
    console.log('✅ FORMULARIO.js inicializado correctamente (con Firebase sync + nombre docente + fotos locales IndexedDB + botón 📷)');
  }

  return {
    inicializar: function() {
      if (!cargarDatosDesdeVariable()) {
        let intentos = 0; const max = 20;
        const intervalo = setInterval(function() {
          intentos++;
          if (cargarDatosDesdeVariable()) clearInterval(intervalo);
          else if (intentos >= max) { clearInterval(intervalo); console.warn('⚠️ No se pudieron cargar los datos de parajebarrio, usando datos de ejemplo'); cargarDatosEjemplo(); }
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
    normalizarNEAE: normalizarNEAE,
    normalizarEscolaridad: normalizarEscolaridad,
    normalizarOcupacion: normalizarOcupacion,
    obtenerValoresChecklist: obtenerValoresChecklist,
    aplicarValoresChecklist: aplicarValoresChecklist,
    inicializarFirebaseSync: inicializarFirebaseSync,
    obtenerDatosDocente: obtenerDatosDocente,
    obtenerDatosDocenteActual: function() { return { cedula: cedulaDocenteActual, nombre: nombreDocenteActual, grado: gradoDocenteActual, seccion: seccionDocenteActual, tanda: tandaDocenteActual }; }
  };
})();

document.addEventListener('DOMContentLoaded', function() {
  console.log('📄 DOM cargado, inicializando formulario...');
  setTimeout(function() {
    if (typeof FormularioSigerd !== 'undefined') {
      FormularioSigerd.inicializar();
      FormularioSigerd.inicializarFirebaseSync();
    }
  }, 100);
});

function emitirEventoActualizacion() {
  try {
    const regs = typeof FormularioSigerd !== 'undefined' ? FormularioSigerd.obtenerRegistros() : [];
    const urlParams = new URLSearchParams(window.location.search);
    const grupo = {
      grado: urlParams.get('grado') || 'Primer Grado',
      seccion: urlParams.get('seccion') || 'A',
      tanda: urlParams.get('tanda') || 'Matutina'
    };
    const evento = new CustomEvent('formulariosActualizado', { detail: { timestamp: Date.now(), registros: regs, grupo: grupo } });
    document.dispatchEvent(evento);
    console.log('📢 Evento "formulariosActualizado" emitido con', regs.length, 'registros');
  } catch (e) { console.warn('⚠️ Error al emitir evento:', e); }
}
window.sincronizarPaginasEstudiante = function() { emitirEventoActualizacion(); console.log('🔄 Sincronización forzada de páginas de estudiante'); };

document.getElementById('btnCancelarFormulario')?.addEventListener('click', function() {
  if (confirm('¿Estás seguro de que deseas cancelar y limpiar todo el formulario?')) {
    FormularioSigerd.limpiarFormulario();
    FormularioSigerd.cancelarEdicion();
    if (typeof window.mostrarToastFormulario === 'function') window.mostrarToastFormulario('✅ Formulario cancelado y limpiado');
  }
});

// ==================== LISTADO / MAPEO ====================
(function() {
  'use strict';

  const ListadoEstudiantes = { datos: [], indiceActual: 0, mapeo: {}, columnasArchivo: [], activo: false };

  const NOMBRES_MESES = {
    'enero': 1, 'ene': 1, 'jan': 1, 'january': 1, 'janvier': 1, 'janero': 1,
    'febrero': 2, 'feb': 2, 'february': 2, 'fevrier': 2, 'febr': 2,
    'marzo': 3, 'mar': 3, 'march': 3, 'mars': 3, 'mrz': 3,
    'abril': 4, 'abr': 4, 'apr': 4, 'april': 4, 'avril': 4, 'abl': 4,
    'mayo': 5, 'may': 5, 'mai': 5,
    'junio': 6, 'jun': 6, 'june': 6, 'juin': 6,
    'julio': 7, 'jul': 7, 'july': 7, 'juillet': 7, 'jullio': 7,
    'agosto': 8, 'ago': 8, 'aug': 8, 'august': 8, 'aout': 8, 'agto': 8,
    'septiembre': 9, 'sep': 9, 'sept': 9, 'september': 9, 'septembre': 9, 'setiembre': 9, 'set': 9, 'septbre': 9,
    'octubre': 10, 'oct': 10, 'october': 10, 'octobre': 10, 'octbre': 10,
    'noviembre': 11, 'nov': 11, 'november': 11, 'novembre': 11, 'novbre': 11, 'noviember': 11,
    'diciembre': 12, 'dic': 12, 'dec': 12, 'december': 12, 'decembre': 12, 'dicbre': 12, 'disiembre': 12
  };

  const CAMPOS_FORMULARIO = [
    { id: 'nombre', label: '👤 Nombre' }, { id: 'apellido', label: '👤 Apellido' },
    { id: 'idEstudiante', label: '🆔 ID (Sigerd)' }, { id: 'nacionalidad', label: '🌎 Nacionalidad' },
    { id: 'parentescoEstudiante', label: '👨‍👩‍👧 Parentesco' }, { id: 'sexo', label: '⚧ Sexo' },
    { id: 'fechaNacimiento', label: '🎂 Fecha de Nacimiento' }, { id: 'libro', label: '📖 Libro' },
    { id: 'folio', label: '📄 Folio' }, { id: 'direccionEstudiante', label: '🏠 Dirección' },
    { id: 'provincia', label: '🗺️ Provincia' }, { id: 'municipio', label: '🏘️ Municipio' },
    { id: 'barrio', label: '📍 Barrio / Sector' }, { id: 'telefono', label: '📞 Teléfono' },
    { id: 'nuevoInscrito', label: '📅 Fecha Nuevo Inscrito' }, { id: 'retirado', label: '📅 Fecha Retirado' },
    { id: 'condicion', label: '🏷️ Condición' }, { id: 'preprimario', label: '🎒 Preprimario' },
    { id: 'neae', label: '♿ NEAE' }, { id: 'enfermedades', label: '🩺 Enfermedades' },
    { id: 'medicamentos', label: '💊 Medicamentos' }, { id: 'tutorTipo', label: '👨‍👩‍👧 Tipo de Tutor' },
    { id: 'tutorCedula', label: '🆔 Cédula Tutor' }, { id: 'tutorDireccion', label: '🏠 Dirección Tutor' },
    { id: 'tutorTelefono', label: '📞 Teléfono Tutor' }, { id: 'tutorEscolaridad', label: '🎓 Escolaridad Tutor' },
    { id: 'tutorOcupacion', label: '💼 Ocupación Tutor' }, { id: 'emergenciaNombre', label: '🚨 Nombre Emergencia' },
    { id: 'emergenciaTelefono', label: '📞 Teléfono Emergencia' }
  ];

  const ALIAS_COLUMNAS = {
    'nombre': ['nombre', 'nombres', 'primer nombre', 'nombre estudiante', 'nombre del estudiante', 'nom', 'name', 'first name'],
    'apellido': ['apellido', 'apellidos', 'primer apellido', 'apellido estudiante', 'ape', 'last name', 'surname', 'family name'],
    'idEstudiante': ['id', 'id estudiante', 'código', 'codigo', 'sigerd', 'matricula', 'matrícula', 'cod', 'student id', 'code'],
    'nacionalidad': ['nacionalidad', 'pais', 'país', 'nation', 'country'],
    'parentescoEstudiante': ['parentesco', 'relacion', 'relación', 'vive con', 'convive con'],
    'sexo': ['sexo', 'género', 'genero', 'sex'],
    'fechaNacimiento': ['fecha nacimiento', 'fecha de nacimiento', 'nacimiento', 'fecha_nacimiento', 'dob', 'birth date', 'birthdate'],
    'libro': ['libro', 'n° libro', 'no libro', 'numero libro'],
    'folio': ['folio', 'n° folio', 'no folio', 'numero folio'],
    'direccionEstudiante': ['direccion', 'dirección', 'domicilio', 'address'],
    'provincia': ['provincia', 'prov'],
    'municipio': ['municipio', 'mun'],
    'barrio': ['barrio', 'sector', 'paraje', 'comunidad'],
    'telefono': ['telefono', 'teléfono', 'tel', 'celular', 'phone', 'cel'],
    'nuevoInscrito': ['fecha inscrito', 'fecha nuevo inscrito', 'fecha de inscripcion', 'inscrito'],
    'retirado': ['fecha retirado', 'fecha retiro', 'retirado'],
    'condicion': ['condicion', 'condición', 'estado', 'tipo estudiante'],
    'preprimario': ['preprimario', 'realizo preprimario', 'pre-primario'],
    'neae': ['neae', 'necesidades especiales', 'nee'],
    'enfermedades': ['enfermedades', 'alergias', 'enfermedad', 'alergia'],
    'medicamentos': ['medicamentos', 'medicacion', 'medicación', 'medicina'],
    'tutorTipo': ['tutor', 'tipo tutor', 'parentesco tutor', 'representante'],
    'tutorCedula': ['cedula tutor', 'cédula tutor', 'id tutor'],
    'tutorDireccion': ['direccion tutor', 'dirección tutor', 'domicilio tutor'],
    'tutorTelefono': ['telefono tutor', 'teléfono tutor', 'celular tutor'],
    'tutorEscolaridad': ['escolaridad tutor', 'nivel educativo tutor', 'escolaridad'],
    'tutorOcupacion': ['ocupacion tutor', 'ocupación tutor', 'oficio tutor', 'ocupacion'],
    'emergenciaNombre': ['nombre emergencia', 'contacto emergencia', 'nombre de emergencia'],
    'emergenciaTelefono': ['telefono emergencia', 'teléfono emergencia', 'tel emergencia']
  };

  const btnSubirListado = document.getElementById('btnSubirListado');
  const inputArchivoListado = document.getElementById('inputArchivoListado');
  const panelListado = document.getElementById('panelListadoEstudiantes');
  const contadorActual = document.getElementById('contadorActual');
  const contadorTotal = document.getElementById('contadorTotal');
  const infoNombreActual = document.getElementById('infoNombreActual');
  const infoProgreso = document.getElementById('infoProgreso');
  const barraProgreso = document.getElementById('barraProgresoListado');
  const btnPrimero = document.getElementById('btnPrimeroListado');
  const btnAnterior = document.getElementById('btnAnteriorListado');
  const btnSiguiente = document.getElementById('btnSiguienteListado');
  const btnUltimo = document.getElementById('btnUltimoListado');
  const btnCerrarListado = document.getElementById('btnCerrarListado');
  const modalMapeoOverlay = document.getElementById('modalMapeoOverlay');
  const mapeoGrid = document.getElementById('mapeoGrid');
  const btnCancelarMapeo = document.getElementById('btnCancelarMapeo');
  const btnConfirmarMapeo = document.getElementById('btnConfirmarMapeo');
  const mapeoTotalColumnas = document.getElementById('mapeoTotalColumnas');
  const mapeoHeaderSub = document.getElementById('mapeoHeaderSub');
  const resumenColumnas = document.getElementById('resumenColumnas');
  const resumenDetectadas = document.getElementById('resumenDetectadas');
  const resumenEstudiantes = document.getElementById('resumenEstudiantes');
  const resumenPendientes = document.getElementById('resumenPendientes');

  if (btnSubirListado) btnSubirListado.addEventListener('click', () => inputArchivoListado.click());
  if (inputArchivoListado) {
    inputArchivoListado.addEventListener('change', function(e) {
      const archivo = e.target.files[0];
      if (!archivo) return;
      const ext = archivo.name.split('.').pop().toLowerCase();
      if (!['xlsx', 'xls', 'csv'].includes(ext)) {
        if (typeof window.mostrarToastFormulario === 'function') window.mostrarToastFormulario('❌ Formato no válido. Usa Excel (.xlsx, .xls) o CSV (.csv)');
        inputArchivoListado.value = ''; return;
      }
      leerArchivoExcel(archivo);
      inputArchivoListado.value = '';
    });
  }

  function leerArchivoExcel(archivo) {
    const reader = new FileReader();
    reader.onload = function(e) {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array', cellDates: true });
        const primeraHoja = workbook.Sheets[workbook.SheetNames[0]];
        const jsonDatos = XLSX.utils.sheet_to_json(primeraHoja, { defval: '', raw: false, dateNF: 'dd/mm/yyyy' });
        if (!jsonDatos || jsonDatos.length === 0) {
          if (typeof window.mostrarToastFormulario === 'function') window.mostrarToastFormulario('❌ El archivo está vacío o no tiene datos válidos');
          return;
        }
        ListadoEstudiantes.columnasArchivo = Object.keys(jsonDatos[0]);
        ListadoEstudiantes.datos = jsonDatos;
        if (typeof window.mostrarToastFormulario === 'function') window.mostrarToastFormulario(`✅ Archivo cargado: ${jsonDatos.length} estudiantes detectados`);
        abrirModalMapeo();
      } catch (err) {
        console.error('Error al leer archivo:', err);
        if (typeof window.mostrarToastFormulario === 'function') window.mostrarToastFormulario('❌ Error al leer el archivo. Verifica el formato.');
      }
    };
    reader.readAsArrayBuffer(archivo);
  }

  function normalizarTexto(txt) {
    return String(txt || '').toLowerCase().trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function obtenerPalabras(txt) { return normalizarTexto(txt).split(' ').filter(p => p.length > 2); }
  function distanciaLevenshtein(a, b) {
    if (a.length === 0) return b.length; if (b.length === 0) return a.length;
    const m = []; for (let i = 0; i <= b.length; i++) m[i] = [i]; for (let j = 0; j <= a.length; j++) m[0][j] = j;
    for (let i = 1; i <= b.length; i++) for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) m[i][j] = m[i - 1][j - 1];
      else m[i][j] = Math.min(m[i - 1][j - 1] + 1, m[i][j - 1] + 1, m[i - 1][j] + 1);
    }
    return m[b.length][a.length];
  }
  function similitudLevenshtein(a, b) { const ml = Math.max(a.length, b.length); if (ml === 0) return 1; return 1 - (distanciaLevenshtein(a, b) / ml); }

  function detectarCampoInteligente(nombreColumna) {
    const colNorm = normalizarTexto(nombreColumna);
    const colPalabras = obtenerPalabras(nombreColumna);
    let mejorCampo = null, mejorPuntuacion = 0;
    for (const [campoId, alias] of Object.entries(ALIAS_COLUMNAS)) {
      let p = 0;
      for (const aliasOriginal of alias) {
        const aliasNorm = normalizarTexto(aliasOriginal);
        const aliasPalabras = obtenerPalabras(aliasOriginal);
        if (aliasNorm === colNorm) { p = Math.max(p, 100); continue; }
        if (colNorm.includes(aliasNorm) || aliasNorm.includes(colNorm)) {
          const ratio = Math.min(colNorm.length, aliasNorm.length) / Math.max(colNorm.length, aliasNorm.length);
          p = Math.max(p, 80 * ratio); continue;
        }
        if (colPalabras.length > 0 && aliasPalabras.length > 0) {
          let co = 0;
          for (const pCol of colPalabras) for (const pAli of aliasPalabras) if (pCol === pAli || pCol.includes(pAli) || pAli.includes(pCol)) { co++; break; }
          const r = co / Math.max(colPalabras.length, aliasPalabras.length);
          if (r >= 0.5) p = Math.max(p, 70 * r);
        }
        const sim = similitudLevenshtein(colNorm, aliasNorm);
        if (sim >= 0.75) p = Math.max(p, 60 * sim);
      }
      if (p > mejorPuntuacion) { mejorPuntuacion = p; mejorCampo = campoId; }
    }
    if (mejorPuntuacion >= 40) return { campoId: mejorCampo, confianza: mejorPuntuacion };
    return { campoId: null, confianza: 0 };
  }
  function escapeHtml(text) { const d = document.createElement('div'); d.textContent = text; return d.innerHTML; }

  function abrirModalMapeo() {
    mapeoGrid.innerHTML = '';
    const totalCol = ListadoEstudiantes.columnasArchivo.length;
    const totalEst = ListadoEstudiantes.datos.length;
    let det = 0, pen = 0;
    if (mapeoTotalColumnas) mapeoTotalColumnas.textContent = totalCol;
    if (resumenColumnas) resumenColumnas.textContent = totalCol;
    if (resumenEstudiantes) resumenEstudiantes.textContent = totalEst;
    if (mapeoHeaderSub) mapeoHeaderSub.textContent = `${totalCol} columnas detectadas · ${totalEst} estudiantes`;
    const cols = ListadoEstudiantes.columnasArchivo.map(c => ({ columna: c, deteccion: detectarCampoInteligente(c) }));
    cols.sort((a, b) => { if (a.deteccion.campoId && !b.deteccion.campoId) return -1; if (!a.deteccion.campoId && b.deteccion.campoId) return 1; return b.deteccion.confianza - a.deteccion.confianza; });
    cols.forEach(({ columna, deteccion }) => {
      const item = document.createElement('div'); item.className = 'mapeo-item';
      const auto = deteccion.campoId !== null;
      if (auto) { item.classList.add('autodetectado'); det++; } else { item.classList.add('no-detectado'); pen++; }
      const colDiv = document.createElement('div'); colDiv.className = 'mapeo-columna-nombre';
      let badge = '';
      if (auto) { const nivel = deteccion.confianza >= 80 ? 'Alta' : deteccion.confianza >= 60 ? 'Media' : 'Baja'; badge = `<span class="badge-auto">Auto ${nivel}</span>`; }
      else badge = `<span class="badge-pendiente">Pendiente</span>`;
      colDiv.innerHTML = `<span>📊 ${escapeHtml(columna)}</span>${badge}`;
      const flecha = document.createElement('div'); flecha.className = 'mapeo-flecha'; flecha.textContent = '→';
      const select = document.createElement('select'); select.dataset.columnaArchivo = columna;
      const optV = document.createElement('option'); optV.value = ''; optV.textContent = '— No mapear —'; select.appendChild(optV);
      CAMPOS_FORMULARIO.forEach(c => {
        const o = document.createElement('option'); o.value = c.id; o.textContent = c.label;
        if (deteccion.campoId === c.id) { o.selected = true; select.classList.add('opcion-detectada'); }
        select.appendChild(o);
      });
      select.addEventListener('change', function() {
        const b = colDiv.querySelector('.badge-auto, .badge-pendiente, .badge-manual');
        if (this.value) {
          this.classList.add('opcion-detectada'); item.classList.remove('no-detectado'); item.classList.add('autodetectado');
          if (b) { b.className = 'badge-manual'; b.textContent = 'Manual'; }
          else { const nb = document.createElement('span'); nb.className = 'badge-manual'; nb.textContent = 'Manual'; colDiv.appendChild(nb); }
        } else {
          this.classList.remove('opcion-detectada'); item.classList.remove('autodetectado'); item.classList.add('no-detectado');
          if (b) { b.className = 'badge-pendiente'; b.textContent = 'Pendiente'; }
        }
        actualizarContadores();
      });
      item.appendChild(colDiv); item.appendChild(flecha); item.appendChild(select);
      mapeoGrid.appendChild(item);
    });
    if (resumenDetectadas) resumenDetectadas.textContent = det;
    if (resumenPendientes) resumenPendientes.textContent = pen;
    modalMapeoOverlay.classList.add('active');
  }
  function actualizarContadores() {
    let det = 0, pen = 0;
    mapeoGrid.querySelectorAll('.mapeo-item').forEach(i => { if (i.classList.contains('autodetectado')) det++; else if (i.classList.contains('no-detectado')) pen++; });
    if (resumenDetectadas) resumenDetectadas.textContent = det;
    if (resumenPendientes) resumenPendientes.textContent = pen;
  }
  if (btnCancelarMapeo) btnCancelarMapeo.addEventListener('click', function() { modalMapeoOverlay.classList.remove('active'); ListadoEstudiantes.datos = []; ListadoEstudiantes.columnasArchivo = []; });
  if (btnConfirmarMapeo) btnConfirmarMapeo.addEventListener('click', function() {
    ListadoEstudiantes.mapeo = {};
    let tieneNom = false;
    mapeoGrid.querySelectorAll('select').forEach(s => { const c = s.dataset.columnaArchivo; const f = s.value; if (f) { ListadoEstudiantes.mapeo[c] = f; if (f === 'nombre' || f === 'apellido') tieneNom = true; } });
    if (!tieneNom) { if (typeof window.mostrarToastFormulario === 'function') window.mostrarToastFormulario('⚠️ Debes mapear al menos el campo Nombre o Apellido'); return; }
    modalMapeoOverlay.classList.remove('active');
    activarListado();
  });

  function activarListado() {
    ListadoEstudiantes.activo = true; ListadoEstudiantes.indiceActual = 0;
    panelListado.classList.add('activo');
    actualizarPanelNavegacion();
    cargarEstudianteEnFormulario(0);
    if (typeof window.mostrarToastFormulario === 'function') window.mostrarToastFormulario('📋 Listado activado. Navega con los botones o las flechas del teclado.');
  }
  function actualizarPanelNavegacion() {
    const total = ListadoEstudiantes.datos.length; const actual = ListadoEstudiantes.indiceActual + 1;
    const pct = total > 0 ? Math.round((actual / total) * 100) : 0;
    contadorActual.textContent = actual; contadorTotal.textContent = total;
    infoProgreso.textContent = pct + '%'; barraProgreso.style.width = pct + '%';
    const est = ListadoEstudiantes.datos[ListadoEstudiantes.indiceActual];
    if (est) { const n = obtenerValorCampo(est, 'nombre') || ''; const a = obtenerValorCampo(est, 'apellido') || ''; infoNombreActual.textContent = (n + ' ' + a).trim() || '(sin nombre)'; }
    btnPrimero.disabled = ListadoEstudiantes.indiceActual === 0;
    btnAnterior.disabled = ListadoEstudiantes.indiceActual === 0;
    btnSiguiente.disabled = ListadoEstudiantes.indiceActual === total - 1;
    btnUltimo.disabled = ListadoEstudiantes.indiceActual === total - 1;
  }
  function obtenerValorCampo(est, campoId) {
    let col = null;
    for (const [c, f] of Object.entries(ListadoEstudiantes.mapeo)) if (f === campoId) { col = c; break; }
    if (!col) return '';
    const v = est[col]; return v === undefined || v === null ? '' : String(v).trim();
  }
  function asignarValorSelect(selectId, valor) {
    if (!valor) return false;
    const select = document.getElementById(selectId); if (!select) return false;
    const vStr = String(valor).trim(), vNorm = normalizarTexto(valor);
    for (const o of select.options) if (o.value && String(o.value).trim() === vStr) { select.value = o.value; select.dispatchEvent(new Event('change', { bubbles: true })); return true; }
    for (const o of select.options) if (normalizarTexto(o.text) === vNorm) { select.value = o.value; select.dispatchEvent(new Event('change', { bubbles: true })); return true; }
    for (const o of select.options) { const oN = normalizarTexto(o.text), oV = normalizarTexto(o.value); if (oN && vNorm.length > 2 && oN.length > 2 && (oN.includes(vNorm) || vNorm.includes(oN) || oV.includes(vNorm) || vNorm.includes(oV))) { select.value = o.value; select.dispatchEvent(new Event('change', { bubbles: true })); return true; } }
    const vP = obtenerPalabras(valor);
    if (vP.length > 0) for (const o of select.options) { const oP = obtenerPalabras(o.text); let co = 0; for (const pv of vP) for (const po of oP) if (pv === po || pv.includes(po) || po.includes(pv)) { co++; break; } if (co > 0 && co >= Math.min(vP.length, Math.max(1, oP.length))) { select.value = o.value; select.dispatchEvent(new Event('change', { bubbles: true })); return true; } }
    for (const o of select.options) { const oN = normalizarTexto(o.text); if (oN && oN.length > 3 && vNorm.length > 3 && similitudLevenshtein(vNorm, oN) >= 0.8) { select.value = o.value; select.dispatchEvent(new Event('change', { bubbles: true })); return true; } }
    return false;
  }
  function convertirMesANumero(valor) {
    if (valor === null || valor === undefined || valor === '') return null;
    const s = String(valor).trim(), n = normalizarTexto(s), num = parseInt(s, 10);
    if (!isNaN(num) && num >= 1 && num <= 12) return num;
    if (NOMBRES_MESES[n] !== undefined) return NOMBRES_MESES[n];
    for (const [k, v] of Object.entries(NOMBRES_MESES)) if (n.includes(k) || k.includes(n)) return v;
    if (n.length >= 3) { const ab = n.substring(0, 3); for (const [k, v] of Object.entries(NOMBRES_MESES)) if (k.substring(0, 3) === ab) return v; }
    return null;
  }
  function cargarFecha(est, campoId, idDia, idMes, idAnio) {
    const valor = obtenerValorCampo(est, campoId); if (!valor) return;
    const dS = document.getElementById(idDia), mS = document.getElementById(idMes), aS = document.getElementById(idAnio);
    if (!dS || !mS || !aS) return;
    let dia = null, mes = null, anio = null;
    if (valor instanceof Date && !isNaN(valor.getTime())) { dia = valor.getDate(); mes = valor.getMonth() + 1; anio = valor.getFullYear(); }
    else if (typeof valor === 'string') {
      const str = valor.trim(); let p = str.split(/[\/\-\.]/);
      if (p.length === 3) {
        const p1 = p[0].trim(), p2 = p[1].trim(), p3 = p[2].trim();
        const mc = convertirMesANumero(p2);
        if (mc !== null) { dia = parseInt(p1, 10); mes = mc; anio = parseInt(p3, 10); if (anio < 100) anio = anio < 50 ? 2000 + anio : 1900 + anio; }
        else { const n1 = parseInt(p1, 10), n2 = parseInt(p2, 10), n3 = parseInt(p3, 10); if (n3 > 100) { if (n1 > 12) { dia = n1; mes = n2; anio = n3; } else if (n2 > 12) { mes = n1; dia = n2; anio = n3; } else { dia = n1; mes = n2; anio = n3; } } else if (n1 > 100) { anio = n1; mes = n2; dia = n3; } else if (n3 < 100) { dia = n1; mes = n2; anio = n3 < 50 ? 2000 + n3 : 1900 + n3; } }
      } else if (p.length === 2) { const mc = convertirMesANumero(p[0]); if (mc !== null) { mes = mc; anio = parseInt(p[1], 10); if (anio < 100) anio = anio < 50 ? 2000 + anio : 1900 + anio; } }
      if (dia === null && mes === null && anio === null) { const mc = convertirMesANumero(str); if (mc !== null) mes = mc; }
    } else if (!isNaN(valor) && Number(valor) > 1000) {
      const ns = Number(valor); const fe = new Date((ns - 25569) * 86400 * 1000);
      if (!isNaN(fe.getTime())) { dia = fe.getUTCDate(); mes = fe.getUTCMonth() + 1; anio = fe.getUTCFullYear(); }
    }
    if (dia && mes && anio) {
      if (dS.querySelector(`option[value="${String(dia).padStart(2, '0')}"]`)) dS.value = String(dia).padStart(2, '0');
      else dS.value = String(dia);
      if (mS.querySelector(`option[value="${mes}"]`)) mS.value = String(mes);
      if (aS.querySelector(`option[value="${anio}"]`)) aS.value = String(anio);
      else { const o = document.createElement('option'); o.value = String(anio); o.textContent = String(anio); aS.appendChild(o); aS.value = String(anio); }
      dS.dispatchEvent(new Event('change', { bubbles: true }));
      mS.dispatchEvent(new Event('change', { bubbles: true }));
      aS.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }

  function cargarEstudianteEnFormulario(indice) {
    const est = ListadoEstudiantes.datos[indice]; if (!est) return;
    if (typeof FormularioSigerd !== 'undefined' && FormularioSigerd.limpiarFormulario) FormularioSigerd.limpiarFormulario();
    const simple = ['nombre', 'apellido', 'idEstudiante', 'libro', 'folio', 'direccionEstudiante', 'telefono', 'tutorTipo', 'tutorCedula', 'tutorDireccion', 'tutorTelefono', 'emergenciaNombre', 'emergenciaTelefono'];
    simple.forEach(c => { const v = obtenerValorCampo(est, c); const i = document.getElementById(c); if (i && v) { i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); } });
    const sels = ['nacionalidad', 'parentescoEstudiante', 'provincia', 'municipio', 'barrio', 'neae', 'tutorEscolaridad', 'tutorOcupacion'];
    sels.forEach(s => { const v = obtenerValorCampo(est, s); if (v) asignarValorSelect(s, v); });
    const sexoVal = obtenerValorCampo(est, 'sexo');
    if (sexoVal) { const n = normalizarTexto(sexoVal); if (n.includes('femen') || n === 'f' || n === 'mujer') { const r = document.getElementById('sexoFemenino'); if (r) r.checked = true; } else if (n.includes('mascul') || n === 'm' || n === 'hombre') { const r = document.getElementById('sexoMasculino'); if (r) r.checked = true; } }
    cargarFecha(est, 'fechaNacimiento', 'diaNacimiento', 'mesNacimiento', 'anoNacimiento');
    cargarFecha(est, 'nuevoInscrito', 'nuevoDia', 'nuevoMes', 'nuevoAnio');
    cargarFecha(est, 'retirado', 'retiradoDia', 'retiradoMes', 'retiradoAnio');
    const cond = obtenerValorCampo(est, 'condicion');
    if (cond) { const n = normalizarTexto(cond); document.querySelectorAll('input[name="condicion"]').forEach(cb => { if (n.includes(normalizarTexto(cb.value))) cb.checked = true; }); }
    const pre = obtenerValorCampo(est, 'preprimario');
    if (pre) { const n = normalizarTexto(pre); document.querySelectorAll('input[name="preprimario"]').forEach(cb => { if (n.includes(normalizarTexto(cb.value))) cb.checked = true; }); }
    const enf = obtenerValorCampo(est, 'enfermedades');
    if (enf) { const n = normalizarTexto(enf); document.querySelectorAll('#checklistEnfermedades input[type="checkbox"]').forEach(cb => { if (n.includes(normalizarTexto(cb.value))) cb.checked = true; }); }
    const med = obtenerValorCampo(est, 'medicamentos');
    if (med) { const n = normalizarTexto(med); document.querySelectorAll('#checklistMedicamentos input[type="checkbox"]').forEach(cb => { if (n.includes(normalizarTexto(cb.value))) cb.checked = true; }); }
    actualizarPanelNavegacion();
    if (typeof window.calcularEdadManual === 'function') window.calcularEdadManual();
  }

  function irAEstudiante(i) { if (i < 0 || i >= ListadoEstudiantes.datos.length) return; ListadoEstudiantes.indiceActual = i; cargarEstudianteEnFormulario(i); }

  if (btnPrimero) btnPrimero.addEventListener('click', () => irAEstudiante(0));
  if (btnAnterior) btnAnterior.addEventListener('click', () => irAEstudiante(ListadoEstudiantes.indiceActual - 1));
  if (btnSiguiente) btnSiguiente.addEventListener('click', () => irAEstudiante(ListadoEstudiantes.indiceActual + 1));
  if (btnUltimo) btnUltimo.addEventListener('click', () => irAEstudiante(ListadoEstudiantes.datos.length - 1));
  if (btnCerrarListado) btnCerrarListado.addEventListener('click', function() { ListadoEstudiantes.activo = false; ListadoEstudiantes.datos = []; ListadoEstudiantes.indiceActual = 0; panelListado.classList.remove('activo'); if (typeof window.mostrarToastFormulario === 'function') window.mostrarToastFormulario('📋 Listado cerrado'); });

  document.addEventListener('keydown', function(e) {
    if (!ListadoEstudiantes.activo) return;
    const tag = (e.target.tagName || '').toLowerCase();
    if (['input', 'select', 'textarea'].includes(tag)) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); irAEstudiante(ListadoEstudiantes.indiceActual - 1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); irAEstudiante(ListadoEstudiantes.indiceActual + 1); }
  });

  window.ListadoEstudiantes = ListadoEstudiantes;
  window.irAEstudianteListado = irAEstudiante;
})();