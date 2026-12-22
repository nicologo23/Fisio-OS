// Selector integrado de ejercicios (PR 2 de «Ejercicio», 21/12/2026): «Añadir ejercicio» desde Rutinas y desde la edición de lo asignado SIN salir del editor.
// Un único componente para los dos sitios (M=0 rutinas, M=1 borrador de lo asignado). Busca con el mismo criterio que la Biblioteca (`exCumple`), tiene accesos rápidos
// (Todos · Favoritos · Recientes · Propios · Este paciente) y selección múltiple. Añade con `blAnade` (04c): la herencia de los bloques sale de allí, aquí no se duplica nada.
// Estado solo en memoria (`SX`): no se guarda ni se sincroniza. Acciones `sx…` y campos `sxq/sxg/sxf`: gestor propio (`sxAccion`, `sxInput`). Ver docs/ejercicio-diseno.md §13.
let SX = null;
const SX_VISTAS = [['todos', 'Todos'], ['fav', 'Favoritos'], ['rec', 'Recientes'], ['prop', 'Propios']];
const sxPropio = e => e.id[0] == 'c';   // ejercicio propio (creado por el usuario): ids «c…»

// ---- Recientes (se calculan; no se guardan) ----
// Todo lo que ya existe y tiene un día identificable: las rutinas/planes asignados (por su fecha de asignación) y los días de los planes semanales (por su fecha real).
// Las rutinas de «Rutinas» NO tienen fecha: van aparte y sin inventarla. Un ejercicio sale una sola vez, en el primer grupo donde aparece (usado ≻ planificado ≻ en rutinas).
// cid = id de un paciente: solo SUS planes y semanas (nunca mezcla datos de otros). Devuelve [{id, grupo:'usado'|'plan'|'rutina', f:'YYYY-MM-DD'|'', o:'texto de procedencia'}].
function exUsos(cid) {
  const hoy = today(), U = [], D = /^\d{4}-\d{2}-\d{2}$/;
  const put = (id, f, o, rut) => { if (id && D.test(f || '') || rut) U.push({ id, f: rut ? '' : f, o, rut: !!rut, n: U.length }); };
  (st.clients || []).filter(c => !cid || c.id === cid).forEach(c => {
    (c.plans || []).forEach(p => (p.items || []).forEach(it => put(it.e, p.date, 'Rutina «' + (p.name || '') + '»')));
    (c.weeks || []).forEach(w => (w.days || []).forEach((d, i) => (d.items || []).forEach(it => put(it.e, wkDia(w, i), 'Plan «' + (w.name || '') + '»'))));
  });
  const vistos = new Set(), out = [];
  const grupo = (L, g) => L.forEach(u => { if (!vistos.has(u.id)) { vistos.add(u.id); out.push({ id: u.id, grupo: g, f: u.f, o: u.o }); } });
  grupo(U.filter(u => !u.rut && u.f <= hoy).sort((a, b) => (a.f < b.f ? 1 : a.f > b.f ? -1 : a.n - b.n)), 'usado');   // más reciente primero
  grupo(U.filter(u => !u.rut && u.f > hoy).sort((a, b) => (a.f < b.f ? -1 : a.f > b.f ? 1 : a.n - b.n)), 'plan');     // planificado: el más próximo primero
  if (!cid) { const R = []; (st.routines || []).slice().reverse().forEach(r => (r.items || []).slice().reverse().forEach(it => R.push({ id: it.e, f: '', o: 'Rutina «' + (r.name || '') + '»' }))); grupo(R, 'rutina'); }
  return out.filter(u => byId(u.id));
}
const SX_GRUPO = { usado: 'Usados anteriormente', plan: 'Planificados (fechas futuras)', rutina: 'En tus rutinas (sin fecha)' };

