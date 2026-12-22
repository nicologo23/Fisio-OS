// Editor compacto de bloques y ejercicios (PR 1 de «Ejercicio», 21/12/2026): pantalla y acciones. La lógica está en 04c-bloques.js (docs/ejercicio-diseno.md).
// Lo usan «Rutinas» (modo M=0, se guarda al escribir) y «Editar» de lo asignado (modo M=1, trabaja sobre el BORRADOR de 04b-edicion.js y solo «Guardar cambios» lo guarda).
// Acciones (data-a) y campos (data-bl) empiezan por «bl»: gestor propio `blAccion` / `blInput`; el gestor central de 11-eventos.js solo los enruta.
// Estado de pantalla (solo en memoria, no se guarda ni se sincroniza): ejercicios desplegados, bloques plegados, menú / ajustes abiertos y destino de «Añadir ejercicio» desde la Biblioteca.
let blAb = new WeakSet(), blPleg = new Set(), blMenu = null, blEdit = null;
const BL_ET = { sets: 'Series', reps: 'Reps', hold: 'Tiempo', dist: 'Distancia', rest: 'Descanso (s)', load: 'Carga' };
const blCont = M => M ? (aed ? (aed.k == 'p' ? aed.draft : aed.draft.days[aed.d]) : null) : cur();   // contenedor que se está editando
const blResIt = it => pscLinea(it);   // «3 × 6 rep · 80 kg · 60 s descanso» (solo lo que tiene datos)
const blSubTxt = (s, plegado) => [BL_MODOS[s.modo], s.modo == 'cir' ? s.rondas + (s.rondas == 1 ? ' ronda' : ' rondas') : '', s.resumen, plegado || !s.items.length ? s.items.length + (s.items.length == 1 ? ' ejercicio' : ' ejercicios') : ''].filter(Boolean).join(' · ');
const blRondasTxt = (c, bk) => blPlanRondas(c, bk).map((r, k) => 'Ronda ' + (k + 1) + ': ' + r.join(' · ')).join('  |  ');

