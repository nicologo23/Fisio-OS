// Entrenamiento del paciente (PR 5A, 21/12/2026): sesiones FECHADAS de un paciente y anotaciones del calendario, datos puros (sin HTML). Diseño y decisiones: docs/ejercicio-diseno.md §16 y §17.
// Una «sesión» es una prescripción con fecha. Hoy hay dos orígenes, que NO se migran ni se copian a otra estructura:
//   · rutina asignada (client.plans[i]): una sesión, con su fecha propia (`date` = fecha de entrenamiento; las nuevas llevan además `cre`, fecha de creación, y `o`, orden en el día);
//   · plan semanal (client.weeks[i]): cada día con contenido es una sesión, fechada con wkInicio + wkDia (la fecha deducida se distingue con `ded`). Su orden manual, si lo hay, es `days[i].o`.
// entSesiones es la ÚNICA lectura cronológica: Entrenamiento, Resumen, Progreso, Informes y PDF parten de ella, para que todos interpreten lo mismo y no haya duplicados.
// Ids estables: «p:<id de la rutina>» y «w:<id del plan>:<día 0-6>». Todos los nombres de este archivo empiezan por «ent» (comprobar con grep antes de añadir otro).
const ENT_ISO = /^\d{4}-\d{2}-\d{2}$/;
const entFechaOk = f => ENT_ISO.test(f || '') && !isNaN(pd(f));
const entSuma = (iso, n) => new Date(pd(iso) + n * 864e5).toISOString().slice(0, 10);
const entLunes = iso => (entFechaOk(iso) ? lunesDe(iso) : lunesDe(today()));
// Día de la semana (0 = lunes) de una fecha ISO
const entDow = iso => (new Date(pd(iso)).getUTCDay() + 6) % 7;
const entFutura = (f, hoy) => entFechaOk(f) && f > (hoy || today());

// Lectura de todas las sesiones fechadas del paciente. o = { desde, hasta } (inclusivos, ISO; opcionales). Las de fecha no válida solo salen sin límites.
// → [{ id, k:'p'|'w', fecha, ded, nombre, cont (la rutina o el día: tiene items/blocks), obj (rutina o plan), di (día del plan semanal), clave (clave de sesión de Progreso), origen (texto de procedencia), orden }]
function entSesiones(c, o) {
  o = o || {}; const L = [];
  (c.weeks || []).forEach(w => {
    if (!w || !w.id) return; const ini = wkInicio(w);
    (w.days || []).forEach((d, i) => {
      if (!d || !(d.name || (d.items && d.items.length))) return;
      L.push({ id: 'w:' + w.id + ':' + i, k: 'w', fecha: wkDia(w, i), ded: ini.ded, nombre: d.name || 'Sesión', cont: d, obj: w, di: i, clave: 'w' + w.id + '|' + i, origen: 'Plan «' + w.name + '» · ' + (d.day || D[i]) + (d.name ? ' (' + d.name + ')' : '') });
    });
  });
  (c.plans || []).slice().reverse().forEach(p => {   // creación: el último de la lista es el primero que se asignó
    if (!p || !p.id) return;
    L.push({ id: 'p:' + p.id, k: 'p', fecha: p.date || '', ded: false, nombre: p.name || 'Rutina', cont: p, obj: p, di: 0, clave: 'p' + p.id, origen: 'Rutina «' + p.name + '»' });
  });
  const lim = !!(o.desde || o.hasta), G = {};
  L.forEach((s, n) => { s.def = n; if (lim && !(entFechaOk(s.fecha) && (!o.desde || s.fecha >= o.desde) && (!o.hasta || s.fecha <= o.hasta))) return; (G[s.fecha] = G[s.fecha] || []).push(s); });
  // dentro de un día: orden manual (`o`) si lo hay; si no, el de siempre (planes semanales primero, después las rutinas por orden de creación)
  const R = [];
  Object.keys(G).sort().forEach(f => {
    const g = G[f].sort((a, b) => a.def - b.def); g.forEach((s, n) => { s.orden = Number.isFinite(s.cont.o) ? s.cont.o : n; s.pos = n; });
    g.sort((a, b) => (a.orden - b.orden) || (a.pos - b.pos)).forEach(s => R.push(s));
  });
  return R;
}
// Sesiones de un día (ya ordenadas)
const entDia = (c, fecha) => (entFechaOk(fecha) ? entSesiones(c, { desde: fecha, hasta: fecha }) : []);
// Los 7 días (lunes a domingo) de la semana que empieza en `lunes`
function entSemana(c, lunes) {
  const L = entLunes(lunes), S = entSesiones(c, { desde: L, hasta: entSuma(L, 6) });
  return Array.from({ length: 7 }, (_, i) => { const f = entSuma(L, i); return { fecha: f, dow: i, ses: S.filter(s => s.fecha == f) }; });
}
// «21–27 dic», «28 dic – 3 ene»; el año va aparte (y si la semana cruza de año, en los dos extremos)
function entEtiqueta(lunes) {
  const a = entLunes(lunes), b = entSuma(a, 6), pa = a.split('-'), pb = b.split('-'), ma = MS[+pa[1] - 1], mb = MS[+pb[1] - 1];
  const txt = pa[1] == pb[1] ? (+pa[2]) + '–' + (+pb[2]) + ' ' + ma : (+pa[2]) + ' ' + ma + ' – ' + (+pb[2]) + ' ' + mb;
  return { txt, anio: pa[0] == pb[0] ? pa[0] : pa[0] + ' – ' + pb[0] };
}
// Lo que se enseña de cada sesión: «6 ejercicios · 3 bloques · 18 series» (el mismo resumen de la rutina, PR 3)
const entResumen = s => rsmLinea(rsmCalcula(s.cont));

