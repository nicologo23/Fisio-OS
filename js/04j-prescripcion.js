// Prescripción avanzada (PR 4 de «Ejercicio», 21/12/2026): modalidades (repeticiones / tiempo / distancia), cargas con unidad e implementos, RPE, RIR, tempo y series personalizadas.
// LÓGICA PURA (sin HTML ni acceso a `st`) y texto de la prescripción: es el ÚNICO sitio que interpreta y escribe la prescripción para el editor (04k), los textos, el PDF de entrenamiento, Informes y Progreso. Diseño: docs/ejercicio-diseno.md §15.
// Datos (todo opcional; una rutina antigua sigue exactamente igual, sin tocar ni migrar nada):
//   ejercicio = { e, sets, reps, hold, rest, load, note, b?, p?,                                           ← lo de siempre (reps = texto, hold = segundos, load = texto)
//                 mod?: 'rep'|'t'|'d'      modalidad; solo si NO es la de por defecto (tiempo si es isométrico, si no repeticiones)
//                 dist?:                   distancia (como hold: «20» = 20 m, «1,5 km»); hold admite también «2 min»
//                 rpe?, rir?, tempo?:      textos opcionales (nunca se calcula uno a partir del otro; el tempo es texto libre)
//                 ser?: [{reps?,hold?,dist?,load?,rest?,rpe?,rir?}, …]   series personalizadas (una entrada por serie; sets == ser.length; los campos del ejercicio son la referencia de la 1.ª serie) }
// La carga se guarda como TEXTO CANÓNICO en el mismo campo `load` de siempre: «60 kg», «2 × 20 kg» (2 implementos de 20 kg), «75 % RM», «50 % PC», «PC», «Goma roja» o texto libre. Así la herencia del bloque, las copias y todo lo
// anterior siguen funcionando sin cambios, y los datos antiguos (texto libre) no se transforman: solo se interpretan al leerlos. Sin libras, sin calorías.
// Todos los nombres de este archivo empiezan por «psc» (comprobar con grep antes de añadir otro).
const PSC_CAMPO = { rep: 'reps', t: 'hold', d: 'dist' };            // campo de la «dosis» de cada modalidad
const PSC_MODOS = { rep: 'Repeticiones', t: 'Tiempo', d: 'Distancia' };
const PSC_UD = { rep: ['rep'], t: ['s', 'min'], d: ['m', 'km'] };   // unidades de cada modalidad (la primera es la de por defecto)
const PSC_CT = [['kg', 'kg'], ['rm', '% RM'], ['pcp', '% PC'], ['pc', 'PC'], ['goma', 'Goma'], ['txt', 'Libre']];   // tipos de carga: clave y texto del botón
const PSC_GOMAS = ['amarilla', 'roja', 'verde', 'azul', 'negra'];   // sugerencias rápidas (sin orden ni valor numérico)
const PSC_TEMPOS = ['3-0-1-0', '3-1-X-0', '2-0-2-0', 'Excéntrica lenta', 'Concéntrica explosiva'];   // sugerencias rápidas del tempo (la escritura sigue siendo libre)

// ---- Números y valores vacíos ----
const pscVacio = v => v == null || String(v).trim() === '';
const pscN = s => { const t = String(s == null ? '' : s).trim().replace(',', '.'); return /^\d+(\.\d+)?$/.test(t) ? parseFloat(t) : NaN; };
const pscF = n => String(+(+n).toFixed(2)).replace('.', ',');       // 62.5 → «62,5»
const pscSolo = s => String(s == null ? '' : s).replace(/[^\d.,]/g, '');   // lo que admite un campo numérico (teclado decimal)

// ---- Modalidad ----
const pscModDef = it => (blIso(it) ? 't' : 'rep');
const pscMod = it => (it && PSC_CAMPO[it.mod] ? it.mod : pscModDef(it || {}));
const pscCf = it => PSC_CAMPO[pscMod(it)];