// ---- Ejercicio (tarjeta compacta; se despliega al pulsar) ----
function blCampoHTML(c, it, i, f, M) {
  const bk = blDe(c, it), per = blDefine(bk, f) && blEsP(it, f), at = (M ? 'data-ef' : 'data-f') + '="' + f + '" data-i="' + i + '"';
  const ent = f == 'sets' ? `<input type="number" min="1" ${at} value="${esc(it.sets)}">` : f == 'hold' ? `<input type="number" min="1" ${at} value="${esc(it.hold || 30)}">`
    : f == 'rest' ? `<input type="number" min="0" ${at} value="${esc(it.rest)}">` : f == 'load' ? `<input ${at} value="${esc(it.load || '')}" placeholder="kg, RPE…">` : `<input ${at} value="${esc(it.reps)}">`;
  const gen = blDefine(bk, f) ? String(bk.def[f]) : '';
  return `<div class="blf${per ? ' per' : ''}" data-campo="${f}"><label>${BL_ET[f]}${ent}</label><button type="button" class="blrst" data-a="blrst" data-i="${i}" data-campo="${f}" data-m="${M ? 1 : 0}" title="Valor propio de este ejercicio. Volver al del bloque${gen ? ' (' + esc(gen) + ')' : ''}" aria-label="Volver al valor del bloque en ${BL_ET[f]}"${per ? '' : ' hidden'}>↺</button></div>`;
}
function blItemHTML(c, it, i, M, num) {
  const sel = erActivo(M), on = sel && erEsta(M, it);   // modo «seleccionar varios» (04g): la cabecera marca/desmarca y no despliega
  const e = byId(it.e), iso = !!(e && isoOf(e)), bk = blDe(c, it), ab = !sel && blAb.has(it), arr = !M && !sel;   // asa y «mantener pulsado» para reordenar (11-eventos.js), con o sin bloque: dentro de un bloque solo se reordena entre los ejercicios de ESE bloque (para cambiar de bloque: «Mover a»). En lo asignado (M=1) siguen los botones ↑ ↓
  const G = blGrupos(c).find(g => g.idx.includes(i)), k = G ? G.idx.indexOf(i) : 0, n = G ? G.idx.length : 1;
  const opts = '<option value="">Sin bloque</option>' + blLista(c).map((x, j) => `<option value="${esc(x.id)}"${bk === x ? ' selected' : ''}>${blLetra(j)}${x.name ? ' · ' + esc(x.name) : ''}</option>`).join('') + '<option value="__new">＋ Bloque nuevo…</option>';
  const m = M ? 1 : 0;
  return `<div class="card ${arr && !bk ? 'item ' : ''}bli${ab ? ' ab' : ''}${on ? ' sel' : ''}" data-bi="${i}" data-bm="${m}"${arr ? ` data-rit="${i}"` : ''}><div class="blit"><div role="${sel ? 'checkbox' : 'button'}" tabindex="0" class="bli-h" data-a="${sel ? 'erpick' : 'bltog'}" data-i="${i}" data-m="${m}" ${sel ? `aria-checked="${on}"` : `aria-expanded="${ab}"`}>${sel ? '<span class="erck" aria-hidden="true">' + ic('check', 16) + '</span>' : ''}<span class="bli-p">${e ? pic(e, 44) : ''}</span><span class="bli-t"><b><i class="bli-n">${esc(num)}${/^\d+$/.test(num) ? '.' : ''}</i> ${esc(e ? e.n : '(ejercicio borrado)')}</b><small class="mut">${esc(blResIt(it))}</small></span>${sel ? '' : `<span class="bli-c">${ic('chev', 16)}</span>`}</div>${arr ? `<button class="grip" data-grip="${i}" aria-label="Arrastrar para cambiar el orden" title="Arrastra para cambiar el orden">${ic('grip', 18)}</button>` : ''}</div>`
    + (sel ? '' : `<div class="bli-b"${ab ? '' : ' hidden'}>${pscCuerpoHTML(c, it, i, M)}`
    + `<div class="bli-a"><span class="ib"><button type="button" class="${k > 0 ? '' : 'off'}" data-a="${M ? 'aeup' : 'up'}" data-i="${i}" aria-label="Subir">↑</button><button type="button" class="${k < n - 1 ? '' : 'off'}" data-a="${M ? 'aedn' : 'dn'}" data-i="${i}" aria-label="Bajar">↓</button>${M ? `<button type="button" data-a="aesub" data-i="${i}" aria-label="Sustituir ejercicio" title="Sustituir por otro ejercicio de la biblioteca">${ic('edit', 16)}</button>` : ''}<button type="button" data-a="erdup" data-i="${i}" data-m="${m}" aria-label="Duplicar ejercicio" title="Duplicar ejercicio">⧉</button><button type="button" data-a="${M ? 'aerm' : 'rm'}" data-i="${i}" aria-label="Quitar">${ic('x', 16)}</button></span>`
    + `<label class="blmv">Mover a<select data-bl="mv" data-i="${i}" data-m="${m}">${opts}</select></label></div></div>`) + '</div>';
}

