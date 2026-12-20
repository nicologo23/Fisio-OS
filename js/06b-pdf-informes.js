// Informes · PDF · CAPA DE PRESENTACIÓN COMÚN (independiente de los cálculos). Solo DIBUJA un «modelo de documento» con jsPDF; no calcula estadísticas ni lee datos.
// Los generadores de cada informe (06c) convierten los resultados de los motores en un modelo `{tipo, titulo, sub, periodo, emision, corto, bloques[]}` y `pdfiRender(modelo)` lo dibuja.
// Bloques: sec · tit · lesion · kpis · kv · barras · comp · tabla · lineas · check · texto · anot · nota · metodo · esp.   Un apartado nuevo = un generador que devuelve bloques existentes; no se duplica presentación.
// Diseño: A4 vertical, Inter (local, 06b+datos/pdf-recursos.js), azul marino / azul medio / azul hielo / gris pizarra, texto real y gráficas vectoriales (nada rasterizado salvo el icono).
// Los PDF de rutinas, planes semanales y Gestionar grupos (06-pdf.js) NO usan nada de este archivo.

// ---- Configuración visual y de marca (un solo sitio) ----
const PDFI = {
  marca: 'Fisio OS',     // etiqueta de la cabecera: en el futuro puede sustituirse por el nombre del profesional y su número de colegiado (no hay configuración de identidad por ahora)
  pie: 'Fisio OS',       // identificación discreta del pie de página
  W: 210, H: 297, M: 16, TOPB: 26, LIM: 277, PIE: 283,   // ancho, alto, margen, inicio del contenido en páginas siguientes, límite inferior del contenido, línea del pie (mm)
  col: {
    navy: [16, 45, 76], medio: [40, 106, 157], hielo: [241, 246, 250], pizarra: [82, 98, 116], linea: [222, 230, 237], blanco: [255, 255, 255],
    baja: [178, 74, 76], seg: [167, 111, 32], alta: [35, 120, 80]       // semánticos: SOLO para estados clínicos (nunca para valorar rendimiento)
  },
  bajaFondo: [247, 228, 228], segFondo: [250, 238, 218], altaFondo: [224, 241, 232],
  // series de las gráficas de líneas: azules, violeta y turquesa (sin rojo, ámbar ni verde, reservados a los estados clínicos); las últimas se distinguen además por el trazo discontinuo
  serie: [[40, 106, 157], [16, 45, 76], [62, 154, 168], [112, 96, 168], [100, 118, 136], [122, 155, 181], [77, 98, 170], [30, 130, 140]]
};
const PDFI_CAR = new Set([0x131, 0x152, 0x153, 0x2013, 0x2014, 0x2018, 0x2019, 0x201A, 0x201C, 0x201D, 0x201E, 0x2020, 0x2021, 0x2022, 0x2026, 0x2030, 0x2039, 0x203A, 0x20AC, 0x2212]);
// Texto seguro para la fuente: conserva tildes, ñ, ·, –, —, −, °, ² y unidades; lo que la fuente no tiene se sustituye por algo legible (nunca se pierde en silencio un carácter normal)
function pdfiLimpia(x) {
  return Array.from(String(x == null ? '' : x).replace(/\r/g, '').replace(/→/g, '›').replace(/≥/g, '>=').replace(/≤/g, '<=').replace(/≈/g, '~').replace(/✓/g, '').replace(/\u00AD/g, ''))
    .map(ch => {
      const c = ch.codePointAt(0);
      if (c == 10 || (c >= 32 && c <= 126) || (c >= 160 && c <= 255) || PDFI_CAR.has(c)) return ch;
      if (c == 9) return ' ';
      const b = ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      return b != ch && /^[\x20-\x7E]+$/.test(b) ? b : '?';
    }).join('');
}
const pdfiMm = pt => pt * 0.3528;
// Escala «bonita» para un eje: → {min, max, ticks[]} con ≈ n divisiones (nunca min == max)
function pdfiEscala(lo, hi, n) {
  if (!(hi > lo)) { const m = Math.abs(lo) || 1; lo -= m * 0.1; hi += m * 0.1; if (lo == hi) hi = lo + 1; }
  const paso0 = (hi - lo) / Math.max(1, n || 4), mag = Math.pow(10, Math.floor(Math.log10(paso0))), r = paso0 / mag;
  const paso = (r <= 1 ? 1 : r <= 2 ? 2 : r <= 2.5 ? 2.5 : r <= 5 ? 5 : 10) * mag, a = Math.floor(lo / paso + 1e-9) * paso, b = Math.ceil(hi / paso - 1e-9) * paso, t = [];
  for (let v = a; v <= b + paso * 1e-6; v += paso) t.push(Math.round(v / paso * 1e6) / 1e6 * paso);
  return { min: a, max: b, ticks: t, paso };
}

// ---- Fuentes: Inter local (400 normal, 600 semi, 700 negrita) ----
function pdfiFuentes(doc) {
  if (typeof PDFR == 'undefined' || !PDFR.inter) throw new Error('nofuente');
  [['r', 'Inter-Regular.ttf', 'Inter', 'normal'], ['s', 'Inter-SemiBold.ttf', 'InterSemi', 'normal'], ['b', 'Inter-Bold.ttf', 'Inter', 'bold']].forEach(([k, f, fam, est]) => { doc.addFileToVFS(f, PDFR.inter[k]); doc.addFont(f, fam, est, undefined, 'Identity-H'); });
}
const PDFI_F = { r: ['Inter', 'normal'], s: ['InterSemi', 'normal'], b: ['Inter', 'bold'] };

