// Informes · INDIVIDUALES (bloque 4), parte 2: PANTALLA. Estado transitorio (INF.ind), configuración, vista previa y acciones.
// La configuración es de cada paciente (INF.ind.cfg[idPaciente]) y vive SOLO en memoria: no se guarda en IndexedDB, localStorage ni Drive, y no se sincroniza.
// Pintar es una LECTURA: nada de lo que hace render() (ni la vista previa de los gestos) escribe en INF, en st ni en el almacenamiento; la configuración se crea únicamente al tocar un control.
// La vista previa sale de infiInforme() (07g, representación estructurada); aquí solo se convierte en HTML. Todo texto de los registros se escapa con esc().
// Registro de presentación INFI_VISTA: por id de apartado (el mismo que INFI_SEC) → { disp(x): resumen de lo disponible, cfg(x): ajustes dentro de la configuración, ver(sec, R, c): vista previa }.

// ---- Estado y acceso a la configuración ----
const infiCfgR = id => (INF.ind.cfg && INF.ind.cfg[id]) || infiCfgDef();                      // LECTURA (no crea nada)
const infiCfgW = id => { INF.ind.cfg = INF.ind.cfg || {}; return INF.ind.cfg[id] || (INF.ind.cfg[id] = infiCfgDef()); };   // ESCRITURA (solo desde una acción)
const infiRepinta = () => { const y = window.scrollY; render(); window.scrollTo(0, y); };

const infiN = (n, s, p) => `${n} ${n == 1 ? s : p}`;
const infiMot = M => (M || []).map(m => INFC_MOT[m] || m).join(', ');
const infiFechaTxt = d => d ? esc(fmtD(d)) : '—';
const infiKv = (k, v) => v === '' || v == null ? '' : `<div class="infikv"><span class="mut">${esc(k)}</span><span>${v}</span></div>`;
const infiDias = n => inuOk(n) ? infiN(n, 'día', 'días') : '—';
const infiVal = (z, v) => esc(prVal(z, v));
const infiCambio = (z, d) => d == null ? '' : (d > 0 ? '+' : d < 0 ? '−' : '') + prFn(Math.abs(d)) + (z.t == 'eva' ? '' : z.u ? ' ' + z.u : '');
const infiTxt = t => esc(t).replace(/\n/g, '<br>');
const infiChk = (d, on, extra, lbl, sub) => `<label class="li infr infic"><input type="checkbox" data-inf="${d}" ${extra || ''} ${on ? 'checked' : ''}><span class="t"><b>${lbl}</b>${sub ? `<span class="mut infs">${sub}</span>` : ''}</span></label>`;
const infiBulk = (t, extra) => `<div class="row infibk"><button class="chip" data-a="infibulk" data-t="${t}" data-v="1" ${extra || ''}>Seleccionar visibles</button><button class="chip" data-a="infibulk" data-t="${t}" data-v="0" ${extra || ''}>Quitar visibles</button></div>`;
const infiChip = (a, v, on, txt) => `<button class="chip ${on ? 'on' : ''}" data-a="${a}" data-v="${esc(v)}" aria-pressed="${on}">${txt}</button>`;

// ---- Gráfica de una variable (reutiliza el dibujo de Progreso; el estado de Progreso se restaura SIEMPRE) ----
function infiGrafico(c, z) {
  const old = prg;
  try {
    prg = { c: c.id, t: 'lin', les: '', ori: '', k: z.t, d: z.id, xk: 'fecha', xd: '' };
    const P = prPuntos([z], c, 'fecha', z), svg = prSVG(c, [z], P);
    if (!svg) return '';
    const leg = (P.G || []).length > 1 ? `<div class="prleg">${P.G.map((g, i) => `<span class="prlg"><i style="background:${PR_COL[i % PR_COL.length]}"></i>${esc(g)}</span>`).join('')}</div>` : '';
    return `<div class="infigr">${leg}${svg}</div>`;
  } finally { prg = old; }
}

// ================= APARTADOS: presentación =================
const infiLesTxt = f => esc(f.name || 'Lesión sin nombre') + (f.opened ? ` <span class="mut">· desde ${esc(fmtC(f.opened) || f.opened)}</span>` : '');

