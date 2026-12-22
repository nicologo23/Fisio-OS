// Rutinas › Plantillas semanales (PR 5B, 21/12/2026): biblioteca de plantillas, editor de una plantilla (siete días, varias sesiones por día) y asignación a UN paciente con vista previa. Los datos están en 04o-plantillas-semanales.js.
// Rutinas tiene dos secciones («Mis rutinas» | «Plantillas semanales»; selector arriba, solo fuera del modo «nueva sesión»). Editar la prescripción de una sesión de la plantilla usa el editor de asignadas de siempre (aed, 04b: borrador, «Guardar» / «Cancelar»),
// con la marca aed.tpl = id de la plantilla (la sesión se guarda en la plantilla, no en un paciente). Asignar crea sesiones sueltas con fecha en el calendario del paciente (copias independientes) y nunca sobrescribe nada.
// Estado solo en memoria (RUTS, PLU). Todos los nombres de este archivo empiezan por «pls»/«PLU»/«rut» (comprobar con grep antes de añadir otro). Acciones: data-a="pls…" (plsAccion, plsInput). Docs: docs/ejercicio-diseno.md §20.
let RUTS = 'mis';   // sección de Rutinas: 'mis' = Mis rutinas | 'pl' = Plantillas semanales
const plsNuevoUI = () => ({ id: '', arm: '', mn: '', ab: {}, add: null, asig: null, ok: null, cid: '' });
let PLU = plsNuevoUI();   // plantilla abierta ('' = la biblioteca), borrado armado, menú ⋯ abierto, sesiones abiertas a mano, selector de rutina {d,q}, panel de asignar {cid,inicio}, resultado de la última asignación {cid,inicio,n}, paciente elegido desde su ficha

// ¿Estamos en «Mis rutinas» (el editor de rutinas de siempre)? Los paneles del editor (selector, bloques guardados, edición conjunta) solo valen ahí
const rutMis = () => tab == 'rut' && (RUTS == 'mis' || !!SES);   // (en el modo «nueva sesión» el editor de rutinas se enseña siempre, sea cual sea la sección)
const rutSel = () => `<div class="segc rsec" role="tablist" aria-label="Secciones de Rutinas"><button role="tab" aria-selected="${RUTS == 'mis'}" data-a="plsec" data-v="mis" class="${RUTS == 'mis' ? 'on' : ''}">Mis rutinas</button><button role="tab" aria-selected="${RUTS == 'pl'}" data-a="plsec" data-v="pl" class="${RUTS == 'pl' ? 'on' : ''}">Plantillas semanales</button></div>`;
const plsFechaCorta = f => D[entDow(f)].slice(0, 3).toLowerCase() + ' ' + fmtC(f);

// ---- Biblioteca ----
function plsBiblioHTML() {
  const L = plsLista(), c = PLU.cid ? cgPaciente(PLU.cid) : null;
  const ban = c ? `<div class="pls-ban"><span>Asignar a <b>${esc(cgNombre(c))}</b>: elige una plantilla.</span><button type="button" data-a="plscid">Cancelar</button></div>` : '';
  const fila = p => `<div class="pls-f"><button type="button" class="pls-r" data-a="plsabre" data-id="${esc(p.id)}"><span class="pls-t"><b>${esc(p.name)}</b><small>${esc(plsResumen(p))}</small></span>${ic('chev', 16)}</button>${c ? `<button type="button" class="pri sm" data-a="plsasig" data-id="${esc(p.id)}">Asignar</button>` : ''}</div>`;
  const cab = L.length ? `<div class="pls-h"><h3 class="pgh">Plantillas semanales (${L.length})</h3><button type="button" class="pri" data-a="plsnueva">${ic('plus', 16)} Nueva plantilla</button></div>` : '';
  const cuerpo = L.length ? `<div class="pls-l">${L.map(fila).join('')}</div>` : `<div class="card empty"><b>Aún no tienes plantillas semanales</b><p class="mut">Una plantilla es una semana tipo (de lunes a domingo, con una o varias sesiones por día) que puedes asignar a cualquier paciente las veces que quieras.</p><button type="button" class="pri" data-a="plsnueva">${ic('plus', 16)} Crear la primera</button></div>`;
  return `<div class="plsw">${ban}${cab}${cuerpo}</div>`;
}