// Deja un documento de medida como recién creado, conservando solo las fuentes ya cargadas: quita las páginas extra Y las instrucciones de dibujo de la primera
// (deletePage no las borra; sin esto se acumularían en cada medición, con texto de informes anteriores). Su estado inicial se guarda al crearlo (pdfiDocMed).
const PDFI_INI = new WeakMap();
function pdfiVacia(doc) {
  while (doc.getNumberOfPages() > 1) doc.deletePage(doc.getNumberOfPages());
  doc.setPage(1);
  const pg = doc.internal.pages[1], ini = PDFI_INI.get(doc);
  if (ini) { pg.length = 0; ini.forEach(x => pg.push(x)); }
}

// ---- Constructor ----
// m = modelo de documento. Devuelve P con el documento jsPDF, el registro del texto dibujado (P.log, para las pruebas) y los métodos de dibujo.
// k = densidad (1 = normal; menos = más compacto: menos espacio entre bloques, gráficas y tarjetas más bajas, interlineado más ajustado; la letra de cuerpo y tablas NO se reduce).
// o.doc = documento de medida reutilizable (ya con fuentes; se vacía por completo antes y después de cada uso, ver pdfiVacia) para no recrear fuentes en cada medición.
function pdfiNuevo(m, k, o) {
  const J = window.jspdf && window.jspdf.jsPDF;
  if (!J) throw new Error('nolib');
  k = k && k > 0.5 && k <= 1 ? k : 1;
  let doc = o && o.doc;
  if (doc) pdfiVacia(doc); else doc = new J({ unit: 'mm', format: 'a4', compress: true });
  const C = PDFI.col, M = PDFI.M, CW = PDFI.W - 2 * M, R = PDFI.W - M;
  if (!(o && o.doc)) pdfiFuentes(doc);
  doc.setProperties({ title: pdfiLimpia(m.titulo || 'Informe'), creator: PDFI.marca, subject: pdfiLimpia(m.tipo || '') });
  const P = { doc, k, log: [], pag: 1, y: 0, CW, M, R, fallos: [], tablas: [], graficas: [] }, DY = mm => mm * k;   // S(mm): espacio vertical que se comprime con la densidad
  const fija = (sz, w, col) => { const f = PDFI_F[w || 'r']; doc.setFont(f[0], f[1]); doc.setFontSize(sz); doc.setTextColor(...(col || C.navy)); };
  const ancho = (t, sz, w) => { fija(sz, w); return doc.getTextWidth(t); };
  const lh = sz => pdfiMm(sz) * (1.42 - (1 - k) * 0.5);
  P.ancho = ancho; P.lh = lh;
  // Texto en una línea (ya recortada por el que llama). Se anota para las pruebas y se vigila que no se salga de la página.
  const txt = (t, x, y, sz, w, col, al) => {
    t = pdfiLimpia(t);
    if (!t) return;
    fija(sz, w, col);
    const a = doc.getTextWidth(t), x0 = al == 'r' ? x - a : al == 'c' ? x - a / 2 : x;
    if (x0 < PDFI.M - 0.6 || x0 + a > PDFI.W - PDFI.M + 0.6) P.fallos.push('fuera de margen: ' + t.slice(0, 40));
    doc.text(t, x, y, al ? { align: al == 'r' ? 'right' : 'center' } : undefined);
    P.log.push({ p: P.pag, t, x: x0, y, a, sz });
  };
  P.txt = txt;
  // Ajuste de línea con troceo de palabras más largas que la columna (no se corta ni se desborda nada)
  const envuelve = (t, an, sz, w) => {
    const out = [];
    pdfiLimpia(t).split('\n').forEach(par => {
      let lin = '';
      const trozos = [];
      par.split(' ').forEach(p => {
        if (ancho(p, sz, w) <= an) { trozos.push(p); return; }
        let r = '';
        Array.from(p).forEach(ch => { if (ancho(r + ch, sz, w) > an && r) { trozos.push(r); r = ch; } else r += ch; });
        if (r) trozos.push(r);
      });
      trozos.forEach(p => { const c = lin ? lin + ' ' + p : p; if (ancho(c, sz, w) <= an || !lin) lin = c; else { out.push(lin); lin = p; } });
      out.push(lin);
    });
    return out;
  };
  P.envuelve = envuelve;
  const linea = (x1, y1, x2, y2, col, g) => { doc.setDrawColor(...(col || C.linea)); doc.setLineWidth(g || 0.25); doc.line(x1, y1, x2, y2); };
  const caja = (x, y, w, h, col, r) => { doc.setFillColor(...col); doc.roundedRect(x, y, w, h, r == null ? 2.2 : r, r == null ? 2.2 : r, 'F'); };

  // ---- Páginas ----
  const icono = (x, y, s) => { try { doc.addImage(PDFR.icono, 'PNG', x, y, s, s); } catch (e) { P.fallos.push('icono'); } };
  const cabeceraSec = () => {
    icono(M, 10, 8);
    txt(PDFI.marca, M + 10.5, 15.6, 10.5, 'b', C.navy);
    const der = pdfiLimpia(m.tipo || '').toUpperCase() + (m.corto ? '  ·  ' + m.corto : '');
    let t = der; const mx = CW - 52;
    while (t.length > 4 && ancho(t, 8.2, 's') > mx) t = t.slice(0, -2);
    txt(t == der ? t : t.trim() + '…', R, 15.2, 8.2, 's', C.medio, 'r');
    linea(M, 21, R, 21, C.medio, 0.35);
    P.y = PDFI.TOPB;
  };
  const cabeceraPrincipal = () => {
    icono(M, 12, 14);
    txt(PDFI.marca, M + 18, 22.5, 18, 'b', C.navy);
    txt(pdfiLimpia(m.tipo || '').toUpperCase(), R, 20.5, 9, 's', C.medio, 'r');
    linea(M, 32, R, 32, C.medio, 0.5);
    let sz = 24, L = envuelve(m.titulo || '', CW, sz, 'b');
    while (L.length > 2 && sz > 16) { sz -= 2; L = envuelve(m.titulo || '', CW, sz, 'b'); }
    let y = 36 + pdfiMm(sz) * 1.05;
    L.forEach(l => { txt(l, M, y, sz, 'b', C.navy); y += lh(sz) * 0.98; });
    y += 1.2;
    (m.sub || []).forEach(s => envuelve(s, CW, 11, 'r').forEach(l => { txt(l, M, y, 11, 'r', C.navy); y += lh(11) * 1.02; }));
    y += 0.8;
    const meta = (m.meta || [m.periodo, m.emision]).filter(Boolean);
    if (meta.length) {
      let x = M;
      meta.forEach((s, i) => {
        if (i) { linea(x + 1.6, y - 3.4, x + 1.6, y + 0.4, C.pizarra, 0.25); x += 4; }
        const ls = envuelve(s, CW - (x - M), 9, 'r');
        txt(ls[0], x, y, 9, 'r', C.pizarra); x += ancho(ls[0], 9, 'r') + 1.2;
      });
      y += lh(9);
    }
    P.y = y + 5;
  };
  const pie = () => {
    const N = doc.getNumberOfPages();
    for (let i = 1; i <= N; i++) {
      doc.setPage(i); P.pag = i;
      linea(M, PDFI.PIE, R, PDFI.PIE, C.linea, 0.25);
      txt(PDFI.pie + (m.corto ? '  /  ' + m.corto : ''), M, PDFI.PIE + 5, 8.2, 'r', C.pizarra);
      txt('Página ' + i + ' de ' + N, R, PDFI.PIE + 5, 8.2, 's', C.navy, 'r');
    }
  };
  // Reparto del espacio sobrante (solo en el documento final): o.rec registra, en una pasada en seco, lo que sobra al final de cada página y los elementos elásticos;
  // o.plan = {página: factor} reparte ese sobrante entre la altura de las gráficas, las tarjetas y la separación entre apartados (la letra nunca cambia).
  const rec = o && o.rec, plan = o && o.plan;
  const rp = () => { const q = P.pag; return rec ? (rec[q] = rec[q] || { fin: 0, charts: [], kp: 0, gaps: [] }) : null; };
  const fp = () => (plan && plan[P.pag]) || 0;
  const salto = () => { if (rec) rp().fin = PDFI.LIM - P.y; doc.addPage(); P.pag = doc.getNumberOfPages(); cabeceraSec(); };
  const ECH = hg => Math.min(0.4 * hg, 24), EKP = 4;   // máximo que puede crecer una gráfica (mm) y una fila de tarjetas
  P.holgura = (w) => { if (rec) rp().gaps.push(w); P.y += w * fp(); };
  // Garantiza h mm libres; si no caben, nueva página. (Un bloque que por sí solo supera la página no se puede garantizar: se dibuja desde arriba.)
  // Los títulos (sec / tit) se dibujan «tarde»: quedan pendientes hasta que el siguiente bloque pide sitio, y se mueven con él a la página siguiente (nunca un título aislado al final).
  P.pend = [];
  const hPend = () => P.pend.reduce((s, q) => s + q.h, 0);
  const dibujaPend = () => { const L = P.pend; P.pend = []; L.forEach(q => q.f()); };
  P.asegura = h => { if (P.y + hPend() + h > PDFI.LIM && P.y > PDFI.TOPB + 0.5) salto(); dibujaPend(); };
  P.esp = mm => { P.y += mm; };
  const libre = () => PDFI.LIM - P.y;
  P.libre = libre;

  // ---- Bloques ----
  // Título de sección: nunca aislado al final de una página (exige sitio para él y para el principio de lo siguiente: sig mm)
  P.sec = t => {
    const ls = envuelve(t, CW, 13, 's');
    P.pend.push({ h: ls.length * lh(13) + DY(10.1), f: () => {
      P.y += DY(3.5);
      ls.forEach(l => { P.y += lh(13) * 0.86; txt(l, M, P.y, 13, 's', C.navy); P.y += lh(13) * 0.14; });
      P.y += 1.6; linea(M, P.y, R, P.y, C.linea, 0.3); P.y += DY(5);
    } });
  };
  P.tit = t => {
    const ls = envuelve(t, CW, 10, 'b');
    P.pend.push({ h: ls.length * lh(10) + 2, f: () => {
      ls.forEach(l => { P.y += lh(10) * 0.85; txt(l, M, P.y, 10, 'b', C.navy); P.y += lh(10) * 0.15; });
      P.y += DY(2);
    } });
  };
  P.texto = (t, o) => {
    o = o || {}; const sz = o.sz || 10, w = o.w || 'r', col = o.col || C.navy, an = o.an || CW, x = o.x == null ? M : o.x, ls = envuelve(t, an, sz, w);
    ls.forEach((l, i) => { if (i == 0) P.asegura(Math.min(ls.length, 2) * lh(sz)); else if (P.y + lh(sz) > PDFI.LIM) salto(); P.y += lh(sz) * 0.82; txt(l, x, P.y, sz, w, col); P.y += lh(sz) * 0.18; });
    P.y += o.despues == null ? DY(1.5) : o.despues;
  };
  P.pildora = (t, x, y, estado) => {
    const col = estado == 'baja' ? C.baja : estado == 'seg' ? C.seg : estado == 'alta' ? C.alta : C.medio, bg = estado == 'baja' ? PDFI.bajaFondo : estado == 'seg' ? PDFI.segFondo : estado == 'alta' ? PDFI.altaFondo : C.hielo;
    const a = ancho(pdfiLimpia(t), 8, 's') + 7;
    caja(R - a + (x || 0), y, a, 6.4, bg, 3.2); txt(t, R - a / 2 + (x || 0), y + 4.3, 8, 's', col, 'c');
  };
  // Lesión (o cualquier encabezado con estado a la derecha)
  P.lesion = (b) => {
    const pa = b.pill ? ancho(pdfiLimpia(b.pill.t), 8, 's') + 7 : 0, ls = envuelve(b.titulo || '', CW - pa - 4, 13, 's'), sub = b.sub ? envuelve(b.sub, CW, 10, 'r') : [];
    P.asegura(ls.length * lh(13) + sub.length * lh(10) + DY(38)); P.y += DY(4);
    const y0 = P.y;
    ls.forEach(l => { P.y += lh(13) * 0.86; txt(l, M, P.y, 13, 's', C.navy); P.y += lh(13) * 0.14; });
    if (b.pill) P.pildora(b.pill.t, 0, y0 - 0.2, b.pill.estado);
    P.y += 1;
    sub.forEach(l => { P.y += lh(10) * 0.85; txt(l, M, P.y, 10, 'r', C.navy); P.y += lh(10) * 0.15; });
    P.y += DY(3.5);
  };
  // Tarjetas estadísticas (hasta 4 por fila)
  P.kpis = (items, o) => {
    items = (items || []).filter(Boolean); if (!items.length) return;
    const por = Math.min((o && o.por) || (items.length == 3 ? 3 : 4), 4), gap = DY(3.2), filas = [];
    for (let i = 0; i < items.length; i += por) {
      const fila = items.slice(i, i + por), w = (CW - gap * (por - 1)) / por, pad = 4.6, inn = w - 2 * pad;
      const prep = fila.map(k => {
        let sz = Math.round(19 * (0.5 + 0.5 * P.k)), v = pdfiLimpia(k.v == null ? '—' : k.v);
        while (sz > 12 && ancho(v, sz, 'b') > inn) sz -= 1;
        const tl = envuelve(k.t || '', inn, 8.2, 'r').slice(0, 2), sl = k.s ? envuelve(k.s, inn, 8.2, 'r').slice(0, 2) : [];
        return { k, sz, v, tl, sl };
      });
      const hv = Math.max(...prep.map(p => pdfiMm(p.sz) * 1.0)), ht = Math.max(...prep.map(p => p.tl.length)) * lh(8.2), hs = Math.max(0, ...prep.map(p => p.sl.length)) * lh(8.2);
      filas.push({ prep, w, pad, ek: EKP * fp(), h: DY(4.6) + ht + DY(1.6) + hv + (hs ? 2 + hs : 0) + DY(4.4) + EKP * fp() });
      if (rec) rp().kp++;
    }
    // las tarjetas de un mismo bloque no se parten entre páginas (si caben todas juntas)
    const total = filas.reduce((s, f) => s + f.h + gap, 0) + 1.5;
    P.asegura(total < PDFI.LIM - PDFI.TOPB - 6 ? total : filas[0].h + 2);
    filas.forEach(f => {
      if (P.y + f.h > PDFI.LIM) salto();
      f.prep.forEach((p, j) => {
        const x = M + j * (f.w + gap); caja(x, P.y, f.w, f.h, C.hielo, 3);
        let y = P.y + DY(4.6) + f.ek / 2; p.tl.forEach(l => { y += lh(8.2) * 0.85; txt(l, x + f.pad, y, 8.2, 'r', C.pizarra); y += lh(8.2) * 0.15; });
        y += DY(1.6) + pdfiMm(p.sz) * 1.0; txt(p.v, x + f.pad, y, p.sz, 'b', C.navy);
        if (p.sl.length) { y += 2; p.sl.forEach(l => { y += lh(8.2) * 0.85; txt(l, x + f.pad, y, 8.2, 'r', C.pizarra); y += lh(8.2) * 0.15; }); }
      });
      P.y += f.h + gap;
    });
    P.y += DY(1.5);
  };
  // Barras horizontales: filas {k, v (null = sin resultado), txt, col?}. Valor y unidad siempre escritos; ausente = «Sin resultados», nunca una barra de 0.
  P.barras = (filas, o) => {
    filas = filas || []; if (!filas.length) return;
    o = o || {}; const lw = o.lw || 48, vw = o.vw || 30, bx = M + lw + 3, bw = CW - lw - vw - 6, mx = o.max || Math.max(0, ...filas.map(f => (f.v == null ? 0 : f.v))) || 1;
    const prep = filas.map(f => { const ls = envuelve(f.k, lw, 9, 'r'); return { f, ls, h: Math.max(8, ls.length * lh(9) + 3.6) }; });
    const alto = prep.reduce((s, p) => s + p.h, 0);
    P.asegura(alto < PDFI.LIM - PDFI.TOPB - 6 ? alto + 2 : prep[0].h + 2);
    prep.forEach(p => {
      if (P.y + p.h > PDFI.LIM) salto();
      const y0 = P.y, yc = y0 + p.h / 2;
      let y = yc - (p.ls.length * lh(9)) / 2;
      p.ls.forEach(l => { y += lh(9) * 0.82; txt(l, M, y, 9, 'r', C.navy); y += lh(9) * 0.18; });
      if (p.f.v == null) txt(p.f.txt || 'Sin resultados', bx, yc + 1.2, 9, 'r', C.pizarra);
      else {
        caja(bx, yc - 1.6, bw, 3.2, C.hielo, 1.6);
        const w = Math.max(p.f.v > 0 ? 1.4 : 0, Math.min(bw, p.f.v / mx * bw));
        if (w > 0) { caja(bx, yc - 1.6, Math.max(w, 3.2), 3.2, p.f.col || C.medio, 1.6); }
        txt(p.f.txt, R, yc + 1.2, 9, 'b', C.navy, 'r');
      }
      P.y += p.h;
    });
    P.y += 2.5;
  };
  // Barra de composición (estados): partes {n, v, col}; leyenda con valores
  P.comp = (partes) => {
    partes = (partes || []).filter(p => p.v > 0); const tot = partes.reduce((s, p) => s + p.v, 0);
    if (!tot) return;
    const leg = partes.map(p => ({ p, t: p.n + '  ' + p.v })), cols = Math.min(3, leg.length), cw = CW / cols, filas = Math.ceil(leg.length / cols);
    P.asegura(8 + filas * 6.4);
    let x = M; const y = P.y;
    partes.forEach((p, i) => {
      const w = p.v / tot * CW;
      doc.setFillColor(...p.col);
      if (partes.length == 1) doc.roundedRect(x, y, w, 6.4, 1.2, 1.2, 'F'); else doc.rect(x, y, w, 6.4, 'F');
      x += w;
    });
    P.y += 6.4 + 3.2;
    leg.forEach((l, i) => {
      const cx = M + (i % cols) * cw, cy = P.y + Math.floor(i / cols) * 6.4;
      doc.setFillColor(...l.p.col); doc.roundedRect(cx, cy - 2.2, 2.6, 2.6, 0.6, 0.6, 'F');
      txt(l.t, cx + 4.4, cy, 9, 'b', C.navy);
    });
    P.y += filas * 6.4 + 1;
  };
  // Tabla con cabecera que se repite al cambiar de página. cols: [{t, w (peso), a:'l'|'r', b (negrita)}] · filas: [[texto…]] · una fila puede ser {tit:'…'} (subtítulo) · pie: texto pequeño
  P.tabla = (cols, filas, o) => {
    o = o || {}; filas = filas || []; if (!filas.length) return;
    const pesos = cols.reduce((s, c) => s + (c.w || 1), 0), ws = cols.map(c => (c.w || 1) / pesos * CW), pad = 2.4, sz = o.sz || 9.2;
    const cab = () => {
      const hs = cols.map((c, i) => envuelve(c.t, ws[i] - 2 * pad, 8.6, 's').length), h = Math.max(...hs) * lh(8.6) + DY(3.6);
      caja(M, P.y, CW, h, C.hielo, 1.8);
      cols.forEach((c, i) => {
        const x = M + ws.slice(0, i).reduce((s, v) => s + v, 0); let y = P.y + DY(1.8);
        envuelve(c.t, ws[i] - 2 * pad, 8.6, 's').forEach(l => { y += lh(8.6) * 0.85; txt(l, c.a == 'r' ? x + ws[i] - pad : x + pad, y, 8.6, 's', C.navy, c.a == 'r' ? 'r' : null); y += lh(8.6) * 0.15; });
      });
      P.y += h; return h;
    };
    const prep = filas.map(f => {
      if (f && !Array.isArray(f)) return { tit: f.tit, h: lh(9) + DY(4.4) };
      const cel = f.map((v, i) => envuelve(v == null || v === '' ? '—' : String(v), ws[i] - 2 * pad, sz, cols[i].b ? 'b' : 'r'));
      return { f, cel, h: Math.max(...cel.map(c => c.length)) * lh(sz) + DY(4.2) };
    });
    P.asegura(9 + prep[0].h + 2);
    cab();
    let n = 0;
    prep.forEach((p, ip) => {
      const sig = p.tit ? (prep.slice(ip + 1).find(q => !q.tit) || { h: 0 }).h : 0;   // un subtítulo exige sitio para él y para la fila siguiente
      if (P.y + p.h + sig > PDFI.LIM) { salto(); cab(); }
      if (p.tit) { P.y += DY(2.2) + lh(9) * 0.8; txt(p.tit, M + pad, P.y, 9, 'b', C.medio); P.y += lh(9) * 0.2 + 1.6; linea(M, P.y, R, P.y, C.linea, 0.25); return; }
      cols.forEach((c, i) => {
        const x = M + ws.slice(0, i).reduce((s, v) => s + v, 0); let y = P.y + DY(2.1);
        const ausente = p.f[i] == null || p.f[i] === '';
        p.cel[i].forEach(l => { y += lh(sz) * 0.82; txt(l, c.a == 'r' ? x + ws[i] - pad : x + pad, y, sz, c.b && !ausente ? 'b' : 'r', ausente || /^(Sin resultados|Sin datos|—)$/.test(l) ? C.pizarra : C.navy, c.a == 'r' ? 'r' : null); y += lh(sz) * 0.18; });
      });
      P.y += p.h; linea(M, P.y, R, P.y, C.linea, 0.22); n++;
    });
    P.tablas.push({ pag: P.pag, filas: n });
    P.y += DY(2.5);
  };
  // Pares «etiqueta → valor» en columnas (datos de una lesión, criterios…)
  P.kv = (pares, o) => {
    pares = (pares || []).filter(p => p && p[1] != null && p[1] !== ''); if (!pares.length) return;
    const nc = (o && o.cols) || 2, gap = 6, w = (CW - gap * (nc - 1)) / nc;
    for (let i = 0; i < pares.length; i += nc) {
      const fila = pares.slice(i, i + nc).map(([k, v]) => ({ k, ls: envuelve(String(v), w, 9.2, 'r') })), h = lh(8.2) + Math.max(...fila.map(f => f.ls.length)) * lh(9.2) + DY(3.2);
      P.asegura(h);
      fila.forEach((f, j) => {
        const x = M + j * (w + gap); let y = P.y + lh(8.2) * 0.85; txt(f.k, x, y, 8.2, 'r', C.pizarra); y += lh(8.2) * 0.15;
        f.ls.forEach(l => { y += lh(9.2) * 0.85; txt(l, x, y, 9.2, 'r', C.navy); y += lh(9.2) * 0.15; });
      });
      P.y += h;
    }
    P.y += 0.8;
  };
  // Lista con marca (objetivos): items {t, ok, der}. ok = true → círculo relleno con visto; false → círculo vacío; der = texto a la derecha (fecha o «Pendiente»)
  P.check = (items) => {
    items = items || []; if (!items.length) return;
    P.asegura(10);
    items.forEach(it => {
      const dw = it.der ? ancho(pdfiLimpia(it.der), 9, 'r') + 4 : 0, ls = envuelve(it.t, CW - 9 - dw, 10, 'r'), h = Math.max(DY(8.6), ls.length * lh(10) + DY(4.6));
      if (P.y + h > PDFI.LIM) salto();
      const yc = P.y + h / 2;
      if (it.ok) {
        doc.setFillColor(...C.alta); doc.circle(M + 2.6, yc, 2.6, 'F'); doc.setDrawColor(...C.blanco); doc.setLineWidth(0.5); doc.line(M + 1.4, yc + 0.1, M + 2.3, yc + 1.05); doc.line(M + 2.3, yc + 1.05, M + 3.9, yc - 0.95);
      } else { doc.setDrawColor(...C.medio); doc.setLineWidth(0.4); doc.circle(M + 2.6, yc, 2.45, 'S'); }
      let y = yc - (ls.length * lh(10)) / 2;
      ls.forEach(l => { y += lh(10) * 0.82; txt(l, M + 9, y, 10, 'r', C.navy); y += lh(10) * 0.18; });
      if (it.der) txt(it.der, R, yc + 1.1, 9, 'r', C.pizarra, 'r');
      P.y += h; linea(M, P.y, R, P.y, C.linea, 0.22);
    });
    P.y += 2;
  };
  // Anotación clínica (cabecera «fecha · tipo» + texto); se puede partir entre páginas por líneas, nunca dejando la cabecera sola
  P.anot = (cab, t, extra) => {
    // los párrafos en blanco del texto original ocupan medio renglón (y varios seguidos cuentan como uno)
    const ls = [], bruto = envuelve(t || '', CW, 10, 'r');
    bruto.forEach(l => { if (l.trim() === '') { if (ls.length && ls[ls.length - 1] !== '') ls.push(''); } else ls.push(l); });
    while (ls.length && ls[ls.length - 1] === '') ls.pop();
    const hl = l => l === '' ? lh(10) * 0.5 : lh(10), ex = (extra || []).map(l => envuelve(l, CW, 8.8, 'r')), nEx = ex.reduce((q, e) => q + e.length, 0);
    const total = lh(9) + 1.6 + ls.reduce((q, l) => q + hl(l), 0) + nEx * lh(8.8) + DY(3.4);
    // la anotación se mantiene entera en una página siempre que quepa en una; si es más larga que una página se divide por líneas (nunca dejando la cabecera sola)
    P.asegura(total <= PDFI.LIM - PDFI.TOPB ? total : lh(9) + 2 + Math.min(ls.length || 1, 2) * lh(10) + 3);
    P.y += lh(9) * 0.85; txt(cab, M, P.y, 9, 's', C.medio); P.y += lh(9) * 0.15 + 1.4;
    ls.forEach(l => { if (P.y + hl(l) > PDFI.LIM) salto(); if (l === '') { P.y += hl(l); return; } P.y += lh(10) * 0.82; txt(l, M, P.y, 10, 'r', C.navy); P.y += lh(10) * 0.18; });
    (extra || []).forEach(l => P.texto(l, { sz: 8.8, col: C.pizarra, despues: 0.4 }));
    P.y += DY(3.4);
  };
  // Nota breve con asterisco al final del apartado
  P.nota = (marca, t) => {
    const mw = marca ? ancho(marca, 8.4, 'b') + 2 : 0, ls = envuelve(t, CW - mw, 8.4, 'r');
    P.asegura(Math.min(ls.length, 2) * lh(8.4) + 1);
    ls.forEach((l, i) => { if (P.y + lh(8.4) > PDFI.LIM) salto(); P.y += lh(8.4) * 0.82; if (i == 0 && marca) txt(marca, M, P.y, 8.4, 'b', C.medio); txt(l, M + mw, P.y, 8.4, 'r', C.pizarra); P.y += lh(8.4) * 0.18 + 0.4; });
    P.y += 1.2;
  };
  // Metodología detallada (solo si el usuario la pide): caja de fondo hielo
  P.metodo = (t) => {
    const ls = envuelve(t, CW - 8, 9.2, 'r'), h = ls.length * lh(9.2) + 6;
    P.asegura(Math.min(h, 40));
    ls.forEach((l, i) => { if (P.y + lh(9.2) > PDFI.LIM) salto(); P.y += lh(9.2) * 0.82; txt(l, M + 4, P.y, 9.2, 'r', C.pizarra); P.y += lh(9.2) * 0.18; });
    P.y += 2.2;
  };
  // Gráfica de líneas vectorial. g = {series:[{n, pts:[{x, y, tip?}]}], xmin, xmax, ymin?, ymax?, ticksX:[{x, t}], u (unidad), fmtY, h, zero (0 al eje Y)}
  P.lineas = (g) => {
    const S = (g.series || []).filter(s => s.pts && s.pts.length);
    if (!S.length) return;
    const xs = S.flatMap(s => s.pts.map(p => p.x)), ys = S.flatMap(s => s.pts.map(p => p.y));
    const lo = g.ymin != null ? g.ymin : Math.min(...ys), hi = g.ymax != null ? g.ymax : Math.max(...ys), esc = g.ymin != null && g.ymax != null ? { min: lo, max: hi, ticks: g.ticksY || pdfiEscala(lo, hi, 5).ticks, paso: g.ticksY && g.ticksY.length > 1 ? Math.abs(g.ticksY[1] - g.ticksY[0]) : pdfiEscala(lo, hi, 5).paso } : pdfiEscala(g.zero ? Math.min(0, lo) : lo, hi, 5);
    const x0 = g.xmin != null ? g.xmin : Math.min(...xs), x1 = g.xmax != null ? g.xmax : Math.max(...xs), dx = x1 > x0 ? x1 - x0 : 1;
    const dec = esc.paso ? Math.max(0, Math.min(3, Math.ceil(-Math.log10(esc.paso) - 1e-9))) : 2;
    const fmtY = g.fmtY || (v => (Math.round(v * Math.pow(10, dec)) / Math.pow(10, dec)).toFixed(dec).replace('.', ','));
    const nl = S.length > 1 || (S[0].n && g.leyenda), leg = [];
    let lx = 0, ly = 0;
    if (nl) S.forEach((s, i) => { const nm = pdfiLimpia(s.n || ''), w = ancho(nm, 8.6, 'r') + 12; if (lx + w > CW && lx) { lx = 0; ly += 5.2; } leg.push({ s, i, x: lx, y: ly }); lx += w + 3; });
    const hl = nl ? ly + DY(8.2) : 0, hg0 = Math.max(DY(g.h || 56), 30), hg = hg0 + ECH(hg0) * fp(), tot = hl + hg + DY(11);
    if (rec) rp().charts.push(hg0);
    P.asegura(tot);
    const y0 = P.y;
    leg.forEach(l => {
      const col = PDFI.serie[l.i % PDFI.serie.length];
      doc.setDrawColor(...col); doc.setLineWidth(0.9); if (l.i >= 4 && doc.setLineDashPattern) doc.setLineDashPattern([1.6, 1], 0);
      doc.line(M + l.x, y0 + l.y + 1.4, M + l.x + 6, y0 + l.y + 1.4); if (doc.setLineDashPattern) doc.setLineDashPattern([], 0);
      txt(l.s.n || '', M + l.x + 8, y0 + l.y + 2.7, 8.6, 'r', C.pizarra);
    });
    const left = M + 11, right = R - 2, top = y0 + hl + 2, bot = top + hg - 6, ph = bot - top, pw = right - left;
    const px = x => left + (dx ? (x - x0) / dx : 0.5) * pw, py = v => bot - (v - esc.min) / (esc.max - esc.min) * ph;
    esc.ticks.forEach(t => { const y = py(t); linea(left, y, right, y, C.linea, 0.25); txt(fmtY(t), left - 2, y + 1, 8.2, 'r', C.pizarra, 'r'); });
    let ult = -1e9;
    (g.ticksX || []).forEach(t => {
      const x = px(t.x), a = ancho(pdfiLimpia(t.t), 8.2, 'r');
      if (x - a / 2 < ult + 2) return;
      let xt = x, al = 'c'; if (x - a / 2 < M) { xt = M; al = null; } else if (x + a / 2 > R) { xt = R; al = 'r'; }
      txt(t.t, xt, bot + 5, 8.2, 'r', C.pizarra, al); ult = Math.max(ult, (al == 'r' ? xt - a : al ? x - a / 2 : xt) + a);
    });
    S.forEach((s, i) => {
      const col = PDFI.serie[i % PDFI.serie.length], P2 = s.pts.slice().sort((a, b) => a.x - b.x);
      doc.setDrawColor(...col); doc.setLineWidth(0.7);
      if (i >= 4 && doc.setLineDashPattern) doc.setLineDashPattern([1.6, 1], 0);
      for (let k = 1; k < P2.length; k++) doc.line(px(P2[k - 1].x), py(P2[k - 1].y), px(P2[k].x), py(P2[k].y));
      if (doc.setLineDashPattern) doc.setLineDashPattern([], 0);
      doc.setFillColor(...col); P2.forEach(p => doc.circle(px(p.x), py(p.y), 0.95, 'F'));
    });
    if (g.u) txt(g.u, M, top - 0.4, 8.2, 'r', C.pizarra);
    P.graficas.push({ pag: P.pag, series: S.length, puntos: S.reduce((s, q) => s + q.pts.length, 0) });
    P.y = y0 + tot;
  };

  // ---- Documento ----
  // Bloque suelto
  P.dibuja = b => {
    if (!b) return;
    if (b.t == 'esp') P.esp(b.mm || 3);
    else if (b.t == 'sec') P.sec(b.titulo);
    else if (b.t == 'tit') P.tit(b.titulo);
    else if (b.t == 'lesion') P.lesion(b);
    else if (b.t == 'kpis') P.kpis(b.items, b);
    else if (b.t == 'barras') P.barras(b.filas, b);
    else if (b.t == 'comp') P.comp(b.partes);
    else if (b.t == 'tabla') P.tabla(b.cols, b.filas, b);
    else if (b.t == 'lineas') P.lineas(b);
    else if (b.t == 'kv') P.kv(b.pares, b);
    else if (b.t == 'check') P.check(b.items);
    else if (b.t == 'texto') P.texto(b.txt, b);
    else if (b.t == 'anot') P.anot(b.cab, b.txt, b.extra);
    else if (b.t == 'nota') P.nota(b.marca, b.txt);
    else if (b.t == 'metodo') P.metodo(b.txt);
    else P.fallos.push('bloque desconocido: ' + b.t);
  };
  // Lista de bloques con dos MARCADORES (no dibujan nada; el modelo sigue siendo una lista plana):
  //   {t:'gr', n}  → los n bloques siguientes se mantienen juntos en la misma página si caben en una (gráfica + su título + su resumen o tabla).
  //   {t:'ap', n, clase} → los n bloques siguientes son un APARTADO. clase 'principal': empieza en página nueva salvo que la página esté casi vacía;
  //   'breve': aprovecha el hueco si cabe entero (si no cabe y cabe en una página, pasa a la siguiente); 'fluye': nunca provoca salto (observaciones, metodología).
  P.corre = bl => {
    let viApartado = false;
    for (let i = 0; i < bl.length; i++) {
      const b = bl[i];
      if (b && b.t == 'gr') {
        const h = pdfiMedir(bl.slice(i + 1, i + 1 + (b.n || 0)), m, k);
        if (h.pags == 1) P.asegura(h.alto);
        if (P.y > PDFI.TOPB + 1 && h.pags == 1 && P.y + hPend() + h.alto <= PDFI.LIM + 0.01 && i > 0 && bl[i - 1] && bl[i - 1].t != 'ap') P.holgura(2.5);
      } else if (b && b.t == 'ap') {
        const h = pdfiMedir(bl.slice(i + 1, i + 1 + (b.n || 0)), m, k), cuerpo = PDFI.LIM - PDFI.TOPB, libre = PDFI.LIM - P.y - hPend();
        if (b.clase != 'fluye' && P.y > PDFI.TOPB + 1) {
          if (b.clase == 'principal') { if (libre < 0.3 * cuerpo) salto(); }   // un apartado principal sigue en la misma página si queda al menos un 30 % libre (su primer bloque se mueve solo si no cabe)
          else if (h.alto <= cuerpo && h.alto > libre && libre < 0.45 * cuerpo && viApartado) salto();   // un apartado breve pasa a la página siguiente solo si queda poco hueco (y nunca si es el primero del documento)
        }
        if (b.clase != 'fluye' && P.y > PDFI.TOPB + 1 && viApartado) P.holgura(7);
        viApartado = true;
      } else P.dibuja(b);
    }
  };
  P.cabecera = cabeceraPrincipal; P.dibujaPend = dibujaPend;
  P.render = () => {
    cabeceraPrincipal();
    P.corre(m.bloques || []);
    pie();
    return P;
  };
  // Medición en seco (sin cabecera principal ni pie): altura total que ocuparían los bloques empezando arriba de una página
  P.mide = () => {
    P.y = PDFI.TOPB; P.corre(m.bloques || []); dibujaPend();
    const cuerpo = PDFI.LIM - PDFI.TOPB, pags = doc.getNumberOfPages();
    return { pags, alto: (pags - 1) * cuerpo + (P.y - PDFI.TOPB) };
  };
  return P;
}
// Altura que ocuparían unos bloques (lista plana) si empezasen arriba de una página: {pags, alto (mm)}.
// Usa documentos de medida reutilizables (uno por nivel de anidación, para no recrear las fuentes en cada medición).
const PDFI_MEDS = []; let PDFI_NIV = 0;
function pdfiDocMed(n) {
  if (!PDFI_MEDS[n]) { const d = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', compress: false }); pdfiFuentes(d); PDFI_INI.set(d, d.internal.pages[1].slice()); PDFI_MEDS[n] = d; }
  return PDFI_MEDS[n];
}
function pdfiMedir(bloques, m0, k) {
  if (!bloques.length) return { pags: 1, alto: 0 };
  const n = PDFI_NIV++;
  try { return pdfiNuevo({ tipo: (m0 && m0.tipo) || '', titulo: '', corto: (m0 && m0.corto) || '', bloques }, k, { doc: pdfiDocMed(n) }).mide(); } finally { pdfiVacia(pdfiDocMed(n)); PDFI_NIV = n; }
}
// Densidades que se prueban (de la más cómoda a la más compacta). Se elige la de MENOS páginas; a igualdad, la menos compacta.
const PDFI_DENS = [1, 0.92, 0.84, 0.76, 0.7];
// Páginas que ocupa un modelo con la densidad k (recorrido en seco; incluye la cabecera principal)
function pdfiPaginas(m, k) {
  const n = PDFI_NIV++;
  try {
    const P = pdfiNuevo(m, k, { doc: pdfiDocMed(n) });
    P.cabecera(); P.corre(m.bloques || []); P.dibujaPend();
    return P.doc.getNumberOfPages();
  } finally { pdfiVacia(pdfiDocMed(n)); PDFI_NIV = n; }
}
// Sobrante de cada página (en seco, con la densidad k) → factor de reparto 0..1 por página. Solo las páginas que terminan antes de tiempo (no la última).
function pdfiPlan(m, k) {
  const n = PDFI_NIV++, rec = {};
  try {
    const P = pdfiNuevo(m, k, { doc: pdfiDocMed(n), rec });
    P.cabecera(); P.corre(m.bloques || []); P.dibujaPend();
    const N = P.doc.getNumberOfPages(), plan = {}; let hay = false;
    for (let q = 1; q < N; q++) {
      const r = rec[q]; if (!r) continue;
      const B = r.fin - 5, D = r.charts.reduce((t, h) => t + Math.min(0.4 * h, 24), 0) + r.kp * 4 + r.gaps.reduce((t, w) => t + w, 0);
      if (B > 6 && D > 0) { plan[q] = Math.min(1, B / D); hay = true; }
    }
    return { plan: hay ? plan : null, n: N };
  } finally { pdfiVacia(pdfiDocMed(n)); PDFI_NIV = n; }
}
// Dibuja un modelo y devuelve {doc, P, k}. Síncrono (todo es vectorial y local). Si m.k no se fija, elige la densidad que menos páginas necesita
// y después reparte el espacio que sobra al final de las páginas (gráficas y tarjetas algo mayores, más aire entre apartados); si eso añadiera páginas, se descarta.
function pdfiRender(m) {
  let k = m.k;
  if (!k) { let mejor = 1e9; PDFI_DENS.forEach(d => { const n = pdfiPaginas(m, d); if (n < mejor) { mejor = n; k = d; } }); }
  const pl = m.sinReparto ? { plan: null } : pdfiPlan(m, k);
  if (pl.plan) {
    const P = pdfiNuevo(m, k, { plan: pl.plan }).render();
    if (P.doc.getNumberOfPages() <= pl.n) return { doc: P.doc, P, k, plan: pl.plan };
  }
  const P = pdfiNuevo(m, k).render(); return { doc: P.doc, P, k };
}
