// Entrenamiento del paciente — interfaz (PR 5A, 21/12/2026): vista semanal navegable dentro de la pestaña «Ejercicio» de la ficha, sesiones desplegables, varias por día, añadir (rutina guardada o nueva) y modo «nueva sesión» del editor general de Rutinas.
// Los datos salen de entSesiones (04l-entrenamiento.js). Editar una sesión usa el editor de asignadas de siempre (04b-edicion.js: borrador, «Guardar» / «Cancelar»); no hay un segundo editor.
// Estado solo en memoria (no se guarda ni se sincroniza). Todos los nombres de este archivo empiezan por «ent» o «ses» (comprobar con grep antes de añadir otro). Acciones: data-a="ent…" / "ses…" (entAccion, entInput).
const entNuevo = () => ({ sem: '', abre: {}, add: '', modo: '', q: '', arm: '', todo: false });
let ENT = entNuevo();   // paciente al que pertenece, lunes de la semana vista, sesiones desplegadas, día con el panel «añadir», buscador de rutinas, borrado armado, lista completa
let SES = null;                                                                          // nueva sesión en el editor general de Rutinas: {cid, fecha, draft (rutina transitoria, NO está en st.routines), plt (guardar también como plantilla)}
let entLegado = false;                                                                   // true mientras se pintan las listas antiguas (para no repetir el editor de asignadas)
const entId = id => 'ent-' + String(id).replace(/[^\w-]/g, '-');
// Estado de la vista por paciente en un WeakMap (no es una variable global que cambie al pintar la vista previa de otra pantalla: ver tests/gestos-fugas.js). ENT apunta al del paciente que se pinta.
const ENTS = new WeakMap();
function entEntra(c) { if (c) ENTS.delete(c); }   // al abrir la ficha de un paciente se empieza en la semana actual
const entSemV = () => entFechaOk(ENT.sem) ? ENT.sem : entLunes(today());   // semana vista ('' = la actual: así pintar no cambia el estado)
function entEstado(c) { let e = ENTS.get(c); if (!e) { e = entNuevo(); ENTS.set(c, e); } ENT = e; return e; }
const entNSerie = s => rsmCalcula(s.cont).series;

// ¿El editor de asignadas (aed) está abierto sobre esta sesión?
const entEditando = s => !!aed && (s.k == 'p' ? aed.k == 'p' && aed.id == s.obj.id : aed.k == 'w' && aed.id == s.obj.id && aed.d == s.di);

function entSesHTML(c, s, n, tot, ctx) {
  if (entEditando(s)) { ctx.editor = true; return aeHTML(); }
  const ab = !!ENT.abre[s.id], arm = ENT.arm == s.id, fut = entFutura(s.fecha);
  const etiq = [s.k == 'w' ? 'Plan semanal' : '', s.ded ? 'fecha deducida' : '', fut ? 'programada' : ''].filter(Boolean).join(' · ');
  const cab = `<button type="button" class="ent-sh" data-a="entop" data-id="${esc(s.id)}" aria-expanded="${ab}"><span class="ent-st"><b>${esc(s.nombre)}</b><small>${esc(entResumen(s))}${etiq ? ' · ' + esc(etiq) : ''}</small></span><span class="ent-chv" aria-hidden="true">${ic('chev', 16)}</span></button>`;
  const nota = s.k == 'p' && s.obj.note ? `<p class="mut ent-nota">${esc(s.obj.note)}</p>` : '';
  const mv = tot > 1 ? `<button type="button" class="ent-ib" data-a="entmv" data-id="${esc(s.id)}" data-d="-1" aria-label="Subir sesión" ${n == 0 ? 'disabled' : ''}>↑</button><button type="button" class="ent-ib" data-a="entmv" data-id="${esc(s.id)}" data-d="1" aria-label="Bajar sesión" ${n == tot - 1 ? 'disabled' : ''}>↓</button>` : '';
  const cuerpo = ab ? `<div class="ent-cu">${nota}${blLectura(s.cont, false)}<div class="ent-ac">${mv}<button type="button" class="ent-ib" data-a="entedit" data-id="${esc(s.id)}">${ic('edit', 16)} Editar</button><button type="button" class="ent-ib${arm ? ' danger' : ''}" data-a="entdel" data-id="${esc(s.id)}" aria-label="Eliminar sesión">${ic('trash', 16)}${arm ? ' ¿Eliminar?' : ''}</button></div></div>` : '';
  return `<div class="ent-s${ab ? ' open' : ''}" id="${entId(s.id)}">${cab}${cuerpo}</div>`;
}

