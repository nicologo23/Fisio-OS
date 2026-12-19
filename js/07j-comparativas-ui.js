// Informes · COMPARATIVAS de tests (bloque 5), parte 2: PANTALLA y ACCIONES. Se apoya en el motor 07i (cmtDatos, cmtCatalogo, cmtSel, cmtComparacion, cmtEvolucion) y en los componentes puros de 07e.
// La usan DOS pantallas con el MISMO código y el MISMO motor: «Informes › Comparativas» (w = 'cmp': configuración plegable, pestañas Comparación / Evolución) y la pestaña «Tests» de Colectivos (w = 'col':
// solo Comparación, sobre la población, el periodo y la agrupación de Colectivos). Todo el estado de esta pantalla (INF.cmp.tst e INF.cui.tst) es TRANSITORIO: solo en memoria, no se guarda ni se sincroniza.
// Pintar es una función PURA de ese estado y de los datos: la selección «efectiva» (si lo elegido ya no existe) se calcula al pintar y NO se escribe; solo las acciones del usuario escriben en el estado.
// Las acciones empiezan por «inftst» (las enruta infAccion en 07c) y los campos llevan data-inf="tst" (los enruta infInput). Todos los nombres de este archivo empiezan por «cmt».

const CMT_VISTAS = [['cmp', 'Comparación'], ['evo', 'Evolución']];
const CMT_ORIGEN_UI = [['todas', 'Todas'], ['general', 'Generales'], ['lesion', 'Vinculadas a lesiones']];
const CMT_ORIGEN_TXT = {
  todas: 'Se incluyen las evaluaciones generales y las vinculadas a lesiones; la tabla indica de cuál sale cada valor. Los índices de varios intentos se calculan siempre dentro de cada procedencia.',
  general: 'Solo evaluaciones generales (tests sin lesión vinculada).',
  lesion: 'Solo tests vinculados a una lesión. Si un paciente tiene varias lesiones, sus resultados se juntan para la variable elegida y la tabla indica la lesión.'
};
const CMT_ORDEN = [['desc', 'Mayor a menor'], ['asc', 'Menor a mayor'], ['alf', 'Alfabético']];
const CMT_COL_K = ['paciente', 'valor', 'fecha', 'registros', 'dias'];

// Estado de la selección: INF.cmp.tst (Comparativas) e INF.cui.tst (Colectivos). NO existen hasta que el usuario actúa: pintar LEE un valor por defecto (cmtEst) y solo las acciones lo crean (cmtEstW).
const cmtEstDef = w => w == 'col' ? { ori: 'todas', kind: '', proto: '', vk: '', crit: 'ultimo', sort: { k: 'valor', dir: -1 } }
  : { cfg: true, ori: 'todas', kind: '', proto: '', vk: '', crit: 'ultimo', sort: { k: 'valor', dir: -1 }, vista: 'cmp', evo: { auto: true, ids: [] } };
const CMT_DEF = { cmp: cmtEstDef('cmp'), col: cmtEstDef('col') };
const cmtEst = w => (w == 'col' ? INF.cui : INF.cmp).tst || CMT_DEF[w == 'col' ? 'col' : 'cmp'];
const cmtEstW = w => { const o = w == 'col' ? INF.cui : INF.cmp; return o.tst || (o.tst = cmtEstDef(w)); };
const cmtPobl = w => w == 'col' ? INF.col : INF.cmp;
const cmtPl = (n, s, p) => n + ' ' + (n == 1 ? s : p);
// número con la precisión de la variable (y su formato propio si lo tiene); unidad aparte
const cmtTxt = (sel, x) => !cmtNum(x) ? '—' : sel.fmt ? sel.fmt(x) : inuN(x, sel.dec);
const cmtVal = (sel, x) => !cmtNum(x) ? '—' : cmtTxt(sel, x) + (sel.u ? ' ' + sel.u : '');
const cmtSigno = (sel, x, u) => !cmtNum(x) ? '—' : (x > 0 ? '+' : x < 0 ? '−' : '') + (sel.fmt ? sel.fmt(Math.abs(x)) : inuN(Math.abs(x), sel.dec)) + (u ? ' ' + u : '');
const cmtFechas = f => f.sin ? '—' : f.desde == f.hasta ? esc(fmtD(f.hasta)) : esc(fmtD(f.desde)) + ' – ' + esc(fmtD(f.hasta));
const cmtOpts = (L, v) => L.map(([k, t]) => `<option value="${esc(k)}"${k === v ? ' selected' : ''}>${esc(t)}</option>`).join('');

