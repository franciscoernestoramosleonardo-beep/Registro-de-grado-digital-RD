/**
 * ======================================================
 * LISTA DE ESTUDIANTES - MINERD / SIGERD
 * ✅ LECTURA DIRECTA DESDE FIREBASE POR CÉDULA DEL DOCENTE
 * ✅ CÁLCULO AUTOMÁTICO DE EDAD
 * ✅ FOTOS EN MINIATURA
 * ✅ EXPORTACIÓN A PDF (html2pdf.js) Y EXCEL (CSV)
 * ✅ SINCRONIZACIÓN EN VIVO (Eventos + Fallback 2s)
 * ======================================================
 */

// ==========================================
// 1. VARIABLES GLOBALES Y CONFIGURACIÓN
// ==========================================
let currentGrade = '';
let currentSection = '';
let currentTanda = '';
let estudiantesGlobales = [];
let cedulaDocenteActual = '';

// ==========================================
// 2. FUNCIONES DE OBTENCIÓN DE CONTEXTO Y SESIÓN
// ==========================================
function obtenerSesionDocente() {
    try {
        const clavesSesion = ['minerd_usuario_activo', 'datosSincronizados', 'sesionDocente', 'registroGradoData', 'minerd_session_activa'];
        for (const clave of clavesSesion) {
            const data = localStorage.getItem(clave) || sessionStorage.getItem(clave);
            if (data) {
                const sesion = JSON.parse(data);
                if (sesion) {
                    // ✅ CORRECCIÓN CLAVE: Busca TODAS las variantes posibles del nombre de la propiedad
                    const cedula = sesion.cedula || sesion.usuario || sesion.cedulaDocente || sesion.docente;
                    if (cedula) {
                        return {
                            cedula: String(cedula).trim(),
                            nombre: sesion.nombre || sesion.usuario || sesion.nombreDocente || 'Docente'
                        };
                    }
                }
            }
        }
        return null;
    } catch (e) {
        console.error('❌ Error leyendo sesión:', e);
        return null;
    }
}

function obtenerContextoActual() {
    try {
        const urlParams = new URLSearchParams(window.location.search);
        currentGrade = urlParams.get('grado') || localStorage.getItem('minerd_grado_actual') || 'Tercer Grado';
        currentSection = urlParams.get('seccion') || localStorage.getItem('minerd_seccion_actual') || 'A';
        currentTanda = urlParams.get('tanda') || localStorage.getItem('minerd_tanda_actual') || 'Matutina';
        
        // Actualizar UI si existen los elementos
        const elGrado = document.getElementById('infoGrado');
        if (elGrado) elGrado.textContent = currentGrade;
        
        const elSeccion = document.getElementById('infoSeccion');
        if (elSeccion) elSeccion.textContent = `Sección: ${currentSection}`;
        
        const elTanda = document.getElementById('infoTanda');
        if (elTanda) elTanda.textContent = `Tanda: ${currentTanda}`;
        
    } catch (e) {
        console.error('❌ Error obteniendo contexto:', e);
    }
}