const INFI_VISTA = {
  resumen: {
    disp: x => x.sel.length ? infiN(x.sel.length, 'lesión', 'lesiones') : '',
    cfg: x => `<p class="mut infn">${x.sel.length ? `Incluye ${infiN(x.sel.length, 'lesión', 'lesiones')} de las seleccionadas arriba.` : 'No hay lesiones seleccionadas.'}</p>`,
    ver: s => s.lesiones.map(l => {
      const e = lesDef(l.estado), dur = l.dur;
      const duracion = l.fiable ? infiKv('Duración del proceso', infiDias(dur.crono)) + infiKv('En Baja', infiDias(dur.baja)) + infiKv('En seguimiento', infiDias(dur.seg))
        : infiKv('Duración y días por estado', `<span class="mut">No se pueden calcular: ${esc(infiMot(l.motivos))}</span>`);
      const grav = l.abierta ? infiKv('Gravedad', '<span class="mut">Se calcula al dar el alta</span>')
        : l.gravedad ? infiKv('Gravedad', `${esc(l.gravedad)} <span class="mut">(${infiDias(l.gravedadBaja)} en Baja)</span>`)
          : infiKv('Gravedad', `<span class="mut">No se puede calcular: ${esc(infiMot(l.motivos))}</span>`);
      const rec = l.recaida ? infiKv('Recaída', l.recaida.de ? `de «${esc(l.recaida.de.nombre)}»${l.recaida.de.opened ? ' (' + esc(fmtD(l.recaida.de.opened)) + ')' : ''}` : 'Marcada como recaída, sin lesión anterior indicada') : '';
      return `<div class="infil" data-les="${esc(l.id)}"><div class="infilh"><b>${esc(l.nombre)}</b><span class="infiest" style="--c:${e ? e.c : '#888'}">${esc(l.estadoN)}</span></div>
${infiKv('Diagnóstico', esc(l.dx))}${infiKv('Inicio', l.opened ? infiFechaTxt(l.opened) : '<span class="mut">Sin fecha</span>')}${l.closed ? infiKv('Alta', infiFechaTxt(l.closed)) : ''}
${infiKv('Zona', esc(l.zonas.join(', ')))}${l.zonas.length ? infiKv('Lateralidad', esc(l.lado)) : ''}${infiKv('Tipo', esc(l.tipo))}${infiKv('Acción o mecanismo', esc(l.accion))}${infiKv('Contacto', esc(l.contacto))}${infiKv('Momento', esc(l.momento))}
${duracion}${grav}${rec}</div>`;
    }).join('')
  },

  historial: {
    disp: x => x.sel.length ? infiN(x.sel.length, 'lesión', 'lesiones') : '',
    cfg: x => `<p class="mut infn">${x.sel.length ? `Muestra ${infiN(x.sel.length, 'lesión', 'lesiones')} con su estado y duración, y el resumen individual.` : 'No hay lesiones seleccionadas.'}</p>`,
    ver: s => {
      const r = s.resumen, ok = r.fiables > 0, d = v => ok ? inuDias(v) : '—';
      const k = inuKpis([
        { t: 'Lesiones', v: String(r.lesiones), s: `${r.baja} en baja · ${r.seguimiento} en seguimiento · ${r.alta} de alta` },
        { t: 'Recaídas', v: String(r.recaidas) },
        { t: 'Días en Baja (acumulados)', v: d(r.acumulado.baja), s: 'suma de cada lesión' },
        { t: 'Días en Baja (efectivos)', v: d(r.efectivo.baja), s: 'días naturales, sin repetir' },
        { t: 'Días en seguimiento (acumulados)', v: d(r.acumulado.seg), s: 'suma de cada lesión' },
        { t: 'Días en seguimiento (efectivos)', v: d(r.efectivo.seg), s: 'días naturales, sin repetir' }]);
      const av = r.noFiables ? inuAviso(`${infiN(r.noFiables, 'lesión no entra', 'lesiones no entran')} en los días ni en la gravedad por no tener fechas fiables; sí cuentan en los recuentos.`, 'mut') : '';
      const niv = r.gravedad.niveles.filter(n => n[1] > 0), gr = niv.length || r.gravedad.abiertas || r.gravedad.sinCalcular
        ? `<div class="infib"><b class="infsub">Gravedad (lesiones con alta)</b>${niv.length ? inuBars(niv.map(n => [n[0], n[1]])) : ''}${r.gravedad.abiertas ? `<p class="mut infn">${infiN(r.gravedad.abiertas, 'lesión abierta', 'lesiones abiertas')}: sin gravedad definitiva.</p>` : ''}${r.gravedad.sinCalcular ? `<p class="mut infn">${infiN(r.gravedad.sinCalcular, 'alta', 'altas')} sin gravedad calculable por fechas no fiables.</p>` : ''}</div>` : '';
      const fin = r.duracionFinalizadas, fb = fin.baja;
      const fn = fb && fb.n ? `<p class="infn">Lesiones finalizadas con fechas fiables: <b>${fb.n}</b>. Días en Baja: media ${inuDias(fb.media)} · mediana ${inuDias(fb.mediana)} · mínimo ${inuDias(fb.min)} · máximo ${inuDias(fb.max)}.</p>` : '';
      const filas = s.filas.map(f => {
        const e = lesDef(f.estado), dur = f.dur ? `${infiDias(f.dur.baja)} en Baja · ${infiDias(f.dur.seg)} en seguimiento` : `<span class="mut">no calculable (${esc(infiMot(f.motivos))})</span>`;
        return `<div class="li infih"><span class="inupt" style="background:${e ? e.c : '#888'}"></span><div class="t"><b>${esc(f.nombre)}${f.rel ? ' <span class="infrec">recaída</span>' : ''}</b><span class="mut infs">${esc(f.estadoN)} · ${f.opened ? 'inicio ' + esc(fmtD(f.opened)) : 'sin fecha de inicio'}${f.closed ? ' · alta ' + esc(fmtD(f.closed)) : ''}</span><span class="infs">${dur}${f.gravedad ? ' · gravedad ' + esc(f.gravedad) : ''}</span></div></div>`;
      }).join('');
      return `${k}${av}<div class="lst infih-l">${filas}</div>${fn}${gr}<ul class="infnotas mut">${s.notas.map(n => `<li>${esc(n)}</li>`).join('')}</ul>`;
    }
  },

  evolucion: {
    disp: x => x.vars.length ? infiN(x.vars.length, 'variable', 'variables') : '',
    cfg: (x, c) => {
      if (!x.vars.length) return `<p class="mut infn">${x.sel.length ? 'No hay dolor ni mediciones registrados en las anotaciones de las lesiones y el periodo elegidos.' : 'Elige al menos una lesión: el dolor y las mediciones salen de sus anotaciones.'}</p>`;
      return `<p class="mut infn">Elige qué variables aparecen. Cada una se dibuja con su propia unidad; nunca se mezclan.</p>${infiBulk('ev')}<div class="lst">${x.vars.map(z => infiChk('i:ev', x.cfg.ev.vars.includes(z.id), `data-id="${esc(z.id)}"`, esc(prTit(z)), infiN(z.p.length, 'registro', 'registros'))).join('')}</div>`;
    },
    ver: (s, R, c) => s.variables.map(v => {
      const filas = v.grupos.map(g => `<div class="li infih"><div class="t"><b>${g.lesN ? esc(g.lesN) : 'Sin lesión'}</b><span class="infs">${infiN(g.n, 'registro', 'registros')} · primero ${infiVal(v.z, g.inicial.v)} (${esc(fmtD(g.inicial.d))}) · último ${infiVal(v.z, g.ultimo.v)} (${esc(fmtD(g.ultimo.d))})${g.cambio == null ? '' : ` · cambio ${esc(infiCambio(v.z, g.cambio))}`}</span></div></div>`).join('');
      return `<div class="infev" data-var="${esc(v.id)}"><b class="infsub">${esc(v.titulo)}</b>${infiGrafico(c, v.z)}<div class="lst">${filas}</div></div>`;
    }).join('') + '<div id="prread" class="prread mut" aria-live="polite">Toca un punto para ver su valor.</div><p class="mut infn">Los cambios son la diferencia entre el último y el primer valor de la misma variable y la misma lesión. No se interpretan.</p>'
  },

  anotaciones: {
    disp: x => x.anots.length ? infiN(x.anots.length, 'anotación', 'anotaciones') : '',
    cfg: x => {
      if (!x.anots.length) return `<p class="mut infn">${x.sel.length ? 'No hay anotaciones en las lesiones y el periodo elegidos.' : 'Elige al menos una lesión: las anotaciones son suyas.'}</p>`;
      const T = x.cfg.an.tipos, vis = infiAnVisibles(x);
      return `<p class="mut infn">Solo aparece lo que marques. Las anotaciones fijadas no se incluyen solas. Revisa el texto: es información clínica del paciente.</p>
<div class="row">${infiChip('infian', '', !T.length, 'Todos los tipos')}${FTY.map(t => infiChip('infian', t, T.includes(t), esc(t))).join('')}</div>${infiBulk('an')}
<div class="lst infan">${vis.map(a => infiChk('i:an', x.cfg.an.ids.includes(a.id), `data-id="${esc(a.id)}"`, `${esc(fmtD(a.date))} · ${esc(a.tipo)}${a.fijada ? ' · fijada' : ''}`, `${esc(a.lesN)}${a.eva != null ? ' · EVA ' + prFn(a.eva) + '/10' : ''}${a.texto ? ' · ' + esc(a.texto.length > 90 ? a.texto.slice(0, 90) + '…' : a.texto) : ''}`)).join('') || '<div class="li mut">Ninguna anotación de ese tipo.</div>'}</div>`;
    },
    ver: s => `<div class="lst">${s.anotaciones.map(a => `<div class="infan1"><div class="infilh"><b>${esc(fmtD(a.date))}</b><span class="mut">${esc(a.tipo)} · ${esc(a.les)}</span></div>${a.eva != null ? `<div>Dolor (EVA): <b>${esc(prFn(a.eva))}/10</b></div>` : ''}${a.meds.map(m => `<div>${esc(m.l || m.k)}${m.s ? ' ' + esc(m.s) : ''}: <b>${esc(prFn(m.v))}${m.u ? ' ' + esc(m.u) : ''}</b></div>`).join('')}${a.texto ? `<p class="infix">${infiTxt(a.texto)}</p>` : ''}</div>`).join('')}</div>`
  },

  objetivos: {
    disp: x => { const n = x.sel.reduce((s, f) => s + objLista(f).length, 0); return n ? infiN(n, 'objetivo', 'objetivos') : ''; },
    cfg: x => { const n = x.sel.filter(f => objLista(f).length).length; return `<p class="mut infn">${n ? `Se incluyen los objetivos de ${infiN(n, 'lesión', 'lesiones')}. Las lesiones sin objetivos no aparecen.` : 'Las lesiones elegidas no tienen objetivos.'}</p>`; },
    ver: s => s.lesiones.map(l => `<div class="infil"><div class="infilh"><b>${esc(l.nombre)}</b><span class="mut">${l.cumplidos} de ${l.total} cumplidos</span></div>${l.objetivos.map(o => `<div class="objr${o.cumplido ? ' ok' : ''} infob"><span class="objt">${o.cumplido ? '✓ ' : '○ '}${esc(o.texto)}${o.fecha ? ` <span class="mut objd">${esc(fmtD(o.fecha))}</span>` : ''}</span></div>`).join('')}</div>`).join('')
  },

  tests: {
    disp: x => { const p = []; if (x.tests.length) p.push(infiN(x.tests.length, 'registro', 'registros')); if (x.idx.length) p.push(infiN(x.idx.length, 'índice de sesión', 'índices de sesión')); return p.join(' · '); },
    cfg: x => {
      if (!x.tests.length && !x.idx.length) return '<p class="mut infn">No hay tests guardados en el periodo elegido.</p>';
      const K = x.cfg.ts.kinds, vis = infiTsVisibles(x), vix = infiIdxVisibles(x);
      return `<p class="mut infn">Resultados de este paciente tal como se guardaron. No se comparan con otros pacientes.</p><div class="row">${infiChip('infiats', '', !K.length, 'Todos')}${Object.keys(TESTREG).map(k => infiChip('infiats', k, K.includes(k), esc(TESTREG[k].n))).join('')}</div>
${vis.length ? `<b class="infsub">Intentos y registros</b>${infiBulk('ts')}<div class="lst">${vis.map(t => infiChk('i:ts', x.cfg.ts.ids.includes(t.id), `data-id="${esc(t.id)}"`, `${esc(fmtD(t.date))} · ${esc(t.test)}`, esc(t.origen))).join('')}</div>` : ''}
${vix.length ? `<b class="infsub">Índices calculados por sesión</b><p class="mut infn">Índice de elasticidad (IE) e índice de utilización de brazos (IUB): se calculan con el mejor salto de cada modalidad de un día, no son intentos individuales. Solo aparecen los que se pueden calcular, separados por día y por procedencia.</p>${infiBulk('tsx')}<div class="lst">${vix.map(i => infiChk('i:tsx', x.cfg.ts.idx.includes(i.id), `data-id="${esc(i.id)}"`, `${esc(fmtD(i.date))} · ${esc(i.indice)}: ${esc(prFn(i.valor))}${i.unidad ? ' ' + esc(i.unidad) : ''}`, esc(i.origen))).join('')}</div>` : ''}`;
    },
    ver: s => {
      const R = s.registros.map(r => `<div class="infil"><div class="infilh"><b>${esc(r.test)} · ${esc(fmtD(r.date))}</b><span class="mut">${esc(r.origen)}</span></div>${r.variables.length ? r.variables.map(v => `<div class="infir"><span class="n">${esc(v.variable)}</span><span class="v">${esc(prFn(v.valor))}</span><span class="u">${v.unidad ? esc(v.unidad) : 'sin unidad'}</span><span class="o mut">${esc(v.protocolo)}</span></div>`).join('') : '<p class="mut infn">Este registro no tiene resultados calculables.</p>'}</div>`).join('');
      const I = s.indices.length ? `<div class="infil infidx"><div class="infilh"><b>Índices calculados por sesión</b><span class="mut">No son intentos individuales</span></div>${s.indices.map(i => `<div class="infir infixr"><span class="f">${esc(fmtD(i.date))}</span><span class="n">${esc(i.indice)}</span><span class="v">${esc(prFn(i.valor))}</span><span class="u">${i.unidad ? esc(i.unidad) : 'sin unidad'}</span><span class="o mut">${esc(i.origen)}</span></div>`).join('')}<p class="mut infn">Se calculan con el mejor salto de cada modalidad del día y de la misma procedencia (evaluación general o una lesión concreta); nunca mezclan lesiones distintas.</p></div>` : '';
      return R + I;
    }
  },

  ejercicio: {
    disp: x => { const n = x.ej.plans.length + x.ej.weeks.length; return n ? infiN(n, 'rutina o plan', 'rutinas y planes') : ''; },
    cfg: x => {
      const E = x.ej;
      if (!E.plans.length && !E.weeks.length) return '<p class="mut infn">No hay rutinas ni planes asignados en el periodo elegido.</p>';
      const fila = (p, k, on) => infiChk('i:ej', on, `data-k="${k}" data-id="${esc(p.id)}"`, esc(p.name), `${esc(k == 'week' && p.fin != p.date ? fmtC(p.date) + ' – ' + fmtD(p.fin) : fmtD(p.date))} · ${k == 'week' ? infiN(p.dias, 'día', 'días') + ' · ' : ''}${infiN(p.n, 'ejercicio', 'ejercicios')}${p.les ? ' · Lesión: ' + esc(p.lnom) : ''}`);
      // PR 5C: un botón por lesión con rutinas vinculadas en el periodo; SUMA esas rutinas a lo ya elegido (no quita nada y nunca se marcan solas)
      const LV = {}; E.plans.forEach(p => { if (p.les) (LV[p.les] = LV[p.les] || { nom: p.lnom, n: 0 }).n++; });
      const vin = Object.keys(LV).map(k => `<button class="chip" data-a="infibulk" data-t="planles" data-les="${esc(k)}" data-v="1">Elegir las vinculadas a «${esc(LV[k].nom)}» (${LV[k].n})</button>`).join('');
      return `<p class="mut infn">Aquí se elige lo <b>prescrito</b> (asignado). Fisio-OS no guarda el entrenamiento realizado.</p>
${E.plans.length ? `<b class="infsub">Rutinas asignadas</b>${infiBulk('plan')}${vin ? `<div class="row infibk">${vin}</div>` : ''}<div class="lst">${E.plans.map(p => fila(p, 'plan', x.cfg.ej.plans.includes(p.id))).join('')}</div>` : ''}
${E.weeks.length ? `<b class="infsub">Planes semanales</b>${infiBulk('week')}<div class="lst">${E.weeks.map(p => fila(p, 'week', x.cfg.ej.weeks.includes(p.id))).join('')}</div>` : ''}`;
    },
    ver: s => {
      const items = I => I.map(i => `${i.cab ? `<b class="infsub">${esc(i.cab)}</b>` : ''}<div class="infit"><b>${i.num ? esc(i.num) + '. ' : ''}${esc(i.ejercicio)}</b>${i.dosis ? `<span>${esc(i.dosis)}</span>` : '<span class="mut">sin dosis escrita</span>'}${i.nota ? `<span class="mut">${infiTxt(i.nota)}</span>` : ''}</div>`).join('');
      return `<p class="infpresc"><b>Prescrito</b> · Es lo asignado al paciente. Fisio-OS no registra el entrenamiento realizado, así que no se puede saber si se cumplió.</p>`
        + s.rutinas.map(r => `<div class="infil"><div class="infilh"><b>${esc(r.nombre)}</b><span class="mut">Rutina · asignada ${esc(fmtD(r.date))}</span></div>${r.nota ? `<p class="mut infn">${infiTxt(r.nota)}</p>` : ''}${items(r.items) || '<p class="mut infn">Sin ejercicios.</p>'}</div>`).join('')
        + s.planes.map(w => `<div class="infil"><div class="infilh"><b>${esc(w.nombre)}</b><span class="mut">Plan semanal · días del periodo</span></div>${w.nota ? `<p class="mut infn">${infiTxt(w.nota)}</p>` : ''}${w.dias.map(d => `<b class="infsub">${esc(d.dia)}${d.nombre ? ' · ' + esc(d.nombre) : ''}</b>${items(d.items)}`).join('') || '<p class="mut infn">Sin ejercicios.</p>'}</div>`).join('');
    }
  }
};

