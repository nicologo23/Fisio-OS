// Editor de la prescripción de un ejercicio (PR 4 de «Ejercicio», 21/12/2026): dosis con unidad (repeticiones / tiempo / distancia), carga con unidad e implementos, series personalizadas y «Más opciones» (RPE, RIR, tempo y notas).
// La lógica (datos, herencia, texto) está en 04j-prescripcion.js; aquí solo la pantalla y sus acciones. Lo usan «Rutinas» (M=0, se guarda al escribir) y la edición de lo asignado (M=1, sobre el borrador). Diseño: docs/ejercicio-diseno.md §15.
// Principios: lo habitual (series · dosis · carga · descanso) sigue a un toque; lo avanzado está recogido y se identifica en el botón «Más opciones». Pensado para el ancho de un iPhone: sin tablas anchas ni desplazamiento horizontal.
// Acciones (data-a) «psc…» y campos (data-psc) con gestor propio: pscAccion / pscInput (el gestor central solo los enruta). Todos los nombres empiezan por «psc».
// Estado de pantalla (solo memoria, no se guarda ni se sincroniza):
const pscAb = new WeakMap();     // ejercicio → ¿«Más opciones» abiertas? (si no se tocó: abiertas solo si el ejercicio tiene datos avanzados)
const pscHint = new WeakMap();   // ejercicio → { du: unidad de la dosis, ct: tipo de carga, n: implementos } elegidos mientras el campo está vacío
const pscA = (i, M) => `data-i="${i}" data-m="${M ? 1 : 0}"`;
const pscMasAbierto = it => (pscAb.has(it) ? pscAb.get(it) : pscAvTxt(it) !== '');
const pscH = it => pscHint.get(it) || {};
const pscHset = (it, o) => pscHint.set(it, Object.assign({}, pscH(it), o));

// ---- Valores actuales de un ejercicio (con series personalizadas se toma la 1.ª serie como referencia) ----
function pscUDose(it) { const mod = pscMod(it), p = pscDosisP(it[PSC_CAMPO[mod]], mod); return mod == 'rep' ? 'rep' : p.ok ? p.u : (pscH(it).du && PSC_UD[mod].includes(pscH(it).du) ? pscH(it).du : PSC_UD[mod][0]); }
function pscCT(it) { const p = pscCargaP(it.load); return p.t || pscH(it).ct || 'kg'; }
function pscNImpl(it) { const p = pscCargaP(it.load); return p.t == 'kg' && !pscVacio(p.v) ? p.n : (pscH(it).n || 1); }
const pscDoseVal = (v, mod, u) => pscDosisNum(v, mod, u || (mod == 'rep' ? 'rep' : PSC_UD[mod][0]));   // el número se muestra en la unidad del botón (una serie guardada en otra unidad se convierte, sin perder el valor)
const pscCargaVal = (txt, ct) => { const p = pscCargaP(txt); return ct == 'kg' || ct == 'rm' || ct == 'pcp' ? (p.t == ct ? p.v : '') : ct == 'goma' || ct == 'txt' ? (p.t == ct ? p.c : '') : ''; };
// Texto de carga a partir de lo escrito en el cuadro y el tipo / nº de implementos actuales
function pscCargaDe(ct, valor, n) { return pscCargaTxt({ t: ct, n: ct == 'kg' ? n : 1, v: ct == 'kg' || ct == 'rm' || ct == 'pcp' ? pscSolo(valor) : '', c: ct == 'goma' || ct == 'txt' ? String(valor) : '' }); }
// Convierte un texto de carga a otro tipo (se conserva el número entre kg / % RM / % PC y el texto entre goma / libre)
function pscConvierte(txt, ct, n) {
  const p = pscCargaP(txt), num = x => x == 'kg' || x == 'rm' || x == 'pcp';
  return pscCargaTxt({ t: ct, n: ct == 'kg' ? n : 1, v: num(ct) && num(p.t) ? p.v : '', c: (ct == 'goma' || ct == 'txt') && (p.t == 'goma' || p.t == 'txt') ? p.c : '' });
}

