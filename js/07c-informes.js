// Informes (bloque 1): pantalla principal de la pestaña (id interno 'grp', antes «Grupos»), pantallas internas y su gestor de acciones.
// Todo el estado de esta pantalla (INF) es TRANSITORIO: solo en memoria, no se guarda, no se sincroniza y no entra en copias de seguridad.
// Pintar es una función pura de INF y de los datos (nunca escribe): las vistas previas de los gestos no pueden alterar nada.
// Para añadir una tarjeta de análisis en el futuro: una fila en INF_CARDS + su pantalla en INF_VISTAS (+ su estado en INF si lo necesita).
const INF = { v: '', ind: { id: '' }, col: Object.assign(infCfg(), { agr: 'ninguna' }), cmp: infCfg() };

const INF_CARDS = [
  { id: 'ind', t: 'Individuales', d: 'Información clínica y evolución de un paciente', ic: 'pers' },
  { id: 'col', t: 'Colectivos', d: 'Estadísticas clínicas y análisis de grupos', ic: 'users' },
  { id: 'cmp', t: 'Comparativas', d: 'Comparación de resultados entre pacientes', ic: 'cmp' },
  { id: 'gest', t: 'Gestionar grupos', d: 'Crear, editar y organizar grupos de pacientes', ic: 'org' },
];
const INF_MODOS = [['todos', 'Todos'], ['grupos', 'Grupos'], ['manual', 'Manual']];
const INF_AGR = [
  ['ninguna', 'Sin agrupar', 'Resultados globales'],
  ['grupo', 'Agrupar por grupo', 'Un bloque por cada grupo'],
  ['deporte', 'Agrupar por deporte o actividad', 'Según la ficha del paciente'],
  ['paciente', 'Agrupar por paciente', 'Un bloque por paciente'],
];
const INF_PEND = {
  ind: 'En desarrollo: contenido del informe a tu medida (clínica, evaluaciones, evolución y ejercicio), previsualización y exportación a PDF.',
  col: 'En desarrollo: paneles por pestañas (Resumen, Lesiones, Duración y Tests), gráficas y exportación a PDF. Los resultados de arriba son un resumen de comprobación. El informe de grupos de siempre sigue en «Gestionar grupos».',
  cmp: 'En desarrollo: selección de variables de los tests y gráficas comparativas.',
};

const infNPac = n => `${n} ${n == 1 ? 'paciente' : 'pacientes'}`;
const infMiembros = g => (g.members || []).filter(id => (st.clients || []).some(c => c.id === id)).length;

// ---- Pantalla principal ----
const infRoot = () => `<div class="infg">${INF_CARDS.map(c => `<button class="infc" data-a="infgo" data-v="${c.id}"><span class="infi">${ic(c.ic, 26)}</span><b>${c.t}</b><span class="mut">${c.d}</span></button>`).join('')}</div>`;

const infCab = t => `<div class="dh lesbar"><button class="chip lesvol" data-a="infvol">${ic('chev', 16)} Informes</button></div><div class="lestit"><b>${t}</b></div>`;
const infPend = k => `<p class="mut infpend">${esc(INF_PEND[k])}</p>`;

// ---- Componentes comunes (los usan Colectivos y Comparativas; `w` = 'col' | 'cmp') ----
const infVacio = (w, txt) => `<p class="mut infn">${txt}</p>`;

function infListaHTML(w) {
  const C = INF[w], vis = infVisibles(C.q), sel = new Set(C.manual);
  if (!(st.clients || []).length) return '<div class="li mut">Aún no hay pacientes. Créalos en la pestaña Pacientes.</div>';
  if (!vis.length) return '<div class="li mut">Ningún paciente coincide con la búsqueda.</div>';
  return vis.map(c => `<label class="li infr"><input type="checkbox" data-inf="man" data-w="${w}" data-id="${esc(c.id)}" ${sel.has(c.id) ? 'checked' : ''}><span class="t"><b>${esc(c.name)}</b>${c.sport ? `<span class="mut infs">${esc(c.sport)}</span>` : ''}</span></label>`).join('');
}

