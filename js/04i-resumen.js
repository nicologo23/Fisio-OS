// Resumen informativo de una rutina (PR 3 de «Ejercicio», 21/12/2026): compacto y desplegable. Solo describe la PRESCRIPCIÓN (no es un registro de ejecución). Diseño: docs/ejercicio-diseno.md §14.
// Muestra nº de ejercicios, nº de bloques, series totales y series por grupo de la biblioteca. Usa los valores EFECTIVOS de cada ejercicio (blEfectivo) y, en circuito, las series reales de cada ejercicio
// (las rondas son el mayor nº de series, pero un ejercicio con menos series suma solo las suyas). Sin valoraciones, semáforos, puntuaciones, baremos ni recomendaciones.
// Distribución: el campo «grupo» (g) de la biblioteca (Pecho, Espalda, Piernas…; un solo grupo por ejercicio, así ninguna serie se cuenta dos veces). NO es una distribución muscular exacta: no se reparte
// entre músculos secundarios y un ejercicio sin clasificar (borrado de la biblioteca) cuenta como «Sin clasificar». Duración estimada: NO se calcula (las repeticiones no tienen tiempo definido y no se inventa).
// Todos los nombres de este archivo empiezan por «rsm» (comprobar con grep antes de añadir otro).
let rsmAb = false;   // desplegado (solo memoria, común a todas las rutinas)
function rsmCalcula(c) {
  const its = ((c && c.items) || []).filter(Boolean), G = {}; let series = 0;
  its.forEach(it => { const n = blSetsN(blEfectivo(c, it)), e = byId(it.e), g = e && e.g ? e.g : 'Sin clasificar'; series += n; G[g] = (G[g] || 0) + n; });
  return { ejercicios: its.length, bloques: blLista(c).length, series, grupos: Object.keys(G).map(g => ({ g, n: G[g] })).sort((a, b) => b.n - a.n || a.g.localeCompare(b.g, 'es')) };
}
const rsmLinea = r => [r.ejercicios + (r.ejercicios == 1 ? ' ejercicio' : ' ejercicios'), r.bloques ? r.bloques + (r.bloques == 1 ? ' bloque' : ' bloques') : '', r.series + (r.series == 1 ? ' serie' : ' series')].filter(Boolean).join(' · ');
function rsmDetalleHTML(r) {
  const max = Math.max(1, ...r.grupos.map(x => x.n));
  return (r.grupos.length ? r.grupos.map(x => `<div class="rsg"><span>${esc(x.g)}</span><i style="width:${Math.max(4, Math.round(100 * x.n / max))}%"></i><b>${x.n}</b></div>`).join('') : '<p class="mut">Sin ejercicios.</p>')
    + '<p class="mut rsn">Series prescritas por grupo de la biblioteca de cada ejercicio.</p>';
}
function rsmHTML(c, M) {
  const r = rsmCalcula(c), m = M ? 1 : 0;
  return `<div class="rsm" id="rsm" data-m="${m}"><button type="button" class="rsm-h" data-a="rsmtog" aria-expanded="${rsmAb}"><span id="rsmt">${esc(rsmLinea(r))}</span><span class="bli-c">${ic('chev', 16)}</span></button><div class="rsm-b" id="rsmb"${rsmAb ? '' : ' hidden'}>${rsmDetalleHTML(r)}</div></div>`;
}
// Se actualiza al instante al cambiar cualquier valor (sin repintar la pantalla)
function rsmRefresca(M) {
  const c = blCont(M), el = document.querySelector(`#rsm[data-m="${M ? 1 : 0}"]`); if (!c || !el) return;
  const r = rsmCalcula(c), t = el.querySelector('#rsmt'), b = el.querySelector('#rsmb'); if (t) t.textContent = rsmLinea(r); if (b) b.innerHTML = rsmDetalleHTML(r);
}
function rsmAccion(a, b) {
  if (a != 'rsmtog') return false;
  rsmAb = !rsmAb; const el = b.closest('.rsm'); if (el) { const x = el.querySelector('#rsmb'); if (x) x.hidden = !rsmAb; b.setAttribute('aria-expanded', rsmAb); } return true;
}
