// Bloques de ejercicios (PR 1 de «Ejercicio», 21/12/2026): LÓGICA pura, sin HTML (la pantalla está en 04d-bloques-editor.js). Diseño y reglas: docs/ejercicio-diseno.md (§4 y §10).
// Un «contenedor» es cualquier objeto con ejercicios: una rutina {items,blocks?}, un plan asignado {items,blocks?} o el día de un plan semanal {day,name,items,blocks?}.
//   blocks?: [{id, name, modo:'sec'|'cir', def:{sets,reps,hold,rest,load} (solo las claves DEFINIDAS), restR? (descanso entre rondas, solo circuito), nota?}]
//   items:   [{e,sets,reps,hold,rest,load,note, b?:idBloque, p?:[campos personalizados]}]   (lista plana; cada ejercicio guarda SIEMPRE su valor real: Progreso, Informes y PDF no cambian)
// Todas las claves nuevas son opcionales: una rutina sin bloques es exactamente como antes. La letra del bloque (A, B…) y la numeración (A1, A2…) se CALCULAN, no se guardan.
// Todos los nombres de este archivo empiezan por «bl» (comprobar con grep antes de añadir otro).
const BL_CAMPOS = ['sets', 'reps', 'hold', 'dist', 'rest', 'load'];     // campos que un bloque puede definir y los ejercicios heredar (la nota es siempre del ejercicio). PR 4: «dist» = distancia (modalidad por distancia)
const BL_SER = ['reps', 'hold', 'dist', 'load', 'rest', 'rpe', 'rir'];   // campos que puede llevar cada serie personalizada (it.ser, PR 4)
const BL_MODOS = { sec: 'Secuencial', cir: 'Circuito' };
const BL_NUEVO = () => ({ sets: 3, reps: '10', hold: 30, rest: 90, load: '', note: '' });   // valores de un ejercicio nuevo (los mismos que ya usaba la rutina)
const blClon = o => JSON.parse(JSON.stringify(o));
const blLetra = n => { let s = ''; n++; while (n > 0) { const r = (n - 1) % 26; s = String.fromCharCode(65 + r) + s; n = Math.floor((n - 1) / 26); } return s; };   // 0→A … 25→Z, 26→AA
const blLista = c => (c && Array.isArray(c.blocks) ? c.blocks : []);
const blPorId = (c, id) => (id ? blLista(c).find(x => x && x.id === id) || null : null);
const blDe = (c, it) => (it ? blPorId(c, it.b) : null);           // bloque del ejercicio (null = sin bloque; un b que ya no existe también cuenta como «sin bloque»)
const blDefine = (bk, f) => !!bk && !!bk.def && Object.prototype.hasOwnProperty.call(bk.def, f);   // «definido» ≠ «vacío»: un descanso de 0 s SÍ es un valor definido
const blIgual = (a, b) => String(a == null ? '' : a).trim() === String(b == null ? '' : b).trim();
const blIso = it => { const e = typeof byId == 'function' ? byId(it.e) : null; return !!(e && isoOf(e)); };
const blCompat = (it, f) => f == 'reps' ? pscMod(it) == 'rep' : f == 'hold' ? pscMod(it) == 't' : f == 'dist' ? pscMod(it) == 'd' : true;   // PR 4: cada ejercicio se prescribe por repeticiones, tiempo o distancia (por defecto: tiempo si es isométrico, si no repeticiones); cada valor general solo llega a los ejercicios de su modalidad y nunca se sustituye uno por otro
const blEsP = (it, f) => Array.isArray(it.p) && it.p.includes(f);
const blSigue = (c, it, f) => { const bk = blDe(c, it); return blDefine(bk, f) && blCompat(it, f) && !blEsP(it, f); };   // ¿este campo del ejercicio sigue al valor general de su bloque?
const blEfectivo = (c, it) => { const o = {}; BL_CAMPOS.forEach(f => { o[f] = blSigue(c, it, f) ? blDe(c, it).def[f] : it[f]; }); return o; };
// Escribir un campo de un ejercicio. Si tiene series personalizadas, el valor llega a TODAS sus series (los campos del ejercicio son la referencia de la primera)
const blEscribe = (it, f, v) => { it[f] = v; if (Array.isArray(it.ser) && BL_SER.includes(f)) it.ser.forEach(s => { s[f] = v; }); };
const blPon = (it, f, on) => { const p = (Array.isArray(it.p) ? it.p : []).filter(x => x != f); if (on) p.push(f); if (p.length) it.p = BL_CAMPOS.filter(x => p.includes(x)); else delete it.p; };

