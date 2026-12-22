// Informes · INDIVIDUALES (bloque 4), parte 1: DATOS. Funciones PURAS: leen el paciente (c) y la configuración (cfg) y devuelven una REPRESENTACIÓN ESTRUCTURADA del informe
// (objetos simples, sin HTML). La pantalla (07h) la pinta y el futuro PDF la reutilizará tal cual: nunca se parte de capturas de HTML.
// No escriben nada (ni st, ni INF, ni IndexedDB) y no calculan fórmulas nuevas: lo clínico sale del motor 07d (duraciones, gravedad, resumen individual), de Progreso 05b
// (variables), de 05g (tests) y de 05h (objetivos). Todo texto que venga de datos se escapa en la parte de presentación.
//
// REGISTRO DE APARTADOS (INFI_SEC): cada apartado tiene un id ESTABLE (no cambia nunca) y su función `datos`. Añadir un apartado = una entrada aquí + una en INFI_VISTA (07h).
//   id · t (título) · d (descripción) · pend (opcional: el apartado no se puede hacer todavía y se explica qué falta; ahora ninguno lo usa) · datos(ctx) → objeto del apartado | null (sin datos)
// «Plan de actuación» NO está en el registro (decisión del usuario, 18/12/2026): no hay dónde leerlo y de momento no se quiere añadir. Si se decide, será una entrada nueva (id `plan`) más una decisión de datos con migración.
//
// CRITERIO TEMPORAL (se enseña siempre en pantalla): las LESIONES entran por su FECHA DE INICIO; las anotaciones, mediciones y tests por su FECHA DE REGISTRO;
// las rutinas y planes por su FECHA DE ASIGNACIÓN. «Sin limitación temporal» = todo.

const INFI_TIPOS_LES = [['todas', 'Todas'], ['una', 'Una'], ['varias', 'Varias'], ['ninguna', 'Ninguna']];
const INFI_CRITERIO = 'Las lesiones se incluyen por su fecha de inicio. Las anotaciones, mediciones y tests, por su fecha de registro. Las rutinas y planes, por la fecha real de cada sesión (sin las programadas para fechas futuras).';

// Configuración por defecto (se crea al elegir qué cambiar; nunca se guarda en datos: vive solo en memoria, una por paciente)
const infiCfgDef = () => ({
  les: { modo: 'todas', ids: [] },
  per: { sin: true, desde: '', hasta: '' },
  sec: { resumen: true },                       // apartados incluidos {id: true}
  ev: { vars: [] },                             // ids de variables (Progreso) elegidas para Evolución clínica
  an: { tipos: [], ids: [] },                   // tipos = filtro de la lista; ids = anotaciones elegidas una a una
  ts: { kinds: [], ids: [], idx: [] },          // kinds = filtro de la lista; ids = registros de test elegidos; idx = índices calculados por sesión elegidos (IE, IUB)
  ej: { plans: [], weeks: [] },                 // rutinas y planes semanales elegidos
  abre: {}                                      // apartados desplegados en la configuración (solo pantalla)
});

const infiPac = id => (st.clients || []).find(c => c.id === id) || null;
const infiLes = c => (c && c.cases) || [];       // lectura directa: cs_() crearía la lista dentro del paciente

// ---- Selección de lesiones y periodo ----
// → { per (infPeriodo), todas (todas las del paciente), incl (incluidas por periodo), sel (seleccionadas), sinFecha (excluidas por no tener fecha de inicio real), modo, ok }
function infiSeleccion(c, cfg) {
  const per = infPeriodo(cfg.per), todas = infiLes(c), incl = [], sinFecha = [];
  // Periodo inválido: NO se interpreta como «sin limitación». No se incluye nada (las elecciones del usuario quedan intactas en cfg) hasta que se corrija.
  if (!per.ok) return { per, todas, incl, sel: [], sinFecha, modo: cfg.les.modo, ok: false };
  todas.forEach(f => {
    const i = inmIncluye(f, per);
    if (i == 'si') incl.push(f); else if (i == 'sin-fecha') sinFecha.push(f);
  });
  const ids = new Set(cfg.les.ids || []), modo = cfg.les.modo;
  let sel;
  if (modo == 'ninguna') sel = [];
  else if (modo == 'una') sel = incl.filter(f => f.id === (cfg.les.ids || [])[0]);
  else if (modo == 'varias') sel = incl.filter(f => ids.has(f.id));
  else sel = incl.slice();
  sel.sort((a, b) => String(a.opened || '').localeCompare(String(b.opened || '')) || String(a.id).localeCompare(String(b.id)));
  return { per, todas, incl, sel, sinFecha, modo, ok: per.ok };
}

