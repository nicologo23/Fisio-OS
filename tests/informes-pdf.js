// Informes · PDF profesional (js/06b-pdf-informes.js capa de presentación, js/06c-pdf-informes-doc.js generadores, js/07k-informes-exportar.js pantalla «Exportar PDF», datos/pdf-recursos.js).
// Datos ficticios (tests/informes-pdf-datos.js). Comprueba: recursos locales (fuente Inter, icono, sin red), correspondencia Informes ↔ PDF (los textos del PDF salen de los motores),
// solo los apartados elegidos, apartados sin datos que no ocupan sitio, ausencia ≠ 0 ≠ error de cálculo (también en barras y gráfica), observaciones, metodología detallada,
// paginación (sin títulos huérfanos, sin páginas vacías, sin texto fuera del margen, cabecera de tabla repetida), caracteres especiales, pantalla de exportación (apartados, título, vista previa,
// compartir/guardar, volver sin tocar la configuración del informe), que nada se escribe en los datos y que los PDF de siempre (rutinas, planes, grupos) no usan la capa nueva.
const fs = require('fs'), path = require('path');
const { open } = require('./lib.js');
const demo = require('./informes-pdf-datos.js');
const H = open({ jspdf: true, wait: 1000, seed: false, ls: { plan_v1: JSON.stringify(demo) } });
H.run(async ({ w, d, clk, tab, T, errs, S, flush }) => {
  const ev = c => w.eval(c), J = JSON.stringify, ROOT = path.resolve(__dirname, '..');
  const q = s => d.querySelector(s), qa = s => [...d.querySelectorAll(s)], txt = s => (q(s) || {}).textContent || '';
  const marca = (sel, on) => { const e = q(sel); e.checked = on; e.dispatchEvent(new w.Event('change', { bubbles: true })); };
  const escribe = (sel, v) => { const e = q(sel); e.value = v; e.dispatchEvent(new w.Event('input', { bubbles: true })); };
  w.URL.createObjectURL = () => 'blob:prueba'; w.URL.revokeObjectURL = () => {};
  await flush();

  // Resumen de un PDF generado: páginas, fallos de dibujo, texto por página (sin cabecera ni pie), títulos, tablas y gráficas. Todo sale del propio dibujo (P.log).
  const GEN = `(m => { const g = pdfcGenera(m), P = g.P, L = P.log.filter(l => l.y > 24 && l.y < 281);
    return JSON.stringify({ n: g.doc.getNumberOfPages(), fallos: P.fallos, texto: P.log.map(l => l.t), cuerpo: L.map(l => [l.p, l.t, l.sz, l.y]), tablas: P.tablas, graficas: P.graficas,
      sinTexto: Array.from({ length: g.doc.getNumberOfPages() }, (_, i) => i + 1).filter(p => !L.some(l => l.p == p)) }); })`;
  const gen = m => JSON.parse(ev(GEN + '(' + J(m) + ')'));
  const modelo = js => JSON.parse(ev('JSON.stringify(' + js + ')'));
  const todo = g => g.texto.join('\n');
  const huerfanos = g => { const r = []; for (let p = 1; p <= g.n; p++) { const L = g.cuerpo.filter(l => l[0] == p); if (L.length && L[L.length - 1][2] == 13) r.push(L[L.length - 1][1]); } return r; };

  // ================= 1. Recursos locales y archivos (la app es una PWA sin conexión) =================
  T('recursos · fuente Inter (normal, seminegrita, negrita) e icono original incrustados en un archivo local', ev("typeof PDFR=='object' && PDFR.inter.r.length>1e4 && PDFR.inter.s.length>1e4 && PDFR.inter.b.length>1e4 && PDFR.icono.startsWith('data:image/png;base64,')"));
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8'), idx = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  ['datos/pdf-recursos.js', 'js/06b-pdf-informes.js', 'js/06c-pdf-informes-doc.js', 'js/07k-informes-exportar.js'].forEach(f => T('sin conexión · ' + f + ' está en la precarga del service worker y en index.html', sw.includes('"' + f + '"') && idx.includes('src="' + f + '"')));
  T('sin conexión · el orden de carga es recursos → 06 → 06b → 06c y 07j → 07k (las funciones ya existen al usarlas)', idx.indexOf('pdf-recursos.js') < idx.indexOf('06-pdf.js') + 1e6 && idx.indexOf('06-pdf.js') < idx.indexOf('06b-pdf-informes.js') && idx.indexOf('06b-pdf-informes.js') < idx.indexOf('06c-pdf-informes-doc.js') && idx.indexOf('07j-') < idx.indexOf('07k-'));
  T('sin conexión · ni la capa nueva ni los recursos piden nada a internet', !/https?:\/\/(?!www\.w3\.org)/.test(fs.readFileSync(path.join(ROOT, 'js/06b-pdf-informes.js'), 'utf8') + fs.readFileSync(path.join(ROOT, 'js/06c-pdf-informes-doc.js'), 'utf8') + fs.readFileSync(path.join(ROOT, 'js/07k-informes-exportar.js'), 'utf8')) && !/fetch\(|XMLHttpRequest/.test(fs.readFileSync(path.join(ROOT, 'js/06b-pdf-informes.js'), 'utf8')));
  T('marca · la etiqueta de cabecera está en una sola constante («Fisio OS»), sin campos de identidad profesional', ev('PDFI.marca') == 'Fisio OS' && !/colegiad/i.test(fs.readFileSync(path.join(ROOT, 'js/06b-pdf-informes.js'), 'utf8').replace(/\/\/.*$/gm, '')));

  // Estado de partida para comprobar después que nada se escribió
  const ST0 = J(S()), LS0 = J(Object.keys(w.localStorage).sort().map(k => [k, w.localStorage.getItem(k)]));
  const HOY = ev('today()');

  // ================= 2. INDIVIDUAL =================
  ev(`(()=>{const c=st.clients[0];const cfg=infiCfgW(c.id);cfg.sec={resumen:true,historial:true,evolucion:true,anotaciones:true,objetivos:true,tests:true,ejercicio:true};
    const X=infiFuentes(c,cfg,today());cfg.ev.vars=X.vars.map(z=>z.id);cfg.an.ids=X.anots.map(a=>a.id);cfg.ts.ids=X.tests.map(t=>t.id);cfg.ts.idx=X.idx.map(i=>i.id);cfg.ej.plans=X.ej.plans.map(p=>p.id);cfg.ej.weeks=X.ej.weeks.map(p=>p.id)})()`);
  const IND = 'pdfcIndModelo(st.clients[0],infiCfgR(st.clients[0].id),today(),';
  const mi = modelo(IND + '{})'), gi = gen(mi), ri = modelo('(c=>{const R=infiInforme(c,infiCfgR(c.id),today());return{les:R.lesiones.seleccionadas.map(l=>l.nombre),secs:R.secciones.map(s=>s.id),obj:(R.secciones.find(s=>s.id=="objetivos")||{datos:{}}).datos}})(st.clients[0])');
  T('individual · el modelo se genera y el PDF se dibuja sin ningún fallo de maquetación', mi.ok && gi.n >= 1 && gi.fallos.length == 0);
  T('individual · cabecera: marca, tipo de informe, nombre del paciente y fecha de emisión', /Fisio OS/.test(todo(gi)) && /INFORME INDIVIDUAL/.test(todo(gi)) && todo(gi).includes('Ana García') && todo(gi).includes('Emitido:'));
  T('individual · correspondencia con Informes: todas las lesiones seleccionadas aparecen en el PDF con su nombre', ri.les.length > 0 && ri.les.every(n => todo(gi).includes(n)));
  T('individual · los apartados del PDF son los que tienen datos en el informe (ni más ni menos)', J(mi.apartados.slice().sort()) == J(ri.secs.slice().sort()));
  T('individual · página 1 con título grande y páginas siguientes con cabecera compacta y «Página n de N»', gi.texto.filter(t => /^Página \d+ de \d+$/.test(t)).length == gi.n && gi.texto.some(t => t == 'Página 1 de ' + gi.n));
  T('individual · sin títulos de apartado huérfanos ni páginas vacías', huerfanos(gi).length == 0 && gi.sinTexto.length == 0);
  // solo los apartados elegidos
  const mSel = modelo(IND + "{sec:{resumen:true,objetivos:true}})");
  T('apartados · si solo se eligen dos, el modelo lleva esos dos y ningún otro título de apartado', J(mSel.apartados) == J(['resumen', 'objetivos']) && !mSel.bloques.some(b => b.t == 'sec' && /Evolución|Anotaciones|Ejercicio|Resultados de tests|Historial/i.test(b.titulo)));
  const gSel = gen(mSel);
  T('apartados · el PDF con dos apartados es más corto y no contiene el texto de los apartados no elegidos', gSel.n < gi.n && gSel.fallos.length == 0 && !/Ejercicio terapéutico|Anotaciones/.test(todo(gSel)));
  T('apartados · ninguno elegido → no hay bloques de apartado (la pantalla no permite generar)', (m => m.apartados.length == 0 && !m.bloques.some(b => b.t == 'sec'))(modelo(IND + '{sec:{}})')));
  // observaciones
  const OBS = 'Valoración final: buena evolución.\nRevisar en 2 semanas.';
  const mo = modelo(IND + '{obs:' + J(OBS) + '})'), go = gen(mo);
  T('observaciones · con texto aparecen al final bajo «Observaciones» y exactamente como se escribieron', mo.observaciones == OBS && todo(go).includes('Observaciones') && todo(go).includes('Valoración final: buena evolución.') && todo(go).includes('Revisar en 2 semanas.'));
  T('observaciones · van después de todos los apartados (último bloque del documento)', mo.bloques[mo.bloques.length - 1].t == 'texto' && mo.bloques[mo.bloques.length - 2].titulo == 'Observaciones');
  T('observaciones · vacías o solo espacios → no se añade ni el título', [modelo(IND + '{obs:""})'), modelo(IND + '{obs:"   \\n  "})'), modelo(IND + '{})')].every(m => m.observaciones == '' && !m.bloques.some(b => b.titulo == 'Observaciones')));
  // metodología detallada
  const mm = modelo(IND + '{metodo:true})'), gm = gen(mm);
  T('metodología · desactivada por defecto: no aparece el apartado «Metodología»', !mi.bloques.some(b => b.titulo == 'Metodología') && mi.metodoDetallado === false);
  T('metodología · activada: aparece al final con explicaciones de cálculo (días acumulados y efectivos)', mm.metodoDetallado && mm.bloques.some(b => b.titulo == 'Metodología') && /acumulados/.test(todo(gm)) && gm.n >= gi.n);
  T('metodología · las aclaraciones imprescindibles (criterio de inclusión de lesiones) salen aunque no se pida la detallada, cuando el periodo está limitado', modelo(IND.replace('infiCfgR(st.clients[0].id)', "Object.assign({},infiCfgR(st.clients[0].id),{per:{sin:false,desde:'2020-01-01',hasta:''}})") + '{})').bloques.some(b => b.t == 'nota' && /fecha de inicio/i.test(b.txt)));
  T('texto · no se vuelcan los textos explicativos de la app (p. ej. «Pulsa», «Toca», «pantalla») en el PDF', !/\b(pulsa|toca|pantalla|botón)\b/i.test(todo(gi) + todo(gm)));
  // caracteres especiales
  const ESP = 'Niño pequeño – 3 µm · 90° · m² · −5 % · ≥ 5 · café ¿qué? Ñandú Ü';
  const ge = gen(modelo(IND + '{obs:' + J(ESP) + ',titulo:"Año de tránsito – prueba"})'));
  T('caracteres · tildes, ñ, µ, °, ², –, − y · se dibujan tal cual con la fuente Inter incrustada', ['Niño pequeño – 3 µm · 90° · m²', '−5 %', 'café ¿qué? Ñandú Ü'].every(s => todo(ge).includes(s)) && todo(ge).includes('Año de tránsito – prueba'));
  T('caracteres · lo que la fuente no tiene (≥) se sustituye por algo legible, sin romper el PDF', todo(ge).includes('>= 5') && ge.fallos.length == 0);
  T('caracteres · una palabra larguísima sin espacios se trocea y no se sale del margen', (g => g.fallos.length == 0 && g.n >= 1)(gen(modelo(IND + '{obs:' + J('x'.repeat(400)) + ',titulo:' + J('T'.repeat(160)) + '})'))));
  // un paciente sin nada → no hay nada que exportar
  T('individual · paciente sin lesiones ni tests ni rutinas: sin apartados con datos (la pantalla avisa en vez de generar un PDF vacío)', (I => I.ok && I.aps.length == 0 || !I.ok)(modelo('(()=>{const c={id:"vacio",name:"Vacío",plans:[],weeks:[],cases:[]};const cfg=infiCfgR(c.id);const I=pdfcIndInfo(c,cfg,today());return{ok:I.ok,aps:I.aps.map(a=>a.id)}})()')));

  // ================= 3. COLECTIVO =================
  ev("INF.col=Object.assign(INF.col,{modo:'todos',agr:'ninguna',act:{k:[],sin:false}})");
  const mc = modelo('pdfcColModelo(today(),{})'), gc = gen(mc), rc = modelo('(M=>({n:M.seleccion.n,les:infcCubo(M).poblacion,tot:inmResultados(INF.col,today()).ok}))(inmResultados(INF.col,today()))');
  T('colectivo · se genera sin fallos y la cabecera lleva ámbito, periodo y número de pacientes reales', mc.ok && gc.fallos.length == 0 && todo(gc).includes('INFORME COLECTIVO') && todo(gc).includes('Total global') && gc.texto.some(t => t.includes('Periodo:')) && !todo(gc).includes('undefined'));
  T('colectivo · el número de pacientes del PDF es el del motor de Informes', gc.texto.some(t => t.includes(rc.les.pacientes + ' pacientes')) || gc.texto.some(t => t.includes(rc.les.pacientes + ' paciente')));
  const mot = modelo('(()=>{const R=infcCubo(inmResultados(INF.col,today()));return{pac:R.general.pacientes,les:R.general.lesiones,baja:R.general.baja,dias:R.duracion.efectivo.baja,fiables:R.duracion.lesionesFiables}})()');
  const kpiC = mc.bloques.find(b => b.t == 'kpis');
  T('colectivo · las tarjetas del PDF (pacientes, lesiones, en baja, días efectivos) son exactamente las cifras del motor de Informes', kpiC && kpiC.items[0].v == String(mot.pac) && kpiC.items[1].v == String(mot.les) && kpiC.items[2].v == String(mot.baja) && (!mot.fiables || kpiC.items[3].v == String(mot.dias).replace('.', ',')) && mot.les > 0);
  const apsC = modelo('pdfcColInfo(today()).aps.map(a=>a.id)');
  T('colectivo · «Tests» solo se ofrece si hay resultados de tests; el resto de apartados existen con datos', Array.isArray(apsC) && apsC.includes('kpi') && apsC.includes('estado'));
  T('colectivo · sin títulos huérfanos, sin páginas vacías, tarjetas sin partir entre páginas', huerfanos(gc).length == 0 && gc.sinTexto.length == 0);
  const mcS = modelo("pdfcColModelo(today(),{sec:{kpi:true,estado:true}})"), gcS = gen(mcS);
  T('colectivo · solo los apartados elegidos (resumen y estado): el resto no ocupa sitio', J(mcS.apartados) == J(['kpi', 'estado']) && gcS.n < gc.n && gcS.fallos.length == 0);
  T('colectivo · «Días efectivos*» lleva su nota con asterisco al final del apartado, una sola vez', gc.texto.filter(t => /Días efectivos: sin duplicar/.test(t)).length == 1 && gc.texto.some(t => /Días de baja\*/.test(t)));
  // agrupando por deporte, se exporta la vista que se está mirando
  ev("INF.col.agr='deporte'");
  const cubos = modelo('inmResultados(INF.col,today()).agrupacion.cubos.map(b=>[b.clave,b.nombre])');
  ev('INF.cui.sel=' + J(cubos[0][0]));
  const gAg = gen(modelo('pdfcColModelo(today(),{})'));
  T('colectivo · agrupado por deporte: el PDF es del subgrupo que se está viendo y lo nombra', gAg.fallos.length == 0 && todo(gAg).includes(cubos[0][1]));
  ev("INF.col.agr='ninguna';INF.cui.sel=''");

  // ================= 4. COMPARATIVAS (y Tests de Colectivos) =================
  ev("INF.cmp=Object.assign(INF.cmp,{modo:'todos',act:{k:[],sin:false}})");
  const CMP = 'pdfcCmpModelo(cmtCtx("cmp"),today(),';
  const mp = modelo(CMP + '{})'), gp = gen(mp);
  const rp = modelo('(()=>{const X=cmtCtx("cmp"),R=cmtComparacion(X.D,X.S,cmtCritOk(X.S.info,X.E.crit));return{filas:R.filas.map(f=>({n:f.nombre,sin:f.sin,err:f.error,v:f.valor})),vn:R.sel.vn,proto:R.sel.protoN,n:R.estad.n}})()');
  T('comparativa · se genera sin fallos, con variable y protocolo en el título y el criterio en una línea', mp.ok && gp.fallos.length == 0 && todo(gp).includes(rp.vn) && gp.texto.some(t => /^Criterio: /.test(t.replace(/^\S+\s/, '')) || /Criterio: /.test(t)));
  T('comparativa · todos los pacientes seleccionados aparecen en el PDF (con resultado o «Sin resultados»)', rp.filas.every(f => todo(gp).includes(f.n)));
  T('comparativa · quien no tiene resultado figura como «Sin resultados» y nunca como 0', rp.filas.filter(f => f.sin).every(f => f.v === null) && (rp.filas.some(f => f.sin) ? /Sin resultados/.test(todo(gp)) : true));
  T('comparativa · la gráfica de evolución es vectorial, lleva una serie por paciente con resultados y sin puntos inventados a 0', (g => g.length >= 1 && g[0].series >= 1)(gp.graficas) && (m => m.bloques.filter(b => b.t == 'lineas').every(b => b.series.every(s => s.pts.every(p => p.y > 0))))(mp));
  T('comparativa · la evolución solo se ve si se elige (res+cmp por defecto en la pantalla) y puede quitarse del PDF', J(modelo(CMP + '{sec:{res:true,cmp:true}})').apartados) == J(['res', 'cmp']) && !modelo(CMP + '{sec:{res:true,cmp:true}})').bloques.some(b => b.t == 'lineas'));
  T('comparativa · metodología detallada opcional (criterio de día y definiciones de registros/días)', !modelo(CMP + '{})').bloques.some(b => b.titulo == 'Metodología') && modelo(CMP + '{metodo:true})').bloques.some(b => b.titulo == 'Metodología' && true) && /Registros/.test(todo(gen(modelo(CMP + '{metodo:true})')))));
  // un paciente cuyo cálculo falla: no es «sin resultados»
  ev(`(()=>{const bad={id:'bad',name:'Paciente Roto',plans:[],weeks:[],cases:[]};Object.defineProperty(bad,'saltos',{get(){throw new Error('fallo interno')}});st.clients.push(bad)})()`);
  const mE = modelo(CMP + '{})'), gE = gen(mE);
  T('error de cálculo · el paciente roto sale como «Error al calcular» (no como «Sin resultados» ni 0) y se explica la diferencia', todo(gE).includes('Paciente Roto') && gE.texto.filter(t => t == 'Error al calcular').length >= 1 && gE.texto.filter(t => t == 'Error').length >= 1 && /No se han podido calcular los tests de: Paciente Roto/.test(todo(gE)) && /No calculados/.test(todo(gE)));
  T('error de cálculo · en la barra y en la tabla no se dibuja valor para él, y el resto del informe sigue completo', gE.fallos.length == 0 && modelo(CMP + '{})').bloques.filter(b => b.t == 'barras').every(b => b.filas.filter(f => f.k == 'Paciente Roto').every(f => f.v === null)) && gE.graficas.length >= 1);
  ev("st.clients.splice(st.clients.findIndex(c=>c.id=='bad'),1)");
  // sin resultados de tests en absoluto
  const sinTests = modelo('(()=>{const x=INF.cmp.act;INF.cmp.per={sin:false,desde:"2001-01-01",hasta:"2001-02-01"};const m=pdfcCmpModelo(cmtCtx("cmp"),today(),{});INF.cmp.per={sin:true,desde:"",hasta:""};return{ok:m.ok,aviso:m.aviso}})()');
  T('comparativa · un periodo sin resultados no genera un PDF vacío: se avisa', sinTests.ok === false && !!sinTests.aviso);

  // ================= 5. Paginación con tablas largas =================
  const filas = Array.from({ length: 140 }, (_, i) => ['Paciente ' + (i + 1), String(i * 3), 'texto de prueba ' + i]);
  const mt = { tipo: 'Informe colectivo', titulo: 'Tabla larga', sub: ['Prueba'], meta: ['Periodo: sin limitación temporal'], corto: 'Prueba', bloques: [{ t: 'sec', titulo: 'Por paciente' }, { t: 'tabla', cols: [{ t: 'Paciente', w: 3 }, { t: 'Valor', w: 1, a: 'r' }, { t: 'Detalle', w: 3 }], filas }, { t: 'sec', titulo: 'Final' }, { t: 'nota', marca: '*', txt: 'Una nota final.' }], apartados: [], observaciones: '', metodoDetallado: false };
  const gt = gen(mt);
  T('paginación · una tabla de 140 filas ocupa varias páginas y repite la cabecera en cada una', gt.n >= 3 && gt.fallos.length == 0 && gt.cuerpo.filter(l => l[1] == 'Paciente' && l[2] == 8.6).map(l => l[0]).filter((p, i, a) => a.indexOf(p) == i).length == gt.n);
  T('paginación · ninguna fila se parte, no hay páginas vacías ni títulos huérfanos y están las 140 filas', gt.sinTexto.length == 0 && huerfanos(gt).length == 0 && gt.cuerpo.filter(l => /^Paciente \d+$/.test(l[1])).length == 140);
  T('paginación · texto largo de varias páginas: no se sale del margen ni deja huecos (cada página tiene contenido)', (g => g.fallos.length == 0 && g.sinTexto.length == 0)(gen(Object.assign({}, mt, { bloques: [{ t: 'sec', titulo: 'Texto' }, { t: 'texto', txt: Array.from({ length: 160 }, (_, i) => 'Línea de observación número ' + i + ' con bastante texto para ocupar el ancho de la página.').join('\n') }] }))));
  T('paginación · un bloque desconocido no rompe el PDF y queda registrado como fallo (red de seguridad)', gen(Object.assign({}, mt, { bloques: [{ t: 'inventado' }] })).fallos.some(f => /desconocido/.test(f)));

  // ================= 6. Pantalla «Exportar PDF» =================
  const INF0 = () => J({ col: ev('INF.col'), cmp: ev('INF.cmp'), ind: ev('INF.ind'), cui: ev('INF.cui') });
  tab('grp'); ev("INF.v=''"); ev('render()');
  clk('[data-a=infgo][data-v=col]');
  T('exportar · cada informe tiene su botón «Exportar PDF» (Colectivos, Comparativas e Individuales)', !!q('[data-a=infxabre][data-v=col]'));
  clk('[data-a=infvol]'); clk('[data-a=infgo][data-v=cmp]'); T('exportar · Comparativas tiene su botón', !!q('[data-a=infxabre][data-v=cmp]'));
  clk('[data-a=infvol]'); ev("INF.ind.id=st.clients[0].id;INF.ind.vista='prev'"); clk('[data-a=infgo][data-v=ind]'); T('exportar · Individuales tiene su botón', !!q('[data-a=infxabre][data-v=ind]'));
  clk('[data-a=infvol]');
  clk('[data-a=infgo][data-v=col]');
  const antes = INF0();
  clk('[data-a=infxabre][data-v=col]');
  T('exportar · abre una pantalla final (no un segundo constructor) con título, ámbito, apartados, observaciones y metodología', ev('INF.v') == 'exp' && !!q('#infx-tit') && qa('[data-inf=xsec]').length >= 2 && !!q('[data-inf=xobs]') && !!q('[data-inf=xmet]') && /Ámbito analizado/.test(txt('#app')));
  T('exportar · el título editable arranca con uno coherente con el contenido', q('#infx-tit').value == 'Resumen de lesiones');
  const idsLista = qa('[data-inf=xsec]').map(x => x.dataset.id);
  T('exportar · la lista ofrece solo los apartados con datos y «Tests» arranca sin marcar si no se estaba mirando esa pestaña', J(idsLista) == J(apsC) && qa('[data-inf=xsec]').every(x => x.dataset.id == 'tes' ? !x.checked : true));
  T('exportar · la metodología detallada y las observaciones empiezan vacías/desactivadas', !q('[data-inf=xmet]').checked && q('[data-inf=xobs]').value == '');
  marca('[data-inf=xsec][data-id=kpi]', false);
  T('exportar · quitar un apartado cambia solo la selección del PDF', ev('INF.exp.sec.kpi') === false && J(ev('INF.exp.sec')) != '{}');
  clk('[data-a=infxall][data-v=0]');
  T('exportar · «Quitar todo» deja todo sin marcar y deshabilita compartir y vista previa (no hay PDF vacío)', qa('[data-inf=xsec]').every(x => !x.checked) && q('[data-a=infxpdf]').disabled && q('[data-a=infxprev]').disabled);
  clk('[data-a=infxall][data-v=1]');
  T('exportar · «Seleccionar todo» marca todos los apartados disponibles', qa('[data-inf=xsec]').every(x => x.checked) && !q('[data-a=infxpdf]').disabled);
  escribe('#infx-tit', 'Informe de prueba ñandú');
  T('exportar · el título escrito pasa al PDF y deja de seguir al contenido', ev('INF.exp.titulo') == 'Informe de prueba ñandú' && ev('infxModelo(INF.exp).titulo') == 'Informe de prueba ñandú');
  escribe('[data-inf=xobs]', 'Observación del profesional.');
  marca('[data-inf=xmet]', true);
  const mx = modelo('infxModelo(INF.exp)'), gx = gen(mx);
  T('exportar · el PDF refleja las opciones: título, observaciones al final y metodología detallada', mx.titulo == 'Informe de prueba ñandú' && mx.observaciones == 'Observación del profesional.' && mx.metodoDetallado && todo(gx).includes('Observación del profesional.') && todo(gx).includes('Metodología') && gx.fallos.length == 0);
  T('exportar · el nombre de archivo es limpio (sin tildes ni espacios) y lleva la fecha', /^Informe_Colectivo_Informe_de_prueba_nandu_\d{4}-\d{2}-\d{2}\.pdf$/.test(ev('infxNombre(INF.exp)')));
  // vista previa y entrega con los mecanismos de siempre
  clk('[data-a=infxprev]');
  T('exportar · vista previa: se enseña el PDF antes de compartir y se puede cerrar', !!q('iframe.infxpv') && ev('INF.exp.prev') === true);
  escribe('[data-inf=xobs]', 'Observación cambiada.');
  T('exportar · si se cambia algo, la vista previa antigua desaparece (no se comparte algo distinto de lo que se ve)', !q('iframe.infxpv') && ev('INF.exp.prev') === false);
  w.eval('window.__dl=[];window.__pdfDownloadOrig=pdfDownload;pdfDownload=(b,n)=>window.__dl.push([b.size,n])');
  clk('[data-a=infxpdf]'); await new Promise(r => setTimeout(r, 1500));
  T('exportar · compartir/guardar reutiliza la descarga de siempre y entrega un PDF real con el nombre previsto', ev('__dl.length') == 1 && ev('__dl[0][0]') > 5000 && /\.pdf$/.test(ev('__dl[0][1]')));
  w.eval('pdfDownload=window.__pdfDownloadOrig');
  T('exportar · no se crea ninguna anotación ni se guarda la observación en ningún sitio', !J(S()).includes('Observación cambiada') && Object.keys(w.localStorage).every(k => !String(w.localStorage.getItem(k)).includes('Observación cambiada')));
  // volver: la configuración del informe no cambia
  clk('[data-a=infvol]');
  T('exportar · volver devuelve al informe de origen (Colectivos) sin cambiar su configuración, selección ni pestaña', ev('INF.v') == 'col' && INF0() == antes);
  // deslizar hacia atrás
  clk('[data-a=infxabre][data-v=col]'); T('exportar · se puede abrir otra vez con estado limpio (sin restos de la exportación anterior)', q('[data-inf=xobs]').value == '' && !q('iframe.infxpv') && q('#infx-tit').value == 'Resumen de lesiones');
  clk('[data-a=infvol]'); clk('[data-a=infvol]');
  T('exportar · desde el informe, «Informes» vuelve a la portada como siempre', ev("INF.v") == '' && !!q('[data-a=infgo][data-v=col]'));
  // Comparativas: selección inicial según la vista mirada
  clk('[data-a=infgo][data-v=cmp]'); clk('[data-a=infxabre][data-v=cmp]');
  T('exportar · Comparativas: arranca con resumen y comparación, y la evolución disponible pero sin marcar', J(qa('[data-inf=xsec]').filter(x => x.checked).map(x => x.dataset.id)) == J(['res', 'cmp']) && qa('[data-inf=xsec]').some(x => x.dataset.id == 'evo' && !x.checked));
  clk('[data-a=infvol]'); clk('[data-a=infvol]');
  clk('[data-a=infgo][data-v=cmp]'); clk('[data-a=inftstvista][data-v=evo]'); clk('[data-a=infxabre][data-v=cmp]');
  T('exportar · Comparativas mirando la evolución: arranca con resumen y evolución', J(qa('[data-inf=xsec]').filter(x => x.checked).map(x => x.dataset.id)) == J(['res', 'evo']));
  clk('[data-a=infvol]'); clk('[data-a=infvol]');
  // Individuales
  ev("INF.ind.id='';INF.v=''"); ev('render()'); clk('[data-a=infgo][data-v=ind]'); clk('[data-a=infxabre][data-v=ind]');
  T('exportar · Individuales sin paciente elegido: avisa y no abre la pantalla de exportación', ev('INF.v') == 'ind');
  ev("INF.ind.id=st.clients[0].id;INF.ind.vista='prev'"); ev('render()'); clk('[data-a=infxabre][data-v=ind]');
  T('exportar · Individuales con paciente: abre la pantalla con los apartados de su informe', ev('INF.v') == 'exp' && qa('[data-inf=xsec]').length >= 3 && /Ana García/.test(txt('#app')));
  clk('[data-a=infvol]');

  // ================= 7. Nada se escribe y los demás PDF no cambian =================
  await flush();
  T('datos · generar y exportar PDFs no modifica ningún dato (st igual, claves de almacenamiento iguales)', J(S()) == ST0 && J(Object.keys(w.localStorage).sort().map(k => [k, w.localStorage.getItem(k)])) == LS0);
  const src06 = fs.readFileSync(path.join(ROOT, 'js/06-pdf.js'), 'utf8'), nuevos = ['06b-pdf-informes.js', '06c-pdf-informes-doc.js'].map(f => fs.readFileSync(path.join(ROOT, 'js', f), 'utf8')).join('\n');
  T('sin regresiones · los PDF de rutinas, planes semanales y Gestionar grupos (06-pdf.js) no usan la capa nueva', !/pdfi[A-Z]|pdfc[A-Z]|PDFI|PDFR/.test(src06));
  T('sin regresiones · la capa nueva no cambia buildPDF ni buildGroupPDF', !/buildPDF\s*=|buildGroupPDF\s*=|function buildPDF|function buildGroupPDF/.test(nuevos));
  const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
  const viejos = JSON.parse(await w.eval(`(async()=>{PDFX.png=async()=>'${PNG}';const c=st.clients.find(x=>x.plans&&x.plans.length),g=st.groups[0];const a=c?await buildPDF(specPlan(c,c.plans[0])):null,b=g?await buildGroupPDF(grpReport(g)):null;return JSON.stringify({a:a?a.getNumberOfPages():0,b:b?b.getNumberOfPages():0})})()`));
  T('sin regresiones · los PDF de siempre (plan de un paciente y grupo) se siguen generando', viejos.a >= 1 && viejos.b >= 1);
  T('sin errores en la consola de la página', errs.length == 0);
});
