// Entrenamiento del paciente — interfaz (PR 5A, rediseñada el 21/12/2026): la pestaña «Ejercicio» de la ficha es un CALENDARIO de 5 días (04m-calendario.js) y, debajo, SOLO lo de la fecha elegida: la anotación del día y las sesiones de ESE paciente.
// Todo el entrenamiento se asigna a un único paciente: no hay asignación a varios pacientes ni a grupos desde aquí (docs/ejercicio-diseno.md §17).
// Los datos salen de entSesiones / entNota (04l-entrenamiento.js). Editar una sesión usa el editor de asignadas de siempre (04b-edicion.js: borrador, «Guardar» / «Cancelar»); no hay un segundo editor.
// «Añadir sesión» abre el editor general de Rutinas con el paciente y la fecha ya puestos (modo SES): no hay paso intermedio.
// Estado solo en memoria (no se guarda ni se sincroniza; lo que sí se guarda son las sesiones y las anotaciones). Todos los nombres de este archivo empiezan por «ent» o «ses» (comprobar con grep antes de añadir otro). Acciones: data-a="ent…" / "ses…" (entAccion, entInput).
// Anotación SIN GUARDAR (v-81, ajustes finales del PR #74): el borrador (ENT.nota) no se pierde nunca sin avisar. Se conserva al ir al editor de Rutinas y volver, al guardar o cancelar una sesión, al editar una sesión,
// al cambiar de pestaña, de paciente o salir de la ficha, y cuando la sincronización reconstruye los datos. Solo se pregunta (entAntes) cuando una acción de verdad lo descartaría: cambiar de fecha o «ver calendario» del Resumen con texto cambiado.
// El calendario sigue pegado arriba también al escribir; solo se suelta al editar una sesión (lock). Docs: docs/ejercicio-diseno.md §17.
const entNuevo = () => ({ sel: '', mes: false, mv: '', abre: {}, arm: '', mn: '', dmn: false, todo: false, nota: null });
let ENT = entNuevo();   // paciente al que pertenece: fecha elegida ('' = hoy), vista mensual abierta y mes que se ve, sesiones abiertas/cerradas A MANO (true/false), borrado armado, menú ⋯ abierto, menú del día, lista de planes asignados, anotación en edición {f, text, arm}
let SES = null;         // nueva sesión en el editor general de Rutinas: {cid, fecha, draft (rutina transitoria, NO está en st.routines), plt (guardar también como plantilla)}
let entLegado = false;  // true mientras se pintan las listas antiguas con el editor de asignadas ya a la vista en otro sitio (la tarjeta que se está editando no se repite: ni el editor ni su id)
const entId = id => 'ent-' + String(id).replace(/[^\w-]/g, '-');
// Estado de la vista por paciente, POR ID (no por objeto): al sincronizar con otro dispositivo los datos se reconstruyen entero (Datos.fusionar) y los objetos de los pacientes son nuevos; guardado por objeto se perdía todo, también la anotación a medias.
// (No es una variable global que cambie al pintar la vista previa de otra pantalla: ver tests/gestos-fugas.js.) ENT apunta al del paciente que se pinta.
const ENTS = new Map();
// Texto de una anotación tal y como se guardaría (entNotaPon) y ¿tiene el borrador cambios respecto a lo guardado? (sin cambios no hay nada que perder: no se pregunta ni se conserva)
const entNotaTexto = t => String(t == null ? '' : t).replace(/\r\n?/g, '\n').trim().slice(0, ENT_NOTA_MAX);
const entNotaSucia = (c, ed) => !!ed && entNotaTexto(ed.text) != entNotaTexto((entNota(c, ed.f) || { text: '' }).text);
// Al abrir la ficha de un paciente se empieza en hoy… salvo que tenga una anotación con cambios sin guardar: entonces se abre en SU fecha y con el cuadro y el texto a la vista
function entEntra(c) {
  if (!c) return; const n = (ENTS.get(c.id) || {}).nota; ENTS.delete(c.id);
  const e = entEstado(c);   // estado nuevo (y ENT al día)
  if (n && entNotaSucia(c, n)) { e.nota = n; e.sel = n.f == today() ? '' : n.f; }
}
function entEstado(c) { let e = ENTS.get(c.id); if (!e) { e = entNuevo(); ENTS.set(c.id, e); } ENT = e; return e; }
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
const entEditando = s => !!aed && !aed.tpl && (s.k == 'p' ? aed.k == 'p' && aed.id == s.obj.id : aed.k == 'w' && aed.id == s.obj.id && aed.d == s.di);
const entDelPaciente = c => !!aed && !aed.tpl && ((aed.k == 'p' && (c.plans || []).some(p => p.id == aed.id)) || (aed.k == 'w' && cw(c).some(w => w.id == aed.id)));

