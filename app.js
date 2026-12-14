const STORAGE_KEY = "ti3062_12_proyecto_v1";
let projectData = null;

document.addEventListener("DOMContentLoaded", async () => {
  setupTabs();
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    projectData = JSON.parse(saved);
    renderAll();
  } else {
    await resetFromRepo(false);
  }
});

function setupTabs() {
  document.querySelectorAll("#navTabs button").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#navTabs button").forEach(b => b.classList.remove("active"));
      document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById("tab-" + btn.dataset.tab).classList.add("active");
    });
  });
}

async function resetFromRepo(confirmar = true) {
  if (confirmar && !confirm("¿Restaurar los datos desde /data/proyecto-12.json? Se perderán cambios no exportados.")) return;
  const res = await fetch("./data/proyecto-12.json");
  projectData = await res.json();
  saveLocal();
  renderAll();
}

function saveLocal() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(projectData));
  renderKPIs();
}

function updateMeta(field, val) {
  projectData.meta[field] = val;
  saveLocal();
  document.getElementById("headerSub").textContent = `Estudiante: ${projectData.meta.estudiante} | Lista NN=${projectData.meta.numeroLista} | ${projectData.meta.sede}`;
}

function updateProb(field, val) {
  projectData.problematica[field] = val;
  saveLocal();
}

function compressImage(file) {
  return new Promise(resolve => {
    const reader = new FileReader();
    reader.onload = e => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const maxW = 900;
        const scale = img.width > maxW ? maxW / img.width : 1;
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.78));
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}

function renderKPIs() {
  const tareas = projectData.planificacion.tareas;
  const completadas = tareas.filter(t => t.estado === "Completada").length;
  const enProgreso = tareas.filter(t => t.estado === "En progreso").length;
  const pendientes = tareas.filter(t => t.estado === "Pendiente").length;
  const avance = tareas.length ? Math.round((completadas / tareas.length) * 100) : 0;

  const pruebas = projectData.validacion.pruebas;
  const aprobadas = pruebas.filter(p => p.estado === "Aprobada").length;
  const fallidas = pruebas.filter(p => p.estado !== "Aprobada").length;

  const kpis = [
    { label: "Avance General", val: `${avance}%` },
    { label: "Tareas (Comp / Prog / Pend)", val: `${completadas} / ${enProgreso} / ${pendientes}` },
    { label: "Controles NIST Implementados", val: projectData.nist.controles.length },
    { label: "Pruebas (Aprobadas / Fallidas)", val: `${aprobadas} / ${fallidas}` },
    { label: "Riesgos Residuales", val: projectData.evaluacionFinal.riesgosResiduales.length },
    { label: "Evidencias Registradas", val: projectData.implementacion.bitacora.length }
  ];
  document.getElementById("kpiContainer").innerHTML = kpis.map(k => `<div class="kpi"><span>${k.label}</span><strong>${k.val}</strong></div>`).join("");
}

