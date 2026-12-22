// Calendario general (PR 5B, 21/12/2026): sustituye a la pestaña Semana. Es el MISMO calendario de cinco días de la ficha (04m-calendario.js), con su propia fecha y sus propios filtros, que enseña las sesiones de
// TODOS los pacientes visibles en la fecha elegida, agrupadas por paciente. Cada entrenamiento sigue siendo individual: aquí no se asigna nada a varios pacientes ni a grupos (los grupos solo sirven de filtro visual).
// Diseño y decisiones: docs/ejercicio-diseno.md §20.
// Los datos salen de entSesiones / entCuentas / entNota (04l): no se guarda NINGUNA copia de las sesiones. Editar una sesión usa el editor de asignadas de siempre (aed, 04b); «Añadir sesión» abre el editor general de
// Rutinas (SES) con el paciente y la fecha ya puestos, como en la ficha; al guardar o cancelar se vuelve aquí, a la misma fecha y con los mismos filtros.
// Estado solo en memoria (CG: no se guarda ni se sincroniza). Lo que sí se guarda: las sesiones (client.plans), las anotaciones de la ficha (client.notasdia) y las anotaciones GENERALES por fecha
// (st.notasgen = [{ id:'ng-<fecha>', date, text }], un registro «notagen» por fecha), que no cuelgan de ningún paciente y NO entran en la ficha, Progreso, Informes ni PDF.
// Una anotación sin guardar (general o de un paciente) no se pierde en silencio: vive en CG (por fecha y paciente, no por objeto), sobrevive a cambiar de pestaña, abrir una ficha, editar o añadir una sesión y a la sincronización,
// y solo se pregunta al cambiar de FECHA con texto cambiado (cgAntes). Pintar NO cambia ningún estado (tests/gestos-fugas.js).
// Todos los nombres de este archivo empiezan por «cg»/«CG» (comprobar con grep antes de añadir otro). Acciones: data-a="cg…" (cgAccion, cgInput).
const cgNuevo = () => ({ sel: '', mes: false, mv: '', fp: '', fg: '', fo: false, pq: '', abre: {}, arm: '', mn: '', nota: null, nl: null, pick: null, vol: null, sy: 0 });
let CG = cgNuevo();   // fecha ('' = hoy), mes abierto/visible, filtro de paciente / de grupo, panel de filtros abierto y su búsqueda, sesiones abiertas o cerradas A MANO (clave «paciente|sesión»), borrado armado, menú ⋯ abierto,
                      // anotación general en edición {f,text,arm}, anotación de un paciente en edición {cid,f,text,arm}, selector de paciente para «Añadir sesión» {q}, ficha abierta desde aquí {cid}, posición de la página al salir
const cgSel = () => (entFechaOk(CG.sel) ? CG.sel : today());   // '' = hoy: así pintar no cambia el estado y «hoy» sigue al reloj
const cgClave = (cid, sid) => cid + '|' + sid;
const cgNombre = c => String((c && c.name) || 'Paciente');
const cgOrden = (a, b) => cgNombre(a).localeCompare(cgNombre(b), 'es') || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
const cgPlural = (n, a, b) => n + ' ' + (n == 1 ? a : b);
const cgPaciente = id => (st.clients || []).find(x => x.id == id) || null;

// ---- Filtros (solo de VISTA: afectan a sesiones, pacientes, contadores, puntos y anotaciones de pacientes; nunca a lo que se guarda) ----
// Un filtro cuyo paciente o grupo ya no existe es como si no hubiera filtro. Paciente y grupo no se combinan: al elegir uno se quita el otro.
function cgFiltros() {
  const p = CG.fp ? cgPaciente(CG.fp) : null;
  const g = !p && CG.fg ? (st.groups || []).find(x => x.id == CG.fg) || null : null;
  return { p, g };
}
function cgVisibles() {
  const F = cgFiltros(), A = st.clients || [];
  if (F.p) return [F.p];
  if (F.g) { const m = new Set(F.g.members || []); return A.filter(c => m.has(c.id)); }
  return A.slice();
}