// ---- Contexto de un pintado (todo lo que se ve sale de aquí; no escribe nada) ----
// w = 'cmp' | 'col' · pacientes (opcional): los de un cubo de Colectivos; si no, los de la selección de Comparativas
// Pacientes del resultado que se está viendo en Colectivos (total global, grupo, actividad o paciente): los mismos que usa la pantalla, para que los selectores se calculen sobre ellos y no sobre la población global
function cmtPacCol() {
  const M = inmResultados(INF.col, today());
  if (!M.ok || !M.seleccion.n) return [];
  const ids = new Set(infcCubo(M).poblacion.ids);
  return (st.clients || []).filter(c => ids.has(c.id));
}
function cmtCtx(w, pacientes) {
  const E = cmtEst(w), C = cmtPobl(w), per = infPeriodo(C.per), pac = pacientes || (w == 'col' ? cmtPacCol() : infSeleccion(C).pacientes);
  const D = cmtDatos(pac, per, E.ori), cat = cmtCatalogo(D);
  return { w, E, C, per, D, cat, S: D.ok ? cmtSel(cat, E) : null, n: pac.length };
}
const cmtRazon = C => {
  const S = infSeleccion(C);
  return C.modo == 'grupos' && !C.grupos.length ? 'Elige uno o varios grupos.' : C.modo == 'manual' && !C.manual.length ? 'Marca al menos un paciente.' : S.nBase ? 'Ninguno cumple el filtro de actividad.' : 'Aún no hay pacientes. Créalos en la pestaña Pacientes.';
};

