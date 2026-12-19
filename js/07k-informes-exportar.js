// Informes · EXPORTAR PDF: pantalla de configuración final (título, ámbito, apartados, observaciones, metodología detallada), vista previa y compartir/guardar.
// NO es un segundo constructor: reutiliza lo que el informe ya tiene (pacientes, grupos, actividad, periodo, filtros y criterios) y solo decide qué apartados van al PDF.
// Los datos salen de los generadores de 06c (que a su vez usan los motores de Informes) y el dibujo de 06b. Aquí no se calcula nada ni se guarda nada en los datos.
// Todo el estado es TRANSITORIO: INF.exp = {tipo:'ind'|'col'|'cmp', de (pantalla a la que se vuelve), id (paciente, solo Individuales), titulo/tituloEd, nivel:'resumido'|'detallado', selTocada, sec:{apartado:bool}, obs, metodo, prev}.
// Nivel de detalle: Resumido (por defecto) o Detallado. Es el MISMO generador con dos configuraciones; solo cambia qué apartados vienen marcados al principio (mientras el usuario no toque la lista) y cuánto detalle dibujan.
// Cambiar apartados aquí NO modifica la configuración del informe original. Las observaciones no se guardan como anotaciones ni en la ficha de nadie.
// Acciones «infx…» (las enruta infAccion en 07c) y campos data-inf="x…" (los enruta infInput).
const INFX_TIPOS = { ind: 'Informe individual', col: 'Informe colectivo', cmp: 'Informe comparativo' };
let INFX_URL = '';   // dirección temporal del PDF de la vista previa (solo en memoria; se libera al cambiar algo o al salir)
let INFX_BUSY = false;

// ---- Datos del informe que se exporta (todo en lectura) ----
function infxPaciente() { return (st.clients || []).find(c => c.id === INF.exp.id) || null; }
// → {ok, aviso, aps:[apartados con contenido]}
function infxInfo(tipo, id, nivel) {
  const hoy = today();
  if (tipo == 'ind') {
    const c = (st.clients || []).find(x => x.id === id);
    if (!c) return { ok: false, aviso: 'Elige un paciente.', aps: [] };
    return pdfcIndInfo(c, infiCfgR(c.id), hoy, nivel != 'resumido');
  }
  if (tipo == 'col') return pdfcColInfo(hoy);
  if (tipo == 'cmp') {
    const X = cmtCtx('cmp');
    if (!X.per.ok) return { ok: false, aviso: X.per.aviso, aps: [] };
    if (!X.n) return { ok: false, aviso: 'Ningún paciente incluido.', aps: [] };
    const I = pdfcCmpApartados(X, true);
    return { ok: !!(I.R && I.R.ok), aviso: I.aviso || 'No hay resultados de tests para comparar.', aps: I.aps };
  }
  return { ok: false, aviso: 'Tipo de informe desconocido.', aps: [] };
}
// Apartados marcados al abrir: lo que el informe ya estaba enseñando. Individuales: los apartados activos de su configuración (todos los que tienen datos);
// Colectivos: todos los de Resumen · Lesiones · Duración y «Tests» solo si se estaba mirando esa pestaña; Comparativas: el resumen y la vista que se estaba mirando (comparación o evolución).
function infxSelIni(tipo, aps, nivel) {
  const s = {}, res = nivel != 'detallado';
  const RES_IND = ['resumen', 'evolucion', 'objetivos', 'tests'], RES_COL = ['kpi', 'estado', 'tipo', 'grav', 'dias'];
  aps.forEach(a => {
    let on = true;
    if (tipo == 'ind' && res) on = RES_IND.includes(a.id);
    if (tipo == 'col') { on = res ? RES_COL.includes(a.id) : true; if (a.id == 'tes') on = INF.cui.tab == 'tes'; }
    if (tipo == 'cmp') { const v = cmtEst('cmp').vista == 'evo' ? 'evo' : 'cmp'; on = a.id == 'res' || (res ? a.id == v : true); }
    s[a.id] = on;
  });
  return s;
}
// Modelo con las opciones actuales (título vacío → el automático)
function infxModelo(E) {
  const opc = { titulo: E.tituloEd ? E.titulo : '', sec: E.sec, obs: E.obs, metodo: E.metodo, nivel: E.nivel || 'resumido' };
  if (E.tipo == 'ind') { const c = infxPaciente(); return c ? pdfcIndModelo(c, infiCfgR(c.id), today(), opc) : { ok: false, aviso: 'Elige un paciente.' }; }
  if (E.tipo == 'col') return pdfcColModelo(today(), opc);
  return pdfcCmpModelo(cmtCtx('cmp'), today(), opc);
}