// ---- Dosis (repeticiones, tiempo o distancia) ----
// Repeticiones: texto libre («10», «8-12», «AMRAP»). Tiempo: «30» (s por defecto), «2 min». Distancia: «20» (m por defecto), «1,5 km».
function pscDosisP(v, mod) {
  const raw = String(v == null ? '' : v).trim(); if (raw === '') return { ok: false, vacio: true, raw, u: '' };
  if (mod == 'rep') return { ok: true, raw, n: pscN(raw), u: 'rep' };
  const m = (mod == 't' ? /^(\d+(?:[.,]\d+)?) ?(s|seg|segs|segundos?|min|mins|minutos?)?\.?$/i : /^(\d+(?:[.,]\d+)?) ?(m|metros?|km|kms|kil[oó]metros?)?\.?$/i).exec(raw);
  if (!m) return { ok: false, raw, u: '' };
  const g = (m[2] || '').toLowerCase();
  return { ok: true, raw, n: pscN(m[1]), u: mod == 't' ? (g.slice(0, 3) == 'min' ? 'min' : 's') : (g[0] == 'k' ? 'km' : 'm') };
}
const pscDosisS = (n, u) => (u == 'min' || u == 'km') ? pscF(n) + ' ' + u : pscF(n);   // valor guardado: sin unidad si es la de por defecto (así «30» sigue siendo «30»)
function pscDosisTxt(v, mod, largo) {
  const p = pscDosisP(v, mod); if (p.vacio) return ''; if (!p.ok) return p.raw;
  if (mod == 'rep') return /^[\d\s\-–.,/]+$/.test(p.raw) ? p.raw + (largo ? ' repeticiones' : ' rep') : p.raw;
  return pscF(p.n) + ' ' + p.u;
}
// Valor normalizado de lo escrito en un campo de tiempo o distancia (acepta «2 min», «20m»…); null = no válido
function pscDosisCanon(v, mod) { const p = pscDosisP(v, mod); return p.ok && p.n > 0 ? pscDosisS(p.n, p.u) : null; }

// Cambio de unidad conservando la magnitud real (30 s → 0,5 min; 2 min → 120 s; 500 m → 0,5 km): no se pierde información. Hasta 3 decimales.
const PSC_F = { s: 1, min: 60, m: 1, km: 1000 };
function pscDosisConv(v, mod, u) {
  const p = pscDosisP(v, mod); if (mod == 'rep' || !p.ok || p.u == u || !PSC_F[u]) return v;
  const n = +(p.n * PSC_F[p.u] / PSC_F[u]).toFixed(3), t = String(n).replace('.', ',');
  return u == 'min' || u == 'km' ? t + ' ' + u : t;
}
// Número escrito de una dosis expresado en la unidad `u` (lo que se ve en el cuadro; la unidad va en el botón)
function pscDosisNum(v, mod, u) { const p = pscDosisP(v, mod); if (mod == 'rep' || !p.ok) return String(v == null ? '' : v); const x = pscDosisConv(v, mod, u); return pscDosisP(x, mod).ok ? String(pscDosisP(x, mod).n).replace('.', ',') : String(v); }