function infSelHTML(w) {
  const C = INF[w], gs = st.groups || [];
  const modos = `<div class="segc" role="group" aria-label="Cómo elegir los pacientes">${INF_MODOS.map(([k, l]) => `<button class="${C.modo == k ? 'on' : ''}" data-a="infmodo" data-w="${w}" data-v="${k}" aria-pressed="${C.modo == k}">${l}</button>`).join('')}</div>`;
  let cuerpo = '';
  if (C.modo == 'todos') {
    const n = (st.clients || []).length;
    cuerpo = infVacio(w, n ? `Se incluyen todos los pacientes registrados (${n}).` : 'Aún no hay pacientes. Créalos en la pestaña Pacientes.');
  } else if (C.modo == 'grupos') {
    cuerpo = gs.length
      ? `<div class="row">${gs.map(g => `<button class="chip ${C.grupos.includes(g.id) ? 'on' : ''}" data-a="infgrp" data-w="${w}" data-id="${esc(g.id)}" aria-pressed="${C.grupos.includes(g.id)}">${esc(g.name)} · ${infMiembros(g)}</button>`).join('')}</div>${infVacio(w, 'Puedes elegir varios grupos. Un paciente que esté en varios cuenta una sola vez.')}`
      : `${infVacio(w, 'Aún no hay grupos.')}<button data-a="infgo" data-v="gest">Crear grupos</button>`;
  } else {
    cuerpo = `<label class="psrch">${ic('search', 18)}<input type="search" data-inf="q" data-w="${w}" placeholder="Buscar paciente" value="${esc(C.q)}" autocomplete="off" aria-label="Buscar paciente"></label>
<div class="row"><button class="chip" data-a="infvis" data-w="${w}" data-v="1">Seleccionar visibles</button><button class="chip" data-a="infvis" data-w="${w}" data-v="0">Quitar visibles</button></div>
<div class="lst infl" id="infl-${w}">${infListaHTML(w)}</div>${infVacio(w, 'La selección es solo para este informe: no crea ningún grupo.')}`;
  }
  return `<div class="card"><b>Pacientes</b><div class="infb">${modos}</div>${cuerpo}</div>`;
}

function infActHTML(w) {
  const C = INF[w], A = infActividades(), a = C.act, todas = !a.k.length && !a.sin;
  const sinN = (st.clients || []).filter(c => !infActClave(c)).length;
  const chip = (on, t, k, txt) => `<button class="chip ${on ? 'on' : ''}" data-a="infact" data-w="${w}" data-t="${t}" data-k="${esc(k)}" aria-pressed="${on}">${txt}</button>`;
  const chips = chip(todas, 'todas', '', 'Todas') + A.map(x => chip(a.k.includes(x.k), 'act', x.k, `${esc(x.n)} · ${x.cnt}`)).join('') + (sinN ? chip(a.sin, 'sin', '', `Sin actividad · ${sinN}`) : '');
  return `<div class="card"><b>Deporte o actividad</b><p class="mut infn">Según la ficha de cada paciente. Puedes combinar varias.</p><div class="row">${chips}</div>${A.length ? '' : infVacio(w, 'Ningún paciente tiene deporte o actividad en su ficha.')}</div>`;
}

function infAvisoHTML(w) {
  const r = infPeriodo(INF[w].per);
  return r.aviso ? `<p class="infav ${r.ok ? 'mut' : 'mal'}" role="status">${esc(r.aviso)}</p>` : '';
}

function infPerHTML(w) {
  const P = INF[w].per;
  const fechas = P.sin ? '' : `<div class="row infdt"><label class="lb">Desde<input type="date" data-inf="desde" data-w="${w}" value="${esc(P.desde)}" min="1900-01-01" max="2100-12-31"></label><label class="lb">Hasta<input type="date" data-inf="hasta" data-w="${w}" value="${esc(P.hasta)}" min="1900-01-01" max="2100-12-31"></label></div>`;
  return `<div class="card"><b>Periodo</b><label class="infsw"><input type="checkbox" data-inf="persin" data-w="${w}" ${P.sin ? 'checked' : ''}> Sin limitación temporal</label>${fechas}<div id="infav-${w}">${infAvisoHTML(w)}</div></div>`;
}

