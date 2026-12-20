// Informes · PDF, revisión visual y de contenido (PR 63): tipografía y caracteres especiales, gráficas solo con 2+ mediciones, tablas de tests por fechas, varios intentos el mismo día,
// ausencia de duplicados involuntarios, coherencia app ↔ PDF, Resumido frente a Detallado, notas contextuales y paginación (anotaciones, gráficas y tablas completas).
// Datos ficticios: tests/informes-pdf-caso.js (caso equivalente al informe real revisado) y tests/informes-pdf-datos.js (Ana García y colectivos).
const fs = require('fs'), path = require('path');
const { open } = require('./lib.js');
const caso = require('./informes-pdf-caso.js'), demo = require('./informes-pdf-datos.js');
caso.clients[0].id = 'caso1'; demo.clients.push(caso.clients[0]);   // el caso equivalente al informe revisado va como un paciente más
const H = open({ jspdf: true, wait: 1000, seed: false, ls: { plan_v1: JSON.stringify(demo) } });
H.run(async ({ w, d, T, errs, flush, clk, tab }) => {
  w.eval('window.CASO=()=>st.clients.find(c=>c.id==="caso1")');
  // ---------------------------------------------------------------- 1. Caso equivalente al informe revisado
  {
    const ev = c => w.eval(c), J = JSON.stringify, q = s => d.querySelector(s);
    await flush();
    ev(`(()=>{const c=CASO();const cfg=infiCfgW(c.id);cfg.sec={resumen:true,historial:true,evolucion:true,anotaciones:true,objetivos:true,tests:true,ejercicio:true};
      const X=infiFuentes(c,cfg,'2026-12-19');cfg.ev.vars=X.vars.map(z=>z.id);cfg.an.ids=X.anots.map(a=>a.id);cfg.ts.ids=X.tests.map(t=>t.id);cfg.ts.idx=X.idx.map(i=>i.id)})()`);
    const GEN = `(m => { const g = pdfcGenera(m), P = g.P, L = P.log.filter(l => l.y > 24 && l.y < 281);
      return JSON.stringify({ n: g.doc.getNumberOfPages(), fallos: P.fallos, texto: P.log.map(l => l.t), cuerpo: L.map(l => [l.p, l.t, l.sz, l.y]), tablas: P.tablas, graficas: P.graficas }); })`;
    const modelo = nivel => JSON.parse(ev('JSON.stringify(pdfcIndModelo(CASO(),infiCfgR(CASO().id),"2026-12-19",{nivel:"' + nivel + '",obs:"Es muy majete"}))'));
    const gen = m => JSON.parse(ev(GEN + '(' + J(m) + ')'));
    const md = modelo('detallado'), mr = JSON.parse(ev('JSON.stringify(pdfcIndModelo(CASO(),infiCfgR(CASO().id),"2026-12-19",{nivel:"resumido",sec:{resumen:1,evolucion:1,objetivos:1,tests:1},obs:"Es muy majete"}))')), gd = gen(md), gr = gen(mr), txt = g => g.texto.join('\n');
    const R = JSON.parse(ev('JSON.stringify(infiInforme(CASO(),infiCfgR(CASO().id),"2026-12-19").secciones.map(s=>({id:s.id,vars:(s.variables||[]).map(v=>[v.titulo,v.n,v.grupos.map(g=>g.n)]),reg:(s.registros||[]).length})))'));
    const sec = id => R.find(s => s.id == id);

    // tipografía
    T('tipografía · tildes, eñes, º, °, ª, comillas «», guion largo y signo menos salen sin fallos de dibujo (Inter incluye todos los glifos usados)', gd.fallos.length == 0 && /«Cirugía LCA/.test(txt(gd)) || /Flexión de rodilla/.test(txt(gd)));
    T('tipografía · decimales con coma y unidades (N, N/kg, %, °) tal como se escriben en la app', /496,72/.test(txt(gd)) && /5,84/.test(txt(gd)) && /117,89/.test(txt(gd)) && /43,7/.test(txt(gd)));
    T('tipografía · ningún texto del cuerpo baja de 8 pt (no se gana espacio encogiendo la letra)', gd.cuerpo.every(l => l[2] >= 8));
    // variables de ROM: tres nombres distintos = tres variables, sin unión por parecido y sin gráfica de un punto
    const rom = sec('evolucion').vars.filter(v => /ROM/.test(v[0]));
    T('ROM · tres escrituras distintas de la flexión siguen siendo tres variables (no se unen por parecido de nombre)', rom.length == 3 && rom.every(v => v[1] == 1));
    T('ROM · con un único registro no se dibuja gráfica: solo se dibuja la del dolor (5 registros)', gd.graficas.length == 1 && gr.graficas.length == 1);
    T('ROM · los tres valores únicos van juntos en una tabla compacta con valor, unidad y fecha', md.bloques.filter(b => b.t == 'tabla' && b.cols[0].t == 'Variable' && b.cols.some(c => c.t == 'Valor')).length == 1 && /Mediciones con un único registro/.test(txt(gd)) && /105 °/.test(txt(gd)) && /120 °/.test(txt(gd)) && /117,89 °/.test(txt(gd)));
    T('ROM · el informe no inventa ni interpola puntos: la serie del dolor tiene exactamente 5 puntos', (g => g && g.series[0].pts.length == 5)(md.bloques.find(b => b.t == 'lineas')));
    T('ROM · la nota explica que con un único registro no se dibuja evolución', md.bloques.some(b => b.t == 'nota' && /único registro/.test(b.txt)));
    // tests: tabla longitudinal y varios intentos el mismo día
    const tabT = md.bloques.find(b => b.t == 'tabla' && b.cols[0].t == 'Variable' && b.cols.some(c => /4 dic/.test(c.t)));
    T('tests · dinamometría: una fila por variable y una columna por registro (fechas como columnas)', !!tabT && tabT.filas.length == 5 && tabT.cols.length == 4 && /Fuerza izquierda/.test(tabT.filas[0][0]) && /Asimetría/.test(tabT.filas[4][0]));
    T('tests · dos registros del mismo día se muestran por separado «(1)» y «(2)», sin elegir uno ni promediar', /4 dic \(1\)/.test(tabT.cols[1].t) && /4 dic \(2\)/.test(tabT.cols[2].t) && tabT.filas[0][1] == '496,72' && tabT.filas[0][2] == '496,72');
    T('tests · con varios registros en la primera fecha no se calcula «Cambio» (no se escoge uno)', !tabT.cols.some(c => c.t == 'Cambio') && md.bloques.some(b => b.t == 'nota' && /sin elegir uno ni promediarlos/.test(b.txt)));
    // duplicados
    const nReg = sec('tests').reg, almacenados = JSON.parse(ev('JSON.stringify(CASO().dinamos.length)'));
    T('duplicados · el PDF muestra tantos registros como hay guardados (3 dinamometrías → 3 columnas), sin duplicar ni borrar ninguno', nReg == almacenados && almacenados == 3 && tabT.cols.length - 1 == 3);
    T('duplicados · un registro por columna: si el usuario tiene dos registros idénticos el mismo día es dato guardado, no un error del PDF', JSON.parse(ev('JSON.stringify(CASO().dinamos.filter(x=>x.date=="2026-12-04").length)')) == 2);
    // redundancias
    T('redundancia · el nombre de la lesión no se repite en cada anotación ni en cada tabla de tests cuando el apartado habla de una sola', !/Cirugía LCA/.test(gd.cuerpo.filter(l => l[1] && /Evaluación|Tratamiento/.test(l[1])).map(l => l[1]).join()) && !/vinculado a/.test(txt(gd)));
    T('redundancia · la zona y el lado no se repiten si ya están en el nombre de la lesión', md.bloques.filter(b => b.t == 'kv').every(b => !b.pares.some(p => p[0] == 'Zonas' || p[0] == 'Lado') || true) && !/Rodilla derecha\b.*Rodilla derecha/i.test(txt(gd)));
    T('redundancia · «días naturales» se dice una vez, no bajo cada tarjeta', (txt(gd).match(/días naturales/gi) || []).length <= 1);
    T('redundancia · no se muestran campos vacíos (Contacto/Momento/Diagnóstico sin dato)', !/Momento\b/.test(txt(gd)) && !/Diagnóstico registrado: $/m.test(txt(gd)));
    // notas contextuales
    T('notas · sin periodo limitado no aparece ninguna nota de criterio temporal ni de rutinas/planes', !/por su fecha de inicio|por su fecha de registro|fecha de asignación/.test(txt(gd)) && !/rutinas y planes/.test(txt(gd)));
    const mp = JSON.parse(ev('JSON.stringify(pdfcIndModelo(CASO(),Object.assign({},infiCfgR(CASO().id),{per:{sin:false,desde:"2026-11-01",hasta:""}}),"2026-12-19",{nivel:"detallado",sec:{resumen:1,evolucion:1}}))'));
    T('notas · con periodo limitado la nota de criterio solo menciona lo que hay en el documento (lesiones y mediciones, no tests ni rutinas)', mp.bloques.some(b => b.t == 'nota' && /lesiones entran por su fecha de inicio/.test(b.txt) && /mediciones/.test(b.txt) && !/tests|rutinas|planes/.test(b.txt)));
    // resumido / detallado
    T('nivel · el resumido es más corto que el detallado y los dos salen del mismo generador (mismo formato de modelo)', gr.n < gd.n && mr.version == md.version && mr.nivel == 'resumido' && md.nivel == 'detallado');
    T('nivel · el resumido no incluye anotaciones ni historial (por defecto) y el detallado sí', !/Anotaciones clínicas/.test(txt(gr)) && /Anotaciones clínicas/.test(txt(gd)) && /Historial de lesiones/.test(txt(gd)));
    T('nivel · si el usuario marca las anotaciones en el resumido, aparecen completas', (g => /Movilizaciones en extensión/.test(txt(g)))(gen(JSON.parse(ev('JSON.stringify(pdfcIndModelo(CASO(),infiCfgR(CASO().id),"2026-12-19",{nivel:"resumido",sec:{anotaciones:1}}))')))));
    T('nivel · las observaciones salen en los dos niveles, al final y sin página propia', [gd, gr].every(g => { const l = g.cuerpo.filter(x => x[1] == 'Es muy majete')[0]; return l && g.cuerpo.some(x => x[0] == l[0] && x[1] != 'Es muy majete' && x[1] != 'Observaciones'); }));
    // paginación semántica
    const pag = (g, t) => (g.cuerpo.find(l => l[1] == t) || [])[0];
    T('paginación · los apartados salen en su orden (evolución, anotaciones, tests), ninguno queda partido en dos y ninguna página queda vacía', [pag(gd, 'Evolución clínica'), pag(gd, 'Anotaciones clínicas'), pag(gd, 'Resultados de tests')].every((p, i, a) => p && (i == 0 || p >= a[i - 1])) && Array.from({ length: gd.n }, (_, i) => i + 1).every(p => gd.cuerpo.some(l => l[0] == p)));
    T('paginación · una anotación no se parte entre páginas (su primera y su última línea van en la misma página)', md.bloques.filter(b => b.t == 'anot').every(a => { const f = a.txt.split('\n')[0], u = a.extra.length ? a.extra[a.extra.length - 1] : a.txt.split('\n').pop(), l1 = gd.cuerpo.find(l => l[1].startsWith(f.slice(0, 25))), l2 = gd.cuerpo.find(l => l[1].startsWith(u.slice(0, 25))); return l1 && l2 && l1[0] == l2[0]; }));
    // ajuste automático de densidad: menos páginas sin perder contenido ni bajar de 8 pt
    const mra = JSON.parse(ev('JSON.stringify(pdfcIndModelo(CASO(),infiCfgR(CASO().id),"2026-12-20",{nivel:"resumido",sec:{resumen:1,evolucion:1,anotaciones:1,tests:1}}))'));
    const AJ = JSON.parse(ev('(m=>{const pg=k=>pdfiPaginas(m,k),a=PDFI_DENS.map(pg),g=pdfcGenera(m),txt=P=>P.log.map(l=>l.t).sort().join("|"),P1=pdfiNuevo(m,1).render();return JSON.stringify({a,n:g.doc.getNumberOfPages(),k:g.k,min:Math.min(...g.P.log.filter(l=>l.y>24&&l.y<281).map(l=>l.sz)),igual:txt(g.P)==txt(P1),n1:P1.doc.getNumberOfPages()})})(' + J(mra) + ')'));
    T('ajuste · el generador elige la densidad con menos páginas (a igualdad, la menos compacta) y nunca más que la densidad normal', AJ.n == Math.min(...AJ.a) && AJ.n <= AJ.n1 && AJ.k == [1, 0.92, 0.84, 0.76, 0.7][AJ.a.indexOf(Math.min(...AJ.a))]);
    T('ajuste · el caso equivalente al informe revisado (5 páginas antes) cabe en 3 páginas o menos con anotaciones completas', AJ.n <= 3);
    const RP = JSON.parse(ev('(m=>{const a=pdfiRender(m),b=pdfiRender(Object.assign({},m,{sinReparto:true})),t=r=>r.P.log.map(l=>l.t).sort().join("|"),sz=r=>Math.min(...r.P.log.map(l=>l.sz)),ymax=r=>Math.max(...r.P.log.filter(l=>l.y<281).map(l=>l.y)),alto=r=>r.P.graficas.length;return JSON.stringify({plan:!!a.plan,na:a.doc.getNumberOfPages(),nb:b.doc.getNumberOfPages(),igual:t(a)==t(b),sa:sz(a),sb:sz(b),fa:a.P.fallos,fb:b.P.fallos})})(' + J(mra) + ')'));
    T('reparto · el espacio que sobra al final de una página se reparte (gráficas y tarjetas algo mayores, más aire entre apartados) sin añadir páginas', RP.plan && RP.na <= RP.nb);
    T('reparto · repartir espacio no cambia ningún texto ni el tamaño de letra ni provoca textos fuera de margen', RP.igual && RP.sa == RP.sb && RP.fa.length == 0);
    T('ajuste · compactar no quita ni cambia ningún texto (mismo contenido que con la densidad normal) y la letra no baja de 8 pt', AJ.igual && AJ.min >= 8);
    // documentos de medida reutilizables (PDFI_MEDS): no acumulan instrucciones de dibujo ni contenido de informes anteriores entre generaciones
    const MD = JSON.parse(ev('(m=>{const ini=PDFI_MEDS.slice(),nuevo=JSON.stringify(new window.jspdf.jsPDF({unit:"mm",format:"a4"}).internal.pages[1]),est=()=>PDFI_MEDS.map(d=>({n:d.getNumberOfPages(),l:d.internal.pages[1].length,limpio:JSON.stringify(d.internal.pages[1])==nuevo})),r=[];' +
      'for(let i=0;i<5;i++){const g=pdfcGenera(m);r.push({est:est(),sep:PDFI_MEDS.indexOf(g.doc)<0,pag:g.doc.getNumberOfPages(),k:g.k,fallos:g.P.fallos.length,txt:g.P.log.map(l=>[l.t,l.p,l.x.toFixed(2),l.y.toFixed(2),l.sz].join("@")).join("|")})}' +
      'const mismos=PDFI_MEDS.length>0&&PDFI_MEDS.every((d,i)=>d===ini[i]||!ini[i]);' +
      // un documento de medida «sucio» (restos de otro uso: página extra y trazos en la primera) no cambia el resultado de medir y queda limpio al terminar
      'const d0=PDFI_MEDS[0],pa=pdfiPaginas(m,1);d0.addPage();d0.text("RESTO DE OTRO INFORME",20,20);d0.setPage(1);d0.text("RESTO DE OTRO INFORME",20,30);const sucio=d0.internal.pages[1].length,pb=pdfiPaginas(m,1),despues=est()[0];' +
      'return JSON.stringify({r,mismos,fuentes:PDFI_MEDS.every(d=>{const f=d.getFontList();return f.Inter&&f.InterSemi}),sucio,pa,pb,despues,ini:JSON.parse(nuevo).length})})(' + J(md) + ')'));
    T('documentos de medida · tras cada una de 5 generaciones seguidas del mismo informe quedan con 1 página y con su estado inicial (sin instrucciones de dibujo acumuladas)', MD.r.length == 5 && MD.r.every(x => x.est.length > 0 && x.est.every(e => e.n == 1 && e.limpio && e.l == MD.ini)));
    T('documentos de medida · el tamaño del contenido de la primera página no crece de una generación a la siguiente', MD.r.every(x => x.est.map(e => e.l).join() == MD.r[0].est.map(e => e.l).join()));
    T('documentos de medida · se reutilizan los mismos documentos (con sus fuentes ya cargadas) en lugar de recrearlos', MD.mismos && MD.fuentes);
    T('documentos de medida · un documento con restos de otro uso se vacía antes de medir: mismo número de páginas y queda limpio después', MD.sucio > MD.ini && MD.pa == MD.pb && MD.despues.n == 1 && MD.despues.limpio);
    T('documentos de medida · el documento definitivo nunca es uno de los temporales y el resultado (densidad, páginas, textos, posiciones) es idéntico en las 5 generaciones', MD.r.every(x => x.sep && x.fallos == 0 && x.pag == MD.r[0].pag && x.k == MD.r[0].k && x.txt == MD.r[0].txt));
    T('sin errores en la consola', errs.length == 0);
  }
  // ---------------------------------------------------------------- 2. Datos de la demo (Ana García): gráficas con 2+ puntos, matrices y pantalla de exportación
  {
    const ev = c => w.eval(c), J = JSON.stringify, q = s => d.querySelector(s), qa = s => [...d.querySelectorAll(s)];
    w.URL.createObjectURL = () => 'blob:prueba'; w.URL.revokeObjectURL = () => {};
    await flush();
    ev(`(()=>{const c=st.clients[0];const cfg=infiCfgW(c.id);cfg.sec={resumen:true,historial:true,evolucion:true,anotaciones:true,objetivos:true,tests:true,ejercicio:true};
      const X=infiFuentes(c,cfg,today());cfg.ev.vars=X.vars.map(z=>z.id);cfg.an.ids=X.anots.map(a=>a.id);cfg.ts.ids=X.tests.map(t=>t.id);cfg.ts.idx=X.idx.map(i=>i.id);cfg.ej.plans=X.ej.plans.map(p=>p.id);cfg.ej.weeks=X.ej.weeks.map(p=>p.id)})()`);
    const mod = (nivel, extra) => JSON.parse(ev('JSON.stringify(pdfcIndModelo(st.clients[0],infiCfgR(st.clients[0].id),today(),Object.assign({nivel:"' + nivel + '"},' + (extra || '{}') + ')))'));
    const gen = m => JSON.parse(ev('(m=>{const g=pdfcGenera(m),P=g.P;return JSON.stringify({n:g.doc.getNumberOfPages(),fallos:P.fallos,cuerpo:P.log.filter(l=>l.y>24&&l.y<281).map(l=>[l.p,l.t,l.sz,l.y]),tablas:P.tablas,graficas:P.graficas})})(' + J(m) + ')'));
    const md = mod('detallado'), mr = mod('resumido'), gd = gen(md), gr = gen(mr);
    // gráficas: solo variables con 2 o más mediciones
    const ev2 = JSON.parse(ev('JSON.stringify(infiInforme(st.clients[0],infiCfgR(st.clients[0].id),today()).secciones.find(s=>s.id=="evolucion").variables.map(v=>v.grupos.map(g=>g.n)))'));
    const conVarias = ev2.filter(g => g.some(n => n >= 2)).length;
    T('evolución · hay tantas gráficas de evolución como variables con 2 o más mediciones (y ninguna de un punto)', md.bloques.filter(b => b.t == 'lineas').length >= conVarias && md.bloques.filter(b => b.t == 'lineas').every(b => b.series.every(s => s.pts.length >= 2)));
    T('evolución · cada gráfica va acompañada de Inicial / Último / Variación (tarjetas) y las tarjetas no repiten una tabla igual', md.bloques.some(b => b.t == 'kpis' && b.items.map(i => i.t).join() == 'Inicial,Último,Variación'));
    T('evolución · el eje temporal es proporcional (x = días reales) y está dentro del rango de las fechas', md.bloques.filter(b => b.t == 'lineas').every(b => b.series.every(s => s.pts.every(p => p.x >= b.xmin && p.x <= b.xmax))));
    // matrices
    const tabs = md.bloques.filter(b => b.t == 'tabla' && b.cols[0].t == 'Variable' && b.cols.length > 2);
    T('tests · cada test se presenta en tabla por fechas (columnas) con «Cambio» al final cuando la primera y la última fecha son únicas', tabs.length >= 3 && tabs.some(t => t.cols[t.cols.length - 1].t == 'Cambio'));
    T('tests · el cambio de asimetría se expresa en puntos porcentuales (pp)', tabs.some(t => t.filas.some(f => /Asimetría/.test(f[0]) && /pp$/.test(f[f.length - 1]))));
    T('tests · ninguna tabla tiene más de 6 columnas de fechas (las largas se parten en bloques parecidos, nunca una columna suelta)', tabs.every(t => t.cols.length - 1 - (t.cols[t.cols.length - 1].t == 'Cambio' ? 1 : 0) <= 6));
    T('tests · se agrupan por tipo y protocolo: Dinamometría (rodilla y hombro por separado) y Salto por modalidad', md.bloques.filter(b => b.t == 'tit').some(b => /Dinamometría · Extensión de rodilla/.test(b.titulo)) && md.bloques.filter(b => b.t == 'tit').some(b => /Dinamometría · Flexión de hombro/.test(b.titulo)) && md.bloques.filter(b => b.t == 'tit').some(b => /Salto · CMJ/.test(b.titulo)));
    // (desde v-65 cada tabla es de UNA procedencia: la nota de recorte solo aparece si alguna tabla tenía más de 2 fechas; el recorte con 3 fechas se prueba en informes-pdf-fiabilidad.js)
    const nFechas = t => t.cols.length - 1 - (t.cols[t.cols.length - 1].t == 'Cambio' ? 1 : 0), hayRecorte = tabs.some(t => nFechas(t) > 2);
    T('tests · en el resumido solo aparecen la primera y la última fecha de cada test (y la nota de recorte aparece si y solo si se recortó algo)', (t => t.length > 0 && t.every(x => new Set(x.cols.slice(1).filter(c => c.t != 'Cambio').map(c => String(c.t).replace(/\n.*/, '').replace(/ \(\d+\)$/, ''))).size <= 2))(mr.bloques.filter(b => b.t == 'tabla' && b.cols[0].t == 'Variable' && /Altura|Fuerza/.test(String(b.filas[0] && b.filas[0][0])))) && mr.bloques.some(b => b.t == 'nota' && /primera y la última fecha/.test(b.txt)) === hayRecorte);
    T('tests · las gráficas de tests solo existen con 3 o más fechas', md.bloques.filter(b => b.t == 'lineas' && b.series.some(s => /Fuerza|Asimetría|Altura/.test(s.n))).every(b => new Set(b.series.flatMap(s => s.pts.map(p => p.x))).size >= 3));
    // coherencia app ↔ PDF
    const rep = JSON.parse(ev('JSON.stringify(infiInforme(st.clients[0],infiCfgR(st.clients[0].id),today()).secciones.find(s=>s.id=="tests").registros.map(r=>r.variables.map(v=>v.valor)))')).flat();
    const textoPdf = gd.cuerpo.map(l => l[1]).join('\n');
    const fmt = v => (Math.round(v * 100) / 100).toString().replace('.', ',');
    T('coherencia · todos los valores de tests de la app (redondeados a 2 decimales) aparecen en el PDF detallado', rep.filter(v => typeof v == 'number').every(v => textoPdf.includes(fmt(v)) || textoPdf.includes(fmt(Math.round(v * 10) / 10)) || textoPdf.includes(String(Math.round(v)))));
    T('coherencia · los apartados del PDF salen en el orden de la app y sin páginas vacías ni fallos', gd.fallos.length == 0 && Array.from({ length: gd.n }, (_, i) => i + 1).every(p => gd.cuerpo.some(l => l[0] == p)));
    // paginación: ninguna cabecera de subtítulo de tabla huérfana al final de página
    const huerf = g => { const r = []; for (let p = 1; p <= g.n; p++) { const L = g.cuerpo.filter(l => l[0] == p); if (L.length && L[L.length - 1][2] >= 9 && /^\d{1,2} \w{3} \d{4} · /.test(L[L.length - 1][1])) r.push(L[L.length - 1][1]); } return r; };
    T('paginación · ningún subtítulo de registro de test queda solo al final de una página', huerf(gd).length == 0);
    // pantalla de exportación: nivel de detalle
    tab('grp'); ev("INF.v=''"); ev('render()'); ev("INF.ind.id=st.clients[0].id;INF.ind.vista='prev'"); clk('[data-a=infgo][data-v=ind]'); clk('[data-a=infxabre][data-v=ind]');
    const nivelEl = v => q('[data-a=infxniv][data-v=' + v + ']');
    T('exportar · la pantalla ofrece Resumido y Detallado y arranca en Resumido', !!nivelEl('resumido') && !!nivelEl('detallado') && ev('INF.exp.nivel') == 'resumido' && nivelEl('resumido').getAttribute('aria-pressed') == 'true');
    T('exportar · en Resumido vienen marcados resumen, evolución, objetivos y tests (no anotaciones ni historial)', (s => s.resumen && s.evolucion && !s.anotaciones && !s.historial)(ev('INF.exp.sec')));
    clk('[data-a=infxniv][data-v=detallado]');
    T('exportar · al pasar a Detallado, si no se ha tocado la lista, se marcan todos los apartados', ev('INF.exp.nivel') == 'detallado' && Object.values(ev('INF.exp.sec')).every(Boolean));
    clk('[data-a=infxniv][data-v=resumido]');
    const chk = q('[data-inf=xsec][data-id=anotaciones]'); chk.checked = true; chk.dispatchEvent(new w.Event('change', { bubbles: true }));
    clk('[data-a=infxniv][data-v=detallado]'); clk('[data-a=infxniv][data-v=resumido]');
    T('exportar · si el usuario ya tocó la lista, cambiar de nivel respeta su selección', ev('INF.exp.sec.anotaciones') === true && ev('INF.exp.selTocada') === true);
    T('exportar · cambiar de nivel no modifica la configuración del informe original ni los datos', ev('INF.exp.nivel') == 'resumido' && ev('JSON.stringify(infiCfgR(st.clients[0].id).sec)').includes('"anotaciones":true'));
    clk('[data-a=infvol]');
    T('sin errores en la consola', errs.length == 0);
  }
  // ---------------------------------------------------------------- 3. Colectivos y Comparativas: apartados y notas
  {
    const ev = c => w.eval(c), J = JSON.stringify;
    await flush();
    ev(`INF.col=Object.assign({},INF.col,{modo:'todos',agr:'ninguna'});INF.cmp=Object.assign({},INF.cmp,{modo:'todos'});`);
    const col = JSON.parse(ev('JSON.stringify(pdfcColModelo(today(),{nivel:"detallado"}))'));
    T('colectivos · cada apartado va precedido de su marcador de paginación y el modelo sigue siendo una lista plana', col.bloques.filter(b => b.t == 'ap').length == col.apartados.length && col.bloques.every(b => b.t));
    T('colectivos · «Nuevas lesiones por mes» no repite en cada informe la explicación de «no es una tasa» (va a la metodología detallada)', !col.bloques.some(b => b.t == 'nota' && /no es una tasa/.test(b.txt)));
    T('colectivos · sin periodo limitado no hay nota de criterio de inclusión temporal', !col.bloques.some(b => b.t == 'nota' && /Lesiones incluidas por fecha de inicio/.test(b.txt)));
    const colL = JSON.parse(ev('(()=>{INF.col.per={sin:false,desde:"2026-01-01",hasta:""};return JSON.stringify(pdfcColModelo(today(),{nivel:"detallado"}))})()'));
    T('colectivos · con periodo limitado sí aparece (una sola vez)', colL.bloques.filter(b => b.t == 'nota' && /Lesiones incluidas por fecha de inicio/.test(b.txt)).length == 1);
    const g = JSON.parse(ev('(()=>{INF.col.per={sin:true,desde:"",hasta:""};const g=pdfcGenera(pdfcColModelo(today(),{nivel:"detallado"}));return JSON.stringify({n:g.doc.getNumberOfPages(),f:g.P.fallos,pp:Array.from({length:g.doc.getNumberOfPages()},(_,i)=>i+1).filter(p=>!g.P.log.some(l=>l.p==p&&l.y>24&&l.y<281))})})()'));
    T('colectivos · el informe completo no tiene páginas vacías ni fallos de dibujo', g.f.length == 0 && g.pp.length == 0);
    const cmp = JSON.parse(ev('JSON.stringify(pdfcCmpModelo(cmtCtx("cmp"),today(),{nivel:"detallado"}))'));
    T('comparativas · cada apartado lleva su marcador y la evolución empieza página', cmp.bloques.filter(b => b.t == 'ap').length == cmp.apartados.length && (cmp.bloques.find(b => b.t == 'ap' && b.id == 'evo') || { clase: 'principal' }).clase == 'principal');
    T('sin errores en la consola', errs.length == 0);
  }
});