function normalizarTexto(texto) {
    return String(texto || '').toUpperCase().trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

// ==========================================
// 3. 📊 CARGAR LISTA DIRECTAMENTE DESDE FIREBASE (POR CÉDULA)
// ==========================================
function cargarListaEstudiantes() {
    // Verificar que Firebase ya haya cargado los datos
    if (!window.__datosFirebase || !window.__datosFirebase.listo) {
        console.log("⏳ Esperando conexión con Firebase...");
        return;
    }

    // ✅ Obtener la cédula del docente en sesión con la función robusta
    const sesion = obtenerSesionDocente();
    if (!sesion || !sesion.cedula) {
        console.warn('⚠️ No se encontró cédula de docente en sesión. Mostrando lista vacía.');
        console.log('💡 Pista: Verifica en la consola: sessionStorage.getItem("minerd_session_activa")');
        estudiantesGlobales = [];
        renderizarTabla([]);
        return;
    }

    cedulaDocenteActual = sesion.cedula;
    console.log('👤 Cédula del docente en sesión detectada:', cedulaDocenteActual);

    // ✅ Acceder DIRECTAMENTE al documento del docente por su cédula
    const registroDocente = window.__datosFirebase.estudiantes[cedulaDocenteActual];
    
    if (!registroDocente || !Array.isArray(registroDocente.lista)) {
        console.log(`📭 No se encontró registro de estudiantes para la cédula: ${cedulaDocenteActual}`);
        console.log('📂 Claves disponibles en Firebase.estudiantes:', Object.keys(window.__datosFirebase.estudiantes));
        estudiantesGlobales = [];
        renderizarTabla([]);
        return;
    }

    // Filtrar por grado, sección y tanda por seguridad (en caso de que el docente tenga varios grupos en el mismo documento)
    const gradoBuscado = normalizarTexto(currentGrade);
    const seccionBuscada = normalizarTexto(currentSection);
    const tandaBuscada = normalizarTexto(currentTanda);

    estudiantesGlobales = registroDocente.lista.filter(est => {
        const coincideGrado = normalizarTexto(est.grado) === gradoBuscado;
        const coincideSeccion = normalizarTexto(est.seccion) === seccionBuscada;
        const coincideTanda = !tandaBuscada || normalizarTexto(est.tanda) === tandaBuscada;
        return coincideGrado && coincideSeccion && coincideTanda;
    });

    // Mantener el ordenamiento original (por número de lista o como lo tengas)
    estudiantesGlobales.sort((a, b) => (parseInt(a.orden) || parseInt(a.numero) || 0) - (parseInt(b.orden) || parseInt(b.numero) || 0));
    
    renderizarTabla(estudiantesGlobales);
    
    console.log(`✅ Lista cargada desde Firebase para ${cedulaDocenteActual}: ${estudiantesGlobales.length} estudiantes.`);
}

// ==========================================
// 4. 🖼️ RENDERIZADO DE LA TABLA CON FOTOS Y EDAD
// ==========================================
function renderizarTabla(estudiantes) {
    const tbody = document.getElementById('tbodyEstudiantes');
    if (!tbody) return;

    tbody.innerHTML = '';

    if (estudiantes.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding: 20px; color: #666;">No hay estudiantes registrados en este grupo.</td></tr>`;
        return;
    }

    estudiantes.forEach((est, index) => {
        const tr = document.createElement('tr');
        
        // Calcular edad
        const edad = calcularEdad(est.fechaNacimiento);
        
        // Foto en miniatura (desde Firebase Storage, base64 o fallback local)
        let fotoSrc = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCIgdmlld0JveD0iMCAwIDQwIDQwIj48Y2lyY2xlIGN4PSIyMCIgY3k9IjIwIiByPSIyMCIgZmlsbD0iI2UwZTBlMCIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LXNpemU9IjE4IiBmaWxsPSIjOTk5IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBkeT0iLjNlbSI+8J+RjDwvdGV4dD48L3N2Zz4=';
        
        if (est.fotoUrl) {
            fotoSrc = est.fotoUrl;
        } else if (est.fotoBase64) {
            fotoSrc = est.fotoBase64;
        } else {
            const fotoLocal = localStorage.getItem(`foto_${est.uid || est.cedula}`);
            if (fotoLocal) {
                try {
                    const datos = JSON.parse(fotoLocal);
                    if (datos && datos.base64) fotoSrc = datos.base64;
                } catch(e) {}
            }
        }

        tr.innerHTML = `
            <td style="text-align:center; font-weight:bold;">${est.orden || est.numero || (index + 1)}</td>
            <td style="text-align:center;">
                <img src="${fotoSrc}" alt="Foto" style="width:40px; height:40px; border-radius:50%; object-fit:cover; border:2px solid #1a3a6b;">
            </td>
            <td>${est.nombre || ''} ${est.apellido || ''}</td>
            <td style="text-align:center;">${est.cedula || 'N/A'}</td>
            <td style="text-align:center;">${edad}</td>
            <td style="text-align:center;">
                <button class="btn-ver no-print" onclick="verDetalleEstudiante('${est.uid || est.cedula}')" style="padding:4px 8px; background:#1a3a6b; color:white; border:none; border-radius:4px; cursor:pointer;">👁️ Ver</button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

// ==========================================
// 5. 🎂 CÁLCULO AUTOMÁTICO DE EDAD
// ==========================================
function calcularEdad(fechaNacimiento) {
    if (!fechaNacimiento) return 'N/A';
    const hoy = new Date();
    const nacimiento = new Date(fechaNacimiento);
    let edad = hoy.getFullYear() - nacimiento.getFullYear();
    const mes = hoy.getMonth() - nacimiento.getMonth();
    if (mes < 0 || (mes === 0 && hoy.getDate() < nacimiento.getDate())) {
        edad--;
    }
    return edad + ' años';
}

// ==========================================
// 6. 📥 EXPORTAR A PDF (html2pdf.js)
// ==========================================
function exportarPDF() {
    const elemento = document.getElementById('tablaContenedor') || document.querySelector('.carta-page');
    if (!elemento) {
        alert('No se encontró la tabla para exportar.');
        return;
    }

    const opt = {
        margin: 0.5,
        filename: `Lista_Estudiantes_${currentGrade}_${currentSection}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true },
        jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' }
    };

    const botones = document.querySelectorAll('.no-print');
    botones.forEach(b => b.style.display = 'none');

    html2pdf().set(opt).from(elemento).save().then(() => {
        botones.forEach(b => b.style.display = '');
    });
}

// ==========================================
// 7. 📊 EXPORTAR A EXCEL (CSV)
// ==========================================
function exportarExcel() {
    if (estudiantesGlobales.length === 0) {
        alert('No hay datos para exportar.');
        return;
    }

    let csvContent = "data:text/csv;charset=utf-8,\uFEFF";
    csvContent += "Nº,Nombre Completo,Cédula,Fecha Nacimiento,Edad,Grado,Sección,Tanda\n";

    estudiantesGlobales.forEach((est, index) => {
        const nombre = `"${(est.nombre || '')} ${(est.apellido || '')}"`;
        const cedula = est.cedula || 'N/A';
        const fecha = est.fechaNacimiento || 'N/A';
        const edad = calcularEdad(est.fechaNacimiento);
        
        csvContent += `${index + 1},${nombre},${cedula},${fecha},${edad},${currentGrade},${currentSection},${currentTanda}\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Lista_Estudiantes_${currentGrade}_${currentSection}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// ==========================================
// 8. 👁️ VER DETALLE DEL ESTUDIANTE
// ==========================================
function verDetalleEstudiante(uid) {
    const estudiante = estudiantesGlobales.find(e => (e.uid || e.cedula) === uid);
    if (!estudiante) return;

    alert(`Detalle del Estudiante:\n\nNombre: ${estudiante.nombre} ${estudiante.apellido}\nCédula: ${estudiante.cedula || 'N/A'}\nFecha Nacimiento: ${estudiante.fechaNacimiento || 'N/A'}\nGrado: ${estudiante.grado}\nSección: ${estudiante.seccion}`);
}

// ==========================================
// 9. 🔄 SINCRONIZACIÓN EN TIEMPO REAL Y FALLBACK
// ==========================================
let intervaloActualizacion = null;

function iniciarSincronizacion() {
    window.addEventListener('firebaseDatosListos', () => {
        console.log("📡 Datos de Firebase listos. Cargando lista inicial...");
        cargarListaEstudiantes();
    });

    window.addEventListener('estudiantesActualizados', (evento) => {
        console.log("🔄 Actualización en tiempo real recibida desde Firebase. Refrescando lista...");
        cargarListaEstudiantes();
    });
    
    window.addEventListener('storage', (e) => {
        if (e.key === 'registrosSigerd' || e.key === 'datosSincronizados' || e.key === 'minerd_session_activa') {
            console.log("🔄 Cambio detectado en storage. Refrescando lista...");
            setTimeout(cargarListaEstudiantes, 500);
        }
    });

    intervaloActualizacion = setInterval(() => {
        if (window.__datosFirebase && window.__datosFirebase.listo) {
            if (document.hasFocus()) {
                cargarListaEstudiantes();
            }
        }
    }, 2000);
}

// ==========================================
// 10. 🚀 INICIALIZACIÓN
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
    console.log("🚀 Inicializando Lista de Estudiantes (Modo Firebase por Cédula)...");
    
    obtenerContextoActual();
    iniciarSincronizacion();
    
    setTimeout(cargarListaEstudiantes, 1000);

    const btnPdf = document.getElementById('btnExportarPDF');
    if (btnPdf) btnPdf.addEventListener('click', exportarPDF);

    const btnExcel = document.getElementById('btnExportarExcel');
    if (btnExcel) btnExcel.addEventListener('click', exportarExcel);
});

window.addEventListener('beforeunload', () => {
    if (intervaloActualizacion) {
        clearInterval(intervaloActualizacion);
    }
});