// Bloque 3 (v-43): registro común de tests y Progreso por procedencia (general / vinculado a la lesión / sin vincular durante su periodo).
const { open } = require('./lib.js');
const H = open({});
H.run(async ({ w, d, clk, set, tab, T, errs, S, flush }) => {
  const ev = c => w.eval(c), J = JSON.stringify;
  const reg = (o) => `Object.assign({u:'N',gesto:'Extensión',seg:'Rodilla',ang:90,cuerpo:'Sentado',peso:80},${J(o)})`;
  ev(`const c=st.clients.find(x=>x.id=='k2');c.weight='80';
    c.cases=[{id:'lA',name:'Rodilla dcha',status:'Activa',opened:'2026-11-01',zones:[],entries:[]},{id:'lB',name:'Hombro izq',status:'Alta',opened:'2026-09-01',closed:'2026-10-01',zones:[],entries:[]},{id:'lC',name:'Lesión vacía',status:'Activa',opened:'2026-12-05',zones:[],entries:[]}];
    c.dinamos=[${reg({ id: 'd1', date: '2026-11-10', izq: 300, der: 330, les: 'lA' })},${reg({ id: 'd2', date: '2026-11-15', izq: 310, der: 330 })},${reg({ id: 'd3', date: '2026-11-20', izq: 250, der: 330, les: 'lB' })},${reg({ id: 'd4', date: '2026-08-01', izq: 200, der: 330 })},${reg({ id: 'd5', date: '2026-09-15', izq: 220, der: 330 })}];
    c.saltos=[{id:'s1',date:'2026-11-10',tipo:'CMJ',fps:240,fd:100,fa:232,les:'lA'},{id:'s2',date:'2026-11-10',tipo:'SJ',fps:240,fd:100,fa:222},{id:'s3',date:'2026-11-10',tipo:'SJ',fps:240,fd:100,fa:226,les:'lB'},{id:'s4',date:'2026-08-01',tipo:'CMJ',fps:240,fd:100,fa:236},{id:'s5',date:'2026-08-01',tipo:'SJ',fps:240,fd:100,fa:224}];save()`);
  const V = (les, ori) => ev(`prVars(st.clients.find(x=>x.id=='k2'),${J(les)}${ori === undefined ? '' : ',' + J(ori)})`);
  const fz = (les, ori) => { const z = V(les, ori).find(z => z.t == 'dinamo' && /fuerza izquierda/.test(z.s)); return z ? z.p.map(q => q.ent).sort().join() : '' };
  const ie = (les, ori) => V(les, ori).some(z => /Índice de elasticidad/.test(z.s));

  // ---- 1. Sin lesión de referencia ----
  T('sin lesión, por defecto: todos los resultados del paciente (los 5 tests)', fz('') == 'd1,d2,d3,d4,d5' && fz('', 't') == 'd1,d2,d3,d4,d5');
  T('sin lesión, «solo generales»: los que no están vinculados (d2, d4, d5)', fz('', 'g') == 'd2,d4,d5');
  T('sin lesión, «solo vinculados a alguna lesión»: d1 y d3', fz('', 'v') == 'd1,d3');
  T('un modo que no existe sin lesión («vp») vuelve al de por defecto', fz('', 'vp') == 'd1,d2,d3,d4,d5');   // «vp» no existe sin lesión: vuelve a «todos»
  // ---- 2. Con lesión de referencia ----
  T('lesión A, por defecto: TODOS los registros del protocolo: vinculados a ella (d1), sin vincular de su periodo (d2), vinculados a OTRA lesión (d3) y sin vincular de antes/después (d4, d5), cada grupo en su color', fz('lA') == 'd1,d2,d3,d4,d5' && fz('lA', 't') == 'd1,d2,d3,d4,d5');
  T('lesión A «sin los sin vincular de fuera del periodo»: d1, d2, d3', fz('lA', 'vpo') == 'd1,d2,d3');
  T('lesión A, «sin otras lesiones»: solo d1 y d2', fz('lA', 'vp') == 'd1,d2');
  T('lesión A, «solo vinculados»: d1', fz('lA', 'v') == 'd1');
  T('lesión A, «solo del periodo sin vincular»: d2', fz('lA', 'p') == 'd2');
  T('lesión A, «solo generales»: los sin vincular de cualquier fecha (d2, d4, d5)', fz('lA', 'g') == 'd2,d4,d5');
  T('lesión A, «todos del paciente»: los 5', fz('lA', 't') == 'd1,d2,d3,d4,d5');
  T('lesión B (de alta, periodo sep–oct): vinculado d3 + sin vincular de su periodo d5 + vinculado a la otra lesión d1 (no d4, de agosto)', fz('lB') == 'd1,d2,d3,d4,d5' && fz('lB', 'vpo') == 'd1,d3,d5' && fz('lB', 'vp') == 'd3,d5');
  T('un modo «p» o «vp» no existe sin lesión y viceversa: se ignora lo que no corresponde', fz('lA', 'zzz') == 'd1,d2,d3,d4,d5');
  // ---- 3. Los índices solo salen de los resultados que entran ----
  const iep = (les, ori) => { const z = V(les, ori).find(z => /Índice de elasticidad/.test(z.s)); return z ? z.p.map(q => q.d).join() : '' };
  T('índice de elasticidad: lesión A (por defecto) lo calcula con su CMJ vinculado y su SJ del periodo (10-nov) y, aparte, el de los sin vincular (1-ago); NO mezcla el SJ de la lesión B (mismo día)', iep('lA') == '2026-08-01,2026-11-10' && iep('lA', 'vpo') == '2026-11-10');
  T('lesión A «solo vinculados»: solo hay CMJ (el SJ no está vinculado) → NO hay índice', iep('lA', 'v') === '');
  T('lesión B: su SJ vinculado y el CMJ de la lesión A están en grupos distintos → no hay índice el 10-nov (nunca se mezclan lesiones); solo el de los sin vincular (1-ago)', iep('lB') == '2026-08-01' && iep('lB', 'vpo') === '');
  T('todo el paciente: cada grupo calcula su índice por separado → solo sale el de los generales (1-ago: CMJ y SJ sin vincular), no uno mezclando lesiones el 10-nov', iep('', 't') == '2026-08-01');
  T('solo generales: igual (1-ago)', iep('', 'g') == '2026-08-01');
  const hs = (les, ori) => V(les, ori).filter(z => z.t == 'salto' && /^Altura/.test(z.s)).map(z => z.s + ':' + z.p.length).sort().join();
  T('alturas de salto: con la lesión A y «solo vinculados» solo el CMJ vinculado; con «todos» entran todos (2 CMJ y 3 SJ)', /CMJ:1/.test(hs('lA', 'v')) && !/SJ/.test(hs('lA', 'v')) && /CMJ:2/.test(hs('lA', 't')) && /SJ:3/.test(hs('lA', 't')));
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
  T('al elegir una lesión el selector cambia (esta + periodo + otras lesiones · sin otras · solo vinculados · solo periodo · generales · todos) y queda en el valor por defecto', opts() == 't,vpo,vp,v,p,g' && sel().value == 't');
  ev("prg.k='dinamo';prg.d=prVars(cc(),prg.les,prg.ori).find(z=>/fuerza izquierda/.test(z.s)).id;prPintar()");
  const tabla = () => d.querySelector('#prg .prdet') ? d.querySelector('#prg .prdet').textContent : '';
  T('la tabla de datos enseña la procedencia de cada punto', /vinculado a «Rodilla dcha»/.test(tabla()) && /sin vincular, durante el periodo/.test(tabla()));
  T('la nota explica qué se está viendo y que no implica que sea de su tratamiento', /los sin vincular/.test(d.getElementById('prg').textContent) && /vinculados a otras lesiones/.test(d.getElementById('prg').textContent) && /no significa que corresponda a su tratamiento/.test(d.getElementById('prg').textContent));
  set('#prori', 'v'); T('«solo vinculados» deja solo el test vinculado (1 punto)', ev('prg.ori') == 'v' && (tabla().match(/vinculado a/g) || []).length == 1 && !/sin vincular/.test(tabla()));
  set('#prori', 'p'); T('«solo del periodo sin vincular»', /sin vincular, durante el periodo/.test(tabla()) && !/vinculado a «/.test(tabla()));
  set('#prori', 't'); T('«todos los resultados» vuelve a enseñar los 5 puntos', (tabla().match(/Dinamometría ·/g) || []).length == 5);
  set('#prori', 't');
  // series de colores
  const ser = (les, ori) => ev(`(()=>{const c=st.clients.find(x=>x.id=='k2'),V=prVars(c,${J(les)},${J(ori)}),vy=V.find(z=>z.t=='dinamo'&&/fuerza izquierda/.test(z.s));return prPuntos(V,c,'fecha',vy).G})()`);
  T('series: esta lesión, la otra lesión, los sin vincular del periodo y los de fuera del periodo van en series distintas (cada una con su color), la de esta lesión primero', J(ser('lA', 't')) == J(['«Rodilla dcha» (esta lesión)', '«Hombro izq» (otra lesión)', 'Sin vincular · periodo de la lesión', 'Sin vincular · fuera de su periodo']) && ser('lA', 'vpo').length == 3);
  T('sin lesión: una serie por lesión y otra para los generales', J(ser('', 't')) == J(['«Rodilla dcha»', '«Hombro izq»', 'General (sin lesión)']));
  T('con una sola procedencia no hay series (un solo color, sin leyenda)', J(ser('lA', 'v')) == J(['']) || ser('lA', 'v').length == 1);
  set('#prles', 'lA'); ev("prg.k='dinamo';prg.d=prVars(cc(),prg.les,prg.ori).find(z=>/fuerza izquierda/.test(z.s)).id;prPintar()");
  T('el gráfico enseña una leyenda con las 4 series y 4 colores distintos de puntos', d.querySelectorAll('#prg .prleg .prlg').length == 4 && new Set([...d.querySelectorAll('#prg .prm')].map(e => e.getAttribute('fill'))).size == 4);
  T('la tabla de datos nombra la serie de cada punto («otra lesión») y no repite la procedencia dos veces', /vinculado a «Hombro izq»/.test(d.querySelector('#prg .prdet').textContent));
  set('#prori', 'v'); T('con una sola procedencia desaparece la leyenda', d.querySelectorAll('#prg .prleg .prlg').length == 0);
  set('#prori', 't');
  set('#prles', 'lB'); T('cambiar de lesión devuelve el selector a su valor por defecto', ev('prg.ori') === '' && sel().value == 't');
  set('#prles', 'lC'); set('#prori', 'v'); T('una lesión sin nada con esta selección avisa y deja los selectores a mano', /no tiene registros clínicos, cargas ni tests con esta selección/.test(d.getElementById('prg').textContent) && !!d.getElementById('prori') && !!d.getElementById('prles'));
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
