// «Última vez» (PR 5C de «Ejercicio», 22/12/2026): en el editor de una sesión asignada (y en una sesión nueva), cada ejercicio DESPLEGADO enseña en UNA línea cómo se prescribió la última vez que este paciente
// lo tuvo en una sesión anterior —«Última vez · 18 dic · 3 × 8 · 60 kg ↺»—, con un botón ↺ para recuperar esa prescripción y, al tocar la línea, un desplegable con las 3 últimas (fecha + prescripción, cada una recuperable).
// Prefijo «uvz» (acción propia, uvzAccion; el gestor central solo la enruta). Diseño: docs/ejercicio-diseno.md §21.
// Reglas: solo ESTE paciente (nunca otros pacientes ni plantillas), por id de ejercicio, sesiones estrictamente ANTERIORES a la fecha que se está planificando, sin la sesión que se edita y sin sesiones futuras (posteriores a hoy);
// entre las del mismo día manda el orden real del día. Una entrada por sesión (si el ejercicio sale dos veces en ella, la última aparición). Sin historial no se enseña NADA. Sin gráficos, valoraciones ni recomendaciones.
// No guarda nada: lo que enseña ya está en las sesiones. «Recuperar» copia la prescripción al ejercicio del borrador (copia independiente; la sesión de origen no se toca) y respeta la herencia del bloque.
// Una sola lectura de entSesiones por pintado del editor (uvzPrepara, desde blEditorHTML); nunca una búsqueda por ejercicio.

const UVZ_MAX = 3;
// Lo que es PRESCRIPCIÓN y se recupera. NO se toca: e (identidad), b (bloque), p (se recalcula con la herencia del bloque), note (indicaciones propias del ejercicio) ni la posición.
const UVZ_CLAVES = ['sets', 'reps', 'hold', 'dist', 'rest', 'load', 'mod', 'rpe', 'rir', 'tempo', 'ser'];