// ---- Bloques ----
// Tests disponibles y pacientes evaluados / no evaluados (de la población, el periodo y el tipo de evaluaciones elegidos)
function cmtDispHTML(X) {
  const c = X.cat, n = X.D.n;
  const k = inuKpis([{ t: 'Pacientes', v: String(n) }, { t: 'Con algún test', v: String(c.nPacDatos), s: 'en el periodo' }, { t: 'Sin ningún test', v: String(n - c.nPacDatos - c.errores.length) }].concat(c.errores.length ? [{ t: 'No calculados', v: String(c.errores.length), s: 'por un error' }] : []));
  const err = c.errores.length ? inuAviso('No se han podido calcular los tests de ' + cmtPl(c.errores.length, 'paciente', 'pacientes') + ' (' + c.errores.map(x => esc(x.nombre)).join(', ') + '). No es lo mismo que no tener resultados: sus datos no se han tenido en cuenta en ninguna cifra.', 'mal') : '';
  const lista = c.tests.length ? inuBars(c.tests.map(t => [t.n, t.nPac, 'de ' + n])) : '';
  return inuBloque('cmt-disponibles', 'Tests disponibles', err + `<div class="cmtk">${k}</div>${lista}`,
    c.tests.length ? 'Número de pacientes con al menos un resultado de cada test dentro del periodo y del tipo de evaluaciones elegido.' : '');
}
// Selectores: evaluaciones · test · protocolo · variable · criterio
function cmtSelHTML(X) {
  const w = X.w, E = X.E, S = X.S, cat = X.cat, xw = ` data-w="${w}"`;
  const ori = `<div class="cmtf"><span class="lb">Evaluaciones</span>${inuSeg('inftstori', CMT_ORIGEN_UI, E.ori, 'Qué evaluaciones se incluyen', xw)}<p class="mut inunota">${esc(CMT_ORIGEN_TXT[E.ori] || CMT_ORIGEN_TXT.todas)}</p></div>`;
  if (!S) return inuBloque('cmt-seleccion', 'Test y variable', ori + inuVacio('No hay resultados de tests para comparar', 'Ningún paciente de esta población tiene tests guardados en este periodo con este tipo de evaluaciones.'));
  const t = cat.tests.find(x => x.kind == S.kind), q = t.protos.find(x => x.id == S.proto), nPac = x => ' · ' + cmtPl(x, 'paciente', 'pacientes');
  const sel = (f, etiqueta, L, v) => `<label class="lb cmtf">${etiqueta}<select data-inf="tst" data-w="${w}" data-f="${f}">${cmtOpts(L, v)}</select></label>`;
  const crit = cmtCriterios(S.info), ce = cmtCritOk(S.info, E.crit);
  const cr = w == 'col' || E.vista != 'evo' ? sel('crit', 'Criterio de comparación', crit.map(c => [c[0], c[1]]), ce) : '';
  return inuBloque('cmt-seleccion', 'Test y variable', ori
    + sel('kind', 'Test', cat.tests.map(x => [x.kind, x.n + nPac(x.nPac)]), S.kind)
    + sel('proto', 'Protocolo', t.protos.map(x => [x.id, x.n + nPac(x.nPac)]), S.proto)
    + sel('vk', 'Variable', q.vars.map(x => [x.vk, x.vn + (x.u ? ' (' + x.u + ')' : '') + nPac(x.nPac)]), S.vk)
    + cr, 'Solo se comparan resultados del mismo test, protocolo, variable y unidad: modalidades, cajones, posiciones y unidades distintas nunca se mezclan.');
}
// Criterio aplicado, siempre visible
function cmtNotasHTML(R, X) {
  const o = CMT_ORI.find(x => x[0] == X.E.ori) || CMT_ORI[0];
  return `<div class="cmtn"><p><b>${esc(R.critTxt || 'Evolución de la variable')}.</b> ${esc(R.diaTxt)}</p>`
    + `<p class="mut">Periodo: ${esc(infPeriodoTxt(X.C.per))} (los tests entran por su fecha de registro) · ${esc(o[1])}. Cada paciente cuenta una sola vez: las estadísticas usan un valor por paciente, no todos sus intentos.</p></div>`;
}
// Tarjetas estadísticas compactas
function cmtResumenHTML(R) {
  const e = R.estad, s = R.sel, f = x => esc(cmtTxt(s, x)), u = s.u || '';
  return inuBloque('cmt-resumen', 'Resumen estadístico', `<div class="cmtk">${inuKpis([
    { t: 'Pacientes seleccionados', v: String(e.seleccionados) },
    { t: 'Con resultados', v: String(e.conResultado), s: 'de ' + e.seleccionados },
    { t: 'Sin resultados', v: String(e.sinResultado) },
    { t: 'Media', v: f(e.media), s: u },
    { t: 'Mediana', v: f(e.mediana), s: u },
    { t: 'Mínimo', v: f(e.min), s: u },
    { t: 'Máximo', v: f(e.max), s: u },
    { t: 'Desviación estándar', v: f(e.sd), s: e.sd == null ? 'Hacen falta 2 pacientes con resultado' : (u ? u + ' · ' : '') + 'muestral' }
  ])}</div>`, 'Calculado sobre un valor por paciente. Quien no tiene resultado no cuenta como 0: no entra en ninguna cifra.');
}
// Orden elegido → texto del segmentado
const cmtOrdenAct = s => s && s.k == 'valor' ? (s.dir == -1 ? 'desc' : 'asc') : s && s.k == 'paciente' && s.dir == 1 ? 'alf' : '';
function cmtCompHTML(R, X) {
  const w = X.w, E = X.E, sel = R.sel, F = cmtOrdena(R.filas, E.sort);
  const barras = inuBarrasH(F.map(f => ({ k: f.nombre, v: f.valor, txt: cmtVal(sel, f.valor), sub: f.error ? 'error al calcular' : f.sin ? '' : f.dias > 1 ? f.dias + ' días' : '' })));
  const ord = inuSeg('inftstorden', CMT_ORDEN, cmtOrdenAct(E.sort), 'Ordenar', ` data-w="${w}"`);
  const cols = [
    { k: 'paciente', t: 'Paciente', v: r => r.nombre, f: r => esc(r.nombre) },
    { k: 'valor', t: R.crit == 'media' ? 'Media' : 'Resultado', num: true, v: r => r.valor, f: r => r.error ? '<span class="mut">Error al calcular</span>' : r.sin ? '<span class="mut">Sin resultados</span>' : '<b>' + esc(cmtVal(sel, r.valor)) + '</b>' },
    { k: 'fecha', t: R.crit == 'media' ? 'Fechas' : 'Fecha', v: r => r.sin ? null : r.hasta, f: r => cmtFechas(r) },
    { k: 'registros', t: 'Registros', num: true, v: r => r.sin ? null : r.regs, f: r => r.sin ? '—' : String(r.regs) },
    { k: 'dias', t: 'Días', num: true, v: r => r.sin ? null : r.dias, f: r => r.sin ? '—' : String(r.dias) },
    { k: 'procs', t: 'Procedencia', v: () => null, f: r => r.procs.length ? `<span class="cmtp">${esc(r.procs.join(' · '))}</span>` : '—' }
  ];
  const nota = 'Registros = intentos o tests que intervienen en el cálculo; Días = días distintos con resultado. Un paciente sin resultado se muestra como «Sin resultados», nunca como 0; si el cálculo falla se avisa como «Error al calcular». Ordenar por valor no indica quién rinde mejor: ningún valor se considera «mejor» automáticamente.';
  return inuBloque('cmt-barras', 'Comparación entre pacientes', `<div class="cmto">${ord}</div>${barras}`)
    + inuBloque('cmt-tabla', 'Tabla de resultados', inuTabla(w, cols, R.filas, E.sort, 'inftstsort'), nota);
}
// Evolución temporal (solo en Comparativas)
function cmtEvoHTML(X) {
  const E = X.E, ev = cmtEvolucion(X.D, X.S, E.evo.auto ? null : E.evo.ids), sel = ev.sel, w = X.w;
  const chips = ev.disponibles.length
    ? `<div class="row cmtch">${ev.disponibles.map(p => `<button class="chip ${ev.ids.includes(p.id) ? 'on' : ''}" data-a="inftstevo" data-w="${w}" data-id="${esc(p.id)}" aria-pressed="${ev.ids.includes(p.id)}">${esc(p.nombre)} · ${cmtPl(p.nDias, 'día', 'días')}</button>`).join('')}</div>`
      + `<div class="row cmtch"><button class="chip" data-a="inftstevoauto" data-w="${w}">Selección automática (${CMT_EVO_AUTO})</button><button class="chip" data-a="inftstevonone" data-w="${w}">Quitar todos</button></div>`
    : '';
  let cuerpo;
  if (!ev.disponibles.length) cuerpo = inuVacio('Nadie tiene resultados de esta variable', 'Prueba con otro protocolo, otra variable, otro periodo o con «Todas» las evaluaciones.');
  else if (!ev.series.length) cuerpo = inuVacio('Elige al menos un paciente', 'Toca los nombres de arriba para añadirlos a la gráfica (hasta ' + CMT_EVO_MAX + ').');
  else {
    const fmt = x => cmtTxt(sel, x);
    const series = ev.series.map(s => ({ id: s.id, nombre: s.nombre, puntos: s.puntos.map(p => ({ x: p.x, v: p.v, tip: `${s.nombre} · ${fmtD(p.d)} · ${cmtVal(sel, p.v)} · ${cmtPl(p.n, 'registro', 'registros')}${p.procs.length ? ' · ' + p.procs.join(' · ') : ''}` })) }));
    const graf = inuLineas(series, { x: ev.x, y: ev.y, fmt, etiqueta: `${sel.vn} · ${sel.protoN} (${sel.u || 'sin unidad'}): evolución por paciente` });
    const filas = ev.series.map(s => {
      const c = s.cambio, v = p => `${esc(cmtVal(sel, p.v))}<small class="mut"> ${esc(fmtD(p.d))}</small>`;
      return `<tr><td>${esc(s.nombre)}</td><td class="n">${v(s.inicial)}</td><td class="n">${v(s.final)}</td><td class="n">${esc(cmtSigno(sel, c.abs, c.uAbs))}</td><td class="n">${c.pct == null ? '—' : esc((c.pct > 0 ? '+' : c.pct < 0 ? '−' : '') + inuN(Math.abs(c.pct), 1) + ' %')}</td><td class="n">${s.puntos.length} · ${s.regs}</td></tr>`;
    }).join('');
    const mot = [...new Set(ev.series.map(s => s.cambio.motivo).filter(Boolean))];
    const reg = ev.series.flatMap(s => s.puntos.map(p => `<tr><td>${esc(s.nombre)}</td><td>${esc(fmtD(p.d))}</td><td class="n"><b>${esc(cmtVal(sel, p.v))}</b></td><td class="n">${p.n}</td><td><span class="cmtp">${p.procs.length ? esc(p.procs.join(' · ')) : '—'}</span></td></tr>`)).join('');
    cuerpo = graf
      + `<div class="inuscroll"><table class="t inutab"><thead><tr><th>Paciente</th><th class="n">Inicial</th><th class="n">Final</th><th class="n">Cambio</th><th class="n">Cambio %</th><th class="n">Días · registros</th></tr></thead><tbody>${filas}</tbody></table></div>`
      + (mot.length ? `<p class="mut inunota">${mot.map(esc).join(' ')}</p>` : '')
      + `<details class="cmtdet"><summary>Valores registrados (${ev.series.reduce((n, s) => n + s.puntos.length, 0)})</summary><div class="inuscroll"><table class="t inutab"><thead><tr><th>Paciente</th><th>Fecha</th><th class="n">Valor</th><th class="n">Registros</th><th>Procedencia</th></tr></thead><tbody>${reg}</tbody></table></div></details>`;
  }
  const av = ev.avisos.length ? inuAviso(ev.avisos.map(esc).join(' '), 'info') : '';
  const nota = 'Inicial y final son el primer y el último día con resultado dentro del periodo. El cambio porcentual solo se calcula cuando tiene sentido (variables que no están ya en %, con valor inicial mayor que 0). Los puntos están en su fecha real y no se inventan valores en días sin evaluación. La media colectiva por fechas no se muestra: agrupar fechas de pacientes distintos exige un criterio que está pendiente de decidir.';
  return inuBloque('cmt-evolucion', 'Evolución en el tiempo', chips + av + cuerpo, nota);
}

