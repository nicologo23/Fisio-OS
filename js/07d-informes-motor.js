// Informes · motor de estadísticas clínicas (bloque 2). SIN interfaz: funciones PURAS que solo LEEN `st`/los pacientes que se les pasan (no escriben nada, no guardan resultados,
// no generan HTML). Los usarán Colectivos (pestañas Resumen · Lesiones · Duración · Tests), las gráficas, las tablas y los PDF. Cada llamada calcula desde los datos vigentes:
// no hay caché, así que un resultado nunca queda desactualizado respecto a la población, los filtros o el periodo. Criterios y significado de cada métrica: docs/informes.md.
//
// API pública:
//   inmResultados(cfg, hoy)     → población + periodo + agrupación de Colectivos (cfg de 07b: modo, grupos, manual, act, per; cfg.agr = agrupación) → {ok, global, agrupacion:{cubos:[{R}]}…}
//   inmCalcula(pacientes, per, hoy) → resultados de UNA población (el mismo motor para global, grupo, deporte o paciente)
//   inmLesion(c, f, hoy, todas)  → registro calculado de una lesión · inmGravedad(bajaDias, abierta)
//   inmDescr(valores) · inmUnion(intervalos) · inmLong(unión) · inmInter(uniónA, uniónB) · inmMeses(desde, hasta)
// Convención de fechas = la de lesDur() (01b-estados.js): DÍAS NATURALES; cada periodo va de la fecha de un cambio de estado a la del siguiente (el último extremo no se cuenta: no se suma
// un día más por incluir ambos extremos). Un intervalo es [inicio, fin) en nº de días; los cambios de estado el mismo día dan periodos de longitud 0 y no suman.
const INM_ZN = new Map(ZN.map(z => [z.id, z]));
// Región anatómica para Informes (decisión del usuario, v-57): cada zona se une con su vista contraria (frontal/posterior), 15 regiones. Es solo una AGRUPACIÓN de lectura:
// el mapa corporal, los ids de zona y lo guardado en las lesiones no cambian, y el detalle por zona concreta (ZL) se conserva. Una etiqueta nueva de ZN sin entrada aquí es su propia región.
const INM_REG = {
  'Cabeza': 'Cabeza', 'Cabeza (posterior)': 'Cabeza', 'Cuello': 'Cuello / cervical', 'Cervical': 'Cuello / cervical', 'Hombro': 'Hombro', 'Hombro (posterior)': 'Hombro',
  'Tórax': 'Tórax / dorsal', 'Zona dorsal': 'Tórax / dorsal', 'Abdomen': 'Abdomen / lumbar', 'Zona lumbar': 'Abdomen / lumbar', 'Cadera / ingle': 'Cadera / glúteo', 'Glúteo': 'Cadera / glúteo',
  'Brazo': 'Brazo', 'Brazo (posterior)': 'Brazo', 'Codo': 'Codo', 'Codo (posterior)': 'Codo', 'Antebrazo': 'Antebrazo', 'Antebrazo (posterior)': 'Antebrazo', 'Mano': 'Mano', 'Mano (dorso)': 'Mano',
  'Muslo': 'Muslo', 'Isquiotibiales': 'Muslo', 'Rodilla': 'Rodilla', 'Hueco poplíteo': 'Rodilla', 'Pierna (tibia)': 'Pierna', 'Gemelo': 'Pierna',
  'Tobillo': 'Tobillo', 'Tendón de Aquiles': 'Tobillo', 'Pie': 'Pie', 'Talón': 'Pie'
};
const inmRegion = z => INM_REG[z.l] || z.l;
const inmDia = x => { const m = lesMs(x); return isNaN(m) ? NaN : Math.round(m / 864e5); };

// Estadística descriptiva. Sin datos → n:0 y el resto null (un dato ausente NUNCA se representa con 0).
function inmDescr(v) {
  v = (v || []).filter(x => typeof x == 'number' && !isNaN(x)).sort((a, b) => a - b);
  const n = v.length;
  if (!n) return { n: 0, suma: null, media: null, mediana: null, min: null, max: null };
  const suma = v.reduce((s, x) => s + x, 0);
  return { n, suma, media: suma / n, mediana: n % 2 ? v[(n - 1) / 2] : (v[n / 2 - 1] + v[n / 2]) / 2, min: v[0], max: v[n - 1] };
}

