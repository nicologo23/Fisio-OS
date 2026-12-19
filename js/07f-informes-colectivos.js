// Informes · Colectivos (bloque 3): PANEL interactivo con 4 pestañas (Resumen · Lesiones · Duración · Tests).
// Todos los números salen del motor (07d: inmResultados/inmCalcula) calculado UNA vez por pintado; aquí no hay fórmulas, solo presentación (con los componentes de 07e).
// Todo el estado de esta pantalla (INF.cui: pestaña, plegados, resultado elegido, métricas, orden, detalle) es TRANSITORIO: solo en memoria, no se guarda ni se sincroniza.
// Pintar es una función pura de INF y de los datos: no escribe nada (las vistas previas de los gestos pasan por aquí). Detalle y criterios: docs/informes.md.
const INFC_TABS = [['res', 'Resumen'], ['les', 'Lesiones'], ['dur', 'Duración'], ['tes', 'Tests']];
// plegados que empiezan abiertos (el resto, cerrados); el usuario los cambia y se recuerdan mientras no salga de Informes
const INFC_ABIERTO = { 'rec-lista': 1 };
const infcFold = id => { const f = INF.cui.folds[id]; return f === undefined ? !!INFC_ABIERTO[id] : f; };
const infcFoldH = (id, t, cuerpo) => inuFold(id, t, infcFold(id), cuerpo);

const INFC_MOT = {
  'sin-inicio': 'sin fecha de inicio', 'fecha-invalida': 'fecha no válida', 'estado-incoherente': 'el estado no coincide con el historial',
  'historial-desordenado': 'historial desordenado', 'alta-fecha-invalida': 'fecha de alta no válida', 'alta-anterior-al-inicio': 'alta anterior al inicio',
  'inicio-no-coincide': 'inicio distinto del historial', 'alta-no-coincide': 'alta distinta del historial', 'fecha-futura': 'fecha posterior a hoy',
  'estado-desconocido': 'cambio de estado desconocido en el historial', 'historial-invalido': 'historial no válido', 'transicion-incoherente': 'cambios de estado incoherentes en el historial',
};
const INFC_CAMPO = { tipo: 'Tipo', accion: 'Acción', contacto: 'Contacto', momento: 'Momento', lado: 'Lado', region: 'Región', zona: 'Zona' };

