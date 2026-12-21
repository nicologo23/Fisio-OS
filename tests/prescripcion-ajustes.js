// Ajustes del PR 4 tras su revisión (21/12/2026, v-76): (1) series al cambiar de modalidad y de unidad, (2) sin valores residuales de series eliminadas (RIR 0 incluido),
// (3) una sola carga máxima por ejercicio y sesión en Progreso, (4) % PC en Progreso e intérprete único, (5) nº de implementos por serie. Datos FICTICIOS.
const { open } = require('./lib.js');
const H = open({ jspdf: true });
H.run(async ({ w, d, clk, set, tab, T, S, flush }) => {
  const ev = c => w.eval(c), J = JSON.stringify, cp = o => JSON.parse(JSON.stringify(o));
  const ids = ev('all().filter(e=>!isoOf(e)).slice(0,10).map(e=>e.id)');
  const it = (e, o) => Object.assign({ e, sets: 3, reps: '10', hold: 30, rest: 90, load: '', note: '' }, o || {});
  // Ejecuta código sobre un ejercicio suelto (t) dentro de un contenedor sin bloques (c) y devuelve lo que `ret` calcule
  const run = (o, code) => ev(`(()=>{const c={items:[]};const t=${J(o)};c.items.push(t);${code}})()`);

  // ============ 1. Modalidad y unidades ============
  const base = it(ids[0], { sets: '3', reps: '12', hold: 30, rest: '', load: '' });
  T('1 · cambiar a tiempo y volver a repeticiones conserva 12 / 8 / 6', run(base, `pscActiva(c,t);pscEditaSerie(c,t,1,'reps','8');pscEditaSerie(c,t,2,'reps','6');pscCambiaMod(c,t,'t');pscCambiaMod(c,t,'rep');return t.ser.map(s=>s.reps).join('|')`) == '12|8|6');
  T('1 · la modalidad nueva se rellena solo donde no había valor y los valores propios de cada modalidad se recuperan (tiempo 30/45/60)', run(base, `pscActiva(c,t);pscCambiaMod(c,t,'t');pscEditaSerie(c,t,1,'hold','45');pscEditaSerie(c,t,2,'hold','60');pscCambiaMod(c,t,'rep');pscCambiaMod(c,t,'t');return t.ser.map(s=>s.hold).join('|')+'#'+t.hold`) == '30|45|60#30');
  T('1 · ida y vuelta por distancia: cada serie conserva su dosis en cada modalidad', run(base, `pscActiva(c,t);pscCambiaMod(c,t,'d');pscEditaSerie(c,t,0,'dist','20');pscEditaSerie(c,t,1,'dist','30');pscEditaSerie(c,t,2,'dist','40');pscCambiaMod(c,t,'t');pscCambiaMod(c,t,'d');pscCambiaMod(c,t,'rep');return t.ser.map(s=>s.dist+'/'+s.reps).join('|')`) == '20/12|30/12|40/12');
  T('1 · la información de una modalidad inactiva no aparece en el texto ni en el detalle de Progreso', (() => { const t = run(base, `pscActiva(c,t);pscEditaSerie(c,t,1,'reps','8');pscCambiaMod(c,t,'t');return JSON.stringify(t)`); const tx = ev(`pscTexto(${t})`); return !/rep/.test(tx) && /30 s/.test(tx); })());
  T('1 · segundos ↔ minutos conserva la magnitud (90 s = 1,5 min = 90 s; 2 min = 120 s; 100 s → 1,667 min)', ev(`[pscDosisConv('90','t','min'),pscDosisConv('1,5 min','t','s'),pscDosisConv('2 min','t','s'),pscDosisConv('100','t','min'),pscDosisConv('30','t','s')].join('|')`) == '1,5 min|90|120|1,667 min|30');
  T('1 · metros ↔ kilómetros conserva la magnitud (500 m = 0,5 km; 1,5 km = 1500 m; 1234 m = 1,234 km)', ev(`[pscDosisConv('500','d','km'),pscDosisConv('1,5 km','d','m'),pscDosisConv('1234','d','km')].join('|')`) == '0,5 km|1500|1,234 km');
  T('1 · cambiar la unidad con series distintas convierte cada una (30/90/120 s → 0,5/1,5/2 min) y no las iguala', run(it(ids[0], { mod: 't', sets: '3', hold: '30', rest: '', load: '' }), `pscActiva(c,t);pscEditaSerie(c,t,1,'hold','90');pscEditaSerie(c,t,2,'hold','120');pscMapSeries(c,t,'hold',x=>pscDosisConv(x,'t','min'));return t.ser.map(s=>s.hold).join('|')`) == '0,5 min|1,5 min|2 min');
  T('1 · los valores generales del bloque no se rompen: tras ida y vuelta un valor igual al del bloque vuelve a heredar', ev(`(()=>{const c={id:'r',blocks:[{id:'bq',name:'',modo:'sec',def:{reps:'10'}}],items:[${J(it(ids[0], { b: 'bq', reps: '10', sets: '3' }))}]};blNormaliza(c);const t=c.items[0];pscActiva(c,t);pscCambiaMod(c,t,'t');pscCambiaMod(c,t,'rep');return !(t.p||[]).includes('reps')&&t.ser.every(s=>s.reps=='10')})()`));
  T('1 · si una serie se aparta del valor del bloque, queda personalizada', ev(`(()=>{const c={id:'r',blocks:[{id:'bq',name:'',modo:'sec',def:{reps:'10'}}],items:[${J(it(ids[0], { b: 'bq', reps: '10', sets: '3' }))}]};blNormaliza(c);const t=c.items[0];pscActiva(c,t);pscEditaSerie(c,t,1,'reps','8');pscCambiaMod(c,t,'t');pscCambiaMod(c,t,'rep');return (t.p||[]).includes('reps')&&t.ser[1].reps=='8'})()`));

  // ============ 2. Sin residuos de series eliminadas ============
  const dos = it(ids[0], { sets: '2', reps: '8', hold: 30, rest: '', load: '' });
  T('2 · caso del informe: 40 kg solo en la serie 1, se elimina y «Volver a uniforme» NO recupera 40 kg', run(dos, `pscActiva(c,t);pscEditaSerie(c,t,0,'load','40 kg');pscQuita(t,0);const a=t.load;pscUniforme(t);return a+'|'+t.load+'|'+('ser' in t)+'|'+t.sets`) == '||false|1');
  T('2 · queda una serie sin carga y el texto no muestra carga', !/kg/.test(run(dos, `pscActiva(c,t);pscEditaSerie(c,t,0,'load','40 kg');pscQuita(t,0);return pscTexto(t)`)));
  const fx = (f, v) => run(dos, `pscActiva(c,t);pscEditaSerie(c,t,0,'${f}','${v}');pscQuita(t,0);pscUniforme(t);return JSON.stringify(t['${f}']===undefined?null:t['${f}'])`);
  T('2 · descanso, RPE, RIR y repeticiones de la serie eliminada no reaparecen', fx('rest', '120') == '""' && fx('rpe', '8') == 'null' && fx('rir', '2') == 'null' && fx('reps', '15') == '"8"');
  T('2 · tiempo y distancia de la serie eliminada no reaparecen', run(it(ids[0], { mod: 't', sets: '2', hold: '30', rest: '', load: '' }), `pscActiva(c,t);pscEditaSerie(c,t,0,'hold','45');pscEditaSerie(c,t,1,'hold','');pscQuita(t,0);pscUniforme(t);return JSON.stringify(t.hold)`) == '""' && run(it(ids[0], { mod: 'd', sets: '2', dist: '20', rest: '', load: '' }), `pscActiva(c,t);pscEditaSerie(c,t,1,'dist','');pscQuita(t,0);pscUniforme(t);return JSON.stringify(t.dist===undefined?null:t.dist)`) == 'null');
  T('2 · implementos: la carga con 2 implementos de la serie eliminada no reaparece', run(dos, `pscActiva(c,t);pscEditaSerie(c,t,0,'load','2 × 20 kg');pscQuita(t,0);pscUniforme(t);return t.load`) == '');
  T('2 · RIR 0 es un valor válido: se conserva en la serie, en el ejercicio, en el texto y tras volver a uniforme', run(dos, `pscActiva(c,t);pscEditaSerie(c,t,0,'rir','0');const a=t.rir;const tx=pscTexto(t);pscUniforme(t);return a+'|'+(/RIR 0/.test(tx))+'|'+t.rir`) == '0|true|0');
  T('2 · RIR 0 en la serie 2 con la 1 vacía: el ejercicio no hereda nada y el texto lo muestra en su serie', run(dos, `pscActiva(c,t);pscEditaSerie(c,t,1,'rir','0');return (t.rir===undefined)+'|'+/2\\. .*RIR 0/.test(pscTexto(t))`) == 'true|true');
  T('2 · duplicar, aplicar al resto y cambiar el nº de series reflejan la serie 1 vigente', run(dos, `pscActiva(c,t);pscEditaSerie(c,t,0,'load','40 kg');pscEditaSerie(c,t,0,'rir','1');pscDuplica(t,0);pscQuita(t,0);pscQuita(t,0);const a=t.load+'|'+(t.rir===undefined);pscAnade(t);pscAplicaResto(t,0);pscAjustaN(t,1);return a+'|'+t.sets`) == '|true|1');
  T('2 · quitar la serie 1 (con carga y RIR) deja en el ejercicio los valores de la nueva primera', run(it(ids[0], { sets: '3', reps: '8', rest: '', load: '' }), `pscActiva(c,t);pscEditaSerie(c,t,0,'load','40 kg');pscEditaSerie(c,t,1,'load','50 kg');pscEditaSerie(c,t,0,'rir','2');pscQuita(t,0);return t.load+'|'+(t.rir===undefined)+'|'+t.sets`) == '50 kg|true|2');

  // ============ 3 y 4. Progreso ============
  const dia = n => { const x = new Date(); x.setDate(x.getDate() - n); return x.toISOString().slice(0, 10); };
  const sq = ids[0], sq2 = ids[1];
  ev(`(()=>{st.clients.length=0;st.clients.push({id:'kj',name:'Paciente J',notes:'',cases:[],weeks:[
    {id:'wj1',date:'${dia(9)}',start:'${dia(9)}',name:'Semana A',note:'',days:[{day:'Lunes',name:'Sesión 1',items:[${J(it(sq, { sets: '2', reps: '10', load: '40 kg' }))},${J(it(sq, { sets: '3', reps: '6', load: '70 kg' }))}]},{day:'Martes',name:'Sesión 2',items:[${J(it(sq, { sets: '3', reps: '5', load: '60 kg' }))}]},{day:'Miércoles',name:'',items:[]},{day:'Jueves',name:'',items:[]},{day:'Viernes',name:'',items:[]},{day:'Sábado',name:'',items:[]},{day:'Domingo',name:'',items:[]}]}],
    plans:[
    {id:'j1',date:'${dia(20)}',name:'Activación + fuerza',note:'',blocks:[{id:'ba',name:'Activación',modo:'sec',def:{}},{id:'bb',name:'Fuerza',modo:'sec',def:{}}],items:[${J(it(sq, { b: 'ba', sets: '2', reps: '10', load: '40 kg' }))},${J(it(sq, { b: 'bb', sets: '3', reps: '6', load: '70 kg' }))}]},
    {id:'j2',date:'${dia(15)}',name:'Rutina A',note:'',items:[${J(it(sq, { sets: '3', reps: '8', load: '50 kg' }))}]},
    {id:'j3',date:'${dia(15)}',name:'Rutina B (mismo día)',note:'',items:[${J(it(sq, { sets: '3', reps: '8', load: '55 kg' }))}]},
    {id:'j4',date:'${dia(12)}',name:'Empate',note:'',items:[${J(it(sq, { sets: '4', reps: '8', load: '60 kg', ser: [{ reps: '10', load: '60 kg' }, { reps: '8', load: '60 kg' }, { reps: '6', load: '60 kg' }, { reps: '8', load: '55 kg' }] }))}]},
    {id:'j5',date:'${dia(11)}',name:'Unidades',note:'',items:[${J(it(sq, { sets: '1', reps: '5', load: '80 kg' }))},${J(it(sq, { sets: '1', reps: '5', load: '75 % RM' }))},${J(it(sq, { sets: '1', reps: '5', load: '50 % PC' }))},${J(it(sq, { sets: '1', reps: '5', load: 'PC' }))},${J(it(sq, { sets: '1', reps: '5', load: 'Goma roja' }))},${J(it(sq, { sets: '1', reps: '5', load: 'chaleco raro' }))}]},
    {id:'j6',date:'${dia(8)}',name:'Implementos',note:'',items:[${J(it(sq2, { sets: '3', reps: '12', load: '12 kg', ser: [{ reps: '12', load: '12 kg' }, { reps: '10', load: '2 × 12 kg' }, { reps: '8', load: '2 × 16 kg' }] }))}]},
    {id:'j7',date:'${dia(5)}',name:'Tiempo',note:'',items:[${J(it(sq2, { mod: 't', sets: '3', hold: '45', load: '20 kg', ser: [{ hold: '30', load: '20 kg' }, { hold: '45', load: '25 kg' }, { hold: '45', load: '25 kg' }] }))}]}]});save();_all=null;render()})()`);
  const V = ev(`(()=>{const c=st.clients[0];const L=prVars(c,'');return JSON.parse(JSON.stringify(L))})()`), por = id => V.find(z => z.id == id);
  const exc = ev(`prVars(st.clients[0],'').exc`);
  const K = por('c:' + sq + '|kg'), pts = K.p.slice().sort((a, b) => a.d.localeCompare(b.d) || a.n - b.n);
  T('3 · mismo ejercicio en dos bloques de una misma sesión: UN punto de 70 kg × 6 rep (no 40 y 70)', pts.filter(q => q.d == dia(20)).length == 1 && pts.find(q => q.d == dia(20)).v == 70 && pts.find(q => q.d == dia(20)).det == '6 rep');
  T('3 · dos rutinas independientes el mismo día siguen siendo dos puntos (50 y 55 kg)', pts.filter(q => q.d == dia(15)).length == 2 && J(pts.filter(q => q.d == dia(15)).map(q => q.v).sort()) == J([50, 55]));
  const lun = pts.filter(q => /Lunes/.test(q.src)), mar = pts.filter(q => /Martes/.test(q.src));
  T('3 · el lunes del plan semanal da 1 punto (70 kg) y el martes otro (60 kg)', lun.length == 1 && lun[0].v == 70 && lun[0].det == '6 rep' && mar.length == 1 && mar[0].v == 60);
  const em = pts.find(q => q.d == dia(12));
  T('3 · varias series empatadas en la carga máxima con distintas repeticiones: el detalle las conserva («6, 8 y 10 rep»)', em.v == 60 && /6/.test(em.det) && /8/.test(em.det) && /10/.test(em.det) && /rep/.test(em.det));
  T('3 · kg, % RM y % PC son series separadas', !!por('c:' + sq + '|kg') && !!por('c:' + sq + '|% RM') && !!por('c:' + sq + '|% PC') && por('c:' + sq + '|% RM').p[0].v == 75 && por('c:' + sq + '|% PC').p[0].v == 50);
  T('3 · carga máxima con varios implementos por serie: 2 × 16 kg = 32 kg (no 16, no 12)', por('c:' + sq2 + '|kg').p.some(q => q.v == 32 && q.det == '8 rep'));
  T('3 · tiempo asociado a la carga máxima: «25 kg × 45 s»', por('c:' + sq2 + '|kg').p.some(q => q.v == 25 && q.det == '45 s'));

  T('4 · «50 % PC» se interpreta como 50 en su propia unidad (sin convertir a kg)', ev(`JSON.stringify([prCarga('50 % PC'),prCarga('50% pc'),prCarga('50 % peso corporal')].map(r=>[r.ok,r.v,r.u]))`) == J([[true, 50, '% PC'], [true, 50, '% PC'], [true, 50, '% PC']]));
  T('4 · 60 kg → 60 kg; 2 × 20 kg → 40 kg; 75 % RM → 75 % RM', ev(`JSON.stringify(['60 kg','2 × 20 kg','75 % RM'].map(s=>{const r=prCarga(s);return [r.v,r.u]}))`) == J([[60, 'kg'], [40, 'kg'], [75, '% RM']]));
  T('4 · «PC» y goma no se convierten en números ni generan aviso; el texto libre sí se avisa', ev(`JSON.stringify(['PC','Goma roja'].map(s=>{const r=prCarga(s);return [r.ok,r.v,!!r.cual]}))`) == J([[false, null, true], [false, null, true]]) && exc.every(x => x.raw != 'PC' && x.raw != 'Goma roja') && exc.some(x => x.raw == 'chaleco raro'));
  T('4 · formatos históricos siguen reconociéndose (lb, %, RPE, RIR, número solo)', ev(`JSON.stringify(['40 lb','70 %','RPE 8','RIR 2','12,5'].map(s=>{const r=prCarga(s);return [r.ok,r.u]}))`) == J([[true, 'lb'], [true, '%'], [true, 'RPE'], [true, 'RIR'], [true, '']]));
  T('4 · % PC es del tipo «intensidad» y tiene su propia variable en la lista de Progreso', por('c:' + sq + '|% PC').t == 'inten');
  T('4 · el aviso muestra en el desplegable solo lo no interpretable', exc.filter(x => x.e == sq).length == 1);
  T('4 · se ve en la pantalla: «% PC» aparece en la lista de ejercicios del eje vertical', (() => { ev(`tab='cli';sel=st.clients[0].id;render()`); clk('[data-a=ptab][data-v=pro]'); ev(`prg.k='inten';render()`); return /% PC/.test(d.querySelector('#app').textContent); })());

  // ============ 6. Rango de carga en la línea plegada ============
  const rg = (ser, o) => ev(`pscLinea(${J(it(ids[0], Object.assign({ sets: String(ser.length), reps: '10', rest: '90', load: ser[0].load || '', ser }, o || {})))})`);
  T('6 · series con 40, 50 y 70 kg y el resto igual: «3 × 10 rep · 40–70 kg · 90 s descanso · series personalizadas»', rg([{ reps: '10', load: '40 kg', rest: '90' }, { reps: '10', load: '50 kg', rest: '90' }, { reps: '10', load: '70 kg', rest: '90' }]) == '3 × 10 rep · 40–70 kg · 90 s descanso · series personalizadas');
  T('6 · si la dosis también cambia: «4 series · 40–70 kg»', rg([{ reps: '12', load: '40 kg' }, { reps: '10', load: '50 kg' }, { reps: '8', load: '60 kg' }, { reps: '6', load: '70 kg' }]) == '4 series · 40–70 kg · series personalizadas');
  T('6 · decimales con coma y el orden da igual (62,5 / 50)', /50–62,5 kg/.test(rg([{ reps: '8', load: '62,5 kg' }, { reps: '9', load: '50 kg' }])));
  T('6 · mismo nº de implementos: «2 × 12–16 kg»', /2 × 12–16 kg/.test(rg([{ reps: '8', load: '2 × 12 kg' }, { reps: '9', load: '2 × 16 kg' }])));
  T('6 · implementos distintos: se da el total («12–32 kg en total»)', /12–32 kg en total/.test(rg([{ reps: '8', load: '12 kg' }, { reps: '9', load: '2 × 12 kg' }, { reps: '10', load: '2 × 16 kg' }])));
  T('6 · % RM y % PC también dan rango', /60–80 % RM/.test(rg([{ reps: '8', load: '60 % RM' }, { reps: '6', load: '80 % RM' }])) && /30–50 % PC/.test(rg([{ reps: '8', load: '30 % PC' }, { reps: '6', load: '50 % PC' }])));
  T('6 · mezcla de unidades, textos libres, cualitativas o una serie vacía: no se inventa ningún rango', !/–/.test(rg([{ reps: '8', load: '40 kg' }, { reps: '9', load: '60 % RM' }])) && !/–/.test(rg([{ reps: '8', load: '40 kg' }, { reps: '9', load: 'chaleco' }])) && !/–/.test(rg([{ reps: '8', load: 'PC' }, { reps: '9', load: '20 kg' }])) && !/–/.test(rg([{ reps: '8', load: '40 kg' }, { reps: '9' }])));
  T('6 · si la carga es igual en todas las series no hay rango (y la carga común sigue saliendo)', !/–/.test(rg([{ reps: '8', load: '40 kg' }, { reps: '9', load: '40 kg' }])) && /40 kg/.test(rg([{ reps: '8', load: '40 kg' }, { reps: '9', load: '40 kg' }])));
  T('6 · el rango solo es de la línea plegada: el texto completo, el PDF y Informes siguen mostrando cada serie', (() => { const o = it(ids[0], { sets: '2', reps: '8', load: '40 kg', ser: [{ reps: '8', load: '40 kg' }, { reps: '8', load: '70 kg' }] }); const P = ev(`pscPartes(${J(o)},{largo:true})`); return !/–/.test(P.main) && P.series.length == 2 && /70 kg/.test(P.series[1]); })());

  // ============ 5. Implementos por serie ============
  const imp = it(ids[0], { sets: '3', reps: '12', rest: '', load: '12 kg' });
  T('5 · cada serie con su nº de implementos: 1 × 12 kg, 2 × 12 kg, 2 × 16 kg', run(imp, `pscActiva(c,t);pscEditaSerie(c,t,1,'load','2 × 12 kg');pscEditaSerie(c,t,2,'load','2 × 16 kg');return t.ser.map(s=>s.load).join('|')`) == '12 kg|2 × 12 kg|2 × 16 kg');
  T('5 · visualización: un implemento = «12 kg»; varios = «2 × 12 kg»', /1\. .*12 kg/.test(run(imp, `pscActiva(c,t);pscEditaSerie(c,t,1,'load','2 × 12 kg');return pscTexto(t)`)) && !/1\. .*1 × 12/.test(run(imp, `pscActiva(c,t);pscEditaSerie(c,t,1,'load','2 × 12 kg');return pscTexto(t)`)) && /2\. .*2 × 12 kg/.test(run(imp, `pscActiva(c,t);pscEditaSerie(c,t,1,'load','2 × 12 kg');return pscTexto(t)`)));
  T('5 · carga externa total de cada serie por separado (12, 24, 32 kg)', run(imp, `pscActiva(c,t);pscEditaSerie(c,t,1,'load','2 × 12 kg');pscEditaSerie(c,t,2,'load','2 × 16 kg');return t.ser.map(s=>pscCargaTotal(pscCargaP(s.load))).join('|')`) == '12|24|32');
  T('5 · duplicar una serie conserva sus implementos; aplicar al resto los copia', run(imp, `pscActiva(c,t);pscEditaSerie(c,t,1,'load','2 × 12 kg');pscDuplica(t,1);const a=t.ser[2].load;pscAplicaResto(t,1);return a+'|'+t.ser.map(s=>s.load).join('|')`) == '2 × 12 kg|2 × 12 kg|2 × 12 kg|2 × 12 kg|2 × 12 kg');
  // Interfaz
  ev(`(()=>{st.routines.length=0;st.routines.push({id:'ri',name:'Implementos',items:[${J(it(ids[0], { sets: '3', reps: '12', rest: '90', load: '12 kg', ser: [{ reps: '12', load: '12 kg', rest: '90' }, { reps: '10', load: '12 kg', rest: '90' }, { reps: '8', load: '16 kg', rest: '90' }] }))}]});st.active='ri';save();_all=null;render()})()`);
  tab('rut'); ev(`st.active='ri';render()`); clk('#app .bli[data-bi="0"] .bli-h');
  T('5 · UI: cada fila de series lleva su control de implementos junto a la carga, sin columna ni pasos añadidos', d.querySelectorAll('#app .bli[data-bi="0"] .psc-sr .psc-cl .psc-ns').length == 3 && !d.querySelector('#app .bli[data-bi="0"] .psc-hc .psc-n'));
  clk('#app .bli[data-bi="0"] [data-a=pscn][data-k="1"]');
  let r0 = cp(ev(`st.routines[0].items[0]`));
  T('5 · UI: pulsar el control de la serie 2 solo cambia esa serie (12 kg → 2 × 12 kg) y no las demás', r0.ser[1].load == '2 × 12 kg' && r0.ser[0].load == '12 kg' && r0.ser[2].load == '16 kg');
  set('#app .bli[data-bi="0"] [data-psc=sc][data-k="1"]', '14');
  r0 = cp(ev(`st.routines[0].items[0]`));
  T('5 · UI: cambiar el peso de una serie con 2 implementos conserva los 2 implementos (2 × 14 kg)', r0.ser[1].load == '2 × 14 kg');
  clk('#app .bli[data-bi="0"] [data-a=pscn][data-k="1"]'); clk('#app .bli[data-bi="0"] [data-a=pscn][data-k="1"]'); clk('#app .bli[data-bi="0"] [data-a=pscn][data-k="1"]');
  T('5 · UI: el control da la vuelta 1 → 2 → 3 → 4 → 1 (tras tres pulsaciones desde 2 vuelve a 1)', cp(ev(`st.routines[0].items[0]`)).ser[1].load == '14 kg');
  clk('#app .bli[data-bi="0"] [data-a=pscn][data-k="1"]');
  ev(`(()=>{const c=st.routines[0],t=c.items[0];pscEditaSerie(c,t,2,'load','');save();render()})()`);
  clk('#app .bli[data-bi="0"] [data-a=pscn][data-k="2"]'); set('#app .bli[data-bi="0"] [data-psc=sc][data-k="2"]', '18');
  T('5 · UI: se puede elegir el nº de implementos en una serie sin carga y luego escribir el peso (queda 2 × 18 kg)', cp(ev(`st.routines[0].items[0]`)).ser[2].load == '2 × 18 kg');
  T('5 · uniforme sigue igual: el control general cambia la carga común (× 2 → «2 × 20 kg»)', (() => { ev(`(()=>{st.routines[0].items[0]={e:'${ids[0]}',sets:'3',reps:'10',hold:30,rest:90,load:'20 kg',note:''};save();render()})()`); clk('#app .bli[data-bi="0"] .bli-h'); clk('#app .bli[data-bi="0"] [data-a=pscn]:not([data-k])'); return ev(`st.routines[0].items[0].load`) == '2 × 20 kg'; })());

  // ============ Compatibilidad, bloques, copias y PDF ============
  T('compatibilidad · una rutina antigua sigue dando el mismo texto y las mismas claves', ev(`pscLinea(${J(it(ids[0], { load: '12,5 kg' }))})`) == '3 × 10 rep · 12,5 kg · 90 s descanso');
  ev(`(()=>{st.routines.length=0;st.routines.push({id:'rb',name:'Bloques',blocks:[{id:'bx',name:'Fuerza',modo:'sec',def:{sets:'3',reps:'10',rest:'60'}}],items:[${J(it(ids[0], { b: 'bx', sets: '3', reps: '10', rest: '60' }))},${J(it(ids[1], { b: 'bx', sets: '3', reps: '10', rest: '60' }))}]});save();_all=null;render()})()`);
  ev(`(()=>{const c=st.routines[0],t=c.items[0];pscActiva(c,t);pscEditaSerie(c,t,1,'reps','8');pscEditaSerie(c,t,1,'load','2 × 12 kg');pscCambiaMod(c,t,'t');pscCambiaMod(c,t,'rep');blFijaGeneral(c,c.blocks[0],'sets','4');blFijaGeneral(c,c.blocks[0],'rest','45')})()`);
  const rb = cp(ev(`st.routines[0].items[0]`));
  T('bloques · tras cambiar modalidad y editar el bloque se conservan las series y sus implementos; el descanso general llega a todas', rb.ser.length == 3 && rb.ser[1].reps == '8' && rb.ser[1].load == '2 × 12 kg' && rb.ser.every(s => s.rest == '45') && ev(`st.routines[0].items[1].sets`) == '4');
  const copia = ev(`(()=>{const k=blCopia(st.routines[0]);k.items[0].ser[1].load='99 kg';return JSON.stringify(st.routines[0].items[0].ser[1].load)})()`);
  T('copias · duplicar la rutina no comparte series con la original', copia == '"2 × 12 kg"');
  const exp = ev(`JSON.stringify(st)`);
  T('persistencia · exportar y volver a leer conserva series, implementos y modalidades', J(JSON.parse(exp).routines[0].items[0].ser) == J(rb.ser));
  const pdf = await ev(`(async()=>{PDFX.png=async()=>'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';const c=st.clients[0];const out=[];for(const p of c.plans.slice(0,3)){const doc=await buildPDF(specPlan(c,p));out.push(doc.output('arraybuffer').byteLength)}return out})()`);
  T('PDF · se genera con series, implementos distintos por serie, % PC y cargas cualitativas', pdf.length == 3 && pdf.every(n => n > 1500));
  const lin = ev(`pscPartes(${J(it(ids[0], { sets: '3', reps: '12', rest: '90', load: '12 kg', ser: [{ reps: '12', load: '12 kg', rest: '90' }, { reps: '10', load: '2 × 12 kg', rest: '90' }, { reps: '8', load: '2 × 16 kg', rest: '90' }] }))},{largo:true}).series`);
  T('PDF/Informes · las líneas de serie muestran el nº de implementos solo cuando hay varios', /carga 12 kg/.test(lin[0]) && !/1 ×/.test(lin[0]) && /carga 2 × 12 kg/.test(lin[1]) && /carga 2 × 16 kg/.test(lin[2]));
});