// Listas visibles en la configuración (según el filtro por tipo / por test)
const infiAnVisibles = x => x.anots.filter(a => !x.cfg.an.tipos.length || x.cfg.an.tipos.includes(a.tipo));
const infiTsVisibles = x => x.tests.filter(t => !x.cfg.ts.kinds.length || x.cfg.ts.kinds.includes(t.kind));
const infiIdxVisibles = x => x.idx.filter(i => !x.cfg.ts.kinds.length || x.cfg.ts.kinds.includes(i.kind));

// ================= PANTALLA =================
function infiLesionesHTML(x) {
  const S = x.S, cfg = x.cfg, f = S.todas;
  if (!f.length) return `<div class="card"><b>Lesiones</b><p class="mut infn">Este paciente no tiene lesiones registradas. Los apartados que dependen de lesiones saldrán vacíos; los de rutinas y tests siguen disponibles.</p></div>`;
  const m = cfg.les.modo, seg = `<div class="segc" role="group" aria-label="Qué lesiones incluir">${INFI_TIPOS_LES.map(([k, t]) => `<button class="${m == k ? 'on' : ''}" data-a="infilm" data-v="${k}" aria-pressed="${m == k}">${t}</button>`).join('')}</div>`;
  const txt = f => `${esc(f.name || 'Lesión sin nombre')} · ${esc(lesNombre(f))}${f.opened ? ' · desde ' + esc(fmtC(f.opened) || f.opened) : ''}`;
  let cuerpo = '';
  if (m == 'una') cuerpo = S.incl.length ? `<label class="lb infb">Lesión<select data-inf="i:les1" aria-label="Lesión"><option value="">Elige una lesión…</option>${S.incl.map(l => `<option value="${esc(l.id)}" ${l.id === (cfg.les.ids || [])[0] ? 'selected' : ''}>${txt(l)}</option>`).join('')}</select></label>` : '';
  else if (m == 'varias') cuerpo = S.incl.length ? `<div class="row infibk"><button class="chip" data-a="infibulk" data-t="les" data-v="1">Todas</button><button class="chip" data-a="infibulk" data-t="les" data-v="0">Ninguna</button></div><div class="lst">${S.incl.map(l => infiChk('i:lesm', cfg.les.ids.includes(l.id), `data-id="${esc(l.id)}"`, esc(l.name || 'Lesión sin nombre'), `${esc(lesNombre(l))}${l.opened ? ' · desde ' + esc(fmtC(l.opened) || l.opened) : ''}`)).join('')}</div>` : '';
  const n = S.sel.length;
  const res = !S.ok ? 'Corrige el periodo para ver y elegir lesiones: lo que ya habías elegido se conserva.' : m == 'ninguna' ? 'No se incluye ninguna lesión.' : !S.incl.length ? 'Ninguna lesión empieza dentro del periodo elegido.' : m == 'una' && !n ? 'Elige una lesión.' : m == 'varias' && !n ? 'Marca al menos una lesión.' : `${infiN(n, 'lesión seleccionada', 'lesiones seleccionadas')} de ${S.todas.length}${S.incl.length != S.todas.length ? ` (${S.incl.length} empiezan en el periodo)` : ''}.`;
  return `<div class="card"><b>Lesiones</b><div class="infb">${seg}</div>${cuerpo}<p class="mut infn">${res}</p>${S.sinFecha.length ? inuAviso(`${infiN(S.sinFecha.length, 'lesión sin fecha de inicio real', 'lesiones sin fecha de inicio real')}: con un periodo elegido no se puede decidir si entra${S.sinFecha.length == 1 ? '' : 'n'}.`, 'mut') : ''}</div>`;
}

