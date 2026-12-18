// Informes · COMPARATIVAS de tests (bloque 5), parte 1: MOTOR. Funciones PURAS, sin HTML: solo LEEN `st`/los pacientes que se les pasan (no escriben nada, no guardan resultados, no tocan INF).
// Lo usan la pantalla de Comparativas y la pestaña «Tests» de Colectivos (07j): UN solo motor para las dos. Devuelve objetos estructurados que el futuro PDF reutilizará tal cual.
//
// NO calcula fórmulas clínicas: los valores salen de las variables que ya construye el registro común de tests (TESTREG → tsVariables → sjVariables / dmVariables, 05c, 05f, 05g),
// con la misma lógica de procedencia que Progreso: los índices que combinan varios intentos (IE, IUB) se calculan dentro de cada procedencia (evaluación general o cada lesión por separado),
// nunca mezclando lesiones. Aquí solo se CLASIFICAN esas variables (test · protocolo · variable) y se AGREGAN para comparar.
//
// FLUJO:  cmtDatos(pacientes, per, origen) → D   (una sola vez por pintado)
//         cmtCatalogo(D) → tests/protocolos/variables disponibles · cmtSel(cat, elegido) → selección efectiva (si lo elegido ya no existe, la primera disponible; no se escribe nada)
//         cmtComparacion(D, S, criterio) → comparación transversal · cmtEvolucion(D, S, ids) → series temporales · cmtOrdena(filas, orden)
//
// CRITERIOS (decididos con el usuario, 18/12/2026):
//  · Un paciente cuenta UNA vez. Las estadísticas colectivas se calculan sobre UN valor representativo por paciente (nunca sobre todos los intentos mezclados).
//  · Varios intentos el MISMO día → un valor por día: el mejor intento según el criterio que YA tiene Salto (mayor altura; mayor RSI para contacto/RSI/DRI del Drop jump; mayor RSI-mod para el CMJ);
//    donde no hay criterio (Dinamometría, IE, IUB) → media. El criterio se enseña siempre en pantalla (`diaTxt`).
//  · «Último día evaluado» = el último día con resultado DE ESA VARIABLE. «Media del periodo» = media de los valores de cada día (un día pesa lo mismo con 1 que con 5 intentos).
//  · «Mejor resultado del periodo» solo existe si la variable declara `mejor` ('max' | 'min'). Hoy NINGUNA lo declara (decisión del usuario): no se ofrece y nunca se sustituye por el máximo.
//  · Los registros de procedencias distintas (general / lesiones) se juntan en el valor de la variable y la procedencia de cada valor se enseña (`procs`).
//  · Un dato ausente es AUSENCIA (null), nunca 0; un 0 medido de verdad sí cuenta. Fechas no reales (2026-02-31) no se usan (se avisa); un periodo inválido no calcula nada.
//
// PARA AÑADIR UN TEST: darlo de alta en TESTREG (05g) y añadir aquí UNA entrada en CMT_REG con su función `clasifica(z)`: recibe una variable de TESTREG[k].vars (formato Progreso) y devuelve
//   null (no comparable) o { proto:{id,n,ord?}, vk (clave estable de la variable), vn (nombre), u (unidad ESPERADA: si la variable trae otra, se descarta), dec (decimales), fmt? (formato propio), rk (orden),
//   dia:{t:'media'} | {t:'max'} | {t:'guia', g:<vk de la variable guía del mismo protocolo>}, diaTxt (texto para mostrar), mejor: null | 'max' | 'min' }.
// Todos los nombres de este archivo empiezan por «cmt».

const CMT_ORI = [['todas', 'Todas las evaluaciones', 't'], ['general', 'Evaluaciones generales', 'g'], ['lesion', 'Evaluaciones vinculadas a lesiones', 'v']];   // [id, texto, modo de tsVariables]
const cmtOri = o => CMT_ORI.find(x => x[0] === o) || CMT_ORI[0];
const CMT_CRIT = [['ultimo', 'Último día evaluado'], ['media', 'Media del periodo'], ['mejor', 'Mejor resultado del periodo']];
const CMT_CRIT_TXT = { ultimo: 'Resultado del último día evaluado de cada paciente', media: 'Media de los valores de cada día del periodo', mejor: 'Mejor resultado del periodo' };
const CMT_EVO_MAX = 8, CMT_EVO_AUTO = 5;   // series simultáneas máximas / por defecto (legibilidad)
const cmtKey = (k, p, v) => JSON.stringify([k, p, v]);
const cmtNum = x => typeof x == 'number' && isFinite(x);

