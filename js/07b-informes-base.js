// Informes · base (bloque 1): selección de pacientes, filtro de actividad, periodo y agrupación.
// Funciones PURAS: solo LEEN `st` (no escriben nada, no tocan la pantalla) y las usarán Colectivos y Comparativas.
// Las selecciones son estado transitorio de pantalla (ver INF en 07c-informes.js); aquí solo se interpretan.

// Configuración inicial de un selector (la crea 07c para Colectivos y para Comparativas):
//   modo    'todos' | 'grupos' | 'manual'
//   grupos  ids de los grupos elegidos (modo 'grupos')
//   manual  ids de los pacientes marcados a mano (modo 'manual'); NO se crea ningún grupo permanente con ellos
//   q       texto de búsqueda de la lista manual
//   act     filtro de actividad: { k:[claves normalizadas], sin:bool }; vacío = todas las actividades
//   per     periodo: { sin:bool (sin limitación temporal), desde:'AAAA-MM-DD'|'', hasta:'AAAA-MM-DD'|'' }
const infCfg = () => ({ modo: 'todos', grupos: [], manual: [], q: '', act: { k: [], sin: false }, per: { sin: true, desde: '', hasta: '' } });

// ¿Qué actividad tiene un paciente? Clave normalizada (sin mayúsculas ni tildes); '' = sin actividad registrada.
const infActClave = c => paNorm(String(c.sport || '').replace(/\s+/g, ' ').trim());

// Actividades que existen en los perfiles (sin lista predefinida, sin repetir): [{k, n (primer texto escrito), cnt}] por orden alfabético.
function infActividades() {
  const m = new Map();
  (st.clients || []).forEach(c => {
    const k = infActClave(c);
    if (!k) return;
    const o = m.get(k) || { k, n: String(c.sport).replace(/\s+/g, ' ').trim(), cnt: 0 };
    o.cnt++;
    m.set(k, o);
  });
  return [...m.values()].sort((a, b) => a.n.localeCompare(b.n, 'es', { sensitivity: 'base' }));
}

// Pacientes que cumplen la selección y el filtro de actividad. Un paciente cuenta UNA sola vez (aunque esté en varios grupos).
// → { pacientes:[client], ids:[id], nBase:nº antes del filtro de actividad }
function infSeleccion(cfg) {
  const cl = st.clients || [], gs = st.groups || [];
  let base;
  if (cfg.modo == 'grupos') {
    const ids = new Set();
    gs.filter(g => cfg.grupos.includes(g.id)).forEach(g => (g.members || []).forEach(m => ids.add(m)));
    base = cl.filter(c => ids.has(c.id));
  } else if (cfg.modo == 'manual') {
    const s = new Set(cfg.manual);
    base = cl.filter(c => s.has(c.id));
  } else base = cl.slice();
  const a = cfg.act || { k: [], sin: false };
  const filtrar = a.k.length > 0 || a.sin;
  const pacientes = filtrar ? base.filter(c => { const k = infActClave(c); return k ? a.k.includes(k) : a.sin; }) : base;
  return { pacientes, ids: pacientes.map(c => c.id), nBase: base.length };
}

// Pacientes visibles en la lista manual (búsqueda por nombre, sin mayúsculas ni tildes), por orden alfabético.
function infVisibles(q) {
  const n = paNorm(q || '').trim();
  return (st.clients || []).filter(c => !n || paNorm(c.name).includes(n))
    .sort((a, b) => String(a.name).localeCompare(String(b.name), 'es', { sensitivity: 'base' }));
}

// Fecha 'AAAA-MM-DD' real (rechaza 2026-02-31, texto suelto, años absurdos). Misma comprobación que las lesiones (lesFechaReal, 01b-estados.js).
const infFecha = s => lesFechaReal(s);

