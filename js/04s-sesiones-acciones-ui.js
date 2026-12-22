// Pantallas de las operaciones sobre sesiones y semanas (PR 5C, 22/12/2026): lo que se añade al menú ⋯ de la sesión (ficha y calendario general), la hoja para elegir la FECHA al copiar o mover (el calendario de cinco días de
// 04m-calendario.js como selector, con los puntos de lo que el paciente ya tiene) y las hojas de SEMANA (copiar, repetir y guardar como plantilla), con su vista previa antes de confirmar. Datos y reglas: 04r-sesiones-acciones.js.
// Diseño y decisiones: docs/ejercicio-diseno.md §21. Todos los nombres de este archivo empiezan por «sac»/«SAC»; acciones data-a="sac…" (sacAccion, sacInput).
// Estado solo en memoria (SAC: no se guarda ni se sincroniza). La hoja es una capa a pantalla completa fuera de #app (data-noswipe: los gestos de deslizar no la tocan, 11b-gestos.js no se ha modificado) y no cambia de pestaña;
// cancelarla no cambia NADA. Al confirmar, todo se comprueba otra vez (la sesión puede haber cambiado por una sincronización) y se escribe de una vez.
// Un borrador de edición sin guardar (aed) no se pisa: con él abierto sobre la sesión (o, en las operaciones de semana, sobre ese paciente) se pide terminarlo antes.
let SAC = null;   // { t: 'cop'|'mov'|'scp'|'srp'|'spl', cid, sid (sesión), fecha (fecha de la sesión o de la semana de origen), cal {sel,mes,mv} (el selector), n (semanas adicionales), nombre (de la plantilla) }
const sacCli = id => (st.clients || []).find(x => x.id == id) || null;
const sacTxtDia = f => D[entDow(f)].slice(0, 3) + ' ' + fmtC(f);   // «Mar 5 ene»
const sacPlural = (n, a, b) => n + ' ' + (n == 1 ? a : b);
const sacFechaTxt = f => (String(f).slice(0, 4) == today().slice(0, 4) ? fmtC(f) : fmtD(f));   // con año solo si no es el de hoy
// ¿La sesión (o, para un plan semanal antiguo, el plan) tiene un borrador de edición abierto?
const sacEditando = (c, sid) => !!aed && !aed.tpl && aed.cid == c.id && (aed.k == 'p' ? sid == 'p:' + aed.id : String(sid).indexOf('w:' + aed.id + ':') == 0);
function sacLibreSes(c, sid) { if (sacEditando(c, sid)) { flash('Termina o cancela primero la edición abierta de esta sesión'); return false; } return true; }
function sacLibreSem(c) { if (aed && !aed.tpl && aed.cid == c.id && aeSucio()) { flash('Guarda o cancela primero la edición abierta de «' + (aed.draft.name || 'la sesión') + '»'); return false; } return true; }

// ---- Lo que se añade a los menús ----
// Menú ⋯ de una sesión (se añade a los botones de siempre: Subir, Bajar, Eliminar). Duplicar, copiar y guardar necesitan ejercicios; mover no.
function sacMenuHTML(c, s) {
  const at = `data-c="${esc(c.id)}" data-id="${esc(s.id)}"`, hay = sacHayEj(s.cont);
  return (hay ? `<button type="button" data-a="sacdup" ${at}>Duplicar</button><button type="button" data-a="saccop" ${at}>Copiar a…</button>` : '') + `<button type="button" data-a="sacmov" ${at}>Mover a…</button>` + (hay ? `<button type="button" data-a="sacrut" ${at}>Guardar como rutina</button>` : '');
}
// Menú ⋯ del día (ficha) y del calendario general con UN paciente filtrado: acciones de SEMANA
const sacSemMenuHTML = c => `<button type="button" data-a="sacscp" data-c="${esc(c.id)}">${ic('cal', 16)} Copiar semana</button><button type="button" data-a="sacsrp" data-c="${esc(c.id)}">${ic('sync', 16)} Repetir semana</button><button type="button" data-a="sacspl" data-c="${esc(c.id)}">${ic('list', 16)} Guardar semana como plantilla</button>`;