function infiPeriodoHTML(cfg) {
  const P = cfg.per, r = infPeriodo(P);
  const fechas = P.sin ? '' : `<div class="row infdt"><label class="lb">Desde<input type="date" data-inf="i:desde" value="${esc(P.desde)}" min="1900-01-01" max="2100-12-31"></label><label class="lb">Hasta<input type="date" data-inf="i:hasta" value="${esc(P.hasta)}" min="1900-01-01" max="2100-12-31"></label></div>`;
  return `<div class="card"><b>Periodo</b><label class="infsw"><input type="checkbox" data-inf="i:persin" ${P.sin ? 'checked' : ''}> Sin limitación temporal</label>${fechas}${r.aviso ? `<p class="infav ${r.ok ? 'mut' : 'mal'}" role="status">${esc(r.aviso)}</p>` : ''}<p class="mut infn">${esc(INFI_CRITERIO)}</p></div>`;
}

function infiApartadosHTML(x) {
  const cfg = x.cfg;
  const filas = INFI_SEC.map(s => {
    const V = INFI_VISTA[s.id], on = !!cfg.sec[s.id], ab = on && !s.pend && cfg.abre[s.id], disp = s.pend ? '' : V.disp(x);
    const estado = s.pend ? '<span class="infrec">Pendiente</span>' : `<span class="mut infs">${!x.S.ok ? 'periodo por corregir' : disp ? esc(disp) : 'sin datos'}</span>`;
    return `<div class="infap${on ? ' on' : ''}" data-sec="${s.id}"><div class="infaph"><label class="infapl"><input type="checkbox" data-inf="i:sec" data-id="${s.id}" ${on ? 'checked' : ''} ${s.pend ? 'disabled' : ''}><span class="t"><b>${esc(s.t)}</b><span class="mut infs">${esc(s.d)}</span>${estado}</span></label>
${on && !s.pend ? `<button class="infifh" data-a="infifold" data-id="${s.id}" aria-expanded="${!!ab}" aria-label="Ajustes de ${esc(s.t)}">${ic('chev', 16)}</button>` : ''}</div>
${s.pend ? `<p class="mut infn">${esc(s.pend)}</p>` : ''}${ab ? `<div class="infapb">${V.cfg(x)}</div>` : ''}</div>`;
  }).join('');
  return `<div class="card"><b>Apartados del informe</b><p class="mut infn">Marca los que quieras incluir. Lo que no marques no aparece en la vista previa. Despliega cada uno para elegir su contenido.</p><div class="infaps">${filas}</div></div>`;
}

