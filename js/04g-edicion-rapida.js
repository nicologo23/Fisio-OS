// Edición rápida (PR 3 de «Ejercicio», 21/12/2026): duplicar rutinas, bloques y ejercicios, y editar varios ejercicios a la vez. Diseño: docs/ejercicio-diseno.md §14.
// Todas las copias son PROFUNDAS (sin referencias compartidas) y la lógica de bloques es la de 04c (blClon, blNormaliza, blEdita…): aquí no se duplican reglas de herencia.
// Edición conjunta: modo de selección OPCIONAL dentro del editor (rutinas y lo asignado). Solo se cambian los campos que el usuario RELLENA (un campo vacío nunca sobrescribe);
// «Repeticiones» solo llega a los ejercicios por repeticiones y «Duración» a los isométricos (blCompat); cada valor se escribe con blEdita, así que un valor distinto al general del bloque
// queda como personalizado y uno igual lo hereda; los valores generales del bloque y los ejercicios no seleccionados no se tocan.
// Todos los nombres de este archivo empiezan por «er» (comprobar con grep antes de añadir otro).
let ER = null;   // selección (solo memoria): {m, c: contenedor, sel: [ejercicios], hoja: ¿hoja de edición abierta?, v: valores escritos}
const ER_CAMPOS = [['sets', 'Series'], ['reps', 'Repeticiones'], ['hold', 'Tiempo'], ['dist', 'Distancia'], ['rest', 'Descanso (s)'], ['load', 'Carga']];   // PR 4: tiempo y distancia admiten unidad («2 min», «1,5 km»); la carga se normaliza («2x20kg» → «2 × 20 kg»)
const erActivo = M => !!ER && ER.m == (M ? 1 : 0);
const erEsta = (M, it) => erActivo(M) && ER.sel.includes(it);
const erTxt = n => n ? n + (n == 1 ? ' seleccionado' : ' seleccionados') : 'Ninguno seleccionado';

// ---- Duplicar (lógica pura) ----
// Ejercicio: copia justo después del original, en su mismo bloque (o fuera de bloques), con todos sus valores, notas y personalizaciones
function erDupItem(c, i) { const it = c && c.items && c.items[i]; if (!it) return null; const x = blClon(it); c.items.splice(i + 1, 0, x); return x; }
// Bloque: copia con id nuevo inmediatamente después del original; sus ejercicios se copian apuntando al bloque nuevo. Letras y numeración se recalculan solas.
function erDupBloque(c, bid) {
  const bk = blPorId(c, bid); if (!bk) return null;
  const n = blClon(bk); n.id = uid('b'); if (String(n.name || '').trim()) n.name = String(n.name).trim() + ' (copia)';
  c.blocks.splice(c.blocks.indexOf(bk) + 1, 0, n);
  c.items.filter(it => it.b === bid).map(it => { const x = blClon(it); x.b = n.id; return x; }).forEach(x => c.items.push(x));
  blNormaliza(c); return n;   // la normalización coloca cada bloque en su tramo, en el orden de c.blocks
}
// Rutina: copia completa e independiente (bloques, ejercicios, valores, notas y personalizaciones); se añade al final de la lista de rutinas
// Los bloques de la copia llevan ids NUEVOS (mapa id antiguo → id nuevo) y los ejercicios apuntan a ellos con su `b`: así los estados visuales que se guardan por id de bloque
// (plegado `blPleg`, menú `blMenu`, edición `blEdit`) no se comparten con la rutina original. Estructura, orden, prescripción y personalizaciones (`p`) quedan igual.
// OJO con `blFirma` (la usan las plantillas semanales para reconocer una sesión idéntica por su contenido): incluye los ids de los bloques, así que la copia ya no tiene la misma firma que la original (es lo correcto: son rutinas distintas).
function erDupRutina(r) {
  if (!r) return null;
  const n = blClon(r); n.id = uid('r'); n.name = String(r.name || '').trim() + ' (copia)';
  if (Array.isArray(n.blocks)) {
    const mapa = {};
    n.blocks.forEach(bk => { if (!bk || typeof bk != 'object') return; const nid = uid('b'); if (bk.id != null && !(bk.id in mapa)) mapa[bk.id] = nid; bk.id = nid; });
    (n.items || []).forEach(it => { if (it && it.b != null && it.b in mapa) it.b = mapa[it.b]; });
  }
  return n;
}

