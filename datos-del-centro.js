/**
DATOS DEL CENTRO EDUCATIVO - SCRIPT COMPLETO
✅ GUARDADO PERMANENTE en localStorage
✅ BÚSQUEDA EN CASCADA (Provincia -> Municipio -> Paraje)
✅ PERMITE ESCRITURA MANUAL EN TODOS LOS CAMPOS
✅ SIN LÍNEA VERDE EN ZONA/SECTOR
✅ TELÉFONO OBLIGATORIO
✅ NUEVO: FIREBASE (colección "datosCentro", doc = cédula del docente)
✅ NUEVO: NO BLOQUEA AL ABRIR; BLOQUEA AL COMPLETAR EL ÚLTIMO TELÉFONO O AL GUARDAR EN LA NUBE
✅ NUEVO: AUTO-GUARDADO cada 15 s + beforeunload + visibilitychange
✅ NUEVO: BOTÓN "💾 Guardar en la Nube"
✅ NUEVO: BOTÓN "🗑️ Limpiar" TAMBIÉN BORRA EL DOCUMENTO EN FIREBASE (solo esta hoja)
*/
const DatosCentro = (() => {
'use strict';
let currentGrade = 3;
let currentSection = 'A';
let currentSchoolYear = '2025-2026';
let parajeData = [];
let ipUbicacion = null;
let parajeDataNormalized = [];

// ============================================
// UTILIDADES
// ============================================
function normalizar(str) {
    if (!str) return '';
    return str.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}
function escapeHTML(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}
function safeLocalStorageSet(key, value) {
    try {
        localStorage.setItem(key, value);
        return true;
    } catch (e) {
        console.warn('⚠️ No se pudo guardar en localStorage:', e);
        return false;
    }
}
function safeLocalStorageGet(key) {
    try {
        return localStorage.getItem(key);
    } catch (e) {
        console.warn('⚠️ No se pudo leer de localStorage:', e);
        return null;
    }
}

// ============================================
// OBTENER CLAVE PRINCIPAL PARA GUARDAR
// ============================================
function getStorageKey() {
    return 'datos_centro_' + currentGrade + '_' + currentSection;
}

// ============================================
// SINCRONIZACIÓN
// ============================================
function syncData(grade, section, year) {
    if (grade !== undefined && grade >= 1 && grade <= 6) currentGrade = grade;
    if (section !== undefined) currentSection = section;
    if (year !== undefined) currentSchoolYear = year;
    
    document.getElementById('gradeDisplayDC').textContent = getGradeText(currentGrade) + ' Grado';
    document.getElementById('sectionDisplayDC').textContent = 'Sección ' + currentSection;
    document.getElementById('schoolYearDisplayDC').textContent = currentSchoolYear;
    
    safeLocalStorageSet('currentGrade', currentGrade.toString());
    safeLocalStorageSet('currentSection', currentSection);
    safeLocalStorageSet('currentSchoolYear', currentSchoolYear);
    
    cargarDatosCentro();
}
function getGradeText(grade) {
    const texts = { 1: '1er', 2: '2do', 3: '3er', 4: '4to', 5: '5to', 6: '6to' };
    return texts[grade] || '3er';
}

// ============================================
// APLICAR DATOS SINCRONIZADOS
// ============================================
function aplicarDatosSincronizados() {
    try {
        const datosSync = safeLocalStorageGet('datosSincronizados');
        if (!datosSync) return false;
        
        const datos = JSON.parse(datosSync);
        
        if (datos.grado) {
            const gradoMap = {
                'Primer Grado': 1, 'Segundo Grado': 2, 'Tercer Grado': 3,
                'Cuarto Grado': 4, 'Quinto Grado': 5, 'Sexto Grado': 6
            };
            currentGrade = gradoMap[datos.grado] || 3;
            document.getElementById('gradeDisplayDC').textContent = getGradeText(currentGrade) + ' Grado';
        }
        
        if (datos.seccion) {
            currentSection = datos.seccion;
            document.getElementById('sectionDisplayDC').textContent = 'Sección ' + currentSection;
        }
        
        if (datos.anioEscolar) {
            currentSchoolYear = datos.anioEscolar;
            document.getElementById('schoolYearDisplayDC').textContent = currentSchoolYear;
        }
        
        if (datos.regional) {
            const selectRegional = document.getElementById('regional');
            if (selectRegional) {
                selectRegional.value = datos.regional;
                selectRegional.style.borderBottomColor = '#28a745';
            }
        }
        
        if (datos.distrito) {
            const selectDistrito = document.getElementById('distrito');
            if (selectDistrito) {
                selectDistrito.value = datos.distrito;
                selectDistrito.style.borderBottomColor = '#28a745';
            }
        }
        
        if (datos.centroEducativo) {
            safeLocalStorageSet('centroEducativoSincronizado', datos.centroEducativo);
        }
        
        safeLocalStorageSet('currentGrade', currentGrade.toString());
        safeLocalStorageSet('currentSection', currentSection);
        safeLocalStorageSet('currentSchoolYear', currentSchoolYear);
        
        return true;
    } catch (e) {
        console.error('❌ Error aplicando datos sincronizados:', e);
        return false;
    }
}

// ============================================
// CARGAR DATOS DE PARAJES
// ============================================
function cargarDatosParajes() {
    try {
        if (typeof window.parajebarrio !== 'undefined' && Array.isArray(window.parajebarrio)) {
            parajeData = window.parajebarrio;
            
            const vistaUnica = new Map();
            parajeData.forEach(item => {
                const key = `${item["Barrio/Paraje"]}|${item.Provincia}|${item.Municipio}`;
                if (!vistaUnica.has(key)) vistaUnica.set(key, item);
            });
            parajeData = Array.from(vistaUnica.values());
            
            parajeDataNormalized = parajeData.map(item => ({
                ...item,
                _parajeNorm: normalizar(item["Barrio/Paraje"]),
                _municipioNorm: normalizar(item.Municipio),
                _provinciaNorm: normalizar(item.Provincia)
            }));
            
            obtenerUbicacionPorIP();
        } else {
            parajeData = [
                { "Barrio/Paraje": "Los Cartones", "Provincia": "Azua", "Municipio": "Azua" },
                { "Barrio/Paraje": "Guayacanes Adentro", "Provincia": "Valverde", "Municipio": "Laguna Salada" }
            ];
            parajeDataNormalized = parajeData.map(item => ({
                ...item,
                _parajeNorm: normalizar(item["Barrio/Paraje"]),
                _municipioNorm: normalizar(item.Municipio),
                _provinciaNorm: normalizar(item.Provincia)
            }));
        }
    } catch (e) {
        console.error('❌ Error cargando datos de parajes:', e);
        parajeData = [];
        parajeDataNormalized = [];
    }
}

// ============================================
// OBTENER UBICACIÓN POR IP
// ============================================
function obtenerUbicacionPorIP() {
    const cached = sessionStorage.getItem('ipLocation');
    if (cached) {
        try {
            ipUbicacion = JSON.parse(cached);
            actualizarPlaceholderParaje();
            return;
        } catch (e) {}
    }
    fetch('https://ipapi.co/json/')
        .then(response => response.json())
        .then(data => {
            if (data.region) {
                ipUbicacion = { provincia: data.region, ciudad: data.city };
                sessionStorage.setItem('ipLocation', JSON.stringify(ipUbicacion));
                actualizarPlaceholderParaje();
            }
        })
        .catch(() => {});
}
function actualizarPlaceholderParaje() {
    if (ipUbicacion && ipUbicacion.provincia) {
        const parajesEncontrados = parajeDataNormalized.filter(item => 
            item._provinciaNorm === normalizar(ipUbicacion.provincia)
        );
        if (parajesEncontrados.length > 0) {
            const inputParaje = document.getElementById('paraje');
            if (inputParaje && !inputParaje.value) {
                inputParaje.placeholder = `Ej: ${parajesEncontrados[0]["Barrio/Paraje"]}`;
            }
        }
    }
}

// ============================================
// SISTEMA DE BÚSQUEDA EN CASCADA
// ============================================
function obtenerTodasLasProvincias() {
    const provincias = new Set();
    parajeDataNormalized.forEach(item => {
        if (item.Provincia) provincias.add(item.Provincia);
    });
    return Array.from(provincias).sort();
}

function obtenerMunicipiosDeProvincia(provincia) {
    if (!provincia) return [];
    const provinciaNorm = normalizar(provincia);
    const municipios = new Set();
    parajeDataNormalized.forEach(item => {
        if (item._provinciaNorm === provinciaNorm && item.Municipio) {
            municipios.add(item.Municipio);
        }
    });
    return Array.from(municipios).sort();
}

function obtenerParajesDeMunicipio(municipio, provincia) {
    if (!municipio) return [];
    const municipioNorm = normalizar(municipio);
    const provinciaNorm = provincia ? normalizar(provincia) : null;
    
    const parajes = new Set();
    parajeDataNormalized.forEach(item => {
        if (item._municipioNorm === municipioNorm) {
            if (!provinciaNorm || item._provinciaNorm === provinciaNorm) {
                if (item["Barrio/Paraje"]) parajes.add(item["Barrio/Paraje"]);
            }
        }
    });
    return Array.from(parajes).sort();
}

// ============================================
// MOSTRAR SUGERENCIAS
// ============================================
function mostrarSugerencias(contenedorId, items, tipo, input, permitirManual, callback) {
    const contenedor = document.getElementById(contenedorId);
    if (!contenedor) return;

    contenedor.innerHTML = '';
    
    if (items.length === 0 && !permitirManual) {
        contenedor.classList.remove('active');
        return;
    }

    let html = '';

    items.forEach(item => {
        html += `
            <div class="sugerencia-item" data-valor="${escapeHTML(item)}" role="option">
                <span>${escapeHTML(item)}</span>
                <span class="badge-sugerencia">${tipo}</span>
            </div>
        `;
    });
    
    if (permitirManual) {
        html += `
            <div class="sugerencia-item sugerencia-manual" data-manual="true" role="option">
                <span>✏️ Escribir manualmente (no está en la lista)</span>
                <span class="badge-sugerencia">Manual</span>
            </div>
        `;
    }

    contenedor.innerHTML = html;
    contenedor.classList.add('active');
    if (input) input.setAttribute('aria-expanded', 'true');
    
    contenedor.querySelectorAll('.sugerencia-item').forEach(item => {
        item.addEventListener('click', function() {
            if (this.dataset.manual === 'true') {
                if (input) {
                    input.value = '';
                    input.focus();
                    input.style.borderBottomColor = '#f39c12';
                }
                contenedor.classList.remove('active');
                contenedor.innerHTML = '';
                if (input) input.setAttribute('aria-expanded', 'false');
                guardarDatosCentro();
                return;
            }
            
            const valor = this.dataset.valor;
            if (input) {
                input.value = valor;
                input.style.borderBottomColor = '#28a745';
            }
            
            contenedor.classList.remove('active');
            contenedor.innerHTML = '';
            if (input) input.setAttribute('aria-expanded', 'false');
            
            if (callback) callback(valor);
            guardarDatosCentro();
        });
    });
}

// ============================================
// CONFIGURAR CAMPOS DE UBICACIÓN (CASCADA)
// ============================================
function configurarCamposUbicacion() {
    const inputParaje = document.getElementById('paraje');
    const inputMunicipio = document.getElementById('municipio');
    const inputProvincia = document.getElementById('provincia');

    if (!inputParaje || !inputMunicipio || !inputProvincia) return;

    inputProvincia.addEventListener('focus', function() {
        const todasLasProvincias = obtenerTodasLasProvincias();
        mostrarSugerencias(
            'sugerenciasProvincia', 
            todasLasProvincias, 
            'Provincia', 
            inputProvincia, 
            true,
            (provinciaSeleccionada) => {
                if (inputMunicipio.value) {
                    const municipiosValidos = obtenerMunicipiosDeProvincia(provinciaSeleccionada);
                    if (!municipiosValidos.includes(inputMunicipio.value)) {
                        inputMunicipio.value = '';
                        inputMunicipio.style.borderBottomColor = '#000';
                        inputParaje.value = '';
                        inputParaje.style.borderBottomColor = '#000';
                    }
                }
            }
        );
    });

    inputProvincia.addEventListener('input', function() {
        const valor = this.value.trim();
        if (valor.length > 0) {
            const todasLasProvincias = obtenerTodasLasProvincias();
            const filtradas = todasLasProvincias.filter(p => normalizar(p).includes(normalizar(valor)));
            mostrarSugerencias(
                'sugerenciasProvincia', 
                filtradas, 
                'Provincia', 
                inputProvincia, 
                true,
                (provinciaSeleccionada) => {
                    if (inputMunicipio.value) {
                        const municipiosValidos = obtenerMunicipiosDeProvincia(provinciaSeleccionada);
                        if (!municipiosValidos.includes(inputMunicipio.value)) {
                            inputMunicipio.value = '';
                            inputMunicipio.style.borderBottomColor = '#000';
                            inputParaje.value = '';
                            inputParaje.style.borderBottomColor = '#000';
                        }
                    }
                }
            );
        } else {
            const contenedor = document.getElementById('sugerenciasProvincia');
            if (contenedor) {
                contenedor.classList.remove('active');
                contenedor.innerHTML = '';
            }
        }
        guardarDatosCentro();
    });

    inputMunicipio.addEventListener('focus', function() {
        const provincia = inputProvincia.value.trim();
        if (provincia) {
            const municipios = obtenerMunicipiosDeProvincia(provincia);
            mostrarSugerencias(
                'sugerenciasMunicipio', 
                municipios, 
                'Municipio', 
                inputMunicipio, 
                true,
                (municipioSeleccionado) => {
                    if (inputParaje.value) {
                        const parajesValidos = obtenerParajesDeMunicipio(municipioSeleccionado, provincia);
                        if (!parajesValidos.includes(inputParaje.value)) {
                            inputParaje.value = '';
                            inputParaje.style.borderBottomColor = '#000';
                        }
                    }
                }
            );
        } else {
            const todosLosMunicipios = [...new Set(parajeDataNormalized.map(item => item.Municipio))].sort();
            mostrarSugerencias(
                'sugerenciasMunicipio', 
                todosLosMunicipios, 
                'Municipio', 
                inputMunicipio, 
                true,
                () => {}
            );
        }
    });

    inputMunicipio.addEventListener('input', function() {
        const valor = this.value.trim();
        const provincia = inputProvincia.value.trim();
        
        if (valor.length > 0) {
            let municipios;
            if (provincia) {
                municipios = obtenerMunicipiosDeProvincia(provincia).filter(m => 
                    normalizar(m).includes(normalizar(valor))
                );
            } else {
                municipios = [...new Set(parajeDataNormalized.map(item => item.Municipio))]
                    .filter(m => normalizar(m).includes(normalizar(valor)))
                    .sort();
            }
            
            mostrarSugerencias(
                'sugerenciasMunicipio', 
                municipios, 
                'Municipio', 
                inputMunicipio, 
                true,
                (municipioSeleccionado) => {
                    if (inputParaje.value) {
                        const parajesValidos = obtenerParajesDeMunicipio(municipioSeleccionado, provincia);
                        if (!parajesValidos.includes(inputParaje.value)) {
                            inputParaje.value = '';
                            inputParaje.style.borderBottomColor = '#000';
                        }
                    }
                }
            );
        } else {
            const contenedor = document.getElementById('sugerenciasMunicipio');
            if (contenedor) {
                contenedor.classList.remove('active');
                contenedor.innerHTML = '';
            }
        }
        guardarDatosCentro();
    });

    inputParaje.addEventListener('focus', function() {
        const municipio = inputMunicipio.value.trim();
        const provincia = inputProvincia.value.trim();
        
        if (municipio) {
            const parajes = obtenerParajesDeMunicipio(municipio, provincia);
            mostrarSugerencias(
                'sugerenciasParaje', 
                parajes, 
                'Paraje', 
                inputParaje, 
                true,
                () => {}
            );
        } else {
            const todosLosParajes = [...new Set(parajeDataNormalized.map(item => item["Barrio/Paraje"]))].sort();
            mostrarSugerencias(
                'sugerenciasParaje', 
                todosLosParajes, 
                'Paraje', 
                inputParaje, 
                true,
                () => {}
            );
        }
    });

    inputParaje.addEventListener('input', function() {
        const valor = this.value.trim();
        const municipio = inputMunicipio.value.trim();
        const provincia = inputProvincia.value.trim();
        
        if (valor.length > 0) {
            let parajes;
            if (municipio) {
                parajes = obtenerParajesDeMunicipio(municipio, provincia).filter(p => 
                    normalizar(p).includes(normalizar(valor))
                );
            } else {
                parajes = [...new Set(parajeDataNormalized.map(item => item["Barrio/Paraje"]))]
                    .filter(p => normalizar(p).includes(normalizar(valor)))
                    .sort();
            }
            
            mostrarSugerencias(
                'sugerenciasParaje', 
                parajes, 
                'Paraje', 
                inputParaje, 
                true,
                () => {}
            );
        } else {
            const contenedor = document.getElementById('sugerenciasParaje');
            if (contenedor) {
                contenedor.classList.remove('active');
                contenedor.innerHTML = '';
            }
        }
        guardarDatosCentro();
    });

    [inputParaje, inputMunicipio, inputProvincia].forEach(input => {
        input.addEventListener('blur', function() {
            if (this.value.trim()) {
                this.value = this.value.toUpperCase();
            }
            guardarDatosCentro();
        });

        document.addEventListener('click', function(e) {
            if (!e.target.closest('.form-group-dc:has(#' + input.id + ')')) {
                const contenedorId = 'sugerencias' + input.id.charAt(0).toUpperCase() + input.id.slice(1);
                const contenedor = document.getElementById(contenedorId);
                if (contenedor) {
                    contenedor.classList.remove('active');
                    contenedor.innerHTML = '';
                }
                input.setAttribute('aria-expanded', 'false');
            }
        });

        input.addEventListener('keydown', function(e) {
            if (e.key === 'Escape') {
                const contenedorId = 'sugerencias' + input.id.charAt(0).toUpperCase() + input.id.slice(1);
                const contenedor = document.getElementById(contenedorId);
                if (contenedor) {
                    contenedor.classList.remove('active');
                    contenedor.innerHTML = '';
                }
                input.setAttribute('aria-expanded', 'false');
            }
        });
    });
}

// ============================================
// CONFIGURAR MAYÚSCULAS (OTROS CAMPOS)
// ============================================
function configurarMayusculas() {
    document.querySelectorAll('.value-input-dc, .value-input-full-dc').forEach(function(input) {
        if (input.id === 'paraje' || input.id === 'provincia' || input.id === 'municipio') {
            return;
        }
        input.addEventListener('input', function() {
            if (this.type !== 'email' && this.type !== 'tel') {
                this.value = this.value.toUpperCase();
                guardarDatosCentro();
            }
        });
        input.addEventListener('blur', function() {
            if (this.type !== 'email' && this.type !== 'tel') {
                this.value = this.value.toUpperCase();
                guardarDatosCentro();
            }
        });
    });
}

// ============================================
// VALIDACIONES
// ============================================
function configurarValidacionCorreo() {
    document.querySelectorAll('input[type="email"]').forEach(function(input) {
        input.addEventListener('blur', function() {
            validarCorreo(this);
            guardarDatosCentro();
        });
    });
}
function validarCorreo(input) {
    const valor = input.value.trim();
    if (valor === '') {
        input.style.borderBottomColor = '#000';
        return true;
    }
    const regex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (regex.test(valor)) {
        input.style.borderBottomColor = '#28a745';
        return true;
    } else {
        input.style.borderBottomColor = '#dc3545';
        mostrarMensaje('❌ Correo electrónico inválido', 'error');
        return false;
    }
}

function configurarValidacionTelefono() {
    document.querySelectorAll('input[type="tel"]').forEach(function(input) {
        input.addEventListener('input', function(e) {
            formatearTelefono(this, e);
            guardarDatosCentro();
        });
        input.addEventListener('blur', function() {
            validarTelefono(this);
            guardarDatosCentro();
        });
        input.addEventListener('keypress', function(e) {
            if (e.which < 48 || e.which > 57) {
                e.preventDefault();
            }
        });
    });
}
function formatearTelefono(input, event) {
    let valor = input.value.replace(/\D/g, '');
    if (valor.length > 10) valor = valor.substring(0, 10);
    if (valor.length > 3 && valor.length <= 6) {
        valor = valor.substring(0, 3) + '-' + valor.substring(3);
    } else if (valor.length > 6) {
        valor = valor.substring(0, 3) + '-' + valor.substring(3, 6) + '-' + valor.substring(6, 10);
    }
    input.value = valor;
}
function validarTelefono(input) {
    const valor = input.value.trim();
    if (valor === '') {
        input.style.borderBottomColor = '#000';
        return true;
    }
    const regex = /^(809|829|849)-[0-9]{3}-[0-9]{4}$/;
    if (regex.test(valor)) {
        input.style.borderBottomColor = '#28a745';
        return true;
    } else {
        input.style.borderBottomColor = '#dc3545';
        mostrarMensaje('❌ Teléfono inválido. Debe ser: 809-000-0000, 829-000-0000 o 849-000-0000', 'error');
        return false;
    }
}

// ============================================
// RADIO BUTTONS Y SELECTS
// ============================================
function configurarRadioButtons() {
    document.querySelectorAll('#zonaGroupDC input[type="radio"], #sectorGroupDC input[type="radio"]').forEach(function(radio) {
        radio.addEventListener('change', function() {
            if (this.checked) {
                guardarDatosCentro();
            }
        });
    });
}

function configurarSelects() {
    document.querySelectorAll('.value-select-dc').forEach(function(select) {
        select.addEventListener('change', function() {
            if (this.value) {
                this.style.borderBottomColor = '#28a745';
                this.style.borderBottomWidth = '2px';
            } else {
                this.style.borderBottomColor = '#000';
                this.style.borderBottomWidth = '1px';
            }
            guardarDatosCentro();
        });
    });
}

// ============================================
// GUARDAR Y CARGAR (LOCAL)
// ============================================
function guardarDatosCentro() {
    const datos = {};
    document.querySelectorAll('.value-input-dc, .value-input-full-dc, .value-select-dc').forEach(function(input) {
        if (input.id) datos[input.id] = input.value;
    });
    
    const zonaSeleccionada = document.querySelector('#zonaGroupDC input[type="radio"]:checked');
    if (zonaSeleccionada) datos['zona'] = zonaSeleccionada.value;
    
    const sectorSeleccionado = document.querySelector('#sectorGroupDC input[type="radio"]:checked');
    if (sectorSeleccionado) datos['sector'] = sectorSeleccionado.value;
    
    const key = getStorageKey();
    safeLocalStorageSet(key, JSON.stringify(datos));
    safeLocalStorageSet('datos_centro_respaldo', JSON.stringify(datos));
    const cedulaSesion = leerCedulaSesionLocal();
    if (cedulaSesion) safeLocalStorageSet('datos_centro_propietario', cedulaSesion);
}

function cargarDatosCentro() {
    const key = getStorageKey();
    let saved = safeLocalStorageGet(key);
    
    if (!saved) {
        saved = safeLocalStorageGet('datos_centro_respaldo');
        if (saved) safeLocalStorageSet(key, saved);
    }
    
    if (!saved) return;
    
    try {
        const datos = JSON.parse(saved);
        
        for (const id in datos) {
            if (id === 'zona' || id === 'sector') continue;
            const el = document.getElementById(id);
            if (el) {
                el.value = datos[id];
                
                if (el.id === 'municipio' || el.id === 'provincia' || el.id === 'paraje') {
                    if (el.value.trim()) el.style.borderBottomColor = '#f39c12';
                }
                if (el.type === 'email') validarCorreo(el);
                else if (el.type === 'tel') validarTelefono(el);
                else if (el.tagName === 'SELECT' && el.value) {
                    el.style.borderBottomColor = '#28a745';
                }
            }
        }
        
        if (datos.zona) {
            const radioZona = document.querySelector('#zonaGroupDC input[type="radio"][value="' + datos.zona + '"]');
            if (radioZona) {
                radioZona.checked = true;
            }
        }
        
        if (datos.sector) {
            const radioSector = document.querySelector('#sectorGroupDC input[type="radio"][value="' + datos.sector + '"]');
            if (radioSector) {
                radioSector.checked = true;
            }
        }
    } catch(e) {
        console.error('❌ Error cargando datos:', e);
    }
}

// ============================================
// AISLAMIENTO POR DOCENTE (localStorage compartido)
// ============================================
function leerCedulaSesionLocal() {
    try {
        const raw = safeLocalStorageGet('minerd_usuario_activo');
        if (raw) { const u = JSON.parse(raw); if (u && u.cedula) return String(u.cedula).trim().replace(/\s+/g, '').toUpperCase(); }
        const syncRaw = safeLocalStorageGet('datosSincronizados');
        if (syncRaw) { const d = JSON.parse(syncRaw); if (d && d.cedula) return String(d.cedula).trim().replace(/\s+/g, '').toUpperCase(); }
        const ss = sessionStorage.getItem('minerd_session_activa');
        if (ss) { const s = JSON.parse(ss); if (s && s.cedula) return String(s.cedula).trim().replace(/\s+/g, '').toUpperCase(); }
    } catch (e) {}
    return null;
}

// Si el docente actual es distinto al que guardó los datos locales,
// borra las claves datos_centro_* y limpia el formulario antes de cargar.
function verificarPropietarioLocal(cedula) {
    if (!cedula) return;
    const propietario = safeLocalStorageGet('datos_centro_propietario');
    if (propietario === cedula) return;
    if (propietario) {
        try {
            const claves = [];
            for (let i = 0; i < localStorage.length; i++) {
                const k = localStorage.key(i);
                if (k && k.indexOf('datos_centro_') === 0) claves.push(k);
            }
            claves.forEach(k => localStorage.removeItem(k));
        } catch (e) {}
        document.querySelectorAll('.value-input-dc, .value-input-full-dc, .value-select-dc').forEach(function (input) {
            input.value = '';
            input.style.borderBottomColor = '#000';
        });
        document.querySelectorAll('#zonaGroupDC input[type="radio"], #sectorGroupDC input[type="radio"]').forEach(function (radio) {
            radio.checked = false;
        });
        console.log('🧹 Cambio de docente detectado: datos locales del docente anterior eliminados.');
    }
    safeLocalStorageSet('datos_centro_propietario', cedula);
}

// ============================================
// VALIDAR - CON TELÉFONO OBLIGATORIO
// ============================================
function validarDatosCentro() {
    let todoValido = true;
    const errores = [];
    
    guardarDatosCentro();
    
    const inputTelefono = document.getElementById('telefono');
    if (inputTelefono) {
        const telefonoValor = inputTelefono.value.trim();
        if (telefonoValor === '') {
            inputTelefono.style.borderBottomColor = '#dc3545';
            inputTelefono.style.borderBottomWidth = '2px';
            todoValido = false;
            errores.push('El teléfono es obligatorio');
        } else if (!validarTelefono(inputTelefono)) {
            todoValido = false;
            errores.push('Teléfono inválido');
        } else {
            inputTelefono.style.borderBottomColor = '#28a745';
            inputTelefono.style.borderBottomWidth = '2px';
        }
    }
    
    document.querySelectorAll('input[type="email"]').forEach(function(input) {
        if (input.value.trim() !== '' && !validarCorreo(input)) {
            todoValido = false;
            errores.push('Correo inválido');
        }
    });
    
    document.querySelectorAll('input[type="tel"]').forEach(function(input) {
        if (input.id !== 'telefono' && input.value.trim() !== '' && !validarTelefono(input)) {
            todoValido = false;
            errores.push('Teléfono inválido');
        }
    });
    
    document.querySelectorAll('.value-select-dc').forEach(function(select) {
        if (select.value === '') {
            select.style.borderBottomColor = '#dc3545';
            todoValido = false;
        } else {
            select.style.borderBottomColor = '#28a745';
        }
    });
    
    if (!document.getElementById('paraje')?.value.trim()) {
        todoValido = false;
        errores.push('Escriba un paraje/barrio');
    }
    if (!document.getElementById('municipio')?.value.trim()) {
        todoValido = false;
        errores.push('Escriba o seleccione un municipio');
    }
    if (!document.getElementById('provincia')?.value.trim()) {
        todoValido = false;
        errores.push('Escriba o seleccione una provincia');
    }
    if (!document.querySelector('#zonaGroupDC input[type="radio"]:checked')) {
        todoValido = false;
        errores.push('Seleccione una Zona');
    }
    if (!document.querySelector('#sectorGroupDC input[type="radio"]:checked')) {
        todoValido = false;
        errores.push('Seleccione un Sector');
    }
    
    guardarDatosCentro();
    
    if (todoValido) {
        mostrarMensaje('✅ ¡Todos los campos son válidos! Datos guardados permanentemente.', 'success');
    } else if (errores.length > 0) {
        mostrarMensaje('⚠️ ' + errores.join(' • '), 'error');
    }
    
    return todoValido;
}

// ============================================
// LIMPIAR
// ============================================
function limpiarDatosCentro() {
    if (!confirm('¿Está seguro que desea limpiar todos los campos?')) return;
    
    document.querySelectorAll('.value-input-dc, .value-input-full-dc, .value-select-dc').forEach(function(input) {
        input.value = '';
        input.style.borderBottomColor = '#000';
    });
    
    document.querySelectorAll('#zonaGroupDC input[type="radio"], #sectorGroupDC input[type="radio"]').forEach(function(radio) {
        radio.checked = false;
    });
    
    document.querySelectorAll('.form-row-dc').forEach(function(row) {
        row.style.borderBottom = 'none';
    });
    
    ['sugerenciasMunicipio', 'sugerenciasProvincia', 'sugerenciasParaje'].forEach(id => {
        const el = document.getElementById(id);
        if (el) { el.classList.remove('active'); el.innerHTML = ''; }
    });
    
    try {
        localStorage.removeItem(getStorageKey());
        localStorage.removeItem('datos_centro_respaldo');
    } catch (e) {}
    
    mostrarMensaje('✅ Todos los campos han sido limpiados.', 'info');
}

function printPage() {
    window.print();
}

// ============================================
// ESTADO ACTUAL (para la integración Firebase)
// ============================================
function getEstadoActual() {
    return { grado: currentGrade, seccion: currentSection, anioEscolar: currentSchoolYear };
}

// ============================================
// MENSAJES
// ============================================
function mostrarMensaje(mensaje, tipo) {
    const div = document.createElement('div');
    div.className = 'mensaje-flotante-dc';
    div.textContent = mensaje;
    div.setAttribute('role', 'alert');
    div.style.cssText = 'position: fixed; top: 20px; left: 50%; transform: translateX(-50%); padding: 12px 24px; border-radius: 8px; font-family: "Times New Roman", serif; font-size: 11pt; font-weight: bold; z-index: 10000; box-shadow: 0 4px 15px rgba(0,0,0,0.2); max-width: 90%; text-align: center; animation: slideDown 0.3s ease;';
    
    if (tipo === 'error') {
        div.style.background = '#f8d7da'; div.style.border = '3px solid #dc3545'; div.style.color = '#721c24';
    } else if (tipo === 'success') {
        div.style.background = '#d4edda'; div.style.border = '3px solid #28a745'; div.style.color = '#155724';
    } else {
        div.style.background = '#d1ecf1'; div.style.border = '3px solid #17a2b8'; div.style.color = '#0c5460';
    }
    
    document.body.appendChild(div);
    
    setTimeout(function() {
        if (div) {
            div.style.opacity = '0';
            div.style.transition = 'opacity 0.3s ease';
            setTimeout(function() { div.remove(); }, 300);
        }
    }, 4000);
}

// ============================================
// INICIALIZACIÓN
// ============================================
function init() {
    cargarDatosParajes();
    configurarCamposUbicacion(); 
    configurarMayusculas();
    configurarValidacionCorreo();
    configurarValidacionTelefono();
    configurarRadioButtons();
    configurarSelects();
    
    const savedGrade = safeLocalStorageGet('currentGrade') || '3';
    const savedSection = safeLocalStorageGet('currentSection') || 'A';
    const savedYear = safeLocalStorageGet('currentSchoolYear') || '2025-2026';
    
    currentGrade = parseInt(savedGrade);
    currentSection = savedSection;
    currentSchoolYear = savedYear;
    
    document.getElementById('gradeDisplayDC').textContent = getGradeText(currentGrade) + ' Grado';
    document.getElementById('sectionDisplayDC').textContent = 'Sección ' + currentSection;
    document.getElementById('schoolYearDisplayDC').textContent = currentSchoolYear;
    
    verificarPropietarioLocal(leerCedulaSesionLocal());
    cargarDatosCentro();
    aplicarDatosSincronizados();
    
    setTimeout(() => {
        guardarDatosCentro();
    }, 500);
}

return {
    syncData,
    aplicarDatosSincronizados,
    validarDatosCentro,
    limpiarDatosCentro,
    printPage,
    init,
    validarCorreo,
    validarTelefono,
    mostrarMensaje,
    getEstadoActual,
    verificarPropietarioLocal
};
})();