function infiConfigHTML(c, cfg) {
  const x = infiFuentes(c, cfg);
  return infiLesionesHTML(x) + infiPeriodoHTML(cfg) + infiApartadosHTML(x) + `<div class="infiir"><button data-a="infivista" data-v="prev">Ver vista previa</button></div>`;
}

function infiPrevHTML(c, cfg) {
  const R = infiInforme(c, cfg), L = R.lesiones;
  if (!R.ok) return `<section class="card inublk infihead" data-bloque="infi-cabecera"><b class="inut">${esc(R.paciente.nombre || 'Paciente')}</b></section>${inuAviso('No se genera el informe: ' + esc(R.avisos[0] || 'el periodo no es válido') + ' Corrige las fechas en Configurar; lo que ya habías elegido se conserva.', 'mal')}`;
  const lesTxt = L.modo == 'ninguna' ? 'Sin lesiones' : L.seleccionadas.length ? L.seleccionadas.map(f => esc(f.nombre)).join(' · ') : 'Ninguna lesión seleccionada';
  let h = `<section class="card inublk infihead" data-bloque="infi-cabecera"><b class="inut">${esc(R.paciente.nombre || 'Paciente')}</b>${R.paciente.deporte ? `<span class="mut">${esc(R.paciente.deporte)}</span>` : ''}
<div class="infikv"><span class="mut">Periodo</span><span>${esc(R.periodo.txt)}</span></div><div class="infikv"><span class="mut">Lesiones</span><span>${lesTxt}</span></div><p class="mut inunota">${esc(R.criterios.join(' '))}</p></section>`;
  R.avisos.forEach(a => { h += inuAviso(esc(a), 'mut'); });
  const vacio = !R.secciones.length;
  R.secciones.forEach(s => { h += inuBloque('infi-' + s.id, s.titulo, INFI_VISTA[s.id].ver(s, R, c)); });
  if (vacio) h += inuVacio('No hay nada que enseñar', R.sinDatos.length || R.pendientes.length ? 'Los apartados marcados no tienen datos con la configuración actual.' : 'Marca algún apartado en la configuración.');
  if (R.sinDatos.length) h += `<p class="mut infn infisd">Sin datos con esta configuración, por eso no aparecen: ${R.sinDatos.map(s => esc(s.titulo)).join(', ')}.</p>`;
  R.pendientes.forEach(p => { h += `<p class="mut infn infisd"><b>${esc(p.titulo)}</b>: ${esc(p.motivo)}</p>`; });
  return h;
}

