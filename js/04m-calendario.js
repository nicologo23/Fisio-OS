// Calendario de fechas (rediseño del PR 5A, 21/12/2026): tira horizontal de CINCO días consecutivos con el seleccionado siempre en el centro, y vista mensual desplegable.
// COMPONENTE REUTILIZABLE: no sabe nada de pacientes ni de sesiones; solo dibuja fechas, puntos y marcas, y avisa de qué fecha se elige. Diseño y decisiones: docs/ejercicio-diseno.md §17.
//   Cada uso se registra UNA vez, al cargar, con calUso(id, {…}):
//     estado()     → { sel: 'AAAA-MM-DD' ('' = hoy), mes: true si la vista mensual está abierta, mv: 'AAAA-MM' del mes que se ve ('' = el de sel) }
//     pon(parche)  → guarda parte de ese estado ({sel, mes, mv}) donde le toque a quien lo usa (hoy la ficha del paciente; el calendario general, otro sitio)
//     datos(desde, hasta) → { n: { fecha: nº de sesiones }, nt: { fecha: true si hay anotación } }   (de un paciente, o sumando varios: el componente solo lo dibuja; máx. 3 puntos)
//     alElegir(fecha, o)  → qué hacer al cambiar de fecha (repintar lo de debajo…); o = { root: true si la tira estaba en pantalla }
//     bloqueado()  → true = no se puede cambiar de fecha y el calendario se enseña apagado (p. ej. mientras se edita una sesión)
//     suelta()     → (opcional) true = el calendario no se queda pegado arriba (p. ej. mientras se escribe una anotación con el teclado abierto)
//     antes(fecha) → (opcional) devuelve false para impedir el cambio de fecha (p. ej. tras preguntar si se descarta lo escrito)
// Pintar NO cambia ningún estado (las vistas previas de los gestos pintan pantallas ajenas: tests/gestos-fugas.js). Todos los nombres de este archivo empiezan por «cal»/«CAL» (comprobar con grep antes de añadir otro).
// Gestos: la franja (flechas + días) y el panel mensual llevan data-noswipe, así que 11b-gestos.js NO los toca (y no se ha modificado). Aquí dentro, deslizar cambia de día; fuera, todo sigue igual.
// Movimiento: la pista lleva 31 días y se ve una ventana de 5; cambiar de día solo mueve la ventana (transición CSS) y, al quedarse quieta, se vuelve a centrar sin que se note. Con «reducir movimiento» no hay transición.
const CAL_K = 31, CAL_H = 15;   // días en la pista: la fecha seleccionada ± 15 (la ventana visible es de 5, el resto es margen para deslizar varias veces seguidas)
let CAL_T = 1;                  // 0 = sin movimiento (solo las pruebas)
const CAL_INI = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const CAL_USOS = {};
const CALX = { tm: 0, t: 0, g: null };   // reloj del recentrado, instante del último arrastre (se ignora la pulsación que lo sigue) y gesto en curso
const calUso = (id, u) => { CAL_USOS[id] = u; };

// ---- Fechas (ISO; con aritmética en UTC: los cambios de horario no mueven los días) ----
const calOk = f => /^\d{4}-\d{2}-\d{2}$/.test(f || '') && !isNaN(pd(f));
const calSuma = (iso, n) => new Date(pd(iso) + n * 864e5).toISOString().slice(0, 10);
const calDif = (a, b) => Math.round((pd(a) - pd(b)) / 864e5);
const calDow = iso => (new Date(pd(iso)).getUTCDay() + 6) % 7;   // 0 = lunes
const calMesAnio = iso => MES[+iso.slice(5, 7) - 1] + ' ' + iso.slice(0, 4);
const calSumaMes = (ym, n) => new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7) - 1 + n, 1)).toISOString().slice(0, 7);
// «Miércoles, 23 de diciembre» (con el año si no es el de hoy)
const calFechaLarga = (iso, hoy) => { const a = iso.slice(0, 4), m = MES[+iso.slice(5, 7) - 1].toLowerCase(); return D[calDow(iso)] + ', ' + (+iso.slice(8)) + ' de ' + m + (a != String(hoy || today()).slice(0, 4) ? ' de ' + a : ''); };
const calEtiqueta = (f, X) => { const n = (X.n && X.n[f]) || 0, dow = calDow(f); return D[dow].toLowerCase() + ' ' + (+f.slice(8)) + ' de ' + MES[+f.slice(5, 7) - 1].toLowerCase() + (n ? ', ' + n + (n == 1 ? ' sesión' : ' sesiones') : '') + (X.nt && X.nt[f] ? ', con anotación' : ''); };
const calPuntos = n => '<i></i>'.repeat(Math.min(3, Math.max(0, n | 0)));   // 0, 1, 2, y 3 o más = 3 puntos
const calReducido = () => { try { return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } };
const calSelDe = id => { const u = CAL_USOS[id], e = u && u.estado(); return e && calOk(e.sel) ? e.sel : today(); };
const calRoot = id => document.querySelector('.cal[data-cal="' + id + '"]');

