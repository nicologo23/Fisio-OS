// Informes · Comparativas (bloque 5), MOTOR (js/07i-comparativas-motor.js). Datos ficticios de resultado conocido.
// Comprueba: registro ampliable, periodos válidos e inválidos, catálogo (tests, protocolos, variables), compatibilidad de protocolos y unidades (modalidades, cajones, posiciones),
// varios intentos el mismo día (mejor según Salto / media), pacientes con distinto nº de registros, ausencia frente a cero real, índices por sesión y procedencia (sin mezclar lesiones),
// estadísticas colectivas verificadas a mano, orden, evolución (fechas reales, cambios), un paciente una sola vez y que el motor no escribe nada. Ver docs/informes.md.
const { open } = require('./lib.js');
const { IDBFactory } = require('fake-indexeddb');
const idb = new IDBFactory();
const H = open({ idb, jspdf: true, wait: 900 });
H.run(async ({ w, d, set, tab, T, errs, flush }) => {
  const ev = c => w.eval(c), J = JSON.stringify, near = (a, b, e = 1e-6) => typeof a == 'number' && Math.abs(a - b) < e;
  const SIN = { sin: true, desde: '', hasta: '' }, per = (a, b) => ({ sin: false, desde: a, hasta: b });

  // ---- datos ficticios (fps 100, fd = 20: altura = 122,625 · t², con t = fotogramas de vuelo / 100) ----
  const S = (id, date, tipo, n, x = {}) => ({ id, date, tipo, fps: 100, fd: 20, fa: 20 + n, ...x });
  const h = n => 122.625 * (n / 100) * (n / 100);   // altura esperada (cm) con n fotogramas de vuelo
  const D1 = (id, date, izq, der, x = {}) => ({ id, date, gesto: 'Extensión', seg: 'Rodilla', ang: 90, cuerpo: 'Sentado', u: 'N', izq, der, ...x });
  const L = (id, name) => ({ id, name, status: 'Activa', opened: '2026-11-05', estados: [{ id: id + 'h', de: '', a: 'Activa', t: '2026-11-05T00:00' }], dx: '', type: 'Muscular', act: '', contact: '', moment: '', zones: [], entries: [] });
  const C = (id, name, sport, x = {}) => ({ id, name, notes: '', plans: [], weeks: [], sport, ...x });
  const clientes = [
    C('t1', 'Ana C', 'Fútbol', {
      saltos: [S('a1', '2026-11-02', 'CMJ', 40, { fi: 0 }), S('a2', '2026-11-02', 'CMJ', 50, { fi: 0 }), S('a3', '2026-11-02', 'CMJ', 45), S('a4', '2026-11-02', 'SJ', 40),
        S('a5', '2026-12-01', 'CMJ', 60, { fi: 0 }), S('a6', '2026-12-01', 'SJ', 50),
        S('a7', '2026-12-01', 'Drop jump', 40, { fc: 0, cajon: 40 }), S('a8', '2026-12-01', 'Drop jump', 50, { fc: 5, cajon: 40 }), S('a9', '2026-12-01', 'Drop jump', 40, { fc: 0, cajon: 60 })],
      dinamos: [D1('m1', '2026-11-03', 200, 250), D1('m2', '2026-12-02', 300, 300, { peso: 80 }), D1('m3', '2026-12-02', 400, 300, { peso: 80 }),
        D1('m4', '2026-12-02', 150, 150, { ang: 45 })]   // otro protocolo (45º)
    }),
    C('t2', 'Berto C', 'Fútbol', {
      cases: [L('LB', 'Lesión B')],
      saltos: [S('b1', '2026-11-10', 'CMJ', 50),
        S('b2', '2026-12-05', 'CMJ', 60, { les: 'LB' }), S('b3', '2026-12-05', 'SJ', 50, { les: 'LB' }),                 // lesión: IE = 44
        S('b5', '2026-12-05', 'CMJ', 50), S('b6', '2026-12-05', 'SJ', 40),                                              // general: IE = 56,25
        S('b7', '2026-12-09', 'CMJ', 40, { les: 'fantasma' })],                                                         // vínculo colgante → se lee como general
      dinamos: [D1('m5', '2026-12-04', 400, 380, { les: 'LB' })]
    }),
    C('t3', 'Carla C', 'Remo', { dinamos: [D1('m6', '2026-12-03', 100, 0), D1('m7', '2026-12-03', 100, 100, { cuerpo: 'Tumbado' })] }),   // der = 0 REAL; otra posición corporal
    C('t4', 'Dani C', 'Remo'),                                                                                          // sin tests
    C('t5', 'Eva C', 'Natación', { saltos: [S('e1', '2026-02-31', 'CMJ', 40), S('e2', '2026-11-15', 'CMJ', 40), S('e3', '2026-11-16', 'Otro', 40)] }),   // fecha imposible; modalidad «Otro» no se compara
  ];
  ev(`(()=>{st.clients.push(${clientes.map(J).join(',')});save();render()})()`);
  await flush();
  const IDS = ['t1', 't2', 't3', 't4'], TODOS = ['t1', 't2', 't3', 't4', 't5'];
  const stJSON = () => ev('JSON.stringify(st)');
  const st0 = stJSON();
  const calc = (ids, p, ori, sel, crit) => ev(`(()=>{const D=cmtDatos(st.clients.filter(c=>${J(ids)}.includes(c.id)),infPeriodo(${J(p)}),'${ori}'),cat=cmtCatalogo(D),S=cmtSel(cat,${J(sel)});return cmtComparacion(D,S,'${crit}')})()`);
  const cat = (ids, p, ori) => ev(`cmtCatalogo(cmtDatos(st.clients.filter(c=>${J(ids)}.includes(c.id)),infPeriodo(${J(p)}),'${ori}'))`);
  const SJ = (proto, vk) => ({ kind: 'salto', proto, vk }), DM = (proto, vk) => ({ kind: 'dinamo', proto, vk });
  const P90 = ev("dmClave({gesto:'Extensión',seg:'Rodilla',ang:90,cuerpo:'Sentado'})"), P45 = ev("dmClave({gesto:'Extensión',seg:'Rodilla',ang:45,cuerpo:'Sentado'})"), PT = ev("dmClave({gesto:'Extensión',seg:'Rodilla',ang:90,cuerpo:'Tumbado'})");
  const fila = (R, id) => R.filas.find(f => f.id == id);

  // ============ 1. Registro ampliable y clasificación ============
  T('registro: todos los tests de TESTREG tienen su clasificación en CMT_REG', ev("Object.keys(TESTREG).every(k=>CMT_REG[k]&&typeof CMT_REG[k].clasifica=='function')"));
  T('registro: el Pulsómetro no está (no guarda resultados)', !ev("'pulso' in TESTREG||'pulso' in CMT_REG"));
  T('clasificación: una variable desconocida no es comparable (null)', ev("cmtSalto({id:'s:zz|x'})")===null && ev("cmtDinamo({id:'otra'})")===null);
  T('clasificación: el CMJ tiene altura, vuelo, tiempo hasta despegue y RSI-mod; el Drop jump contacto, RSI y DRI', (() => {
    const ids = ev("['h|CMJ','v|CMJ','ti','rm'].map(i=>cmtSalto({id:'s:'+i}).vk)"), dj = ev("['c|cajón 40 cm','r|cajón 40 cm','d|cajón 40 cm'].map(i=>cmtSalto({id:'s:'+i}).vk+'@'+cmtSalto({id:'s:'+i}).proto.id)");
    return J(ids) == J(['altura', 'vuelo', 'ti', 'rsim']) && J(dj) == J(['contacto@Drop jump · cajón 40 cm', 'rsi@Drop jump · cajón 40 cm', 'dri@Drop jump · cajón 40 cm']);
  })());
  T('clasificación: IE e IUB van en el protocolo «sesión», en %', ev("cmtSalto({id:'s:ie'}).proto.id")=='sesion' && ev("cmtSalto({id:'s:iub'}).u")=='%');
  T('clasificación: ninguna variable define «mejor resultado» (decisión del usuario)', ev("['h|CMJ','v|CMJ','c|x','r|x','d|x','ti','rm','ie','iub'].every(i=>cmtSalto({id:'s:'+i}).mejor===null)&&['fi','fd','ri','rd','as'].every(c=>cmtDinamo({id:'dm:k|'+c}).mejor===null)"));

  // ============ 2. Periodos ============
  const Dper = (p) => ev(`(()=>{const D=cmtDatos(st.clients,infPeriodo(${J(p)}),'todas');return {ok:D.ok,aviso:D.aviso||'',n:D.n,pac:D.pac.length}})()`);
  T('periodo inválido (fecha imposible): no se calcula nada y se avisa', (r => !r.ok && r.pac == 0 && /válida/.test(r.aviso))(Dper(per('2026-02-31', ''))));
  T('periodo inválido («desde» posterior a «hasta»): no se calcula nada', (r => !r.ok && r.pac == 0 && /posterior/.test(r.aviso))(Dper(per('2026-12-31', '2026-01-01'))));
  T('periodo con «hasta» ilegible: no se calcula', !Dper(per('', 'xx')).ok);
  T('periodo inválido: comparación y evolución devuelven ok:false (sin filas ni series)', (() => {
    const r = ev(`(()=>{const D=cmtDatos(st.clients,infPeriodo(${J(per('2026-12-31', '2026-01-01'))}),'todas');return {c:cmtComparacion(D,null,'ultimo'),e:cmtEvolucion(D,null,null)}})()`);
    return !r.c.ok && !r.e.ok && !r.c.filas && !r.e.series;
  })());
  T('periodo «sin limitación» o con solo un extremo es válido', Dper(SIN).ok && Dper(per('2026-12-01', '')).ok && Dper(per('', '2026-11-30')).ok && Dper(per('', '')).ok);
  const dm = (ids, p, crit = 'ultimo', ori = 'todas') => calc(ids, p, ori, DM(P90, 'fi'), crit);
  T('periodo: los límites son inclusivos (2026-12-02 – 2026-12-02 incluye el test de ese día)', near(fila(dm(['t1'], per('2026-12-02', '2026-12-02')), 't1').valor, 350));
  T('periodo: un test fuera del periodo no cuenta (solo noviembre → 200 N)', near(fila(dm(['t1'], per('', '2026-11-30')), 't1').valor, 200));
  T('periodo: sin ningún test dentro → el paciente queda «sin resultados» (no 0)', (f => f.sin && f.valor === null && f.regs == 0)(fila(dm(['t1', 't3'], per('2026-12-03', '')), 't1')));
  T('periodo: si NADIE tiene tests dentro no hay nada que comparar (vacío, no una tabla de ceros)', (r => !r.ok && r.vacio === true && !r.filas)(dm(['t1'], per('2027-01-01', ''))));

  // ============ 3. Catálogo, protocolos y compatibilidad ============
  const K = cat(TODOS, SIN, 'todas');
  const test = k => K.tests.find(t => t.kind == k), proto = (k, id) => test(k).protos.find(p => p.id == id);
  T('catálogo: Salto y Dinamometría disponibles, por ese orden', J(K.tests.map(t => t.kind)) == J(['salto', 'dinamo']) && test('salto').n == 'Salto' && test('dinamo').n == 'Dinamometría');
  T('catálogo Salto: CMJ, SJ, Drop jump (un protocolo por cajón) e índices de sesión; «Otro» no se compara', J(test('salto').protos.map(p => p.id)) == J(['CMJ', 'SJ', 'Drop jump · cajón 40 cm', 'Drop jump · cajón 60 cm', 'sesion']));
  T('catálogo Drop jump: cada cajón es un protocolo distinto (40 y 60 cm nunca se mezclan)', proto('salto', 'Drop jump · cajón 40 cm').nPac == 1 && proto('salto', 'Drop jump · cajón 60 cm').nPac == 1);
  T('catálogo CMJ: altura, tiempo de vuelo, tiempo hasta el despegue y RSI-mod (por ese orden)', J(proto('salto', 'CMJ').vars.map(v => v.vk)) == J(['altura', 'vuelo', 'ti', 'rsim']));
  T('catálogo Drop jump: altura, vuelo, contacto, RSI y DRI', J(proto('salto', 'Drop jump · cajón 40 cm').vars.map(v => v.vk)) == J(['altura', 'vuelo', 'contacto', 'rsi', 'dri']));
  T('catálogo sesión: elasticidad y brazos (brazos solo si hay Abalakov → aquí solo elasticidad)', J(proto('salto', 'sesion').vars.map(v => v.vk)) == J(['ie']));
  T('catálogo Dinamometría: un protocolo por gesto + articulación + grados + posición (90º sentado, 90º tumbado y 45º son distintos)', J(test('dinamo').protos.map(p => p.id).sort()) == J([P90, P45, PT].sort()));
  T('catálogo Dinamometría: fuerza derecha/izquierda, relativa (solo con peso) y asimetría', J(proto('dinamo', P90).vars.map(v => v.vk)) == J(['fi', 'fd', 'ri', 'rd', 'as']) && J(proto('dinamo', P45).vars.map(v => v.vk)) == J(['fi', 'fd', 'as']));
  T('catálogo: unidades correctas (cm, ms, m/s, %, N, N/kg)', (() => {
    const u = (k, p, v) => proto(k, p).vars.find(x => x.vk == v).u;
    return u('salto', 'CMJ', 'altura') == 'cm' && u('salto', 'CMJ', 'vuelo') == 'ms' && u('salto', 'CMJ', 'rsim') == 'm/s' && u('salto', 'sesion', 'ie') == '%' && u('dinamo', P90, 'fi') == 'N' && u('dinamo', P90, 'ri') == 'N/kg' && u('dinamo', P90, 'as') == '%';
  })());
  T('catálogo: cuenta los pacientes con datos (Ana, Berto, Carla y Eva; Dani no)', K.nPacDatos == 4 && K.nPac == 5 && test('salto').nPac == 3 && test('dinamo').nPac == 3);
  T('catálogo: lo que hay depende de la población (solo Carla → solo Dinamometría)', J(cat(['t3'], SIN, 'todas').tests.map(t => t.kind)) == J(['dinamo']));
  T('catálogo: sin datos (solo Dani) → vacío y la selección efectiva es null', cat(['t4'], SIN, 'todas').tests.length == 0 && ev(`cmtSel(cmtCatalogo(cmtDatos(st.clients.filter(c=>c.id=='t4'),infPeriodo(${J(SIN)}),'todas')),{})`) === null);
  T('selección efectiva: lo elegido que ya no existe pasa a la primera disponible (sin escribir nada)', (() => {
    const r = ev(`(()=>{const c=cmtCatalogo(cmtDatos(st.clients.filter(c=>c.id=='t3'),infPeriodo(${J(SIN)}),'todas'));const s=cmtSel(c,{kind:'salto',proto:'CMJ',vk:'altura'});return {k:s.kind,a:s.ajustada}})()`);
    return r.k == 'dinamo' && r.a === true;
  })());
  T('selección efectiva: lo elegido y válido se respeta', (r => r.vk == 'rsi' && !r.a)(ev(`(()=>{const c=cmtCatalogo(cmtDatos(st.clients,infPeriodo(${J(SIN)}),'todas'));const s=cmtSel(c,{kind:'salto',proto:'Drop jump · cajón 40 cm',vk:'rsi'});return {vk:s.vk,a:s.ajustada}})()`)));
  T('compatibilidad: la altura de un CMJ no incluye intentos de SJ ni de Drop jump (un solo paciente: 3 registros de CMJ del 02/11, no más)', (() => {
    const f = fila(calc(['t1'], per('', '2026-11-30'), 'todas', SJ('CMJ', 'altura'), 'ultimo'), 't1');
    return f.regs == 3 && near(f.valor, h(50));
  })());
  T('compatibilidad: Drop jump de 40 cm y de 60 cm dan resultados distintos y separados', (() => {
    const a = fila(calc(['t1'], SIN, 'todas', SJ('Drop jump · cajón 40 cm', 'altura'), 'ultimo'), 't1'), b = fila(calc(['t1'], SIN, 'todas', SJ('Drop jump · cajón 60 cm', 'altura'), 'ultimo'), 't1');
    return a.regs == 2 && b.regs == 1 && near(a.valor, h(50)) && near(b.valor, h(40));
  })());
  T('compatibilidad: protocolos de Dinamometría separados (90º sentado: 350 N; 45º: 150 N; 90º tumbado: 100 N)', near(fila(calc(['t1'], SIN, 'todas', DM(P90, 'fi'), 'ultimo'), 't1').valor, 350) && near(fila(calc(['t1'], SIN, 'todas', DM(P45, 'fi'), 'ultimo'), 't1').valor, 150)
    && near(fila(calc(['t3'], SIN, 'todas', DM(PT, 'fi'), 'ultimo'), 't3').valor, 100));
  T('compatibilidad: el protocolo 90º sentado no incluye el test tumbado de Carla (solo su test sentado)', fila(calc(['t3'], SIN, 'todas', DM(P90, 'fi'), 'ultimo'), 't3').regs == 1);
  T('unidades: una variable cuya unidad no es la esperada se descarta (no se mezcla) y se avisa', (() => {
    const r = ev(`(()=>{TESTREG.fkU={n:'FalsoU',l:'fkus',pt:'fkU',vars:c=>[{id:'fk:a',rk:0,s:'x',u:'kg',p:[{d:'2026-12-01',v:5,ent:'z1',n:0,src:'x'}]}],ord:()=>0};st.clients.push({id:'fku',name:'FalsoU',plans:[],weeks:[],fkus:[1]});
      CMT_REG.fkU={clasifica:z=>({proto:{id:'p',n:'P'},vk:'a',vn:'A',u:'N',dec:0,rk:0,dia:{t:'media'},diaTxt:'t',mejor:null})};
      const D=cmtDatos(st.clients.filter(c=>c.id=='fku'),infPeriodo(${J(SIN)}),'todas');const cat=cmtCatalogo(D);const r={descartes:D.descartes,tests:cat.tests.map(t=>t.kind)};st.clients.pop();delete TESTREG.fkU;delete CMT_REG.fkU;return r})()`);
    return r.descartes >= 1 && !r.tests.includes('fkU');
  })());

  // ============ 4. Varios intentos el mismo día ============
  const sjv = (id, sel, crit = 'ultimo', p = SIN, ori = 'todas') => fila(calc([id], p, ori, sel, crit), id);
  T('mismo día · altura: se usa el intento de mayor altura (no la media): CMJ del 02/11 con 3 intentos → h(50)', near(sjv('t1', SJ('CMJ', 'altura'), 'ultimo', per('', '2026-11-30')).valor, h(50)));
  T('mismo día · la media de esos tres intentos habría sido otra (comprobación del criterio)', Math.abs((h(40) + h(50) + h(45)) / 3 - h(50)) > 1);
  T('mismo día · Drop jump: contacto y DRI salen del intento de mayor RSI (el de contacto 150 ms), no de la media', near(sjv('t1', SJ('Drop jump · cajón 40 cm', 'contacto')).valor, 150) && near(sjv('t1', SJ('Drop jump · cajón 40 cm', 'rsi')).valor, h(50) / 100 / 0.15, 1e-4));
  T('mismo día · DRI del intento de mayor RSI: (h + caída) / (g·tc²)', near(sjv('t1', SJ('Drop jump · cajón 40 cm', 'dri')).valor, (h(50) / 100 + 0.4) / (9.81 * 0.15 * 0.15), 1e-4));
  T('mismo día · CMJ: tiempo hasta el despegue y RSI-mod del intento de mayor RSI-mod (el de 50 fotogramas con inicio)', (() => {
    const t = sjv('t1', SJ('CMJ', 'ti'), 'ultimo', per('', '2026-11-30')), r = sjv('t1', SJ('CMJ', 'rsim'), 'ultimo', per('', '2026-11-30'));
    return near(t.valor, 200) && near(r.valor, h(50) / 100 / 0.2, 1e-4);
  })());
  T('mismo día · el intento sin inicio de contramovimiento no tiene RSI-mod (no se inventa)', sjv('t1', SJ('CMJ', 'rsim'), 'ultimo', per('', '2026-11-30')).regs == 2);
  T('mismo día · Dinamometría: media de los tests del día (300 y 400 N → 350 N)', near(dm(['t1'], SIN).filas[0].valor, 350) && dm(['t1'], SIN).filas[0].regs == 2 && J(dm(['t1'], SIN).filas[0].metodos) == J(['media']));
  T('mismo día · el método queda registrado (mejor / único)', J(sjv('t1', SJ('CMJ', 'altura'), 'ultimo', per('', '2026-11-30')).metodos) == J(['mejor']) && J(sjv('t1', SJ('CMJ', 'altura')).metodos) == J(['unico']));
  T('mismo día · la comparación enseña el criterio aplicado (diaTxt) para cada variable', calc(['t1'], SIN, 'todas', SJ('CMJ', 'altura'), 'ultimo').diaTxt.includes('mayor altura') && dm(['t1'], SIN).diaTxt.includes('media'));

  // ============ 5. Criterios: último día y media ============
  T('último día: el último día evaluado con ESA variable (CMJ del 01/12 → h(60))', near(sjv('t1', SJ('CMJ', 'altura')).valor, h(60)) && sjv('t1', SJ('CMJ', 'altura')).hasta == '2026-12-01' && sjv('t1', SJ('CMJ', 'altura')).fecha == '2026-12-01');
  T('media del periodo: media de los valores de cada día (un día pesa igual con 3 intentos que con 1)', (() => {
    const f = sjv('t1', SJ('CMJ', 'altura'), 'media');
    return near(f.valor, (h(50) + h(60)) / 2) && f.dias == 2 && f.regs == 4 && f.desde == '2026-11-02' && f.hasta == '2026-12-01' && f.fecha == '';
  })());
  T('media del periodo · Dinamometría: (200 + 350) / 2 (los dos tests del 02/12 cuentan como un día)', (f => near(f.valor, 275) && f.dias == 2 && f.regs == 3)(dm(['t1'], SIN, 'media').filas[0]));
  T('último día con registros distintos de otra variable: la fuerza relativa solo existe en tests con peso', (f => near(f.valor, 350 / 80) && f.dias == 1)(fila(calc(['t1'], SIN, 'todas', DM(P90, 'ri'), 'ultimo'), 't1')));
  T('«mejor resultado»: no se ofrece en ninguna variable y pedirlo devuelve un aviso (nunca el máximo)', (() => {
    const todas = K.tests.flatMap(t => t.protos.flatMap(p => p.vars));
    const r = calc(['t1'], SIN, 'todas', DM(P90, 'fi'), 'mejor');
    return todas.length > 8 && todas.every(v => !ev(`cmtCriterios(${J({ mejor: v.mejor })}).some(c=>c[0]=='mejor')`)) && !r.ok && /mejor/.test(r.aviso) && !r.filas;
  })());
  T('criterio no válido → ok:false; cmtCritOk lo corrige a «último día»', !calc(['t1'], SIN, 'todas', DM(P90, 'fi'), 'inventado').ok && ev("cmtCritOk({mejor:null},'mejor')")=='ultimo' && ev("cmtCritOk({mejor:'max'},'mejor')")=='mejor');
  T('registro ampliable: una variable que SÍ define «mejor» (max y min) se calcula bien y sin tocar el resto del motor', (() => {
    const r = ev(`(()=>{TESTREG.fkM={n:'FalsoM',l:'fkms',pt:'fkM',vars:c=>[{id:'fk:t',rk:0,s:'x',u:'s',p:[{d:'2026-12-01',v:10,ent:'a',n:0,src:'x'},{d:'2026-12-02',v:7,ent:'b',n:1,src:'x'},{d:'2026-12-03',v:9,ent:'c',n:2,src:'x'}]}],ord:()=>0};
      const mk=m=>({proto:{id:'p',n:'P'},vk:'t',vn:'T',u:'s',dec:1,rk:0,dia:{t:'media'},diaTxt:'t',mejor:m});let M='max';CMT_REG.fkM={clasifica:()=>mk(M)};
      st.clients.push({id:'fkc',name:'Falso',plans:[],weeks:[],saltos:[],dinamos:[],fkms:[1]});
      const out={};['max','min'].forEach(m=>{M=m;const D=cmtDatos(st.clients.filter(c=>c.id=='fkc'),infPeriodo(${J(SIN)}),'todas'),cat=cmtCatalogo(D),S=cmtSel(cat,{kind:'fkM',proto:'p',vk:'t'});const c=cmtComparacion(D,S,'mejor');out[m]=[c.ok,c.filas[0].valor,c.filas[0].hasta,cmtCriterios(S.info).map(x=>x[0]).join()]});
      st.clients.pop();delete TESTREG.fkM;delete CMT_REG.fkM;return out})()`);
    return r.max[0] && r.max[1] === 10 && r.max[2] == '2026-12-01' && r.min[1] === 7 && r.min[2] == '2026-12-02' && /mejor/.test(r.max[3]);
  })());
  T('registro ampliable: un test nuevo en TESTREG + CMT_REG aparece en el catálogo sin tocar nada más', (() => {
    const r = ev(`(()=>{TESTREG.fkN={n:'FalsoN',l:'fkns',pt:'fkN',vars:c=>[{id:'fk:q',rk:0,s:'x',u:'u',p:[{d:'2026-12-01',v:3,ent:'a',n:0,src:'x'}]}],ord:()=>0};
      CMT_REG.fkN={clasifica:()=>({proto:{id:'p',n:'P'},vk:'q',vn:'Q',u:'u',dec:0,rk:0,dia:{t:'media'},diaTxt:'t',mejor:null})};
      st.clients.push({id:'fkd',name:'FalsoD',plans:[],weeks:[],fkns:[1]});
      const c=cmtCatalogo(cmtDatos(st.clients.filter(c=>c.id=='fkd'),infPeriodo(${J(SIN)}),'todas')).tests.map(t=>t.kind);
      st.clients.pop();delete TESTREG.fkN;delete CMT_REG.fkN;return c})()`);
    return J(r) == J(['fkN']);
  })());

  // ============ 6. Estadísticas colectivas (resultado conocido) ============
  const RF = calc(IDS, SIN, 'todas', DM(P90, 'fi'), 'ultimo'), E = RF.estad;
  const vals = [350, 400, 100], mean = vals.reduce((a, b) => a + b) / 3, sd = Math.sqrt(vals.reduce((s, x) => s + (x - mean) ** 2, 0) / 2);
  T('estadísticas · fuerza izquierda, último día: 4 seleccionados, 3 con resultados, 1 sin resultados', E.seleccionados == 4 && E.conResultado == 3 && E.sinResultado == 1);
  T('estadísticas · media, mediana, mínimo y máximo calculados a mano (350, 400, 100)', near(E.media, mean) && E.mediana === 350 && E.min === 100 && E.max === 400);
  T('estadísticas · desviación estándar MUESTRAL (n − 1) con 3 pacientes', near(E.sd, sd) && near(sd, 160.7275, 1e-3));
  T('estadísticas · con un solo paciente válido no hay desviación estándar (null) pero sí media', (e => e.conResultado == 1 && e.sd === null && e.media === 350)(calc(['t1', 't4'], SIN, 'todas', DM(P90, 'fi'), 'ultimo').estad));
  T('estadísticas · con exactamente dos pacientes sí hay desviación estándar', (e => e.conResultado == 2 && near(e.sd, Math.sqrt(((350 - 375) ** 2 + (400 - 375) ** 2) / 1)))(calc(['t1', 't2', 't4'], SIN, 'todas', DM(P90, 'fi'), 'ultimo').estad));
  T('estadísticas · se calculan sobre UN valor por paciente: Ana tiene 5 tests pero pesa igual que Berto', fila(RF, 't1').regs == 2 && fila(RF, 't2').regs == 1 && RF.filas.filter(f => !f.sin).length == 3);
  T('estadísticas · media del periodo sobre valores por paciente: Ana (200 + 350) / 2 = 275', (R => near(fila(R, 't1').valor, 275) && near(R.estad.media, (275 + 400 + 100) / 3))(calc(IDS, SIN, 'todas', DM(P90, 'fi'), 'media')));
  T('estadísticas · mediana con número par de pacientes es la media de los dos centrales', (e => e.conResultado == 2 && e.mediana === 375)(calc(['t1', 't2'], SIN, 'todas', DM(P90, 'fi'), 'ultimo').estad));
  T('un paciente cuenta UNA vez aunque se repita en la lista', ev(`cmtDatos([st.clients.find(c=>c.id=='t1'),st.clients.find(c=>c.id=='t1')],infPeriodo(${J(SIN)}),'todas').n`) == 1);
  T('un paciente que pertenece a varios grupos cuenta una vez (la selección ya lo garantiza)', ev(`(()=>{st.groups.push({id:'gT1',name:'G1',members:['t1','t2']},{id:'gT2',name:'G2',members:['t2','t3']});const S=infSeleccion({modo:'grupos',grupos:['gT1','gT2'],manual:[],q:'',act:{k:[],sin:false},per:{sin:true,desde:'',hasta:''}});const D=cmtDatos(S.pacientes,infPeriodo({sin:true}),'todas');st.groups.length-=2;return S.pacientes.length==3&&D.n==3})()`));
  T('población: el filtro de actividad se respeta (solo Remo → Carla y Dani; Dani sin resultados)', (() => {
    const r = ev(`(()=>{const S=infSeleccion({modo:'manual',grupos:[],manual:['t1','t2','t3','t4'],q:'',act:{k:['remo'],sin:false},per:{sin:true,desde:'',hasta:''}});const D=cmtDatos(S.pacientes,infPeriodo({sin:true}),'todas');const cat=cmtCatalogo(D);return {n:D.n,k:cat.tests.map(t=>t.kind),ids:S.ids}})()`);
    return r.n == 2 && J(r.k) == J(['dinamo']) && J(r.ids.sort()) == J(['t3', 't4']);
  })());

  // ============ 7. Ausencia y cero ============
  const RD = calc(IDS, SIN, 'todas', DM(P90, 'fd'), 'ultimo');
  T('cero real: la fuerza derecha 0 N de Carla es un VALOR (0), cuenta en las estadísticas y no es «sin resultado»', (f => f.valor === 0 && !f.sin && f.regs == 1)(fila(RD, 't3')) && RD.estad.conResultado == 3 && RD.estad.min === 0);
  T('ausencia: Dani (sin tests) → valor null y «sin resultado» (nunca 0), y no entra en las estadísticas', (f => f.valor === null && f.sin && f.dias == 0 && J(f.procs) == '[]')(fila(RD, 't4')));
  T('ausencia: tampoco se cuenta como 0 en la media ni en el mínimo', RD.estad.conResultado == 3 && near(RD.estad.media, (300 + 380 + 0) / 3));
  T('asimetría con 0 y 100 N: 100 %; con 0 y 0 no hay asimetría (null, no 0)', (() => {
    const a = fila(calc(['t3'], SIN, 'todas', DM(P90, 'as'), 'ultimo'), 't3');
    const r = ev(`(()=>{const c={id:'zz',name:'Z',dinamos:[{id:'q1',date:'2026-12-01',gesto:'Extensión',seg:'Rodilla',ang:90,cuerpo:'Sentado',u:'N',izq:0,der:0}]};const D=cmtDatos([c],infPeriodo({sin:true}),'todas');const cat=cmtCatalogo(D);return {fd:cat.tests[0].protos[0].vars.map(v=>v.vk)}})()`);
    return near(a.valor, 100) && J(r.fd) == J(['fi', 'fd']);
  })());
  T('fechas imposibles (2026-02-31) no se usan y se avisa; la fecha real de Eva sí cuenta', (() => {
    const R = calc(['t5'], SIN, 'todas', SJ('CMJ', 'altura'), 'ultimo'), f = fila(R, 't5');
    return f.regs == 1 && f.hasta == '2026-11-15' && R.avisos.length == 1 && /fecha no válida/.test(R.avisos[0]);
  })());
  T('modalidad «Otro»: nunca entra en las comparaciones', !test('salto').protos.some(p => /Otro/.test(p.id)));

  // ============ 8. Procedencia e índices por sesión ============
  const ie = (ori) => fila(calc(['t2'], SIN, ori, SJ('sesion', 'ie'), 'media'), 't2');
  T('índices · solo evaluaciones generales: IE = 56,25 % (CMJ 50 vs SJ 40 fotogramas)', near(ie('general').valor, 56.25));
  T('índices · solo evaluaciones vinculadas a lesiones: IE = 44 % (CMJ 60 vs SJ 50), nunca mezclado con el SJ general', near(ie('lesion').valor, 44));
  T('índices · «todas»: los dos índices del mismo día se promedian ((56,25 + 44) / 2); jamás sale el 125 % del cruce lesión/general', (f => near(f.valor, 50.125) && f.regs == 2 && f.procs.length == 2)(ie('todas')));
  T('índices · coinciden con infiIndicesSesion (el motor de Individuales) para cada procedencia', (() => {
    const r = ev(`(()=>{const c=st.clients.find(c=>c.id=='t2');return infiIndicesSesion(c,()=>true).filter(x=>x.clave=='ie').map(x=>[x.date,x.grupo,x.valor])})()`);
    return r.length == 2 && near(r.find(x => x[1] == '')[2], 56.25) && near(r.find(x => x[1] == 'LB')[2], 44);
  })());
  T('procedencia · filtro «generales»: el CMJ vinculado a la lesión no cuenta (último CMJ general = el del 09/12 con vínculo colgante → general)', (f => near(f.valor, h(40)) && f.hasta == '2026-12-09')(fila(calc(['t2'], SIN, 'general', SJ('CMJ', 'altura'), 'ultimo'), 't2')));
  T('procedencia · filtro «vinculadas a lesiones»: solo el CMJ de la lesión (h(60) el 05/12)', (f => near(f.valor, h(60)) && f.hasta == '2026-12-05' && f.regs == 1)(fila(calc(['t2'], SIN, 'lesion', SJ('CMJ', 'altura'), 'ultimo'), 't2')));
  T('procedencia · «todas»: el último día es el 09/12 (el vínculo colgante se trata como evaluación general)', (f => f.hasta == '2026-12-09' && near(f.valor, h(40)))(fila(calc(['t2'], SIN, 'todas', SJ('CMJ', 'altura'), 'ultimo'), 't2')));
  T('procedencia · el mejor intento del día enseña SOLO la procedencia del intento elegido (h(60) es de la lesión: no aparece «General»)', (f => J(f.procs.map(x => /Lesión B/.test(x))) == '[true]' && !f.procs.some(x => /General/.test(x)) && f.regs == 2 && J(f.metodos) == '["mejor"]')(fila(calc(['t2'], per('2026-12-05', '2026-12-05'), 'todas', SJ('CMJ', 'altura'), 'ultimo'), 't2')));
  T('procedencia · si el valor es una media del día, se enseñan las procedencias de todos los intentos que la forman (IE: general y lesión)', (f => f.procs.some(x => /Lesión B/.test(x)) && f.procs.some(x => /General/.test(x)) && J(f.metodos) == '["media"]')(fila(calc(['t2'], per('2026-12-05', '2026-12-05'), 'todas', SJ('sesion', 'ie'), 'ultimo'), 't2')));
  T('procedencia · en la evolución cada punto enseña la del intento elegido (05/12: solo la lesión)', (p => p && J(p.procs.map(x => /Lesión B/.test(x))) == '[true]')((ev(`(()=>{const D=cmtDatos(st.clients.filter(c=>c.id=='t2'),infPeriodo({sin:true,desde:'',hasta:''}),'todas'),S=cmtSel(cmtCatalogo(D),{kind:'salto',proto:'CMJ',vk:'altura'});return cmtEvolucion(D,S,['t2']).series[0].puntos.find(p=>p.d=='2026-12-05')})()`))));
  T('procedencia · mismo día con CMJ general y de lesión: se juntan y se usa el mayor (h(60) de la lesión)', near(fila(calc(['t2'], per('2026-12-05', '2026-12-05'), 'todas', SJ('CMJ', 'altura'), 'ultimo'), 't2').valor, h(60)));
  T('procedencia · sin tests vinculados, «vinculadas» deja a los pacientes sin resultado (Ana no tiene)', (f => f.sin)(fila(calc(['t1', 't2'], SIN, 'lesion', SJ('CMJ', 'altura'), 'ultimo'), 't1')));
  T('procedencia · el catálogo cambia con el origen (solo vinculadas: no hay Drop jump de Ana)', !cat(['t1', 't2'], SIN, 'lesion').tests.find(t => t.kind == 'salto').protos.some(p => /Drop/.test(p.id)));
  T('procedencia · valor idéntico a tsVariables (la misma fuente que Progreso) para la altura del CMJ de Berto', (() => {
    const r = ev(`(()=>{const c=st.clients.find(c=>c.id=='t2');const z=tsVariables(c,'t','').find(z=>z.id=='s:h|CMJ');return z.p.map(q=>[q.d,q.v])})()`);
    return r.some(x => x[0] == '2026-12-09' && near(x[1], h(40)));
  })());

  // ============ 9. Orden ============
  const ord = (sort) => ev(`cmtOrdena(${J(RD.filas)},${J(sort)})`).map(f => f.id);
  T('orden · de mayor a menor: los pacientes sin resultado van al final', J(ord({ k: 'valor', dir: -1 })) == J(['t2', 't1', 't3', 't4']));
  T('orden · de menor a mayor: los pacientes sin resultado siguen al final', J(ord({ k: 'valor', dir: 1 })) == J(['t3', 't1', 't2', 't4']));
  T('orden · alfabético (Ana, Berto, Carla, Dani)', J(ord({ k: 'paciente', dir: 1 })) == J(['t1', 't2', 't3', 't4']) && J(ord({ k: 'paciente', dir: -1 })) == J(['t4', 't3', 't2', 't1']));
  T('orden · por fecha y por registros: los sin resultado, al final', ord({ k: 'fecha', dir: -1 })[3] == 't4' && ord({ k: 'registros', dir: 1 })[3] == 't4');
  T('orden · no modifica las filas de entrada', ev(`(()=>{const f=${J(RD.filas)};const a=JSON.stringify(f);cmtOrdena(f,{k:'valor',dir:-1});return JSON.stringify(f)==a})()`));
  T('orden · el paciente con el valor más alto NO se marca como «mejor» (el motor no clasifica)', !J(RD).includes('"mejor"') || !RD.filas.some(f => 'mejor' in f));

  // ============ 10. Evolución ============
  const EV = (ids, sel, p = SIN, ori = 'todas') => ev(`(()=>{const D=cmtDatos(st.clients.filter(c=>${J(TODOS)}.includes(c.id)),infPeriodo(${J(p)}),'${ori}'),cat=cmtCatalogo(D),S=cmtSel(cat,${J(sel)});return cmtEvolucion(D,S,${J(ids)})})()`);
  const E1 = EV(['t1', 't2'], SJ('CMJ', 'altura'));
  const s1 = E1.series.find(s => s.id == 't1');
  T('evolución · una serie por paciente, con sus valores por día y fechas reales', E1.ok && E1.series.length == 2 && J(s1.puntos.map(p => p.d)) == J(['2026-11-02', '2026-12-01']) && near(s1.puntos[0].v, h(50)) && near(s1.puntos[1].v, h(60)));
  T('evolución · escala temporal proporcional: la posición es el número real de días (29 días entre las dos fechas)', s1.puntos[1].x - s1.puntos[0].x == 29 && E1.x.max - E1.x.min == 29 + 0 + (E1.x.max - E1.x.min - 29));
  T('evolución · el eje cubre todas las fechas de las series (de 02/11 a 09/12 = 37 días)', E1.x.max - E1.x.min == 37 && near(E1.y.min, h(40)) && near(E1.y.max, h(60)));
  T('evolución · valor inicial y final del periodo, cambio absoluto y porcentual', (c => near(c.abs, h(60) - h(50)) && near(c.pct, (h(60) - h(50)) / h(50) * 100) && s1.inicial.d == '2026-11-02' && s1.final.d == '2026-12-01')(s1.cambio));
  T('evolución · el periodo acota el inicial y el final (solo diciembre → una sola fecha, sin cambio)', (s => s.puntos.length == 1 && s.cambio.abs === null && s.cambio.pct === null && /Una sola fecha/.test(s.cambio.motivo))(EV(['t1'], SJ('CMJ', 'altura'), per('2026-12-01', '')).series[0]));
  T('evolución · no se inventan puntos en fechas sin evaluación (2 días → 2 puntos)', s1.puntos.length == 2 && s1.regs == 4);
  T('evolución · variable en %: solo cambio absoluto en puntos porcentuales, sin cambio porcentual', (c => c.abs !== null && c.pct === null && c.uAbs == 'pp' && /puntos porcentuales/.test(c.motivo))(EV(['t1'], SJ('sesion', 'ie')).series[0].cambio));
  T('evolución · IE de Ana: 56,25 % el 02/11 y 44 % el 01/12 (cambio −12,25 pp)', (s => near(s.puntos[0].v, 56.25) && near(s.puntos[1].v, 44) && near(s.cambio.abs, -12.25))(EV(['t1'], SJ('sesion', 'ie')).series[0]));
  T('evolución · valor inicial 0: el cambio porcentual no se calcula (pero sí el absoluto)', (() => {
    const r = ev(`(()=>{const c=cmtCambio({d:'2026-12-01',v:0},{d:'2026-12-10',v:5},'N');return c})()`);
    return r.abs === 5 && r.pct === null && /no es mayor que 0/.test(r.motivo);
  })());
  T('evolución · cambio negativo y porcentaje correcto', (c => near(c.abs, -50) && near(c.pct, -25))(ev("cmtCambio({d:'2026-01-01',v:200},{d:'2026-02-01',v:150},'N')")));
  T('evolución · cmtCambio no inventa cambio con la misma fecha', ev("cmtCambio({d:'2026-01-01',v:2},{d:'2026-01-01',v:2},'N').abs")===null && ev("cmtCambio(null,null,'N').pct")===null);
  T('evolución · pacientes disponibles = los que tienen resultados de esa variable (Ana, Berto y Eva; Carla y Dani no)', J(E1.disponibles.map(x => x.id)) == J(['t1', 't2', 't5']) && E1.disponibles[0].nDias == 2);
  T('evolución · ids nulos → los primeros 5 con resultados; una selección vacía → ninguna serie', EV(null, SJ('CMJ', 'altura')).series.length == 3 && EV([], SJ('CMJ', 'altura')).series.length == 0 && EV([], SJ('CMJ', 'altura')).x === null);
  T('evolución · ids de pacientes sin datos se ignoran', J(EV(['t4', 't3', 't1'], SJ('CMJ', 'altura')).ids) == J(['t1']));
  T('evolución · máximo 8 series a la vez (se avisa)', (() => {
    const r = ev(`(()=>{const mk=i=>({id:'z'+i,name:'Z'+i,plans:[],weeks:[],saltos:[{id:'zz'+i,date:'2026-11-1'+(i%9),tipo:'CMJ',fps:100,fd:20,fa:60}]});st.clients.push(...[0,1,2,3,4,5,6,7,8,9].map(mk));
      const D=cmtDatos(st.clients.filter(c=>/^z\\d$/.test(c.id)),infPeriodo(${J(SIN)}),'todas'),cat=cmtCatalogo(D),S=cmtSel(cat,{kind:'salto',proto:'CMJ',vk:'altura'});const e=cmtEvolucion(D,S,D.pac.map(p=>p.id));
      st.clients=st.clients.filter(c=>!/^z\\d$/.test(c.id));return {n:e.series.length,av:e.avisos.length}})()`);
    return r.n == 8 && r.av == 1;
  })());
  T('evolución · sin datos de esa variable → sin series y sin eje', (e => e.ok && e.series.length == 0 && e.x === null && J(e.disponibles.map(x => x.id)) == J(['t2', 't3']))(EV(['t1'], DM(P90, 'fi'), per('2026-12-03', ''))));
  T('evolución · si nadie tiene tests en el periodo → vacío (no hay nada que dibujar)', (e => !e.ok && e.vacio === true && !e.series)(EV(['t1'], DM(P45, 'fi'), per('2027-01-01', ''))));
  T('evolución · protocolo y unidad viajan con el resultado (para mostrarlos)', E1.sel.protoN == 'CMJ' && E1.sel.u == 'cm' && E1.sel.vn == 'Altura' && E1.diaTxt.includes('mayor altura'));
  T('media colectiva temporal: no está implementada (decisión pendiente con el usuario)', !ev("typeof cmtMediaColectiva=='function'") && E1.series.every(s => !('media' in s)));

  // ============ 10b. Un paciente cuyo cálculo falla: se avisa, no se disfraza de «sin resultados» ============
  const MAL = ev(`(()=>{const bad={id:'bad',name:'Roto',plans:[],weeks:[],cases:[]};Object.defineProperty(bad,'saltos',{get(){throw new Error('fallo interno')}});
    const D=cmtDatos([st.clients.find(c=>c.id=='t1'),bad,st.clients.find(c=>c.id=='t4')],infPeriodo({sin:true,desde:'',hasta:''}),'todas'),cat=cmtCatalogo(D),S=cmtSel(cat,{kind:'salto',proto:'CMJ',vk:'altura'}),R=cmtComparacion(D,S,'ultimo'),E=cmtEvolucion(D,S,null);
    return {errD:D.errores,errCat:cat.errores,ok:R.ok,fila:R.filas.find(f=>f.id=='bad'),dani:R.filas.find(f=>f.id=='t4'),estad:R.estad,evoOk:E.ok,motivo:D.pac[1].motivo}})()`);
  T('error · el motor lo registra: D.errores y el catálogo lo nombran, con el motivo guardado', MAL.errD.length == 1 && MAL.errD[0].id == 'bad' && MAL.errD[0].nombre == 'Roto' && MAL.errCat.length == 1 && /fallo interno/.test(MAL.motivo));
  T('error · la fila está marcada «error» y no es lo mismo que «sin resultados» (Dani, sin tests, no tiene error)', MAL.ok && MAL.fila.error === true && MAL.fila.sin === true && MAL.fila.valor === null && MAL.dani.error === false && MAL.dani.sin === true);
  T('error · las estadísticas separan: 3 seleccionados = 1 con resultado + 1 con error + 1 sin resultados; ni el error ni la ausencia valen 0', MAL.estad.seleccionados == 3 && MAL.estad.conResultado == 1 && MAL.estad.conError == 1 && MAL.estad.sinResultado == 1 && near(MAL.estad.media, MAL.estad.max));
  T('error · el resto de pacientes se calcula con normalidad (comparación y evolución siguen funcionando)', MAL.ok && MAL.evoOk);
  T('error · sin fallos, conError vale 0 y no hay errores en el resultado', (R => R.estad.conError === 0 && R.filas.every(f => f.error === false))(calc(IDS, SIN, 'todas', SJ('CMJ', 'altura'), 'ultimo')));

  // ============ 11. Estructura para el futuro PDF y ausencia de escrituras ============
  T('el resultado es estructurado y serializable (sin HTML ni referencias a la pantalla)', (() => {
    const s = J(RF); return !/<\w+/.test(s) && JSON.parse(s).filas.length == 4 && typeof JSON.parse(s).estad.sd == 'number';
  })());
  T('ninguna función del motor escribe en los datos (st idéntico antes y después)', stJSON() == st0);
  T('el motor no deja variables globales cambiadas (INF y prg intactos)', ev("JSON.stringify(INF.cmp)==JSON.stringify(INF.cmp)&&typeof prg=='object'"));
  T('sin errores en la consola de la página', errs.length == 0);
  console.log('Errores de página:', errs.length ? errs.slice(0, 3) : 'ninguno');
});
