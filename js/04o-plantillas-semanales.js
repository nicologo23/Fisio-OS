// Plantillas semanales (PR 5B, 21/12/2026): datos puros (sin HTML). Sustituyen a la antigua «semana de trabajo» de la pestaña Semana. Diseño y decisiones: docs/ejercicio-diseno.md §20.
// Una plantilla = un nombre + siete días (lunes a domingo); cada día lleva VARIAS sesiones. Cada sesión es una COPIA PROPIA de la prescripción (copia profunda, como los bloques guardados): nunca una referencia a «Mis rutinas»,
// así que cambiar o borrar una rutina después no cambia ni rompe la plantilla. Asignarla a un paciente crea sesiones sueltas con fecha (client.plans, las mismas de «Añadir sesión»), también copias independientes:
// modificar o borrar la plantilla después no toca lo ya asignado, y la plantilla se puede reutilizar siempre.
//   st.plsem = [{ id, name, note?, cre, days: [{ ses: [{ id, name, note?, items, blocks? }] } × 7] }]   (clave opcional nueva: sin migración; un registro «plantillasem» por plantilla en la capa de datos)
// La semana de trabajo antigua (st.week = {0..6: id de rutina}) NO se borra ni se modifica nunca: semanaMigra la RECUPERA como plantilla una sola vez (id fijo + marcador st.semMig) y desde entonces nada la escribe.
// Todos los nombres de este archivo empiezan por «pls» o «PLS» (y semanaMigra); comprobar con grep antes de añadir otro.
const PLS_LEGADO = 'wt-legado';   // id FIJO de la plantilla recuperada: dos dispositivos que la recuperen a la vez crean el MISMO registro (con el mismo contenido: no hay conflicto ni duplicado)
const PLS_NOMBRE_MAX = 80;

const plsPorId = id => (st.plsem || []).find(p => p && p.id == id) || null;
const plsNombre = t => String(t == null ? '' : t).replace(/\s+/g, ' ').trim().slice(0, PLS_NOMBRE_MAX);
// Por nombre (y, a igualdad, por id: el orden no depende del dispositivo)
const plsLista = () => (st.plsem || []).filter(p => p && p.id).slice().sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'es') || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
// Las sesiones de un día de la plantilla (SOLO lectura: no crea nada, se puede llamar al pintar)
const plsSes = (p, i) => { const d = p && Array.isArray(p.days) ? p.days[i] : null; return d && Array.isArray(d.ses) ? d.ses.filter(s => s && s.id) : []; };
const plsTotal = p => D.reduce((n, _, i) => n + plsSes(p, i).length, 0);
const plsDiasCon = p => D.map((n, i) => (plsSes(p, i).length ? n.slice(0, 3) : '')).filter(Boolean);
const plsResumen = p => { const n = plsTotal(p); return n ? n + (n == 1 ? ' sesión' : ' sesiones') + ' · ' + plsDiasCon(p).join(' · ') : 'Sin sesiones'; };
const plsBusca = (p, sid) => { for (let i = 0; i < 7; i++) { const s = plsSes(p, i).find(x => x.id == sid); if (s) return { s, dia: i }; } return null; };
// Deja la plantilla con la forma completa (7 días, cada uno con su lista de sesiones). Solo se llama antes de CAMBIARLA, nunca al pintar
function plsAsegura(p) {
  if (!Array.isArray(p.days)) p.days = [];
  for (let i = 0; i < 7; i++) { if (!p.days[i] || typeof p.days[i] != 'object') p.days[i] = { ses: [] }; if (!Array.isArray(p.days[i].ses)) p.days[i].ses = []; }
  p.days.length = 7; return p;
}

// ---- Crear, renombrar, duplicar, borrar ----
function plsCrea(nombre) {
  const p = plsAsegura({ id: uid('wt'), name: plsNombre(nombre) || 'Plantilla semanal', note: '', cre: today() });
  (st.plsem || (st.plsem = [])).push(p); return p;
}
function plsRenombra(p, t) { const n = plsNombre(t); if (!n || n == p.name) return false; p.name = n; return true; }
// Copia independiente: id nuevo para la plantilla y para cada sesión (los ids de los bloques solo valen dentro de su sesión, así que se quedan)
function plsDuplica(p) {
  const c = plsAsegura(JSON.parse(JSON.stringify(p)));
  c.id = uid('wt'); c.name = plsNombre((p.name || 'Plantilla') + ' (copia)'); c.cre = today();
  c.days.forEach(d => d.ses.forEach(s => { s.id = uid('ts'); }));
  (st.plsem || (st.plsem = [])).push(c); return c;
}
function plsBorra(id) { const n = (st.plsem || []).length; st.plsem = (st.plsem || []).filter(p => p && p.id != id); return st.plsem.length < n; }

