// Bloque 4 (v-44): los tests vinculados a una lesión salen en su cronología (línea de tiempo + lista), mezclados por fecha con las anotaciones.
// Solo se CONSULTAN (tsDeLesion): no se duplica ningún registro ni cambia la forma de los datos.
const LOC = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const { open } = require('./lib.js');
const H = open({});
H.run(async ({ w, d, clk, set, tab, T, errs, S }) => {
  const ev = c => w.eval(c), J = JSON.stringify, dia = n => LOC(new Date(Date.now() - n * 864e5));
  const en = (id, date, type, text) => ({ id, n: Date.parse(date), date, type, text, pain: '', meas: [] });
  ev(`(()=>{const c=st.clients.find(x=>x.id=='k2');c.weight='80';
    c.cases=[{id:'lA',name:'Rodilla dcha',status:'Activa',opened:'${dia(30)}',zones:[],entries:${J([en('e1', dia(25), 'Evaluación', 'Inicio'), en('e2', dia(10), 'Tratamiento', 'Manual')])}},
             {id:'lB',name:'Hombro izq',status:'Alta',opened:'${dia(200)}',closed:'${dia(150)}',zones:[],entries:[]}];
    c.dinamos=[{id:'d1',date:'${dia(10)}',gesto:'Extensión',seg:'Rodilla',ang:'90',cuerpo:'Sentado',u:'N',izq:'320',der:'400',peso:'80',note:'Buen esfuerzo',les:'lA'},
               {id:'d2',date:'${dia(5)}',gesto:'Extensión',seg:'Rodilla',ang:'90',cuerpo:'Sentado',u:'N',izq:'380',der:'400',peso:'80',les:'lA'},
               {id:'d3',date:'${dia(20)}',gesto:'Flexión',seg:'Hombro',u:'N',izq:'200',der:'210',peso:'80',les:'lB'},
               {id:'d4',date:'${dia(15)}',gesto:'Flexión',seg:'Rodilla',u:'N',izq:'100',der:'110',peso:'80'}];
    c.saltos=[{id:'s1',date:'${dia(25)}',tipo:'CMJ',fps:240,fd:100,fa:236,les:'lA'},{id:'s2',date:'${dia(3)}',tipo:'CMJ',fps:240,fd:100,fa:236}];
    save()})()`);
  const q = s => d.querySelector(s), qa = s => [...d.querySelectorAll(s)], txt = s => (q(s) || {}).textContent || '';
  const abre = id => { tab('cli'); clk('#plist [data-a=selc][data-id=k2]'); clk('[data-a=ptab][data-v=cli]'); clk(`#ptabc [data-a=fgo][data-id=${id}]`) };
  const antes = J(S().clients.find(x => x.id == 'k2'));
  abre('lA');
  const filas = () => qa('.fent').map(e => (e.classList.contains('fts') ? 'T:' : 'A:') + (e.querySelector('.ftsn') || e.querySelector('.fh .mut') || {}).textContent);

  T('lista: salen las 2 anotaciones y SOLO los 3 tests vinculados a esta lesión (2 dinamometrías y 1 salto), no los de otra lesión ni los sin vincular',
    qa('.fent').length == 5 && qa('.fts').length == 3 && !/Hombro/.test(txt('#ptabc')) && qa('.fts').every(e => /Test de (Dinamometría|Salto)/.test(e.textContent)));
  T('orden: de la más antigua a la más reciente, mezclados por fecha; en el mismo día primero la anotación y luego el test', J(filas()) == J(['A:Evaluación', 'T:Test de Salto', 'A:Tratamiento', 'T:Test de Dinamometría', 'T:Test de Dinamometría']));
  T('cada test lleva su nombre «Test de …» y es visualmente distinto (punto con otra forma y color)', qa('.fts .fdot.ftsd').length == 3 && qa('.fent:not(.fts) .fdot.ftsd').length == 0);
  T('resumen en una línea: protocolo y asimetría en la dinamometría; altura y modalidad en el salto', qa('.fts .ftss').some(x => /Extensión de rodilla · 90º · Sentado · asimetría/.test(x.textContent)) && qa('.fts').some(e => /CMJ/.test(e.querySelector('.ftss').textContent) && /cm/.test(e.querySelector('.ftss').textContent)));
  T('la asimetría del resumen usa el mismo criterio de color (la de 20 % en rojo, la de 5 % no)', qa('.fts .ftss .dmrojo').length == 1 && /20 %/.test(txt('.fts .ftss .dmrojo')));
  T('el detalle está plegado al principio', qa('.ftsdet').length == 0 && qa('.ftsh')[0].getAttribute('aria-expanded') == 'false');
  clk('.fts .ftsh[data-id=d1]');
  T('al tocar un test se despliega en el sitio (sin salir de la lesión) con protocolo, lados, N/kg, asimetría, peso y nota', qa('.ftsdet').length == 1 && /Lado izquierdo/.test(txt('.ftsdet')) && /320 N \(4,00 N\/kg\)/.test(txt('.ftsdet')) && /Lado derecho/.test(txt('.ftsdet')) && /Asimetría/.test(txt('.ftsdet')) && /más débil: izquierdo/.test(txt('.ftsdet')) && /80 kg/.test(txt('.ftsdet')) && /Buen esfuerzo/.test(txt('.ftsdet')) && !!q('.lesbar'));
  T('el detalle es de solo lectura (sin botones de editar ni borrar) y dice dónde se edita', !q('.ftsdet button') && /Tests → Dinamometría/.test(txt('.ftsdet')));
  clk('.fts .ftsh[data-id=s1]');
  T('abrir otro test cierra el anterior y enseña el detalle del salto (altura, tiempo de vuelo, fps)', qa('.ftsdet').length == 1 && /Altura \(tiempo de vuelo\)/.test(txt('.ftsdet')) && /Tiempo de vuelo/.test(txt('.ftsdet')) && /240/.test(txt('.ftsdet')));
  clk('.fts .ftsh[data-id=s1]');
  T('tocar otra vez lo pliega', qa('.ftsdet').length == 0);

  T('línea de tiempo: un punto por anotación (2) y uno por test vinculado (3), y la leyenda lo explica', qa('.ftlb .ftd').length == 5 && qa('.ftlb .ftdt').length == 3 && /Test/.test(txt('.ftlg')));
  // ---- Línea de tiempo desplazable, con la fecha de cada punto debajo ----
  const etq = () => qa('.ftll').map(x => x.textContent);
  T('cada punto lleva su fecha debajo, sin año (es del mismo año que la lesión), una sola vez por día, y no hay fecha de inicio abajo a la izquierda', etq().filter(x => /^\d+ [a-z]{3}$/.test(x)).length == 3 && !qa('.ftlt').length && etq().includes('Inicio') && /Hoy/.test(etq().join()) && !etq().some(x => /2026/.test(x)));
  const mw = () => parseInt(q('.ftlb').style.minWidth);
  T('con pocos puntos la tarjeta casi no necesita ancho extra (cabe en un móvil o poco más)', mw() < 600);
  ev(`(()=>{const c=st.clients.find(x=>x.id=='k2'),f=c.cases.find(x=>x.id=='lA');for(let i=0;i<14;i++)f.entries.push({id:'m'+i,n:100+i,date:'${dia(2)}'.slice(0,8)+'0'+(i%3+1),type:'Nota',text:'x',pain:'',meas:[]});f.entries.push({id:'ma',n:1,date:'${dia(29)}',type:'Nota',text:'y',pain:'',meas:[]},{id:'mb',n:2,date:'${dia(28)}',type:'Nota',text:'y',pain:'',meas:[]});render()})()`);
  T('con muchos puntos juntos la tarjeta se ensancha (posición proporcional a los días) para que las fechas no se pisen', mw() > 600 && mw() <= 2400 && qa('.ftlb .ftd').length > 15);
  const sc = q('.ftls'), pxs = qa('.ftll').filter(x => x.style.top).map(x => x.style.top);
  T('si una fecha no cabe en la misma fila baja a otra fila en vez de pisarse', new Set(pxs).size >= 1 && qa('.ftll').every(x => /^\d+px$/.test(x.style.top)));
  ev("render()");
  // rueda del ratón
  Object.defineProperty(q('.ftls'), 'scrollWidth', { value: 1500, configurable: true }); Object.defineProperty(q('.ftls'), 'clientWidth', { value: 400, configurable: true });
  const rueda = (dy, dx = 0) => { const e = new w.WheelEvent('wheel', { deltaY: dy, deltaX: dx, bubbles: true, cancelable: true }); q('.ftls').dispatchEvent(e); return e.defaultPrevented };
  q('.ftls').scrollLeft = 0;
  T('en el ordenador la rueda del ratón desplaza la línea de tiempo de lado', rueda(120) === true && q('.ftls').scrollLeft == 120);
  T('al llegar al final la rueda deja de capturarse (la página sigue su scroll)', (q('.ftls').scrollLeft = 1100, rueda(120) === false) && (q('.ftls').scrollLeft = 0, rueda(-120) === false));
  T('un gesto horizontal del trackpad no se toca (ya desplaza solo)', rueda(0, 80) === false);
  // se recuerda la posición al repintar
  q('.ftls').scrollLeft = 300; q('.ftls').dispatchEvent(new w.Event('scroll', { bubbles: false }));
  ev("render()");
  T('al repintar (por ejemplo al desplegar un test) la línea de tiempo vuelve a donde estaba', q('.ftls').scrollLeft == 300);
  // gestos: con scroll lateral real el dedo mueve la línea de tiempo y no cambia de pantalla; sin scroll sigue el gesto de siempre
  Object.defineProperty(q('.ftls'), 'scrollWidth', { value: 1500, configurable: true }); Object.defineProperty(q('.ftls'), 'clientWidth', { value: 400, configurable: true });
  T('sobre la tarjeta con scroll el gesto de cambiar de pantalla no empieza', ev("gsOrigenOk(document.querySelector('.ftlb'))") === false);
  Object.defineProperty(q('.ftls'), 'scrollWidth', { value: 400, configurable: true });
  T('si no hay scroll (todo cabe) el gesto de siempre funciona sobre la tarjeta', ev("gsOrigenOk(document.querySelector('.ftlb'))") === true);
  ev(`(()=>{const f=st.clients.find(x=>x.id=='k2').cases.find(x=>x.id=='lA');f.entries=f.entries.filter(e=>!/^m/.test(e.id));render()})()`);
  ev(`(()=>{const f=st.clients.find(x=>x.id=='k2').cases.find(x=>x.id=='lA');f.entries.push({id:'mo',n:3,date:'2025-12-30',type:'Nota',text:'año anterior',pain:'',meas:[]});render()})()`);
  T('un punto de otro año que el inicio de la lesión lleva el año en su fecha', etq().includes('30 dic 2025'));
  ev(`(()=>{const f=st.clients.find(x=>x.id=='k2').cases.find(x=>x.id=='lA');f.entries=f.entries.filter(e=>e.id!='mo');render()})()`);
  T('el punto de un test dice la fecha y el test al pasar el cursor', qa('.ftlb .ftdt').every(x => /Test de/.test(x.getAttribute('title'))));
  T('cada tipo tiene su fondo suave y su color: evaluación ámbar, tratamiento verde, nota gris y test azul (distintos entre sí y sin rojo)', (() => { const c = qa('.fent').map(e => e.getAttribute('style').match(/--c:(#\w+)/)[1]); return new Set(c).size == 3 && c.includes('#E8943A') && c.includes('#1D9E75') && c.includes('#378ADD') && !c.some(x => /^#(D|E|F)[0-3]/i.test(x) && x != '#E8943A') })() && qa('.fent.fcl').length == qa('.fent').length);
  T('la leyenda de la línea de tiempo usa los mismos colores', qa('.ftlg i').map(x => x.style.background).join() != '' && qa('.ftlg i').length == 4);
  T('sin cambiar nada: los registros del paciente quedan idénticos (solo se consulta)', J(S().clients.find(x => x.id == 'k2')) == antes);

  // lesión sin tests: todo como antes
  abre('lB');
  T('otra lesión: solo sus propios tests (1 dinamometría) y su línea de tiempo', qa('.fts').length == 1 && /Flexión de hombro/.test(txt('.fts')) && qa('.ftlb .ftdt').length == 1);
  ev("st.clients.find(x=>x.id=='k2').cases.push({id:'lC',name:'Sin tests',status:'Activa',opened:'" + dia(3) + "',zones:[],entries:[]});save();render()");
  abre('lC');
  T('una lesión sin anotaciones ni tests sigue diciendo «Sin anotaciones todavía» y no enseña punto de test ni leyenda de test', /Sin anotaciones todavía/.test(txt('.lesbar').length ? d.getElementById('app').textContent : '') && qa('.ftdt').length == 0 && !/Test/.test(txt('.ftlg')));

  // desvincular y borrar
  abre('lA');
  ev("tsVincula(cc(),'dinamo','d2','');save();render()");
  T('si se quita el vínculo de un test desaparece de la cronología (el test se conserva)', qa('.fts').length == 2 && !!ev("cc().dinamos.find(x=>x.id=='d2')"));
  ev("tsDesvincula(cc(),'lA');save();render()");
  T('si la lesión pierde sus vínculos (p. ej. al borrarla) la cronología no enseña ningún test', qa('.fts').length == 0);

  T('sin errores en consola', errs.length == 0);
});