// ---- Bloque ----
function blAjustesHTML(c, bk, M) {
  const m = M ? 1 : 0, v = f => blDefine(bk, f) ? esc(bk.def[f]) : '', at = (f, ph) => `data-bl="def" data-f="${f}" data-b="${esc(bk.id)}" data-m="${m}" placeholder="${ph || '—'}"`, cir = bk.modo == 'cir';
  return `<div class="blk-set"><label class="lb">Nombre del bloque (opcional)<input data-bl="nom" data-b="${esc(bk.id)}" data-m="${m}" maxlength="60" placeholder="Activación, Fuerza…" value="${esc(bk.name || '')}"></label>`
    + `<div class="lb">Modo de trabajo</div><div class="segc"><button type="button" class="${cir ? '' : 'on'}" data-a="blmodo" data-v="sec" data-b="${esc(bk.id)}" data-m="${m}">Secuencial</button><button type="button" class="${cir ? 'on' : ''}" data-a="blmodo" data-v="cir" data-b="${esc(bk.id)}" data-m="${m}">Circuito</button></div>`
    + `<p class="mut blay">${cir ? 'Una serie de cada ejercicio y se repite por rondas (las rondas son el mayor número de series de sus ejercicios).' : 'Se hacen todas las series de un ejercicio antes de pasar al siguiente.'}</p>`
    + `<div class="lb">Valores generales <span class="mut">(opcionales; los ejercicios los heredan y cada uno puede cambiar los suyos)</span></div>`
    + `<div class="fld"><label>${cir ? 'Series por defecto' : 'Series'}<input type="number" min="1" ${at('sets')} value="${v('sets')}"></label><label>Reps<input ${at('reps')} value="${v('reps')}"></label><label>Tiempo<input inputmode="decimal" ${at('hold', '30 o 2 min')} value="${v('hold')}"></label><label>Distancia<input inputmode="decimal" ${at('dist', '20 o 1 km')} value="${v('dist')}"></label><label>Descanso (s)<input type="number" min="0" ${at('rest')} value="${v('rest')}"></label><label>Carga<input ${at('load', '60 kg, 2 × 20 kg…')} value="${v('load')}"></label>`
    + `<label class="blrr"${cir ? '' : ' hidden'}>Descanso entre rondas (s)<input type="number" min="0" data-bl="restR" data-b="${esc(bk.id)}" data-m="${m}" placeholder="—" value="${bk.restR != null ? esc(bk.restR) : ''}"></label></div>`
    + `<label class="lb">Indicaciones del bloque<input data-bl="nota" data-b="${esc(bk.id)}" data-m="${m}" maxlength="300" placeholder="Opcional" value="${esc(bk.nota || '')}"></label><div class="row"><button type="button" class="pri" data-a="bledit" data-b="${esc(bk.id)}" data-m="${m}">Listo</button></div></div>`;
}
function blMenuHTML(c, bk, M) {
  const m = M ? 1 : 0, at = `data-b="${esc(bk.id)}" data-m="${m}"`, k = blLista(c).indexOf(bk), n = blLista(c).length, hay = BL_CAMPOS.some(f => blDefine(bk, f));
  return `<div class="blk-menu" role="menu"><button type="button" role="menuitem" data-a="bledit" ${at}>Editar bloque</button>${k > 0 ? `<button type="button" role="menuitem" data-a="blbup" ${at}>Subir bloque</button>` : ''}${k < n - 1 ? `<button type="button" role="menuitem" data-a="blbdn" ${at}>Bajar bloque</button>` : ''}${hay ? `<button type="button" role="menuitem" data-a="blapl" ${at}>Aplicar los valores generales a todos</button>` : ''}<button type="button" role="menuitem" data-a="erdupb" ${at}>Duplicar bloque</button><button type="button" role="menuitem" data-a="bgguarda" ${at}>Guardar como bloque</button><button type="button" role="menuitem" data-a="bldelk" ${at}>Quitar bloque (conservar los ejercicios)</button><button type="button" role="menuitem" class="danger" data-a="bldelx" ${at}>Eliminar bloque y sus ejercicios</button></div>`;
}
function blBloqueHTML(c, s, M, nums) {
  const bk = s.bk, id = esc(bk.id), m = M ? 1 : 0, sel = erActivo(M), plg = !sel && blPleg.has(bk.id), r = s.modo == 'cir' ? blRondasTxt(c, bk) : '', est = sel ? erEstadoBloque(bk.id) : '';
  return `<div class="card blk${plg ? ' plegado' : ''}" data-blk="${id}" data-bm="${m}"><div class="blk-h"><button type="button" class="blk-t" data-a="blfold" data-b="${id}" data-m="${m}" aria-expanded="${!plg}"><span class="blk-l">${esc(s.letra)}</span><span class="blk-x"><b>${esc(s.nombre || 'Bloque ' + s.letra)}</b><small class="mut">${esc(blSubTxt(s, plg))}</small></span><span class="bli-c">${ic('chev', 16)}</span></button>${sel ? `<button type="button" class="erbk ${est}" data-a="erbk" data-b="${id}" data-m="${m}" role="checkbox" aria-checked="${est == 'all' ? 'true' : est == 'some' ? 'mixed' : 'false'}" aria-label="Seleccionar todo el bloque ${esc(s.letra)}"><span class="erck" aria-hidden="true">${ic('check', 16)}</span></button>` : `<button type="button" class="blk-m" data-a="blmenu" data-b="${id}" data-m="${m}" aria-label="Acciones del bloque ${esc(s.letra)}" aria-expanded="${blMenu == bk.id}">⋯</button>`}</div>`
    + (!sel && blMenu == bk.id ? blMenuHTML(c, bk, M) : '') + (!sel && blEdit == bk.id ? blAjustesHTML(c, bk, M) : '')
    + `<div class="blk-body"${plg ? ' hidden' : ''}>${s.nota ? `<p class="mut blnota">${esc(s.nota)}</p>` : ''}<p class="mut blrr2"${r ? '' : ' hidden'}>${esc(r)}</p>${s.items.map(x => blItemHTML(c, x.it, x.i, M, nums[x.i])).join('')}${sel ? '' : `<div class="row"><button type="button" class="blk-add" data-a="bladd" data-b="${id}" data-m="${m}">${ic('plus', 16)} Añadir ejercicio</button></div>`}</div></div>`;
}
// Lista completa: ejercicios sin bloque (como siempre) y luego cada bloque
function blEditorHTML(c, M) {
  if (M) sfuPrepara();   // PR 5C: una sola lectura de las sesiones futuras por pintado (para enseñar «Aplicar a sesiones futuras» solo donde hay algo)
  uvzPrepara(M);   // PR 5C: una sola lectura de las sesiones anteriores por pintado (para la línea «Última vez» de cada ejercicio; solo con paciente y fecha: sesión asignada o sesión nueva)
  const nums = blNums(c);
  return erCabHTML(M) + blSecciones(c).map(s => s.bk ? blBloqueHTML(c, s, M, nums) : s.items.map(x => blItemHTML(c, x.it, x.i, M, nums[x.i])).join('')).join('');
}
// Pie del editor: añadir bloque (y agrupar todo lo existente en un bloque cuando todavía no hay ninguno)
function blPieHTML(c, M) {
  if (erActivo(M)) return '';   // en el modo «seleccionar varios» no se muestran las acciones de añadir
  const m = M ? 1 : 0, sin = !blLista(c).length && c.items.length;
  return `<div class="row blpie"><button type="button" data-a="blnew" data-m="${m}">${ic('plus', 16)} Añadir bloque</button><button type="button" data-a="bgabre" data-m="${m}">Añadir bloque guardado</button>${c.items.length > 1 ? `<button type="button" data-a="ersel" data-m="${m}">Seleccionar varios</button>` : ''}${sin ? `<button type="button" data-a="blgrupall" data-m="${m}">Agrupar todos en un bloque</button>` : ''}</div>`;
}
// Lista de solo lectura (tarjetas de rutinas asignadas, plan semanal, Semana): sin bloques es EXACTAMENTE la lista de siempre
function blLectura(c, nota) {
  const li = (x, pre) => { const e = byId(x.it.e), P = pscPartes(x.it), t = [P.main, P.extra].filter(Boolean).join(' · '); return `<li>${pre ? `<span class="blnum">${esc(x.num)}</span> ` : ''}${esc(e ? e.n : '?')} <span class="mut">${esc(t)}${nota !== false && x.it.note ? (t ? ' · ' : '') + esc(x.it.note) : ''}</span>${P.series.length ? `<div class="mut psc-sl">${P.series.map(esc).join('<br>')}</div>` : ''}</li>`; };
  if (!blLista(c).length) return `<ol>${(c.items || []).map((it, i) => li({ it, num: String(i + 1) }, 0)).join('')}</ol>`;
  return blSecciones(c).map(s => s.bk
    ? `<div class="blr"><b>${esc(s.letra)}${s.nombre ? ' · ' + esc(s.nombre) : ''}</b> <span class="mut">${esc(blSubTxt(s, 0))}</span></div>${s.nota ? `<div class="mut blnota">${esc(s.nota)}</div>` : ''}${s.items.length ? `<ul class="bll">${s.items.map(x => li(x, 1)).join('')}</ul>` : ''}`
    : (s.items.length ? `<ol>${s.items.map(x => li(x, 0)).join('')}</ol>` : '')).join('');
}

