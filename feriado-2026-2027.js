/**
 * ======================================================
 * FERiado-2026-2027.js
 * Calendario de Feriados Oficiales - República Dominicana
 * Año Escolar 2026-2027 (Agosto 2026 - Junio 2027)
 * ======================================================
 * Este archivo es requerido por asistencia.html y asistencia.js
 * para bloquear y marcar visualmente los días feriados.
 */

const FERIADOS_2026_2027 = {
    // Año 2026
    '2026-08': [
        { dia: 16, nombre: 'Día de la Restauración de la República' }
    ],
    '2026-09': [
        { dia: 24, nombre: 'Nuestra Señora de las Mercedes' }
    ],
    '2026-11': [
        { dia: 6, nombre: 'Día de la Constitución' }
    ],
    '2026-12': [
        { dia: 25, nombre: 'Navidad' }
    ],
    
    // Año 2027
    '2027-01': [
        { dia: 1, nombre: 'Año Nuevo' },
        { dia: 6, nombre: 'Día de Reyes' },
        { dia: 21, nombre: 'Nuestra Señora de la Altagracia' },
        { dia: 26, nombre: 'Natalicio de Juan Pablo Duarte' }
    ],
    '2027-02': [
        { dia: 27, nombre: 'Día de la Independencia Nacional' }
    ],
    '2027-03': [
        { dia: 25, nombre: 'Jueves Santo (Semana Santa)' },
        { dia: 26, nombre: 'Viernes Santo (Semana Santa)' }
    ],
    '2027-05': [
        { dia: 1, nombre: 'Día del Trabajo' }
    ]
};

/**
 * Obtiene los feriados de un mes y año escolar específico.
 * @param {number} mesIndex - Índice del mes (0 = Agosto, 1 = Septiembre, ..., 10 = Junio)
 * @param {string} anioEscolar - Año escolar en formato "YYYY-YYYY" (ej: "2026-2027")
 * @returns {Array} Array de objetos { dia: number, nombre: string }
 */
function obtenerFeriadosDelMes(mesIndex, anioEscolar) {
    // Validar que el año escolar solicitado sea el correcto
    if (!anioEscolar || anioEscolar !== '2026-2027') {
        console.warn(`⚠️ Año escolar ${anioEscolar} no tiene feriados configurados en este archivo.`);
        return [];
    }

    // Mapeo del índice del mes (0-10) a la clave del objeto FERIADOS_2026_2027
    // 0: Agosto 2026, 1: Septiembre 2026, ..., 4: Diciembre 2026
    // 5: Enero 2027, 6: Febrero 2027, ..., 10: Junio 2027
    const mesesClave = [
        '2026-08', '2026-09', '2026-10', '2026-11', '2026-12',
        '2027-01', '2027-02', '2027-03', '2027-04', '2027-05', '2027-06'
    ];

    const clave = mesesClave[mesIndex];
    if (!clave) {
        console.warn(`⚠️ Índice de mes ${mesIndex} fuera de rango.`);
        return [];
    }

    return FERIADOS_2026_2027[clave] || [];
}

// Exponer la función globalmente para que asistencia.js la detecte automáticamente
window.obtenerFeriadosDelMes = obtenerFeriadosDelMes;

console.log('✅ feriado-2026-2027.js cargado correctamente. Feriados listos para asistencia.js');