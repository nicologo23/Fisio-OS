// «Aplicar a sesiones futuras» (PR 5C, 22/12/2026; correcciones del PR #77, v-85): al editar una sesión ya asignada, una acción OPCIONAL por ejercicio para llevar lo que se acaba de cambiar (series, repeticiones, tiempo o distancia, carga e implementos, descanso, RPE, RIR, tempo)
// a las sesiones POSTERIORES de ese paciente que contienen el mismo ejercicio. Datos puros arriba (`sfu…`, sin HTML) y la hoja y el botón debajo. Diseño y decisiones: docs/ejercicio-diseno.md §21.
// Reglas (todas probadas en tests/sesiones-futuras.js y tests/sesiones-futuras-correcciones.js):
//   · Solo el MISMO paciente y el mismo ejercicio por su id (nunca por el nombre). Si aparece varias veces en una sesión, cada aparición es un destino y se distingue por su posición (A2, 3…).
//   · NUNCA se tocan sesiones pasadas ni de hoy: solo las que son posteriores a hoy Y a la fecha de la sesión de referencia (si la referencia es antigua, solo las futuras).
//   · Solo se cambian los campos marcados de ese ejercicio; ningún otro ejercicio, campo, paciente, rutina ni plantilla. Nunca se sustituye una rutina entera.
//   · UN HUECO NO BORRA (v-85): solo se aplican los valores CON información de la referencia, serie a serie; lo que la referencia deja vacío deja intacto lo que haya en el destino (RIR 0 y descanso 0 son valores). La previsualización, la comprobación de «ya tiene esos valores» y la escritura salen de la MISMA lista de operaciones (`sfuOps`).
//   · Lo que no encaja NO se sobrescribe en silencio: otra modalidad (repeticiones / tiempo / distancia), otra unidad de carga o otra estructura de series (uniforme frente a personalizadas, o distinto nº de series) se enseña aparte con su motivo y no se marca.
//   · SELECCIÓN POSITIVA (v-85): solo se aplica a las apariciones que la persona VIO marcadas y tal como las vio (su firma: sesión, fecha, ejercicio, nº de aparición, posición, modalidad, unidad de carga, series y valores). Lo nuevo o cambiado queda SIN marcar; si cambia algo marcado antes de confirmar, no se escribe nada, se actualiza la lista y se vuelve a confirmar.
//   · GUARDADO CONJUNTO (v-85): confirmar = «Guardar y aplicar». La sesión de referencia (con todos sus cambios pendientes) y las futuras elegidas se validan primero y se guardan JUNTAS, con una sola escritura; las demás sesiones del mismo plan semanal antiguo se leen y se escriben sobre «cómo quedaría» el plan (nada se pisa con un borrador viejo). Cancelar no guarda nada.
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
// Operaciones CONCRETAS que cambiarían UN destino con los campos marcados (el destino ya encaja: `sfuMotivo` vacío). Solo cuentan los valores CON información en la referencia —serie a serie— que aún no estén en el destino:
// un hueco de la referencia no borra nada (el destino conserva lo suyo en esa serie) y un valor que ya coincide no se vuelve a escribir. → [{ f, g?, k? (serie), v }]
function sfuOps(ref, t, campos) {
  const O = [], cf = pscCf(ref);
  campos.forEach(f => {
    if (f == 'sets') { if (!sfuSer(ref) && !sfuSer(t) && blSetsN(ref) >= 1 && blSetsN(ref) != blSetsN(t)) O.push({ f, v: ref.sets }); return; }
    if (f == 'tempo') { if (!pscVacio(ref.tempo) && sfuNorm(ref.tempo) != sfuNorm(t.tempo)) O.push({ f, v: ref.tempo }); return; }
    const g = f == 'dosis' ? cf : f;
    if (sfuSer(ref)) ref.ser.forEach((s, k) => { if (!pscVacio(s[g]) && (!sfuSer(t) || sfuNorm(t.ser[k] && t.ser[k][g]) != sfuNorm(s[g]))) O.push({ f, g, k, v: s[g] }); });
    else if (!pscVacio(ref[g]) && sfuNorm(t[g]) != sfuNorm(ref[g])) O.push({ f, g, v: ref[g] });
  });
  return O;
}
const sfuIgual = (ref, t, f) => !sfuOps(ref, t, [f]).length;
// Comprobación de UN destino con los campos marcados → { ok, motivo, igual }: ok = se puede escribir y cambia algo; igual = ya tiene esos valores (tras ignorar lo que la referencia deja vacío)
function sfuEstado(ref, t, campos) {
  for (const f of campos) { const m = sfuMotivo(ref, t, f); if (m) return { ok: false, motivo: m, igual: false }; }
  if (!sfuOps(ref, t, campos).length) return { ok: false, motivo: 'Ya tiene esos valores', igual: true };
  return { ok: true, motivo: '', igual: false };
}
// Apariciones del ejercicio en sesiones POSTERIORES a hoy y a la fecha de referencia, sin la propia sesión de referencia (lectura única: entSesiones). → [{ sid, fecha, nombre, j (posición), n (nº de aparición de ESTE ejercicio en la sesión), it, cont, k, pos (etiqueta si se repite en la sesión) }]
function sfuObjetivos(c, ej, fechaRef, sidRef, hoy) {
  hoy = hoy || today(); if (!c || !ej || !entFechaOk(fechaRef)) return [];
  const desde = entSuma(fechaRef > hoy ? fechaRef : hoy, 1), L = [];
  entSesiones(c, { desde }).forEach(s => {
    if (s.id == sidRef) return; const its = (s.cont && s.cont.items) || [], N = blNums(s.cont), hay = its.filter(x => x && x.e == ej); let n = 0;
    its.forEach((it, j) => { if (it && it.e == ej) L.push({ sid: s.id, fecha: s.fecha, nombre: s.nombre, j, n: n++, it, cont: s.cont, k: s.k, pos: hay.length > 1 ? N[j] : '' }); });
  });
  return L;
}
// Firma de UNA aparición: qué aparición es (sesión, fecha, ejercicio, nº de aparición y posición) y lo que la persona revisó de ella (modalidad, unidad de carga, estructura de series y todos los valores).
// Si cambia cualquiera de estas cosas, ya no es lo que se vio y no se escribe en ella sin volver a elegirla. No depende de los campos marcados.
function sfuFirma(o) {
  const it = o.it, V = f => sfuVals(it, f).map(sfuNorm);
  return JSON.stringify([o.sid, o.fecha, it.e, o.n, o.j, pscMod(it), sfuSer(it) ? it.ser.length : 0, sfuVals(it, 'load').map(v => (pscVacio(v) ? '' : pscCargaP(v).t)), blSetsN(it), V('dosis'), V('load'), V('rest'), V('rpe'), V('rir'), sfuNorm(it.tempo)]);
}
// Cuántas apariciones futuras tiene cada ejercicio (UNA lectura, para saber en qué ejercicios enseñar el botón) → Map(idEjercicio → n)
function sfuIndice(c, fechaRef, sidRef, hoy) {
  const M = new Map(), desde = entSuma(fechaRef > (hoy || today()) ? fechaRef : (hoy || today()), 1);
  if (!c || !entFechaOk(fechaRef)) return M;
  entSesiones(c, { desde }).forEach(s => { if (s.id != sidRef) ((s.cont && s.cont.items) || []).forEach(it => { if (it && it.e) M.set(it.e, (M.get(it.e) || 0) + 1); }); });
  return M;
}
// Escribe en UN destino las operaciones de `sfuOps` (el destino ya está comprobado). Usa las mismas operaciones que el editor, así la herencia del bloque (valores personalizados) se mantiene bien
function sfuEscribe(cont, ref, t, campos) {
  sfuOps(ref, t, campos).forEach(o => {
    if (o.f == 'tempo') t.tempo = o.v;
    else if (o.f == 'sets') blEdita(cont, t, 'sets', o.v);
    else if (o.k != null) pscEditaSerie(cont, t, o.k, o.g, o.v);
    else if (o.f == 'rpe' || o.f == 'rir') t[o.f] = o.v;
    else blEdita(cont, t, o.g, o.v);
  });
}
// Aplicar. `claves` = [{ sid, j, firma? }] de los destinos elegidos (con `firma`, además, tienen que seguir siendo EXACTAMENTE lo que se vio). Se vuelve a leer y comprobar TODO; si algo no cuadra no se escribe nada → { ok, motivo, n (apariciones), nSes (sesiones) }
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
    if (!o || (k.firma != null && sfuFirma(o) != k.firma)) { R.motivo = 'Una de las sesiones elegidas ha cambiado o ya no es posterior a hoy. No se ha aplicado nada'; return R; }
    const e = sfuEstado(ref, o.it, campos); if (!e.ok) { R.motivo = 'Una de las sesiones elegidas ya no admite el cambio (' + e.motivo.toLowerCase() + '). No se ha aplicado nada'; return R; }
    if (D.some(x => x.o === o)) continue; D.push({ o });
  }
  // Todo comprobado: se escribe de una vez. Si algo fallara a medias, cada sesión toca vuelve a como estaba (nunca un estado a medias)
  const conts = [...new Set(D.map(x => x.o.cont))], copia = conts.map(ct => JSON.stringify(ct));
  try { D.forEach(x => sfuEscribe(x.o.cont, ref, x.o.it, campos)); conts.forEach(ct => blNormaliza(ct)); }
  catch (er) { conts.forEach((ct, i) => { Object.keys(ct).forEach(k => { delete ct[k]; }); Object.assign(ct, JSON.parse(copia[i])); }); R.motivo = 'No se ha podido aplicar. No se ha cambiado nada'; return R; }
  R.ok = true; R.n = D.length; R.nSes = new Set(D.map(x => x.o.sid)).size; return R;
}