// ---- Lista de consulta (detalle) ----
// Filtros sobre las lesiones calculadas por el motor (R.lesiones); no se copia ningún registro ni se abre la ficha: son listas de consulta.
function infcDetDef(R, d) {
  const k = d.k, L = R.lesiones;
  const F = {
    tipo: l => l.tipo == k, accion: l => l.accion == k, contacto: l => l.contacto == k, momento: l => l.momento == k, lado: l => l.lado == k,
    region: l => l.regiones.includes(k), zona: l => l.zonas.includes(k), estado: l => l.estado == k, grav: l => l.gravedad == k,
    gravab: l => l.abierta, gravnc: l => !l.abierta && !l.fiable, rec: l => l.rel, sinzona: l => !l.zonas.length,
    sinrec: l => l.zonas.length && !l.regiones.length, nofiable: l => !l.fiable, sinmes: l => !l.mes, todas: () => true,
  };
  const T = {
    estado: lesDef(k) ? lesDef(k).n : k, grav: 'Gravedad ' + k, gravab: 'Lesiones abiertas (sin gravedad definitiva)', gravnc: 'Altas sin fechas fiables', rec: 'Recaídas',
    sinzona: 'Lesiones sin zona marcada', sinrec: 'Zonas sin reconocer', nofiable: 'Lesiones fuera de duraciones y gravedad', sinmes: 'Lesiones sin fecha de inicio válida', todas: 'Todas las lesiones incluidas',
    zona: 'Zona: ' + (ZL[k] || k),
  };
  const titulo = T[d.f] || ((INFC_CAMPO[d.f] || d.f) + ': ' + k);
  if (d.f == 'pac') {
    const P = R.pacientes.filter(p => k == 'con' ? p.lesiones > 0 : p.lesiones == 0);
    return { titulo: k == 'con' ? 'Pacientes con alguna lesión' : 'Pacientes sin lesiones incluidas', filas: P.map(p => ({ pac: p })) };
  }
  if (d.f == 'sinfecha') return { titulo: 'Lesiones fuera del periodo por no tener fecha de inicio válida', filas: R.avisos.excluidasSinFecha.map(x => ({ exc: x })) };
  const fn = F[d.f];
  return { titulo, filas: fn ? L.filter(fn).sort((a, b) => a.paciente.localeCompare(b.paciente, 'es', { sensitivity: 'base' }) || String(b.opened).localeCompare(String(a.opened))).map(l => ({ les: l })) : [] };
}
function infcDetFila(x) {
  if (x.pac) return `<div class="li inudr"><div class="t"><b>${esc(x.pac.nombre)}</b><span class="mut infs">${x.pac.sport ? esc(x.pac.sport) + ' · ' : ''}${x.pac.lesiones} ${x.pac.lesiones == 1 ? 'lesión' : 'lesiones'}</span></div></div>`;
  if (x.exc) return `<div class="li inudr"><div class="t"><b>${esc(x.exc.paciente)}</b><span class="mut infs">${esc(x.exc.nombre || 'Lesión sin nombre')}</span></div></div>`;
  const l = x.les, e = lesDef(l.estado);
  const dias = l.dur ? ` · ${inuN(l.dur.crono)} ${l.dur.crono == 1 ? 'día' : 'días'} de proceso` : '';
  const mot = l.motivos.length ? `<span class="infs inumot">No entra en duraciones: ${esc(l.motivos.map(m => INFC_MOT[m] || m).join(', '))}</span>` : '';
  return `<div class="li inudr"><span class="inupt" style="background:${e.c}"></span><div class="t"><b>${esc(l.paciente)}</b><span class="mut infs">${esc(l.nombre || 'Lesión sin nombre')} · ${esc(l.estadoN)} · ${l.opened ? 'inicio ' + esc(fmtD(l.opened)) : 'sin fecha de inicio'}${dias}</span>${mot}</div></div>`;
}
const INFC_MAXDET = 100;
function infcDetHTML(R, d) {
  const D = infcDetDef(R, d), n = D.filas.length;
  return `<div class="card inudet" id="infc-det"><div class="inudh"><b>${esc(D.titulo)} · ${n}</b><button class="chip" data-a="infdetx" aria-label="Cerrar la lista">Cerrar</button></div>`
    + (n ? D.filas.slice(0, INFC_MAXDET).map(infcDetFila).join('') + (n > INFC_MAXDET ? `<p class="mut inunota">… y ${n - INFC_MAXDET} más.</p>` : '') : '<p class="mut inunota">No hay ningún registro.</p>')
    + `<p class="mut inunota">Lista de consulta: no abre la ficha ni cambia nada.</p></div>`;
}
// bloque + su lista de consulta si se pidió desde él
const infcBlk = (R, id, titulo, cuerpo, nota) => inuBloque(id, titulo, cuerpo, nota) + (INF.cui.det && INF.cui.det.b == id ? infcDetHTML(R, INF.cui.det) : '');

// ---- Avisos de calidad de datos ----
function infcCalidad(R, b) {
  const A = R.avisos, t = (n, s, p, f, k) => `<div class="inuqr tap" ${inuDetAttr(b, f, k)}><span>${n} ${n == 1 ? s : p}</span><b>Ver</b></div>`;
  let h = '';
  if (A.noFiables.length) h += t(A.noFiables.length, 'lesión no entra en duraciones ni gravedad (fechas ausentes o incoherentes).', 'lesiones no entran en duraciones ni gravedad (fechas ausentes o incoherentes).', 'nofiable', '1');
  if (A.excluidasSinFecha.length) h += t(A.excluidasSinFecha.length, 'lesión queda fuera del periodo por no tener fecha de inicio válida.', 'lesiones quedan fuera del periodo por no tener fecha de inicio válida.', 'sinfecha', '1');
  return h ? `<div class="inucal">${h}</div>` : '';
}

