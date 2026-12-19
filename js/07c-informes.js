// Informes (bloque 1): pantalla principal de la pestaña (id interno 'grp', antes «Grupos»), pantallas internas y su gestor de acciones.
// Todo el estado de esta pantalla (INF) es TRANSITORIO: solo en memoria, no se guarda, no se sincroniza y no entra en copias de seguridad.
// Pintar es una función pura de INF y de los datos (nunca escribe): las vistas previas de los gestos no pueden alterar nada.
// Para añadir una tarjeta de análisis en el futuro: una fila en INF_CARDS + su pantalla en INF_VISTAS (+ su estado en INF si lo necesita).
// cui = estado de la interfaz del panel de Colectivos (07f): cfg (configuración desplegada), tab, sel (resultado elegido: '' = total global o id de grupo/deporte/paciente), folds (plegables que el usuario cambió),
// dset/dmet (selectores de Duración), sort (orden de la tabla por paciente), det (lista de consulta abierta), tst (bloque 5, 07j: selección de test/protocolo/variable. No existe hasta que el usuario la toca: INF.cmp.tst e INF.cui.tst se crean al actuar y, mientras no existen, se lee un valor por defecto)
const INF = { v: '', ind: { id: '', vista: 'cfg', cfg: {} }, col: Object.assign(infCfg(), { agr: 'ninguna' }), cmp: infCfg(), cui: { cfg: true, tab: 'res', sel: '', folds: {}, dset: 'finalizadas', dmet: 'baja', sort: { k: 'paciente', dir: 1 }, det: null } };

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

const infNPac = n => `${n} ${n == 1 ? 'paciente' : 'pacientes'}`;
const infMiembros = g => (g.members || []).filter(id => (st.clients || []).some(c => c.id === id)).length;

// ---- Pantalla principal ----
const infRoot = () => `<div class="infg">${INF_CARDS.map(c => `<button class="infc" data-a="infgo" data-v="${c.id}"><span class="infi">${ic(c.ic, 26)}</span><b>${c.t}</b><span class="mut">${c.d}</span></button>`).join('')}</div>`;

const infCab = t => `<div class="dh lesbar"><button class="chip lesvol" data-a="infvol">${ic('chev', 16)} Informes</button></div><div class="lestit"><b>${t}</b></div>`;
const infPend = k => infxBtn(k);   // botón «Exportar PDF» de cada informe (07k)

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
const infP = x => x == null ? '—' : String(Math.round(x));
const infResHTML = w => `<div class="card infres" id="infres-${w}">${infResumenHTML(w)}</div>`;

// ---- Pantallas internas ----
const infCmp = () => cmtPantalla();   // (07j) configuración plegable + selector de test/variable + pestañas Comparación / Evolución
const infGest = () => infCab('Gestionar grupos') + grp();   // la gestión de grupos de siempre (con su informe y su PDF), sin cambios

const INF_VISTAS = { ind: () => infiPantalla(), col: () => infCol(), cmp: infCmp, gest: infGest, exp: () => infxPantalla() };   // exp = pantalla final de «Exportar PDF» (07k); solo se abre con la acción infxabre   // infCol (07f) e infiPantalla (07h) se cargan después
const infPantalla = () => (INF_VISTAS[INF.v] || infRoot)();

// ---- Gestor de acciones de Informes (data-a="inf…"); lo llama 11-eventos.js ----
const infOk = (v, L) => L.some(x => x[0] === v);
function infAccion(a, b) {
  const w = b.dataset.w, C = (w == 'col' || w == 'cmp') ? INF[w] : null, v = b.dataset.v;
  if (a == 'infgo') { if (!INF_VISTAS[v] || v == 'exp') return true; INF.v = v; render(); window.scrollTo(0, 0); return true; }
  if (a == 'infvol') { if (INF.v == 'exp') { infxCierra(); return true; } INF.v = ''; render(); window.scrollTo(0, 0); return true; }   // desde «Exportar PDF» se vuelve al informe de origen
  if (infxAccion(a, b)) return true;   // exportar PDF (07k): acciones «infx…»
  if (a == 'infagr') { if (infOk(v, INF_AGR)) { INF.col.agr = v; render(); } return true; }
  if (cmtAccion(a, b)) return true;    // Comparativas y pestaña Tests de Colectivos (07j): acciones «inftst…»
  if (infcAccion(a, b)) return true;   // panel de Colectivos (07f): pestañas, plegables, listas de consulta, orden
  if (infiAccion(a, b)) return true;   // constructor de Individuales (07h)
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

// Repinta solo una parte (para no perder el foco al escribir ni la posición de la lista). partes: 'l' lista, 'r' resumen, 'a' aviso de fechas, 'm' resultados del panel (07f)
function infParcial(w, partes) {
  const m = { l: ['#infl-', infListaHTML], r: ['#infres-', infResumenHTML], a: ['#infav-', infAvisoHTML] };
  [...partes].forEach(p => { if (p == 'm') { if (w == 'col') infcRepinta(); else if (w == 'cmp') cmtRepinta('cmp'); return; } const el = $(m[p][0] + w); if (el) el.innerHTML = m[p][1](w); });
}
// Campos de Informes (input/change): devuelve true si el campo era suyo. Idempotente (se llama en input y en change).
function infInput(t) {
  const d = t.dataset && t.dataset.inf;
  if (!d) return false;
  const w = t.dataset.w, C = (w == 'col' || w == 'cmp') ? INF[w] : null;
  if (d == 'ind') { if (INF.ind.id !== t.value) { INF.ind.id = t.value; INF.ind.vista = 'cfg'; render(); } return true; }   // cada paciente conserva su configuración (INF.ind.cfg)
  if (infxInput(t)) return true;   // campos de «Exportar PDF» (07k, data-inf="x…")
  if (infiInput(t)) return true;   // campos del constructor de Individuales (data-inf="i:…", 07h)
  if (cmtInput(t)) return true;    // selectores de test, protocolo, variable y criterio (data-inf="tst", 07j)
  if (d == 'csel') { INF.cui.sel = t.value; INF.cui.det = null; infcRepinta(); return true; }   // «Resultados de» (Colectivos)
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