// ---- Clasificación de variables ----
const CMT_SJ_ORD = { CMJ: 0, SJ: 1, Abalakov: 2 };
const CMT_TXT_MEDIA = 'Si hay varios registros el mismo día se usa la media (no hay un «mejor» definido).';
function cmtSalto(z) {
  const m = /^s:([a-z]+)(?:\|([\s\S]*))?$/.exec((z && z.id) || '');
  if (!m) return null;
  const c = m[1], g = m[2] || '';
  const mod = id => ({ id, n: id, ord: CMT_SJ_ORD[id] != null ? CMT_SJ_ORD[id] : 3 });
  const dj = () => mod('Drop jump · ' + g);
  const B = (proto, vk, vn, u, dec, rk, dia, diaTxt) => ({ proto, vk, vn, u, dec, rk, dia, diaTxt, mejor: null });
  switch (c) {
    case 'h': return B(mod(g), 'altura', 'Altura', 'cm', 1, 0, { t: 'max' }, 'Si hay varios intentos el mismo día se usa el de mayor altura (el criterio que ya usa Salto).');
    case 'v': return B(mod(g), 'vuelo', 'Tiempo de vuelo', 'ms', 0, 1, { t: 'max' }, 'Si hay varios intentos el mismo día se usa el de mayor altura, es decir, el de mayor tiempo de vuelo (criterio de Salto).');
    case 'c': return B(dj(), 'contacto', 'Tiempo de contacto', 'ms', 0, 2, { t: 'guia', g: 'rsi' }, 'Si hay varios intentos el mismo día se usa el de mayor RSI y de él se toma el tiempo de contacto (como en Salto).');
    case 'r': return B(dj(), 'rsi', 'RSI', 'm/s', 2, 6, { t: 'max' }, 'Si hay varios intentos el mismo día se usa el de mayor RSI (criterio de Salto).');
    case 'd': return B(dj(), 'dri', 'DRI estimado', '', 2, 8, { t: 'guia', g: 'rsi' }, 'Si hay varios intentos el mismo día se usa el de mayor RSI y de él se toma el DRI (como en Salto).');
    case 'ti': return B(mod('CMJ'), 'ti', 'Tiempo hasta el despegue', 'ms', 0, 3, { t: 'guia', g: 'rsim' }, 'Si hay varios intentos el mismo día se usa el de mayor RSI-mod y de él se toma el tiempo hasta el despegue (como en Salto).');
    case 'rm': return B(mod('CMJ'), 'rsim', 'RSI-mod', 'm/s', 2, 7, { t: 'max' }, 'Si hay varios intentos el mismo día se usa el de mayor RSI-mod (criterio de Salto).');
    case 'ie': case 'iub': {
      const ie = c == 'ie';
      return B({ id: 'sesion', n: 'Índices de la sesión (varias modalidades)', ord: 9 }, c, ie ? 'Índice de elasticidad' : 'Índice de utilización de brazos', '%', 1, ie ? 4 : 5, { t: 'media' },
        'Es un valor por día, calculado con la mejor altura de cada modalidad de ese día (como en Salto) y dentro de cada procedencia. Si un día hubiera dos (general y vinculado a una lesión) se promedian.');
    }
  }
  return null;
}
const CMT_DM = { fi: ['Fuerza izquierda', 'N', 0, 0], fd: ['Fuerza derecha', 'N', 0, 1], ri: ['Fuerza relativa izquierda', 'N/kg', 2, 2], rd: ['Fuerza relativa derecha', 'N/kg', 2, 3], as: ['Asimetría', '%', 2, 4] };
function cmtDinamo(z) {
  const m = /^dm:([\s\S]*)\|(fi|fd|ri|rd|as)$/.exec((z && z.id) || '');
  if (!m) return null;
  const d = CMT_DM[m[2]];
  return { proto: { id: m[1], n: z.pr || m[1], ord: 0 }, vk: m[2], vn: d[0], u: d[1], dec: d[2], rk: d[3], dia: { t: 'media' }, diaTxt: CMT_TXT_MEDIA, mejor: null,
    fmt: m[2] == 'as' ? x => dmAsimTxt(x) : null };   // la asimetría se redondea a la baja como en Dinamometría (9,96 no se enseña como 10)
}
const CMT_REG = { salto: { clasifica: cmtSalto }, dinamo: { clasifica: cmtDinamo } };
const cmtKind = z => Object.keys(TESTREG).find(k => TESTREG[k].pt === z.t) || '';