// ---- Pestaña Resumen ----
function infcMeses(m) {   // más de 24 meses: se omiten los meses vacíos anteriores y posteriores a las lesiones
  if (m.length <= 24) return { s: m, rec: false };
  let a = 0, z = m.length - 1;
  while (a < z && !m[a].n) a++;
  while (z > a && !m[z].n) z--;
  return { s: m.slice(a, z + 1), rec: a > 0 || z < m.length - 1 };
}
function infcRes(R) {
  const g = R.general, A = R.avisos;
  const kp = inuKpis([
    { t: 'Pacientes incluidos', v: inuN(g.pacientes) },
    { t: 'Con lesión', v: inuN(g.conLesion), s: g.pctAfectados == null ? '' : inuPct(g.pctAfectados) + ' de los pacientes', det: ['res-kpi', 'pac', 'con'] },
    { t: 'Sin lesión', v: inuN(g.sinLesion), det: ['res-kpi', 'pac', 'sin'] },
    { t: 'Lesiones', v: inuN(g.lesiones), det: ['res-kpi', 'todas', '1'] },
    { t: 'Recaídas', v: inuN(g.recaidas), s: g.pctRecaidas == null ? '' : inuPct(g.pctRecaidas) + ' de las lesiones', det: ['res-kpi', 'rec', '1'] },
  ]);
  let h = infcBlk(R, 'res-kpi', 'Indicadores', kp, 'Toca un indicador o una barra para ver la lista. Las lesiones se seleccionan por su fecha de inicio y se cuenta su duración completa (hasta el alta, o hasta hoy si siguen abiertas).');
  h += infcBlk(R, 'res-estado', 'Estado actual de las lesiones', inuEstados([['Activa', g.baja], ['Seguimiento', g.seguimiento], ['Alta', g.alta]], g.lesiones, 'res-estado'),
    'Es el estado que tiene hoy cada lesión, no el que tenía al final del periodo.');
  let mes;
  if (!g.lesiones) mes = inuVacio('Sin lesiones en la selección', 'No hay nuevas lesiones que mostrar por mes.');
  else {
    const M = infcMeses(g.mensual), suma = g.mensual.reduce((s, x) => s + x.n, 0), sinMes = g.lesiones - suma;
    mes = inuColumnas(M.s, 'Nuevas lesiones por mes')
      + (M.rec ? '<p class="mut inunota">Se omiten los meses vacíos anteriores y posteriores a las lesiones.</p>' : '')
      + (sinMes > 0 ? `<div class="inucal"><div class="inuqr tap" ${inuDetAttr('res-mes', 'sinmes', '1')}><span>${sinMes} ${sinMes == 1 ? 'lesión no aparece' : 'lesiones no aparecen'} en la gráfica por no tener fecha de inicio válida.</span><b>Ver</b></div></div>` : '');
  }
  h += infcBlk(R, 'res-mes', 'Nuevas lesiones por mes', mes, 'Cuenta las lesiones según su fecha de inicio (recuento de lesiones nuevas por mes; no es una tasa de incidencia).');
  const cal = infcCalidad(R, 'res-cal');
  if (cal) h += infcBlk(R, 'res-cal', 'Calidad de los datos', cal, 'Estos registros no se corrigen ni se modifican: solo se avisa de ellos.');
  return h;
}