// Unión de intervalos [a,b) (en días). Devuelve intervalos ordenados, sin solapes ni contactos. No modifica la entrada.
function inmUnion(iv) {
  const L = (iv || []).filter(x => x[1] > x[0]).sort((a, b) => a[0] - b[0] || a[1] - b[1]), R = [];
  L.forEach(x => { const u = R[R.length - 1]; if (u && x[0] <= u[1]) { if (x[1] > u[1]) u[1] = x[1]; } else R.push([x[0], x[1]]); });
  return R;
}
const inmLong = U => U.reduce((s, x) => s + (x[1] - x[0]), 0);
// Días comunes a dos uniones ya normalizadas (intersección de intervalos)
function inmInter(A, B) {
  let i = 0, j = 0, t = 0;
  while (i < A.length && j < B.length) {
    const lo = Math.max(A[i][0], B[j][0]), hi = Math.min(A[i][1], B[j][1]);
    if (hi > lo) t += hi - lo;
    if (A[i][1] < B[j][1]) i++; else j++;
  }
  return t;
}

// Gravedad: SOLO por días acumulados en Baja (sevLevel, umbrales de siempre). Una lesión abierta no tiene gravedad definitiva (null). Sin días fiables → null.
const inmGravedad = (baja, abierta) => (abierta || baja == null || isNaN(baja)) ? null : sevLevel(baja);

// Lateralidad: reutiliza sideOf (07-grupos.js); «Sin registrar» si la lesión no tiene zonas
const inmLado = f => (f.zones || []).length ? (sideOf(f) == 'Sin lado / sin marcar' ? 'Sin lado' : sideOf(f)) : 'Sin registrar';

// Meses 'AAAA-MM' entre dos fechas ISO (ambas incluidas), con tope de seguridad
function inmMeses(d, h) {
  const a = /^(\d{4})-(\d{2})/.exec(d || ''), b = /^(\d{4})-(\d{2})/.exec(h || '');
  if (!a || !b) return [];
  let y = +a[1], m = +a[2]; const ye = +b[1], me = +b[2], R = [];
  while ((y < ye || (y == ye && m <= me)) && R.length < 1200) { R.push(y + '-' + String(m).padStart(2, '0')); if (++m > 12) { m = 1; y++; } }
  return R;
}

// Registro calculado de UNA lesión. `todas` = lesiones del paciente (para localizar la lesión anterior de una recaída; puede estar fuera del periodo).
// fiable = fechas reales y un historial coherente (lesFiable, 01b-estados.js: el MISMO criterio que usa sev() en la Clínica): solo entonces entra en duraciones y gravedad. Si no, `motivos` dice por qué
// (sin-inicio, fecha-invalida, estado-incoherente, historial-desordenado, alta-*, inicio-no-coincide, fecha-futura) y la lesión se cuenta igualmente en los recuentos (estado, tipo…). No se corrige ni se inventa ningún dato.
function inmLesion(c, f, hoy, todas) {
  const abierta = lesAbierta(f), motivos = lesFiable(f, hoy), valida = lesFechaReal(f.opened || ''), dur = !motivos.length ? lesDur(f, hoy) : null;
  const fiable = !!dur, iv = { baja: [], seg: [] };
  if (fiable) dur.periodos.forEach(p => {
    const a = inmDia(p.desde), b = inmDia(p.hasta);
    if (p.a == 'Activa') iv.baja.push([a, b]); else if (p.a == 'Seguimiento') iv.seg.push([a, b]);
  });
  const zonas = [...new Set(f.zones || [])], regs = new Set();
  zonas.forEach(z => { const q = INM_ZN.get(z); if (q) regs.add(inmRegion(q)); });
  const prev = f.rel && f.relOf ? (todas || []).find(x => x.id === f.relOf) : null;
  return {
    pid: c.id, paciente: c.name, id: f.id, nombre: f.name || '', estado: lesId(f), estadoN: lesNombre(f), abierta,
    opened: f.opened || '', mes: valida ? f.opened.slice(0, 7) : '', closed: !abierta ? (f.closed || (dur ? dur.fin : '')) : '',
    tipo: f.type || 'Sin clasificar', accion: f.act || 'Sin clasificar', contacto: f.contact || 'Sin clasificar', momento: f.moment || 'Sin clasificar',
    lado: inmLado(f), zonas, regiones: [...regs], zonasSinReconocer: zonas.filter(z => !INM_ZN.has(z)).length,
    rel: !!f.rel, relOf: f.relOf || '', prev: prev ? { id: prev.id, nombre: prev.name || '', opened: prev.opened || '' } : null,
    fiable, motivos,
    dur: fiable ? { baja: dur.baja, seg: dur.seg, abierto: dur.abierto, crono: dur.crono, reabierta: dur.reabierta } : null,
    gravedad: fiable ? inmGravedad(dur.baja, abierta) : null,
    iv
  };
}