// ---- Editor de una plantilla ----
function plsSesHTML(p, s, n, tot) {
  if (aed && aed.tpl == p.id && aed.id == s.id) return aeHTML();
  const ab = !!PLU.ab[s.id], mn = ab && PLU.mn == s.id, arm = PLU.arm == s.id, id = esc(s.id), at = `data-id="${id}"`;
  const nota = s.note ? `<p class="ent-sn">${esc(s.note)}</p>` : '';
  const acc = ab ? `<button type="button" class="ent-ib" data-a="plsedit" ${at} aria-label="Editar sesión">${ic('edit', 18)}</button><button type="button" class="ent-ib${mn ? ' on' : ''}" data-a="plsmn" ${at} aria-expanded="${mn}" aria-label="Más opciones de la sesión">${ic('more', 18)}</button>` : '';
  const cab = `<div class="ent-sh"><button type="button" class="ent-sm" data-a="plsop" ${at} aria-expanded="${ab}"><span class="ent-si">${ic('dumb', 19)}</span><span class="ent-st"><b>${esc(s.name || 'Sesión')}</b><small>${esc((s.items || []).length ? entSub({ cont: s }) : 'Sin ejercicios')}</small></span></button>${acc}<button type="button" class="ent-cv" data-a="plsop" ${at} tabindex="-1" aria-hidden="true">${ic('chev', 16)}</button></div>`;
  const dia = mn ? plsBusca(p, s.id).dia : -1, dias = mn ? D.map((nd, i) => i == dia ? '' : `<button type="button" data-a="plsdia" ${at} data-d="${i}" aria-label="Pasar al ${nd.toLowerCase()}">${nd.slice(0, 3)}</button>`).join('') : '';
  const menu = mn ? `<div class="ent-mn">${tot > 1 ? `<button type="button" data-a="plsmv" ${at} data-d="-1" ${n == 0 ? 'disabled' : ''}>↑ Subir</button><button type="button" data-a="plsmv" ${at} data-d="1" ${n == tot - 1 ? 'disabled' : ''}>↓ Bajar</button>` : ''}<button type="button" class="danger${arm ? ' arm' : ''}" data-a="plsquita" ${at}>${ic('trash', 16)} ${arm ? '¿Quitar?' : 'Quitar'}</button></div><div class="ent-mn pls-pasa"><span class="mut">Pasar a:</span>${dias}</div>` : '';
  const cuerpo = ab ? `<div class="ent-cu">${nota}${(s.items || []).length ? blLectura(s, false) : '<p class="mut">Sin ejercicios. Pulsa «Editar» para añadirlos.</p>'}</div>` : '';
  return `<div class="ent-s${ab ? ' open' : ''}" id="pls-${esc(s.id)}">${cab}${menu}${cuerpo}</div>`;
}
// Selector de la rutina que se copia a un día (o una sesión vacía)
function plsListaRut(q) {
  const t = paNorm(q).trim(), R = (st.routines || []).filter(r => !t || paNorm(r.name).includes(t));
  return R.slice(0, 12).map(r => `<button type="button" class="cg-op" data-a="plspick" data-r="${esc(r.id)}">${esc(r.name || 'Rutina')}<small>${cgPlural((r.items || []).length, 'ejercicio', 'ejercicios')}</small></button>`).join('') + (R.length > 12 ? '<p class="mut cg-hint">Escribe para encontrar la rutina.</p>' : '') + (!R.length && (st.routines || []).length ? '<p class="mut cg-hint">No hay ninguna rutina con ese nombre.</p>' : '');
}
const plsPickHTML = () => `<div class="ent-ne cg-pk"><b>Añadir al ${esc(D[PLU.add.d].toLowerCase())}</b><button type="button" class="cg-op" data-a="plspick" data-r="">Sesión nueva, vacía</button>${(st.routines || []).length > 6 ? `<input id="plsq" type="search" placeholder="Buscar en Mis rutinas" autocomplete="off" value="${esc(PLU.add.q)}" aria-label="Buscar rutina">` : ''}<p class="mut cg-hint">O copia una de Mis rutinas (la sesión de la plantilla queda independiente de ella):</p><div id="plsl" class="cg-pl">${plsListaRut(PLU.add.q)}</div><div class="row"><button type="button" data-a="plsaddno">Cancelar</button></div></div>`;
function plsDiaHTML(p, i) {
  const S = plsSes(p, i);
  return `<section class="pls-d"><div class="pls-dh"><b>${D[i]}</b>${S.length ? `<small class="mut">${cgPlural(S.length, 'sesión', 'sesiones')}</small>` : ''}</div>${S.map((s, n) => plsSesHTML(p, s, n, S.length)).join('')}${PLU.add && PLU.add.d == i ? plsPickHTML() : `<button type="button" class="ent-add pls-add" data-a="plsadd" data-d="${i}">${ic('plus', 15)} Añadir sesión</button>`}</section>`;
}
// Panel de asignar: paciente + fecha de inicio + vista previa (qué sesión cae en qué fecha y si ya hay algo ese día)
function plsAsigHTML(p) {
  const A = PLU.asig, c = A.cid ? cgPaciente(A.cid) : null, ini = entFechaOk(A.inicio) ? A.inicio : plsInicioDefecto();
  const sel = `<label class="lb">Paciente<select id="plsac"><option value="">Elegir paciente…</option>${(st.clients || []).slice().sort(cgOrden).map(x => `<option value="${esc(x.id)}"${c && c.id == x.id ? ' selected' : ''}>${esc(cgNombre(x))}</option>`).join('')}</select></label>`;
  const fch = `<label class="lb">La semana empieza el<input type="date" id="plsai" value="${esc(ini)}"></label>`;
  let pv = '', n = 0, sig = '';
  if (c) {
    const L = plsPlan(p, c, ini); n = L.length; sig = plsFirma(L);
    const nl = entDow(ini) != 0 ? `<p class="mut pls-nt">Esa fecha no es lunes: el «lunes» de la plantilla caerá el ${esc(D[entDow(ini)].toLowerCase())} ${esc(fmtC(ini))} y los demás días contarán a partir de ahí.</p>` : '';
    pv = n ? `<p class="pls-pt"><b>${cgPlural(n, 'sesión', 'sesiones')}</b> · del ${esc(plsFechaCorta(L[0].fecha))} al ${esc(plsFechaCorta(L[n - 1].fecha))}</p>${nl}<ul class="pls-pv">${L.map(x => `<li${x.igual ? ' class="dup"' : ''}><b>${esc(plsFechaCorta(x.fecha))}</b><span>${esc(x.s.name || 'Sesión')}</span>${x.igual ? '<em>ya tiene una igual ese día</em>' : x.ya ? `<em>ya tiene ${cgPlural(x.ya, 'sesión', 'sesiones')} ese día: se conservan</em>` : ''}</li>`).join('')}</ul>`
      : `<p class="mut pls-nt">La plantilla no tiene sesiones con ejercicios: no hay nada que asignar.</p>`;
    if (L.vacias) pv += `<p class="mut pls-nt">${cgPlural(L.vacias, 'sesión', 'sesiones')} de la plantilla ${L.vacias == 1 ? 'no tiene' : 'no tienen'} ejercicios y no se ${L.vacias == 1 ? 'asignará' : 'asignarán'}.</p>`;
  }
  return `<div class="ent-ne pls-as"><b>Asignar «${esc(p.name)}»</b>${sel}${fch}${c ? sacLesSelHTML(c, A.les, 'plsal') : ''}${pv}<div class="row"><button type="button" class="pri" data-a="plsasok" data-sig="${sig}"${n ? '' : ' disabled'}>${n ? 'Asignar ' + cgPlural(n, 'sesión', 'sesiones') : 'Asignar'}</button><button type="button" data-a="plsasno">Cancelar</button></div></div>`;
}
function plsEditorHTML(p) {
  const ok = PLU.ok && cgPaciente(PLU.ok.cid) ? `<div class="pls-ok"><span>✓ ${esc(cgPlural(PLU.ok.n, 'sesión asignada', 'sesiones asignadas'))} a <b>${esc(cgNombre(cgPaciente(PLU.ok.cid)))}</b>, desde el ${esc(plsFechaCorta(PLU.ok.inicio))}.</span><button type="button" data-a="plsver">Ver en el calendario</button><button type="button" class="ent-ib" data-a="plsokx" aria-label="Cerrar">${ic('x', 15)}</button></div>` : '';
  return `<div class="plsw pls-e"><div class="dh"><button type="button" class="chip" data-a="plsvol">‹ Plantillas</button></div><div class="card pls-cab"><label class="lb">Nombre de la plantilla<input id="plsn" value="${esc(p.name)}" maxlength="${PLS_NOMBRE_MAX}" autocomplete="off"></label><div class="row"><button type="button" class="pri" data-a="plsasig" data-id="${esc(p.id)}">Asignar a un paciente</button><button type="button" data-a="plsdup">Duplicar</button><button type="button" class="danger${PLU.arm == 'tpl' ? ' arm' : ''}" data-a="plsdel">${ic('trash', 16)} ${PLU.arm == 'tpl' ? '¿Eliminar plantilla?' : 'Eliminar'}</button></div></div>${ok}${PLU.asig ? plsAsigHTML(p) : ''}${D.map((_, i) => plsDiaHTML(p, i)).join('')}</div>`;
}
// Lo que se enseña en Rutinas › Plantillas semanales
function plsHTML() { const p = PLU.id ? plsPorId(PLU.id) : null; return p ? plsEditorHTML(p) : plsBiblioHTML(); }