// ---- Pestaña Lesiones ----
function infcLes(R) {
  const g = R.general, d = R.distribucion, rg = d.regiones;
  let h = infcBlk(R, 'les-tipo', 'Tipo de lesión', inuBars(d.tipo, { b: 'les-tipo', f: 'tipo', total: g.lesiones }));
  // localización
  const regs = d.region.map(r => [r.k, r.n, (r.D || r.I) ? `D ${r.D} · I ${r.I}` : '', r.k]);
  let loc = inuMapa(d.mapa) + `<div class="inulb mut">Regiones (toca una para ver la lista)</div>` + inuBars(regs, { b: 'les-loc', f: 'region' });
  const nz = [];
  if (rg.lesionesSinZona) nz.push(`<div class="inuqr tap" ${inuDetAttr('les-loc', 'sinzona', '1')}><span>${rg.lesionesSinZona} ${rg.lesionesSinZona == 1 ? 'lesión sin zona marcada' : 'lesiones sin zona marcada'}</span><b>Ver</b></div>`);
  if (rg.sinReconocer) nz.push(`<div class="inuqr tap" ${inuDetAttr('les-loc', 'sinrec', '1')}><span>${rg.sinReconocer} ${rg.sinReconocer == 1 ? 'lesión con una zona que no se reconoce' : 'lesiones con zonas que no se reconocen'}</span><b>Ver</b></div>`);
  if (nz.length) loc += `<div class="inucal">${nz.join('')}</div>`;
  loc += infcFoldH('loc-zona', 'Zonas concretas', () => inuBars(d.zona.map(z => [z.k, z.n, '', z.id]), { b: 'les-loc', f: 'zona' }))
    + infcFoldH('loc-lado', 'Lateralidad', () => inuBars(d.lado, { b: 'les-loc', f: 'lado', total: g.lesiones }));
  h += infcBlk(R, 'les-loc', 'Localización', loc,
    'El color del mapa y las barras indican cuántas lesiones hay, no el dolor ni la gravedad. Cada región une la vista frontal y la posterior de la misma zona.'
    + (rg.solapadas ? ' * Una lesión con zonas en varias regiones cuenta en cada una; por eso las regiones pueden sumar más que las lesiones.' : ''));
  // gravedad
  const gv = d.gravedad, ab = gv.abiertas, nc = gv.sinCalcular, gq = [];
  if (ab) gq.push(`<div class="inuqr tap" ${inuDetAttr('les-grav', 'gravab', '1')}><span>${ab} ${ab == 1 ? 'lesión abierta, sin gravedad definitiva' : 'lesiones abiertas, sin gravedad definitiva'}</span><b>Ver</b></div>`);
  if (nc) gq.push(`<div class="inuqr tap" ${inuDetAttr('les-grav', 'gravnc', '1')}><span>${nc} ${nc == 1 ? 'alta sin fechas fiables: no se puede calcular' : 'altas sin fechas fiables: no se puede calcular'}</span><b>Ver</b></div>`);
  const nAlta = gv.niveles.reduce((s, x) => s + x[1], 0);
  h += infcBlk(R, 'les-grav', 'Gravedad de las lesiones con alta',
    (nAlta ? inuBars(gv.niveles.map(([k, n]) => [k, n, '', k]), { b: 'les-grav', f: 'grav', total: nAlta }) : '<p class="mut inunota">Ninguna lesión con alta y fechas fiables.</p>') + (gq.length ? `<div class="inucal">${gq.join('')}</div>` : ''),
    'Según los días acumulados en Baja: Leve 0 · Mínima 1-3 · Ligera 4-7 · Moderada 8-28 · Severa más de 28. Las lesiones abiertas no tienen gravedad definitiva.');
  // recaídas
  const rc = R.recaidas;
  let rb = inuKpis([{ t: 'Recaídas', v: inuN(rc.n), s: rc.pct == null ? '' : inuPct(rc.pct) + ' de las lesiones', det: ['les-rec', 'rec', '1'] }, { t: 'Con lesión anterior vinculada', v: inuN(rc.vinculadas) }, { t: 'Sin lesión anterior vinculada', v: inuN(rc.sinVincular) }]);
  if (rc.n) rb += infcFoldH('rec-lista', 'Lista de recaídas', () => rc.lista.map(x => {
    const pv = x.prev ? `Lesión anterior: ${esc(x.prev.nombre || 'sin nombre')}${x.prev.opened ? ' (' + esc(fmtD(x.prev.opened)) + ')' : ''}${x.prev.enSeleccion ? '' : ' · anterior fuera de la selección'}` : 'Sin lesión anterior vinculada';
    return `<div class="li inudr"><div class="t"><b>${esc(x.paciente)}</b><span class="mut infs">${esc(x.nombre || 'Lesión sin nombre')} · ${pv}</span></div></div>`;
  }).join(''));
  h += infcBlk(R, 'les-rec', 'Recaídas', rb, 'Una recaída es una lesión marcada como tal en su ficha. La lesión anterior puede quedar fuera del periodo elegido.');
  // acción, contacto, momento
  const tres = [['acc', 'Acción', 'accion', d.accion], ['con', 'Contacto', 'contacto', d.contacto], ['mom', 'Momento', 'momento', d.momento]];
  h += infcBlk(R, 'les-otros', 'Acción, contacto y momento', tres.map(([id, t, f, rows]) => infcFoldH('otros-' + id, t, () => inuBars(rows, { b: 'les-otros', f, total: g.lesiones }))).join(''));
  return h;
}

