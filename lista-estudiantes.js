/**
 * ======================================================
 * LISTA DE ESTUDIANTES - MINERD / SIGERD
 * ✅ LECTURA DIRECTA DESDE FIREBASE EN TIEMPO REAL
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

// ==========================================
// 2. FUNCIONES DE OBTENCIÓN DE CONTEXTO
// ==========================================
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
// 3. 📊 CARGAR LISTA DIRECTAMENTE DESDE FIREBASE
// ==========================================
function cargarListaEstudiantes() {
    // Verificar que Firebase ya haya cargado los datos
    if (!window.__datosFirebase || !window.__datosFirebase.listo) {
        console.log("⏳ Esperando conexión con Firebase...");
        return;
    }

    // Obtener todas las listas de todos los docentes
    const todosLosRegistros = Object.values(window.__datosFirebase.estudiantes);
    let estudiantesFiltrados = [];

    const gradoBuscado = normalizarTexto(currentGrade);
    const seccionBuscada = normalizarTexto(currentSection);
    const tandaBuscada = normalizarTexto(currentTanda);

    todosLosRegistros.forEach(registroDocente => {
        const coincideGrado = normalizarTexto(registroDocente.grado) === gradoBuscado;
        const coincideSeccion = normalizarTexto(registroDocente.seccion) === seccionBuscada;
        const coincideTanda = !tandaBuscada || normalizarTexto(registroDocente.tanda) === tandaBuscada;

        if (coincideGrado && coincideSeccion && coincideTanda) {
            // Agregamos los estudiantes, inyectando la cédula del docente por si se necesita
            const listaConDocente = (registroDocente.lista || []).map(est => ({
                ...est,
                cedulaDocente: registroDocente.cedula,
                nombreDocente: registroDocente.nombreDocente
            }));
            estudiantesFiltrados = estudiantesFiltrados.concat(listaConDocente);
        }
    });

    // Mantener el ordenamiento original (por número de lista o como lo tengas)
    estudiantesFiltrados.sort((a, b) => (parseInt(a.orden) || parseInt(a.numero) || 0) - (parseInt(b.orden) || parseInt(b.numero) || 0));
    
    estudiantesGlobales = estudiantesFiltrados;
    renderizarTabla(estudiantesFiltrados);
    
    console.log(`✅ Lista cargada desde Firebase: ${estudiantesFiltrados.length} estudiantes.`);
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
            fotoSrc = est.fotoUrl; // URL de Firebase Storage
        } else if (est.fotoBase64) {
            fotoSrc = est.fotoBase64;
        } else {
            // Fallback a localStorage si existe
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

    // Ocultar botones temporalmente
    const botones = document.querySelectorAll('.no-print');
    botones.forEach(b => b.style.display = 'none');

    html2pdf().set(opt).from(elemento).save().then(() => {
        // Restaurar botones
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

    let csvContent = "data:text/csv;charset=utf-8,\uFEFF"; // BOM para que Excel lea tildes correctamente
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

    // Si tienes un modal avanzado, reemplaza este alert por tu función de modal
    alert(`Detalle del Estudiante:\n\nNombre: ${estudiante.nombre} ${estudiante.apellido}\nCédula: ${estudiante.cedula || 'N/A'}\nFecha Nacimiento: ${estudiante.fechaNacimiento || 'N/A'}\nGrado: ${estudiante.grado}\nSección: ${estudiante.seccion}`);
}

// ==========================================
// 9. 🔄 SINCRONIZACIÓN EN TIEMPO REAL Y FALLBACK
// ==========================================
let intervaloActualizacion = null;

function iniciarSincronizacion() {
    // 1. Escuchar evento de Firebase cuando los datos están listos por primera vez
    window.addEventListener('firebaseDatosListos', () => {
        console.log("📡 Datos de Firebase listos. Cargando lista inicial...");
        cargarListaEstudiantes();
    });

    // 2. Escuchar actualizaciones en tiempo real (cuando el formulario guarda/elimina)
    window.addEventListener('estudiantesActualizados', (evento) => {
        console.log("🔄 Actualización en tiempo real recibida desde Firebase. Refrescando lista...");
        cargarListaEstudiantes();
    });
    
    // 3. Escuchar cambios en localStorage como fallback (por si algún módulo antiguo aún escribe ahí)
    window.addEventListener('storage', (e) => {
        if (e.key === 'registrosSigerd' || e.key === 'datosSincronizados') {
            console.log("🔄 Cambio detectado en localStorage. Refrescando lista...");
            setTimeout(cargarListaEstudiantes, 500);
        }
    });

    // 4. Fallback: Intervalo de 2 segundos para verificar cambios (según memoria del sistema)
    intervaloActualizacion = setInterval(() => {
        if (window.__datosFirebase && window.__datosFirebase.listo) {
            // Verificamos si hay cambios comparando longitudes o hashes simples si fuera necesario
            // Por simplicidad y bajo costo, volvemos a cargar si el foco está en la ventana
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
    console.log("🚀 Inicializando Lista de Estudiantes (Modo Firebase)...");
    
    obtenerContextoActual();
    iniciarSincronizacion();
    
    // Intentar cargar inmediatamente, si Firebase ya está listo, funcionará. Si no, el evento 'firebaseDatosListos' lo hará.
    setTimeout(cargarListaEstudiantes, 1000);

    // Asignar eventos a botones de exportación si existen en tu HTML
    const btnPdf = document.getElementById('btnExportarPDF');
    if (btnPdf) btnPdf.addEventListener('click', exportarPDF);

    const btnExcel = document.getElementById('btnExportarExcel');
    if (btnExcel) btnExcel.addEventListener('click', exportarExcel);
});

// Limpieza al cerrar la pestaña para evitar fugas de memoria
window.addEventListener('beforeunload', () => {
    if (intervaloActualizacion) {
        clearInterval(intervaloActualizacion);
    }
});