// ---- Actualizar la pantalla SIN repintarla (para no perder el cursor ni los toques mientras se escribe) ----
function blRefresca(M, skip) {
  const c = blCont(M), raiz = document.querySelector('#app'); if (!c || !raiz) return;
  const m = M ? 1 : 0, nums = blNums(c);
  raiz.querySelectorAll(`.bli[data-bm="${m}"]`).forEach(card => {
    const i = +card.dataset.bi, it = c.items[i]; if (!it) return;
    const t = card.querySelector('.bli-t small'); if (t) t.textContent = blResIt(it);
    const n = card.querySelector('.bli-n'); if (n) n.textContent = nums[i] + (/^\d+$/.test(nums[i]) ? '.' : '');
    BL_CAMPOS.forEach(f => {
      const w = card.querySelector(`.blf[data-campo="${f}"]`); if (!w) return;
      const inp = w.querySelector('input'), per = blDefine(blDe(c, it), f) && blEsP(it, f), rb = w.querySelector('.blrst');
      w.classList.toggle('per', per); if (rb) rb.hidden = !per;
      if (inp && !inp.dataset.psc && inp !== skip && inp.value !== String(it[f] == null ? '' : it[f])) inp.value = it[f] == null ? '' : it[f];   // los cuadros con unidad (dosis, carga) se rellenan en 04k
    });
  });
  raiz.querySelectorAll(`.blk[data-bm="${m}"]`).forEach(card => {
    const bk = blPorId(c, card.dataset.blk); if (!bk) return;
    const s = blSecciones(c).find(x => x.bk === bk), plg = card.classList.contains('plegado');
    const sub = card.querySelector('.blk-x small'); if (sub && s) sub.textContent = blSubTxt(s, plg);
    const r = card.querySelector('.blrr2'); if (r) { const x = bk.modo == 'cir' ? blRondasTxt(c, bk) : ''; r.textContent = x; r.hidden = !x; }
    const rr = card.querySelector('.blrr'); if (rr) rr.hidden = bk.modo != 'cir';
  });
  rsmRefresca(M);   // el resumen de la rutina (04i) refleja al instante cualquier cambio
}
// Escribir en un campo de un ejercicio (rutinas y lo asignado): igual al valor del bloque = lo hereda; distinto = personalizado
function blCampoIn(M, t) {
  const c = blCont(M), it = c && c.items[+t.dataset.i], f = M ? t.dataset.ef : t.dataset.f; if (!it) return;
  blEdita(c, it, f, t.value); if (!M) save(); blRefresca(M, t); if (f == 'note') pscNotaIn(M, t);
}

