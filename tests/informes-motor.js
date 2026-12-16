// Informes · motor estadístico (bloque 2, js/07d-informes-motor.js) y criterio de gravedad por días de baja (sev, js/05-fisioterapia.js).
// Fecha de referencia explícita (HOY) y datos ficticios reproducibles: los resultados no dependen del reloj. Comprueba: población, inclusión por fecha de inicio (límites inclusivos, extremos abiertos,
// duración completa), estados, historial, mismo día, fechas ausentes/incoherentes, gravedad (umbrales), regiones, recaídas, uniones de intervalos, días acumulados vs efectivos, estadísticas,
// agrupaciones, no modificar datos y el resumen real de Colectivos. Ver docs/informes.md.
const { open } = require('./lib.js');
const { IDBFactory } = require('fake-indexeddb');
const idb = new IDBFactory();
const H = open({ idb, jspdf: true, wait: 900 });
H.run(async ({ w, d, clk, set, tab, T, errs, S, flush }) => {
  const ev = c => w.eval(c), J = JSON.stringify, HOY = '2026-12-16';
  const q = s => d.querySelector(s), qa = s => [...d.querySelectorAll(s)], txt = s => (q(s) || {}).textContent || '';
  const near = (a, b) => a != null && Math.abs(a - b) < 1e-9;

  // ---- datos ficticios ----
  const E = (id, hist) => hist.map(([f, a], i) => ({ id: id + 'h' + i, de: i ? hist[i - 1][1] : '', a, t: f + 'T00:00' }));
  const L = (id, name, opened, hist, x = {}) => ({ id, name, status: hist[hist.length - 1][1], opened, estados: E(id, hist), dx: '', type: 'Muscular', act: '', contact: '', moment: '', zones: [], entries: [], ...(hist[hist.length - 1][1] == 'Alta' ? { closed: hist[hist.length - 1][0] } : {}), ...x });
  const P = (id, name, sport, cases) => ({ id, name, notes: '', plans: [], weeks: [], sport, ...(cases ? { cases } : {}) });
  const clientes = [
    P('m1', 'Ana M', 'Fútbol', [
      L('A1', 'A1', '2026-11-01', [['2026-11-01', 'Activa'], ['2026-11-11', 'Seguimiento'], ['2026-11-21', 'Alta']], { zones: ['rodilla-D', 'rodilla-I'], act: 'Carrera / Sprint', contact: 'Sin contacto' }),
      L('A2', 'A2', '2026-11-25', [['2026-11-25', 'Seguimiento']], { type: 'Ligamentosa', zones: ['rodilla-D'] }),
      L('A3', 'A3', '2026-12-01', [['2026-12-01', 'Activa'], ['2026-12-04', 'Alta']])]),
    P('m2', 'Berto M', 'Baloncesto', [
      L('B1', 'B1', '2026-11-01', [['2026-11-01', 'Activa'], ['2026-11-11', 'Seguimiento'], ['2026-11-21', 'Alta']], { zones: ['hombro-D'] }),
      L('B2', 'B2', '2026-12-10', [['2026-12-10', 'Activa']], { type: 'Tendinosa', zones: ['hombro-D', 'codo-D'], rel: true, relOf: 'B1' })]),
    P('m3', 'Carla M', 'futbol'),   // sin la clave cases
    P('m4', 'Dani M', '', [
      { id: 'D1', name: 'D1', status: 'Alta', opened: '2026-10-01', closed: '2026-10-31', type: 'Ósea', zones: [], entries: [] },   // antigua, sin historial
      { id: 'D3', name: 'D3', status: 'Alta', opened: '2026-10-05', type: 'Ósea', zones: [], entries: [] },   // alta sin fecha de alta ni historial → incoherente
      L('E', 'E', '2026-09-01', [['2026-09-01', 'Activa'], ['2026-09-10', 'Seguimiento'], ['2026-09-10', 'Activa'], ['2026-09-20', 'Alta']])]),
    P('m5', 'Eva M', 'Natación', [{ id: 'D2', name: 'D2', status: 'Alta', opened: '', closed: '2026-10-02', type: '', zones: [], entries: [] }]),   // sin fecha de inicio
    P('m6', 'Fran M', 'Natación', [L('S90', 'S90', '2026-06-01', [['2026-06-01', 'Activa'], ['2026-06-08', 'Seguimiento'], ['2026-08-30', 'Alta']])]),
    P('m7', 'Gala M', 'Remo', [L('X', 'X', '2026-12-01', [['2026-12-01', 'Seguimiento'], ['2026-12-08', 'Alta']]), L('Y', 'Y', '2026-12-03', [['2026-12-03', 'Activa'], ['2026-12-06', 'Alta']])]),
  ];
  ev(`(()=>{st.clients.push(${clientes.map(J).join(',')});st.groups.push({id:'gX',name:'Grupo X',members:['m1','m2']},{id:'gY',name:'Grupo Y',members:['m2','m3']},{id:'gS',name:'Grupo S',members:['m6']});save();render()})()`);
  await flush();
  const antes = J(S());
  const cfg = (o) => ({ modo: 'manual', grupos: [], manual: ['m1', 'm2'], q: '', act: { k: [], sin: false }, per: { sin: true, desde: '', hasta: '' }, agr: 'ninguna', ...o });
  const run = (o, hoy) => ev(`inmResultados(${J(cfg(o))},'${hoy || HOY}')`);
  const les = (R, id) => R.global.lesiones.find(l => l.id == id);
  const per = (desde, hasta) => ({ sin: false, desde, hasta });

  // ============ 1. Funciones básicas ============
  const D0 = ev('inmDescr([])'), D1 = ev('inmDescr([4,1,3,2])'), D2 = ev('inmDescr([0,5,null,NaN,undefined,"x"])');
  T('descriptivas: sin datos → n 0 y todo lo demás ausente (null, nunca 0)', D0.n == 0 && D0.suma === null && D0.media === null && D0.mediana === null && D0.min === null && D0.max === null);
  T('descriptivas: media, mediana (par), mínimo, máximo y suma', D1.n == 4 && D1.suma == 10 && D1.media == 2.5 && D1.mediana == 2.5 && D1.min == 1 && D1.max == 4);
  T('descriptivas: ignora lo que no es número y el 0 es un dato real', D2.n == 2 && D2.min == 0 && D2.max == 5 && D2.suma == 5);
  T('descriptivas: mediana impar', ev('inmDescr([9,1,5]).mediana') == 5);
  const U = x => J(ev(`inmUnion(${J(x)})`));
  T('unión: intervalos consecutivos se juntan', U([[0, 5], [5, 8]]) == J([[0, 8]]));
  T('unión: contenidos', U([[0, 10], [2, 4]]) == J([[0, 10]]));
  T('unión: parcialmente solapados', U([[0, 5], [3, 9]]) == J([[0, 9]]));
  T('unión: separados (y desordenados)', U([[5, 8], [0, 3]]) == J([[0, 3], [5, 8]]));
  T('unión: longitud cero ignorada; no modifica la entrada', U([[4, 4]]) == '[]' && ev('(()=>{const a=[[5,8],[0,6]];inmUnion(a);return JSON.stringify(a)})()') == J([[5, 8], [0, 6]]));
  T('unión: longitud total', ev('inmLong(inmUnion([[0,5],[3,9],[12,14]]))') == 11);
  T('intersección: días comunes entre dos uniones', ev('inmInter([[0,10]],[[2,4],[8,12]])') == 4 && ev('inmInter([[0,3]],[[3,6]])') == 0 && ev('inmInter([],[[0,3]])') == 0);
  T('meses consecutivos con ceros', J(ev("inmMeses('2026-10-15','2027-01-02')")) == J(['2026-10', '2026-11', '2026-12', '2027-01']));

  // ============ 2. Gravedad: umbrales y criterio ============
  const gr = n => ev(`inmGravedad(${n},false)`);
  T('gravedad: 0→Leve · 1 y 3→Mínima · 4 y 7→Ligera · 8 y 28→Moderada · 29→Severa', J([0, 1, 3, 4, 7, 8, 28, 29].map(gr)) == J(['Leve', 'Mínima', 'Mínima', 'Ligera', 'Ligera', 'Moderada', 'Moderada', 'Severa']));
  T('gravedad: una lesión abierta no tiene gravedad definitiva; sin dato tampoco', ev('inmGravedad(50,true)') === null && ev('inmGravedad(null,false)') === null);
  const sv = id => ev(`(()=>{const f=st.clients.flatMap(c=>c.cases||[]).find(x=>x.id=='${id}');return sev(f,'${HOY}')})()`);
  const s90 = sv('S90');
  T('sev: 90 días de proceso con 7 de baja y 83 de seguimiento → Ligera (y days sigue siendo el proceso)', s90.days == 90 && s90.baja == 7 && s90.level == 'Ligera' && s90.prov === false);
  T('sev: lesión antigua sin historial = todo el proceso en baja (29 días → Severa), igual que antes', ev("sev({status:'Alta',opened:'2026-12-01',closed:'2026-12-30'}).level") == 'Severa' && ev("sev({status:'Alta',opened:'2026-12-01',closed:'2026-12-30'}).days") == 29);
  T('sev: seguimiento sin días de baja, abierta → sin nivel, 0 días de baja, days = proceso', sv('A2').level === null && sv('A2').baja == 0 && sv('A2').prov === true);
  T('sev: alta que nunca estuvo en baja → Leve (0 días de baja)', ev(`sev(${J(L('Z', 'Z', '2026-11-01', [['2026-11-01', 'Seguimiento'], ['2026-11-20', 'Alta']]))},'${HOY}')`).level == 'Leve');
  T('sev: lesión sin fecha de inicio → baja null y sin nivel (no se inventa)', ev("sev({status:'Alta',opened:'',closed:'2026-10-02'})").level === null && ev("sev({status:'Alta',opened:'',closed:'2026-10-02'})").baja === null);
  T('sev: cambio de criterio no altera los días de tratamiento (days) de las demás pantallas', sv('A1').days == 20 && sv('E').days == 19 && sv('D1').days == 30 && sv('S90').days == 90);

  // ============ 3. Población y periodo ============
  const R = run({});
  const G = R.global.general;
  T('población: cada paciente una vez; pacientes con lesión y sin ella', R.ok && G.pacientes == 2 && G.conLesion == 2 && G.sinLesion == 0 && near(G.pctAfectados, 100));
  T('totales: 5 lesiones (1 en baja, 1 en seguimiento, 3 con alta), 1 recaída = 20 %', G.lesiones == 5 && G.baja == 1 && G.seguimiento == 1 && G.alta == 3 && G.recaidas == 1 && near(G.pctRecaidas, 20));
  const vac = run({ manual: [] });
  T('población vacía: todo a cero, porcentajes ausentes (null) y sin errores', vac.ok && vac.global.general.pacientes == 0 && vac.global.general.lesiones == 0 && vac.global.general.pctAfectados === null && vac.global.general.pctRecaidas === null && vac.global.general.mensual.length == 0 && vac.global.duracion.estadisticas.todas.baja.n == 0 && vac.global.duracion.estadisticas.todas.baja.media === null);
  const sinL = run({ manual: ['m3'] });
  T('un paciente sin lesiones cuenta en la población (y no tiene clave cases creada)', sinL.global.general.pacientes == 1 && sinL.global.general.conLesion == 0 && sinL.global.general.sinLesion == 1 && sinL.global.general.pctAfectados == 0 && sinL.global.pacientes[0].lesiones == 0 && sinL.global.pacientes[0].efectivo.baja == 0 && sinL.global.pacientes[0].duracionFinalizadas.hastaAlta.media === null);
  const intocable = ev("(()=>{const c=new Proxy({id:'zz',name:'Zeta',sport:''},{set(){throw new Error('escritura')},defineProperty(){throw new Error('escritura')},deleteProperty(){throw new Error('escritura')}});try{const r=inmCalcula([c],infPeriodo(),'2026-12-16');return JSON.stringify([r.general.pacientes,r.general.lesiones,Object.keys(c)])}catch(e){return e.message}})()");
  T('paciente sin la clave cases: el motor no la crea (no escribe en los datos)', intocable == J([1, 0, ['id', 'name', 'sport']]));
  const ids = o => run(o).global.lesiones.map(l => l.id).sort();
  T('periodo: ambos límites son inclusivos (un solo día)', J(ids({ per: per('2026-11-25', '2026-11-25') })) == J(['A2']) && J(ids({ per: per('2026-11-01', '2026-11-01') })) == J(['A1', 'B1']));
  T('periodo: extremo abierto por un lado (solo desde / solo hasta)', J(ids({ per: per('2026-12-01', '') })) == J(['A3', 'B2']) && J(ids({ per: per('', '2026-11-01') })) == J(['A1', 'B1']));
  T('periodo: sin limitación (o sin fechas escritas) incluye todo', ids({}).length == 5 && ids({ per: per('', '') }).length == 5);
  T('periodo: las lesiones iniciadas ANTES del periodo se excluyen aunque siguieran activas', !ids({ per: per('2026-11-20', '2026-12-31') }).includes('A1') && !ids({ per: per('2026-11-20', '2026-12-31') }).includes('B1'));
  const nov = run({ per: per('2026-11-01', '2026-11-30') });
  T('periodo: lesión iniciada en noviembre y abierta en diciembre = 21 días completos (no se recorta al periodo)', les(nov, 'A2').dur.seg == 21 && les(nov, 'A2').dur.crono == 21 && les(nov, 'A2').dur.abierto == 21 && !les(nov, 'A3'));
  const inv = run({ per: per('2026-05-01', '2026-03-01') }), inv2 = run({ per: per('hola', '') });
  T('periodo inválido: no se calcula nada (no se toma como «sin limitación»)', inv.ok === false && /posterior/.test(inv.aviso) && !inv.global && inv2.ok === false && !inv2.global);
  T('el estado mostrado es el actual de la lesión, no el del final del periodo', les(nov, 'A1').estado == 'Alta' && les(nov, 'A2').estado == 'Seguimiento');
  const mm = (o) => run(o).global.general.mensual;
  T('distribución mensual por fecha de inicio', J(mm({})) == J([{ mes: '2026-11', n: 3 }, { mes: '2026-12', n: 2 }]));
  T('distribución mensual: meses vacíos con 0 dentro del periodo', J(mm({ per: per('2026-10-15', '2026-12-31') })) == J([{ mes: '2026-10', n: 0 }, { mes: '2026-11', n: 3 }, { mes: '2026-12', n: 2 }]));

  // ============ 4. Estados, duraciones y fecha de referencia ============
  T('duración: baja → seguimiento → alta (10 + 10, proceso 20) y el alta no suma días', J(les(R, 'A1').dur) == J({ baja: 10, seg: 10, abierto: 20, crono: 20, reabierta: false }));
  T('duración: proceso abierto cuenta hasta HOY (seguimiento 21 días; baja 6 días)', les(R, 'A2').dur.seg == 21 && les(R, 'A2').dur.baja == 0 && les(R, 'B2').dur.baja == 6 && les(R, 'B2').dur.crono == 6);
  const R2 = run({}, '2026-12-26');
  T('duración: cambiar la fecha de referencia solo alarga las abiertas (31 días); las cerradas no cambian', les(R2, 'A2').dur.seg == 31 && les(R2, 'B2').dur.baja == 16 && les(R2, 'A1').dur.crono == 20 && les(R2, 'A3').dur.crono == 3);
  T('duración: cambios de estado el mismo día no duplican días (E: 9 + 10 de baja, 0 de seguimiento)', J(ev(`inmResultados(${J(cfg({ manual: ['m4'] }))},'${HOY}')`).global.lesiones.find(l => l.id == 'E').dur) == J({ baja: 19, seg: 0, abierto: 19, crono: 19, reabierta: false }));
  const R4 = run({ manual: ['m4'] });
  T('duración: lesión antigua sin historial = todo el proceso en baja (30 días)', les(R4, 'D1').fiable && les(R4, 'D1').dur.baja == 30 && les(R4, 'D1').dur.seg == 0 && les(R4, 'D1').gravedad == 'Severa');
  T('fechas incoherentes (alta sin fecha): la lesión cuenta en los recuentos pero no en duraciones ni gravedad, y se avisa', les(R4, 'D3').fiable === false && les(R4, 'D3').motivos.includes('estado-incoherente') && les(R4, 'D3').dur === null && les(R4, 'D3').gravedad === null && R4.global.avisos.noFiables.some(a => a.id == 'D3') && R4.global.general.lesiones == 3);
  const R5 = run({ manual: ['m5'] });
  T('fecha de inicio ausente: sin periodo entra solo en recuentos (motivo sin-inicio); estadísticas no calculables (null, no 0)', R5.global.general.lesiones == 1 && les(R5, 'D2').motivos.includes('sin-inicio') && R5.global.duracion.lesionesFiables == 0 && R5.global.duracion.estadisticas.todas.baja.media === null && R5.global.duracion.estadisticas.finalizadas.hastaAlta.n == 0 && R5.global.general.mensual.length == 0);
  const R5b = run({ manual: ['m5'], per: per('2026-01-01', '2026-12-31') });
  T('fecha de inicio ausente con periodo: queda fuera y se avisa (no se inventa la fecha)', R5b.global.general.lesiones == 0 && R5b.global.avisos.excluidasSinFecha.length == 1 && R5b.global.avisos.excluidasSinFecha[0].id == 'D2');
  T('gravedad (distribución): altas fiables por nivel, abiertas y alta sin fechas fiables aparte', J(R4.global.distribucion.gravedad.niveles) == J([['Leve', 0], ['Mínima', 0], ['Ligera', 0], ['Moderada', 1], ['Severa', 1]]) && R4.global.distribucion.gravedad.sinCalcular == 1 && R4.global.distribucion.gravedad.abiertas == 0);
  const gv = R.global.distribucion.gravedad;
  T('gravedad (distribución) Ana+Berto: A1 y B1 Moderada, A3 Mínima, 2 abiertas sin gravedad definitiva', J(gv.niveles) == J([['Leve', 0], ['Mínima', 1], ['Ligera', 0], ['Moderada', 2], ['Severa', 0]]) && gv.abiertas == 2 && gv.sinCalcular == 0 && les(R, 'A2').gravedad === null);
  T('gravedad: lesión con mucho seguimiento y pocos días de baja (S90) → Ligera en el motor', ev(`inmResultados(${J(cfg({ manual: ['m6'] }))},'${HOY}')`).global.lesiones[0].gravedad == 'Ligera');

  // ============ 5. Días acumulados y efectivos ============
  const a = R.global.duracion.acumulado, e = R.global.duracion.efectivo;
  T('acumulados (suman cada lesión): baja 29 · seguimiento 41 · abierto 70 · cronológico 70', J(a) == J({ baja: 29, seg: 41, abierto: 70, crono: 70 }));
  T('efectivos (suma de los de cada paciente): baja 29 · seguimiento 41 · abierto 67 · coincidentes 3', J(e) == J({ baja: 29, seg: 41, abierto: 67, coincidentes: 3 }));
  const pA = R.global.pacientes.find(p => p.id == 'm1'), pB = R.global.pacientes.find(p => p.id == 'm2');
  T('por paciente (Ana): acumulados 13/31/44, efectivos baja 13 · seg 31 · abierto 41, 3 coincidentes (una lesión en baja dentro de otra en seguimiento)', J(pA.acumulado) == J({ baja: 13, seg: 31, abierto: 44, crono: 44 }) && J(pA.efectivo) == J({ baja: 13, seg: 31, abierto: 41, coincidentes: 3 }));
  T('Berto: fechas que coinciden con las de Ana NO se eliminan entre pacientes distintos (efectivos 16 · 10 · 26)', J(pB.efectivo) == J({ baja: 16, seg: 10, abierto: 26, coincidentes: 0 }));
  T('invariante por paciente: baja efectiva + seguimiento efectivo − coincidentes = proceso abierto efectivo', R.global.pacientes.every(p => p.efectivo.baja + p.efectivo.seg - p.efectivo.coincidentes == p.efectivo.abierto));
  const g7 = ev(`inmResultados(${J(cfg({ manual: ['m7'] }))},'${HOY}')`).global.duracion;
  T('ejemplo del enunciado: seguimiento 7 días + baja 3 dentro → acumulados 3/7/10 · efectivos 3/7/7 · coincidentes 3', J(g7.acumulado) == J({ baja: 3, seg: 7, abierto: 10, crono: 10 }) && J(g7.efectivo) == J({ baja: 3, seg: 7, abierto: 7, coincidentes: 3 }));
  const dosBaja = ev(`inmResultados(${J(cfg({ manual: ['m8'] }))},'${HOY}')`);
  ev(`(()=>{st.clients.push(${J(P('m8', 'Hugo M', 'Remo', [L('P1', 'P1', '2026-12-01', [['2026-12-01', 'Activa'], ['2026-12-05', 'Alta']]), L('P2', 'P2', '2026-12-03', [['2026-12-03', 'Activa'], ['2026-12-08', 'Alta']]), L('P3', 'P3', '2026-12-10', [['2026-12-10', 'Seguimiento'], ['2026-12-12', 'Alta']]), L('P4', 'P4', '2026-12-12', [['2026-12-12', 'Seguimiento'], ['2026-12-14', 'Alta']])]))})})()`);
  const d8 = run({ manual: ['m8'] }).global.duracion;
  T('intervalos de baja solapados parcialmente (4 y 5 días, 2 comunes) → acumulados 9, efectivos 7; seguimiento consecutivos (2 + 2) → 4 y 4', d8.acumulado.baja == 9 && d8.efectivo.baja == 7 && d8.acumulado.seg == 4 && d8.efectivo.seg == 4 && d8.efectivo.coincidentes == 0 && d8.efectivo.abierto == 7 + 4);
  ev(`(()=>{const f=st.clients.find(c=>c.id=='m8');f.cases.push(${J(L('P5', 'P5', '2026-12-02', [['2026-12-02', 'Seguimiento'], ['2026-12-04', 'Alta']]))},${J(L('P6', 'P6', '2026-12-02', [['2026-12-02', 'Seguimiento'], ['2026-12-04', 'Alta']]))})})()`);
  const d8b = run({ manual: ['m8'] }).global.duracion;
  T('seguimiento simultáneo e idéntico en dos lesiones: acumulado suma las dos, efectivo cuenta cada día una vez', d8b.acumulado.seg == 8 && d8b.efectivo.seg == 6);
  ev("st.clients=st.clients.filter(c=>c.id!='m8')");

  // ============ 6. Estadísticas de duración ============
  const es = R.global.duracion.estadisticas;
  T('finalizadas: baja n3 suma 23 mediana 10 mín 3 máx 10; tiempo hasta el alta (cronológico) mediana 20 · mín 3 · máx 20', es.finalizadas.baja.n == 3 && es.finalizadas.baja.suma == 23 && es.finalizadas.baja.mediana == 10 && es.finalizadas.baja.min == 3 && es.finalizadas.baja.max == 10 && near(es.finalizadas.baja.media, 23 / 3) && es.finalizadas.hastaAlta.n == 3 && es.finalizadas.hastaAlta.mediana == 20 && es.finalizadas.hastaAlta.min == 3 && es.finalizadas.hastaAlta.max == 20 && near(es.finalizadas.hastaAlta.media, 43 / 3));
  T('abiertas por separado: no se mezclan con los procesos finalizados (baja 0 y 6; seguimiento 21 y 0)', es.abiertas.baja.n == 2 && es.abiertas.baja.suma == 6 && es.abiertas.baja.min == 0 && es.abiertas.seg.suma == 21 && es.abiertas.crono.mediana == 13.5 && !('hastaAlta' in es.abiertas));
  T('todas: 5 lesiones con datos válidos', es.todas.baja.n == 5 && es.todas.baja.suma == 29 && es.todas.seg.suma == 41);
  const pt = R.global.duracion.porTipo;
  T('duración por tipo de lesión (Muscular 3, Ligamentosa 1, Tendinosa 1)', J(pt.map(x => [x.k, x.lesiones])) == J([['Muscular', 3], ['Ligamentosa', 1], ['Tendinosa', 1]]) && pt[0].finalizadas.hastaAlta.n == 3 && pt[1].finalizadas.hastaAlta.n == 0 && pt[1].finalizadas.hastaAlta.media === null);

  // ============ 7. Distribuciones: tipo, región, zona, lado, «sin clasificar» ============
  const dist = R.global.distribucion;
  T('tipo y categorías sin información: «Sin clasificar» explícito', J(dist.tipo) == J([['Muscular', 3], ['Ligamentosa', 1], ['Tendinosa', 1]]) && J(dist.accion) == J([['Sin clasificar', 4], ['Carrera / Sprint', 1]]) && dist.contacto.find(x => x[0] == 'Sin clasificar')[1] == 4 && dist.momento[0][0] == 'Sin clasificar');
  T('región: varias zonas de la misma región cuentan una vez (A1 rodilla D+I) y D/I cuentan lesiones', J(dist.region.find(r => r.k == 'Rodilla')) == J({ k: 'Rodilla', n: 2, D: 2, I: 1 }));
  T('regiones distintas: una lesión aparece en cada una (B2 hombro y codo)', dist.region.find(r => r.k == 'Hombro').n == 2 && dist.region.find(r => r.k == 'Codo').n == 1);
  T('los desgloses anatómicos pueden sumar más que las lesiones: se avisa con datos (suma 5 > 4 con zona; 1 sin zona)', dist.regiones.sumaRegiones == 5 && dist.regiones.lesionesConZona == 4 && dist.regiones.lesionesSinZona == 1 && dist.regiones.solapadas === true);
  T('zonas específicas y mapa de intensidad (compatible con el mapa de Grupos)', J(dist.zona.map(z => [z.id, z.n])) == J([['hombro-D', 2], ['rodilla-D', 2], ['codo-D', 1], ['rodilla-I', 1]]) && J(dist.mapa) == J({ 'rodilla-D': 2, 'rodilla-I': 1, 'hombro-D': 2, 'codo-D': 1 }) && dist.zona[0].k == 'Hombro derecho');
  T('lateralidad: Derecho / Ambos / Sin registrar', dist.lado.find(x => x[0] == 'Ambos')[1] == 1 && dist.lado.find(x => x[0] == 'Derecho')[1] == 3 && dist.lado.find(x => x[0] == 'Sin registrar')[1] == 1);
  T('estado actual', J(dist.estado) == J([['Baja', 1], ['En seguimiento', 1], ['Alta', 3]]));

  // ============ 8. Recaídas ============
  const rc = R.global.recaidas;
  T('recaídas: nº, porcentaje y lesión anterior vinculada', rc.n == 1 && near(rc.pct, 20) && rc.vinculadas == 1 && rc.sinVincular == 0 && rc.lista[0].id == 'B2' && rc.lista[0].prev.id == 'B1' && rc.previaFueraDeSeleccion == 0);
  const rcF = run({ per: per('2026-12-01', '') }).global.recaidas;
  T('recaída cuya lesión original queda fuera del periodo: sigue siendo recaída y la anterior se localiza', rcF.n == 1 && near(rcF.pct, 50) && rcF.lista[0].prev.id == 'B1' && rcF.previaFueraDeSeleccion == 1 && rcF.lista[0].prev.enSeleccion === false);
  ev("(()=>{st.clients.find(c=>c.id=='m2').cases.push({id:'B3',name:'B3',status:'Activa',opened:'2026-12-12',rel:true,relOf:'',type:'',zones:[],entries:[]})})()");
  const rcS = run({}).global.recaidas;
  T('recaída sin lesión anterior vinculada: se cuenta y se identifica', rcS.n == 2 && rcS.sinVincular == 1);
  ev("(()=>{const c=st.clients.find(c=>c.id=='m2');c.cases=c.cases.filter(f=>f.id!='B3')})()");
  T('las recaídas no se deducen (la lesión B3 sin marcar no cuenta)', run({}).global.recaidas.n == 1);

  // ============ 9. Desglose por paciente ============
  T('por paciente: id, contadores por estado, recaídas, gravedad, lesiones incluidas', pA.id == 'm1' && pA.lesiones == 3 && pA.baja == 0 && pA.seguimiento == 1 && pA.alta == 2 && pA.recaidas == 0 && J(pA.ids) == J(['A1', 'A2', 'A3']) && pB.recaidas == 1 && pB.baja == 1 && J(pA.gravedad.niveles) == J([['Leve', 0], ['Mínima', 1], ['Ligera', 0], ['Moderada', 1], ['Severa', 0]]) && pA.gravedad.abiertas == 1);
  T('por paciente: estadísticas de procesos finalizados', pA.duracionFinalizadas.hastaAlta.n == 2 && pA.duracionFinalizadas.hastaAlta.max == 20 && pA.duracionFinalizadas.baja.suma == 13);

  // ============ 10. Agrupaciones y coherencia ============
  const Gr = run({ modo: 'grupos', grupos: ['gX', 'gY'], manual: [], agr: 'grupo' });
  T('varios grupos con pacientes compartidos: Berto una sola vez en el global (3 pacientes, 5 lesiones)', Gr.seleccion.n == 3 && Gr.global.general.pacientes == 3 && Gr.global.general.conLesion == 2 && Gr.global.general.sinLesion == 1 && near(Gr.global.general.pctAfectados, 200 / 3) && Gr.global.general.lesiones == 5);
  const cx = Gr.agrupacion.cubos.find(b => b.id == 'gX'), cy = Gr.agrupacion.cubos.find(b => b.id == 'gY');
  T('por grupo: el compartido aparece en cada grupo, se avisa de subtotales solapados y NO se suman', Gr.agrupacion.solapados === true && Gr.agrupacion.total == 3 && cx.n == 2 && cx.R.general.lesiones == 5 && cy.n == 2 && cy.R.general.lesiones == 2 && cx.R.general.lesiones + cy.R.general.lesiones != Gr.global.general.lesiones);
  const Gd = run({ manual: ['m1', 'm2', 'm3', 'm4', 'm5'], agr: 'deporte' });
  const sumC = (C, f) => C.reduce((s, b) => s + f(b.R), 0);
  T('por deporte: «Fútbol» y «futbol» en el mismo bloque, «Sin actividad registrada» incluido; sin solapes y suma = global', Gd.agrupacion.cubos.some(b => b.id == 'futbol' && b.n == 2) && Gd.agrupacion.cubos.some(b => b.nombre == 'Sin actividad registrada' && b.n == 1) && Gd.agrupacion.solapados === false && sumC(Gd.agrupacion.cubos, r => r.general.lesiones) == Gd.global.general.lesiones && sumC(Gd.agrupacion.cubos, r => r.duracion.efectivo.baja) == Gd.global.duracion.efectivo.baja && sumC(Gd.agrupacion.cubos, r => r.general.pacientes) == Gd.global.general.pacientes);
  const Gp = run({ manual: ['m1', 'm2', 'm3', 'm4'], agr: 'paciente' });
  T('por paciente: un bloque por paciente, mismo motor, y los totales coinciden con el global', Gp.agrupacion.cubos.length == 4 && sumC(Gp.agrupacion.cubos, r => r.general.lesiones) == Gp.global.general.lesiones && sumC(Gp.agrupacion.cubos, r => r.duracion.acumulado.seg) == Gp.global.duracion.acumulado.seg && sumC(Gp.agrupacion.cubos, r => r.duracion.efectivo.abierto) == Gp.global.duracion.efectivo.abierto && Gp.agrupacion.cubos.find(b => b.id == 'm3').R.general.lesiones == 0);
  T('mismo resultado con el mismo motor: el cubo de un paciente = el cálculo directo de ese paciente', J(Gp.agrupacion.cubos.find(b => b.id == 'm1').R.duracion) == J(run({ manual: ['m1'] }).global.duracion));
  T('sin agrupar: sin cubos', run({}).agrupacion.cubos.length == 0 && run({}).agrupacion.modo == 'ninguna');
  T('actividad + población: grupos X e Y filtrados por fútbol → Ana y Carla; manual con «sin actividad» → Dani', J(run({ modo: 'grupos', grupos: ['gX', 'gY'], manual: [], act: { k: ['futbol'], sin: false } }).global.poblacion.ids.slice().sort()) == J(['m1', 'm3']) && J(run({ manual: ['m1', 'm2', 'm3', 'm4', 'm5'], act: { k: [], sin: true } }).global.poblacion.ids) == J(['m4']));
  T('el periodo se aplica igual a cada subconjunto', run({ modo: 'grupos', grupos: ['gX', 'gY'], manual: [], agr: 'grupo', per: per('2026-12-01', '') }).agrupacion.cubos.find(b => b.id == 'gX').R.general.lesiones == 2);

  // ============ 11. Datos originales intactos ============
  T('el motor no modifica los datos', J(S()) == antes);
  const despues = J(S());
  run({}); run({ modo: 'grupos', grupos: ['gX', 'gY'], manual: [], agr: 'paciente' });
  T('repetir cálculos no cambia nada y da lo mismo (sin caché)', J(S()) == despues && J(run({}).global) == J(run({}).global));

  // ============ 12. Colectivos: resumen real, siempre vigente ============
  tab('grp'); if (q('[data-a=infvol]')) clk('[data-a=infvol]'); clk('[data-a=infgo][data-v=col]');
  ev("INF.col=Object.assign(infCfg(),{agr:'ninguna'});render()");
  clk('[data-a=infmodo][data-v=manual]');
  T('Colectivos: sin pacientes marcados el resumen de resultados muestra ceros', !!q('#infmot-col') && /Pacientes0/.test(txt('#infmot-col').replace(/\s+/g, '')) && /Lesionesincluidas0/.test(txt('#infmot-col').replace(/\s+/g, '')));
  for (const id of ['m1', 'm2']) { const c = q(`#infl-col input[data-id=${id}]`); c.checked = true; c.dispatchEvent(new w.Event('change', { bubbles: true })); }
  const t1 = txt('#infmot-col').replace(/\s+/g, '');
  T('Colectivos: al marcar dos pacientes los resultados se actualizan (2 pacientes, 5 lesiones, 1 recaída = 20 %)', /Pacientes2/.test(t1) && /Lesionesincluidas5/.test(t1) && /Recaídas1\(20%\)/.test(t1) && /1·1·3/.test(t1) && /Mínima1/.test(t1));
  T('Colectivos: muestra días acumulados y efectivos con el asterisco explicativo, sin cifras inventadas', /Díasacumulados\*/.test(t1) && /Díasefectivos\*/.test(t1) && /Losdíasacumuladossumanladuracióndecadalesión/.test(t1) && /Laslesionesseseleccionanporsufechadeinicio/.test(t1));
  const mot = ev('inmResultados(INF.col,today())').global.duracion;
  T('Colectivos: los números de la pantalla son los del motor con la configuración vigente', t1.includes('Díasacumulados*(baja·seguimiento·procesoabierto)' + [mot.acumulado.baja, mot.acumulado.seg, mot.acumulado.abierto].join('·')) && t1.includes('Díasefectivos*(baja·seguimiento·procesoabierto)' + [mot.efectivo.baja, mot.efectivo.seg, mot.efectivo.abierto].join('·')));
  set('input[data-inf=q][data-w=col]', 'ana');
  T('Colectivos: buscar en la lista no altera la selección ni los resultados', /Pacientes2/.test(txt('#infmot-col').replace(/\s+/g, '')));
  clk('[data-a=infmodo][data-v=todos]'); clk('input[data-inf=persin][data-w=col]');
  const ps = q('input[data-inf=persin][data-w=col]'); ps.checked = false; ps.dispatchEvent(new w.Event('change', { bubbles: true }));
  set('input[data-inf=desde][data-w=col]', '2026-05-01'); set('input[data-inf=hasta][data-w=col]', '2026-03-01');
  T('Colectivos: periodo inválido → no se muestran resultados, solo el aviso', /No se calculan resultados/.test(txt('#infmot-col')) && !/Lesionesincluidas/.test(txt('#infmot-col').replace(/\s+/g, '')));
  set('input[data-inf=hasta][data-w=col]', '2026-12-31');
  T('Colectivos: al corregir el periodo vuelven los resultados (no quedan desactualizados)', !/No se calculan resultados/.test(txt('#infmot-col')) && /Pacientes\d+/.test(txt('#infmot-col').replace(/\s+/g, '')));
  ev("INF.col=Object.assign(infCfg(),{agr:'ninguna'});render()");
  clk('[data-a=infmodo][data-v=grupos]'); clk('[data-a=infgrp][data-id=gX]'); clk('[data-a=infgrp][data-id=gY]'); clk('[data-a=infagr][data-v=grupo]');
  const tg = txt('#infmot-col');
  T('Colectivos: agrupar por grupo muestra los bloques con pacientes · lesiones y la advertencia de pacientes compartidos', /Grupo X/.test(tg) && /Grupo Y/.test(tg) && /pacientes compartidos/.test(tg) && /no es la suma de los subtotales/.test(tg));
  ev("INF.col=Object.assign(infCfg(),{agr:'ninguna',modo:'manual'});render()");
  T('Colectivos: sin datos simulados (sin pacientes elegidos no aparece ninguna cifra inventada)', /Pacientes0/.test(txt('#infmot-col').replace(/\s+/g, '')) && /Lesionesincluidas0/.test(txt('#infmot-col').replace(/\s+/g, '')) && /Recaídas0/.test(txt('#infmot-col').replace(/\s+/g, '')));
  clk('[data-a=infvol]'); clk('[data-a=infgo][data-v=cmp]');
  T('Comparativas no muestra el resumen de resultados (solo Colectivos, en este bloque)', !q('#infmot-col') && !q('.infmot'));
  ev("INF.col=Object.assign(infCfg(),{agr:'ninguna'});INF.v='';render()");

  // ============ 13. Gestionar grupos: mismo criterio de gravedad, sin cambios en lo demás ============
  clk('[data-a=tab][data-k=grp]'); if (q('[data-a=infvol]')) clk('[data-a=infvol]'); clk('[data-a=infgo][data-v=gest]');
  ev("gper='all';st.gsel='gS';render()");
  const GR = ev("grpReport(st.groups.find(g=>g.id=='gS'))");
  T('informe de grupo antiguo usa el nuevo criterio: S90 (7 días de baja, 90 de proceso) → Ligera, ninguna Severa', J(GR.sev) == J([['Leve', 0], ['Mínima', 0], ['Ligera', 1], ['Moderada', 0], ['Severa', 0]]));
  T('informe de grupo antiguo: el tiempo hasta el alta sigue siendo el proceso (90 días) y el texto explica el criterio nuevo', GR.days.avg == 90 && /según los días en baja/.test(txt('#app')) && !/por los días en tratamiento/.test(txt('#app')));
  T('la ficha de la lesión explica la severidad por días de baja', /según los días en baja/.test(ev(`sevLine(st.clients.find(c=>c.id=='m6').cases[0])`)));
  ev("gper='1y';INF.v='';render()");

  await flush();
  ev("(()=>{st.clients=st.clients.filter(c=>!/^m\\d$/.test(c.id));st.groups=st.groups.filter(g=>!['gX','gY','gS'].includes(g.id));save()})()");
  T('sin errores de JavaScript en toda la prueba', errs.length == 0);
});
