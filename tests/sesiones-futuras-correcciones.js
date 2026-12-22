// PR #77 (v-85): correcciones finales de «Aplicar a sesiones futuras» (js/04t-sesiones-futuras.js) y del guardado de la edición (js/04b-edicion.js). Datos FICTICIOS, fechas relativas a hoy.
// Cada bloque reproduce un error que se encontró en la revisión del PR y comprueba que ya no ocurre:
//   1 · CAMPOS VACÍOS: un hueco de la sesión de referencia (una serie sin carga, sin repeticiones, sin descanso, sin RPE o sin RIR) NO borra el valor que ya tiene la sesión futura en esa serie; RIR 0 sí es un valor;
//       un destino que solo se diferencia en lo que la referencia deja vacío «ya tiene esos valores»; la previsualización y la escritura usan el mismo criterio; la herencia del bloque se mantiene.
//   2 · PLANES SEMANALES ANTIGUOS: guardar la sesión de referencia NO deshace lo aplicado a otros días del mismo plan (el borrador viejo ya no reescribe los 7 días: solo los que se han cambiado en el editor).
//   3 · SELECCIÓN PROTEGIDA: solo se aplica a lo que se vio marcado y tal como se vio; lo nuevo o cambiado queda sin marcar; si algo marcado cambia (borrada, otra fecha, otra posición, otra carga, otra modalidad…) no se escribe nada,
//       se actualiza la lista y se vuelve a confirmar.
//   4 · GUARDADO CONJUNTO: «Guardar y aplicar» valida la sesión de referencia y TODAS las elegidas y las guarda juntas con UNA sola escritura; Cancelar no guarda nada; después el editor sigue abierto sin cambios pendientes ficticios.
process.env.TZ = 'Europe/Madrid';
const { open } = require('./lib.js');
const H = open({ jspdf: true });
H.run(async ({ w, d, clk, set, tab, T, S, flush, errs }) => {
  const ev = c => w.eval(c), J = JSON.stringify, cp = o => JSON.parse(JSON.stringify(o));
  const q = s => d.querySelector(s), qa = s => [...d.querySelectorAll(s)], txt = s => (q(s) ? q(s).textContent.replace(/\s+/g, ' ').trim() : '');
  const ids = ev('all().filter(e=>!isoOf(e)).slice(0,8).map(e=>e.id)'), E0 = ids[0], E1 = ids[1];
  const suma = (f, n) => new Date(Date.UTC(+f.slice(0, 4), +f.slice(5, 7) - 1, +f.slice(8)) + n * 864e5).toISOString().slice(0, 10);
  const HOY = ev('today()'), F = n => suma(HOY, n);
  const it = (e, o) => Object.assign({ e, sets: 3, reps: '8', hold: '', rest: '90', load: '', note: '' }, o || {});
  const pl = (id, f, nombre, items, o, ex) => Object.assign({ id, date: f, name: nombre, note: '', cre: F(-30), o, items }, ex || {});
  const Z = () => ev("st.clients.find(x=>x.id=='kf')"), plan = id => cp(Z().plans.find(p => p.id == id) || null), dia = k => cp(Z().weeks[0].days[k]);
  const eid = sid => 'ent-' + sid.replace(/[^\w-]/g, '-');
  const card = i => `.aed .bli[data-bi="${i}"]`, abre = i => { if (!q(card(i) + ' .bli-b') || q(card(i) + ' .bli-b').hidden) clk(card(i) + ' [data-a=bltog]'); };
  const hoja = () => q('#sfuov .sfuov'), pie = () => txt('#sfu-pie'), dest = () => qa('#sfu-cu .sxr[data-a=sfuses]'), no = () => qa('#sfu-cu .sfu-no'), fila = k => q(`#sfu-cu .sxr[data-k="${k}"]`);
  const msg = () => txt('#msg'), aviso = () => txt('#sfu-pie .sfu-av'), on = k => !!fila(k) && fila(k).classList.contains('on');
  const todo = () => J([ev('st.clients'), ev('st.routines'), ev('st.plsem')]);

  // ---- Datos de partida (se restauran en cada escenario) ----
  const serie = (r, l, o) => Object.assign({ reps: r, load: l, rest: '90' }, o || {});
  const WK = { id: 'wk', date: F(0), start: F(10), name: 'Plan antiguo', note: '', days: ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'].map((n, i) => (i == 1 || i == 3 ? { day: n, name: 'Sentadilla', items: [it(E0, { load: '40 kg' }), it(E1, { load: '18 kg' })] } : i == 5 ? { day: n, name: 'Sábado', items: [it(E0, { load: '40 kg' })] } : { day: n, name: '', items: [] })) };
  const BASE = () => [
    pl('r0', F(-3), 'Fuerza A', [it(E0, { load: '60 kg', rest: '90', rpe: '7' }), it(E1, { load: '20 kg' })], 0),
    pl('p1', F(-10), 'Pasada', [it(E0, { load: '40 kg' })], 0), pl('t0', HOY, 'De hoy', [it(E0, { load: '45 kg' })], 0),
    pl('f1', F(2), 'Fuerza F1', [it(E0, { load: '50 kg' })], 0), pl('f2', F(4), 'Fuerza F2', [it(E0, { load: '50 kg' }), it(E1, { load: '22 kg' })], 0),
    pl('f4', F(8), 'Fuerza F4', [it(E0, { load: '40 kg' }), it(E1, { load: '18 kg' }), it(E0, { load: '42 kg' })], 0),
    pl('f6', F(12), 'Fuerza F6', [it(E0, { load: '35 kg' })], 0), pl('f9', F(14), 'Fuerza F9', [it(E0, { load: '36 kg' })], 0)
  ];
  const OTRO = () => [pl('o1', F(3), 'Otro paciente', [it(E0, { load: '10 kg' })], 0)];
  ev(`st.clients.push(${J({ id: 'kf', name: 'Paciente Demo F', notes: '', plans: BASE(), weeks: [], cases: [] })},${J({ id: 'ko', name: 'Paciente Demo O', notes: '', plans: OTRO(), weeks: [], cases: [] })});st.semMig=1;st.cc=null;
    var Z=()=>st.clients.find(x=>x.id=='kf');window.__pg=0;(function(){const p=Datos.programar;Datos.programar=function(){window.__pg++;return p.apply(this,arguments)}})();save();render()`);
  // Vuelve a los datos de partida (sin editor ni hoja). `semanal` añade el plan semanal antiguo; `extra` = sesiones sueltas de más
  const reset = (semanal, extra) => ev(`aed=null;SFU=null;sfuPinta();var k=st.clients.find(x=>x.id=='kf');k.plans=${J(BASE().concat(extra || []))};k.weeks=${J(semanal ? [WK] : [])};st.clients.find(x=>x.id=='ko').plans=${J(OTRO())};save();render()`);
  const edita = (sid, f) => { ev(`calIr('ent','${f}')`); if (!q('#' + eid(sid)).classList.contains('open')) clk(`#${eid(sid)} [data-a=entop]`); clk(`#${eid(sid)} [data-a=entedit]`); };
  const hojaDe = i => { abre(i); clk(card(i) + ' [data-a=sfuab]'); };
  const graba = () => ev('window.__pg'), cuenta0 = () => ev('window.__pg=0');
  const confirma = () => { cuenta0(); clk('#sfu-pie [data-a=sfuok]'); };   // pulsa «Guardar y aplicar» contando las escrituras que provoca
  tab('cli'); clk('#plist [data-a=selc][data-id=kf]'); clk('[data-a=ptab][data-v=ej]');
  const snap0 = todo();

  // =====================================================================================================================
  // 1 · CAMPOS VACÍOS (datos)
  // =====================================================================================================================
  // referencia: la 1.ª serie tiene de todo y la 2.ª no tiene nada (hueco) · destino: dos series con valores propios
  const RS = it(E0, { sets: 2, reps: '10', load: '55 kg', rest: '120', rpe: '8', rir: '0', ser: [{ reps: '10', load: '55 kg', rest: '120', rpe: '8', rir: '0' }, {}] });
  const DS = (o) => it(E0, Object.assign({ sets: 2, reps: '8', load: '30 kg', rest: '90', rpe: '6', rir: '3', ser: [{ reps: '8', load: '30 kg', rest: '90', rpe: '6', rir: '3' }, { reps: '6', load: '45 kg', rest: '75', rpe: '7', rir: '2' }] }, o || {}));
  const meteDestino = (id, f, item, ex) => ev(`Z().plans.push(${J(pl(id, f, 'Destino ' + id, [item], 0, ex))});save()`);
  meteDestino('d1', F(3), DS());
  const ap = (ref, campos, claves, f, sid) => cp(ev(`sfuAplica(Z(),${J(ref)},${J(campos)},${J(claves)},${J(f || F(-4))},${J(sid || 'p:rx')})`));
  const sers = (id, g) => plan(id).items[0].ser.map(s => (s[g] === undefined ? null : s[g]));
  T('1 · la referencia ofrece los campos que tienen algún valor (aunque sea en una sola serie)', J(cp(ev(`sfuOfrece(${J(RS)})`))) == J(['dosis', 'load', 'rest', 'rpe', 'rir']));
  const r1 = ap(RS, ['load'], [{ sid: 'p:d1', j: 0 }]);
  T('1 · CARGA: 55 kg / (vacío) sobre 30 kg / 45 kg deja 55 kg / 45 kg (el hueco NO borra)', r1.ok && J(sers('d1', 'load')) == J(['55 kg', '45 kg']));
  T('1 · y el resto de lo que había en el destino sigue igual (repeticiones, descanso, RPE, RIR de las dos series)', J(sers('d1', 'reps')) == J(['8', '6']) && J(sers('d1', 'rest')) == J(['90', '75']) && J(sers('d1', 'rpe')) == J(['6', '7']) && J(sers('d1', 'rir')) == J(['3', '2']));
  [['dosis', 'reps', ['10', '6']], ['rest', 'rest', ['120', '75']], ['rpe', 'rpe', ['8', '7']], ['rir', 'rir', ['0', '2']]].forEach(([f, g, esperado]) => {
    ev(`Z().plans.find(p=>p.id=='d1').items=[${J(DS())}];save()`);
    const r = ap(RS, [f], [{ sid: 'p:d1', j: 0 }]);
    T('1 · ' + { dosis: 'REPETICIONES', rest: 'DESCANSO', rpe: 'RPE', rir: 'RIR' }[f] + ': solo la serie con valor cambia y la vacía conserva el del destino → ' + esperado.join(' / '), r.ok && J(sers('d1', g)) == J(esperado));
  });
  T('1 · RIR 0 es un valor válido: se aplica como «0» (no se confunde con vacío) y la otra serie conserva su RIR', J(sers('d1', 'rir')) == J(['0', '2']) && plan('d1').items[0].ser[0].rir === '0');
  ev(`Z().plans.find(p=>p.id=='d1').items=[${J(DS())}];save()`);
  const rt = ap(RS, ['dosis', 'load', 'rest', 'rpe', 'rir'], [{ sid: 'p:d1', j: 0 }]);
  T('1 · todos los campos a la vez: la 1.ª serie toma los de la referencia y la 2.ª queda EXACTAMENTE como estaba', rt.ok && J(plan('d1').items[0].ser[0]) == J(RS.ser[0]) && J(plan('d1').items[0].ser[1]) == J(DS().ser[1]));
  T('1 · y los campos del ejercicio reflejan la 1.ª serie (como en el editor): 55 kg · 120 s · 10', plan('d1').items[0].load == '55 kg' && plan('d1').items[0].rest == '120' && plan('d1').items[0].reps == '10' && plan('d1').items[0].rir === '0');
  // tiempo y distancia
  const RT = it(E0, { mod: 't', sets: 2, hold: '30', reps: '', ser: [{ hold: '30', load: '', rest: '60' }, {}] });
  meteDestino('d2', F(5), it(E0, { mod: 't', sets: 2, hold: '20', reps: '', ser: [{ hold: '20', rest: '60' }, { hold: '25', rest: '60' }] }));
  const rtm = ap(RT, ['dosis'], [{ sid: 'p:d2', j: 0 }]);
  T('1 · TIEMPO: 30 s / (vacío) sobre 20 s / 25 s deja 30 s / 25 s', rtm.ok && J(plan('d2').items[0].ser.map(s => s.hold)) == J(['30', '25']));
  const RD = it(E0, { mod: 'd', sets: 2, dist: '400', reps: '', ser: [{ dist: '400', rest: '60' }, {}] });
  meteDestino('d3', F(6), it(E0, { mod: 'd', sets: 2, dist: '200', reps: '', ser: [{ dist: '200', rest: '60' }, { dist: '300', rest: '60' }] }));
  const rdm = ap(RD, ['dosis'], [{ sid: 'p:d3', j: 0 }]);
  T('1 · DISTANCIA: 400 / (vacío) sobre 200 / 300 deja 400 / 300', rdm.ok && J(plan('d3').items[0].ser.map(s => s.dist)) == J(['400', '300']));
  // «ya tiene esos valores» tras ignorar los huecos
  const IG = DS({ ser: [cp(RS.ser[0]), { reps: '6', load: '45 kg', rest: '75', rpe: '7', rir: '2' }] });
  const e1 = cp(ev(`sfuEstado(${J(RS)},${J(IG)},['dosis','load','rest','rpe','rir'])`));
  T('1 · un destino que solo se diferencia en lo que la referencia deja VACÍO «ya tiene esos valores» (sin cambio efectivo)', e1.ok === false && e1.igual === true && e1.motivo == 'Ya tiene esos valores');
  meteDestino('d4', F(7), IG); const antes4 = J(plan('d4'));
  const r4 = ap(RS, ['load', 'rir'], [{ sid: 'p:d4', j: 0 }]);
  T('1 · aplicarlo no escribe nada: se rechaza («ya tiene esos valores») y el destino queda byte a byte igual', r4.ok === false && /ya tiene esos valores/.test(r4.motivo) && J(plan('d4')) == antes4);
  // la herencia del bloque se mantiene: destino en un bloque con carga general 60 kg y dos series que la heredan
  meteDestino('d5', F(9), it(E0, { sets: 2, load: '60 kg', b: 'bb', ser: [serie('8', '60 kg'), serie('8', '60 kg')] }), { blocks: [{ id: 'bb', name: 'Fuerza', modo: 'sec', def: { load: '60 kg' }, nota: '' }] });
  const RB = it(E0, { sets: 2, load: '70 kg', ser: [{ reps: '8', load: '70 kg', rest: '90' }, { reps: '8', load: '', rest: '90' }] });
  const rb = ap(RB, ['load'], [{ sid: 'p:d5', j: 0 }]);
  T('1 · bloque: 70 kg / (vacío) sobre 60 kg / 60 kg deja 70 kg / 60 kg y la carga pasa a ser propia del ejercicio (la 2.ª serie conserva la heredada)', rb.ok && J(sers('d5', 'load')) == J(['70 kg', '60 kg']) && (plan('d5').items[0].p || []).includes('load'));
  // sin hueco el comportamiento de siempre
  ev(`Z().plans.find(p=>p.id=='d1').items=[${J(DS())}];save()`);
  const rl = ap(it(E0, { sets: 2, load: '55 kg', ser: [serie('8', '55 kg'), serie('8', '57 kg')] }), ['load'], [{ sid: 'p:d1', j: 0 }]);
  T('1 · sin huecos todo sigue igual: 55 kg / 57 kg sobre 30 kg / 45 kg deja 55 kg / 57 kg', rl.ok && J(sers('d1', 'load')) == J(['55 kg', '57 kg']));
  // una referencia SIN ningún valor en un campo no lo ofrece: no puede borrarlo
  T('1 · si la referencia no tiene ningún valor en un campo, no se ofrece (no se puede usar para vaciar)', !cp(ev(`sfuOfrece(${J(it(E0, { sets: 2, load: '55 kg', ser: [serie('8', '55 kg'), serie('8', '')] }))})`)).includes('rpe') && !cp(ev(`sfuOfrece(${J(RS)})`)).includes('tempo'));
  // la previsualización y la escritura usan el mismo criterio (hoja)
  reset(false, [pl('d1', F(3), 'Destino con series', [DS()], 0), pl('d4', F(7), 'Ya igual', [cp(IG)], 0), pl('rx', F(-4), 'Ref parcial', [cp(RS)], 0)]);
  edita('p:rx', F(-4)); abre(0); clk(card(0) + ' [data-a=sfuab]');
  clk('#sfu-cu .sxr[data-f=load]'); clk('#sfu-cu .sxr[data-f=rir]');   // además de los marcados de partida (ninguno: no hay cambios)
  T('1 · hoja: el destino con diferencias efectivas se ofrece y el que ya tiene esos valores va aparte con su motivo', dest().some(x => x.dataset.k == 'p:d1#0') && no().some(x => /Destino|Ya igual/.test(x.textContent) && /Ya tiene esos valores/.test(x.textContent)));
  T('1 · hoja: avisa de que lo vacío no cambia nada en las demás sesiones', /Lo que está vacío aquí no cambia nada en las demás sesiones/.test(txt('#sfu-cu')));
  const antesD1 = plan('d1'), antesD4 = J(plan('d4'));
  confirma();
  T('1 · hoja: «Guardar y aplicar» deja la carga y el RIR de la 1.ª serie y NO borra las de la 2.ª; el que ya los tenía no se toca', J(sers('d1', 'load')) == J(['55 kg', '45 kg']) && J(sers('d1', 'rir')) == J(['0', '2']) && J(plan('d4')) == antesD4 && antesD1.items[0].ser[1].load == '45 kg');

  // =====================================================================================================================
  // 2 · PLANES SEMANALES ANTIGUOS
  // =====================================================================================================================
  const PROT = () => J([plan('p1'), plan('t0'), ev("st.clients.find(x=>x.id=='ko')")]);   // el historial anterior, el día de hoy y otro paciente
  reset(true); const prot0 = PROT();
  edita('w:wk:1', F(11));
  T('2 · se abre el editor del martes del plan semanal (día 1 del plan)', ev('aed.k') == 'w' && ev('aed.d') == 1 && ev('aed.draft.days.length') == 7);
  ev("aed.draft.days[aed.d].items[0].load='65 kg'"); ev('render()'); hojaDe(0);
  T('2 · la hoja ofrece como destino el jueves y el sábado del MISMO plan y las sesiones sueltas posteriores', ['w:wk:3#0', 'w:wk:5#0', 'p:f6#0', 'p:f9#0'].every(k => !!fila(k)) && dest().length == 4);
  confirma();
  T('2 · el martes (la referencia) queda guardado con 65 kg y el jueves y el sábado también', dia(1).items[0].load == '65 kg' && dia(3).items[0].load == '65 kg' && dia(5).items[0].load == '65 kg');
  T('2 · lo demás de esos días no se toca (los otros ejercicios, los días de descanso y los nombres)', dia(1).items[1].load == '18 kg' && dia(3).items[1].load == '18 kg' && [0, 2, 4, 6].every(k => dia(k).items.length == 0 && dia(k).name == '') && dia(3).name == 'Sentadilla' && Z().weeks[0].days.length == 7);
  T('2 · el plan sigue siendo UNO, con su inicio y su fecha de asignación, y las sesiones sueltas aplicadas (F6 y F9) cambian', Z().weeks.length == 1 && Z().weeks[0].start == F(10) && Z().weeks[0].date == F(0) && plan('f6').items[0].load == '65 kg' && plan('f9').items[0].load == '65 kg' && Z().plans.length == BASE().length);
  T('2 · todo (plan antiguo + sesiones sueltas) se escribe en UNA sola operación de guardado', graba() == 1);
  T('2 · el editor SIGUE abierto sin cambios pendientes ficticios (lo guardado es lo que se ve)', ev('!!aed') && !ev('aeSucio()') && ev('aed.draft.days[3].items[0].load') == '65 kg' && ev('aed.draft.days[1].items[0].load') == '65 kg');
  // un guardado posterior no deshace nada
  ev("aed.draft.days[aed.d].items[1].load='19 kg'"); ev('render()'); clk('[data-a=aesave]');
  T('2 · guardar DESPUÉS con «Guardar cambios» no deshace lo aplicado: jueves y sábado siguen en 65 kg y el martes lleva su nuevo cambio', ev('!aed') && dia(3).items[0].load == '65 kg' && dia(5).items[0].load == '65 kg' && dia(1).items[1].load == '19 kg' && dia(3).items[1].load == '18 kg');
  T('2 · el historial anterior, el día de hoy y otro paciente no se han tocado', PROT() == prot0);
  // sin marcar: lo no elegido se conserva
  reset(true); edita('w:wk:1', F(11)); ev("aed.draft.days[aed.d].items[0].load='65 kg'"); ev('render()'); hojaDe(0);
  clk('#sfu-cu .sxr[data-k="w:wk:5#0"]'); clk('#sfu-cu .sxr[data-k="p:f6#0"]');
  T('2 · se desmarcan el sábado y F6: el resumen cuenta solo las que quedan', /la carga en 2 sesiones futuras/.test(pie()));
  confirma();
  T('2 · lo no elegido se conserva (el sábado sigue en 40 kg y F6 en 35 kg) y lo elegido cambia (jueves y F9)', dia(5).items[0].load == '40 kg' && plan('f6').items[0].load == '35 kg' && dia(3).items[0].load == '65 kg' && plan('f9').items[0].load == '65 kg' && dia(1).items[0].load == '65 kg');
  // el error original: guardar el martes con el borrador viejo deshacía el jueves (ahora, también al guardar «a mano»)
  reset(true); edita('w:wk:1', F(11)); ev("aed.draft.days[aed.d].items[0].load='65 kg'");
  ev("Z().weeks[0].days[3].items[0].load='99 kg';save()");   // mientras tanto cambia el jueves (otra aplicación, otro dispositivo…)
  ev('render()'); clk('[data-a=aesave]');
  T('2 · guardar el martes con un borrador antiguo NO pisa el cambio hecho mientras tanto en el jueves (99 kg se queda)', dia(1).items[0].load == '65 kg' && dia(3).items[0].load == '99 kg');
  // un día editado dentro del propio borrador sí se guarda
  reset(true); edita('w:wk:1', F(11)); ev("aed.draft.days[3].items[0].load='77 kg'"); ev("aed.draft.days[aed.d].items[0].load='65 kg'");
  ev('render()'); clk('[data-a=aesave]');
  T('2 · un día que SÍ se ha editado en el editor (el jueves, con su pestaña) se guarda con lo escrito', dia(1).items[0].load == '65 kg' && dia(3).items[0].load == '77 kg' && dia(5).items[0].load == '40 kg');
  // la referencia puede ser una sesión suelta y el destino un día del plan antiguo
  reset(true); edita('p:r0', F(-3)); ev("aed.draft.items[0].load='65 kg'"); ev('render()'); hojaDe(0);
  confirma();
  T('2 · referencia suelta → destinos sueltos y días del plan antiguo en la misma operación (una escritura)', plan('r0').items[0].load == '65 kg' && dia(1).items[0].load == '65 kg' && dia(3).items[0].load == '65 kg' && dia(5).items[0].load == '65 kg' && plan('f1').items[0].load == '65 kg' && graba() == 1);

  // =====================================================================================================================
  // 3 · SELECCIÓN PROTEGIDA
  // =====================================================================================================================
  const abreRef = (sems) => { reset(sems); edita('p:r0', F(-3)); ev("aed.draft.items[0].load='65 kg'"); ev('render()'); hojaDe(0); };
  abreRef(false);
  T('3 · se enseñan 6 apariciones (F1, F2, F4 dos veces, F6 y F9; 5 sesiones) todas marcadas al abrir; las claves son sesión + nº de aparición', dest().length == 6 && /la carga en 5 sesiones futuras/.test(pie()) && dest().every(x => x.classList.contains('on')) && !!fila('p:f4#0') && !!fila('p:f4#1'));
  // 3a · una sesión nueva aparece después de enseñar la lista
  ev(`Z().plans.push(${J(pl('fnew', F(7), 'Sesión nueva', [it(E0, { load: '20 kg' })], 0))});save()`);
  clk('#sfu-cu .sxr[data-f=sets]'); clk('#sfu-cu .sxr[data-f=sets]');   // se refresca la lista
  T('3 · la sesión que aparece DESPUÉS aparece en la lista pero SIN marcar (nunca se incorpora sola)', !!fila('p:fnew#0') && !on('p:fnew#0') && dest().filter(x => x.classList.contains('on')).length == 6);
  confirma();
  T('3 · «Guardar y aplicar» no la toca (sigue en 20 kg) y sí a las 6 revisadas', plan('fnew').items[0].load == '20 kg' && ['f1', 'f2', 'f6', 'f9'].every(i => plan(i).items[0].load == '65 kg') && plan('f4').items[0].load == '65 kg' && plan('f4').items[2].load == '65 kg');
  // 3a bis · la sesión aparece justo antes de confirmar, sin refrescar la lista
  abreRef(false); ev(`Z().plans.push(${J(pl('fnew', F(7), 'Sesión nueva', [it(E0, { load: '20 kg' })], 0))});save()`);
  confirma();
  T('3 · si aparece justo antes de confirmar tampoco se toca (y las revisadas sí se aplican, no había nada marcado que cambiara)', plan('fnew').items[0].load == '20 kg' && plan('f1').items[0].load == '65 kg' && plan('r0').items[0].load == '65 kg');
  // 3b · una de las marcadas desaparece
  abreRef(false); const prot3 = PROT();
  ev("Z().plans.splice(Z().plans.findIndex(p=>p.id=='f2'),1);save()");
  const t3 = todo(); confirma();
  T('3 · si una sesión marcada ya no existe NO se escribe NADA (ni en las demás ni la sesión de referencia) y se avisa', todo() == t3 && plan('r0').items[0].load == '60 kg' && plan('f1').items[0].load == '50 kg' && /Han cambiado datos de algunas sesiones/.test(aviso()) && !!hoja());
  T('3 · la lista se actualiza (F2 ya no está) y se CONSERVA la selección de las demás', !fila('p:f2#0') && dest().length == 5 && dest().every(x => x.classList.contains('on')) && ev('aeSucio()') && graba() == 0);
  confirma();
  T('3 · se vuelve a confirmar y se aplica a las que quedan y se guarda la referencia', !hoja() && plan('r0').items[0].load == '65 kg' && plan('f1').items[0].load == '65 kg' && plan('f9').items[0].load == '65 kg' && PROT() == prot3);
  // 3c · cambio de fecha
  abreRef(false); ev("Z().plans.find(p=>p.id=='f1').date='" + F(30) + "';save()");
  const t3c = todo(); confirma();
  T('3 · si una marcada cambia de FECHA no se escribe nada, se enseña con su nueva fecha SIN marcar y las demás siguen marcadas', todo() == t3c && !on('p:f1#0') && dest().filter(x => x.classList.contains('on')).length == 5 && /Han cambiado datos/.test(aviso()));
  confirma();
  T('3 · tras confirmar de nuevo, la que cambió de fecha NO se toca (hay que marcarla a propósito) y las demás sí', plan('f1').items[0].load == '50 kg' && plan('f2').items[0].load == '65 kg' && plan('r0').items[0].load == '65 kg');
  abreRef(false); ev("Z().plans.find(p=>p.id=='f1').date='" + F(-1) + "';save()");
  const t3d = todo(); confirma();
  T('3 · si una marcada pasa al PASADO deja de ser destino: no se escribe nada y desaparece de la lista', todo() == t3d && !fila('p:f1#0') && /Han cambiado datos/.test(aviso()));
  // 3e · reordenación: el mismo ejercicio dos veces en una sesión
  abreRef(false); ev("(()=>{const it=Z().plans.find(p=>p.id=='f4').items;const a=it[0];it[0]=it[2];it[2]=a})();save()");   // F4: los dos E0 cambian de sitio (42 kg primero)
  const t3e = todo(); confirma();
  T('3 · si las dos apariciones del mismo ejercicio cambian de sitio, NO se redirige a la otra: no se escribe nada y las dos quedan sin marcar', todo() == t3e && !on('p:f4#0') && !on('p:f4#1') && plan('f4').items[0].load == '42 kg' && plan('f4').items[2].load == '40 kg');
  abreRef(false); clk('#sfu-cu [data-a=sfutodas]');   // quitar todas
  clk('#sfu-cu .sxr[data-k="p:f4#1"]');                // solo la 2.ª aparición de F4 (la de 42 kg, posición 3)
  T('3 · se puede elegir UNA sola aparición entre varias del mismo ejercicio', dest().filter(x => x.classList.contains('on')).length == 1 && on('p:f4#1') && /la carga en 1 sesión futura/.test(pie()));
  confirma();
  T('3 · y solo esa cambia (F4 posición 3 → 65 kg; la 1.ª sigue en 40 kg; las demás sesiones igual)', plan('f4').items[2].load == '65 kg' && plan('f4').items[0].load == '40 kg' && plan('f1').items[0].load == '50 kg' && plan('f2').items[0].load == '50 kg');
  abreRef(false); clk('#sfu-cu [data-a=sfutodas]'); clk('#sfu-cu .sxr[data-k="p:f4#0"]'); ev("(()=>{const it=Z().plans.find(p=>p.id=='f4').items;const a=it[0];it[0]=it[2];it[2]=a})();save()");
  const t3f = todo(); confirma();
  T('3 · elegida solo la 1.ª aparición y reordenadas después: no se escribe en la que ahora ocupa su sitio (otra carga)', todo() == t3f && plan('f4').items[0].load == '42 kg' && plan('f4').items[2].load == '40 kg');
  // 3f · cargas cambiadas desde otro dispositivo durante la previsualización
  abreRef(false); ev("Z().plans.find(p=>p.id=='f1').items[0].load='80 kg';save()");
  const t3g = todo(); confirma();
  T('3 · si otra carga cambia mientras se mira la lista (otro dispositivo) no se pisa: no se escribe nada y F1 se enseña con 80 kg sin marcar', todo() == t3g && !on('p:f1#0') && /80 kg/.test(fila('p:f1#0').textContent) && /Han cambiado datos/.test(aviso()));
  clk('#sfu-cu .sxr[data-k="p:f1#0"]');
  T('3 · se marca a propósito (ya vista tal como está), el aviso del pie desaparece con esa acción y el resumen se pone al día (las 5 sesiones)', on('p:f1#0') && aviso() === '' && /la carga en 5 sesiones futuras/.test(pie()));
  confirma();
  T('3 · F1 pasa de 80 kg a 65 kg porque la persona la volvió a elegir', plan('f1').items[0].load == '65 kg' && plan('r0').items[0].load == '65 kg');
  // 3g · una marcada deja de encajar (otra modalidad) → nada a medias
  abreRef(false); ev("(()=>{const x=Z().plans.find(p=>p.id=='f1').items[0];x.mod='t';x.hold='30';x.reps=''})();save()");
  const t3h = todo(); confirma();
  T('3 · si una marcada cambia de MODALIDAD (ahora por tiempo) no se escribe nada en NINGUNA (tampoco las compatibles) ni se guarda la referencia', todo() == t3h && plan('f2').items[0].load == '50 kg' && plan('r0').items[0].load == '60 kg' && graba() == 0);
  T('3 · y esa sesión se enseña con su nueva prescripción (por tiempo) SIN marcar; las demás siguen marcadas', !!fila('p:f1#0') && !on('p:f1#0') && /30 s|30 seg|30/.test(fila('p:f1#0').textContent) && dest().filter(x => x.classList.contains('on')).length == 5);
  abreRef(false); ev("(()=>{const x=Z().plans.find(p=>p.id=='f2').items[0];x.sets=2;x.ser=[{reps:'8',load:'50 kg',rest:'90'},{reps:'8',load:'50 kg',rest:'90'}]})();save()");
  const t3i = todo(); confirma();
  T('3 · si una marcada pasa a tener series personalizadas (otra estructura) tampoco se escribe nada', todo() == t3i && /Han cambiado datos/.test(aviso()) && no().some(x => /Tiene series personalizadas|No tiene series personalizadas/.test(x.textContent)));
  abreRef(false); ev("Z().plans.find(p=>p.id=='f2').items[0].load='75 % RM';save()");
  const t3j = todo(); confirma();
  T('3 · si una marcada cambia de UNIDAD de carga (ahora % RM) tampoco se escribe nada', todo() == t3j && no().some(x => /Otra unidad de carga/.test(x.textContent)));
  abreRef(false); ev("Z().plans.find(p=>p.id=='f2').items[0].e='" + E1 + "';save()");
  const t3k = todo(); confirma();
  T('3 · si una marcada cambia de EJERCICIO (ya no es el mismo) deja de ser destino y no se escribe nada', todo() == t3k && !fila('p:f2#0'));
  // 3h · «Marcar todas» no marca lo que nadie ha visto
  abreRef(false); ev(`Z().plans.push(${J(pl('fnew', F(7), 'Sesión nueva', [it(E0, { load: '20 kg' })], 0))});save()`);
  clk('#sfu-cu [data-a=sfutodas]');
  T('3 · «Marcar todas» no marca una sesión que acaba de aparecer y nadie ha visto (se enseña sin marcar)', !!fila('p:fnew#0') && !on('p:fnew#0') && dest().filter(x => x.classList.contains('on')).length == 6);
  clk('#sfu-cu [data-a=sfutodas]');
  T('3 · pero al pulsar otra vez, ya vista, sí entra', on('p:fnew#0') && dest().every(x => x.classList.contains('on')));
  // 3i · una desmarcada a propósito sigue desmarcada aunque cambie
  abreRef(false); clk('#sfu-cu .sxr[data-k="p:f1#0"]'); ev("Z().plans.find(p=>p.id=='f1').items[0].load='81 kg';save()"); clk('#sfu-cu .sxr[data-f=sets]'); clk('#sfu-cu .sxr[data-f=sets]');
  T('3 · una sesión desmarcada a propósito sigue desmarcada aunque cambie', !on('p:f1#0'));

  // =====================================================================================================================
  // 4 · GUARDADO CONJUNTO
  // =====================================================================================================================
  abreRef(false); ev("aed.draft.items[1].load='25 kg'"); ev('render()');
  T('4 · el pie dice qué va a pasar: guardar la sesión y actualizar la carga en las futuras', /^Se guardarán los cambios de esta sesión y se actualizará la carga en 5 sesiones futuras\./.test(pie()) && txt('#sfu-pie [data-a=sfuok]') == 'Guardar y aplicar');
  // Cancelar: nada cambia y se vuelve al editor con lo pendiente
  const t4a = todo(); cuenta0(); clk('#sfu-pie [data-a=sfucerrar]');
  T('4 · Cancelar (pie) no guarda NADA, cierra la hoja y el editor conserva lo pendiente', !hoja() && todo() == t4a && ev('aeSucio()') && ev('aed.draft.items[0].load') == '65 kg' && ev('aed.draft.items[1].load') == '25 kg' && graba() == 0);
  hojaDe(0); clk('#sfuov .sxcan');
  T('4 · Cancelar (arriba) tampoco guarda nada', !hoja() && todo() == t4a && ev('aeSucio()'));
  // Guardar y aplicar: referencia + todas las elegidas + otros cambios pendientes, una sola escritura
  hojaDe(0); confirma();
  T('4 · «Guardar y aplicar» guarda la referencia con TODOS sus cambios pendientes (también los de otro ejercicio) y las 5 futuras (6 apariciones)', plan('r0').items[0].load == '65 kg' && plan('r0').items[1].load == '25 kg' && ['f1', 'f2', 'f6', 'f9'].every(i => plan(i).items[0].load == '65 kg') && plan('f4').items[0].load == '65 kg' && plan('f4').items[2].load == '65 kg');
  T('4 · los otros ejercicios de las futuras no se tocan (E1 de F2 y de F4)', plan('f2').items[1].load == '22 kg' && plan('f4').items[1].load == '18 kg');
  T('4 · una sola operación de guardado y el aviso lo dice', graba() == 1 && /Guardado y aplicado en 5 sesiones futuras \(6 ejercicios\)/.test(msg()));
  T('4 · el editor SIGUE abierto con la sesión de referencia, sin cambios pendientes ficticios y sin la hoja', ev('!!aed') && ev('aed.id') == 'r0' && !ev('aeSucio()') && !hoja() && ev('SFU') === null);
  T('4 · el historial anterior, el día de hoy y el otro paciente no se han tocado', PROT() == J([plan('p1'), plan('t0'), ev("st.clients.find(x=>x.id=='ko')")]) && plan('p1').items[0].load == '40 kg' && plan('t0').items[0].load == '45 kg' && ev("st.clients.find(x=>x.id=='ko')").plans[0].items[0].load == '10 kg');
  // ediciones posteriores se guardan o se cancelan como siempre
  const confs0 = ev('__confirms.length'); ev("aed.draft.items[0].load='99 kg'"); ev('render()');
  T('4 · una edición nueva después sí cuenta como cambio pendiente', ev('aeSucio()'));
  clk('[data-a=aecancel]');
  T('4 · cancelar esa edición nueva (con su aviso de siempre) deja lo guardado conjuntamente (65 kg), no 99 kg ni lo anterior', ev('!aed') && ev('__confirms.length') == confs0 + 1 && plan('r0').items[0].load == '65 kg' && plan('f1').items[0].load == '65 kg');
  // justo después de un guardado conjunto, cancelar el editor no pregunta nada (no hay cambios)
  abreRef(false); confirma(); const confs1 = ev('__confirms.length'); clk('[data-a=aecancel]');
  T('4 · justo tras «Guardar y aplicar» cancelar el editor no pregunta nada (no quedan cambios fingidos) y deja todo guardado', ev('!aed') && ev('__confirms.length') == confs1 && plan('r0').items[0].load == '65 kg');
  // validación de la sesión de referencia: antes de abrir
  reset(false); edita('p:r0', F(-3)); ev("aed.draft.items[0].load='65 kg'"); ev("aed.draft.name=''"); ev('render()'); abre(0); const t4b = todo();
  clk(card(0) + ' [data-a=sfuab]');
  T('4 · si la referencia no se puede guardar (sin nombre) la hoja ni se abre: avisa y no escribe nada', !hoja() && /Pon un nombre/.test(msg()) && todo() == t4b && ev('aed.draft.name') === '');
  // … y si deja de ser válida con la hoja abierta
  reset(false); edita('p:r0', F(-3)); ev("aed.draft.items[0].load='65 kg'"); ev('render()'); hojaDe(0); ev("aed.draft.name=''"); const t4c = todo();
  confirma();
  T('4 · si la referencia deja de ser válida con la hoja abierta: no se escribe NADA (ni las futuras), se cierra la hoja y el borrador se queda como estaba', !hoja() && todo() == t4c && /Pon un nombre/.test(msg()) && ev('aed.draft.items[0].load') == '65 kg' && ev("aed.draft.name") === '' && graba() == 0);
  // fecha no válida de la referencia
  reset(false); edita('p:r0', F(-3)); ev("aed.draft.items[0].load='65 kg'"); ev('render()'); hojaDe(0); ev("aed.draft.date=''");
  const t4f = todo(); confirma();
  T('4 · con la fecha de la referencia no válida tampoco se guarda nada (la hoja se cierra)', !hoja() && todo() == t4f && plan('f1').items[0].load == '50 kg' && plan('r0').items[0].load == '60 kg' && graba() == 0);
  // el ejercicio ha cambiado desde que se abrió la hoja
  reset(false); edita('p:r0', F(-3)); ev("aed.draft.items[0].load='65 kg'"); ev('render()'); hojaDe(0); ev("aed.draft.items[0].load='70 kg'"); const t4d = todo();
  confirma();
  T('4 · si el ejercicio de referencia cambia con la hoja abierta (no debería pasar) no se aplica ni se guarda nada y se cierra', !hoja() && todo() == t4d && plan('f1').items[0].load == '50 kg');
  // un fallo a mitad de la escritura no deja nada a medias
  reset(false, [pl('d1', F(3), 'Con series', [DS()], 0), pl('d9', F(5), 'Con series 2', [DS()], 0)]); const t4e = todo();
  ev("window.__pe=pscEditaSerie;var n=0;pscEditaSerie=function(){if(++n==2)throw new Error('fallo simulado');return window.__pe.apply(this,arguments)}");
  const rf = cp(ev(`sfuAplica(Z(),${J(RS)},['load'],[{sid:'p:d1',j:0},{sid:'p:d9',j:0}],'${F(-4)}','p:rx')`));
  ev('pscEditaSerie=window.__pe');
  T('4 · si la escritura falla a mitad (error inesperado) se devuelven TODAS las sesiones a como estaban y se dice que no se ha cambiado nada', rf.ok === false && /No se ha cambiado nada/.test(rf.motivo) && todo() == t4e);
  // «Guardar cambios» normal sigue igual
  reset(false); const confs2 = ev('__confirms.length'); edita('p:r0', F(-3)); ev("aed.draft.name='Fuerza A2'"); ev('render()'); cuenta0(); clk('[data-a=aesave]');
  T('4 · «Guardar cambios» de siempre: guarda, cierra el editor, avisa y no pregunta nada', ev('!aed') && plan('r0').name == 'Fuerza A2' && /Cambios guardados/.test(msg()) && ev('__confirms.length') == confs2 && graba() == 1);
  reset(false); edita('p:r0', F(-3)); const confs3 = ev('__confirms.length'); clk('[data-a=aecancel]');
  T('4 · y cancelar sin cambios cierra sin preguntar', ev('!aed') && ev('__confirms.length') == confs3);
  // frases del resumen
  reset(false); edita('p:r0', F(-3)); ev("aed.draft.items[0].load='65 kg'"); ev('render()'); hojaDe(0);
  clk('#sfu-cu .sxr[data-f=rest]');
  T('4 · con dos campos el resumen concuerda («se actualizarán la carga y el descanso»)', /se actualizarán la carga y el descanso en 5 sesiones futuras\.$/.test(txt('#sfu-pie .sfu-res')));
  clk('#sfu-cu .sxr[data-f=rest]'); clk('#sfu-cu .sxr[data-f=rpe]'); clk('#sfu-cu .sxr[data-f=dosis]');
  T('4 · con tres, «la carga, las repeticiones y el RPE» (orden de la hoja) y el verbo en plural', /se actualizarán las repeticiones, la carga y el RPE en 5 sesiones futuras\.$/.test(txt('#sfu-pie .sfu-res')));
  clk('#sfuov .sxcan'); ev('aed=null;render()');
  edita('p:r0', F(-3)); hojaDe(0); clk('#sfu-cu .sxr[data-f=load]');
  T('4 · sin cambios pendientes en la sesión el resumen no promete guardar nada («Se actualizará la carga en 7 sesiones futuras.»)', /^Se actualizará la carga en 5 sesiones futuras\./.test(txt('#sfu-pie .sfu-res')) && !/guardarán/.test(txt('#sfu-pie .sfu-res')));
  clk('#sfuov .sxcan'); ev('aed=null;render()');

  // =====================================================================================================================
  T('FIN · sin errores de JavaScript', errs.length == 0, errs.slice(0, 3).join(' | '));
});