// ---- Pantalla ----
const infxBtn = tipo => `<div class="infxb"><button class="pri" data-a="infxabre" data-v="${tipo}">${ic('informe', 16)} Exportar PDF</button></div>`;
function infxPantalla() {
  const E = INF.exp;
  if (!E) return infRoot();
  const cab = `<div class="dh lesbar"><button class="chip lesvol" data-a="infvol">${ic('chev', 16)} Volver al informe</button></div><div class="lestit"><b>Exportar PDF</b></div>`;
  const I = infxInfo(E.tipo, E.id, E.nivel);
  if (!I.ok) return cab + `<div class="card">${inuAviso('No hay nada que exportar: ' + esc(I.aviso || ''), 'mal')}</div>`;
  const aps = I.aps, sel = aps.filter(a => E.sec[a.id]), m = infxModelo(E);
  const resumen = m.ok ? [['Informe', INFX_TIPOS[E.tipo]]].concat([['Ámbito', (m.sub || []).join(' · ')], ['Periodo', String(m.meta[0] || '').replace(/^Periodo: /, '').replace(/^./, c => c.toUpperCase())]]).concat(E.tipo == 'cmp' && m.meta[1] ? [['Criterio', m.meta[1]]] : []) : [];
  const tit = `<div class="card"><label class="lb">Título del informe<input type="text" class="infxin" id="infx-tit" data-inf="xtit" maxlength="120" value="${esc(m.ok ? m.titulo : (E.titulo || ''))}" autocomplete="off"></label><p class="mut infn">Se propone uno según el contenido; puedes escribir el que quieras.</p></div>`;
  const amb = `<div class="card"><b>Ámbito analizado</b><div class="infcs">${resumen.map(([k, v]) => `<div><span class="mut">${esc(k)}</span><b>${esc(v)}</b></div>`).join('')}</div></div>`;
  const lista = `<div class="card"><b>Contenido del PDF</b><p class="mut infn">Solo aparecen los apartados que tiene este informe. Marcar o quitar uno aquí no cambia el informe de la pantalla anterior.</p>`
    + `<div class="row infibk"><button class="chip" data-a="infxall" data-v="1">Seleccionar todo</button><button class="chip" data-a="infxall" data-v="0">Quitar todo</button></div>`
    + `<div class="lst">${aps.map(a => `<label class="li infr"><input type="checkbox" data-inf="xsec" data-id="${esc(a.id)}" ${E.sec[a.id] ? 'checked' : ''}><span class="t"><b>${esc(a.t)}</b><span class="mut infs">${esc(a.d || '')}</span></span></label>`).join('')}</div></div>`;
  const niv = `<div class="card"><b>Nivel de detalle</b><div class="row infibk">${[['resumido', 'Resumido'], ['detallado', 'Detallado']].map(([k, t]) => `<button class="chip${E.nivel == k ? ' on' : ''}" data-a="infxniv" data-v="${k}" aria-pressed="${E.nivel == k}">${t}</button>`).join('')}</div><p class="mut infn">${E.nivel == 'detallado' ? 'Detallado: información clínica ampliada, registros completos y tablas con todas las fechas.' : 'Resumido: lo esencial, con las gráficas y los resultados principales. Cada apartado se puede marcar o quitar abajo.'}</p></div>`;
  const obs = `<div class="card"><label class="lb">Observaciones adicionales (opcional)<textarea class="infxin" data-inf="xobs" rows="4" maxlength="4000" placeholder="Valoración, interpretación o conclusión que quieras añadir al final del PDF">${esc(E.obs)}</textarea></label><p class="mut infn">Solo aparecen en el PDF. No se guardan como anotación ni en la ficha de ningún paciente.</p></div>`;
  const met = `<div class="card"><label class="infsw"><input type="checkbox" data-inf="xmet" ${E.metodo ? 'checked' : ''}> Incluir metodología detallada</label><p class="mut infn">Añade al final cómo se han calculado los resultados. Las aclaraciones imprescindibles aparecen siempre.</p></div>`;
  return cab + tit + amb + niv + lista + obs + met + `<div id="infx-pie">${infxPieHTML(E, sel.length)}</div>`;
}
function infxPieHTML(E, nSel) {
  const hay = nSel > 0;
  let h = `<div class="card infxac"><div class="row"><button class="pri" data-a="infxpdf" ${hay ? '' : 'disabled'}>Compartir / Guardar PDF</button><button data-a="infxprev" ${hay ? '' : 'disabled'}>${E.prev ? 'Actualizar vista previa' : 'Vista previa'}</button></div>`;
  if (!hay) h += `<p class="mut infn">Marca al menos un apartado.</p>`;
  h += `</div>`;
  if (E.prev && INFX_URL) h += `<div class="card"><div class="infxph"><b>Vista previa</b><span><a class="chip" href="${esc(INFX_URL)}" target="_blank" rel="noopener">Abrir a pantalla completa</a> <button class="chip" data-a="infxprevx">Cerrar</button></span></div><iframe class="infxpv" title="Vista previa del PDF" src="${esc(INFX_URL)}"></iframe></div>`;
  return h;
}
function infxRepinta() {
  const E = INF.exp, el = $('#infx-pie');
  if (!E || !el) return;
  const I = infxInfo(E.tipo, E.id, E.nivel);
  el.innerHTML = infxPieHTML(E, I.ok ? I.aps.filter(a => E.sec[a.id]).length : 0);
  const t = $('#infx-tit');
  if (t && !E.tituloEd && I.ok && d_activo() !== t) { const m = infxModelo(E); if (m.ok) t.value = m.titulo; }   // el título automático sigue al contenido mientras no se edite
}
const d_activo = () => document.activeElement;
function infxLibera() { if (INFX_URL) { try { URL.revokeObjectURL(INFX_URL); } catch (e) { } INFX_URL = ''; } }
function infxSoltaPrev() { if (INF.exp && INF.exp.prev) { INF.exp.prev = false; infxLibera(); infxRepinta(); } }
// Volver al informe de origen. NO borra INF.exp ni la dirección de la vista previa: el gesto de deslizar prepara esta pantalla vecina pulsando el mismo botón y luego restaura solo INF.v,
// así que aquí no puede quedar ningún cambio de estado. Lo que sobra se limpia al abrir una exportación nueva (infxabre).
function infxCierra() {
  INF.v = (INF.exp && INF.exp.de) || ''; render(); window.scrollTo(0, 0);
}