// ---- Dibujo ----
function calCeldas(base, sel, hoy, X) {
  let h = '';
  for (let i = 0; i < CAL_K; i++) {
    const f = calSuma(base, i), dow = calDow(f), vis = i >= CAL_H - 2 && i <= CAL_H + 2, n = (X.n && X.n[f]) || 0;
    h += `<button type="button" class="cal-c${f == sel ? ' sel' : ''}${f == hoy ? ' hoy' : ''}" data-a="calsel" data-f="${f}" aria-pressed="${f == sel}" aria-label="${esc(calEtiqueta(f, X))}"${vis ? '' : ' tabindex="-1" aria-hidden="true"'}><i class="cal-l">${CAL_INI[dow]}</i><b class="cal-n">${+f.slice(8)}</b><span class="cal-d">${calPuntos(n)}</span>${X.nt && X.nt[f] ? '<u class="cal-nt"></u>' : ''}</button>`;
  }
  return h;
}
function calMesHTML(id, u, e, sel, hoy) {
  const ym = /^\d{4}-\d{2}$/.test(e.mv || '') ? e.mv : sel.slice(0, 7), prim = ym + '-01', ini = calSuma(prim, -calDow(prim)), X = u.datos(ini, calSuma(ini, 41));
  const celdas = Array.from({ length: 42 }, (_, i) => {
    const f = calSuma(ini, i), n = (X.n && X.n[f]) || 0;
    return `<button type="button" class="cal-m${f.slice(0, 7) != ym ? ' fuera' : ''}${f == sel ? ' sel' : ''}${f == hoy ? ' hoy' : ''}" data-a="calpick" data-f="${f}" aria-pressed="${f == sel}" aria-label="${esc(calEtiqueta(f, X))}"><b>${+f.slice(8)}</b><span class="cal-d">${calPuntos(n)}</span>${X.nt && X.nt[f] ? '<u class="cal-nt"></u>' : ''}</button>`;
  }).join('');
  const nv = (d, t, l) => `<button type="button" class="cal-mv" data-a="calmesnav" data-d="${d}" aria-label="${l}">${t}</button>`;
  return `<div class="cal-mp" data-noswipe><div class="cal-mn">${nv(-12, '«', 'Año anterior')}${nv(-1, '‹', 'Mes anterior')}<b>${esc(calMesAnio(prim))}</b>${nv(1, '›', 'Mes siguiente')}${nv(12, '»', 'Año siguiente')}</div><div class="cal-sm">${CAL_INI.map(x => `<i>${x}</i>`).join('')}</div><div class="cal-gr">${celdas}</div><div class="cal-mf"><button type="button" class="cal-hoy" data-a="calhoy">Hoy</button><button type="button" class="cal-hoy" data-a="calmes">Cerrar</button></div></div>`;
}
function calHTML(id) {
  const u = CAL_USOS[id]; if (!u) return '';
  const e = u.estado(), hoy = today(), sel = calOk(e.sel) ? e.sel : hoy, lock = !!(u.bloqueado && u.bloqueado()), suelta = !!(u.suelta && u.suelta()), base = calSuma(sel, -CAL_H), X = u.datos(base, calSuma(base, CAL_K - 1)), ab = !!e.mes;
  const cab = `<div class="cal-h"><button type="button" class="cal-mes" data-a="calmes" aria-expanded="${ab}"><span>${esc(calMesAnio(sel))}</span>${ic('chev', 16)}</button><span class="cal-sp"></span><button type="button" class="cal-hoy${sel == hoy ? ' on' : ''}" data-a="calhoy">Hoy</button><button type="button" class="cal-ico" data-a="calmes" aria-expanded="${ab}" aria-label="Calendario mensual">${ic('cal', 19)}</button></div>`;
  const fila = `<div class="cal-row" data-noswipe><button type="button" class="cal-ar cal-iz" data-a="calnav" data-d="-1" aria-label="Día anterior">${ic('chev', 18)}</button><div class="cal-vp"><div class="cal-tr" role="group" aria-label="Días" data-base="${base}" data-sel="${sel}" style="--k:${CAL_K};--o:${CAL_H - 2}">${calCeldas(base, sel, hoy, X)}</div></div><button type="button" class="cal-ar" data-a="calnav" data-d="1" aria-label="Día siguiente">${ic('chev', 18)}</button></div>`;
  return `<div class="cal${lock ? ' lock' : ''}${suelta ? ' nofija' : ''}" data-cal="${esc(id)}"${lock ? ' aria-disabled="true"' : ''}><div class="cal-card">${cab}${fila}${ab ? calMesHTML(id, u, e, sel, hoy) : ''}</div></div>`;
}