// ---- Anotaciones GENERALES (una por fecha, sin paciente) ----
const cgNotaId = f => 'ng-' + f;
const cgNota = f => (st.notasgen || []).find(n => n && n.date == f) || null;
function cgNotaQuita(f) { const L = st.notasgen || [], i = L.findIndex(n => n && n.date == f); if (i < 0) return false; L.splice(i, 1); return true; }
// Guardar (o cambiar) la anotación general de una fecha; texto vacío = quitarla. Devuelve true si algo cambió.
function cgNotaPon(f, texto) {
  if (!entFechaOk(f)) return false;
  const t = entNotaTexto(texto), n = cgNota(f);
  if (!t) return n ? cgNotaQuita(f) : false;
  if (n) { if (n.text == t) return false; n.text = t; return true; }
  (st.notasgen || (st.notasgen = [])).push({ id: cgNotaId(f), date: f, text: t }); return true;
}
const cgNotaTxt = f => { const n = cgNota(f); return n ? n.text : ''; };
const cgNotaSucia = ed => !!ed && entNotaTexto(ed.text) != entNotaTexto(cgNotaTxt(ed.f));
const cgNlSucia = ed => { const c = ed && cgPaciente(ed.cid); return !!c && entNotaSucia(c, ed); };

// ---- Lo que enseña el calendario ----
// Puntos (nº de sesiones de TODOS los pacientes visibles; el componente solo dibuja 0, 1, 2 o 3) y marcas de anotación (las de los pacientes visibles y las generales) de un rango:
// UNA lectura por paciente y por rango (nunca una por fecha ni por punto): entCuentas recorre sus sesiones una vez y las agrupa por fecha.
function cgCuentas(desde, hasta) {
  const n = {}, nt = {};
  cgVisibles().forEach(c => { const x = entCuentas(c, desde, hasta); for (const f in x.n) n[f] = (n[f] || 0) + x.n[f]; for (const f in x.nt) nt[f] = true; });
  (st.notasgen || []).forEach(g => { if (g && g.date >= desde && g.date <= hasta && String(g.text || '').trim()) nt[g.date] = true; });
  return { n, nt };
}
// Todo lo de una fecha, por paciente (solo los visibles): sesiones (G), pacientes que solo tienen anotación (N), nº de pacientes con sesiones y de sesiones
function cgDia(f) {
  const G = [], N = [], vis = cgVisibles().slice().sort(cgOrden);
  vis.forEach(c => {
    const S = entDia(c, f), n = entNota(c, f), tn = n && String(n.text || '').trim() ? n : null, ed = !!(CG.nl && CG.nl.f == f && CG.nl.cid == c.id);
    if (S.length) G.push({ c, S, nota: tn, ed }); else if (tn || ed) N.push({ c, nota: tn, ed });
  });
  // una anotación a medias de un paciente que el filtro oculta no se esconde: sigue a la vista hasta que se guarde o se cancele
  if (CG.nl && CG.nl.f == f && !vis.some(c => c.id == CG.nl.cid)) { const c = cgPaciente(CG.nl.cid), n = c && entNota(c, f); if (c) N.push({ c, nota: n && String(n.text || '').trim() ? n : null, ed: true }); }
  return { f, G, N, np: G.length, ns: G.reduce((a, g) => a + g.S.length, 0) };
}

