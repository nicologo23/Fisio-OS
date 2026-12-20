// Mediciones clínicas de las anotaciones (v-66): tipos centralizados (con «Perímetro»), unidades, formato y OPCIONES RÁPIDAS (repetir una medición ya usada en la misma lesión).
// Sigue siendo el registro rápido de valores durante una sesión (NO son tests) y la estructura guardada no cambia: entries[].meas = [{k:tipo, l:nombre, s:lado, v:número, u:unidad}] (sin migración).
// Los tipos antiguos se siguen leyendo igual: cualquier tipo que no sea Fuerza, EVA ni Perímetro es Rango de movimiento (ROM). Todos los nombres de este archivo empiezan por «meas» o «mq».
const MEAS_T = ['Rango de movimiento', 'Fuerza', 'EVA', 'Perímetro'];
const MEAS_ROT = { 'Rango de movimiento': 'ROM', 'Fuerza': 'Fuerza', 'EVA': 'EVA', 'Perímetro': 'Perímetro' };
const measRot = k => MEAS_ROT[k] || 'ROM';                                                                  // etiqueta corta (tags, gráficas, indicadores)
const measRes = k => ({ Fuerza: 'Fuerza ', EVA: 'Dolor (EVA) ', 'Perímetro': 'Perímetro ' })[k] || 'Rango de movimiento ';   // etiqueta del resumen para el paciente
// Si el nombre de un perímetro ya empieza por «Perímetro…» no se repite el tipo delante («Perímetro de muslo», no «Perímetro Perímetro de muslo»)
const measDup = (k, l) => k == 'Perímetro' && /^per[ií]metro\b/i.test(String(l == null ? '' : l).trim());
const measPre = (k, l) => measDup(k, l) ? '' : measRot(k) + ' ';
const measTxtTipos = 'rango de movimiento, fuerza, EVA o perímetro';
const MEAS_U = ['°', 'cm', 'kg', 'N', '%', '/5', '/10'], MEAS_UP = ['cm', 'mm'];                            // unidades ofrecidas (Perímetro: centímetros por defecto)
const measUnis = (k, u) => [...new Set((k == 'Perímetro' ? MEAS_UP : MEAS_U).concat(u ? [u] : []))];
// Unidad al cambiar de tipo: igual que siempre (EVA → /10; al salir de EVA, kg o °) y Perímetro → cm (y al salir de Perímetro, kg o °). Si la unidad ya es válida para el nuevo tipo se conserva.
const measUnidadTipo = (k, u, kPrev) => k == 'EVA' ? '/10' : k == 'Perímetro' ? (u == 'cm' || u == 'mm' ? u : 'cm') : (u == '/10' || (kPrev == 'Perímetro' && (u == 'cm' || u == 'mm')) ? (k == 'Fuerza' ? 'kg' : '°') : u);
const measPh = k => k == 'Perímetro' ? 'Localización (p. ej. muslo a 15 cm de la rótula)' : 'Movimiento, músculo o situación';
// Valor con su unidad: los perímetros se escriben con coma decimal y un espacio («53,5 cm»); el resto de tipos, como siempre
const measVal = (k, v, u) => k == 'Perímetro' ? prFn(v) + ' ' + (u || '') : v + u;
const measDelta = (k, a, b, u) => k == 'Perímetro' ? (b - a >= 0 ? '+' : '') + prFn(Math.round((b - a) * 10) / 10) + ' ' + u : delta(a, b, u);
// Validación propia del tipo (la usa anotValida: crear y editar comparten criterio). Un perímetro es un número mayor que 0; no hay más límites inventados.
const measValida = m => m && m.k == 'Perímetro' && !(+m.v > 0) ? 'Perímetro: el valor debe ser mayor que 0' : '';
const measSel = (el, val) => { if (!el) return; if (![...el.options].some(o => o.value == val)) el.add(new Option(val, val)); el.value = val; };

// Cambio de tipo en el formulario de NUEVA medida (#mk): ajusta unidad y rótulo del nombre
function measTipoCambio(t) {
  const u = $('#mu'), l = $('#ml'), nu = measUnidadTipo(t.value, u ? u.value : fdraft.mu, fdraft.mk);
  if (u) { u.innerHTML = opts(measUnis(t.value, nu), nu); u.value = nu; }
  if (l) l.placeholder = measPh(t.value);
  fdraft.mk = t.value; if (u) fdraft.mu = u.value;
}