// ---- Piezas de pantalla ----
const pscChip = (k, txt, tit, i, M, extra) => `<button type="button" class="psc-u${extra ? ' ' + extra : ''}" data-a="pscmn" data-k="${k}" ${pscA(i, M)} title="${esc(tit)}" aria-label="${esc(tit)}">${esc(txt)}<i aria-hidden="true">▾</i></button>`;
const pscUNom = { rep: 'rep', s: 's', min: 'min', m: 'm', km: 'km' };
const pscUCorta = { rep: 'Reps', s: 'Seg', min: 'Min', m: 'Metros', km: 'Km' };   // texto del botón de unidad en la cabecera de las series
function pscMenuDosis(it, i, M) {
  const u = pscUDose(it);
  return `<div class="psc-um" data-um="dose" hidden>${Object.keys(pscUNom).map(x => `<button type="button" class="${x == u ? 'on' : ''}" data-a="pscu" data-k="dose" data-v="${x}" ${pscA(i, M)}>${x == 'rep' ? 'Repeticiones' : x == 's' ? 'Segundos' : x == 'min' ? 'Minutos' : x == 'm' ? 'Metros' : 'Kilómetros'}</button>`).join('')}</div>`;
}
function pscMenuCarga(it, i, M) {
  const ct = pscCT(it);
  return `<div class="psc-um" data-um="carga" hidden>${PSC_CT.map(([k, t]) => `<button type="button" class="${k == ct ? 'on' : ''}" data-a="pscu" data-k="carga" data-v="${k}" ${pscA(i, M)}>${esc(k == 'goma' ? 'Goma elástica' : k == 'pc' ? 'Peso corporal' : k == 'txt' ? 'Texto libre' : k == 'kg' ? 'Kilogramos' : t)}</button>`).join('')}</div>`;
}
// Celda de carga (un cuadro según el tipo: número, texto o nada)
function pscCeldaCarga(txt, ct, at, ph) {
  if (ct == 'pc') return `<span class="psc-pc">Peso corporal</span>`;
  const num = ct == 'kg' || ct == 'rm' || ct == 'pcp';
  return `<input ${num ? 'inputmode="decimal"' : ct == 'goma' ? 'list="psc-gomas"' : ''} ${at} value="${esc(pscCargaVal(txt, ct))}" placeholder="${esc(ph || (ct == 'goma' ? 'roja' : ct == 'txt' ? 'Chaleco…' : ''))}" autocomplete="off">`;
}
// Nº de implementos de una serie (con carga en kg lo da su texto; si aún no tiene valor, el que se eligió en pantalla para esa serie)
const pscNSerie = (it, k) => { const p = pscCargaP((it.ser[k] || {}).load); return p.t == 'kg' && !pscVacio(p.v) ? p.n : ((pscH(it).ns || {})[k] || 1); };
const pscImplChipS = (it, k, i, M) => { const n = pscNSerie(it, k); return `<button type="button" class="psc-n psc-ns${n > 1 ? ' on' : ''}" data-a="pscn" data-k="${k}" ${pscA(i, M)} title="Número de implementos de la serie ${k + 1}. Toca para cambiarlo." aria-label="Serie ${k + 1}: ${n} implemento${n > 1 ? 's' : ''}">×${n}</button>`; };
const pscImplChip = (it, i, M) => { const n = pscNImpl(it); return `<button type="button" class="psc-n${n > 1 ? ' on' : ''}" data-a="pscn" ${pscA(i, M)} title="Número de implementos (mancuernas, kettlebells…). Toca para cambiarlo." aria-label="Número de implementos: ${n}">× ${n}</button>`; };