// ---- El calendario de esta pantalla (el componente es 04m-calendario.js; aquí solo se le dice de dónde salen los datos) ----
calUso('gen', {
  estado: () => CG,
  pon: p => { if ('sel' in p && p.sel === today()) p.sel = ''; Object.assign(CG, p); },
  datos: (d, h) => cgCuentas(d, h),
  alElegir: (f, o) => cgAlElegir(f, o),
  bloqueado: () => !!aed && !aed.tpl,   // mientras se edita una sesión de un paciente no se cambia de fecha (se perdería el borrador) y el calendario no se queda pegado arriba (una sesión de PLANTILLA se edita en Rutinas)
  antes: f => cgAntes(f)
});
// Antes de ir a la fecha `f`: con una anotación (general o de un paciente) de OTRA fecha y con el texto cambiado se pregunta; sin cambios, o en la misma fecha, no se pregunta nada
function cgAntes(f) {
  const a = CG.nota, b = CG.nl, otra = x => !f || f != x.f;
  return ((a && otra(a) && cgNotaSucia(a)) || (b && otra(b) && cgNlSucia(b))) ? confirm('Tienes una anotación sin guardar. ¿Descartarla?') : true;
}
// Abrir la anotación del paciente `c` en la fecha `f` (PR #76). Si ya se está editando OTRA anotación de paciente con el texto cambiado, se pregunta ANTES de sustituirla: si se cancela no cambia nada (sigue abierta la original con todo su
// texto); si se acepta o no tenía cambios, se abre la nueva. Pulsar la que ya se está editando no hace nada. La anotación GENERAL (CG.nota) es otro borrador, independiente: ni se pregunta por ella ni se toca. Devuelve false si se cancela
function cgNlAbre(c, f) {
  const a = CG.nl;
  if (a && a.cid == c.id && a.f == f) return true;
  if (a && cgNlSucia(a) && !confirm('Tienes una anotación sin guardar de ' + cgNombre(cgPaciente(a.cid)) + '. ¿Descartarla y abrir la de ' + cgNombre(c) + '?')) return false;
  CG.nl = { cid: c.id, f, text: (entNota(c, f) || { text: '' }).text, arm: false }; return true;
}
function cgAlElegir(f, o) {
  CG.arm = ''; CG.mn = ''; CG.pick = null; CG.fo = false;   // un día nuevo se abre «limpio»: sin menús ni paneles de otro día
  if (CG.nota && CG.nota.f != f) CG.nota = null; if (CG.nl && CG.nl.f != f) CG.nl = null;   // el cuadro de OTRA fecha se cierra (si tenía texto cambiado ya se preguntó en cgAntes)
  const el = o && o.root ? document.getElementById('cg-dia') : null;
  if (!el) { render(); return; }
  cgDiaRepinta(); calAlinea('gen', el);
}
// Repinta lo de la fecha elegida (el calendario no se toca) y marca si se está escribiendo (CSS .ent.escribe: reserva de espacio para el teclado)
function cgDiaRepinta() {
  const el = document.getElementById('cg-dia'); if (!el) { render(); return null; }
  el.innerHTML = cgDiaHTML(); if (el.parentElement) el.parentElement.classList.toggle('escribe', !!(CG.nota || CG.nl)); return el;
}
// Un filtro ha cambiado: se repinta lo de debajo y los puntos del calendario (tira y mes)
function cgFiltroCambia() { CG.arm = ''; CG.mn = ''; cgDiaRepinta(); calRefresca('gen'); }

