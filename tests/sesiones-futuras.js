// PR 5C (js/04t-sesiones-futuras.js): «Aplicar a sesiones futuras», acción OPCIONAL por ejercicio al editar una sesión asignada. Datos FICTICIOS, fechas relativas a hoy.
// Cubre (datos): destinos por id de ejercicio (nunca por nombre), solo del mismo paciente y solo POSTERIORES a hoy y a la sesión de referencia (nunca pasadas ni de hoy ni la propia referencia),
// el mismo ejercicio varias veces en una sesión, planes semanales antiguos, compatibilidad por campo (modalidad, unidad de carga, series uniformes o personalizadas y su nº), aplicar solo lo marcado,
// series personalizadas serie a serie, herencia del bloque, atomicidad (si un destino no encaja o ha cambiado no se escribe nada) y que nada más se toca (otros ejercicios, otros campos, otros pacientes, rutinas, plantillas).
// Cubre (pantalla): el botón solo donde hay algo que aplicar, la hoja (campos marcados de partida, destinos, «No se tocan» con su motivo, resumen, confirmar), que cancelar no cambia nada, que «Guardar y aplicar» guarda la sesión que se edita
// JUNTO con las futuras (v-85; el detalle de las correcciones está en tests/sesiones-futuras-correcciones.js) y que la hoja se cierra si la edición desaparece. El aspecto real en iPhone/iPad se comprueba a mano (docs/guia-pruebas-manuales.md).
process.env.TZ = 'Europe/Madrid';   // con horario de verano: las fechas de las copias deben seguir siendo consecutivas el día del cambio de hora
const { open } = require('./lib.js');
const H = open({ jspdf: true });
H.run(async ({ w, d, clk, set, tab, T, S, flush, errs }) => {
  const ev = c => w.eval(c), J = JSON.stringify, cp = o => JSON.parse(JSON.stringify(o));
  const q = s => d.querySelector(s), qa = s => [...d.querySelectorAll(s)], txt = s => (q(s) ? q(s).textContent.replace(/\s+/g, ' ').trim() : '');
  const ids = ev('all().filter(e=>!isoOf(e)).slice(0,8).map(e=>e.id)'), E0 = ids[0], E1 = ids[1], E2 = ids[2], E3 = ids[3];
  const suma = (f, n) => new Date(Date.UTC(+f.slice(0, 4), +f.slice(5, 7) - 1, +f.slice(8)) + n * 864e5).toISOString().slice(0, 10);
  const HOY = ev('today()'), F = n => suma(HOY, n);
  const it = (e, o) => Object.assign({ e, sets: 3, reps: '8', hold: '', rest: '90', load: '', note: '' }, o || {});
  const pl = (id, f, nombre, items, o, ex) => Object.assign({ id, date: f, name: nombre, note: '', cre: F(-30), o, items }, ex || {});
  const serie = (r, l, o) => Object.assign({ reps: r, load: l, rest: '90' }, o || {});
  const Z = () => ev("st.clients.find(x=>x.id=='kf')"), plan = id => cp(Z().plans.find(p => p.id == id) || null);
  const inp = (sel, v) => { const e = q(sel); e.value = v; e.dispatchEvent(new w.Event('input', { bubbles: true })); };

  // ---- Datos ficticios ----
  //   r0 (F-3, referencia, PASADA): E0 uniforme 3×8 · 60 kg · 90 s · RPE 7 · tempo 3-0-1-0, E1, E2 (E2 no está en ninguna sesión futura)
  //   p1 (F-10, pasada) E0 · t0 (HOY) E0 → nunca se tocan
  //   f1 (F+2) E0 uniforme 3×8 · 50 kg (compatible)   f2 (F+4) E0 POR TIEMPO (hold 30) · 50 kg   f3 (F+6) E0 con 4 series personalizadas   f4 (F+8) E0 DOS veces (una suelta y otra en un bloque con carga general 60 kg)
  //   f5 (F+9) solo E1   f6 (F+10) E0 igual que la referencia   wk (plan semanal antiguo, día 2 = F+12) E0   f8 (F+14) E0 en % RM (otra unidad de carga)
  const REF = it(E0, { sets: 3, reps: '8', load: '60 kg', rest: '90', rpe: '7', tempo: '3-0-1-0', note: 'Tronco firme' });
  const P = [
    pl('r0', F(-3), 'Fuerza A', [REF, it(E1, { load: '20 kg' }), it(E2)], 0),
    pl('p1', F(-10), 'Pasada', [it(E0, { load: '40 kg' })], 0), pl('t0', HOY, 'De hoy', [it(E0, { load: '45 kg' })], 0),
    pl('f1', F(2), 'Fuerza F1', [it(E0, { load: '50 kg' })], 0),
    pl('f2', F(4), 'Fuerza F2', [it(E0, { mod: 't', hold: '30', reps: '', load: '50 kg' })], 0),
    pl('f3', F(6), 'Fuerza F3', [it(E0, { sets: 4, reps: '10', load: '40 kg', ser: [serie('10', '40 kg'), serie('8', '45 kg'), serie('6', '50 kg'), serie('6', '50 kg')] })], 0),
    pl('f4', F(8), 'Fuerza F4', [it(E0, { load: '40 kg' }), it(E0, { load: '50 kg', b: 'bb', p: ['load'] })], 0, { blocks: [{ id: 'bb', name: 'Fuerza', modo: 'sec', def: { load: '60 kg' }, nota: '' }] }),
    pl('f5', F(9), 'Solo E1', [it(E1)], 0),
    pl('f6', F(10), 'Igual', [cp(REF)], 0),
    pl('f8', F(14), 'Porcentaje', [it(E0, { load: '75 % RM' })], 0)
  ];
  const semAntigua = { id: 'wk', date: F(0), start: F(10), name: 'Plan antiguo', note: '', days: ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'].map((n, i) => (i == 2 ? { day: n, name: 'Día antiguo', items: [it(E0, { load: '30 kg' })] } : { day: n, name: '', items: [] })) };
  ev(`st.clients.push(${J({ id: 'kf', name: 'Paciente Demo F', notes: '', plans: P, weeks: [semAntigua], cases: [] })},${J({ id: 'ko', name: 'Paciente Demo O', notes: '', plans: [pl('o1', F(3), 'Otro paciente', [it(E0, { load: '10 kg' })], 0)], weeks: [], cases: [] })});
    st.routines=[{id:'rt1',name:'Rutina con E0',items:[${J(it(E0, { load: '35 kg' }))}]}];st.plsem=[{id:'wt-1',name:'Plantilla',cre:'${F(-1)}',days:[{ses:[{id:'ts1',name:'Sesión de plantilla',note:'',items:[${J(it(E0, { load: '25 kg' }))}]}]},{ses:[]},{ses:[]},{ses:[]},{ses:[]},{ses:[]},{ses:[]}]}];
    st.semMig=1;st.cc=null;var Z=()=>st.clients.find(x=>x.id=='kf');save();render()`);
  const tod = () => J([ev('st.clients'), ev('st.routines'), ev('st.plsem')]);
  const snap0 = tod();
  const ob = (ej, f, sid) => cp(ev(`sfuObjetivos(Z(),${J(ej)},${J(f)},${J(sid)}).map(o=>({sid:o.sid,fecha:o.fecha,nombre:o.nombre,j:o.j,pos:o.pos}))`));
  const ref0 = () => cp(Z().plans.find(p => p.id == 'r0').items[0]);

  // ============ 1. Destinos ============
  const T0 = ob(E0, F(-3), 'p:r0');
  T('1 · destinos: las apariciones del MISMO ejercicio (por id) en sesiones posteriores a hoy, en orden de fecha', J(T0.map(x => x.nombre)) == J(['Fuerza F1', 'Fuerza F2', 'Fuerza F3', 'Fuerza F4', 'Fuerza F4', 'Igual', 'Día antiguo', 'Porcentaje']));
  T('1 · NO entran: la propia referencia, las pasadas, las de HOY, las de otros ejercicios ni las de otro paciente', !T0.some(x => ['p:r0', 'p:p1', 'p:t0', 'p:f5', 'p:o1'].includes(x.sid)));
  T('1 · el mismo ejercicio dos veces en una sesión: dos destinos, distinguidos por su posición («1» y «A1»)', J(T0.filter(x => x.sid == 'p:f4').map(x => [x.j, x.pos])) == J([[0, '1'], [1, 'A1']]) && T0.filter(x => x.sid != 'p:f4').every(x => x.pos === ''));
  T('1 · un plan semanal antiguo también cuenta (con la fecha de su día)', T0.some(x => x.sid == 'w:wk:2' && x.fecha == F(12)));
  const Tfut = ob(E0, F(5), 'p:f3');
  T('1 · con la referencia en el FUTURO solo cuentan las sesiones posteriores a ELLA (y la propia referencia no entra)', J(Tfut.map(x => x.sid)) == J(['p:f4', 'p:f4', 'p:f6', 'w:wk:2', 'p:f8']) && !Tfut.some(x => x.fecha <= F(5)));
  T('1 · con la referencia en el futuro, las anteriores a ella (F1, F2) no son destino', !Tfut.some(x => ['p:f1', 'p:f2'].includes(x.sid)));
  T('1 · por id y no por nombre: renombrar el ejercicio no cambia nada y otro ejercicio con nombre parecido no entra', J(ob(E3, F(-3), 'p:r0')) == J([]) && ob(E1, F(-3), 'p:r0').length == 1);
  T('1 · sin fecha de referencia válida no hay destinos', J(ob(E0, 'nope', 'p:r0')) == J([]) && J(ob('', F(-3), 'p:r0')) == J([]));
  const IX = ev(`(()=>{const m=sfuIndice(Z(),'${F(-3)}','p:r0');return [m.get('${E0}'),m.get('${E1}'),m.get('${E2}')||0,m.size]})()`);
  T('1 · el índice (UNA lectura) cuenta las apariciones futuras de cada ejercicio: E0 8, E1 1, E2 ninguna', J(IX.slice(0, 3)) == J([8, 1, 0]) && IX[3] == 2);

  // ============ 2. Qué se puede aplicar ============
  T('2 · de la referencia se ofrecen solo los campos con valor: series, repeticiones, carga, descanso, RPE y tempo (no RIR, que está vacío)', J(cp(ev(`sfuOfrece(${J(REF)})`))) == J(['sets', 'dosis', 'load', 'rest', 'rpe', 'tempo']));
  T('2 · con series personalizadas el nº de series NO se ofrece (es parte de su estructura)', !cp(ev(`sfuOfrece(${J(P[5].items[0])})`)).includes('sets'));
  T('2 · los textos son los de siempre («3 series», «8», «60 kg», «90 s», «7», «3-0-1-0»)', J(['sets', 'dosis', 'load', 'rest', 'rpe', 'tempo'].map(f => ev(`sfuTxt(${J(REF)},'${f}')`))) == J(['3 series', '8 rep', '60 kg', '90 s', '7', '3-0-1-0']));
  T('2 · con series personalizadas el texto de un campo enseña el valor de cada serie', ev(`sfuTxt(${J(P[5].items[0])},'load')`) == '40 · 45 · 50 · 50 kg' && ev(`sfuTxt(${J(P[5].items[0])},'dosis')`) == '10 · 8 · 6 · 6 rep');
  const mod = J(Object.assign(cp(REF), { load: '65 kg', rpe: '8' }));
  T('2 · se marcan de partida solo los campos que se han CAMBIADO respecto a lo guardado (carga y RPE)', J(cp(ev(`sfuCambiados(${mod},${J(REF)})`))) == J(['load', 'rpe']) && J(cp(ev(`sfuCambiados(${J(REF)},${J(REF)})`))) == J([]) && J(cp(ev(`sfuCambiados(${J(REF)},null)`))) == J([]));

  // ============ 3. Compatibilidad por campo ============
  const mo = (r, t, f) => ev(`sfuMotivo(${J(r)},${J(t)},'${f}')`);
  const f2 = P[4].items[0], f3 = P[5].items[0], f8 = P[9].items[0];
  T('3 · otra modalidad: la dosis no se aplica («Se hace por tiempo») pero la carga SÍ (cada campo se comprueba por separado)', mo(REF, f2, 'dosis') == 'Se hace por tiempo' && mo(REF, f2, 'load') == '' && mo(REF, f2, 'rest') == '');
  T('3 · series uniformes frente a personalizadas: no se pisa en silencio («Tiene series personalizadas») salvo el tempo', mo(REF, f3, 'sets') == 'Tiene series personalizadas' && mo(REF, f3, 'load') == 'Tiene series personalizadas' && mo(REF, f3, 'rpe') == 'Tiene series personalizadas' && mo(REF, f3, 'tempo') == '');
  T('3 · al revés (referencia personalizada, destino uniforme): «No tiene series personalizadas»', mo(f3, REF, 'load') == 'No tiene series personalizadas' && mo(f3, REF, 'dosis') == 'No tiene series personalizadas');
  const f3b = Object.assign(cp(f3), { sets: 3, ser: f3.ser.slice(0, 3) });
  T('3 · personalizadas con distinto nº de series: «Distinto nº de series»; con el mismo nº encajan serie a serie', mo(f3, f3b, 'load') == 'Distinto nº de series' && mo(f3, cp(f3), 'load') == '');
  T('3 · otra unidad de carga («60 kg» frente a «75 % RM»): «Otra unidad de carga»; con carga vacía en un lado no hay conflicto', mo(REF, f8, 'load') == 'Otra unidad de carga' && mo(REF, it(E0, { load: '' }), 'load') == '' && mo(it(E0, { load: '' }), f8, 'load') == '');
  const es = (r, t, c) => cp(ev(`sfuEstado(${J(r)},${J(t)},${J(c)})`));
  T('3 · un destino que ya tiene esos valores no cambiaría nada: «Ya tiene esos valores» (no se marca)', es(REF, P[8].items[0], ['sets', 'load', 'rest']).motivo == 'Ya tiene esos valores' && es(REF, P[8].items[0], ['sets', 'load']).igual === true && es(REF, P[3].items[0], ['load']).ok === true);
  T('3 · con varios campos manda el primero que no encaja', es(REF, f2, ['load', 'dosis']).motivo == 'Se hace por tiempo' && es(REF, f2, ['load', 'rest']).ok === true);

  // ============ 4. Aplicar ============
  const keys = (...a) => a.map(([sid, j]) => ({ sid, j }));
  const ap = (ref, campos, claves, f, sid) => cp(ev(`sfuAplica(Z(),${J(ref)},${J(campos)},${J(claves)},${J(f || F(-3))},${J(sid || 'p:r0')})`));
  const refMod = Object.assign(cp(REF), { load: '65 kg', sets: 4, rpe: '8' });
  const A1 = ap(refMod, ['load', 'sets'], keys(['p:f1', 0], ['p:f2', 0], ['p:f4', 1]));
  T('4 · aplicar carga y series a tres destinos: cambia solo eso en esas apariciones', A1.ok === true && A1.n == 3 && A1.nSes == 3);
  T('4 · f1: carga y series nuevas; el resto del ejercicio (repeticiones, descanso, nota) igual', plan('f1').items[0].load == '65 kg' && plan('f1').items[0].sets == 4 && plan('f1').items[0].reps == '8' && plan('f1').items[0].rest == '90');
  T('4 · f2 (por tiempo): la carga y las series se aplican; su tiempo de 30 s NO se toca', plan('f2').items[0].load == '65 kg' && plan('f2').items[0].hold == '30' && plan('f2').items[0].mod == 't');
  T('4 · f4: solo la APARICIÓN elegida (la del bloque); la otra del mismo ejercicio sigue igual', plan('f4').items[1].load == '65 kg' && plan('f4').items[0].load == '40 kg' && plan('f4').items[0].sets == 3);
  T('4 · herencia del bloque: la carga del bloque era 60 kg y se aplicó 65 kg → sigue «personalizada»', J(plan('f4').items[1].p) == J(['load']));
  T('4 · nada más cambia: sesiones no elegidas, pasadas, de hoy, la referencia, otro paciente, rutinas y plantillas', J(plan('f3')) == J(P[5]) && J(plan('p1')) == J(P[1]) && J(plan('t0')) == J(P[2]) && J(plan('r0')) == J(P[0]) && J(plan('f6')) == J(P[8]) && J(plan('f8')) == J(P[9]) && J(ev('st.clients.find(x=>x.id=="ko").plans')) == J([pl('o1', F(3), 'Otro paciente', [it(E0, { load: '10 kg' })], 0)]) && J(ev('st.routines')) == J([{ id: 'rt1', name: 'Rutina con E0', items: [it(E0, { load: '35 kg' })] }]));
  T('4 · el plan semanal antiguo y las demás sesiones tampoco', J(ev("Z().weeks[0]")) == J(semAntigua) && J(plan('f5')) == J(P[7]));
  // volver a lo de antes para seguir
  ev(`Z().plans=${J(P)}.map(x=>x)`); ev('save()');
  T('4 · (se restauran los datos para seguir)', tod() == snap0);

  // ---- bloque: aplicar el valor general del bloque deja el ejercicio heredando ----
  const A2 = ap(Object.assign(cp(REF), { load: '60 kg' }), ['load'], keys(['p:f4', 1]));
  T('4 · si el valor aplicado coincide con el general del bloque, el ejercicio vuelve a HEREDARLO (ya no es personalizado)', A2.ok && plan('f4').items[1].load == '60 kg' && !('p' in plan('f4').items[1]));
  ev(`Z().plans=${J(P)}`); ev('save()');

  // ---- RPE, RIR, tempo ----
  const A3 = ap(Object.assign(cp(REF), { rir: '2' }), ['rpe', 'rir', 'tempo'], keys(['p:f1', 0], ['p:f2', 0]));
  T('4 · RPE, RIR y tempo se aplican a los destinos uniformes (también con otra modalidad: no dependen de ella)', A3.ok && plan('f1').items[0].rpe == '7' && plan('f1').items[0].rir == '2' && plan('f1').items[0].tempo == '3-0-1-0' && plan('f2').items[0].tempo == '3-0-1-0' && plan('f2').items[0].hold == '30');
  ev(`Z().plans=${J(P)}`); ev('save()');

  // ---- series personalizadas, serie a serie ----
  const refS = Object.assign(cp(f3), { ser: [serie('10', '42,5 kg', { rir: '3' }), serie('8', '47,5 kg', { rir: '2' }), serie('6', '52,5 kg', { rir: '1' }), serie('6', '52,5 kg', { rir: '1' })], load: '42,5 kg' });
  const A4 = ap(refS, ['load', 'rir'], keys(['p:f3', 0]), F(-3), 'p:r0');
  T('4 · con series personalizadas iguales en nº, se aplica SERIE A SERIE (carga y RIR) y lo demás de cada serie queda igual', A4.ok && J(plan('f3').items[0].ser.map(s => s.load)) == J(['42,5 kg', '47,5 kg', '52,5 kg', '52,5 kg']) && J(plan('f3').items[0].ser.map(s => s.rir)) == J(['3', '2', '1', '1']) && J(plan('f3').items[0].ser.map(s => s.reps)) == J(['10', '8', '6', '6']) && plan('f3').items[0].sets == '4');
  T('4 · y los campos del ejercicio siguen reflejando la primera serie', plan('f3').items[0].load == '42,5 kg' && plan('f3').items[0].rir == '3');
  ev(`Z().plans=${J(P)}`); ev('save()');

  // ---- atomicidad ----
  const antes = tod();
  const A5 = ap(refMod, ['load', 'sets'], keys(['p:f1', 0], ['p:f3', 0]));
  T('4 · si UN destino no encaja (f3 tiene series personalizadas) no se aplica NADA, ni siquiera a los que sí encajan, y se dice por qué', A5.ok === false && /series personalizadas/i.test(A5.motivo) && /No se ha aplicado nada/.test(A5.motivo) && tod() == antes);
  const A6 = ap(refMod, ['load'], keys(['p:f1', 0], ['p:t0', 0]));
  T('4 · una sesión de HOY (o pasada) nunca se aplica, aunque se pida a mano: no se escribe nada', A6.ok === false && tod() == antes);
  const A7 = ap(refMod, ['load'], keys(['p:f1', 0], ['p:nope', 0]));
  T('4 · una sesión que ya no existe: no se aplica nada', A7.ok === false && tod() == antes);
  T('4 · sin campos o sin sesiones no se aplica nada', ap(refMod, [], keys(['p:f1', 0])).ok === false && ap(refMod, ['load'], []).ok === false && tod() == antes);
  T('4 · un campo que la referencia no tiene (RIR vacío) no se puede aplicar', ap(refMod, ['rir'], keys(['p:f1', 0])).ok === false && tod() == antes);
  const A8 = ap(refMod, ['load'], keys(['p:f1', 0], ['p:f1', 0]));
  T('4 · pedir dos veces el mismo destino no lo cuenta dos veces', A8.ok && A8.n == 1 && A8.nSes == 1);
  ev(`Z().plans=${J(P)}`); ev('save()');
  // referencia en el futuro: nunca las anteriores a ella
  const A9 = ap(refMod, ['load'], keys(['p:f1', 0]), F(5), 'p:f3');
  T('4 · con la referencia en el futuro, una sesión ANTERIOR a ella no se puede elegir', A9.ok === false && tod() == snap0);
  // un destino que cambia entre la vista previa y confirmar (otra pantalla / sincronización)
  const antesCambio = ev(`(()=>{Z().plans.find(p=>p.id=='f1').items[0].ser=[{reps:'8',load:'50 kg',rest:'90'},{reps:'8',load:'50 kg',rest:'90'},{reps:'8',load:'50 kg',rest:'90'}];return 1})()`);
  const A10 = ap(refMod, ['load', 'sets'], keys(['p:f1', 0]));
  T('4 · si entre tanto un destino pasa a tener series personalizadas, al confirmar se detecta y no se escribe nada', A10.ok === false && /No se ha aplicado nada/.test(A10.motivo) && plan('f1').items[0].load == '50 kg' && plan('f1').items[0].ser.length == 3);
  ev(`Z().plans=${J(P)}`); ev('save()');
  T('4 · (se restauran los datos para seguir)', tod() == snap0);

  // ============ 5. Pantalla ============
  tab('cli'); clk('#plist [data-a=selc][data-id=kf]'); clk('[data-a=ptab][data-v=ej]');
  ev(`calIr('ent','${F(-3)}')`);
  const eid = sid => 'ent-' + sid.replace(/[^\w-]/g, '-');
  if (!q('#' + eid('p:r0')).classList.contains('open')) clk(`#${eid('p:r0')} [data-a=entop]`);
  clk(`#${eid('p:r0')} [data-a=entedit]`);
  T('5 · el editor de la sesión de referencia (pasada) se abre', ev('!!aed') && ev('aed.id') == 'r0' && !!q('.aed'));
  const card = i => `.aed .bli[data-bi="${i}"]`, abre = i => { if (!q(card(i) + ' .bli-b') || q(card(i) + ' .bli-b').hidden) clk(card(i) + ' [data-a=bltog]'); };
  abre(0); abre(1); abre(2);
  T('5 · el botón «Aplicar a sesiones futuras» sale en E0 (en 8 sesiones) y en E1 (en 1), con cuántas sesiones; NO sale en E2 (no está en ninguna sesión posterior)', !!q(card(0) + ' [data-a=sfuab]') && /8 sesiones posteriores/.test(txt(card(0) + ' [data-a=sfuab]')) && !!q(card(1) + ' [data-a=sfuab]') && /1 sesión posterior/.test(txt(card(1) + ' [data-a=sfuab]')) && !q(card(2) + ' [data-a=sfuab]'));
  T('5 · el botón no cambia nada por sí mismo (la sesión sigue guardada tal cual)', tod() == snap0 && !ev('aeSucio()'));
  // se cambia la carga en el borrador (sin guardar) y se abre la hoja
  ev("aed.draft.items[0].load='65 kg'"); ev('render()'); abre(0);
  clk(card(0) + ' [data-a=sfuab]');
  const hoja = () => q('#sfuov .sfuov'), pie = () => txt('#sfu-pie'), filas = () => qa('#sfu-cu .sxr');
  T('5 · se abre la hoja a pantalla completa (fuera de la pantalla de la app, data-noswipe, rol de diálogo) con el nombre del ejercicio', !!hoja() && hoja().hasAttribute('data-noswipe') && hoja().getAttribute('role') == 'dialog' && !q('#app #sfuov') && ev('document.getElementById("sfuov").parentElement===document.body') && /Aplicar a sesiones futuras/.test(txt('#sfuov .sxdest')) && txt('#sfuov .sxdest b').length > 2);
  const campos = qa('#sfu-cu .sxr[data-a=sfucampo]');
  T('5 · «Qué aplicar» enseña los campos con valor y marca de partida SOLO el que se ha cambiado (carga)', J(campos.map(x => x.dataset.f)) == J(['sets', 'dosis', 'load', 'rest', 'rpe', 'tempo']) && J(campos.filter(x => x.classList.contains('on')).map(x => x.dataset.f)) == J(['load']) && /65 kg/.test(campos.find(x => x.dataset.f == 'load').textContent));
  const dest = () => qa('#sfu-cu .sxr[data-a=sfuses]');
  T('5 · «En qué sesiones» lista los destinos que admiten la carga (6 de las 8 apariciones) con fecha, nombre y su prescripción de ahora, todos marcados', dest().length == 6 && dest().every(x => x.classList.contains('on')) && /Fuerza F1/.test(dest()[0].textContent) && /50 kg/.test(dest()[0].textContent));
  T('5 · el resumen dice exactamente lo que va a pasar (cuentan SESIONES: f4 aparece dos veces en la lista pero es una sesión) y el botón es «Guardar y aplicar»', /^Se guardarán los cambios de esta sesión y se actualizará la carga en 5 sesiones futuras\.\s*Cancelar\s*Guardar y aplicar$/.test(pie()) && txt('#sfu-pie [data-a=sfuok]') == 'Guardar y aplicar' && txt('#sfu-pie [data-a=sfucerrar]') == 'Cancelar' && !q('#sfu-pie [data-a=sfuok]').disabled && q('#sfu-pie [data-a=sfuok]').classList.contains('pri') && !q('#sfu-pie [data-a=sfucerrar]').classList.contains('pri'));
  // «No se tocan» con la carga: la de 75 % RM (otra unidad de carga) y la de series personalizadas
  const no = () => qa('#sfu-cu .sfu-no');
  T('5 · «No se tocan» enseña aparte, sin poder marcarse, las que no encajan con su motivo (otra unidad de carga, series personalizadas)', no().length == 2 && no().some(x => /Otra unidad de carga/.test(x.textContent)) && no().some(x => /Tiene series personalizadas/.test(x.textContent)) && no().every(x => !x.hasAttribute('data-a') && x.getAttribute('aria-disabled') == 'true'));
  // marcar «Series» además: f3 (personalizadas) sigue fuera; no cambia el nº de destinos marcables hasta que cambie la compatibilidad
  clk('#sfu-cu .sxr[data-f=sets]');
  T('5 · marcar otro campo recalcula los destinos y el resumen (ahora «Series y carga»)', /se actualizarán las series y la carga en \d+ sesiones futuras/.test(pie()));
  clk('#sfu-cu .sxr[data-f=sets]');
  // quitar un destino
  clk('#sfu-cu .sxr[data-a=sfuses]'); 
  T('5 · desmarcar una sesión baja la cuenta (4 sesiones, 5 apariciones) y se refleja en el resumen', /la carga en 4 sesiones futuras/.test(pie()) && dest().filter(x => x.classList.contains('on')).length == 5);
  clk('#sfu-cu [data-a=sfutodas]'); T('5 · con alguna desmarcada el enlace dice «Marcar todas» y las vuelve a marcar', dest().every(x => x.classList.contains('on')) && /la carga en 5 sesiones futuras/.test(pie()) && txt('#sfu-cu .sfu-tg') == 'Quitar todas');
  clk('#sfu-cu [data-a=sfutodas]'); T('5 · con todas marcadas dice «Quitar todas»: las quita, deja el botón desactivado y pide elegir sesiones', !!q('#sfu-pie [data-a=sfuok]').disabled && /Elige al menos una sesión/.test(pie()) && !!q('#sfu-pie [data-a=sfucerrar]') && dest().every(x => !x.classList.contains('on')));
  clk('#sfu-cu [data-a=sfutodas]'); T('5 · y vuelve a marcar todas', dest().every(x => x.classList.contains('on')) && /la carga en 5 sesiones futuras/.test(pie()));
  // quitar el campo marcado: sin campos no se puede aplicar
  clk('#sfu-cu .sxr[data-f=load]'); T('5 · sin ningún campo marcado no se puede aplicar (botón desactivado, «Elige qué aplicar»)', !!q('#sfu-pie [data-a=sfuok]').disabled && /Elige qué aplicar/.test(pie()));
  clk('#sfu-cu .sxr[data-f=load]');
  // cancelar: nada cambia
  clk('#sfuov [data-a=sfucerrar]');
  T('5 · Cancelar cierra la hoja y NO cambia ningún dato (el borrador sigue con su cambio sin guardar)', !hoja() && ev('SFU') === null && tod() == snap0 && ev("aed.draft.items[0].load") == '65 kg' && ev('aeSucio()'));
  // aplicar de verdad a todas las que se puedan
  abre(0); clk(card(0) + ' [data-a=sfuab]'); clk('#sfu-cu .sxr[data-a=sfuses]');   // se desmarca la primera (f1)
  clk('#sfu-pie [data-a=sfuok]');
  T('5 · «Guardar y aplicar» aplica la carga SOLO a las sesiones marcadas (f1 desmarcada queda igual) y avisa', !hoja() && /Guardado y aplicado en 4 sesiones futuras \(5 ejercicios\)/.test(txt('#msg')) && plan('f1').items[0].load == '50 kg' && plan('f2').items[0].load == '65 kg' && plan('f6').items[0].load == '65 kg' && ev('Z().weeks[0].days[2].items[0].load') == '65 kg' && plan('f4').items[0].load == '65 kg' && plan('f4').items[1].load == '65 kg');
  T('5 · lo que no encajaba (series personalizadas, otra unidad de carga) y las pasadas o de hoy siguen igual', J(plan('f3')) == J(P[5]) && J(plan('f8')) == J(P[9]) && J(plan('p1')) == J(P[1]) && J(plan('t0')) == J(P[2]));
  T('5 · la sesión que se está EDITANDO se guarda JUNTO con las futuras (PR #77, v-85): su cambio ya está guardado y el editor sigue abierto SIN cambios pendientes', ev('!!aed') && !ev('aeSucio()') && plan('r0').items[0].load == '65 kg' && J(plan('r0').items.slice(1)) == J(P[0].items.slice(1)));
  T('5 · tras aplicar el botón sigue ahí (por si se quiere seguir con otro campo)', !!q(card(0) + ' [data-a=sfuab]'));
  // la hoja se cierra sola si la edición desaparece
  abre(0); clk(card(0) + ' [data-a=sfuab]'); ev('aed=null;render()');
  T('5 · si la edición desaparece con la hoja abierta (otra pantalla, sincronización), la hoja se cierra sola', !hoja() && ev('SFU') === null);
  // plantilla / sesión nueva: sin botón
  ev("aed={k:'p',tpl:'wt-1',id:'ts1',draft:{id:'ts1',name:'x',note:'',items:[{e:'" + E0 + "',sets:3,reps:'8',hold:'',rest:'90',load:'25 kg',note:''}]},orig:'',d:0,pick:null}"); ev('sfuPrepara()');
  T('5 · editando una sesión de PLANTILLA no se ofrece (SFU_IDX nulo): las plantillas nunca se tocan', ev('SFU_IDX') === null && ev('sfuCtx()') === null);
  ev('aed=null;render()');
  T('FIN · los datos quedan como al principio (salvo lo aplicado y restaurado) y sin errores de JavaScript', errs.length == 0);
});
