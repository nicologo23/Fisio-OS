// PR 5C (js/04u-ultima-prescripcion.js): la línea «Última vez · 18 dic · 3 × 8 · 60 kg ↺» del editor de una sesión asignada (y de una sesión nueva), el desplegable de las 3 últimas y recuperar una prescripción.
// Cubre los datos puros (criterios del historial: solo este paciente, por id de ejercicio, fecha estrictamente anterior a la que se planifica, sin la sesión que se edita, sin sesiones futuras ni plantillas, orden real del día;
// texto compacto; copia independiente que respeta la herencia del bloque) y lo que se ve y se toca (nada si no hay historial, solo con el ejercicio desplegado, desplegable, confirmación solo si se pisa algo escrito, cancelar no deja rastro).
// Datos FICTICIOS con fechas relativas a hoy. Sin tocar los gestos de deslizar.
process.env.TZ = 'Europe/Madrid';   // con horario de verano: las fechas de las copias deben seguir siendo consecutivas el día del cambio de hora
const { open } = require('./lib.js');
const H = open({ jspdf: true });
H.run(async ({ w, d, clk, set, tab, T, S, flush, errs }) => {
  const ev = c => w.eval(c), J = JSON.stringify, cp = o => JSON.parse(JSON.stringify(o));
  const q = s => d.querySelector(s), qa = s => [...d.querySelectorAll(s)], txt = s => (q(s) ? q(s).textContent.replace(/\s+/g, ' ').trim() : '');
  const ids = ev('all().filter(e=>!isoOf(e)).slice(0,8).map(e=>e.id)');
  const suma = (f, n) => new Date(Date.UTC(+f.slice(0, 4), +f.slice(5, 7) - 1, +f.slice(8)) + n * 864e5).toISOString().slice(0, 10);   // referencia independiente del código probado
  const HOY = ev('today()'), dd = n => suma(HOY, n), fc = f => ev(`uvzFecha(${J(f)})`);
  const [X, Y, Z, W] = ids;
  const it = (e, o) => Object.assign({ e, sets: 3, reps: '10', hold: 30, rest: 90, load: '', note: '' }, o || {});
  const pl = (id, f, nombre, items, o, ex) => Object.assign({ id, date: f, name: nombre, note: '', cre: dd(-60), o, items }, ex || {});
  const eid = sid => 'ent-' + sid.replace(/[^\w-]/g, '-');

  // ---- Datos: Paciente Demo U (historial de X, Y y Z) y Paciente Demo T (otro paciente con X) ----
  const SERP = [{ reps: '8', load: '40 kg' }, { reps: '6', load: '45 kg' }, { reps: '5', load: '50 kg' }, { reps: '5', load: '50 kg' }];
  const P = [pl('u1', dd(-40), 'Fuerza 1', [it(X, { sets: 3, reps: '10', load: '50 kg' }), it(Y, { sets: 3, reps: '12' })], 0),
    pl('u2', dd(-30), 'Fuerza 2', [it(X, { sets: 4, reps: '6', load: '60 kg' })], 0),
    pl('u3', dd(-20), 'Fuerza 3', [it(X, { sets: '4', reps: '8', load: '40 kg', ser: cp(SERP) })], 0),
    pl('u4', dd(-10), 'Fuerza 4', [it(X, { sets: 3, reps: '8', load: '60 kg' }), it(Y, { sets: 3, reps: '10' }), it(X, { sets: 3, reps: '10', load: '2 × 20 kg' })], 0),
    pl('u5', dd(-5), 'Mañana', [it(Z, { mod: 't', sets: 4, hold: '30' })], 0), pl('u6', dd(-5), 'Tarde', [it(Z, { sets: 2, reps: '15' })], 1),
    pl('u7', dd(3), 'Futura', [it(X, { sets: 5, reps: '5', load: '100 kg' })], 0), pl('u8', HOY, 'Hoy', [it(Y, { sets: 3, reps: '8', load: '30 kg' })], 0),
    pl('ue', dd(1), 'La que se edita', [it(X), it(Z), it(W)], 0)];
  ev(`st.clients.push(${J({ id: 'ku', name: 'Paciente Demo U', notes: '', plans: P, weeks: [], cases: [] })},${J({ id: 'kt', name: 'Paciente Demo T', notes: '', plans: [pl('t1', dd(-1), 'De otro paciente', [it(X, { sets: 9, reps: '9', load: '99 kg' })], 0)], weeks: [], cases: [] })});`
    + `st.plsem=[{id:'wt-x',name:'Plantilla X',cre:${J(dd(-3))},days:[{ses:[{id:'ts-x',name:'Plantilla sesión',items:[${J(it(X, { sets: 8, reps: '8', load: '88 kg' }))}]}]},{ses:[]},{ses:[]},{ses:[]},{ses:[]},{ses:[]},{ses:[]}]}];save();render()`);
  await flush();
  const KU = () => ev("st.clients.find(x=>x.id=='ku')"), planesU = () => cp(KU().plans), snapU = J(planesU());
  const abreFicha = (id, pt) => { tab('cli'); clk('[data-a=pback]'); clk(`#plist [data-a=selc][data-id=${id}]`); clk(`[data-a=ptab][data-v=${pt || 'ej'}]`); };
  const irF = f => ev(`calIr('ent',${J(f)})`);
  const abre = sid => { if (q('#' + eid(sid)) && !q('#' + eid(sid)).classList.contains('open')) clk(`#${eid(sid)} [data-a=entop]`); };
  const reset = () => { ev('SAC=null;SFU=null;ENTS.clear();CG=cgNuevo();SES=null;aed=null;ER=null;BG=null;SX=null;PLU.asig=null'); w.__ok = true; w.__confirms.length = 0; };
  const editar = sid => { irF(ev(`entSesiones(st.clients.find(x=>x.id=='ku')).find(s=>s.id==${J(sid)}).fecha`)); abre(sid); clk(`#${eid(sid)} [data-a=entedit]`); };
  const exp = i => { if (q(`.bli[data-bi="${i}"][data-bm="1"] .bli-b`) && q(`.bli[data-bi="${i}"][data-bm="1"] .bli-b`).hidden) clk(`[data-a=bltog][data-i="${i}"][data-m="1"]`); };
  const lin = i => q(`.bli[data-bi="${i}"][data-bm="1"] .uvz`);
  const idx = (f, ex) => cp(ev(`(()=>{const M=uvzIndice(st.clients.find(x=>x.id=='ku'),${J(f)},${J(ex || '')},today());const o={};M.forEach((L,k)=>o[k]=L.map(x=>[x.sid,x.txt]));return o})()`));

  // ============ 1. Texto compacto (solo lo que tiene información) ============
  const tx = o => ev(`uvzTxt(${J(o)})`);
  T('1 · «3 × 8 · 60 kg»', tx(it(X, { sets: 3, reps: '8', load: '60 kg' })) == '3 × 8 · 60 kg');
  T('1 · «4 × 30 s» (por tiempo, sin carga)', tx(it(X, { mod: 't', sets: 4, hold: '30' })) == '4 × 30 s');
  T('1 · «3 × 10 · 2 × 20 kg» (con implementos)', tx(it(X, { sets: 3, reps: '10', load: '2 × 20 kg' })) == '3 × 10 · 2 × 20 kg');
  T('1 · «4 series personalizadas»', tx(it(X, { sets: '4', ser: cp(SERP) })) == '4 series personalizadas');
  T('1 · series personalizadas IGUALES entre sí se leen como uniforme', tx(it(X, { sets: '2', reps: '8', load: '60 kg', ser: [{ reps: '8', load: '60 kg' }, { reps: '8', load: '60 kg' }] })) == '2 × 8 · 60 kg');
  T('1 · % RM, peso corporal y goma', tx(it(X, { reps: '8', load: '75 % RM' })) == '3 × 8 · 75 % RM' && tx(it(X, { reps: '8', load: 'PC' })) == '3 × 8 · PC' && tx(it(X, { reps: '8', load: 'Goma roja' })) == '3 × 8 · Goma roja');
  T('1 · minutos, distancia y texto libre', tx(it(X, { mod: 't', hold: '2 min' })) == '3 × 2 min' && tx(it(X, { mod: 'd', dist: '200' })) == '3 × 200 m' && tx(it(X, { reps: 'AMRAP' })) == '3 × AMRAP');
  T('1 · sin dosis escrita: «3 series» (nada de huecos ni guiones) y sin series: nada', tx(it(X, { reps: '', load: '' })) == '3 series' && tx(it(X, { sets: 0 })) == '' && tx(it(X, { sets: 1, reps: '5' })) == '1 × 5');
  T('1 · el descanso, RPE, RIR y tempo no entran en la línea compacta', tx(it(X, { reps: '8', load: '60 kg', rest: '120', rpe: '8', rir: '2', tempo: '3-0-1-0' })) == '3 × 8 · 60 kg');

  // ============ 2. Qué sesiones cuentan (datos puros) ============
  const T1 = idx(dd(1));
  T('2 · X: las 3 últimas con la más reciente primero, una por sesión (en u4 sale dos veces: vale la ÚLTIMA aparición) y sin la futura ni la de otro paciente ni la plantilla',
    J(T1[X]) == J([['p:u4', '3 × 10 · 2 × 20 kg'], ['p:u3', '4 series personalizadas'], ['p:u2', '4 × 6 · 60 kg']]) && !/100 kg|99 kg|88 kg/.test(J(T1)));
  T('2 · Y: cuenta la sesión de HOY (no es futura) cuando se planifica un día posterior', J(T1[Y]) == J([['p:u8', '3 × 8 · 30 kg'], ['p:u4', '3 × 10'], ['p:u1', '3 × 12']]));
  T('2 · el mismo día: manda el orden real del día (la sesión de la tarde antes que la de la mañana)', J(T1[Z]) == J([['p:u6', '2 × 15'], ['p:u5', '4 × 30 s']]));
  T('2 · «estrictamente anterior»: planificando HOY no cuenta la sesión de HOY', J(idx(HOY)[Y].map(a => a[0])) == J(['p:u4', 'p:u1']));
  T('2 · planificando el mismo día que otra sesión, esa no cuenta (u4 al planificar su propia fecha)', J(idx(dd(-10))[X].map(a => a[0])) == J(['p:u3', 'p:u2', 'p:u1']));
  T('2 · una fecha en el pasado solo ve lo anterior a ella', J(idx(dd(-31))[X].map(a => a[0])) == J(['p:u1']) && !idx(dd(-50))[X]);
  T('2 · la sesión que se está editando nunca cuenta (aunque su fecha sea anterior a la planificada)', J(idx(dd(1), 'p:u3')[X].map(a => a[0])) == J(['p:u4', 'p:u2', 'p:u1']));
  T('2 · un ejercicio que el paciente nunca ha tenido no aparece', !T1[W] && !idx(dd(1))[ids[5]]);
  T('2 · una fecha vacía o no válida no da nada', ev("uvzIndice(st.clients.find(x=>x.id=='ku'),'',  '', today()).size") == 0 && ev("uvzIndice(st.clients.find(x=>x.id=='ku'),'2026-02-31','',today()).size") == 0);
  T('2 · se lee de las sesiones: nada se guarda ni cambia', J(planesU()) == snapU);

  // ============ 3. Recuperar: copia independiente que respeta la herencia del bloque (datos puros) ============
  const ap = (cont, t, ref) => cp(ev(`(()=>{const c=${J(cont)},t=${J(t)},r=${J(ref)},r0=JSON.stringify(r);const o=uvzAplica(c,t,r);return {t:o,refIgual:JSON.stringify(r)==r0}})()`));
  { const ref = it(X, { sets: 4, reps: '6', load: '2 × 20 kg', rest: '120', mod: undefined, rpe: '8', rir: '2', tempo: '3-0-1-0', note: 'nota del origen' });
    const t = it(X, { sets: 3, reps: '10', load: '', rest: 90, note: 'mi nota', b: 'bk1' }); const R = ap({ items: [t], blocks: [] }, t, ref);
    T('3 · copia sets, repeticiones, carga con implementos, descanso, RPE, RIR y tempo; no toca ejercicio, bloque ni nota propia', R.t.sets == 4 && R.t.reps == '6' && R.t.load == '2 × 20 kg' && R.t.rest == '120' && R.t.rpe == '8' && R.t.rir == '2' && R.t.tempo == '3-0-1-0' && R.t.e == X && R.t.b == 'bk1' && R.t.note == 'mi nota');
    T('3 · el origen no se modifica', R.refIgual === true); }
  { const t = it(X, { rpe: '9', rir: '1', tempo: '2-0-2-0', mod: 't', dist: '50' }); const R = ap({ items: [t] }, t, it(X, { sets: 3, reps: '8', load: '60 kg' }));
    T('3 · lo que el origen NO tiene se quita (RPE, RIR, tempo, modalidad y distancia): es la prescripción de entonces, no una mezcla', !('rpe' in R.t) && !('rir' in R.t) && !('tempo' in R.t) && !('mod' in R.t) && !('dist' in R.t) && R.t.reps == '8' && R.t.load == '60 kg'); }
  { const t = it(X, { sets: 3, reps: '10' }); const R = ap({ items: [t] }, t, it(X, { mod: 't', sets: 4, hold: '45', load: '' }));
    T('3 · la modalidad se recupera (por tiempo: 4 × 45 s)', R.t.mod == 't' && R.t.hold == '45' && R.t.sets == 4 && ev(`uvzTxt(${J(R.t)})`) == '4 × 45 s'); }
  { const ref = it(X, { sets: '4', reps: '8', load: '40 kg', ser: cp(SERP) }), t = it(X, { sets: 3, reps: '10', load: '' }); const R = ap({ items: [t] }, t, ref);
    T('3 · series personalizadas: copia cada serie, el nº de series coincide y el ejercicio refleja la primera', R.t.ser.length == 4 && J(R.t.ser) == J(SERP) && R.t.sets == '4' && R.t.reps == '8' && R.t.load == '40 kg' && R.refIgual === true);
    const R2 = cp(ev(`(()=>{const r=${J(ref)},t=${J(t)};uvzAplica({items:[t]},t,r);t.ser[0].reps='99';t.ser.push({reps:'1'});return {orig:r}})()`));
    T('3 · es una copia INDEPENDIENTE: cambiar la copia después no cambia el origen', J(R2.orig.ser) == J(SERP)); }
  { const t = it(X, { sets: '4', reps: '8', load: '40 kg', ser: cp(SERP) }); const R = ap({ items: [t] }, t, it(X, { sets: 3, reps: '8', load: '60 kg' }));
    T('3 · desde un origen uniforme se quitan las series personalizadas del ejercicio', !('ser' in R.t) && R.t.sets == 3 && R.t.load == '60 kg'); }
  { const bk = { id: 'bk1', name: 'B', mode: 'sec', def: { sets: 3, rest: 60 } };
    const t = it(X, { sets: 3, reps: '10', rest: 60, b: 'bk1', p: ['rest'] }), ref = it(X, { sets: 4, reps: '6', rest: 60 }); const R = ap({ items: [t], blocks: [bk] }, t, ref);
    T('3 · herencia del bloque: lo que coincide con el valor general SIGUE heredando (descanso 60) y lo distinto queda como propio (4 series)', Array.isArray(R.t.p) && R.t.p.includes('sets') && !R.t.p.includes('rest') && R.t.rest == 60);
    const R3 = ap({ items: [t], blocks: [bk] }, t, it(X, { sets: '4', reps: '8', load: '40 kg', rest: '60', ser: cp(SERP).map(s => Object.assign({ rest: '60' }, s)) }));
    T('3 · con series personalizadas el nº de series es siempre propio del ejercicio dentro de un bloque que lo define', R3.t.p.includes('sets') && !R3.t.p.includes('rest')); }

  // ============ 4. Editor de una sesión asignada: la línea ============
  abreFicha('ku'); editar('p:ue');
  T('4 · se abre el editor de «La que se edita» (3 ejercicios) y, con todo plegado, no se ve ninguna línea', qa('.bli[data-bm="1"]').length == 3 && qa('.bli[data-bm="1"] .bli-b').every(b => b.hidden) && qa('.uvz').every(u => u.closest('.bli-b').hidden));
  exp(0);
  T('4 · con X desplegado aparece «Última vez · fecha · prescripción» con la última aparición de la sesión más reciente', !!lin(0) && txt('.bli[data-bi="0"] .uvz-h .uvz-t') == `Última vez · ${fc(dd(-10))} · 3 × 10 · 2 × 20 kg` && !lin(0).closest('.bli-b').hidden);
  T('4 · la línea es una sola fila compacta: texto + botón ↺ (y el desplegable plegado)', qa('.bli[data-bi="0"] .uvz-h > *').length == 2 && txt('.bli[data-bi="0"] .uvz-r') == '↺' && q('.bli[data-bi="0"] .uvz-ls').hidden && q('.bli[data-bi="0"] .uvz-l').getAttribute('aria-expanded') == 'false');
  T('4 · el botón ↺ se explica con su fecha para lectores de pantalla', new RegExp('Recuperar la prescripción del ' + fc(dd(-10)).replace(/ /g, '\\s')).test(q('.bli[data-bi="0"] .uvz-r').getAttribute('aria-label')));
  exp(2);
  T('4 · un ejercicio SIN historial (W) no enseña nada: ni línea, ni hueco', !lin(2) && !q('.bli[data-bi="2"] [class*=uvz]'));
  exp(1);
  T('4 · Z: dos sesiones el mismo día se distinguen por su nombre en el desplegable (la más reciente del día = «Tarde»)', /Tarde/.test(txt('.bli[data-bi="1"] .uvz-h .uvz-t')) && qa('.bli[data-bi="1"] .uvz-f').length == 2 && /Mañana/.test(txt('.bli[data-bi="1"] .uvz-ls')));
  // desplegable
  clk('.bli[data-bi="0"] .uvz-l');
  T('4 · tocar la línea despliega las 3 últimas (fecha + prescripción), cada una con su ↺', !q('.bli[data-bi="0"] .uvz-ls').hidden && qa('.bli[data-bi="0"] .uvz-f').length == 3 && qa('.bli[data-bi="0"] .uvz-f .uvz-r').length == 3 && q('.bli[data-bi="0"] .uvz-l').getAttribute('aria-expanded') == 'true');
  T('4 · las 3 filas, de la más reciente a la más antigua, con su fecha y su prescripción', J(qa('.bli[data-bi="0"] .uvz-f .uvz-t').map(e => e.textContent.replace(/\s+/g, ' ').trim())) == J([`${fc(dd(-10))} · 3 × 10 · 2 × 20 kg`, `${fc(dd(-20))} · 4 series personalizadas`, `${fc(dd(-30))} · 4 × 6 · 60 kg`]));
  ev('render()');
  T('4 · el desplegable abierto se mantiene al repintar el editor', !q('.bli[data-bi="0"] .uvz-ls').hidden);
  clk('.bli[data-bi="0"] .uvz-l'); T('4 · y se pliega al volver a tocar', q('.bli[data-bi="0"] .uvz-ls').hidden);
  T('4 · solo mirar no cambia nada (ni el borrador ni los datos)', ev('aeSucio()') === false && J(planesU()) == snapU);
  T('4 · nada de otros pacientes, de plantillas ni de sesiones futuras en toda la pantalla', !/99 kg|88 kg|100 kg|De otro paciente|Plantilla sesión/.test(txt('#app')));

  // ============ 5. Recuperar desde el editor ============
  const draftX = () => cp(ev('aed.draft.items[0]'));
  const prescr = o => J(['sets', 'reps', 'hold', 'dist', 'rest', 'load', 'mod', 'rpe', 'rir', 'tempo', 'ser'].map(k => o[k]));
  const u4x = P.find(p => p.id == 'u4').items[2];
  w.__confirms.length = 0; w.__ok = true;
  clk('.bli[data-bi="0"] .uvz-h .uvz-r');
  T('5 · X estaba como se añadió: recuperar NO pregunta y copia la prescripción (3 × 10 con 2 × 20 kg)', w.__confirms.length == 0 && prescr(draftX()) == prescr(u4x) && draftX().e == X);
  T('5 · se avisa con una línea y hay cambios pendientes en el borrador (nada guardado todavía)', /Prescripción del .* recuperada/.test(txt('#msg')) && ev('aeSucio()') === true && J(planesU()) == snapU);
  T('5 · la sesión de origen no cambia', J(planesU().find(p => p.id == 'u4')) == J(P.find(p => p.id == 'u4')));
  T('5 · el ejercicio sigue desplegado y enseña ya el valor recuperado', !q('.bli[data-bi="0"] .bli-b').hidden && /2 × 20 kg/.test(q('.bli[data-bi="0"] .bli-b').innerHTML));
  clk('.bli[data-bi="0"] .uvz-h .uvz-r');
  T('5 · repetir con la misma prescripción no hace nada (aviso y sin pregunta)', /ya tiene esa prescripción/.test(txt('#msg')) && w.__confirms.length == 0);
  // con series personalizadas (la 2.ª fila) sobre un ejercicio ya escrito: pregunta
  clk('.bli[data-bi="0"] .uvz-l'); w.__ok = false; w.__confirms.length = 0;
  const antes = prescr(draftX()); clk('.bli[data-bi="0"] .uvz-f:nth-child(2) .uvz-r');
  T('5 · si el ejercicio ya tiene una prescripción escrita, PREGUNTA (con la actual y la que se va a recuperar)', w.__confirms.length == 1 && /2 × 20 kg/.test(w.__confirms[0]) && /4 series personalizadas/.test(w.__confirms[0]) && new RegExp(fc(dd(-20)).replace(/ /g, '\\s')).test(w.__confirms[0]));
  T('5 · y si se dice que no, no cambia NADA', prescr(draftX()) == antes);
  w.__ok = true; w.__confirms.length = 0; clk('.bli[data-bi="0"] .uvz-f:nth-child(2) .uvz-r');
  T('5 · al recuperar desde el desplegable, éste se cierra (los campos recuperados quedan a la vista)', q('.bli[data-bi="0"] .uvz-ls').hidden && q('.bli[data-bi="0"] .uvz-l').getAttribute('aria-expanded') == 'false');
  const u3x = P.find(p => p.id == 'u3').items[0];
  T('5 · si se dice que sí, recupera las 4 series personalizadas completas (nº de series, cada serie y la referencia del ejercicio)', w.__confirms.length == 1 && draftX().ser.length == 4 && J(draftX().ser) == J(u3x.ser) && draftX().sets == '4' && draftX().reps == '8' && draftX().load == '40 kg');
  T('5 · la copia es independiente del origen: cambiar una serie en el borrador no toca la sesión del historial', (ev('aed.draft.items[0].ser[1].reps="77"'), J(planesU().find(p => p.id == 'u3').items[0].ser) == J(u3x.ser)));
  ev('aed.draft.items[0].ser[1].reps="6"'); ev('render()');
  // lo recuperado se puede seguir editando y la edición protege como siempre
  T('5 · se queda en el borrador: cancelar deja la sesión EXACTAMENTE como estaba', (clk('[data-a=aecancel]'), J(planesU()) == snapU && ev('aed') === null));
  editar('p:ue'); exp(0); clk('.bli[data-bi="0"] .uvz-h .uvz-r'); clk('[data-a=aesave]');
  T('5 · y al guardar queda en la sesión (solo ese ejercicio cambia)', J(planesU().find(p => p.id == 'ue').items[0].load) == '"2 × 20 kg"' && J(planesU().find(p => p.id == 'ue').items[1]) == J(P.find(p => p.id == 'ue').items[1]) && J(planesU().filter(p => p.id != 'ue')) == J(P.filter(p => p.id != 'ue')));
  ev(`st.clients.find(x=>x.id=='ku').plans.find(p=>p.id=='ue').items=${J(P.find(p => p.id == 'ue').items)};save();render()`); reset();
  T('5 · (se restaura la sesión de prueba)', J(planesU()) == snapU);

  // ============ 6. El historial manda sobre la fecha del editor y excluye la sesión que se edita ============
  editar('p:u4'); exp(0);
  T('6 · editando u4 (mismo ejercicio X en 2 sitios): hay historial anterior a su fecha (u3 → «4 series personalizadas»)', txt('.bli[data-bi="0"] .uvz-h .uvz-t') == `Última vez · ${fc(dd(-20))} · 4 series personalizadas`);
  set('#aef', dd(-2)); exp(0);
  T('6 · al cambiar la fecha del editor a otra posterior, u4 NO se cuenta a sí misma (sigue saliendo u3)', txt('.bli[data-bi="0"] .uvz-h .uvz-t') == `Última vez · ${fc(dd(-20))} · 4 series personalizadas` && qa('.bli[data-bi="0"] .uvz-f').length == 3);
  set('#aef', dd(-31)); exp(0);
  T('6 · con una fecha anterior solo queda lo que hay antes: UNA prescripción → línea sin desplegable (y con su ↺)', txt('.bli[data-bi="0"] .uvz-h .uvz-t') == `Última vez · ${fc(dd(-40))} · 3 × 10 · 50 kg` && !q('.bli[data-bi="0"] .uvz-ls') && !q('.bli[data-bi="0"] .uvz-l[data-a=uvzab]') && !!q('.bli[data-bi="0"] .uvz-r'));
  set('#aef', dd(-50)); exp(0);
  T('6 · sin historial anterior a esa fecha desaparece por completo', !lin(0) && !q('.bli[data-bi="0"] [class*=uvz]'));
  clk('[data-a=aecancel]'); reset();
  T('6 · (cancelar deja todo igual)', J(planesU()) == snapU);

  // ============ 7. Sesión nueva (desde el calendario de la ficha) ============
  abreFicha('ku'); irF(dd(2)); clk('#ent-dia [data-a=entnueva]');
  ev(`blAnade(cur(),${J(X)},'')`); ev(`blAnade(cur(),${J(W)},'')`); ev('render()');
  const nueva = i => q(`.bli[data-bi="${i}"][data-bm="0"]`);
  clk('[data-a=bltog][data-i="0"][data-m="0"]'); clk('[data-a=bltog][data-i="1"][data-m="0"]');
  T('7 · en una sesión NUEVA también sale la línea (planificando ese día, para ese paciente) y solo donde hay historial', !!nueva(0).querySelector('.uvz') && /Última vez/.test(nueva(0).querySelector('.uvz-t').textContent) && !nueva(1).querySelector('.uvz'));
  T('7 · la sesión de HOY y la de HACE 10 días cuentan (es una fecha posterior a ambas); la futura (u7, +3 días) NO, ni la de ayer de OTRO paciente', /3 × 10 · 2 × 20 kg/.test(nueva(0).querySelector('.uvz-t').textContent) && !/100 kg|99 kg/.test(nueva(0).innerHTML));
  clk('[data-a=bltog][data-i="0"][data-m="0"]'); clk('[data-a=bltog][data-i="0"][data-m="0"]');
  w.__ok = true; w.__confirms.length = 0; clk('.bli[data-bi="0"][data-bm="0"] .uvz-h .uvz-r');
  T('7 · recuperar en la sesión nueva copia la prescripción al borrador (sin preguntar si el ejercicio estaba como se añadió)', w.__confirms.length == 0 && ev('cur().items[0].load') == '2 × 20 kg' && ev('cur().items[0].e') == X);
  T('7 · la sesión nueva sigue sin existir en los datos hasta guardar', J(planesU()) == snapU);
  clk('[data-a=sesno]'); reset();
  T('7 · descartarla no deja rastro', J(planesU()) == snapU && !ev('SES'));

  // ============ 8. Dónde NO se ofrece ============
  ev(`st.routines.unshift({id:'rux',name:'Rutina con X',items:[${J(it(X, { sets: 3, reps: '8', load: '60 kg' }))}]});st.active='rux';save()`);
  tab('rut'); ev('SES=null'); ev('render()');
  T('8 · «Mis rutinas» muestra el editor con el ejercicio X (el mismo que tiene historial) …', qa('.bli[data-bm="0"]').length >= 1 && !ev('SES'));
  clk('[data-a=bltog][data-i="0"][data-m="0"]');
  T('8 · … y NO ofrece «Última vez» (una rutina no es de ningún paciente ni de ninguna fecha)', !q('.uvz') && !q('.bli[data-bm="0"] .bli-b[hidden]') && /Carga/.test(txt('.bli[data-bm="0"] .bli-b')));
  ev(`st.routines=st.routines.filter(r=>r.id!='rux');st.active=st.routines[0]?st.routines[0].id:null;save()`);
  clk('[data-a=plsec][data-v=pl]'); clk('[data-a=plsabre]'); ev("PLU.ab['ts-x']=true;render()"); clk('.pls-d:nth-of-type(1) [data-a=plsedit]');
  T('8 · el editor de una sesión de PLANTILLA semanal (X, con historial en el paciente) se abre …', !!ev('aed&&aed.tpl') && qa('.bli[data-bm="1"]').length == 1);
  clk('[data-a=bltog][data-i="0"][data-m="1"]');
  T('8 · … y tampoco ofrece «Última vez» (las plantillas no son de ningún paciente)', !q('.uvz') && /Carga/.test(txt('.bli[data-bm="1"] .bli-b')));
  clk('[data-a=aecancel]'); reset();
  T('8 · (nada cambia en los datos del paciente)', J(planesU()) == snapU);

  // ============ 9. Una sola lectura del historial por pintado, no una por ejercicio ============
  ev('window.__nES=0;window.__oES=entSesiones;entSesiones=function(){window.__nES++;return window.__oES.apply(this,arguments)}');
  ev(`st.clients.find(x=>x.id=='ku').plans.push(${J(pl('ux', dd(4), 'Muchos', Array.from({ length: 12 }, (_, i) => it(ids[i % 8])), 1))});save();render()`);
  abreFicha('ku'); editar('p:ux'); ev('window.__nES=0'); ev('render()'); const n12 = ev('window.__nES');
  ev(`aed.draft.items=aed.draft.items.slice(0,2)`); ev('window.__nES=0'); ev('render()'); const n2 = ev('window.__nES');
  T('9 · el nº de lecturas del historial por pintado NO depende del nº de ejercicios (12 ejercicios = 2 ejercicios)', n12 == n2 && n12 > 0 && n12 <= 4);
  ev('entSesiones=window.__oES'); clk('[data-a=aecancel]'); reset();
  ev(`st.clients.find(x=>x.id=='ku').plans=st.clients.find(x=>x.id=='ku').plans.filter(p=>p.id!='ux');save();render()`);
  T('9 · (se quita la sesión de prueba)', J(planesU()) == snapU);

  // ============ 10. Sin efectos laterales ============
  T('10 · mirar y recuperar no creó claves nuevas en los datos (solo estructura de siempre)', ev("(()=>{const K=new Set();(function r(o){if(o&&typeof o=='object')for(const k in o){K.add(k);r(o[k])}})(st);return [...K].some(k=>/^uvz|^ultima/i.test(k))})()") === false);
  T('10 · los gestos de deslizar no se tocan: la línea no usa data-a de pestañas, volver ni selección', qa('[data-a^=uvz]').every(b => /^uvz(ab|rec)$/.test(b.dataset.a)));
  T('SIN ERRORES DE PÁGINA', errs.length == 0);
  if (errs.length) console.log(errs.slice(0, 5));
});
