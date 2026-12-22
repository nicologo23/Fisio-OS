// Operaciones sobre sesiones ya planificadas (PR 5C, 22/12/2026): duplicar, copiar y mover una sesión, guardarla como rutina, semanas completas (copiar, repetir, guardar como plantilla)
// y el vínculo opcional de una sesión con una lesión. DATOS PUROS (sin HTML). Diseño y decisiones: docs/ejercicio-diseno.md §21. Todos los nombres de este archivo empiezan por «sac» o «SAC» (comprobar con grep antes de añadir otro).
// Reglas comunes (todas probadas en tests/sesiones-acciones.js y tests/semanas.js):
//   · Toda sesión NUEVA es una rutina asignada (client.plans) con id propio y copia PROFUNDA del contenido (blCopia): ninguna referencia compartida con la original, con una rutina o con una plantilla. No queda ningún vínculo
//     entre original y copia: cambiar o borrar una después no toca la otra (sin recurrencias ni dependencias).
//   · Solo se copia y se mueve dentro del MISMO paciente. Para reutilizar entre pacientes están las plantillas (Rutinas › Plantillas semanales).
//   · Nada se sobrescribe: lo que ya hubiera en la fecha de destino se conserva y las sesiones nuevas van a continuación (orden = una más que la mayor del día).
//   · Las operaciones sobre varias sesiones COMPRUEBAN TODO antes (las funciones «…Plan» devuelven { ok, motivo, … } sin escribir nada) y solo entonces escriben, de una vez (un único unshift de las nuevas, que renumera el orden
//     de los registros del paciente una sola vez) y sin guardar: quien llama hace un único save(). Si algo no cuadra, no se crea nada.
//   · Una copia de la MISMA persona conserva nombre, nota general y vínculo con la lesión. Guardar como rutina o como plantilla quita todo lo propio del paciente (nota general, fechas, vínculo, anotaciones del calendario)
//     y conserva las indicaciones de ejercicios y bloques.
//   · Las anotaciones del calendario (notasdia) NO son sesiones y nunca se copian.
// Vínculo con una lesión (clave opcional `les` = id de la lesión, solo en rutinas asignadas): no cambia la forma de ningún dato existente (sin migración). Una lesión que ya no existe equivale a «sin vincular»: se resuelve al leer y no se reescribe nada.
const SAC_MAX_SEM = 12;   // semanas adicionales como máximo al repetir una semana

// Fecha ISO que existe de verdad (entFechaOk deja pasar «2026-13-45», que Date.UTC desborda): las fechas que llegan de fuera se comprueban aquí
const sacFechaOk = f => entFechaOk(f) && new Date(pd(f)).toISOString().slice(0, 10) == f;
const sacSes = (c, sid) => entSesiones(c).find(s => s.id == sid) || null;
const sacHayEj = cont => !!(cont && Array.isArray(cont.items) && cont.items.length);
// Orden al final de un día: una más que la mayor de las que ya hay (no depende de que estén numeradas sin huecos)
const sacOrdenFin = (c, f) => entDia(c, f).reduce((m, s) => Math.max(m, s.orden), -1) + 1;
// «Pierna A» → «Pierna A (copia)» → «Pierna A (copia 2)» …
const sacNombreCopia = (n, usados) => { const t = String(n == null ? '' : n).trim() || 'Sesión', m = /^(.*) \(copia(?: \d+)?\)$/.exec(t), base = m ? m[1] : t, U = new Set((usados || []).map(x => String(x == null ? '' : x).trim())); let k = 1, r; do { r = base + (k == 1 ? ' (copia)' : ' (copia ' + k + ')'); k++; } while (U.has(r)); return r; };   // «X» → «X (copia)» → «X (copia 2)»…: el primer nombre libre ESE día (nunca «(copia) (copia)»; duplicar dos veces la misma no deja dos con el mismo nombre)
// Mapa fecha → sesiones de ese día, leído UNA vez (las operaciones de semanas comprueban muchas fechas)
function sacMapa(c, desde, hasta) { const M = {}; entSesiones(c, { desde, hasta }).forEach(s => (M[s.fecha] = M[s.fecha] || []).push(s)); return M; }
// Lo que ya hay en un día: nº de sesiones y si alguna es IDÉNTICA a `s` (mismo nombre y mismos ejercicios y bloques: aviso de duplicado accidental)
function sacCoincide(c, f, s, M) {
  const ya = M ? M[f] || [] : entDia(c, f), nom = String(s.nombre || ''), fi = blFirma(s.cont);
  return { ya: ya.length, igual: ya.some(x => String(x.nombre || '') == nom && blFirma(x.cont) == fi) };
}

