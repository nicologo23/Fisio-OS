// Ilustraciones de ejercicios (PR 6A, 24/12/2026): silueta deportiva (js/02b-silueta.js) generada desde el esqueleto matemático (PO/PF + ángulos guardados).
// Cubre los 911 ejercicios y TODAS las posturas base: sin NaN, dentro del cuadro, solo colores permitidos, sin degradados ni sombras ni imágenes, vista lateral y frontal,
// una o dos posturas, dibujos propios antiguos, modo claro/oscuro (CSS), el modelo del pie y el SVG que se exporta al PDF.
const { open } = require('./lib.js');
const fs = require('fs'), path = require('path');
const H = open({ jspdf: true, wait: 900 });
H.run(async ({ w, d, T, errs }) => {
  const ev = c => w.eval(c);
  const css = fs.readFileSync(path.join(__dirname, '..', 'css', 'app.css'), 'utf8');

  // ---- Utilidades: rectángulo que ocupa cada <svg> (sin navegador: se recorre el trazado) ----
  const nums = s => (s.match(/-?(?:\d+\.?\d*|\.\d+)/g) || []).map(Number);
  const cuadro = svg => {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, nan = false;
    let m0 = 0;   // medio grosor del trazo del elemento que se está midiendo (como getBBox con trazo del navegador)
    const pt = (x, y) => { if (!isFinite(x) || !isFinite(y)) { nan = true; return; } x0 = Math.min(x0, x - m0); x1 = Math.max(x1, x + m0); y0 = Math.min(y0, y - m0); y1 = Math.max(y1, y + m0); };
    const heredado = (el, a) => { for (let e = el; e && e.tagName.toLowerCase() != 'svg'; e = e.parentElement) if (e.hasAttribute(a)) return e.getAttribute(a); return null; };
    for (const el of svg.querySelectorAll('*')) {
      const t = el.tagName.toLowerCase(), g = a => parseFloat(el.getAttribute(a));
      if (t == 'g') continue;
      const tr = heredado(el, 'stroke'); m0 = tr && tr != 'none' ? (parseFloat(heredado(el, 'stroke-width')) || 1) / 2 : 0;
      if (t == 'path') {
        const re = /([MmLlHhVvCcAaZz])([^MmLlHhVvCcAaZz]*)/g, dd = el.getAttribute('d') || ''; let m, cx = 0, cy = 0, sx = 0, sy = 0;
        while ((m = re.exec(dd))) {
          const c = m[1], r = c == c.toLowerCase(), a = nums(m[2]), bx = r ? cx : 0, by = r ? cy : 0;
          switch (c.toUpperCase()) {
            case 'M': for (let i = 0; i + 1 < a.length; i += 2) { cx = (r ? cx : 0) + a[i]; cy = (r ? cy : 0) + a[i + 1]; if (!i) { sx = cx; sy = cy; } pt(cx, cy); } break;
            case 'L': for (let i = 0; i + 1 < a.length; i += 2) { cx = (r ? cx : 0) + a[i]; cy = (r ? cy : 0) + a[i + 1]; pt(cx, cy); } break;
            case 'H': for (const v of a) { cx = (r ? cx : 0) + v; pt(cx, cy); } break;
            case 'V': for (const v of a) { cy = (r ? cy : 0) + v; pt(cx, cy); } break;
            case 'C': for (let i = 0; i + 5 < a.length; i += 6) {   // curva cúbica: se muestrea (los extremos solos se quedarían cortos en las curvas más abombadas)
              const x0 = cx, y0 = cy, x1 = bx + a[i], y1 = by + a[i + 1], x2 = bx + a[i + 2], y2 = by + a[i + 3], x3 = bx + a[i + 4], y3 = by + a[i + 5];
              for (let k = 1; k <= 8; k++) { const u = k / 8, v = 1 - u; pt(v * v * v * x0 + 3 * v * v * u * x1 + 3 * v * u * u * x2 + u * u * u * x3, v * v * v * y0 + 3 * v * v * u * y1 + 3 * v * u * u * y2 + u * u * u * y3); }
              cx = x3; cy = y3; } break;
            case 'A': for (let i = 0; i + 6 < a.length; i += 7) { const ex = (r ? cx : 0) + a[i + 5], ey = (r ? cy : 0) + a[i + 6], mx = (cx + ex) / 2, my = (cy + ey) / 2; pt(mx - a[i], my - a[i]); pt(mx + a[i], my + a[i]); cx = ex; cy = ey; } break;
            case 'Z': cx = sx; cy = sy; break;
          }
        }
      } else if (t == 'circle') { const r = g('r'); pt(g('cx') - r, g('cy') - r); pt(g('cx') + r, g('cy') + r); }
      else if (t == 'rect') { pt(g('x'), g('y')); pt(g('x') + g('width'), g('y') + g('height')); }
      else if (t == 'line') { pt(g('x1'), g('y1')); pt(g('x2'), g('y2')); }
    }
    return { x0, y0, x1, y1, nan };
  };
  const analiza = html => {
    const c = d.createElement('div'); c.innerHTML = html;
    const sv = [...c.querySelectorAll('svg')], r = sv.map(cuadro);
    return { n: sv.length, nan: r.some(q => q.nan), fuera: r.some(q => q.x0 < -.2 || q.y0 < -.2 || q.x1 > 100.2 || q.y1 > 100.2), vacio: r.some(q => q.x1 < q.x0), vb: sv.every(s => s.getAttribute('viewBox') == '0 0 100 100'), flecha: !!c.querySelector('.fa'), cuerpo: sv.every(s => [...s.querySelectorAll('path')].some(p => /^#(102E50|0f766e)$/i.test(p.getAttribute('fill') || '') && (p.getAttribute('d') || '').length > 200)) };
  };

  // ---- Datos de la página: los 911 ejercicios y una pasada por todas las claves de postura (PO y PF) con un ejercicio cualquiera ----
  const D = ev(`(()=>{const o={},base=all()[0];const ids=all().map(e=>e.id);
    for(const e of all())o[e.id]={k:arch(e),n:PO[arch(e)]?PO[arch(e)].length:PF[arch(e)]?PF[arch(e)].length:0,h96:pic(e,96),h48:pic(e,48),h120:pic(e,120)};
    const claves=[...new Set(Object.keys(PO).concat(Object.keys(PF)))],K={};
    for(const k of claves){const e=Object.assign({},base,{p:k});K[k]={n:(PF[k]||PO[k]).length,f:!!PF[k],h:pic(e,96),lab:ARL[k]||''}}
    return{o,K,total:ids.length,claves:claves.length}})()`);
  const ids = Object.keys(D.o), claves = Object.keys(D.K);
  T('la biblioteca tiene 911 ejercicios y se dibujan todos', D.total === 911 && ids.length === 911);
  T('hay 160+ posturas base (lateral PO + frontal PF) y todas se dibujan', claves.length >= 160 && claves.every(k => D.K[k].h.length > 300));

  // ---- 1. Sin valores raros ----
  const todo = ids.map(i => D.o[i].h96 + D.o[i].h48 + D.o[i].h120).join('') + claves.map(k => D.K[k].h).join('');
  T('ningún dibujo contiene NaN, Infinity, undefined ni null (911 ejercicios × 3 tamaños + todas las posturas base)', !/NaN|Infinity|undefined|null/.test(todo));
  const A = {}; for (const i of ids) A[i] = analiza(D.o[i].h96); const AK = {}; for (const k of claves) AK[k] = analiza(D.K[k].h);
  T('todos los trazados tienen números finitos', ids.every(i => !A[i].nan) && claves.every(k => !AK[k].nan));
  T('todos los dibujos tienen viewBox 0 0 100 100 y trazado (no quedan vacíos)', ids.every(i => A[i].vb && !A[i].vacio) && claves.every(k => AK[k].vb && !AK[k].vacio));

  // ---- 2. Dentro del cuadro ----
  const fuera = ids.filter(i => A[i].fuera).concat(claves.filter(k => AK[k].fuera).map(k => 'clave ' + k));
  T('ningún dibujo se sale del cuadro (911 ejercicios y todas las posturas base)' + (fuera.length ? ' — fuera: ' + fuera.slice(0, 8).join(',') : ''), fuera.length === 0);

  // ---- 3. Una o dos posturas, vistas, flecha ----
  T('cada ejercicio tiene 1 o 2 dibujos (svg); los de una sola postura, exactamente 1', ids.every(i => A[i].n >= 1 && A[i].n <= 2 && (D.o[i].n != 1 || A[i].n == 1)));
  T('los de dos posturas llevan los 2 dibujos (salvo los de «un solo brazo», que enseñan el reposo)', ids.filter(i => D.o[i].n == 2).length > 400 && ids.filter(i => D.o[i].n == 2 && A[i].n == 2).length > 380);
  T('hay vista frontal (PF) y lateral (PO) y las dos dibujan', claves.filter(k => D.K[k].f).length >= 20 && claves.filter(k => !D.K[k].f).length >= 120 && claves.every(k => AK[k].n == D.K[k].n || (AK[k].n == 1 && D.K[k].n == 2)));
  T('la flecha entre posturas solo sale con dos posturas y a partir de 80 px; las miniaturas no la llevan', (() => { const e2 = ids.find(i => D.o[i].n == 2 && A[i].n == 2), e1 = ids.find(i => D.o[i].n == 1); return /class="fa"/.test(D.o[e2].h96) && !/class="fa"/.test(D.o[e2].h48) && !/class="fa"/.test(D.o[e1].h96) && /class="fig sm"/.test(D.o[e2].h48); })());
  T('el cuerpo es una silueta (trazado grande con el color principal), no un monigote de rayas', ids.every(i => A[i].cuerpo) && claves.every(k => AK[k].cuerpo));
  T('todas las posturas usadas por algún ejercicio tienen nombre en español (el título de la tarjeta nunca sale «undefined»)', ids.every(i => ev(`!!ARL[${JSON.stringify(D.o[i].k)}]`)) && claves.every(k => D.K[k].lab.length > 3));

  // ---- 4. Estilo: colores y nada de efectos ----
  const colores = new Set(); for (const m of todo.matchAll(/(?:fill|stroke)="([^"]*)"/g)) colores.add(m[1]);
  const PERM = ['#102E50', '#5489B8', '#64748B', '#3478B5', '#0f766e', '#FFFFFF', '#CBD5E1', 'none', 'currentColor'];
  T('solo se usan los colores de la paleta (cuerpo, extremidad lejana, material, flecha, zona resaltada, halo y buje) — usados: ' + [...colores].join(' '), [...colores].every(c => PERM.includes(c)) && ['#102E50', '#5489B8', '#64748B'].every(c => colores.has(c)));
  T('sin degradados, filtros, sombras, imágenes, enlaces externos ni scripts', !/<(defs|linearGradient|radialGradient|filter|fe[A-Z]\w*|image|use|style|script|foreignObject|mask|clipPath)\b/i.test(todo) && !/(drop-shadow|box-shadow|text-shadow|url\(|xlink|href=|https?:)/i.test(todo));
  T('fondo transparente: ningún rectángulo cubre el cuadro', ids.every(i => { const c = d.createElement('div'); c.innerHTML = D.o[i].h96; return [...c.querySelectorAll('svg > rect')].every(r => !(parseFloat(r.getAttribute('width')) >= 95 && parseFloat(r.getAttribute('height')) >= 95)); }));
  T('el dibujo pesa poco: de media < 8 KB y como mucho < 12 KB por ejercicio (911 → ' + Math.round(ids.reduce((s, i) => s + D.o[i].h96.length, 0) / 1024) + ' KB)', ids.reduce((s, i) => s + D.o[i].h96.length, 0) / 911 < 8000 && Math.max(...ids.map(i => D.o[i].h96.length)) < 12000);
  // el color de cada elemento se repinta con variables (modo claro/oscuro y acento): una regla por color
  T('app.css repinta cada color de la silueta con una variable (cuerpo, lejano, material, buje, zona, halo, flecha)', [['102E50', 'sil'], ['5489B8', 'silf'], ['64748B', 'silm'], ['CBD5E1', 'silh'], ['0f766e', 'silz']].every(([c, v]) => css.includes(`.fig [fill="#${c}"]`) && new RegExp(`\\[fill="#${c}"\\][^}]*\\{fill:var\\(--${v}\\)`).test(css)) && css.includes('.fig [stroke="#64748B"],.dzc [stroke="#64748B"]{stroke:var(--silm)}') && css.includes('[stroke="#FFFFFF"],.dzc [stroke="#FFFFFF"]{stroke:var(--silb)}') && css.includes('[stroke="#3478B5"],.dzc [stroke="#3478B5"]{stroke:var(--sila)}'));
  // contraste de la silueta sobre el fondo de la tarjeta: claro, oscuro y estilo deportivo (≥ 3:1, el mínimo para gráficos)
  const lum = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4)); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
  const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const pal = (re) => { const m = css.match(re); return m ? Object.fromEntries([...m[1].matchAll(/--(sil\w?|card):(#[0-9A-Fa-f]{6})/g)].map(x => [x[1], x[2]])) : null; };
  const claro = pal(/:root\{(--sil:[^}]*)\}/), oscuro = pal(/:root\[data-mode=dark\],:root\[data-style=deportivo\]\{(--sil:[^}]*)\}/);
  T('el CSS define la paleta clara y la oscura de la silueta', !!claro && !!oscuro && claro.sil == '#102E50' && oscuro.sil == '#E6EEF8');
  const fondos = { claro: '#ffffff', oscuro: '#1c1c1e', deportivo: '#141b24' };
  T('contraste de la silueta ≥ 3:1 en claro, oscuro y deportivo (cuerpo, extremidad lejana, material y flecha)', ['sil', 'silf', 'silm', 'sila'].every(k => cr(claro[k], fondos.claro) >= 3 && cr(oscuro[k], fondos.oscuro) >= 3 && cr(oscuro[k], fondos.deportivo) >= 3));
  T('el modo oscuro cubre el sistema (prefers-color-scheme) y el ajuste manual', /@media \(prefers-color-scheme:dark\)\{:root:not\(\[data-mode=light\]\)\{--sil:#E6EEF8/.test(css));

  // ---- 5. Correcciones de correspondencia ejercicio → dibujo (v-86) ----
  const mapa = { d546: 'pushupkb', d51: 'thrustb', d261: 'pullin', d810: 'pullins', d470: 'mclimb', d406: 'latbox', s26: 'plank', d541: 'plank', d19: 'renegade', d158: 'child', d446: 'neckup', d445: 'neckdown', s33: 'bulgara', s3: 'pushup' };
  T('los ejercicios corregidos usan su dibujo: ' + Object.entries(mapa).map(([i, k]) => i + '→' + k).join(' '), Object.entries(mapa).every(([i, k]) => D.o[i] && D.o[i].k == k));

  // ---- 6. El pie: modelo humano ----
  const R = Math.PI / 180, phi = (sh, fc, a) => { const c = fc < 0 ? -1 : 1, sn = Math.sin(sh * R), cs = Math.cos(sh * R), n = [c * cs, -c * sn], nd = [-sn, -cs], f = [Math.sin(a * R), Math.cos(a * R)]; return Math.atan2(f[0] * nd[0] + f[1] * nd[1], f[0] * n[0] + f[1] * n[1]) / R; };
  const norm = a => { while (a > 180) a -= 360; while (a <= -180) a += 360; return a; };
  let malPie = [], n = 0;
  for (let sh = -180; sh < 180; sh += 15) for (const fc of [-1, 1]) for (const md of [0, 1, 2]) for (const fo of [undefined, 90, -170, -130, -90, -50, -10, 0, 20, 50, 130, 170, 200, 270]) {
    n++; const r = ev(`silFo(${sh},${fc},${fo === undefined ? 'undefined' : fo},${md})`), au = fo === undefined || fo == 90;
    if (!isFinite(r)) { malPie.push('NaN ' + [sh, fc, fo, md]); continue; }
    if (au && md == 2) { if (Math.abs(norm(r - sh)) > 1e-6) malPie.push('md2 ' + [sh, fc, fo]); continue; }
    const p = norm(phi(sh, fc, r)), lo = au ? -30 : -95, hi = au ? (md == 1 ? 40 : 10) : 50;
    if (p < lo - .01 || p > hi + .01) malPie.push('fuera ' + [sh, fc, fo, md, Math.round(p)]);
    else if (!au) { const p0 = norm(phi(sh, fc, fo)); if (p0 >= lo && p0 <= hi && Math.abs(norm(r - fo)) > 1e-6) malPie.push('tocado ' + [sh, fc, fo, md]); }
  }
  T('silFo: el pie siempre queda en un ángulo posible (' + n + ' casos: espinilla, lado, material y ángulo guardado); lo que ya era posible no se toca; arrodillado/boca abajo sigue la espinilla' + (malPie.length ? ' — ' + malPie.slice(0, 4).join(' | ') : ''), malPie.length === 0);
  T('silFo: de pie, el pie «de siempre» (90) mira hacia delante y apoyado en el suelo', Math.abs(ev('silFo(0,1,undefined,1)') - 90) < 1e-9 && Math.abs(ev('silFo(0,-1,undefined,1)') + 90) < 1e-9 && Math.abs(ev('silFo(0,1,90,1)') - 90) < 1e-9);

  // ---- 7. Dibujos propios (compatibilidad con lo ya guardado) ----
  const prop = (pz, v) => analiza(ev(`pic(Object.assign({},all()[0],{pz:${JSON.stringify(pz)}${v ? ',pzv:"f"' : ''}}),96)`));
  const antiguos = [[[0, 10, 10, 0, 0]], [[0, 10, 10, 0, 0], [30, 90, 90, 80, -10]], [[0, 90, 90, 0, 0, 0, 0, 90, 14, 2, 0, 0], [30, 90, 90, 85, -15, 85, -15, 90, 14, 2, 0, 0]], [[-74, 5, 5, 74, 74]], [[10, 160, 160, 0, 0, 0, 0, 270, 0, 0, 0, 0]]];
  T('dibujos propios ya guardados (5 a 12 números, con o sin postura de apoyo, hasta con un ángulo de pie imposible) se siguen dibujando bien y dentro del cuadro', antiguos.every(z => { const r = prop(z); return !r.nan && !r.fuera && r.n == z.length && r.cuerpo; }));
  const frontal = [[[0, -6, -6, 6, 6, -3, -3, 3, 3, 0, 0, .15, .45, 7, 0, 0, 7, 0]], [[0, -90, -90, 90, 90, -22, 5, 22, -5, 0, 0, 1, 1, 1, -14], [0, -8, -8, 8, 8, -12, 5, 12, -5, 14, 0, 1, 1, 2]]];
  T('dibujo propio frontal (1 y 2 posturas) se dibuja dentro del cuadro', frontal.every(z => { const r = prop(z, 1); return !r.nan && !r.fuera && r.n == z.length && r.cuerpo; }));
  T('todos los materiales fijos del editor (códigos 0 a 14) se dibujan dentro del cuadro y sin NaN', Array.from({ length: 15 }, (_, b) => b).every(b => { const r = prop([[0, 10, 10, 0, 0, 0, 0, 90, b == 7 ? 14 : 0, b, 0, 0]]); return !r.nan && !r.fuera && r.n == 1; }));
  T('material 13 (pelota bajo las piernas) y 14 (correas colgantes) añaden su elemento y los demás no', (() => { const h = b => ev(`pic(Object.assign({},all()[0],{pz:[[0,10,10,0,0,0,0,90,0,${b},0,0]]}),96)`); return /<circle[^>]*stroke-width="2.5"[^>]*opacity=".4"/.test(h(13)) && !/<circle[^>]*stroke-width="2.5"[^>]*opacity=".4"/.test(h(0)) && /stroke-width="1.1" opacity=".55"/.test(h(14)) && !/stroke-width="1.1" opacity=".55"/.test(h(0)); })());

  // ---- 8. Resaltado del trabajo muscular y modo de animación ----
  const hl = (on, w2) => ev(`(()=>{const o=ui.hl;ui.hl=${on};const h=pic(byId('s0'),${w2});ui.hl=o;return h})()`);
  T('zona de trabajo resaltada con el color de acento: solo con 80 px o más y si el ajuste está activo', /#0f766e/.test(hl(1, 96)) && !/#0f766e/.test(hl(0, 96)) && !/#0f766e/.test(hl(1, 48)));
  T('con la animación activa los dos dibujos se alternan (clase an) y sin ella se ven uno junto a otro con flecha', (() => { const f = a => ev(`(()=>{const o=ui.anim;ui.anim=${a};const h=pic(byId('s0'),96);ui.anim=o;return h})()`); return /class="fig an"/.test(f(1)) && !/class="fig an"/.test(f(0)) && /class="fa"/.test(f(0)); })());

  // ---- 9. Rendimiento: solo una cota muy holgada (los tiempos reales se miden aparte; esto avisa de una regresión grave) ----
  const t = ev(`(()=>{const a=performance.now();for(const e of all())pic(e,96);return performance.now()-a})()`);
  console.log('  (generar los 911 dibujos: ' + Math.round(t) + ' ms en esta máquina)');
  T('generar los 911 dibujos tarda menos de 8 s (lo normal es ~0,4 s)', t < 8000);

  // ---- 10. PDF: lo que se exporta es el mismo SVG ----
  const xml = svg => { const t = svg.replace(/currentColor/g, '#222222').replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ').replace(/ width="\d+" height="\d+"/, ' width="300" height="300"'); const doc = new w.DOMParser().parseFromString(t, 'image/svg+xml'); return !doc.querySelector('parsererror') && doc.documentElement.tagName == 'svg'; };
  const svgs = ids.flatMap(i => D.o[i].h120.match(/<svg[\s\S]*?<\/svg>/g) || []);
  T('el SVG de cada ilustración (911 ejercicios, ' + svgs.length + ' dibujos) es un XML válido y suelto, como lo necesita el PDF (sin depender del CSS de la página)', svgs.length >= 1500 && svgs.every(xml));
  const pdf = await ev(`(async()=>{const got=[];PDFX.png=async(s)=>{got.push(s);return'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='};
    const c=st.clients[0],its=['s0','d546','d406','d51','s33','s26','d261'].map(id=>({e:id,sets:3,reps:10,hold:'',rest:'60',load:'',note:''}));
    const doc=await buildPDF(specPlan(c,{id:'pi',date:today(),name:'Ilustraciones',note:'',items:its}));
    return{n:got.length,svg:got.every(s=>s.startsWith('<svg')),bytes:doc.output('arraybuffer').byteLength,pag:doc.getNumberOfPages(),esperado:its.reduce((s,i)=>s+(pic(byId(i.e),120).match(/<svg/g)||[]).length,0)}})()`);
  T('el PDF de entrenamiento pide a la conversión exactamente los dibujos de cada ejercicio (1 o 2) y se genera', pdf.n === pdf.esperado && pdf.n >= 7 && pdf.svg && pdf.bytes > 3000 && pdf.pag >= 1);

  T('sin errores de JavaScript durante la prueba', errs.length === 0);
});