function infiPantalla() {
  const C = (st.clients || []).slice().sort((a, b) => String(a.name).localeCompare(String(b.name), 'es', { sensitivity: 'base' }));
  const c = C.find(y => y.id === INF.ind.id) || null, id = c ? c.id : '';
  let h = infCab('Informes individuales') + `<div class="card"><b>Paciente</b>${C.length
    ? `<label class="lb infb">Elige un paciente<select data-inf="ind"><option value="">Elige un paciente…</option>${C.map(y => `<option value="${esc(y.id)}" ${y.id === id ? 'selected' : ''}>${esc(y.name)}</option>`).join('')}</select></label>`
    : `${infVacio('ind', 'Aún no hay pacientes.')}<button data-a="tab" data-k="cli">Ir a Pacientes</button>`}</div>`;
  if (c) {
    const cfg = infiCfgR(c.id), v = INF.ind.vista == 'prev' ? 'prev' : 'cfg';
    h += `<div class="infiv">${inuSeg('infivista', [['cfg', 'Configurar'], ['prev', 'Vista previa']], v, 'Pantalla del informe')}</div>`;
    h += v == 'prev' ? infiPrevHTML(c, cfg) + `<div class="infiir"><button class="chip" data-a="infivista" data-v="cfg">${ic('chev', 14)} Volver a configurar</button></div>` : infiConfigHTML(c, cfg);
  }
  return h + infPend('ind');
}