// ---- Panel completo (Comparativas y Colectivos) ----
function cmtPanelHTML(X) {
  const w = X.w, E = X.E;
  let h = cmtDispHTML(X) + cmtSelHTML(X);
  if (!X.S) return h;
  if (w == 'cmp') h += inuTabs(CMT_VISTAS, E.vista == 'evo' ? 'evo' : 'cmp', 'inftstvista', ' data-w="cmp"');
  if (w == 'cmp' && E.vista == 'evo') {
    return h + `<div class="cmtn"><p><b>Evolución de la variable.</b> ${esc(X.S.info.diaTxt)}</p><p class="mut">Periodo: ${esc(infPeriodoTxt(X.C.per))} · ${esc((CMT_ORI.find(x => x[0] == E.ori) || CMT_ORI[0])[1])}.</p></div>` + cmtEvoHTML(X);
  }
  const R = cmtComparacion(X.D, X.S, cmtCritOk(X.S.info, E.crit));
  if (!R.ok) return h + `<div class="card">${inuAviso(esc(R.aviso), 'info')}</div>`;
  return h + cmtNotasHTML(R, X) + (R.avisos.length ? inuAviso(R.avisos.map(esc).join(' '), 'info') : '') + cmtResumenHTML(R) + cmtCompHTML(R, X)
    + (w == 'col' ? '<p class="mut infn">Para ver cómo evoluciona la variable en el tiempo en varios pacientes, usa «Comparativas».</p>' : '');
}
// Pestaña «Tests» de Colectivos: la población es la del resultado elegido (total global, grupo, actividad o paciente)
function cmtColHTML(R) {
  const ids = new Set((R && R.poblacion && R.poblacion.ids) || []), pac = (st.clients || []).filter(c => ids.has(c.id));
  const X = cmtCtx('col', pac);
  if (!X.per.ok) return `<div class="card">${inuAviso('No se calculan resultados: ' + esc(X.per.aviso), 'mal')}</div>`;
  return cmtPanelHTML(X);
}