// ---- Generar y entregar ----
function infxGenera(E) {
  const m = infxModelo(E);
  if (!m.ok) throw new Error(m.aviso || 'sin contenido');
  if (!m.apartados.length) throw new Error('Marca al menos un apartado.');
  return { m, g: pdfcGenera(m) };
}
const infxNombre = E => { const c = E.tipo == 'ind' ? infxPaciente() : null, m = infxModelo(E); return pdfcNombre(E.tipo == 'ind' ? 'Individual_' + (c ? c.name : '') : E.tipo == 'col' ? 'Colectivo' : 'Comparativo', m.titulo || 'Informe'); };
async function infxEntrega(blob, nm) {
  try { if (await pdfShare(blob, nm)) { flash('PDF listo'); return; } } catch (e) { if (e && e.name == 'AbortError') return; pdfPend = { blob, nm }; pdfBar(); return; }
  pdfDownload(blob, nm); flash('PDF descargado');
}
async function infxPdf() {
  const E = INF.exp;
  if (!E || INFX_BUSY) return;
  INFX_BUSY = true; flash('Generando PDF…');
  try { const { g } = infxGenera(E); await infxEntrega(g.doc.output('blob'), infxNombre(E)); }
  catch (e) { flash(e && e.message == 'nolib' ? 'No se pudo cargar el generador de PDF' : e && e.message == 'nofuente' ? 'No se pudo cargar la fuente del PDF' : (e && e.message) || 'No se pudo crear el PDF'); }
  finally { INFX_BUSY = false; }
}
function infxPrev() {
  const E = INF.exp;
  if (!E) return;
  try {
    const { g } = infxGenera(E);
    infxLibera(); INFX_URL = URL.createObjectURL(g.doc.output('blob')); E.prev = true;
    infxRepinta();
    const f = $('#infx-pie'); if (f && f.scrollIntoView) f.scrollIntoView({ block: 'nearest' });
  } catch (e) { flash((e && e.message) || 'No se pudo crear el PDF'); }
}