function infAgrHTML() {
  const C = INF.col;
  return `<div class="card"><b>Agrupar los resultados</b><p class="mut infn">Elegir pacientes por grupo no es lo mismo que agrupar los resultados por grupo.</p><div class="lst" role="radiogroup">${INF_AGR.map(([k, t, d]) => `<div class="li" role="radio" aria-checked="${C.agr == k}" data-a="infagr" data-v="${k}"><div class="t"><b>${t}</b><span class="mut infs">${d}</span></div>${C.agr == k ? `<span class="infok">${ic('check', 20)}</span>` : ''}</div>`).join('')}</div></div>`;
}

// Resumen de lo seleccionado: solo cuenta pacientes (no hay estadísticas clínicas en este bloque).
function infResumenHTML(w) {
  const C = INF[w], S = infSeleccion(C), n = S.pacientes.length;
  let h = `<b>${n ? `${infNPac(n)} ${n == 1 ? 'incluido' : 'incluidos'}` : 'Ningún paciente incluido'}</b>`;
  if (S.nBase != n) h += ` <span class="mut">(${S.nBase} antes del filtro de actividad)</span>`;
  if (!n) {
    const q = C.modo == 'grupos' && !C.grupos.length ? 'Elige uno o varios grupos.' : C.modo == 'manual' && !C.manual.length ? 'Marca al menos un paciente.' : S.nBase ? 'Ninguno cumple el filtro de actividad.' : '';
    if (q) h += `<div class="mut infn">${q}</div>`;
  }
  h += `<div class="mut infn">Periodo: ${esc(infPeriodoTxt(C.per))}</div>`;
  if (w == 'col' && C.agr != 'ninguna' && n) {
    const A = infAgrupa(S.pacientes, C.agr);
    h += `<div class="infest"><span class="mut">Se agrupará así:</span>${A.cubos.map(b => `<div class="infbk"><span>${esc(b.nombre)}</span><b>${b.pacientes.length}</b></div>`).join('')}${A.compartidos ? '<div class="mut infn">* Los subtotales pueden contener pacientes compartidos entre grupos; en el total global cada paciente cuenta una sola vez.</div>' : ''}</div>`;
  }
  return h;
}
// Resumen de comprobación con resultados REALES del motor (js/07d-informes-motor.js), solo en Colectivos: se recalcula siempre desde la configuración vigente (sin caché).
// Es un resumen mínimo para verificar a mano la selección, los filtros y los cálculos; los paneles definitivos (Resumen · Lesiones · Duración · Tests) vendrán después.
const infP = x => x == null ? '—' : String(Math.round(x));
function infMotorHTML() {
  const M = inmResultados(INF.col, today());
  if (!M.ok) return `<b>Resultados</b><p class="infav mal" role="status">No se calculan resultados: ${esc(M.aviso)}</p>`;
  const R = M.global, g = R.general, d = R.duracion, sv = R.distribucion.gravedad, ac = d.acumulado, ef = d.efectivo;
  let h = `<b>Resultados con los datos actuales</b>
<div class="infkv"><span>Pacientes</span><b>${g.pacientes}</b></div>
<div class="infkv"><span>Con alguna lesión incluida</span><b>${g.conLesion}${g.pctAfectados == null ? '' : ` (${infP(g.pctAfectados)} %)`}</b></div>
<div class="infkv"><span>Sin lesiones incluidas</span><b>${g.sinLesion}</b></div>
<div class="infkv"><span>Lesiones incluidas</span><b>${g.lesiones}</b></div>
<div class="infkv"><span>Actualmente en baja · en seguimiento · con alta</span><b>${g.baja} · ${g.seguimiento} · ${g.alta}</b></div>
<div class="infkv"><span>Recaídas</span><b>${g.recaidas}${g.pctRecaidas == null ? '' : ` (${infP(g.pctRecaidas)} %)`}</b></div>
<div class="infkv"><span>Gravedad (lesiones con alta, según días de baja)</span><b>${sv.niveles.map(([k, n]) => `${k} ${n}`).join(' · ')}</b></div>`;
  if (sv.abiertas || sv.sinCalcular) h += `<div class="mut infn">${sv.abiertas ? `${sv.abiertas} ${sv.abiertas == 1 ? 'lesión abierta sin gravedad definitiva' : 'lesiones abiertas sin gravedad definitiva'}. ` : ''}${sv.sinCalcular ? `${sv.sinCalcular} con alta sin fechas fiables.` : ''}</div>`;
  h += `<div class="infkv"><span>Días acumulados* (baja · seguimiento · proceso abierto)</span><b>${ac.baja} · ${ac.seg} · ${ac.abierto}</b></div>
<div class="infkv"><span>Días efectivos* (baja · seguimiento · proceso abierto)</span><b>${ef.baja} · ${ef.seg} · ${ef.abierto}</b></div>
<div class="infkv"><span>Días en que coinciden baja y seguimiento*</span><b>${ef.coincidentes}</b></div>
<p class="mut infn">* Los días acumulados suman la duración de cada lesión. Los días efectivos eliminan fechas duplicadas dentro de cada paciente. Los días de baja y seguimiento pueden coincidir; por ello, su suma no tiene por qué coincidir con el total efectivo.</p>
<p class="mut infn">Las lesiones se seleccionan por su fecha de inicio y se cuenta su duración completa (hasta el alta, o hasta hoy si siguen abiertas).</p>`;
  const A = R.avisos;
  if (A.noFiables.length) h += `<p class="infav mut">${A.noFiables.length} ${A.noFiables.length == 1 ? 'lesión no entra' : 'lesiones no entran'} en duraciones ni gravedad por fechas ausentes o incoherentes.</p>`;
  if (A.excluidasSinFecha.length) h += `<p class="infav mut">${A.excluidasSinFecha.length} ${A.excluidasSinFecha.length == 1 ? 'lesión queda fuera' : 'lesiones quedan fuera'} del periodo por no tener fecha de inicio válida.</p>`;
  const G = M.agrupacion;
  if (G.modo != 'ninguna' && G.cubos.length) h += `<div class="infest"><span class="mut">Por ${G.modo == 'grupo' ? 'grupo' : G.modo == 'deporte' ? 'deporte o actividad' : 'paciente'} (pacientes · lesiones):</span>${G.cubos.map(b => `<div class="infbk"><span>${esc(b.nombre)}</span><b>${b.n} · ${b.R.general.lesiones}</b></div>`).join('')}${G.solapados ? '<div class="mut infn">* Los subtotales pueden contener pacientes compartidos entre grupos; el total global cuenta cada paciente una sola vez y no es la suma de los subtotales.</div>' : ''}</div>`;
  return h;
}
const infMotCard = w => w == 'col' ? `<div class="card infmot" id="infmot-col">${infMotorHTML()}</div>` : '';
const infResHTML = w => `<div class="card infres" id="infres-${w}">${infResumenHTML(w)}</div>`;