// ---- Campos propios (data-bl): nombre, indicaciones, descanso entre rondas, valores generales y «Mover a» ----
function blInput(t, tipo) {
  const d = t.dataset && t.dataset.bl; if (!d) return false;
  const M = t.dataset.m == '1', c = blCont(M); if (!c) return true;
  const bk = blPorId(c, t.dataset.b);
  if (d == 'nom' || d == 'nota' || d == 'restR') {   // texto libre: se guarda al escribir (sin repintar)
    if (tipo != 'input' || !bk) return true;
    if (d == 'nom') { bk.name = t.value; const x = document.querySelector(`.blk[data-blk="${bk.id}"][data-bm="${M ? 1 : 0}"] .blk-x b`); if (x) x.textContent = t.value.trim() || 'Bloque ' + blLetraDe(c, bk); }
    else if (d == 'nota') { if (t.value.trim()) bk.nota = t.value; else delete bk.nota; }
    else if (t.value.trim() === '') delete bk.restR; else bk.restR = t.value;
    if (!M) save(); if (d == 'restR') blRefresca(M, t); return true;
  }
  if (d == 'def') {   // valor general de un campo: se aplica al soltar el campo (así se puede preguntar si hay ejercicios con otro valor)
    if (tipo != 'change' || !bk) return true;
    const f = t.dataset.f; let v = t.value.trim();
    if (v !== '' && (f == 'hold' || f == 'dist')) { const x = pscDosisCanon(v, f == 'hold' ? 't' : 'd'); if (x == null) { flash((f == 'hold' ? 'Tiempo' : 'Distancia') + ': escribe un número, p. ej. ' + (f == 'hold' ? '30 o 2 min' : '20 o 1,5 km')); render(); return true; } v = x; }
    else if (f == 'load') v = pscCargaCanon(v);
    const n = v === '' ? 0 : blDifieren(c, bk, f, v);
    const apl = n ? confirm(`${n} ejercicio${n == 1 ? ' tiene' : 's tienen'} un valor distinto en «${BL_ET[f]}».\n\nAceptar: aplicar «${v}» a todos.\nCancelar: cada uno conserva el suyo (quedan como personalizados).`) : false;
    const k = blFijaGeneral(c, bk, f, v, apl); if (!M) save(); blRefresca(M, t);
    if (k) flash(k + (k == 1 ? ' ejercicio conserva' : ' ejercicios conservan') + ' su valor propio'); return true;
  }
  if (d == 'mv') {   // mover un ejercicio a otro bloque, fuera de bloques o a un bloque nuevo: su prescripción efectiva no cambia
    if (tipo != 'change') return true;
    const i = +t.dataset.i; if (!c.items[i]) return true;
    let bid = t.value; if (bid == '__new') { const nb = blNuevoBloque(c); bid = nb.id; blEdit = nb.id; }
    if (blMueve(c, i, bid)) { if (!M) save(); if (M && aed) aed.pick = null; render(); flash(bid ? 'Movido al bloque ' + blLetraDe(c, blPorId(c, bid)) : 'Sacado del bloque'); }
    else render();
    return true;
  }
  return false;
}