// ---- Cambios en su sitio (sin repintar la pantalla) ----
// Vuelve a dibujar los días de la pista centrados en `f` (también los puntos y marcas, que se leen de nuevo). No se nota: es el mismo aspecto que acaba de tener la transición.
function calTiraConstruye(root, id, f) {
  const tr = root && root.querySelector('.cal-tr'), u = CAL_USOS[id]; if (!tr || !u) return;
  const base = calSuma(f, -CAL_H), X = u.datos(base, calSuma(base, CAL_K - 1)), foco = tr.contains(document.activeElement);
  tr.style.transition = 'none'; tr.innerHTML = calCeldas(base, f, today(), X); tr.dataset.base = base; tr.dataset.sel = f; tr.style.setProperty('--o', CAL_H - 2); void tr.offsetWidth; tr.style.transition = '';
  if (foco) { const s = tr.querySelector('.cal-c.sel'); if (s && s.focus) s.focus({ preventScroll: true }); }
}
function calMesPinta(root, id) {
  const u = CAL_USOS[id], e = u.estado(), card = root.querySelector('.cal-card'), mp = root.querySelector('.cal-mp'); if (mp) mp.remove();
  if (e.mes && card) card.insertAdjacentHTML('beforeend', calMesHTML(id, u, e, calSelDe(id), today()));
  root.querySelectorAll('.cal-mes,.cal-ico').forEach(b => b.setAttribute('aria-expanded', String(!!e.mes)));
}
// Los puntos y marcas cambian (se añadió, quitó o editó algo) pero no la fecha
function calRefresca(id) { const root = calRoot(id); if (!root) return; calTiraConstruye(root, id, calSelDe(id)); if (root.querySelector('.cal-mp')) calMesPinta(root, id); }
// Mueve la ventana visible hasta la fecha elegida: cambia la celda seleccionada y la pista se desplaza (la transición la hace el CSS, también del tamaño y el color)
function calTiraMover(root, id, f, ant, o) {
  const tr = root.querySelector('.cal-tr'); if (!tr) return;
  const mes = root.querySelector('.cal-mes span'); if (mes) mes.textContent = calMesAnio(f);
  const hb = root.querySelector('.cal-h .cal-hoy'); if (hb) hb.classList.toggle('on', f == today());
  const mp = root.querySelector('.cal-mp'); if (mp) calMesPinta(root, id);
  const idx = calDif(f, tr.dataset.base), K = tr.children.length, cerca = Math.abs(calDif(f, ant)) <= 8;
  clearTimeout(CALX.tm);
  if (CAL_T <= 0 || calReducido() || !cerca || idx - 2 < 0 || idx + 3 > K) { calTiraConstruye(root, id, f); return; }
  tr.querySelectorAll('.cal-c.sel').forEach(c => { c.classList.remove('sel'); c.setAttribute('aria-pressed', 'false'); });
  const c = tr.children[idx]; c.classList.add('sel'); c.setAttribute('aria-pressed', 'true');
  [...tr.children].forEach((x, i) => { const v = i >= idx - 2 && i <= idx + 2; if (v) { x.removeAttribute('aria-hidden'); x.removeAttribute('tabindex'); } else { x.setAttribute('aria-hidden', 'true'); x.setAttribute('tabindex', '-1'); } });
  tr.dataset.sel = f; tr.style.setProperty('--o', idx - 2);
  // cuando deja de moverse, se vuelve a centrar (sin que se vea)
  CALX.tm = setTimeout(() => { const r = calRoot(id), t = r && r.querySelector('.cal-tr'); if (t && !CALX.g && t.dataset.base != calSuma(t.dataset.sel, -CAL_H)) calTiraConstruye(r, id, t.dataset.sel); }, 320 * CAL_T);
}
// Pone o quita «apagado» y «no pegado arriba» sin repintar (p. ej. al abrir o cerrar una anotación)
function calClases(id) {
  const u = CAL_USOS[id], root = calRoot(id); if (!u || !root) return;
  const lock = !!(u.bloqueado && u.bloqueado()), suelta = !!(u.suelta && u.suelta());
  root.classList.toggle('lock', lock); root.classList.toggle('nofija', suelta);
  if (lock) root.setAttribute('aria-disabled', 'true'); else root.removeAttribute('aria-disabled');
}
// Al abrir el mes, si no cabe en la parte visible de la pantalla (el calendario está más abajo de la cabecera de la ficha), la página se desplaza lo justo para verlo entero, sin subir el calendario más allá de su sitio fijo
function calMesVisible(root) {
  try {
    const card = root.querySelector('.cal-card'); if (!card || !root.querySelector('.cal-mp')) return;
    const tb = document.getElementById('tabbar'), tbr = tb && tb.getBoundingClientRect(), sat = parseFloat(getComputedStyle(root).top) || 0;   // abajo: lo que no tapa la barra de pestañas (si está abajo)
    const abajo = (tbr && tbr.height && tbr.top > window.innerHeight / 2 ? tbr.top : window.innerHeight) - 8, r = card.getBoundingClientRect(), sube = Math.min(r.bottom - abajo, r.top - sat);
    if (sube > 1 && window.scrollBy) window.scrollBy({ top: sube, left: 0, behavior: calReducido() ? 'auto' : 'smooth' });
  } catch (e) { }
}
// Cambiar de fecha (flechas, pulsar un día, «Hoy», deslizar, vista mensual): una sola puerta de entrada. Devuelve false si no se cambió.
function calIr(id, f, o) {
  const u = CAL_USOS[id]; if (!u || !calOk(f)) return false;
  if (u.bloqueado && u.bloqueado()) return false;
  if (u.antes && u.antes(f) === false) return false;
  const ant = calSelDe(id); u.pon({ sel: f, mes: false, mv: '' });
  const root = calRoot(id); if (root) calTiraMover(root, id, f, ant, o || {});
  u.alElegir(f, { root: !!root, de: ant });
  return true;
}
// Si el calendario está «pegado» arriba porque se ha bajado por la pantalla, deja el principio de `el` justo debajo de él (el calendario no se mueve)
function calAlinea(id, el) {
  const root = calRoot(id); if (!root || !el || !el.getBoundingClientRect) return;
  try {
    const rb = root.getBoundingClientRect(), top = parseFloat(getComputedStyle(root).top) || 0;
    if (rb.top > top + 2) return;   // no está pegado: la página no se ha desplazado hasta ahí
    const dy = el.getBoundingClientRect().top - (rb.bottom + 4); if (dy < -1 && window.scrollBy) window.scrollBy(0, dy);
  } catch (e) { }
}