function pscDosisHTML(c, it, i, M) {
  const mod = pscMod(it), f = PSC_CAMPO[mod], bk = blDe(c, it), per = blDefine(bk, f) && blEsP(it, f), gen = blDefine(bk, f) ? String(bk.def[f]) : '';
  return `<div class="blf psc-f${per ? ' per' : ''}" data-campo="${f}"><label>${PSC_MODOS[mod]}<span class="psc-iw"><input ${mod == 'rep' ? '' : 'inputmode="decimal" '}data-psc="dose" ${pscA(i, M)} value="${esc(pscDoseVal(it[f], mod, pscUDose(it)))}" autocomplete="off">${pscChip('dose', pscUNom[pscUDose(it)], 'Cambiar la unidad (repeticiones, tiempo o distancia)', i, M)}</span></label>`
    + `<button type="button" class="blrst" data-a="blrst" data-i="${i}" data-campo="${f}" data-m="${M ? 1 : 0}" title="Valor propio de este ejercicio. Volver al del bloque${gen ? ' (' + esc(gen) + ')' : ''}" aria-label="Volver al valor del bloque en ${PSC_MODOS[mod]}"${per ? '' : ' hidden'}>↺</button></div>`;
}
function pscCargaHTML(c, it, i, M) {
  const bk = blDe(c, it), per = blDefine(bk, 'load') && blEsP(it, 'load'), gen = blDefine(bk, 'load') ? String(bk.def.load) : '', ct = pscCT(it), lab = PSC_CT.find(x => x[0] == ct)[1];
  return `<div class="blf psc-f${per ? ' per' : ''}" data-campo="load"><label>Carga<span class="psc-iw">${pscChip('carga', lab, 'Cambiar la unidad de la carga', i, M, 'psc-uc')}${pscCeldaCarga(it.load, ct, `data-psc="cv" ${pscA(i, M)}`)}${ct == 'kg' ? pscImplChip(it, i, M) : ''}</span></label>`
    + `<button type="button" class="blrst" data-a="blrst" data-i="${i}" data-campo="load" data-m="${M ? 1 : 0}" title="Valor propio de este ejercicio. Volver al del bloque${gen ? ' (' + esc(gen) + ')' : ''}" aria-label="Volver al valor del bloque en Carga"${per ? '' : ' hidden'}>↺</button></div>`;
}

// ---- Series personalizadas ----
function pscSeriesHTML(c, it, i, M) {
  const mod = pscMod(it), cf = PSC_CAMPO[mod], ct = pscCT(it), S = it.ser, a = pscA(i, M), av = pscMasAbierto(it), lab = PSC_CT.find(x => x[0] == ct)[1];
  const fila = (s, k) => `<div class="psc-sr" data-k="${k}"><b class="psc-sn">${k + 1}</b><input ${mod == 'rep' ? '' : 'inputmode="decimal" '}data-psc="sd" data-k="${k}" ${a} value="${esc(pscDoseVal(s[cf], mod, pscUDose(it)))}" aria-label="Serie ${k + 1}: ${PSC_MODOS[mod].toLowerCase()}" autocomplete="off">`
    + `<span class="psc-cl">${pscCeldaCarga(s.load, ct, `data-psc="sc" data-k="${k}" ${a} aria-label="Serie ${k + 1}: carga"`)}${ct == 'kg' ? pscImplChipS(it, k, i, M) : ''}</span><input type="number" min="0" inputmode="numeric" data-psc="sr" data-k="${k}" ${a} value="${esc(s.rest == null ? '' : s.rest)}" aria-label="Serie ${k + 1}: descanso en segundos">`
    + `<button type="button" class="psc-mm" data-a="pscsx" data-k="${k}" ${a} aria-label="Acciones de la serie ${k + 1}" title="Duplicar, aplicar al resto o quitar">⋯</button></div>`
    + `<div class="psc-sx" data-sx="${k}" hidden><button type="button" data-a="pscsdup" data-k="${k}" ${a}>Duplicar</button><button type="button" data-a="pscsap" data-k="${k}" ${a}>Aplicar al resto</button><button type="button" data-a="pscsdel" data-k="${k}" ${a}>Quitar</button></div>`
    + (av ? `<div class="psc-ra"><label>RPE<input inputmode="decimal" data-psc="srpe" data-k="${k}" ${a} value="${esc(s.rpe == null ? '' : s.rpe)}"></label><label>RIR<input inputmode="decimal" data-psc="srir" data-k="${k}" ${a} value="${esc(s.rir == null ? '' : s.rir)}"></label></div>` : '');
  return `<div class="psc-sers" data-noswipe><div class="psc-sh"><span>#</span><span>${pscChip('dose', pscUCorta[pscUDose(it)], 'Cambiar la unidad (repeticiones, tiempo o distancia)', i, M)}</span><span class="psc-hc">${pscChip('carga', lab, 'Cambiar la unidad de la carga', i, M, 'psc-uc')}</span><span class="psc-hd">Desc. s</span><span></span></div>`
    + pscMenuDosis(it, i, M) + pscMenuCarga(it, i, M) + S.map(fila).join('')
    + `<button type="button" class="psc-add" data-a="pscsadd" ${a}>＋ Añadir serie</button></div>`;
}