// ---- Cambios pendientes en una sesión de la plantilla (PR #76) ----
// Asignar o duplicar usan SIEMPRE la versión GUARDADA de la plantilla. Si hay una sesión de ESTA plantilla en el editor con cambios sin guardar, no se asigna ni se duplica a espaldas del editor: se pregunta (guardar y continuar / cancelar),
// se valida y se guarda antes. Devuelve true si se puede continuar (no había cambios pendientes, o se han guardado); false si se cancela o hay un error (el borrador se conserva tal cual). Sin cambios pendientes no pregunta nada.
function plsPendiente(p, para) {
  if (!aed || aed.tpl != p.id || !aeSucio()) return true;
  if (!confirm('Hay cambios pendientes en esta plantilla. ¿Quieres guardarlos antes de ' + para + '?\n\nAceptar: guardar y continuar. Cancelar: volver al editor con los cambios intactos.')) return false;
  const e = aeGuardaTpl();
  if (e) { flash(e + '. Corrígelo en la sesión que estás editando para poder continuar', 3800); if (!aed) render(); return false; }
  return true;
}

// ---- Acciones ----
function plsAccion(a, b) {
  const id = b.dataset.id, p = PLU.id ? plsPorId(PLU.id) : null;
  if (a == 'plsec') { RUTS = b.dataset.v == 'pl' ? 'pl' : 'mis'; PLU.add = null; PLU.asig = null; PLU.arm = ''; render(); }
  else if (a == 'plsnueva') {
    const q = plsCrea('Plantilla semanal ' + ((st.plsem || []).length)); save(); PLU = Object.assign(plsNuevoUI(), { id: q.id, cid: PLU.cid }); render(); window.scrollTo(0, 0);
    const i = $('#plsn'); if (i) { i.focus(); try { i.select(); } catch (e) { } }
  }
  else if (a == 'plsabre') { if (!plsPorId(id)) return true; PLU = Object.assign(plsNuevoUI(), { id, cid: PLU.cid }); render(); window.scrollTo(0, 0); }
  else if (a == 'plsvol') { PLU.id = ''; PLU.add = null; PLU.asig = null; PLU.arm = ''; PLU.mn = ''; PLU.ok = null; render(); window.scrollTo(0, 0); }
  else if (a == 'plscid') { PLU.cid = ''; render(); }
  else if (a == 'plsdup') { if (!p || !plsPendiente(p, 'duplicarla')) return true; const q = plsDuplica(p); save(); PLU = Object.assign(plsNuevoUI(), { id: q.id, cid: PLU.cid }); render(); window.scrollTo(0, 0); flash('Plantilla duplicada'); }
  else if (a == 'plsdel') {
    if (!p) return true;
    if (PLU.arm != 'tpl') { PLU.arm = 'tpl'; render(); return true; }
    if (aed && aed.tpl == p.id) aed = null;
    plsBorra(p.id); save(); PLU = Object.assign(plsNuevoUI(), { cid: PLU.cid }); render(); window.scrollTo(0, 0); flash('Plantilla eliminada. Las sesiones ya asignadas no cambian');
  }
  else if (a == 'plsadd') { PLU.add = { d: +b.dataset.d, q: '' }; PLU.mn = ''; PLU.arm = ''; render(); }
  else if (a == 'plsaddno') { PLU.add = null; render(); }
  else if (a == 'plspick') {
    if (!p || !PLU.add) return true;
    const r = b.dataset.r ? (st.routines || []).find(x => x.id == b.dataset.r) : null, s = plsAnade(p, PLU.add.d, r);
    PLU.add = null; save();
    if (!r && s) { PLU.ab[s.id] = true; plsEdita(p, s); } else { flash(s ? 'Añadida «' + s.name + '» (copia independiente de la rutina)' : 'No se ha podido añadir'); render(); }
  }
  else if (a == 'plsop') { if (!p) return true; PLU.ab[id] = !PLU.ab[id]; PLU.arm = ''; if (!PLU.ab[id] && PLU.mn == id) PLU.mn = ''; render(); }
  else if (a == 'plsmn') { PLU.mn = PLU.mn == id ? '' : id; PLU.arm = ''; render(); }
  else if (a == 'plsedit') { const s = p && plsBusca(p, id); if (!s) return true; plsEdita(p, s.s); }
  else if (a == 'plsmv') { if (p && plsMueve(p, id, +b.dataset.d)) { PLU.arm = ''; save(); render(); } }
  else if (a == 'plsdia') { if (p && plsMueveDia(p, id, +b.dataset.d)) { PLU.mn = ''; save(); render(); flash('Pasada al ' + D[+b.dataset.d].toLowerCase()); } }
  else if (a == 'plsquita') {
    if (!p) return true;
    if (PLU.arm != id) { PLU.arm = id; render(); return true; }
    PLU.arm = ''; PLU.mn = ''; delete PLU.ab[id]; if (aed && aed.tpl == p.id && aed.id == id) aed = null; if (plsQuita(p, id)) { save(); flash('Sesión quitada de la plantilla'); } render();
  }
  else if (a == 'plsasig') {
    const q = plsPorId(id); if (!q) return true;
    if (!plsPendiente(q, 'asignarla')) return true;   // la vista previa se calcula con la versión guardada: si hay cambios pendientes, se guardan antes (o no se sigue)
    if (PLU.id != id) PLU = Object.assign(plsNuevoUI(), { id, cid: PLU.cid });
    PLU.asig = { cid: PLU.cid || '', inicio: plsInicioDefecto() }; PLU.ok = null; PLU.add = null; render(); window.scrollTo(0, 0);
  }
  else if (a == 'plsasno') { PLU.asig = null; render(); }
  else if (a == 'plsasok') {
    const A = PLU.asig, c = A && A.cid ? cgPaciente(A.cid) : null; if (!p || !A) return true;
    if (!c) { flash('Elige un paciente'); return true; }
    const ini = entFechaOk(A.inicio) ? A.inicio : plsInicioDefecto();
    if (!plsPendiente(p, 'asignarla')) return true;   // se comprueba de nuevo al confirmar: la plantilla pudo cambiar después de abrir la vista previa
    const L = plsPlan(p, c, ini);
    if (b.dataset.sig && b.dataset.sig != plsFirma(L)) { render(); flash('La plantilla ha cambiado desde que abriste la vista previa. Revísala y vuelve a pulsar «Asignar»', 4200); return true; }   // lo que se asigna tiene que ser lo que se enseñó
    if (!L.length) { flash('No hay sesiones con ejercicios que asignar'); return true; }
    const dup = L.filter(x => x.igual).length;
    if (dup && !confirm(cgPlural(dup, 'sesión', 'sesiones') + (dup == 1 ? ' ya existe' : ' ya existen') + ' igual' + (dup == 1 ? '' : 'es') + ' en esas fechas: se duplicarían. ¿Asignar de todos modos?')) return true;
    const n = plsAsigna(p, c, ini, A.les || ''); save(); PLU.asig = null; PLU.ok = { cid: c.id, inicio: ini, n }; PLU.cid = ''; render(); flash(cgPlural(n, 'sesión asignada', 'sesiones asignadas') + ' a ' + cgNombre(c));
  }
  else if (a == 'plsver') { const o = PLU.ok; if (o) cgAbre(o.inicio, o.cid); }
  else if (a == 'plsokx') { PLU.ok = null; render(); }
  else if (a == 'plsdesde') {   // «Guardar como plantilla semanal» desde un plan semanal ya asignado a un paciente (copia independiente)
    const c = cc(), w = c && cw(c)[+b.dataset.i]; if (!w) return true;
    const q = plsDesdePlan(w); save(); flash('Guardada como plantilla «' + q.name + '». La tienes en Rutinas › Plantillas semanales', 3200);
  }
  else if (a == 'plsasigdesde') {   // desde la ficha: ir a las plantillas para asignar una a ESTE paciente
    const c = cc(); if (!c) return true;
    RUTS = 'pl'; PLU = Object.assign(plsNuevoUI(), { cid: c.id }); tab = 'rut'; masOn = false; render(); window.scrollTo(0, 0);
  }
  else return false;
  return true;
}
// Abre el editor de asignadas (aed) sobre una sesión de la plantilla: la edición se hace en un borrador y solo «Guardar» cambia la plantilla
function plsEdita(p, s) {
  if (aed && aeSucio() && !(aed.tpl == p.id && aed.id == s.id) && !confirm('Tienes cambios sin guardar en otra edición. ¿Descartarlos y abrir esta?')) return;
  const dr = JSON.parse(JSON.stringify(s));
  aed = { k: 'p', tpl: p.id, id: s.id, draft: dr, orig: JSON.stringify(dr), d: 0, ded: false, pick: null };
  PLU.ab[s.id] = true; PLU.mn = ''; PLU.arm = ''; render();
}
// Escritura en los cuadros de esta pantalla. `tipo`: 'input' o 'change'
function plsInput(t, tipo) {
  if (t.id == 'plsn') { if (tipo == 'change') { const p = PLU.id ? plsPorId(PLU.id) : null; if (p) { if (plsRenombra(p, t.value)) save(); else t.value = p.name; } } return true; }
  if (t.id == 'plsac') { if (tipo == 'change' && PLU.asig) { PLU.asig.cid = t.value; PLU.asig.les = ''; render(); } return true; }
  if (t.id == 'plsal') { if (tipo == 'change' && PLU.asig) PLU.asig.les = t.value; return true; }   // PR 5C: vincular las sesiones creadas a una lesión (opcional)
  if (t.id == 'plsai') { if (tipo == 'change' && PLU.asig) { PLU.asig.inicio = t.value; render(); } return true; }
  if (t.id == 'plsq') { if (PLU.add) { PLU.add.q = t.value; const l = $('#plsl'); if (l) l.innerHTML = plsListaRut(PLU.add.q); } return true; }
  return false;
}