// ---- Carga con unidad ----
function pscCargaP(s) {
  const raw = String(s == null ? '' : s).trim(); if (raw === '') return { t: '', n: 1, v: '', c: '', raw };
  const t = raw.toLowerCase().replace(/ /g, ' ').replace(/\s+/g, ' '); let m;
  if ((m = /^(?:(\d+) ?× ?)?(\d+(?:[.,]\d+)?) ?kg$/.exec(t))) return { t: 'kg', n: m[1] ? Math.max(1, +m[1]) : 1, v: m[2].replace('.', ','), c: '', raw };
  if ((m = /^(\d+(?:[.,]\d+)?) ?% ?(?:de )?(?:1 ?)?rm$/.exec(t))) return { t: 'rm', n: 1, v: m[1].replace('.', ','), c: '', raw };
  if ((m = /^(\d+(?:[.,]\d+)?) ?% ?(?:pc|p\.c\.|(?:del? )?peso corporal)$/.exec(t))) return { t: 'pcp', n: 1, v: m[1].replace('.', ','), c: '', raw };
  if (/^(?:pc|peso corporal)$/.test(t)) return { t: 'pc', n: 1, v: '', c: '', raw };
  if ((m = /^goma(?: (.+))?$/.exec(t))) return { t: 'goma', n: 1, v: '', c: (m[1] || '').trim(), raw };
  return { t: 'txt', n: 1, v: '', c: raw, raw };
}
function pscCargaTxt(p) {
  if (!p) return '';
  const x = pscN(String(p.v == null ? '' : p.v).replace(/[.,]$/, ''));   // «6,» (a medio escribir) cuenta como 6
  if (p.t == 'kg') return isNaN(x) ? '' : (p.n > 1 ? p.n + ' × ' : '') + pscF(x) + ' kg';
  if (p.t == 'rm') return isNaN(x) ? '' : pscF(x) + ' % RM';
  if (p.t == 'pcp') return isNaN(x) ? '' : pscF(x) + ' % PC';
  if (p.t == 'pc') return 'PC';
  if (p.t == 'goma') return 'Goma' + (pscVacio(p.c) ? '' : ' ' + String(p.c).trim().toLowerCase());
  return String(p.c == null ? '' : p.c).trim();
}
const pscCargaVista = s => { const p = pscCargaP(s); return p.t == 'txt' ? p.raw : pscCargaTxt(p) || p.raw; };   // texto para mostrar («60kg» → «60 kg»; el dato guardado no cambia)
const pscCargaTotal = p => (p && p.t == 'kg' && !isNaN(pscN(p.v)) ? p.n * pscN(p.v) : NaN);          // carga externa total: 2 × 20 kg = 40 kg (no se multiplica por series ni repeticiones)
// Valor numérico de una carga para Progreso e Informes (formas que ofrece el editor; Progreso conserva además sus formatos históricos: lb, «%», RPE, RIR, número solo…).
// kg con implementos → carga externa TOTAL («2 × 20 kg» = 40 kg); % PC → 50 (unidad «% PC», sin convertir a kg); «PC» y goma son cualitativas: no tienen valor numérico y no son un error (cual:true). Lo demás no se interpreta.
function pscCargaValor(s) {
  const raw = String(s == null ? '' : s).trim(), p = pscCargaP(raw), dec = /^\d+(?:[.,]\d{1,2})?$/;
  if (p.t == 'kg' && /×/.test(raw.replace(/ /g, ' ')) && dec.test(p.v)) return { ok: true, v: pscCargaTotal(p), u: 'kg', raw };
  if (p.t == 'pcp' && dec.test(p.v)) return { ok: true, v: pscN(p.v), u: '% PC', raw };
  if (p.t == 'pc' || p.t == 'goma') return { ok: false, raw, cual: true };
  return { ok: false, raw };
}
// Lo que se escribe en un cuadro de texto de carga (valores generales del bloque, edición conjunta): se normaliza lo reconocible («2x20kg» → «2 × 20 kg»; «20kg» → «20 kg») y el resto queda tal cual
function pscCargaCanon(s) {
  const raw = String(s == null ? '' : s).trim(); if (!raw) return '';
  const q = pscCargaP(raw.replace(/(\d) ?[xX] ?(\d)/, '$1 × $2')); return q.t == 'txt' ? raw : (pscCargaTxt(q) || raw);
}

// ---- Series (efectivas) ----
// Una entrada por serie con lo que realmente se prescribe en ella; sin series personalizadas son `sets` copias de lo común
function pscSeries(it) {
  const cf = pscCf(it), ser = Array.isArray(it.ser) ? it.ser.filter(s => s && typeof s == 'object') : [], n = ser.length || blSetsN(it), L = [];
  // con series personalizadas cada serie es la fuente de sus propios valores (un campo ausente = vacío en esa serie; no hereda el de la 1.ª, que solo es la referencia del ejercicio)
  for (let k = 0; k < n; k++) { const s = ser[k] || {}, g = f => (ser.length ? s[f] : it[f]); L.push({ dosis: g(cf), load: g('load'), rest: g('rest'), rpe: g('rpe'), rir: g('rir') }); }
  return L;
}
const pscIgual = (a, b) => String(a == null ? '' : a).trim() === String(b == null ? '' : b).trim();
function pscVaria(S) { const o = {}; ['dosis', 'load', 'rest', 'rpe', 'rir'].forEach(f => { o[f] = S.some(s => !pscIgual(s[f], S[0][f])); }); return o; }