// ---- Cuerpo desplegado de un ejercicio (sustituye a la antigua fila de cuatro campos y a la nota) ----
function pscMasHTML(c, it, i, M) {
  const ser = Array.isArray(it.ser) && it.ser.length, at = (M ? 'data-ef' : 'data-f') + '="note" data-i="' + i + '"', a = pscA(i, M);
  return (ser ? '' : `<div class="fld psc-rr"><label>RPE<input inputmode="decimal" data-psc="rpe" ${a} value="${esc(it.rpe == null ? '' : it.rpe)}" placeholder="0–10"></label><label>RIR<input inputmode="decimal" data-psc="rir" ${a} value="${esc(it.rir == null ? '' : it.rir)}" placeholder="0–10"></label></div>`)
    + `<label class="psc-t">Tempo<input data-psc="tempo" ${a} maxlength="60" value="${esc(it.tempo || '')}" placeholder="3-0-1-0 o texto libre"></label>`
    + `<div class="psc-tp">${PSC_TEMPOS.map(t => `<button type="button" class="chip" data-a="psctp" data-v="${esc(t)}" ${a}>${esc(t)}</button>`).join('')}</div>`
    + `<input class="note" placeholder="Indicaciones y observaciones" ${at} value="${esc(it.note)}">`;
}
function pscCuerpoHTML(c, it, i, M) {
  const ser = Array.isArray(it.ser) && it.ser.length, a = pscA(i, M), av = pscAvTxt(it), ab = pscMasAbierto(it);
  return uvzHTML(c, it, i, M) + (ser ? pscSeriesHTML(c, it, i, M) : `<div class="fld psc-fld">${blCampoHTML(c, it, i, 'sets', M)}${pscDosisHTML(c, it, i, M)}${pscCargaHTML(c, it, i, M)}${blCampoHTML(c, it, i, 'rest', M)}</div>${pscMenuDosis(it, i, M)}${pscMenuCarga(it, i, M)}`)
    + `<div class="psc-ac"><button type="button" class="psc-b${ser ? ' on' : ''}" data-a="${ser ? 'pscsu' : 'pscsa'}" ${a}>${ser ? 'Volver a uniforme' : 'Personalizar series'}</button><button type="button" class="psc-b${av ? ' on' : ''}" data-a="pscav" ${a} aria-expanded="${ab}"><span>Más opciones<small>${esc(av)}</small></span><span class="bli-c">${ic('chev', 14)}</span></button></div>`
    + `<div class="psc-mo" data-mo${ab ? '' : ' hidden'}>${pscMasHTML(c, it, i, M)}</div>${sfuBtnHTML(c, it, i, M)}<datalist id="psc-gomas">${PSC_GOMAS.map(x => `<option value="${x}">`).join('')}</datalist>`;
}