// Sesión nueva a partir de otra (sin guardarla en el paciente). `s` = elemento de entSesiones. o = { nombre, orden }
function sacNueva(s, fecha, o) {
  o = o || {};
  const p = Object.assign({ id: uid('p'), date: fecha, cre: today(), name: o.nombre != null ? o.nombre : String(s.nombre || '').trim() || 'Sesión', note: s.k == 'p' ? String(s.obj.note || '') : '', o: o.orden | 0 }, blCopia(s.cont));
  if (s.k == 'p' && s.obj.les) p.les = s.obj.les;   // el mismo paciente: el vínculo con su lesión se conserva
  blNormaliza(p); return p;
}
// Crea de golpe una lista de sesiones ya validada: [{ fecha, s }] → sesiones nuevas (en el orden de la lista). El orden de cada día continúa tras lo que ya había
function sacCreaVarias(c, L) {
  const fin = {}, N = L.map(x => { if (fin[x.fecha] == null) fin[x.fecha] = sacOrdenFin(c, x.fecha); return sacNueva(x.s, x.fecha, { orden: fin[x.fecha]++ }); });
  (c.plans || (c.plans = [])).unshift(...N.slice().reverse());   // creación: el último de la lista es el primero que se creó (como entCrea, que usa unshift de uno en uno)
  return N;
}

// ---- Una sesión: duplicar, copiar a otra fecha, mover, guardar como rutina ----
// Duplicar: copia independiente el MISMO día, a continuación de las que hay, con «(copia)» en el nombre. No avisa de duplicado: se ha pedido a propósito.
function sacDuplica(c, sid) {
  const s = sacSes(c, sid); if (!s || !entFechaOk(s.fecha) || !sacHayEj(s.cont)) return null;
  const p = sacNueva(s, s.fecha, { nombre: sacNombreCopia(s.nombre, entDia(c, s.fecha).map(x => x.nombre)), orden: sacOrdenFin(c, s.fecha) });
  (c.plans || (c.plans = [])).unshift(p); return p;
}
// Comprobación previa de copiar o mover a `fecha` → { ok, motivo, s, ya (sesiones que ya hay ese día), igual (ya hay una idéntica) }
function sacFechaPlan(c, sid, fecha, mover) {
  const s = sacSes(c, sid); if (!s) return { ok: false, motivo: 'La sesión ya no existe' };
  if (!sacFechaOk(fecha)) return { ok: false, motivo: 'Elige una fecha', s };
  if (fecha == s.fecha) return { ok: false, motivo: mover ? 'Elige otra fecha' : 'Elige otra fecha (para el mismo día está Duplicar)', s };
  if (!sacHayEj(s.cont) && (!mover || s.k != 'p')) return { ok: false, motivo: 'La sesión no tiene ejercicios', s };
  return Object.assign({ ok: true, motivo: '', s }, sacCoincide(c, fecha, s));
}
const sacCopiaPlan = (c, sid, fecha) => sacFechaPlan(c, sid, fecha, false);
const sacMuevePlan = (c, sid, fecha) => sacFechaPlan(c, sid, fecha, true);
// Copiar: sesión independiente en otra fecha (la original no se toca)
function sacCopia(c, sid, fecha) {
  const P = sacCopiaPlan(c, sid, fecha); if (!P.ok) return null;
  const p = sacNueva(P.s, fecha, { orden: sacOrdenFin(c, fecha) }); (c.plans || (c.plans = [])).unshift(p); return p;
}
// Mover: la misma sesión pasa a otra fecha con todo su contenido (mismo registro: no hay duplicado en ningún momento). Si es un día de un plan semanal ANTIGUO (su fecha sale del plan y no se puede cambiar por separado),
// pasa a ser una sesión suelta en la fecha nueva y el día antiguo queda como descanso (igual que al eliminarlo). Devuelve la sesión (rutina asignada) que queda en la fecha nueva.
function sacMueve(c, sid, fecha) {
  const P = sacMuevePlan(c, sid, fecha); if (!P.ok) return null; const s = P.s, orden = sacOrdenFin(c, fecha);
  if (s.k == 'p') { s.obj.date = fecha; s.obj.o = orden; return s.obj; }
  const p = sacNueva(s, fecha, { orden }); (c.plans || (c.plans = [])).unshift(p); entQuita(c, sid); return p;
}
// Guardar como rutina (Mis rutinas): copia del contenido con el nombre de la sesión, sin nada del paciente (ni nota general, ni fecha, ni vínculo); se conservan las indicaciones de ejercicios y bloques
function sacRutina(c, sid) {
  const s = sacSes(c, sid); if (!s || !sacHayEj(s.cont)) return null;
  const r = Object.assign({ id: uid('r'), name: String(s.nombre || '').trim() || 'Rutina' }, blCopia(s.cont)); blNormaliza(r);
  (st.routines || (st.routines = [])).push(r); return r;
}

