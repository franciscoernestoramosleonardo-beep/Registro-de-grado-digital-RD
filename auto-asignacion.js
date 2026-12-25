// ============================================================
// AUTO-ASIGNACION.JS v4
// Carga grado/sección/tanda automáticamente
// ✅ NUEVO: Expone window.__cedulaDocente para formulario.js
// ✅ NUEVO: Expone window.__gradoActual, __seccionActual, __tandaActual
// ============================================================
(function() {
  'use strict';

  function obtenerGradoSeccionTanda() {
    let grado = '';
    let seccion = '';
    let tanda = '';

    // 1) Variables globales (como en registro-de-grado.html)
    if (window.__gradoActual) grado = window.__gradoActual;
    if (window.__seccionActual) seccion = window.__seccionActual;
    if (window.__tandaActual) tanda = window.__tandaActual;

    // 2) Fallback: URL params
    if (!grado || !seccion || !tanda) {
      try {
        const urlParams = new URLSearchParams(window.location.search);
        if (!grado && urlParams.get('grado')) grado = decodeURIComponent(urlParams.get('grado'));
        if (!seccion && urlParams.get('seccion')) seccion = decodeURIComponent(urlParams.get('seccion'));
        if (!tanda && urlParams.get('tanda')) tanda = decodeURIComponent(urlParams.get('tanda'));
      } catch (e) {}
    }

    // 3) Fallback: localStorage (claves individuales)
    if (!grado) grado = localStorage.getItem('minerd_grado_actual') || '';
    if (!seccion) seccion = localStorage.getItem('minerd_seccion_actual') || '';
    if (!tanda) tanda = localStorage.getItem('minerd_tanda_actual') || '';

    // 4) Fallback: minerd_grado_completo
    if (!grado || !seccion || !tanda) {
      try {
        const completo = JSON.parse(localStorage.getItem('minerd_grado_completo') || 'null');
        if (completo) {
          if (!grado && completo.grado) grado = completo.grado;
          if (!seccion && completo.seccion) seccion = completo.seccion;
          if (!tanda && completo.tanda) tanda = completo.tanda;
        }
      } catch (e) {}
    }

    // 5) Fallback: sesión de AuthSystem
    if ((!grado || !seccion || !tanda) && typeof AuthSystem !== 'undefined') {
      try {
        const sesion = AuthSystem.obtenerSesion();
        if (sesion) {
          if (!grado) grado = sesion.grado || '';
          if (!grado && sesion.cedula) {
            grado = AuthSystem.obtenerGradoSeleccionado(sesion.cedula) || '';
          }
          if (!seccion) seccion = sesion.seccion || '';
          if (!tanda) tanda = sesion.tanda || sesion.turno || '';
        }
      } catch (e) {}
    }

    // 6) Fallback: Firebase (último recurso)
    if (!grado || !seccion || !tanda) {
      try {
        const sesionRaw = sessionStorage.getItem('minerd_session_activa');
        if (sesionRaw) {
          const ses = JSON.parse(sesionRaw);
          if (ses && ses.cedula && window.__datosFirebase && window.__datosFirebase.listo) {
            const lista = window.__datosFirebase.asignaciones || [];
            const ced = String(ses.cedula).trim();
            const doc = lista.find(a => String(a.cedula || '').trim() === ced);
            if (doc && Array.isArray(doc.asignaciones) && doc.asignaciones.length > 0) {
              if (!grado) grado = doc.asignaciones[0].grado || '';
              if (!seccion) seccion = doc.asignaciones[0].seccion || '';
              if (!tanda) tanda = doc.asignaciones[0].tanda || '';
            }
          }
        }
      } catch (e) {}
    }

    // 7) Si aún no hay nada, usar valores por defecto
    if (!grado) grado = 'Primer Grado';
    if (!seccion) seccion = 'A';
    if (!tanda) tanda = 'Matutina';

    return { grado, seccion, tanda };
  }

  function obtenerCedulaDocente() {
    // 1) Desde sessionStorage (sesión activa del login)
    try {
      const raw = sessionStorage.getItem('minerd_session_activa');
      if (raw) {
        const sesion = JSON.parse(raw);
        if (sesion && sesion.cedula) return String(sesion.cedula).trim();
      }
    } catch (e) {}

    // 2) Desde AuthSystem
    try {
      if (typeof AuthSystem !== 'undefined' && AuthSystem.obtenerSesion) {
        const sesion = AuthSystem.obtenerSesion();
        if (sesion && sesion.cedula) return String(sesion.cedula).trim();
      }
    } catch (e) {}

    return '';
  }

  function pintarBadges() {
    const datos = obtenerGradoSeccionTanda();
    const cedula = obtenerCedulaDocente();

    // ✅ NUEVO: Exponer variables globales para formulario.js
    window.__cedulaDocente = cedula;
    window.__gradoActual = datos.grado;
    window.__seccionActual = datos.seccion;
    window.__tandaActual = datos.tanda;

    // Pintar badges del encabezado
    const bg = document.getElementById('gradoMostrado');
    const bs = document.getElementById('seccionMostrado');
    const bt = document.getElementById('tandaMostrado');

    if (bg) bg.textContent = datos.grado;
    if (bs) bs.textContent = datos.seccion;
    if (bt) bt.textContent = datos.tanda;

    console.log('✅ [AUTO-ASIGNACION v4] Cédula:', cedula || '(sin sesión)');
    console.log('✅ [AUTO-ASIGNACION v4] Asignación:', datos);
    console.log('📌 Variables globales expuestas:');
    console.log('   window.__cedulaDocente =', cedula);
    console.log('   window.__gradoActual =', datos.grado);
    console.log('   window.__seccionActual =', datos.seccion);
    console.log('   window.__tandaActual =', datos.tanda);
    console.log('📌 Barra superior: 🎓 ' + datos.grado + ' · Sec. ' + datos.seccion + ' · ' + datos.tanda);

    // ✅ NUEVO: Disparar evento para que formulario.js sepa que ya puede cargar
    window.dispatchEvent(new CustomEvent('docenteIdentificado', {
      detail: {
        cedula: cedula,
        grado: datos.grado,
        seccion: datos.seccion,
        tanda: datos.tanda
      }
    }));
  }

  // Ejecutar cuando el DOM esté listo
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function() {
      setTimeout(pintarBadges, 100);
    });
  } else {
    setTimeout(pintarBadges, 100);
  }
})();