// ---- Datos por paciente ----
// Una vez por pintado: para cada paciente, sus variables clasificadas con SOLO los puntos válidos (fecha real, dentro del periodo, número finito).
// per = resultado de infPeriodo (válido) · origen = 'todas' | 'general' | 'lesion'. Periodo inválido → { ok:false, aviso } sin calcular nada.
function cmtDatos(pacientes, per, origen) {
  if (!per || !per.ok) return { ok: false, aviso: (per && per.aviso) || 'El periodo no es válido.', per, origen, n: 0, pac: [] };
  const ori = cmtOri(origen), vistos = new Set(), pac = [];
  (pacientes || []).forEach(c => { if (!c || vistos.has(c.id)) return; vistos.add(c.id); pac.push(cmtPac(c, per, ori[2])); });
  return { ok: true, per, origen: ori[0], n: pac.length, pac, errores: pac.filter(p => p.error).map(p => ({ id: p.id, nombre: p.nombre })), descartes: pac.reduce((s, p) => s + p.desc.fecha + p.desc.unidad, 0) };
}
function cmtPac(c, per, modo) {
  const P = { id: c.id, nombre: c.name || 'Paciente sin nombre', vars: new Map(), desc: { fecha: 0, unidad: 0, sinClasificar: 0 }, error: false, motivo: '' };
  let L = [];
  try { L = tsVariables(c, modo, ''); } catch (e) { P.error = true; P.motivo = String((e && e.message) || e); return P; }   // no es «sin resultados»: se avisa en pantalla
  L.forEach(z => {
    const kind = cmtKind(z), R = CMT_REG[kind], cl = R && R.clasifica(z);
    if (!cl) { P.desc.sinClasificar++; return; }
    if ((z.u || '') !== cl.u) { P.desc.unidad++; return; }   // unidad distinta de la esperada: nunca se mezcla
    const pts = [];
    (z.p || []).forEach(q => {
      if (!cmtNum(q.v)) return;
      if (!lesFechaReal(q.d || '')) { P.desc.fecha++; return; }
      if (per.from && q.d < per.from) return;
      if (per.to && q.d > per.to) return;
      pts.push({ d: q.d, v: q.v, ent: q.ent, ser: q.ser || '', src: q.src || '', n: q.n || 0 });
    });
    if (!pts.length) return;
    pts.sort((a, b) => a.d.localeCompare(b.d) || a.n - b.n);
    const key = cmtKey(kind, cl.proto.id, cl.vk);
    P.vars.set(key, Object.assign({ key, kind }, cl, { p: pts }));
  });
  return P;
}