// ---- Semanas naturales (lunes a domingo) ----
// Las sesiones con ejercicios de la semana que contiene `fecha`, en orden: [{ dow (0 = lunes), s }]
const sacSemanaSes = (c, fecha) => entSemana(c, entLunes(fecha)).flatMap(d => d.ses.filter(s => sacHayEj(s.cont)).map(s => ({ dow: d.dow, s })));
// Una semana de sesiones llevada a la semana que empieza el lunes `ld` → [{ fecha, dow, s, ya, igual }]
function sacSemanaItems(c, base, ld, M) { return base.map(x => { const f = entSuma(ld, x.dow), co = sacCoincide(c, f, x.s, M); return { fecha: f, dow: x.dow, s: x.s, ya: co.ya, igual: co.igual }; }); }
// Resumen de coincidencias para enseñarlas antes de confirmar: días de destino que ya tienen sesiones, sesiones que ya hay en ellos y avisos de «idéntica»
function sacResumenItems(L) {
  const ya = {}; L.forEach(x => { if (x.ya) ya[x.fecha] = x.ya; });
  return { dias: Object.keys(ya).length, ya: Object.values(ya).reduce((a, b) => a + b, 0), iguales: L.filter(x => x.igual).length };
}
// Copiar la semana de `fecha` a la semana que contiene `destino` → { ok, motivo, lo (lunes de origen), ld (lunes de destino), items, vacias (sesiones sin ejercicios, no se copian), dias, ya, iguales }
function sacSemanaCopiaPlan(c, fecha, destino) {
  const R = { ok: false, motivo: '', lo: '', ld: '', items: [], vacias: 0, dias: 0, ya: 0, iguales: 0 };
  if (!sacFechaOk(fecha)) { R.motivo = 'Fecha no válida'; return R; }
  R.lo = entLunes(fecha);
  if (!sacFechaOk(destino)) { R.motivo = 'Elige la semana de destino'; return R; }
  R.ld = entLunes(destino);
  if (R.ld == R.lo) { R.motivo = 'Elige otra semana: no se puede copiar una semana sobre sí misma'; return R; }
  const S = entSemana(c, R.lo), base = []; S.forEach(d => d.ses.forEach(s => { if (sacHayEj(s.cont)) base.push({ dow: d.dow, s }); else R.vacias++; }));
  if (!base.length) { R.motivo = 'Esa semana no tiene sesiones'; return R; }
  R.items = sacSemanaItems(c, base, R.ld, sacMapa(c, R.ld, entSuma(R.ld, 6)));
  Object.assign(R, sacResumenItems(R.items)); R.ok = true; return R;
}
function sacSemanaCopia(c, fecha, destino) { const P = sacSemanaCopiaPlan(c, fecha, destino); return P.ok ? sacCreaVarias(c, P.items) : null; }
// Repetir la semana de `fecha` en las `n` semanas siguientes (n = semanas ADICIONALES, sin contar la original). Todas las copias salen de las sesiones de la semana original, no unas de otras.
// → { ok, motivo, lo, n, inicio (lunes de la primera copia), fin (domingo de la última), items, vacias, total, dias, ya, iguales }
function sacRepitePlan(c, fecha, n) {
  const R = { ok: false, motivo: '', lo: '', n: 0, inicio: '', fin: '', items: [], vacias: 0, total: 0, dias: 0, ya: 0, iguales: 0 };
  if (!sacFechaOk(fecha)) { R.motivo = 'Fecha no válida'; return R; }
  R.lo = entLunes(fecha); n = Math.floor(+n); R.n = n >= 1 ? n : 0;
  if (!(n >= 1 && n <= SAC_MAX_SEM)) { R.motivo = 'Elige de 1 a ' + SAC_MAX_SEM + ' semanas'; return R; }
  const S = entSemana(c, R.lo), base = []; S.forEach(d => d.ses.forEach(s => { if (sacHayEj(s.cont)) base.push({ dow: d.dow, s }); else R.vacias++; }));
  if (!base.length) { R.motivo = 'Esa semana no tiene sesiones'; return R; }
  R.inicio = entSuma(R.lo, 7); R.fin = entSuma(R.lo, 7 * n + 6);
  const M = sacMapa(c, R.inicio, R.fin);
  for (let k = 1; k <= n; k++) R.items.push(...sacSemanaItems(c, base, entSuma(R.lo, 7 * k), M));
  R.total = R.items.length; Object.assign(R, sacResumenItems(R.items)); R.ok = true; return R;
}
function sacRepite(c, fecha, n) { const P = sacRepitePlan(c, fecha, n); return P.ok ? sacCreaVarias(c, P.items) : null; }
// Guardar la semana como plantilla semanal (Rutinas › Plantillas semanales): cada sesión con ejercicios queda en su día, en su orden, como copia propia; sin nada del paciente (nombre, fechas, vínculos, notas, anotaciones)
function sacPlantillaPlan(c, fecha, nombre) {
  const R = { ok: false, motivo: '', lo: '', n: 0, nombre: plsNombre(nombre) };
  if (!sacFechaOk(fecha)) { R.motivo = 'Fecha no válida'; return R; }
  R.lo = entLunes(fecha); R.n = sacSemanaSes(c, R.lo).length;
  if (!R.nombre) { R.motivo = 'Pon un nombre a la plantilla'; return R; }
  if (!R.n) { R.motivo = 'Esa semana no tiene sesiones'; return R; }
  R.ok = true; return R;
}
function sacPlantilla(c, fecha, nombre) {
  const P = sacPlantillaPlan(c, fecha, nombre); if (!P.ok) return null;
  const p = plsCrea(P.nombre);
  sacSemanaSes(c, P.lo).forEach(x => plsAnade(p, x.dow, Object.assign({ name: x.s.nombre }, blCopia(x.s.cont))));
  return p;
}