// ---- Estructura: grupos, orden y numeración ----
// Grupos en el orden en que se ven: primero los ejercicios sin bloque y luego cada bloque (también los vacíos). idx = posiciones en c.items.
function blGrupos(c) {
  const its = (c && c.items) || [], bl = blLista(c), G = [];
  const libre = []; its.forEach((it, i) => { if (!blDe(c, it)) libre.push(i); });
  if (libre.length || !bl.length) G.push({ bk: null, idx: libre });
  bl.forEach(bk => G.push({ bk, idx: its.map((it, i) => (it && it.b === bk.id ? i : -1)).filter(i => i >= 0) }));
  return G;
}
const blOrdenOk = c => { const o = []; blGrupos(c).forEach(g => g.idx.forEach(i => o.push(i))); return o.every((i, k) => i === k); };
// Etiqueta de cada ejercicio: «1», «2»… sin bloque (o en rutinas sin bloques) y «A1», «A2», «B1»… dentro de los bloques
function blNums(c) {
  const its = (c && c.items) || [], N = new Array(its.length), bl = blLista(c);
  if (!bl.length) { its.forEach((_, i) => { N[i] = String(i + 1); }); return N; }
  let n = 0; its.forEach((it, i) => { if (!blDe(c, it)) N[i] = String(++n); });
  bl.forEach((bk, k) => { let m = 0; its.forEach((it, i) => { if (it && it.b === bk.id) N[i] = blLetra(k) + (++m); }); });
  return N;
}
const blLetraDe = (c, bk) => blLetra(blLista(c).indexOf(bk));
// Rondas de un circuito: el MAYOR número de series de sus ejercicios (nunca se igualan); sin ejercicios, el valor general si lo hay
const blSetsN = it => Math.max(0, Math.floor(+it.sets) || 0);
function blRondas(c, bk) {
  const m = ((c && c.items) || []).filter(it => it && it.b === bk.id).map(blSetsN);
  return m.length ? Math.max(...m) : (blDefine(bk, 'sets') ? Math.max(0, Math.floor(+bk.def.sets) || 0) : 0);
}
// Plan de rondas: [[números de los ejercicios que hacen la ronda 1], [ronda 2]…] (un ejercicio con menos series no sale en las rondas que le sobran)
function blPlanRondas(c, bk) {
  const nums = blNums(c), A = ((c && c.items) || []).map((it, i) => ({ it, i })).filter(x => x.it && x.it.b === bk.id), R = [];
  for (let r = 1; r <= blRondas(c, bk); r++) R.push(A.filter(x => blSetsN(x.it) >= r).map(x => nums[x.i]));
  return R;
}
// Resumen de los parámetros generales (solo lo definido): «3 series · 10 reps · 30 s · 20 kg · descanso 60 s»
function blResumenDef(bk) {
  const d = (bk && bk.def) || {}, P = [];
  if (blDefine(bk, 'sets') && String(d.sets) !== '') P.push(d.sets + (bk.modo == 'cir' ? ' series por defecto' : ' series'));   // en circuito NO es el nº de rondas: las rondas reales son el mayor nº de series de los ejercicios (blRondas) y se muestran aparte
  if (blDefine(bk, 'reps') && String(d.reps) !== '') P.push(d.reps + ' reps');
  if (blDefine(bk, 'hold') && String(d.hold) !== '') P.push(pscDosisTxt(d.hold, 't'));
  if (blDefine(bk, 'dist') && String(d.dist) !== '') P.push(pscDosisTxt(d.dist, 'd'));
  if (blDefine(bk, 'load') && String(d.load).trim() !== '') P.push(String(d.load).trim());
  if (blDefine(bk, 'rest') && String(d.rest) !== '') P.push('descanso ' + d.rest + ' s');
  if (bk && bk.modo == 'cir' && bk.restR != null && String(bk.restR) !== '') P.push('entre rondas ' + bk.restR + ' s');
  return P.join(' · ');
}
// Estructura lista para mostrar en textos, PDF, Informes y listas de solo lectura: [{bk|null, letra, nombre, modo, rondas, resumen, nota, items:[{it,num,i}]}]
function blSecciones(c) {
  const nums = blNums(c), its = (c && c.items) || [];
  return blGrupos(c).map(g => ({
    bk: g.bk, letra: g.bk ? blLetraDe(c, g.bk) : '', nombre: g.bk ? String(g.bk.name || '').trim() : '', modo: g.bk ? (g.bk.modo == 'cir' ? 'cir' : 'sec') : '',
    rondas: g.bk && g.bk.modo == 'cir' ? blRondas(c, g.bk) : 0, resumen: g.bk ? blResumenDef(g.bk) : '', nota: g.bk ? String(g.bk.nota || '').trim() : '',
    items: g.idx.map(i => ({ it: its[i], num: nums[i], i }))
  }));
}
// Encabezado de un bloque en una sola línea: «A · Activación — Circuito · 2 rondas»
const blTitulo = (s) => s.bk ? s.letra + (s.nombre ? ' · ' + s.nombre : '') + ' — ' + BL_MODOS[s.modo] + (s.modo == 'cir' ? ' · ' + s.rondas + (s.rondas == 1 ? ' ronda' : ' rondas') : '') : '';