// ---- Escritura ----
const pscFin = (M, t) => { if (!M) save(); blRefresca(M, t); };
// Texto de lo escrito en el cuadro de dosis → valor guardado (undefined = valor a medias, no se guarda todavía)
function pscDoseDe(it, texto) {
  const mod = pscMod(it); if (mod == 'rep') return texto;
  const t = String(texto).trim(); if (t === '') return '';
  const n = pscN(t.replace(/[.,]$/, '')); return isNaN(n) ? undefined : pscDosisS(n, pscUDose(it));
}
function pscInput(t, tipo) {
  const d = t.dataset && t.dataset.psc; if (!d) return false;
  if (tipo != 'input') return true;
  const M = t.dataset.m == '1', c = blCont(M), it = c && c.items[+t.dataset.i]; if (!it) return true;
  const ser = Array.isArray(it.ser) && it.ser.length, k = +t.dataset.k, cf = pscCf(it), v = t.value;
  const es = (f, x) => (ser && k >= 0 && t.dataset.k != null ? pscEditaSerie(c, it, k, f, x) : blEdita(c, it, f, x));   // con series personalizadas se escribe en la serie pulsada
  if (d == 'dose' || d == 'sd') { const x = pscDoseDe(it, v); if (x === undefined) return true; es(cf, x); }
  else if (d == 'cv' || d == 'sc') { const ct = pscCT(it), sr = ser && d == 'sc'; es('load', pscCargaDe(ct, v, sr ? pscNSerie(it, k) : pscNImpl(it))); }
  else if (d == 'sr') es('rest', v);
  else if (d == 'rpe' || d == 'rir' || d == 'srpe' || d == 'srir') {
    let x = pscSolo(v); if (x !== '' && pscN(x.replace(/[.,]$/, '')) > 10) x = '10';
    if (x !== v) t.value = x; const f = d.replace('s', '');
    if (ser && d[0] == 's') pscEditaSerie(c, it, k, f, x); else if (x === '') { delete it[f]; } else it[f] = x;
  } else if (d == 'tempo') { if (v.trim() === '') delete it.tempo; else it.tempo = v; }
  pscFin(M, t); pscRefAv(it, t); return true;
}
// El texto de «Más opciones» (RPE, RIR, tempo, notas) se actualiza al escribir sin repintar
function pscRefAv(it, t) {
  const card = t.closest('.bli'); if (!card) return; const b = card.querySelector('[data-a=pscav] span'), av = pscAvTxt(it);
  if (b) b.innerHTML = 'Más opciones<small></small>', b.querySelector('small').textContent = av; const bt = card.querySelector('[data-a=pscav]'); if (bt) bt.classList.toggle('on', !!av);
}
// Cambio en la nota (campo data-f / data-ef «note» del gestor central): refresca el texto del botón
function pscNotaIn(M, t) { const c = blCont(M), it = c && c.items[+t.dataset.i]; if (it) pscRefAv(it, t); }

// Aplica una transformación a un campo de TODAS las series (las que lo tienen) y mantiene la herencia del bloque
function pscMapSeries(c, it, f, fn) {
  it.ser.forEach(s => { if (f in s) s[f] = fn(s[f]); }); pscSync(it);
  const bk = blDe(c, it); if (BL_CAMPOS.includes(f) && blDefine(bk, f) && blCompat(it, f)) blPon(it, f, !it.ser.every(x => blIgual(x[f], bk.def[f])));
}

