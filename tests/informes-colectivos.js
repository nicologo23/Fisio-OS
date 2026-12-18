// Informes · panel de Colectivos (bloque 3: js/07e-informes-ui.js, js/07f-informes-colectivos.js) y ajustes previos del motor (fechas reales, criterio de fiabilidad común, regiones unidas).
// Datos ficticios. Comprueba: fechas imposibles, coherencia de sev() (Clínica) con el motor (Informes), regiones, configuración plegable, «Resultados de», las 4 pestañas, que lo que se ve es lo
// que dice el motor, listas de consulta, ordenación, estados vacíos, periodo inválido, que pintar no escribe nada y la compatibilidad con Gestionar grupos. Ver docs/informes.md.
const { open } = require('./lib.js');
const { IDBFactory } = require('fake-indexeddb');
const idb = new IDBFactory();
const H = open({ idb, jspdf: true, wait: 900 });
H.run(async ({ w, d, clk, set, tab, T, errs, S, flush }) => {
  const ev = c => w.eval(c), J = JSON.stringify, HOY = '2026-12-16';
  const q = s => d.querySelector(s), qa = s => [...d.querySelectorAll(s)], txt = s => (q(s) || {}).textContent || '', sp = s => txt(s).replace(/\s+/g, '');
  const change = (sel, v) => { const e = q(sel); e.value = v; e.dispatchEvent(new w.Event('change', { bubbles: true })); };

  // ---- datos ficticios ----
  const E = (id, hist) => hist.map(([f, a], i) => ({ id: id + 'h' + i, de: i ? hist[i - 1][1] : '', a, t: f + 'T00:00' }));
  const L = (id, name, opened, hist, x = {}) => ({ id, name, status: hist[hist.length - 1][1], opened, estados: E(id, hist), dx: '', type: 'Muscular', act: '', contact: '', moment: '', zones: [], entries: [], ...(hist[hist.length - 1][1] == 'Alta' ? { closed: hist[hist.length - 1][0] } : {}), ...x });
  const P = (id, name, sport, cases) => ({ id, name, notes: '', plans: [], weeks: [], sport, ...(cases ? { cases } : {}) });
  const clientes = [
    P('q1', 'Ana K', 'Fútbol', [
      L('A1', 'A1', '2026-11-01', [['2026-11-01', 'Activa'], ['2026-11-11', 'Seguimiento'], ['2026-11-21', 'Alta']], { zones: ['rodilla-D', 'rodilla-I'], act: 'Carrera / Sprint', contact: 'Sin contacto' }),
      L('A2', 'A2', '2026-11-25', [['2026-11-25', 'Seguimiento']], { type: 'Ligamentosa', zones: ['hombro-D', 'hombro-p-D'] }),   // hombro frontal + posterior = UNA región
      L('A3', 'A3', '2026-12-01', [['2026-12-01', 'Activa'], ['2026-12-04', 'Alta']])]),
    P('q2', 'Berto K', 'Baloncesto', [
      L('B1', 'B1', '2026-10-01', [['2026-10-01', 'Activa'], ['2026-10-11', 'Seguimiento'], ['2026-10-21', 'Alta']], { zones: ['hombro-D'] }),
      L('B2', 'B2', '2026-12-10', [['2026-12-10', 'Activa']], { type: 'Tendinosa', zones: ['hombro-D', 'codo-D', 'cuello'], rel: true, relOf: 'B1' })]),
    P('q3', 'Carla K', 'futbol'),   // sin la clave cases
    P('q4', 'Dani K', 'Remo', [
      L('F1', 'F1', '2026-02-31', [['2026-02-28', 'Activa'], ['2026-03-10', 'Alta']]),   // fecha de inicio imposible
      L('F2', 'F2', '2099-12-30', [['2099-12-30', 'Activa']]),                           // fecha posterior a hoy
      L('F3', 'F3', '2026-09-01', [['2026-09-02', 'Activa'], ['2026-09-12', 'Alta']]),   // el inicio no coincide con el historial
      L('F4', 'F4', '2026-08-01', [['2026-08-01', 'Activa'], ['2026-08-05', 'Alta']], { closed: '2026-02-30' }),   // fecha de alta imposible
      { id: 'F5', name: 'F5', status: 'Alta', opened: '2026-07-01', closed: '2026-07-20', type: 'Ósea', zones: ['cuello', 'cervical'], entries: [] }]),   // antigua sin historial: fiable
    P('q5', 'Eva K', 'Natación', [{ id: 'G1', name: 'G1', status: 'Alta', opened: '', closed: '2026-10-02', type: '', zones: ['zona-fantasma'], entries: [] }]),
  ];
  ev(`(()=>{st.clients.push(${clientes.map(J).join(',')});st.groups.push({id:'gP',name:'Grupo P',members:['q1','q2']},{id:'gQ',name:'Grupo Q',members:['q2','q3']});save();render()})()`);
  await flush();
  const dato = id => ev(`st.clients.flatMap(c=>c.cases||[]).find(f=>f.id=='${id}')`);

  // ============ 1. Fechas reales y criterio de fiabilidad común ============
  T('lesFechaReal: acepta fechas reales y bisiestos', ev("lesFechaReal('2026-12-16')") && ev("lesFechaReal('2028-02-29')") && !ev("lesFechaReal('2027-02-29')"));
  T('lesFechaReal: rechaza 31 de febrero, mes 13, texto, vacío y años absurdos', ['2026-02-31', '2026-13-01', '2026-00-10', 'hola', '', '1800-01-01', '2200-01-01', '2026-1-1'].every(x => !ev(`lesFechaReal(${J(x)})`)));
  T('infFecha (periodos) y lesFechaReal dan siempre lo mismo', ['2026-12-16', '2026-02-31', 'x', '2028-02-29', '1899-12-31'].every(x => ev(`infFecha(${J(x)})===lesFechaReal(${J(x)})`)));
  const fi = id => ev(`lesFiable(st.clients.flatMap(c=>c.cases||[]).find(f=>f.id=='${id}'),'${HOY}')`);
  T('fiable: lesiones coherentes (con historial, antigua sin historial y sin alta) no tienen motivos', J(fi('A1')) == '[]' && J(fi('B2')) == '[]' && J(fi('F5')) == '[]' && J(fi('A2')) == '[]');
  T('no fiable: inicio imposible (2026-02-31) → fecha-invalida, y no se normaliza a marzo', J(fi('F1')) == J(['fecha-invalida']));
  T('no fiable: fecha de inicio posterior a la fecha de referencia', fi('F2').includes('fecha-futura'));
  T('no fiable: el inicio no coincide con el primer cambio del historial', fi('F3').includes('inicio-no-coincide'));
  T('no fiable: alta con fecha imposible', fi('F4').includes('alta-fecha-invalida'));
  T('no fiable: sin fecha de inicio', J(fi('G1')) == J(['sin-inicio']));
  T('no se modifica ninguna fecha original (F1 sigue con 2026-02-31)', dato('F1').opened == '2026-02-31' && dato('F4').closed == '2026-02-30');
  const R0 = ev(`inmResultados({modo:'manual',grupos:[],manual:['q4'],q:'',act:{k:[],sin:false},per:{sin:true,desde:'',hasta:''},agr:'ninguna'},'${HOY}')`).global;
  const ln = id => R0.lesiones.find(l => l.id == id);
  T('motor: las no fiables siguen contando en los recuentos pero no en duraciones ni gravedad', R0.general.lesiones == 5 && ['F1', 'F2', 'F3', 'F4', 'G1'].filter(id => ln(id)).every(id => !ln(id).fiable && ln(id).dur == null && ln(id).gravedad == null) && ln('F5').fiable);
  T('motor: avisos.noFiables lista las 4 lesiones con sus motivos', R0.avisos.noFiables.length == 4 && R0.avisos.noFiables.find(x => x.id == 'F1').motivos.includes('fecha-invalida'));
  const Rp = ev(`inmResultados({modo:'manual',grupos:[],manual:['q4'],q:'',act:{k:[],sin:false},per:{sin:false,desde:'2026-03-01',hasta:'2026-12-31'},agr:'ninguna'},'${HOY}')`).global;
  T('periodo: una lesión con inicio imposible queda fuera del periodo y se avisa (no se normaliza)', !Rp.lesiones.some(l => l.id == 'F1') && Rp.avisos.excluidasSinFecha.some(x => x.id == 'F1'));
  // sev() de la Clínica y el motor aplican el mismo criterio
  const sv = id => ev(`sev(st.clients.flatMap(c=>c.cases||[]).find(f=>f.id=='${id}'),'${HOY}')`);
  const coincide = ['A1', 'A2', 'A3', 'B1', 'B2', 'F1', 'F2', 'F3', 'F4', 'F5', 'G1'].every(id => {
    const s = sv(id), l = ev(`inmResultados({modo:'todos',grupos:[],manual:[],q:'',act:{k:[],sin:false},per:{sin:true,desde:'',hasta:''},agr:'ninguna'},'${HOY}')`).global.lesiones.find(x => x.id == id);
    return l && (s.baja === (l.dur ? l.dur.baja : null)) && (s.level === (l.abierta ? null : l.gravedad));
  });
  T('coherencia: sev() (Clínica) y el motor (Informes) dan los mismos días de baja y la misma gravedad en todas las lesiones', coincide);
  T('sev(): una lesión no fiable no inventa gravedad (nivel y baja a null) pero conserva los días de proceso', sv('F4').baja === null && sv('F4').level === null && sv('F5').level == 'Moderada' && sv('F5').baja == 19);
  T('lesiones creadas por la propia app son fiables (lesIni + lesCambia + lesFecha)', ev(`(()=>{const f={id:'t',name:'t',opened:'2026-12-01',zones:[],entries:[]};lesIni(f,'Activa');const a=lesFiable(f,today()).length;lesCambia(f,'Seguimiento');const b=lesFiable(f,today()).length;lesCambia(f,'Alta','2026-12-15');const c=lesFiable(f,today()).length;lesFecha(f,{opened:'2026-11-28'});return [a,b,c,lesFiable(f,today()).length].join()})()`) == '0,0,0,0');

  // ============ 2. Regiones unidas por vista contraria ============
  const R1 = ev(`inmResultados({modo:'manual',grupos:[],manual:['q1','q2'],q:'',act:{k:[],sin:false},per:{sin:true,desde:'',hasta:''},agr:'ninguna'},'${HOY}')`).global;
  const reg = k => R1.distribucion.region.find(r => r.k == k);
  T('región: hombro frontal + hombro posterior de la misma lesión cuentan UNA vez en «Hombro»', reg('Hombro') && reg('Hombro').n == 3 && !R1.distribucion.region.some(r => /posterior/.test(r.k)) && R1.lesiones.find(l => l.id == 'A2').regiones.length == 1);
  T('región: el detalle por zona concreta se conserva (hombro derecho y hombro posterior derecho siguen separados)', R1.distribucion.zona.some(z => z.id == 'hombro-D') && R1.distribucion.zona.some(z => z.id == 'hombro-p-D'));
  T('región: «Cuello / cervical» une cuello y cervical; las 15 regiones están definidas', ev("INM_REG['Cervical']") == 'Cuello / cervical' && ev("new Set(Object.values(INM_REG)).size") == 15);
  T('región: todas las etiquetas del mapa corporal tienen región (ninguna se queda sin unir)', ev("ZN.every(z=>INM_REG[z.l])"));
  T('región: el mapa corporal y los ids de zona no han cambiado (52 zonas con sus ids originales)', ev("ZN.length") == 52 && ev("ZN.some(z=>z.id=='hombro-p-D')&&ZN.some(z=>z.id=='cuello')&&ZN.some(z=>z.l=='Hombro (posterior)')"));

  // ============ 3. Panel: estructura y configuración plegable ============
  tab('grp'); if (q('[data-a=infvol]')) clk('[data-a=infvol]'); clk('[data-a=infgo][data-v=col]');
  ev("INF.col=Object.assign(infCfg(),{agr:'ninguna'});INF.cui={cfg:true,tab:'res',sel:'',folds:{},dset:'finalizadas',dmet:'baja',sort:{k:'paciente',dir:1},det:null};render()");
  T('panel: existe la configuración (desplegada al empezar) y la salida; ya no hay tarjeta provisional', !!q('#infc-cfg') && !!q('#infc-out') && !q('#infmot-col') && !!q('[data-a=infcfg]') && !!q('#infres-col'));
  T('panel: botón de volver a Informes y las 4 pestañas', !!q('[data-a=infvol]') && qa('.inutabs [data-a=inftab]').map(b => b.textContent).join() == 'Resumen,Lesiones,Duración,Tests');
  clk('[data-a=infmodo][data-v=manual]');
  T('panel: sin pacientes elegidos → estado vacío, sin cifras inventadas', /Ningún paciente incluido/.test(txt('#infc-out')) && !q('.inuk') && !/NaN|undefined|Infinity/.test(txt('#infc-out')));
  const marca = id => { const c = q(`#infl-col input[data-id=${id}]`); c.checked = true; c.dispatchEvent(new w.Event('change', { bubbles: true })); };
  marca('q1'); marca('q2');
  const M = () => ev('inmResultados(INF.col,today())');
  let g = M().global.general;
  T('auto-actualización: al marcar dos pacientes aparecen sus resultados sin pulsar nada', g.pacientes == 2 && g.lesiones == 5 && new RegExp('Pacientesincluidos' + g.pacientes).test(sp('#infc-out')) && /Lesiones5/.test(sp('#infc-out')));
  set('input[data-inf=q][data-w=col]', 'ana');
  T('buscar en la lista no cambia la selección ni los resultados', /Pacientesincluidos2/.test(sp('#infc-out')));
  clk('[data-a=infcfg]');
  T('plegar: desaparecen los selectores, queda el resumen (pacientes, actividad, periodo, agrupación) y siguen los resultados', !q('#infres-col') && !q('[data-a=infmodo]') && /Pacientes/.test(txt('.infcs')) && /Agrupación/.test(txt('.infcs')) && /Periodo/.test(txt('.infcs')) && /Pacientesincluidos2/.test(sp('#infc-out')));
  clk('[data-a=infcfg]');
  T('desplegar: los filtros se conservan (modo manual con los dos pacientes marcados y la búsqueda)', q('[data-a=infmodo][data-v=manual]').classList.contains('on') && ev("INF.col.manual.join()") == 'q1,q2' && ev('INF.col.q') == 'ana' && q('input[data-inf=q]').value == 'ana');
  ev("INF.col.q=''");
  // periodo inválido
  const ps = q('input[data-inf=persin][data-w=col]'); ps.checked = false; ps.dispatchEvent(new w.Event('change', { bubbles: true }));
  set('input[data-inf=desde][data-w=col]', '2026-05-01'); set('input[data-inf=hasta][data-w=col]', '2026-03-01');
  T('periodo inválido: se avisa y NO queda ningún resultado antiguo en pantalla', /No se calculan resultados/.test(txt('#infc-out')) && !q('.inuk') && !q('.inutabs') && !q('.inupan'));
  set('input[data-inf=hasta][data-w=col]', '2026-12-31'); set('input[data-inf=desde][data-w=col]', '2026-10-15');
  T('periodo corregido: vuelven los resultados del periodo (por fecha de inicio)', !!q('.inuk') && ev("inmResultados(INF.col,today()).global.general.lesiones") == 4);
  ev("INF.col.per.desde='2026-02-31';infParcial('col','am')");   // un campo de fecha del navegador no admite 2026-02-31; se fuerza para probar el motor
  T('periodo con fecha imposible (31 de febrero): aviso y sin resultados', /No se calculan resultados/.test(txt('#infc-out')) && !q('.inuk'));
  ev("INF.col.per={sin:true,desde:'',hasta:''}"); ev("render()");

  // ============ 4. Pestaña Resumen ============
  const R = M().global; g = R.general;
  const kv = t => { const k = qa('.inuki').find(x => x.querySelector('span').textContent == t); return k ? k.querySelector('b').textContent : null; };
  T('Resumen: los indicadores son los del motor (pacientes, con/sin lesión, lesiones, recaídas)', kv('Pacientes incluidos') == String(g.pacientes) && kv('Con lesión') == String(g.conLesion) && kv('Sin lesión') == String(g.sinLesion) && kv('Lesiones') == String(g.lesiones) && kv('Recaídas') == String(g.recaidas));
  T('Resumen: porcentajes (afectados y recaídas) con el criterio del motor', /100 % de los pacientes/.test(txt('.inuk')) && /20 % de las lesiones/.test(txt('.inuk')));
  const leg = qa('.inuey').map(x => x.textContent.replace(/\s+/g, ''));
  T('Resumen: distribución por estado con Baja/En seguimiento/Alta y los recuentos del motor', leg.length == 3 && leg[0].startsWith('Baja' + g.baja) && leg[1].startsWith('Enseguimiento' + g.seguimiento) && leg[2].startsWith('Alta' + g.alta));
  T('Resumen: los colores de estado son los de LES_E', qa('.inuest i').every(i => ['#D64545', '#E8943A', '#2E9E5B'].some(c => i.getAttribute('style').toLowerCase().includes(c.toLowerCase()))));
  ev("INF.col.per={sin:false,desde:'2026-09-01',hasta:'2026-12-31'};render()");
  g = M().global.general;
  T('Resumen: gráfica mensual con un SVG por meses cronológicos, ceros incluidos y cifras reales', (() => {
    const cs = qa('[data-bloque=res-mes] svg rect').map(r => r.querySelector('title').textContent), mm = g.mensual;
    return cs.length == mm.length && mm.every((m, i) => cs[i].endsWith(': ' + m.n)) && mm.some(m => m.n == 0) && mm.map(m => m.mes).join() == mm.map(m => m.mes).slice().sort().join();
  })());
  ev("INF.col.per={sin:true,desde:'',hasta:''};render()"); g = M().global.general;
  T('Resumen: la gráfica está en un contenedor con desplazamiento horizontal y el texto no la llama «incidencia» como tasa', !!q('[data-bloque=res-mes] .inuscroll') && /no es una tasa de incidencia/.test(txt('[data-bloque=res-mes]')));
  T('Resumen: nota del criterio temporal y del estado actual', /fecha de inicio/.test(txt('[data-bloque=res-kpi]')) && /no el que tenía al final del periodo/.test(txt('[data-bloque=res-estado]')));
  // calidad de datos
  ev("INF.col.modo='manual';INF.col.manual=['q4','q5'];render()");
  T('calidad de datos: avisos discretos con acceso a la lista (lesiones fuera de duraciones)', /no entran en duraciones ni gravedad/.test(txt('[data-bloque=res-cal]')));
  clk('[data-bloque=res-cal] [data-f=nofiable]');
  const dl = txt('#infc-det');
  T('lista de consulta: muestra las lesiones afectadas con su motivo, sin modificar nada', /fecha no válida/.test(dl) && /fecha posterior a hoy/.test(dl) && /sin fecha de inicio/.test(dl) && /inicio distinto del historial/.test(dl) && /fecha de alta no válida/.test(dl) && qa('#infc-det .inudr').length == 5);
  T('lista de consulta: tocar otra vez la misma fila la cierra; «Cerrar» también', (() => { clk('[data-bloque=res-cal] [data-f=nofiable]'); const a = !q('#infc-det'); clk('[data-bloque=res-cal] [data-f=nofiable]'); clk('[data-a=infdetx]'); return a && !q('#infc-det'); })());
  T('calidad de datos: sin fecha de inicio válida y con periodo → se avisa de las lesiones excluidas', (() => { ev("INF.col.per={sin:false,desde:'2026-01-01',hasta:''};render()"); const r = /quedan? fuera del periodo/.test(txt('[data-bloque=res-cal]')); ev("INF.col.per={sin:true,desde:'',hasta:''};render()"); return r; })());

  // ============ 5. Pestaña Lesiones ============
  ev("INF.col.modo='manual';INF.col.manual=['q1','q2','q4'];render()");
  clk('[data-a=inftab][data-v=les]');
  const Rl = M().global, D = Rl.distribucion;
  T('Lesiones: solo se muestra la pestaña elegida', q('.inupan').dataset.panel == 'les' && !q('[data-bloque=res-kpi]') && !!q('[data-bloque=les-tipo]'));
  const barras = b => qa(`[data-bloque=${b}] .inubar`).map(x => [x.querySelector('span').textContent, x.querySelector('b').textContent.replace(/\s+/g, ' ').trim()]);
  T('Lesiones: barras por tipo con los recuentos del motor', J(barras('les-tipo').map(x => [x[0], +x[1].split(' ')[0]])) == J(D.tipo.map(([k, n]) => [k, n])));
  T('Lesiones: mapa corporal de calor (frente y espalda) alimentado por distribucion.mapa', qa('[data-bloque=les-loc] .inumapa svg').length == 2 && qa('[data-bloque=les-loc] .inumapa svg title').some(t => t.textContent == 'Hombro derecho: ' + D.mapa['hombro-D']));
  T('Lesiones: regiones unidas (Hombro cuenta una vez por lesión) y detalle D/I', (() => { const r = barras('les-loc').find(x => x[0] == 'Hombro'); return r && r[1].startsWith(String(D.region.find(x => x.k == 'Hombro').n)) && /D 3 · I 0/.test(r[1]); })());
  T('Lesiones: las regiones solapadas avisan con asterisco; el mapa no se presenta como dolor ni gravedad', D.regiones.solapadas ? /Una lesión con zonas en varias regiones cuenta en cada una/.test(txt('[data-bloque=les-loc]')) : true);
  T('Lesiones: texto de que la intensidad es nº de lesiones, no dolor ni gravedad', /no el dolor ni la gravedad/.test(txt('[data-bloque=les-loc]')));
  T('Lesiones: avisa de lesiones sin zona marcada', D.regiones.lesionesSinZona ? new RegExp(D.regiones.lesionesSinZona + ' (lesión|lesiones) sin zona marcada').test(txt('[data-bloque=les-loc]')) : true);
  T('Lesiones: zonas concretas y lateralidad están plegadas al empezar', !q('[data-bloque=les-loc] .inufold.open'));
  clk('[data-a=inffold][data-id=loc-zona]');
  T('Lesiones: al desplegar «Zonas concretas» salen las zonas con su lado', /Hombro derecho/.test(txt('[data-bloque=les-loc]')) && /Hombro \(posterior\) derecho/.test(txt('[data-bloque=les-loc]')));
  clk('[data-bloque=les-loc] [data-f=region][data-k=Hombro]');
  const lr = qa('#infc-det .inudr b').map(x => x.textContent);
  T('Lesiones: tocar la región «Hombro» lista sus lesiones (A2, B1, B2) por paciente', /Región: Hombro · 3/.test(txt('#infc-det')) && lr.length == 3);
  const gv = D.gravedad;
  T('Lesiones: gravedad por días de baja con el recuento del motor; abiertas y no calculables APARTE', (() => {
    const b = barras('les-grav'); return b.length == 5 && b.every(([k, v], i) => k == gv.niveles[i][0] && v.startsWith(String(gv.niveles[i][1]))) && (!gv.abiertas || /sin gravedad definitiva/.test(txt('[data-bloque=les-grav]'))) && (!gv.sinCalcular || /sin fechas fiables/.test(txt('[data-bloque=les-grav]')));
  })());
  T('Lesiones: las abiertas y las no calculables NO son una categoría más de gravedad', !barras('les-grav').some(([k]) => /abierta|calcul|fiable/i.test(k)));
  T('Lesiones: recaídas con n y %, vinculada (lesión anterior) y lista', /Recaídas1/.test(sp('[data-bloque=les-rec] .inuk')) && /Lesión anterior: B1/.test(txt('[data-bloque=les-rec]')));
  ev("INF.col.manual=['q2'];render()");
  T('Lesiones: recaída con la lesión anterior fuera de la selección (periodo) se indica', (() => { ev("INF.col.per={sin:false,desde:'2026-12-01',hasta:''};render()"); const r = /anterior fuera de la selección/.test(txt('[data-bloque=les-rec]')); ev("INF.col.per={sin:true,desde:'',hasta:''};render()"); return r; })());
  T('Lesiones: acción, contacto y momento plegados; al abrir muestran categorías incl. «Sin clasificar»', !q('[data-bloque=les-otros] .inufold.open') && (clk('[data-a=inffold][data-id=otros-acc]'), /Sin clasificar/.test(txt('[data-bloque=les-otros]'))));
  ev("INF.col.manual=['q1','q2','q4'];render()");

  // ============ 6. Pestaña Duración ============
  clk('[data-a=inftab][data-v=dur]');
  const Rd = M().global, dd = Rd.duracion;
  const celdas = b => qa(`[data-bloque=${b}] table tbody tr`).map(tr => [...tr.children].map(c => c.textContent.replace(/\s+/g, ' ').trim()));
  const fl = celdas('dur-dias');
  T('Duración: comparativa acumulado/efectivo con los valores del motor', fl[0][1] == String(dd.acumulado.baja) && fl[0][2] == String(dd.efectivo.baja) && fl[1][1] == String(dd.acumulado.seg) && fl[1][2] == String(dd.efectivo.seg) && fl[2][1] == String(dd.acumulado.abierto) && fl[2][2] == String(dd.efectivo.abierto));
  T('Duración: coincidentes solo como efectivos; sin gráfica apilada de días efectivos', fl[3][1] == '—' && fl[3][2] == String(dd.efectivo.coincidentes) && !q('[data-bloque=dur-dias] svg') && !q('[data-bloque=dur-dias] .inuest'));
  T('Duración: asterisco explicativo con el texto acordado', txt('[data-bloque=dur-dias]').includes('Los días acumulados suman la duración de cada lesión. Los días efectivos eliminan fechas duplicadas dentro de cada paciente. Los días de baja y seguimiento pueden coincidir; por ello, su suma no tiene por qué coincidir con el total efectivo.'));
  T('Duración: se indica cuántas lesiones se usan (fiables) y se avisa de las excluidas', new RegExp('Lesiones usadas: ' + dd.lesionesFiables + ' de ' + (dd.lesionesFiables + dd.lesionesNoFiables)).test(txt('[data-bloque=dur-dias]')) && /no entran en duraciones/.test(txt('[data-bloque=dur-dias]')));
  const st1 = dd.estadisticas.finalizadas, fs = celdas('dur-stats');
  T('Duración: estadísticas de finalizadas (n, media, mediana, mín, máx) = motor; incluye «Tiempo hasta el alta»', fs[0][1] == String(st1.baja.n) && fs[3][0] == 'Duración cronológica' && fs[4][0] == 'Tiempo hasta el alta' && fs[4][1] == String(st1.hastaAlta.n) && fs[0][4] == String(st1.baja.min).replace('.', ',') && fs[0][5] == String(st1.baja.max).replace('.', ','));
  clk('[data-a=infdset][data-v=abiertas]');
  const fa = celdas('dur-stats'), sa = M().global.duracion.estadisticas.abiertas;
  T('Duración: abiertas → n del motor y sin «Tiempo hasta el alta» (solo finalizadas)', fa.length == 4 && fa[0][1] == String(sa.baja.n) && !/Tiempo hasta el alta<|^Tiempo hasta el alta/.test(fa.map(x => x[0]).join('|')) && /solo existe en lesiones finalizadas/.test(txt('[data-bloque=dur-stats]')));
  clk('[data-a=infdset][data-v=todas]');
  T('Duración: «Todas» = fiables sin distinguir estado', celdas('dur-stats')[3][1] == String(M().global.duracion.estadisticas.todas.crono.n));
  ev("INF.col.manual=['q3'];render()");
  T('Duración: sin lesiones → «Sin datos» / vacío, nunca un 0 inventado ni NaN', /Sin duraciones calculables/.test(txt('[data-bloque=dur-dias]')) && /Sin datos/.test(txt('[data-bloque=dur-stats]')) && !/NaN|undefined|Infinity/.test(txt('#infc-out')));
  ev("INF.col.manual=['q1','q2','q4'];render()");
  // por tipo
  const pt = celdas('dur-tipo'), tp = M().global.duracion.porTipo;
  T('Duración por tipo: una fila por tipo con el nº de lesiones y las que tienen fechas fiables', pt.length == tp.length && tp.every((t, i) => pt[i][0] == t.k && pt[i][1] == String(t.lesiones) && pt[i][2] == String(t.todas.baja.n)));
  T('Duración por tipo: finalizadas y abiertas se muestran separadas, con su n', tp.every((t, i) => t.finalizadas.baja.n ? pt[i][3].includes('n=' + t.finalizadas.baja.n) : pt[i][3] == '—'));
  clk('[data-a=infdmet][data-v=crono]');
  const pt2 = celdas('dur-tipo');
  T('Duración por tipo: cambiar la métrica (cronológica) usa el motor y mantiene los filtros', pt2.length == tp.length && tp.every((t, i) => pt2[i][2] == String(t.todas.crono.n)) && ev('INF.cui.dmet') == 'crono');
  // por paciente
  T('Duración por paciente: tabla plegada al empezar (iPhone)', !q('[data-bloque=dur-pac] table'));
  clk('[data-a=inffold][data-id=dur-pac]');
  const filasP = () => qa('[data-bloque=dur-pac] tbody tr').map(tr => [...tr.children].map(c => c.textContent.trim()));
  const PP = M().global.pacientes;
  T('Duración por paciente: incluye TODOS los pacientes (también sin lesiones) con guion donde no se puede calcular', filasP().length == PP.length && filasP().length == 3 && filasP().every(f => f.length == 10));
  ev("INF.col.manual=['q1','q2','q3','q4'];render()");
  const kf = filasP().find(f => f[0] == 'Carla K');
  T('Duración por paciente: un paciente sin lesiones muestra 0 lesiones y guion en las duraciones', kf && kf[1] == '0' && kf[6] == '—' && kf[7] == '—' && kf[9] == '—');
  clk('[data-a=infsort][data-t=dur-pac][data-k=lesiones]');
  const ls1 = filasP().map(f => +f[1]);
  T('Duración por paciente: ordenar por «Lesiones» (descendente al primer toque)', ls1.every((x, i) => !i || ls1[i - 1] >= x) && /▼/.test(txt('[data-bloque=dur-pac] thead')));
  clk('[data-a=infsort][data-t=dur-pac][data-k=lesiones]');
  const ls2 = filasP().map(f => +f[1]);
  T('Duración por paciente: segundo toque invierte el orden', ls2.every((x, i) => !i || ls2[i - 1] <= x) && /▲/.test(txt('[data-bloque=dur-pac] thead')));
  clk('[data-a=infsort][data-t=dur-pac][data-k=paciente]');
  T('Duración por paciente: ordenar por nombre', filasP().map(f => f[0]).join() == 'Ana K,Berto K,Carla K,Dani K');
  clk('[data-a=infsort][data-t=dur-pac][data-k=ac]');
  const ac = filasP().map(f => f[6]);
  T('Duración por paciente: los valores no calculables (—) van siempre al final al ordenar', ac[ac.length - 1] == '—' && ac.indexOf('—') > ac.findIndex(x => x != '—'));

  // ============ 7. Pestaña Tests ============
  clk('[data-a=inftab][data-v=tes]');
  T('Tests: ya no es un aviso provisional: es el panel del motor de Comparativas (bloque 5)', !/llegarán con el bloque de Comparativas/.test(txt('.inupan')) && !!q('.inupan [data-bloque=cmt-disponibles]') && !!q('.inupan [data-bloque=cmt-seleccion]'));
  T('pestañas: las cuatro funcionan y solo se ve una a la vez', ['res', 'les', 'dur', 'tes'].every(k => { clk(`[data-a=inftab][data-v=${k}]`); return q('.inupan').dataset.panel == k && qa('.inupan').length == 1; }));

  // ============ 8. «Resultados de» y agrupaciones ============
  ev("INF.col.modo='manual';INF.col.manual=['q1','q2','q3'];INF.col.agr='ninguna';render()");
  T('«Resultados de»: sin agrupar no hay selector', !q('select[data-inf=csel]'));
  clk('[data-a=infagr][data-v=paciente]');
  const opts = () => qa('select[data-inf=csel] option').map(o => o.textContent.replace(/\s+/g, ' ').trim());
  T('«Resultados de»: con agrupación aparece «Total global» + un resultado por paciente', opts()[0].startsWith('Total global') && opts().length == 4);
  clk('[data-a=inftab][data-v=res]');
  const totalG = M().global.general.lesiones;
  change('select[data-inf=csel]', 'p:q2');
  const sel = M().agrupacion.cubos.find(b => b.id == 'q2').R.general;
  T('«Resultados de»: elegir un paciente muestra SUS resultados (motor) y el total no se altera', kv('Lesiones') == String(sel.lesiones) && /Berto K/.test(txt('.inucab')) && M().global.general.lesiones == totalG && sel.lesiones != totalG);
  change('select[data-inf=csel]', '');
  T('«Resultados de»: volver a «Total global»', kv('Lesiones') == String(totalG) && /Total global/.test(txt('.inucab')));
  change('select[data-inf=csel]', 'p:q2'); clk('[data-a=inftab][data-v=dur]');
  T('«Resultados de»: la selección se mantiene al cambiar de pestaña', /Berto K/.test(txt('.inucab')));
  ev("INF.col.manual=['q1','q3'];render()");
  T('«Resultados de»: si el resultado elegido desaparece de la selección se vuelve al total global (sin error ni resultados viejos)', /Total global/.test(txt('.inucab')) && opts().length == 3 && q('select[data-inf=csel]').value == '');
  clk('[data-a=infagr][data-v=grupo]'); ev("INF.col.modo='grupos';INF.col.grupos=['gP','gQ'];render()");
  T('Agrupar por grupo: subtotales + aviso de pacientes compartidos; el total global no es la suma', /pacientes compartidos/.test(txt('.inusel')) && /no es la suma de los subtotales/.test(txt('.inusel')) && opts().length == 3);
  const gs = M().agrupacion.cubos.reduce((s, b) => s + b.R.general.pacientes, 0);
  T('Agrupar por grupo: el global cuenta a cada paciente una vez (suma de subtotales mayor)', M().global.general.pacientes == 3 && gs == 4);
  clk('[data-a=infagr][data-v=deporte]');
  T('Agrupar por deporte: aparecen los deportes y «Sin actividad registrada» si procede', opts().length >= 3);
  clk('[data-a=infagr][data-v=ninguna]');

  // ---- 8b. Identificadores de interfaz inequívocos: «Total global» ('') ≠ «Sin grupo» / «Sin actividad» (antes todos usaban '') ----
  const gOrig = J(ev('st.groups')), sportsOrig = J(ev('st.clients.map(c=>[c.id,c.sport])')), datosAntes = J(ev('st.clients'));
  ev("st.groups=[{id:'gZ',name:'Grupo Z',members:['q1']}];INF.col=Object.assign(infCfg(),{modo:'manual',manual:['q1','q2','q3'],agr:'grupo'});INF.cui.sel='';INF.cui.tab='res';render()");
  const vals = () => qa('select[data-inf=csel] option').map(o => o.value);
  T('Sin grupo: las opciones del selector tienen valores únicos y «Total global» es el único vacío', vals().join() == ',g:gZ,sin-grupo' && new Set(vals()).size == vals().length);
  T('Sin grupo: por defecto se ve el Total global (no «Sin grupo»)', /Total global/.test(txt('.inucab')) && !/Sin grupo/.test(txt('.inucab')) && M().global.general.pacientes == 3);
  change('select[data-inf=csel]', 'sin-grupo');
  const dirS = ev(`inmCalcula(st.clients.filter(c=>['q2','q3'].includes(c.id)),infPeriodo({sin:true}),'${HOY}')`), totS = M().global.general;
  T('Sin grupo: muestra exclusivamente a los pacientes sin grupo (q2 y q3), igual que el cálculo directo', /Sin grupo/.test(txt('.inucab')) && /2 pacientes/.test(txt('.inucab')) && kv('Lesiones') == String(dirS.general.lesiones) && dirS.general.lesiones != totS.lesiones && q('select[data-inf=csel]').value == 'sin-grupo');
  clk('[data-a=inftab][data-v=dur]'); clk('[data-a=inftab][data-v=les]'); clk('[data-a=inftab][data-v=res]');
  T('Sin grupo: la selección se mantiene al cambiar de pestaña', /Sin grupo/.test(txt('.inucab')) && q('select[data-inf=csel]').value == 'sin-grupo');
  change('select[data-inf=csel]', 'g:gZ');
  T('Grupo Z: muestra solo a q1', /Grupo Z/.test(txt('.inucab')) && /1 paciente/.test(txt('.inucab')) && !/Sin grupo/.test(txt('.inucab')));
  change('select[data-inf=csel]', '');
  T('Total global: sigue mostrando todos (q1, q2 y q3) sin alterarse', /Total global/.test(txt('.inucab')) && M().global.general.pacientes == 3 && kv('Lesiones') == String(totS.lesiones));
  change('select[data-inf=csel]', 'sin-grupo'); ev("INF.col.manual=['q1','q2'];render()");
  T('Sin grupo: al cambiar los filtros (selección de pacientes) se actualiza y sigue siendo «Sin grupo» (solo q2)', /Sin grupo/.test(txt('.inucab')) && /1 paciente/.test(txt('.inucab')));
  ev("INF.col.manual=['q1'];render()");
  T('Sin grupo: si deja de existir (todos tienen grupo) se vuelve al total global sin error', /Total global/.test(txt('.inucab')) && q('select[data-inf=csel]').value == '' && !errs.length);
  ev("INF.col.manual=['q1','q2','q3'];render()"); clk('[data-a=infagr][data-v=deporte]');
  T('Por actividad: «Sin actividad registrada» no choca con el total (clave propia) y las claves no se repiten entre agrupaciones', vals()[0] == '' && vals().slice(1).every(v => v && /^(a:|sin-actividad)/.test(v)) && new Set(vals()).size == vals().length);
  clk('[data-a=infagr][data-v=paciente]');
  T('Por paciente: claves p:<id> únicas y el valor vacío es solo el total global', vals().filter(v => v === '').length == 1 && vals().slice(1).every(v => /^p:/.test(v)) && new Set(vals()).size == vals().length);
  T('Las claves nuevas son de interfaz: los id de los cubos (grupo, actividad, paciente) no cambian', ev("infAgrupa(st.clients.filter(c=>['q1','q2','q3'].includes(c.id)),'grupo').cubos.map(b=>b.id).join()") == 'gZ,' && ev("infAgrupa(st.clients.filter(c=>c.id=='q1'),'paciente').cubos[0].id") == 'q1');
  T('el motor entrega la clave en cada subtotal y no la inventa en «sin agrupar» (sin cubos)', ev("inmResultados(Object.assign(infCfg(),{modo:'manual',manual:['q1','q2'],agr:'grupo'}),'" + HOY + "').agrupacion.cubos.every(b=>!!b.clave)") && M().agrupacion.cubos.length > 0);
  ev(`st.groups=${gOrig};INF.cui.sel='';render()`);
  T('Sin grupo: recorrer y elegir no escribe nada en los datos de los pacientes ni en sus grupos', J(ev('st.clients')) == datosAntes && J(ev('st.groups')) == gOrig);

  // ============ 9. Estados vacíos y nada inventado ============
  ev("INF.col=Object.assign(infCfg(),{agr:'ninguna'});INF.cui.sel='';render()");
  T('todos los pacientes: panel completo sin NaN/undefined/Infinity en ninguna pestaña', ['res', 'les', 'dur', 'tes'].every(k => { clk(`[data-a=inftab][data-v=${k}]`); return !/NaN|undefined|Infinity|\[object/.test(txt('#infc-out')); }));
  ev("INF.col.modo='manual';INF.col.manual=['q3'];INF.cui.tab='les';render()");
  T('paciente sin lesiones: Lesiones muestra «Sin datos»/ceros sin gráficas vacías', /Sin datos/.test(txt('[data-bloque=les-tipo]')) && !q('[data-bloque=les-loc] .inubar') && !/NaN|undefined|Infinity/.test(txt('#infc-out')));
  ev("INF.cui.tab='res';render()");
  T('paciente sin lesiones: Resumen sin gráfica mensual vacía', /Sin lesiones en la selección/.test(txt('[data-bloque=res-mes]')) && !q('[data-bloque=res-mes] svg'));
  clk('[data-a=infvol]'); clk('[data-a=infgo][data-v=cmp]');
  T('Comparativas no tiene el panel de Colectivos (ni sus pestañas)', !q('#infc') && !q('[data-a=inftab]') && !q('[data-a=infcfg]'));
  ev("INF.col=Object.assign(infCfg(),{agr:'ninguna'});INF.v='';render()");

  // ============ 10. Pintar no escribe nada; Gestionar grupos intacto ============
  const antes = J(S());
  ev("INF.v='col';INF.col.modo='todos';render();INF.cui.tab='dur';INF.cui.folds['dur-pac']=true;render();INF.cui.det={b:'dur-dias',f:'nofiable',k:'1'};render()");
  await flush();
  T('pintar todas las pestañas y listas no modifica ningún dato guardado', J(S()) == antes);
  ev("INF.v='';INF.cui.det=null;INF.cui.folds={};INF.cui.tab='res';render()");
  clk('[data-a=tab][data-k=grp]'); if (q('[data-a=infvol]')) clk('[data-a=infvol]'); clk('[data-a=infgo][data-v=gest]');
  ev("gper='all';st.gsel='gP';render()");
  const GR = ev("grpReport(st.groups.find(g=>g.id=='gP'))");
  T('Gestionar grupos: el informe de grupos de siempre sigue funcionando y su botón de PDF existe', !!GR && /Grupo P/.test(txt('#app')) && typeof ev('buildGroupPDF') == 'function');
  // equivalencia de cifras entre el informe antiguo y el motor (grupo, periodo completo)
  const MR = ev(`inmCalcula(st.clients.filter(c=>['q1','q2'].includes(c.id)),infPeriodo({sin:true,desde:'',hasta:''}),today())`);
  T('equivalencia grpReport ↔ motor: mismas lesiones, estados y recaídas para el grupo completo', GR.total == MR.general.lesiones && GR.act == MR.general.baja + MR.general.seguimiento && GR.rel.length == MR.general.recaidas);
  T('equivalencia grpReport ↔ motor: gravedad por días de baja (mismas cantidades)', J(GR.sev.map(x => x[1])) == J(MR.distribucion.gravedad.niveles.map(x => x[1])));
  ev("gper='1y';INF.v='';render()");

  await flush();
  ev("(()=>{st.clients=st.clients.filter(c=>!/^q\\d$/.test(c.id));st.groups=st.groups.filter(g=>!['gP','gQ'].includes(g.id));save()})()");
  T('sin errores de JavaScript en toda la prueba', errs.length == 0);
});