// ---- Pestaña Duración ----
const infcTab = (cab, filas) => `<div class="inuscroll"><table class="t inutab"><thead><tr>${cab.map(c => `<th class="${c.num ? 'n' : ''}">${esc(c.t)}</th>`).join('')}</tr></thead><tbody>${filas.map(r => `<tr>${r.map((x, i) => `<td class="${cab[i].num ? 'n' : ''}">${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const INFC_AST = 'Los días acumulados suman la duración de cada lesión. Los días efectivos eliminan fechas duplicadas dentro de cada paciente. Los días de baja y seguimiento pueden coincidir; por ello, su suma no tiene por qué coincidir con el total efectivo.';
const INFC_DSET = [['finalizadas', 'Finalizadas'], ['abiertas', 'Abiertas'], ['todas', 'Todas']];
const INFC_DMET = [['baja', 'Baja'], ['seg', 'Seguimiento'], ['abierto', 'Proceso abierto'], ['crono', 'Cronológica']];
function infcDur(R) {
  const d = R.duracion, ac = d.acumulado, ef = d.efectivo, U = INF.cui;
  let h = '';
  // acumulado / efectivo
  if (!d.lesionesFiables) h += infcBlk(R, 'dur-dias', 'Días en baja y en seguimiento', inuVacio('Sin duraciones calculables', 'Ninguna lesión de la selección tiene fechas fiables.') + infcCalidad(R, 'dur-dias'));
  else h += infcBlk(R, 'dur-dias', 'Días en baja y en seguimiento',
    infcTab([{ t: '' }, { t: 'Acumulados*', num: 1 }, { t: 'Efectivos*', num: 1 }], [
      ['Baja', inuN(ac.baja), inuN(ef.baja)], ['Seguimiento', inuN(ac.seg), inuN(ef.seg)], ['Proceso abierto (baja + seguimiento)', inuN(ac.abierto), inuN(ef.abierto)],
      ['Baja y seguimiento el mismo día', '—', inuN(ef.coincidentes)], ['Duración cronológica (inicio → alta u hoy)', inuN(ac.crono), '—']])
    + `<p class="mut inunota">Lesiones usadas: ${d.lesionesFiables} de ${d.lesionesFiables + d.lesionesNoFiables}.</p>` + infcCalidad(R, 'dur-dias'),
    '* ' + INFC_AST);
  // estadísticas descriptivas
  const set = INFC_DSET.some(x => x[0] == U.dset) ? U.dset : 'finalizadas', E = d.estadisticas[set];
  const fila = (t, x) => [t, inuN(x.n), inuDias(x.media), inuDias(x.mediana), inuDias(x.min), inuDias(x.max)];
  const filas = [fila('Días en baja', E.baja), fila('Días en seguimiento', E.seg), fila('Proceso abierto', E.abierto), fila('Duración cronológica', E.crono)];
  if (set == 'finalizadas') filas.push(fila('Tiempo hasta el alta', E.hastaAlta));
  const hay = E.crono.n > 0;
  h += infcBlk(R, 'dur-stats', 'Estadísticas de duración',
    inuSeg('infdset', INFC_DSET, set, 'Lesiones incluidas en las estadísticas')
    + (hay ? infcTab([{ t: '' }, { t: 'n', num: 1 }, { t: 'Media', num: 1 }, { t: 'Mediana', num: 1 }, { t: 'Mín.', num: 1 }, { t: 'Máx.', num: 1 }], filas)
      : inuVacio('Sin datos', set == 'finalizadas' ? 'No hay lesiones finalizadas con fechas fiables.' : set == 'abiertas' ? 'No hay lesiones abiertas con fechas fiables.' : 'No hay lesiones con fechas fiables.')),
    'Días naturales. n = lesiones con fechas fiables. ' + (set == 'finalizadas' ? 'El tiempo hasta el alta va desde el inicio hasta el alta, solo en lesiones finalizadas.' : 'El tiempo hasta el alta solo existe en lesiones finalizadas.'));
  // por tipo
  const m = INFC_DMET.some(x => x[0] == U.dmet) ? U.dmet : 'baja';
  const ce = (s, n) => s.n ? `${inuDias(s.media)} <small class="mut">n=${s.n}</small>` : '—';
  const pt = d.porTipo.map(t => [esc(t.k), inuN(t.lesiones), inuN(t.todas[m].n), ce(t.finalizadas[m]), ce(t.abiertas[m]), inuDias(t.todas[m].mediana)]);
  h += infcBlk(R, 'dur-tipo', 'Duración por tipo de lesión',
    inuSeg('infdmet', INFC_DMET, m, 'Tipo de duración')
    + (pt.length ? infcTab([{ t: 'Tipo' }, { t: 'Lesiones', num: 1 }, { t: 'Con fechas fiables', num: 1 }, { t: 'Media finalizadas', num: 1 }, { t: 'Media abiertas', num: 1 }, { t: 'Mediana (todas)', num: 1 }], pt) : inuVacio('Sin lesiones', '')),
    'Media y mediana en días naturales. Las finalizadas y las abiertas se separan porque las abiertas siguen creciendo.');
  // por paciente
  const rows = R.pacientes.map(p => {
    const f = p.lesionesFiables > 0;
    return { paciente: p.nombre, lesiones: p.lesiones, baja: p.baja, seg: p.seguimiento, alta: p.alta, rec: p.recaidas, ac: f ? p.acumulado.abierto : null, ef: f ? p.efectivo.abierto : null, co: f ? p.efectivo.coincidentes : null, hasta: p.duracionFinalizadas.hastaAlta.media };
  });
  const cols = [{ k: 'paciente', t: 'Paciente', f: r => esc(r.paciente) }, { k: 'lesiones', t: 'Lesiones', num: 1, f: r => inuN(r.lesiones) }, { k: 'baja', t: 'En baja', num: 1, f: r => inuN(r.baja) },
    { k: 'seg', t: 'En seguim.', num: 1, f: r => inuN(r.seg) }, { k: 'alta', t: 'Alta', num: 1, f: r => inuN(r.alta) }, { k: 'rec', t: 'Recaídas', num: 1, f: r => inuN(r.rec) },
    { k: 'ac', t: 'Días acum.*', num: 1, f: r => inuN(r.ac) }, { k: 'ef', t: 'Días efect.*', num: 1, f: r => inuN(r.ef) }, { k: 'co', t: 'Coinc.*', num: 1, f: r => inuN(r.co) }, { k: 'hasta', t: 'Hasta el alta (media)', num: 1, f: r => inuDias(r.hasta) }];
  h += infcBlk(R, 'dur-pac', 'Por paciente',
    infcFoldH('dur-pac', `Tabla por paciente (${rows.length})`, () => inuTabla('dur-pac', cols, rows, U.sort)),
    'Toca el título de una columna para ordenar. Días acumulados, efectivos y coincidentes del proceso abierto (baja + seguimiento). Un guion significa que no se puede calcular (por ejemplo, un paciente sin lesiones). * ' + INFC_AST);
  return h;
}

// ---- Pestaña Tests ----
const infcTes = R => cmtColHTML(R);   // (07j) el mismo motor y los mismos componentes que Comparativas, sobre la población del resultado elegido

// ---- Configuración (plegable) y salida ----
function infcRazon() {
  const C = INF.col, S = infSeleccion(C);
  return C.modo == 'grupos' && !C.grupos.length ? 'Elige uno o varios grupos.' : C.modo == 'manual' && !C.manual.length ? 'Marca al menos un paciente.' : S.nBase ? 'Ninguno cumple el filtro de actividad.' : 'Aún no hay pacientes. Créalos en la pestaña Pacientes.';
}
function infcResumenLinea() {
  const C = INF.col, S = infSeleccion(C), A = infActividades(), n = S.pacientes.length;
  const act = C.act.k.map(k => (A.find(x => x.k == k) || { n: k }).n).concat(C.act.sin ? ['Sin actividad'] : []);
  const grp = C.modo == 'grupos' ? (st.groups || []).filter(g => C.grupos.includes(g.id)).map(g => g.name) : [];
  const agr = INF_AGR.find(x => x[0] == C.agr);
  const it = [['Pacientes', n ? String(n) : 'ninguno']];
  if (C.modo == 'grupos') it.push(['Grupos', grp.length ? grp.join(', ') : 'ninguno']); else if (C.modo == 'manual') it.push(['Selección', 'manual']);
  it.push(['Actividad', act.length ? act.join(', ') : 'todas'], ['Periodo', infPeriodoTxt(C.per)], ['Agrupación', agr ? agr[1] : 'Sin agrupar']);
  return `<div class="infcs">${it.map(([k, v]) => `<div><span class="mut">${esc(k)}</span><b>${esc(v)}</b></div>`).join('')}</div>`;
}
function infcCfgHTML() {
  const o = INF.cui.cfg;
  return `<div class="card infcfgc"><button class="inufh${o ? ' open' : ''}" data-a="infcfg" aria-expanded="${o}"><b>Configuración del análisis</b>${ic('chev', 16)}</button>${o ? '' : infcResumenLinea()}</div>`
    + (o ? infSelHTML('col') + infActHTML('col') + infPerHTML('col') + infAgrHTML() + infResHTML('col') : '');
}
// Resultado que se está viendo (el cubo elegido o, si ya no existe, el total global). Lo usan la pantalla y los selectores de Tests (07j) para trabajar sobre la MISMA población
const infcCubo = M => { const b = M.agrupacion.cubos.find(x => x.clave === INF.cui.sel); return b ? b.R : M.global; };
function infcSalida(M) {
  if (!M.ok) return `<div class="card">${inuAviso('No se calculan resultados: ' + esc(M.aviso), 'mal')}</div>`;
  if (!M.seleccion.n) return `<div class="card">${inuVacio('Ningún paciente incluido', esc(infcRazon()))}</div>`;
  const U = INF.cui, G = M.agrupacion, b = G.cubos.find(x => x.clave === U.sel) || null, R = infcCubo(M);   // si el resultado elegido ya no existe: total global (sin tocar el estado)
  let sel = '';
  if (G.cubos.length) sel = `<div class="card inusel"><label class="lb">Resultados de<select data-inf="csel" data-w="col"><option value="">Total global · ${infNPac(M.seleccion.n)}</option>${G.cubos.map(x => `<option value="${esc(x.clave)}" ${b && b.clave === x.clave ? 'selected' : ''}>${esc(x.nombre)} · ${x.n}</option>`).join('')}</select></label>`
    + (G.solapados ? '<p class="mut inunota">* Los subtotales pueden contener pacientes compartidos entre grupos; el total global cuenta cada paciente una sola vez y no es la suma de los subtotales.</p>' : '') + '</div>';
  const tab = INFC_TABS.some(t => t[0] == U.tab) ? U.tab : 'res';
  const cab = `<div class="inucab"><b>${b ? esc(b.nombre) : 'Total global'}</b><span class="mut">${infNPac(R.poblacion.pacientes)} · ${esc(infPeriodoTxt(INF.col.per))}</span></div>`;
  const cuerpo = { res: infcRes, les: infcLes, dur: infcDur, tes: infcTes }[tab](R);
  return sel + cab + inuTabs(INFC_TABS, tab) + `<div class="inupan" data-panel="${tab}">${cuerpo}</div>`;
}
function infCol() {
  const M = inmResultados(INF.col, today());   // una sola vez por pintado: todo lo que se ve sale de este resultado
  return infCab('Informes colectivos') + `<div id="infc"><div id="infc-cfg">${infcCfgHTML()}</div><div id="infc-out">${infcSalida(M)}</div></div>${infPend('col')}`;
}
// repintados parciales (no pierden la posición ni el foco): la salida, o la configuración
function infcRepinta() {
  const el = $('#infc-out');
  if (!el) return;
  el.innerHTML = infcSalida(inmResultados(INF.col, today()));
  const dt = $('#infc-det');
  if (dt && dt.scrollIntoView) dt.scrollIntoView({ block: 'nearest' });
}
function infcRepintaCfg() { const el = $('#infc-cfg'); if (el) el.innerHTML = infcCfgHTML(); }

// ---- Acciones (data-a="inf…"); las llama infAccion (07c) ----
function infcAccion(a, b) {
  const U = INF.cui, v = b.dataset.v;
  if (a == 'infcfg') { U.cfg = !U.cfg; infcRepintaCfg(); return true; }
  if (a == 'inftab') { if (INFC_TABS.some(t => t[0] == v)) { U.tab = v; U.det = null; infcRepinta(); } return true; }
  if (a == 'inffold') { const id = b.dataset.id; U.folds[id] = !infcFold(id); infcRepinta(); return true; }
  if (a == 'infdet') {
    const d = { b: b.dataset.b, f: b.dataset.f, k: b.dataset.k };
    U.det = U.det && U.det.b == d.b && U.det.f == d.f && U.det.k == d.k ? null : d;   // tocar otra vez la misma fila cierra la lista
    infcRepinta(); return true;
  }
  if (a == 'infdetx') { U.det = null; infcRepinta(); return true; }
  if (a == 'infdset') { if (INFC_DSET.some(x => x[0] == v)) { U.dset = v; infcRepinta(); } return true; }
  if (a == 'infdmet') { if (INFC_DMET.some(x => x[0] == v)) { U.dmet = v; infcRepinta(); } return true; }
  if (a == 'infsort') { const k = b.dataset.k; U.sort = U.sort.k == k ? { k, dir: -U.sort.dir } : { k, dir: k == 'paciente' ? 1 : -1 }; infcRepinta(); return true; }
  return false;
}