// ============ Datos (puros) ============
const uvzDosis = (v, mod) => { const t = pscDosisTxt(v, mod, false); return mod == 'rep' ? t.replace(/ rep$/, '') : t; };
// Texto compacto, solo con lo que tiene información: «3 × 8 · 60 kg», «4 × 30 s», «3 × 10 · 2 × 20 kg», «4 series personalizadas» (sin descanso, RPE, RIR ni tempo)
function uvzTxt(it) {
  if (!it) return '';
  const S = pscSeries(it), n = S.length; if (!n) return '';
  const V = pscVaria(S); if (V.dosis || V.load || V.rest || V.rpe || V.rir) return n + ' series personalizadas';
  const f0 = S[0], dz = uvzDosis(f0.dosis, pscMod(it)), ct = pscVacio(f0.load) ? '' : pscCargaVista(f0.load);
  return [dz ? n + ' × ' + dz : n + (n == 1 ? ' serie' : ' series'), ct].filter(Boolean).join(' · ');
}
// Índice de UN paciente: id de ejercicio → [{ fecha, sid, nombre, j, it, txt }], la más reciente primero, hasta 3. `fecha` = la que se planifica (solo cuentan las sesiones estrictamente anteriores), `excl` = id de la sesión que se edita
function uvzIndice(c, fecha, excl, hoy) {
  const M = new Map(); if (!c || !entFechaOk(fecha)) return M;
  entSesiones(c).forEach(s => {   // cronológico (fecha y orden dentro del día)
    if (s.id == excl || !entFechaOk(s.fecha) || s.fecha >= fecha || entFutura(s.fecha, hoy)) return;
    const its = (s.cont && s.cont.items) || [], vistos = new Set();
    for (let j = its.length - 1; j >= 0; j--) {   // de atrás adelante: la última aparición del ejercicio en esa sesión
      const it = its[j]; if (!it || !it.e || vistos.has(it.e)) continue; vistos.add(it.e);
      const txt = uvzTxt(it); if (!txt) continue;
      let L = M.get(it.e); if (!L) M.set(it.e, L = []);
      L.push({ fecha: s.fecha, sid: s.id, nombre: s.nombre, j, it, txt }); if (L.length > UVZ_MAX) L.shift();
    }
  });
  M.forEach(L => L.reverse());
  return M;
}
const uvzSig = it => JSON.stringify(UVZ_CLAVES.map(k => it[k]).concat([it.p]));
// ¿El ejercicio está como se añadió (valores de un ejercicio nuevo o heredados del bloque, sin series personalizadas ni opciones avanzadas)? Entonces recuperar no pisa nada escrito
function uvzSinTocar(c, it) {
  if (Array.isArray(it.ser) && it.ser.length) return false;
  if (it.mod || !pscVacio(it.dist) || !pscVacio(it.rpe) || !pscVacio(it.rir) || !pscVacio(it.tempo)) return false;
  const N = BL_NUEVO();
  return ['sets', 'reps', 'hold', 'rest', 'load'].every(f => blSigue(c, it, f) || blIgual(it[f], N[f]));
}
// Copia independiente de la prescripción de `ref` en `t` (c = contenedor del borrador, para la herencia del bloque). No modifica `ref`; deja e, b y note como estaban
function uvzAplica(c, t, ref) {
  UVZ_CLAVES.forEach(k => { if (ref[k] !== undefined && ref[k] !== null) t[k] = blClon(ref[k]); else delete t[k]; });
  if (Array.isArray(t.ser) && t.ser.length) pscSync(t); else delete t.ser;   // con series personalizadas el nº de series es el de las series y el ejercicio refleja la 1.ª
  // herencia del bloque: lo que coincide con el valor general sigue heredando; lo distinto queda como valor propio (personalizado)
  const bk = blDe(c, t); delete t.p;
  BL_CAMPOS.forEach(f => {
    if (!blDefine(bk, f) || !blCompat(t, f)) return;
    const ser = Array.isArray(t.ser) && t.ser.length;
    if (f == 'sets' && ser) { blPon(t, f, true); return; }   // con series personalizadas el nº de series es propio del ejercicio
    const V = ser && BL_SER.includes(f) ? t.ser.map(s => s[f]) : [t[f]];
    blPon(t, f, !V.every(v => blIgual(v, bk.def[f])));
  });
  return t;
}

// ============ Pantalla ============
let UVZ_IDX = null;                // Map del último pintado del editor (null = no se ofrece: plantilla, sin paciente, sin fecha válida o editor de rutinas)
const UVZ_AB = new WeakSet();      // ejercicio del borrador → desplegable de las 3 últimas abierto (solo pantalla; no se guarda ni se sincroniza)
// Contexto de la edición: paciente, fecha que se planifica y sesión que se excluye. null si no procede
function uvzCtx(M) {
  if (M) { const x = sfuCtx(); return x ? { c: x.c, fecha: x.fecha, excl: x.sid } : null; }   // lo asignado: sesión suelta o día de un plan semanal antiguo (no plantillas)
  if (typeof SES != 'undefined' && SES) { const c = (st.clients || []).find(y => y.id == SES.cid); return c && entFechaOk(SES.fecha) ? { c, fecha: SES.fecha, excl: '' } : null; }   // sesión NUEVA desde el calendario
  return null;
}
function uvzPrepara(M) { const x = uvzCtx(M); UVZ_IDX = x ? uvzIndice(x.c, x.fecha, x.excl, today()) : null; }
function uvzFecha(f) { const h = today(); return f.slice(0, 4) == h.slice(0, 4) ? fmtC(f) : fmtC(f) + ' ' + f.slice(0, 4); }
// La línea del ejercicio desplegado (vacía si no hay historial)
function uvzHTML(c, it, i, M) {
  if (!UVZ_IDX || !it || !it.e) return ''; const L = UVZ_IDX.get(it.e); if (!L || !L.length) return '';
  const a = `data-i="${i}" data-m="${M ? 1 : 0}"`, varios = L.length > 1, ab = varios && UVZ_AB.has(it);
  const rec = x => `<button type="button" class="uvz-r" data-a="uvzrec" ${a} data-sid="${esc(x.sid)}" data-j="${x.j}" aria-label="Recuperar la prescripción del ${esc(uvzFecha(x.fecha))}: ${esc(x.txt)}" title="Recuperar esta prescripción">↺</button>`;
  const dupl = f => L.filter(y => y.fecha == f).length > 1;   // dos sesiones el mismo día: se distingue por su nombre
  const txt = x => `<b>${esc(uvzFecha(x.fecha))}</b> · ${esc(x.txt)}${dupl(x.fecha) ? ` <small>· ${esc(x.nombre)}</small>` : ''}`;
  const cab = varios ? `<button type="button" class="uvz-l" data-a="uvzab" ${a} aria-expanded="${ab}" title="Ver las últimas prescripciones"><span class="uvz-t">Última vez · ${txt(L[0])}</span><span class="uvz-c" aria-hidden="true">${ic('chev', 14)}</span></button>`
    : `<span class="uvz-l"><span class="uvz-t">Última vez · ${txt(L[0])}</span></span>`;
  return `<div class="uvz"><div class="uvz-h">${cab}${rec(L[0])}</div>`
    + (varios ? `<div class="uvz-ls"${ab ? '' : ' hidden'}>${L.map(x => `<div class="uvz-f"><span class="uvz-t">${txt(x)}</span>${rec(x)}</div>`).join('')}</div>` : '') + '</div>';
}