// ---- Pantallas internas ----
function infInd() {
  const C = (st.clients || []).slice().sort((a, b) => String(a.name).localeCompare(String(b.name), 'es', { sensitivity: 'base' }));
  const id = C.some(c => c.id === INF.ind.id) ? INF.ind.id : '';
  return infCab('Informes individuales') + `<div class="card"><b>Paciente</b>${C.length
    ? `<label class="lb infb">Elige un paciente<select data-inf="ind"><option value="">Elige un paciente…</option>${C.map(c => `<option value="${esc(c.id)}" ${c.id === id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>`
    : `${infVacio('ind', 'Aún no hay pacientes.')}<button data-a="tab" data-k="cli">Ir a Pacientes</button>`}</div>${infPend('ind')}`;
}
const infCol = () => infCab('Informes colectivos') + infSelHTML('col') + infActHTML('col') + infPerHTML('col') + infAgrHTML() + infResHTML('col') + infMotCard('col') + infPend('col');
const infCmp = () => infCab('Comparativas') + infSelHTML('cmp') + infActHTML('cmp') + infPerHTML('cmp') + infResHTML('cmp') + infPend('cmp');
const infGest = () => infCab('Gestionar grupos') + grp();   // la gestión de grupos de siempre (con su informe y su PDF), sin cambios

const INF_VISTAS = { ind: infInd, col: infCol, cmp: infCmp, gest: infGest };
const infPantalla = () => (INF_VISTAS[INF.v] || infRoot)();

// ---- Gestor de acciones de Informes (data-a="inf…"); lo llama 11-eventos.js ----
const infOk = (v, L) => L.some(x => x[0] === v);
function infAccion(a, b) {
  const w = b.dataset.w, C = (w == 'col' || w == 'cmp') ? INF[w] : null, v = b.dataset.v;
  if (a == 'infgo') { if (!INF_VISTAS[v]) return true; INF.v = v; render(); window.scrollTo(0, 0); return true; }
  if (a == 'infvol') { INF.v = ''; render(); window.scrollTo(0, 0); return true; }
  if (a == 'infagr') { if (infOk(v, INF_AGR)) { INF.col.agr = v; render(); } return true; }
  if (!C) return false;
  if (a == 'infmodo') { if (infOk(v, INF_MODOS)) { C.modo = v; render(); } return true; }
  if (a == 'infgrp') { const k = C.grupos.indexOf(b.dataset.id); if (k < 0) C.grupos.push(b.dataset.id); else C.grupos.splice(k, 1); render(); return true; }
  if (a == 'infvis') {
    const ids = infVisibles(C.q).map(c => c.id), s = new Set(C.manual);
    ids.forEach(id => v == '1' ? s.add(id) : s.delete(id));
    C.manual = [...s]; render(); return true;
  }
  if (a == 'infact') {
    const t = b.dataset.t, k = b.dataset.k;
    if (t == 'todas') C.act = { k: [], sin: false };
    else if (t == 'sin') C.act.sin = !C.act.sin;
    else { const i = C.act.k.indexOf(k); if (i < 0) C.act.k.push(k); else C.act.k.splice(i, 1); }
    render(); return true;
  }
  return false;
}

// Repinta solo una parte (para no perder el foco al escribir ni la posición de la lista). partes: 'l' lista, 'r' resumen, 'a' aviso de fechas, 'm' resultados del motor
function infParcial(w, partes) {
  const m = { l: ['#infl-', infListaHTML], r: ['#infres-', infResumenHTML], a: ['#infav-', infAvisoHTML], m: ['#infmot-', w => w == 'col' ? infMotorHTML() : ''] };
  [...partes].forEach(p => { const el = $(m[p][0] + w); if (el) el.innerHTML = m[p][1](w); });
}
// Campos de Informes (input/change): devuelve true si el campo era suyo. Idempotente (se llama en input y en change).
function infInput(t) {
  const d = t.dataset && t.dataset.inf;
  if (!d) return false;
  const w = t.dataset.w, C = (w == 'col' || w == 'cmp') ? INF[w] : null;
  if (d == 'ind') { INF.ind.id = t.value; return true; }
  if (!C) return true;
  if (d == 'q') { C.q = t.value; infParcial(w, 'lr'); return true; }
  if (d == 'man') {
    const id = t.dataset.id, k = C.manual.indexOf(id);
    if (t.checked && k < 0) C.manual.push(id); else if (!t.checked && k >= 0) C.manual.splice(k, 1);
    infParcial(w, 'rm'); return true;
  }
  if (d == 'persin') { if (C.per.sin !== t.checked) { C.per.sin = t.checked; render(); } return true; }
  if (d == 'desde' || d == 'hasta') { C.per[d] = t.value; infParcial(w, 'arm'); return true; }
  return true;
}