// ---- Catálogo: lo que hay para comparar en esta población ----
// → { tests:[{kind, n, nPac, protos:[{id, n, ord, nPac, vars:[{key, vk, vn, u, dec, fmt, rk, dia, diaTxt, mejor, kind, proto, nPac}]}]}], nPacDatos, nPac }
function cmtCatalogo(D) {
  const cat = { tests: [], nPacDatos: 0, nPac: D && D.n || 0, errores: (D && D.errores) || [] };
  if (!D || !D.ok) return cat;
  const T = new Map(), con = new Set();
  D.pac.forEach(p => p.vars.forEach(v => {
    con.add(p.id);
    let t = T.get(v.kind); if (!t) T.set(v.kind, t = { kind: v.kind, n: TESTREG[v.kind].n, pac: new Set(), protos: new Map() });
    t.pac.add(p.id);
    let q = t.protos.get(v.proto.id); if (!q) t.protos.set(v.proto.id, q = { id: v.proto.id, n: v.proto.n, ord: v.proto.ord || 0, pac: new Set(), vars: new Map() });
    q.pac.add(p.id);
    let w = q.vars.get(v.vk); if (!w) q.vars.set(v.vk, w = { key: v.key, kind: v.kind, proto: v.proto.id, vk: v.vk, vn: v.vn, u: v.u, dec: v.dec, fmt: v.fmt || null, rk: v.rk, dia: v.dia, diaTxt: v.diaTxt, mejor: v.mejor || null, pac: new Set() });
    w.pac.add(p.id);
  }));
  const es = (a, b) => String(a).localeCompare(String(b), 'es', { numeric: true, sensitivity: 'base' });
  Object.keys(TESTREG).forEach(k => {
    const t = T.get(k); if (!t) return;
    const protos = [...t.protos.values()].sort((a, b) => a.ord - b.ord || es(a.n, b.n)).map(q => ({
      id: q.id, n: q.n, ord: q.ord, nPac: q.pac.size,
      vars: [...q.vars.values()].sort((a, b) => a.rk - b.rk || es(a.vn, b.vn)).map(w => Object.assign({}, w, { nPac: w.pac.size, pac: undefined }))
    }));
    cat.tests.push({ kind: k, n: t.n, nPac: t.pac.size, protos });
  });
  cat.nPacDatos = con.size;
  return cat;
}
// Selección efectiva: si lo elegido ya no existe (cambió la población, el periodo o el origen), la primera disponible. No escribe nada. null si no hay nada que comparar.
function cmtSel(cat, sel) {
  sel = sel || {};
  const t = cat.tests.find(x => x.kind === sel.kind) || cat.tests[0];
  if (!t) return null;
  const q = t.protos.find(x => x.id === sel.proto) || t.protos[0], w = q.vars.find(x => x.vk === sel.vk) || q.vars[0];
  return { kind: t.kind, test: t.n, proto: q.id, protoN: q.n, vk: w.vk, info: w, ajustada: t.kind !== sel.kind || q.id !== sel.proto || w.vk !== sel.vk };
}
// Criterios que se pueden ofrecer para una variable ('mejor' solo si la variable define qué es mejor)
const cmtCriterios = info => CMT_CRIT.filter(c => c[0] != 'mejor' || (info && info.mejor));
const cmtCritOk = (info, crit) => cmtCriterios(info).some(c => c[0] === crit) ? crit : 'ultimo';

// ---- Un valor por día ----
// Agrupa los puntos de una variable por fecha y aplica el criterio de la variable (max / guía / media). → [{d, v, n (registros del día), metodo ('unico'|'mejor'|'media'), procs:[texto de procedencia]}] por fecha ascendente
function cmtDias(p, v) {
  const por = new Map();
  v.p.forEach(q => { if (!por.has(q.d)) por.set(q.d, []); por.get(q.d).push(q); });
  const guia = v.dia && v.dia.t == 'guia' ? p.vars.get(cmtKey(v.kind, v.proto.id, v.dia.g)) : null;
  const gv = new Map(); if (guia) guia.p.forEach(q => gv.set(q.ent, q.v));
  const mayor = (arr, f) => arr.reduce((b, q) => (b === null || f(q) > f(b) ? q : b), null);
  return [...por.keys()].sort().map(d => {
    const arr = por.get(d), ser = a => [...new Set(a.map(q => q.ser).filter(Boolean))];
    // la procedencia es la de lo que realmente da el valor: el intento elegido (único / mejor) o todos los intentos si es una media
    let v0, metodo, procs;
    if (arr.length == 1) { v0 = arr[0].v; metodo = 'unico'; procs = ser(arr); }
    else if (v.dia && v.dia.t == 'max') { const b = mayor(arr, q => q.v); v0 = b.v; metodo = 'mejor'; procs = ser([b]); }
    else if (guia) {
      const cand = arr.filter(q => gv.has(q.ent));
      if (cand.length) { const b = mayor(cand, q => gv.get(q.ent)); v0 = b.v; metodo = 'mejor'; procs = ser([b]); }
      else { v0 = arr.reduce((s, q) => s + q.v, 0) / arr.length; metodo = 'media'; procs = ser(arr); }
    } else { v0 = arr.reduce((s, q) => s + q.v, 0) / arr.length; metodo = 'media'; procs = ser(arr); }
    return { d, v: v0, n: arr.length, metodo, procs };
  });
}