// Periodo → ¿se incluye la lesión? Solo por la fecha de inicio (`opened`), límites inclusivos y extremos abiertos si faltan. Sin limitación: todas.
// → 'si' | 'no' | 'sin-fecha' (hay periodo y la lesión no tiene fecha de inicio REAL —p. ej. 2026-02-31 no lo es—: no se puede decidir y se deja fuera, avisándolo)
function inmIncluye(f, per) {
  if (!per || per.sin || (!per.from && !per.to)) return 'si';
  const o = f.opened || '';
  if (!lesFechaReal(o)) return 'sin-fecha';
  if (per.from && o < per.from) return 'no';
  if (per.to && o > per.to) return 'no';
  return 'si';
}

const inmSumaD = (L, k) => L.reduce((s, l) => s + l.dur[k], 0);
const inmCuenta = (L, fn) => { const m = new Map(); L.forEach(l => [].concat(fn(l)).forEach(k => m.set(k, (m.get(k) || 0) + 1))); return [...m.entries()].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0]), 'es')); };

// Estadísticas de duración de un conjunto de lesiones (solo las fiables): descriptivas por categoría de proceso
function inmDurStats(L) {
  const F = L.filter(l => l.fiable), fin = F.filter(l => !l.abierta), ab = F.filter(l => l.abierta);
  const d = (X, k) => inmDescr(X.map(l => l.dur[k]));
  const set = X => ({ baja: d(X, 'baja'), seg: d(X, 'seg'), abierto: d(X, 'abierto'), crono: d(X, 'crono') });
  return { todas: set(F), finalizadas: { ...set(fin), hastaAlta: d(fin, 'crono') }, abiertas: set(ab) };
}

// Gravedad: niveles (con 0 si no hay) + abiertas (sin gravedad definitiva) + sin calcular (alta sin fechas fiables)
function inmGravDist(L) {
  const niveles = SEVL.map(k => [k, L.filter(l => l.gravedad == k).length]);
  return { niveles, abiertas: L.filter(l => l.abierta).length, sinCalcular: L.filter(l => !l.abierta && !l.fiable).length };
}

// Resultado de un paciente (también si no tiene lesiones incluidas: contadores a 0 y estadísticas no calculables = null)
function inmPaciente(c, L) {
  const F = L.filter(l => l.fiable), ub = inmUnion([].concat(...F.map(l => l.iv.baja))), us = inmUnion([].concat(...F.map(l => l.iv.seg))),
    ua = inmUnion([].concat(...F.map(l => l.iv.baja.concat(l.iv.seg))));
  const estados = e => L.filter(l => l.estado == e).length;
  return {
    id: c.id, nombre: c.name, sport: c.sport || '', lesiones: L.length, baja: estados('Activa'), seguimiento: estados('Seguimiento'), alta: estados('Alta'),
    recaidas: L.filter(l => l.rel).length, gravedad: inmGravDist(L),
    // días ACUMULADOS: suma de cada lesión (procesos independientes) · EFECTIVOS: unión de fechas del paciente (cada día cuenta una vez por categoría)
    acumulado: { baja: inmSumaD(F, 'baja'), seg: inmSumaD(F, 'seg'), abierto: inmSumaD(F, 'abierto'), crono: inmSumaD(F, 'crono') },
    efectivo: { baja: inmLong(ub), seg: inmLong(us), abierto: inmLong(ua), coincidentes: inmInter(ub, us) },
    duracionFinalizadas: inmDurStats(L).finalizadas,
    lesionesFiables: F.length, lesionesNoFiables: L.length - F.length,
    ids: L.map(l => l.id)
  };
}

