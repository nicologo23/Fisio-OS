// Entrenamiento del paciente — interfaz (PR 5A, rediseñada el 21/12/2026): la pestaña «Ejercicio» de la ficha es un CALENDARIO de 5 días (04m-calendario.js) y, debajo, SOLO lo de la fecha elegida: la anotación del día y las sesiones de ESE paciente.
// Todo el entrenamiento se asigna a un único paciente: no hay asignación a varios pacientes ni a grupos desde aquí (docs/ejercicio-diseno.md §17).
// Los datos salen de entSesiones / entNota (04l-entrenamiento.js). Editar una sesión usa el editor de asignadas de siempre (04b-edicion.js: borrador, «Guardar» / «Cancelar»); no hay un segundo editor.
// «Añadir sesión» abre el editor general de Rutinas con el paciente y la fecha ya puestos (modo SES): no hay paso intermedio.
// Estado solo en memoria (no se guarda ni se sincroniza; lo que sí se guarda son las sesiones y las anotaciones). Todos los nombres de este archivo empiezan por «ent» o «ses» (comprobar con grep antes de añadir otro). Acciones: data-a="ent…" / "ses…" (entAccion, entInput).
const entNuevo = () => ({ sel: '', mes: false, mv: '', abre: {}, arm: '', mn: '', dmn: false, todo: false, nota: null });
let ENT = entNuevo();   // paciente al que pertenece: fecha elegida ('' = hoy), vista mensual abierta y mes que se ve, sesiones abiertas/cerradas A MANO (true/false), borrado armado, menú ⋯ abierto, menú del día, lista de planes asignados, anotación en edición {f, text, arm}
let SES = null;         // nueva sesión en el editor general de Rutinas: {cid, fecha, draft (rutina transitoria, NO está en st.routines), plt (guardar también como plantilla)}
let entLegado = false;  // true mientras se pintan las listas antiguas con el editor de asignadas ya a la vista en otro sitio (la tarjeta que se está editando no se repite: ni el editor ni su id)
const entId = id => 'ent-' + String(id).replace(/[^\w-]/g, '-');
// Estado de la vista por paciente en un WeakMap (no es una variable global que cambie al pintar la vista previa de otra pantalla: ver tests/gestos-fugas.js). ENT apunta al del paciente que se pinta.
const ENTS = new WeakMap();
function entEntra(c) { if (c) ENTS.delete(c); }   // al abrir la ficha de un paciente se empieza en hoy
function entEstado(c) { let e = ENTS.get(c); if (!e) { e = entNuevo(); ENTS.set(c, e); } ENT = e; return e; }
const entUsoEstado = () => { const c = cc(); return c ? entEstado(c) : ENT; };
const entSel = () => (entFechaOk(ENT.sel) ? ENT.sel : today());   // fecha vista ('' = hoy: así pintar no cambia el estado y «hoy» sigue al reloj)
const entNSerie = s => rsmCalcula(s.cont).series;
// «3 bloques · 7 ejercicios» (sin bloques: solo los ejercicios)
function entSub(s) {
  const r = rsmCalcula(s.cont);
  return [r.bloques ? r.bloques + (r.bloques == 1 ? ' bloque' : ' bloques') : '', r.ejercicios + (r.ejercicios == 1 ? ' ejercicio' : ' ejercicios')].filter(Boolean).join(' · ');
}
// Una sesión sola en el día se ve abierta; con varias, cerradas. Lo que el usuario abre o cierra a mano manda (ENT.abre guarda true/false).
const entAbierta = (s, tot) => (ENT.abre[s.id] !== undefined ? !!ENT.abre[s.id] : tot == 1);
// ¿El editor de asignadas (aed) está abierto sobre esta sesión?
const entEditando = s => !!aed && (s.k == 'p' ? aed.k == 'p' && aed.id == s.obj.id : aed.k == 'w' && aed.id == s.obj.id && aed.d == s.di);
const entDelPaciente = c => !!aed && ((aed.k == 'p' && (c.plans || []).some(p => p.id == aed.id)) || (aed.k == 'w' && cw(c).some(w => w.id == aed.id)));