// ================= ACCIONES Y CAMPOS =================
const infiToggle = (L, v, on) => { const k = L.indexOf(v); if (on && k < 0) L.push(v); else if (!on && k >= 0) L.splice(k, 1); };

// Botones (data-a="inf…"); devuelve true si era suyo
function infiAccion(a, b) {
  if (a.slice(0, 4) != 'infi') return false;
  const c = infiPac(INF.ind.id), v = b.dataset.v;
  if (!c) return true;
  if (a == 'infivista') { INF.ind.vista = v == 'prev' ? 'prev' : 'cfg'; render(); window.scrollTo(0, 0); return true; }
  const cfg = infiCfgW(c.id);
  if (a == 'infilm') {
    if (!INFI_TIPOS_LES.some(m => m[0] == v)) return true;
    cfg.les.modo = v;
    if (v == 'una') { const S = infiSeleccion(c, cfg); if (S.ok && !S.incl.some(f => f.id === (cfg.les.ids || [])[0])) cfg.les.ids = S.incl.length ? [S.incl[0].id] : []; }
    infiRepinta(); return true;
  }
  if (a == 'infifold') { cfg.abre[b.dataset.id] = !cfg.abre[b.dataset.id]; infiRepinta(); return true; }
  if (a == 'infian') { if (!v) cfg.an.tipos = []; else if (FTY.includes(v)) infiToggle(cfg.an.tipos, v, !cfg.an.tipos.includes(v)); infiRepinta(); return true; }
  if (a == 'infiats') { if (!v) cfg.ts.kinds = []; else if (TESTREG[v]) infiToggle(cfg.ts.kinds, v, !cfg.ts.kinds.includes(v)); infiRepinta(); return true; }
  if (a == 'infibulk') {
    const x = infiFuentes(c, cfg), t = b.dataset.t, on = v == '1';
    if (t == 'les') { if (on && !x.S.ok) return true; cfg.les.ids = on ? x.S.incl.map(f => f.id) : []; }   // con el periodo inválido no hay lista: no se pierde lo elegido
    else if (t == 'ev') x.vars.forEach(z => infiToggle(cfg.ev.vars, z.id, on));
    else if (t == 'an') infiAnVisibles(x).forEach(y => infiToggle(cfg.an.ids, y.id, on));
    else if (t == 'ts') infiTsVisibles(x).forEach(y => infiToggle(cfg.ts.ids, y.id, on));
    else if (t == 'tsx') infiIdxVisibles(x).forEach(y => infiToggle(cfg.ts.idx, y.id, on));
    else if (t == 'plan') x.ej.plans.forEach(y => infiToggle(cfg.ej.plans, y.id, on));
    else if (t == 'planles') x.ej.plans.filter(y => y.les && y.les == b.dataset.les).forEach(y => infiToggle(cfg.ej.plans, y.id, true));   // PR 5C: solo SUMA las vinculadas a esa lesión
    else if (t == 'week') x.ej.weeks.forEach(y => infiToggle(cfg.ej.weeks, y.id, on));
    infiRepinta(); return true;
  }
  return true;
}