// ---- Destino y validez ----
// Contenedor al que se añadirá, o null si ya no es el mismo destino (otra rutina, paciente, plan, día o bloque): así nunca se añade a un sitio equivocado.
function sxCont() {
  if (!SX) return null;
  let c = null;
  if (!SX.m) { const r = cur(); if (r && r.id === SX.rid && rutMis()) c = r; }
  else if (typeof aed != 'undefined' && aed && aed.id === SX.aid && aed.k === SX.ak && (aed.k != 'w' || aed.d === SX.ad) && aeEnTab() && (aed.tpl || st.cc === SX.cid)) c = aeCont();   // ficha, calendario general o (sesión de plantilla) Rutinas
  if (!c) return null;
  if (SX.b && !blPorId(c, SX.b)) return null;
  return c;
}
function sxDestino(c) {
  const bk = SX.b ? blPorId(c, SX.b) : null, blq = bk ? 'Bloque ' + blLetraDe(c, bk) + (bk.name ? ' · ' + bk.name : '') : (blLista(c).length ? 'Fuera de los bloques' : '');
  let t;
  if (!SX.m) t = 'Rutina «' + (c.name || '') + '»';
  else if (aed && aed.tpl) { const q = plsPorId(aed.tpl); t = 'Sesión «' + (aed.draft.name || '') + '» · plantilla «' + ((q && q.name) || '') + '»'; }
  else { const p = st.clients.find(x => x.id === SX.cid), n = p ? p.name : ''; t = SX.ak == 'p' ? 'Rutina asignada «' + (aed.draft.name || '') + '»' : 'Plan semanal «' + (aed.draft.name || '') + '» · ' + (c.day || ''); if (n) t += ' · ' + n; }
  return { t, b: blq, corto: bk ? 'Bloque ' + blLetraDe(c, bk) : (blLista(c).length ? 'fuera de bloques' : '') };
}

// Si el destino ya no es el mismo (otra pestaña, rutina, paciente, plan, día o bloque) el selector se descarta: así nunca queda abierto «en diferido» para otro destino. Lo llama render().
const sxValida = () => { if (SX && !sxCont()) SX = null; };

// ---- Abrir / cerrar ----
function sxAbre(m, b) {
  const base = { m, b: b || '', v: 'todos', q: '', g: '', f: '', t: [], j: [], pan: false, sel: [], lim: 40 };
  if (!m) { const r = cur(); if (!r) return false; SX = Object.assign(base, { rid: r.id }); }
  // PR #76: sobre un borrador de paciente el selector trabaja con su PROPIETARIO (etiqueta del destino y «Este paciente»), aunque mientras tanto se hubiera seleccionado a otro
  else { if (typeof aed == 'undefined' || !aed) return false; if (aed.cid && st.cc !== aed.cid) st.cc = aed.cid; SX = Object.assign(base, { aid: aed.id, ak: aed.k, ad: aed.d, cid: st.cc }); if (aed.pick) aed.pick = null; }
  render();
  const q = document.getElementById('sxq'); if (q && !(window.matchMedia && matchMedia('(pointer:coarse)').matches)) q.focus();   // en el móvil no se abre el teclado solo
  return true;
}
const sxCierra = () => { SX = null; render(); };