// Crear una sesión nueva para el paciente a partir de un contenedor (copia PROFUNDA: ninguna referencia a la rutina original). Devuelve la rutina asignada creada o null si no hay ejercicios.
function entCrea(c, fecha, nombre, origen) {
  if (!entFechaOk(fecha) || !origen || !(origen.items || []).length) return null;
  const n = entDia(c, fecha).length, p = Object.assign({ id: uid('p'), date: fecha, cre: today(), name: String(nombre || '').trim() || 'Sesión', note: '', o: n }, blCopia(origen));
  blNormaliza(p); (c.plans || (c.plans = [])).unshift(p); return p;
}
// Quitar una sesión sin tocar las demás: una rutina asignada se elimina; un día de plan semanal pasa a descanso (el plan y sus otros días no cambian)
function entQuita(c, id) {
  const s = entSesiones(c).find(x => x.id == id); if (!s) return false;
  if (s.k == 'p') { c.plans = c.plans.filter(p => p.id != s.obj.id); return true; }
  const d = s.cont, o = d.o; Object.keys(d).forEach(k => { if (k != 'day') delete d[k]; }); d.name = ''; d.items = []; if (Number.isFinite(o)) d.o = o; return true;
}
// Subir (-1) o bajar (+1) una sesión dentro de su día: todas las del día quedan numeradas 0..n-1 (solo cambia `o`, nunca el contenido)
function entMueve(c, id, dir) {
  const s0 = entSesiones(c).find(x => x.id == id); if (!s0) return false;
  const g = entDia(c, s0.fecha), i = g.findIndex(x => x.id == id), j = i + dir; if (i < 0 || j < 0 || j >= g.length) return false;
  const t = g[i]; g[i] = g[j]; g[j] = t; g.forEach((s, n) => { s.cont.o = n; }); return true;
}

// ---- Anotaciones del calendario (rediseño de la 5A, 21/12/2026) ----
// Texto libre de UN paciente y UNA fecha, con o sin sesión ese día (partido, viaje, revisión…). c.notasdia = [{ id, date, text }]: clave opcional nueva (sin migración), con un registro «notadia» por anotación en la capa de datos
// y un id fijo por paciente y fecha: editar una no toca las de otras fechas, y dos dispositivos que escriban la del mismo día se juntan en un conflicto conservado (no se duplican).
// NO es una sesión: no cuenta para los puntos de entrenamiento, Progreso, Informes ni PDF, ni se añade a la evolución de ninguna lesión.
const ENT_NOTA_MAX = 600;
const entNotaId = (c, f) => 'nd-' + c.id + '-' + f;
const entNota = (c, f) => (c.notasdia || []).find(n => n && n.date == f) || null;
function entNotaQuita(c, f) { const L = c.notasdia || [], i = L.findIndex(n => n && n.date == f); if (i < 0) return false; L.splice(i, 1); return true; }
// Guardar (o cambiar) la anotación de una fecha; texto vacío = quitarla. Devuelve true si algo cambió.
function entNotaPon(c, f, texto) {
  if (!entFechaOk(f)) return false;
  const t = String(texto == null ? '' : texto).replace(/\r\n?/g, '\n').trim().slice(0, ENT_NOTA_MAX), n = entNota(c, f);
  if (!t) return n ? entNotaQuita(c, f) : false;
  if (n) { if (n.text == t) return false; n.text = t; return true; }
  (c.notasdia || (c.notasdia = [])).push({ id: entNotaId(c, f), date: f, text: t }); return true;
}
// Lo que dibuja el calendario de un rango: nº de sesiones por fecha (los puntos: máx. 3) y fechas con anotación
function entCuentas(c, desde, hasta) {
  const n = {}, nt = {};
  entSesiones(c, { desde, hasta }).forEach(s => { n[s.fecha] = (n[s.fecha] || 0) + 1; });
  (c.notasdia || []).forEach(x => { if (x && x.date >= desde && x.date <= hasta && String(x.text || '').trim()) nt[x.date] = true; });
  return { n, nt };
}