// ============ Acciones ============
function uvzAccion(a, b) {
  if (a != 'uvzab' && a != 'uvzrec') return false;
  const M = b.dataset.m == '1', cont = blCont(M), i = +b.dataset.i, it = cont && cont.items && cont.items[i]; if (!it) return true;
  if (a == 'uvzab') {   // desplegar / plegar las 3 últimas (solo pantalla)
    const ab = !UVZ_AB.has(it); if (ab) UVZ_AB.add(it); else UVZ_AB.delete(it);
    const w = b.closest('.uvz'), ls = w && w.querySelector('.uvz-ls'); if (ls) ls.hidden = !ab; b.setAttribute('aria-expanded', ab); return true;
  }
  const x = uvzCtx(M); if (!x) { flash('Ya no se puede recuperar aquí'); return true; }
  const s = sacSes(x.c, b.dataset.sid), ref = s && s.cont && s.cont.items && s.cont.items[+b.dataset.j];
  if (!ref || ref.e != it.e || !entFechaOk(s.fecha) || s.fecha >= x.fecha || entFutura(s.fecha) || s.id == x.excl) { flash('Esa sesión ya no está disponible'); render(); return true; }   // el historial cambió (otro dispositivo): se repinta con lo que hay
  const cont2 = blCont(M), prueba = blClon(it); uvzAplica(cont2, prueba, ref);
  if (uvzSig(prueba) == uvzSig(it)) { flash('Este ejercicio ya tiene esa prescripción'); return true; }
  const f = uvzFecha(s.fecha);
  if (!uvzSinTocar(cont2, it) && !confirm(`Este ejercicio ya tiene una prescripción escrita:\n${uvzTxt(it) || 'sin datos'}\n\nSe sustituirá por la del ${f}:\n${uvzTxt(ref)}\n\n¿Continuar?`)) return true;
  uvzAplica(cont2, it, ref);
  if (typeof pscHint != 'undefined') pscHint.delete(it);   // las pistas de pantalla (unidad, tipo de carga…) valían para el valor anterior
  if (typeof pscAb != 'undefined') pscAb.delete(it);
  UVZ_AB.delete(it);   // el desplegable se cierra: los campos recuperados quedan a la vista
  if (!M) save(); if (M && aed) aed.pick = null; render(); flash('Prescripción del ' + f + ' recuperada');
  return true;
}