// ---- Pantalla de Comparativas ----
function cmtResumenLinea() {
  const C = INF.cmp, S = infSeleccion(C), A = infActividades(), n = S.pacientes.length;
  const act = C.act.k.map(k => (A.find(x => x.k == k) || { n: k }).n).concat(C.act.sin ? ['Sin actividad'] : []);
  const grp = C.modo == 'grupos' ? (st.groups || []).filter(g => C.grupos.includes(g.id)).map(g => g.name) : [];
  const it = [['Pacientes', n ? String(n) : 'ninguno']];
  if (C.modo == 'grupos') it.push(['Grupos', grp.length ? grp.join(', ') : 'ninguno']); else if (C.modo == 'manual') it.push(['Selección', 'manual']);
  it.push(['Actividad', act.length ? act.join(', ') : 'todas'], ['Periodo', infPeriodoTxt(C.per)]);
  return `<div class="infcs">${it.map(([k, v]) => `<div><span class="mut">${esc(k)}</span><b>${esc(v)}</b></div>`).join('')}</div>`;
}
function cmtCfgHTML() {
  const o = cmtEst('cmp').cfg;
  return `<div class="card infcfgc"><button class="inufh${o ? ' open' : ''}" data-a="inftstcfg" aria-expanded="${o}"><b>Configuración de la comparación</b>${ic('chev', 16)}</button>${o ? '' : cmtResumenLinea()}</div>`
    + (o ? infSelHTML('cmp') + infActHTML('cmp') + infPerHTML('cmp') + infResHTML('cmp') : '');
}
function cmtSalida() {
  const X = cmtCtx('cmp');
  if (!X.per.ok) return `<div class="card">${inuAviso('No se calculan resultados: ' + esc(X.per.aviso), 'mal')}</div>`;
  if (!X.n) return `<div class="card">${inuVacio('Ningún paciente incluido', esc(cmtRazon(INF.cmp)))}</div>`;
  return cmtPanelHTML(X);
}
function cmtPantalla() {
  return infCab('Comparativas') + `<div id="cmt"><div id="cmt-cfg">${cmtCfgHTML()}</div><div id="cmt-out">${cmtSalida()}</div></div>${infPend('cmp')}`;
}
// repintado parcial de los resultados (no pierde la posición ni el foco de la configuración)
function cmtRepinta(w) {
  if (w == 'col') { infcRepinta(); return; }
  const el = $('#cmt-out');
  if (el) el.innerHTML = cmtSalida();
}