// ---- Edición conjunta (lógica pura) ----
// Valores rellenados: los vacíos NO cuentan (no se interpretan como «borrar»)
function erVals(v) { const o = {}; ER_CAMPOS.forEach(([f]) => { const s = String(v && v[f] != null ? v[f] : '').trim(); if (s !== '') o[f] = s; }); return o; }
// Devuelve el texto del primer valor no válido (o '' si todo está bien)
function erError(vals) {
  const ent = (f, min, t) => (f in vals) && !(/^\d+$/.test(vals[f]) && +vals[f] >= min) ? t + ': escribe un número entero' + (min ? ' mayor que 0' : '') : '';
  const dos = (f, mod, t, ej) => (f in vals) && pscDosisCanon(vals[f], mod) == null ? t + ': escribe un número mayor que 0, p. ej. ' + ej : '';
  return ent('sets', 1, 'Series') || dos('hold', 't', 'Tiempo', '30 o 2 min') || dos('dist', 'd', 'Distancia', '20 o 1,5 km') || ent('rest', 0, 'Descanso') || '';
}
// Qué se aplicaría y a quién: [{f, etiqueta, ok:[ejercicios], no:[ejercicios incompatibles]}] solo de los campos rellenados
function erPlan(c, items, vals) {
  return ER_CAMPOS.filter(([f]) => f in vals).map(([f, t]) => ({ f, etiqueta: t, ok: items.filter(it => blCompat(it, f)), no: items.filter(it => !blCompat(it, f)) }));
}
function erAplica(c, items, vals) {
  const plan = erPlan(c, items, vals);
  const val = f => (f == 'hold' ? pscDosisCanon(vals[f], 't') : f == 'dist' ? pscDosisCanon(vals[f], 'd') : f == 'load' ? pscCargaCanon(vals[f]) : vals[f]);   // PR 4: valor normalizado; en ejercicios con series personalizadas llega a TODAS sus series
  plan.forEach(p => p.ok.forEach(it => blEdita(c, it, p.f, val(p.f))));
  return plan;
}
const erNombres = L => { const n = L.map(it => { const e = byId(it.e); return e ? e.n : '(borrado)'; }); return n.slice(0, 3).join(', ') + (n.length > 3 ? ' y ' + (n.length - 3) + ' más' : ''); };
const erAfectados = plan => { const s = new Set(); plan.forEach(p => p.ok.forEach(it => s.add(it))); return s.size; };

// ---- Estado de la selección ----
function erInicia(M) { const c = blCont(M); if (!c || (c.items || []).length < 2) return; ER = { m: M ? 1 : 0, c, sel: [], hoja: false, v: {} }; if (M && aed) aed.pick = null; render(); }
function erValida() {   // lo llama render(): si cambió el destino (otra pestaña, rutina, paciente, plan o día) la selección se descarta
  if (!ER) return;
  if (blCont(ER.m) !== ER.c || (ER.m ? !aeEnTab() : !rutMis())) { ER = null; return; }
  ER.sel = ER.sel.filter(it => ER.c.items.includes(it)); if (ER.hoja && !ER.sel.length) erCierraHoja();
}
// Cerrar la hoja de edición conjunta SIN aplicar (Cancelar, Escape o selección vacía): se descartan los valores escritos y se conserva la selección de ejercicios
function erCierraHoja() { if (!ER) return; ER.hoja = false; ER.v = {}; }
const erDelBloque = bid => ER.c.items.filter(it => it.b === bid);
function erAlterna(it) { const k = ER.sel.indexOf(it); k < 0 ? ER.sel.push(it) : ER.sel.splice(k, 1); }