// ---- Sesiones de una plantilla ----
// Añade al día `dia` (0 = lunes) una COPIA de la rutina (o una sesión vacía si no se da ninguna)
function plsAnade(p, dia, rutina) {
  if (!(dia >= 0 && dia < 7)) return null; plsAsegura(p);
  const s = Object.assign({ id: uid('ts'), name: (rutina && rutina.name) || 'Sesión', note: '' }, blCopia(rutina || { items: [] }));
  blNormaliza(s); p.days[dia].ses.push(s); return s;
}
function plsQuita(p, sid) { const b = plsBusca(p, sid); if (!b) return false; p.days[b.dia].ses = p.days[b.dia].ses.filter(x => x.id != sid); return true; }
// Subir (-1) o bajar (+1) dentro de su día
function plsMueve(p, sid, dir) {
  const b = plsBusca(p, sid); if (!b) return false;
  const L = p.days[b.dia].ses, i = L.findIndex(x => x.id == sid), j = i + dir; if (i < 0 || j < 0 || j >= L.length) return false;
  const t = L[i]; L[i] = L[j]; L[j] = t; return true;
}
// Pasar una sesión a otro día (queda la última de ese día)
function plsMueveDia(p, sid, a) {
  const b = plsBusca(p, sid); if (!b || !(a >= 0 && a < 7) || a == b.dia) return false;
  p.days[b.dia].ses = p.days[b.dia].ses.filter(x => x.id != sid); plsAsegura(p).days[a].ses.push(b.s); return true;
}

// ---- Asignar a un paciente ----
// Por defecto, el próximo lunes (hoy, si hoy es lunes): así no se programan sesiones en días que ya pasaron
const plsInicioDefecto = () => { const h = today(), d = entDow(h); return d == 0 ? h : entSuma(h, 7 - d); };
// Lo que se crearía al asignar `p` a `c` si el día «lunes» de la plantilla cae en `inicio` (cada día i cae en inicio + i):
// [{ fecha, dia, s, ya: sesiones que el paciente YA tiene ese día, igual: ya tiene una idéntica (mismo nombre y mismos ejercicios) }]. Las sesiones sin ejercicios no se asignan (devuelve también cuántas son: .vacias)
function plsPlan(p, c, inicio) {
  const L = []; L.vacias = 0; if (!entFechaOk(inicio)) return L;
  for (let i = 0; i < 7; i++) {
    const f = entSuma(inicio, i), ya = entDia(c, f);
    plsSes(p, i).forEach(s => { if (!(s.items || []).length) { L.vacias++; return; } L.push({ fecha: f, dia: i, s, ya: ya.length, igual: ya.some(x => (x.nombre || '') == (s.name || 'Sesión') && blFirma(x.cont) == blFirma(s)) }); });
  }
  return L;
}
// Huella de lo que ENSEÑA la vista previa (fecha, nombre y avisos de cada sesión, y cuántas van vacías), para comprobar al confirmar que lo que se va a asignar es lo que se enseñó (PR #76). Pura: no toca nada
function plsFirma(L) {
  const t = L.map(x => [x.fecha, x.s.name, x.ya, x.igual ? 1 : 0].join('|')).join(';') + '#' + (L.vacias || 0);
  let h = 5381; for (let i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0;
  return h.toString(36);
}
// Crea las sesiones (copias independientes, con fecha, a continuación de las que el paciente ya tuviera ese día: nunca sobrescribe nada). Devuelve cuántas creó.
function plsAsigna(p, c, inicio, les) {   // les (PR 5C, opcional): id de una lesión del paciente a la que vincular las sesiones creadas (la plantilla nunca la guarda)
  let n = 0;
  plsPlan(p, c, inicio).forEach(x => { const q = entCrea(c, x.fecha, x.s.name, x.s); if (q) { if (x.s.note) q.note = x.s.note; if (les) sacVinPon(c, q, les); n++; } });
  return n;
}

// ---- Desde un plan semanal ya asignado a un paciente («Copiar a mi semana» pasa a ser «Guardar como plantilla semanal») ----
function plsDesdePlan(w) {
  const p = plsCrea(w && w.name ? w.name : 'Semana');
  ((w && w.days) || []).forEach((d, i) => {
    if (i > 6 || !d || !(d.name || (d.items && d.items.length))) return;
    const s = Object.assign({ id: uid('ts'), name: d.name || 'Sesión', note: '' }, blCopia(d)); blNormaliza(s); p.days[i].ses.push(s);
  });
  return p;
}

// ---- La semana de trabajo antigua (st.week) → plantilla «Mi semana (recuperada)» ----
// IDEMPOTENTE y sin pérdidas: st.week no se toca nunca (sigue en el registro «ajuste/semana», en las copias de seguridad y en los dispositivos con la versión anterior). La plantilla se crea UNA vez:
//  · con id fijo (PLS_LEGADO) y contenido determinista (sin fechas ni ids al azar), así que dos dispositivos que la creen a la vez producen registros IDÉNTICOS (la capa de datos no los ve como conflicto);
//  · con el marcador st.semMig = 1, que impide volver a crearla si el usuario la borra (viaja con la sincronización y con las copias de seguridad).
// Se llama al arrancar, tras cada mezcla con otro dispositivo y tras importar una copia. Sin semana con rutinas, no hace nada (y no deja marcador: si otro dispositivo antiguo la rellena más tarde, se recuperará entonces).
function semanaMigra() {
  if (st.semMig) return false;
  const w = st.week || {}, R = st.routines || [], dias = D.map((_, i) => R.find(r => r && r.id === w[i]) || null);
  if (!dias.some(Boolean)) return false;
  if (!(st.plsem || []).some(p => p && p.id == PLS_LEGADO)) {
    const p = { id: PLS_LEGADO, name: 'Mi semana (recuperada)', note: 'Recuperada de la antigua pestaña Semana.', cre: '', days: dias.map((r, i) => ({ ses: r ? [Object.assign({ id: 'ts-legado-' + i, name: r.name || 'Sesión', note: '' }, blCopia(r))] : [] })) };
    p.days.forEach(d => d.ses.forEach(blNormaliza));
    (st.plsem || (st.plsem = [])).push(p);
  }
  st.semMig = 1; return true;
}