function renderAll() {
  const m = projectData.meta;
  document.getElementById("headerSub").textContent = `Estudiante: ${m.estudiante} | Lista NN=${m.numeroLista} | ${m.sede}`;
  ["estudiante","numeroLista","asignatura","sede","docente","urlSistema","urlRepo","zonaDisponibilidad","justificacionAz"].forEach(k => {
    const el = document.getElementById("meta-" + k);
    if (el) el.value = m[k] || "";
  });

  renderKPIs();

  // Hitos
  document.getElementById("hitosTable").innerHTML = `<table><tr><th>ID</th><th>Hito</th><th>Fecha Objetivo</th><th>Estado</th><th>Descripción</th></tr>` +
    projectData.planificacion.hitos.map(h => `<tr><td>${h.id}</td><td>${h.nombre}</td><td>${h.fechaObjetivo}</td><td><span class="badge b-ok">${h.estado}</span></td><td>${h.descripcion}</td></tr>`).join("") + `</table>`;

  // Tareas
  document.getElementById("tareasTable").innerHTML = `<table><tr><th>ID</th><th>Hito</th><th>Tarea</th><th>Rol</th><th>Inicio</th><th>Término</th><th>Dep.</th><th>Estado (Editable)</th></tr>` +
    projectData.planificacion.tareas.map((t, i) => `<tr>
      <td>${t.id}</td><td>${t.hito}</td><td>${t.nombre}</td><td><strong>${t.rol}</strong></td><td>${t.inicio}</td><td>${t.termino}</td><td>${t.dependencia}</td>
      <td><select onchange="projectData.planificacion.tareas[${i}].estado=this.value; saveLocal(); renderAll();">
        <option ${t.estado==="Completada"?"selected":""}>Completada</option>
        <option ${t.estado==="En progreso"?"selected":""}>En progreso</option>
        <option ${t.estado==="Pendiente"?"selected":""}>Pendiente</option>
      </select></td>
    </tr>`).join("") + `</table>`;

  // Problemática
  const p = projectData.problematica;
  document.getElementById("prob-contexto").value = p.contexto;
  document.getElementById("prob-procesos").value = p.procesosAfectados;
  document.getElementById("prob-necesidades").value = p.necesidadesCriticas;
  document.getElementById("prob-dependencias").value = p.dependencias;
  document.getElementById("prob-limitaciones").value = p.limitaciones;

  document.getElementById("actoresList").innerHTML = `<table><tr><th>Actor</th><th>Impacto en el Sistema</th></tr>` +
    p.actores.map(a => `<tr><td>${a.nombre}</td><td>${a.impacto}</td></tr>`).join("") + `</table>`;

  document.getElementById("caracteristicasList").innerHTML = `<ul>` + p.caracteristicasClave.map(c => `<li>${c}</li>`).join("") + `</ul>`;

  document.getElementById("reqTables").innerHTML = `<h4>Requerimientos Funcionales (RF)</h4><table><tr><th>ID</th><th>Descripción</th><th>Control NIST</th></tr>` +
    p.rf.map(r => `<tr><td>${r.id}</td><td>${r.descripcion}</td><td>${r.control}</td></tr>`).join("") + `</table>` +
    `<h4>Requerimientos No Funcionales (RNF)</h4><table><tr><th>ID</th><th>Categoría</th><th>Descripción</th><th>Control NIST</th></tr>` +
    p.rnf.map(r => `<tr><td>${r.id}</td><td>${r.categoria}</td><td>${r.descripcion}</td><td>${r.control}</td></tr>`).join("") + `</table>`;

  // Multicloud
  document.getElementById("cloudTable").innerHTML = `<table><tr><th>Proveedor</th><th>Servicio Equivalente</th><th>Seguridad</th><th>Disponibilidad</th><th>Costo Mensual</th><th>Fuente</th><th>Beneficios / Limitaciones / Riesgos</th></tr>` +
    projectData.cloud.proveedores.map(c => `<tr><td><strong>${c.proveedor}</strong></td><td>${c.servicio}</td><td>${c.seguridad}</td><td>${c.disponibilidad}</td><td><strong>${c.costoMensual}</strong></td><td>${c.fuente}</td><td><b>Pros:</b> ${c.beneficios}<br><b>Contras:</b> ${c.limitaciones}<br><b>Riesgos:</b> ${c.riesgos}</td></tr>`).join("") + `</table>`;
  document.getElementById("cloud-seleccion").value = projectData.cloud.seleccionJustificada;

  // NIST
  document.getElementById("componentesTable").innerHTML = `<table><tr><th>Componente</th><th>Tipo</th><th>Control de Acceso</th><th>Rol Protector</th></tr>` +
    projectData.nist.componentes.map(c => `<tr><td><strong>${c.componente}</strong></td><td>${c.tipo}</td><td>${c.controlAcceso}</td><td>${c.rolProtector}</td></tr>`).join("") + `</table>`;

  document.getElementById("nistTable").innerHTML = `<table><tr><th>Código</th><th>Control NIST</th><th>Riesgo Mitigado</th><th>Punto Aplicación</th><th>Capa</th><th>Req.</th><th>Impacto</th></tr>` +
    projectData.nist.controles.map(n => `<tr><td><strong>${n.codigo}</strong></td><td>${n.nombre}</td><td>${n.riesgoMitigado}</td><td>${n.puntoAplicacion}</td><td>${n.capa}</td><td>${n.requerimiento}</td><td>${n.impactoOperativo}</td></tr>`).join("") + `</table>`;

  document.getElementById("capasTable").innerHTML = `<table><tr><th>Capa</th><th>Rol Técnico Protector</th></tr>` +
    projectData.nist.integracionCapas.map(c => `<tr><td><strong>${c.capa}</strong></td><td>${c.rolTecnico}</td></tr>`).join("") + `</table>`;

  // Implementación
  document.getElementById("imp-topologia").value = projectData.implementacion.topologia;
  document.getElementById("imp-endurecimiento").value = projectData.implementacion.endurecimiento;
  document.getElementById("imp-disponibilidad").value = projectData.implementacion.disponibilidad;

  document.getElementById("bitacoraTable").innerHTML = `<table><tr><th>ID</th><th>Fecha</th><th>Resp.</th><th>Ref.</th><th>Título y Descripción</th><th>Captura Evidencia</th></tr>` +
    projectData.implementacion.bitacora.map((b, idx) => `<tr>
      <td>${b.id}</td><td>${b.fecha}</td><td>${b.responsable}</td><td>${b.referencia}</td>
      <td><strong>${b.titulo}</strong><br>${b.descripcion}</td>
      <td>
        <input type="file" accept="image/*" onchange="attachBitacoraImg(${idx}, event)">
        ${b.imagenBase64 ? `<img src="${b.imagenBase64}" class="thumb">` : `<small style="color:var(--muted)">Sin imagen</small>`}
      </td>
    </tr>`).join("") + `</table>`;

  // Validación P1-P8
  document.getElementById("pruebasTable").innerHTML = `<table><tr><th>ID</th><th>Objetivo y Comando</th><th>Esperado / Obtenido</th><th>Estado</th><th>NIST</th><th>Captura</th></tr>` +
    projectData.validacion.pruebas.map((pr, idx) => `<tr>
      <td><strong>${pr.id}</strong></td>
      <td>${pr.objetivo}<br><code>${pr.comando}</code></td>
      <td><b>Esp:</b> ${pr.esperado}<br><b>Obt:</b> <input value="${pr.obtenido}" onchange="projectData.validacion.pruebas[${idx}].obtenido=this.value; saveLocal();"></td>
      <td><select onchange="projectData.validacion.pruebas[${idx}].estado=this.value; saveLocal(); renderKPIs();">
        <option ${pr.estado==="Aprobada"?"selected":""}>Aprobada</option>
        <option ${pr.estado==="Fallida"?"selected":""}>Fallida</option>
      </select></td>
      <td>${pr.nist}</td>
      <td>
        <input type="file" accept="image/*" onchange="attachPruebaImg(${idx}, event)">
        ${pr.imagenBase64 ? `<img src="${pr.imagenBase64}" class="thumb">` : `<small style="color:var(--muted)">Sin captura</small>`}
      </td>
    </tr>`).join("") + `</table>`;

  document.getElementById("hallazgosTable").innerHTML = `<table><tr><th>ID</th><th>Tipo</th><th>Descripción</th><th>Riesgo e Impacto</th><th>Acción</th><th>Req / NIST</th></tr>` +
    projectData.validacion.hallazgos.map(h => `<tr><td>${h.id}</td><td><span class="badge b-warn">${h.tipo}</span></td><td>${h.descripcion}</td><td>${h.riesgoImpacto}</td><td>${h.accionTomada}</td><td>${h.requerimiento} / ${h.nist}</td></tr>`).join("") + `</table>`;

  // Cierre
  document.getElementById("ciaTable").innerHTML = `<table><tr><th>Dimensión</th><th>Controles Protectores</th><th>Verificación</th><th>Impacto Operativo</th></tr>` +
    projectData.evaluacionFinal.cia.map(c => `<tr><td><strong>${c.dimension}</strong></td><td>${c.controles}</td><td>${c.verificacion}</td><td>${c.impactoOperativo}</td></tr>`).join("") + `</table>`;

  document.getElementById("riesgosTable").innerHTML = `<table><tr><th>ID</th><th>Riesgo Residual</th><th>Nivel</th><th>Impacto en Continuidad</th></tr>` +
    projectData.evaluacionFinal.riesgosResiduales.map(r => `<tr><td>${r.id}</td><td>${r.descripcion}</td><td><span class="badge b-warn">${r.nivel}</span></td><td>${r.impactoContinuidad}</td></tr>`).join("") + `</table>`;

  const g = projectData.evaluacionFinal.gobiernoTI;
  ["identidad","acceso","monitoreo","continuidad","respaldo"].forEach(k => document.getElementById("gob-" + k).value = g[k]);

  document.getElementById("mejorasTable").innerHTML = `<table><tr><th>ID</th><th>Acción de Mejora</th><th>Control NIST</th><th>Sustento y Evidencia de Impacto</th></tr>` +
    projectData.evaluacionFinal.mejoras.map(m => `<tr><td>${m.id}</td><td><strong>${m.titulo}</strong></td><td>${m.nist}</td><td>${m.sustento}</td></tr>`).join("") + `</table>`;
}

