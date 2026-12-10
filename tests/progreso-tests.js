// Bloque 3 (v-43): registro común de tests y Progreso por procedencia (general / vinculado a la lesión / sin vincular durante su periodo).
const { open } = require('./lib.js');
const H = open({});
H.run(async ({ w, d, clk, set, tab, T, errs, S, flush }) => {
  const ev = c => w.eval(c), J = JSON.stringify;
  const reg = (o) => `Object.assign({u:'N',gesto:'Extensión',seg:'Rodilla',ang:90,cuerpo:'Sentado',peso:80},${J(o)})`;
  ev(`const c=st.clients.find(x=>x.id=='k2');c.weight='80';
    c.cases=[{id:'lA',name:'Rodilla dcha',status:'Activa',opened:'2026-11-01',zones:[],entries:[]},{id:'lB',name:'Hombro izq',status:'Alta',opened:'2026-09-01',closed:'2026-10-01',zones:[],entries:[]},{id:'lC',name:'Lesión vacía',status:'Activa',opened:'2026-12-05',zones:[],entries:[]}];
    c.dinamos=[${reg({ id: 'd1', date: '2026-11-10', izq: 300, der: 330, les: 'lA' })},${reg({ id: 'd2', date: '2026-11-15', izq: 310, der: 330 })},${reg({ id: 'd3', date: '2026-11-20', izq: 250, der: 330, les: 'lB' })},${reg({ id: 'd4', date: '2026-08-01', izq: 200, der: 330 })},${reg({ id: 'd5', date: '2026-09-15', izq: 220, der: 330 })}];
    c.saltos=[{id:'s1',date:'2026-11-10',tipo:'CMJ',fps:240,fd:100,fa:232,les:'lA'},{id:'s2',date:'2026-11-10',tipo:'SJ',fps:240,fd:100,fa:222},{id:'s3',date:'2026-11-10',tipo:'SJ',fps:240,fd:100,fa:226,les:'lB'}];save()`);
  const V = (les, ori) => ev(`prVars(st.clients.find(x=>x.id=='k2'),${J(les)}${ori === undefined ? '' : ',' + J(ori)})`);
  const fz = (les, ori) => { const z = V(les, ori).find(z => z.t == 'dinamo' && /fuerza izquierda/.test(z.s)); return z ? z.p.map(q => q.ent).sort().join() : '' };
  const ie = (les, ori) => V(les, ori).some(z => /Índice de elasticidad/.test(z.s));

  // ---- 1. Sin lesión de referencia ----
  T('sin lesión, por defecto: todos los resultados del paciente (los 5 tests)', fz('') == 'd1,d2,d3,d4,d5' && fz('', 't') == 'd1,d2,d3,d4,d5');
  T('sin lesión, «solo generales»: los que no están vinculados (d2, d4, d5)', fz('', 'g') == 'd2,d4,d5');
  T('sin lesión, «solo vinculados a alguna lesión»: d1 y d3', fz('', 'v') == 'd1,d3');
  T('un modo que no existe sin lesión («vp») vuelve al de por defecto', fz('', 'vp') == 'd1,d2,d3,d4,d5');
  // ---- 2. Con lesión de referencia ----
  T('lesión A, por defecto: vinculados a ella + sin vincular de su periodo (d1 y d2). NO entra d3 (vinculado a otra lesión aunque sea de su periodo) ni d4/d5 (fuera del periodo)', fz('lA') == 'd1,d2' && fz('lA', 'vp') == 'd1,d2');
  T('lesión A, «solo vinculados»: d1', fz('lA', 'v') == 'd1');
  T('lesión A, «solo del periodo sin vincular»: d2', fz('lA', 'p') == 'd2');
  T('lesión A, «solo generales»: los sin vincular de cualquier fecha (d2, d4, d5)', fz('lA', 'g') == 'd2,d4,d5');
  T('lesión A, «todos del paciente»: los 5', fz('lA', 't') == 'd1,d2,d3,d4,d5');
  T('lesión B (de alta, periodo sep–oct): vinculado d3 + sin vincular de su periodo d5 (no d4, de agosto; no d1, de otra lesión)', fz('lB') == 'd3,d5');
  T('un modo «p» o «vp» no existe sin lesión y viceversa: se ignora lo que no corresponde', fz('lA', 'zzz') == 'd1,d2');
  // ---- 3. Los índices solo salen de los resultados que entran ----
  T('índice de elasticidad (CMJ y SJ del mismo día): lesión A por defecto sí (CMJ vinculado + SJ sin vincular del periodo)', ie('lA'));
  T('lesión A «solo vinculados»: solo hay CMJ (el SJ no está vinculado) → NO hay índice', !ie('lA', 'v'));
  T('lesión B: su SJ vinculado (s3) pero ningún CMJ → no hay índice; ni se mezclan los CMJ/SJ de la lesión A', !ie('lB'));
  T('todo el paciente: CMJ y los SJ → sí', ie('', 't'));
  const iev = (les, ori) => { const z = V(les, ori).find(z => /Índice de elasticidad/.test(z.s)); return z ? z.p[0].v : null };
  T('el índice usa solo el SJ de la procedencia elegida (lesión A: SJ s2 de 0,5 s; todos: el mejor de s2 y s3)', iev('lA') !== null && iev('', 't') !== null && Math.abs(iev('lA') - iev('', 't')) > 1e-6 && iev('lA') > iev('', 't'));   // con todo entra el SJ de s3 (más alto) y el índice baja
  const hs = (les, ori) => V(les, ori).filter(z => z.t == 'salto' && /^Altura/.test(z.s)).map(z => z.s + ':' + z.p.length).sort().join();
  T('alturas de salto: con la lesión A y «solo vinculados» solo el CMJ vinculado; con «todos» entran los 3', /CMJ:1/.test(hs('lA', 'v')) && !/SJ/.test(hs('lA', 'v')) && /SJ:2/.test(hs('lA', 't')));
  // ---- 4. Origen de cada punto ----
  const orig = (les, ori) => { const z = V(les, ori).find(z => z.t == 'dinamo' && /fuerza izquierda/.test(z.s)); return z.p.map(q => q.ent + '=' + q.src).join(' | ') };
  const o = orig('lA');
  T('cada punto dice su procedencia: vinculado a «Rodilla dcha» / sin vincular durante el periodo', /d1=Dinamometría · .*vinculado a «Rodilla dcha»/.test(o) && /d2=Dinamometría · .*sin vincular, durante el periodo de la lesión/.test(o));
  T('sin lesión: «evaluación general» o «vinculado a …»', /d4=.*evaluación general/.test(orig('', 't')) && /d3=.*vinculado a «Hombro izq»/.test(orig('', 't')));
  // ---- 5. Pantalla de Progreso ----
  tab('cli'); clk('#plist [data-a=selc][data-id=k2]'); clk('[data-a=ptab][data-v=pro]');
  const sel = () => d.getElementById('prori'), opts = () => [...sel().options].map(x => x.value).join();
  T('con tests guardados hay un selector «Resultados de tests» (sin lesión: todos · generales · vinculados)', !!sel() && opts() == 't,g,v' && sel().value == 't');
  set('#prles', 'lA');
  T('al elegir una lesión el selector cambia (vinculados + periodo · solo vinculados · solo periodo · generales · todos) y vuelve al valor por defecto', opts() == 'vp,v,p,g,t' && sel().value == 'vp');
  ev("prg.k='dinamo';prg.d=prVars(cc(),prg.les,prg.ori).find(z=>/fuerza izquierda/.test(z.s)).id;prPintar()");
  const tabla = () => d.querySelector('#prg .prdet') ? d.querySelector('#prg .prdet').textContent : '';
  T('la tabla de datos enseña la procedencia de cada punto', /vinculado a «Rodilla dcha»/.test(tabla()) && /sin vincular, durante el periodo/.test(tabla()));
  T('la nota explica qué se está viendo y que no implica que sea de su tratamiento', /vinculados a esta lesión y los registrados durante su periodo/.test(d.getElementById('prg').textContent) && /no significa que corresponda a su tratamiento/.test(d.getElementById('prg').textContent));
  set('#prori', 'v'); T('«solo vinculados» deja solo el test vinculado (1 punto)', ev('prg.ori') == 'v' && (tabla().match(/vinculado a/g) || []).length == 1 && !/sin vincular/.test(tabla()));
  set('#prori', 'p'); T('«solo del periodo sin vincular»', /sin vincular, durante el periodo/.test(tabla()) && !/vinculado a «/.test(tabla()));
  set('#prori', 't'); T('«todos los resultados» vuelve a enseñar los 5 puntos', (tabla().match(/Dinamometría ·/g) || []).length == 5);
  set('#prles', 'lB'); T('cambiar de lesión devuelve el selector a su valor por defecto', ev('prg.ori') === '' && sel().value == 'vp');
  set('#prles', 'lC'); T('una lesión sin nada con esta selección avisa y deja los selectores a mano', /no tiene registros clínicos, cargas ni tests con esta selección/.test(d.getElementById('prg').textContent) && !!d.getElementById('prori') && !!d.getElementById('prles'));
  set('#prles', ''); T('«Todas las lesiones» vuelve a los modos sin lesión', opts() == 't,g,v');
  T('sin referencias antiguas a «la pestaña Salto» en Progreso', !/pestaña Salto/.test(d.getElementById('prg').textContent) && !/pestaña Salto/.test(ev('prCuerpo.toString()')) && !/pestaña Salto/.test(ev('prVars.toString()')));
  T('un paciente sin tests no tiene el selector', (() => { tab('cli'); clk('#plist [data-a=selc][data-id=k1]'); clk('[data-a=ptab][data-v=pro]'); return !d.getElementById('prori') })());
  // ---- 6. Un test futuro entra con una sola alta en el registro ----
  ev(`TESTREG.fake={n:'Test ficticio',l:'fakes',pt:'fake',vars:c=>[{id:'f:1',rk:0,s:'Valor',u:'u',p:(c.fakes||[]).map((r,i)=>({d:r.date,v:r.v,ent:r.id,n:i,src:'Test ficticio'}))}]};PR_T.fake='Test ficticio';PR_D.fake='Variable';
    const c=st.clients.find(x=>x.id=='k2');c.fakes=[{id:'fk1',date:'2026-11-12',v:5,les:'lA'},{id:'fk2',date:'2026-11-13',v:7}]`);
  const fk = (les, ori) => { const z = V(les, ori).find(z => z.id == 'f:1'); return z ? z.p.map(q => q.ent).join() : '' };
  T('un test nuevo dado de alta en TESTREG entra en Progreso con los mismos filtros de procedencia (sin tocar Progreso)', fk('', 't') == 'fk1,fk2' && fk('lA', 'v') == 'fk1' && fk('lA') == 'fk1,fk2' && fk('', 'g') == 'fk2');
  T('y se puede vincular/desvincular con la misma función y se cuenta en tsDeLesion', ev("tsVincula(st.clients.find(x=>x.id=='k2'),'fake','fk2','lA')") === true && ev("tsDeLesion(st.clients.find(x=>x.id=='k2'),'lA').filter(x=>x.kind=='fake').length") === 2);
  ev('delete TESTREG.fake;delete PR_T.fake;delete PR_D.fake;delete st.clients.find(x=>x.id=="k2").fakes');
  T('sin errores de JavaScript en toda la prueba', errs.length == 0, errs.join(' | '));
});