// ---- Dibujo ----
const cgAbierta = (key, tot) => (CG.abre[key] !== undefined ? !!CG.abre[key] : tot == 1);   // UNA sesión en todo el día = abierta; con varias, cerradas. Lo que se abre o cierra a mano manda
function cgSesHTML(c, s, n, tot, totDia, ctx) {
  if (entEditando(s)) { ctx.editor = true; return aeHTML(); }
  const key = cgClave(c.id, s.id), ab = cgAbierta(key, totDia), mn = ab && CG.mn == key, arm = CG.arm == key, idc = esc(c.id), id = esc(s.id), at = `data-c="${idc}" data-id="${id}"`;
  const meta = [s.k == 'w' ? 'Plan semanal «' + (s.obj.name || '') + '»' : '', s.ded ? 'fecha deducida del plan' : '', sacLesTag(c, s)].filter(Boolean).join(' · ');
  const nota = s.k == 'p' && s.obj.note ? `<p class="ent-sn">${esc(s.obj.note)}</p>` : '';
  const acc = ab ? `<button type="button" class="ent-ib" data-a="cgedit" ${at} aria-label="Editar sesión de ${esc(cgNombre(c))}">${ic('edit', 18)}</button><button type="button" class="ent-ib${mn ? ' on' : ''}" data-a="cgmn" ${at} aria-expanded="${mn}" aria-label="Más opciones de la sesión">${ic('more', 18)}</button>` : '';
  const cab = `<div class="ent-sh"><button type="button" class="ent-sm" data-a="cgop" ${at} aria-expanded="${ab}"><span class="ent-si">${ic('dumb', 19)}</span><span class="ent-st"><b>${esc(s.nombre)}</b><small>${esc(entSub(s))}</small></span></button>${acc}<button type="button" class="ent-cv" data-a="cgop" ${at} tabindex="-1" aria-hidden="true">${ic('chev', 16)}</button></div>`;
  const menu = mn ? `<div class="ent-mn">${tot > 1 ? `<button type="button" data-a="cgmv" ${at} data-d="-1" ${n == 0 ? 'disabled' : ''}>↑ Subir</button><button type="button" data-a="cgmv" ${at} data-d="1" ${n == tot - 1 ? 'disabled' : ''}>↓ Bajar</button>` : ''}${sacMenuHTML(c, s)}<button type="button" class="danger${arm ? ' arm' : ''}" data-a="cgdel" ${at}>${ic('trash', 16)} ${arm ? '¿Eliminar?' : 'Eliminar'}</button></div>` : '';
  const cuerpo = ab ? `<div class="ent-cu">${meta ? `<p class="ent-mt">${esc(meta)}</p>` : ''}${nota}${blLectura(s.cont, false)}</div>` : '';
  return `<div class="ent-s${ab ? ' open' : ''}" id="${entId(key)}">${cab}${menu}${cuerpo}</div>`;
}
// Anotación de un paciente en ese día: si se está editando, el cuadro de texto; si no, un bloque compacto (se toca para editarla). `quien`: con el nombre delante (cuando no hay una cabecera de paciente encima)
function cgNotaIndHTML(c, nota, ed, quien) {
  const idc = esc(c.id);
  if (ed && CG.nl) return `<div class="ent-ne"><textarea id="cgnl" maxlength="${ENT_NOTA_MAX}" rows="3" placeholder="Anotación de ${esc(cgNombre(c))} para este día" aria-label="Anotación de ${esc(cgNombre(c))}">${esc(CG.nl.text)}</textarea><div class="row"><button type="button" class="pri" data-a="cgnlok">Guardar</button><button type="button" data-a="cgnlno">Cancelar</button>${nota ? `<button type="button" class="danger ent-nd${CG.nl.arm ? ' arm' : ''}" data-a="cgnldel">${CG.nl.arm ? '¿Eliminar?' : 'Eliminar'}</button>` : ''}</div></div>`;
  if (!nota) return '';
  return `<button type="button" class="ent-nb" data-a="cgnl" data-c="${idc}" aria-label="Editar la anotación de ${esc(cgNombre(c))}"><span class="ent-ni">${ic('note', 16)}</span><span class="ent-nt">${quien ? `<b>${esc(cgNombre(c))}</b> · ` : ''}${esc(nota.text)}</span></button>`;
}
function cgNotaGenHTML(f) {
  const n = cgNota(f), ed = CG.nota && CG.nota.f == f ? CG.nota : null;
  if (ed) return `<div class="ent-ne"><textarea id="cgnt" maxlength="${ENT_NOTA_MAX}" rows="3" placeholder="Anotación general para este día" aria-label="Anotación general del día">${esc(ed.text)}</textarea><div class="row"><button type="button" class="pri" data-a="cgnotaok">Guardar</button><button type="button" data-a="cgnotano">Cancelar</button>${n ? `<button type="button" class="danger ent-nd${ed.arm ? ' arm' : ''}" data-a="cgnotadel">${ed.arm ? '¿Eliminar?' : 'Eliminar'}</button>` : ''}</div></div>`;
  return n && String(n.text || '').trim() ? `<button type="button" class="ent-nb" data-a="cgnota" aria-label="Editar la anotación general del día"><span class="ent-ni">${ic('note', 16)}</span><span class="ent-nt">${esc(n.text)}</span></button>` : '';
}
// Lista corta de pacientes (para filtrar o para elegir a quién se añade una sesión): hasta 8 coincidencias; si hay más, se pide seguir escribiendo
function cgListaPac(q, accion, sel) {
  const t = paNorm(q).trim(), A = (st.clients || []).slice().sort(cgOrden), L = A.filter(c => !t || paNorm(c.name).includes(t));
  if (!L.length) return '<p class="mut cg-hint">No hay ningún paciente con ese nombre.</p>';
  return L.slice(0, 8).map(c => `<button type="button" class="cg-op${sel && sel.id == c.id ? ' on' : ''}" data-a="${accion}" data-id="${esc(c.id)}">${esc(cgNombre(c))}</button>`).join('') + (L.length > 8 ? `<p class="mut cg-hint">Hay ${L.length} pacientes: escribe para encontrar a quien buscas.</p>` : '');
}
function cgFiltrosHTML() {
  const F = cgFiltros(), act = !!(F.p || F.g), G = st.groups || [];
  if (CG.fo) return `<div class="ent-ne cg-fp"><label class="cg-fl"><span>Paciente</span><input id="cgpq" type="search" placeholder="Buscar paciente" autocomplete="off" value="${esc(CG.pq)}" aria-label="Buscar paciente"></label><div id="cgpl" class="cg-pl">${cgListaPac(CG.pq, 'cgfpac', F.p)}</div>${G.length ? `<label class="cg-fl"><span>Grupo</span><select id="cggr" aria-label="Filtrar por grupo"><option value="">Todos los grupos</option>${G.map(g => `<option value="${esc(g.id)}"${F.g && F.g.id == g.id ? ' selected' : ''}>${esc(g.name || 'Grupo')}</option>`).join('')}</select></label>` : ''}<div class="row"><button type="button" data-a="cgfreset"${act ? '' : ' disabled'}>Quitar filtros</button><button type="button" data-a="cgfo">Cerrar</button></div></div>`;
  if (!act) return '';
  const ch = (k, t) => `<button type="button" class="cg-ch" data-a="cgfq" data-k="${k}" aria-label="Quitar el filtro: ${esc(t)}">${esc(t)}${ic('x', 13)}</button>`;
  return `<div class="cg-chs">${F.p ? ch('p', cgNombre(F.p)) : ''}${F.g ? ch('g', 'Grupo: ' + (F.g.name || 'Grupo')) : ''}</div>`;
}
const cgPickHTML = () => `<div class="ent-ne cg-pk"><b>¿Para qué paciente es la sesión?</b><input id="cgkq" type="search" placeholder="Buscar paciente" autocomplete="off" value="${esc(CG.pick.q)}" aria-label="Buscar paciente"><div id="cgkl" class="cg-pl">${cgListaPac(CG.pick.q, 'cgnueva', null)}</div><div class="row"><button type="button" data-a="cgkno">Cancelar</button></div></div>`;
// Todo lo de la fecha elegida (es lo que se repinta al cambiar de día, sin tocar el calendario). Un día sin sesiones enseña solo la fecha, lo que haya anotado y «Añadir sesión»: nada de «descanso» ni de contadores a cero
function cgDiaHTML() {
  const f = cgSel(), X = cgDia(f), ctx = { editor: false }, F = cgFiltros(), act = !!(F.p || F.g), n = cgNota(f), hayNota = !!(n && String(n.text || '').trim()), edNota = !!(CG.nota && CG.nota.f == f);
  const res = X.ns ? cgPlural(X.np, 'paciente', 'pacientes') + ' · ' + cgPlural(X.ns, 'sesión', 'sesiones') : '';
  const vis = cgVisibles(), uno = vis.length == 1 ? vis[0] : null;   // las acciones de SEMANA (copiar, repetir, plantilla) solo con un paciente a la vista: cada sesión sigue siendo de uno solo (PR 5C)
  const tit = `<div class="ent-th cg-th"><h3 class="ent-ti">${esc(calFechaLarga(f, today()))}${res ? `<small>${esc(res)}</small>` : ''}</h3><button type="button" class="ent-ib${CG.fo || act ? ' on' : ''}" data-a="cgfo" aria-expanded="${!!CG.fo}" aria-label="Filtros">${ic('sliders', 19)}</button>${!hayNota && !edNota ? `<button type="button" class="ent-ib" data-a="cgnota" aria-label="Añadir anotación general">${ic('note', 19)}</button>` : ''}${uno ? `<button type="button" class="ent-ib${CG.mn == '@sem' ? ' on' : ''}" data-a="sacsem" aria-expanded="${CG.mn == '@sem'}" aria-label="Opciones de la semana de ${esc(cgNombre(uno))}">${ic('more', 19)}</button>` : ''}</div>${uno && CG.mn == '@sem' ? `<div class="ent-dm">${sacSemMenuHTML(uno)}</div>` : ''}`;
  const sec = g => `<section class="cg-p"><div class="cg-ph"><button type="button" class="cg-pn" data-a="cgficha" data-id="${esc(g.c.id)}" aria-label="Abrir la ficha de ${esc(cgNombre(g.c))}"><b>${esc(cgNombre(g.c))}</b>${ic('chev', 14)}</button><button type="button" class="ent-ib" data-a="cgnueva" data-id="${esc(g.c.id)}" aria-label="Añadir sesión a ${esc(cgNombre(g.c))}">${ic('plus', 17)}</button></div>${cgNotaIndHTML(g.c, g.nota, g.ed, false)}${g.S.map((s, i) => cgSesHTML(g.c, s, i, g.S.length, X.ns, ctx)).join('')}</section>`;
  const pac = X.G.map(sec).join('');
  const solo = X.N.length ? `<div class="cg-an"><small class="cg-lb">Anotaciones del día</small>${X.N.map(x => cgNotaIndHTML(x.c, x.nota, x.ed, true)).join('')}</div>` : '';
  // un editor abierto sobre una sesión que no está en esta fecha ni en estos pacientes (p. ej. tras cambiar su fecha) no se pierde: se enseña arriba, con el paciente y la sesión a la vista
  const ed = aed && !aed.tpl && !ctx.editor ? (st.clients || []).find(entDelPaciente) : null;
  const fuera = ed ? `<div class="cg-fuera"><p class="mut cg-ep">Editando la sesión «${esc(aed.draft.name || '')}» de ${esc(cgNombre(ed))}</p>${aeHTML()}</div>` : '';
  const add = !(st.clients || []).length ? '' : CG.pick ? cgPickHTML() : `<button type="button" class="ent-add" data-a="cgnueva">${ic('plus', 16)} Añadir sesión</button>`;
  return `${tit}${cgFiltrosHTML()}${cgNotaGenHTML(f)}${fuera}${pac}${solo}${add}`;
}
function cgPantalla() { return `<div class="ent cg${CG.nota || CG.nl ? ' escribe' : ''}">${calHTML('gen')}<div id="cg-dia" class="ent-dia">${cgDiaHTML()}</div></div>`; }

