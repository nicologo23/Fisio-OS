// PR 5C (js/04r-sesiones-acciones.js): operaciones sobre UNA sesión ya planificada (duplicar, copiar a otra fecha, mover, guardar como rutina) y vínculo con una lesión (datos puros).
// Datos FICTICIOS. Las semanas están en tests/semanas.js; las pantallas, en tests/sesiones-menu.js.
// Cubre: copia profunda e independiente (ninguna referencia compartida), id propio, orden al final del día, nada se sobrescribe, avisos de duplicado accidental, misma fecha / fecha no válida / sin ejercicios,
// mover = mismo registro (sin duplicados), días de planes semanales antiguos (pasan a sesión suelta y el día queda en descanso), guardar como rutina (sin nada del paciente, con las indicaciones),
// cambio de mes y de año, sesiones del mismo día, y el vínculo con una lesión (poner, quitar, lesión borrada = sin vincular sin reescribir nada, las copias del mismo paciente lo conservan, rutinas y plantillas nunca lo llevan).
process.env.TZ = 'Europe/Madrid';   // con horario de verano: las fechas de las copias deben seguir siendo consecutivas el día del cambio de hora
const { open } = require('./lib.js');
const H = open({ jspdf: true });
H.run(async ({ w, d, clk, set, tab, T, S, flush, errs }) => {
  const ev = c => w.eval(c), J = JSON.stringify, cp = o => JSON.parse(JSON.stringify(o));
  const ids = ev('all().filter(e=>!isoOf(e)).slice(0,6).map(e=>e.id)'), HOY = ev('today()');
  const suma = (f, n) => new Date(Date.UTC(+f.slice(0, 4), +f.slice(5, 7) - 1, +f.slice(8)) + n * 864e5).toISOString().slice(0, 10);
  const it = (e, o) => Object.assign({ e, sets: 3, reps: '10', hold: '', rest: '', load: '', note: '' }, o || {});
  const Z = () => ev("st.clients.find(x=>x.id=='kz')"), planes = () => cp(Z().plans), ses = f => cp(ev(`entDia(Z(),'${f}').map(s=>({id:s.id,k:s.k,nombre:s.nombre,orden:s.orden}))`));
  const F = n => suma(HOY, n);
  const A = { id: 'pa', date: F(3), name: 'Pierna A', note: 'Nota de la sesión A', cre: F(-2), o: 0, les: 'fz1', items: [it(ids[2], { sets: 2, reps: '12' }), it(ids[0], { sets: 4, reps: '6', load: '2 × 20 kg', rest: '90', note: 'Control del tronco', b: 'b1', rpe: '7', tempo: '3-0-1-0' }), it(ids[1], { sets: 3, reps: '8-10', load: '60 kg', b: 'b1', ser: [{ reps: '10', load: '50 kg' }, { reps: '8', load: '55 kg' }, { reps: '6', load: '60 kg', rir: '2' }] })], blocks: [{ id: 'b1', name: 'Fuerza', modo: 'sec', def: {}, nota: 'Sin dolor' }] };
  ev(`st.clients.push(${J({ id: 'kz', name: 'Paciente Demo Z', notes: '', plans: [A], weeks: [], cases: [{ id: 'fz1', name: 'Esguince tobillo dcho', status: 'Activa', opened: F(-30), zones: [], entries: [] }, { id: 'fz2', name: 'Tendinopatía rotuliana', status: 'Alta', opened: F(-200), closed: F(-100), zones: [], entries: [] }] })});var Z=()=>st.clients.find(x=>x.id=='kz')`);
  ev('blNormaliza(Z().plans[0])'); const A0 = cp(planes()[0]);

  // ============ 1. Duplicar ============
  const r1 = ev("sacDuplica(Z(),'p:pa')"), P1 = planes();
  T('1 · duplicar crea UNA sesión nueva (la original sigue ahí)', P1.length == 2 && P1.some(p => p.id == 'pa') && !!r1 && r1.id != 'pa');
  const cop = P1.find(p => p.id == r1.id);
  T('1 · la copia queda el MISMO día, con «(copia)» y a continuación de la original (orden al final del día)', cop.date == A.date && cop.name == 'Pierna A (copia)' && cop.o == 1 && J(ses(A.date).map(s => s.nombre)) == J(['Pierna A', 'Pierna A (copia)']));
  T('1 · misma prescripción completa: bloques, indicaciones, series personalizadas, cargas con implementos, RPE, tempo', J(cop.items) == J(A0.items) && J(cop.blocks) == J(A0.blocks));
  T('1 · del mismo paciente: conserva la nota general y el vínculo con la lesión; fecha de creación = hoy', cop.note == 'Nota de la sesión A' && cop.les == 'fz1' && cop.cre == HOY);
  ev("Z().plans.find(p=>p.id=='" + r1.id + "').items[1].load='99 kg';Z().plans.find(p=>p.id=='" + r1.id + "').items[2].ser[0].reps='1';Z().plans.find(p=>p.id=='" + r1.id + "').blocks[0].nota='otra'");
  T('1 · independiente: cambiar la copia (carga, serie personalizada, bloque) no toca la original', J(planes().find(p => p.id == 'pa')) == J(A0));
  ev("Z().plans.find(p=>p.id=='pa').items[0].reps='20';Z().plans.find(p=>p.id=='pa').blocks[0].name='Cambiado'");
  T('1 · y al revés: cambiar la original no toca la copia', planes().find(p => p.id == r1.id).items[0].reps == '12' && planes().find(p => p.id == r1.id).blocks[0].name == 'Fuerza');
  ev("Z().plans.find(p=>p.id=='pa').items[0].reps='12';Z().plans.find(p=>p.id=='pa').blocks[0].name='Fuerza'");
  const r1b = ev("sacDuplica(Z(),'p:" + r1.id + "')");
  T('1 · duplicar una copia: «(copia 2)» (sin acumular «(copia) (copia)») y la siguiente «(copia 3)»', r1b.name == 'Pierna A (copia 2)' && ev("sacDuplica(Z(),'p:" + r1b.id + "')").name == 'Pierna A (copia 3)');
  T('1 · duplicar otra vez la ORIGINAL toma el primer nombre libre de ese día (nunca dos sesiones con el mismo nombre)', ev("sacDuplica(Z(),'p:pa')").name == 'Pierna A (copia 4)' && new Set(ev("entDia(Z(),'" + A.date + "').map(s=>s.nombre)")).size == ev("entDia(Z(),'" + A.date + "').length"));
  T('1 · ids siempre nuevos y distintos', new Set(planes().map(p => p.id)).size == planes().length);
  ev("Z().plans=Z().plans.filter(p=>p.id=='pa')");
  T('1 · una sesión que no existe (o una sin ejercicios) no crea nada', ev("sacDuplica(Z(),'p:no-existe')") === null && ev("sacDuplica(Z(),'w:nada:0')") === null && planes().length == 1);
  ev("Z().plans.push({id:'pv',date:'" + F(3) + "',name:'Vacía',note:'',o:1,items:[]})");
  T('1 · sin ejercicios no se duplica', ev("sacDuplica(Z(),'p:pv')") === null && planes().length == 2);
  ev("Z().plans=Z().plans.filter(p=>p.id!='pv')");

  // ============ 2. Copiar a otra fecha ============
  const D1 = F(10), D2 = F(11);
  const pl = ev(`sacCopiaPlan(Z(),'p:pa','${D1}')`);
  T('2 · comprobación previa: fecha libre → ok, sin sesiones ese día ni idénticas', pl.ok === true && pl.ya == 0 && pl.igual === false);
  T('2 · comprobar NO escribe nada', planes().length == 1);
  const c1 = ev(`sacCopia(Z(),'p:pa','${D1}')`);
  T('2 · copiar crea una sesión independiente en la otra fecha, con el MISMO nombre (no «(copia)») y todo su contenido', !!c1 && c1.date == D1 && c1.name == 'Pierna A' && c1.id != 'pa' && J(c1.items) == J(A0.items) && J(c1.blocks) == J(A0.blocks) && c1.note == A0.note && c1.les == 'fz1' && c1.o == 0);
  T('2 · la original no se mueve ni cambia', J(planes().find(p => p.id == 'pa')) == J(A0) && planes().length == 2);
  const pl2 = ev(`sacCopiaPlan(Z(),'p:pa','${D1}')`);
  T('2 · copiar OTRA vez a esa fecha avisa de que ya hay una sesión idéntica (ya = 1, igual)', pl2.ok === true && pl2.ya == 1 && pl2.igual === true);
  const c2 = ev(`sacCopia(Z(),'p:pa','${D1}')`);
  T('2 · el aviso no impide copiarla (la decisión es de quien lo pide): queda a continuación y las que había se conservan', c2.o == 1 && J(ses(D1).map(s => s.id)) == J(['p:' + c1.id, 'p:' + c2.id]) && planes().length == 3);
  ev("Z().plans.push({id:'po',date:'" + D2 + "',name:'Otra distinta',note:'',o:5,items:[" + J(it(ids[3])) + "]})");
  const pl3 = ev(`sacCopiaPlan(Z(),'p:pa','${D2}')`), c3 = ev(`sacCopia(Z(),'p:pa','${D2}')`);
  T('2 · en un día con otra sesión DISTINTA: se avisa de que ya hay una (ya = 1) pero no de duplicado, y la nueva va DESPUÉS (también con huecos en el orden)', pl3.ya == 1 && pl3.igual === false && c3.o == 6 && ses(D2)[1].id == 'p:' + c3.id);
  ev("Z().plans=Z().plans.filter(p=>p.id=='pa'||p.id=='po')");
  T('2 · misma fecha → no ok (se pide usar Duplicar); fecha no válida o vacía → no ok', ev(`sacCopiaPlan(Z(),'p:pa','${A.date}')`).ok === false && /Duplicar/.test(ev(`sacCopiaPlan(Z(),'p:pa','${A.date}')`).motivo) && ev("sacCopiaPlan(Z(),'p:pa','')").ok === false && ev("sacCopiaPlan(Z(),'p:pa','2026-13-45')").ok === false);
  T('2 · una sesión que no existe, o sin ejercicios, no se copia (y no se crea nada)', ev(`sacCopia(Z(),'p:x','${D1}')`) === null && ev(`sacCopia(Z(),'p:pa','nope')`) === null && planes().length == 2);
  ev("Z().plans.find(p=>p.id=='po').items=[]");
  T('2 · una sesión sin ejercicios no se copia', ev(`sacCopiaPlan(Z(),'p:po','${D1}')`).ok === false && ev(`sacCopia(Z(),'p:po','${D1}')`) === null);
  ev("Z().plans=Z().plans.filter(p=>p.id=='pa')");
  // cambio de mes, de año y de horario (aritmética de fechas ISO en UTC)
  ev("Z().plans.push({id:'pn',date:'2026-12-31',name:'Fin de año',note:'',o:0,items:[" + J(it(ids[4])) + "]},{id:'ps',date:'2027-03-27',name:'Antes del cambio de hora',note:'',o:0,items:[" + J(it(ids[5])) + "]})");
  T('2 · cambio de año: 31-dic → 1-ene y 28-feb → 1-mar (año bisiesto: 2028-02-29 existe)', ev("sacCopia(Z(),'p:pn','2027-01-01')").date == '2027-01-01' && ev("sacCopia(Z(),'p:pn','2028-02-29')").date == '2028-02-29');
  T('2 · cambio de horario de marzo (28-mar-2027): copiar el 27 al 28 y al 29 no salta ni repite días', ev("sacCopia(Z(),'p:ps','2027-03-28')").date == '2027-03-28' && ev("sacCopia(Z(),'p:ps','2027-03-29')").date == '2027-03-29');
  ev("Z().plans=Z().plans.filter(p=>p.id=='pa')");

  // ============ 3. Mover ============
  const D3 = F(20), nAntes = planes().length;
  const m0 = ev(`sacMuevePlan(Z(),'p:pa','${D3}')`);
  T('3 · comprobación previa de mover: ok y NO escribe', m0.ok === true && planes().length == nAntes && planes()[0].date == A.date);
  const mv = ev(`sacMueve(Z(),'p:pa','${D3}')`);
  T('3 · mover una sesión suelta cambia SOLO su fecha (mismo registro, mismo id: no hay duplicado en ningún momento)', mv.id == 'pa' && planes().length == nAntes && planes()[0].date == D3);
  const Pm = planes()[0];
  T('3 · conserva TODO su contenido (ejercicios, bloques, nota, vínculo, fecha de creación)', J(Pm.items) == J(A0.items) && J(Pm.blocks) == J(A0.blocks) && Pm.note == A0.note && Pm.les == 'fz1' && Pm.cre == A0.cre && Pm.name == 'Pierna A');
  T('3 · el día de origen se queda sin ella y el de destino la tiene', ses(A.date).length == 0 && ses(D3).length == 1 && ses(D3)[0].id == 'p:pa');
  ev("Z().plans.push({id:'pm1',date:'" + F(21) + "',name:'Otra el mismo día',note:'',o:0,items:[" + J(it(ids[3])) + "]})");
  const mv2 = ev(`sacMueve(Z(),'p:pa','${F(21)}')`);
  T('3 · mover a un día que ya tiene sesiones: la que había se conserva y la movida va a continuación', J(ses(F(21)).map(s => s.id)) == J(['p:pm1', 'p:pa']) && mv2.o == 1 && ses(D3).length == 0);
  T('3 · misma fecha → no ok; sesión inexistente → no ok; fecha no válida → no ok', ev(`sacMuevePlan(Z(),'p:pa','${F(21)}')`).ok === false && ev(`sacMuevePlan(Z(),'p:no','${F(5)}')`).ok === false && ev("sacMuevePlan(Z(),'p:pa','x')").ok === false && ev("sacMueve(Z(),'p:pa','x')") === null);
  ev("Z().plans=Z().plans.filter(p=>p.id=='pa');Z().plans[0].date='" + A.date + "';Z().plans[0].o=0");
  // sesiones de un plan semanal antiguo: su fecha sale del plan
  const lun = ev(`entLunes('${F(8)}')`), NDIA = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
  const dW = i => (i == 1 ? { day: 'Martes', name: 'Día 1', items: [it(ids[1], { sets: 5, reps: '5', load: '70 kg', b: 'bw' })], blocks: [{ id: 'bw', name: 'Principal', modo: 'sec', def: {}, nota: 'Técnica' }] } : i == 3 ? { day: 'Jueves', name: 'Día 3', items: [it(ids[3], { sets: 4, reps: '8' })] } : { day: NDIA[i], name: '', items: [] });
  const semana = { id: 'wz', date: lun, start: lun, name: 'Plan antiguo', note: 'Nota del plan', days: NDIA.map((_, i) => dW(i)) };
  ev(`Z().weeks.push(${J(semana)})`);
  const wCop = cp(semana.days[1]), fW = suma(lun, 1);
  T('3 · un día de plan semanal antiguo aparece como sesión «w:» en su fecha (el plan fija la fecha)', ev(`entSesiones(Z()).some(s=>s.id=='w:wz:1'&&s.fecha=='${fW}')`) === true);
  const dupW = ev("sacDuplica(Z(),'w:wz:1')");
  T('3 · duplicar un día antiguo crea una sesión suelta (p:) con su contenido, en su fecha, y el plan no cambia', dupW.date == fW && dupW.items.length == 1 && J(dupW.blocks) == J(wCop.blocks) && J(ev('Z().weeks[0].days[1]')) == J(wCop) && dupW.les === undefined && dupW.note === '');
  const cW = ev(`sacCopia(Z(),'w:wz:1','${F(30)}')`);
  T('3 · copiar un día antiguo a otra fecha: sesión suelta independiente; el día antiguo sigue como estaba', cW.date == F(30) && J(cW.items) == J(wCop.items) && J(ev('Z().weeks[0].days[1]')) == J(wCop));
  const totalAntes = ev('entSesiones(Z()).length');
  const mW = ev(`sacMueve(Z(),'w:wz:1','${F(31)}')`);
  T('3 · mover un día antiguo: pasa a ser una sesión suelta en la fecha nueva con el MISMO contenido y el día antiguo queda en descanso', mW.date == F(31) && J(mW.items) == J(wCop.items) && J(mW.blocks) == J(wCop.blocks) && ev('Z().weeks[0].days[1].items.length') == 0 && ev("Z().weeks[0].days[1].name") === '');
  T('3 · el plan y sus otros días no cambian y el nº de sesiones no varía (una sale de un sitio y aparece en otro)', J(ev('Z().weeks[0].days[3]')) == J(semana.days[3]) && ev('Z().weeks[0].name') == 'Plan antiguo' && ev('entSesiones(Z()).length') == totalAntes);
  T('3 · y el id antiguo «w:wz:1» ya no existe (no hay duplicado)', ev("entSesiones(Z()).some(s=>s.id=='w:wz:1')") === false);
  ev("Z().weeks=[];Z().plans=Z().plans.filter(p=>p.id=='pa')");

  // ============ 4. Guardar como rutina ============
  const nR = ev('st.routines.length'), r4 = ev("sacRutina(Z(),'p:pa')");
  T('4 · guardar como rutina añade UNA rutina a «Mis rutinas» con el nombre de la sesión', ev('st.routines.length') == nR + 1 && ev('st.routines[st.routines.length-1].id') == r4.id && r4.name == 'Pierna A');
  T('4 · con los ejercicios, series personalizadas, cargas, bloques e indicaciones de ejercicios y bloques', J(r4.items) == J(A0.items) && J(r4.blocks) == J(A0.blocks) && r4.items[1].note == 'Control del tronco' && r4.blocks[0].nota == 'Sin dolor');
  T('4 · SIN nada del paciente: ni nota general, ni fecha, ni vínculo con la lesión, ni fecha de creación, ni orden', !('note' in r4) && !('date' in r4) && !('les' in r4) && !('cre' in r4) && !('o' in r4) && r4.id != 'pa');
  ev("st.routines[st.routines.length-1].items[0].load='1 kg'");
  T('4 · independiente: cambiar la rutina no toca la sesión', J(planes()[0]) == J(A0));
  T('4 · una sesión inexistente o sin ejercicios no crea ninguna rutina', ev("sacRutina(Z(),'p:no')") === null && ev('st.routines.length') == nR + 1);
  ev('st.routines.pop()');

  // ============ 5. Vínculo con una lesión ============
  const p0 = ev("Z().plans[0]");
  T('5 · lectura: una sesión vinculada resuelve su lesión; sin vínculo → null', ev("sacLes(Z(),entSesiones(Z())[0])").id == 'fz1' && ev("sacLesId(entSesiones(Z())[0])") == 'fz1');
  T('5 · vincular a otra lesión (la de alta también) y desvincular', ev("sacVinPon(Z(),Z().plans[0],'fz2')") === true && ev('Z().plans[0].les') == 'fz2' && ev("sacVinPon(Z(),Z().plans[0],'fz2')") === false && ev("sacVinPon(Z(),Z().plans[0],'')") === true && !('les' in planes()[0]) && ev("sacVinPon(Z(),Z().plans[0],'')") === false);
  T('5 · una lesión que no existe no se puede vincular (queda sin vincular, sin dejar la clave)', ev("sacVinPon(Z(),Z().plans[0],'fx')") === false && !('les' in planes()[0]));
  ev("Z().plans[0].les='fz1'");
  T('5 · «sesiones vinculadas»: solo las de esa lesión', ev("sacVinculadas(Z(),'fz1').length") == 1 && ev("sacVinculadas(Z(),'fz2').length") == 0 && ev("sacVinculadas(Z(),'').length") == 0);
  const snap = J(planes());
  ev("Z().cases=Z().cases.filter(f=>f.id!='fz1')");
  T('5 · si se BORRA la lesión: la sesión sigue ahí, con todo su contenido, y cuenta como «sin vincular» sin errores', ev("sacLes(Z(),entSesiones(Z())[0])") === null && J(planes()) == snap && ev('entSesiones(Z()).length') == 1);
  T('5 · …y no se reescribe nada al leerla (la clave queda como estaba)', ev('Z().plans[0].les') == 'fz1');
  ev("Z().cases.push({id:'fz1',name:'Esguince tobillo dcho',status:'Alta',closed:'" + F(-1) + "',opened:'" + F(-30) + "',zones:[],entries:[]})");
  T('5 · cerrar una lesión (alta) no quita el vínculo ni cambia las sesiones', ev("sacLes(Z(),entSesiones(Z())[0])").id == 'fz1' && J(planes()) == snap);
  const cV = ev(`sacCopia(Z(),'p:pa','${F(40)}')`), dV = ev("sacDuplica(Z(),'p:pa')");
  T('5 · copiar, duplicar y mover conservan el vínculo (mismo paciente)', cV.les == 'fz1' && dV.les == 'fz1' && ev(`sacMueve(Z(),'p:${cV.id}','${F(41)}')`).les == 'fz1');
  T('5 · guardar como rutina o como plantilla NUNCA lleva el vínculo', !('les' in ev("sacRutina(Z(),'p:pa')")) && !JSON.stringify(ev('st.routines')).includes('"les"'));
  ev('st.routines.pop()');

  // ============ 6. Compatibilidad con copias de seguridad y datos antiguos ============
  const exp = ev('JSON.stringify(st)'), e2 = JSON.parse(exp);
  T('6 · el vínculo viaja dentro de la sesión en la copia de seguridad (no hay claves nuevas en el nivel superior de los datos)', e2.clients.find(c => c.id == 'kz').plans.some(p => p.les == 'fz1') && !('les' in e2) && !('vinculos' in e2));
  T('6 · una sesión SIN vínculo (todas las anteriores) no lleva la clave ni da error al leerla', ev("sacLes(st.clients.find(x=>x.id=='k1'),entSesiones(st.clients.find(x=>x.id=='k1'))[0])") === null && ev("'les' in st.clients.find(x=>x.id=='k1').plans[0]") === false);

  T('FIN · sin errores de JavaScript en toda la prueba', errs.length == 0);
});