// ---- Lista ----
function sxLista() {
  const c = sxCont(), cr = { q: SX.q, g: SX.g, f: SX.f, t: SX.t, j: SX.j };
  let L;
  if (SX.v == 'fav') { const S = new Set(favLista()); L = all().filter(e => S.has(e.id)).map(e => ({ e })); }
  else if (SX.v == 'prop') L = all().filter(sxPropio).map(e => ({ e }));
  else if (SX.v == 'rec' || SX.v == 'pac') L = exUsos(SX.v == 'pac' ? SX.cid : '').map(u => ({ e: byId(u.id), g: u.grupo, f: u.f, o: u.o })).filter(x => x.e);
  else L = all().map(e => ({ e }));
  L = L.filter(x => exCumple(x.e, cr));
  return { L, c };
}
function sxFila(x, i, en) {
  const e = x.e, k = SX.sel.indexOf(e.id), on = k >= 0, n = en[e.id] || 0;
  let info = '';
  if (x.g == 'usado') info = 'Usado el ' + fmtD(x.f); else if (x.g == 'plan') info = 'Planificado el ' + fmtD(x.f); else if (x.g == 'rutina') info = x.o;
  const meta = [e.g, fnOf(e), eqEs(e.e) || '', isoOf(e) ? 'isométrico' : '', sxPropio(e) ? 'propio' : ''].filter(Boolean).join(' · ');
  return `<div class="sxr${on ? ' on' : ''}" role="checkbox" aria-checked="${on}" tabindex="0" data-a="sxsel" data-id="${esc(e.id)}"><span class="sxfig">${pic(e, 44)}</span><span class="sxt"><b>${esc(e.n)}</b><small class="mut">${esc(meta)}</small>${info || n ? `<small class="sxi">${esc(info)}${info && n ? ' · ' : ''}${n ? 'ya está ' + (n > 1 ? n + ' veces' : 'en la rutina') : ''}</small>` : ''}</span>${favBtn(e.id, 'sxfav')}<span class="sxck" aria-hidden="true">${on ? k + 1 : ''}</span></div>`;
}
function sxListaHTML() {
  const { L, c } = sxLista(), en = {}; (c ? c.items : []).forEach(it => { en[it.e] = (en[it.e] || 0) + 1; });
  const V = L.slice(0, SX.lim); let g = null, h = '';
  V.forEach((x, i) => { if (x.g && x.g !== g) { g = x.g; h += `<div class="sxgh">${esc(SX_GRUPO[g])}</div>`; } h += sxFila(x, i, en); });
  if (!h) { const m = SX.v == 'fav' && !favLista().length ? 'Aún no has marcado ningún favorito: pulsa la estrella de un ejercicio.' : SX.v == 'prop' && !all().some(sxPropio) ? 'Todavía no has creado ejercicios propios (se crean en la Biblioteca).' : (SX.v == 'rec' || SX.v == 'pac') && !L.length && !SX.q && !SX.g && !SX.f && !SX.t.length && !SX.j.length ? (SX.v == 'pac' ? 'Todavía no hay ejercicios asignados a este paciente.' : 'Todavía no hay ejercicios en rutinas ni planes.') : 'Sin resultados. Prueba con otra búsqueda o quita algún filtro.'; h = `<div class="card empty"><p class="mut">${m}</p></div>`; }
  return { h, mas: L.length > SX.lim ? `<span class="mut">${SX.lim} de ${L.length}</span><button type="button" data-a="sxmas">Mostrar más</button>` : `<span class="mut">${L.length} ejercicio${L.length == 1 ? '' : 's'}</span>` };
}
function sxPintaLista() {
  if (!SX) return; const r = sxListaHTML(), a = document.getElementById('sxlist'), b = document.getElementById('sxmore'); if (a) a.innerHTML = r.h; if (b) b.innerHTML = r.mas; sxPintaSel();
}
// Selección: números de orden en las filas visibles, contador y botón inferior (sin repintar la pantalla)
function sxPintaSel() {
  if (!SX) return;
  document.querySelectorAll('.sxov .sxr').forEach(f => { const k = SX.sel.indexOf(f.dataset.id), on = k >= 0; f.classList.toggle('on', on); f.setAttribute('aria-checked', on); const ck = f.querySelector('.sxck'); if (ck) ck.textContent = on ? k + 1 : ''; });
  const p = sxPie(), bt = document.getElementById('sxadd'), ct = document.getElementById('sxcnt');
  if (bt) { bt.disabled = p.off; bt.textContent = p.bt; }
  if (ct) ct.textContent = p.ct;
}
// Texto y estado del pie (contador y botón) a partir de SX.sel y del destino: un único sitio, usado al pintar la hoja y al actualizarla
function sxPie() {
  const c = sxCont(), d = c ? sxDestino(c) : null, n = SX.sel.length;
  return { off: !n, bt: n ? `Añadir ${n} ejercicio${n == 1 ? '' : 's'}${d && d.corto ? ' · ' + d.corto : ''}` : 'Selecciona ejercicios', ct: n ? `${n} seleccionado${n == 1 ? '' : 's'}` : '' };
}
function sxChipsVista() {
  const nf = favLista().length;
  return SX_VISTAS.concat(SX.m ? [['pac', 'Este paciente']] : []).map(([k, t]) => `<button type="button" class="chip${SX.v == k ? ' on' : ''}" role="tab" aria-selected="${SX.v == k}" data-a="sxv" data-v="${k}">${k == 'fav' ? ic('star', 14) + ' ' : ''}${t}${k == 'fav' ? ' (' + nf + ')' : ''}</button>`).join('');
}
const sxChipsFiltro = () => `<div class="mut sxl">Tipo de acción</div><div class="row">${TYP.map(t => `<button type="button" class="chip${SX.t.includes(t) ? ' on' : ''}" data-a="sxt" data-v="${esc(t)}">${t}</button>`).join('')}</div><div class="mut sxl">Articulación / estructura</div><div class="row">${JN.map(j => `<button type="button" class="chip${SX.j.includes(j) ? ' on' : ''}" data-a="sxj" data-v="${esc(j)}">${j}</button>`).join('')}${SX.t.length || SX.j.length ? '<button type="button" class="chip" data-a="sxclr">Limpiar</button>' : ''}</div>`;
const sxNFiltros = () => (SX.g ? 1 : 0) + (SX.f ? 1 : 0) + SX.t.length + SX.j.length;
function sxPintaFiltros() {
  const nf = sxNFiltros(), b = document.getElementById('sxfb'), p = document.getElementById('sxpan'), ch = document.getElementById('sxchips'), v = document.getElementById('sxvistas');
  if (b) { b.className = 'fbtn' + (nf ? ' on' : ''); b.innerHTML = `${ic('sliders', 20)}<span>Filtros${nf ? ' (' + nf + ')' : ''}</span>`; b.setAttribute('aria-expanded', SX.pan); }
  if (p) p.classList.toggle('open', SX.pan); if (ch) ch.innerHTML = sxChipsFiltro(); if (v) v.innerHTML = sxChipsVista();
}
function sxRefrescaFav() { if (!SX) return; const v = document.getElementById('sxvistas'); if (v) v.innerHTML = sxChipsVista(); if (SX.v == 'fav') sxPintaLista(); }