// ---- Texto de la prescripción (único formateador: rutinas, vistas previas, bloques guardados, planes, Informes y PDF) ----
// Solo sale lo que tiene información: ningún campo vacío deja etiquetas, guiones, separadores ni huecos.
// → { main, head (series × dosis), carga y desc (si son comunes), series:[], extra, note, varia }: main «3 × 8 rep · 2 × 20 kg · 90 s descanso»; series (solo si difieren) «1. 12 rep · 40 kg · RIR 4»; extra «RIR 2 · Tempo 3-0-X-0»
function pscPartes(it, o) {
  const L = !!(o && o.largo), mod = pscMod(it), S = pscSeries(it), n = S.length, f0 = S[0] || {}, V = n ? pscVaria(S) : {};
  const dz = s => pscDosisTxt(s.dosis, mod, L), ct = s => (pscVacio(s.load) ? '' : pscCargaVista(s.load)), cl = s => (L && ct(s) ? 'carga ' : '') + ct(s), rs = s => (pscVacio(s.rest) ? '' : String(s.rest).trim() + ' s');
  const d0 = V.dosis ? '' : dz(f0);
  const head = n ? (d0 ? n + (L ? ' series × ' : ' × ') + d0 : n + (n == 1 ? ' serie' : ' series')) : d0;
  const main = [head, V.load ? '' : cl(f0), V.rest ? '' : (rs(f0) ? (L ? 'descanso ' + rs(f0) : rs(f0) + ' descanso') : '')].filter(Boolean).join(' · ');
  const varia = !!(V.dosis || V.load || V.rest || V.rpe || V.rir);
  // una línea por serie con algo que mostrar (la numeración evita dudas; una serie sin datos propios no deja línea vacía ni guiones)
  const series = varia ? S.map((s, k) => [k, [V.dosis ? dz(s) : '', V.load ? cl(s) : '', V.rest && rs(s) ? (L ? 'descanso ' : 'desc. ') + rs(s) : '', V.rpe && !pscVacio(s.rpe) ? 'RPE ' + String(s.rpe).trim() : '', V.rir && !pscVacio(s.rir) ? 'RIR ' + String(s.rir).trim() : ''].filter(Boolean).join(' · ')]).filter(x => x[1]).map(x => (x[0] + 1) + '. ' + x[1]) : [];
  const extra = [!V.rpe && !pscVacio(f0.rpe) ? 'RPE ' + String(f0.rpe).trim() : '', !V.rir && !pscVacio(f0.rir) ? 'RIR ' + String(f0.rir).trim() : '', !pscVacio(it.tempo) ? 'Tempo ' + String(it.tempo).trim() : ''].filter(Boolean).join(' · ');
  return { main, head, carga: V.load ? '' : ct(f0), desc: V.rest ? '' : rs(f0), series, extra, note: pscVacio(it.note) ? '' : String(it.note).trim(), varia, mod };
}
// Rango de carga de las series cuando difiere (solo para la línea plegada): «40–70 kg», «60–80 % RM», «2 × 12–16 kg»; con implementos distintos, el total «12–32 kg en total». Mezcla de unidades, textos o cargas iguales → '' (no se inventa nada)
function pscRangoCarga(it) {
  const S = pscSeries(it); if (S.length < 2) return '';
  const P = S.map(s => pscCargaP(s.load)); if (!P.every(q => (q.t == 'kg' || q.t == 'rm' || q.t == 'pcp') && !isNaN(pscN(String(q.v).replace(/[.,]$/, ''))))) return '';
  if (!P.every(q => q.t == P[0].t)) return '';
  const mismoN = P.every(q => q.n == P[0].n), V = P.map(q => (P[0].t == 'kg' && !mismoN ? pscCargaTotal(q) : pscN(String(q.v).replace(/[.,]$/, '')))), mn = Math.min(...V), mx = Math.max(...V); if (mn == mx) return '';
  const u = P[0].t == 'kg' ? ' kg' : P[0].t == 'rm' ? ' % RM' : ' % PC';
  return (P[0].t == 'kg' && mismoN && P[0].n > 1 ? P[0].n + ' × ' : '') + pscF(mn) + '–' + pscF(mx) + u + (P[0].t == 'kg' && !mismoN ? ' en total' : '');
}
const pscLinea = (it, o) => {   // una sola línea (tarjeta plegada): con series personalizadas añade el rango de carga tras «N series»
  const p = pscPartes(it, o), rg = p.varia && p.head ? pscRangoCarga(it) : '', main = rg ? p.head + ' · ' + rg + p.main.slice(p.head.length) : p.main;
  return [main, p.extra].filter(Boolean).join(' · ') + (p.varia ? (main || p.extra ? ' · ' : '') + 'series personalizadas' : '');
};
const pscLineas = (it, o) => { const p = pscPartes(it, o); return [p.main].concat(p.series, p.extra ? [p.extra] : []).filter(Boolean); };   // líneas completas (sin la nota)
const pscTexto = (it, o) => pscLineas(it, o).join('\n');
// ¿Tiene datos avanzados? (RPE, RIR, tempo, nota, series personalizadas) — para identificarlos en el editor sin buscarlos
function pscAvanzado(it) {
  const S = Array.isArray(it.ser) ? it.ser : [];
  return { rpe: !pscVacio(it.rpe) || S.some(s => !pscVacio(s.rpe)), rir: !pscVacio(it.rir) || S.some(s => !pscVacio(s.rir)), tempo: !pscVacio(it.tempo), nota: !pscVacio(it.note), ser: !!S.length };
}
const pscAvTxt = it => { const a = pscAvanzado(it), S = pscSeries(it), V = pscVaria(S.length ? S : [{}]), f0 = S[0] || {}; return [a.rpe ? (V.rpe ? 'RPE' : 'RPE ' + String(f0.rpe).trim()) : '', a.rir ? (V.rir ? 'RIR' : 'RIR ' + String(f0.rir).trim()) : '', a.tempo ? 'Tempo ' + String(it.tempo).trim() : '', a.nota ? 'Notas' : ''].filter(Boolean).join(' · '); };

