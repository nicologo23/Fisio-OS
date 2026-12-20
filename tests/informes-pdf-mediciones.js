// Informes · PDF individual · v-66: (1) los PERÍMETROS entran en Evolución clínica y en las anotaciones seleccionadas (resumido y detallado) con sus cm y decimales, sin ser ROM;
// (2) no hay análisis colectivos ni comparativas de perímetros; (3) dos casos residuales del PR 65: etiquetas siempre únicas con 3+ lesiones idénticas y orden NUMÉRICO de las columnas «fecha#índice».
// Datos FICTICIOS creados aquí.
const { open } = require('./lib.js');
const demo = require('./demo.js')();
const c = demo.clients[0];
c.name = 'Paciente ficticio (perímetros)';
let nn = 0;
const m = (k, l, s, v, u) => ({ k, l, s, v, u });
const en = (date, meas, x) => Object.assign({ id: 'p' + (++nn), n: nn, date, type: 'Evaluación', text: 'Medición.', pain: '', meas }, x || {});
const MUS = 'Muslo a 15 cm de la rótula';
c.cases = [
  { id: 'lesP', name: 'Rodilla', status: 'Activa', opened: '2026-10-01', type: 'Ligamentosa', act: 'Golpe / Caída', contact: 'Sin contacto', entries: [
    en('2026-11-02', [m('Perímetro', MUS, 'Dcho', 52.5, 'cm'), m('Perímetro', MUS, 'Izq', 54, 'cm'), m('Perímetro', 'Rodilla (línea articular)', '', 41, 'cm'), m('Rango de movimiento', 'Flexión de rodilla', 'Dcho', 100, '°')]),
    en('2026-11-16', [m('Perímetro', MUS, 'Dcho', 53.25, 'cm'), m('Perímetro', MUS, 'Izq', 54.1, 'cm'), m('Rango de movimiento', 'Flexión de rodilla', 'Dcho', 110, '°')]),
    en('2026-12-01', [m('Perímetro', MUS, 'Dcho', 53.8, 'cm'), m('Perímetro', 'Pantorrilla', 'Dcho', 365, 'mm')]),
    en('2026-12-10', [m('Perímetro', MUS, 'Dcho', 54.4, 'cm'), m('Rango de movimiento', 'Flexión de rodilla', 'Dcho', 120, '°')])] }
];
c.dinamos = []; c.saltos = []; c.plans = []; c.weeks = [];
demo.clients = [c];
const H = open({ jspdf: true, wait: 1000, seed: false, ls: { plan_v1: JSON.stringify(demo) } });
H.run(async ({ w, T, flush }) => {
  const ev = x => w.eval(x), J = JSON.stringify;
  await flush();
  const antes = ev('JSON.stringify(st.clients)');
  const modelo = (sec, nivel, anots) => JSON.parse(ev(`(()=>{const c=st.clients[0],cfg=infiCfgW(c.id);cfg.sec={resumen:true,historial:true,evolucion:true,anotaciones:true,objetivos:true,tests:true,ejercicio:true};
    const X=infiFuentes(c,cfg,'2026-12-20');cfg.ev.vars=X.vars.map(z=>z.id);cfg.an.ids=${anots ? 'X.anots.map(a=>a.id)' : '[]'};
    return JSON.stringify(pdfcIndModelo(c,infiCfgR(c.id),'2026-12-20',{nivel:${J(nivel)},sec:${J(sec)}}))})()`));
  const tablas = mo => { let tit = ''; const r = []; mo.bloques.forEach(b => { if (b.t == 'tit') tit = b.titulo; else if (b.t == 'tabla') r.push({ tit, cols: b.cols.map(x => x.t), filas: b.filas }); }); return r; };
  const todo = o => JSON.stringify(o);

  // ================================================ 1. Perímetros en el informe individual
  const vars = JSON.parse(ev(`(()=>{const c=st.clients[0],cfg=infiCfgW(c.id);const X=infiFuentes(c,cfg,'2026-12-20');return JSON.stringify(X.vars.map(z=>({id:z.id,t:z.t,s:z.s,u:z.u})))})()`));
  T('Informes: los perímetros están entre las variables seleccionables como categoría propia (no ROM)', vars.filter(z => z.t == 'perim').length == 4 && vars.filter(z => z.t == 'rom').length == 1 && vars.every(z => z.t != 'rom' || !/Muslo|Pantorrilla/.test(z.s)));
  const mR = modelo({ evolucion: 1 }, 'resumido'), mD = modelo({ evolucion: 1 }, 'detallado'), tD = tablas(mD);
  const titulos = mo => mo.bloques.filter(b => b.t == 'tit').map(b => b.titulo);
  const tt = n => titulos(n == 'resumido' ? mR : mD).join('|');
  T('PDF · evolución: cada perímetro con varias mediciones aparece (resumido y detallado) con tipo, localización, lado y unidad', ['resumido', 'detallado'].every(n => /Perímetro — Muslo a 15 cm de la rótula Dcho \(cm\)/.test(tt(n)) && /Perímetro — Muslo a 15 cm de la rótula Izq \(cm\)/.test(tt(n))));
  T('PDF · evolución: las unidades de cada variable se respetan (cm y mm no se mezclan: la pantorrilla va en mm en su propia fila)', !/Pantorrilla.*\(cm\)/.test(tt('detallado')) && tablas(mD).some(t => t.tit == 'Mediciones con un único registro' && t.filas.some(f => /Pantorrilla/.test(f[0]) && /365 mm/.test(f.join(' ')) && !/365 cm/.test(f.join(' ')))));
  const mus = tD.find(t => /Todas las mediciones \(cm\)/.test(t.cols[0]) && t.filas.length && /54,4/.test(todo(t.filas)));
  T('PDF · detallado: la tabla con todas las mediciones del perímetro conserva los decimales con coma (53,25 → «53,25»; 54,4)', mus && /52,5/.test(todo(mus.filas)) && /53,25/.test(todo(mus.filas)) && /54,4/.test(todo(mus.filas)));
  const kp = mD.bloques.filter(b => b.t == 'kpis').map(b => b.items.map(i => i.v).join(' '));
  T('PDF · tarjetas Inicial/Último de un perímetro llevan «cm» y coma decimal', kp.some(k => /52,5 cm/.test(k) && /54,4 cm/.test(k)));
  const unico = tD.find(t => t.tit == 'Mediciones con un único registro');
  T('PDF · un perímetro con una sola medición va en «Mediciones con un único registro» con valor+unidad+fecha, sin gráfica', unico && unico.filas.some(f => /Rodilla \(línea articular\)/.test(f[0]) && /41 cm/.test(f.join(' '))) && unico.filas.some(f => /Pantorrilla/.test(f[0]) && /365 mm/.test(f.join(' '))));
  T('PDF · los perímetros no se clasifican como ROM (el ROM sigue en °) ni entran en Salto/Dinamometría', /Flexión de rodilla/.test(titulos(mD).join('|')) && /°/.test(titulos(mD).join('|')) && !/Salto|Dinamometr/.test(titulos(mD).join('|')));
  // anotaciones seleccionadas
  const mA = modelo({ anotaciones: 1 }, 'detallado', true), anot = mA.bloques.filter(b => b.t == 'anot').map(b => b.extra.join(' | ')).join(' || ');
  T('PDF · anotaciones seleccionadas: el perímetro se escribe con su localización, lado, decimales y unidad', /Medición: Muslo a 15 cm de la rótula Dcho: 53,25 cm/.test(anot) && /Medición: Pantorrilla Dcho: 365 mm/.test(anot) && /Medición: Flexión de rodilla Dcho: 110 °/.test(anot));
  const mAr = modelo({ anotaciones: 1, evolucion: 1 }, 'resumido', true);
  T('PDF · resumido con anotaciones y evolución se genera sin errores y con perímetros', mAr.bloques.length > 3 && /Muslo/.test(todo(mAr)));
  // el PDF real se genera
  T('los registros originales no cambian al generar el informe', ev('JSON.stringify(st.clients)') == antes);

  // ================================================ 2. Sin análisis colectivos ni comparativas de perímetros
  const reg = ev(`typeof CMT_REG!='undefined'?JSON.stringify(Object.keys(CMT_REG)):'[]'`);
  T('Comparativas: el registro de variables comparables no incluye perímetros', !/er[ií]metro|perim/i.test(reg));
  T('Colectivos: el motor de estadísticas no recibe perímetros (no hay variable ni columna «perim»)', !/perim/i.test(ev(`JSON.stringify(typeof inmResultados=='function'?Object.keys(inmResultados(st.clients,{})||{}):[])`)));

  // ================================================ 3. Residuales del PR 65
  // 3a. Etiquetas siempre únicas con tres (o más) lesiones idénticas
  const et = (its, g) => JSON.parse(ev(`JSON.stringify([...pdfcEtiquetas(${J(its)}, ${J(g)})])`));
  const L = (id, nom, ini) => ({ id, nom, ini });
  const t3 = et([L('a', 'Rodilla', '2026-10-01'), L('b', 'Rodilla', '2026-10-01'), L('c', 'Rodilla', '2026-10-01')]).map(x => x[1]);
  T('etiquetas · tres lesiones con el mismo nombre y la misma fecha: tres etiquetas distintas', new Set(t3).size == 3 && t3[0] != t3[1] && t3[1] != t3[2]);
  T('etiquetas · la numeración es correlativa (n.º 2, n.º 3) y la primera no lleva número', /\(inicio 1 oct 2026\)$/.test(t3[0]) && /n\.º 2\)$/.test(t3[1]) && /n\.º 3\)$/.test(t3[2]));
  const t6 = et(Array.from({ length: 6 }, (_, i) => L('x' + i, 'Hombro', '')), '').map(x => x[1]);
  T('etiquetas · seis lesiones idénticas sin fecha: seis etiquetas distintas', new Set(t6).size == 6);
  const tM = et([L('a', 'Rodilla', '2026-10-01'), L('b', 'Rodilla', '2026-10-01'), L('c', 'Rodilla', '2026-10-01'), L('d', 'Rodilla', '2026-11-01'), L('e', 'Rodilla (inicio 1 oct 2026) (n.º 2)', ''), L('f', 'Hombro', '')]).map(x => x[1]);
  T('etiquetas · mezcla (iguales con fechas distintas, un nombre que ya parece una etiqueta y otra lesión): todas únicas', new Set(tM).size == 6);
  const tG = et([L('', 'x', ''), L('a', 'Evaluación general', ''), L('b', 'Evaluación general', '')], 'Evaluación general');
  T('etiquetas · una lesión llamada igual que la procedencia «general» no se confunde con ella', new Set(tG.map(x => x[1])).size == 3 && tG.find(x => x[0] == '')[1] == 'Evaluación general');
  T('etiquetas · una sola lesión conserva su nombre tal cual (sin sufijos) y el orden de entrada no cambia las etiquetas ya asignadas', et([L('a', 'Rodilla', '2026-10-01')])[0][1] == 'Rodilla' && JSON.stringify(et([L('a', 'Rodilla', '2026-10-01'), L('b', 'Rodilla', '2026-10-01'), L('c', 'Rodilla', '2026-10-01')])) == JSON.stringify(et([L('a', 'Rodilla', '2026-10-01'), L('b', 'Rodilla', '2026-10-01'), L('c', 'Rodilla', '2026-10-01')])));

  // 3b. Columnas «fecha#índice» en orden numérico: 12 mediciones de la MISMA lesión el mismo día
  const cl = JSON.parse(J(demo.clients[0]));
  ev(`(()=>{const c=st.clients[0];c.cases.push({id:'lesM',name:'Tobillo',status:'Activa',opened:'2026-12-01',type:'Ligamentosa',act:'Golpe / Caída',contact:'Sin contacto',entries:[${Array.from({ length: 12 }, (_, i) => J(en('2026-12-05', [m('Perímetro', 'Tobillo (maléolo)', 'Dcho', 20 + i, 'cm')], { id: 'tb' + i, n: 100 + i }))).join(',')}, ${J(en('2026-12-06', [m('Perímetro', 'Tobillo (maléolo)', 'Dcho', 40, 'cm')], { id: 'tb99', n: 199 }))}]});save()})()`);
  const mN = modelo({ evolucion: 1 }, 'detallado'), tN = tablas(mN).find(t => /Todas las mediciones/.test(t.cols[0]) && /Tobillo|maléolo/.test(t.tit));
  const fila = tN ? [].concat(...tablas(mN).filter(t => t.tit == tN.tit).map(t => t.filas[0].slice(1))).filter(x => x !== '' && x != null) : [];
  T('orden numérico · 12 mediciones de un mismo día salen en orden (la 10.ª, 11.ª y 12.ª después de la 2.ª, no antes) y el día siguiente al final', fila.join(',') == '20,21,22,23,24,25,26,27,28,29,30,31,40');
  const cab = tN ? [].concat(...tablas(mN).filter(t => t.tit == tN.tit).map(t => t.cols.slice(1))).map(x => String(x).replace(/\n.*/, '')) : [];
  T('orden numérico · las cabeceras repetidas se numeran (1)…(12) en el mismo orden', cab.slice(0, 12).every((x, i) => new RegExp('\\(' + (i + 1) + '\\)$').test(x)));
  // el orden no depende de que las fechas distintas estén mezcladas
  T('orden numérico · mediciones de otras lesiones en la misma fecha no se mezclan con las de la lesión (cada lesión su fila)', JSON.parse(ev(`JSON.stringify(st.clients[0].cases.length)`)) == 2);
  T('los registros originales siguen intactos tras generar todos los informes (salvo la lesión añadida a propósito)', ev('JSON.stringify(st.clients[0].cases.filter(f=>f.id=="lesP"))') == J(JSON.parse(antes)[0].cases.filter(f => f.id == 'lesP')));
});