// ---- Copias (todas las copias y asignaciones pasan por aquí) ----
// Copia PROFUNDA de ejercicios + bloques de un contenedor (las sesiones asignadas son independientes de su origen: ver docs/ejercicio-diseno.md §10)
const blCopia = src => { const o = { items: blClon((src && src.items) || []) }; if (blLista(src).length) o.blocks = blClon(src.blocks); return o; };
const blAsigna = (dst, src) => { const k = blCopia(src); dst.items = k.items; if (k.blocks) dst.blocks = k.blocks; else delete dst.blocks; return dst; };
// Firma para comparar «por contenido»: los mismos ejercicios con otra organización NO son idénticos
const blFirma = c => JSON.stringify([(c && c.items) || [], blLista(c)]);

// ---- Normalización tolerante (al cargar, al sincronizar y tras editar): no descarta ni sobrescribe nada ----
// 1) ejercicios sin bloque primero y cada bloque en un tramo seguido, en el orden de `blocks`; 2) si un valor heredado no coincide con el del bloque (lo cambió una versión antigua), se marca como personalizado
function blNormaliza(c) {
  if (!c || !Array.isArray(c.items)) return false;
  let ch = false;
  if (Array.isArray(c.blocks)) {
    const vistos = new Set(), ok = [];
    c.blocks.forEach(bk => { if (bk && typeof bk == 'object' && bk.id && !vistos.has(bk.id)) { vistos.add(bk.id); ok.push(bk); } else ch = true; });
    if (ok.length != c.blocks.length) c.blocks = ok;
    c.blocks.forEach(bk => { if (bk.modo != 'sec' && bk.modo != 'cir') { bk.modo = 'sec'; ch = true; } if (!bk.def || typeof bk.def != 'object') { bk.def = {}; ch = true; } });
  }
  c.items.forEach(it => { if (it && pscNormalizaSer(it)) ch = true; });   // series personalizadas: lista válida y «sets» = nº de series
  if (blLista(c).length) {
    if (!blOrdenOk(c)) { const o = []; blGrupos(c).forEach(g => g.idx.forEach(i => o.push(c.items[i]))); c.items.splice(0, c.items.length, ...o); ch = true; }
    c.items.forEach(it => {
      const bk = blDe(c, it); if (!bk) return;
      BL_CAMPOS.forEach(f => { if (blDefine(bk, f) && blCompat(it, f) && !blEsP(it, f) && (!blIgual(it[f], bk.def[f]) || (Array.isArray(it.ser) && BL_SER.includes(f) && it.ser.some(x => !blIgual(x[f], bk.def[f]))))) { blPon(it, f, true); ch = true; } });
      if (Array.isArray(it.ser) && it.ser.length && blDefine(bk, 'sets') && !blEsP(it, 'sets')) { blPon(it, 'sets', true); ch = true; }
      if (it.p && (!Array.isArray(it.p) || it.p.some(f => !BL_CAMPOS.includes(f)) || !it.p.length)) { blPon(it, '', false); ch = true; }
    });
  }
  return ch;
}
// Contenedores de todo st (rutinas, planes asignados y días de planes semanales)
function blTodos() {
  const L = []; (st.routines || []).forEach(r => L.push(r));
  (st.clients || []).forEach(c => { (c.plans || []).forEach(p => L.push(p)); (c.weeks || []).forEach(w => (w.days || []).forEach(d => L.push(d))); });
  return L;
}
const blNormalizaTodo = () => blTodos().reduce((n, c) => n + (blNormaliza(c) ? 1 : 0), 0);