// ---- El calendario de esta pantalla (el componente es 04m-calendario.js; aquí solo se le dice de dónde salen los datos) ----
calUso('ent', {
  estado: entUsoEstado,
  pon: p => { const e = entUsoEstado(); if ('sel' in p && p.sel === today()) p.sel = ''; Object.assign(e, p); },
  datos: (d, h) => { const c = cc(); return c ? entCuentas(c, d, h) : { n: {}, nt: {} }; },
  alElegir: (f, o) => entAlElegir(f, o),
  bloqueado: () => !!aed && !aed.tpl,                            // mientras se edita una sesión no se cambia de fecha (se perdería el borrador) y el calendario no se queda pegado arriba: es lo ÚNICO que lo suelta (al escribir una anotación sigue fijo)
  antes: f => entAntes(f)
});
// Antes de ir a la fecha `f`: si hay una anotación con texto cambiado en OTRA fecha, se pregunta (true = adelante, se descartará); sin cambios, o en la misma fecha, no se pregunta nada
function entAntes(f) {
  const c = cc(), e = c && entEstado(c), ed = e && e.nota; if (!ed || (f && f == ed.f) || !entNotaSucia(c, ed)) return true;
  return confirm('Tienes una anotación sin guardar. ¿Descartarla?');
}
// Se ha elegido otra fecha: el calendario ya se movió solo; aquí se cambia lo de debajo (sin repintar toda la pantalla)
function entAlElegir(f, o) {
  const c = cc(); if (!c) return;
  const e = entEstado(c); e.arm = ''; e.mn = ''; e.dmn = false; e.todo = false;   // un día nuevo se abre «limpio»: sin menús ni listas de otro día
  if (e.nota && e.nota.f != f) e.nota = null;   // el cuadro de OTRA fecha se cierra (si tenía texto cambiado ya se preguntó en entAntes); si se vuelve a elegir la misma fecha, se queda tal cual
  const el = o && o.root ? document.getElementById('ent-dia') : null;
  if (!el) { render(); return; }
  entDiaRepinta(c); calAlinea('ent', el);
}
// Repinta lo de la fecha elegida (el calendario no se toca) y marca si se está escribiendo (CSS .ent.escribe: reserva de espacio para el teclado)
function entDiaRepinta(c) {
  const el = document.getElementById('ent-dia'); if (!el) { render(); return null; }
  el.innerHTML = entDiaHTML(c); if (el.parentElement) el.parentElement.classList.toggle('escribe', !!entEstado(c).nota); return el;
}

