// Informes · PDF · GENERADORES: convierten los RESULTADOS ya calculados por Informes (motor 07d, Individuales 07g, Comparativas 07i) en un «modelo de documento» para la capa común 06b.
// Aquí NO se calcula ninguna estadística ni se tocan datos: solo se eligen, ordenan y rotulan resultados existentes. Todo es una función de (datos, configuración, fecha) → modelo.
// Cada informe se organiza en APARTADOS {id, t (título), d (descripción corta), bloques[], notas[], metodo[]}: la pantalla de exportación (07k) ofrece los que tienen contenido y el modelo solo lleva los elegidos.
// Notas breves con asterisco al final del apartado (sin repetirlas) y «metodología detallada» opcional; las aclaraciones imprescindibles se mantienen siempre. Ver docs/informes.md.

// ---- Utilidades de presentación (texto en español, valores ausentes nunca como 0) ----
const PDFC_EST = { Activa: 'baja', Seguimiento: 'seg', Alta: 'alta' };
const pdfcColEst = n => /baja/i.test(n) ? PDFI.col.baja : /seguim/i.test(n) ? PDFI.col.seg : /alta/i.test(n) ? PDFI.col.alta : PDFI.col.medio;
const pdfcN = (x, d) => (typeof x == 'number' && isFinite(x)) ? inuN(x, d) : '—';
const pdfcDias = n => (typeof n == 'number' && isFinite(n)) ? inuN(n) + ' ' + (n == 1 ? 'día' : 'días') : '—';
const pdfcMeses = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
function pdfcF(iso, anio) {   // '2026-11-12' → '12 nov 2026' (o '12 nov')
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  return m ? +m[3] + ' ' + pdfcMeses[+m[2] - 1] + (anio === false ? '' : ' ' + m[1]) : '';
}
function pdfcPer(per) {   // texto del periodo, como el de la pantalla: «1 sep - 18 dic 2026»
  const r = infPeriodo(per);
  if (!r.ok) return 'Periodo: fechas por corregir';
  if (r.sin || (!r.from && !r.to)) return 'Periodo: sin limitación temporal';
  const a = r.from ? r.from.slice(0, 4) : '', b = r.to ? r.to.slice(0, 4) : '';
  if (r.from && r.to) return 'Periodo: ' + pdfcF(r.from, a != b) + ' - ' + pdfcF(r.to, true);
  return r.from ? 'Periodo: desde el ' + pdfcF(r.from) : 'Periodo: hasta el ' + pdfcF(r.to);
}
const pdfcDiaN = iso => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) / 864e5 : NaN; };
const pdfcIsoDia = n => new Date(Math.round(n) * 864e5).toISOString().slice(0, 10);
// Marcas del eje temporal: primera, última y dos intermedias, en su posición proporcional a los días reales
function pdfcTicks(x0, x1) {
  const a = pdfcIsoDia(x0).slice(0, 4), b = pdfcIsoDia(x1).slice(0, 4), anio = a != b;
  const pos = x1 > x0 ? [0, 1 / 3, 2 / 3, 1] : [0];
  return pos.map(f => { const x = Math.round(x0 + (x1 - x0) * f); return { x, t: pdfcF(pdfcIsoDia(x), anio) }; });
}
// Texto de la población de Informes (Todos / grupos / selección manual) y de su filtro de actividad
function pdfcPobl(C) {
  const A = infActividades(), act = (C.act.k || []).map(k => (A.find(x => x.k == k) || { n: k }).n).concat(C.act.sin ? ['Sin actividad'] : []);
  const base = C.modo == 'grupos' ? 'Grupos: ' + ((st.groups || []).filter(g => C.grupos.includes(g.id)).map(g => g.name).join(', ') || 'ninguno') : C.modo == 'manual' ? 'Selección manual' : 'Todos los pacientes';
  return base + (act.length ? ' · ' + act.join(', ') : '');
}
const pdfcPl = (n, s, p) => n + ' ' + (n == 1 ? s : p);
// Un apartado vacío no ocupa sitio: los generadores devuelven null si no hay nada que mostrar
const pdfcAp = (id, t, d, bloques, x) => { bloques = (bloques || []).filter(Boolean); return bloques.length ? Object.assign({ id, t, d, bloques, notas: [], metodo: [] }, x || {}) : null; };
const pdfcNota = (k, marca, txt) => ({ k, marca, txt });