// ---- Motor: UNA población ----
// pacientes: array de pacientes (de infSeleccion o de un cubo de infAgrupa) · per: resultado de infPeriodo (válido) · hoy: fecha de referencia 'AAAA-MM-DD'
function inmCalcula(pacientes, per, hoy) {
  hoy = hoy || today(); per = per || infPeriodo();
  const pob = [], vistos = new Set();
  (pacientes || []).forEach(c => { if (!vistos.has(c.id)) { vistos.add(c.id); pob.push(c); } });   // cada paciente UNA vez
  const L = [], excluidasSinFecha = [];
  pob.forEach(c => {
    const todas = c.cases || [];   // lectura directa: cs_() crearía la lista en el paciente
    todas.forEach(f => {
      const i = inmIncluye(f, per);
      if (i == 'si') L.push(inmLesion(c, f, hoy, todas));
      else if (i == 'sin-fecha') excluidasSinFecha.push({ pid: c.id, paciente: c.name, id: f.id, nombre: f.name || '' });
    });
  });
  const incl = new Set(L.map(l => l.pid + '|' + l.id));
  L.forEach(l => { if (l.prev) l.prev.enSeleccion = incl.has(l.pid + '|' + l.prev.id); });
  const P = pob.map(c => inmPaciente(c, L.filter(l => l.pid == c.id)));
  const nL = L.length, pct = (a, b) => b ? a / b * 100 : null;
  const conLesion = P.filter(p => p.lesiones > 0).length;
  const est = e => L.filter(l => l.estado == e).length;

  // distribución mensual de nuevas lesiones (por fecha de inicio); meses consecutivos con 0 incluidos
  const porMes = new Map(); L.filter(l => l.mes).forEach(l => porMes.set(l.mes, (porMes.get(l.mes) || 0) + 1));
  const ks = [...porMes.keys()].sort();
  const m0 = per.from || (ks.length ? ks[0] + '-01' : ''), m1 = per.to || (ks.length ? ks[ks.length - 1] + '-01' : '');
  const mensual = (m0 && m1) ? inmMeses(m0, m1).map(m => ({ mes: m, n: porMes.get(m) || 0 })) : [];

  // regiones y zonas: una lesión cuenta UNA vez por región (aunque tenga varias zonas de ella) y puede estar en varias regiones → los desgloses pueden sumar más que las lesiones
  const reg = new Map(), zon = new Map(), mapa = {};
  L.forEach(l => {
    const rs = new Map();
    l.zonas.forEach(z => {
      mapa[z] = (mapa[z] || 0) + 1; zon.set(z, (zon.get(z) || 0) + 1);
      const q = INM_ZN.get(z); if (!q) return;
      const rk = inmRegion(q), o = rs.get(rk) || { D: 0, I: 0 }; if (q.s == 'D') o.D = 1; else if (q.s == 'I') o.I = 1; rs.set(rk, o);
    });
    rs.forEach((o, k) => { const r = reg.get(k) || { k, n: 0, D: 0, I: 0 }; r.n++; r.D += o.D; r.I += o.I; reg.set(k, r); });
  });
  const regiones = [...reg.values()].sort((a, b) => b.n - a.n || a.k.localeCompare(b.k, 'es'));
  const sinZona = L.filter(l => !l.zonas.length).length, sinReconocer = L.filter(l => l.zonas.length && !l.regiones.length).length;
  const zonas = [...zon.entries()].map(([id, n]) => ({ id, k: ZL[id] || id, n })).sort((a, b) => b.n - a.n || a.k.localeCompare(b.k, 'es'));
  const sumaRegiones = regiones.reduce((s, r) => s + r.n, 0), conRegion = L.filter(l => l.regiones.length).length;

  // duraciones
  const F = L.filter(l => l.fiable), dst = inmDurStats(L);
  const tipos = [...new Set(L.map(l => l.tipo))];
  const porTipo = tipos.map(t => { const X = L.filter(l => l.tipo == t), s = inmDurStats(X); return { k: t, lesiones: X.length, ...s }; }).sort((a, b) => b.lesiones - a.lesiones || a.k.localeCompare(b.k, 'es'));
  const sp = k => P.reduce((s, p) => s + p.efectivo[k], 0);

  // recaídas
  const rec = L.filter(l => l.rel);
  return {
    hoy, periodo: { sin: !!per.sin || (!per.from && !per.to), from: per.from || '', to: per.to || '' },
    poblacion: { pacientes: pob.length, ids: pob.map(c => c.id) },
    general: {
      pacientes: pob.length, conLesion, sinLesion: pob.length - conLesion, pctAfectados: pct(conLesion, pob.length),
      lesiones: nL, baja: est('Activa'), seguimiento: est('Seguimiento'), alta: est('Alta'),
      recaidas: rec.length, pctRecaidas: pct(rec.length, nL), mensual
    },
    distribucion: {
      tipo: inmCuenta(L, l => l.tipo), region: regiones, zona: zonas, lado: inmCuenta(L, l => l.lado), accion: inmCuenta(L, l => l.accion),
      contacto: inmCuenta(L, l => l.contacto), momento: inmCuenta(L, l => l.momento),
      estado: [['Baja', est('Activa')], ['En seguimiento', est('Seguimiento')], ['Alta', est('Alta')]],
      gravedad: inmGravDist(L), mapa,
      regiones: { lesionesConZona: conRegion, lesionesSinZona: sinZona, sinReconocer, sumaRegiones, solapadas: sumaRegiones > conRegion }   // solapadas → nota explicativa en la futura interfaz
    },
    duracion: {
      lesionesFiables: F.length, lesionesNoFiables: nL - F.length,
      acumulado: { baja: inmSumaD(F, 'baja'), seg: inmSumaD(F, 'seg'), abierto: inmSumaD(F, 'abierto'), crono: inmSumaD(F, 'crono') },
      efectivo: { baja: sp('baja'), seg: sp('seg'), abierto: sp('abierto'), coincidentes: sp('coincidentes') },   // suma de los efectivos de cada paciente (no se eliminan coincidencias entre pacientes)
      estadisticas: dst, porTipo
    },
    recaidas: {
      n: rec.length, pct: pct(rec.length, nL), vinculadas: rec.filter(l => l.prev).length, sinVincular: rec.filter(l => !l.prev).length,
      previaFueraDeSeleccion: rec.filter(l => l.prev && !l.prev.enSeleccion).length,
      lista: rec.map(l => ({ pid: l.pid, paciente: l.paciente, id: l.id, nombre: l.nombre, prev: l.prev }))
    },
    pacientes: P,
    lesiones: L,
    avisos: {
      noFiables: L.filter(l => !l.fiable).map(l => ({ pid: l.pid, paciente: l.paciente, id: l.id, nombre: l.nombre, motivos: l.motivos })),
      excluidasSinFecha
    }
  };
}