function addTarea() {
  const id = document.getElementById("new-t-id").value.trim();
  const nombre = document.getElementById("new-t-nombre").value.trim();
  if (!id || !nombre) return alert("Completa ID y descripción de tarea.");
  projectData.planificacion.tareas.push({
    id,
    hito: document.getElementById("new-t-hito").value.trim() || "H-03",
    nombre,
    rol: document.getElementById("new-t-rol").value,
    inicio: document.getElementById("new-t-inicio").value,
    termino: document.getElementById("new-t-termino").value,
    dependencia: document.getElementById("new-t-dep").value.trim() || "Ninguna",
    estado: document.getElementById("new-t-estado").value
  });
  saveLocal();
  renderAll();
}

async function addBitacora() {
  const id = document.getElementById("ev-id").value.trim();
  const titulo = document.getElementById("ev-titulo").value.trim();
  if (!id || !titulo) return alert("Completa ID y Título de evidencia.");
  const fileInput = document.getElementById("ev-img");
  const imgData = fileInput.files[0] ? await compressImage(fileInput.files[0]) : "";
  projectData.implementacion.bitacora.push({
    id,
    fecha: document.getElementById("ev-fecha").value,
    responsable: document.getElementById("ev-resp").value.trim(),
    referencia: document.getElementById("ev-ref").value.trim(),
    titulo,
    descripcion: document.getElementById("ev-desc").value.trim(),
    imagenBase64: imgData
  });
  saveLocal();
  renderAll();
}