// ---- Acciones (data-a="cal…") ----
function calAccion(a, b) {
  const root = b.closest && b.closest('[data-cal]'), id = root && root.dataset.cal, u = CAL_USOS[id]; if (!u) return false;
  if (u.bloqueado && u.bloqueado()) return true;
  if (a == 'calsel') { if (Date.now() - CALX.t < 350) return true; calIr(id, b.dataset.f); }   // la pulsación que sigue a un arrastre no cuenta
  else if (a == 'calpick') calIr(id, b.dataset.f);
  else if (a == 'calnav') calIr(id, calSuma(calSelDe(id), +b.dataset.d));
  else if (a == 'calhoy') calIr(id, today());
  else if (a == 'calmes') { const e = u.estado(), abre = !e.mes; u.pon({ mes: abre, mv: '' }); calMesPinta(root, id); if (abre) calMesVisible(root); }
  else if (a == 'calmesnav') { const e = u.estado(), sel = calSelDe(id); u.pon({ mv: calSumaMes(/^\d{4}-\d{2}$/.test(e.mv || '') ? e.mv : sel.slice(0, 7), +b.dataset.d) }); calMesPinta(root, id); }
  else return false;
  return true;
}

// ---- Deslizar dentro de la franja: el movimiento SIGUE AL DEDO y, al soltar, se pasa UN día (o se vuelve atrás) ----
// Eventos táctiles como los de 11b-gestos.js (que ignora esta franja por data-noswipe): claramente horizontal (gsEsArrastre) = es nuestro; claramente vertical = scroll normal de la página.
const calOffVisual = (tr, w) => { const m = /matrix\(([^)]+)\)/.exec((window.getComputedStyle ? getComputedStyle(tr).transform : '') || ''); if (m && w) { const tx = parseFloat(m[1].split(',')[4]); if (isFinite(tx)) return -tx / w; } return +tr.style.getPropertyValue('--o') || 0; };
const calOffSel = tr => calDif(tr.dataset.sel, tr.dataset.base) - 2;
function calSuelta(cancel) {
  const g = CALX.g; CALX.g = null; if (!g || !g.drag) return;
  g.tr.classList.remove('cal-drag');
  const dx = g.dx || 0, q = g.pts, u = q[q.length - 1]; let o = q[0]; for (let i = q.length - 1; i >= 0; i--) if (u.t - q[i].t >= 60) { o = q[i]; break; }
  const v = u.t > o.t ? (u.x - o.x) / (u.t - o.t) : 0;   // px/ms (negativa = hacia la izquierda)
  const ok = !cancel && (Math.abs(dx) >= 0.3 * g.w || (Math.abs(v) >= 0.3 && Math.abs(dx) >= 10));
  CALX.t = Date.now();
  if (!(ok && calIr(g.id, calSuma(calSelDe(g.id), dx < 0 ? 1 : -1), { gesto: true }))) g.tr.style.setProperty('--o', calOffSel(g.tr));
}
document.addEventListener('touchstart', ev => {
  CALX.g = null; if (!ev.touches || ev.touches.length != 1) return;
  const vp = ev.target.closest && ev.target.closest('.cal-vp'); if (!vp) return;
  const root = vp.closest('.cal'), id = root && root.dataset.cal, u = CAL_USOS[id], tr = vp.querySelector('.cal-tr'); if (!u || !tr || (u.bloqueado && u.bloqueado())) return;
  const p = ev.touches[0], c0 = tr.children[0], w = (c0 && c0.getBoundingClientRect().width) || 60;
  CALX.g = { id, tr, x: p.clientX, y: p.clientY, w, o0: 0, dx: 0, drag: false, pts: [{ x: p.clientX, t: Date.now() }] };
}, { passive: true });
document.addEventListener('touchmove', ev => {
  const g = CALX.g; if (!g) return;
  if (ev.touches && ev.touches.length > 1) { calSuelta(true); return; }
  const p = ev.touches && ev.touches[0]; if (!p) return;
  const dx = p.clientX - g.x, dy = p.clientY - g.y;
  if (!g.drag) {
    if (gsEsArrastre(dx, dy)) { g.drag = true; clearTimeout(CALX.tm); g.o0 = calOffVisual(g.tr, g.w); g.tr.classList.add('cal-drag'); g.tr.style.setProperty('--o', g.o0); }
    else if (Math.abs(dy) >= 10 && Math.abs(dy) > Math.abs(dx)) { CALX.g = null; return; }   // vertical: es el scroll normal de la página
    else return;
  }
  if (ev.cancelable) ev.preventDefault();
  g.dx = dx; g.pts.push({ x: p.clientX, t: Date.now() }); if (g.pts.length > 6) g.pts.shift();
  g.tr.style.setProperty('--o', g.o0 - Math.max(-1.35, Math.min(1.35, dx / g.w)));
}, { passive: false });
document.addEventListener('touchend', () => calSuelta(false), { passive: true });
document.addEventListener('touchcancel', () => calSuelta(true), { passive: true });
// Teclado (ordenador): ← → cambian de día con el foco en un día
document.addEventListener('keydown', ev => {
  if ((ev.key != 'ArrowLeft' && ev.key != 'ArrowRight') || !ev.target.closest) return;
  const c = ev.target.closest('.cal-c'), root = c && c.closest('.cal'); if (!root) return;
  ev.preventDefault(); const id = root.dataset.cal; calIr(id, calSuma(calSelDe(id), ev.key == 'ArrowRight' ? 1 : -1));
  const s = (calRoot(id) || root).querySelector('.cal-c.sel'); if (s && s.focus) s.focus({ preventScroll: true });
});