window.DatosCentro = DatosCentro;
window.syncData = DatosCentro.syncData;
window.aplicarDatosSincronizados = DatosCentro.aplicarDatosSincronizados;
window.validarDatosCentro = DatosCentro.validarDatosCentro;
window.limpiarDatosCentro = DatosCentro.limpiarDatosCentro;
window.printPage = DatosCentro.printPage;
// Helpers expuestos para que la IIFE de Firebase pueda usarlos
window.validarCorreo = DatosCentro.validarCorreo;
window.validarTelefono = DatosCentro.validarTelefono;
window.mostrarMensaje = DatosCentro.mostrarMensaje;

document.addEventListener('DOMContentLoaded', function() {
    DatosCentro.init();
});

// ========================================================================
// SINCRONIZACIÓN DE PROVINCIA, MUNICIPIO Y TELÉFONO CON EL BOLETÍN
// ========================================================================
(function() {
    'use strict';
    const CLAVE_SYNC_BOLETIN = 'datos_centro_para_boletin';

    function obtenerTelefonoCentro() {
        const tels = document.querySelectorAll('input[type="tel"]');
        return (tels.length > 0) ? tels[0].value.trim() : '';
    }

    function sincronizarConBoletin() {
        const provincia = document.getElementById('provincia') ? document.getElementById('provincia').value.trim() : '';
        const municipio = document.getElementById('municipio') ? document.getElementById('municipio').value.trim() : '';
        const telefono  = obtenerTelefonoCentro();

        if (!provincia && !municipio && !telefono) return;

        const datosParaBoletin = {
            provincia: provincia,
            municipio: municipio,
            telefono: telefono,
            actualizado: new Date().toISOString()
        };

        try {
            localStorage.setItem(CLAVE_SYNC_BOLETIN, JSON.stringify(datosParaBoletin));
        } catch (e) {}
    }

    function initSyncBoletin() {
        ['provincia', 'municipio'].forEach(function(id) {
            const el = document.getElementById(id);
            if (el) {
                el.addEventListener('blur', sincronizarConBoletin);
                el.addEventListener('change', sincronizarConBoletin);
            }
        });

        const tels = document.querySelectorAll('input[type="tel"]');
        if (tels.length > 0) {
            tels[0].addEventListener('blur', sincronizarConBoletin);
            tels[0].addEventListener('change', sincronizarConBoletin);
            tels[0].addEventListener('input', sincronizarConBoletin);
        }

        setTimeout(sincronizarConBoletin, 1200);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initSyncBoletin);
    } else {
        initSyncBoletin();
    }
})();