// ---- Acciones y campos ----
function infxAccion(a, b) {
  if (a.slice(0, 4) != 'infx') return false;
  if (a == 'infxabre') {
    const tipo = b.dataset.v;
    if (!INFX_TIPOS[tipo]) return true;
    const id = tipo == 'ind' ? INF.ind.id : '', I = infxInfo(tipo, id, 'resumido');
    if (!I.ok) { flash('No hay nada que exportar: ' + (I.aviso || 'sin datos')); return true; }
    if (!I.aps.length) { flash('No hay contenido para exportar con la configuración actual.'); return true; }
    infxLibera();
    INF.exp = { tipo, de: INF.v, id, titulo: '', tituloEd: false, nivel: 'resumido', selTocada: false, sec: infxSelIni(tipo, I.aps, 'resumido'), obs: '', metodo: false, prev: false };
    INF.v = 'exp'; render(); window.scrollTo(0, 0); return true;
  }
  const E = INF.exp;
  if (!E) return true;
  if (a == 'infxniv') {
    const n = b.dataset.v == 'detallado' ? 'detallado' : 'resumido';
    if (E.nivel == n) return true;
    E.nivel = n; infxSoltaPrev();
    if (!E.selTocada) { const I = infxInfo(E.tipo, E.id, n); if (I.ok) E.sec = infxSelIni(E.tipo, I.aps, n); }   // si el usuario ya tocó la lista, se respeta
    const y = window.scrollY; render(); window.scrollTo(0, y); return true;
  }
  if (a == 'infxall') { E.selTocada = true; const I = infxInfo(E.tipo, E.id, E.nivel); (I.aps || []).forEach(x => { E.sec[x.id] = b.dataset.v == '1'; }); infxSoltaPrev(); document.querySelectorAll('[data-inf=xsec]').forEach(i => { i.checked = b.dataset.v == '1'; }); infxRepinta(); return true; }
  if (a == 'infxpdf') { infxPdf(); return true; }
  if (a == 'infxprev') { infxPrev(); return true; }
  if (a == 'infxprevx') { infxSoltaPrev(); return true; }
  return true;
}
function infxInput(t) {
  const d = t.dataset && t.dataset.inf;
  if (!d || d[0] != 'x' || !INF.exp) return false;
  const E = INF.exp;
  if (d == 'xtit') { E.titulo = String(t.value).slice(0, 120); E.tituloEd = E.titulo.trim() != ''; infxSoltaPrev(); return true; }
  if (d == 'xobs') { E.obs = String(t.value).slice(0, 4000); infxSoltaPrev(); return true; }
  if (d == 'xsec') { E.selTocada = true; E.sec[t.dataset.id] = !!t.checked; infxSoltaPrev(); infxRepinta(); return true; }
  if (d == 'xmet') { E.metodo = !!t.checked; infxSoltaPrev(); return true; }
  return false;
}
