// Deshacer eliminaciones del editor (PR 3 de «Ejercicio», 21/12/2026): quitar un ejercicio, quitar un bloque conservando sus ejercicios o eliminar un bloque con todo su contenido. Diseño: docs/ejercicio-diseno.md §14.
// Se deshace SOLO la operación concreta, nunca se restaura una copia antigua de todo el estado: se guarda lo que se quitó (los propios objetos, con su prescripción completa, notas y personalizados)
// y se vuelve a colocar donde estaba. Si ya no puede hacerse de forma segura (la rutina cambió, el bloque ya no existe, los ejercicios se movieron o se editaron en otro sitio…), el aviso desaparece o
// explica que ya no se puede, y NO se toca nada: así no se pisan cambios posteriores ni los que llegan de la sincronización. Solo se recuerda la última eliminación y el aviso dura unos segundos.
// En lo asignado (M=1) actúa sobre el BORRADOR: nada se guarda hasta «Guardar cambios». Todos los nombres de este archivo empiezan por «ud» (comprobar con grep antes de añadir otro).
let UD = null, udT = null;   // UD = {tipo:'item'|'bloque', m, c (contenedor), …datos de lo quitado, txt}
const UD_MS = 9000;

// ---- Aviso con «Deshacer» (fuera de #app: render() no lo borra) ----
function udAviso(txt) {
  let el = document.getElementById('udbar');
  if (!el) { el = document.createElement('div'); el.id = 'udbar'; el.className = 'udbar'; el.setAttribute('role', 'status'); el.setAttribute('data-noswipe', ''); document.body.appendChild(el); }
  el.innerHTML = `<span></span><button type="button" data-a="udundo">Deshacer</button>`; el.firstChild.textContent = txt;
  clearTimeout(udT); udT = setTimeout(udCierra, UD_MS);
}
function udCierra() { clearTimeout(udT); UD = null; const el = document.getElementById('udbar'); if (el) el.remove(); }
// Lo llama render(): si el contenedor ya no es el que se está editando (otra pestaña, rutina, paciente, plan o día) el aviso se retira
function udValida() { if (UD && (blCont(UD.m) !== UD.c)) udCierra(); }

// ---- Quitar (con registro de lo quitado) ----
function udQuitaItem(c, i, M) {
  const it = c && c.items && c.items[i]; if (!it) return false;
  const bk = blDe(c, it), g = blGrupos(c).find(x => x.idx.includes(i)), k = g ? g.idx.indexOf(i) : 0, prev = g && k > 0 ? c.items[g.idx[k - 1]] : null;
  c.items.splice(i, 1);
  const e = byId(it.e);
  UD = { tipo: 'item', m: M ? 1 : 0, c, it, bid: bk ? bk.id : '', prev }; udAviso('«' + (e ? e.n : 'Ejercicio') + '» quitado'); return true;
}
// conservar=true: el bloque desaparece y sus ejercicios quedan fuera de bloques; false: se elimina también su contenido
function udQuitaBloque(c, bid, conservar, M) {
  const bk = blPorId(c, bid); if (!bk) return 0;
  const L = blLista(c), k = L.indexOf(bk), prevId = k > 0 ? L[k - 1].id : '', letra = blLetraDe(c, bk);
  const miembros = c.items.filter(it => it.b === bid).map(it => ({ it, p: Array.isArray(it.p) ? it.p.slice() : null }));
  const n = blQuitaBloque(c, bid, conservar);
  UD = { tipo: 'bloque', m: M ? 1 : 0, c, bk, k, prevId, miembros, conservar };
  udAviso('Bloque ' + letra + ' quitado' + (conservar ? (n ? ' (ejercicios conservados)' : '') : (n ? ' con sus ' + n + (n == 1 ? ' ejercicio' : ' ejercicios') : ''))); return n;
}

// ---- Deshacer (devuelve '' si se hizo o el motivo por el que ya no se puede) ----
function udRestauraItem(u) {
  const c = u.c, bk = u.bid ? blPorId(c, u.bid) : null;
  if (u.bid && !bk) return 'El bloque ya no existe';
  if (c.items.includes(u.it)) return 'Ya estaba en la lista';
  const g = blGrupos(c).find(x => bk ? x.bk === bk : !x.bk);
  if (u.prev) {
    const pi = c.items.indexOf(u.prev); if (pi < 0 || (g && !g.idx.includes(pi))) return 'El ejercicio anterior ya no está en el mismo sitio';
    c.items.splice(pi + 1, 0, u.it);
  } else if (g && g.idx.length) c.items.splice(g.idx[0], 0, u.it);   // era el primero de su grupo
  else blInserta(c, u.it, u.bid);                                        // su grupo está vacío: se coloca al principio de él
  blNormaliza(c); return '';   // si el valor general del bloque cambió entretanto, el campo que ya no coincide queda como personalizado (nunca se pierde un valor)
}
function udRestauraBloque(u) {
  const c = u.c;
  if (blPorId(c, u.bk.id)) return 'El bloque ya existe';
  if (u.conservar) {   // los ejercicios deben seguir en la rutina y fuera de bloques, tal como quedaron al quitar el bloque
    if (!u.miembros.every(x => c.items.includes(x.it) && !x.it.b)) return 'Sus ejercicios se han movido o quitado';
  }
  if (!Array.isArray(c.blocks)) c.blocks = [];
  const pi = u.prevId ? c.blocks.findIndex(x => x.id === u.prevId) : -1;
  c.blocks.splice(pi >= 0 ? pi + 1 : u.prevId ? Math.min(u.k, c.blocks.length) : 0, 0, u.bk);
  u.miembros.forEach(x => { x.it.b = u.bk.id; if (x.p) x.it.p = x.p.slice(); else delete x.it.p; if (!c.items.includes(x.it)) c.items.push(x.it); });
  blNormaliza(c); return '';
}
function udDeshace() {
  const u = UD; if (!u) return;
  const vivo = blCont(u.m) === u.c && (u.m ? !!aed : st.routines.includes(u.c));
  const r = !vivo ? 'La edición ha cambiado' : u.tipo == 'item' ? udRestauraItem(u) : udRestauraBloque(u);
  udCierra();
  if (r) { flash('Ya no se puede deshacer: ' + r.charAt(0).toLowerCase() + r.slice(1), 2800); return; }
  if (!u.m) save(); if (u.m && aed) aed.pick = null; render(); flash('Recuperado');
}
function udAccion(a) { if (a == 'udundo') { udDeshace(); return true; } return false; }