// ---- Ir a una fecha por una acción del usuario sobre una sesión (guardar, cancelar, editar) ----
// Una anotación con texto sin guardar en OTRA fecha manda: el calendario no se mueve (se perdería de vista) y el texto no se toca. Un cuadro abierto SIN cambios se cierra, como en cualquier cambio de fecha.
function cgIrA(f) {
  if (!entFechaOk(f)) return false;
  const a = CG.nota, b = CG.nl;
  if ((a && a.f != f && cgNotaSucia(a)) || (b && b.f != f && cgNlSucia(b))) return false;
  if (a && a.f != f) CG.nota = null; if (b && b.f != f) CG.nl = null;
  CG.sel = f == today() ? '' : f; return true;
}
// Volver al calendario general desde el editor de Rutinas (nueva sesión) o desde una ficha: misma fecha, mismos filtros, mismas sesiones abiertas y, si se puede, la misma posición de la página
function cgVuelve(cid, fecha, abrir) {
  SES = null; tab = 'cal'; masOn = false; CG.vol = null;
  if (entFechaOk(fecha)) cgIrA(fecha);
  CG.mes = false; CG.mv = ''; CG.mn = ''; CG.arm = ''; CG.pick = null; if (abrir && cid) CG.abre[cgClave(cid, abrir)] = true;
  render(); const y = CG.sy || 0; if (y && window.scrollTo) window.scrollTo(0, y);
}
// Tras guardar la edición de una sesión (04b-edicion.js, desde entTrasEditar): el calendario se queda en la fecha en la que ha quedado la sesión, con la sesión abierta
function cgTrasEditar(c, id, f) {
  CG.mes = false; CG.mv = ''; CG.mn = ''; CG.arm = ''; CG.abre[cgClave(c.id, id)] = true;
  if (!cgIrA(f)) flash('Cambios guardados. La sesión ha pasado al ' + D[entDow(f)].toLowerCase() + ' ' + fmtC(f), 3200);
}
// Abrir el calendario en una fecha (y, si se pide, con un paciente filtrado): desde las plantillas semanales tras asignar
function cgAbre(fecha, cid) {
  tab = 'cal'; masOn = false; if (cid && cgPaciente(cid)) { CG.fp = cid; CG.fg = ''; } CG.fo = false; CG.pick = null; CG.mes = false; CG.mv = '';
  if (!cgIrA(fecha) && entFechaOk(fecha)) flash('Tienes una anotación sin guardar en otra fecha: el calendario no se ha movido');
  render(); window.scrollTo(0, 0);
}
function cgNueva(cid) {   // abre el editor general de Rutinas con ESTE paciente y la fecha elegida (sin pasos intermedios)
  const c = cgPaciente(cid); if (!c) return;
  CG.sy = window.scrollY || 0; CG.pick = null; CG.mn = ''; CG.arm = '';
  SES = { cid: c.id, fecha: cgSel(), plt: false, origen: 'gen', draft: { id: uid('r'), name: 'Sesión', items: [] } };
  tab = 'rut'; masOn = false; render(); window.scrollTo(0, 0);
}
function cgEditar(cid, sid) {   // el editor de asignadas de siempre (aed), sobre ese paciente
  const c = cgPaciente(cid), s = c && entSesiones(c).find(x => x.id == sid); if (!s) return;
  if (!aeLibera(c.id, s.obj.id)) return;   // con OTRA edición con cambios sin guardar se pregunta ANTES de tocar nada (paciente seleccionado, posición, menús): si se cancela, todo sigue igual y el borrador conserva a su paciente (PR #76)
  CG.sy = window.scrollY || 0; CG.arm = ''; CG.mn = '';
  st.cc = c.id;   // el selector de ejercicios («Este paciente») trabaja sobre el paciente seleccionado; el borrador, en cambio, guarda su propio paciente (aed.cid) y no depende de esto
  const i = s.k == 'p' ? c.plans.findIndex(p => p.id == s.obj.id) : cw(c).findIndex(w => w.id == s.obj.id);
  aeAccion('aeedit', { dataset: { c: c.id, k: s.k, i: String(i), d: String(s.di) } });
}
// Tras abrir el selector de paciente: si ha quedado tapado (por la barra de pestañas de abajo o por el calendario fijo) la página se desplaza lo justo para verlo; si ya se ve, no se toca nada (mismo criterio que la anotación con teclado: entNotaDy)
function cgPickVisible() {
  try {
    const el = $('#cg-dia .cg-pk'); if (!el) return;
    const root = $('.cal[data-cal=gen]'), cs = root ? getComputedStyle(root) : null, fija = !!cs && cs.position == 'sticky';
    const tope = fija ? (parseFloat(cs.top) || 0) + root.getBoundingClientRect().height : 0;
    const tb = $('#tabbar'), vis = !!tb && getComputedStyle(tb).display != 'none' && tb.getBoundingClientRect().height > 0;
    const abajo = vis ? tb.getBoundingClientRect().top : window.innerHeight;
    const dy = entNotaDy(el.getBoundingClientRect(), tope, abajo, 8);
    if (dy && window.scrollBy) window.scrollBy(0, dy);
  } catch (er) { }
}
function cgFicha(cid) {   // la ficha del paciente, en su pestaña Ejercicio y en la fecha que se está viendo; «‹ Calendario» vuelve tal cual estaba
  const c = cgPaciente(cid); if (!c) return;
  CG.sy = window.scrollY || 0; CG.vol = { cid: c.id }; CG.mn = ''; CG.arm = '';
  st.cc = c.id; entEntra(c); tstOn = null; tab = 'cli'; masOn = false; pdet = true; ptab = 'ej'; pedit = false; ples = false; plv = false; st.fcase = null; pmedQ = null; pnlOn = null; pcol = false;
  const e = entEstado(c); if (!(e.nota && entNotaSucia(c, e.nota))) { e.sel = cgSel() == today() ? '' : cgSel(); } e.mes = false; e.mv = ''; e.mn = ''; e.dmn = false; e.todo = false;
  save(); render(); window.scrollTo(0, 0);
}
const cgOlvida = () => { if (document.getElementById('gsbx')) return; CG.vol = null; };   // al salir de la ficha por otro camino (barra de pestañas, volver a Pacientes, elegir otro paciente) el «‹ Calendario» deja de valer. NO durante la vista previa de un gesto (el «taller» #gsbx de 11b-gestos.js pulsa una COPIA del botón para pintar la pantalla vecina): si el gesto se cancela, el botón tiene que seguir ahí (tests/gestos-fugas.js)