// ¿Una fecha de REGISTRO cae dentro del periodo? (límites inclusivos; extremos abiertos si faltan; sin periodo válido o sin limitación: todo)
const infiEnPeriodo = (d, per) => {
  if (!per || !per.ok) return false;   // periodo inválido: nada entra (igual que en Colectivos: no se calcula)
  if (per.sin || (!per.from && !per.to)) return true;
  if (!lesFechaReal(d || '')) return false;
  if (per.from && d < per.from) return false;
  if (per.to && d > per.to) return false;
  return true;
};

// ---- Fuentes elegibles (lo que la configuración enseña para elegir): solo lectura ----
// Anotaciones de las lesiones SELECCIONADAS dentro del periodo, de la más antigua a la más reciente
function infiAnotaciones(c, S) {
  const R = [];
  S.sel.forEach(f => (f.entries || []).forEach(e => {
    if (!e || !e.id || !infiEnPeriodo(e.date, S.per)) return;
    R.push({ id: e.id, date: e.date || '', n: e.n || 0, tipo: FTY.includes(e.type) ? e.type : 'Nota', texto: String(e.text || ''), eva: hasP(e) ? +e.pain : null, fijada: !!e.pin,
      meds: (e.meas || []).filter(m => m && m.v !== '' && m.v != null && !isNaN(+m.v)).map(m => ({ k: m.k, l: m.l, s: m.s || '', v: +m.v, u: m.u || '' })), les: f.id, lesN: f.name || 'Lesión' });
  }));
  return R.sort((a, b) => a.date.localeCompare(b.date) || a.n - b.n || String(a.id).localeCompare(String(b.id)));
}

// Variables clínicas de Progreso (dolor EVA y mediciones de las anotaciones) con SOLO los puntos de las lesiones seleccionadas y del periodo. Cada variable = una unidad: nunca se mezclan.
function infiVariables(c, S) {
  if (!S.sel.length) return [];
  const ids = new Set(S.sel.map(f => f.id));
  return prVars(c, '', '').filter(z => z.cli).map(z => Object.assign({}, z, { p: z.p.filter(q => ids.has(q.les) && infiEnPeriodo(q.d, S.per)) })).filter(z => z.p.length);
}

// Diagnóstico de un registro de test SIN calcular nada nuevo (solo mira los datos y reutiliza dmNum / sjRes tal como están): por qué un registro puede quedarse sin resultados.
//   null = no hay nada que decir · {t:'sin'} = no hay valores (campos vacíos, marcas sin poner, tipo «Otro»…) · {t:'error', motivo} = hay datos escritos pero no son válidos (se distingue de «sin resultados»).
// Un valor 0 es un valor válido (no es ausencia). Se usa solo para rotular el registro en el PDF cuando no tiene variables; no entra en ningún cálculo.
function infiTestDiag(kind, r) {
  try {
    if (kind == 'dinamo') {
      const raro = v => v !== '' && v != null && dmNum(v) == null;
      if (raro(r.izq) || raro(r.der)) return { t: 'error', motivo: 'valor de fuerza no válido' };
      return { t: 'sin' };
    }
    if (kind == 'salto') {
      if (r.fd != null && r.fa != null && r.fa <= r.fd) return { t: 'error', motivo: 'el aterrizaje no es posterior al despegue' };
      return { t: 'sin' };
    }
  } catch (e) { return { t: 'error', motivo: 'no se pudo leer el registro' }; }
  return { t: 'sin' };
}
// Registros de tests del paciente dentro del periodo (todos los tests del registro común TESTREG); el origen (general / vinculado) se dice en cada uno
function infiTests(c, S) {
  const R = [];
  Object.keys(TESTREG).forEach(kind => tsLista(c, kind).forEach(r => {
    if (!r || !r.id || !lesFechaReal(r.date || '') || !infiEnPeriodo(r.date, S.per)) return;
    const lk = tsLes(c, r), d = infiTestDiag(kind, r);   // lk = lesión vinculada válida de ESTE paciente (un vínculo colgante cuenta como evaluación general)
    R.push({ id: r.id, kind, test: TESTREG[kind].n, date: r.date, origen: tsOriTxt(c, r, ''), les: r.les || '', lid: lk ? lk.id : '', diag: d });
  }));
  return R.sort((a, b) => a.date.localeCompare(b.date) || a.kind.localeCompare(b.kind) || String(a.id).localeCompare(String(b.id)));
}

