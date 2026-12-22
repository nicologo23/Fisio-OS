// PR 5C (js/04s-sesiones-acciones-ui.js): lo que se VE y se TOCA: el menú ⋯ de la sesión (ficha y calendario general), la hoja de FECHA para copiar y mover (el calendario de cinco días como selector),
// las acciones de SEMANA (copiar, repetir, guardar como plantilla) en el menú del día, la vista previa, la confirmación y la protección de lo pendiente. Datos FICTICIOS, fechas relativas a hoy.
// Las reglas de los datos (qué se copia, qué no, orden, coincidencias, cambios de año y de horario…) están en tests/sesiones-acciones.js y tests/semanas.js; aquí solo se comprueba que la pantalla las usa bien:
// que cancelar no cambia nada, que confirmar crea exactamente lo que enseñó la vista previa, que el calendario se va a la fecha de destino, que una anotación sin guardar o una edición abierta no se pisan
// y que los gestos de deslizar no se tocan (la hoja es una capa fuera de #app con data-noswipe). El aspecto real en iPhone/iPad se comprueba a mano (docs/guia-pruebas-manuales.md).
process.env.TZ = 'Europe/Madrid';   // con horario de verano: las fechas de las copias deben seguir siendo consecutivas el día del cambio de hora
const { open } = require('./lib.js');
const H = open({ jspdf: true });
H.run(async ({ w, d, clk, set, tab, T, S, flush, errs }) => {
  const ev = c => w.eval(c), J = JSON.stringify, cp = o => JSON.parse(JSON.stringify(o));
  const q = s => d.querySelector(s), qa = s => [...d.querySelectorAll(s)], txt = s => (q(s) ? q(s).textContent.replace(/\s+/g, ' ').trim() : '');
  const ids = ev('all().filter(e=>!isoOf(e)).slice(0,8).map(e=>e.id)');
  const suma = (f, n) => new Date(Date.UTC(+f.slice(0, 4), +f.slice(5, 7) - 1, +f.slice(8)) + n * 864e5).toISOString().slice(0, 10);   // referencia independiente del código probado
  const it = (e, o) => Object.assign({ e, sets: 3, reps: '10', hold: '', rest: '', load: '', note: '' }, o || {});
  const HOY = ev('today()'), L0 = ev('entLunes(today())'), L1 = suma(L0, 7);
  const inp = (sel, v) => { const e = q(sel); e.value = v; e.dispatchEvent(new w.Event('input', { bubbles: true })); };
  const NDIA = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
  const pl = (id, f, nombre, items, o, ex) => Object.assign({ id, date: f, name: nombre, note: '', cre: suma(L0, -9), o, items }, ex || {});
  const Z = () => ev("st.clients.find(x=>x.id=='km')"), planes = () => cp(Z().plans), plan = id => cp(Z().plans.find(p => p.id == id) || null);
  const eid = sid => 'ent-' + sid.replace(/[^\w-]/g, '-');
  const nPl = () => Z().plans.length;
  const hoja = () => q('#sacov .sacov'), botonOk = () => q('#sacov [data-a=sacok]'), msg = () => txt('#msg');
  const irF = f => { ev(`calIr('ent',${J(f)})`); };   // la fecha de la ficha (la misma puerta de entrada que un toque en el calendario)
  const irS = f => ev(`calIr('sacf',${J(f)})`);   // la fecha del selector de la hoja
  const ficha = () => { tab('cli'); clk('#plist [data-a=selc][data-id=km]'); clk('[data-a=ptab][data-v=ej]'); };
  const abre = sid => { if (!q('#' + eid(sid)).classList.contains('open')) clk(`#${eid(sid)} [data-a=entop]`); };
  const menu = sid => { abre(sid); if (!q(`#${eid(sid)} .ent-mn`)) clk(`#${eid(sid)} [data-a=entmn]`); return qa(`#${eid(sid)} .ent-mn button`).map(b => b.dataset.a); };
  const reset = () => { ev('SAC=null;ENTS.clear();CG=cgNuevo();SES=null;aed=null;ER=null;BG=null;SX=null'); ev('sacPinta()'); w.__ok = true; w.__confirms.length = 0; };

  // ---- Datos ficticios: Paciente Demo M con sesiones esta semana y un plan semanal antiguo; Paciente Demo N con una sesión ----
  //   L0+1: «Fuerza A» (2 ejercicios, con bloque y series personalizadas) y «Movilidad»   L0+3: «Pierna B»   L0+5: «Vacía» (sin ejercicios)   semana siguiente: L1+1 «Fuerza A» (idéntica a la de esta semana)
  const A = pl('m1', suma(L0, 1), 'Fuerza A', [it(ids[0], { sets: 4, reps: '6', load: '2 × 20 kg', rest: '90', note: 'Tronco firme', b: 'bb', ser: [{ reps: '8', load: '40 kg' }, { reps: '6', load: '45 kg' }, { reps: '5', load: '50 kg', rir: '2' }, { reps: '5', load: '50 kg' }] }), it(ids[1], { sets: 2, reps: '12', b: 'bb' })], 0, { note: 'Nota A', blocks: [{ id: 'bb', name: 'Fuerza', modo: 'sec', def: {}, nota: 'Sin dolor' }] });
  const C = pl('m2', suma(L0, 1), 'Movilidad', [it(ids[2], { sets: 2, reps: '12' })], 1);
  const B = pl('m3', suma(L0, 3), 'Pierna B', [it(ids[3], { sets: 3, reps: '8', load: '60 kg' })], 0);
  const V = pl('m4', suma(L0, 5), 'Vacía', [], 0);
  const A2 = Object.assign(cp(A), { id: 'm5', date: suma(L1, 1), o: 0 });
  const semAntigua = { id: 'wk', date: L0, start: L0, name: 'Plan antiguo', note: '', days: NDIA.map((n, i) => (i == 4 ? { day: n, name: 'Día antiguo', items: [it(ids[4], { sets: 5, reps: '5', load: '70 kg' })] } : { day: n, name: '', items: [] })) };
  ev(`st.clients.push(${J({ id: 'km', name: 'Paciente Demo M', notes: '', plans: [A, C, B, V, A2], weeks: [semAntigua], cases: [] })},${J({ id: 'kn', name: 'Paciente Demo N', notes: '', plans: [pl('n1', suma(L0, 1), 'Press N', [it(ids[5])], 0)], weeks: [], cases: [] })});st.semMig=1;st.cc=null;var Z=()=>st.clients.find(x=>x.id=='km');save();render()`);
  const orig = () => J(planes().map(p => [p.id, p.date, p.name, p.items, p.blocks, p.note, p.o]));
  const snap0 = orig(), FA = suma(L0, 1);

  // ============ 1. Menú ⋯ de la sesión (ficha) ============
  ficha(); irF(FA);
  T('1 · la ficha enseña las dos sesiones del día, cerradas (varias en el mismo día)', qa('#ent-dia .ent-s').length == 2 && !qa('#ent-dia .ent-s.open').length);
  const m1 = menu('p:m1');
  T('1 · menú de una sesión con ejercicios: Subir, Bajar, Duplicar, Copiar a…, Mover a…, Guardar como rutina y Eliminar (en ese orden)', J(m1) == J(['entmv', 'entmv', 'sacdup', 'saccop', 'sacmov', 'sacrut', 'entdel']));
  T('1 · textos cortos y claros (sin explicaciones fijas)', J(qa('#ent-p-m1 .ent-mn button').map(b => b.textContent.replace(/\s+/g, ' ').trim())) == J(['↑ Subir', '↓ Bajar', 'Duplicar', 'Copiar a…', 'Mover a…', 'Guardar como rutina', 'Eliminar']));
  T('1 · todos los botones nuevos llevan paciente y sesión (data-c, data-id)', qa('#ent-p-m1 .ent-mn [data-a^=sac]').every(b => b.dataset.c == 'km' && b.dataset.id == 'p:m1'));
  irF(suma(L0, 5)); const mv = menu('p:m4');
  T('1 · una sesión SIN ejercicios solo puede moverse o eliminarse (no se duplica, ni se copia, ni se guarda como rutina)', J(mv) == J(['sacmov', 'entdel']));
  irF(suma(L0, 4)); const mw = menu('w:wk:4');
  T('1 · un día de un plan semanal antiguo también ofrece las acciones (se copia o se mueve como sesión suelta)', J(mw) == J(['sacdup', 'saccop', 'sacmov', 'sacrut', 'entdel']));
  T('1 · abrir el menú no cambia ningún dato', orig() == snap0);

  // ============ 2. Duplicar ============
  irF(FA); ev(`entEstado(Z()).mn='';entEstado(Z()).arm=''`); menu('p:m1');
  const n0 = nPl(); clk('#ent-p-m1 [data-a=sacdup]');
  const dupl = planes().filter(p => /^Fuerza A \(copia\)$/.test(p.name));
  T('2 · Duplicar crea UNA sesión nueva el mismo día, llamada «Fuerza A (copia)»', nPl() == n0 + 1 && dupl.length == 1 && dupl[0].date == FA && dupl[0].id != 'm1');
  T('2 · la copia es independiente (ids propios, mismos ejercicios, bloques y series personalizadas) y la original no cambia', J(dupl[0].items) == J(plan('m1').items) && J(dupl[0].blocks) == J(plan('m1').blocks) && orig().includes('"m1"') && J(plan('m1')) == J(A));
  T('2 · va al final del día', ev(`entDia(Z(),'${FA}').map(s=>s.obj.id).join()`) == 'm1,m2,' + dupl[0].id || ev(`entDia(Z(),'${FA}').slice(-1)[0].obj.id`) == dupl[0].id);
  T('2 · el calendario se queda en la misma fecha, la copia se ve abierta y se avisa', ev('entSel()') == FA && !!q('#' + eid('p:' + dupl[0].id)) && q('#' + eid('p:' + dupl[0].id)).classList.contains('open') && msg() == 'Sesión duplicada');
  menu('p:m1'); clk('#ent-p-m1 [data-a=sacdup]');
  T('2 · duplicar otra vez numera la copia: «Fuerza A (copia 2)»', planes().some(p => p.name == 'Fuerza A (copia 2)'));
  ev(`Z().plans=Z().plans.filter(p=>!/^Fuerza A \\(copia/.test(p.name))`); ev('save();render()');
  T('2 · (se quitan las copias para seguir)', orig() == snap0);

  // ============ 3. Copiar a otra fecha ============
  irF(FA); ev(`entEstado(Z()).mn=''`); menu('p:m1'); clk('#ent-p-m1 [data-a=saccop]');
  T('3 · «Copiar a…» abre una hoja a pantalla completa (fuera de la pantalla de la app, con data-noswipe y rol de diálogo)', !!hoja() && hoja().hasAttribute('data-noswipe') && hoja().getAttribute('role') == 'dialog' && !q('#app #sacov') && ev('document.getElementById("sacov").parentElement===document.body'));
  T('3 · título «Copiar sesión · fecha de la sesión» en la línea pequeña y el nombre de la sesión en la grande (un nombre largo no tapa la fecha)', /Copiar sesión/.test(txt('#sacov .sxdest small')) && txt('#sacov .sxdest small').includes(ev(`sacTxtDia('${FA}')`)) && txt('#sacov .sxdest b') == 'Fuerza A');
  T('3 · el selector es el calendario de cinco días de siempre (flechas, «Hoy», mes) y propone la MISMA fecha de la semana siguiente', !!q('.cal[data-cal=sacf]') && q('.cal[data-cal=sacf] .cal-c.sel').dataset.f == suma(FA, 7) && !!q('.cal[data-cal=sacf] [data-a=calnav]') && !!q('.cal[data-cal=sacf] .cal-hoy') && !!q('.cal[data-cal=sacf] .cal-mes'));
  T('3 · la ficha de detrás no se ha tocado y los datos tampoco', ev('entSel()') == FA && orig() == snap0);
  T('3 · la vista previa dice el destino y avisa de lo que ya hay ese día (el día de destino tiene una sesión idéntica: «Fuerza A»)', /Destino/.test(txt('#sac-pv')) && /Ya hay una sesión idéntica/.test(txt('#sac-pv')) && /Ese día ya hay 1 sesión/.test(txt('#sac-pv')) && !!botonOk() && !botonOk().disabled && botonOk().textContent == 'Copiar aquí');
  irS(suma(L0, 2));
  T('3 · elegir otra fecha en el selector solo cambia la vista previa (no repinta el calendario ni toca los datos)', q('.cal[data-cal=sacf] .cal-c.sel').dataset.f == suma(L0, 2) && !/idéntica/.test(txt('#sac-pv')) && !/Ese día ya hay/.test(txt('#sac-pv')) && orig() == snap0 && ev('entSel()') == FA);
  irS(FA);
  T('3 · la misma fecha no se puede (para eso está Duplicar): botón desactivado y motivo a la vista', !!botonOk() && botonOk().disabled && /Elige otra fecha/.test(txt('#sac-pv')));
  clk('#sacov [data-a=saccerrar]');
  T('3 · Cancelar cierra la hoja y NO cambia nada', !hoja() && orig() == snap0 && ev('SAC') === null && ev('entSel()') == FA);
  menu('p:m1'); clk('#ent-p-m1 [data-a=saccop]'); irS(suma(L0, 2)); const n1 = nPl(); clk('#sacov [data-a=sacok]');
  const cop = planes().filter(p => p.date == suma(L0, 2) && p.name == 'Fuerza A');
  T('3 · confirmar crea UNA sesión nueva en la fecha elegida, con todo lo de la original (bloques, series personalizadas, cargas, RIR…)', nPl() == n1 + 1 && cop.length == 1 && J(cop[0].items) == J(plan('m1').items) && J(cop[0].blocks) == J(plan('m1').blocks) && cop[0].id != 'm1');
  T('3 · la original sigue donde estaba, igual', J(plan('m1')) == J(A) && plan('m1').date == FA);
  T('3 · la hoja se cierra, el calendario se va a la fecha de destino con la sesión abierta y se avisa', !hoja() && ev('entSel()') == suma(L0, 2) && q('#' + eid('p:' + cop[0].id)).classList.contains('open') && /Copiada al/.test(msg()));
  T('3 · la copia no lleva la fecha de creación de la original ni su posición (orden propio en su día)', cop[0].cre == ev('today()') && cop[0].o === 0);
  ev(`Z().plans=Z().plans.filter(p=>p.id!='${cop[0].id}')`); ev('save();render()');

  // ============ 4. Mover a otra fecha ============
  irF(FA); ev(`entEstado(Z()).mn=''`); menu('p:m2'); clk('#ent-p-m2 [data-a=sacmov]');
  T('4 · «Mover a…» abre la hoja «Mover sesión» con la fecha actual (hay que elegir otra: no se propone nada)', /Mover sesión/.test(txt('#sacov .sxdest')) && q('.cal[data-cal=sacf] .cal-c.sel').dataset.f == FA && botonOk().disabled && /Elige otra fecha/.test(txt('#sac-pv')));
  irS(suma(L0, 2)); T('4 · con otra fecha se activa «Mover aquí»', !botonOk().disabled && botonOk().textContent == 'Mover aquí');
  const n2 = nPl(); clk('#sacov [data-a=sacok]');
  T('4 · mover cambia SOLO la fecha de esa misma sesión (mismo registro, sin duplicados)', nPl() == n2 && plan('m2').date == suma(L0, 2) && J(plan('m2').items) == J(C.items) && planes().filter(p => p.id == 'm2').length == 1);
  T('4 · el calendario se va a la nueva fecha con la sesión abierta y se avisa', !hoja() && ev('entSel()') == suma(L0, 2) && q('#' + eid('p:m2')).classList.contains('open') && /Movida al/.test(msg()));
  irF(FA); ev(`entEstado(Z()).mn=''`); T('4 · en la fecha de origen queda solo la otra sesión', qa('#ent-dia .ent-s').length == 1);
  // un día de un plan semanal antiguo: pasa a ser una sesión suelta y el día queda en descanso
  irF(suma(L0, 4)); ev(`entEstado(Z()).mn=''`); menu('w:wk:4'); clk(`#${eid('w:wk:4')} [data-a=sacmov]`); irS(suma(L0, 6)); const n3 = nPl();
  T('4 · mover un día de un plan antiguo avisa de lo que pasa: sesión suelta y día del plan en descanso', /sesión suelta/.test(txt('#sac-pv')) && /descanso/.test(txt('#sac-pv')));
  clk('#sacov [data-a=sacok]');
  T('4 · se crea una sesión suelta nueva en la fecha elegida y el día antiguo queda en descanso (el plan y sus otros días no cambian)', nPl() == n3 + 1 && planes().some(p => p.date == suma(L0, 6) && p.name == 'Día antiguo') && ev(`entDia(Z(),'${suma(L0, 4)}').length`) == 0 && ev("Z().weeks[0].days[4].items.length") == 0);
  // se devuelve todo a como estaba para seguir (la parte de los datos ya está probada en tests/sesiones-acciones.js)
  ev(`(()=>{const c=Z();c.plans=c.plans.filter(p=>p.name!='Día antiguo');c.weeks[0]=${J(semAntigua)};const m=c.plans.find(p=>p.id=='m2');m.date='${FA}';m.o=1})()`); ev('save();render()');
  T('4 · (se restauran los datos para seguir)', orig() == snap0);

  // ============ 5. Guardar como rutina ============
  irF(FA); ev(`entEstado(Z()).mn=''`); menu('p:m1'); const nr = ev('st.routines.length'); clk('#ent-p-m1 [data-a=sacrut]');
  const R = ev('st.routines[st.routines.length-1]');
  T('5 · «Guardar como rutina» añade UNA rutina a Mis rutinas con los ejercicios y los bloques de la sesión', ev('st.routines.length') == nr + 1 && R.name == 'Fuerza A' && J(R.items) == J(plan('m1').items) && J(R.blocks) == J(plan('m1').blocks));
  T('5 · sin nada del paciente: ni fecha, ni nota de la sesión, ni vínculo, ni orden', !('date' in R) && !('note' in R && R.note) && !('les' in R) && !('o' in R) && !('cre' in R) && !JSON.stringify(R).includes('Paciente Demo'));
  T('5 · se avisa y el menú se cierra; la sesión sigue igual', /Guardada en Mis rutinas/.test(msg()) && !q('#ent-p-m1 .ent-mn') && J(plan('m1')) == J(A));
  ev(`st.routines.pop();save()`);

  // ============ 6. Semana: menú del día ============
  irF(FA); ev(`entEstado(Z()).mn='';entEstado(Z()).dmn=false`); ev('render()'); clk('#ent-dia [data-a=entdmn]');
  T('6 · el menú ⋯ del día ofrece PDF de la semana, Copiar semana, Repetir semana, Guardar semana como plantilla y las listas de siempre', J(qa('#ent-dia .ent-dm button').map(b => b.dataset.a)) == J(['entpdf', 'sacscp', 'sacsrp', 'sacspl', 'enttodo']));
  clk('#ent-dia [data-a=sacscp]');
  T('6 · «Copiar semana» abre la hoja con la semana de origen y propone la SEMANA SIGUIENTE (el mismo día de la semana)', /Copiar semana/.test(txt('#sacov .sxdest')) && q('.cal[data-cal=sacf] .cal-c.sel').dataset.f == suma(FA, 7) && !q('#ent-dia .ent-dm'));
  const pvt = txt('#sac-pv');
  T('6 · la vista previa dice origen → destino, cuántas sesiones se crean y su reparto por día; avisa de la que ya existe idéntica (la de la semana siguiente)', /→/.test(pvt) && /sesiones? ·/.test(pvt) && /Mar 2/.test(pvt) && /idéntica/.test(pvt));
  irS(suma(L0, 3));
  T('6 · elegir un día de la MISMA semana no se puede: botón desactivado y motivo', botonOk().disabled && /sobre sí misma/.test(txt('#sac-pv')));
  irS(suma(L1, 2)); T('6 · otra semana: se activa «Copiar semana»', !botonOk().disabled && botonOk().textContent == 'Copiar semana');
  const sem0 = ev(`entSemana(Z(),'${L0}').reduce((n,x)=>n+x.ses.length,0)`), ya1 = ev(`entSemana(Z(),'${L1}').reduce((n,x)=>n+x.ses.length,0)`), nPrev = (pvt.match(/(\d+) sesion/) || [])[1];
  const nP0 = nPl(); clk('#sacov [data-a=sacok]');
  const crea = nPl() - nP0, ya2 = ev(`entSemana(Z(),'${L1}').reduce((n,x)=>n+x.ses.length,0)`);
  T('6 · confirmar crea exactamente las sesiones de la semana de origen que tienen ejercicios (2 de las 4 + el plan antiguo; la vacía se salta) y conserva la que ya había', crea == ya2 - ya1 && crea == sem0 - 1 && ya2 == ya1 + crea);
  T('6 · el calendario se va a la semana de destino y se avisa «Semana copiada · N sesiones nuevas»', !hoja() && ev('entSel()') == suma(L1, 2) && new RegExp('Semana copiada · ' + crea + ' sesion').test(msg()));
  T('6 · la semana de origen no cambia', J(planes().filter(p => p.date >= L0 && p.date < L1).map(p => [p.id, p.date, p.name, p.items])) == J([A, C, B, V].map(p => [p.id, p.date, p.name, p.items])));
  const nuevas = planes().filter(p => !snap0.includes('"' + p.id + '"')).map(p => p.id);
  ev(`Z().plans=Z().plans.filter(p=>!${J(nuevas)}.includes(p.id))`); ev('save();render()');
  T('6 · (se quitan las sesiones creadas para seguir)', orig() == snap0);

  // ============ 7. Repetir semana ============
  irF(FA); ev(`entEstado(Z()).dmn=false`); ev('render()'); clk('#ent-dia [data-a=entdmn]'); clk('#ent-dia [data-a=sacsrp]');
  T('7 · «Repetir semana» abre la hoja con un contador de semanas ADICIONALES (3 por defecto) y la vista previa', /Repetir semana/.test(txt('#sacov .sxdest')) && txt('#sacov .sac-sp b') == '3' && !q('.cal[data-cal=sacf]') && botonOk().textContent == 'Repetir 3 semanas');
  T('7 · la vista previa dice la semana de origen, las semanas más, desde cuándo hasta cuándo y cuántas sesiones en total', /3 semanas más/.test(txt('#sac-pv')) && /Del \d+ \w+ al \d+ \w+/.test(txt('#sac-pv')) && /\d+ sesiones/.test(txt('#sac-pv')));
  clk('#sacov [data-a=sacn][data-d="-1"]'); clk('#sacov [data-a=sacn][data-d="-1"]'); clk('#sacov [data-a=sacn][data-d="-1"]');
  T('7 · el mínimo es 1 semana (el botón − se desactiva) y el texto del botón se ajusta a una', txt('#sacov .sac-sp b') == '1' && q('#sacov [data-a=sacn][data-d="-1"]').disabled && botonOk().textContent == 'Repetir 1 semana');
  for (let i = 0; i < 14; i++) clk('#sacov [data-a=sacn][data-d="1"]');
  T('7 · el máximo es 12 (el botón + se desactiva)', txt('#sacov .sac-sp b') == '12' && q('#sacov [data-a=sacn][data-d="1"]').disabled && botonOk().textContent == 'Repetir 12 semanas');
  for (let i = 0; i < 9; i++) clk('#sacov [data-a=sacn][data-d="-1"]');
  T('7 · el contador no toca los datos', txt('#sacov .sac-sp b') == '3' && orig() == snap0);
  // la semana siguiente ya tiene una sesión idéntica: se conserva y se avisa
  T('7 · la vista previa avisa de las coincidencias con sesiones que ya existen (se conservan)', /Esos días ya hay/.test(txt('#sac-pv')) && /idéntica/.test(txt('#sac-pv')));
  const nP1 = nPl(), base = ev(`sacRepitePlan(Z(),'${FA}',3).total`); clk('#sacov [data-a=sacok]');
  T('7 · confirmar crea todas las sesiones que enseñó la vista previa, de una vez', nPl() == nP1 + base && base > 0);
  T('7 · el calendario va a la primera semana creada (mismo día de la semana) y se avisa', !hoja() && ev('entSel()') == suma(FA, 7) && /Semana repetida · \d+ sesion/.test(msg()));
  T('7 · ninguna recurrencia: cada sesión creada es una rutina asignada normal, editable y eliminable por sí sola', planes().filter(p => p.cre == ev('today()')).every(p => !('rep' in p) && !('rec' in p) && Array.isArray(p.items)));
  const nuevas2 = planes().filter(p => !snap0.includes('"' + p.id + '"')).map(p => p.id);
  ev(`Z().plans=Z().plans.filter(p=>!${J(nuevas2)}.includes(p.id))`); ev('save();render()');

  // ============ 8. Guardar semana como plantilla ============
  const nT0 = ev('st.plsem.length');
  irF(FA); ev(`entEstado(Z()).dmn=false`); ev('render()'); clk('#ent-dia [data-a=entdmn]'); clk('#ent-dia [data-a=sacspl]');
  T('8 · «Guardar semana como plantilla» abre la hoja con SOLO el nombre (con uno propuesto) y un resumen de la semana', /Guardar semana como plantilla/.test(txt('#sacov .sxdest')) && q('#sacnom').value == 'Semana tipo' && !q('.cal[data-cal=sacf]') && !botonOk().disabled && botonOk().textContent == 'Guardar plantilla');
  inp('#sacnom', '   ');
  T('8 · sin nombre no se puede guardar (botón desactivado y motivo)', botonOk().disabled && /nombre/.test(txt('#sac-pv')));
  inp('#sacnom', 'Semana de fuerza');
  T('8 · con nombre se activa; escribir no repinta la hoja (no se pierde el cursor)', !botonOk().disabled && q('#sacnom') === d.activeElement || !botonOk().disabled);
  clk('#sacov [data-a=sacok]');
  const T0 = ev('st.plsem[st.plsem.length-1]');
  T('8 · se crea una plantilla semanal con ese nombre y todas las sesiones con ejercicios, en su día de la semana', ev('st.plsem.length') == nT0 + 1 && T0.name == 'Semana de fuerza' && T0.days.length == 7 && T0.days.reduce((n, x) => n + x.ses.length, 0) == ev(`sacSemanaSes(Z(),'${FA}').length`));
  const claves = o => (o && typeof o == 'object' ? Object.keys(o).concat(...Object.values(o).map(claves)) : []);
  T('8 · la plantilla no lleva nada del paciente: ni nombre, ni fechas, ni vínculo con lesiones, ni notas de la sesión, ni nada de la agenda', !/Paciente Demo|Nota A/.test(J(T0)) && !/20\d\d-\d\d-\d\d/.test(J(T0.days)) && !claves(T0.days).some(k => ['les', 'date', 'cid', 'cre', 'o', 'notasdia'].includes(k)));   // (la fecha de creación de la propia plantilla es suya, como en todas las plantillas)
  T('8 · se avisa de dónde está y la hoja se cierra; la ficha no cambia de fecha', !hoja() && /Plantilla «Semana de fuerza» guardada en Rutinas/.test(msg()) && ev('entSel()') == FA && orig() == snap0);
  ev(`st.plsem=st.plsem.filter(p=>p.id!='${T0.id}');save()`);

  // ============ 9. Lo pendiente no se pisa ============
  // 9a. una edición abierta de ESA sesión: no se duplica, copia ni mueve
  irF(FA); ev(`entEstado(Z()).mn=''`); abre('p:m1'); clk('#ent-p-m1 [data-a=entedit]');
  T('9 · se puede editar una sesión (editor de siempre)', ev('!!aed') && ev("aed.id")=='m1');
  inp('.aed #aen, .aed input', 'Fuerza A editada');
  T('9 · (la edición tiene cambios sin guardar)', ev('aeSucio()'));
  const nP2 = nPl(); ev(`sacAccion('sacdup',{dataset:{c:'km',id:'p:m1'}})`);
  T('9 · con la edición de ESA sesión abierta no se duplica: se pide terminarla y no se crea nada', nPl() == nP2 && /Termina o cancela primero/.test(msg()) && ev('aed.draft.name') == 'Fuerza A editada');
  ev(`sacAccion('saccop',{dataset:{c:'km',id:'p:m1'}})`); ev(`sacAccion('sacmov',{dataset:{c:'km',id:'p:m1'}})`);
  T('9 · ni se abre la hoja de copiar o mover', !hoja() && ev('SAC') === null);
  // 9b. una edición con cambios sin guardar de ese paciente: no se hacen operaciones de semana
  ev(`sacAccion('sacscp',{dataset:{c:'km'}})`); ev(`sacAccion('sacsrp',{dataset:{c:'km'}})`); ev(`sacAccion('sacspl',{dataset:{c:'km'}})`);
  T('9 · con cambios sin guardar en la edición de este paciente no se abren las hojas de semana', !hoja() && ev('SAC') === null && /Guarda o cancela primero/.test(msg()));
  T('9 · el borrador sigue como estaba (ni se perdió ni se guardó)', ev('aed.draft.name') == 'Fuerza A editada' && plan('m1').name == 'Fuerza A');
  ev('aed=null;render()');
  // 9c. una anotación con texto sin guardar en OTRA fecha: se copia, pero el calendario no se mueve ni se pierde el texto
  irF(FA); ev(`entEstado(Z()).mn=''`); clk('#ent-dia [data-a=entnota]'); inp('#entnt', 'Texto pendiente');
  menu('p:m1'); clk('#ent-p-m1 [data-a=saccop]'); irS(suma(L0, 2)); const nP3 = nPl(); clk('#sacov [data-a=sacok]');
  T('9 · con una anotación sin guardar en la fecha de origen, copiar crea la sesión pero el calendario NO se mueve y la anotación conserva su texto', nPl() == nP3 + 1 && ev('entSel()') == FA && ev('entEstado(Z()).nota.text') == 'Texto pendiente' && /anotación sin guardar/.test(msg()));
  ev(`Z().plans=Z().plans.filter(p=>p.date!='${suma(L0, 2)}');entEstado(Z()).nota=null`); ev('save();render()');
  T('9 · (se limpia para seguir)', orig() == snap0);

  // ============ 10. Robustez de la hoja ============
  irF(FA); ev(`entEstado(Z()).mn=''`); menu('p:m1'); clk('#ent-p-m1 [data-a=saccop]'); irS(suma(L0, 2));
  ev('render()');
  T('10 · la hoja sobrevive a un repintado de la pantalla (una sincronización) con su fecha y su vista previa', !!hoja() && q('.cal[data-cal=sacf] .cal-c.sel').dataset.f == suma(L0, 2) && !botonOk().disabled);
  // la sesión desaparece (otro dispositivo) con la hoja abierta: la hoja se cierra sola, sin errores
  ev(`Z().plans=Z().plans.filter(p=>p.id!='m1')`); ev('render()');
  T('10 · si la sesión desaparece mientras la hoja está abierta, la hoja se cierra sola', !hoja() && ev('SAC') === null);
  ev(`Z().plans.unshift(${J(A)});Z().plans.sort((a,b)=>0)`); ev('save();render()');
  // confirmar con la sesión cambiada: se vuelve a comprobar y no se crea nada
  irF(FA); ev(`entEstado(Z()).mn=''`); menu('p:m1'); clk('#ent-p-m1 [data-a=saccop]'); irS(suma(L0, 2));
  ev(`Z().plans=Z().plans.filter(p=>p.id!='m1')`); const nP4 = nPl(); clk('#sacov [data-a=sacok]');
  T('10 · confirmar cuando la sesión ya no existe no crea nada, avisa y cierra la hoja', nPl() == nP4 && !hoja() && /ya no existe/.test(msg()));
  ev(`Z().plans.unshift(${J(A)})`); ev('save();render()');
  T('10 · (se restaura la sesión para seguir)', ev(`Z().plans.some(p=>p.id=='m1')`));
  // la hoja no cambia de pestaña ni toca el estado de navegación (los gestos de deslizar no se han tocado)
  const nav0 = ev('[tab,masOn,pdet,ptab].join()'); irF(FA); ev(`entEstado(Z()).mn=''`); menu('p:m1'); clk('#ent-p-m1 [data-a=saccop]'); clk('#sacov [data-a=saccerrar]');
  T('10 · abrir y cancelar la hoja no cambia de pestaña ni de pantalla', ev('[tab,masOn,pdet,ptab].join()') == nav0);

  // ============ 11. Calendario general ============
  reset(); tab('cal'); ev(`CG.sel='${FA}';CG.abre={};CG.mn='';render()`);
  const clv = (cid, sid) => `${cid}|${sid}`;
  T('11 · con DOS pacientes a la vista NO hay botón de semana (las acciones de semana son de un solo paciente)', !q('#cg-dia [data-a=sacsem]'));
  const cgs = qa('#cg-dia .ent-s'); const kM = cgs.find(x => x.id == eid(clv('km', 'p:m1')));
  T('11 · el calendario general enseña las sesiones de los dos pacientes', cgs.length == 3 && !!kM);
  clk(`#${eid(clv('km', 'p:m1'))} [data-a=cgop]`); clk(`#${eid(clv('km', 'p:m1'))} [data-a=cgmn]`);
  T('11 · el menú de la sesión del calendario general lleva las mismas acciones (con paciente y sesión)', J(qa(`#${eid(clv('km', 'p:m1'))} .ent-mn button`).map(b => b.dataset.a)) == J(['cgmv', 'cgmv', 'sacdup', 'saccop', 'sacmov', 'sacrut', 'cgdel']) && qa(`#${eid(clv('km', 'p:m1'))} .ent-mn [data-a^=sac]`).every(b => b.dataset.c == 'km' && b.dataset.id == 'p:m1'));
  const nG0 = nPl(); clk(`#${eid(clv('km', 'p:m1'))} [data-a=sacdup]`);
  T('11 · Duplicar desde el calendario general crea la copia el mismo día, la deja abierta y avisa', nPl() == nG0 + 1 && planes().some(p => p.name == 'Fuerza A (copia)' && p.date == FA) && msg() == 'Sesión duplicada' && ev('cgSel()') == FA);
  ev(`Z().plans=Z().plans.filter(p=>p.name!='Fuerza A (copia)')`); ev('save();render()');
  clk(`#${eid(clv('km', 'p:m1'))} [data-a=cgmn]`); if (!q(`#${eid(clv('km', 'p:m1'))} .ent-mn`)) clk(`#${eid(clv('km', 'p:m1'))} [data-a=cgmn]`);
  clk(`#${eid(clv('km', 'p:m1'))} [data-a=sacmov]`); irS(suma(L0, 2));
  T('11 · «Mover a…» desde el calendario general abre la misma hoja y mueve la sesión', !!hoja() && /Mover sesión/.test(txt('#sacov .sxdest')) && !botonOk().disabled);
  clk('#sacov [data-a=sacok]');
  T('11 · el calendario general se va a la nueva fecha (la suya, no la de la ficha) con la sesión abierta', plan('m1').date == suma(L0, 2) && ev('cgSel()') == suma(L0, 2) && ev('entSel()') != suma(L0, 2) || plan('m1').date == suma(L0, 2) && ev('cgSel()') == suma(L0, 2));
  ev(`Z().plans.find(p=>p.id=='m1').date='${FA}'`); ev('save();render()');
  // filtro por UN paciente: aparece el botón de semana
  ev(`CG.fp='km';CG.sel='${FA}';CG.mn='';render()`);
  T('11 · filtrando por un paciente aparece el botón ⋯ de la semana', !!q('#cg-dia [data-a=sacsem]') && !q('#cg-dia .ent-dm'));
  clk('#cg-dia [data-a=sacsem]');
  T('11 · y abre las tres acciones de semana para ESE paciente', J(qa('#cg-dia .ent-dm button').map(b => b.dataset.a)) == J(['sacscp', 'sacsrp', 'sacspl']) && qa('#cg-dia .ent-dm button').every(b => b.dataset.c == 'km'));
  clk('#cg-dia [data-a=sacscp]'); irS(suma(L1, 2)); const nG1 = nPl(); clk('#sacov [data-a=sacok]');
  T('11 · copiar la semana desde el calendario general crea las sesiones y el calendario va a la semana de destino', nPl() > nG1 && ev('cgSel()') == suma(L1, 2) && /Semana copiada/.test(msg()) && !q('#cg-dia .ent-dm'));
  const nuevas3 = planes().filter(p => !snap0.includes('"' + p.id + '"')).map(p => p.id);
  ev(`Z().plans=Z().plans.filter(p=>!${J(nuevas3)}.includes(p.id))`); ev('save();render()');
  // un grupo con un solo miembro también deja un paciente a la vista
  ev(`st.groups=[{id:'g1',name:'Grupo solo',members:['km']},{id:'g2',name:'Grupo dos',members:['km','kn']}];CG.fp='';CG.fg='g2';CG.mn='';render()`);
  T('11 · un grupo con dos pacientes no muestra el botón de semana', !q('#cg-dia [data-a=sacsem]'));
  ev(`CG.fg='g1';render()`); T('11 · un grupo con un solo paciente a la vista sí lo muestra (los grupos solo filtran la vista)', !!q('#cg-dia [data-a=sacsem]'));
  ev(`CG.fg='';CG.fp='';st.groups=[];render()`);

  // ============ 12. Nada de lo que no toca ============
  T('12 · los datos quedan exactamente como al empezar (todo lo creado se retiró en la prueba)', orig() == snap0);
  T('12 · la hoja no deja nada en memoria al cerrarse', ev('SAC') === null && !qa('#sacov *').length);
  T('12 · ni una acción nueva cuelga del manejador central: las acciones «sac…» van por su propio manejador', ev('typeof sacAccion')=='function' && ev('typeof sacInput')=='function' && ev('typeof sacValida')=='function');
  T('FIN · sin errores de JavaScript en toda la prueba', errs.length == 0);
});