// ---- Vínculo opcional con una lesión (PR 5C) ----
// Selector «Vincular a lesión» (editar una sesión, nueva sesión, asignar una plantilla): solo si el paciente tiene lesiones; «Sin vincular» por defecto, las abiertas primero y las que ya tienen el alta después.
// Una lesión que ya no existe no aparece: el selector enseña «Sin vincular» y, al guardar, se limpia (sacVinPon).
function sacLesSelHTML(c, valor, id) {
  const O = sacLesOpciones(c); if (!O.abiertas.length && !O.pasadas.length) return '';
  const op = f => `<option value="${esc(f.id)}"${valor == f.id ? ' selected' : ''}>${esc(f.name || 'Lesión')}</option>`;
  return `<label class="lb">Vincular a lesión<select id="${id}"><option value="">Sin vincular</option>${O.abiertas.length ? `<optgroup label="Activas">${O.abiertas.map(op).join('')}</optgroup>` : ''}${O.pasadas.length ? `<optgroup label="Con alta">${O.pasadas.map(op).join('')}</optgroup>` : ''}</select></label>`;
}
// «Lesión: Esguince de tobillo» solo si la sesión está vinculada a una lesión que existe (si no, nada: ni línea ni hueco)
const sacLesTag = (c, s) => { const f = sacLes(c, s); return f ? 'Lesión: ' + (f.name || 'sin nombre') : ''; };
// Desplegable discreto de la pantalla de la lesión: SOLO si hay sesiones vinculadas (la ficha clínica no cambia de diseño). Fecha, nombre y nº de ejercicios; al pulsar una se va a ella en la ficha, pestaña Ejercicio
function sacVincHTML(f, c) {
  const L = sacVinculadas(c, f.id); if (!L.length) return '';
  const hoy = today(), N = L.slice().sort((a, b) => (b.fecha > a.fecha ? 1 : b.fecha < a.fecha ? -1 : 0)), V = N.slice(0, 20);
  const fila = s => `<button type="button" class="sac-vr${entFutura(s.fecha, hoy) ? ' fut' : ''}" data-a="sacvir" data-c="${esc(c.id)}" data-id="${esc(s.id)}"><b>${esc(sacTxtDia(s.fecha))}</b><span>${esc(s.nombre)}</span><small class="mut">${esc(sacPlural((s.cont.items || []).length, 'ejercicio', 'ejercicios'))}${entFutura(s.fecha, hoy) ? ' · programada' : ''}</small></button>`;
  return sec('vinc', 'Sesiones vinculadas', `<div class="sac-vl">${V.map(fila).join('')}${N.length > V.length ? `<p class="mut sac-vm">y ${N.length - V.length} más antiguas</p>` : ''}</div>`, '(' + L.length + ')');
}