// ---- Estadística colectiva (sobre UN valor por paciente) ----
function cmtEstad(valores) {
  const x = (valores || []).filter(cmtNum), r = inmDescr(x);
  let sd = null;
  if (r.n >= 2) { const m = r.media; sd = Math.sqrt(x.reduce((s, y) => s + (y - m) * (y - m), 0) / (r.n - 1)); }   // desviación estándar MUESTRAL (n − 1), solo con 2 o más pacientes
  return { n: r.n, media: r.media, mediana: r.mediana, min: r.min, max: r.max, sd };
}

// ---- Comparación transversal ----
// S = cmtSel(...) (no null) · crit = 'ultimo' | 'media' | 'mejor'
// → { ok, sel:{kind,test,proto,protoN,vk,vn,u,dec,fmt}, crit, critTxt, diaTxt, filas:[{id,nombre,valor|null,fecha,desde,hasta,dias,regs,procs,metodos,sin}], estad:{seleccionados,conResultado,sinResultado,n,media,mediana,min,max,sd}, avisos }
function cmtComparacion(D, S, crit) {
  if (!D || !D.ok) return { ok: false, aviso: (D && D.aviso) || 'No hay datos.' };
  if (!S) return { ok: false, aviso: 'No hay resultados de tests para comparar.', vacio: true };
  const info = S.info;
  if (crit === 'mejor' && !info.mejor) return { ok: false, aviso: 'Para esta variable no está definido qué es «mejor resultado»: usa el último día o la media.' };
  if (!CMT_CRIT.some(c => c[0] === crit)) return { ok: false, aviso: 'Criterio de comparación no válido.' };
  const key = cmtKey(S.kind, S.proto, S.vk);
  const filas = D.pac.map(p => {
    const v = p.vars.get(key), dias = v ? cmtDias(p, v) : [];
    const f = { id: p.id, nombre: p.nombre, valor: null, fecha: '', desde: '', hasta: '', dias: 0, regs: 0, procs: [], metodos: [], sin: true, error: !!p.error };
    if (!dias.length) return f;
    let usados;
    if (crit == 'ultimo') { usados = [dias[dias.length - 1]]; f.valor = usados[0].v; }
    else if (crit == 'media') { usados = dias; f.valor = dias.reduce((s, x) => s + x.v, 0) / dias.length; }
    else { const mx = info.mejor == 'min' ? (a, b) => b.v <= a.v : (a, b) => b.v >= a.v; usados = [dias.reduce((b, x) => (mx(b, x) ? x : b))]; f.valor = usados[0].v; }
    f.sin = false;
    f.desde = usados[0].d; f.hasta = usados[usados.length - 1].d; f.fecha = f.desde == f.hasta ? f.desde : '';
    f.dias = usados.length; f.regs = usados.reduce((s, x) => s + x.n, 0);
    f.procs = [...new Set(usados.flatMap(x => x.procs))];
    f.metodos = [...new Set(usados.map(x => x.metodo))];
    return f;
  }).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es', { sensitivity: 'base' }));
  const e = cmtEstad(filas.map(f => f.valor)), n = D.pac.length;
  return {
    ok: true, sel: { kind: S.kind, test: S.test, proto: S.proto, protoN: S.protoN, vk: S.vk, vn: info.vn, u: info.u, dec: info.dec, fmt: info.fmt || null }, crit, critTxt: CMT_CRIT_TXT[crit], diaTxt: info.diaTxt, filas,
    estad: { seleccionados: n, conResultado: e.n, conError: (D.errores || []).length, sinResultado: n - e.n - (D.errores || []).length, n: e.n, media: e.media, mediana: e.mediana, min: e.min, max: e.max, sd: e.sd },
    avisos: D.descartes ? ['Se han ignorado ' + D.descartes + ' registros con fecha no válida o con una unidad distinta de la esperada.'] : []
  };
}
// Orden de las filas (copia): k = 'paciente' | 'valor' | 'fecha' | 'registros' | 'dias' · dir 1 ascendente / -1 descendente. Los pacientes SIN resultado van siempre al final. No modifica la entrada.
function cmtOrdena(filas, sort) {
  const k = sort && sort.k || 'valor', dir = sort && sort.dir == -1 ? -1 : 1;
  const val = f => k == 'paciente' ? f.nombre : k == 'valor' ? f.valor : k == 'fecha' ? (f.sin ? null : f.hasta) : k == 'registros' ? (f.sin ? null : f.regs) : k == 'dias' ? (f.sin ? null : f.dias) : f.valor;
  return (filas || []).slice().sort((a, b) => {
    const x = val(a), y = val(b), nx = x == null, ny = y == null;
    if (nx || ny) return nx && ny ? a.nombre.localeCompare(b.nombre, 'es', { sensitivity: 'base' }) : nx ? 1 : -1;
    const c = typeof x == 'number' ? x - y : String(x).localeCompare(String(y), 'es', { sensitivity: 'base' });
    return (c || a.nombre.localeCompare(b.nombre, 'es', { sensitivity: 'base' })) * (c ? dir : 1);
  });
}