// ---- Pantalla ----
function sxPanel(m) {
  if (!SX || SX.m != (m ? 1 : 0)) return '';
  const c = sxCont(); if (!c) { SX = null; return ''; }   // el destino cambió (otra rutina, paciente, día o bloque): el selector se cierra solo y no añade nada
  const d = sxDestino(c), r = sxListaHTML(), nf = sxNFiltros(), pie = sxPie();
  return `<div class="sxov" data-noswipe role="dialog" aria-modal="true" aria-label="Añadir ejercicios"><div class="sxp"><div class="sxtop">
<div class="sxhd"><button type="button" class="sxcan" data-a="sxcancel">Cancelar</button><div class="sxdest"><small class="mut">Añadir a</small><b>${esc(d.t)}</b>${d.b ? `<span>${esc(d.b)}</span>` : ''}</div></div>
<div class="sxsb"><div class="sf">${ic('search', 18)}<input id="sxq" type="search" placeholder="Buscar ejercicio" autocomplete="off" value="${esc(SX.q)}" aria-label="Buscar ejercicio"></div><button type="button" id="sxfb" class="fbtn${nf ? ' on' : ''}" data-a="sxpan" aria-expanded="${SX.pan}">${ic('sliders', 20)}<span>Filtros${nf ? ' (' + nf + ')' : ''}</span></button></div>
<div id="sxvistas" class="sxv" role="tablist">${sxChipsVista()}</div>
<div id="sxpan" class="card sxfp${SX.pan ? ' open' : ''}"><div class="row"><select id="sxg" aria-label="Grupo muscular"><option value="">Todos los grupos</option>${opts(G, SX.g)}</select><select id="sxf" aria-label="Función"><option value="">Todas las funciones</option>${opts(FN, SX.f)}</select></div><div id="sxchips">${sxChipsFiltro()}</div></div></div>
<div class="sxbody"><div id="sxlist" class="sxlist">${r.h}</div><div id="sxmore" class="row sxmore">${r.mas}</div></div>
<div class="sxfoot"><span id="sxcnt" class="mut">${pie.ct}</span><button type="button" id="sxadd" class="pri" data-a="sxadd"${pie.off ? ' disabled' : ''}>${esc(pie.bt)}</button></div></div></div>`;
}