// Interpreta el periodo → { sin, from, to (''= abierto por ese lado), ok, aviso }. No guarda nada.
function infPeriodo(p) {
  const r = { sin: true, from: '', to: '', ok: true, aviso: '' };
  if (!p || p.sin !== false) return r;
  const d = p.desde || '', h = p.hasta || '';
  r.sin = false;
  if (d && !infFecha(d)) return { ...r, ok: false, aviso: 'La fecha «desde» no es válida.' };
  if (h && !infFecha(h)) return { ...r, ok: false, aviso: 'La fecha «hasta» no es válida.' };
  if (d && h && d > h) return { ...r, from: d, to: h, ok: false, aviso: 'La fecha «desde» es posterior a la fecha «hasta».' };
  r.from = d; r.to = h;
  if (!d && !h) r.aviso = 'Aún no has indicado fechas: se consulta sin limitación temporal.';
  return r;
}

// Texto corto del periodo para mostrarlo en el resumen.
const infPeriodoTxt = p => {
  const r = infPeriodo(p);
  if (!r.ok) return 'fechas por corregir';   // un periodo inválido nunca se lee como «sin limitación» (aunque no tenga ninguna fecha válida)
  if (r.sin || (!r.from && !r.to)) return 'Sin limitación temporal';
  return r.from && r.to ? `${fmtD(r.from)} – ${fmtD(r.to)}` : r.from ? `Desde ${fmtD(r.from)}` : `Hasta ${fmtD(r.to)}`;
};

// Estructura de agrupación (solo prepara los cubos; no calcula nada clínico).
//   modo: 'ninguna' | 'grupo' | 'deporte' | 'paciente'
//   → { modo, total (pacientes únicos), cubos:[{id,nombre,pacientes}], compartidos:bool }
// 'grupo': un paciente aparece en cada grupo al que pertenece (los subtotales pueden contener pacientes compartidos: `compartidos`);
// los que no están en ningún grupo van a «Sin grupo».
// `id` es el de siempre (grupo, actividad normalizada, paciente; '' para «Sin grupo»/«Sin actividad»); `clave` es el identificador de INTERFAZ, único y nunca vacío ('g:…', 'a:…', 'p:…', 'sin-grupo', 'sin-actividad', 'todos'; no se repiten entre agrupaciones): el vacío ('') se reserva para «Total global» en los selectores. El total global cuenta cada paciente una sola vez.
function infAgrupa(pacientes, modo) {
  const ord = (a, b) => String(a.name).localeCompare(String(b.name), 'es', { sensitivity: 'base' });
  const pac = pacientes.slice().sort(ord), total = pac.length;
  let cubos = [];
  if (modo == 'grupo') {
    const gs = st.groups || [], usados = new Set();
    gs.forEach(g => {
      const m = pac.filter(c => (g.members || []).includes(c.id));
      m.forEach(c => usados.add(c.id));
      if (m.length) cubos.push({ id: g.id, clave: 'g:' + g.id, nombre: g.name, pacientes: m });
    });
    const sin = pac.filter(c => !usados.has(c.id));
    if (sin.length) cubos.push({ id: '', clave: 'sin-grupo', nombre: 'Sin grupo', pacientes: sin });
  } else if (modo == 'deporte') {
    const m = new Map();
    pac.forEach(c => { const k = infActClave(c); const o = m.get(k) || { id: k, clave: k ? 'a:' + k : 'sin-actividad', nombre: k ? String(c.sport).replace(/\s+/g, ' ').trim() : 'Sin actividad registrada', pacientes: [] }; o.pacientes.push(c); m.set(k, o); });
    cubos = [...m.values()].sort((a, b) => (a.id === '') - (b.id === '') || a.nombre.localeCompare(b.nombre, 'es', { sensitivity: 'base' }));
  } else if (modo == 'paciente') {
    cubos = pac.map(c => ({ id: c.id, clave: 'p:' + c.id, nombre: c.name, pacientes: [c] }));
  } else {
    cubos = total ? [{ id: '', clave: 'todos', nombre: 'Todos los pacientes seleccionados', pacientes: pac }] : [];
  }
  const suma = cubos.reduce((s, b) => s + b.pacientes.length, 0);
  return { modo: modo || 'ninguna', total, cubos, compartidos: suma > total };
}