// Índices de Salto calculados POR SESIÓN (índice de elasticidad IE e índice de utilización de brazos IUB). No son intentos individuales: salen del mejor salto de cada modalidad de un día
// (sjSesiones) y por eso no cuelgan de ningún registro. Se calculan por GRUPO de procedencia —evaluación general, o cada lesión por separado— con las mismas funciones de Salto
// (TESTREG.salto.vars = sjVariables → sjSesiones → sjIE/sjIUB, sin tocar ninguna fórmula), igual que tsVariables: nunca se mezclan intentos de lesiones distintas ni con los generales.
// Reutilizable (Comparativas): → [{id, kind:'salto', clave:'ie'|'iub', indice, date, grupo ('' = general | id de lesión), origen, valor, unidad, fuente}] ordenado por fecha. `dentro(fecha)` filtra por fecha de registro.
const INFI_IDX = { 's:ie': 'ie', 's:iub': 'iub' };
function infiIndicesSesion(c, dentro) {
  const G = new Map();
  tsLista(c, 'salto').forEach(r => { if (!r) return; const lk = tsLes(c, r), g = lk ? lk.id : ''; (G.get(g) || G.set(g, []).get(g)).push(r); });
  const R = [];
  G.forEach((arr, g) => {
    const origen = tsOriTxt(c, g ? { les: g } : {}, '');
    TESTREG.salto.vars({ saltos: arr }, dentro || (() => true)).forEach(z => {
      const clave = INFI_IDX[z.id]; if (!clave) return;
      z.p.forEach(q => R.push({ id: `sjd:${q.d}|${g}|${clave}`, kind: 'salto', clave, indice: z.s, date: q.d, grupo: g, origen, valor: q.v, unidad: z.u || '', fuente: q.src || '' }));
    });
  });
  return R.sort((a, b) => a.date.localeCompare(b.date) || a.grupo.localeCompare(b.grupo) || (a.clave == 'ie' ? -1 : 1) - (b.clave == 'ie' ? -1 : 1));
}

// PR 5A: sesiones prescritas del periodo por su FECHA REAL (entSesiones: rutinas asignadas y cada día de los planes semanales). Un plan semanal entra con los días que caen en el periodo (un plan asignado el 28 de diciembre
// aparece en el informe de diciembre solo con los días 28-31 y en el de enero con los de enero). Las sesiones FUTURAS (posteriores a hoy) no entran en el análisis histórico; las de hoy sí.
function infiSesionesPeriodo(c, per, hoy) { return entSesiones(c).filter(s => !entFutura(s.fecha, hoy) && infiEnPeriodo(s.fecha, per)); }
function infiEjercicio(c, S, hoy) {
  const L = infiSesionesPeriodo(c, S.per, hoy || today()), pl = [], W = {};
  L.forEach(s => {
    if (s.k == 'p') { const f = sacLes(c, s); pl.push({ id: s.obj.id, kind: 'plan', date: s.fecha, name: s.obj.name || 'Rutina', n: (s.cont.items || []).length, les: f ? f.id : '', lnom: f ? (f.name || 'Lesión') : '' }); return; }   // PR 5C: la lesión a la que está vinculada la sesión (solo para elegirla en la configuración; el informe no cambia)
    const w = W[s.obj.id] || (W[s.obj.id] = { id: s.obj.id, kind: 'week', date: s.fecha, fin: s.fecha, name: s.obj.name || 'Plan semanal', n: 0, dias: 0 });
    w.n += (s.cont.items || []).length; w.dias++; if (s.fecha < w.date) w.date = s.fecha; if (s.fecha > w.fin) w.fin = s.fecha;
  });
  const o = (a, b) => a.date.localeCompare(b.date) || String(a.id).localeCompare(String(b.id));
  return { plans: pl.sort(o), weeks: Object.values(W).sort(o) };
}