function entAddHTML(c, f) {
  if (ENT.add != f) return '';
  const R = st.routines || [];
  if (ENT.modo != 'rut') return `<div class="ent-add"><button type="button" data-a="entusar" ${R.length ? '' : 'disabled'}>Usar una rutina</button><button type="button" data-a="entnueva">Nueva rutina</button><button type="button" class="ent-x" data-a="entaddx" aria-label="Cerrar">${ic('x', 16)}</button></div>${R.length ? '' : '<p class="mut ent-nota">Aún no tienes rutinas guardadas.</p>'}`;
  return `<div class="ent-add ent-sel"><div class="row"><input id="entq" type="search" placeholder="Buscar rutina…" autocomplete="off" value="${esc(ENT.q)}" aria-label="Buscar rutina"><button type="button" class="ent-x" data-a="entaddx" aria-label="Cerrar">${ic('x', 16)}</button></div><div id="entlst" class="ent-lst">${entListaRutinas()}</div></div>`;
}
function entListaRutinas() {
  const q = paNorm(ENT.q || '').trim(), R = (st.routines || []).filter(r => !q || paNorm(r.name || '').includes(q));
  return R.length ? R.map(r => `<button type="button" class="ent-r" data-a="entpick" data-id="${esc(r.id)}"><b>${esc(r.name || 'Rutina')}</b><small>${esc(rsmLinea(rsmCalcula(r)))}</small></button>`).join('') : '<p class="mut ent-nota">Ninguna rutina coincide.</p>';
}

function entDiaHTML(c, d, ctx) {
  const hoy = d.fecha == today(), dn = D[d.dow], vac = !d.ses.length && ENT.add != d.fecha;
  const cab = `<div class="ent-dh"><span class="ent-dn"><b>${esc(dn.slice(0, 3))}</b> ${esc(fmtC(d.fecha))}${hoy ? ' <i class="ent-ht">Hoy</i>' : ''}</span><button type="button" class="ent-plus" data-a="entadd" data-f="${d.fecha}" aria-label="Añadir sesión el ${esc(dn)} ${esc(fmtC(d.fecha))}">${ic('plus', 16)}</button></div>`;
  return `<section class="ent-d${hoy ? ' hoy' : ''}${vac ? ' vac' : ''}" data-f="${d.fecha}">${cab}${d.ses.map((s, n) => entSesHTML(c, s, n, d.ses.length, ctx)).join('')}${entAddHTML(c, d.fecha)}</section>`;
}

function entHTML(c) {
  entEstado(c); const L = entSemV(), W = entSemana(c, L), e = entEtiqueta(L), act = entLunes(today()), rel = L == act ? 'Esta semana' : L < act ? 'Anterior' : 'Próxima';
  const ctx = { editor: false }, dias = W.map(d => entDiaHTML(c, d, ctx)).join('');
  // si el editor abierto queda fuera de la semana vista (p. ej. al cambiar de día dentro de un plan que cruza de semana), se enseña arriba para no perderlo
  const ed = aed && !ctx.editor && ((aed.k == 'p' && (c.plans || []).some(p => p.id == aed.id)) || (aed.k == 'w' && cw(c).some(w => w.id == aed.id))) ? aeHTML() : '';
  const cab = `<div class="ent-h"><button type="button" class="ent-nv" data-a="entsem" data-d="-1" aria-label="Semana anterior">‹</button><div class="ent-t"><b>${esc(e.txt)}</b><small>${esc(e.anio)} · ${esc(rel)}</small></div><button type="button" class="ent-nv" data-a="entsem" data-d="1" aria-label="Semana siguiente">›</button><button type="button" class="ent-hoy${L == act ? ' on' : ''}" data-a="enthoy">Hoy</button><label class="ent-cal" title="Ir a una fecha">${ic('cal', 18)}<input type="date" id="entf" value="${L}" aria-label="Ir a una fecha"></label><button type="button" class="ent-ib" data-a="entpdf" aria-label="PDF de la semana" title="PDF de la semana">${ic('file', 18)}</button></div>`;
  entLegado = true; const leg = ENT.todo ? `<div class="ent-leg">${paEjercicioLista(c)}</div>` : ''; entLegado = false;
  const nT = cw(c).length + (c.plans || []).length;
  return `<div class="ent">${cab}${ed}<div class="ent-dias">${dias}</div><button type="button" class="ent-more" data-a="enttodo" aria-expanded="${ENT.todo}">${ENT.todo ? 'Ocultar' : 'Ver'} todos los planes y rutinas asignados (${nT})</button>${leg}</div>`;
}