// ---- Campos (buscador y desplegables) ----
function sxInput(t) {
  if (!SX || !t || !t.id) return false;
  if (t.id == 'sxq') { SX.q = t.value; SX.lim = 40; sxPintaLista(); return true; }
  if (t.id == 'sxg' || t.id == 'sxf') { if (t.id == 'sxg') SX.g = t.value; else SX.f = t.value; SX.lim = 40; sxPintaFiltros(); sxPintaLista(); return true; }
  return false;
}

// ---- Acciones ----
function sxAccion(a, b) {
  if (!SX) return false;
  if (a == 'sxcancel') { sxCierra(); return true; }   // cancelar no añade nada ni toca datos
  if (a == 'sxpan') { SX.pan = !SX.pan; sxPintaFiltros(); return true; }
  if (a == 'sxv') { SX.v = b.dataset.v; SX.lim = 40; sxPintaFiltros(); sxPintaLista(); const body = document.querySelector('.sxbody'); if (body) body.scrollTop = 0; return true; }
  if (a == 'sxt' || a == 'sxj') { const A = a == 'sxt' ? SX.t : SX.j, v = b.dataset.v, i = A.indexOf(v); i < 0 ? A.push(v) : A.splice(i, 1); SX.lim = 40; sxPintaFiltros(); sxPintaLista(); return true; }
  if (a == 'sxclr') { SX.t = []; SX.j = []; SX.g = ''; SX.f = ''; const g = document.getElementById('sxg'), f = document.getElementById('sxf'); if (g) g.value = ''; if (f) f.value = ''; sxPintaFiltros(); sxPintaLista(); return true; }
  if (a == 'sxmas') { SX.lim += 40; sxPintaLista(); return true; }
  if (a == 'sxsel') { const id = b.dataset.id, i = SX.sel.indexOf(id); i < 0 ? SX.sel.push(id) : SX.sel.splice(i, 1); sxPintaSel(); return true; }   // la selección se conserva al cambiar de búsqueda, filtro o vista
  if (a == 'sxadd') {
    const c = sxCont();
    if (!c) { SX = null; render(); flash('El destino ya no está disponible: no se ha añadido nada'); return true; }
    const ids = SX.sel.filter(id => byId(id)); if (!ids.length) return true;
    const d = sxDestino(c), M = SX.m, bid = SX.b;
    ids.forEach(id => blAnade(c, id, bid));   // en el orden de selección; hereda los valores definidos del bloque (04c)
    if (M && SX.ak == 'w' && !String(c.name || '').trim()) c.name = 'Sesión';
    if (!M) save();   // lo asignado es borrador hasta «Guardar cambios»
    SX = null; render(); flash(`${ids.length} ejercicio${ids.length == 1 ? '' : 's'} añadido${ids.length == 1 ? '' : 's'}${d.corto ? ' · ' + d.corto : ''}`);
    return true;
  }
  return false;
}
// Teclado: Intro/Espacio marca una fila; Escape cierra el selector
document.addEventListener('keydown', ev => {
  if (!SX) return; const t = ev.target;
  if (ev.key == 'Escape') { sxCierra(); return; }
  if ((ev.key == 'Enter' || ev.key == ' ') && t && t.classList && t.classList.contains('sxr')) { ev.preventDefault(); t.click(); }
});