// ---- Texto de una prescripción (solo lo escrito en la rutina; no se calcula ni se interpreta nada) ----
function infiDosis(it) {   // PR 4: el mismo formateador que el editor y el PDF (modalidad, carga con unidad, series personalizadas, RPE/RIR y tempo; nada de campos vacíos)
  const P = pscPartes(it, { largo: true });
  return [P.main].concat(P.series.length ? [P.series.join('; ')] : [], P.extra ? [P.extra] : []).filter(Boolean).join(' · ');
}
const infiItem = it => { const e = byId(it.e); return { ejercicio: e ? e.n : 'Ejercicio no disponible', dosis: infiDosis(it), nota: String(it.note || '') }; };
// Ejercicios de una rutina, plan o día. Con bloques (PR 1 de «Ejercicio»): cada ejercicio lleva su número (A1, A2…) y el primero de cada bloque, la cabecera del bloque (nombre, modo, rondas, valores generales, indicaciones); sin bloques es exactamente lo de siempre
const infiItems = c => {
  const its = (c && c.items) || [], con = blLista(c).length; if (!con) return its.map(infiItem);
  const nums = blNums(c), cab = {}; blSecciones(c).forEach(s => { if (s.bk && s.items.length) cab[s.items[0].i] = blTitulo(s) + (s.resumen ? ' · ' + s.resumen : '') + (s.nota ? ' · ' + s.nota : ''); });
  return its.map((it, i) => { const o = infiItem(it); o.num = nums[i]; if (cab[i]) o.cab = cab[i]; return o; });
};

// ---- Apartados ----
const infiFmtV = (z, v) => prVal(z, v);

function infiSecResumen(x) {
  if (!x.sel.length) return null;
  const L = x.sel.map(f => {
    const m = inmLesion(x.c, f, x.hoy, x.todas), z = (f.zones || []).map(id => ZL[id] || id);
    return {
      id: f.id, nombre: f.name || 'Lesión sin nombre', dx: f.dx || '', opened: f.opened || '', closed: m.closed || '', estado: m.estado, estadoN: m.estadoN, abierta: m.abierta,
      zonas: z, lado: m.lado, regiones: m.regiones, tipo: f.type || '', accion: f.act || '', contacto: f.contact || '', momento: f.moment || '',
      recaida: m.rel ? { de: m.prev ? { nombre: m.prev.nombre || 'Lesión sin nombre', opened: m.prev.opened } : null } : null,
      fiable: m.fiable, motivos: m.motivos, dur: m.dur,
      // gravedad DEFINITIVA solo con alta y fechas fiables (la misma regla que la Clínica y los Colectivos); abierta → null
      gravedad: m.gravedad, gravedadBaja: m.dur ? m.dur.baja : null
    };
  });
  return { lesiones: L };
}

function infiSecHistorial(x) {
  if (!x.sel.length) return null;
  const todas = x.todas, M = x.sel.map(f => inmLesion(x.c, f, x.hoy, todas)), P = inmPaciente(x.c, M);
  return {
    filas: M.map(m => ({ id: m.id, nombre: m.nombre || 'Lesión sin nombre', opened: m.opened, closed: m.closed, estado: m.estado, estadoN: m.estadoN, rel: m.rel, prev: m.prev, fiable: m.fiable, motivos: m.motivos, dur: m.dur, gravedad: m.gravedad })),
    resumen: { lesiones: P.lesiones, baja: P.baja, seguimiento: P.seguimiento, alta: P.alta, recaidas: P.recaidas, gravedad: P.gravedad, acumulado: P.acumulado, efectivo: P.efectivo,
      duracionFinalizadas: P.duracionFinalizadas, fiables: P.lesionesFiables, noFiables: P.lesionesNoFiables },
    notas: ['Días acumulados: suma de los días de cada lesión (cada una es un proceso independiente; si dos coinciden en el tiempo, esos días cuentan en las dos).',
      'Días efectivos: días naturales del paciente en baja o en seguimiento (cada día cuenta una sola vez, aunque tenga varias lesiones abiertas).',
      'La gravedad es la de las lesiones con alta y fechas fiables, según los días acumulados en Baja.']
  };
}

function infiSecEvolucion(x) {
  const V = x.vars.filter(z => x.cfg.ev.vars.includes(z.id));
  if (!V.length) return null;
  return {
    variables: V.map(z => {
      const p = z.p.slice().sort((a, b) => a.d.localeCompare(b.d) || (a.n || 0) - (b.n || 0));
      // inicial / última / cambio SOLO entre valores de la misma variable (misma unidad) y de la misma lesión; si hay varias lesiones, un grupo por lesión
      const G = new Map();
      p.forEach(q => (G.get(q.les) || G.set(q.les, []).get(q.les)).push(q));
      const grupos = [...G.entries()].map(([les, a]) => {
        const f = x.todas.find(y => y.id == les), i = a[0], u = a[a.length - 1];
        return { les, lesN: f ? (f.name || 'Lesión') : '', lesIni: f ? (f.opened || '') : '', n: a.length, inicial: { d: i.d, v: i.v }, ultimo: { d: u.d, v: u.v }, cambio: a.length > 1 ? Math.round((u.v - i.v) * 100) / 100 : null };
      });
      return { id: z.id, tipo: z.t, titulo: prTit(z), unidad: prUE(z), z, n: p.length, puntos: p.map(q => ({ d: q.d, v: q.v, les: q.les })), grupos };
    })
  };
}