async function attachBitacoraImg(idx, event) {
  if (!event.target.files[0]) return;
  projectData.implementacion.bitacora[idx].imagenBase64 = await compressImage(event.target.files[0]);
  saveLocal();
  renderAll();
}

async function attachPruebaImg(idx, event) {
  if (!event.target.files[0]) return;
  projectData.validacion.pruebas[idx].imagenBase64 = await compressImage(event.target.files[0]);
  saveLocal();
  renderAll();
}

function addHallazgo() {
  const id = document.getElementById("h-id").value.trim();
  const desc = document.getElementById("h-desc").value.trim();
  if (!id || !desc) return alert("Completa ID y descripción.");
  projectData.validacion.hallazgos.push({
    id,
    tipo: document.getElementById("h-tipo").value,
    descripcion: desc,
    riesgoImpacto: document.getElementById("h-riesgo").value.trim(),
    accionTomada: document.getElementById("h-accion").value.trim(),
    requerimiento: document.getElementById("h-req").value.trim(),
    nist: document.getElementById("h-nist").value.trim()
  });
  saveLocal();
  renderAll();
}

function exportJSON() {
  const blob = new Blob([JSON.stringify(projectData, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `proyecto-${projectData.meta.numeroLista}.json`;
  a.click();
}

function importJSON(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    try {
      projectData = JSON.parse(e.target.result);
      saveLocal();
      renderAll();
      alert("Proyecto restaurado exitosamente desde JSON.");
    } catch (err) {
      alert("Archivo JSON inválido.");
    }
  };
  reader.readAsText(file);
}

function generarPDF() {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const m = projectData.meta;
  const fechaGen = new Date().toLocaleString("es-CL");

  // SECCIÓN 0: PORTADA
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 297, "F");
  doc.setTextColor(56, 189, 248);
  doc.setFontSize(22);
  doc.text("INFORME TÉCNICO DE PROYECTO INTEGRADOR", 20, 55);
  doc.setFontSize(14);
  doc.setTextColor(248, 250, 252);
  doc.text("Seguridad en Infraestructura Cloud y Redes (AWS Academy)", 20, 68);
  doc.setDrawColor(56, 189, 248);
  doc.line(20, 75, 190, 75);

  doc.setFontSize(11);
  const portadaDatos = [
    `Estudiante: ${m.estudiante}`,
    `Número de Lista (NN): ${m.numeroLista}`,
    `Asignatura: ${m.asignatura}`,
    `Sede: ${m.sede} | Docente: ${m.docente}`,
    `Fecha y Hora de Generación: ${fechaGen}`,
    `URL Sistema Web: ${m.urlSistema}`,
    `URL Repositorio GitHub: ${m.urlRepo}`,
    `Zona de Disponibilidad AWS: ${m.zonaDisponibilidad}`
  ];
  portadaDatos.forEach((line, i) => doc.text(line, 20, 95 + i * 11));

  // SECCIÓN 1: PLANIFICACIÓN Y GESTIÓN
  doc.addPage();
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(15);
  doc.text("1. Planificación y Gestión del Proyecto", 14, 20);
  const tareas = projectData.planificacion.tareas;
  const comp = tareas.filter(t => t.estado === "Completada").length;
  const pct = tareas.length ? Math.round((comp / tareas.length) * 100) : 0;
  doc.setFontSize(10);
  doc.text(`Avance calculado: ${pct}% (${comp} de ${tareas.length} tareas completadas)`, 14, 28);

  doc.autoTable({
    startY: 33,
    head: [["ID", "Hito", "Fecha Objetivo", "Estado", "Descripción"]],
    body: projectData.planificacion.hitos.map(h => [h.id, h.nombre, h.fechaObjetivo, h.estado, h.descripcion]),
    styles: { fontSize: 8 }
  });

  doc.autoTable({
    startY: doc.lastAutoTable.finalY + 8,
    head: [["ID", "Hito", "Tarea", "Rol", "Inicio", "Término", "Dep.", "Estado"]],
    body: tareas.map(t => [t.id, t.hito, t.nombre, t.rol, t.inicio, t.termino, t.dependencia, t.estado]),
    styles: { fontSize: 7.5 }
  });

  // SECCIÓN 2: PROBLEMÁTICA Y REQUERIMIENTOS
  doc.addPage();
  doc.setFontSize(15);
  doc.text("2. Problemática, Requerimientos, Dependencias y Limitaciones", 14, 20);
  const pr = projectData.problematica;
  doc.autoTable({
    startY: 26,
    head: [["Aspecto", "Detalle Técnico"]],
    body: [
      ["Contexto", pr.contexto],
      ["Procesos Afectados", pr.procesosAfectados],
      ["Necesidades Críticas", pr.necesidadesCriticas],
      ["Características Clave", pr.caracteristicasClave.join(" | ")],
      ["Dependencias", pr.dependencias],
      ["Limitaciones y Mitigación", pr.limitaciones]
    ],
    styles: { fontSize: 8 }
  });

  doc.autoTable({
    startY: doc.lastAutoTable.finalY + 6,
    head: [["ID", "Tipo / Cat.", "Descripción del Requerimiento", "Control NIST"]],
    body: [
      ...pr.rf.map(r => [r.id, "Funcional", r.descripcion, r.control]),
      ...pr.rnf.map(r => [r.id, `No Func. (${r.categoria})`, r.descripcion, r.control])
    ],
    styles: { fontSize: 8 }
  });

  // SECCIÓN 3: ALTERNATIVAS CLOUD
  doc.addPage();
  doc.setFontSize(15);
  doc.text("3. Alternativas Cloud, Tabla Comparativa y Selección", 14, 20);
  doc.autoTable({
    startY: 26,
    head: [["Proveedor", "Servicio", "Seguridad", "Disponibilidad", "Costo/Mes", "Fuente", "Pros / Contras / Riesgos"]],
    body: projectData.cloud.proveedores.map(c => [
      c.proveedor, c.servicio, c.seguridad, c.disponibilidad, c.costoMensual, c.fuente,
      `Pros: ${c.beneficios} | Contras: ${c.limitaciones} | Riesgos: ${c.riesgos}`
    ]),
    styles: { fontSize: 7.5 }
  });
  doc.autoTable({
    startY: doc.lastAutoTable.finalY + 6,
    head: [["Justificación de la Selección Cloud"]],
    body: [[projectData.cloud.seleccionJustificada]],
    styles: { fontSize: 8.5 }
  });

  // SECCIÓN 4: CONTROLES NIST
  doc.addPage();
  doc.setFontSize(15);
  doc.text("4. Controles NIST SP 800-53 Rev. 5 e Integración por Capas", 14, 20);
  doc.autoTable({
    startY: 26,
    head: [["Componente", "Tipo", "Control de Acceso", "Rol Protector"]],
    body: projectData.nist.componentes.map(c => [c.componente, c.tipo, c.controlAcceso, c.rolProtector]),
    styles: { fontSize: 7.5 }
  });
  doc.autoTable({
    startY: doc.lastAutoTable.finalY + 6,
    head: [["Código", "Control", "Riesgo Mitigado", "Punto Aplicación", "Capa", "Req.", "Impacto"]],
    body: projectData.nist.controles.map(n => [n.codigo, n.nombre, n.riesgoMitigado, n.puntoAplicacion, n.capa, n.requerimiento, n.impactoOperativo]),
    styles: { fontSize: 7.5 }
  });
  doc.autoTable({
    startY: doc.lastAutoTable.finalY + 6,
    head: [["Capa", "Rol Técnico Protector"]],
    body: projectData.nist.integracionCapas.map(c => [c.capa, c.rolTecnico]),
    styles: { fontSize: 8 }
  });

  // SECCIÓN 5: IMPLEMENTACIÓN Y EVIDENCIAS
  doc.addPage();
  doc.setFontSize(15);
  doc.text("5. Implementación, Endurecimiento y Evidencias Técnicas", 14, 20);
  doc.autoTable({
    startY: 26,
    head: [["Componente de Implementación", "Configuración Aplicada"]],
    body: [
      ["Topología VPC-12", projectData.implementacion.topologia],
      ["Zona de Disponibilidad", `${m.zonaDisponibilidad}: ${m.justificacionAz}`],
      ["Endurecimiento OS (Unidad 2)", projectData.implementacion.endurecimiento],
      ["Disponibilidad y Respaldos", projectData.implementacion.disponibilidad]
    ],
    styles: { fontSize: 8 }
  });
  doc.autoTable({
    startY: doc.lastAutoTable.finalY + 6,
    head: [["ID", "Fecha", "Resp.", "Ref.", "Título y Descripción de Evidencia"]],
    body: projectData.implementacion.bitacora.map(b => [b.id, b.fecha, b.responsable, b.referencia, `${b.titulo}: ${b.descripcion}`]),
    styles: { fontSize: 8 }
  });

  // Incrustar imágenes de evidencias de bitácora si existen
  let yImg = doc.lastAutoTable.finalY + 8;
  projectData.implementacion.bitacora.filter(b => b.imagenBase64).forEach(b => {
    if (yImg > 220) { doc.addPage(); yImg = 20; }
    doc.setFontSize(9);
    doc.text(`Evidencia ${b.id} (${b.referencia}) - ${b.titulo}`, 14, yImg);
    doc.addImage(b.imagenBase64, "JPEG", 14, yImg + 3, 120, 62);
    yImg += 72;
  });

  // SECCIÓN 6: VALIDACIÓN Y HALLAZGOS
  doc.addPage();
  doc.setFontSize(15);
  doc.text("6. Validación Técnica (P1-P8), Hallazgos y Contraste NIST", 14, 20);
  doc.autoTable({
    startY: 26,
    head: [["ID", "Objetivo y Comando", "Esperado", "Obtenido", "Estado", "NIST"]],
    body: projectData.validacion.pruebas.map(p => [p.id, `${p.objetivo}\nCmd: ${p.comando}`, p.esperado, p.obtenido, p.estado, p.nist]),
    styles: { fontSize: 7.5 }
  });
  doc.autoTable({
    startY: doc.lastAutoTable.finalY + 6,
    head: [["ID", "Tipo", "Hallazgo", "Riesgo e Impacto", "Acción", "Req/NIST"]],
    body: projectData.validacion.hallazgos.map(h => [h.id, h.tipo, h.descripcion, h.riesgoImpacto, h.accionTomada, `${h.requerimiento}/${h.nist}`]),
    styles: { fontSize: 7.5 }
  });

  let yPruebaImg = doc.lastAutoTable.finalY + 8;
  projectData.validacion.pruebas.filter(p => p.imagenBase64).forEach(p => {
    if (yPruebaImg > 220) { doc.addPage(); yPruebaImg = 20; }
    doc.setFontSize(9);
    doc.text(`Captura Prueba ${p.id} (Control ${p.nist}) - ${p.objetivo}`, 14, yPruebaImg);
    doc.addImage(p.imagenBase64, "JPEG", 14, yPruebaImg + 3, 120, 62);
    yPruebaImg += 72;
  });

  // SECCIÓN 7: EVALUACIÓN FINAL Y GOBIERNO TI
  doc.addPage();
  doc.setFontSize(15);
  doc.text("7. Evaluación Final: CIA, Riesgos Residuales, Gobierno TI y Mejoras", 14, 20);
  doc.autoTable({
    startY: 26,
    head: [["Dimensión CIA", "Controles", "Verificación", "Impacto Operativo"]],
    body: projectData.evaluacionFinal.cia.map(c => [c.dimension, c.controles, c.verificacion, c.impactoOperativo]),
    styles: { fontSize: 8 }
  });
  doc.autoTable({
    startY: doc.lastAutoTable.finalY + 6,
    head: [["ID", "Riesgo Residual", "Nivel", "Impacto en Continuidad"]],
    body: projectData.evaluacionFinal.riesgosResiduales.map(r => [r.id, r.descripcion, r.nivel, r.impactoContinuidad]),
    styles: { fontSize: 8 }
  });
  const gob = projectData.evaluacionFinal.gobiernoTI;
  doc.autoTable({
    startY: doc.lastAutoTable.finalY + 6,
    head: [["Dominio Gobierno TI", "Alineación Operativa"]],
    body: [
      ["Identidad", gob.identidad],
      ["Acceso", gob.acceso],
      ["Monitoreo", gob.monitoreo],
      ["Continuidad", gob.continuidad],
      ["Respaldo", gob.respaldo]
    ],
    styles: { fontSize: 8 }
  });
  doc.autoTable({
    startY: doc.lastAutoTable.finalY + 6,
    head: [["ID", "Acción de Mejora", "Control NIST", "Sustento en Evidencia / Impacto"]],
    body: projectData.evaluacionFinal.mejoras.map(mj => [mj.id, mj.titulo, mj.nist, mj.sustento]),
    styles: { fontSize: 8 }
  });

  doc.save(`Informe_Tecnico_TI3062_Lista_${m.numeroLista}.pdf`);
}