// ========================================================================
// 🆕 INTEGRACIÓN CON FIREBASE (datosCentro)
// - NO bloquea al abrir (si existe: carga los datos, deja editable)
// - BLOQUEA (solo lectura) cuando:
//     a) el docente termina de llenar el ÚLTIMO teléfono (#telefonoDirector)
//        y todos los campos requeridos están completos; o
//     b) pulsa "💾 Guardar en la Nube"
// - 🗑️ Limpiar también BORRA el documento datosCentro/{cedula} (solo esta hoja)
//   y vuelve a habilitar el formulario para que el docente pueda re-capturar.
// - Auto-guardado cada 15 s (solo crea si el doc no existe y el formulario está completo; no sobrescribe).
// - 💾 Guardar en la Nube: si el doc ya existe, FUSIONA los datos viejos con los nuevos y actualiza.
// - Guarda en beforeunload / visibilitychange si hay cambios pendientes.
// ========================================================================
(function () {
    'use strict';

    const COLECCION = 'datosCentro';
    let _cedulaDocente = null;
    let _nombreDocente = 'DOCENTE';
    let _documentoYaExiste = false;
    let _bloqueadoPorGuardado = false;   // true cuando ya se bloqueó (solo lectura)
    let _timerAutoGuardado = null;
    let _datosModificados = false;
    let _cargandoDesdeFirebase = false;

    // ---------- Normalizar cédula (sin espacios, mayúsculas; guiones se conservan) ----------
    function normalizarCedula(cedula) {
        if (!cedula) return '';
        return String(cedula)
            .trim()
            .replace(/\s+/g, '')
            .toUpperCase();
    }

    // ---------- Leer cédula del docente logueado (SOLO sesión real, nunca adivinar) ----------
    function obtenerCedulaDocente() {
        // Diagnóstico: si las fuentes de sesión se contradicen, el login no
        // está sobrescribiendo la sesión al cambiar de usuario.
        try {
            const vistas = {};
            ['minerd_usuario_activo', 'datosSincronizados'].forEach(k => {
                const raw = localStorage.getItem(k);
                if (raw) { const d = JSON.parse(raw); if (d && d.cedula) vistas[k] = normalizarCedula(d.cedula); }
            });
            const ss = sessionStorage.getItem('minerd_session_activa');
            if (ss) { const s = JSON.parse(ss); if (s && s.cedula) vistas['minerd_session_activa'] = normalizarCedula(s.cedula); }
            const distintas = [...new Set(Object.values(vistas))];
            if (distintas.length > 1) {
                console.error('🚨 LAS FUENTES DE SESIÓN TIENEN CÉDULAS DISTINTAS (el login no está actualizando la sesión):', vistas);
            }
        } catch (e) {}

        const fuentes = [
            {
                nombre: 'minerd_usuario_activo',
                tipo: 'localStorage',
                clave: 'cedula'
            },
            {
                nombre: 'datosSincronizados',
                tipo: 'localStorage',
                clave: 'cedula'
            },
            {
                nombre: 'minerd_session_activa',
                tipo: 'sessionStorage',
                clave: 'cedula'
            }
        ];

        for (const fuente of fuentes) {
            try {
                const raw = fuente.tipo === 'localStorage'
                    ? localStorage.getItem(fuente.nombre)
                    : sessionStorage.getItem(fuente.nombre);

                if (!raw) continue;

                const data = JSON.parse(raw);
                const cedula = data?.[fuente.clave];

                if (cedula) {
                    const cedulaNorm = normalizarCedula(cedula);
                    console.log(
                        '🪪 Cédula real detectada desde:',
                        fuente.nombre,
                        '→',
                        cedulaNorm
                    );
                    return cedulaNorm;
                }
            } catch (e) {
                console.warn('⚠️ Error leyendo', fuente.nombre, e);
            }
        }

        // También puedes leer una variable global de sesión si el login la guarda ahí
        try {
            if (window.usuarioActual?.cedula) {
                const cedulaNorm = normalizarCedula(window.usuarioActual.cedula);
                console.log('🪪 Cédula real detectada desde window.usuarioActual:', cedulaNorm);
                return cedulaNorm;
            }

            if (window.sesionDocente?.cedula) {
                const cedulaNorm = normalizarCedula(window.sesionDocente.cedula);
                console.log('🪪 Cédula real detectada desde window.sesionDocente:', cedulaNorm);
                return cedulaNorm;
            }
        } catch (e) {
            console.warn('⚠️ Error leyendo sesión global:', e);
        }

        console.error('❌ NO se detectó una cédula real del docente. No se consultará datosCentro.');
        return null;
    }

    // ---------- Leer nombre del docente ----------
    function obtenerNombreDocente() {
        try {
            const raw = localStorage.getItem('minerd_usuario_activo');
            if (raw) {
                const u = JSON.parse(raw);
                if (u && u.nombre) return String(u.nombre).trim().toUpperCase();
            }
            const syncRaw = localStorage.getItem('datosSincronizados');
            if (syncRaw) {
                const d = JSON.parse(syncRaw);
                if (d && d.nombreDocente) return String(d.nombreDocente).trim().toUpperCase();
                if (d && d.nombre) return String(d.nombre).trim().toUpperCase();
            }
            const ss = sessionStorage.getItem('minerd_session_activa');
            if (ss) {
                const s = JSON.parse(ss);
                if (s && s.nombre) return String(s.nombre).trim().toUpperCase();
            }
            const cedula = obtenerCedulaDocente();
            if (cedula && window.__datosFirebase) {
                const cod = (window.__datosFirebase.codigos || []).find(c => normalizarCedula(c.cedula) === cedula);
                if (cod && cod.nombre) return String(cod.nombre).trim().toUpperCase();
                const con = (window.__datosFirebase.contrasenas || []).find(c => normalizarCedula(c.cedula) === cedula);
                if (con && con.nombre) return String(con.nombre).trim().toUpperCase();
            }
        } catch (e) {}
        return 'DOCENTE';
    }

    function pintarInfoDocente() {
        const el = document.getElementById('docenteInfoDC');
        if (!el) return;
        if (_cedulaDocente) {
            el.textContent = `👨‍🏫 ${_nombreDocente} · ${_cedulaDocente}`;
            el.title = `Docente: ${_nombreDocente} — Cédula: ${_cedulaDocente}`;
        } else {
            el.textContent = '👨‍🏫 Sesión no detectada';
        }
    }

    // ---------- Recolectar datos del formulario ----------
    function recolectarDatosFormulario() {
        const datos = {};
        document.querySelectorAll('.value-input-dc, .value-input-full-dc, .value-select-dc').forEach(function (el) {
            if (el.id) datos[el.id] = el.value;
        });
        const zonaSel = document.querySelector('#zonaGroupDC input[type="radio"]:checked');
        datos.zona = zonaSel ? zonaSel.value : '';
        const sectorSel = document.querySelector('#sectorGroupDC input[type="radio"]:checked');
        datos.sector = sectorSel ? sectorSel.value : '';
        return datos;
    }

    // ---------- Aplicar datos de Firebase al formulario ----------
    function aplicarDatosFormulario(datos) {
        if (!datos) return;
        _cargandoDesdeFirebase = true;
        try {
            Object.keys(datos).forEach(function (id) {
                if (id === 'zona' || id === 'sector') return;
                const el = document.getElementById(id);
                if (el) {
                    el.value = datos[id] || '';
                    
                    // ✅ CORREOS
                    if (el.type === 'email' && typeof validarCorreo === 'function') {
                        validarCorreo(el);
                    }
                    // ✅ TELÉFONOS
                    else if (el.type === 'tel' && typeof validarTelefono === 'function') {
                        validarTelefono(el);
                    }
                    // ✅ SELECTS (regional y distrito)
                    else if (el.tagName === 'SELECT') {
                        el.value = datos[id] || '';
                        if (el.value) {
                            el.style.borderBottomColor = '#28a745';
                            el.style.borderBottomWidth = '2px';
                        }
                    }
                    // ✅ INPUTS DE TEXTO NORMALES (director, apoyo, dirección, etc.)
                    else {
                        if (el.value.trim()) {
                            el.style.borderBottomColor = '#f39c12';
                        }
                    }
                }
            });
            if (datos.zona) {
                const r = document.querySelector('#zonaGroupDC input[type="radio"][value="' + datos.zona + '"]');
                if (r) r.checked = true;
            }
            if (datos.sector) {
                const r = document.querySelector('#sectorGroupDC input[type="radio"][value="' + datos.sector + '"]');
                if (r) r.checked = true;
            }
        } finally {
            setTimeout(function () { _cargandoDesdeFirebase = false; }, 100);
        }
    }

    // ---------- Bloquear / desbloquear formulario ----------
    function bloquearFormulario(bloquear) {
        document.querySelectorAll('.value-input-dc, .value-input-full-dc, .value-select-dc').forEach(function (el) {
            el.disabled = !!bloquear;
        });
        document.querySelectorAll('#zonaGroupDC input[type="radio"], #sectorGroupDC input[type="radio"]').forEach(function (r) {
            r.disabled = !!bloquear;
        });
        const btn = document.getElementById('btnGuardarNubeCentro');
        if (btn) {
            btn.disabled = !!bloquear;
            btn.innerHTML = bloquear ? '🔒 Guardado en la Nube' : '💾 Guardar en la Nube';
            btn.title = bloquear ? 'Datos guardados en la nube (solo lectura). Use 🗑️ Limpiar para editar.' : 'Guardar datos del centro en Firebase.';
        }
        _bloqueadoPorGuardado = !!bloquear;
    }

    // ---------- ¿Están todos los campos requeridos completos? ----------
    function formularioCompleto() {
        // Requeridos: teléfono (obligatorio), email, dirección, paraje, municipio, provincia,
        // zona, sector, regional, distrito, apoyo, director, correoDirector, telefonoDirector
        const getVal = id => {
            const el = document.getElementById(id);
            return el ? String(el.value || '').trim() : '';
        };
        const zona = document.querySelector('#zonaGroupDC input[type="radio"]:checked');
        const sector = document.querySelector('#sectorGroupDC input[type="radio"]:checked');
        const requeridos = [
            'correo','telefono','direccion','paraje','municipio','provincia',
            'regional','distrito','apoyo','director','correoDirector','telefonoDirector'
        ];
        for (const id of requeridos) {
            if (getVal(id) === '') return false;
        }
        if (!zona || !sector) return false;
        // Validar formato correos y teléfonos
        const correos = ['correo', 'correoDirector'].map(getVal);
        const telRe = /^(809|829|849)-[0-9]{3}-[0-9]{4}$/;
        const correoRe = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
        for (const c of correos) { if (!correoRe.test(c)) return false; }
        if (!telRe.test(getVal('telefono'))) return false;
        if (!telRe.test(getVal('telefonoDirector'))) return false;
        return true;
    }

    // ---------- LEER AUTOMÁTICAMENTE DESDE LA PORTADA ----------
    function aplicarDatosDePortada() {
        try {
            // 📖 Leer los datos de la portada desde window.__datosFirebase
            if (!window.__datosFirebase || !window.__datosFirebase.portadas) return;
            
            const portadas = window.__datosFirebase.portadas;
            if (!Array.isArray(portadas)) return;
            
            // Buscar la portada del docente actual (cédula normalizada en ambos lados)
            const miPortada = portadas.find(p => {
                return normalizarCedula(p.cedulaDocente) === normalizarCedula(_cedulaDocente);
            });
            
            if (!miPortada) return;
            
            // ✅ Si encuentra, poner la REGIONAL automáticamente
            if (miPortada.regional) {
                const elRegional = document.getElementById('regional');
                if (elRegional && !elRegional.value.trim()) {
                    elRegional.value = miPortada.regional;
                    elRegional.style.borderBottomColor = '#28a745';
                    elRegional.style.borderBottomWidth = '2px';
                }
            }
            
            // ✅ Poner el DISTRITO automáticamente
            if (miPortada.distrito) {
                const elDistrito = document.getElementById('distrito');
                if (elDistrito && !elDistrito.value.trim()) {
                    elDistrito.value = miPortada.distrito;
                    elDistrito.style.borderBottomColor = '#28a745';
                    elDistrito.style.borderBottomWidth = '2px';
                }
            }
            
            console.log('📋 Datos de portada aplicados automáticamente:', miPortada.regional, miPortada.distrito);
            
        } catch (e) {
            console.warn('⚠️ Error aplicando datos de portada:', e);
        }
    }

    // ---------- Leer de Firebase: ¿existe? (NO bloquea al abrir) ----------
    async function cargarDesdeFirebase() {
        if (!window.db || !window.getDoc || !window.doc) {
            console.warn('⚠️ Firebase no disponible aún.');
            return;
        }

        if (!_cedulaDocente) {
            console.warn('⚠️ No hay cédula real. No se consulta datosCentro.');
            return;
        }

        try {
            const ref = window.doc(window.db, COLECCION, _cedulaDocente);
            console.log('🔎 Consultando datosCentro para:', _cedulaDocente);

            const snap = await window.getDoc(ref);

            if (snap.exists()) {
                _documentoYaExiste = true;
                const data = snap.data() || {};
                const datosCentro = data.datos || data;

                console.log('✅ Documento encontrado en datosCentro:', _cedulaDocente);
                console.log('📦 Datos:', datosCentro);

                aplicarDatosFormulario(datosCentro);
                bloquearFormulario(false);
            } else {
                _documentoYaExiste = false;
                bloquearFormulario(false);

                console.log('📭 No existe datosCentro para:', _cedulaDocente);

                aplicarDatosDePortada();
            }
        } catch (e) {
            console.error('❌ Error leyendo datosCentro:', e);
        }
    }

    // ---------- Guardar en Firebase ----------
    // Modos:
    //  - esManual = true  → crea si no existe; si existe, FUSIONA (viejos + nuevos) y ACTUALIZA
    //  - esManual = false → autoguardado/cierre: solo crea si no existe Y el formulario
    //    está completo y válido; nunca sobrescribe un documento existente.
    async function guardarEnFirebase(esManual) {
        if (!_cedulaDocente) {
            if (esManual && typeof mostrarMensaje === 'function') {
                mostrarMensaje('⚠️ No se detectó la cédula del docente.', 'error');
            }
            return { exito: false, mensaje: 'Sin cédula' };
        }
        if (!window.setDoc || !window.doc || !window.db) {
            if (esManual && typeof mostrarMensaje === 'function') {
                mostrarMensaje('⚠️ Firebase no está listo.', 'error');
            }
            return { exito: false, mensaje: 'Firebase no listo' };
        }

        try {
            // 🔴 LEER PRIMERO LO QUE YA ESTÁ GUARDADO EN FIREBASE
            const ref = window.doc(window.db, COLECCION, _cedulaDocente);
            const snap = await window.getDoc(ref);
            const datosViejos = snap.exists() ? (snap.data().datos || {}) : {};

            // 🟢 RECOLECTAR LOS DATOS NUEVOS DEL FORMULARIO
            const datosNuevos = {};
            document.querySelectorAll('.value-input-dc, .value-input-full-dc, .value-select-dc').forEach(function (el) {
                if (el.id) datosNuevos[el.id] = el.value;
            });
            const zonaSel = document.querySelector('#zonaGroupDC input[type="radio"]:checked');
            datosNuevos.zona = zonaSel ? zonaSel.value : '';
            const sectorSel = document.querySelector('#sectorGroupDC input[type="radio"]:checked');
            datosNuevos.sector = sectorSel ? sectorSel.value : '';

            // 🟡 FUSIONAR: los datos nuevos sobreescriben, pero los viejos que no se tocaron SE MANTIENEN
            const datosFinales = { ...datosViejos, ...datosNuevos };

            const estado = (window.DatosCentro && typeof window.DatosCentro.getEstadoActual === 'function')
                ? window.DatosCentro.getEstadoActual()
                : { grado: null, seccion: null, anioEscolar: null };
            const payload = {
                cedulaDocente: _cedulaDocente,
                nombreDocente: _nombreDocente,
                grado: estado.grado,
                seccion: estado.seccion,
                anioEscolar: estado.anioEscolar,
                datos: datosFinales,
                fechaCreacion: (snap.exists() && snap.data().fechaCreacion) ? snap.data().fechaCreacion : new Date().toISOString()
            };

            if (snap.exists() && !esManual) {
                // Autoguardado: nunca sobrescribe un documento existente
                _documentoYaExiste = true;
                return { exito: false, mensaje: 'Ya existía (no se sobrescribe en autoguardado)' };
            }
            if (!snap.exists() && !esManual && !formularioCompleto()) {
                // Evita crear en la nube un documento parcial (p. ej. justo después de Limpiar)
                console.log('⏸️ Autoguardado omitido: formulario incompleto.');
                return { exito: false, mensaje: 'Formulario incompleto (autoguardado omitido)' };
            }
            if (snap.exists()) {
                payload.fechaActualizacion = new Date().toISOString();
            }

            await window.setDoc(ref, payload);
            _documentoYaExiste = true;
            _datosModificados = false;
            if (esManual) {
                bloquearFormulario(true);
                if (typeof mostrarMensaje === 'function') {
                    mostrarMensaje(
                        snap.exists()
                            ? '✅ Datos del centro actualizados en la nube (fusión completa, nada se perdió).'
                            : '✅ Datos del centro guardados en la nube (documento creado).',
                        'success'
                    );
                }
            }
            console.log('✅ datosCentro', snap.exists() ? 'actualizado' : 'creado', 'en Firebase para', _cedulaDocente, esManual ? '(manual)' : '(auto)');
            return { exito: true };
        } catch (e) {
            console.error('❌ Error guardando datosCentro:', e);
            if (esManual && typeof mostrarMensaje === 'function') {
                mostrarMensaje('❌ Error al guardar en la nube.', 'error');
            }
            return { exito: false, mensaje: e.message };
        }
    }

    // ---------- Eliminar doc en Firebase (para el botón Limpiar) ----------
    async function eliminarEnFirebase() {
        if (!_cedulaDocente) return { exito: false };
        if (!window.deleteDoc || !window.doc || !window.db) return { exito: false };
        try {
            const ref = window.doc(window.db, COLECCION, _cedulaDocente);
            await window.deleteDoc(ref);
            _documentoYaExiste = false;
            _datosModificados = false;
            console.log('🗑️ datosCentro eliminado en Firebase para', _cedulaDocente);
            return { exito: true };
        } catch (e) {
            console.error('❌ Error eliminando datosCentro:', e);
            return { exito: false, mensaje: e.message };
        }
    }

    // ---------- Auto-guardado (15 s) ----------
    function programarAutoGuardado() {
        if (_bloqueadoPorGuardado) return;
        _datosModificados = true;
        if (_timerAutoGuardado) clearTimeout(_timerAutoGuardado);
        _timerAutoGuardado = setTimeout(async function () {
            if (_datosModificados && !_bloqueadoPorGuardado) {
                console.log('⏰ [AUTO-GUARDADO datosCentro] Intentando guardar...');
                await guardarEnFirebase(false);
                _datosModificados = false;
            }
        }, 15000);
    }

    // ---------- Bloqueo al completar el ÚLTIMO teléfono ----------
    function verificarBloqueoPorUltimoTelefono() {
        if (_bloqueadoPorGuardado) return;
        if (!formularioCompleto()) return;
        // Bloqueamos cuando todos los campos requeridos están completos y el último teléfono
        // (#telefonoDirector) está lleno y válido.
        const ultimoTel = document.getElementById('telefonoDirector');
        if (!ultimoTel) return;
        const telVal = String(ultimoTel.value || '').trim();
        if (!telVal) return;
        // Guardar en Firebase si no existe; luego bloquear.
        (async () => {
            await guardarEnFirebase(true);
            bloquearFormulario(true);
            if (typeof mostrarMensaje === 'function') {
                mostrarMensaje('🔒 Datos completos. Formulario bloqueado. Use 🗑️ Limpiar para editar.', 'info');
            }
        })();
    }

    // ---------- Enlazar cambios ----------
    function enlazarCambios() {
        document.querySelectorAll('.value-input-dc, .value-input-full-dc, .value-select-dc').forEach(function (el) {
            el.addEventListener('input', function () {
                if (_cargandoDesdeFirebase) return;
                programarAutoGuardado();
                // Si es el último teléfono, verificar bloqueo
                if (el.id === 'telefonoDirector') {
                    verificarBloqueoPorUltimoTelefono();
                }
            });
            el.addEventListener('change', function () {
                if (_cargandoDesdeFirebase) return;
                programarAutoGuardado();
                if (el.id === 'telefonoDirector') {
                    verificarBloqueoPorUltimoTelefono();
                }
            });
        });
        document.querySelectorAll('#zonaGroupDC input[type="radio"], #sectorGroupDC input[type="radio"]').forEach(function (r) {
            r.addEventListener('change', function () {
                if (_cargandoDesdeFirebase) return;
                programarAutoGuardado();
                if (formularioCompleto()) verificarBloqueoPorUltimoTelefono();
            });
        });
    }

    // ---------- Guardar al cerrar / cambiar pestaña ----------
    function enlazarCierre() {
        window.addEventListener('beforeunload', function () {
            if (_datosModificados && !_bloqueadoPorGuardado) {
                guardarEnFirebase(false);
            }
        });
        document.addEventListener('visibilitychange', function () {
            if (document.visibilityState === 'hidden' && _datosModificados && !_bloqueadoPorGuardado) {
                guardarEnFirebase(false);
                _datosModificados = false;
            }
        });
    }

    // ---------- Botón "Guardar en la Nube" ----------
    window.guardarDatosCentroEnNube = async function () {
        const btn = document.getElementById('btnGuardarNubeCentro');
        if (btn) { btn.disabled = true; btn.innerHTML = '⏳ Guardando...'; }
        const r = await guardarEnFirebase(true);
        if (btn && !_bloqueadoPorGuardado) {
            btn.disabled = false;
            btn.innerHTML = '💾 Guardar en la Nube';
        }
        return r;
    };

    // ---------- Interceptar el botón 🗑️ Limpiar existente ----------
    // El HTML llama limpiarDatosCentro(). Queremos que además borre en Firebase
    // y desbloquee el formulario.
    const _limpiarOriginal = window.limpiarDatosCentro;
    window.limpiarDatosCentro = async function () {
        // Confirmación y limpieza del formulario/local (función original)
        if (typeof _limpiarOriginal === 'function') {
            _limpiarOriginal();
        }
        // Borrar documento en Firebase (solo esta hoja)
        await eliminarEnFirebase();
        // Desbloquear formulario para que el docente pueda re-capturar
        bloquearFormulario(false);
        if (typeof mostrarMensaje === 'function') {
            mostrarMensaje('🗑️ Datos limpiados también en la nube. Puede capturar de nuevo.', 'info');
        }
    };
    // Reconectar el onclick del botón para que llame a la nueva versión
    document.addEventListener('DOMContentLoaded', function () {
        const btnLimpiar = document.querySelector('.controls-dc .btn-danger');
        if (btnLimpiar) {
            btnLimpiar.onclick = window.limpiarDatosCentro;
        }
    });

    // ---------- Arranque cuando Firebase esté listo ----------
    async function iniciarIntegracion() {
        _cedulaDocente = obtenerCedulaDocente();
        _nombreDocente = obtenerNombreDocente();

        console.log('====================================');
        console.log('👤 Docente:', _nombreDocente);
        console.log('🪪 Cédula:', _cedulaDocente);
        console.log('====================================');

        pintarInfoDocente();

        if (!_cedulaDocente) {
            bloquearFormulario(false);
            enlazarCambios();
            enlazarCierre();

            if (typeof mostrarMensaje === 'function') {
                mostrarMensaje('⚠️ No se detectó la sesión del docente. No se cargaron datos del centro.', 'error');
            }
            return;
        }

        if (window.DatosCentro && typeof window.DatosCentro.verificarPropietarioLocal === 'function') {
            window.DatosCentro.verificarPropietarioLocal(_cedulaDocente);
        }

        await cargarDesdeFirebase();
        enlazarCambios();
        enlazarCierre();
    }

    function esperarFirebase() {
        if (window.__datosFirebase && window.__datosFirebase.listo) {
            iniciarIntegracion();
        } else {
            window.addEventListener('firebaseDatosListos', iniciarIntegracion, { once: true });
            setTimeout(function () {
                if (!window.__datosFirebase || !window.__datosFirebase.listo) {
                    console.warn('⚠️ Timeout esperando Firebase en datosCentro. Arrancando igual.');
                    iniciarIntegracion();
                }
            }, 4000);
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', esperarFirebase);
    } else {
        esperarFirebase();
    }

})();