// ---- Motor: Colectivos (población + periodo + agrupación) ----
// cfg = INF.col (07c): modo, grupos, manual, act, per y agr. Un periodo inválido NO se interpreta como «sin limitación»: no se calcula nada (ok:false + aviso).
function inmResultados(cfg, hoy) {
  hoy = hoy || today();
  const per = infPeriodo(cfg.per);
  if (!per.ok) return { ok: false, aviso: per.aviso, periodo: per, hoy };
  const S = infSeleccion(cfg), modo = cfg.agr || 'ninguna', A = infAgrupa(S.pacientes, modo);
  return {
    ok: true, aviso: '', hoy, periodo: per,
    seleccion: { n: S.pacientes.length, ids: S.ids, nBase: S.nBase },
    global: inmCalcula(S.pacientes, per, hoy),   // cada paciente una vez, aunque esté en varios grupos
    agrupacion: {
      modo, total: A.total, solapados: A.compartidos,   // solapados → «los subtotales pueden contener pacientes compartidos»; NO se suman para obtener el total
      cubos: modo == 'ninguna' ? [] : A.cubos.map(b => ({ id: b.id, clave: b.clave, nombre: b.nombre, n: b.pacientes.length, R: inmCalcula(b.pacientes, per, hoy) }))
    }
  };
}
