// Estados de las lesiones (v-50, bloque 1): Baja ('Activa') · En seguimiento ('Seguimiento') · Alta. Lógica común (js/01b-estados.js), historial automático de cambios
// de estado (clave opcional `estados` dentro de la lesión) y duraciones calculadas a partir de él. Datos ficticios.
const LOC = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const { open } = require('./lib.js');
const { IDBFactory } = require('fake-indexeddb');
const idb = new IDBFactory();
const H = open({ idb, wait: 900 });
H.run(async ({ w, d, clk, set, tab, S, T, errs, flush }) => {
  const ev = c => w.eval(c), J = JSON.stringify, dia = n => LOC(new Date(Date.now() - n * 864e5)), HOY = LOC(new Date());
  const enF = (id, date, type, text, pain) => ({ id, n: Date.parse(date), date, type, text, pain, meas: [] });
  ev(`(()=>{st.clients.push({id:'k9',name:'Paciente Estados',notes:'',plans:[],weeks:[],cases:[
    {id:'L1',name:'Esguince',status:'Activa',opened:'${dia(20)}',dx:'x',type:'Ligamentosa',act:'',contact:'',moment:'',zones:['tobillo-D'],zlv:{'tobillo-D':2},entries:${J([enF('e1', dia(20), 'Evaluación', 'Inicio', '6')])}},
    {id:'L2',name:'Lesión antigua de alta',status:'Alta',opened:'${dia(40)}',closed:'${dia(30)}',dx:'',type:'',act:'',contact:'',moment:'',zones:[],entries:[]},
    {id:'L3',name:'Hombro',status:'Activa',opened:'${dia(10)}',dx:'',type:'',act:'',contact:'',moment:'',zones:[],entries:[]}]});st.cc='k9';save();render()})()`);
  const L = id => S().clients.find(c => c.id == 'k9').cases.find(f => f.id == id);
  const E = id => (L(id).estados || []).map(x => x.de + '>' + x.a);
  const lin = id => ev(`lesLinea(cc().cases.find(f=>f.id=='${id}')).map(x=>x.de+'>'+x.a)`).join(' ');
  const dur = (f, hoy) => ev(`(()=>{const r=lesDur(${J(f)},${J(hoy || null)});return r&&{baja:r.baja,seg:r.seg,abierto:r.abierto,crono:r.crono,alta:r.alta,reabierta:r.reabierta,inicio:r.inicio,fin:r.fin}})()`);
  const mk = (status, opened, filas, closed) => Object.assign({ id: 'x', status, opened, estados: filas.map((x, i) => ({ id: 'h' + i, de: i ? filas[i - 1][0] : '', a: x[0], t: x[1] + 'T10:00' })) }, closed ? { closed } : {});

  // ================= 1. Lógica común: estado, abierta/cerrada, nombre y color =================
  T('hay tres estados: Baja (id Activa, rojo), En seguimiento (id Seguimiento, ámbar) y Alta (verde)', ev(`LES_E.map(e=>e.id+':'+e.n).join()`) == 'Activa:Baja,Seguimiento:En seguimiento,Alta:Alta' && ev(`LES_E.map(e=>e.c).join()`) == '#D64545,#E8943A,#2E9E5B');
  T('el id interno de «En seguimiento» NO es el texto «En seguimiento» (los dispositivos anteriores lo convertían en «Activa»)', ev(`lesDef('Seguimiento').n`) == 'En seguimiento' && ev(`LES_E.every(e=>e.id!='En seguimiento')`));
  T('lesId: Activa, Seguimiento y Alta se reconocen; lo desconocido o ausente cuenta como abierto (Baja), como antes', ev(`[ 'Activa','Seguimiento','Alta',undefined,'',null,'loquesea','En seguimiento'].map(s=>lesId({status:s})).join()`) == 'Activa,Seguimiento,Alta,Activa,Activa,Activa,Activa,Seguimiento');
  T('abierta: Baja y En seguimiento sí, Alta no', ev(`['Activa','Seguimiento','Alta'].map(s=>lesAbierta({status:s})).join()`) == 'true,true,false');
  T('nombre y color visibles salen de la misma tabla', ev(`lesNombre({status:'Activa'})`) == 'Baja' && ev(`lesNombre({status:'Seguimiento'})`) == 'En seguimiento' && ev(`lesNombre({status:'Alta'})`) == 'Alta' && ev(`lesColor({status:'Seguimiento'})`) == '#E8943A');
  T('lesAbiertas(paciente) devuelve Baja + En seguimiento y deja fuera las altas', ev(`lesAbiertas({cases:[{status:'Activa'},{status:'Seguimiento'},{status:'Alta'}]}).length`) == 2);

  // ================= 2. Duraciones (ejemplo del usuario y casos límite) =================
  const ejemplo = mk('Alta', '2026-12-01', [['Activa', '2026-12-01'], ['Seguimiento', '2026-12-15'], ['Activa', '2026-12-20'], ['Seguimiento', '2026-12-23'], ['Alta', '2026-12-30']]);
  const r1 = dur(ejemplo, '2027-03-01');
  T('ejemplo: 17 días acumulados de baja, 12 en seguimiento y 29 de proceso clínico abierto', r1.baja == 17 && r1.seg == 12 && r1.abierto == 29 && r1.crono == 29 && r1.alta == 0 && r1.reabierta === false);
  T('en una lesión de alta el cómputo se detiene en la fecha de alta (da igual cuándo se mire)', J(dur(ejemplo, '2026-12-31')) == J(dur(ejemplo, '2030-01-01')) && r1.fin == '2026-12-30');
  const reab = mk('Seguimiento', '2026-12-01', [['Activa', '2026-12-01'], ['Alta', '2026-12-10'], ['Activa', '2026-12-20'], ['Seguimiento', '2026-12-25']]);
  const r2 = dur(reab, '2026-12-31');
  T('reapertura: los días en alta NO cuentan como baja ni seguimiento (9 + 5 de baja, 6 de seguimiento), la duración cronológica sigue siendo la de principio a fin', r2.baja == 14 && r2.seg == 6 && r2.abierto == 20 && r2.alta == 10 && r2.crono == 30 && r2.reabierta === true);
  const abierta = mk('Activa', '2026-12-01', [['Activa', '2026-12-01']]);
  T('una lesión abierta crece sola con el tiempo (sin guardar nada)', dur(abierta, '2026-12-11').baja == 10 && dur(abierta, '2026-12-31').baja == 30 && dur(abierta, '2026-12-31').crono == 30);
  const mismo = mk('Activa', '2026-12-01', [['Activa', '2026-12-01'], ['Seguimiento', '2026-12-10'], ['Activa', '2026-12-10'], ['Seguimiento', '2026-12-10'], ['Activa', '2026-12-10']]);
  const r3 = dur(mismo, '2026-12-20');
  T('varios cambios el mismo día no cuentan días de más: 9 + 10 = 19 de baja, 0 de seguimiento, 19 en total', r3.baja == 19 && r3.seg == 0 && r3.abierto == r3.crono && r3.crono == 19);
  const alMismo = mk('Alta', '2026-12-01', [['Activa', '2026-12-01'], ['Alta', '2026-12-01']]);
  T('alta el mismo día de inicio: 0 días', dur(alMismo).abierto == 0 && dur(alMismo).crono == 0);
  T('si el reloj va por detrás del último cambio nunca salen días negativos', dur(abierta, '2026-11-01').baja == 0 && dur(abierta, '2026-11-01').crono == 0);
  T('baja + seguimiento + alta suman siempre la duración cronológica', [ejemplo, reab, mismo].every(f => { const r = dur(f, '2026-12-31'); return r.baja + r.seg + r.alta == r.crono }));
  T('cada lesión dura por separado (calcular una no toca otra)', dur(ejemplo).baja == 17 && dur(reab, '2026-12-31').baja == 14 && dur(ejemplo).baja == 17);
  T('sin fecha de inicio no hay duración (null) y nada revienta', ev(`lesDur({status:'Activa'})`) === null && ev(`lesLinea({status:'Activa'}).length`) == 0);
  T('conceptos distintos: sev() (días en tratamiento, gravedad) no cambia con el historial', ev(`sev({status:'Alta',opened:'2026-11-01',closed:'2026-11-30'}).days`) == 29 && ev(`sev({status:'Alta',opened:'2026-11-01',closed:'2026-11-30'}).level`) == 'Severa');

  // ================= 3. Lesión nueva y cambios de estado =================
  const nueva = ev(`(()=>{const f={id:'N1',name:'n',opened:'${dia(3)}',entries:[]};lesIni(f,'Seguimiento');return f})()`);
  T('lesión nueva: estado elegido, una fila de inicio con id estable, fecha de inicio de la lesión, sin fecha de alta', nueva.status == 'Seguimiento' && nueva.estados.length == 1 && nueva.estados[0].de === '' && nueva.estados[0].a == 'Seguimiento' && nueva.estados[0].t == dia(3) + 'T00:00' && /^h/.test(nueva.estados[0].id) && !('closed' in nueva));
  T('lesión nueva sin estado elegido: Baja por defecto', ev(`lesIni({opened:'${dia(1)}'}).status`) == 'Activa' && ev(`lesIni({opened:'${dia(1)}'},'cosas').status`) == 'Activa');
  const nuevaA = ev(`lesIni({opened:'${dia(2)}'},'Alta')`);
  T('lesión nueva ya de alta: alta el mismo día del inicio (0 días)', nuevaA.status == 'Alta' && nuevaA.closed == dia(2) && dur(nuevaA).crono == 0);

  const antesL1 = J(L('L1'));
  T('abrir y pintar la pantalla no escribe ningún historial (lesión antigua sin `estados`)', (() => { tab('cli'); clk('#plist [data-a=selc][data-id=k9]'); clk('[data-a=ptab][data-v=cli]'); clk('#ptabc [data-a=fgo][data-id=L1]'); ev('render();render()'); return J(L('L1')) == antesL1 && !('estados' in L('L1')) })());
  T('lesión antigua: se LEE como inicio en Baja en su fecha de inicio (no se escribe)', lin('L1') == '>Activa' && dur(L('L1')).baja == 20);
  T('lesión antigua de alta: se lee como inicio en Baja y alta en su fecha de alta, sin inventar nada más', lin('L2') == '>Activa Activa>Alta' && dur(L('L2')).baja == 10 && dur(L('L2')).crono == 10);

  // Cambio rápido Baja -> En seguimiento (misma lesión, mismos datos)
  const id0 = L('L1').id;
  T('Baja → En seguimiento: pasa por la lógica común', ev(`lesCambia(cc().cases.find(f=>f.id=='L1'),'Seguimiento')`) === '');
  ev('save();render()');
  const l1 = L('L1');
  T('cambia solo el estado: misma lesión, mismo id, misma fecha de inicio, y anotaciones, zonas, tipo y color por zona intactos', l1.id == id0 && l1.status == 'Seguimiento' && l1.opened == dia(20) && l1.entries.length == 1 && l1.entries[0].text == 'Inicio' && J(l1.zlv) == '{"tobillo-D":2}' && l1.type == 'Ligamentosa' && l1.dx == 'x' && !('closed' in l1));
  T('la lesión antigua recibe su historial al primer cambio real: inicio en Baja (con su fecha) + el cambio', J(E('L1')) == '[">Activa","Activa>Seguimiento"]' && l1.estados[0].t == dia(20) + 'T00:00' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(l1.estados[1].t) && l1.estados[1].t.slice(0, 10) == HOY);
  T('cada fila tiene un id propio y distinto', new Set(l1.estados.map(x => x.id)).size == 2 && l1.estados.every(x => /^h/.test(x.id)));
  T('pedir el mismo estado otra vez NO registra nada (sin transición duplicada)', ev(`lesCambia(cc().cases.find(f=>f.id=='L1'),'Seguimiento')`) === '' && L('L1').estados.length == 2);
  ev(`lesCambia(cc().cases.find(f=>f.id=='L1'),'Activa')`); ev(`lesCambia(cc().cases.find(f=>f.id=='L1'),'Seguimiento')`); ev(`lesCambia(cc().cases.find(f=>f.id=='L1'),'Activa')`);
  T('puede ir y volver varias veces entre Baja y En seguimiento (también varias veces el mismo día) y todas quedan registradas en orden', J(E('L1')) == '[">Activa","Activa>Seguimiento","Seguimiento>Activa","Activa>Seguimiento","Seguimiento>Activa"]');
  T('el historial en memoria y lo calculado coinciden con lo guardado', ev(`lesLinea(cc().cases.find(f=>f.id=='L1')).length`) == 5 && L('L1').status == 'Activa');
  T('hoy: todo ocurre el mismo día, así que los días se quedan donde estaban (20 de baja, 0 de seguimiento)', (() => { const r = dur(L('L1')); return r.baja == 20 && r.seg == 0 && r.crono == 20 })());

  // Alta y reapertura
  ev(`lesCambia(cc().cases.find(f=>f.id=='L1'),'Seguimiento')`);
  T('un alta anterior al último cambio de estado (hecho hoy) se rechaza con aviso y no cambia nada', (() => { const a = J(L('L1')); const e = ev(`lesCambia(cc().cases.find(f=>f.id=='L1'),'Alta','${dia(1)}')`); return /anterior al último cambio/.test(e) && J(L('L1')) == a && L('L1').status == 'Seguimiento' })());
  T('Alta desde En seguimiento con la fecha elegida: queda de alta con su fecha y se registra', ev(`lesCambia(cc().cases.find(f=>f.id=='L1'),'Alta','${HOY}')`) === '' && L('L1').status == 'Alta' && L('L1').closed == HOY && L('L1').estados.slice(-1)[0].a == 'Alta' && L('L1').estados.slice(-1)[0].de == 'Seguimiento' && L('L1').estados.slice(-1)[0].t.slice(0, 10) == HOY);
  ev(`lesCambia(cc().cases.find(f=>f.id=='L1'),'Activa')`);
  T('un alta anterior al inicio de la lesión se rechaza con el aviso de siempre', /anterior a la fecha de la lesión/.test(ev(`lesCambia(cc().cases.find(f=>f.id=='L3'),'Alta','${dia(40)}')`)) && !('estados' in L('L3')) && L('L3').status == 'Activa');
  T('Alta desde Baja también vale (el mismo día del último cambio)', ev(`lesCambia(cc().cases.find(f=>f.id=='L1'),'Alta','${HOY}')`) === '' && L('L1').status == 'Alta' && L('L1').closed == HOY);
  ev(`lesCambia(cc().cases.find(f=>f.id=='L1'),'Activa')`);
  T('reabrir: vuelve a Baja, quita la fecha de alta y conserva TODO el historial anterior (el alta incluida)', L('L1').status == 'Activa' && !('closed' in L('L1')) && L('L1').estados.some(x => x.a == 'Alta') && L('L1').estados.slice(-1)[0].de == 'Alta');
  ev(`lesCambia(cc().cases.find(f=>f.id=='L1'),'Seguimiento')`);
  T('reabrir en En seguimiento (por la lógica común) también vale', L('L1').status == 'Seguimiento');
  T('lesión antigua de alta: al reabrirla recibe su historial completo (inicio, alta en su fecha y reapertura) sin inventar nada', (() => { ev(`lesCambia(cc().cases.find(f=>f.id=='L2'),'Activa')`); return J(E('L2')) == '[">Activa","Activa>Alta","Alta>Activa"]' && L('L2').estados[1].t == dia(30) + 'T00:00' && !('closed' in L('L2')) })());
  T('tras reabrir, el periodo en alta no cuenta como baja y la duración cronológica llega hasta hoy', (() => { const r = dur(L('L2')); return r.baja == 10 && r.alta == 30 && r.reabierta === true && r.crono == 40 })());
  T('estado desconocido o vacío: no cambia nada', ev(`lesCambia(cc().cases.find(f=>f.id=='L3'),'Otro')`) != '' && ev(`lesCambia(cc().cases.find(f=>f.id=='L3'),'')`) != '' && L('L3').status == 'Activa' && !('estados' in L('L3')));

  // ================= 4. Incoherencias (un dispositivo anterior cambió el estado sin historial) =================
  const inco = { id: 'i', status: 'Alta', opened: '2026-12-01', closed: '2026-12-12', estados: [{ id: 'h0', de: '', a: 'Activa', t: '2026-12-01T00:00' }] };
  T('si el estado no coincide con el último cambio, se lee como un cambio en esa fecha (sin escribir nada)', (() => { const a = J(inco); const r = ev(`lesDur(${J(inco)},'2027-01-01')`); return r.baja == 11 && r.incoherente === true && r.fin == '2026-12-12' && J(inco) == a })());
  T('filas de historial dañadas se ignoran', ev(`lesLinea({status:'Activa',opened:'2026-12-01',estados:[null,{a:'Raro',t:'2026-12-02T00:00'},{a:'Activa',t:'mal'},{id:'h',de:'',a:'Activa',t:'2026-12-01T00:00'}]}).length`) == 1);

  // ================= 5. Correcciones de fechas de inicio y de alta =================
  ev(`window.__f={id:'F5',status:'Alta',opened:'${dia(40)}',closed:'${dia(5)}',estados:[{id:'a',de:'',a:'Activa',t:'${dia(40)}T00:00'},{id:'b',de:'Activa',a:'Seguimiento',t:'${dia(20)}T09:30'},{id:'c',de:'Seguimiento',a:'Alta',t:'${dia(5)}T00:00'}]}`);
  const F = () => ev('JSON.parse(JSON.stringify(window.__f))'), fl = o => ev(`lesFecha(window.__f,${J(o)})`);
  T('cambiar la fecha de inicio mueve la primera fila del historial', fl({ opened: dia(45) }) === '' && F().opened == dia(45) && F().estados[0].t == dia(45) + 'T00:00');
  T('el inicio no puede quedar después del primer cambio de estado (aviso, nada cambia)', (() => { const a = J(F()); return /primer cambio/.test(fl({ opened: dia(2) })) && J(F()) == a })());
  T('un inicio justo el día del primer cambio sí vale', fl({ opened: dia(20) }) === '' && F().estados[0].t == dia(20) + 'T00:00');
  T('cambiar la fecha de alta mueve la fila del alta', fl({ closed: dia(8) }) === '' && F().closed == dia(8) && F().estados[2].t == dia(8) + 'T00:00');
  T('el alta no puede quedar antes del cambio anterior (aviso, nada cambia)', (() => { const a = J(F()); return /último cambio/.test(fl({ closed: dia(32) })) && J(F()) == a })());
  T('fecha no válida: aviso y nada cambia', (() => { const a = J(F()); return fl({ opened: '2026-13' }) != '' && fl({ closed: 'mañana' }) != '' && J(F()) == a })());
  T('las duraciones siguen a las fechas corregidas (seguimiento hasta el alta)', (() => { const r = ev('lesDur(window.__f)'); return r.baja == 0 && r.seg == 12 && r.crono == 12 })());
  T('una lesión sin historial solo cambia sus fechas (no se le escribe historial)', (() => { const r = ev(`lesFecha(cc().cases.find(f=>f.id=='L3'),{opened:'${dia(12)}'})`); return r === '' && L('L3').opened == dia(12) && !('estados' in L('L3')) })());

  // ================= 6. Por la pantalla: Editar datos, alta y reabrir, crear =================
  tab('cli'); clk('#plist [data-a=selc][data-id=k9]'); clk('[data-a=ptab][data-v=cli]'); clk('#ptabc [data-a=fgo][data-id=L3]');
  clk('.fhero [data-a=fsec][data-k=datos]');
  const opc = [...d.querySelectorAll('#fcs option')].map(o => o.value + ':' + o.textContent).join();
  T('«Editar datos»: el selector ofrece Baja, En seguimiento y Alta, con el estado actual marcado', opc == 'Activa:Baja,Seguimiento:En seguimiento,Alta:Alta' && d.querySelector('#fcs').value == 'Activa');
  set('#fcs', 'Seguimiento');
  T('desde «Editar datos»: pasa a En seguimiento y se registra (la lesión antigua recibe su inicio y el cambio)', L('L3').status == 'Seguimiento' && J(E('L3')) == '[">Activa","Activa>Seguimiento"]' && L('L3').opened == dia(12) && d.querySelector('#fcs').value == 'Seguimiento');
  set('#fcs', 'Seguimiento');
  T('elegir el mismo estado otra vez no registra nada', L('L3').estados.length == 2);
  set('#fcs', 'Alta');
  T('desde «Editar datos» a Alta: pone la fecha de alta de siempre (hoy) y lo registra', L('L3').status == 'Alta' && L('L3').closed == HOY && L('L3').estados.length == 3 && L('L3').estados[2].de == 'Seguimiento');
  set('#fcs', 'Activa');
  T('desde «Editar datos» de Alta a Baja: reabre (sin fecha de alta) y conserva el historial', L('L3').status == 'Activa' && !('closed' in L('L3')) && L('L3').estados.length == 4);
  set('#fop', dia(14));
  T('cambiar la fecha de inicio desde la pantalla también mueve la primera fila', L('L3').opened == dia(14) && L('L3').estados[0].t == dia(14) + 'T00:00');
  set('#fop', LOC(new Date(Date.now() + 864e5)));
  T('un inicio posterior al primer cambio de estado se rechaza desde la pantalla (queda la fecha anterior)', L('L3').opened == dia(14));
  clk('.fhero [data-a=fsec][data-k=datos]');
  clk('[data-a=faltaq]'); set('#fcl', dia(2)); clk('[data-a=falta]');
  T('«Confirmar alta» con una fecha anterior al último cambio (hoy) avisa y no da el alta', L('L3').status == 'Activa' && !('closed' in L('L3')));
  set('#fcl', HOY); clk('[data-a=falta]');
  T('«Confirmar alta» respeta la fecha elegida y la registra', L('L3').status == 'Alta' && L('L3').closed == HOY && L('L3').estados.slice(-1)[0].t.slice(0, 10) == HOY);
  clk('.fhero [data-a=fsec][data-k=datos]'); set('#fcl', dia(1));
  T('corregir la fecha de alta a antes del cambio anterior se rechaza desde la pantalla', L('L3').closed == HOY);
  clk('[data-a=freopen]');
  T('«Reabrir lesión» vuelve a Baja y conserva el historial', L('L3').status == 'Activa' && !('closed' in L('L3')) && L('L3').estados.slice(-1)[0].de == 'Alta' && L('L3').estados.some(x => x.a == 'Alta'));
  // crear
  clk('[data-a=fback]'); clk('[data-a=pnl]'); set('#fn', 'Lesión creada'); clk('[data-a=fnew]');
  const creada = S().clients.find(c => c.id == 'k9').cases.find(f => f.name == 'Lesión creada');
  T('crear una lesión: nace en Baja con su fila de inicio en la fecha de la lesión (la de hoy por defecto)', creada.status == 'Activa' && creada.estados.length == 1 && creada.estados[0].a == 'Activa' && creada.estados[0].de === '' && creada.estados[0].t == creada.opened + 'T00:00');

  // ================= 7. Datos antiguos, copias y reinicio =================
  ev(`(()=>{const c=cc();c.cases.push({id:'LV',name:'vieja',status:'En seguimiento',opened:'${dia(5)}',entries:[]},{id:'LS',name:'seg',status:'Seguimiento',opened:'${dia(5)}',entries:[]},{id:'LA',name:'act',status:'Activa',opened:'${dia(5)}',entries:[]});fixCases()})()`);
  T('fixCases: «En seguimiento» (texto antiguo) pasa al estado «Seguimiento» y NO desaparece; Seguimiento y Activa se quedan; no se escribe historial', L('LV').status == 'Seguimiento' && L('LS').status == 'Seguimiento' && L('LA').status == 'Activa' && !('estados' in L('LV')) && !('estados' in L('LS')));
  T('fixCases es idempotente (repetirlo no cambia ni crea nada)', (() => { const a = J(S().clients); ev('fixCases();fixCases()'); return J(S().clients) == a })());
  T('las lesiones En seguimiento son procesos abiertos para el resto de la app (no están de alta)', ev(`lesAbiertas(cc()).some(f=>f.id=='LS')`) && ev(`cc().cases.filter(f=>f.status!='Alta').some(f=>f.id=='LS')`));
  ev('save()'); await flush();
  const canon = o => J(o, (k, v) => v && typeof v == 'object' && !Array.isArray(v) ? Object.keys(v).sort().reduce((r, x) => (r[x] = v[x], r), {}) : v);
  const antes = J(S().clients.find(c => c.id == 'k9')), est = J(S().clients.find(c => c.id == 'k9').cases.map(f => [f.id, f.status, f.estados || null]));
  w.close();
  const H2 = open({ idb, seed: false, wait: 900 }); await H2.ready();
  const k9b = H2.S().clients.find(c => c.id == 'k9');
  T('al cerrar y abrir la app, el estado En seguimiento y todo su historial siguen igual (no se pierden, no se duplican, no se inventan)', J(k9b.cases.map(f => [f.id, f.status, f.estados || null])) == est && canon(k9b) == canon(JSON.parse(antes)));
  H2.T('la app reabierta no ha escrito historiales en lesiones que no lo tenían', !('estados' in k9b.cases.find(f => f.id == 'LS')) && !('estados' in k9b.cases.find(f => f.id == 'LA')));
  T('sin errores de JavaScript', errs.length == 0 && H2.errs.length == 0, errs.concat(H2.errs).join(' | '));
});
