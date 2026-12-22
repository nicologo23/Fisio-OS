// Bloques guardados (PR 3 de «Ejercicio», 21/12/2026): plantillas de bloque reutilizables. Diseño y decisiones: docs/ejercicio-diseno.md §14.
// Un bloque guardado es una PLANTILLA (copia profunda), no una referencia viva: al añadirlo a una rutina se copia con un id de bloque nuevo y deja de depender de la plantilla;
// modificar o eliminar la plantilla no toca ninguna rutina, plan ni sesión donde ya se usó, y añadirlo no modifica la plantilla.
// Datos: st.bq = [{id, name, modo:'sec'|'cir', def:{…solo lo definido}, restR?, nota?, items:[{e,sets,reps,hold,rest,load,note,p?}]}] (sin «b»: los ejercicios pertenecen a la plantilla).
// Un registro independiente por plantilla en la capa de datos (kind 'bloqueguardado', 00-datos.js): se sincroniza, entra en las copias de seguridad y funciona sin conexión.
// Pantalla: hoja a pantalla completa (como el selector de ejercicios, 04e) abierta desde «Añadir bloque guardado» del editor; desde ella se consulta, añade, renombra y elimina. No hay pestaña nueva.
// Todos los nombres de este archivo empiezan por «bg» (comprobar con grep antes de añadir otro).
let BG = null;   // hoja abierta (solo memoria): {m: 0 rutinas | 1 lo asignado, c: contenedor de destino, ab: id de la plantilla desplegada}

// ---- Datos (lógica pura) ----
const bgTodos = () => (Array.isArray(st.bq) ? st.bq : []).filter(g => g && typeof g == 'object' && g.id);
const bgPorId = id => bgTodos().find(g => g.id === id) || null;
const bgLista = () => bgTodos().slice().sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'es', { sensitivity: 'base' }) || (a.id < b.id ? -1 : 1));   // por nombre: así guardar o borrar uno nunca renumera a los demás registros
const bgNombreDef = (c, bk) => String(bk.name || '').trim() || 'Bloque guardado';
// Plantilla a partir de un bloque de un contenedor (rutina, plan o día): conserva nombre, modo, valores generales, descanso entre rondas, indicaciones y los ejercicios completos (orden, valores, personalizados y notas)
function bgDeBloque(c, bk, nombre) {
  const g = { id: uid('g'), name: String(nombre == null ? '' : nombre).trim() || bgNombreDef(c, bk), modo: bk.modo == 'cir' ? 'cir' : 'sec', def: blClon(bk.def || {}),
    items: ((c && c.items) || []).filter(it => it && it.b === bk.id).map(it => { const x = blClon(it); delete x.b; return x; }) };
  if (bk.restR != null && String(bk.restR) !== '') g.restR = bk.restR;
  if (bk.nota) g.nota = bk.nota;
  return g;
}
function bgGuarda(c, bid, nombre) {
  const bk = blPorId(c, bid); if (!bk) return null;
  const g = bgDeBloque(c, bk, nombre); if (!Array.isArray(st.bq)) st.bq = []; st.bq.push(g); return g;
}
// Añade una COPIA PROFUNDA de la plantilla al final del contenedor, con un id de bloque nuevo y los ejercicios apuntando a él (la plantilla no cambia)
function bgAnade(c, g) {
  if (!c || !g) return null;
  if (!Array.isArray(c.items)) c.items = [];
  const nid = uid('b'), bk = { id: nid, name: g.name || '', modo: g.modo == 'cir' ? 'cir' : 'sec', def: blClon(g.def || {}) };
  if (g.restR != null && String(g.restR) !== '') bk.restR = g.restR;
  if (g.nota) bk.nota = g.nota;
  if (!Array.isArray(c.blocks)) c.blocks = [];
  c.blocks.push(bk);
  (g.items || []).forEach(it => { const x = blClon(it); x.b = nid; c.items.push(x); });
  blNormaliza(c); return bk;
}
// Contenedor «de mentira» con la plantilla como único bloque: permite reutilizar blSecciones/blRondas para consultarla sin duplicar cálculos
const bgComoCont = g => ({ items: (g.items || []).map(it => Object.assign({}, it, { b: '_g' })), blocks: [Object.assign({ id: '_g' }, { name: g.name, modo: g.modo, def: g.def || {}, restR: g.restR, nota: g.nota })] });
const bgSec = g => blSecciones(bgComoCont(g))[0];