// ---- Pantalla ----
function erCabHTML(M) {
  if (!erActivo(M)) return '';
  const m = M ? 1 : 0;
  return `<div class="erhead"><b>Selecciona ejercicios</b><span><button type="button" data-a="ertodos" data-m="${m}">Todos</button><button type="button" data-a="erninguno" data-m="${m}">Ninguno</button></span></div>`;
}
function erBarHTML(M) {
  if (!erActivo(M)) return '';
  const n = ER.sel.length, m = M ? 1 : 0;
  return `<div class="erbar" data-noswipe><span id="ercnt">${erTxt(n)}</span><button type="button" data-a="ercancel" data-m="${m}">Cancelar</button><button type="button" id="eredit" class="pri" data-a="eredit" data-m="${m}"${n ? '' : ' disabled'}>Editar</button></div><div class="erspace"></div>`;
}
// Estado de la casilla de un bloque: all / some / none
const erEstadoBloque = bid => { const L = erDelBloque(bid), n = L.filter(it => ER.sel.includes(it)).length; return !L.length || !n ? 'none' : n == L.length ? 'all' : 'some'; };
function erPinta() {   // actualiza casillas y barra SIN repintar la pantalla (no se pierde el desplazamiento)
  if (!ER) return;
  document.querySelectorAll(`#app .bli[data-bm="${ER.m}"]`).forEach(card => { const it = ER.c.items[+card.dataset.bi], on = !!it && ER.sel.includes(it); card.classList.toggle('sel', on); const h = card.querySelector('.bli-h'); if (h) h.setAttribute('aria-checked', on); });
  document.querySelectorAll(`#app .erbk[data-m="${ER.m}"]`).forEach(b => { const s = erEstadoBloque(b.dataset.b); b.className = 'erbk ' + s; b.setAttribute('aria-checked', s == 'all' ? 'true' : s == 'some' ? 'mixed' : 'false'); });
  const t = document.getElementById('ercnt'), b = document.getElementById('eredit'); if (t) t.textContent = erTxt(ER.sel.length); if (b) b.disabled = !ER.sel.length;
}
// Hoja de edición conjunta: solo se aplican los campos RELLENADOS
function erInfoHTML() {
  const vals = erVals(ER.v), err = erError(vals), plan = erPlan(ER.c, ER.sel, vals);
  if (!plan.length) return '<p class="mut">Rellena solo los campos que quieras cambiar. Los vacíos no se tocan.</p>';
  return (err ? `<p class="erer">${esc(err)}</p>` : '') + plan.map(p => `<p class="mut">${esc(p.etiqueta)} → ${esc(vals[p.f])} · ${p.ok.length} de ${ER.sel.length}${p.no.length ? ` <span class="erno">(no se aplica a ${esc(erNombres(p.no))})</span>` : ''}</p>`).join('');
}
function erBoton() {
  const vals = erVals(ER.v), n = erAfectados(erPlan(ER.c, ER.sel, vals)), ok = n > 0 && !erError(vals);
  return { off: !ok, txt: ok ? 'Aplicar a ' + n + (n == 1 ? ' ejercicio' : ' ejercicios') : 'Aplicar' };
}
function erPintaHoja() { const i = document.getElementById('erinfo'), b = document.getElementById('erok'); if (i) i.innerHTML = erInfoHTML(); if (b) { const x = erBoton(); b.disabled = x.off; b.textContent = x.txt; } }
function erHojaHTML(M) {
  if (!erActivo(M) || !ER.hoja) return '';
  const x = erBoton(), v = f => esc(ER.v[f] || ''), at = f => `data-er="${f}" placeholder="Sin cambios" value="${v(f)}"`;
  return `<div class="sxov erov" data-noswipe role="dialog" aria-modal="true" aria-label="Editar ejercicios seleccionados"><div class="sxp"><div class="sxtop"><div class="sxhd"><button type="button" class="sxcan" data-a="ercerrar" data-m="${M ? 1 : 0}">Cancelar</button><div class="sxdest"><small class="mut">Editar a la vez</small><b>${erTxt(ER.sel.length)}</b></div></div></div>`
    + `<div class="sxbody"><div class="fld erf"><label>Series<input type="number" min="1" inputmode="numeric" ${at('sets')}></label><label>Repeticiones<input ${at('reps')}></label><label>Tiempo (s o min)<input inputmode="decimal" ${at('hold')}></label><label>Distancia (m o km)<input inputmode="decimal" ${at('dist')}></label><label>Descanso (s)<input type="number" min="0" inputmode="numeric" ${at('rest')}></label><label>Carga<input ${at('load')}></label></div><div id="erinfo" class="erinfo">${erInfoHTML()}</div></div>`
    + `<div class="sxfoot"><button type="button" id="erok" class="pri" data-a="erok" data-m="${M ? 1 : 0}"${x.off ? ' disabled' : ''}>${esc(x.txt)}</button></div></div></div>`;
}
function erInput(t) {
  if (!ER || !t || !t.dataset || !t.dataset.er) return false;
  ER.v[t.dataset.er] = t.value; erPintaHoja(); return true;
}

