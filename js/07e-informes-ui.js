// Informes · componentes visuales reutilizables (bloque 3). Funciones PURAS: reciben datos ya calculados (resultados del motor 07d) y devuelven HTML/SVG. No leen ni escriben `st` ni `INF`,
// no calculan estadísticas y no usan librerías externas. Las usa el panel de Colectivos (07f) y las podrán usar Comparativas, Individuales y los PDF futuros.
// Todo texto que venga de datos se escapa con esc(). Un número ausente, NaN o infinito se enseña como «—» (nunca «NaN», «Infinity» ni «undefined»; un dato ausente NO es un 0).
// Los desplegables, las pestañas y las filas «tocables» llevan data-a="inf…" (los gestiona infcAccion en 07f). El color de los estados es el de LES_E (Baja rojo, En seguimiento ámbar, Alta verde);
// el resto de gráficas usan el color de acento neutro: ningún color se usa como interpretación clínica automática.

// ---- Números ----
const inuOk = x => typeof x == 'number' && isFinite(x);
// número con coma decimal; d = decimales máximos (se quitan los ceros sobrantes: 12,0 → 12)
const inuN = (x, d) => {
  if (!inuOk(x)) return '—';
  const p = Math.pow(10, d || 0), r = Math.round(x * p) / p;
  return String(r).replace('.', ',');
};
const inuPct = x => inuOk(x) ? inuN(x, 1) + ' %' : '—';
const inuDias = x => inuOk(x) ? inuN(x, 1) : '—';

// ---- Aviso / estado vacío ----
// tipo: 'mut' (nota discreta) · 'mal' (aviso en rojo, p. ej. periodo no válido) · 'info' (aviso con borde)
const inuAviso = (txt, tipo) => `<p class="inuav ${tipo || 'mut'}" role="status">${txt}</p>`;
const inuVacio = (titulo, txt) => `<div class="inuvac"><b>${esc(titulo)}</b>${txt ? `<span class="mut">${txt}</span>` : ''}</div>`;

// ---- Atributos de «tocar para ver el detalle» ----
// b = bloque que pintará el detalle · f = campo por el que se filtra · k = valor
const inuDetAttr = (b, f, k) => `data-a="infdet" data-b="${esc(b)}" data-f="${esc(f)}" data-k="${esc(k)}" role="button" tabindex="0"`;

// ---- Bloque (tarjeta con identificador: la futura exportación a PDF reutilizará cada bloque por su id) ----
const inuBloque = (id, titulo, cuerpo, nota) => `<section class="card inublk" data-bloque="${esc(id)}"><b class="inut">${esc(titulo)}</b>${cuerpo}${nota ? `<p class="mut inunota">${nota}</p>` : ''}</section>`;

// ---- Indicadores ----
// items: [{t, v (texto ya formateado), s (subtexto opcional), det: [bloque, campo, valor] (opcional: la tarjeta se puede tocar)}]
const inuKpis = items => `<div class="inuk">${items.map(i => {
  const c = `<span class="mut">${esc(i.t)}</span><b>${i.v}</b>${i.s ? `<small class="mut">${esc(i.s)}</small>` : ''}`;
  return i.det ? `<div class="inuki tap" ${inuDetAttr(i.det[0], i.det[1], i.det[2])}>${c}</div>` : `<div class="inuki">${c}</div>`;
}).join('')}</div>`;

// ---- Barras horizontales (misma estética que las de Grupos: .bar) ----
// rows: [[etiqueta, n, subtexto?, clave?]] · o.b/o.f: si hay, cada fila con n>0 se puede tocar (detalle) · o.total: si se da, se enseña el porcentaje
function inuBars(rows, o) {
  o = o || {};
  const R = (rows || []).filter(r => inuOk(r[1]));
  if (!R.length) return `<p class="mut inunota">Sin datos.</p>`;
  const mx = Math.max(1, ...R.map(r => r[1]));
  return R.map(([k, n, sub, clave]) => {
    const tap = o.b && n > 0 ? ` ${inuDetAttr(o.b, o.f, clave != null ? clave : k)}` : '';
    const pc = o.total ? ` <small class="mut">${inuN(n / o.total * 100, 0)} %</small>` : '';
    return `<div class="bar inubar${tap ? ' tap' : ''}"${tap}><span>${esc(k)}</span><div><i style="width:${Math.round(n / mx * 100)}%"></i></div><b>${n}${pc}${sub ? ` <small class="mut">${esc(sub)}</small>` : ''}</b></div>`;
  }).join('');
}