// ---- Operaciones de edición (todas conservan la prescripción; ninguna borra ejercicios salvo blQuita con conservar=false) ----
// Colocación: un ejercicio nuevo o movido va al FINAL de su grupo (sin bloque = tras el último ejercicio sin bloque)
function blInserta(c, it, bid) {
  const bk = blPorId(c, bid), G = blGrupos(c), g = bk ? G.find(x => x.bk === bk) : G.find(x => !x.bk);
  let pos; if (g && g.idx.length) pos = g.idx[g.idx.length - 1] + 1; else if (!bk) pos = 0; else { pos = 0; for (const x of G) { if (x.bk === bk) break; pos += x.idx.length; } }
  if (bk) it.b = bk.id; else { delete it.b; delete it.p; }
  c.items.splice(pos, 0, it); return it;
}
// p de un ejercicio respecto a un bloque: lo que coincide se hereda; lo que difiere se conserva como personalizado (nunca se pierde una diferencia)
function blAjustaP(c, it) {
  const bk = blDe(c, it); if (!bk) { delete it.p; return; }
  it.p && delete it.p; BL_CAMPOS.forEach(f => { if (blDefine(bk, f) && blCompat(it, f) && !blIgual(it[f], bk.def[f])) blPon(it, f, true); });
}
// Ejercicio nuevo: hereda los campos DEFINIDOS y compatibles del bloque; el resto lleva los valores de siempre
function blAnade(c, e, bid) {
  const it = Object.assign({ e }, BL_NUEVO()), bk = blPorId(c, bid);
  if (bk) BL_CAMPOS.forEach(f => { if (blDefine(bk, f) && blCompat(it, f)) it[f] = bk.def[f]; });
  if (!Array.isArray(c.items)) c.items = [];
  return blInserta(c, it, bk ? bk.id : '');
}
function blMueve(c, i, bid) {
  const it = c.items[i]; if (!it) return false;
  const bk = blPorId(c, bid); if (blDe(c, it) === bk) return false;   // ya está ahí (null = sin bloque)
  c.items.splice(i, 1); blInserta(c, it, bk ? bk.id : ''); blAjustaP(c, it); return true;
}
// Subir / bajar un ejercicio dentro de su grupo (sin cruzar a otro bloque)
function blPaso(c, i, d) {
  const g = blGrupos(c).find(x => x.idx.includes(i)); if (!g) return false;
  const k = g.idx.indexOf(i), j = g.idx[k + d]; if (j == null) return false;
  [c.items[i], c.items[j]] = [c.items[j], c.items[i]]; return true;
}
// Arrastrar: lleva el ejercicio de la posición i al puesto `a` (0 = el primero) DE SU PROPIO GRUPO (el bloque o los ejercicios sin bloque). Los demás grupos no se mueven y ningún valor cambia:
// solo se recolocan los mismos objetos en los mismos huecos, así que el orden canónico (sin bloque primero, luego cada bloque seguido) se conserva sin normalizar.
function blReordena(c, i, a) {
  const g = blGrupos(c).find(x => x.idx.includes(i)); if (!g) return false;
  const k = g.idx.indexOf(i); if (!Number.isInteger(a) || a < 0 || a >= g.idx.length || a === k) return false;
  const L = g.idx.map(j => c.items[j]), [m] = L.splice(k, 1); L.splice(a, 0, m);
  g.idx.forEach((j, n) => { c.items[j] = L[n]; }); return true;
}
function blNuevoBloque(c) {
  if (!Array.isArray(c.blocks)) c.blocks = [];
  const bk = { id: uid('b'), name: '', modo: 'sec', def: {} }; c.blocks.push(bk); return bk;
}
function blPasoBloque(c, bid, d) {
  const L = blLista(c), k = L.findIndex(x => x.id === bid), j = k + d; if (k < 0 || j < 0 || j >= L.length) return false;
  [L[k], L[j]] = [L[j], L[k]]; blNormaliza(c); return true;
}
// Eliminar un bloque: conservar=true deja sus ejercicios fuera del bloque (con todos sus valores); false los elimina también
function blQuitaBloque(c, bid, conservar) {
  const bk = blPorId(c, bid); if (!bk) return 0;
  const miembros = c.items.filter(it => it.b === bid), n = miembros.length;
  if (conservar) miembros.forEach(it => { delete it.b; delete it.p; });
  else c.items.splice(0, c.items.length, ...c.items.filter(it => it.b !== bid));   // en el mismo array: otras referencias a la lista siguen valiendo
  c.blocks = c.blocks.filter(x => x.id !== bid); if (!c.blocks.length) delete c.blocks;
  blNormaliza(c); return n;
}
// Valor general de un campo del bloque. valor '' = sin definir (NO borra los valores de los ejercicios).
// Si el campo se define POR PRIMERA VEZ y hay ejercicios con otro valor: aplicar=true los iguala al valor general; aplicar=false los conserva como personalizados.
// Si ya estaba definido, los ejercicios que lo heredan siguen el nuevo valor y los personalizados no cambian. Devuelve cuántos ejercicios conservan su propio valor.
function blFijaGeneral(c, bk, f, valor, aplicar) {
  const miembros = c.items.filter(it => it.b === bk.id && blCompat(it, f));
  if (valor == null || String(valor).trim() === '') {
    if (bk.def) delete bk.def[f]; miembros.forEach(it => { if (blEsP(it, f)) blPon(it, f, false); }); return 0;
  }
  const antes = blDefine(bk, f); if (!bk.def) bk.def = {}; bk.def[f] = valor; let conserva = 0;
  miembros.forEach(it => {
    if (f == 'sets' && Array.isArray(it.ser) && it.ser.length) { blPon(it, f, true); if (!blIgual(it[f], valor)) conserva++; return; }   // PR 4: con series personalizadas el nº de series lo marcan las series (nunca lo cambia el valor general)
    if (blIgual(it[f], valor)) return;   // coincide: si estaba personalizado SIGUE personalizado (solo vuelve a heredar con «restablecer» o «aplicar a todos»); si heredaba, sigue heredando
    if (antes) { if (!blEsP(it, f)) blEscribe(it, f, valor); else conserva++; }
    else if (aplicar) { blEscribe(it, f, valor); blPon(it, f, false); }
    else { blPon(it, f, true); conserva++; }
  });
  return conserva;
}
// ¿Cuántos ejercicios tienen un valor distinto al que se va a definir por primera vez? (para preguntar antes)
const blDifieren = (c, bk, f, valor) => blDefine(bk, f) ? 0 : c.items.filter(it => it.b === bk.id && blCompat(it, f) && !blIgual(it[f], valor)).length;
// Escribir un campo de un ejercicio: si está en un bloque que lo define, igual al general = hereda; distinto = personalizado
function blEdita(c, it, f, v) {
  const bk = blDe(c, it);
  if (f == 'sets' && Array.isArray(it.ser) && it.ser.length) {   // con series personalizadas: cambiar el nº de series añade copias de la última o recorta; sigue siendo propio del ejercicio
    if (+v >= 1) pscAjustaN(it, +v); if (blDefine(bk, 'sets')) blPon(it, 'sets', true); return;
  }
  blEscribe(it, f, v);
  if (BL_CAMPOS.includes(f) && blDefine(bk, f) && blCompat(it, f)) blPon(it, f, !blIgual(v, bk.def[f]));
}
function blRestablece(c, it, f) { const bk = blDe(c, it); if (!blDefine(bk, f) || (f == 'sets' && Array.isArray(it.ser) && it.ser.length)) return false; blEscribe(it, f, bk.def[f]); blPon(it, f, false); return true; }
// Aplicar los valores generales a TODOS los ejercicios del bloque (los personalizados también se igualan)
function blAplicaTodos(c, bk) { c.items.forEach(it => { if (it.b !== bk.id) return; const ser = Array.isArray(it.ser) && it.ser.length; BL_CAMPOS.forEach(f => { if (blDefine(bk, f) && blCompat(it, f)) { if (f == 'sets' && ser) { if (+bk.def.sets >= 1) pscAjustaN(it, +bk.def.sets); } else blEscribe(it, f, bk.def[f]); } }); delete it.p; if (ser && blDefine(bk, 'sets')) blPon(it, 'sets', true); }); }