// ---- La hoja ----
// El selector de fecha es el calendario de cinco días de la ficha (04m): su fecha vive en SAC.cal y sus puntos salen del paciente
calUso('sacf', {
  estado: () => (SAC && SAC.cal) || { sel: '', mes: false, mv: '' },
  pon: p => { if (SAC) Object.assign(SAC.cal, p); },
  datos: (d, h) => { const c = SAC && sacCli(SAC.cid); return c ? entCuentas(c, d, h) : { n: {}, nt: {} }; },
  alElegir: () => { if (SAC) sacRefresca(); }
});
// Lo que se enseña (vista previa) y si se puede confirmar, según la operación y la fecha elegida: { ok, btn, html }
function sacCalc(c) {
  const S = SAC, hoy = today(), ln = (t, cls) => `<p class="sac-l${cls ? ' ' + cls : ''}">${t}</p>`;
  const dist = L => { const n = {}; L.forEach(x => { n[x.dow] = (n[x.dow] || 0) + 1; }); return Object.keys(n).sort().map(k => D[k].slice(0, 3) + ' ' + n[k]).join(' · '); };
  const coin = P => (P.dias ? ln('Esos días ya hay ' + sacPlural(P.ya, 'sesión', 'sesiones') + ': se conservan.', 'mut') : '') + (P.iguales ? ln((P.iguales == 1 ? 'Una sesión ya existe idéntica' : P.iguales + ' sesiones ya existen idénticas') + ' en esos días.', 'sac-av') : '');
  if (S.t == 'cop' || S.t == 'mov') {
    const cop = S.t == 'cop', P = cop ? sacCopiaPlan(c, S.sid, S.cal.sel) : sacMuevePlan(c, S.sid, S.cal.sel), btn = cop ? 'Copiar aquí' : 'Mover aquí';
    if (!P.ok) return { ok: false, btn, html: ln(esc(P.motivo), 'mut') };
    return { ok: true, btn, html: ln(`<span class="mut">Destino</span> <b>${esc(calFechaLarga(S.cal.sel, hoy))}</b>`) + (P.ya ? ln('Ese día ya hay ' + sacPlural(P.ya, 'sesión', 'sesiones') + ': se conserva.', 'mut') : '') + (P.igual ? ln('Ya hay una sesión idéntica ese día.', 'sac-av') : '') + (!cop && P.s.k == 'w' ? ln('Pasa a ser una sesión suelta; el día del plan queda en descanso.', 'mut') : '') };
  }
  if (S.t == 'scp') {
    const P = sacSemanaCopiaPlan(c, S.fecha, S.cal.sel);
    if (!P.ok) return { ok: false, btn: 'Copiar semana', html: ln(esc(P.motivo), 'mut') };
    return { ok: true, btn: 'Copiar semana', html: ln(`<b>${esc(entEtiqueta(P.lo).txt)}</b> → <b>${esc(entEtiqueta(P.ld).txt)}</b>`) + ln(esc(sacPlural(P.items.length, 'sesión', 'sesiones') + ' · ' + dist(P.items)), 'mut') + (P.vacias ? ln(sacPlural(P.vacias, 'sesión sin ejercicios no se copia', 'sesiones sin ejercicios no se copian') + '.', 'mut') : '') + coin(P) };
  }
  if (S.t == 'srp') {
    const P = sacRepitePlan(c, S.fecha, S.n), btn = 'Repetir ' + sacPlural(S.n, 'semana', 'semanas');
    if (!P.ok) return { ok: false, btn, html: ln(esc(P.motivo), 'mut') };
    return { ok: true, btn, html: ln(`<b>${esc(entEtiqueta(P.lo).txt)}</b> · ${esc(sacPlural(P.n, 'semana más', 'semanas más'))}`) + ln(`Del <b>${esc(sacFechaTxt(P.inicio))}</b> al <b>${esc(sacFechaTxt(P.fin))}</b> · ${esc(sacPlural(P.total, 'sesión', 'sesiones'))}`) + (P.vacias ? ln(sacPlural(P.vacias, 'sesión sin ejercicios no se copia', 'sesiones sin ejercicios no se copian') + '.', 'mut') : '') + coin(P) };
  }
  const P = sacPlantillaPlan(c, S.fecha, S.nombre), L = sacSemanaSes(c, S.fecha);
  return { ok: P.ok, btn: 'Guardar plantilla', html: ln(`<b>${esc(entEtiqueta(entLunes(S.fecha)).txt)}</b> · ${esc(sacPlural(L.length, 'sesión', 'sesiones'))}${L.length ? ' · ' + esc(dist(L)) : ''}`) + (P.ok ? ln('Sin fechas, sin datos del paciente y sin vínculo con lesiones.', 'mut') : ln(esc(P.motivo), 'mut')) };
}
const sacPieHTML = X => `<button type="button" class="pri" data-a="sacok"${X.ok ? '' : ' disabled'}>${esc(X.btn)}</button>`;
function sacHojaHTML(c) {
  const S = SAC, X = sacCalc(c), s = S.sid ? sacSes(c, S.sid) : null, lo = entLunes(S.fecha);
  const tit = { cop: 'Copiar sesión', mov: 'Mover sesión', scp: 'Copiar semana', srp: 'Repetir semana', spl: 'Guardar semana como plantilla' }[S.t];
  const sub = s ? (s.nombre || 'Sesión') : 'Semana del ' + entEtiqueta(lo).txt, pre = s ? tit + ' · ' + sacTxtDia(s.fecha) : tit;   // la fecha en la línea pequeña: un nombre largo no la tapa
  const pick = S.t == 'cop' || S.t == 'mov' || S.t == 'scp';
  const ctl = S.t == 'srp' ? `<div class="sac-st"><span>Semanas adicionales</span><div class="sac-sp"><button type="button" data-a="sacn" data-d="-1"${S.n <= 1 ? ' disabled' : ''} aria-label="Una semana menos">−</button><b aria-live="polite">${S.n}</b><button type="button" data-a="sacn" data-d="1"${S.n >= SAC_MAX_SEM ? ' disabled' : ''} aria-label="Una semana más">+</button></div></div>`
    : S.t == 'spl' ? `<label class="lb">Nombre de la plantilla<input id="sacnom" maxlength="${PLS_NOMBRE_MAX}" value="${esc(S.nombre)}" autocomplete="off"></label>` : '';
  return `<div class="sxov sacov" data-noswipe role="dialog" aria-modal="true" aria-label="${esc(tit)}"><div class="sxp"><div class="sxtop"><div class="sxhd"><button type="button" class="sxcan" data-a="saccerrar">Cancelar</button><div class="sxdest"><small class="mut">${esc(pre)}</small><b>${esc(sub)}</b></div></div></div>`
    + `<div class="sxbody">${pick ? calHTML('sacf') : ''}${ctl}<div id="sac-pv" class="sac-pv">${X.html}</div></div><div class="sxfoot" id="sac-pie">${sacPieHTML(X)}</div></div></div>`;
}
function sacPinta() {
  let r = document.getElementById('sacov'); if (!r) { r = document.createElement('div'); r.id = 'sacov'; document.body.appendChild(r); }
  const c = SAC && sacCli(SAC.cid); if (SAC && !c) SAC = null;
  r.innerHTML = SAC ? sacHojaHTML(c) : '';
}
// Cambia solo la vista previa y el botón (el selector de fecha no se repinta: así no se corta su movimiento)
function sacRefresca() {
  const c = SAC && sacCli(SAC.cid), pv = document.getElementById('sac-pv'), pie = document.getElementById('sac-pie'); if (!c || !pv || !pie) return;
  const X = sacCalc(c); pv.innerHTML = X.html; pie.innerHTML = sacPieHTML(X);
}
function sacAbre(o) { SAC = Object.assign({ n: 3, nombre: o.t == 'spl' ? 'Semana tipo' : '', sid: '' }, o); SAC.cal = { sel: o.sel || o.fecha, mes: false, mv: '' }; sacPinta(); }
function sacCierra() { SAC = null; sacPinta(); }
// Si lo que la hoja usa ya no existe (otro dispositivo, otra pantalla), se cierra sola. Lo llama render()
function sacValida() { if (SAC) { const c = sacCli(SAC.cid); if (!c || ((SAC.t == 'cop' || SAC.t == 'mov') && !sacSes(c, SAC.sid))) { SAC = null; sacPinta(); } } }