// ---- Evolución temporal ----
const cmtDiaN = d => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || ''); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) / 864e5 : NaN; };
// Cambio entre el valor inicial y el final del periodo. El cambio porcentual solo cuando tiene sentido: unidad que no sea % (en % solo puntos porcentuales) y valor inicial distinto de 0.
function cmtCambio(ini, fin, u) {
  if (!ini || !fin || ini.d === fin.d) return { abs: null, pct: null, motivo: 'Una sola fecha: no hay cambio que calcular.', uAbs: u };
  const abs = fin.v - ini.v, uAbs = u == '%' ? 'pp' : u;
  if (u == '%') return { abs, pct: null, motivo: 'En una variable ya expresada en % se muestra solo el cambio absoluto, en puntos porcentuales (pp).', uAbs };
  if (!(ini.v > 0)) return { abs, pct: null, motivo: 'El valor inicial no es mayor que 0: el cambio porcentual no se puede calcular.', uAbs };
  return { abs, pct: abs / ini.v * 100, motivo: '', uAbs };
}
// ids = pacientes elegidos (null → los primeros CMT_EVO_AUTO con resultados). → { ok, sel, u, disponibles:[{id,nombre,nDias}], ids (efectivos), series:[{id,nombre,puntos:[{d,x,v,n,metodo,procs}],inicial,final,cambio,regs}], x:{min,max}, y:{min,max}, avisos }
function cmtEvolucion(D, S, ids) {
  if (!D || !D.ok) return { ok: false, aviso: (D && D.aviso) || 'No hay datos.' };
  if (!S) return { ok: false, aviso: 'No hay resultados de tests para comparar.', vacio: true };
  const info = S.info, key = cmtKey(S.kind, S.proto, S.vk), todos = [];
  D.pac.forEach(p => { const v = p.vars.get(key), dias = v ? cmtDias(p, v) : []; if (dias.length) todos.push({ id: p.id, nombre: p.nombre, dias }); });
  todos.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es', { sensitivity: 'base' }));
  const disp = todos.map(t => ({ id: t.id, nombre: t.nombre, nDias: t.dias.length }));
  let ef = Array.isArray(ids) ? ids.filter(id => todos.some(t => t.id === id)) : todos.slice(0, CMT_EVO_AUTO).map(t => t.id);
  const avisos = [];
  if (ef.length > CMT_EVO_MAX) { ef = ef.slice(0, CMT_EVO_MAX); avisos.push('Se muestran como máximo ' + CMT_EVO_MAX + ' pacientes a la vez para que la gráfica se lea bien.'); }
  const series = todos.filter(t => ef.includes(t.id)).map(t => {
    const puntos = t.dias.map(x => ({ d: x.d, x: cmtDiaN(x.d), v: x.v, n: x.n, metodo: x.metodo, procs: x.procs })), ini = puntos[0], fin = puntos[puntos.length - 1];
    return { id: t.id, nombre: t.nombre, puntos, inicial: { d: ini.d, v: ini.v }, final: { d: fin.d, v: fin.v }, cambio: cmtCambio(ini, fin, info.u), regs: puntos.reduce((s, q) => s + q.n, 0) };
  });
  const xs = series.flatMap(s => s.puntos.map(q => q.x)), ys = series.flatMap(s => s.puntos.map(q => q.v));
  return {
    ok: true, sel: { kind: S.kind, test: S.test, proto: S.proto, protoN: S.protoN, vk: S.vk, vn: info.vn, u: info.u, dec: info.dec, fmt: info.fmt || null }, u: info.u, diaTxt: info.diaTxt, disponibles: disp, ids: ef, series,
    x: xs.length ? { min: Math.min(...xs), max: Math.max(...xs) } : null, y: ys.length ? { min: Math.min(...ys), max: Math.max(...ys) } : null, avisos
  };
}
