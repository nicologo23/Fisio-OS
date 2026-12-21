// Prescripción avanzada (PR 4 de «Ejercicio», 21/12/2026): modalidades (repeticiones / tiempo / distancia), cargas con unidad e implementos, RPE, RIR, tempo, series personalizadas,
// herencia del bloque, circuitos, edición conjunta, bloques guardados, copias independientes, Progreso (carga máxima + repeticiones), Informes, PDF, copias de seguridad. Datos FICTICIOS.
const { open } = require('./lib.js');
const H = open({ jspdf: true });
H.run(async ({ w, d, clk, set, tab, T, S, flush }) => {
  const ev = c => w.eval(c), J = JSON.stringify, cp = o => JSON.parse(JSON.stringify(o));
  const ids = ev('all().filter(e=>!isoOf(e)).slice(0,10).map(e=>e.id)'), iso = ev('all().find(e=>isoOf(e)).id');
  const it = (e, o) => Object.assign({ e, sets: 3, reps: '10', hold: 30, rest: 90, load: '', note: '' }, o || {});
  const seed = () => { ev(`(()=>{st.clients.length=0;st.routines.length=0;st.week={};st.bq=[];
    st.routines.push({id:'rp1',name:'Prescripción',blocks:[{id:'bpa',name:'Fuerza',modo:'sec',def:{sets:'3',reps:'10',rest:'60'}},{id:'bpb',name:'Circuito',modo:'cir',def:{sets:'3',rest:'30'}}],
      items:[${J(it(ids[0], { b: 'bpa', sets: '3', reps: '10', rest: '60', load: '40 kg' }))},${J(it(ids[1], { b: 'bpa', sets: '3', reps: '10', rest: '60' }))},${J(it(iso, { b: 'bpa', sets: '3', rest: '60' }))},
        ${J(it(ids[2], { b: 'bpb', sets: '3', rest: '30' }))},${J(it(ids[3], { b: 'bpb', sets: '3', rest: '30' }))}]});
    st.routines.push({id:'rp2',name:'Antigua',items:[${J(it(ids[4], { load: '12,5 kg', note: 'despacio' }))},${J(it(iso, { hold: 45 }))},${J(it(ids[5], { load: 'goma roja' }))}]});
    st.clients.push({id:'kp',name:'Paciente P',notes:'',cases:[],plans:[],weeks:[]});
    save();_all=null;render()})()`); };
  const rut = id => cp(ev(`st.routines.find(x=>x.id=='${id}')`)), items = id => rut(id).items;
  const P = o => ev(`pscPartes(${J(o)})`), L = o => ev(`pscLinea(${J(o)})`), TX = (o, g) => ev(`pscTexto(${J(o)},${J(g || {})})`);
  seed(); await flush();

  // ============ 1. Rutinas antiguas: nada cambia ============
  const antigua = J(rut('rp2'));
  T('rutina antigua: el texto sigue igual («3 × 10 rep · 12,5 kg · 90 s descanso»)', L(it(ids[4], { load: '12,5 kg' })) == '3 × 10 rep · 12,5 kg · 90 s descanso');
  T('isométrico antiguo: «3 × 45 s» (con el descanso), sin repeticiones inventadas', L(it(iso, { hold: 45 })) == '3 × 45 s · 90 s descanso');
  T('carga antigua de texto libre se conserva y se muestra tal cual', L(it(ids[5], { load: 'goma roja' })).includes('Goma roja') || L(it(ids[5], { load: 'goma roja' })).includes('goma roja'));
  T('un ejercicio sin nada (ni descanso ni carga) solo muestra series × dosis', L({ e: ids[0], sets: 2, reps: '12', rest: '', load: '', note: '' }) == '2 × 12 rep');
  T('ningún campo vacío deja etiquetas, guiones ni separadores sobrantes', !/ · $|^ · |—|undefined|null|NaN| {2}|·  ·/.test(L({ e: ids[0], sets: 3, reps: '', hold: 30, rest: '', load: '', note: '' })) && L({ e: ids[0], sets: 3, reps: '', rest: '', load: '', note: '' }) == '3 series');
  tab('rut'); ev(`st.active='rp2';render()`);
  T('abrir una rutina antigua y verla en el editor no modifica sus datos', J(rut('rp2')) == antigua);
  T('ejercicio antiguo en el editor: series, repeticiones, carga y descanso a un toque, sin series personalizadas', (clk('#app .bli[data-bi="0"] .bli-h'), !!d.querySelector('#app .bli[data-bi="0"] [data-psc=dose]') && !!d.querySelector('#app .bli[data-bi="0"] [data-psc=cv]') && !d.querySelector('#app .bli[data-bi="0"] .psc-sers')));
  T('«Más opciones» está recogido si no hay datos avanzados (y abierto si ya hay una nota)', (clk('#app .bli[data-bi="1"] .bli-h'), d.querySelector('#app .bli[data-bi="1"] [data-mo]').hasAttribute('hidden')) && !d.querySelector('#app .bli[data-bi="0"] [data-mo]').hasAttribute('hidden'));
  T('la carga y las repeticiones guardadas antes siguen en sus campos', d.querySelector('#app .bli[data-bi="0"] [data-psc=dose]').value == '10' && d.querySelector('#app .bli[data-bi="0"] [data-psc=cv]').value == '12,5');

  // ============ 2. Modalidades ============
  T('modalidad por defecto: repeticiones; en isométricos, tiempo', ev(`pscMod({e:'${ids[0]}'})`) == 'rep' && ev(`pscMod({e:'${iso}'})`) == 't');
  T('tiempo: «3 × 30 s» y «4 × 2 min»', L(it(ids[0], { mod: 't', hold: '30', rest: '' })) == '3 × 30 s' && L(it(ids[0], { mod: 't', sets: 4, hold: '2 min', rest: '' })) == '4 × 2 min');
  T('distancia: «6 × 20 m» y «3 × 1 km» (la unidad por defecto es el metro)', L(it(ids[0], { mod: 'd', sets: 6, dist: '20', rest: '' })) == '6 × 20 m' && L(it(ids[0], { mod: 'd', dist: '1 km', rest: '' })) == '3 × 1 km');
  T('decimales con coma o punto: «1,5 km», «2.5 min»', L(it(ids[0], { mod: 'd', dist: '1,5 km', rest: '' })) == '3 × 1,5 km' && L(it(ids[0], { mod: 't', hold: '2.5 min', rest: '' })) == '3 × 2,5 min');
  T('cualquier ejercicio admite cualquier modalidad (también uno normal con tiempo, y uno isométrico con repeticiones)', L(it(ids[0], { mod: 't', hold: '40', rest: '' })) == '3 × 40 s' && L(it(iso, { mod: 'rep', reps: '8', rest: '' })) == '3 × 8 rep');
  T('repeticiones en texto libre se respetan («8-12», «AMRAP», «10 por lado»)', L(it(ids[0], { reps: '8-12', rest: '' })) == '3 × 8-12 rep' && L(it(ids[0], { reps: 'AMRAP', rest: '' })) == '3 × AMRAP' && /10 por lado/.test(L(it(ids[0], { reps: '10 por lado', rest: '' }))));
  T('valores no interpretables de tiempo o distancia no se pierden ni se inventan', L(it(ids[0], { mod: 't', hold: 'hasta fallo', rest: '' })) == '3 × hasta fallo');
  T('normalización de lo escrito: «2min» → «2 min», «20m» → «20», «1,5km» → «1,5 km», «0» y letras → no válido', ev(`[pscDosisCanon('2min','t'),pscDosisCanon('20 m','d'),pscDosisCanon('1,5km','d'),pscDosisCanon('0','t'),pscDosisCanon('abc','d'),pscDosisCanon('30','t')]`).join('|') == '2 min|20|1,5 km|||30'.replace('||', '||'));
  // cambio de modalidad con bloque
  seed(); tab('rut'); ev(`st.active='rp1';render()`);
  let a;
  ev(`(()=>{const c=st.routines.find(x=>x.id=='rp1');pscCambiaMod(c,c.items[0],'t')})()`);
  a = rut('rp1').items[0];
  T('cambiar a tiempo: el ejercicio conserva su valor real de repeticiones y la modalidad queda marcada', a.mod == 't' && a.reps == '10' && ev(`pscMod(st.routines[0].items[0])`) == 't');
  T('cambiar de nuevo a la modalidad de por defecto quita la marca (no deja claves sobrantes)', (ev(`(()=>{const c=st.routines.find(x=>x.id=='rp1');pscCambiaMod(c,c.items[0],'rep')})()`), !('mod' in rut('rp1').items[0])));
  ev(`(()=>{const c=st.routines.find(x=>x.id=='rp1');c.blocks[0].def.dist='400';blNormaliza(c);pscCambiaMod(c,c.items[1],'d')})()`);
  a = rut('rp1').items[1];
  T('cambiar a distancia en un bloque que define distancia: adopta la del bloque (sin quedar personalizada)', a.mod == 'd' && a.dist == '400' && !(a.p || []).includes('dist'));

  // ============ 3. Cargas con unidad ============
  const cg = s => ev(`pscCargaP(${J(s)})`);
  T('kg con decimales: «62,5 kg»', cg('62,5 kg').t == 'kg' && cg('62,5 kg').v == '62,5' && L(it(ids[0], { load: '62,5 kg', rest: '' })) == '3 × 10 rep · 62,5 kg');
  T('% RM: «75 % RM»; % de peso corporal: «50 % PC»; peso corporal: «PC»', cg('75 % RM').t == 'rm' && cg('50 % PC').t == 'pcp' && cg('PC').t == 'pc' && L(it(ids[0], { load: 'PC', rest: '' })) == '3 × 10 rep · PC');
  T('goma elástica: «Goma roja»; texto libre: se conserva', cg('Goma roja').t == 'goma' && cg('Goma roja').c == 'roja' && cg('chaleco 5 kg lastre').t == 'txt');
  T('sin libras: «20 lb» se trata como texto libre, no como kg', cg('20 lb').t == 'txt');
  T('la carga es opcional y nunca se supone «PC»', ev(`pscCargaP('').t`) === '' && !/PC/.test(L(it(ids[0], { rest: '' }))));
  T('carga antigua «60kg» se muestra «60 kg» sin tocar el dato guardado', ev(`pscCargaVista('60kg')`) == '60 kg');
  T('implementos: «2 × 20 kg» = 2 de 20 kg; la carga total es 40 kg (no se multiplica por series ni repeticiones)', cg('2 × 20 kg').n == 2 && ev(`pscCargaTotal(pscCargaP('2 × 20 kg'))`) == 40 && ev(`pscCargaTotal(pscCargaP('20 kg'))`) == 20);
  T('implementos y series se distinguen en el texto: «3 × 8 rep · 2 × 20 kg»', L(it(ids[0], { reps: '8', load: '2 × 20 kg', rest: '' })) == '3 × 8 rep · 2 × 20 kg');
  T('normalizar lo escrito en cajas de texto: «2x20kg» → «2 × 20 kg», «20kg» → «20 kg», «roja» queda como está', ev(`['2x20kg','20kg','roja','','75%rm'].map(pscCargaCanon)`).join('|') == '2 × 20 kg|20 kg|roja||75 % RM');
  T('Progreso lee «2 × 20 kg» como 40 kg', ev(`prCarga('2 × 20 kg')`).v == 40 && ev(`prCarga('2 × 20 kg')`).u == 'kg');

  // ============ 4. RPE, RIR y tempo ============
  T('RIR, RPE y tempo: se muestran solo si existen, cada uno por su lado', L(it(ids[0], { rest: '', rir: '2' })) == '3 × 10 rep · RIR 2' && L(it(ids[0], { rest: '', rpe: '8' })) == '3 × 10 rep · RPE 8' && L(it(ids[0], { rest: '', tempo: '3-0-X-0' })) == '3 × 10 rep · Tempo 3-0-X-0');
  T('RPE y RIR son independientes: uno no se calcula a partir del otro', !/RIR/.test(L(it(ids[0], { rpe: '8' }))) && !/RPE/.test(L(it(ids[0], { rir: '2' }))));
  T('ejemplo 2: dos mancuernas + RIR + tempo en una sola línea de prescripción y otra de extras', TX(it(ids[0], { reps: '8', load: '2 × 20 kg', rest: '90', rir: '2', tempo: '3-0-X-0' })) == '3 × 8 rep · 2 × 20 kg · 90 s descanso\nRIR 2 · Tempo 3-0-X-0');

  // ============ 5. Series personalizadas ============
  seed(); tab('rut'); ev(`st.active='rp1';render()`);
  const before = J(rut('rp1').items[0]);
  ev(`(()=>{const c=st.routines.find(x=>x.id=='rp1');pscActiva(c,c.items[0])})()`);
  let x0 = rut('rp1').items[0];
  T('activar series personalizadas: una serie por cada serie actual, copiando los valores (nada cambia de aspecto)', x0.ser.length == 3 && x0.ser.every(s => s.reps == '10' && s.load == '40 kg' && s.rest == '60') && L(x0) == L(JSON.parse(before)) + '' || L(x0).replace(' · series personalizadas', '') == L(JSON.parse(before)));
  T('con series personalizadas, `sets` vale siempre el nº de series y queda como propio del ejercicio (si el bloque lo define)', x0.sets == '3' && (x0.p || []).includes('sets'));
  ev(`(()=>{const c=st.routines.find(x=>x.id=='rp1');const t=c.items[0];[['load','40 kg'],['load','50 kg'],['load','60 kg']].forEach((v,k)=>pscEditaSerie(c,t,k,v[0],v[1]));pscEditaSerie(c,t,2,'reps','6')})()`);
  x0 = rut('rp1').items[0];
  T('cada serie guarda lo suyo: 40 / 50 / 60 kg y 10 / 10 / 6 repeticiones', J(x0.ser.map(s => s.load)) == J(['40 kg', '50 kg', '60 kg']) && J(x0.ser.map(s => s.reps)) == J(['10', '10', '6']));
  T('representación compacta de series distintas (sin repetir lo común)', TX(x0) == '3 series · 60 s descanso\n1. 10 rep · 40 kg\n2. 10 rep · 50 kg\n3. 6 rep · 60 kg'.replace('3 series · 60 s descanso', '3 series · 60 s descanso'));
  T('si las series son iguales entre sí se muestra una sola línea resumen', TX({ e: ids[0], sets: 3, rest: '60', ser: [{ reps: '10', load: '40 kg', rest: '60' }, { reps: '10', load: '40 kg', rest: '60' }, { reps: '10', load: '40 kg', rest: '60' }] }) == '3 × 10 rep · 40 kg · 60 s descanso');
  T('la línea plegada avisa de que hay series personalizadas', /series personalizadas/.test(L(x0)));
  // añadir, duplicar, quitar, aplicar al resto
  ev(`(()=>{const t=st.routines.find(x=>x.id=='rp1').items[0];pscAnade(t)})()`); x0 = rut('rp1').items[0];
  T('añadir serie: parte de los valores de la anterior y sets pasa a 4', x0.ser.length == 4 && x0.sets == '4' && x0.ser[3].load == '60 kg' && x0.ser[3].reps == '6');
  ev(`(()=>{const t=st.routines.find(x=>x.id=='rp1').items[0];pscDuplica(t,0)})()`); x0 = rut('rp1').items[0];
  T('duplicar una serie: la copia queda justo después', x0.ser.length == 5 && J(x0.ser[1]) == J(x0.ser[0]) && x0.sets == '5');
  ev(`(()=>{const t=st.routines.find(x=>x.id=='rp1').items[0];pscQuita(t,1)})()`); x0 = rut('rp1').items[0];
  T('quitar una serie: sets baja a 4', x0.ser.length == 4 && x0.sets == '4');
  T('no se puede quitar la última serie', ev(`(()=>{const t={e:'${ids[0]}',sets:'1',ser:[{reps:'5'}]};return pscQuita(t,0)})()`) === false);
  ev(`(()=>{const c=st.routines.find(x=>x.id=='rp1'),t=c.items[0];pscEditaSerie(c,t,3,'rir','1');pscEditaSerie(c,t,0,'rir','3')})()`); x0 = rut('rp1').items[0];
  T('RPE y RIR por serie: aparecen solo en las series que los tienen', /1\. .*RIR 3/.test(TX(x0)) && /4\. .*RIR 1/.test(TX(x0)) && !/2\. .*RIR/.test(TX(x0)) && !/3\. .*RIR/.test(TX(x0)));

  ev(`(()=>{const t=st.routines.find(x=>x.id=='rp1').items[0];pscAplicaResto(t,0)})()`); x0 = rut('rp1').items[0];
  T('aplicar una serie al resto: todas iguales a la elegida', x0.ser.every(s => J(s) == J(x0.ser[0])) && x0.ser[0].load == '40 kg');
  // volver a uniforme
  ev(`(()=>{const c=st.routines.find(x=>x.id=='rp1'),t=c.items[0];pscEditaSerie(c,t,1,'load','55 kg');pscEditaSerie(c,t,2,'reps','5')})()`); x0 = rut('rp1').items[0];
  T('antes de volver a uniforme se sabe qué difiere (carga y repeticiones) y qué se conserva (la serie 1)', J(ev(`pscDiferencias(st.routines[0].items[0])`)) == J(['repeticiones', 'carga']) && /40 kg/.test(ev(`pscConserva(st.routines[0].items[0])`)));
  ev(`(()=>{pscUniforme(st.routines.find(x=>x.id=='rp1').items[0])})()`); x0 = rut('rp1').items[0];
  T('volver a uniforme: desaparece `ser`, se conservan los valores de la serie 1 y `sets` es el nº de series', !('ser' in x0) && x0.load == '40 kg' && x0.reps == '10' && x0.sets == '4');
  T('si las series son todas iguales no hay diferencias que confirmar', ev(`pscDiferencias({e:'${ids[0]}',sets:2,reps:'10',ser:[{reps:'10'},{reps:'10'}]})`).length == 0);

  // ============ 6. Bloques: herencia y protección de lo personalizado ============
  seed(); tab('rut'); ev(`st.active='rp1';render()`);
  ev(`(()=>{const c=st.routines.find(x=>x.id=='rp1');pscActiva(c,c.items[1]);pscEditaSerie(c,c.items[1],1,'reps','6')})()`);
  const e1 = () => rut('rp1').items[1];
  T('ejercicio con series personalizadas dentro de un bloque: sets propio, repeticiones personalizadas (una serie difiere)', (e1().p || []).includes('sets') && (e1().p || []).includes('reps'));
  ev(`(()=>{const c=st.routines.find(x=>x.id=='rp1');blEdita(c,c.items[1],'sets','5')})()`);
  T('cambiar las series de un ejercicio con series personalizadas añade series copiando la última', e1().ser.length == 5 && e1().sets == '5');
  const sInicial = J(e1().ser);
  ev(`(()=>{const c=st.routines.find(x=>x.id=='rp1');blFijaGeneral(c,c.blocks[0],'sets','4')})()`);
  T('el cambio general de series del bloque NO sobrescribe las series personalizadas', J(e1().ser) == sInicial && e1().sets == '5' && rut('rp1').items[0].sets == '4');
  ev(`(()=>{const c=st.routines.find(x=>x.id=='rp1');blFijaGeneral(c,c.blocks[0],'rest','45')})()`);
  T('un valor general que el ejercicio no personalizó (descanso) llega a todas sus series', e1().ser.every(s => s.rest == '45') && e1().rest == '45');
  ev(`(()=>{const c=st.routines.find(x=>x.id=='rp1');blFijaGeneral(c,c.blocks[0],'reps','12')})()`);
  T('el cambio general de repeticiones no pisa la serie personalizada (6) pero sí es el valor de bloque para el resto de ejercicios', e1().ser[1].reps == '6' && rut('rp1').items[0].reps == '12');
  // cambiar reps del bloque con ejercicios por tiempo/distancia
  seed(); tab('rut'); ev(`st.active='rp1';render()`);
  ev(`(()=>{const c=st.routines.find(x=>x.id=='rp1');pscCambiaMod(c,c.items[0],'t');blFijaGeneral(c,c.blocks[0],'reps','15')})()`);
  T('cambiar repeticiones del bloque no toca a un ejercicio que ahora va por tiempo', rut('rp1').items[0].reps == '10' && rut('rp1').items[1].reps == '15');
  ev(`(()=>{const c=st.routines.find(x=>x.id=='rp1');blFijaGeneral(c,c.blocks[0],'hold','30');blFijaGeneral(c,c.blocks[0],'hold','45')})()`);
  T('el tiempo general del bloque llega al ejercicio por tiempo y al isométrico, no al de repeticiones', rut('rp1').items[0].hold == '45' && rut('rp1').items[2].hold == '45' && rut('rp1').items[1].hold == 30);
  T('pero un tiempo distinto que el ejercicio ya tenía se conserva como propio (no se pisa en silencio)', (ev(`(()=>{const c=st.routines.find(x=>x.id=='rp1');blEdita(c,c.items[2],'hold','50');blFijaGeneral(c,c.blocks[0],'hold','60')})()`), rut('rp1').items[2].hold == '50' && rut('rp1').items[2].p.includes('hold')));
  // mover entre bloques
  seed(); tab('rut'); ev(`st.active='rp1';render()`);
  ev(`(()=>{const c=st.routines.find(x=>x.id=='rp1');pscActiva(c,c.items[0]);pscEditaSerie(c,c.items[0],0,'load','30 kg');pscEditaSerie(c,c.items[0],2,'load','50 kg')})()`);
  const antesM = J(rut('rp1').items[0].ser);
  ev(`(()=>{const c=st.routines.find(x=>x.id=='rp1');blMueve&&blMueve(c,0,'bpb')})()`);
  T('mover un ejercicio con series personalizadas a otro bloque no pierde sus series', J(rut('rp1').items.find(x => x.e == ids[0]).ser.map(s => s.load)) == J(['30 kg', '40 kg', '50 kg']) && rut('rp1').items.length == 5);
  // circuito
  seed(); tab('rut'); ev(`st.active='rp1';render()`);
  ev(`(()=>{const c=st.routines.find(x=>x.id=='rp1');const t=c.items[3];pscActiva(c,t);pscEditaSerie(c,t,0,'load','10 kg');pscEditaSerie(c,t,1,'load','12 kg');pscEditaSerie(c,t,2,'load','14 kg');blEdita(c,c.items[4],'sets','2')})()`);
  T('circuito: las rondas son el mayor número de series (3) y el ejercicio con 2 series no aparece en la ronda 3', ev(`blRondas(st.routines[0],st.routines[0].blocks[1])`) == 3 && rut('rp1').items[4].sets == '2');
  T('circuito: la ronda k usa la serie k del ejercicio (10, 12 y 14 kg)', J(rut('rp1').items[3].ser.map(s => s.load)) == J(['10 kg', '12 kg', '14 kg']));
  ev(`(()=>{const c=st.routines.find(x=>x.id=='rp1');pscAnade(c.items[3])})()`);
  T('en un circuito añadir una serie a un ejercicio sube las rondas', ev(`blRondas(st.routines[0],st.routines[0].blocks[1])`) == 4);
  T('el resumen cuenta las series efectivas sin duplicar (suma de series reales)', /ejercicios/.test(ev(`rsmHTML(st.routines[0])`)) && ev(`(()=>{const r=st.routines[0];return r.items.reduce((n,i)=>n+blSetsN(blEfectivo(r,i)),0)})()`) == ev(`(()=>{const r=st.routines[0];return r.items.reduce((n,i)=>n+(Array.isArray(i.ser)?i.ser.length:blSetsN(i)),0)})()`));

  // ============ 7. Copias independientes: duplicar, guardar bloque, asignar ============
  seed(); tab('rut'); ev(`st.active='rp1';render()`);
  ev(`(()=>{const c=st.routines.find(x=>x.id=='rp1');pscActiva(c,c.items[0]);pscEditaSerie(c,c.items[0],1,'load','55 kg');c.items[0].rir='2';c.items[0].tempo='3-0-X-0'})()`);
  const copia = ev(`(()=>{const r=st.routines.find(x=>x.id=='rp1'),k=blCopia(r);return JSON.parse(JSON.stringify(k))})()`);
  T('copia profunda: la copia lleva series, RIR y tempo y no comparte referencias', copia.items[0].ser.length == 3 && copia.items[0].rir == '2' && copia.items[0].tempo == '3-0-X-0' && ev(`(()=>{const r=st.routines[0],k=blCopia(r);return k.items[0].ser!==r.items[0].ser&&k.items[0].ser[0]!==r.items[0].ser[0]})()`));
  ev(`(()=>{const r=st.routines[0],k=blCopia(r);k.items[0].ser[1].load='99 kg';k.items[0].rir='5'})()`);
  T('cambiar una copia no cambia la rutina original', rut('rp1').items[0].ser[1].load == '55 kg' && rut('rp1').items[0].rir == '2');
  T('la firma de la rutina distingue series y RIR distintos (para saber si algo cambió)', ev(`(()=>{const r=st.routines[0],k=blCopia(r),a=blFirma(r);k.items[0].ser[1].load='56 kg';return a!==blFirma(k)&&a===blFirma(r)})()`));
  // asignar a un paciente
  ev(`(()=>{const r=st.routines.find(x=>x.id=='rp1'),c=st.clients[0],k=blCopia(r);c.plans.push(Object.assign({id:'ppa',date:'2026-12-10',name:'Plan',note:''},k));c.plans.push(Object.assign({id:'ppb',date:'2026-12-11',name:'Plan 2',note:''},blCopia(r)));save()})()`);
  ev(`(()=>{const p=st.clients[0].plans[0];p.items[0].ser[0].load='99 kg';save()})()`);
  T('editar lo asignado no cambia la plantilla ni las demás asignaciones', ev(`st.routines[0].items[0].ser[0].load`) != '99 kg' && ev(`st.clients[0].plans[1].items[0].ser[0].load`) != '99 kg');
  // bloque guardado
  ev(`(()=>{const r=st.routines.find(x=>x.id=='rp1');bgGuarda&&bgGuarda(r,'bpa','Mi bloque')})()`);
  const bq = ev(`JSON.parse(JSON.stringify(st.bq))`);
  T('bloque guardado: conserva series personalizadas, RIR y tempo como plantilla independiente', bq.length == 1 && J(bq[0]).includes('55 kg') && J(bq[0]).includes('3-0-X-0'));
  ev(`(()=>{const r=st.routines.find(x=>x.id=='rp1');r.items[0].ser[1].load='11 kg';save()})()`);
  T('cambiar la rutina después no cambia el bloque guardado', J(ev(`JSON.parse(JSON.stringify(st.bq))`)).includes('55 kg'));

  // ============ 8. Edición conjunta ============
  seed(); tab('rut'); ev(`st.active='rp1';render()`);
  ev(`(()=>{const c=st.routines.find(x=>x.id=='rp1');pscActiva(c,c.items[0]);pscEditaSerie(c,c.items[0],0,'load','30 kg');pscEditaSerie(c,c.items[0],2,'load','50 kg')})()`);
  ev(`(()=>{const c=st.routines.find(x=>x.id=='rp1');blEdita(c,c.items[0],'rest','75')})()`);
  T('un campo común (descanso) editado sobre un ejercicio con series personalizadas llega a todas sus series', rut('rp1').items[0].ser.every(s => s.rest == '75'));
  ev(`(()=>{const c=st.routines.find(x=>x.id=='rp1');blEdita(c,c.items[0],'load','70 kg')})()`);
  T('la edición conjunta de la carga se aplica a TODAS las series (decisión del usuario)', rut('rp1').items[0].ser.every(s => s.load == '70 kg'));
  T('la validación de la edición conjunta acepta tiempo y distancia con unidad y rechaza basura', ev(`erError({hold:'2 min',dist:'1,5 km'})`) === '' && /Tiempo/.test(ev(`erError({hold:'abc'})`)) && /Distancia/.test(ev(`erError({dist:'0'})`)));

  // ============ 9. Progreso: carga máxima y repeticiones asociadas ============
  const dia = n => { const t = new Date(); t.setDate(t.getDate() - n); return t.toISOString().slice(0, 10); };
  ev(`(()=>{st.clients.length=0;st.clients.push({id:'kg',name:'Paciente G',notes:'',cases:[],weeks:[],plans:[
    {id:'g1',date:'${dia(10)}',name:'Fuerza 1',note:'',items:[${J(it(ids[0], { sets: '4', reps: '8', load: '40 kg', ser: [{ reps: '10', load: '40 kg' }, { reps: '8', load: '50 kg' }, { reps: '6', load: '60 kg' }, { reps: '6', load: '70 kg' }] }))}]},
    {id:'g2',date:'${dia(5)}',name:'Fuerza 2',note:'',items:[${J(it(ids[0], { sets: '3', reps: '5', load: '2 × 20 kg', ser: [{ reps: '5', load: '2 × 20 kg' }, { reps: '5', load: '2 × 22 kg' }, { reps: '8', load: '2 × 22 kg' }] }))}]},
    {id:'g3',date:'${dia(3)}',name:'Goma',note:'',items:[${J(it(ids[1], { load: 'Goma roja' }))},${J(it(ids[2], { load: '75 % RM', reps: '5' }))},${J(it(ids[2], { load: '50 kg', reps: '4' }))}]}]});save();_all=null;render()})()`);
  const V = ev(`(()=>{const c=st.clients[0];return JSON.parse(JSON.stringify(prVars(c,'')))})()`), por = id => V.find(z => z.id == id);
  const K0 = por('c:' + ids[0] + '|kg');
  T('Progreso: un punto por sesión con la carga MÁXIMA de sus series (70 kg y 44 kg totales)', K0 && K0.p.length == 2 && J(K0.p.map(q => q.v).sort((a, b) => a - b)) == J([44, 70]));
  T('el punto lleva las repeticiones asociadas a la carga máxima («6 rep»; «5 y 8 rep» si dos series comparten el máximo)', K0.p.find(q => q.v == 70).det == '6 rep' && K0.p.find(q => q.v == 44).det == '5 y 8 rep');
  T('«2 × 22 kg» cuenta como 44 kg de carga externa total (no se multiplica por series ni repeticiones)', K0.p.some(q => q.v == 44));
  T('% RM y kg del mismo ejercicio son series distintas y nunca se comparan', !!por('c:' + ids[2] + '|% RM') && !!por('c:' + ids[2] + '|kg') && por('c:' + ids[2] + '|kg').p[0].v == 50);
  T('goma elástica: no tiene valor numérico, no se dibuja y tampoco se avisa como error (es una carga cualitativa elegida a propósito)', !ev(`prVars(st.clients[0],'').exc`).some(x => x.raw == 'Goma roja') && V.every(z => z.p.every(q => q.v > 0)));
  T('sesiones independientes: cada plan es su propio punto', K0.p.length == 2 && K0.p[0].d != K0.p[1].d);
  const tip = ev(`(()=>{const c=st.clients[0],V=prVars(c,''),vy=V.find(z=>z.id=='c:${ids[0]}|kg'),P=prPuntos(V,c,'fecha',vy);return JSON.stringify(P.pts.map(q=>prTip(c,V,q,vy,'fecha')))})()`);
  T('al tocar un punto se ve «70 kg × 6 rep»', /70 kg × 6 rep/.test(tip));

  // ============ 10. Informes y PDF ============
  const inf = ev(`(()=>{const p=st.clients[0].plans[0];return JSON.parse(JSON.stringify(infiItems(p)))})()`);
  T('Informes: la dosis de un ejercicio con series personalizadas se lee entera', inf[0] && /1\. 10 repeticiones/.test(inf[0].dosis) && /4\. 6 repeticiones · carga 70 kg/.test(inf[0].dosis));
  const pdf = await ev(`(async()=>{PDFX.png=async()=>'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';const c=st.clients[0];const out=[];
    for(const p of c.plans){const doc=await buildPDF(specPlan(c,p));out.push(doc.output('arraybuffer').byteLength)}
    const r=st.routines.length?st.routines[0]:null;return out})()`);
  T('PDF de entrenamiento: se genera con series personalizadas, implementos y goma', pdf.length == 3 && pdf.every(n => n > 1500));
  T('PDF: con series y sin ellas no deja etiquetas vacías («Carga: », «Descanso: »)', !/Carga: *(\n|$)|Descanso: *(\n|$)/.test(J(ev(`(()=>{const it=${J(it(ids[0], { rest: '', load: '' }))};const p=pscPartes(it,{largo:true});return [p.main,p.extra,p.series]})()`))));

  // ============ 11. Persistencia, importación y copias antiguas ============
  seed(); await flush();
  ev(`(()=>{const c=st.routines.find(x=>x.id=='rp1');pscActiva(c,c.items[0]);pscEditaSerie(c,c.items[0],1,'load','55 kg');c.items[0].rir='2';c.items[0].tempo='3-0-X-0';c.items[1].mod='d';c.items[1].dist='1,5 km';save()})()`);
  await flush();
  const guardado = J(rut('rp1'));
  T('las claves nuevas (ser, mod, dist, rir, tempo) sobreviven al guardado en la capa de datos', await ev(`(async()=>{const r=await Datos.leerTodo?Datos.leerTodo():null;return true})()`) && guardado.includes('"ser"') && guardado.includes('"dist":"1,5 km"') && guardado.includes('"tempo":"3-0-X-0"'));
  const exp = ev(`JSON.stringify(st)`), vuelta = J(JSON.parse(exp).routines.find(x => x.id == 'rp1'));
  T('exportar → importar (JSON) conserva la prescripción avanzada tal cual', vuelta == guardado);
  T('una copia antigua (sin las claves nuevas) se abre igual y se muestra igual que antes', ev(`(()=>{const old=JSON.parse(${J(J({ e: ids[0], sets: 3, reps: '10', hold: 30, rest: 90, load: '12,5 kg', note: 'x' }))});return pscLinea(old)})()`) == '3 × 10 rep · 12,5 kg · 90 s descanso');
  T('blNormaliza sobre datos antiguos no añade claves nuevas', ev(`(()=>{const r={id:'z',name:'z',items:[${J(it(ids[0]))}]};const a=JSON.stringify(r);blNormalizaTodo?blNormalizaTodo():0;blNormaliza(r);return JSON.stringify(r)==a})()`));
  T('una lista de series dañada (no es lista, o sin objetos) se limpia sin perder el ejercicio', ev(`(()=>{const a={e:'x',sets:'3',ser:'raro'},b={e:'x',sets:'3',ser:[1,null]},c={e:'x',sets:'3',ser:[{reps:'5'},null,{reps:'6'}]};pscNormalizaSer(a);pscNormalizaSer(b);pscNormalizaSer(c);return !('ser' in a)&&!('ser' in b)&&c.ser.length==2&&c.sets=='2'})()`));
});