// PDF de la semana vista (incluye las programadas y varias sesiones por día)
function entSpecSemana(c, lunes) {
  const S = entSemana(c, lunes), e = entEtiqueta(lunes), L = [];
  S.forEach(d => d.ses.forEach(s => L.push({ et: D[d.dow].slice(0, 3) + ' ' + fmtC(d.fecha), s })));
  return { athlete: c.name, title: 'Semana ' + e.txt + ' ' + e.anio, sub: 'Planificación de entrenamiento · generado el ' + fmtD(today()), note: '', week: L.map(x => ({ day: x.et, name: x.s.nombre, n: (x.s.cont.items || []).length, sets: entNSerie(x.s) })), sections: L.map(x => ({ heading: x.et + ' - ' + x.s.nombre, items: x.s.cont.items || [], c: x.s.cont })) };
}

// ---- Volver a la semana del paciente desde el que se empezó ----
function entVuelve(cid, fecha, abrir) {
  SES = null; tab = 'cli'; masOn = false; st.cc = cid; pdet = true; ptab = 'ej'; const c = st.clients.find(x => x.id == cid); if (c) entEstado(c);
  if (fecha) ENT.sem = entLunes(fecha); ENT.add = ''; ENT.modo = ''; ENT.q = ''; if (abrir) ENT.abre[abrir] = true; render();
}

// ---- Modo «nueva sesión» del editor general de Rutinas ----
const sesIzq = () => { const c = st.clients.find(x => x.id == SES.cid); return `<div class="card ses-ban"><b>Nueva sesión</b><span class="mut">${esc(c ? c.name : '')} · ${esc(D[entDow(SES.fecha)])} ${esc(fmtC(SES.fecha))}</span><small class="mut">Se guarda solo para este paciente y esta fecha. No se añade a Rutinas salvo que lo marques.</small><div class="row"><button type="button" class="pri" data-a="sesok">Guardar sesión</button><button type="button" data-a="sesno">Cancelar</button></div><label class="ses-chk"><input type="checkbox" id="sesplt" ${SES.plt ? 'checked' : ''}> Guardar también como plantilla en Rutinas</label></div>`; };   // los botones van ARRIBA: así no hay que recorrer todo el editor para guardar