// ---- Opciones rápidas ----
// Las mediciones ya usadas en ESTA lesión (de este paciente): cada variable una sola vez, identificada por su tipo, nombre, lado y unidad exactos (la misma clave que Progreso y las gráficas),
// por uso más reciente primero y con el último valor registrado solo como referencia. Se leen de las anotaciones: no hay catálogo, plantillas ni datos nuevos.
function mqLista(f) {
  const A = ((f && f.entries) || []).map((e, i) => ({ e, i })).sort((a, b) => String(a.e.date || '').localeCompare(String(b.e.date || '')) || (a.e.n || 0) - (b.e.n || 0) || a.i - b.i), M = new Map();
  A.forEach(({ e }) => (e.meas || []).forEach(x => {
    if (!x || !String(x.l == null ? '' : x.l).trim()) return;
    const key = [x.k, x.l, x.s || '', x.u].join('|'), v = x.v === '' || x.v == null || isNaN(+x.v) ? null : +x.v, o = M.get(key) || { key, k: x.k, l: x.l, s: x.s || '', u: x.u || '', v: null, d: '', n: 0 };
    o.n++; o.d = e.date || ''; if (v != null) o.v = v;
    M.delete(key); M.set(key, o);   // al volver a usarla pasa al final: la más reciente queda la última
  }));
  return [...M.values()].reverse();
}
const mqNom = o => o.l + (o.s ? ' ' + o.s : '');
// modo 'n' = formulario de nueva anotación · 'e' = edición de una anotación existente. Sin mediciones previas no se muestra nada.
function mqHTML(f, modo) {
  const L = mqLista(f); if (!L.length) return '';
  const chip = (o, i) => `<button type="button" class="chip mqc" data-a="${modo == 'e' ? 'mqed' : 'mq'}" data-i="${i}" aria-label="${esc('Medir de nuevo ' + mqNom(o) + ' (' + measRot(o.k) + (o.u ? ', ' + o.u : '') + ')' + (o.v != null ? '; último valor ' + measVal(o.k, o.v, o.u) : ''))}"><b>${esc(mqNom(o))}</b><span class="mut">${esc(measRot(o.k))}${o.v != null ? ' · ' + esc(measVal(o.k, o.v, o.u)) : ''}</span></button>`;
  requestAnimationFrame(mqFlechas);   // tras pintar: decide qué flechas hacen falta
  // UNA sola fila que se desliza hacia los lados (dedo) o con la rueda del ratón; en ordenador, flechas discretas en los extremos solo cuando hay más por ver
  return `<div class="fmq"><div class="mut fmqt">Mediciones de esta lesión: toca una para repetirla</div><div class="fmqw"><button type="button" class="mqf mqfl" data-a="mqf" data-d="-1" aria-label="Ver las anteriores" tabindex="-1">‹</button><div class="fmqs">${L.map(chip).join('')}</div><button type="button" class="mqf mqfr" data-a="mqf" data-d="1" aria-label="Ver más mediciones" tabindex="-1">›</button></div></div>`;
}
// Flechas laterales: aparecen solo en el lado donde queda algo por ver
function mqFlecha1(w) {
  const r = w.querySelector('.fmqs'); if (!r) return;
  w.classList.toggle('mqL', r.scrollLeft > 2); w.classList.toggle('mqR', r.scrollLeft + r.clientWidth < r.scrollWidth - 2);
}
function mqFlechas() { document.querySelectorAll('.fmqw').forEach(mqFlecha1); }
document.addEventListener('scroll', e => { const t = e.target; if (t && t.classList && t.classList.contains('fmqs')) mqFlecha1(t.parentElement); }, true);
window.addEventListener('resize', mqFlechas);
// Rueda del ratón sobre la fila: se mueve de lado (solo si la fila se desborda; si no, la página sigue su scroll normal)
document.addEventListener('wheel', e => {
  const r = e.target && e.target.closest && e.target.closest('.fmqs'); if (!r || r.scrollWidth <= r.clientWidth + 2) return;
  const dx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
  const ini = r.scrollLeft; r.scrollLeft += dx; if (r.scrollLeft != ini) e.preventDefault();
}, { passive: false });
// Gestor de acciones (data-a que empiezan por «mq»): devuelve true si la acción era suya
function mqAccion(a, b) {
  if (a == 'mqf') {   // flecha lateral: desliza la fila casi un ancho (sin volver a pintar: no se pierde lo que se esté escribiendo)
    const r = b.parentElement.querySelector('.fmqs'); const dx = (+b.dataset.d) * Math.max(120, r.clientWidth * 0.8); if (r.scrollBy) r.scrollBy({ left: dx, behavior: 'smooth' }); else r.scrollLeft += dx;
    return true;
  }
  if (a != 'mq' && a != 'mqed') return false;
  const f = fcase(), o = f && mqLista(f)[+b.dataset.i]; if (!o) return true;
  if (a == 'mq') {   // formulario de nueva anotación: recupera tipo, nombre, lado y unidad; el valor queda vacío (nunca se copia el anterior) y el foco va a él
    measSel($('#mk'), o.k); measSel($('#ms'), o.s);
    const u = $('#mu'); if (u) { u.innerHTML = opts(measUnis(o.k, o.u), o.u); measSel(u, o.u); }
    const l = $('#ml'), v = $('#mv'); if (l) { l.value = o.l; l.placeholder = measPh(o.k); } if (v) { v.value = ''; v.focus(); }
    fdraft.mk = o.k; fdraft.ms = o.s; fdraft.mu = o.u;
    return true;
  }
  if (fed) {   // edición: añade una medida NUEVA al borrador (las ya guardadas no se tocan hasta «Guardar») con el valor vacío
    fed.m.push({ k: o.k, l: o.l, s: o.s, v: '', u: o.u }); render();
    const v = document.querySelector('[data-em="' + (fed.m.length - 1) + '"][data-ef=v]'); if (v) v.focus();
  }
  return true;
}