// ============ Pantalla ============
// SFU: { cid, sid, fecha, i, ref (copia del ejercicio), nombre, orig, campos[],
//   vis: Map(clave → firma) de las apariciones que se pintaron la última vez (lo que la persona VIO), off: Set de claves SIN marcar (las que quitó, y las que aparecieron o cambiaron después de enseñarlas),
//   sel: Map(clave → { clave, sid, j, firma }) de las apariciones pintadas MARCADAS la última vez = lo único que se aplicará, aviso (texto fijo en el pie hasta la siguiente acción: el aviso emergente `#msg` queda DETRÁS de la hoja), ult (último modelo pintado) }
// SFU_IDX: Map del ejercicio → nº de apariciones futuras (se recalcula en cada pintado del editor)
let SFU = null, SFU_IDX = null;
const SFU_AVISO = 'Han cambiado datos de algunas sesiones. Revisa la lista y confirma de nuevo.';
// Aviso dentro de la hoja (queda fijo en el pie hasta la siguiente acción)
function sfuAvisa(t) { const S = SFU; if (!S) return; S.aviso = t || ''; const pie = document.getElementById('sfu-pie'); if (pie && S.ult) pie.innerHTML = sfuPieHTML(S.ult); }
const sfuCli = id => (st.clients || []).find(x => x.id == id) || null;
const sfuClave = o => o.sid + '#' + o.n;   // sesión + nº de aparición del ejercicio en ella (la posición exacta va en la firma)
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
// El paciente TAL COMO QUEDARÍA al guardar la sesión de referencia: su registro sustituido por «después» (los demás, los mismos objetos). Sobre esta vista se enseñan, se comprueban y se escriben las sesiones futuras: así las del mismo plan semanal antiguo
// se leen y se escriben sobre lo que se va a guardar y nada se pisa con un borrador viejo. No toca ningún dato. → { P (aePlan), c }
function sfuVista() {
  const P = aePlan(); if (!P.ok) return { P };
  const sub = x => (x === P.o ? P.after : x);
  return { P, c: Object.assign({}, P.cl, { plans: (P.cl.plans || []).map(sub), weeks: (P.cl.weeks || []).map(sub) }) };
}
function sfuAbre(i) {
  const x = sfuCtx(), cont = x && blCont(1), it = cont && cont.items[i]; if (!it) return;
  if (!sfuOfrece(it).length) { flash('Este ejercicio no tiene nada que aplicar'); return; }
  const P = aePlan(); if (!P.ok) { flash(P.msg, 4200); return; }   // lo primero: la sesión de referencia tiene que poder guardarse (se guarda junto con lo que se aplique)
  const ref = blClon(it); let orig = null;
  try { const o = JSON.parse(aed.orig), oc = aed.k == 'p' ? o : o.days[aed.d], m = (oc.items || []).filter(y => y && y.e == it.e); orig = m.length == 1 ? m[0] : (oc.items[i] && oc.items[i].e == it.e ? oc.items[i] : null); } catch (e) { orig = null; }
  const e = byId(it.e); SFU = { cid: x.c.id, sid: x.sid, fecha: x.fecha, i, ref, nombre: e ? e.n : 'Ejercicio', orig, campos: sfuCambiados(ref, orig), vis: new Map(), off: new Set(), sel: new Map(), aviso: '', ult: null };
  const X = sfuCalc(); if (!X.P.ok) { sfuFalla(X); return; }
  sfuReconcilia(X, true); sfuPinta(X);
}
function sfuCierra() { SFU = null; sfuPinta(); }
function sfuFalla(X) { flash(X.P.msg, 4200); SFU = null; sfuPinta(); }
function sfuValida() { if (SFU) { const x = sfuCtx(); if (!x || x.c.id != SFU.cid || x.sid != SFU.sid) { SFU = null; sfuPinta(); } } }
// Lo que se enseña: los destinos (fecha, orden) en «se aplican» (A) y «no se tocan» (N, con su motivo), leídos sobre la vista tal como quedaría tras guardar. Cada uno con su clave y su firma
function sfuCalc() {
  const S = SFU, V = sfuVista(), campos = SFU_CAMPOS.filter(f => S.campos.includes(f)), A = [], N = [];
  if (!V.P.ok) return { P: V.P, campos, A, N, sel: [], ses: 0, sucio: false };
  sfuObjetivos(V.c, S.ref.e, S.fecha, S.sid).forEach(o => { o.clave = sfuClave(o); o.firma = sfuFirma(o); const e = campos.length ? sfuEstado(S.ref, o.it, campos) : { ok: false, motivo: '', igual: false }; (e.ok ? A : N).push(Object.assign({ e }, o)); });
  return { P: V.P, c: V.c, campos, A, N, sel: [], ses: 0, sucio: aeSucio() };
}
// Pone al día lo que la persona ve y lo que está marcado, con los datos de AHORA. Una aparición NUEVA (que no se había enseñado) o CAMBIADA (distinta a la que se enseñó) queda SIN marcar hasta que la persona la marque.
// `inicial` = primer pintado de la hoja: todo lo que hay se da por visto y se marca (como siempre). → true si algo de lo que se había enseñado ha cambiado
function sfuReconcilia(X, inicial) {
  const S = SFU, vis = new Map(); let cambio = false;
  X.A.concat(X.N).forEach(o => { const v = S.vis.get(o.clave); if (!inicial && v !== o.firma) { S.off.add(o.clave); if (v !== undefined) cambio = true; } vis.set(o.clave, o.firma); });
  S.vis = vis; S.off = new Set([...S.off].filter(k => vis.has(k)));
  X.sel = X.A.filter(o => !S.off.has(o.clave)); X.ses = new Set(X.sel.map(o => o.sid)).size;
  S.sel = new Map(X.sel.map(o => [o.clave, { clave: o.clave, sid: o.sid, j: o.j, firma: o.firma }]));
  return cambio;
}
const sfuLista = L => (L.length < 2 ? L[0] || '' : L.slice(0, -1).join(', ') + ' y ' + L[L.length - 1]);
const sfuNombre = (f, ref) => (f == 'dosis' ? { rep: 'las repeticiones', t: 'el tiempo', d: 'la distancia' }[pscMod(ref)] : { sets: 'las series', load: 'la carga', rest: 'el descanso', rpe: 'el RPE', rir: 'el RIR', tempo: 'el tempo' }[f]);
// «Se guardarán los cambios de esta sesión y se actualizará la carga en 3 sesiones futuras.» (sin la primera parte si no hay cambios pendientes)
function sfuResumen(X) {
  const S = SFU; if (!X.campos.length) return 'Elige qué aplicar';
  if (!X.sel.length) return 'Elige al menos una sesión';
  const L = X.campos.map(f => sfuNombre(f, S.ref)), act = (L.length == 1 ? 'se actualizará ' : 'se actualizarán ') + sfuLista(L) + ' en ' + sacPlural(X.ses, 'sesión futura', 'sesiones futuras') + '.';
  return X.sucio ? 'Se guardarán los cambios de esta sesión y ' + act : act.replace(/^./, m => m.toUpperCase());
}
const sfuFila = (on, acc, dat, t1, t2, no) => `<div class="sxr${on ? ' on' : ''}${no ? ' sfu-no' : ''}" role="checkbox" aria-checked="${!!on}"${no ? ' aria-disabled="true"' : ' tabindex="0"'}${no ? '' : ` data-a="${acc}" ${dat}`}><span class="sxt"><b>${esc(t1)}</b><small class="mut">${esc(t2)}</small></span><span class="sxck" aria-hidden="true">${on ? ic('check', 14) : ''}</span></div>`;
function sfuCuerpoHTML(X) {
  const S = SFU, of = sfuOfrece(S.ref), dt = o => sacTxtDia(o.fecha) + ' · ' + o.nombre + (o.pos ? ' · ' + o.pos : ''), it = o => pscLinea(o.it) || 'Sin datos';
  const campos = of.map(f => sfuFila(S.campos.includes(f), 'sfucampo', `data-f="${f}"`, sfuEt(f, S.ref), sfuTxt(S.ref, f), false)).join('');
  const huecos = X.campos.some(f => f != 'sets' && f != 'tempo' && sfuVals(S.ref, f).some(v => pscVacio(v)));   // algún valor marcado tiene un hueco: se avisa de que no borra nada
  const hay = X.campos.length > 0, todos = X.A.length && X.sel.length == X.A.length;
  const ses = !hay ? '<p class="mut sfu-h2">Marca arriba lo que quieres aplicar.</p>'
    : (X.A.length ? `<div class="sfu-hd"><span class="sfu-h">En qué sesiones</span><button type="button" class="sfu-tg" data-a="sfutodas">${todos ? 'Quitar todas' : 'Marcar todas'}</button></div>${X.A.map(o => sfuFila(!S.off.has(o.clave), 'sfuses', `data-k="${esc(o.clave)}"`, dt(o), it(o), false)).join('')}` : '<p class="mut sfu-h2">Ninguna sesión posterior admite estos cambios.</p>')
      + (X.N.length ? `<div class="sfu-hd"><span class="sfu-h">No se tocan</span></div>${X.N.map(o => sfuFila(false, '', '', dt(o), o.e.motivo, true)).join('')}` : '');
  return `<div class="sfu-hd"><span class="sfu-h">Qué aplicar</span></div>${campos}${huecos ? '<p class="mut sfu-h2">Lo que está vacío aquí no cambia nada en las demás sesiones.</p>' : ''}${ses}`;
}
// Pie: el resumen de lo que va a pasar y las dos acciones (Cancelar no guarda nada; Guardar y aplicar guarda la sesión y las futuras elegidas a la vez)
function sfuPieHTML(X) { return `${SFU.aviso ? `<p class="sfu-av" role="alert">${esc(SFU.aviso)}</p>` : ''}<p class="sfu-res" aria-live="polite">${esc(sfuResumen(X))}</p><button type="button" data-a="sfucerrar">Cancelar</button><button type="button" class="pri" data-a="sfuok"${X.sel.length && X.campos.length ? '' : ' disabled'}>Guardar y aplicar</button>`; }
function sfuPinta(X) {
  let r = document.getElementById('sfuov'); if (!r) { r = document.createElement('div'); r.id = 'sfuov'; document.body.appendChild(r); }
  if (!SFU) { r.innerHTML = ''; return; }
  SFU.ult = X;
  r.innerHTML = `<div class="sxov sfuov" data-noswipe role="dialog" aria-modal="true" aria-label="Aplicar a sesiones futuras"><div class="sxp"><div class="sxtop"><div class="sxhd"><button type="button" class="sxcan" data-a="sfucerrar">Cancelar</button><div class="sxdest"><small class="mut">Aplicar a sesiones futuras</small><b>${esc(SFU.nombre)}</b></div></div></div><div class="sxbody" id="sfu-cu">${sfuCuerpoHTML(X)}</div><div class="sxfoot" id="sfu-pie">${sfuPieHTML(X)}</div></div></div>`;
}
function sfuDibuja(X) { SFU.ult = X; const cu = document.getElementById('sfu-cu'), pie = document.getElementById('sfu-pie'); if (!cu || !pie) { sfuPinta(X); return; } cu.innerHTML = sfuCuerpoHTML(X); pie.innerHTML = sfuPieHTML(X); }
function sfuRefresca() {
  if (!SFU) return; const X = sfuCalc(); if (!X.P.ok) { sfuFalla(X); return; }
  SFU.aviso = ''; if (sfuReconcilia(X)) SFU.aviso = SFU_AVISO; sfuDibuja(X);
}
// La persona toca una aparición: solo si sigue siendo la que vio (misma firma) se marca o se desmarca; si ha cambiado o ha desaparecido, solo se actualiza la lista (queda sin marcar) y se avisa
function sfuAlterna(k) {
  const S = SFU, X = sfuCalc(); if (!X.P.ok) { sfuFalla(X); return; }
  const o = X.A.find(x => x.clave == k), igual = !!o && S.vis.get(k) === o.firma;
  if (igual) { if (S.off.has(k)) S.off.delete(k); else S.off.add(k); }
  S.aviso = ''; if (sfuReconcilia(X) || !igual) S.aviso = SFU_AVISO; sfuDibuja(X);
}
// «Marcar todas» / «Quitar todas»: solo las apariciones que la persona ha visto tal como están (las nuevas o cambiadas se enseñan sin marcar)
function sfuTodas() {
  const S = SFU, X = sfuCalc(); if (!X.P.ok) { sfuFalla(X); return; }
  const vistas = X.A.filter(o => S.vis.get(o.clave) === o.firma), todos = X.A.length > 0 && vistas.length == X.A.length && vistas.every(o => !S.off.has(o.clave));
  vistas.forEach(o => { if (todos) S.off.add(o.clave); else S.off.delete(o.clave); });
  S.aviso = ''; if (sfuReconcilia(X)) S.aviso = SFU_AVISO; sfuDibuja(X);
}
// «Guardar y aplicar»: 1) se valida la sesión de referencia · 2) se comprueba que lo MARCADO sigue siendo lo que se vio · 3) se validan y escriben TODAS las elegidas (sobre «cómo quedaría») · 4) se guarda la sesión de referencia · 5) una sola escritura.
// Si algo falla antes de 4) no se ha escrito nada y el borrador sigue como estaba. Después, el editor SIGUE abierto con lo ya guardado (sin cambios pendientes ficticios).
function sfuConfirma() {
  const S = SFU; if (!S) return true;
  const x = sfuCtx(); if (!x || x.c.id != S.cid || x.sid != S.sid) { sfuCierra(); return true; }
  const cont = blCont(1), it = cont && cont.items[S.i];
  if (!it || JSON.stringify(it) != JSON.stringify(S.ref)) { flash('Este ejercicio ha cambiado. Ábrelo de nuevo', 4200); sfuCierra(); return true; }
  const X = sfuCalc(); if (!X.P.ok) { sfuFalla(X); return true; }
  const sel = [...S.sel.values()]; if (!X.campos.length || !sel.length) { sfuRefresca(); return true; }
  if (sel.some(r => { const o = X.A.find(a => a.clave == r.clave); return !o || o.firma != r.firma; })) { sfuRefresca(); sfuAvisa(SFU_AVISO); return true; }
  const R = sfuAplica(X.c, S.ref, X.campos, sel, S.fecha, S.sid);
  if (!R.ok) { sfuRefresca(); sfuAvisa(R.motivo); return true; }
  aeCompromete(X.P); save();
  aeTrasGuardar(X.P); SFU = null; sfuPinta();
  entTrasEditar(X.P.cl, x.sid, x.fecha); render();
  flash((X.sucio ? 'Guardado y aplicado en ' : 'Aplicado en ') + sacPlural(R.nSes, 'sesión futura', 'sesiones futuras') + (R.n != R.nSes ? ' (' + R.n + ' ejercicios)' : ''), 3200);
  return true;
}
function sfuAccion(a, b) {
  if (a == 'sfuab') { sfuAbre(+b.dataset.i); return true; }
  if (a == 'sfucerrar') { sfuCierra(); return true; }
  if (!SFU) return a.slice(0, 3) == 'sfu';
  if (a == 'sfucampo') { const f = b.dataset.f, k = SFU.campos.indexOf(f); if (k >= 0) SFU.campos.splice(k, 1); else SFU.campos.push(f); sfuRefresca(); }
  else if (a == 'sfuses') sfuAlterna(b.dataset.k);
  else if (a == 'sfutodas') sfuTodas();
  else if (a == 'sfuok') return sfuConfirma();
  else return false;
  return true;
}
// Teclado: Intro o espacio sobre una fila marcable (como en el selector de ejercicios)
document.addEventListener('keydown', ev => { const t = ev.target; if ((ev.key == 'Enter' || ev.key == ' ') && t && t.classList && t.classList.contains('sxr') && t.closest && t.closest('.sfuov')) { ev.preventDefault(); t.click(); } });