// ---- Dibujo ----
function entSesHTML(c, s, n, tot, ctx) {
  if (entEditando(s)) { ctx.editor = true; return aeHTML(); }
  const ab = entAbierta(s, tot), mn = ab && ENT.mn == s.id, arm = ENT.arm == s.id, id = esc(s.id);
  const meta = [s.k == 'w' ? 'Plan semanal «' + (s.obj.name || '') + '»' : '', s.ded ? 'fecha deducida del plan' : '', sacLesTag(c, s)].filter(Boolean).join(' · ');
  const nota = s.k == 'p' && s.obj.note ? `<p class="ent-sn">${esc(s.obj.note)}</p>` : '';
  const acc = ab ? `<button type="button" class="ent-ib" data-a="entedit" data-id="${id}" aria-label="Editar sesión">${ic('edit', 18)}</button><button type="button" class="ent-ib${mn ? ' on' : ''}" data-a="entmn" data-id="${id}" aria-expanded="${mn}" aria-label="Más opciones de la sesión">${ic('more', 18)}</button>` : '';
  const cab = `<div class="ent-sh"><button type="button" class="ent-sm" data-a="entop" data-id="${id}" aria-expanded="${ab}"><span class="ent-si">${ic('dumb', 19)}</span><span class="ent-st"><b>${esc(s.nombre)}</b><small>${esc(entSub(s))}</small></span></button>${acc}<button type="button" class="ent-cv" data-a="entop" data-id="${id}" tabindex="-1" aria-hidden="true">${ic('chev', 16)}</button></div>`;
  const menu = mn ? `<div class="ent-mn">${tot > 1 ? `<button type="button" data-a="entmv" data-id="${id}" data-d="-1" ${n == 0 ? 'disabled' : ''}>↑ Subir</button><button type="button" data-a="entmv" data-id="${id}" data-d="1" ${n == tot - 1 ? 'disabled' : ''}>↓ Bajar</button>` : ''}${sacMenuHTML(c, s)}<button type="button" class="danger${arm ? ' arm' : ''}" data-a="entdel" data-id="${id}">${ic('trash', 16)} ${arm ? '¿Eliminar?' : 'Eliminar'}</button></div>` : '';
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
  const menu = ENT.dmn ? `<div class="ent-dm"><button type="button" data-a="entpdf">${ic('file', 16)} PDF de la semana</button>${sacSemMenuHTML(c)}<button type="button" data-a="enttodo" aria-expanded="${!!ENT.todo}">${ic('list', 16)} Planes y rutinas asignados (${nT})</button></div>` : '';
  entLegado = !enLista; const leg = ENT.todo ? `<div class="ent-leg">${paEjercicioLista(c)}</div>` : ''; entLegado = false;   // (entLegado: las tarjetas de las listas no repiten el editor si ya está en otro sitio)
  return `${tit}${menu}${leg}${fuera}${entNotaHTML(c, f)}${ses}<button type="button" class="ent-add" data-a="entnueva">${ic('plus', 16)} Añadir sesión</button>`;
}
function entHTML(c) {
  const e = entEstado(c);
  return `<div class="ent${e.nota ? ' escribe' : ''}">${calHTML('ent')}<div id="ent-dia" class="ent-dia">${entDiaHTML(c)}</div></div>`;
}

// PDF de la semana (lunes a domingo) que contiene la fecha elegida: incluye las programadas y varias sesiones por día
function entSpecSemana(c, lunes) {
  const S = entSemana(c, lunes), e = entEtiqueta(lunes), L = [];
  S.forEach(d => d.ses.forEach(s => L.push({ et: D[d.dow].slice(0, 3) + ' ' + fmtC(d.fecha), s })));
  return { athlete: c.name, title: 'Semana ' + e.txt + ' ' + e.anio, sub: 'Planificación de entrenamiento · generado el ' + fmtD(today()), note: '', week: L.map(x => ({ day: x.et, name: x.s.nombre, n: (x.s.cont.items || []).length, sets: entNSerie(x.s) })), sections: L.map(x => ({ heading: x.et + ' - ' + x.s.nombre, items: x.s.cont.items || [], c: x.s.cont })) };
}

// ---- Mover la ficha a una fecha por una acción del usuario sobre una sesión (guardar, cancelar, editar) ----
// Una anotación con texto sin guardar en OTRA fecha manda: el calendario no se mueve (se perdería de vista) y el texto no se toca. Un cuadro abierto SIN cambios se cierra, como en cualquier cambio de fecha.
function entIrA(c, f) {
  if (!entFechaOk(f)) return false; const e = entEstado(c), n = e.nota;
  if (n && n.f != f) { if (entNotaSucia(c, n)) return false; e.nota = null; }
  e.sel = f == today() ? '' : f; return true;
}
// ---- Volver a la ficha del paciente, en la misma fecha, desde el editor general de Rutinas (la anotación sin guardar se conserva: sigue abierta con su texto) ----
function entVuelve(cid, fecha, abrir) {
  if (SES && SES.origen == 'gen') { cgVuelve(cid, fecha, abrir); return; }   // PR 5B: la sesión se empezó en el calendario general: se vuelve allí (misma fecha, filtros y sesiones abiertas)
  SES = null; tab = 'cli'; masOn = false; st.cc = cid; pdet = true; ptab = 'ej'; const c = st.clients.find(x => x.id == cid);
  if (c) { const e = entEstado(c); entIrA(c, fecha); e.mes = false; e.mv = ''; e.mn = ''; e.dmn = false; e.todo = false; if (abrir) e.abre[abrir] = true; }
  render();
}
// Tras guardar la edición de una sesión (04b-edicion.js): el calendario se queda en la fecha en la que ha quedado, con la sesión abierta
// (salvo que haya una anotación sin guardar en otra fecha: entonces el calendario se queda donde está, la anotación sigue a la vista y se avisa de dónde ha quedado la sesión)
function entTrasEditar(c, id, f) {
  if (!c || !entFechaOk(f)) return; const e = entEstado(c);
  e.mes = false; e.mv = ''; e.abre[id] = true;
  const ok = entIrA(c, f);
  if (tab == 'cal') { cgTrasEditar(c, id, f); return; }   // PR 5B: editada desde el calendario general: allí manda su propia fecha y su propio aviso
  if (!ok) flash('Cambios guardados. La sesión ha pasado al ' + D[entDow(f)].toLowerCase() + ' ' + fmtC(f), 3200);
}

