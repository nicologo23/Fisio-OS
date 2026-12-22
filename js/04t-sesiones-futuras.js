// «Aplicar a sesiones futuras» (PR 5C, 22/12/2026): al editar una sesión ya asignada, una acción OPCIONAL por ejercicio para llevar lo que se acaba de cambiar (series, repeticiones, tiempo o distancia, carga e implementos, descanso, RPE, RIR, tempo)
// a las sesiones POSTERIORES de ese paciente que contienen el mismo ejercicio. Datos puros arriba (`sfu…`, sin HTML) y la hoja y el botón debajo. Diseño y decisiones: docs/ejercicio-diseno.md §21.
// Reglas (todas probadas en tests/sesiones-futuras.js):
//   · Solo el MISMO paciente y el mismo ejercicio por su id (nunca por el nombre). Si aparece varias veces en una sesión, cada aparición es un destino y se distingue por su posición (A2, 3…).
//   · NUNCA se tocan sesiones pasadas ni de hoy: solo las que son posteriores a hoy Y a la fecha de la sesión de referencia (si la referencia es antigua, solo las futuras). Tampoco la propia sesión de referencia: esa se guarda con «Guardar cambios».
//   · Solo se cambian los campos marcados de ese ejercicio; ningún otro ejercicio, campo, paciente, rutina ni plantilla. Nunca se sustituye una rutina entera.
//   · Lo que no encaja NO se sobrescribe en silencio: otra modalidad (repeticiones / tiempo / distancia), otra unidad de carga o otra estructura de series (uniforme frente a personalizadas, o distinto nº de series) se enseña aparte con su motivo y no se marca.
//   · Se valida TODO antes de escribir y se escribe de una vez: si algo ha cambiado (p. ej. por una sincronización) no se aplica nada. Un solo save().
// Todos los nombres empiezan por «sfu» (comprobar con grep antes de añadir otro). Acciones data-a «sfu…» (sfuAccion). Estado solo en memoria. La hoja es una capa a pantalla completa fuera de #app con data-noswipe (los gestos de deslizar no se tocan).
const SFU_CAMPOS = ['sets', 'dosis', 'load', 'rest', 'rpe', 'rir', 'tempo'];   // en este orden se enseñan
const sfuNorm = v => String(v == null ? '' : v).trim();
const sfuSer = it => Array.isArray(it && it.ser) && it.ser.length > 0;
const sfuEt = (f, it) => ({ sets: 'Series', dosis: PSC_MODOS[pscMod(it)], load: 'Carga', rest: 'Descanso', rpe: 'RPE', rir: 'RIR', tempo: 'Tempo' }[f]);
// Valores de un campo, uno por serie (con series personalizadas) o uno solo (uniforme)
function sfuVals(it, f) { const g = f == 'dosis' ? pscCf(it) : f; return sfuSer(it) ? it.ser.map(s => s[g]) : [it[g]]; }
// Campos que se pueden ofrecer: solo los que tienen un valor en el ejercicio de referencia (aplicar nunca deja nada en blanco). Las series (su número) solo con series uniformes: con personalizadas el número es parte de su estructura
function sfuOfrece(ref) {
  const L = []; if (!sfuSer(ref) && blSetsN(ref) >= 1) L.push('sets');
  ['dosis', 'load', 'rest', 'rpe', 'rir'].forEach(f => { if (sfuVals(ref, f).some(v => !pscVacio(v))) L.push(f); });
  if (!pscVacio(ref.tempo)) L.push('tempo'); return L;
}
// Texto de un campo para enseñarlo («60 kg», «8», «2 × 20 kg», «40 · 45 · 50 kg»…)
function sfuTxt(it, f) {
  if (f == 'sets') { const n = blSetsN(it); return n + (n == 1 ? ' serie' : ' series'); }
  if (f == 'tempo') return sfuNorm(it.tempo);
  const mod = pscMod(it), fm = v => (pscVacio(v) ? '–' : f == 'dosis' ? pscDosisTxt(v, mod) : f == 'load' ? pscCargaVista(v) : f == 'rest' ? sfuNorm(v) + ' s' : sfuNorm(v));
  const V = sfuVals(it, f).map(fm); if (V.every(x => x == V[0])) return V[0];
  const m = V.map(x => /^(.*?)( (?:rep|kg|s|min|m|km|% RM|% PC))$/.exec(x));   // «40 kg · 45 kg · 50 kg» → «40 · 45 · 50 kg» (la unidad una sola vez cuando es la misma)
  return m.every(x => x && x[2] == m[0][2]) ? m.map(x => x[1]).join(' · ') + m[0][2] : V.join(' · ');
}
// Qué campos ha cambiado quien edita respecto a la versión guardada del ejercicio (para marcarlos ya): solo entre los que se ofrecen
function sfuCambiados(ref, orig) {
  if (!orig) return [];
  return sfuOfrece(ref).filter(f => f == 'sets' ? blSetsN(ref) != blSetsN(orig) : f == 'tempo' ? sfuNorm(ref.tempo) != sfuNorm(orig.tempo) : JSON.stringify(sfuVals(ref, f).map(sfuNorm)) != JSON.stringify(sfuVals(orig, f).map(sfuNorm)) || (f == 'dosis' && pscMod(ref) != pscMod(orig)));
}
// ¿Encaja este campo en ese ejercicio de destino? '' = sí; si no, el motivo (corto, para enseñarlo)
function sfuMotivo(ref, t, f) {
  if (f == 'tempo') return '';
  const rc = sfuSer(ref), tc = sfuSer(t);
  if (f == 'sets') return tc ? 'Tiene series personalizadas' : '';
  if (rc != tc) return tc ? 'Tiene series personalizadas' : 'No tiene series personalizadas';
  if (rc && ref.ser.length != t.ser.length) return 'Distinto nº de series';
  if (f == 'dosis' && pscMod(ref) != pscMod(t)) return 'Se hace por ' + { rep: 'repeticiones', t: 'tiempo', d: 'distancia' }[pscMod(t)];
  if (f == 'load') { const a = sfuVals(ref, f), b = sfuVals(t, f); for (let k = 0; k < a.length; k++) if (!pscVacio(a[k]) && !pscVacio(b[k]) && pscCargaP(a[k]).t != pscCargaP(b[k]).t) return 'Otra unidad de carga'; }
  return '';
}
const sfuIgual = (ref, t, f) => (f == 'sets' ? blSetsN(ref) == blSetsN(t) : f == 'tempo' ? sfuNorm(ref.tempo) == sfuNorm(t.tempo) : JSON.stringify(sfuVals(ref, f).map(sfuNorm)) == JSON.stringify(sfuVals(t, f).map(sfuNorm)));
// Comprobación de UN destino con los campos marcados → { ok, motivo, igual }: ok = se puede escribir y cambia algo; igual = ya tiene esos valores
function sfuEstado(ref, t, campos) {
  for (const f of campos) { const m = sfuMotivo(ref, t, f); if (m) return { ok: false, motivo: m, igual: false }; }
  if (campos.every(f => sfuIgual(ref, t, f))) return { ok: false, motivo: 'Ya tiene esos valores', igual: true };
  return { ok: true, motivo: '', igual: false };
}
// Apariciones del ejercicio en sesiones POSTERIORES a hoy y a la fecha de referencia, sin la propia sesión de referencia (lectura única: entSesiones). → [{ sid, fecha, nombre, j, it, cont, k, pos (etiqueta si se repite en la sesión) }]
function sfuObjetivos(c, ej, fechaRef, sidRef, hoy) {
  hoy = hoy || today(); if (!c || !ej || !entFechaOk(fechaRef)) return [];
  const desde = entSuma(fechaRef > hoy ? fechaRef : hoy, 1), L = [];
  entSesiones(c, { desde }).forEach(s => {
    if (s.id == sidRef) return; const its = (s.cont && s.cont.items) || [], N = blNums(s.cont), hay = its.filter(x => x && x.e == ej);
    its.forEach((it, j) => { if (it && it.e == ej) L.push({ sid: s.id, fecha: s.fecha, nombre: s.nombre, j, it, cont: s.cont, k: s.k, pos: hay.length > 1 ? N[j] : '' }); });
  });
  return L;
}
// Cuántas apariciones futuras tiene cada ejercicio (UNA lectura, para saber en qué ejercicios enseñar el botón) → Map(idEjercicio → n)
function sfuIndice(c, fechaRef, sidRef, hoy) {
  const M = new Map(), desde = entSuma(fechaRef > (hoy || today()) ? fechaRef : (hoy || today()), 1);
  if (!c || !entFechaOk(fechaRef)) return M;
  entSesiones(c, { desde }).forEach(s => { if (s.id != sidRef) ((s.cont && s.cont.items) || []).forEach(it => { if (it && it.e) M.set(it.e, (M.get(it.e) || 0) + 1); }); });
  return M;
}
// Escribe en UN destino los campos marcados (el destino ya está comprobado). Usa las mismas operaciones que el editor, así la herencia del bloque (valores personalizados) se mantiene bien
function sfuEscribe(cont, ref, t, campos) {
  const cf = pscCf(ref);
  campos.forEach(f => {
    if (f == 'tempo') { t.tempo = ref.tempo; return; }
    if (f == 'sets') { blEdita(cont, t, 'sets', ref.sets); return; }
    const g = f == 'dosis' ? cf : f;
    if (sfuSer(t)) ref.ser.forEach((s, k) => pscEditaSerie(cont, t, k, g, s[g] == null ? '' : s[g]));
    else if (f == 'rpe' || f == 'rir') { if (pscVacio(ref[f])) delete t[f]; else t[f] = ref[f]; }
    else blEdita(cont, t, g, ref[g]);
  });
}
// Aplicar. `claves` = [{ sid, j }] de los destinos elegidos. Se vuelve a leer y comprobar TODO; si algo no cuadra no se escribe nada → { ok, motivo, n (apariciones), nSes (sesiones) }
function sfuAplica(c, ref, campos, claves, fechaRef, sidRef, hoy) {
  const R = { ok: false, motivo: '', n: 0, nSes: 0 };
  campos = SFU_CAMPOS.filter(f => (campos || []).includes(f));
  if (!c || !ref || !ref.e) { R.motivo = 'No se puede aplicar'; return R; }
  if (!campos.length) { R.motivo = 'Elige qué aplicar'; return R; }
  const of = sfuOfrece(ref); if (campos.some(f => !of.includes(f))) { R.motivo = 'Hay un campo que no tiene valor para aplicar'; return R; }
  if (!(claves || []).length) { R.motivo = 'Elige las sesiones'; return R; }
  const ob = sfuObjetivos(c, ref.e, fechaRef, sidRef, hoy), D = [];
  for (const k of claves) {
    const o = ob.find(x => x.sid == k.sid && x.j == k.j);
    if (!o) { R.motivo = 'Una de las sesiones elegidas ha cambiado o ya no es posterior a hoy. No se ha aplicado nada'; return R; }
    const e = sfuEstado(ref, o.it, campos); if (!e.ok) { R.motivo = 'Una de las sesiones elegidas ya no admite el cambio (' + e.motivo.toLowerCase() + '). No se ha aplicado nada'; return R; }
    if (D.some(x => x.o === o)) continue; D.push({ o });
  }
  const conts = new Set(); D.forEach(x => { sfuEscribe(x.o.cont, ref, x.o.it, campos); conts.add(x.o.cont); });
  conts.forEach(ct => blNormaliza(ct));
  R.ok = true; R.n = D.length; R.nSes = new Set(D.map(x => x.o.sid)).size; return R;
}