// ---- Acciones (data-a «er…») ----
function erAccion(a, b) {
  const M = b.dataset.m == '1', i = +b.dataset.i;
  if (a == 'erduprut') {   // duplicar la rutina seleccionada: copia independiente, que pasa a ser la rutina abierta para renombrarla
    const r = cur(), n = erDupRutina(r); if (!n) return true;
    st.routines.push(n); st.active = n.id; save(); render(); const f = $('#rn'); if (f) { f.focus(); f.select(); } flash('Rutina duplicada: puedes cambiarle el nombre'); return true;
  }
  if (a == 'erdup' || a == 'erdupb') {
    const c = blCont(M); if (!c) return true;
    if (a == 'erdup') { const x = erDupItem(c, i); if (!x) return true; blAb.add(x); flash('Ejercicio duplicado'); }
    else { const n = erDupBloque(c, b.dataset.b); if (!n) return true; blMenu = null; blPleg.delete(n.id); flash('Bloque duplicado: ahora es el ' + blLetraDe(c, n)); }
    if (!M) save(); if (M && aed) aed.pick = null; render(); return true;
  }
  if (a == 'ersel') { erInicia(M); return true; }
  if (!ER || ER.m != (M ? 1 : 0)) return false;
  if (a == 'ercancel') { ER = null; render(); return true; }
  if (a == 'erpick') { const it = ER.c.items[i]; if (it) { erAlterna(it); erPinta(); } return true; }
  if (a == 'erbk') { const L = erDelBloque(b.dataset.b), todo = L.length && L.every(it => ER.sel.includes(it)); L.forEach(it => { const k = ER.sel.indexOf(it); if (todo) { if (k >= 0) ER.sel.splice(k, 1); } else if (k < 0) ER.sel.push(it); }); erPinta(); return true; }
  if (a == 'ertodos') { ER.sel = ER.c.items.slice(); erPinta(); return true; }
  if (a == 'erninguno') { ER.sel = []; erPinta(); return true; }
  if (a == 'eredit') { if (ER.sel.length) { ER.hoja = true; render(); } return true; }
  if (a == 'ercerrar') { erCierraHoja(); render(); return true; }
  if (a == 'erok') {
    const vals = erVals(ER.v), err = erError(vals); if (err) { flash(err); return true; }
    const items = ER.sel.filter(it => ER.c.items.includes(it)), c = ER.c, plan = erAplica(c, items, vals), n = erAfectados(plan);
    if (!n) { flash('Ninguno de los ejercicios seleccionados admite esos campos'); return true; }
    const no = plan.filter(p => p.no.length).map(p => p.etiqueta + ' no se aplicó a ' + p.no.length + ' (' + erNombres(p.no) + ')');
    if (!ER.m) save(); ER = null; render();
    flash('Aplicado a ' + n + (n == 1 ? ' ejercicio' : ' ejercicios') + (no.length ? ' · ' + no.join(' · ') : ''), no.length ? 5000 : 1800); return true;
  }
  return false;
}
document.addEventListener('keydown', ev => { if (ev.key == 'Escape' && ER && ER.hoja) { erCierraHoja(); render(); } });