// ---- Acciones (clics) ----
function blAccion(a, b) {
  const M = b.dataset.m == '1', c = blCont(M), i = +b.dataset.i, id = b.dataset.b || '';
  if (!c) return false;
  const fin = () => { if (!M) save(); if (M && aed) aed.pick = null; render(); };
  if (a == 'bltog') {   // desplegar / plegar un ejercicio (solo visual: no toca datos)
    const it = c.items[i]; if (!it) return true; const card = b.closest('.bli'), ab = !blAb.has(it);
    ab ? blAb.add(it) : blAb.delete(it);
    if (card) { card.classList.toggle('ab', ab); const body = card.querySelector('.bli-b'); if (body) body.hidden = !ab; b.setAttribute('aria-expanded', ab); }
  } else if (a == 'blfold') {
    const card = b.closest('.blk'), plg = !blPleg.has(id); plg ? blPleg.add(id) : blPleg.delete(id);
    if (card) { card.classList.toggle('plegado', plg); const body = card.querySelector('.blk-body'); if (body) body.hidden = plg; b.setAttribute('aria-expanded', !plg); }
    blRefresca(M);
  } else if (a == 'blmenu') { blMenu = blMenu == id ? null : id; render(); }
  else if (a == 'bledit') { blEdit = blEdit == id ? null : id; blMenu = null; render(); }
  else if (a == 'blnew') { const bk = blNuevoBloque(c); blEdit = bk.id; blMenu = null; blPleg.delete(bk.id); fin(); flash('Bloque ' + blLetraDe(c, bk) + ' creado'); }
  else if (a == 'blgrupall') {   // agrupa los ejercicios que ya hay en un bloque nuevo (sin volver a añadirlos ni cambiar su prescripción)
    if (blLista(c).length || !c.items.length) return true;
    const bk = blNuevoBloque(c); c.items.slice().forEach(it => blMueve(c, c.items.indexOf(it), bk.id)); blEdit = bk.id; fin(); flash('Ejercicios agrupados en el bloque A');
  } else if (a == 'blmodo') { const bk = blPorId(c, id); if (bk && (b.dataset.v == 'sec' || b.dataset.v == 'cir')) { bk.modo = b.dataset.v; fin(); } }
  else if (a == 'blbup' || a == 'blbdn') { blPasoBloque(c, id, a == 'blbup' ? -1 : 1); blMenu = null; fin(); }
  else if (a == 'blapl') {
    const bk = blPorId(c, id); if (!bk) return true;
    if (!confirm('Se aplicarán los valores generales del bloque a TODOS sus ejercicios, también a los que tenían un valor propio. ¿Continuar?')) return true;
    blAplicaTodos(c, bk); blMenu = null; fin();
  } else if (a == 'bldelk' || a == 'bldelx') {
    const bk = blPorId(c, id); if (!bk) return true; const n = c.items.filter(it => it.b === id).length, L = blLetraDe(c, bk), todo = a == 'bldelx' && n > 0;
    if (todo && !confirm(`Se eliminarán el bloque ${L} y sus ${n} ejercicio${n == 1 ? '' : 's'}. ¿Continuar?`)) return true;   // quitar solo el bloque (conservando sus ejercicios) no pregunta: es reversible con «Deshacer»
    udQuitaBloque(c, id, !todo, M); blMenu = blMenu == id ? null : blMenu; if (blEdit == id) blEdit = null; fin();
  } else if (a == 'bladd') {   // «Añadir ejercicio» desde un bloque (o fuera de bloques): abre el selector integrado (04e) con ese destino
    sxAbre(M ? 1 : 0, id);
  } else if (a == 'blrst') {
    const it = c.items[i]; if (it && blRestablece(c, it, b.dataset.campo)) { if (!M) save(); if (M && aed) aed.pick = null; render(); }
  } else return false;
  return true;
}
// Teclado: Intro / Espacio despliega el ejercicio (la cabecera es un <div role="button">, no un botón, para que el arrastre desde la tarjeta siga funcionando)
document.addEventListener('keydown', ev => { const t = ev.target; if ((ev.key == 'Enter' || ev.key == ' ') && t && t.classList && t.classList.contains('bli-h')) { ev.preventDefault(); t.click(); } });
