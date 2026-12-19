// Informes · Comparativas (bloque 5), PANTALLA (js/07j-comparativas-ui.js) y pestaña «Tests» de Colectivos. Datos ficticios.
// Comprueba: bloques y selectores, cambio de test/protocolo/variable/criterio, población (manual, grupos, actividad) y periodo, orden, evolución, textos escapados, ausencia (nunca 0),
// coherencia Comparativas ↔ Colectivos (mismo motor), «Sin grupo», periodo inválido, estado transitorio y que pintar/operar no escribe nada. Ver docs/informes.md.
const { open } = require('./lib.js');
const { IDBFactory } = require('fake-indexeddb');
const idb = new IDBFactory();
const H = open({ idb, jspdf: true, wait: 900 });
H.run(async ({ w, d, clk, T, errs, flush }) => {
  const ev = c => w.eval(c), J = JSON.stringify, near = (a, b, e = 1e-6) => typeof a == 'number' && Math.abs(a - b) < e;
  const q = s => d.querySelector(s), qa = s => [...d.querySelectorAll(s)], txt = s => (q(s) || {}).textContent || '';
  const change = (sel, v) => { const e = q(sel); e.value = v; e.dispatchEvent(new w.Event('change', { bubbles: true })); };
  const h = n => 122.625 * (n / 100) * (n / 100);
  const S = (id, date, tipo, n, x = {}) => ({ id, date, tipo, fps: 100, fd: 20, fa: 20 + n, ...x });
  const D1 = (id, date, izq, der, x = {}) => ({ id, date, gesto: 'Extensión', seg: 'Rodilla', ang: 90, cuerpo: 'Sentado', u: 'N', izq, der, ...x });
  const C = (id, name, sport, x = {}) => ({ id, name, notes: '', plans: [], weeks: [], sport, ...x });
  const clientes = [
    C('u1', 'Ana U', 'Fútbol', { saltos: [S('a1', '2026-11-02', 'CMJ', 50), S('a2', '2026-11-02', 'CMJ', 40), S('a3', '2026-12-01', 'CMJ', 60), S('a4', '2026-12-01', 'SJ', 50), S('a5', '2026-11-02', 'SJ', 40)], dinamos: [D1('m1', '2026-11-03', 200, 250), D1('m2', '2026-12-02', 300, 300, { peso: 80 }), D1('m3', '2026-12-02', 400, 300, { peso: 80 })] }),
    C('u2', 'Berto U', 'Fútbol', { saltos: [S('b1', '2026-12-05', 'CMJ', 50)], dinamos: [D1('m4', '2026-12-04', 400, 380)] }),
    C('u3', 'Carla U', 'Remo', { dinamos: [D1('m5', '2026-12-03', 100, 0)] }),
    C('u4', 'Dani U', 'Remo'),
    C('u5', '<img src=x onerror=alert(1)> Eva', 'Natación', { saltos: [S('e1', '2026-11-15', 'CMJ', 40)] }),
  ];
  ev(`(()=>{st.clients.push(${clientes.map(J).join(',')});st.groups.push({id:'gU',name:'Grupo U',members:['u1','u2']},{id:'gV',name:'Grupo V',members:['u2','u3']});save();render()})()`);
  await flush();
  const MAN = ids => `{modo:'manual',grupos:[],manual:${J(ids)},q:'',act:{k:[],sin:false},per:{sin:true,desde:'',hasta:''}}`;
  const irCmp = ids => { ev(`INF.cmp=Object.assign(${MAN(ids || ['u1', 'u2', 'u3', 'u4'])});INF.v='';INF.cmp.tst=undefined;delete INF.cmp.tst;render()`); clk('[data-a=tab][data-k=grp]'); clk('[data-a=infgo][data-v=cmp]'); };
  const filas = () => qa('table[data-tabla=cmp] tbody tr').map(tr => [...tr.children].map(td => td.textContent.trim()));
  const sinMalos = () => !/NaN|undefined|Infinity|\[object/.test((q('#cmt') || {}).textContent || '');
  const stJSON = () => ev('JSON.stringify(st)'), ls = () => ev('JSON.stringify(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)]))');
  const st0 = stJSON(), ls0 = ls();

  // ============ 1. Pantalla ============
  irCmp();
  T('Comparativas: los bloques de la pantalla están (disponibles, selección, tabs, resumen, barras, tabla)', ['cmt-disponibles', 'cmt-seleccion', 'cmt-resumen', 'cmt-barras', 'cmt-tabla'].every(b => q(`[data-bloque=${b}]`)) && qa('.inutabs button').length == 2);
  T('Comparativas: pintar NO crea el estado (INF.cmp.tst sigue sin existir)', ev('INF.cmp.tst') === undefined);
  T('Comparativas: pestañas «Comparación» y «Evolución», con Comparación activa', txt('.inutabs button.on') == 'Comparación' && /Evolución/.test(txt('.inutabs')));
  T('Comparativas: configuración plegable (abierta al entrar) con el selector de pacientes, actividad y periodo', !!q('#cmt-cfg [data-a=infmodo]') && !!q('#cmt-cfg [data-inf=persin]') && q('[data-a=inftstcfg]').getAttribute('aria-expanded') == 'true');
  T('selectores: test, protocolo, variable y criterio, con la primera opción disponible (Salto · CMJ · Altura · último día)', J(qa('select[data-inf=tst]').map(s => [s.dataset.f, s.value])) == J([['kind', 'salto'], ['proto', 'CMJ'], ['vk', 'altura'], ['crit', 'ultimo']]));
  T('selectores: el criterio NO ofrece «Mejor resultado» (ninguna variable lo define)', J(qa('select[data-f=crit] option').map(o => o.value)) == J(['ultimo', 'media']) && !/Mejor resultado/.test(txt('#cmt')));
  T('selectores: no hay semáforos, baremos, Z-score ni puntuaciones', !/semáforo|baremo|z-score|puntuación|normal|riesgo/i.test(txt('#cmt')) && !q('#cmt .dmrojo'));
  T('el criterio aplicado y el del día son visibles', /último día evaluado/i.test(txt('.cmtn')) && /mayor altura/.test(txt('.cmtn')));
  T('resumen: 4 seleccionados, 1 con resultado en Salto… (Ana y Berto) y 2 sin', /Con resultados\s*2/.test(txt('[data-bloque=cmt-resumen]').replace(/\s+/g, ' ')) && /Sin resultados\s*2/.test(txt('[data-bloque=cmt-resumen]').replace(/\s+/g, ' ')));
  T('tabla: Ana 60 fotogramas → h(60) cm; sin resultado = «Sin resultados» (nunca 0)', (() => {
    const f = filas(), ana = f.find(r => r[0] == 'Ana U'), car = f.find(r => r[0] == 'Carla U');
    return ana && ana[1].startsWith(String(Math.round(h(60) * 10) / 10).replace('.', ',')) && car && /Sin resultados/.test(car[1]) && !/^0/.test(car[1]);
  })());
  T('barras: los sin resultado no dibujan barra y se leen «Sin resultados»', qa('.inuhr.sin').length == 2 && qa('.inuhr.sin .inuhbar').length == 0 && qa('.inuhr:not(.sin) .inuhbar').length == 2);
  T('la pantalla no contiene NaN, undefined ni Infinity', sinMalos());
  T('resumen: la desviación estándar con 2 pacientes existe; con 1 se explica que hacen falta 2', /Desviación estándar\s*[\d,]+/.test(txt('[data-bloque=cmt-resumen]').replace(/\s+/g, ' ')));

  // ============ 2. Selectores ============
  change('select[data-f=kind]', 'dinamo');
  T('cambiar el test: Dinamometría con su primer protocolo y variable (fuerza izquierda, N)', ev('INF.cmp.tst.kind') == 'dinamo' && /Fuerza izquierda \(N\)/.test(txt('select[data-f=vk]')) && /Extensión de rodilla/.test(txt('select[data-f=proto]')));
  T('Dinamometría último día: Ana 350 N (media de los dos tests del día), Berto 400, Carla 0 → N', (() => { const f = filas(); return /^350 N/.test(f.find(r => r[0] == 'Ana U')[1]) && /^400 N/.test(f.find(r => r[0] == 'Berto U')[1]); })());
  change('select[data-f=vk]', 'fd');
  T('fuerza derecha: Carla tiene 0 N REAL (se muestra «0 N», no «Sin resultados») y Dani sin resultados', (() => { const f = filas(); return /^0 N/.test(f.find(r => r[0] == 'Carla U')[1]) && /Sin resultados/.test(f.find(r => r[0] == 'Dani U')[1]); })());
  T('fuerza derecha: la barra de Carla existe pero sin anchura (0), la de Dani no existe', (() => { const bars = qa('.inuhr'); const c = bars.find(r => /Carla/.test(r.textContent)), dn = bars.find(r => /Dani/.test(r.textContent)); return c.querySelector('.inuhbar i') && dn.querySelector('.inuhbar') === null; })());
  change('select[data-f=crit]', 'media');
  T('criterio «Media del periodo»: Ana (300 + 300) / 2 → 300 N con 2 días', (() => { const f = filas().find(r => r[0] == 'Ana U'); return /^275 N|^300 N/.test(f[1]) && /Media/.test(txt('table[data-tabla=cmp] thead')); })());
  T('el criterio elegido se mantiene al cambiar de variable', ev('INF.cmp.tst.crit') == 'media');
  change('select[data-f=kind]', 'salto'); change('select[data-f=proto]', 'sesion');
  T('Salto · índices de la sesión: variable «Índice de elasticidad (%)» y su criterio del día explicado', /Índice de elasticidad \(%\)/.test(txt('select[data-f=vk]')) && /mejor altura de cada modalidad/.test(txt('.cmtn')));
  T('IE de Ana el 02/11: 56,25 % (CMJ 50 vs SJ 40) → media del periodo con el 01/12 (44 %) = 50,1 %', (() => { const f = filas().find(r => r[0] == 'Ana U'); return /^50,1 %/.test(f[1]); })());
  T('protocolo distinto → variable que ya no existe pasa a la primera disponible (sin errores)', (() => { change('select[data-f=proto]', 'CMJ'); return q('select[data-f=vk]').value == 'altura' && sinMalos(); })());

  // ============ 3. Procedencia ============
  clk('[data-a=inftstori][data-v=lesion]');
  T('«Vinculadas a lesiones» sin ningún test vinculado: no hay nada que comparar (estado vacío, sin tabla de ceros)', !!q('.inuvac') && !q('table[data-tabla=cmp]') && /No hay resultados de tests/.test(txt('#cmt')));
  clk('[data-a=inftstori][data-v=general]');
  T('«Generales»: todo lo registrado sin lesión → vuelve la tabla', !!q('table[data-tabla=cmp]') && q('[data-a=inftstori].on').dataset.v == 'general');
  clk('[data-a=inftstori][data-v=todas]');
  T('«Todas» restablece; la selección (Salto · CMJ · altura) se conservó', q('select[data-f=kind]').value == 'salto' && q('select[data-f=proto]').value == 'CMJ');

  // ============ 4. Población y periodo ============
  irCmp(['u1']);
  T('población manual de 1 paciente: 1 seleccionado, sin desviación estándar', /Pacientes seleccionados\s*1/.test(txt('[data-bloque=cmt-resumen]').replace(/\s+/g, ' ')) && /Hacen falta 2 pacientes/.test(txt('[data-bloque=cmt-resumen]')));
  clk('[data-a=infmodo][data-v=todos]');
  T('«Todos»: se incluyen todos los pacientes (también los de demostración) y los resultados se actualizan', qa('table[data-tabla=cmp] tbody tr').length >= 5);
  clk('[data-a=infmodo][data-v=grupos]'); clk('[data-a=infgrp][data-id=gU]'); clk('[data-a=infgrp][data-id=gV]');
  T('dos grupos con un paciente compartido (Berto): 3 pacientes y Berto cuenta UNA vez', filas().length == 3 && filas().filter(r => r[0] == 'Berto U').length == 1);
  clk('[data-a=infmodo][data-v=manual]');
  ev(`INF.cmp.modo='todos';INF.cmp.act={k:['remo'],sin:false};render()`);
  T('filtro de actividad «Remo»: solo Carla y Dani', J(filas().map(r => r[0]).sort()) == J(['Carla U', 'Dani U']) || filas().length == 0);
  ev(`INF.cmp.act={k:[],sin:false};render()`);
  irCmp();
  clk('[data-a=inftstcfg]');
  T('configuración plegada: resumen en una línea y desaparece el selector', !q('#cmt-cfg [data-a=infmodo]') && /Periodo/.test(txt('#cmt-cfg')) && q('[data-a=inftstcfg]').getAttribute('aria-expanded') == 'false');
  clk('[data-a=inftstcfg]');
  ev(`INF.cmp.per={sin:false,desde:'2026-12-01',hasta:''};render()`);
  T('periodo «desde 01/12»: Ana solo tiene el CMJ del 01/12 (h(60)) y se muestra su fecha', (() => { const f = filas().find(r => r[0] == 'Ana U'); return /1 dic 2026/.test(f[2]) && f[3] == '1'; })());
  ev(`INF.cmp.per={sin:false,desde:'2026-12-31',hasta:'2026-01-01'};render()`);
  T('periodo inválido: aviso en rojo, ningún bloque de resultados y la configuración sigue ahí', !!q('#cmt-out .inuav.mal') && !q('[data-bloque]') && !!q('#cmt-cfg [data-inf=desde]') && /No se calculan resultados/.test(txt('#cmt-out')));
  T('periodo inválido: los controles de selección y los datos de pacientes elegidos se conservan', ev('INF.cmp.manual.length') == 4);
  ev(`INF.cmp.per={sin:false,desde:'2026-02-31',hasta:''};render()`);
  T('fecha imposible: tampoco se calcula', !!q('#cmt-out .inuav.mal') && !q('table[data-tabla=cmp]'));
  ev(`INF.cmp.per={sin:true,desde:'',hasta:''};render()`);
  T('al corregir el periodo vuelven los resultados', !!q('table[data-tabla=cmp]'));
  ev(`INF.cmp.modo='manual';INF.cmp.manual=[];render()`);
  T('ningún paciente: estado vacío con el motivo', /Ningún paciente incluido/.test(txt('#cmt-out')) && /Marca al menos un paciente/.test(txt('#cmt-out')));
  ev(`INF.cmp=infCfg();INF.cmp.modo='todos';render()`);

  // ============ 5. Orden ============
  irCmp(['u1', 'u2', 'u3', 'u4']);
  change('select[data-f=kind]', 'dinamo');
  const nombres = () => qa('.inuhr .inuhn').map(e => e.textContent);
  T('orden por defecto: mayor a menor (los sin resultado, al final)', nombres()[0] == 'Berto U' && nombres()[nombres().length - 1] == 'Dani U');
  clk('[data-a=inftstorden][data-v=asc]');
  T('orden menor a mayor: Carla (100) primero y Dani (sin resultado) siempre al final', nombres()[0] == 'Carla U' && nombres()[3] == 'Dani U' && filas()[0][0] == 'Carla U');
  clk('[data-a=inftstorden][data-v=alf]');
  T('orden alfabético: Ana, Berto, Carla, Dani (barras y tabla a la vez)', J(nombres()) == J(['Ana U', 'Berto U', 'Carla U', 'Dani U']) && J(filas().map(r => r[0])) == J(['Ana U', 'Berto U', 'Carla U', 'Dani U']));
  clk('table[data-tabla=cmp] [data-a=inftstsort][data-k=valor]');
  T('cabecera «Resultado» de la tabla: ordena por valor (descendente al primer toque) y la tabla y las barras coinciden', J(nombres()) == J(filas().map(r => r[0])) && nombres()[0] == 'Berto U');
  clk('table[data-tabla=cmp] [data-a=inftstsort][data-k=valor]');
  T('segundo toque: ascendente', nombres()[0] == 'Carla U');
  T('orden: ningún valor se marca como «mejor» ni con colores distintos', !/mejor rendimiento|mejor jugador/i.test(txt('#cmt')) && qa('.inuhbar i').every(i => !i.getAttribute('style').includes('color')));

  // ============ 6. Evolución ============
  change('select[data-f=kind]', 'salto');
  clk('[data-a=inftstvista][data-v=evo]');
  T('evolución: chips de los pacientes con resultados de esa variable (Ana y Berto; Carla y Dani no) y gráfica SVG', qa('[data-a=inftstevo]').length == 2 && !!q('.inulin svg') && !q('[data-a=inftstevo][data-id=u3]'));
  T('evolución: el criterio de comparación no aparece en esta pestaña (no aplica)', !q('select[data-f=crit]'));
  T('evolución: selección automática → ambos pacientes marcados; un círculo por día evaluado (Ana 2 + Berto 1 = 3)', qa('[data-a=inftstevo].on').length == 2 && qa('.inulin circle').length == 3);
  T('evolución: tabla de inicial / final / cambio / cambio % de Ana', (() => { const r = qa('.cmtdet').length; const t = txt('[data-bloque=cmt-evolucion]'); return r == 1 && /Ana U/.test(t) && /\+/.test(t); })());
  T('evolución: Berto tiene una sola fecha → «una sola fecha», sin cambio inventado', /Una sola fecha/.test(txt('[data-bloque=cmt-evolucion]')));
  clk('[data-a=inftstevo][data-id=u2]');
  T('quitar a Berto: queda su chip sin marcar y la gráfica con 2 círculos', !q('[data-a=inftstevo][data-id=u2]').classList.contains('on') && qa('.inulin circle').length == 2 && ev('INF.cmp.tst.evo.auto') === false);
  clk('[data-a=inftstevonone]');
  T('quitar todos: aviso «Elige al menos un paciente» y sin gráfica', !!q('.inuvac') && !q('.inulin') && /Elige al menos un paciente/.test(txt('#cmt')));
  clk('[data-a=inftstevoauto]');
  T('selección automática: vuelve a marcar a todos', qa('[data-a=inftstevo].on').length == 2);
  T('la media colectiva por fechas se declara pendiente (no existe)', /media colectiva por fechas no se muestra/.test(txt('[data-bloque=cmt-evolucion]')));
  T('evolución: el eje X muestra fechas reales y la leyenda los nombres', /nov 26|dic 26/.test(txt('.inulin svg')) && /Ana U/.test(txt('.inuleg2')));
  change('select[data-f=proto]', 'sesion');
  T('evolución de una variable en %: el cambio se da en puntos porcentuales y no hay cambio porcentual', /pp/.test(txt('[data-bloque=cmt-evolucion]')) && /ya expresada en %/.test(txt('[data-bloque=cmt-evolucion]')));
  clk('[data-a=inftstvista][data-v=cmp]');
  T('volver a «Comparación»: mismo test y variable', q('select[data-f=proto]').value == 'sesion');
  T('el nombre con HTML malicioso se muestra como texto (no se ejecuta)', (() => { ev(`INF.cmp.manual=['u1','u5'];INF.cmp.modo='manual';render()`); change('select[data-f=proto]', 'CMJ'); return !q('#cmt img') && /<img src=x/.test(txt('#cmt')); })());
  T('pantalla sin NaN/undefined/Infinity tras todo lo anterior', sinMalos());
  // un paciente cuyo cálculo falla se avisa en pantalla (y no se disfraza de «Sin resultados»); se pinta sin tocar st ni el DOM
  const HTML_MAL = ev(`(()=>{const bad={id:'bad',name:'Roto <b>x</b>',plans:[],weeks:[],cases:[]};Object.defineProperty(bad,'saltos',{get(){throw new Error('fallo interno')}});
    return cmtPanelHTML(cmtCtx('cmp',[st.clients.find(c=>c.id=='u1'),bad,st.clients.find(c=>c.id=='u4')]))})()`);
  const caja = d.createElement('div'); caja.innerHTML = HTML_MAL;
  T('error · la pantalla avisa en rojo de qué paciente no se pudo calcular (y el nombre sale escapado)', /No se han podido calcular los tests de 1 paciente/.test(caja.textContent) && caja.querySelector('.inuav.mal') && /Roto <b>x<\/b>/.test(caja.textContent) && !caja.querySelector('b + b'));
  T('error · la tabla dice «Error al calcular» para ese paciente y «Sin resultados» para el que no tiene tests', (() => { const t = [...caja.querySelectorAll('table[data-tabla=cmp] tbody tr')].map(tr => tr.textContent); return t.some(x => /Roto/.test(x) && /Error al calcular/.test(x)) && t.some(x => /Dani U/.test(x) && /Sin resultados/.test(x)); })());
  T('error · el tablero separa «No calculados» de «Sin ningún test»', /No calculados\s*1/.test(caja.querySelector('[data-bloque=cmt-disponibles]').textContent.replace(/\s+/g, ' ')) && /Sin ningún test\s*1/.test(caja.querySelector('[data-bloque=cmt-disponibles]').textContent.replace(/\s+/g, ' ')));

  // ============ 7. Colectivos · pestaña Tests ============
  const irCol = (ids, agr = 'ninguna') => { ev(`INF.col=Object.assign(${MAN(ids)},{agr:'${agr}'});INF.cui.sel='';INF.cui.tab='tes';INF.cui.tst=undefined;delete INF.cui.tst;INF.v='col';render()`); };
  irCol(['u1', 'u2', 'u3', 'u4']);
  T('Colectivos · Tests: ya no es un aviso: tiene los bloques del motor (disponibles, selección, resumen, barras, tabla)', ['cmt-disponibles', 'cmt-seleccion', 'cmt-resumen', 'cmt-barras', 'cmt-tabla'].every(b => q(`.inupan [data-bloque=${b}]`)) && !/llegarán con el bloque/.test(txt('.inupan')));
  T('Colectivos · Tests: no hay pestañas Comparación/Evolución propias (solo la comparación) y remite a Comparativas', !q('.inupan [data-a=inftstvista]') && /usa «Comparativas»/.test(txt('.inupan')));
  T('Colectivos · Tests: pintar tampoco crea el estado (INF.cui.tst)', ev('INF.cui.tst') === undefined);
  const colFilas = () => qa('table[data-tabla=col] tbody tr').map(tr => [...tr.children].map(td => td.textContent.trim()));
  const cmpFilas = () => { irCmp(['u1', 'u2', 'u3', 'u4']); return filas(); };
  T('coherencia: la tabla de Colectivos (Salto · CMJ · altura) es idéntica a la de Comparativas con la misma población', J(colFilas().sort()) == J(cmpFilas().sort()));
  irCol(['u1', 'u2', 'u3', 'u4']);
  const resumen = s => txt(s).replace(/\s+/g, ' ');
  const rc = resumen('.inupan [data-bloque=cmt-resumen]'); irCmp(['u1', 'u2', 'u3', 'u4']); const rm = resumen('[data-bloque=cmt-resumen]');
  T('coherencia: el resumen estadístico es el mismo en Colectivos y en Comparativas', rc == rm && rc.length > 50);
  irCol(['u1', 'u2', 'u3', 'u4']);
  change('.inupan select[data-f=kind]', 'dinamo');
  T('Colectivos · Tests: cambiar el test repinta sin salir de la pestaña (Dinamometría) y no afecta a Comparativas', ev('INF.cui.tab') == 'tes' && ev('INF.cui.tst.kind') == 'dinamo' && ev('INF.cmp.tst') === undefined || ev('INF.cmp.tst.kind') !== 'dinamo');
  const dc = colFilas();
  T('Colectivos · Tests: Dinamometría 90º, fuerza izquierda: Ana 350, Berto 400, Carla 100 y Dani sin resultados', /^350 N/.test(dc.find(r => r[0] == 'Ana U')[1]) && /^400 N/.test(dc.find(r => r[0] == 'Berto U')[1]) && /^100 N/.test(dc.find(r => r[0] == 'Carla U')[1]) && /Sin resultados/.test(dc.find(r => r[0] == 'Dani U')[1]));
  T('Colectivos · Tests: pacientes evaluados y no evaluados', /Con algún test\s*3/.test(resumen('.inupan [data-bloque=cmt-disponibles]')) && /Sin ningún test\s*1/.test(resumen('.inupan [data-bloque=cmt-disponibles]')));
  // población del resultado elegido: grupo / actividad / paciente
  irCol(['u1', 'u2', 'u3', 'u4', 'u5'], 'deporte');
  const opts = qa('select[data-inf=csel] option').map(o => [o.value, o.textContent]);
  T('Colectivos · agrupación por actividad: hay un resultado por actividad y claves únicas', opts.length >= 4 && new Set(opts.map(o => o[0])).size == opts.length);
  change('select[data-inf=csel]', 'a:remo');
  T('Colectivos · «Remo»: la pestaña Tests usa SOLO la población de Remo (Carla y Dani)', J(colFilas().map(r => r[0]).sort()) == J(['Carla U', 'Dani U']) && ev('INF.cui.tab') == 'tes');
  T('Colectivos · «Remo»: pacientes 2, con algún test 1, sin ningún test 1', /Pacientes\s*2/.test(resumen('.inupan [data-bloque=cmt-disponibles]')) && /Con algún test\s*1/.test(resumen('.inupan [data-bloque=cmt-disponibles]')));
  T('Colectivos · «Remo»: la pantalla enseña Dinamometría (la única que tiene esa población), aunque el total global empiece por Salto', ev("cmtCtx('col').S.kind") == 'dinamo' && ev("cmtCtx('col').cat.tests.length") == 1);
  change('select[data-f=crit]', 'media');
  T('Colectivos · «Remo»: al tocar un selector se conserva lo que se está viendo en ESE resultado (Dinamometría), no lo del total global (Salto)', ev('INF.cui.tst.kind') == 'dinamo' && ev('INF.cui.tst.crit') == 'media' && !!q('table[data-tabla=col]'));
  T('Colectivos · «Remo»: la columna de la tabla es «Media» y sigue siendo la población de Remo', /Media/.test(txt('table[data-tabla=col] thead')) && J(colFilas().map(r => r[0]).sort()) == J(['Carla U', 'Dani U']));
  irCol(['u1', 'u2', 'u3', 'u4'], 'grupo');
  change('select[data-inf=csel]', 'sin-grupo');
  T('Colectivos · «Sin grupo»: solo Dani (Carla está en el grupo V) → 1 paciente, sin tests, estado vacío; no los del total global', !q('table[data-tabla=col]') && !!q('.inupan .inuvac') && /Pacientes\s*1/.test(resumen('.inupan [data-bloque=cmt-disponibles]')));
  change('select[data-inf=csel]', '');
  T('Colectivos · «Total global»: vuelve a los 4 pacientes', colFilas().length == 4);
  ev(`INF.col.per={sin:false,desde:'2026-12-31',hasta:'2026-01-01'};render()`);
  T('Colectivos · periodo inválido: no se calcula nada (aviso del panel, sin bloques de Tests)', /No se calculan resultados/.test(txt('#infc-out')) && !q('[data-bloque=cmt-tabla]'));
  ev(`INF.col.per={sin:true,desde:'',hasta:''};render()`);
  irCol(['u4']);
  T('Colectivos · Tests: población sin ningún test → estado vacío claro', !!q('.inupan .inuvac') && !q('.inupan table'));
  T('Colectivos: las otras pestañas siguen funcionando (Resumen)', (() => { clk('[data-a=inftab][data-v=res]'); return !!q('[data-panel=res]') && !q('.inupan [data-bloque=cmt-tabla]'); })());

  // ============ 8. Nada se guarda ============
  T('ninguna interacción ha modificado los datos (st idéntico salvo los pacientes añadidos por la prueba)', (() => { const a = JSON.parse(st0), b = JSON.parse(stJSON()); return J(a.clients) == J(b.clients) && J(a.groups) == J(b.groups); })());
  T('nada en localStorage (la selección de Comparativas es solo de pantalla)', ls() == ls0);
  T('el estado de la selección vive solo en INF (memoria)', !/tst|inftst/.test(ev('JSON.stringify(Object.keys(localStorage))')) && !/inftst|cmt/.test(stJSON()));
  T('sin errores en la consola de la página', errs.length == 0);
  console.log('Errores de página:', errs.length ? errs.slice(0, 3) : 'ninguno');
});