// ---- Ensamblado común: cabecera + apartados elegidos (con sus notas, una sola vez) + criterios + metodología detallada + observaciones ----
// cab = {tipo, titulo, sub[], meta[], corto} · aps = apartados con contenido · opc = {sec:{id:bool}, nivel:'resumido'|'detallado', metodo, obs, criterios[], metodoGlobal[]}
// Cada apartado va precedido de un marcador {t:'ap', n, clase} (la capa 06b decide los saltos de página: 'principal' empieza en página nueva, 'breve' aprovecha el hueco, 'fluye' nunca salta).
// El modelo sigue siendo una lista plana de bloques (los marcadores no dibujan nada).
function pdfcEnsambla(cab, aps, opc) {
  opc = opc || {};
  const usados = new Set(), B = [], elegidos = aps.filter(a => a && (!opc.sec || opc.sec[a.id])), metodo = [];
  elegidos.forEach(a => {
    const marca = { t: 'ap', n: 0, clase: a.clase || PDFC_CLASE[a.id] || 'breve', id: a.id }, i0 = B.length;
    B.push(marca);
    if (!a.sinTitulo) B.push({ t: 'sec', titulo: a.t, sig: a.sig });
    a.bloques.forEach(b => B.push(b));
    (a.notas || []).forEach(n => { if (!n || !String(n.txt || '').trim() || usados.has(n.k)) return; usados.add(n.k); B.push({ t: 'nota', marca: n.marca, txt: String(n.txt).trim() }); });
    marca.n = B.length - i0 - 1;
    (a.metodo || []).forEach(t => metodo.push(t));
  });
  if (elegidos.length) (opc.criterios || []).forEach(n => { if (n && !usados.has(n.k)) { usados.add(n.k); B.push({ t: 'nota', marca: n.marca || '', txt: n.txt }); } });
  if (opc.metodo && (metodo.length || (opc.metodoGlobal || []).length)) {
    const m = { t: 'ap', n: 0, clase: 'fluye', id: 'metodo' }, i0 = B.length;
    B.push(m, { t: 'sec', titulo: 'Metodología', sig: 0 });
    (opc.metodoGlobal || []).concat(metodo).forEach(t => B.push({ t: 'metodo', txt: t }));
    m.n = B.length - i0 - 1;
  }
  const obs = String(opc.obs || '').trim();
  if (obs) { B.push({ t: 'ap', n: 2, clase: 'fluye', id: 'obs' }, { t: 'sec', titulo: 'Observaciones', sig: 0 }, { t: 'texto', txt: obs }); }
  return Object.assign({ version: 2, bloques: B, apartados: elegidos.map(a => a.id), observaciones: obs, metodoDetallado: !!opc.metodo, nivel: opc.nivel == 'resumido' ? 'resumido' : 'detallado' }, cab);
}
// Cómo se reparte cada apartado en las páginas: 'principal' empieza página nueva (salvo que quede casi toda la página libre); 'breve' va junto al anterior si cabe entero; 'fluye' nunca provoca salto
const PDFC_CLASE = { evolucion: 'principal', anotaciones: 'principal', tests: 'principal', ejercicio: 'principal', tipo: 'principal', dias: 'principal', pac: 'principal', tes: 'principal', evo: 'principal' };
const pdfcPerLim = per => { try { const r = infPeriodo(per); return !!(r.ok && !r.sin && (r.from || r.to)); } catch (e) { return false; } };
const pdfcNorm = s => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
// Decimales necesarios (0-2) para escribir todos los valores de una fila con el mismo número de decimales
function pdfcDec(vals) {
  let d = 0;
  vals.forEach(v => { if (typeof v != 'number' || !isFinite(v)) return; const r = Math.round(v * 100) / 100; if (Math.abs(r * 10 - Math.round(r * 10)) > 1e-9) d = 2; else if (Math.abs(r - Math.round(r)) > 1e-9) d = Math.max(d, 1); });
  return d;
}
const pdfcSg = (x, d, u) => (x > 0 ? '+' : x < 0 ? '−' : '') + pdfcN(Math.abs(x), d) + (u ? (u == '%' ? ' pp' : ' ' + u) : '');
// «Matriz longitudinal»: una fila por variable y una columna por fecha (cada registro es una columna: varios intentos el mismo día se muestran por separado, sin elegir ni promediar).
// G = {cols:[{k, date, origen}], filas:[{t, u, vals:{colK: número}}]} · det = detallado · → {bloques, repetidos (hay fechas repetidas), recortada (se muestran solo la primera y la última fecha)}
function pdfcMatriz(G, det, conOrigen) {
  let cols = G.cols.slice(), recortada = false;
  const fechas = [...new Set(cols.map(c => c.date))];
  if (!det && fechas.length > 2) { const a = fechas[0], z = fechas[fechas.length - 1]; cols = cols.filter(c => c.date == a || c.date == z); recortada = true; }
  const cuenta = {}; G.cols.forEach(c => { cuenta[c.date] = (cuenta[c.date] || 0) + 1; });
  const idx = {}, lab = c => { const rep = cuenta[c.date] > 1; if (rep) idx[c.date] = (idx[c.date] || 0) + 1; return pdfcF(c.date, false) + (rep ? ' (' + idx[c.date] + ')' : '') + '\n' + c.date.slice(0, 4); };
  const origenes = [...new Set(cols.map(c => c.origen).filter(Boolean))], multi = origenes.length > 1 && conOrigen !== false;
  const corto = o => /^vinculado a /i.test(o) ? o.replace(/^vinculado a /i, '').replace(/[«»]/g, '') : /general/i.test(o) ? 'General' : o;
  const cab = cols.map(c => ({ c, t: lab(c) + (multi ? '\n' + (corto(c.origen).length > 12 ? corto(c.origen).slice(0, 11) + '…' : corto(c.origen)) : '') }));
  const prim = cols[0], ult = cols[cols.length - 1];
  const cambioOk = cols.length >= 2 && prim.date != ult.date && cuenta[prim.date] == 1 && cuenta[ult.date] == 1;   // con varios intentos en la primera o la última fecha no se elige uno
  const MAXC = 6, nT = Math.ceil(cab.length / MAXC), POR = Math.ceil(cab.length / nT), trozos = []; for (let i = 0; i < cab.length; i += POR) trozos.push(cab.slice(i, i + POR));   // trozos de tamaño parecido (nunca una columna suelta)
  const bloques = [];
  trozos.forEach((tr, ti) => {
    const ultimo = ti == trozos.length - 1, conCambio = cambioOk && ultimo;
    const columnas = [{ t: 'Variable', w: 3.4 }].concat(tr.map(x => ({ t: x.t, w: 1.25, a: 'r' }))).concat(conCambio ? [{ t: 'Cambio', w: 1.5, a: 'r', b: true }] : []);
    const filas = G.filas.map(f => {
      const d = pdfcDec(cols.map(c => f.vals[c.k]));
      const cel = tr.map(x => typeof f.vals[x.c.k] == 'number' ? pdfcN(f.vals[x.c.k], d) : '—');
      const cam = conCambio ? (typeof f.vals[prim.k] == 'number' && typeof f.vals[ult.k] == 'number' ? pdfcSg(f.vals[ult.k] - f.vals[prim.k], d, f.u) : '—') : null;
      return [f.t + (f.u ? ' (' + f.u + ')' : '')].concat(cel).concat(conCambio ? [cam] : []);
    });
    bloques.push({ t: 'tabla', cols: columnas, filas });
  });
  return { bloques, repetidos: Object.values(cuenta).some(n => n > 1), recortada, nCols: cols.length, fechas: fechas.length, origenes };
}
// Una serie por fila para una gráfica de evolución de un grupo de tests (puntos en su fecha real; varios intentos el mismo día son varios puntos)
function pdfcSeriesMatriz(G, ids) {
  return ids.map(id => { const f = G.filas.find(x => x.rid == id); return f ? { n: f.t, pts: G.cols.filter(c => typeof f.vals[c.k] == 'number').map(c => ({ x: pdfcDiaN(c.date), y: f.vals[c.k] })).filter(p => isFinite(p.x)) } : null; }).filter(s => s && s.pts.length);
}
// Título de test y fila de cada variable (agrupa por tipo de test, protocolo y variable). Un test nuevo del registro común cae en el caso general sin tocar nada.
function pdfcGrupoTest(r, v) {
  const vid = String(v.vid || '');
  if (vid.startsWith('dm:') && v.pr) { const rid = vid.split('|').pop(); return { gk: 'Dinamometría · ' + v.pr, test: 'Dinamometría', sub: v.pr, rid, fila: String(v.variable).replace(v.pr + ' · ', '').replace(/^./, c => c.toUpperCase()) }; }
  const m = /^s:([a-z]+)\|(.+)$/.exec(vid);
  if (m) {
    const key = m[2], mod = /^cajón/i.test(key) ? 'Drop jump · ' + key : key, fila = String(v.variable).replace(new RegExp('\\s*·?\\s*' + key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$'), '') || v.variable;
    return { gk: 'Salto · ' + mod, test: 'Salto', sub: mod, rid: m[1], fila };
  }
  return { gk: r.test || 'Test', test: r.test || 'Test', sub: '', rid: vid || v.variable, fila: v.variable };
}
// Etiquetas de lesión / procedencia que NUNCA dependen solo del nombre visible: se agrupa y se compara siempre por el id de la lesión; si dos lesiones DISTINTAS se llaman igual
// se les añade su fecha de inicio (o un número si tampoco eso las distingue) para que el lector pueda diferenciarlas. items = [{id, nom, ini}] (id '' = sin lesión / evaluación general)
// → Map id → texto (sin comillas), en el orden de aparición. `general` = texto del id ''.
function pdfcEtiquetas(items, general) {
  const U = [], vis = new Set(); items.forEach(i => { const id = i.id || ''; if (!vis.has(id)) { vis.add(id); U.push({ id, nom: i.nom || 'Lesión', ini: i.ini || '' }); } });
  const cuenta = {}; U.filter(i => i.id).forEach(i => { cuenta[i.nom] = (cuenta[i.nom] || 0) + 1; });
  const et = new Map(), usados = {};
  if (vis.has('')) usados[general || 'Evaluación general'] = 1;   // ninguna lesión puede acabar con el mismo texto que la procedencia «general»
  U.forEach(i => {
    if (!i.id) { et.set('', general || 'Evaluación general'); return; }
    let t = i.nom;
    if (cuenta[i.nom] > 1) t += i.ini ? ' (inicio ' + pdfcF(i.ini) + ')' : '';
    // etiquetas SIEMPRE únicas: con 3 o más lesiones idénticas (mismo nombre y fecha de inicio) se numeran 2.ª, 3.ª… y se comprueba cada candidata contra todas las ya usadas
    const base = t; let n = 1; while (usados[t]) { n++; t = base + ' (n.º ' + n + ')'; }
    usados[t] = 1; et.set(i.id, t);
  });
  return et;
}
const PDFC_GRAF_TEST = { dinamo: [{ ids: ['fi', 'fd'], t: 'Fuerza izquierda y derecha (N)', det: false, zero: true }, { ids: ['as'], t: 'Asimetría (%)', det: true, zero: true }], salto: [{ ids: ['h'], t: 'Altura (cm)', det: true, zero: false }] };
// → bloques + notas de todo el apartado de tests
// Procedencia (evaluación general o lesión, SIEMPRE por el id de la lesión): cada tabla, gráfica y cambio longitudinal corresponde a UNA sola procedencia y a un protocolo compatible
// (grupo = test + protocolo + procedencia); nunca se calcula una variación ni se une con una línea entre procedencias distintas. Con una sola procedencia se dice una vez al principio del apartado;
// con varias, cada tabla lleva la suya. Los registros sin variables calculables no desaparecen: se rotulan al final («Sin resultados calculables» o, si hay datos no válidos, «Error de cálculo»).
function pdfcTestsBloques(s, det) {
  const grupos = new Map(), B = [], N = [], K = Object.keys(TESTREG), vacios = [], gOrd = new Map();
  const pid = x => x.lid || '';
  const ET = pdfcEtiquetas(s.registros.map(r => ({ id: pid(r), nom: r.lnom, ini: r.lini })).concat(s.indices.map(i => ({ id: i.lesion || '', nom: i.lnom, ini: i.lini }))), 'Evaluación general');
  const fIni = {}; s.registros.forEach(r => { if (pid(r) && r.lini) fIni[pid(r)] = r.lini; }); s.indices.forEach(i => { if (i.lesion && i.lini) fIni[i.lesion] = i.lini; });
  const pOrd = [...ET.keys()].sort((a, b) => (a == '' ? -1 : b == '' ? 1 : (fIni[a] || '9999').localeCompare(fIni[b] || '9999') || ET.get(a).localeCompare(ET.get(b), 'es'))), multi = pOrd.length > 1, pIdx = id => pOrd.indexOf(id);
  const rot = id => id ? '«' + ET.get(id) + '»' : ET.get('');
  s.registros.forEach(r => {
    if (!r.variables.length) vacios.push(r);
    r.variables.forEach(v => {
      const g = pdfcGrupoTest(r, v), gk = g.gk + '\u0001' + pid(r);
      if (!gOrd.has(g.gk)) gOrd.set(g.gk, gOrd.size);
      let G = grupos.get(gk); if (!G) { G = { gk: g.gk, pid: pid(r), test: g.test, sub: g.sub, kind: r.kind, cols: [], filas: [] }; grupos.set(gk, G); }
      if (!G.cols.some(c => c.k == r.id)) G.cols.push({ k: r.id, date: r.date, origen: '' });
      const nm = g.fila + '|' + (v.unidad || ''); let f = G.filas.find(x => x.nm == nm);
      if (!f) { f = { nm, t: g.fila, u: v.unidad || '', rid: g.rid, vals: {} }; G.filas.push(f); }
      if (typeof v.valor == 'number') f.vals[r.id] = v.valor;   // un valor ausente no se convierte en 0; el 0 medido sí es un valor
    });
  });
  const lista = [...grupos.values()].sort((a, b) => K.indexOf(a.kind) - K.indexOf(b.kind) || gOrd.get(a.gk) - gOrd.get(b.gk) || pIdx(a.pid) - pIdx(b.pid));
  let rep = false, rec = false;
  if (!multi && pOrd.length) {   // una sola procedencia: se dice una vez (y no en cada tabla)
    const id = pOrd[0], ini = id ? (s.registros.find(r => pid(r) == id && r.lini) || s.indices.find(i => i.lesion == id && i.lini) || {}) : {}, fi = ini.lini || '';
    B.push({ t: 'texto', txt: id ? 'Procedencia de los resultados: vinculados a la lesión ' + rot(id) + (fi ? ', iniciada el ' + pdfcF(fi) : '') + '.' : 'Procedencia de los resultados: evaluación general (sin lesión vinculada).', sz: 9.2, col: PDFI.col.pizarra });
  }
  lista.forEach(G => {
    G.cols.sort((a, b) => a.date.localeCompare(b.date) || String(a.k).localeCompare(String(b.k), 'es', { numeric: true }));   // numérico: «r2» antes que «r10»
    const M = pdfcMatriz(G, det, false); rep = rep || M.repetidos; rec = rec || M.recortada;
    B.push({ t: 'gr', n: 2 });
    B.push({ t: 'tit', titulo: G.gk + (multi ? '  ·  ' + rot(G.pid) : '') });
    M.bloques.forEach((b, i) => { if (i == 1) B.push({ t: 'gr', n: 1 }); B.push(b); });
    (PDFC_GRAF_TEST[G.kind] || []).filter(c => det || !c.det).forEach(c => {
      const series = pdfcSeriesMatriz(G, c.ids), xs = series.flatMap(q => q.pts.map(p => p.x)), nf = new Set(xs).size;
      if (!series.length || nf < 3) return;   // con menos de tres fechas la tabla ya lo dice todo
      const x0 = Math.min(...xs), x1 = Math.max(...xs);
      B.push({ t: 'gr', n: 2 }, { t: 'tit', titulo: c.t + (multi ? '  ·  ' + rot(G.pid) : '') }, { t: 'lineas', series, xmin: x0, xmax: x1, ticksX: pdfcTicks(x0, x1), leyenda: series.length > 1, h: 46, zero: c.zero });
    });
  });
  if (s.indices.length) {   // índices por sesión: una tabla por procedencia (nunca un cambio entre procedencias)
    const por = new Map(); s.indices.forEach(i => { const id = i.lesion || ''; (por.get(id) || por.set(id, []).get(id)).push(i); });
    [...por.keys()].sort((a, b) => pIdx(a) - pIdx(b)).forEach(id => {
      const G = { cols: [], filas: [] };
      por.get(id).forEach(i => {
        if (!G.cols.some(c => c.k == i.date)) G.cols.push({ k: i.date, date: i.date, origen: '' });
        let f = G.filas.find(x => x.t == i.indice); if (!f) { f = { t: i.indice, u: i.unidad || '', rid: i.indice, vals: {} }; G.filas.push(f); }
        f.vals[i.date] = i.valor;
      });
      G.cols.sort((a, b) => a.date.localeCompare(b.date));
      const M = pdfcMatriz(G, det, false); rep = rep || M.repetidos; rec = rec || M.recortada;
      B.push({ t: 'gr', n: 2 }, { t: 'tit', titulo: 'Salto · Índices calculados por sesión' + (multi ? '  ·  ' + rot(id) : '') }); M.bloques.forEach(b => B.push(b));
    });
  }
  // registros seleccionados sin variables calculables: se conservan (fecha, test y procedencia) y no entran en ninguna tabla de valores, gráfica ni cambio
  let hayErr = false;
  if (vacios.length) {
    let V = vacios.slice();
    if (!det) {   // resumido: mismo criterio temporal que las tablas (primera y última fecha evaluada de cada test y procedencia, contando todos sus registros)
      const fe = {}; s.registros.forEach(r => { const k = r.kind + '|' + pid(r); (fe[k] = fe[k] || new Set()).add(r.date); });
      V = V.filter(r => { const f = [...fe[r.kind + '|' + pid(r)]].sort(); return r.date == f[0] || r.date == f[f.length - 1]; });
      if (V.length < vacios.length) rec = true;
    }
    V.sort((a, b) => a.date.localeCompare(b.date) || a.kind.localeCompare(b.kind) || String(a.id).localeCompare(String(b.id)));
    if (V.length) {
      hayErr = V.some(r => r.estado == 'error');
      const cols = [{ t: 'Fecha', w: 1.7 }, { t: 'Test', w: 2 }].concat(multi ? [{ t: 'Procedencia', w: 2.8 }] : []).concat([{ t: 'Estado', w: multi ? 4.2 : 6 }]);
      B.push({ t: 'gr', n: 2 }, { t: 'tit', titulo: 'Registros sin resultados calculables' },
        { t: 'tabla', cols, filas: V.map(r => [pdfcF(r.date), r.test].concat(multi ? [rot(pid(r))] : []).concat([r.estado == 'error' ? 'Error de cálculo' + (r.motivo ? ': ' + r.motivo : '') : 'Sin resultados calculables'])) });
      N.push(pdfcNota('sinres', '', 'Estos registros se conservan con su fecha y procedencia, pero no entran en ninguna tabla de valores, gráfica ni cambio. Un valor ausente nunca se cuenta como 0.' + (hayErr ? ' «Error de cálculo» indica datos escritos pero no válidos; no es lo mismo que no tener resultados.' : '')));
    }
  }
  if (multi) N.push(pdfcNota('proc', '', 'Cada tabla, gráfica y cambio corresponde a una sola procedencia (evaluación general o una lesión concreta): no se comparan resultados de procedencias distintas.'));
  if (rep) N.push(pdfcNota('intentos', '', 'Varios registros el mismo día: se muestran por separado, sin elegir uno ni promediarlos. No se calcula cambio si la primera o la última fecha tiene varios.'));
  if (rec) N.push(pdfcNota('recorte', '', 'Informe resumido: se muestran la primera y la última fecha evaluada; el detalle completo está en el informe detallado.'));
  return { B, N };
}

// ============================================================ INDIVIDUALES ============================================================
const PDFC_IND_METODO = {
  historial: ['Días acumulados: suma de los días de cada lesión (cada una es un proceso independiente; si dos coinciden en el tiempo, esos días cuentan en las dos).',
    'Días efectivos: días naturales del paciente en baja o en seguimiento; cada día cuenta una sola vez, aunque tenga varias lesiones abiertas. Los días de baja y de seguimiento pueden coincidir.'],
  resumen: ['La gravedad solo se define en lesiones con alta y fechas fiables, según los días acumulados en Baja: leve 0, mínima 1-3, ligera 4-7, moderada 8-28, severa más de 28. Las lesiones abiertas no tienen gravedad definitiva.'],
  evolucion: ['Inicial y último son la primera y la última medición del periodo en cada lesión y variable; la variación es una resta entre ambas, sin valoración. Las variables con distinta unidad no se mezclan, y las mediciones registradas con nombres distintos se consideran variables distintas (no se unen por parecido). Cada lesión se identifica por su registro, aunque otra se llame igual.'],
  tests: ['Los resultados se agrupan por test, protocolo y variable; cada columna es un registro guardado, tal como se registró, sin compararlo con otros pacientes. Con varios registros el mismo día se muestran todos. El cambio es la resta entre el primer y el último registro, y la asimetría se expresa en puntos porcentuales (pp). Los índices por sesión se calculan con el mejor salto de cada modalidad del día y dentro de cada procedencia (evaluación general o cada lesión). Los cambios y las gráficas comparan solo resultados de la misma procedencia y protocolo; la lesión se identifica por su registro y no solo por su nombre. Los registros sin variables calculables se muestran aparte, sin valores inventados.'],
  ejercicio: ['Solo se muestra lo prescrito (rutinas y planes asignados). Fisio OS no registra el entrenamiento realizado, por lo que no se puede afirmar que se cumpliera.']
};
// Nota de duraciones: solo habla de lo que hay (las lesiones abiertas se cuentan hasta la fecha de emisión únicamente si existen)
const pdfcNotaDur = les => pdfcNota('dur-nat', '', 'Duraciones en días naturales' + (les.some(l => !l.closed) ? '; las lesiones abiertas se cuentan hasta la fecha de emisión' : '') + '.');
// Criterio temporal: solo si el periodo está limitado y solo para lo que aparece en el documento
function pdfcCriterioInd(cfg, ids) {
  const r = infPeriodo(cfg.per);
  if (!r.ok || r.sin || (!r.from && !r.to)) return null;
  const has = L => L.some(i => ids.includes(i)), P = [], reg = [];
  if (has(['resumen', 'historial', 'objetivos'])) P.push('las lesiones entran por su fecha de inicio');
  if (has(['evolucion'])) reg.push('las mediciones');
  if (has(['anotaciones'])) reg.push('las anotaciones');
  if (has(['tests'])) reg.push('los tests');
  if (reg.length) P.push(reg.length > 1 ? reg.slice(0, -1).join(', ') + ' y ' + reg[reg.length - 1] + ', por su fecha de registro' : reg[0] + ', por su fecha de registro');
  if (has(['ejercicio'])) P.push('las rutinas y planes, por la fecha real de cada sesión (sin las futuras)');
  return P.length ? pdfcNota('crit-ind', '', 'Periodo: ' + P.join('; ') + '.') : null;
}
function pdfcIndApartados(R, det) {
  det = det !== false;
  const aps = [], S = id => R.secciones.find(s => s.id == id);
  const sec = (id, f) => { const s = S(id); if (!s) return; const a = f(s); if (a) aps.push(Object.assign(a, { metodo: PDFC_IND_METODO[id] || [] })); };
  const tFecha = iso => iso ? pdfcF(iso) : '—';

  sec('resumen', s => {
    const B = [];
    s.lesiones.forEach(l => {
      const tit = pdfcNorm(l.nombre), g = [];
      g.push({ t: 'lesion', titulo: l.nombre, pill: { t: l.estadoN, estado: PDFC_EST[l.estado] }, sub: l.dx ? 'Diagnóstico registrado: ' + l.dx : '' });
      const k = [{ t: 'Inicio', v: l.opened ? pdfcF(l.opened, false) : 'Sin fecha', s: l.opened ? l.opened.slice(0, 4) : '' }];
      if (l.dur) {
        k.push({ t: 'Días en baja', v: pdfcN(l.dur.baja) }, { t: 'Días en seguimiento', v: pdfcN(l.dur.seg) });
        k.push(l.closed ? { t: 'Alta', v: pdfcF(l.closed, false), s: l.closed.slice(0, 4) } : { t: 'Duración del proceso', v: pdfcN(l.dur.crono) });
      }
      g.push({ t: 'kpis', items: k, por: k.length });
      const nz = x => x && x != 'Sin clasificar' ? x : '';
      // zona y lado solo si no están ya dichos en el título de la lesión
      const zonas = l.zonas.filter(z => !pdfcNorm(z).split(/[^a-z0-9]+/).filter(w => w.length > 2).every(w => tit.includes(w)));
      const lado = l.lado && l.lado != 'Sin registrar' && !tit.includes(pdfcNorm(l.lado).slice(0, -1)) ? l.lado : '';
      const pares = [['Tipo', nz(l.tipo)], ['Acción', nz(l.accion)]];
      if (det) pares.unshift(['Zonas', zonas.join(', ')], ['Lado', lado]);
      if (det) pares.push(['Contacto', nz(l.contacto)], ['Momento', nz(l.momento)]);
      pares.push(['Recaída', l.recaida ? (l.recaida.de ? 'De: ' + l.recaida.de.nombre + (l.recaida.de.opened ? ' (' + pdfcF(l.recaida.de.opened) + ')' : '') : 'Lesión anterior sin vincular') : '']);
      g.push({ t: 'kv', pares });
      if (l.gravedad) g.push({ t: 'texto', txt: 'Gravedad (por días en baja): ' + l.gravedad + '.', sz: 9.2, col: PDFI.col.pizarra });
      if (!l.fiable) g.push({ t: 'texto', txt: 'No se calculan duraciones ni gravedad de esta lesión: sus fechas faltan o son incoherentes.', sz: 9, col: PDFI.col.pizarra });
      B.push({ t: 'gr', n: g.length }); g.forEach(b => B.push(b));
    });
    const a = pdfcAp('resumen', 'Resumen clínico', 'Datos de cada lesión', B, { sinTitulo: true });
    if (a && s.lesiones.some(l => l.dur)) a.notas.push(pdfcNotaDur(s.lesiones));
    return a;
  });

  sec('historial', s => {
    const r = s.resumen, B = [];
    B.push({ t: 'tabla', cols: [{ t: 'Lesión', w: 3 }, { t: 'Inicio', w: 1.5 }, { t: 'Alta', w: 1.5 }, { t: 'Estado', w: 1.6 }, { t: 'Baja', w: 1, a: 'r' }, { t: 'Seguim.', w: 1.1, a: 'r' }, { t: 'Total', w: 1, a: 'r' }, { t: 'Gravedad', w: 1.4 }],
      filas: s.filas.map(f => [f.nombre + (f.rel ? ' (recaída)' : ''), tFecha(f.opened), f.closed ? tFecha(f.closed) : '—', f.estadoN, f.dur ? pdfcN(f.dur.baja) : '—', f.dur ? pdfcN(f.dur.seg) : '—', f.dur ? pdfcN(f.dur.crono) : '—', f.gravedad || '—']) });
    if (r.fiables) B.push({ t: 'kpis', items: [{ t: 'Lesiones', v: pdfcN(r.lesiones), s: pdfcPl(r.recaidas, 'recaída', 'recaídas') }, { t: 'Días de baja*', v: pdfcN(r.efectivo.baja), s: 'efectivos' }, { t: 'Días de seguimiento*', v: pdfcN(r.efectivo.seg), s: 'efectivos' }, { t: 'Proceso abierto*', v: pdfcN(r.efectivo.abierto), s: 'efectivos' }] });
    const a = pdfcAp('historial', 'Historial de lesiones', 'Lesiones con su estado y duración', B);
    if (a) {
      a.notas.push(pdfcNotaDur(s.filas));
      if (r.fiables) a.notas.push(pdfcNota('efectivos', '*', 'Días efectivos: sin duplicar los días dentro del paciente; la baja y el seguimiento pueden coincidir.'));
      if (r.noFiables) a.notas.push(pdfcNota('nofiables', '', pdfcPl(r.noFiables, 'lesión sin duraciones', 'lesiones sin duraciones') + ' por tener fechas ausentes o incoherentes.'));
    }
    return a;
  });

  sec('evolucion', s => {
    const B = [], unicos = [], varias = new Set(s.variables.flatMap(v => v.grupos.map(g => g.les))).size > 1;
    // la lesión se identifica por su id; el nombre solo se muestra (con la fecha de inicio si dos lesiones distintas se llaman igual)
    const ET = pdfcEtiquetas(s.variables.flatMap(v => v.grupos.map(g => ({ id: g.les || '', nom: g.lesN, ini: g.lesIni }))), 'Sin lesión'), lb = g => ET.get(g.les || '') || g.lesN || 'Sin lesión';
    let repetidasEv = false;
    s.variables.forEach(v => {
      const eva = v.tipo == 'eva', u = eva ? '' : (v.z.u || ''), sg = x => (x > 0 ? '+' : x < 0 ? '−' : '') + prFn(Math.abs(x)) + (u ? ' ' + u : '');
      const multi = v.grupos.filter(g => g.n >= 2), solos = v.grupos.filter(g => g.n < 2);
      solos.forEach(g => unicos.push({ v, g }));
      if (!multi.length) return;
      const por = new Map(); v.puntos.forEach(p => { const k = p.les || ''; (por.get(k) || por.set(k, []).get(k)).push(p); });
      const series = multi.map(g => ({ n: lb(g), pts: (por.get(g.les || '') || []).map(p => ({ x: pdfcDiaN(p.d), y: p.v })).filter(p => isFinite(p.x)) })).filter(q => q.pts.length >= 2);
      if (!series.length) return;
      const xs = series.flatMap(q => q.pts.map(p => p.x)), x0 = Math.min(...xs), x1 = Math.max(...xs);
      const gr = [{ t: 'tit', titulo: v.titulo }, Object.assign({ t: 'lineas', series, xmin: x0, xmax: x1, ticksX: pdfcTicks(x0, x1), leyenda: series.length > 1, h: 50 }, eva ? { ymin: 0, ymax: 10, ticksY: [0, 2, 4, 6, 8, 10] } : { zero: false })];
      if (multi.length == 1) {
        const g = multi[0];
        gr.push({ t: 'kpis', items: [{ t: 'Inicial', v: infiFmtV(v.z, g.inicial.v), s: pdfcF(g.inicial.d) }, { t: 'Último', v: infiFmtV(v.z, g.ultimo.v), s: pdfcF(g.ultimo.d) }, { t: 'Variación', v: g.cambio == null ? '—' : sg(g.cambio), s: pdfcPl(g.n, 'registro', 'registros') }], por: 3 });
      } else {
        gr.push({ t: 'tabla', cols: [{ t: 'Lesión', w: 2.6 }, { t: 'Inicial', w: 2 }, { t: 'Último', w: 2 }, { t: 'Variación', w: 1.3, a: 'r' }, { t: 'Regist.', w: 1.1, a: 'r' }],
          filas: multi.map(g => [lb(g), infiFmtV(v.z, g.inicial.v) + ' · ' + pdfcF(g.inicial.d), infiFmtV(v.z, g.ultimo.v) + ' · ' + pdfcF(g.ultimo.d), g.cambio == null ? '—' : sg(g.cambio), pdfcN(g.n)]) });
      }
      B.push({ t: 'gr', n: gr.length }); gr.forEach(b => B.push(b));
      if (det && (multi.length > 1 || multi[0].n > 3)) {   // detallado: todas (con 2-3 puntos la gráfica y las tarjetas ya lo dicen todo) las mediciones, una columna por fecha (cada medición es una columna; no se promedia nada)
        // Una columna por fecha y por «orden dentro de la lesión»: dos lesiones con una medición cada una el mismo día comparten columna (cada valor en la fila de SU lesión);
        // varias mediciones de la MISMA lesión el mismo día son columnas distintas (1), (2)… sin elegir ni promediar. La clave no depende del índice de la medición ni del nombre de la lesión.
        const G = { cols: [], filas: [] }, vistas = new Set();
        multi.forEach(g => {
          const f = { t: lb(g), u: '', vals: {} }, orden = {};
          (por.get(g.les || '') || []).forEach(p => { const j = orden[p.d] || 0; orden[p.d] = j + 1; const k = p.d + '#' + j; if (!vistas.has(k)) { vistas.add(k); G.cols.push({ k, date: p.d, origen: '', j }); } f.vals[k] = p.v; });
          G.filas.push(f);
        });
        G.cols.sort((a, b) => a.date.localeCompare(b.date) || a.j - b.j);   // el orden dentro del día es NUMÉRICO (la medición 10 va después de la 2, no antes)
        const M = pdfcMatriz(G, true); repetidasEv = repetidasEv || M.repetidos; M.bloques.forEach(b => { b.cols[0].t = multi.length > 1 ? 'Lesión' : 'Todas las mediciones' + (u ? ' (' + u + ')' : ''); b.cols = b.cols.filter(c => c.t != 'Cambio'); b.filas = b.filas.map(f => f.slice(0, b.cols.length)); B.push(b); });
      }
    });
    if (unicos.length) {
      const l1 = new Set(unicos.map(x => x.g.les || '')).size > 1 || varias;
      B.push({ t: 'tit', titulo: 'Mediciones con un único registro' });
      B.push({ t: 'tabla', cols: [{ t: 'Variable', w: 3.2 }].concat(l1 ? [{ t: 'Lesión', w: 2.4 }] : []).concat([{ t: 'Valor', w: 1.4, a: 'r', b: true }, { t: 'Fecha', w: 1.4 }]),
        filas: unicos.map(({ v, g }) => [v.titulo.replace(/\s*\([^)]*\)\s*$/, '')].concat(l1 ? [lb(g)] : []).concat([infiFmtV(v.z, g.inicial.v), pdfcF(g.inicial.d)])) });
    }
    const a = pdfcAp('evolucion', 'Evolución clínica', 'Dolor y mediciones', B, { clase: 'principal' });
    if (a && unicos.length) a.notas.push(pdfcNota('unico', '', 'Con un único registro no se dibuja evolución.'));
    if (a && repetidasEv) a.notas.push(pdfcNota('mismo-dia', '', 'Varias mediciones de una misma lesión el mismo día se muestran por separado, numeradas; no se elige ni se promedia ninguna.'));
    return a;
  });

  sec('anotaciones', s => {
    const lesN = new Set(s.anotaciones.map(a => a.les).filter(Boolean)), una = lesN.size <= 1;
    return pdfcAp('anotaciones', 'Anotaciones clínicas', 'En orden cronológico', s.anotaciones.map(a => {
      const cab = [pdfcF(a.date), a.tipo, una ? '' : a.les].filter(Boolean).join('  ·  ') + (a.eva != null ? '  ·  EVA ' + prFn(a.eva) + '/10' : '');
      return { t: 'anot', cab, txt: a.texto, extra: a.meds.map(m => 'Medición: ' + [m.l, m.s].filter(Boolean).join(' ') + ': ' + prFn(m.v) + (m.u ? ' ' + m.u : '')) };
    }), { clase: 'principal' });
  });

  sec('objetivos', s => {
    const B = [];
    s.lesiones.forEach(l => { B.push({ t: 'gr', n: 2 }, { t: 'tit', titulo: l.nombre + '  ·  ' + l.cumplidos + ' de ' + l.total + ' cumplidos' }, { t: 'check', items: l.objetivos.map(o => ({ t: o.texto, ok: o.cumplido, der: o.cumplido ? (o.fecha ? pdfcF(o.fecha) : 'Cumplido') : 'Pendiente' })) }); });
    return pdfcAp('objetivos', 'Objetivos terapéuticos', 'Estado de cada objetivo', B);
  });

  sec('tests', s => {
    const T = pdfcTestsBloques(s, det), a = pdfcAp('tests', 'Resultados de tests', 'Resultados guardados', T.B, { clase: 'principal' });
    if (a) T.N.forEach(n => a.notas.push(n));
    return a;
  });

  sec('ejercicio', s => {
    const B = [], cols = hay => hay ? [{ t: 'Ejercicio', w: 3.4 }, { t: 'Dosis', w: 3.2 }, { t: 'Nota', w: 2.4 }] : [{ t: 'Ejercicio', w: 3.8 }, { t: 'Dosis', w: 5.2 }];
    const nom = i => (i.num ? i.num + '. ' : '') + i.ejercicio, fila = (i, hay) => hay ? [nom(i), i.dosis, i.nota] : [nom(i), i.dosis];
    const filasDe = (L, hay) => L.flatMap(i => (i.cab ? [{ tit: i.cab }] : []).concat([fila(i, hay)]));   // con bloques, la cabecera de cada bloque va como fila de título
    s.rutinas.forEach(r => {
      B.push({ t: 'tit', titulo: r.nombre + (r.date ? '  ·  asignada el ' + pdfcF(r.date) : '') });
      if (r.nota) B.push({ t: 'texto', txt: r.nota, sz: 9.2, col: PDFI.col.pizarra });
      const hay = r.items.some(i => i.nota); if (r.items.length) B.push({ t: 'tabla', cols: cols(hay), filas: filasDe(r.items, hay) });
    });
    s.planes.forEach(w => {
      B.push({ t: 'tit', titulo: w.nombre + '  ·  semana del ' + pdfcF(w.inicio) + (w.inicioDeducido ? ' (deducida)' : '') });
      if (w.nota) B.push({ t: 'texto', txt: w.nota, sz: 9.2, col: PDFI.col.pizarra });
      const hay = w.dias.some(d => d.items.some(i => i.nota));
      B.push({ t: 'tabla', cols: cols(hay), filas: w.dias.flatMap(d => [{ tit: d.dia + (d.nombre ? '  ·  ' + d.nombre : '') }].concat(filasDe(d.items, hay))) });
    });
    const a = pdfcAp('ejercicio', 'Ejercicio terapéutico', 'Rutinas y planes prescritos', B, { clase: 'principal' });
    if (a) a.notas.push(pdfcNota('prescrito', '', 'Ejercicio prescrito (asignado). Fisio OS no registra lo realizado: no se supone cumplimiento.'));
    return a;
  });
  return aps;
}
// Apartados disponibles + modelo. R = infiInforme(c, cfg, hoy) (misma fuente que la vista previa de Individuales)
function pdfcIndInfo(c, cfg, hoy, det) {
  hoy = hoy || today();
  const R = infiInforme(c, cfg, hoy);
  return { R, ok: R.ok, aviso: R.ok ? '' : (R.avisos[0] || 'El periodo no es válido.'), aps: R.ok ? pdfcIndApartados(R, det) : [] };
}
function pdfcIndTitulo(aps) {
  const ids = aps.map(a => a.id), clin = ids.some(i => ['resumen', 'historial', 'evolucion', 'anotaciones', 'objetivos'].includes(i));
  return clin ? 'Seguimiento clínico' : ids.length == 1 && ids[0] == 'tests' ? 'Resultados de tests' : ids.length == 1 && ids[0] == 'ejercicio' ? 'Ejercicio terapéutico' : ids.includes('tests') ? 'Resultados de tests y ejercicio' : 'Informe individual';
}
function pdfcIndModelo(c, cfg, hoy, opc) {
  hoy = hoy || today(); opc = opc || {};
  const det = opc.nivel != 'resumido', I = pdfcIndInfo(c, cfg, hoy, det), R = I.R;
  if (!I.ok) return { ok: false, aviso: I.aviso };
  const sub = [(c.name || 'Paciente sin nombre') + (c.sport ? '  ·  ' + c.sport : '')];
  if (R.lesiones.modo != 'todas' && R.lesiones.seleccionadas.length) sub.push((R.lesiones.seleccionadas.length == 1 ? 'Lesión: ' : 'Lesiones: ') + R.lesiones.seleccionadas.map(l => l.nombre).join(', '));
  const ids = I.aps.filter(a => !opc.sec || opc.sec[a.id]).map(a => a.id);
  const cab = { tipo: 'Informe individual', titulo: String(opc.titulo || '').trim() || pdfcIndTitulo(I.aps), sub, meta: [pdfcPer(cfg.per), 'Emitido: ' + pdfcF(hoy)], corto: c.name || '' };
  const m = pdfcEnsambla(cab, I.aps, Object.assign({}, opc, { criterios: [pdfcCriterioInd(cfg, ids)], metodoGlobal: [] }));
  m.ok = true; m.avisos = R.avisos.slice();
  return m;
}

// ============================================================ COMPARATIVAS (y pestaña Tests de Colectivos) ============================================================
// X = cmtCtx(...) · crit efectivo. Los mismos bloques para Comparativas y para Colectivos: un solo generador.
function pdfcCmpDatos(X) {
  const E = X.E, R = X.S ? cmtComparacion(X.D, X.S, cmtCritOk(X.S.info, E.crit)) : null;
  return { R, E };
}
function pdfcCmpBloquesRes(R) {
  const sel = R.sel, e = R.estad, u = sel.u || 'sin unidad', f = x => cmtTxt(sel, x);
  const k = [{ t: 'Evaluados', v: e.conResultado + '/' + e.seleccionados, s: 'pacientes' }, { t: 'Media', v: f(e.media), s: u }, { t: 'Mediana', v: f(e.mediana), s: u },
    { t: 'Desv. estándar', v: e.sd == null ? '—' : f(e.sd), s: e.sd == null ? 'hacen falta 2 pacientes' : (sel.u ? sel.u + ' · ' : '') + 'muestral' },
    { t: 'Mínimo', v: f(e.min), s: u }, { t: 'Máximo', v: f(e.max), s: u }];
  if (e.conError) k.push({ t: 'No calculados', v: String(e.conError), s: 'error de cálculo' });
  return [{ t: 'kpis', items: k, por: 4 }];
}
function pdfcCmpBloquesCmp(R, E) {
  const sel = R.sel, F = cmtOrdena(R.filas, E.sort), B = [];
  B.push({ t: 'barras', filas: F.map(f => ({ k: f.nombre, v: f.sin ? null : f.valor, txt: f.error ? 'Error al calcular' : f.sin ? 'Sin resultados' : cmtVal(sel, f.valor) })) });
  const hayProc = F.some(f => f.procs.length), media = R.crit == 'media';
  const cols = [{ t: 'Paciente', w: 3 }, { t: media ? 'Media' : 'Resultado', w: 1.9, a: 'r', b: true }, { t: media ? 'Fechas' : 'Fecha', w: 2.3 }, { t: 'Regist.', w: 1.2, a: 'r' }, { t: 'Días', w: 0.9, a: 'r' }];
  if (hayProc) cols.push({ t: 'Procedencia', w: 2.6 });
  B.push({ t: 'tabla', cols, filas: F.map(f => {
    const fila = [f.nombre, f.error ? 'Error' : f.sin ? 'Sin resultados' : cmtVal(sel, f.valor), f.sin ? '—' : f.desde == f.hasta ? pdfcF(f.hasta) : pdfcF(f.desde) + ' - ' + pdfcF(f.hasta), f.sin ? '—' : String(f.regs), f.sin ? '—' : String(f.dias)];
    if (hayProc) fila.push(f.procs.join(' · ') || '—');
    return fila;
  }) });
  return B;
}
// Criterio en una línea (como en el diseño): qué intento cuenta cada día y con qué se compara; el detalle va a la metodología detallada
function pdfcCmpCriterio(R, X) {
  const dia = X.S.info.dia && X.S.info.dia.t, d = dia == 'max' || dia == 'guia' ? 'mejor intento de cada día' : 'media de los intentos de cada día';
  const c = R.crit == 'ultimo' ? 'el último día evaluado' : R.crit == 'media' ? 'la media del periodo' : 'el mejor resultado del periodo';
  const o = (CMT_ORI.find(x => x[0] == X.E.ori) || CMT_ORI[0])[1].toLowerCase();
  return 'Criterio: ' + d + '; comparación con ' + c + '. Evaluaciones: ' + o + '.';
}
function pdfcCmpNotas(R, X) {
  const err = R.filas.filter(f => f.error).map(f => f.nombre), N = [pdfcNota('cmp-crit', '', pdfcCmpCriterio(R, X))];
  if (R.filas.some(f => f.sin && !f.error)) N.push(pdfcNota('cmp-sin', '', 'Sin resultados: sin tests de esta variable en el periodo (no es un 0).'));
  if (err.length) N.push(pdfcNota('cmp-err', '', 'No se han podido calcular los tests de: ' + err.join(', ') + '. No es lo mismo que no tener resultados: no entran en ninguna cifra.'));
  return N;
}
function pdfcCmpBloquesEvo(ev) {
  const sel = ev.sel, B = [];
  if (!ev.series.length) return B;
  const series = ev.series.map(s => ({ n: s.nombre, pts: s.puntos.map(p => ({ x: p.x, y: p.v })) }));
  B.push({ t: 'lineas', series, xmin: ev.x.min, xmax: ev.x.max, ticksX: pdfcTicks(ev.x.min, ev.x.max), leyenda: true, h: 60, u: sel.u || '', fmtY: null });
  B.push({ t: 'tabla', cols: [{ t: 'Paciente', w: 3 }, { t: 'Inicial', w: 2.4 }, { t: 'Final', w: 2.4 }, { t: 'Cambio', w: 1.5, a: 'r' }, { t: 'Cambio %', w: 1.3, a: 'r' }, { t: 'Días · registros', w: 1.6, a: 'r' }],
    filas: ev.series.map(s => { const c = s.cambio; return [s.nombre, cmtVal(sel, s.inicial.v) + ' · ' + pdfcF(s.inicial.d), cmtVal(sel, s.final.v) + ' · ' + pdfcF(s.final.d), cmtSigno(sel, c.abs, c.uAbs), c.pct == null ? '—' : (c.pct > 0 ? '+' : c.pct < 0 ? '−' : '') + inuN(Math.abs(c.pct), 1) + ' %', s.puntos.length + ' · ' + s.regs]; }) });
  return B;
}
// Apartados de tests: res (resumen estadístico) · cmp (comparación) · evo (evolución, solo Comparativas). → [{ap}]
function pdfcCmpApartados(X, conEvo) {
  const aps = [], { R, E } = pdfcCmpDatos(X);
  if (!X.D.ok || !X.S || !R || !R.ok) return { aps, R, ok: !!(X.D.ok), aviso: !X.D.ok ? X.D.aviso : '' };
  const notas = pdfcCmpNotas(R, X);
  const res = pdfcAp('res', 'Resumen estadístico', 'Evaluados, media, mediana, mínimo, máximo y desviación', pdfcCmpBloquesRes(R));
  const cmp = pdfcAp('cmp', 'Comparación entre pacientes', 'Barras y tabla de resultados', pdfcCmpBloquesCmp(R, E));
  if (cmp) cmp.notas = notas;
  if (res) aps.push(res);
  if (cmp) aps.push(cmp);
  if (conEvo) {
    const ev = cmtEvolucion(X.D, X.S, E.evo.auto ? null : E.evo.ids), a = ev.ok ? pdfcAp('evo', 'Evolución en el tiempo', 'Gráfica por paciente con fechas reales', pdfcCmpBloquesEvo(ev)) : null;
    if (a) {
      const mot = [...new Set(ev.series.map(s => s.cambio.motivo).filter(Boolean))];
      a.notas.push(pdfcNota('evo-crit', '', 'Inicial y final: primer y último día con resultado del periodo.'), pdfcNota('cmp-crit', '', pdfcCmpCriterio(R, X)));   // el criterio sale una sola vez aunque estén marcados los dos apartados
      mot.forEach((t, i) => a.notas.push(pdfcNota('evo-mot' + i, '', t)));
      a.metodo = ['Los puntos están en su fecha real y no se inventan valores en días sin evaluación. La media colectiva por fechas no se muestra.'];
      aps.push(a);
    }
  }
  aps.forEach(a => { a.metodo = (a.metodo || []).concat(a.id == 'res' ? ['Las estadísticas se calculan sobre un valor por paciente (no sobre todos sus intentos). La desviación estándar es muestral (n − 1) y solo existe con 2 o más pacientes. Quien no tiene resultado no entra en ninguna cifra.'] : a.id == 'cmp' ? [R.diaTxt + ' Registros: intentos o tests que intervienen en el cálculo. Días: días distintos con resultado. Ordenar por valor no indica quién rinde mejor: ningún valor se considera «mejor» automáticamente.'] : []); });
  return { aps, R, ok: true, aviso: '' };
}
const pdfcCmpMeta = (X, R) => ({ sel: R.sel });
function pdfcCmpModelo(X, hoy, opc) {
  hoy = hoy || today(); opc = opc || {};
  if (!X.per.ok) return { ok: false, aviso: X.per.aviso };
  const I = pdfcCmpApartados(X, true);
  if (!I.R || !I.R.ok) return { ok: false, aviso: I.aviso || 'No hay resultados de tests para comparar.' };
  const sel = I.R.sel, e = I.R.estad;
  const cab = { tipo: 'Informe comparativo', titulo: String(opc.titulo || '').trim() || (sel.vn + ' · ' + sel.protoN), sub: [pdfcPobl(X.C) + '  ·  ' + pdfcPl(X.n, 'paciente seleccionado', 'pacientes seleccionados')],
    meta: [pdfcPer(X.C.per), I.R.critTxt.replace(/^Resultado del /, '').replace(/ de cada paciente$/, '').replace(/^./, c => c.toUpperCase()), 'Emitido: ' + pdfcF(hoy)], corto: sel.vn };
  const m = pdfcEnsambla(cab, I.aps, Object.assign({}, opc, { criterios: [], metodoGlobal: ['Los tests entran por su fecha de registro; las fechas no reales no se usan. Los valores de una variable se comparan solo si comparten protocolo y unidad.'] }));
  m.ok = true; m.avisos = I.R.avisos.slice();
  return m;
}

// ============================================================ COLECTIVOS ============================================================
const PDFC_AST = 'Días efectivos: sin duplicar los días dentro de cada paciente; la baja y el seguimiento pueden coincidir.';
// M = inmResultados(INF.col, hoy) · R = resultado que se está viendo (infcCubo(M)) · U = INF.cui (pestañas y selectores) · tst = contexto de tests (cmtCtx('col')) o null
function pdfcColApartados(M, R, U, X) {
  const aps = [], g = R.general, d = R.distribucion, du = R.duracion, A = R.avisos, rg = d.regiones, n = g.lesiones;
  const add = a => { if (a) aps.push(a); return a; };

  const kp = [{ t: 'Pacientes', v: pdfcN(g.pacientes), s: pdfcPl(g.conLesion, 'con lesión', 'con lesión') }, { t: 'Lesiones', v: pdfcN(n), s: pdfcPl(g.recaidas, 'recaída', 'recaídas') }, { t: 'Lesiones en baja', v: pdfcN(g.baja), s: 'estado actual' }];
  if (du.lesionesFiables) kp.push({ t: 'Días de baja*', v: pdfcN(du.efectivo.baja), s: 'efectivos' });
  const a1 = add(pdfcAp('kpi', 'Indicadores generales', 'Pacientes, lesiones y días de baja', [{ t: 'kpis', items: kp, por: kp.length }], { sinTitulo: true }));
  if (a1) { if (pdfcPerLim(INF.col.per)) a1.notas.push(pdfcNota('incl', '', 'Lesiones incluidas por fecha de inicio; se cuenta su duración completa hasta el alta o la fecha de emisión.')); if (du.lesionesFiables) a1.notas.push(pdfcNota('efectivos', '*', PDFC_AST)); a1.metodo = ['El estado mostrado es el que tiene hoy cada lesión, no el que tenía al final del periodo.']; }

  if (n) add(pdfcAp('estado', 'Estado actual', 'Baja, seguimiento y alta', [{ t: 'comp', partes: [['Baja', g.baja], ['Seguimiento', g.seguimiento], ['Alta', g.alta]].map(([k, v]) => ({ n: k, v, col: pdfcColEst(k) })) }]));
  if (n) {
    const mm = infcMeses(g.mensual), sum = g.mensual.reduce((s, x) => s + x.n, 0), sinMes = n - sum;
    const a = add(pdfcAp('mes', 'Nuevas lesiones por mes', 'Lesiones según su fecha de inicio', [{ t: 'barras', filas: mm.s.map(x => ({ k: mesTxt(x.mes), v: x.n, txt: String(x.n) })), lw: 34 }]));
    if (a) { a.metodo = ['Recuento de lesiones nuevas por mes según su fecha de inicio; no es una tasa de incidencia.']; a.notas.push(pdfcNota('mes', '', (mm.rec ? 'Se omiten los meses vacíos de los extremos.' : '') + (sinMes > 0 ? ' ' + pdfcPl(sinMes, 'lesión no aparece', 'lesiones no aparecen') + ' por no tener fecha de inicio válida.' : ''))); }
  }
  if (n) add(pdfcAp('tipo', 'Tipo de lesión', 'Distribución por tipo', [{ t: 'barras', filas: d.tipo.map(([k, v]) => ({ k, v, txt: String(v) })) }]));
  if (n && (d.region.length || d.lado.length)) {
    const B = [];
    if (d.region.length) B.push({ t: 'barras', filas: d.region.map(r => ({ k: r.k, v: r.n, txt: r.n + ((r.D || r.I) ? '  (D ' + r.D + ' · I ' + r.I + ')' : '') })), vw: 36 });
    B.push({ t: 'tit', titulo: 'Lateralidad' }); B.push({ t: 'barras', filas: d.lado.map(([k, v]) => ({ k, v, txt: String(v) })) });
    const a = add(pdfcAp('loc', 'Localización anatómica', 'Regiones y lateralidad', B));
    if (a) {
      const t = []; if (rg.solapadas) t.push('Una lesión con zonas en varias regiones cuenta en cada una; por eso las regiones pueden sumar más que las lesiones.'); if (rg.lesionesSinZona) t.push(pdfcPl(rg.lesionesSinZona, 'lesión sin zona marcada', 'lesiones sin zona marcada') + '.');
      if (t.length) a.notas.push(pdfcNota('loc', '', t.join(' '))); a.metodo = ['Cada región une la vista frontal y la posterior de la misma zona. Las barras indican cuántas lesiones hay, no dolor ni gravedad.'];
    }
  }
  const gv = d.gravedad, nAlta = gv.niveles.reduce((s, x) => s + x[1], 0);
  if (nAlta) {
    const a = add(pdfcAp('grav', 'Gravedad de las lesiones con alta', 'Según los días acumulados en baja', [{ t: 'barras', filas: gv.niveles.map(([k, v]) => ({ k, v, txt: String(v) })) }]));
    if (a) { a.notas.push(pdfcNota('grav', '', 'Gravedad según los días acumulados en baja: leve 0, mínima 1-3, ligera 4-7, moderada 8-28, severa más de 28' + (gv.abiertas ? '; ' + pdfcPl(gv.abiertas, 'lesión abierta sin gravedad definitiva', 'lesiones abiertas sin gravedad definitiva') : '') + (gv.sinCalcular ? '; ' + pdfcPl(gv.sinCalcular, 'alta sin fechas fiables', 'altas sin fechas fiables') : '') + '.')); }
  }
  const rc = R.recaidas;
  if (rc.n) {
    const B = [{ t: 'kpis', items: [{ t: 'Recaídas', v: pdfcN(rc.n), s: rc.pct == null ? '' : inuPct(rc.pct) + ' de las lesiones' }, { t: 'Con lesión anterior vinculada', v: pdfcN(rc.vinculadas) }, { t: 'Sin lesión anterior vinculada', v: pdfcN(rc.sinVincular) }], por: 3 }];
    B.push({ t: 'tabla', cols: [{ t: 'Paciente', w: 2.4 }, { t: 'Lesión', w: 2.6 }, { t: 'Lesión anterior', w: 3 }], filas: rc.lista.map(x => [x.paciente, x.nombre || 'Lesión sin nombre', x.prev ? (x.prev.nombre || 'sin nombre') + (x.prev.opened ? ' (' + pdfcF(x.prev.opened) + ')' : '') + (x.prev.enSeleccion ? '' : ' · fuera de la selección') : 'Sin vincular']) });
    const a = add(pdfcAp('rec', 'Recaídas', 'Recaídas y su lesión anterior', B));
    if (a) a.notas.push(pdfcNota('rec', '', 'Una recaída es una lesión marcada como tal en su ficha; la lesión anterior puede quedar fuera del periodo.'));
  }
  if (n) {
    const B = [];
    [['Acción', d.accion], ['Contacto', d.contacto], ['Momento', d.momento]].forEach(([t, rows]) => { if (rows.length) { B.push({ t: 'tit', titulo: t }); B.push({ t: 'barras', filas: rows.map(([k, v]) => ({ k, v, txt: String(v) })) }); } });
    add(pdfcAp('otros', 'Acción, contacto y momento', 'Mecanismo de la lesión', B));
  }
  // duración
  if (du.lesionesFiables) {
    const ac = du.acumulado, ef = du.efectivo;
    const a = add(pdfcAp('dias', 'Días en baja y en seguimiento', 'Acumulados y efectivos', [{ t: 'tabla', cols: [{ t: 'Días naturales', w: 3.4 }, { t: 'Acumulados', w: 1.4, a: 'r' }, { t: 'Efectivos*', w: 1.4, a: 'r', b: true }],
      filas: [['Baja', pdfcN(ac.baja), pdfcN(ef.baja)], ['En seguimiento', pdfcN(ac.seg), pdfcN(ef.seg)], ['Proceso abierto (baja + seguimiento)', pdfcN(ac.abierto), pdfcN(ef.abierto)], ['Baja y seguimiento el mismo día', '—', pdfcN(ef.coincidentes)], ['Duración cronológica (inicio hasta alta u hoy)', pdfcN(ac.crono), '—']] }]));
    if (a) {
      if (pdfcPerLim(INF.col.per)) a.notas.push(pdfcNota('incl', '', 'Lesiones incluidas por fecha de inicio; se cuenta su duración completa hasta el alta o la fecha de emisión.')); a.notas.push(pdfcNota('efectivos', '*', PDFC_AST), pdfcNota('usadas', '', 'Lesiones usadas: ' + du.lesionesFiables + ' de ' + (du.lesionesFiables + du.lesionesNoFiables) + (du.lesionesNoFiables ? '; el resto tiene fechas ausentes o incoherentes.' : '.')));
      a.metodo = ['Los días acumulados suman la duración de cada lesión (procesos independientes). Los días efectivos eliminan fechas duplicadas dentro de cada paciente; los totales colectivos suman los efectivos de cada paciente. La baja y el seguimiento pueden coincidir, por lo que su suma no tiene por qué coincidir con el total efectivo.'];
    }
    const set = INFC_DSET.some(x => x[0] == U.dset) ? U.dset : 'finalizadas', E = du.estadisticas[set], setN = (INFC_DSET.find(x => x[0] == set) || [0, ''])[1];
    if (E.crono.n > 0) {
      const fila = (t, x) => [t, pdfcN(x.n), pdfcN(x.media, 1), pdfcN(x.mediana, 1), pdfcN(x.min, 1), pdfcN(x.max, 1)], F = [fila('Días en baja', E.baja), fila('Días en seguimiento', E.seg), fila('Proceso abierto', E.abierto), fila('Duración cronológica', E.crono)];
      if (set == 'finalizadas') F.push(fila('Tiempo hasta el alta', E.hastaAlta));
      const b = add(pdfcAp('stats', 'Estadísticas de duración · ' + setN.toLowerCase(), 'Media, mediana, mínimo y máximo', [{ t: 'tabla', cols: [{ t: 'Días naturales', w: 3 }, { t: 'n', w: 0.8, a: 'r' }, { t: 'Media', w: 1.2, a: 'r' }, { t: 'Mediana', w: 1.2, a: 'r' }, { t: 'Mín.', w: 1, a: 'r' }, { t: 'Máx.', w: 1, a: 'r' }], filas: F }]));
      if (b) b.notas.push(pdfcNota('stats', '', 'n = lesiones con fechas fiables (' + setN.toLowerCase() + ').' + (set == 'finalizadas' ? ' El tiempo hasta el alta va del inicio al alta.' : '')));
    }
    const m = INFC_DMET.some(x => x[0] == U.dmet) ? U.dmet : 'baja', mN = (INFC_DMET.find(x => x[0] == m) || [0, ''])[1];
    if (du.porTipo.length) {
      const ce = s => s.n ? pdfcN(s.media, 1) + ' (n=' + s.n + ')' : '—';
      const b = add(pdfcAp('tipoDur', 'Duración por tipo de lesión · ' + mN.toLowerCase(), 'Media y mediana por tipo', [{ t: 'tabla', cols: [{ t: 'Tipo', w: 2.4 }, { t: 'Lesiones', w: 1, a: 'r' }, { t: 'Media finalizadas', w: 1.7, a: 'r' }, { t: 'Media abiertas', w: 1.7, a: 'r' }, { t: 'Mediana (todas)', w: 1.5, a: 'r' }],
        filas: du.porTipo.map(t => [t.k, pdfcN(t.lesiones), ce(t.finalizadas[m]), ce(t.abiertas[m]), pdfcN(t.todas[m].mediana, 1)]) }]));
      if (b) b.notas.push(pdfcNota('tipoDur', '', 'Días naturales. Las lesiones finalizadas y las abiertas se separan porque las abiertas siguen creciendo.'));
    }
  }
  if (R.pacientes.length) {
    const F = R.pacientes.map(p => { const f = p.lesionesFiables > 0; return [p.nombre, pdfcN(p.lesiones), pdfcN(p.baja), pdfcN(p.seguimiento), pdfcN(p.alta), pdfcN(p.recaidas), f ? pdfcN(p.acumulado.abierto) : '—', f ? pdfcN(p.efectivo.abierto) : '—', f ? pdfcN(p.efectivo.coincidentes) : '—', pdfcN(p.duracionFinalizadas.hastaAlta.media, 1)]; });
    const a = add(pdfcAp('pac', 'Por paciente', 'Tabla con todos los pacientes', [{ t: 'tabla', sz: 8, cols: [{ t: 'Paciente', w: 3.1 }, { t: 'Les.', w: 0.8, a: 'r' }, { t: 'Baja', w: 0.8, a: 'r' }, { t: 'Seg.', w: 0.8, a: 'r' }, { t: 'Alta', w: 0.8, a: 'r' }, { t: 'Rec.', w: 0.8, a: 'r' }, { t: 'Días acum.*', w: 1.2, a: 'r' }, { t: 'Días efect.*', w: 1.2, a: 'r' }, { t: 'Coinc.*', w: 1.1, a: 'r' }, { t: 'Hasta alta', w: 1.3, a: 'r' }], filas: F }]));
    if (a) { a.notas.push(pdfcNota('efectivos', '*', PDFC_AST), pdfcNota('pac', '', 'Días del proceso abierto (baja + seguimiento). «—» = no se puede calcular (p. ej., paciente sin lesiones). Hasta alta: media en días de las lesiones finalizadas.')); }
  }
  if (X && X.S && X.D.ok) {
    const I = pdfcCmpApartados(X, false);
    if (I.R && I.R.ok) {
      const B = [].concat(pdfcCmpBloquesRes(I.R), [{ t: 'tit', titulo: 'Comparación entre pacientes' }], pdfcCmpBloquesCmp(I.R, X.E));
      const a = add(pdfcAp('tes', 'Tests · ' + I.R.sel.vn + ' · ' + I.R.sel.protoN, 'Comparación del test elegido en la pestaña Tests', B));
      if (a) { a.notas = pdfcCmpNotas(I.R, X); a.metodo = ['Los tests entran por su fecha de registro. Las estadísticas se calculan sobre un valor por paciente; la desviación estándar es muestral (n − 1) y solo existe con 2 o más pacientes.']; }
    }
  }
  return aps;
}
function pdfcColInfo(hoy) {
  hoy = hoy || today();
  const M = inmResultados(INF.col, hoy);
  if (!M.ok) return { ok: false, aviso: M.aviso, aps: [] };
  if (!M.seleccion.n) return { ok: false, aviso: 'Ningún paciente incluido.', aps: [] };
  const R = infcCubo(M), U = INF.cui, X = cmtCtx('col');
  return { ok: true, M, R, aps: pdfcColApartados(M, R, U, X), X };
}
function pdfcColModelo(hoy, opc) {
  hoy = hoy || today(); opc = opc || {};
  const I = pdfcColInfo(hoy);
  if (!I.ok) return { ok: false, aviso: I.aviso };
  const b = I.M.agrupacion.cubos.find(x => x.clave === INF.cui.sel) || null, C = INF.col, ids = I.aps.map(a => a.id), soloTests = ids.length && ids.every(i => i == 'tes');
  const sub = [b ? b.nombre : 'Total global'];
  if (b) sub.push(pdfcPobl(C)); else sub[0] = sub[0] + '  ·  ' + pdfcPobl(C);
  const cab = { tipo: 'Informe colectivo', titulo: String(opc.titulo || '').trim() || (soloTests ? 'Resultados de tests' : 'Resumen de lesiones'), sub, meta: [pdfcPer(C.per), pdfcPl(I.R.poblacion.pacientes, 'paciente', 'pacientes'), 'Emitido: ' + pdfcF(hoy)], corto: b ? b.nombre : 'Total global' };
  const m = pdfcEnsambla(cab, I.aps, Object.assign({}, opc, { criterios: [], metodoGlobal: ['Las lesiones se seleccionan por su fecha de inicio y se cuenta su duración completa (hasta el alta o, si siguen abiertas, hasta la fecha de emisión), aunque el periodo termine antes. El filtro no mide la actividad asistencial durante el periodo.'] }));
  m.ok = true; m.avisos = [];
  return m;
}

// ---- Nombre de archivo y generación ----
const pdfcNombre = (tipo, t) => ('Informe_' + tipo + '_' + t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w\-]+/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '') + '_' + today() + '.pdf';
// modelo → {doc, P, blob}. Síncrono; no toca ni guarda ningún dato.
function pdfcGenera(modelo) { const r = pdfiRender(modelo); return { doc: r.doc, P: r.P, k: r.k }; }
