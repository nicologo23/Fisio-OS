// Resumen informativo de una rutina (PR 3 de «Ejercicio», 21/12/2026): una línea compacta «N ejercicios · N bloques · N series». Solo describe la PRESCRIPCIÓN (no es un registro de ejecución). Diseño: docs/ejercicio-diseno.md §14.
// Usa los valores EFECTIVOS de cada ejercicio (blEfectivo) y, en circuito, las series reales de cada ejercicio (las rondas son el mayor nº de series, pero un ejercicio con menos series suma solo las suyas).
// Sin valoraciones, semáforos, puntuaciones, baremos ni recomendaciones. NO hay reparto por grupo ni músculo (decisión del usuario, 21/12/2026: información innecesaria) y NO se calcula duración estimada (las repeticiones no tienen tiempo definido y no se inventa).
// Todos los nombres de este archivo empiezan por «rsm» (comprobar con grep antes de añadir otro).
function rsmCalcula(c) {
  const its = ((c && c.items) || []).filter(Boolean); let series = 0;
  its.forEach(it => { series += blSetsN(blEfectivo(c, it)); });
  return { ejercicios: its.length, bloques: blLista(c).length, series };
}
const rsmLinea = r => [r.ejercicios + (r.ejercicios == 1 ? ' ejercicio' : ' ejercicios'), r.bloques ? r.bloques + (r.bloques == 1 ? ' bloque' : ' bloques') : '', r.series + (r.series == 1 ? ' serie' : ' series')].filter(Boolean).join(' · ');
function rsmHTML(c, M) {
  const r = rsmCalcula(c), m = M ? 1 : 0;
  return `<div class="rsm" id="rsm" data-m="${m}"><span id="rsmt">${esc(rsmLinea(r))}</span></div>`;
}
// Se actualiza al instante al cambiar cualquier valor (sin repintar la pantalla)
function rsmRefresca(M) {
  const c = blCont(M), el = document.querySelector(`#rsm[data-m="${M ? 1 : 0}"]`); if (!c || !el) return;
  const t = el.querySelector('#rsmt'); if (t) t.textContent = rsmLinea(rsmCalcula(c));
}