// ---- Acciones ----
function pscAccion(a, b) {
  const M = b.dataset.m == '1', c = blCont(M), i = +b.dataset.i, k = +b.dataset.k, it = c && c.items[i]; if (!c || !it) return false;
  const fin = () => { if (!M) save(); if (M && aed) aed.pick = null; render(); };
  const ser = Array.isArray(it.ser) && it.ser.length, mod = pscMod(it);
  if (a == 'pscmn') {   // abrir / cerrar el selector de unidades (solo visual)
    const ca = b.closest('.bli-b'), um = ca && ca.querySelector(`.psc-um[data-um="${b.dataset.k}"]`); if (um) { const ab = um.hidden; ca.querySelectorAll('.psc-um').forEach(x => { x.hidden = true; }); um.hidden = !ab; } return true;
  }
  if (a == 'pscav') { const ab = !pscMasAbierto(it); pscAb.set(it, ab); const ca = b.closest('.bli-b'), mo = ca && ca.querySelector('[data-mo]'); if (mo) mo.hidden = !ab; b.setAttribute('aria-expanded', ab); if (ser) fin(); return true; }
  if (a == 'pscu') {   // elegir unidad
    const v = b.dataset.v;
    if (b.dataset.k == 'dose') {
      const nm = v == 'rep' ? 'rep' : v == 's' || v == 'min' ? 't' : 'd';
      if (nm != mod) pscCambiaMod(c, it, nm);
      const cf2 = pscCf(it);
      pscHset(it, { du: v });
      // cambiar de unidad CONVIERTE la magnitud (30 s → 0,5 min; 2 min → 120 s; 500 m → 0,5 km): cada serie conserva su valor, sin pérdidas
      if (nm != 'rep') { if (ser) pscMapSeries(c, it, cf2, x => pscDosisConv(x, nm, v)); else if (pscDosisP(it[cf2], nm).ok) blEdita(c, it, cf2, pscDosisConv(it[cf2], nm, v)); }
    } else {
      pscHset(it, { ct: v });
      // cada serie conserva su propio nº de implementos al cambiar de tipo de carga
      const cv = (x, n) => pscConvierte(x, v, pscCargaP(x).t == 'kg' ? pscCargaP(x).n : n);
      if (ser) { it.ser.forEach((s, j) => { s.load = cv(s.load, pscNSerie(it, j)); }); pscMapSeries(c, it, 'load', x => x); }
      else blEdita(c, it, 'load', cv(it.load, pscNImpl(it)));
    }
    fin(); return true;
  }
  if (a == 'pscn') {   // número de implementos: 1 → 2 → 3 → 4 → 1 (con series personalizadas, solo el de la serie pulsada)
    const cv = (x, n) => { const p = pscCargaP(x); return p.t == 'kg' ? pscCargaTxt(Object.assign(p, { n })) : x; };
    if (ser && b.dataset.k != null && b.dataset.k !== '') {
      const n = pscNSerie(it, k) % 4 + 1, ns = Object.assign({}, pscH(it).ns); ns[k] = n; pscHset(it, { ns });
      pscEditaSerie(c, it, k, 'load', cv(it.ser[k].load || '', n));
    } else { const n = pscNImpl(it) % 4 + 1; pscHset(it, { n }); blEdita(c, it, 'load', cv(it.load, n)); }
    fin(); return true;
  }
  if (a == 'psctp') { it.tempo = b.dataset.v; fin(); return true; }
  if (a == 'pscsa') { if (pscActiva(c, it)) { pscAb.delete(it); fin(); flash('Series personalizadas activadas: cada serie copia los valores actuales'); } return true; }
  if (a == 'pscsu') {
    if (!ser) return true;
    const dif = pscDiferencias(it);
    if (dif.length && !confirm(`Las series tienen valores distintos en: ${dif.join(', ')}.\n\nAl volver a una prescripción uniforme se conservan los valores de la serie 1:\n${pscConserva(it)}\n\n¿Continuar?`)) return true;
    pscUniforme(it); fin(); return true;
  }
  if (!ser) return false;
  if (a == 'pscsx') { const ca = b.closest('.bli-b'), x = ca && ca.querySelector(`.psc-sx[data-sx="${k}"]`); if (x) { const ab = x.hidden; ca.querySelectorAll('.psc-sx').forEach(y => { y.hidden = true; }); x.hidden = !ab; } return true; }
  if (['pscsadd', 'pscsdup', 'pscsdel', 'pscsap'].includes(a)) pscHset(it, { ns: {} });   // las pistas por serie (solo en pantalla) ya no valdrían
  if (a == 'pscsadd') { pscAnade(it); fin(); return true; }
  if (a == 'pscsdup') { pscDuplica(it, k); fin(); return true; }
  if (a == 'pscsdel') { if (!pscQuita(it, k)) flash('Una serie como mínimo: usa «Volver a uniforme» para quitar la personalización'); else fin(); return true; }
  if (a == 'pscsap') { pscAplicaResto(it, k); fin(); flash('Valores de la serie ' + (k + 1) + ' aplicados al resto'); return true; }
  return false;
}