// ============ Pantalla ============
let SFU = null, SFU_IDX = null;   // SFU: { cid, sid, fecha, i, ref (copia del ejercicio), nombre, orig, campos[], off{} (destinos desmarcados) }; SFU_IDX: Map del ejercicio → nº de apariciones futuras (se recalcula en cada pintado del editor)
const sfuCli = id => (st.clients || []).find(x => x.id == id) || null;
const sfuClave = o => o.sid + '#' + o.j;
// Contexto del editor de sesiones asignadas (borrador aed): paciente, id de la sesión de referencia y su fecha. null si no se puede ofrecer (plantilla, sin paciente, fecha no válida)
function sfuCtx() {
  if (!aed || aed.tpl) return null; const c = aeCli(); if (!c) return null;
  const sid = aed.k == 'p' ? 'p:' + aed.id : 'w:' + aed.id + ':' + aed.d, d = aed.draft, f = aed.k == 'p' ? d.date : (aeFechaOk(d.start) ? new Date(pd(d.start) + aed.d * 864e5).toISOString().slice(0, 10) : '');
  return entFechaOk(f) ? { c, sid, fecha: f } : null;
}
// Se llama al pintar el editor de lo asignado: prepara el índice (una sola lectura por pintado)
function sfuPrepara() { const x = sfuCtx(); SFU_IDX = x ? sfuIndice(x.c, x.fecha, x.sid) : null; }
// Botón dentro de cada ejercicio desplegado: solo si existe en alguna sesión posterior de este paciente (si no, no hay nada que enseñar)
function sfuBtnHTML(c, it, i, M) {
  if (!M || !SFU_IDX || !it || !it.e) return ''; const n = SFU_IDX.get(it.e) || 0; if (!n || !sfuOfrece(it).length) return '';
  return `<div class="psc-fu"><button type="button" class="psc-b" data-a="sfuab" data-i="${i}" data-m="1"><span>Aplicar a sesiones futuras<small>${n == 1 ? 'Aparece en 1 sesión posterior' : 'Aparece en ' + n + ' sesiones posteriores'}</small></span><span class="bli-c">${ic('chev', 14)}</span></button></div>`;
}
function sfuAbre(i) {
  const x = sfuCtx(), cont = x && blCont(1), it = cont && cont.items[i]; if (!it) return;
  if (!sfuOfrece(it).length) { flash('Este ejercicio no tiene nada que aplicar'); return; }
  const ref = blClon(it); let orig = null;
  try { const o = JSON.parse(aed.orig), oc = aed.k == 'p' ? o : o.days[aed.d], m = (oc.items || []).filter(y => y && y.e == it.e); orig = m.length == 1 ? m[0] : (oc.items[i] && oc.items[i].e == it.e ? oc.items[i] : null); } catch (e) { orig = null; }
  const e = byId(it.e); SFU = { cid: x.c.id, sid: x.sid, fecha: x.fecha, i, ref, nombre: e ? e.n : 'Ejercicio', orig, campos: sfuCambiados(ref, orig), off: {} };
  sfuPinta();
}
function sfuCierra() { SFU = null; sfuPinta(); }
function sfuValida() { if (SFU) { const x = sfuCtx(); if (!x || x.c.id != SFU.cid || x.sid != SFU.sid) { SFU = null; sfuPinta(); } } }
// Lo que se enseña: destinos ordenados (fecha, orden) en «se aplican» y «no se tocan» (con su motivo), y el resumen
function sfuCalc() {
  const S = SFU, c = sfuCli(S.cid), campos = SFU_CAMPOS.filter(f => S.campos.includes(f)), A = [], N = [];
  sfuObjetivos(c, S.ref.e, S.fecha, S.sid).forEach(o => { const e = campos.length ? sfuEstado(S.ref, o.it, campos) : { ok: false, motivo: '', igual: false }; (e.ok ? A : N).push(Object.assign({ e }, o)); });
  const sel = A.filter(o => !S.off[sfuClave(o)]), ses = new Set(sel.map(o => o.sid)).size;
  return { campos, A, N, sel, ses };
}
const sfuLista = L => (L.length < 2 ? L[0] || '' : L.slice(0, -1).join(', ') + ' y ' + L[L.length - 1]);
function sfuResumen(X) {
  const S = SFU; if (!X.campos.length) return 'Elige qué aplicar';
  if (!X.sel.length) return 'Elige al menos una sesión';
  const f = X.sel.map(o => o.fecha).sort(), et = X.campos.map(k => sfuEt(k, S.ref).toLowerCase());
  return sfuLista(et).replace(/^./, m => m.toUpperCase()) + ' en ' + sacPlural(X.ses, 'sesión', 'sesiones') + (f[0] == f[f.length - 1] ? ' · ' + fmtC(f[0]) : ' · del ' + fmtC(f[0]) + ' al ' + fmtC(f[f.length - 1]));
}
const sfuFila = (on, acc, dat, t1, t2, no) => `<div class="sxr${on ? ' on' : ''}${no ? ' sfu-no' : ''}" role="checkbox" aria-checked="${!!on}"${no ? ' aria-disabled="true"' : ' tabindex="0"'}${no ? '' : ` data-a="${acc}" ${dat}`}><span class="sxt"><b>${esc(t1)}</b><small class="mut">${esc(t2)}</small></span><span class="sxck" aria-hidden="true">${on ? ic('check', 14) : ''}</span></div>`;
function sfuCuerpoHTML(X) {
  const S = SFU, of = sfuOfrece(S.ref), dt = o => sacTxtDia(o.fecha) + ' · ' + o.nombre + (o.pos ? ' · ' + o.pos : ''), it = o => pscLinea(o.it) || 'Sin datos';
  const campos = of.map(f => sfuFila(S.campos.includes(f), 'sfucampo', `data-f="${f}"`, sfuEt(f, S.ref), sfuTxt(S.ref, f), false)).join('');
  const hay = X.campos.length > 0, todos = X.A.length && X.sel.length == X.A.length;
  const ses = !hay ? '<p class="mut sfu-h2">Marca arriba lo que quieres aplicar.</p>'
    : (X.A.length ? `<div class="sfu-hd"><span class="sfu-h">En qué sesiones</span><button type="button" class="sfu-tg" data-a="sfutodas">${todos ? 'Quitar todas' : 'Marcar todas'}</button></div>${X.A.map(o => sfuFila(!S.off[sfuClave(o)], 'sfuses', `data-k="${esc(sfuClave(o))}"`, dt(o), it(o), false)).join('')}` : '<p class="mut sfu-h2">Ninguna sesión posterior admite estos cambios.</p>')
      + (X.N.length ? `<div class="sfu-hd"><span class="sfu-h">No se tocan</span></div>${X.N.map(o => sfuFila(false, '', '', dt(o), o.e.motivo, true)).join('')}` : '');
  return `<div class="sfu-hd"><span class="sfu-h">Qué aplicar</span></div>${campos}${ses}`;
}
function sfuPieHTML(X) { return `<p class="sfu-res" aria-live="polite">${esc(sfuResumen(X))}</p><button type="button" class="pri" data-a="sfuok"${X.sel.length && X.campos.length ? '' : ' disabled'}>${X.sel.length ? 'Aplicar a ' + sacPlural(X.ses, 'sesión', 'sesiones') : 'Aplicar'}</button>`; }
function sfuPinta() {
  let r = document.getElementById('sfuov'); if (!r) { r = document.createElement('div'); r.id = 'sfuov'; document.body.appendChild(r); }
  if (!SFU) { r.innerHTML = ''; return; }
  const X = sfuCalc();
  r.innerHTML = `<div class="sxov sfuov" data-noswipe role="dialog" aria-modal="true" aria-label="Aplicar a sesiones futuras"><div class="sxp"><div class="sxtop"><div class="sxhd"><button type="button" class="sxcan" data-a="sfucerrar">Cancelar</button><div class="sxdest"><small class="mut">Aplicar a sesiones futuras</small><b>${esc(SFU.nombre)}</b></div></div></div><div class="sxbody" id="sfu-cu">${sfuCuerpoHTML(X)}</div><div class="sxfoot" id="sfu-pie">${sfuPieHTML(X)}</div></div></div>`;
}
function sfuRefresca() { if (!SFU) return; const X = sfuCalc(), cu = document.getElementById('sfu-cu'), pie = document.getElementById('sfu-pie'); if (!cu || !pie) { sfuPinta(); return; } cu.innerHTML = sfuCuerpoHTML(X); pie.innerHTML = sfuPieHTML(X); }
function sfuConfirma() {
  const S = SFU; if (!S) return true; const c = sfuCli(S.cid); if (!c) { sfuCierra(); return true; }
  const X = sfuCalc(), R = sfuAplica(c, S.ref, X.campos, X.sel.map(o => ({ sid: o.sid, j: o.j })), S.fecha, S.sid);
  if (!R.ok) { flash(R.motivo, 4200); sfuRefresca(); return true; }
  save(); SFU = null; sfuPinta(); render();
  flash('Aplicado en ' + sacPlural(R.nSes, 'sesión futura', 'sesiones futuras') + (R.n != R.nSes ? ' (' + R.n + ' ejercicios)' : ''), 3200);
  return true;
}
function sfuAccion(a, b) {
  if (a == 'sfuab') { sfuAbre(+b.dataset.i); return true; }
  if (a == 'sfucerrar') { sfuCierra(); return true; }
  if (!SFU) return a.slice(0, 3) == 'sfu';
  if (a == 'sfucampo') { const f = b.dataset.f, k = SFU.campos.indexOf(f); if (k >= 0) SFU.campos.splice(k, 1); else SFU.campos.push(f); sfuRefresca(); }
  else if (a == 'sfuses') { const k = b.dataset.k; if (SFU.off[k]) delete SFU.off[k]; else SFU.off[k] = true; sfuRefresca(); }
  else if (a == 'sfutodas') { const X = sfuCalc(), todos = X.A.length && X.sel.length == X.A.length; SFU.off = {}; if (todos) X.A.forEach(o => { SFU.off[sfuClave(o)] = true; }); sfuRefresca(); }
  else if (a == 'sfuok') return sfuConfirma();
  else return false;
  return true;
}
// Teclado: Intro o espacio sobre una fila marcable (como en el selector de ejercicios)
document.addEventListener('keydown', ev => { const t = ev.target; if ((ev.key == 'Enter' || ev.key == ' ') && t && t.classList && t.classList.contains('sxr') && t.closest && t.closest('.sfuov')) { ev.preventDefault(); t.click(); } });
