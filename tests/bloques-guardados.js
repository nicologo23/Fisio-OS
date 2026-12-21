// Bloques guardados / reutilizables (PR 3 de «Ejercicio», 21/12/2026): guardar un bloque como plantilla, consultarla, añadirla (copia profunda e independiente), renombrar, eliminar,
// lo asignado (rutina asignada y día de plan semanal, siempre sobre el borrador), persistencia, copia de seguridad, sincronización entre dispositivos y dispositivo con código antiguo. Datos FICTICIOS.
const { open } = require('./lib.js');
const { IDBFactory } = require('fake-indexeddb');
const idb = new IDBFactory();
const H = open({ idb, jspdf: true });
H.run(async ({ w, d, clk, set, tab, T, S, flush }) => {
  const ev = c => w.eval(c), J = JSON.stringify, cp = o => JSON.parse(JSON.stringify(o));
  const ids = ev('all().filter(e=>!isoOf(e)).slice(0,10).map(e=>e.id)'), iso = ev('all().find(e=>isoOf(e)).id');
  const it = (e, o) => Object.assign({ e, sets: 3, reps: '10', hold: 30, rest: 90, load: '', note: '' }, o || {});
  const rut = id => cp(ev(`st.routines.find(x=>x.id=='${id}')`));
  const bq = () => cp(ev('st.bq||[]'));
  let PR = 'Plantilla de fuerza'; w.prompt = () => PR;

  // ---- Datos de prueba: una rutina con un circuito (valores generales, personalizados, notas, isométrico, descanso entre rondas e indicaciones) y un bloque secuencial ----
  ev(`(()=>{st.clients.length=0;st.routines.length=0;st.week={};st.bq=[];
    st.routines.push({id:'rg1',name:'Rutina origen',blocks:[{id:'bga',name:'Fuerza',modo:'cir',def:{sets:'4',reps:'6',rest:'60',load:'20 kg'},restR:'90',nota:'Cuidado con la espalda'},{id:'bgb',name:'',modo:'sec',def:{sets:'3'}}],
      items:[${J(it(ids[0], { b: 'bga', sets: '4', reps: '6', rest: '60', load: '20 kg', note: 'Lento' }))},${J(it(ids[1], { b: 'bga', sets: '4', reps: '8', rest: '60', load: '20 kg', p: ['reps'] }))},${J(it(iso, { b: 'bga', sets: '2', hold: 40, rest: '60', load: '20 kg', p: ['sets'] }))},${J(it(ids[2], { b: 'bgb', sets: '3' }))}]},
      {id:'rg2',name:'Rutina destino',items:[${J(it(ids[5]))}]});
    st.active='rg1';
    st.clients.push({id:'kg1',name:'Paciente G1',notes:'',cases:[],plans:[{id:'pg1',date:'2026-12-01',name:'Plan asignado',note:'',items:[${J(it(ids[6]))}]}],
      weeks:[{id:'wg1',date:'2026-12-01',start:'2026-12-07',name:'Semana asignada',note:'',days:['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'].map((x,i)=>i==0?{day:x,name:'Sesión',items:[${J(it(ids[7]))}]}:{day:x,name:'',items:[]})}]});
    save();_all=null;render()})()`);
  await flush(); tab('rut');
  const origen0 = J(rut('rg1')), bloqueA = cp(ev(`st.routines[0].blocks[0]`));

  // ---- Guardar como bloque ----
  clk('#app .blk[data-blk="bga"] [data-a=blmenu]');
  T('el menú de un bloque ofrece «Guardar como bloque» (y no hay pestaña nueva)', /Guardar como bloque/.test(d.querySelector('.blk-menu').textContent) && ev('TABS.length') >= 1 && !ev('JSON.stringify(TABS)').includes('guard'));
  clk('#app .blk[data-blk="bga"] [data-a=bgguarda]');
  const g1 = bq()[0];
  T('se guarda una plantilla con el nombre elegido', bq().length == 1 && g1.name == 'Plantilla de fuerza');
  T('conserva modo, valores generales, descanso entre rondas, indicaciones y orden de ejercicios', g1.modo == 'cir' && J(g1.def) == J(bloqueA.def) && g1.restR == '90' && g1.nota == 'Cuidado con la espalda' && J(g1.items.map(x => x.e)) == J([ids[0], ids[1], iso]));
  T('conserva valores efectivos, personalizados (p), notas y descansos de cada ejercicio, sin el id del bloque original', J(g1.items.map(x => [x.sets, x.reps, x.hold, x.rest, x.load, x.note, x.p || null])) == J([['4', '6', 30, '60', '20 kg', 'Lento', null], ['4', '8', 30, '60', '20 kg', '', ['reps']], ['2', '10', 40, '60', '20 kg', '', ['sets']]]) && g1.items.every(x => !('b' in x)));
  T('guardar la plantilla no modifica la rutina ni su bloque', J(rut('rg1')) == origen0);
  await flush(); T('hay un registro independiente por plantilla en la capa de datos (sincronizable)', ev(`!!Datos._idx().get('bloqueguardado/${g1.id}')`));
  PR = ''; clk('#app .blk[data-blk="bgb"] [data-a=blmenu]'); clk('#app .blk[data-blk="bgb"] [data-a=bgguarda]');
  T('con el nombre vacío se usa uno por defecto y el bloque sin nombre se guarda igual', bq().length == 2 && bq().find(x => x.items.length == 1).name == 'Bloque guardado');
  PR = null; clk('#app .blk[data-blk="bgb"] [data-a=blmenu]'); clk('#app .blk[data-blk="bgb"] [data-a=bgguarda]');
  T('cancelar el aviso del nombre no guarda nada', bq().length == 2);
  PR = 'Plantilla de fuerza';

  // ---- Consultar y añadir ----
  tab('rut'); ev(`st.active='rg2';render()`);
  clk('#app [data-a=bgabre][data-m="0"]');
  T('«Añadir bloque guardado» abre una hoja compacta sin salir de Rutinas, evita los gestos y muestra el destino', !!d.querySelector('.bgov') && ev('tab') == 'rut' && d.querySelector('.bgov').hasAttribute('data-noswipe') && /Rutina «Rutina destino»/.test(d.querySelector('.bgov').textContent));
  const fila = n => [...d.querySelectorAll('#bglist .bgr')].find(f => f.textContent.includes(n));
  T('cada plantilla indica nombre, modo y número de ejercicios', /Plantilla de fuerza/.test(fila('Plantilla de fuerza').textContent) && /Circuito · 4 rondas · 3 ejercicios/.test(fila('Plantilla de fuerza').textContent) && /Secuencial · 1 ejercicio/.test(d.getElementById('bglist').textContent));
  const antes = J(rut('rg2')); clk(`#bglist [data-a=bgtog][data-id="${g1.id}"]`);
  T('se puede consultar el contenido antes de incorporarla (sin cambiar nada)', fila('Plantilla de fuerza').querySelectorAll('.bgex li').length == 3 && /Cuidado con la espalda/.test(fila('Plantilla de fuerza').textContent) && /Lento/.test(fila('Plantilla de fuerza').textContent) && J(rut('rg2')) == antes);
  const gAntes = J(bq().find(x => x.id == g1.id));
  clk(`#bglist [data-a=bgadd][data-id="${g1.id}"]`);
  const r2 = rut('rg2'), nb = r2.blocks[0];
  T('al añadirla se crea un bloque nuevo con un id nuevo y la hoja se cierra', !d.querySelector('.bgov') && r2.blocks.length == 1 && nb.id != 'bga' && !!nb.id && ev('bgPanel(0)') === '');
  T('copia fiel: nombre, modo, valores generales, descanso entre rondas, indicaciones', nb.name == 'Plantilla de fuerza' && nb.modo == 'cir' && J(nb.def) == J(bloqueA.def) && nb.restR == '90' && nb.nota == 'Cuidado con la espalda');
  const nuevos = r2.items.filter(x => x.b == nb.id);
  T('los ejercicios apuntan al bloque nuevo, en el mismo orden, con valores, personalizados y notas', nuevos.length == 3 && J(nuevos.map(x => [x.e, x.sets, x.reps, x.hold, x.rest, x.load, x.note, x.p || null])) == J(g1.items.map(x => [x.e, x.sets, x.reps, x.hold, x.rest, x.load, x.note, x.p || null])));
  T('el ejercicio que ya tenía la rutina sigue en su sitio y el bloque va después (tramos seguidos)', r2.items[0].e == ids[5] && !r2.items[0].b && ev(`blOrdenOk(st.routines.find(x=>x.id=='rg2'))`));
  T('la rutina de origen y la plantilla no cambian', J(rut('rg1')) == origen0 && J(bq().find(x => x.id == g1.id)) == gAntes);
  await flush(); T('se guardó al instante en la capa de datos (rutinas)', ev(`JSON.parse(Datos._idx().get('routine/rg2').json)[2].blocks.length`) == 1);
  // Invariante de herencia y numeración
  T('invariante de herencia: lo no personalizado coincide con el bloque', ev(`(()=>{const c=st.routines.find(x=>x.id=='rg2');return c.items.filter(i=>i.b).every(i=>blEfectivo(c,i).sets==i.sets&&blEfectivo(c,i).rest==i.rest)})()`));

  // ---- Independencia en los dos sentidos ----
  ev(`(()=>{const c=st.routines.find(x=>x.id=='rg2');blEdita(c,c.items[1],'sets','9');blFijaGeneral(c,c.blocks[0],'rest','45',false);c.blocks[0].name='Cambiado';save()})()`);
  T('modificar la rutina donde se añadió no cambia la plantilla ni la rutina de origen', J(bq().find(x => x.id == g1.id)) == gAntes && J(rut('rg1')) == origen0);
  clk('#app [data-a=bgabre][data-m="0"]'); clk(`#bglist [data-a=bgtog][data-id="${g1.id}"]`); PR = 'Nombre nuevo'; clk(`#bglist [data-a=bgren][data-id="${g1.id}"]`);
  T('renombrar la plantilla se refleja en la lista y no toca las rutinas', bq().some(x => x.id == g1.id && x.name == 'Nombre nuevo') && /Nombre nuevo/.test(d.getElementById('bglist').textContent) && rut('rg2').blocks[0].name == 'Cambiado');
  PR = '   '; clk(`#bglist [data-a=bgren][data-id="${g1.id}"]`);
  T('un nombre vacío no se acepta', bq().find(x => x.id == g1.id).name == 'Nombre nuevo');
  const r2antes = J(rut('rg2'));
  clk(`#bglist [data-a=bgadd][data-id="${g1.id}"]`);
  T('añadir la misma plantilla otra vez crea otro bloque distinto (id nuevo, sin compartir objetos)', rut('rg2').blocks.length == 2 && rut('rg2').blocks[1].id != rut('rg2').blocks[0].id && rut('rg2').blocks[1].name == 'Nombre nuevo' && rut('rg2').blocks[1].def.rest == '60');
  clk('#app [data-a=bgabre][data-m="0"]'); clk(`#bglist [data-a=bgtog][data-id="${g1.id}"]`); w.__ok = false; clk(`#bglist [data-a=bgdel][data-id="${g1.id}"]`);
  T('eliminar pide confirmación y, si se rechaza, no borra', bq().some(x => x.id == g1.id) && /Las rutinas y sesiones donde ya lo has usado no cambian/.test(w.__confirms[w.__confirms.length - 1]));
  w.__ok = true; const r2b = J(rut('rg2')); await flush(); clk(`#bglist [data-a=bgdel][data-id="${g1.id}"]`);
  await flush(); T('eliminar la plantilla la quita de la lista y deja lápida, sin afectar a las rutinas donde se usó', !bq().some(x => x.id == g1.id) && bq().length == 1 && J(rut('rg2')) == r2b && !!ev(`Datos._idx().get('bloqueguardado/${g1.id}').deletedAt`));
  clk('[data-a=bgcerrar]'); T('«Cerrar» cierra la hoja', !d.querySelector('.bgov'));
  clk('#app [data-a=bgabre][data-m="0"]'); d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); T('Escape también cierra la hoja', !d.querySelector('.bgov'));
  // Lista vacía
  ev(`st.bq=[];save();render()`); clk('#app [data-a=bgabre][data-m="0"]');
  T('sin plantillas se explica cómo crear una', /Aún no hay bloques guardados/.test(d.querySelector('.bgov').textContent)); clk('[data-a=bgcerrar]');

  // ---- Destino: la hoja nunca añade a otro sitio ----
  ev(`st.bq=[${J(Object.assign({ id: 'gfix' }, { name: 'Fija', modo: 'sec', def: {}, items: [it(ids[3])] }))}];save();render()`);
  clk('#app [data-a=bgabre][data-m="0"]'); ev(`st.active='rg1';render()`);
  T('si cambia la rutina abierta, la hoja se cierra sola y no añade nada', !d.querySelector('.bgov') && ev('BG') === null);
  clk('#app [data-a=bgabre][data-m="0"]'); tab('cli');
  T('si cambia la pestaña, la hoja se cierra', ev('BG') === null && !d.querySelector('.bgov'));

  // ---- Lo asignado: rutina asignada (borrador) y día de plan semanal ----
  tab('cli'); clk('#plist [data-a=selc][data-id=kg1]'); clk('[data-a=ptab][data-v=ej]'); ev('ENT.todo=true;render()');
  const plan0 = J(cp(ev(`st.clients[0].plans[0]`))), sem0 = J(cp(ev(`st.clients[0].weeks[0]`)));
  clk('#pp-pg1 [data-a=aeedit][data-k=p]'); clk('.aed [data-a=bgabre][data-m="1"]');
  T('en lo asignado la hoja indica la rutina asignada y el paciente', /Rutina asignada «Plan asignado»/.test(d.querySelector('.bgov').textContent) && /Paciente G1/.test(d.querySelector('.bgov').textContent));
  clk('[data-a=bgtog][data-id=gfix]'); clk('[data-a=bgadd][data-id=gfix]');
  T('se añade al BORRADOR (nada guardado hasta «Guardar cambios») y no toca la rutina original', ev('aed.draft.blocks.length') == 1 && ev('aed.draft.items.length') == 2 && J(cp(ev(`st.clients[0].plans[0]`))) == plan0 && !d.querySelector('.bgov'));
  clk('[data-a=aesave]');
  T('al guardar, el plan asignado lleva el bloque; las rutinas y plantillas siguen igual', cp(ev(`st.clients[0].plans[0]`)).blocks.length == 1 && cp(ev(`st.clients[0].plans[0]`)).items.length == 2 && bq().length == 1 && J(bq()[0].items) == J([it(ids[3])]));
  clk('#pw-wg1 [data-a=aeedit][data-k=w]'); clk('.aed [data-a=bgabre][data-m="1"]');
  T('en un día de plan semanal indica plan, día y paciente', /Plan semanal «Semana asignada» · Lunes/.test(d.querySelector('.bgov').textContent));
  clk('[data-a=bgtog][data-id=gfix]'); clk('[data-a=bgadd][data-id=gfix]');
  T('se añade al día abierto del borrador y la semana guardada no cambia hasta guardar', ev('aed.draft.days[0].blocks.length') == 1 && J(cp(ev(`st.clients[0].weeks[0]`))) == sem0);
  clk('[data-a=aesave]'); T('al guardar, solo ese día lleva el bloque', cp(ev(`st.clients[0].weeks[0]`)).days[0].blocks.length == 1 && cp(ev(`st.clients[0].weeks[0]`)).days.slice(1).every(x => !x.blocks));
  // Modificar o borrar la plantilla no cambia lo asignado
  const asig = J([cp(ev(`st.clients[0].plans[0]`)), cp(ev(`st.clients[0].weeks[0]`))]);
  ev(`st.bq=[];save();render()`);
  T('eliminar la plantilla no cambia las sesiones asignadas donde ya se usó', J([cp(ev(`st.clients[0].plans[0]`)), cp(ev(`st.clients[0].weeks[0]`))]) == asig);

  // ---- Persistencia, copia de seguridad, offline ----
  ev(`st.bq=[${J({ id: 'gp1', name: 'Persistente', modo: 'cir', def: { sets: '3' }, restR: '30', items: [it(ids[0], { p: ['reps'], reps: '5' }), it(ids[1])] })}];save()`); await flush();
  const copia = ev('JSON.stringify(st)');
  T('exportar incluye las plantillas', J(JSON.parse(copia).bq.map(x => x.id)) == J(['gp1']));
  { const h = open({ idb, seed: false }); await h.ready();
    T('persistencia: tras cerrar y abrir siguen ahí, completas', J(h.S().bq) == J(cp(ev('st.bq'))) && h.S().bq[0].items[0].p[0] == 'reps');
    T('no generan conflictos ni registros retenidos', !h.S().conflicts.length);
    h.close(); }
  const sin = JSON.parse(copia); delete sin.bq;
  ev(`(()=>{const d=${J(sin)};st=Object.assign({custom:[],routines:[],week:{},active:null,clients:[],cc:null,ov:{},groups:[]},d);fixCases();save()})()`); await flush();
  T('importar una copia anterior (sin plantillas) no falla y las plantillas desaparecen con lápida', !ev('(st.bq||[]).length') && !!ev(`Datos._idx().get('bloqueguardado/gp1').deletedAt`));
  ev(`st.bq=[${J({ id: 'gp2', name: 'Otra', modo: 'sec', def: {}, items: [it(ids[2])] })}];save()`); await flush();

  // ---- Sincronización entre dos dispositivos ----
  const A = open({ idb: new IDBFactory() }), B = open({ idb: new IDBFactory(), seed: false });
  await A.ready(); await B.ready();
  const regs = async X => JSON.parse(JSON.stringify(await X.w.eval('Datos.registros(0)')));
  const pasa = async (de, a) => { const r = await regs(de); a.w.eval(`Datos.fusionar(st,${J(r)})`); await a.flush(); };
  const QA = () => (A.S().bq || []).map(x => x.id).sort(), QB = () => (B.S().bq || []).map(x => x.id).sort();
  A.w.eval(`st.bq=[${J({ id: 'ga1', name: 'De A', modo: 'sec', def: {}, items: [it(ids[0])] })}];save()`); await A.flush(); await pasa(A, B);
  T('sync: una plantilla guardada en A aparece en B', J(QB()) == J(['ga1']) && J(B.S().bq[0].items) == J([it(ids[0])]));
  B.w.eval(`st.bq.push(${J({ id: 'gb1', name: 'De B', modo: 'cir', def: { sets: '2' }, items: [it(ids[1])] })});save()`); await B.flush();
  A.w.eval(`st.bq.push(${J({ id: 'ga2', name: 'De A 2', modo: 'sec', def: {}, items: [it(ids[2])] })});save()`); await A.flush();
  await pasa(A, B); await pasa(B, A); await pasa(A, B);
  T('sync: las plantillas creadas en distintos dispositivos se suman sin conflicto', J(QA()) == J(['ga1', 'ga2', 'gb1']) && J(QB()) == J(QA()) && !A.S().conflicts.length && !B.S().conflicts.length);
  A.w.eval(`st.bq=st.bq.filter(x=>x.id!='ga1');save()`); await A.flush(); await pasa(A, B);
  T('sync: eliminar en un dispositivo la elimina en el otro (lápida) y conserva las demás', J(QB()) == J(['ga2', 'gb1']));
  A.w.eval(`st.bq.find(x=>x.id=='gb1').name='Renombrada en A';save()`); await A.flush(); await pasa(A, B);
  T('sync: renombrar se replica', B.S().bq.find(x => x.id == 'gb1').name == 'Renombrada en A');
  // Una plantilla añadida a una rutina en A no cambia en B si luego se borra la plantilla
  A.w.eval(`(()=>{const r=st.routines[0];bgAnade(r,st.bq.find(x=>x.id=='gb1'));st.bq=st.bq.filter(x=>x.id!='gb1');save()})()`); await A.flush(); await pasa(A, B);
  T('sync: la rutina con el bloque copiado conserva su bloque aunque se borre la plantilla', B.S().routines[0].blocks.some(b => b.name == 'Renombrada en A') && !B.S().bq.some(x => x.id == 'gb1'));
  // Dispositivo con código antiguo
  { const r = await regs(A);
    const viejo = (f, t) => f == 'js/00-datos.js' ? t.replace("'fav','bq']", "'fav']").replace(",bq:[]}", "}").split('\n').filter(l => !/bloqueguardado/.test(l) || /^\s*\/\//.test(l)).join('\n') : t;
    const C = open({ idb: new IDBFactory(), seed: false, js: viejo }); await C.ready();
    T('(simulación) el código antiguo no conoce el tipo «bloqueguardado»', !C.w.eval('Datos.aplanar({bq:[{id:"x"}],clients:[],routines:[],groups:[],custom:[],ov:{},week:{}}).has("bloqueguardado/x")'));
    C.w.eval(`Datos.fusionar(st,${J(r)})`); await C.flush(); C.w.eval('save()'); await C.flush();
    T('dispositivo antiguo: conserva los registros de plantillas sin borrarlos aunque guarde', C.w.eval('[...Datos._idx().entries()].filter(([k,p])=>k.startsWith("bloqueguardado/")&&!p.deletedAt).length') >= 1);
    C.close(); }
  A.close(); B.close();
});