// ---- Vínculo de una sesión con una lesión ----
const sacLesId = s => (s && s.k == 'p' && s.obj && s.obj.les) || '';
// La lesión a la que está vinculada una sesión (elemento de entSesiones), o null si no lo está o la lesión ya no existe
const sacLes = (c, s) => { const id = sacLesId(s); return id ? (c.cases || []).find(f => f && f.id == id) || null : null; };
// Vincular (o, con '' / una lesión que no existe, desvincular) una rutina asignada del paciente. Devuelve true si cambió algo
function sacVinPon(c, p, lesId) {
  if (!p) return false;
  if (lesId && (c.cases || []).some(f => f && f.id == lesId)) { if (p.les == lesId) return false; p.les = lesId; return true; }
  if (!('les' in p)) return false; delete p.les; return true;
}
// Al borrar una lesión: sus sesiones se conservan tal cual y solo pierden el vínculo (igual que los tests, tsDesvincula). Devuelve cuántas. Si una llega ya sin su lesión (otro dispositivo), se lee como «sin vincular» sin reescribir nada
function sacDesvincula(c, lesId) { let n = 0; if (lesId) ((c && c.plans) || []).forEach(p => { if (p && p.les == lesId) { delete p.les; n++; } }); return n; }
// Las sesiones vinculadas a una lesión (cronológicas)
const sacVinculadas = (c, lesId) => (lesId ? entSesiones(c).filter(s => sacLesId(s) == lesId) : []);
// Opciones del selector «Vincular a lesión»: primero las abiertas (Baja / En seguimiento) y después las que ya tienen el alta (también se pueden vincular); cada grupo, de la más reciente a la más antigua por fecha de inicio
function sacLesOpciones(c) {
  const L = ((c && c.cases) || []).filter(f => f && f.id), ord = (a, b) => String(b.opened || '').localeCompare(String(a.opened || '')) || (a.id < b.id ? -1 : 1);
  return { abiertas: L.filter(lesAbierta).sort(ord), pasadas: L.filter(f => !lesAbierta(f)).sort(ord) };
}