function infiSecAnotaciones(x) {
  const ids = new Set(x.cfg.an.ids), A = x.anots.filter(a => ids.has(a.id));
  if (!A.length) return null;
  return { anotaciones: A.map(a => ({ id: a.id, date: a.date, tipo: a.tipo, les: a.lesN, eva: a.eva, texto: a.texto, meds: a.meds })) };   // fijadas: solo se marcan si el usuario las elige; no entran solas
}

function infiSecObjetivos(x) {
  const L = x.sel.map(f => ({ f, o: objLista(f) })).filter(y => y.o.length).map(y => {
    const hechos = y.o.filter(objHecho);
    return { id: y.f.id, nombre: y.f.name || 'Lesión sin nombre', total: y.o.length, cumplidos: hechos.length, objetivos: y.o.map(o => ({ id: o.id, texto: o.t, cumplido: objHecho(o), fecha: objHecho(o) ? objDia(o) : '' })) };
  });
  return L.length ? { lesiones: L } : null;
}

function infiSecTests(x) {
  const ids = new Set(x.cfg.ts.ids), R = x.tests.filter(t => ids.has(t.id)), ix = new Set(x.cfg.ts.idx || []), I = x.idx.filter(i => ix.has(i.id));
  if (!R.length && !I.length) return null;
  const V = x.tvars;
  return {
    registros: R.map(t => {
      const vs = [];
      V.forEach(z => z.p.forEach(q => { if (q.ent === t.id) vs.push({ variable: z.s, unidad: z.u || '', valor: q.v, protocolo: q.src || '', vid: z.id, pr: z.pr || '' }); }));
      // lid = id estable de la lesión vinculada ('' = evaluación general); lnom/lini = su nombre y fecha de inicio (para distinguir lesiones que se llaman igual);
      // estado = 'ok' (con resultados) · 'sin' (sin resultados calculables) · 'error' (datos escritos pero no válidos, con su motivo). Campos solo de lectura, añadidos para el PDF.
      const f = t.lid ? x.todas.find(y => y.id == t.lid) : null, d = vs.length ? null : (t.diag || { t: 'sin' });
      return { id: t.id, test: t.test, kind: t.kind, date: t.date, origen: t.origen, lid: t.lid || '', lnom: f ? (f.name || 'Lesión') : '', lini: f ? (f.opened || '') : '', estado: vs.length ? 'ok' : d.t, motivo: d && d.motivo || '', variables: vs };
    }),
    // índices calculados por sesión (no son intentos individuales): una fila por índice, día y procedencia
    indices: I.map(i => ({ id: i.id, tipo: 'indice-sesion', test: TESTREG[i.kind].n, indice: i.indice, date: i.date, valor: i.valor, unidad: i.unidad, origen: i.origen, lesion: i.grupo, lnom: ((x.todas.find(y => y.id == i.grupo) || {}).name) || (i.grupo ? 'Lesión' : ''), lini: ((x.todas.find(y => y.id == i.grupo) || {}).opened) || '', fuente: i.fuente }))
  };
}

function infiSecEjercicio(x) {
  const P = x.ej.plans.filter(p => x.cfg.ej.plans.includes(p.id)).map(p => (x.c.plans || []).find(q => q.id === p.id)).filter(Boolean),
    W = x.ej.weeks.filter(p => x.cfg.ej.weeks.includes(p.id)).map(p => (x.c.weeks || []).find(q => q.id === p.id)).filter(Boolean),
    SP = infiSesionesPeriodo(x.c, x.S.per, x.hoy);   // solo los días del plan que caen en el periodo
  if (!P.length && !W.length) return null;
  return {
    // PRESCRITO = lo que se asignó. Fisio-OS no registra el entrenamiento realizado: no se puede afirmar que se cumpliera.
    prescrito: true, realizado: null,
    rutinas: P.map(p => ({ id: p.id, nombre: p.name || 'Rutina', date: p.date || '', nota: String(p.note || ''), items: infiItems(p) })),
    planes: W.map(w => ({ id: w.id, nombre: w.name || 'Plan semanal', date: w.date || '', inicio: wkInicio(w).iso, inicioDeducido: wkInicio(w).ded, nota: String(w.note || ''),
      dias: SP.filter(s => s.k == 'w' && s.obj.id === w.id).map(s => ({ dia: (s.cont.day || D[s.di] || '') + ' ' + fmtC(s.fecha), fecha: s.fecha, nombre: s.cont.name || '', items: infiItems(s.cont) })).filter(d => d.items.length) }))
  };
}