// ---- Distribución por estado: barra apilada con los colores de LES_E + leyenda tocable ----
// est: [[id interno ('Activa'|'Seguimiento'|'Alta'), n]] · total = suma
function inuEstados(est, total, b) {
  if (!total) return `<p class="mut inunota">Sin lesiones.</p>`;
  const seg = est.filter(([, n]) => n > 0).map(([id, n]) => { const e = lesDef(id); return `<i style="flex:${n};background:${e.c}" title="${esc(e.n)}: ${n}"></i>`; }).join('');
  const ley = est.map(([id, n]) => {
    const e = lesDef(id), tap = n > 0 ? ` ${inuDetAttr(b, 'estado', id)}` : '';
    return `<div class="inuey${tap ? ' tap' : ''}"${tap}><span class="inupt" style="background:${e.c}"></span><span>${esc(e.n)}</span><b>${n}</b><small class="mut">${inuN(n / total * 100, 0)} %</small></div>`;
  }).join('');
  return `<div class="inuest" role="img" aria-label="Distribución por estado">${seg}</div><div class="inuley">${ley}</div>`;
}

// ---- Columnas verticales (SVG): serie [{mes:'AAAA-MM', n}] en orden cronológico, con los meses vacíos ----
const INU_MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const inuMesTxt = m => { const x = /^(\d{4})-(\d{2})$/.exec(m || ''); return x ? INU_MES[+x[2] - 1] + ' ' + x[1].slice(2) : String(m || ''); };
function inuColumnas(serie, etiqueta) {
  const S = (serie || []).filter(x => x && inuOk(x.n));
  if (!S.length) return '';
  const W = 36, H = 130, T = 18, B = 26, mx = Math.max(1, ...S.map(x => x.n)), w = Math.max(S.length * W + 8, 280), h = H + T + B;
  const col = S.map((x, i) => {
    const bh = Math.round(x.n / mx * H), cx = 4 + i * W + W / 2;
    return `<g><rect x="${cx - 11}" y="${T + H - bh}" width="22" height="${bh}" rx="3" fill="var(--ac)"${x.n ? '' : ' fill-opacity=".25"'}><title>${esc(inuMesTxt(x.mes))}: ${x.n}</title></rect>`
      + `<text x="${cx}" y="${T + H - bh - 4}" text-anchor="middle" font-size="11" fill="currentColor">${x.n}</text>`
      + `<text x="${cx}" y="${T + H + 15}" text-anchor="middle" font-size="10" fill="currentColor" fill-opacity=".7">${esc(inuMesTxt(x.mes))}</text></g>`;
  }).join('');
  return `<div class="inuscroll"><svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(etiqueta || 'Gráfica de columnas')}"><line x1="2" x2="${w - 2}" y1="${T + H}" y2="${T + H}" stroke="currentColor" stroke-opacity=".3"/>${col}</svg></div>`;
}

// ---- Tabla ordenable ----
// cols: [{k, t, num (alinear a la derecha), f (función de formato de la fila, por defecto el valor sin más), v (función que da el valor ordenable; por defecto fila[k])}]
// filas: array de objetos · sort {k, dir (1 asc | -1 desc)} · id = identificador de la tabla (data-t de las cabeceras) · accion = data-a de las cabeceras (por defecto 'infsort', la de Colectivos). No modifica las filas. Los valores ausentes van siempre al final.
function inuTabla(id, cols, filas, sort, accion) {
  const c0 = cols.find(c => c.k == (sort && sort.k)) || null, dir = sort && sort.dir == -1 ? -1 : 1;
  const val = (c, r) => c.v ? c.v(r) : r[c.k];
  let F = (filas || []).slice();
  if (c0) F.sort((a, b) => {
    const x = val(c0, a), y = val(c0, b), nx = x == null || (typeof x == 'number' && !isFinite(x)), ny = y == null || (typeof y == 'number' && !isFinite(y));
    if (nx || ny) return nx && ny ? 0 : nx ? 1 : -1;
    return (typeof x == 'number' && typeof y == 'number' ? x - y : String(x).localeCompare(String(y), 'es', { sensitivity: 'base' })) * dir;
  });
  const th = cols.map(c => {
    const on = c0 && c0.k == c.k, fl = on ? (dir == 1 ? ' ▲' : ' ▼') : '';
    return `<th class="${c.num ? 'n' : ''}" aria-sort="${on ? (dir == 1 ? 'ascending' : 'descending') : 'none'}"><button class="inuth" data-a="${esc(accion || 'infsort')}" data-t="${esc(id)}" data-k="${esc(c.k)}">${esc(c.t)}${fl}</button></th>`;
  }).join('');
  const tr = F.map(r => `<tr>${cols.map(c => `<td class="${c.num ? 'n' : ''}">${c.f ? c.f(r) : esc(r[c.k] == null ? '—' : r[c.k])}</td>`).join('')}</tr>`).join('');
  return `<div class="inuscroll"><table class="t inutab" data-tabla="${esc(id)}"><thead><tr>${th}</tr></thead><tbody>${tr}</tbody></table></div>`;
}