// Dosis de las series con la carga máxima, para el detalle de Progreso: «6 rep», «6 y 8 rep», «30 s»
function pscDetDosis(it, L) {
  const mod = pscMod(it), U = [...new Set(L.map(v => String(v == null ? '' : v).trim()).filter(Boolean))]; if (!U.length) return '';
  const une = A => A.length > 1 ? A.slice(0, -1).join(', ') + ' y ' + A[A.length - 1] : A[0];
  return mod == 'rep' && U.every(x => /^\d+$/.test(x)) ? une(U) + ' rep' : une(U.map(x => pscDosisTxt(x, mod)));
}

// ---- Series personalizadas (operaciones sobre un ejercicio; `c` = contenedor, solo para la herencia del bloque) ----
// Referencia: los campos del ejercicio copian los de la 1.ª serie y `sets` es el nº de series (así lo que no entiende series sigue mostrando algo razonable)
// Los campos del ejercicio reflejan EXACTAMENTE la 1.ª serie vigente: si la serie no tiene valor en un campo, el ejercicio tampoco (no queda nada de una serie eliminada ni de una anterior).
// Solo se tocan los campos de la modalidad activa, la carga, el descanso, RPE y RIR; la dosis de las otras modalidades se queda como está en cada serie (se recupera al volver a ellas). RIR 0 es un valor válido.
function pscSync(it) {
  const s0 = (it.ser && it.ser[0]) || {}; it.sets = String(it.ser.length);
  [pscCf(it), 'load', 'rest'].forEach(f => { if (pscVacio(s0[f])) { if (f == 'dist') delete it.dist; else it[f] = ''; } else it[f] = s0[f]; });
  ['rpe', 'rir'].forEach(f => { if (pscVacio(s0[f])) delete it[f]; else it[f] = s0[f]; });
}
function pscNormalizaSer(it) {   // al cargar / sincronizar: lista válida y sets == nº de series (no se descarta ninguna serie con datos)
  if (!('ser' in it)) return false;
  if (!Array.isArray(it.ser)) { delete it.ser; return true; }
  const L = it.ser.filter(s => s && typeof s == 'object' && !Array.isArray(s)); let ch = L.length != it.ser.length;
  if (!L.length) { delete it.ser; return true; }
  if (ch) it.ser = L;
  if (String(it.sets) !== String(L.length)) { it.sets = String(L.length); ch = true; }
  return ch;
}
function pscActiva(c, it) {   // «Personalizar series»: una entrada por serie con los valores actuales (nada cambia de aspecto ni de valor)
  if (Array.isArray(it.ser) && it.ser.length) return false;
  const n = Math.max(1, blSetsN(it)), cf = pscCf(it), bk = blDe(c, it);
  it.ser = Array.from({ length: n }, () => { const o = {}; [cf, 'load', 'rest', 'rpe', 'rir'].forEach(f => { if (!pscVacio(it[f])) o[f] = it[f]; }); return o; });
  it.sets = String(n); if (blDefine(bk, 'sets')) blPon(it, 'sets', true);   // el nº de series pasa a ser propio del ejercicio
  return true;
}
function pscAjustaN(it, n) { n = Math.max(1, Math.floor(n) || 1); while (it.ser.length < n) it.ser.push(blClon(it.ser[it.ser.length - 1])); it.ser.length = n; pscSync(it); }
function pscAnade(it) { it.ser.push(blClon(it.ser[it.ser.length - 1])); pscSync(it); }                      // punto de partida: los valores de la anterior
function pscDuplica(it, k) { if (!it.ser[k]) return false; it.ser.splice(k + 1, 0, blClon(it.ser[k])); pscSync(it); return true; }
function pscQuita(it, k) { if (it.ser.length <= 1 || !it.ser[k]) return false; it.ser.splice(k, 1); pscSync(it); return true; }
function pscAplicaResto(it, k) { if (!it.ser[k]) return false; it.ser.forEach((s, j) => { if (j !== k) it.ser[j] = blClon(it.ser[k]); }); pscSync(it); return true; }
// Escribir un campo de UNA serie. Herencia: si el bloque define el campo, igual al general en TODAS las series = lo hereda; si no, queda personalizado
function pscEditaSerie(c, it, k, f, v) {
  const s = it.ser && it.ser[k]; if (!s || !BL_SER.includes(f)) return false;
  if (pscVacio(v) && (f == 'rpe' || f == 'rir')) delete s[f]; else s[f] = v;
  pscSync(it);
  const bk = blDe(c, it); if (BL_CAMPOS.includes(f) && blDefine(bk, f) && blCompat(it, f)) blPon(it, f, !it.ser.every(x => blIgual(x[f], bk.def[f])));
  return true;
}
// Campos en los que las series NO son iguales (para avisar antes de volver a una prescripción uniforme)
function pscDiferencias(it) {
  const S = pscSeries(it), V = pscVaria(S), E = { dosis: PSC_MODOS[pscMod(it)].toLowerCase(), load: 'carga', rest: 'descanso', rpe: 'RPE', rir: 'RIR' };
  return Object.keys(E).filter(f => V[f]).map(f => E[f]);
}
// Valores que se conservan al volver a uniforme: los de la 1.ª serie
const pscConserva = it => pscLinea(Object.assign({}, it, { ser: undefined }), {});
function pscUniforme(it) { if (!Array.isArray(it.ser)) return false; pscSync(it); delete it.ser; return true; }
// Cambio de modalidad. El campo de la modalidad nueva conserva el valor propio que tuviera (queda personalizado si el bloque define otro); si no tenía ninguno, adopta el del bloque (si lo hay)
function pscCambiaMod(c, it, mod) {
  if (!PSC_CAMPO[mod]) return false;
  const antes = pscCf(it); if (mod == pscModDef(it)) delete it.mod; else it.mod = mod;
  const nuevo = pscCf(it); if (nuevo === antes) return false;
  const bk = blDe(c, it);
  if (Array.isArray(it.ser) && it.ser.length) {   // con series personalizadas: cada serie conserva SU valor de cada modalidad y se recupera al volver; solo se rellena la que nunca tuvo valor en la nueva
    const ini = !pscVacio(it[nuevo]) ? it[nuevo] : blDefine(bk, nuevo) ? bk.def[nuevo] : '';
    it.ser.forEach(s => { if (!(nuevo in s) && !pscVacio(ini)) s[nuevo] = ini; });
    pscSync(it);
    if (blDefine(bk, nuevo)) blPon(it, nuevo, !it.ser.every(x => blIgual(x[nuevo], bk.def[nuevo])));
    return true;
  }
  if (pscVacio(it[nuevo])) { if (blDefine(bk, nuevo)) { blEscribe(it, nuevo, bk.def[nuevo]); blPon(it, nuevo, false); } }
  else if (blDefine(bk, nuevo)) blPon(it, nuevo, !blIgual(it[nuevo], bk.def[nuevo]));
  return true;
}