const INFI_SEC = [
  { id: 'resumen', t: 'Resumen clínico', d: 'Datos de cada lesión: diagnóstico, zona, estado, duración y gravedad', datos: infiSecResumen },
  { id: 'historial', t: 'Historial de lesiones', d: 'Lesiones del paciente con su estado y duración, y un resumen estadístico individual', datos: infiSecHistorial },
  { id: 'evolucion', t: 'Evolución clínica', d: 'Dolor y mediciones clínicas: gráficas y valores inicial, último y cambio', datos: infiSecEvolucion },
  { id: 'anotaciones', t: 'Anotaciones clínicas', d: 'Las anotaciones que elijas, en orden cronológico', datos: infiSecAnotaciones },
  { id: 'objetivos', t: 'Objetivos terapéuticos', d: 'Objetivos de las lesiones elegidas y su estado', datos: infiSecObjetivos },
  { id: 'tests', t: 'Resultados de tests', d: 'Resultados guardados de los tests (Salto, Dinamometría…), sin comparar con otros pacientes', datos: infiSecTests },
  { id: 'ejercicio', t: 'Ejercicio terapéutico', d: 'Rutinas y planes asignados (lo prescrito, no lo realizado)', datos: infiSecEjercicio }
];

// ---- Recogida de todo lo que el usuario puede elegir (la pantalla de configuración y el informe parten de lo mismo) ----
function infiFuentes(c, cfg, hoy) {
  const S = infiSeleccion(c, cfg);
  return { c, cfg, S, hoy: hoy || today(), sel: S.sel, todas: infiLes(c), vars: infiVariables(c, S), anots: infiAnotaciones(c, S), tests: infiTests(c, S), idx: S.ok ? infiIndicesSesion(c, d => infiEnPeriodo(d, S.per)) : [], tvars: tsVariables(c, '', ''), ej: infiEjercicio(c, S, hoy || today()) };
}

// ---- Informe estructurado: ÚNICA fuente de lo que enseña la vista previa (y de lo que usará el PDF) ----
// → { ok (false = periodo inválido: sin apartados), paciente, periodo, criterios, lesiones, secciones:[{id, titulo, ...datos}], sinDatos:[{id,titulo}], pendientes:[{id,titulo,motivo}], avisos:[] }
function infiInforme(c, cfg, hoy) {
  const x = infiFuentes(c, cfg, hoy), S = x.S, R = {
    version: 1, ok: S.ok, generado: x.hoy, paciente: { id: c.id, nombre: c.name || '', deporte: c.sport || '' },
    periodo: { sin: S.per.ok && (S.per.sin || (!S.per.from && !S.per.to)), from: S.per.from, to: S.per.to, txt: infPeriodoTxt(cfg.per), ok: S.per.ok },
    criterios: [INFI_CRITERIO],
    lesiones: { modo: S.modo, total: S.todas.length, enPeriodo: S.incl.length, seleccionadas: S.sel.map(f => ({ id: f.id, nombre: f.name || 'Lesión sin nombre', opened: f.opened || '' })), sinFecha: S.sinFecha.map(f => ({ id: f.id, nombre: f.name || 'Lesión sin nombre' })) },
    secciones: [], sinDatos: [], pendientes: [], avisos: []
  };
  if (!S.ok) { R.avisos.push(S.per.aviso); return R; }   // periodo inválido: no se genera ningún apartado (ni «sin datos» ni «pendientes»)
  if (S.sinFecha.length) R.avisos.push(`${S.sinFecha.length} ${S.sinFecha.length == 1 ? 'lesión no se puede incluir' : 'lesiones no se pueden incluir'} por no tener una fecha de inicio real; con un periodo elegido no se puede decidir si entran.`);
  INFI_SEC.forEach(s => {
    if (!cfg.sec[s.id]) return;
    if (s.pend) { R.pendientes.push({ id: s.id, titulo: s.t, motivo: s.pend }); return; }
    const d = s.datos(x);
    if (d) R.secciones.push(Object.assign({ id: s.id, titulo: s.t }, d)); else R.sinDatos.push({ id: s.id, titulo: s.t });
  });
  return R;
}
