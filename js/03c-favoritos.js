// Ejercicios favoritos (PR 2 de «Ejercicio», 21/12/2026). Ver docs/ejercicio-diseno.md §4.6 y §13.
// Los favoritos son una lista de ids de ejercicio en `st.fav`. La capa de datos (00-datos.js) guarda UN REGISTRO POR FAVORITO (kind 'favorito', id = id del ejercicio):
// dos dispositivos que marcan favoritos distintos se suman sin conflicto y quitar uno = lápida. NO se toca nada de los datos de la biblioteca ni de los ajustes de ejercicios (`ov`).
// Un favorito de un ejercicio que ya no existe (p. ej. un ejercicio propio borrado en otro dispositivo) no se muestra ni se cuenta; no se borra solo.
let ffav = false;   // filtro «Favoritos» de la Biblioteca (estado de pantalla: no se guarda)
const favIds = () => (Array.isArray(st.fav) ? st.fav : []).filter(x => typeof x == 'string' && x);
const favEs = id => favIds().includes(id);
// Favoritos que existen de verdad (ids únicos), en el orden en que están guardados
const favLista = () => { const ok = new Set(all().map(e => e.id)), v = new Set(); return favIds().filter(id => ok.has(id) && !v.has(id) && v.add(id)); };
// Marcar (on=true) o desmarcar. Devuelve true si cambió algo. No guarda: quien llama hace save().
function favPon(id, on) {
  if (typeof id != 'string' || !id) return false;
  if (!Array.isArray(st.fav)) st.fav = [];
  const i = st.fav.indexOf(id);
  if (on && i < 0) { st.fav.push(id); return true; }
  if (!on && i >= 0) { st.fav = st.fav.filter(x => x !== id); return true; }
  return false;
}
// Al borrar un ejercicio propio se quita también de favoritos (así no queda un favorito huérfano)
const favQuita = id => favPon(id, false);
const favBtn = (id, cl) => `<button type="button" class="favb${favEs(id) ? ' on' : ''}${cl ? ' ' + cl : ''}" data-a="fav" data-id="${esc(id)}" aria-pressed="${favEs(id)}" aria-label="${favEs(id) ? 'Quitar de favoritos' : 'Marcar como favorito'}" title="${favEs(id) ? 'Quitar de favoritos' : 'Marcar como favorito'}">${ic('star', 20)}</button>`;
// Marcar / desmarcar desde cualquier pantalla (Biblioteca o selector): guarda y actualiza TODAS las estrellas visibles de ese ejercicio sin repintar la pantalla
function favAccion(a, b) {
  if (a != 'fav') return false;
  const id = b.dataset.id, on = !favEs(id);
  if (favPon(id, on)) save();
  document.querySelectorAll('.favb[data-id]').forEach(x => {
    if (x.dataset.id !== id) return; const e = favEs(id);
    x.classList.toggle('on', e); x.setAttribute('aria-pressed', e); const t = e ? 'Quitar de favoritos' : 'Marcar como favorito'; x.setAttribute('aria-label', t); x.title = t;
  });
  if (typeof sxRefrescaFav == 'function') sxRefrescaFav();   // el selector (si está abierto) actualiza su contador y la vista «Favoritos»
  if (ffav && typeof list == 'function' && document.getElementById('list')) list();   // Biblioteca con el filtro de favoritos: el ejercicio desmarcado sale de la lista
  return true;
}