// ---- Bloque plegable ----  abierto: estado actual · cuerpo: texto HTML o función (solo se construye si está abierto)
const inuFold = (id, titulo, abierto, cuerpo) =>
  `<div class="inufold${abierto ? ' open' : ''}"><button class="inufh" data-a="inffold" data-id="${esc(id)}" aria-expanded="${!!abierto}"><span>${esc(titulo)}</span>${ic('chev', 16)}</button>${abierto ? `<div class="inufb">${typeof cuerpo == 'function' ? cuerpo() : cuerpo}</div>` : ''}</div>`;

// ---- Mapa corporal de calor (reutiliza heatSvg de Grupos): mapa = {idZona: nº de lesiones}. La intensidad es el nº de lesiones; no es dolor ni gravedad ----
const inuMapa = mapa => `<div class="bodies hm inumapa">${['f', 'b'].map(v => `<div>${heatSvg(mapa || {}, v)}<div class="mut inumc">${v == 'f' ? 'Frente' : 'Espalda'}</div></div>`).join('')}</div>`;

// ---- Pestañas internas (segmentadas): tabs [[id, texto]] ----
// accion (por defecto 'inftab', la de Colectivos) y xa (atributos extra ya escapados, p. ej. ' data-w="cmp"') son opcionales
const inuTabs = (tabs, act, accion, xa) => `<div class="segc inutabs" role="tablist">${tabs.map(([k, t]) => `<button role="tab" class="${act == k ? 'on' : ''}" data-a="${accion || 'inftab'}"${xa || ''} data-v="${esc(k)}" aria-selected="${act == k}">${esc(t)}</button>`).join('')}</div>`;
// ---- Selector compacto (segmentado) de una opción: acción y opciones [[valor, texto]] ----
const inuSeg = (accion, opciones, act, etiqueta, xa) => `<div class="segc inuseg" role="group" aria-label="${esc(etiqueta || '')}">${opciones.map(([k, t]) => `<button class="${act == k ? 'on' : ''}" data-a="${accion}"${xa || ''} data-v="${esc(k)}" aria-pressed="${act == k}">${esc(t)}</button>`).join('')}</div>`;

// ---- Barras horizontales CON VALOR (bloque 5, Comparativas) ----
// filas: [{k (etiqueta), v (número | null = sin resultado), txt (valor ya formateado), sub (texto pequeño opcional)}] en el orden recibido.
// Un dato ausente (null) se enseña como «Sin resultados» y NO dibuja barra (nunca un 0). Los valores negativos se dibujan a la izquierda de la línea cero. Ningún color significa «mejor» ni «peor».
function inuBarrasH(filas) {
  const R = (filas || []).filter(f => f && f.k != null), V = R.filter(f => inuOk(f.v)).map(f => f.v);
  if (!R.length) return `<p class="mut inunota">Sin datos.</p>`;
  const lo = Math.min(0, ...V), hi = Math.max(0, ...V), span = hi - lo || 1;
  return `<div class="inuhb" role="list">${R.map(f => {
    if (!inuOk(f.v)) return `<div class="inuhr sin" role="listitem"><span class="inuhn">${esc(f.k)}</span><span class="mut inuhv">Sin resultados</span></div>`;
    const a = (Math.min(0, f.v) - lo) / span * 100, w = Math.abs(f.v) / span * 100;
    return `<div class="inuhr" role="listitem"><span class="inuhn">${esc(f.k)}</span><span class="inuhv"><b>${esc(f.txt)}</b>${f.sub ? ` <small class="mut">${esc(f.sub)}</small>` : ''}</span><div class="inuhbar" aria-hidden="true"><i style="left:${a.toFixed(2)}%;width:${Math.max(w, f.v === 0 ? 0 : 0.8).toFixed(2)}%"></i></div></div>`;
  }).join('')}</div>`;
}