// ---- Acciones ----
function cgAccion(a, b) {
  const id = b.dataset.id, cid = b.dataset.c || id, f = cgSel();
  if (a == 'cgfo') { CG.fo = !CG.fo; CG.pick = null; if (!CG.fo) CG.pq = ''; cgDiaRepinta(); if (CG.fo && !(window.matchMedia && matchMedia('(pointer:coarse)').matches)) { const q = $('#cgpq'); if (q) q.focus(); } }
  else if (a == 'cgfpac') { CG.fp = id || ''; if (CG.fp) CG.fg = ''; CG.fo = false; CG.pq = ''; cgFiltroCambia(); }
  else if (a == 'cgfq') { if (b.dataset.k == 'g') CG.fg = ''; else CG.fp = ''; cgFiltroCambia(); }
  else if (a == 'cgfreset') { CG.fp = ''; CG.fg = ''; CG.fo = false; CG.pq = ''; cgFiltroCambia(); }
  else if (a == 'cgop') { const key = cgClave(cid, id), ab = cgAbierta(key, cgDia(f).ns); CG.abre[key] = !ab; CG.arm = ''; if (ab && CG.mn == key) CG.mn = ''; cgDiaRepinta(); }
  else if (a == 'cgmn') { const key = cgClave(cid, id); CG.mn = CG.mn == key ? '' : key; CG.arm = ''; cgDiaRepinta(); }
  else if (a == 'cgedit') cgEditar(cid, id);
  else if (a == 'cgdel') {
    const key = cgClave(cid, id), c = cgPaciente(cid); if (!c) return true;
    if (CG.arm != key) { CG.arm = key; cgDiaRepinta(); return true; }
    CG.arm = ''; CG.mn = ''; delete CG.abre[key]; if (entQuita(c, id)) { save(); flash('Sesión eliminada'); } cgDiaRepinta(); calRefresca('gen');
  }
  else if (a == 'cgmv') { const c = cgPaciente(cid); if (c && entMueve(c, id, +b.dataset.d)) { CG.arm = ''; save(); cgDiaRepinta(); } }
  else if (a == 'cgnueva') {
    const F = cgFiltros(), quien = id || (F.p && F.p.id) || '';
    if (quien) cgNueva(quien);
    else { CG.pick = { q: '' }; CG.fo = false; cgDiaRepinta(); cgPickVisible(); if (!(window.matchMedia && matchMedia('(pointer:coarse)').matches)) { const q = $('#cgkq'); if (q) q.focus(); } }
  }
  else if (a == 'cgkno') { CG.pick = null; cgDiaRepinta(); }
  else if (a == 'cgficha') cgFicha(id);
  else if (a == 'cgvol') { const v = CG.vol; CG.vol = null; cgVuelve(v ? v.cid : '', cgSel(), ''); }
  // anotación general
  else if (a == 'cgnota') { CG.nota = { f, text: cgNotaTxt(f), arm: false }; cgDiaRepinta(); const t = $('#cgnt'); if (t) { t.focus(); try { t.setSelectionRange(t.value.length, t.value.length); } catch (er) { } } }
  else if (a == 'cgnotaok') { const ed = CG.nota; if (!ed) return true; const cambio = cgNotaPon(ed.f, ed.text); CG.nota = null; if (cambio) { save(); flash(cgNota(ed.f) ? 'Anotación guardada' : 'Anotación eliminada'); } cgDiaRepinta(); calRefresca('gen'); }
  else if (a == 'cgnotano') { const ed = CG.nota; if (!ed) return true; if (cgNotaSucia(ed) && !confirm('¿Descartar los cambios de la anotación?')) return true; CG.nota = null; cgDiaRepinta(); }
  else if (a == 'cgnotadel') {
    const ed = CG.nota; if (!ed) return true;
    if (!ed.arm) { ed.arm = true; cgDiaRepinta(); return true; }
    if (cgNotaQuita(ed.f)) { save(); flash('Anotación eliminada'); } CG.nota = null; cgDiaRepinta(); calRefresca('gen');
  }
  // anotación de un paciente (la misma de su ficha: un solo sitio donde se guarda)
  else if (a == 'cgnl') { const c = cgPaciente(cid); if (!c || !cgNlAbre(c, f)) return true; cgDiaRepinta(); const t = $('#cgnl'); if (t) { t.focus(); try { t.setSelectionRange(t.value.length, t.value.length); } catch (er) { } } }
  else if (a == 'cgnlok') { const ed = CG.nl, c = ed && cgPaciente(ed.cid); if (!ed) return true; const cambio = c ? entNotaPon(c, ed.f, ed.text) : false; CG.nl = null; if (cambio) { save(); flash(entNota(c, ed.f) ? 'Anotación guardada' : 'Anotación eliminada'); } cgDiaRepinta(); calRefresca('gen'); }
  else if (a == 'cgnlno') { const ed = CG.nl; if (!ed) return true; if (cgNlSucia(ed) && !confirm('¿Descartar los cambios de la anotación?')) return true; CG.nl = null; cgDiaRepinta(); }
  else if (a == 'cgnldel') {
    const ed = CG.nl, c = ed && cgPaciente(ed.cid); if (!ed) return true;
    if (!ed.arm) { ed.arm = true; cgDiaRepinta(); return true; }
    if (c && entNotaQuita(c, ed.f)) { save(); flash('Anotación eliminada'); } CG.nl = null; cgDiaRepinta(); calRefresca('gen');
  }
  else return false;
  return true;
}
// Escritura en los cuadros de la pantalla (no repinta: así no se pierde el cursor). `tipo`: 'input' o 'change'
function cgInput(t, tipo) {
  if (t.id == 'cgnt') { if (CG.nota) CG.nota.text = t.value; return true; }
  if (t.id == 'cgnl') { if (CG.nl) CG.nl.text = t.value; return true; }
  if (t.id == 'cgpq') { CG.pq = t.value; const l = $('#cgpl'); if (l) l.innerHTML = cgListaPac(CG.pq, 'cgfpac', cgFiltros().p); return true; }
  if (t.id == 'cgkq') { if (CG.pick) { CG.pick.q = t.value; const l = $('#cgkl'); if (l) l.innerHTML = cgListaPac(CG.pick.q, 'cgnueva', null); } return true; }
  if (t.id == 'cggr') { if (tipo == 'change') { CG.fg = t.value; if (CG.fg) CG.fp = ''; CG.fo = false; CG.pq = ''; cgFiltroCambia(); } return true; }
  return false;
}