// ---- Pantalla ----
const bgDestino = c => {
  if (!BG.m) return 'Rutina «' + (c.name || '') + '»';
  const p = (aed && aeCli()) || (typeof cc == 'function' && cc()), n = p ? p.name : '', w = aed && aed.k == 'w';
  if (aed && aed.tpl) { const q = plsPorId(aed.tpl); return 'Sesión «' + (aed.draft.name || '') + '» · plantilla «' + ((q && q.name) || '') + '»'; }
  return (w ? 'Plan semanal «' + (aed.draft.name || '') + '» · ' + (c.day || '') : 'Rutina asignada «' + (aed ? aed.draft.name || '' : '') + '»') + (n ? ' · ' + n : '');
};
function bgFilaHTML(g) {
  const s = bgSec(g), ab = BG.ab === g.id, n = (g.items || []).length, id = esc(g.id);
  const sub = [BL_MODOS[s.modo], s.modo == 'cir' ? s.rondas + (s.rondas == 1 ? ' ronda' : ' rondas') : '', n + (n == 1 ? ' ejercicio' : ' ejercicios')].filter(Boolean).join(' · ');
  const det = ab ? `<div class="bgb">${s.resumen ? `<p class="mut bgres">${esc(s.resumen)}</p>` : ''}${s.nota ? `<p class="mut bgres">${esc(s.nota)}</p>` : ''}${n ? `<ol class="bgex">${s.items.map(x => { const e = byId(x.it.e); return `<li>${esc(e ? e.n : '(ejercicio borrado)')} <span class="mut">${esc(blResIt(x.it))}${x.it.note ? ' · ' + esc(x.it.note) : ''}</span></li>`; }).join('')}</ol>` : '<p class="mut bgres">Sin ejercicios.</p>'}`
    + `<div class="row bgact"><button type="button" class="pri" data-a="bgadd" data-id="${id}">Añadir a la rutina</button><button type="button" data-a="bgren" data-id="${id}">Renombrar</button><button type="button" class="danger" data-a="bgdel" data-id="${id}">Eliminar</button></div></div>` : '';
  return `<div class="card bgr${ab ? ' ab' : ''}" data-id="${id}"><button type="button" class="bgh" data-a="bgtog" data-id="${id}" aria-expanded="${ab}"><span class="bgn"><b>${esc(g.name || 'Bloque guardado')}</b><small class="mut">${esc(sub)}</small></span><span class="bli-c">${ic('chev', 16)}</span></button>${det}</div>`;
}
function bgListaHTML() {
  const L = bgLista();
  return L.length ? L.map(bgFilaHTML).join('') : '<div class="card empty"><b>Aún no hay bloques guardados</b><p class="mut">En el menú «⋯» de un bloque, elige «Guardar como bloque» y aparecerá aquí.</p></div>';
}
function bgPintaLista() { const l = document.getElementById('bglist'); if (l) l.innerHTML = bgListaHTML(); }
function bgPanel(m) {
  if (!BG || BG.m != (m ? 1 : 0)) return '';
  const c = blCont(BG.m); if (!c || c !== BG.c) { BG = null; return ''; }
  return `<div class="sxov bgov" data-noswipe role="dialog" aria-modal="true" aria-label="Añadir bloque guardado"><div class="sxp"><div class="sxtop"><div class="sxhd"><button type="button" class="sxcan" data-a="bgcerrar">Cerrar</button><div class="sxdest"><small class="mut">Añadir bloque guardado a</small><b>${esc(bgDestino(c))}</b></div></div></div><div class="sxbody"><div id="bglist">${bgListaHTML()}</div></div></div></div>`;
}
// Si el destino ya no es el mismo (otra pestaña, rutina, paciente, plan o día) la hoja se cierra sola: nunca añade a un sitio equivocado. Lo llama render().
function bgValida() { if (BG && (blCont(BG.m) !== BG.c || (BG.m ? !aeEnTab() : !rutMis()))) BG = null; }
function bgAbre(m) { const M = m ? 1 : 0, c = blCont(M); if (!c) return; BG = { m: M, c, ab: null }; if (M && aed) aed.pick = null; render(); }

// ---- Acciones (data-a «bg…») ----
function bgAccion(a, b) {
  if (a == 'bgabre') { bgAbre(b.dataset.m == '1'); return true; }
  if (a == 'bgguarda') {   // «Guardar como bloque» (menú del bloque): no modifica el bloque ni el borrador de lo asignado; solo añade una plantilla
    const M = b.dataset.m == '1', c = blCont(M), bk = c && blPorId(c, b.dataset.b); if (!bk) return true;
    const n = prompt('Nombre del bloque guardado', bgNombreDef(c, bk)); if (n == null) return true;
    const g = bgGuarda(c, bk.id, n); blMenu = null; save(); render(); flash('Guardado como bloque «' + g.name + '»'); return true;
  }
  if (!BG) return false;
  if (a == 'bgcerrar') { BG = null; render(); return true; }
  if (a == 'bgtog') { BG.ab = BG.ab === b.dataset.id ? null : b.dataset.id; bgPintaLista(); return true; }
  const g = bgPorId(b.dataset.id);
  if (a == 'bgadd') {
    const c = blCont(BG.m); if (!g || !c || c !== BG.c) { BG = null; render(); return true; }
    const M = BG.m, bk = bgAnade(c, g); if (!M) save(); if (M && aed) aed.pick = null;
    BG = null; blPleg.delete(bk.id); render(); flash('Bloque «' + (g.name || 'guardado') + '» añadido (' + (g.items || []).length + (((g.items || []).length) == 1 ? ' ejercicio)' : ' ejercicios)')); return true;
  }
  if (a == 'bgren') {
    if (!g) return true; const n = prompt('Nuevo nombre del bloque guardado', g.name || ''); if (n == null) return true;
    const t = String(n).trim(); if (!t) { flash('El nombre no puede estar vacío'); return true; }
    g.name = t; save(); bgPintaLista(); return true;
  }
  if (a == 'bgdel') {
    if (!g) return true;
    if (!confirm('¿Eliminar el bloque guardado «' + (g.name || '') + '»?\n\nLas rutinas y sesiones donde ya lo has usado no cambian.')) return true;
    st.bq = bgTodos().filter(x => x.id !== g.id); if (BG.ab === g.id) BG.ab = null; save(); bgPintaLista(); return true;
  }
  return false;
}
document.addEventListener('keydown', ev => { if (ev.key == 'Escape' && BG) { BG = null; render(); } });