// ---- Acciones (data-a="inftst…") y campos (data-inf="tst"); los enruta 07c ----
// Lo que se está viendo (efectivo) pasa a ser lo elegido: así, al cambiar UN selector, los otros se quedan como el usuario los ve
function cmtFija(w) {
  const X = cmtCtx(w), E = cmtEstW(w);
  if (X.S) { E.kind = X.S.kind; E.proto = X.S.proto; E.vk = X.S.vk; }
  return X;
}
function cmtAccion(a, b) {
  if (a.slice(0, 6) != 'inftst') return false;
  const w = (a == 'inftstsort' ? b.dataset.t : b.dataset.w) == 'col' ? 'col' : 'cmp', E = cmtEstW(w), v = b.dataset.v;
  if (a == 'inftstcfg') { E.cfg = !E.cfg; const el = $('#cmt-cfg'); if (el) el.innerHTML = cmtCfgHTML(); return true; }
  if (a == 'inftstori') { if (CMT_ORI.some(o => o[0] === v)) { cmtFija(w); E.ori = v; cmtRepinta(w); } return true; }
  if (a == 'inftstvista') { if (w == 'cmp' && CMT_VISTAS.some(x => x[0] === v)) { E.vista = v; cmtRepinta(w); } return true; }
  if (a == 'inftstorden') { const m = { desc: { k: 'valor', dir: -1 }, asc: { k: 'valor', dir: 1 }, alf: { k: 'paciente', dir: 1 } }; if (m[v]) { E.sort = m[v]; cmtRepinta(w); } return true; }
  if (a == 'inftstsort') { const k = b.dataset.k; if (CMT_COL_K.includes(k)) { E.sort = E.sort.k == k ? { k, dir: -E.sort.dir } : { k, dir: k == 'paciente' ? 1 : -1 }; cmtRepinta(w); } return true; }
  if (w == 'cmp' && (a == 'inftstevo' || a == 'inftstevoauto' || a == 'inftstevonone')) {
    if (a == 'inftstevoauto') E.evo = { auto: true, ids: [] };
    else if (a == 'inftstevonone') E.evo = { auto: false, ids: [] };
    else {
      const X = cmtCtx(w), actual = cmtEvolucion(X.D, X.S, E.evo.auto ? null : E.evo.ids).ids || [], id = b.dataset.id, ids = actual.slice(), i = ids.indexOf(id);
      if (i >= 0) ids.splice(i, 1);
      else if (ids.length >= CMT_EVO_MAX) { flash('Como máximo ' + CMT_EVO_MAX + ' pacientes a la vez'); return true; }
      else ids.push(id);
      E.evo = { auto: false, ids };
    }
    cmtRepinta(w); return true;
  }
  return true;
}
function cmtInput(t) {
  if (!t.dataset || t.dataset.inf != 'tst') return false;
  const w = t.dataset.w == 'col' ? 'col' : 'cmp', E = cmtEstW(w), f = t.dataset.f, v = t.value;
  cmtFija(w);
  if (f == 'kind') { E.kind = v; E.proto = ''; E.vk = ''; }
  else if (f == 'proto') E.proto = v;
  else if (f == 'vk') E.vk = v;
  else if (f == 'crit') { if (CMT_CRIT.some(c => c[0] === v)) E.crit = v; }
  cmtRepinta(w);
  return true;
}