// ---- Fecha corta a partir de un número de día (días desde 1970): «2 nov 26» ----
const inuDiaTxt = x => { if (!inuOk(x)) return '—'; const t = new Date(Math.round(x) * 864e5); return t.getUTCDate() + ' ' + INU_MES[t.getUTCMonth()] + ' ' + String(t.getUTCFullYear()).slice(2); };

// ---- Líneas temporales (SVG), una serie por paciente (bloque 5, Comparativas) ----
// series: [{id, nombre, puntos:[{x (nº de día REAL: escala proporcional), v, tip (texto del punto)}]}] · o: {x:{min,max}, y:{min,max}, fmt (número → texto), etiqueta}
// No une series distintas ni inventa puntos: cada serie une solo sus propios registros, en orden de fecha; con un solo registro se dibuja solo el punto. Color por serie (paleta de Progreso); el color no significa nada clínico.
function inuLineas(series, o) {
  const S = (series || []).filter(s => s && (s.puntos || []).some(p => inuOk(p.x) && inuOk(p.v)));
  if (!S.length || !o || !o.x || !o.y) return '';
  const W = 360, H = 230, ml = 46, mr = 12, mt = 12, mb = 34, pw = W - ml - mr, ph = H - mt - mb, fmt = o.fmt || (v => inuN(v, 2));
  let lo = o.y.min, hi = o.y.max;
  if (hi - lo < 1e-9) { const p = Math.abs(hi) * 0.1 || 1; lo -= p; hi += p; } else { const p = (hi - lo) * 0.08; lo -= p; hi += p; }
  const xs = o.x.min, xe = o.x.max, X = x => ml + (xe > xs ? (x - xs) / (xe - xs) : 0.5) * pw, Y = v => mt + ph - (v - lo) / (hi - lo) * ph;
  const col = i => (typeof PR_COL != 'undefined' ? PR_COL : ['#0f766e', '#f59e0b', '#8b5cf6', '#ef4444', '#10b981', '#ec4899', '#0ea5e9', '#a16207'])[i % 8];
  const yt = [0, 1, 2, 3].map(i => lo + (hi - lo) * i / 3).map(v => `<line x1="${ml}" x2="${W - mr}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="currentColor" stroke-opacity=".12"/><text x="${ml - 5}" y="${(Y(v) + 3.5).toFixed(1)}" text-anchor="end" font-size="10" fill="currentColor" fill-opacity=".7">${esc(fmt(v))}</text>`).join('');
  const nx = xe > xs ? 3 : 0, xt = Array.from({ length: nx + 1 }, (_, i) => xs + (xe - xs) * (nx ? i / nx : 0)).map((x, i) => `<text x="${X(x).toFixed(1)}" y="${H - 12}" text-anchor="${nx && i == 0 ? 'start' : nx && i == nx ? 'end' : 'middle'}" font-size="10" fill="currentColor" fill-opacity=".7">${esc(inuDiaTxt(x))}</text>`).join('');
  const g = S.map((s, i) => {
    const P = s.puntos.filter(p => inuOk(p.x) && inuOk(p.v)).sort((a, b) => a.x - b.x), c = col(i);
    const ln = P.length > 1 ? `<polyline points="${P.map(p => X(p.x).toFixed(1) + ',' + Y(p.v).toFixed(1)).join(' ')}" fill="none" stroke="${c}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>` : '';
    return `<g data-serie="${esc(s.id)}">${ln}${P.map(p => `<circle cx="${X(p.x).toFixed(1)}" cy="${Y(p.v).toFixed(1)}" r="4" fill="${c}" stroke="var(--card)" stroke-width="1.2"><title>${esc(p.tip || s.nombre + ' · ' + inuDiaTxt(p.x) + ' · ' + fmt(p.v))}</title></circle>`).join('')}</g>`;
  }).join('');
  const ley = S.map((s, i) => `<span class="inulg"><i style="background:${col(i)}"></i>${esc(s.nombre)}</span>`).join('');
  return `<div class="inulin"><svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${esc(o.etiqueta || 'Evolución en el tiempo')}"><line x1="${ml}" x2="${ml}" y1="${mt}" y2="${mt + ph}" stroke="currentColor" stroke-opacity=".3"/><line x1="${ml}" x2="${W - mr}" y1="${mt + ph}" y2="${mt + ph}" stroke="currentColor" stroke-opacity=".3"/>${yt}${xt}${g}</svg><div class="inuleg2">${ley}</div></div>`;
}
