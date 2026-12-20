// Informes · PDF individual · FIABILIDAD (PR 65): (1) procedencia de los tests (por id de lesión, sin mezclar ni calcular cambios entre procedencias),
// (2) columnas de mediciones de varias lesiones sin claves coincidentes, (3) tests seleccionados sin resultados calculables (se conservan, ausencia ≠ error ≠ cero),
// (4) los registros originales no se tocan y la paginación / el autoajuste siguen igual. Datos ficticios: tests/informes-pdf-fiabilidad-datos.js
// (dos lesiones que se llaman igual «Rodilla», una «Hombro»; tests generales y vinculados con el mismo protocolo; registros vacíos, con error y con valor 0).
const { open } = require('./lib.js');
const demo = require('./informes-pdf-fiabilidad-datos.js');
const H = open({ jspdf: true, wait: 1000, seed: false, ls: { plan_v1: JSON.stringify(demo) } });
H.run(async ({ w, T, errs, flush }) => {
  const ev = c => w.eval(c), J = JSON.stringify;
  await flush();
  const antes = ev('JSON.stringify(st.clients)');
  // modelo del informe con los tests indicados (ids = array o 'todos'); sec = apartados; nivel
  const modelo = (ids, sec, nivel, idx) => JSON.parse(ev(`(()=>{const c=st.clients[0],cfg=infiCfgW(c.id);cfg.sec={resumen:true,historial:true,evolucion:true,anotaciones:true,objetivos:true,tests:true,ejercicio:true};
    const X=infiFuentes(c,cfg,'2026-12-20');cfg.ev.vars=X.vars.map(z=>z.id);cfg.an.ids=X.anots.map(a=>a.id);
    cfg.ts.ids=${ids == 'todos' ? 'X.tests.map(t=>t.id)' : J(ids)};cfg.ts.idx=${idx == 'todos' ? 'X.idx.map(i=>i.id)' : J(idx || [])};
    return JSON.stringify(pdfcIndModelo(c,infiCfgR(c.id),'2026-12-20',{nivel:${J(nivel || 'detallado')},sec:${J(sec)}}))})()`));
  // tablas del modelo con el título que las precede
  const tablas = m => { let tit = ''; const r = []; m.bloques.forEach(b => { if (b.t == 'tit') tit = b.titulo; else if (b.t == 'tabla') r.push({ tit, cols: b.cols.map(c => c.t), filas: b.filas }); }); return r; };
  const notas = m => m.bloques.filter(b => b.t == 'nota').map(b => b.txt);
  const textos = m => m.bloques.filter(b => b.t == 'texto').map(b => b.txt);
  const fecha = t => String(t).replace(/\n.*/, '');   // «4 dic\n2026» → «4 dic»
  const SOLO_T = { tests: 1 }, SOLO_E = { evolucion: 1 };

  // ================================================================ 1. PROCEDENCIA DE LOS TESTS
  {
    const mT = modelo('todos', SOLO_T, 'detallado', 'todos'), tb = tablas(mT).filter(t => /^Dinamometría/.test(t.tit));
    // -- un informe SOLO con tests vinculados a una lesión: se dice a qué lesión (una vez) y no se repite en cada tabla
    const mR = modelo(['dr1', 'dr2', 'sr1', 'sr2'], SOLO_T, 'detallado'), tR = tablas(mR);
    T('procedencia · informe solo con tests de UNA lesión: indica la lesión vinculada una sola vez al principio del apartado', textos(mR).filter(x => /Procedencia de los resultados: vinculados a la lesión «Rodilla»/.test(x)).length == 1 && /iniciada el 1 oct 2026/.test(textos(mR)[0]));
    T('procedencia · …y no repite el nombre de la lesión en cada tabla ni en cada título (el contexto ya la identifica)', tR.length >= 2 && tR.every(t => !/Rodilla|Evaluación general/.test(t.tit)));
    // -- un informe solo con evaluaciones generales
    const mG = modelo(['dg1', 'dg2', 'dg3', 'sg1', 'sg2'], SOLO_T, 'detallado');
    T('procedencia · informe solo con evaluaciones generales: lo dice («evaluación general, sin lesión vinculada»)', textos(mG).some(x => /evaluación general \(sin lesión vinculada\)/.test(x)) && tablas(mG).every(t => !/«/.test(t.tit)));
    // -- general + distintas lesiones con el mismo protocolo: una tabla por procedencia y cada una dice la suya
    T('procedencia · mismo protocolo con resultados generales y de varias lesiones: una tabla por procedencia, rotulada con la suya', tb.length == 4 && ['Evaluación general', 'Rodilla (inicio 1 oct 2026)', 'Rodilla (inicio 1 nov 2026)', 'Hombro'].every(p => tb.some(t => t.tit.includes(p))));
    T('procedencia · ninguna tabla mezcla fechas de procedencias distintas (cada una solo tiene las suyas)', (t => t.general.join() == '6 nov,20 nov,1 dic' && t.r.join() == '4 dic,11 dic' && t.l.join() == '4 dic,11 dic')({ general: tb.find(t => /Evaluación general/.test(t.tit)).cols.slice(1, 4).map(fecha), r: tb.find(t => /1 oct 2026/.test(t.tit)).cols.slice(1, 3).map(fecha), l: tb.find(t => /1 nov 2026/.test(t.tit)).cols.slice(1, 3).map(fecha) }));
    // -- lesiones diferentes con nombres idénticos
    const fi = tit => tb.find(t => tit.test(t.tit)).filas.find(f => /^Fuerza izquierda/.test(f[0]));
    T('procedencia · dos lesiones que se llaman igual no se unen (se distinguen por su id y se rotulan con su fecha de inicio): valores de cada una intactos', fi(/1 oct 2026/).slice(1, 3).join() == '340,360' && fi(/1 nov 2026/).slice(1, 3).join() == '400,410');
    // -- variaciones longitudinales: solo dentro de una misma procedencia
    T('procedencia · el cambio longitudinal se calcula dentro de cada procedencia (general +20 N entre sus primera y última fecha, no entre procedencias)', (f => f[f.length - 1] == '+10 N' || f[f.length - 1] == '+20 N' || f[f.length - 1] == '+30 N')(fi(/Evaluación general/)) && fi(/Evaluación general/).slice(-1)[0] == '+30 N' && fi(/1 oct 2026/).slice(-1)[0] == '+20 N' && fi(/1 nov 2026/).slice(-1)[0] == '+10 N');
    const sjT = tablas(mT).filter(t => /^Salto · CMJ/.test(t.tit));
    T('procedencia · en Salto tampoco se calcula cambio entre generales y vinculados (cada procedencia su tabla)', sjT.length == 3 && sjT.every(t => t.cols.filter(c => /^Cambio$/.test(c)).length == (t.cols.length > 3 ? 1 : 0)));
    // -- gráficas: una por procedencia (una línea no cruza de una procedencia a otra)
    const gr = mT.bloques.map((b, i) => b.t == 'lineas' ? { titulo: (mT.bloques.slice(0, i).reverse().find(x => x.t == 'tit') || {}).titulo, series: b.series } : null).filter(Boolean);
    T('procedencia · las gráficas son de una sola procedencia (rotuladas) y sus puntos son solo los de esa procedencia', gr.length >= 2 && gr.every(g => /Evaluación general|«/.test(g.titulo)) && gr.filter(g => /Evaluación general/.test(g.titulo)).every(g => g.series.every(s => s.pts.length == 3)));
    // -- índices calculados por sesión: por procedencia
    const ix = tablas(mT).filter(t => /Índices calculados/.test(t.tit));
    T('procedencia · índices por sesión: una tabla por procedencia; el cambio solo dentro de la general (6 → 20 nov), nunca hacia la lesión (11 dic)', ix.length == 2 && ix.find(t => /Evaluación general/.test(t.tit)).cols.includes('Cambio') && !ix.find(t => /Rodilla/.test(t.tit)).cols.includes('Cambio') && ix.find(t => /Evaluación general/.test(t.tit)).cols.slice(1, 3).map(fecha).join() == '6 nov,20 nov');
    T('procedencia · con varias procedencias se explica que no se comparan entre sí', notas(mT).some(x => /una sola procedencia/.test(x)));
    // -- identificador estable: un vínculo colgante (lesión borrada) cuenta como evaluación general, sin mezclar nombres
    modelo('todos', SOLO_T, 'detallado', 'todos');   // vuelve a seleccionar todos los registros
    const r0 = JSON.parse(ev('JSON.stringify(infiInforme(st.clients[0],infiCfgR(st.clients[0].id),"2026-12-20").secciones.find(s=>s.id=="tests").registros.map(r=>[r.id,r.lid,r.lnom,r.estado]))'));
    T('procedencia · cada registro lleva el id estable de su lesión (el de los dos «Rodilla» es distinto) y los generales llevan vacío', r0.find(r => r[0] == 'dr1')[1] == 'lesR' && r0.find(r => r[0] == 'dl1')[1] == 'lesL' && r0.find(r => r[0] == 'dr1')[2] == r0.find(r => r[0] == 'dl1')[2] && r0.find(r => r[0] == 'dg1')[1] == '');
    T('sin errores en la consola', errs.length == 0);
  }

  // ================================================================ 2. COLUMNAS DUPLICADAS EN MEDICIONES CLÍNICAS
  {
    const mE = modelo('todos', SOLO_E, 'detallado'), tE = tablas(mE).find(t => t.cols[0] == 'Lesión' && /dic/.test(t.cols[1]));
    const cabE = tE ? tE.cols.slice(1).map(c => String(c).replace(/\n/g, ' ')) : [];
    T('mediciones · dos lesiones con mediciones de la misma variable en las mismas fechas: una columna por fecha, no cuatro (4 dic · 11 dic · 18 dic ×2)', !!tE && cabE.join('|') == '4 dic 2026|11 dic 2026|18 dic (1) 2026|18 dic (2) 2026');
    T('mediciones · cada valor queda en la fila de SU lesión (Rodilla 1 oct: 105, 120, 126, 128 · Rodilla 1 nov: 115, 125, —, —)', !!tE && tE.filas[0].join('|') == 'Rodilla (inicio 1 oct 2026)|105|120|126|128' && tE.filas[1].join('|') == 'Rodilla (inicio 1 nov 2026)|115|125|—|—');
    T('mediciones · varias mediciones de una misma lesión el mismo día se conservan y se numeran explícitamente, sin elegir ni promediar (126 y 128, no 127)', tE.filas[0].includes('126') && tE.filas[0].includes('128') && !tE.filas.flat().includes('127') && notas(mE).some(x => /el mismo día se muestran por separado, numeradas/.test(x)));
    // caso del ejemplo del PR: una medición por lesión y fecha → una única columna por fecha
    const m2 = JSON.parse(ev(`(()=>{const c=st.clients[0];const cfg=infiCfgW(c.id);cfg.sec={evolucion:true};const X=infiFuentes(c,cfg,'2026-12-20');cfg.ev.vars=X.vars.map(z=>z.id);
      const R=infiInforme(c,infiCfgR(c.id),'2026-12-20');const v=R.secciones.find(s=>s.id=="evolucion").variables.find(v=>/Flexión/.test(v.titulo));
      // se quitan las mediciones del 18 dic para quedarnos con el ejemplo: 4 y 11 dic en ambas lesiones
      const quita=x=>x.puntos=x.puntos.filter(p=>p.d<'2026-12-18');v.puntos=v.puntos.filter(p=>p.d<'2026-12-18');v.grupos.forEach(g=>{const pts=v.puntos.filter(p=>p.les==g.les);g.n=pts.length;g.inicial={d:pts[0].d,v:pts[0].v};g.ultimo={d:pts[pts.length-1].d,v:pts[pts.length-1].v};g.cambio=Math.round((g.ultimo.v-g.inicial.v)*100)/100});
      const a=pdfcIndApartados({secciones:[R.secciones.find(s=>s.id=="evolucion")]},true).find(a=>a.id=="evolucion");return JSON.stringify(a.bloques.filter(b=>b.t=="tabla").map(b=>({cols:b.cols.map(c=>c.t),filas:b.filas})))})()`));
    const t2 = m2.find(t => t.cols[0] == 'Lesión' && t.cols.length >= 3 && /dic/.test(t.cols[1]));
    T('mediciones · ejemplo del PR (4 y 11 dic en dos lesiones): exactamente dos columnas de fecha', !!t2 && t2.cols.length == 3 && t2.cols.slice(1).map(c => c.replace(/\n.*/, '')).join() == '4 dic,11 dic' && t2.filas[0].slice(1).join() == '105,120' && t2.filas[1].slice(1).join() == '115,125');
    T('sin errores en la consola', errs.length == 0);
  }

  // ================================================================ 3. TESTS SIN RESULTADOS CALCULABLES
  {
    const mT = modelo('todos', SOLO_T, 'detallado', 'todos'), vac = tablas(mT).find(t => /sin resultados calculables/.test(t.tit));
    T('sin resultados · los registros seleccionados sin variables siguen visibles en una tabla propia (fecha, test y procedencia)', !!vac && vac.cols.join() == 'Fecha,Test,Procedencia,Estado' && vac.filas.length == 4 && vac.filas.map(f => f[0]).join() == '13 dic 2026,14 dic 2026,15 dic 2026,16 dic 2026');
    T('sin resultados · se rotulan «Sin resultados calculables» (indicación breve) y conservan su test y procedencia', vac.filas[0][1] == 'Dinamometría' && vac.filas[0][2] == '«Hombro»' && vac.filas[0][3] == 'Sin resultados calculables' && vac.filas[2][1] == 'Salto' && vac.filas[2][2] == 'Evaluación general' && vac.filas[2][3] == 'Sin resultados calculables');
    T('sin resultados · un error de cálculo identificado se distingue de la ausencia de resultados (y dice el motivo)', /^Error de cálculo: valor de fuerza no válido/.test(vac.filas[1][3]) && /^Error de cálculo: el aterrizaje no es posterior/.test(vac.filas[3][3]) && notas(mT).some(x => /no es lo mismo que no tener resultados/.test(x)));
    T('sin resultados · ausencia ≠ 0 ≠ error: el valor 0 medido sale como 0 en su tabla, los vacíos no salen en ninguna tabla de valores ni como 0', (t => t && t.filas.slice(0, 2).every(f => f[1] == '0'))(tablas(mT).find(t => /Hombro/.test(t.tit) && /^Dinamometría/.test(t.tit))) && tablas(mT).filter(t => !/sin resultados/.test(t.tit)).every(t => t.cols.slice(1).every(c => !/^1[3-6] dic/.test(c))));
    T('sin resultados · no entran en gráficas ni en cambios (la tabla de «Hombro» solo tiene la fecha del valor 0 y ningún «Cambio»)', (t => t.cols.length == 2 && !t.cols.includes('Cambio'))(tablas(mT).find(t => /Hombro/.test(t.tit) && /^Dinamometría/.test(t.tit))));
    // resumido: mismo criterio temporal (primera y última fecha por test y procedencia); el error de la última fecha sigue visible
    const mR = modelo('todos', SOLO_T, 'resumido', 'todos'), vr = tablas(mR).find(t => /sin resultados/.test(t.tit));
    T('sin resultados · también en el informe resumido (con su criterio temporal: primera y última fecha de cada test y procedencia) y avisa del recorte', !!vr && vr.filas.every(f => vac.filas.some(g => g[0] == f[0])) && vr.filas.some(f => /Error de cálculo/.test(f[3])) && vr.filas.length < vac.filas.length && notas(mR).some(x => /primera y la última fecha/.test(x)));
    const gCMJ = tablas(mR).find(t => /^Salto · CMJ\s+·\s+Evaluación general/.test(t.tit));
    T('resumido · una tabla de una procedencia con 3 fechas muestra solo la primera y la última (6 nov, 1 dic) y lo avisa', !!gCMJ && gCMJ.cols.slice(1, 3).map(fecha).join() == '6 nov,1 dic' && gCMJ.cols[3] == 'Cambio' && notas(mR).some(x => /primera y la última fecha/.test(x)));
    T('sin resultados · si TODO lo seleccionado carece de resultados, el apartado no desaparece', (m => tablas(m).length == 1 && /sin resultados/.test(tablas(m)[0].tit) && tablas(m)[0].filas.length == 2)(modelo(['dn1', 'sn1'], SOLO_T, 'detallado')));
    T('sin errores en la consola', errs.length == 0);
  }

  // ================================================================ 4. CONSERVACIÓN DE LOS REGISTROS Y SIN REGRESIONES DE PAGINACIÓN / AUTOAJUSTE
  {
    const mT = modelo('todos', SOLO_T, 'detallado', 'todos');   // (selecciona todos los registros antes de leerlos)
    const R = JSON.parse(ev('JSON.stringify(infiInforme(st.clients[0],infiCfgR(st.clients[0].id),"2026-12-20").secciones.find(s=>s.id=="tests").registros.map(r=>[r.id,r.estado,r.variables.length]))'));
    T('conservación · cada registro seleccionado aparece: los 4 sin resultados en su tabla y los demás con al menos una variable', R.filter(r => r[1] != 'ok').length == 4 && R.filter(r => r[1] == 'ok').length == R.length - 4 && R.filter(r => r[1] == 'ok').every(r => r[2] > 0));
    T('conservación · generar el informe (detallado y resumido) no modifica ningún dato guardado', ev('JSON.stringify(st.clients)') == antes);
    const GEN = m => JSON.parse(ev(`(m=>{const g=pdfcGenera(m),P=g.P,pg=PDFI_DENS.map(d=>pdfiPaginas(m,d));return JSON.stringify({n:g.doc.getNumberOfPages(),k:g.k,fallos:P.fallos,min:Math.min(...P.log.filter(l=>l.y>24&&l.y<281).map(l=>l.sz)),pg,vacias:Array.from({length:g.doc.getNumberOfPages()},(_,i)=>i+1).filter(p=>!P.log.some(l=>l.p==p&&l.y>24&&l.y<281))})})(${J(m)})`));
    const todo = modelo('todos', { resumen: 1, historial: 1, evolucion: 1, anotaciones: 1, objetivos: 1, tests: 1 }, 'detallado', 'todos'), gd = GEN(todo), gr = GEN(modelo('todos', { resumen: 1, evolucion: 1, tests: 1 }, 'resumido', 'todos'));
    T('paginación · el informe completo y el resumido se dibujan sin fallos, sin páginas vacías y con letra ≥ 8 pt', [gd, gr].every(g => g.fallos.length == 0 && g.vacias.length == 0 && g.min >= 8));
    T('autoajuste · se sigue eligiendo la densidad con menos páginas', [gd, gr].every(g => g.n == Math.min(...g.pg)));
    T('sin errores en la consola', errs.length == 0);
  }
});