// ---- Modo «nueva sesión» del editor general de Rutinas ----
const sesIzq = () => { const c = st.clients.find(x => x.id == SES.cid); return `<div class="card ses-ban"><b>Nueva sesión</b><span class="mut">${esc(c ? c.name : '')} · ${esc(D[entDow(SES.fecha)])} ${esc(fmtC(SES.fecha))}</span><small class="mut">Se guarda solo para este paciente y esta fecha. No se añade a Rutinas salvo que lo marques.</small><div class="row"><button type="button" class="pri" data-a="sesok">Guardar sesión</button><button type="button" data-a="sesno">Cancelar</button></div><label class="ses-chk"><input type="checkbox" id="sesplt" ${SES.plt ? 'checked' : ''}> Guardar también como plantilla en Rutinas</label>${c ? sacLesSelHTML(c, SES.les, 'sesles') : ''}</div>`; };   // los botones van ARRIBA: así no hay que recorrer todo el editor para guardar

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
    const p = entCrea(p0, SES.fecha, nm, r); sacVinPon(p0, p, SES.les || ''); if (SES.plt) st.routines.push(Object.assign({ id: uid('r'), name: nm }, blCopia(r)));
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
    if (!aeLibera(c.id, s.obj.id)) return true;   // PR #76: con otra edición con cambios sin guardar se pregunta antes de tocar nada
    e.arm = ''; e.mn = ''; aeAccion('aeedit', { dataset: { c: c.id, k: s.k, i: String(i), d: String(s.di) } });
  }
  else if (a == 'entdel') {
    if (e.arm != id) { e.arm = id; entDiaRepinta(c); return true; }
    e.arm = ''; e.mn = ''; delete e.abre[id]; if (entQuita(c, id)) { save(); flash('Sesión eliminada'); } entDiaRepinta(c); calRefresca('ent');
  }
  else if (a == 'entmv') { if (entMueve(c, id, +b.dataset.d)) { e.arm = ''; save(); entDiaRepinta(c); } }
  else if (a == 'entnota') {
    const f = entSel(); e.nota = { f, text: (entNota(c, f) || { text: '' }).text, arm: false }; entDiaRepinta(c);
    const t = $('#entnt'); if (t) { t.focus(); try { t.setSelectionRange(t.value.length, t.value.length); } catch (er) { } }
  }
  else if (a == 'entnotaok') {
    const ed = e.nota; if (!ed) return true;
    const cambio = entNotaPon(c, ed.f, ed.text); e.nota = null; if (cambio) { save(); flash(entNota(c, ed.f) ? 'Anotación guardada' : 'Anotación eliminada'); }
    entDiaRepinta(c); calRefresca('ent');
  }
  else if (a == 'entnotano') {
    const ed = e.nota; if (!ed) return true;
    if (entNotaSucia(c, ed) && !confirm('¿Descartar los cambios de la anotación?')) return true;
    e.nota = null; entDiaRepinta(c);
  }
  else if (a == 'entnotadel') {
    const ed = e.nota; if (!ed) return true;
    if (!ed.arm) { ed.arm = true; entDiaRepinta(c); return true; }
    if (entNotaQuita(c, ed.f)) { save(); flash('Anotación eliminada'); }
    e.nota = null; entDiaRepinta(c); calRefresca('ent');
  }
  else if (a == 'entver') {   // desde el Resumen: ir a la fecha pedida (y abrir la sesión pedida). Es un cambio de fecha: con texto sin guardar en otra fecha se pregunta (y si se dice que no, no se mueve nada)
    const f = entFechaOk(b.dataset.f) ? b.dataset.f : '';
    if (f && !entAntes(f)) return true;
    ptab = 'ej'; if (f) { if (e.nota && e.nota.f != f) e.nota = null; e.sel = f == today() ? '' : f; } e.mes = false; e.mv = ''; if (id) e.abre[id] = true; render();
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
  if (t.id == 'sesles' && SES) { SES.les = t.value; return true; }   // PR 5C: vínculo opcional con una lesión (la sesión nueva lo guarda; la plantilla de Rutinas nunca)
  if (t.id == 'entnt') { const c = cc(), e = c && entEstado(c); if (e && e.nota) e.nota.text = t.value; return true; }
  return false;
}