// ---- El calendario de esta pantalla (el componente es 04m-calendario.js; aquí solo se le dice de dónde salen los datos) ----
calUso('ent', {
  estado: entUsoEstado,
  pon: p => { const e = entUsoEstado(); if ('sel' in p && p.sel === today()) p.sel = ''; Object.assign(e, p); },
  datos: (d, h) => { const c = cc(); return c ? entCuentas(c, d, h) : { n: {}, nt: {} }; },
  alElegir: (f, o) => entAlElegir(f, o),
  bloqueado: () => !!aed,                                        // mientras se edita una sesión no se cambia de fecha (se perdería el borrador)
  suelta: () => !!entUsoEstado().nota,                           // y con una anotación abierta no se queda pegado arriba (teclado)
  antes: () => entAntes()
});
// Antes de cambiar de fecha: si hay una anotación a medias, se pregunta; si no, se cierra sin más
function entAntes() {
  const c = cc(), e = c && entEstado(c), ed = e && e.nota; if (!ed) return true;
  const cur = (entNota(c, ed.f) || { text: '' }).text;
  if (String(ed.text || '').trim() != cur && !confirm('Tienes una anotación sin guardar. ¿Descartarla?')) return false;
  return true;
}
// Se ha elegido otra fecha: el calendario ya se movió solo; aquí se cambia lo de debajo (sin repintar toda la pantalla)
function entAlElegir(f, o) {
  const c = cc(); if (!c) return;
  const e = entEstado(c); e.arm = ''; e.mn = ''; e.nota = null; e.dmn = false; e.todo = false;   // un día nuevo se abre «limpio»: sin menús ni listas de otro día
  const el = o && o.root ? document.getElementById('ent-dia') : null;
  if (!el) { render(); return; }
  el.innerHTML = entDiaHTML(c); calClases('ent'); calAlinea('ent', el);
}
function entDiaRepinta(c) { const el = document.getElementById('ent-dia'); if (!el) { render(); return null; } el.innerHTML = entDiaHTML(c); return el; }

// ---- Dibujo ----
function entSesHTML(c, s, n, tot, ctx) {
  if (entEditando(s)) { ctx.editor = true; return aeHTML(); }
  const ab = entAbierta(s, tot), mn = ab && ENT.mn == s.id, arm = ENT.arm == s.id, id = esc(s.id);
  const meta = [s.k == 'w' ? 'Plan semanal «' + (s.obj.name || '') + '»' : '', s.ded ? 'fecha deducida del plan' : ''].filter(Boolean).join(' · ');
  const nota = s.k == 'p' && s.obj.note ? `<p class="ent-sn">${esc(s.obj.note)}</p>` : '';
  const acc = ab ? `<button type="button" class="ent-ib" data-a="entedit" data-id="${id}" aria-label="Editar sesión">${ic('edit', 18)}</button><button type="button" class="ent-ib${mn ? ' on' : ''}" data-a="entmn" data-id="${id}" aria-expanded="${mn}" aria-label="Más opciones de la sesión">${ic('more', 18)}</button>` : '';
  const cab = `<div class="ent-sh"><button type="button" class="ent-sm" data-a="entop" data-id="${id}" aria-expanded="${ab}"><span class="ent-si">${ic('dumb', 19)}</span><span class="ent-st"><b>${esc(s.nombre)}</b><small>${esc(entSub(s))}</small></span></button>${acc}<button type="button" class="ent-cv" data-a="entop" data-id="${id}" tabindex="-1" aria-hidden="true">${ic('chev', 16)}</button></div>`;
  const menu = mn ? `<div class="ent-mn">${tot > 1 ? `<button type="button" data-a="entmv" data-id="${id}" data-d="-1" ${n == 0 ? 'disabled' : ''}>↑ Subir</button><button type="button" data-a="entmv" data-id="${id}" data-d="1" ${n == tot - 1 ? 'disabled' : ''}>↓ Bajar</button>` : ''}<button type="button" class="danger${arm ? ' arm' : ''}" data-a="entdel" data-id="${id}">${ic('trash', 16)} ${arm ? '¿Eliminar?' : 'Eliminar'}</button></div>` : '';
  const cuerpo = ab ? `<div class="ent-cu">${meta ? `<p class="ent-mt">${esc(meta)}</p>` : ''}${nota}${blLectura(s.cont, false)}</div>` : '';
  return `<div class="ent-s${ab ? ' open' : ''}" id="${entId(s.id)}">${cab}${menu}${cuerpo}</div>`;
}
// Anotación del día: si existe, un bloque compacto (se toca para editarla); si se está editando, el cuadro de texto con Guardar / Cancelar / Eliminar
function entNotaHTML(c, f) {
  const n = entNota(c, f), ed = ENT.nota && ENT.nota.f == f ? ENT.nota : null;
  if (ed) return `<div class="ent-ne"><textarea id="entnt" maxlength="${ENT_NOTA_MAX}" rows="3" placeholder="Anotación para este día" aria-label="Anotación del día">${esc(ed.text)}</textarea><div class="row"><button type="button" class="pri" data-a="entnotaok">Guardar</button><button type="button" data-a="entnotano">Cancelar</button>${n ? `<button type="button" class="danger ent-nd${ed.arm ? ' arm' : ''}" data-a="entnotadel">${ed.arm ? '¿Eliminar?' : 'Eliminar'}</button>` : ''}</div></div>`;
  return n && String(n.text || '').trim() ? `<button type="button" class="ent-nb" data-a="entnota" aria-label="Editar la anotación del día"><span class="ent-ni">${ic('note', 16)}</span><span class="ent-nt">${esc(n.text)}</span></button>` : '';
}
// Todo lo de la fecha elegida (es lo que se repinta al cambiar de día, sin tocar el calendario)
function entDiaHTML(c) {
  const f = entSel(), S = entDia(c, f), ctx = { editor: false }, n = entNota(c, f), hayNota = !!(n && String(n.text || '').trim()), edNota = !!(ENT.nota && ENT.nota.f == f);
  const ses = S.map((s, i) => entSesHTML(c, s, i, S.length, ctx)).join('');
  const enLista = !!aed && !ctx.editor && ENT.todo && entDelPaciente(c);   // se edita desde las listas de siempre: el editor ocupa el sitio de su tarjeta (como antes del 5A)
  const fuera = aed && !ctx.editor && !enLista && entDelPaciente(c) ? aeHTML() : '';   // el editor abierto sobre algo que no es de este día y sin listas a la vista: se enseña arriba para no perderlo
  const nT = cw(c).length + (c.plans || []).length;
  const bt = (!hayNota && !edNota ? `<button type="button" class="ent-ib" data-a="entnota" aria-label="Añadir anotación">${ic('note', 19)}</button>` : '') + `<button type="button" class="ent-ib${ENT.dmn ? ' on' : ''}" data-a="entdmn" aria-expanded="${!!ENT.dmn}" aria-label="Más opciones">${ic('more', 19)}</button>`;
  const tit = `<div class="ent-th"><h3 class="ent-ti">${esc(calFechaLarga(f, today()))}</h3>${bt}</div>`;
  const menu = ENT.dmn ? `<div class="ent-dm"><button type="button" data-a="entpdf">${ic('file', 16)} PDF de la semana</button><button type="button" data-a="enttodo" aria-expanded="${!!ENT.todo}">${ic('list', 16)} Planes y rutinas asignados (${nT})</button></div>` : '';
  entLegado = !enLista; const leg = ENT.todo ? `<div class="ent-leg">${paEjercicioLista(c)}</div>` : ''; entLegado = false;   // (entLegado: las tarjetas de las listas no repiten el editor si ya está en otro sitio)
  return `${tit}${menu}${leg}${fuera}${entNotaHTML(c, f)}${ses}<button type="button" class="ent-add" data-a="entnueva">${ic('plus', 16)} Añadir sesión</button>`;
}
function entHTML(c) {
  entEstado(c);
  return `<div class="ent">${calHTML('ent')}<div id="ent-dia" class="ent-dia">${entDiaHTML(c)}</div></div>`;
}