// ---- Acciones ----
function entAccion(a, b) {
  const c = cc(), id = b.dataset.id;
  if (a == 'sesok' || a == 'sesno') {
    if (!SES) return true;
    if (a == 'sesno') { if ((SES.draft.items || []).length && !confirm('¿Descartar esta sesión? No se guardará nada.')) return true; entVuelve(SES.cid, SES.fecha); return true; }
    const p0 = st.clients.find(x => x.id == SES.cid), r = SES.draft, nm = String(r.name || '').trim();
    if (!p0) { flash('El paciente ya no existe'); SES = null; render(); return true; }
    if (!(r.items || []).length) { flash('Añade al menos un ejercicio'); return true; }
    if (!nm) { flash('Pon un nombre a la sesión'); return true; }
    const p = entCrea(p0, SES.fecha, nm, r); if (SES.plt) st.routines.push(Object.assign({ id: uid('r'), name: nm }, blCopia(r)));
    save(); flash(SES.plt ? 'Sesión guardada y añadida a Rutinas' : 'Sesión guardada'); entVuelve(SES.cid, SES.fecha, 'p:' + p.id); return true;
  }
  if (!c) return a.slice(0, 3) == 'ent';
  entEstado(c);
  if (a == 'entsem') { ENT.sem = entSuma(entSemV(), 7 * +b.dataset.d); ENT.add = ''; ENT.arm = ''; render(); }
  else if (a == 'enthoy') { ENT.sem = entLunes(today()); ENT.add = ''; ENT.arm = ''; render(); }
  else if (a == 'entop') { ENT.abre[id] = !ENT.abre[id]; ENT.arm = ''; render(); }
  else if (a == 'enttodo') { ENT.todo = !ENT.todo; render(); }
  else if (a == 'entadd') { ENT.add = ENT.add == b.dataset.f ? '' : b.dataset.f; ENT.modo = ''; ENT.q = ''; render(); }
  else if (a == 'entaddx') { ENT.add = ''; ENT.modo = ''; ENT.q = ''; render(); }
  else if (a == 'entusar') { ENT.modo = 'rut'; ENT.q = ''; render(); const q = $('#entq'); if (q) q.focus(); }
  else if (a == 'entpick') {
    const r = (st.routines || []).find(x => x.id == id), p = r && entCrea(c, ENT.add, r.name, r);
    if (!p) { flash('Esa rutina no tiene ejercicios'); return true; }
    ENT.add = ''; ENT.modo = ''; ENT.q = ''; ENT.abre['p:' + p.id] = true; save(); flash('Sesión añadida'); render();
  }
  else if (a == 'entnueva') {
    const f = ENT.add; if (!entFechaOk(f)) return true;
    SES = { cid: c.id, fecha: f, plt: false, draft: { id: uid('r'), name: 'Sesión', items: [] } }; tab = 'rut'; masOn = false; ENT.add = ''; ENT.modo = ''; render(); window.scrollTo(0, 0);
  }
  else if (a == 'entedit') {
    const s = entSesiones(c).find(x => x.id == id); if (!s) return true;
    const i = s.k == 'p' ? c.plans.findIndex(p => p.id == s.obj.id) : cw(c).findIndex(w => w.id == s.obj.id);
    ENT.arm = ''; aeAccion('aeedit', { dataset: { k: s.k, i: String(i), d: String(s.di) } });
  }
  else if (a == 'entdel') {
    if (ENT.arm != id) { ENT.arm = id; render(); return true; }
    ENT.arm = ''; delete ENT.abre[id]; if (entQuita(c, id)) { save(); flash('Sesión eliminada'); } render();
  }
  else if (a == 'entmv') { if (entMueve(c, id, +b.dataset.d)) { ENT.arm = ''; save(); render(); } }
  else if (a == 'entver') {   // desde el Resumen: ir a la semana (y abrir la sesión) pedida
    ptab = 'ej'; if (b.dataset.f) ENT.sem = entLunes(b.dataset.f); if (id) ENT.abre[id] = true; render();
    const e = id && document.getElementById(entId(id)); if (e) { try { e.scrollIntoView({ block: 'center' }); } catch (er) { } }
  }
  else if (a == 'entpdf') { const S = entSemana(c, entSemV()); if (!S.some(d => d.ses.length)) { flash('Esta semana no tiene sesiones'); return true; } pdfSave(entSpecSemana(c, entSemV()), pdfName(c, 'Semana_' + entSemV())); }
  else return false;
  return true;
}
function entInput(t) {
  if (t.id == 'sesplt' && SES) { SES.plt = t.checked; return true; }
  if (t.id == 'entq') { ENT.q = t.value; const l = $('#entlst'); if (l) l.innerHTML = entListaRutinas(); return true; }
  if (t.id == 'entf') { if (entFechaOk(t.value)) { ENT.sem = entLunes(t.value); ENT.add = ''; ENT.arm = ''; render(); } return true; }
  return false;
}