// ---- Escribir una anotación con el calendario fijo: que el teclado no tape el cuadro ni sus botones (v-81) ----
// El calendario se queda pegado arriba también al escribir; el cuadro tiene que verse ENTRE el calendario y el teclado. En iOS el teclado no reduce la página: la tapa. Por eso (1) mientras se escribe se reserva espacio al final
// (CSS .ent.escribe: así la página puede subir el cuadro en vez de mover toda la pantalla, que sacaría el calendario fijo de la vista), (2) el campo pide quedar por debajo del calendario (scroll-margin-top) y (3) cuando el teclado
// ya está desplegado se comprueba dónde ha quedado el cuadro y, solo si hace falta, se corrige lo justo (entNotaVisible). En iPhone en horizontal no cabe todo y el calendario se suelta solo entonces (CSS, max-height:480px).
// Píxeles que hay que desplazar la página para que el cuadro `r` ({top,bottom}) quede entre `arriba` (justo bajo el calendario fijo) y `abajo` (justo sobre el teclado). Positivo = la página baja (el contenido sube); negativo = sube.
// Manda el principio del cuadro (el campo): nunca se deja bajo el calendario; si no cabe todo, los botones quedan al alcance del desplazamiento. Cero = ya se ve bien: no se toca nada (así no hay saltos).
function entNotaDy(r, arriba, abajo, m) {
  m = m == null ? 8 : m;
  const falta = r.top - (arriba + m);             // < 0: el principio está tapado por el calendario fijo
  if (falta < -1) return falta;
  const sobra = r.bottom - (abajo - m);           // > 0: los botones quedan bajo el teclado
  return sobra > 1 ? Math.max(0, Math.min(sobra, falta)) : 0;
}
// Comprueba, con el cuadro enfocado, que se ve entero entre el calendario fijo y el teclado, y corrige lo justo
function entNotaVisible() {
  try {
    const ta = document.activeElement; if (!ta || !(ta.id == 'entnt' || ta.id == 'cgnt' || ta.id == 'cgnl')) return;   // solo mientras se escribe (anotación de la ficha o del calendario general)
    const tarj = ta.closest('.ent-ne'), ent = ta.closest('.ent'), root = ent && ent.querySelector('.cal'); if (!tarj) return;
    const vv = window.visualViewport, vt = vv ? vv.offsetTop : 0, vb = vv ? vv.offsetTop + vv.height : window.innerHeight;   // zona visible (sin el teclado), en las mismas coordenadas que getBoundingClientRect
    const cs = root ? getComputedStyle(root) : null, fija = !!cs && cs.position == 'sticky';
    // Límite de arriba = donde quedará la franja ya pegada (su sitio fijo + su alto), no donde está ahora: si aún no ha llegado arriba, al desplazar la página sube junto con el cuadro y no lo tapa
    const tope = fija ? (parseFloat(cs.top) || 0) + root.getBoundingClientRect().height : vt;
    const dy = entNotaDy(tarj.getBoundingClientRect(), Math.max(vt, tope), vb);
    if (dy && window.scrollBy) window.scrollBy(0, dy);
  } catch (er) { }
}
let ENT_TM1 = 0, ENT_TM2 = 0;
const entNotaPronto = (ms, n) => { if (n == 2) { clearTimeout(ENT_TM2); ENT_TM2 = setTimeout(entNotaVisible, ms); } else { clearTimeout(ENT_TM1); ENT_TM1 = setTimeout(entNotaVisible, ms); } };
// Al enfocar el cuadro (el teclado tarda unos 300 ms en desplegarse: se mira al empezar y cuando ya está) y cada vez que cambia la zona visible (teclado que sube o baja, giro de la pantalla)
document.addEventListener('focusin', ev => { if (ev.target && (ev.target.id == 'entnt' || ev.target.id == 'cgnt' || ev.target.id == 'cgnl')) { entNotaPronto(90, 1); entNotaPronto(450, 2); } });
if (window.visualViewport && window.visualViewport.addEventListener) window.visualViewport.addEventListener('resize', () => entNotaPronto(90, 1));