// PDF de la semana (lunes a domingo) que contiene la fecha elegida: incluye las programadas y varias sesiones por día
function entSpecSemana(c, lunes) {
  const S = entSemana(c, lunes), e = entEtiqueta(lunes), L = [];
  S.forEach(d => d.ses.forEach(s => L.push({ et: D[d.dow].slice(0, 3) + ' ' + fmtC(d.fecha), s })));
  return { athlete: c.name, title: 'Semana ' + e.txt + ' ' + e.anio, sub: 'Planificación de entrenamiento · generado el ' + fmtD(today()), note: '', week: L.map(x => ({ day: x.et, name: x.s.nombre, n: (x.s.cont.items || []).length, sets: entNSerie(x.s) })), sections: L.map(x => ({ heading: x.et + ' - ' + x.s.nombre, items: x.s.cont.items || [], c: x.s.cont })) };
}

// ---- Volver a la ficha del paciente, en la misma fecha, desde el editor general de Rutinas ----
function entVuelve(cid, fecha, abrir) {
  SES = null; tab = 'cli'; masOn = false; st.cc = cid; pdet = true; ptab = 'ej'; const c = st.clients.find(x => x.id == cid);
  if (c) { const e = entEstado(c); if (entFechaOk(fecha)) e.sel = fecha == today() ? '' : fecha; e.mes = false; e.mv = ''; e.nota = null; e.mn = ''; e.dmn = false; e.todo = false; if (abrir) e.abre[abrir] = true; }
  render();
}
// Tras guardar la edición de una sesión (04b-edicion.js): el calendario se queda en la fecha en la que ha quedado, con la sesión abierta
function entTrasEditar(c, id, f) {
  if (!c || !entFechaOk(f)) return; const e = entEstado(c);
  e.sel = f == today() ? '' : f; e.mes = false; e.mv = ''; e.nota = null; e.abre[id] = true;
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
  const e = entEstado(c);
  if (a == 'entop') {
    const S = entDia(c, entSel()), s = S.find(x => x.id == id); if (!s) return true;
    const ab = entAbierta(s, S.length); e.abre[id] = !ab; e.arm = ''; if (ab && e.mn == id) e.mn = ''; entDiaRepinta(c);
  }
  else if (a == 'entmn') { e.mn = e.mn == id ? '' : id; e.arm = ''; entDiaRepinta(c); }
  else if (a == 'entdmn') { e.dmn = !e.dmn; if (!e.dmn) e.todo = false; entDiaRepinta(c); }
  else if (a == 'enttodo') { e.todo = !e.todo; entDiaRepinta(c); }
  else if (a == 'entnueva') {   // abre el editor general de Rutinas con ESTE paciente y la fecha elegida (hoy si no hay ninguna)
    SES = { cid: c.id, fecha: entSel(), plt: false, draft: { id: uid('r'), name: 'Sesión', items: [] } }; tab = 'rut'; masOn = false; e.mn = ''; e.arm = ''; render(); window.scrollTo(0, 0);
  }
  else if (a == 'entedit') {
    const s = entSesiones(c).find(x => x.id == id); if (!s) return true;
    const i = s.k == 'p' ? c.plans.findIndex(p => p.id == s.obj.id) : cw(c).findIndex(w => w.id == s.obj.id);
    e.arm = ''; e.mn = ''; aeAccion('aeedit', { dataset: { k: s.k, i: String(i), d: String(s.di) } });
  }
  else if (a == 'entdel') {
    if (e.arm != id) { e.arm = id; entDiaRepinta(c); return true; }
    e.arm = ''; e.mn = ''; delete e.abre[id]; if (entQuita(c, id)) { save(); flash('Sesión eliminada'); } entDiaRepinta(c); calRefresca('ent');
  }
  else if (a == 'entmv') { if (entMueve(c, id, +b.dataset.d)) { e.arm = ''; save(); entDiaRepinta(c); } }
  else if (a == 'entnota') {
    const f = entSel(); e.nota = { f, text: (entNota(c, f) || { text: '' }).text, arm: false }; entDiaRepinta(c); calClases('ent');
    const t = $('#entnt'); if (t) { t.focus(); try { t.setSelectionRange(t.value.length, t.value.length); } catch (er) { } }
  }
  else if (a == 'entnotaok') {
    const ed = e.nota; if (!ed) return true;
    const cambio = entNotaPon(c, ed.f, ed.text); e.nota = null; if (cambio) { save(); flash(entNota(c, ed.f) ? 'Anotación guardada' : 'Anotación eliminada'); }
    entDiaRepinta(c); calRefresca('ent'); calClases('ent');
  }
  else if (a == 'entnotano') {
    const ed = e.nota; if (!ed) return true;
    if (String(ed.text || '').trim() != (entNota(c, ed.f) || { text: '' }).text && !confirm('¿Descartar los cambios de la anotación?')) return true;
    e.nota = null; entDiaRepinta(c); calClases('ent');
  }
  else if (a == 'entnotadel') {
    const ed = e.nota; if (!ed) return true;
    if (!ed.arm) { ed.arm = true; entDiaRepinta(c); return true; }
    if (entNotaQuita(c, ed.f)) { save(); flash('Anotación eliminada'); }
    e.nota = null; entDiaRepinta(c); calRefresca('ent'); calClases('ent');
  }
  else if (a == 'entver') {   // desde el Resumen: ir a la fecha pedida (y abrir la sesión pedida)
    ptab = 'ej'; if (entFechaOk(b.dataset.f)) e.sel = b.dataset.f == today() ? '' : b.dataset.f; e.mes = false; e.mv = ''; e.nota = null; if (id) e.abre[id] = true; render();
  }
  else if (a == 'entpdf') {
    const L = entLunes(entSel()), S = entSemana(c, L); e.dmn = false; e.todo = false; entDiaRepinta(c);   // el menú se cierra al elegir una acción
    if (!S.some(d => d.ses.length)) { flash('Esa semana no tiene sesiones'); return true; }
    pdfSave(entSpecSemana(c, L), pdfName(c, 'Semana_' + L));
  }
  else return false;
  return true;
}
function entInput(t) {
  if (t.id == 'sesplt' && SES) { SES.plt = t.checked; return true; }
  if (t.id == 'entnt') { const c = cc(), e = c && entEstado(c); if (e && e.nota) e.nota.text = t.value; return true; }
  return false;
}