// Campos (data-inf="i:…"); devuelve true si era suyo. Idempotente (se llama en input y en change).
function infiInput(t) {
  const d = t.dataset && t.dataset.inf;
  if (!d || d.slice(0, 2) != 'i:') return false;
  const c = infiPac(INF.ind.id);
  if (!c) return true;
  const cfg = infiCfgW(c.id), id = t.dataset.id;
  if (d == 'i:les1') cfg.les.ids = t.value ? [t.value] : [];
  else if (d == 'i:lesm') infiToggle(cfg.les.ids, id, t.checked);
  else if (d == 'i:persin') { if (cfg.per.sin === t.checked) return true; cfg.per.sin = t.checked; }
  else if (d == 'i:desde' || d == 'i:hasta') { const k = d == 'i:desde' ? 'desde' : 'hasta'; if (cfg.per[k] === t.value) return true; cfg.per[k] = t.value; }
  else if (d == 'i:sec') { if (!INFI_SEC.some(s => s.id == id && !s.pend)) return true; if (!!cfg.sec[id] === t.checked) return true; if (t.checked) { cfg.sec[id] = true; cfg.abre[id] = true; } else delete cfg.sec[id]; }
  else if (d == 'i:ev') infiToggle(cfg.ev.vars, id, t.checked);
  else if (d == 'i:an') infiToggle(cfg.an.ids, id, t.checked);
  else if (d == 'i:ts') infiToggle(cfg.ts.ids, id, t.checked);
  else if (d == 'i:tsx') infiToggle(cfg.ts.idx, id, t.checked);
  else if (d == 'i:ej') infiToggle(t.dataset.k == 'week' ? cfg.ej.weeks : cfg.ej.plans, id, t.checked);
  else return true;
  infiRepinta(); return true;
}
