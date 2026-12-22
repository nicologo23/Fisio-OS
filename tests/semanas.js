// PR 5C (js/04r-sesiones-acciones.js): SEMANAS completas: copiar una semana, repetirla N semanas más y guardarla como plantilla semanal (datos puros). Datos FICTICIOS.
// Cubre: la semana natural (lunes a domingo) sea cual sea el día elegido, copiar respetando día de la semana, nº y orden de sesiones y prescripción completa, vínculo con la lesión del mismo paciente, anotaciones del calendario NO copiadas,
// sesiones de planes semanales antiguos, sesiones sin ejercicios (se saltan y se cuentan), prohibido copiar una semana sobre sí misma, nunca sobrescribe (coincidencias y avisos de «idéntica»), repetir (semanas ADICIONALES, 1 a 12,
// todas salen del original, sin recurrencias), cambios de mes / de año / de horario, ids nuevos y únicos, independencia total, atomicidad (si algo no cuadra no se crea nada) y guardar como plantilla sin nada del paciente.
process.env.TZ = 'Europe/Madrid';   // con horario de verano: las fechas de las copias deben seguir siendo consecutivas el día del cambio de hora
const { open } = require('./lib.js');
const H = open({ jspdf: true });
H.run(async ({ w, d, clk, set, tab, T, S, flush, errs }) => {
  const ev = c => w.eval(c), J = JSON.stringify, cp = o => JSON.parse(JSON.stringify(o));
  const ids = ev('all().filter(e=>!isoOf(e)).slice(0,8).map(e=>e.id)');
  const suma = (f, n) => new Date(Date.UTC(+f.slice(0, 4), +f.slice(5, 7) - 1, +f.slice(8)) + n * 864e5).toISOString().slice(0, 10);
  const it = (e, o) => Object.assign({ e, sets: 3, reps: '10', hold: '', rest: '', load: '', note: '' }, o || {});
  const L0 = ev('entLunes(today())'), L1 = suma(L0, 7), LF = '2026-12-28', LD = '2027-03-22';
  const pl = (id, f, nombre, items, o, ex) => Object.assign({ id, date: f, name: nombre, note: '', cre: suma(L0, -9), o, items }, ex || {});
  const Z = () => ev("st.clients.find(x=>x.id=='kw')"), planes = () => cp(Z().plans);
  const dia = f => cp(ev(`entDia(Z(),'${f}').map(s=>({id:s.id,k:s.k,nombre:s.nombre,orden:s.orden}))`));
  const dentro = f => ev(`entDia(Z(),'${f}').length`), nSem = l => ev(`entSemana(Z(),'${l}').reduce((n,d)=>n+d.ses.length,0)`);
  const NDIA = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
  const P = [
    pl('s1', L0, 'Fuerza A', [it(ids[0], { sets: 4, reps: '6', load: '2 × 20 kg', rest: '90', note: 'Tronco firme', b: 'bb' })], 0, { note: 'Nota A', blocks: [{ id: 'bb', name: 'Fuerza', modo: 'sec', def: {}, nota: 'Sin dolor' }] }),
    pl('s2', L0, 'Movilidad', [it(ids[1], { sets: 2, reps: '12' })], 1),
    pl('s3', suma(L0, 2), 'Pierna B', [it(ids[2], { sets: 3, reps: '8', load: '60 kg', ser: [{ reps: '10', load: '50 kg' }, { reps: '8', load: '55 kg' }, { reps: '6', load: '60 kg', rir: '2' }] })], 0, { les: 'fk1', note: 'Nota B' }),
    pl('s4', suma(L0, 4), 'Core', [it(ids[3], { sets: 3, hold: '30', reps: '' })], 0),
    pl('s5', suma(L0, 5), 'Vacía', [], 0)
  ];
  const semAntigua = { id: 'wk', date: L0, start: L0, name: 'Plan antiguo', note: '', days: NDIA.map((n, i) => (i == 1 ? { day: n, name: 'Día antiguo', items: [it(ids[4], { sets: 5, reps: '5', load: '70 kg' })] } : { day: n, name: '', items: [] })) };
  ev(`st.clients.push(${J({ id: 'kw', name: 'Paciente Demo W', notes: '', plans: P, weeks: [semAntigua], cases: [{ id: 'fk1', name: 'Esguince', status: 'Activa', opened: suma(L0, -30), zones: [], entries: [] }], notasdia: [{ id: 'nd-kw-' + L0, date: L0, text: 'Anotación del lunes' }] })});var Z=()=>st.clients.find(x=>x.id=='kw');Z().plans.forEach(blNormaliza)`);
  const orig = () => J(cp(ev('entSesiones(Z())')).filter(s => s.fecha >= L0 && s.fecha < L1).map(s => [s.id, s.fecha, s.nombre, s.cont]));
  const snap0 = orig(), nota0 = J(ev('Z().notasdia')), nPlans0 = planes().length;

  // ============ 1. La semana natural ============
  const ses = f => cp(ev(`sacSemanaSes(Z(),'${f}').map(x=>({dow:x.dow,id:x.s.id}))`));
  T('1 · la semana es la natural, lunes a domingo, sea cual sea el día elegido (lunes, miércoles o domingo dan lo mismo)', J(ses(L0)) == J(ses(suma(L0, 2))) && J(ses(L0)) == J(ses(suma(L0, 6))));
  T('1 · el lunes siguiente ya es otra semana', ses(L1).length == 0 && ses(L0).length == 5);
  T('1 · en orden (por día y, dentro del día, por su orden) y con las sesiones SIN ejercicios fuera', J(ses(L0).map(x => x.dow)) == J([0, 0, 1, 2, 4]) && ses(L0)[0].id == 'p:s1' && ses(L0)[1].id == 'p:s2' && !ses(L0).some(x => x.id == 'p:s5'));

  // ============ 2. Copiar una semana: comprobación previa ============
  const pr = cp(ev(`(function(){const R=sacSemanaCopiaPlan(Z(),'${suma(L0, 2)}','${suma(L1, 4)}');return {ok:R.ok,lo:R.lo,ld:R.ld,vacias:R.vacias,dias:R.dias,ya:R.ya,iguales:R.iguales,items:R.items.map(x=>({fecha:x.fecha,dow:x.dow,id:x.s.id,ya:x.ya,igual:x.igual}))}})()`));
  T('2 · desde cualquier día de la semana de origen y hasta cualquier día de la de destino: lunes de origen y de destino', pr.ok === true && pr.lo == L0 && pr.ld == L1);
  T('2 · 5 sesiones (2 el lunes, 1 martes —de un plan antiguo—, 1 miércoles y 1 viernes) en SU día de la semana y en su orden', J(pr.items.map(x => x.dow)) == J([0, 0, 1, 2, 4]) && J(pr.items.map(x => x.fecha)) == J([0, 0, 1, 2, 4].map(n => suma(L1, n))) && J(pr.items.map(x => x.id)) == J(['p:s1', 'p:s2', 'w:wk:1', 'p:s3', 'p:s4']));
  T('2 · la sesión sin ejercicios se salta y se cuenta; sin coincidencias en una semana vacía', pr.vacias == 1 && pr.dias == 0 && pr.ya == 0 && pr.iguales == 0);
  T('2 · comprobar NO escribe nada', orig() == snap0 && planes().length == nPlans0 && nSem(L1) == 0);
  const no = (o, d2) => ev(`sacSemanaCopiaPlan(Z(),'${o}','${d2}')`);
  T('2 · NO se puede copiar una semana sobre sí misma (ni eligiendo otro día de la misma semana)', no(L0, L0).ok === false && no(L0, suma(L0, 6)).ok === false && /sí misma/.test(no(L0, L0).motivo) && no(suma(L0, 3), suma(L0, 1)).ok === false);
  T('2 · semana de origen sin sesiones, destino vacío o fechas no válidas → no ok, con motivo', no(suma(L0, 14), L1).ok === false && /no tiene sesiones/.test(no(suma(L0, 14), L1).motivo) && no(L0, '').ok === false && no(L0, '2026-13-45').ok === false && no('', L1).ok === false && no('2026-02-30', L1).ok === false);

  // ============ 3. Copiar una semana: aplicar ============
  const N1 = cp(ev(`sacSemanaCopia(Z(),'${L0}','${L1}')`) || []);
  T('3 · se crean 5 sesiones nuevas (una por sesión con ejercicios) y las originales no se tocan', N1.length == 5 && planes().length == nPlans0 + 5 && orig() == snap0);
  T('3 · cada una en su día de la semana de destino y con el mismo nombre', J(N1.map(p => p.date)) == J([0, 0, 1, 2, 4].map(n => suma(L1, n))) && J(N1.map(p => p.name)) == J(['Fuerza A', 'Movilidad', 'Día antiguo', 'Pierna B', 'Core']));
  const p1 = planes().find(p => p.id == N1[0].id), p3 = planes().find(p => p.id == N1[3].id), p2 = planes().find(p => p.id == N1[1].id);
  T('3 · con la prescripción COMPLETA (bloques, indicaciones, cargas con implementos, series personalizadas, RIR) y la nota general', J(p1.items) == J(P[0].items) && J(p1.blocks) == J(ev('Z().plans.find(p=>p.id=="s1").blocks')) && p1.items[0].note == 'Tronco firme' && p1.note == 'Nota A' && J(p3.items) == J(ev('Z().plans.find(p=>p.id=="s3").items')) && p3.items[0].ser.length == 3 && p3.items[0].ser[2].rir == '2');
  T('3 · el vínculo con la lesión del mismo paciente se conserva (y donde no había, no aparece)', p3.les == 'fk1' && !('les' in p1) && !('les' in p2));
  T('3 · el orden de las dos del lunes se mantiene (0 y 1) y todas llevan id nuevo, único, y fecha de creación = hoy', dia(L1).map(s => s.nombre).slice(0, 2).join() == 'Fuerza A,Movilidad' && N1[0].o == 0 && N1[1].o == 1 && new Set(planes().map(p => p.id)).size == planes().length && N1.every(p => !['s1', 's2', 's3', 's4', 's5'].includes(p.id) && p.cre == ev('today()')));
  T('3 · la anotación del calendario NO se copia (no es una sesión)', J(ev('Z().notasdia')) == nota0 && ev("Z().notasdia.length") == 1);
  T('3 · el día de un plan semanal antiguo llega como sesión suelta; el plan antiguo no cambia', N1[2].name == 'Día antiguo' && N1[2].items.length == 1 && !('week' in N1[2]) && ev('Z().weeks.length') == 1 && J(ev('Z().weeks[0]')) == J(semAntigua));
  ev(`Z().plans.find(p=>p.id=='${N1[0].id}').items[0].load='99 kg';Z().plans.find(p=>p.id=='s1').blocks[0].nota='cambiada'`);
  T('3 · independientes: cambiar la copia no toca la original y cambiar la original no toca la copia', ev('Z().plans.find(p=>p.id=="s1").items[0].load') == '2 × 20 kg' && ev(`Z().plans.find(p=>p.id=='${N1[0].id}').blocks[0].nota`) == 'Sin dolor');
  ev("Z().plans.find(p=>p.id=='s1').blocks[0].nota='Sin dolor'");
  ev(`Z().plans=Z().plans.filter(p=>p.id!='s2')`);
  T('3 · borrar una original no borra su copia (no hay vínculo entre ellas)', nSem(L1) == 5 && dia(L1).some(s => s.nombre == 'Movilidad'));
  ev(`Z().plans.push(${J(P[1])});Z().plans.forEach(blNormaliza)`);
  ev(`Z().plans=Z().plans.filter(p=>!${J(N1.map(p => p.id))}.includes(p.id))`);
  T('3 · y al revés (borrar las copias deja las originales como estaban)', nSem(L1) == 0 && orig() == snap0);

  // ============ 4. Nunca sobrescribe: coincidencias ============
  ev(`Z().plans.push({id:'x1',date:'${suma(L1, 2)}',name:'Ya estaba el miércoles',note:'',cre:'${L0}',o:0,items:[${J(it(ids[5]))}]})`);
  const x1snap = J(ev("Z().plans.find(p=>p.id=='x1')"));
  const pr2 = cp(ev(`(function(){const R=sacSemanaCopiaPlan(Z(),'${L0}','${L1}');return {dias:R.dias,ya:R.ya,iguales:R.iguales,miercoles:R.items.find(x=>x.dow==2).ya}})()`));
  T('4 · la vista previa cuenta las coincidencias: días de destino con sesiones y sesiones que ya hay (sin avisar de «idéntica» si no lo es)', pr2.dias == 1 && pr2.ya == 1 && pr2.iguales == 0 && pr2.miercoles == 1);
  const N2 = cp(ev(`sacSemanaCopia(Z(),'${L0}','${L1}')`));
  T('4 · lo que ya había se CONSERVA tal cual (mismo id y contenido) y lo nuevo va a continuación', dia(suma(L1, 2)).length == 2 && dia(suma(L1, 2))[0].id == 'p:x1' && dia(suma(L1, 2))[1].nombre == 'Pierna B' && ev("Z().plans.find(p=>p.id=='x1').items.length") == 1);
  const pr3 = cp(ev(`(function(){const R=sacSemanaCopiaPlan(Z(),'${L0}','${L1}');return {dias:R.dias,ya:R.ya,iguales:R.iguales}})()`));
  T('4 · si la semana ya está copiada, avisa de las sesiones IDÉNTICAS (5) y de los días con sesiones (4)', pr3.iguales == 5 && pr3.dias == 4);
  const N3 = ev(`sacSemanaCopia(Z(),'${L0}','${L1}')`);
  T('4 · aun así se puede repetir la copia (decisión de quien lo pide) y sigue sin tocar nada de lo anterior', N3.length == 5 && nSem(L1) == 11 && J(ev("Z().plans.find(p=>p.id=='x1')")) == x1snap && N2.every(p => ev(`Z().plans.some(q=>q.id=='${p.id}')`)));
  ev(`Z().plans=Z().plans.filter(p=>p.date<'${L1}'||p.date>'${suma(L1, 6)}')`);
  T('4 · limpieza: semana de destino vacía otra vez', nSem(L1) == 0 && orig() == snap0);

  // ============ 5. Repetir la semana ============
  const rp = n => ev(`sacRepitePlan(Z(),'${suma(L0, 3)}',${n})`);
  const r3 = cp(ev(`(function(){const R=sacRepitePlan(Z(),'${suma(L0, 3)}',3);return {ok:R.ok,n:R.n,lo:R.lo,inicio:R.inicio,fin:R.fin,total:R.total,dias:R.dias,ya:R.ya,iguales:R.iguales,vacias:R.vacias,fechas:R.items.map(x=>x.fecha)}})()`));
  T('5 · repetir 3 semanas ADICIONALES: de la semana siguiente al domingo de la tercera, con el total de sesiones (5 × 3)', r3.ok === true && r3.n == 3 && r3.lo == L0 && r3.inicio == L1 && r3.fin == suma(L0, 27) && r3.total == 15 && r3.items === undefined && r3.fechas.length == 15 && r3.dias == 0 && r3.ya == 0 && r3.iguales == 0);
  T('5 · las fechas son las del mismo día de la semana en cada una de las tres semanas', J(r3.fechas.slice(0, 5)) == J([0, 0, 1, 2, 4].map(n => suma(L1, n))) && J(r3.fechas.slice(10)) == J([0, 0, 1, 2, 4].map(n => suma(L0, 21 + n))));
  T('5 · comprobar NO escribe nada', planes().length == nPlans0);
  T('5 · fuera de rango no se hace: 0, 13, texto o vacío → no ok; 1 y 12 sí', [0, 13, -2, "'x'", "''", 'NaN'].every(n => rp(n).ok === false) && rp(1).ok === true && rp(12).ok === true && rp(12).total == 60 && /1 a 12/.test(rp(0).motivo));
  T('5 · una semana sin sesiones no se repite', ev(`sacRepitePlan(Z(),'${suma(L0, 21)}',2)`).ok === false && ev(`sacRepitePlan(Z(),'nope',2)`).ok === false);
  const N4 = cp(ev(`sacRepite(Z(),'${L0}',3)`));
  T('5 · se crean 15 sesiones nuevas con ids únicos y las originales no cambian', N4.length == 15 && new Set(planes().map(p => p.id)).size == planes().length && orig() == snap0 && planes().length == nPlans0 + 15);
  T('5 · las tres copias salen de las ORIGINALES (no unas de otras): mismo contenido exacto, sin «(copia)» acumulado', [1, 2, 3].every(k => N4.filter(p => p.date >= suma(L0, 7 * k) && p.date < suma(L0, 7 * k + 7)).length == 5) && N4.every(p => !/copia/.test(p.name)) && N4.filter(p => p.name == 'Pierna B').every(p => p.items[0].ser.length == 3 && p.les == 'fk1'));
  ev("Z().plans.find(p=>p.id=='s1').items[0].load='100 kg'");
  T('5 · sin recurrencia: cambiar la original después no cambia ninguna copia', N4.filter(p => p.name == 'Fuerza A').every(p => ev(`Z().plans.find(q=>q.id=='${p.id}').items[0].load`) == '2 × 20 kg'));
  ev("Z().plans.find(p=>p.id=='s1').items[0].load='2 × 20 kg'");
  const una = N4.find(p => p.name == 'Core' && p.date == suma(L0, 18)).id;
  ev(`Z().plans.find(p=>p.id=='${una}').items[0].hold='45';Z().plans=Z().plans.filter(p=>p.id!='${N4.find(p => p.name == 'Core' && p.date == suma(L0, 11)).id}')`);
  T('5 · cada sesión creada se puede editar o borrar por separado sin afectar a las demás', dentro(suma(L0, 11)) == 0 && dentro(suma(L0, 18)) == 1 && dentro(suma(L0, 25)) == 1 && ev(`Z().plans.find(p=>p.id=='${una}').items[0].hold`) == '45' && planes().length == nPlans0 + 14);
  ev(`Z().plans=Z().plans.filter(p=>p.date<'${L1}'||p.date>'${suma(L0, 34)}')`);
  T('5 · limpieza', planes().length == nPlans0 && orig() == snap0);
  ev(`Z().plans.push({id:'x2',date:'${suma(L0, 16)}',name:'Ya había algo',note:'',cre:'${L0}',o:0,items:[${J(it(ids[5]))}]})`);
  const r3b = cp(ev(`(function(){const R=sacRepitePlan(Z(),'${L0}',3);return {dias:R.dias,ya:R.ya,iguales:R.iguales,total:R.total}})()`));
  const N5 = ev(`sacRepite(Z(),'${L0}',3)`);
  T('5 · con una sesión ya existente en las semanas de destino: se avisa (1 día, 1 sesión), no se toca y las nuevas van detrás', r3b.dias == 1 && r3b.ya == 1 && r3b.total == 15 && N5.length == 15 && dia(suma(L0, 16))[0].id == 'p:x2' && dia(suma(L0, 16)).length == 2);
  ev(`Z().plans=Z().plans.filter(p=>p.date<'${L1}'||p.date>'${suma(L0, 34)}');Z().plans=Z().plans.filter(p=>p.id!='x2')`);

  // ============ 6. Cambio de mes, de año y de horario ============
  ev(`st.clients.push(${J({ id: 'kf', name: 'Paciente Demo F', notes: '', weeks: [], cases: [], plans: [pl('f1', LF, 'Lunes de fin de año', [it(ids[0])], 0), pl('f2', suma(LF, 4), 'Viernes de año nuevo', [it(ids[1])], 0), pl('f3', LD, 'Lunes del cambio de hora', [it(ids[2])], 0), pl('f4', suma(LD, 6), 'Domingo del cambio de hora', [it(ids[3])], 0)] })});var ZF=()=>st.clients.find(x=>x.id=='kf')`);
  const rpf = cp(ev(`(function(){const R=sacRepitePlan(ZF(),'${LF}',2);return R.items.map(x=>x.fecha+' '+x.s.nombre)})()`)), rpd = cp(ev(`(function(){const R=sacRepitePlan(ZF(),'${LD}',2);return R.items.map(x=>x.fecha+' '+x.s.nombre)})()`));
  T('6 · cambio de año: la semana del 28-dic-2026 repetida dos veces cae el 4 y el 8 de enero y el 11 y el 15 (sin saltarse ni repetir días)', J(rpf) == J(['2027-01-04 Lunes de fin de año', '2027-01-08 Viernes de año nuevo', '2027-01-11 Lunes de fin de año', '2027-01-15 Viernes de año nuevo']));
  T('6 · cambio de horario (domingo 28-mar-2027): el lunes y el domingo de las dos semanas siguientes caen en 29-mar, 4-abr, 5-abr y 11-abr', J(rpd) == J(['2027-03-29 Lunes del cambio de hora', '2027-04-04 Domingo del cambio de hora', '2027-04-05 Lunes del cambio de hora', '2027-04-11 Domingo del cambio de hora']));
  const cf = cp(ev(`sacSemanaCopia(ZF(),'${suma(LD, 3)}','2027-01-06')`));
  T('6 · copiar la semana del cambio de hora a una semana de enero (otro mes y otro año): lunes 4 y domingo 10', J(cf.map(p => p.date)) == J(['2027-01-04', '2027-01-10']));
  T('6 · más de un año de salto y semanas que cruzan de mes (30-nov-2026 → 4-ene-2027)', ev(`sacSemanaCopiaPlan(ZF(),'${LF}','2027-12-29')`).ld == '2027-12-27' && ev(`sacSemanaCopiaPlan(ZF(),'${LF}','2027-12-29')`).items[1].fecha == '2027-12-31');
  ev("st.clients=st.clients.filter(x=>x.id!='kf')");

  // ============ 7. Guardar la semana como plantilla ============
  const nP = ev('st.plsem.length'), snapP = orig();
  T('7 · sin nombre → no ok (solo se pide el nombre); semana sin sesiones → no ok; fecha no válida → no ok', ev(`sacPlantillaPlan(Z(),'${L0}','   ')`).ok === false && ev(`sacPlantillaPlan(Z(),'${suma(L0, 21)}','X')`).ok === false && ev("sacPlantillaPlan(Z(),'zz','X')").ok === false && ev(`sacPlantillaPlan(Z(),'${suma(L0, 4)}','Semana tipo')`).n == 5);
  T('7 · y si no está ok no se crea nada', ev(`sacPlantilla(Z(),'${L0}','')`) === null && ev('st.plsem.length') == nP);
  const tp = cp(ev(`sacPlantilla(Z(),'${suma(L0, 3)}','  Semana   tipo  ')`));
  T('7 · crea UNA plantilla semanal con el nombre limpio (sin espacios de más)', ev('st.plsem.length') == nP + 1 && tp.name == 'Semana tipo' && ev('st.plsem[st.plsem.length-1].id') == tp.id && tp.id != 'wt-legado');
  T('7 · cada sesión en su día (lunes 2, martes 1 —plan antiguo—, miércoles 1, viernes 1), en su orden y como copia de lo mismo', J(tp.days.map(x => x.ses.length)) == J([2, 1, 1, 0, 1, 0, 0]) && J(tp.days[0].ses.map(s => s.name)) == J(['Fuerza A', 'Movilidad']) && tp.days[1].ses[0].name == 'Día antiguo');
  T('7 · con la prescripción completa (bloques, indicaciones, series personalizadas)', J(tp.days[0].ses[0].items) == J(P[0].items) && tp.days[0].ses[0].blocks[0].nota == 'Sin dolor' && tp.days[2].ses[0].items[0].ser.length == 3);
  const t0 = J(tp);
  T('7 · SIN nada del paciente: ni fechas, ni vínculo con la lesión, ni notas generales, ni orden, ni nombre del paciente, ni anotaciones del calendario', !/"les"|"date"|"o":|fk1|Paciente Demo|Anotación del lunes|Nota A|Nota B|"cre":"(?!\d{4}-\d{2}-\d{2}")/.test(t0) && tp.days.every(x => x.ses.every(s => s.note === '' && !('date' in s) && !('les' in s) && !('o' in s) && /^ts/.test(s.id))));
  ev("Z().plans.find(p=>p.id=='s1').items[0].load='7 kg';Z().plans.find(p=>p.id=='s1').blocks[0].nota='x'");
  T('7 · independiente: cambiar la sesión después no cambia la plantilla', J(ev('st.plsem[st.plsem.length-1]')) == t0);
  ev("st.plsem[st.plsem.length-1].days[0].ses[0].items[0].load='1 kg'");
  T('7 · y cambiar la plantilla no cambia la sesión', ev("Z().plans.find(p=>p.id=='s1').items[0].load") == '7 kg');
  ev("Z().plans.find(p=>p.id=='s1').items[0].load='2 × 20 kg';Z().plans.find(p=>p.id=='s1').blocks[0].nota='Sin dolor';st.plsem.pop()");
  T('7 · la semana de origen y el resto de datos siguen intactos', orig() == snapP && J(ev('Z().notasdia')) == nota0 && planes().length == nPlans0);

  // ============ 8. Asignar esa plantilla a otro paciente crea sesiones sueltas (sin el vínculo ni las notas del primero) ============
  const tp2 = ev(`sacPlantilla(Z(),'${L0}','Para reutilizar')`);
  ev(`st.clients.push({id:'ko',name:'Paciente Demo O',notes:'',plans:[],weeks:[],cases:[]})`);
  const asignadas = ev(`plsAsigna(plsPorId('${tp2.id}'),st.clients.find(x=>x.id=='ko'),'${L1}')`);
  const O = cp(ev("st.clients.find(x=>x.id=='ko').plans"));
  T('8 · reutilizar entre pacientes = por plantilla: el otro paciente recibe 5 sesiones sueltas sin vínculo, sin nota y con su fecha', asignadas == 5 && O.length == 5 && O.every(p => !('les' in p) && p.note === '') && J(O.map(p => p.date).sort()) == J([0, 0, 1, 2, 4].map(n => suma(L1, n)).sort()));
  ev("st.plsem=st.plsem.filter(p=>p.id!='" + tp2.id + "');st.clients=st.clients.filter(x=>x.id!='ko')");

  T('FIN · sin errores de JavaScript en toda la prueba', errs.length == 0);
});