// Después de crear o mover: el calendario se va a la fecha (con la sesión abierta) salvo que haya una anotación sin guardar en otra fecha (entonces se queda donde está y se avisa)
function sacIrA(c, sid, f, msg) {
  let ok;
  if (tab == 'cal') { CG.mes = false; CG.mv = ''; CG.mn = ''; CG.arm = ''; if (sid) CG.abre[cgClave(c.id, sid)] = true; ok = cgIrA(f); }
  else { const e = entEstado(c); e.mes = false; e.mv = ''; e.mn = ''; e.arm = ''; e.dmn = false; e.todo = false; if (sid) e.abre[sid] = true; ok = entIrA(c, f); }
  flash(ok ? msg : msg + '. El calendario no se ha movido: tienes una anotación sin guardar en otra fecha.', ok ? 2600 : 4200);
  render();
}
// Cierra los menús ⋯ abiertos (de la sesión y del día) de la pantalla en la que se está
function sacCierraMenus(c) {
  if (tab == 'cal') { CG.mn = ''; CG.arm = ''; cgDiaRepinta(); } else { const e = entEstado(c); e.mn = ''; e.arm = ''; e.dmn = false; e.todo = false; entDiaRepinta(c); }
}

// ---- Acciones (data-a «sac…») ----
function sacAccion(a, b) {
  if (a == 'saccerrar') { sacCierra(); return true; }
  if (a == 'sacn') { if (SAC && SAC.t == 'srp') { SAC.n = Math.max(1, Math.min(SAC_MAX_SEM, SAC.n + (+b.dataset.d || 0))); sacPinta(); } return true; }
  if (a == 'sacsem') { if (tab == 'cal') { CG.mn = CG.mn == '@sem' ? '' : '@sem'; cgDiaRepinta(); } return true; }
  if (a == 'sacok') return sacConfirma();
  const c = sacCli(b.dataset.c); if (!c) return a.slice(0, 3) == 'sac';
  const id = b.dataset.id;
  if (a == 'sacvir') {   // desde «Sesiones vinculadas» de una lesión: a esa sesión, en la pestaña Ejercicio de la ficha
    const s = sacSes(c, id); if (!s) { flash('Esta sesión ya no existe'); return true; }
    fkpiOn = 0; tstLes = null; ples = false; plv = false; st.fcase = null; fe = null; fsum = ''; delArm = null; ptab = 'ej';
    const e = entEstado(c); e.mes = false; e.mv = ''; e.mn = ''; e.arm = ''; e.dmn = false; e.todo = false; e.abre[id] = true;
    const ok = entIrA(c, s.fecha); save(); if (!ok) flash('El calendario no se ha movido: tienes una anotación sin guardar en otra fecha', 4200);
    render(); window.scrollTo(0, 0); return true;
  }
  if (a == 'sacdup') {
    if (!sacLibreSes(c, id)) return true;
    const p = sacDuplica(c, id); if (!p) { flash('No se ha podido duplicar la sesión'); return true; }
    save(); sacIrA(c, 'p:' + p.id, p.date, 'Sesión duplicada');
  }
  else if (a == 'saccop' || a == 'sacmov') {
    const s = sacSes(c, id); if (!s) { flash('Esta sesión ya no existe'); return true; }
    if (!sacLibreSes(c, id)) return true;
    sacCierraMenus(c); sacAbre({ t: a == 'saccop' ? 'cop' : 'mov', cid: c.id, sid: id, fecha: s.fecha, sel: a == 'saccop' ? entSuma(s.fecha, 7) : s.fecha });   // copiar propone la misma fecha de la semana siguiente; mover obliga a elegir
  }
  else if (a == 'sacrut') {
    const r = sacRutina(c, id); if (!r) { flash('No se ha podido guardar: la sesión no tiene ejercicios'); return true; }
    save(); sacCierraMenus(c); flash('Guardada en Mis rutinas: «' + r.name + '»', 2800);
  }
  else if (a == 'sacscp' || a == 'sacsrp' || a == 'sacspl') {
    if (!sacLibreSem(c)) return true;
    const f = tab == 'cal' ? cgSel() : (entEstado(c), entSel()), t = { sacscp: 'scp', sacsrp: 'srp', sacspl: 'spl' }[a];
    sacCierraMenus(c); sacAbre({ t, cid: c.id, fecha: f, sel: t == 'scp' ? entSuma(f, 7) : f });   // copiar propone la semana siguiente
  }
  else return false;
  return true;
}
// Confirmar: se vuelve a comprobar TODO con lo que hay ahora; si algo no cuadra no se crea nada y la hoja sigue abierta
function sacConfirma() {
  const S = SAC; if (!S) return true; const c = sacCli(S.cid); if (!c) { sacCierra(); return true; }
  const f = S.cal.sel;
  if (S.t == 'cop' || S.t == 'mov') {
    if (!sacLibreSes(c, S.sid)) return true;
    const P = S.t == 'cop' ? sacCopiaPlan(c, S.sid, f) : sacMuevePlan(c, S.sid, f);
    if (!P.ok) { flash(P.motivo || 'No se puede'); if (P.motivo == 'La sesión ya no existe') sacCierra(); return true; }
    const p = S.t == 'cop' ? sacCopia(c, S.sid, f) : sacMueve(c, S.sid, f); if (!p) { flash('No se ha podido hacer'); return true; }
    const cop = S.t == 'cop'; sacCierra(); save(); sacIrA(c, 'p:' + p.id, f, (cop ? 'Copiada al ' : 'Movida al ') + sacTxtDia(f).toLowerCase());
    return true;
  }
  if (!sacLibreSem(c)) return true;
  if (S.t == 'scp' || S.t == 'srp') {
    const P = S.t == 'scp' ? sacSemanaCopiaPlan(c, S.fecha, f) : sacRepitePlan(c, S.fecha, S.n);
    if (!P.ok) { flash(P.motivo || 'No se puede'); return true; }
    const N = S.t == 'scp' ? sacSemanaCopia(c, S.fecha, f) : sacRepite(c, S.fecha, S.n); if (!N) { flash('No se ha podido hacer'); return true; }
    const donde = S.t == 'scp' ? f : entSuma(S.fecha, 7), msg = (S.t == 'scp' ? 'Semana copiada' : 'Semana repetida') + ' · ' + sacPlural(N.length, 'sesión nueva', 'sesiones nuevas');
    sacCierra(); save(); sacIrA(c, '', donde, msg);
    return true;
  }
  const P = sacPlantillaPlan(c, S.fecha, S.nombre); if (!P.ok) { flash(P.motivo); return true; }
  const p = sacPlantilla(c, S.fecha, S.nombre); if (!p) { flash('No se ha podido guardar'); return true; }
  sacCierra(); save(); flash('Plantilla «' + p.name + '» guardada en Rutinas › Plantillas semanales', 3200);
  return true;
}
// Campos de la hoja (nombre de la plantilla). Devuelve true si era de este archivo
function sacInput(t) {
  if (t.id == 'sacnom' && SAC) { SAC.nombre = t.value; sacRefresca(); return true; }
  return false;
}
