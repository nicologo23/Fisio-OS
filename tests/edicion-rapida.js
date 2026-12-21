// Edición rápida (PR 3 de «Ejercicio», 21/12/2026): duplicar ejercicios, bloques y rutinas; edición conjunta de ejercicios (modo de selección opcional); deshacer eliminaciones;
// resumen informativo de la rutina. También en lo asignado (borrador) y en rutinas sin bloques. Datos FICTICIOS.
const { open } = require('./lib.js');
const H = open({ jspdf: true });
H.run(async ({ w, d, clk, set, tab, T, S, flush }) => {
  const ev = c => w.eval(c), J = JSON.stringify, cp = o => JSON.parse(JSON.stringify(o));
  const ids = ev('all().filter(e=>!isoOf(e)).slice(0,10).map(e=>e.id)'), iso = ev('all().find(e=>isoOf(e)).id');
  const it = (e, o) => Object.assign({ e, sets: 3, reps: '10', hold: 30, rest: 90, load: '', note: '' }, o || {});
  const R1 = () => ({ id: 're1', name: 'Rutina edición', blocks: [{ id: 'bea', name: 'Fuerza', modo: 'sec', def: { sets: '3', reps: '10', rest: '60' } }, { id: 'beb', name: '', modo: 'cir', def: { sets: '3', rest: '30' }, restR: '60' }],
    items: [it(ids[4], { sets: '2' }), it(ids[0], { b: 'bea', sets: '3', reps: '10', rest: '60' }), it(ids[1], { b: 'bea', sets: '3', reps: '8', rest: '60', p: ['reps'], note: 'Despacio' }), it(iso, { b: 'bea', sets: '3', hold: 40, rest: '60' }),
      it(ids[2], { b: 'beb', sets: '3', rest: '30' }), it(ids[3], { b: 'beb', sets: '2', rest: '30', p: ['sets'] })] });
  const seed = () => { ev(`(()=>{st.clients.length=0;st.routines.length=0;st.week={};st.bq=[];st.routines.push(${J(R1())});st.routines.push({id:'re2',name:'Sin bloques',items:[${J(it(ids[5]))},${J(it(ids[6]))},${J(it(ids[7], { sets: '4' }))}]});st.active='re1';
    st.clients.push({id:'ke1',name:'Paciente E1',notes:'',cases:[],plans:[${J(Object.assign(R1(), { id: 'pe1', name: 'Plan asignado', date: '2026-12-01', note: '' }))}],
      weeks:[{id:'we1',date:'2026-12-01',start:'2026-12-07',name:'Semana asignada',note:'',days:['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'].map((x,i)=>i==0?Object.assign({day:x,name:'Sesión'},${J(R1())}):{day:x,name:'',items:[]})}]});
    save();_all=null;render()})()`); };
  const rut = (id = 're1') => cp(ev(`st.routines.find(x=>x.id=='${id}')`)), R = () => ev(`st.routines.find(x=>x.id=='re1')`);
  const its = (id = 're1') => rut(id).items;
  const msg = () => d.getElementById('msg').textContent;
  seed(); await flush(); tab('rut'); ev(`st.active='re1';render()`);
  const inicial = J(rut());

  // ============ 1. DUPLICAR ============
  clk('#app .bli[data-bi="2"] [data-a=erdup]');
  let x = its();
  T('duplicar ejercicio: la copia queda justo después del original, en su mismo bloque, con todos sus valores, notas y personalizaciones', x.length == 7 && J(x[3]) == J(x[2]) && x[3].b == 'bea' && x[3].p[0] == 'reps' && x[3].note == 'Despacio');
  T('la copia es independiente (sin referencias compartidas)', ev(`(()=>{const r=st.routines[0];return r.items[3]!==r.items[2]&&r.items[3].p!==r.items[2].p})()`));
  ev(`(()=>{const r=st.routines[0];r.items[3].note='Otra';r.items[3].p.push('sets')})()`); T('cambiar la copia no cambia el original', its()[2].note == 'Despacio' && J(its()[2].p) == J(['reps']));
  T('la numeración se recalcula sola (A1 … A4) y los tramos siguen seguidos', J(ev('blNums(st.routines[0])')) == J(['1', 'A1', 'A2', 'A3', 'A4', 'B1', 'B2']) && ev('blOrdenOk(st.routines[0])'));
  T('el resumen del ejercicio y de la rutina se actualizan (7 ejercicios)', /7 ejercicios/.test(d.getElementById('rsmt').textContent));
  seed(); tab('rut'); ev(`st.active='re1';render()`);
  clk('#app .bli[data-bi="0"] [data-a=erdup]'); x = its();
  T('un ejercicio sin bloque se duplica fuera de bloques, después del original', x.length == 7 && J(x[1]) == J(x[0]) && !x[1].b);
  seed(); tab('rut'); ev(`st.active='re1';render()`);
  clk('#app .bli[data-bi="5"] [data-a=erdup]'); x = its();
  T('en un circuito la copia conserva sus series personalizadas (y por tanto las rondas reales)', x.length == 7 && x[6].b == 'beb' && J(x[6].p) == J(['sets']) && x[6].sets == '2' && ev('blRondas(st.routines[0],st.routines[0].blocks[1])') == 3);

  // Duplicar bloque
  seed(); tab('rut'); ev(`st.active='re1';render()`);
  clk('#app .blk[data-blk="bea"] [data-a=blmenu]'); T('el menú del bloque ofrece «Duplicar bloque»', /Duplicar bloque/.test(d.querySelector('.blk-menu').textContent));
  clk('#app .blk[data-blk="bea"] [data-a=erdupb]');
  const r = rut(), nb = r.blocks[1];
  T('duplicar bloque: la copia va justo después del original con un id nuevo (y las letras se recalculan: A, B y el antiguo B pasa a C)', r.blocks.length == 3 && r.blocks[0].id == 'bea' && nb.id != 'bea' && r.blocks[2].id == 'beb' && nb.name == 'Fuerza (copia)' && ev('blLetraDe(st.routines[0],st.routines[0].blocks[2])') == 'C');
  const cop = r.items.filter(i => i.b == nb.id), ori = r.items.filter(i => i.b == 'bea');
  T('sus ejercicios se copian al bloque nuevo con todos sus valores, notas y personalizaciones', cop.length == 3 && J(cop.map(i => Object.assign({}, i, { b: 'bea' }))) == J(ori) && ori.length == 3);
  T('los tramos siguen seguidos y la numeración es A1-A3, B1-B3, C1-C2', ev('blOrdenOk(st.routines[0])') && J(ev('blNums(st.routines[0])')) == J(['1', 'A1', 'A2', 'A3', 'B1', 'B2', 'B3', 'C1', 'C2']));
  ev(`(()=>{const c=st.routines[0];c.items.filter(i=>i.b==c.blocks[1].id)[0].note='Cambiada';c.blocks[1].def.sets='9'})()`);
  T('el bloque copiado es independiente del original', rut().items.filter(i => i.b == 'bea')[0].note == '' && rut().blocks[0].def.sets == '3');
  seed(); tab('rut'); ev(`st.active='re1';render()`);
  clk('#app .blk[data-blk="beb"] [data-a=blmenu]'); clk('#app .blk[data-blk="beb"] [data-a=erdupb]');
  T('un bloque sin nombre se duplica sin nombre (circuito con descanso entre rondas incluido)', rut().blocks.length == 3 && rut().blocks[2].name == '' && rut().blocks[2].restR == '60' && rut().blocks[2].modo == 'cir');

  // Duplicar rutina
  seed(); tab('rut'); ev(`st.active='re1';render()`);
  clk('#app [data-a=erduprut]');
  const n1 = ev('st.routines.length'), dup = ev('st.routines.find(x=>x.id==st.active)');
  T('duplicar rutina: copia independiente, abierta y con nombre editable', n1 == 3 && dup.id != 're1' && dup.name == 'Rutina edición (copia)' && ev('st.active') == dup.id && d.activeElement && d.activeElement.id == 'rn');
  const normR = r => { const m = {}; (r.blocks || []).forEach((b, k) => m[b.id] = 'B' + k); const o = Object.assign({}, r, { id: 'x', name: 'x' }); if (r.blocks) o.blocks = r.blocks.map(b => Object.assign({}, b, { id: m[b.id] })); o.items = r.items.map(i => 'b' in i ? Object.assign({}, i, { b: m[i.b] }) : i); return J(o); };
  T('incluye todos sus bloques, ejercicios, valores, notas y personalizaciones (los ids de bloque son nuevos; ver más abajo)', normR(cp(dup)) == normR(R1()));
  ev(`(()=>{const c=st.routines.find(x=>x.id==st.active);c.items[2].note='Solo en la copia';c.blocks[0].def.sets='7';c.items[2].p.push('sets')})()`);
  T('la copia no comparte objetos con la original', J(rut()) == inicial);
  set('#rn', 'Mi rutina nueva'); T('se puede renombrar', ev('st.routines.find(x=>x.id==st.active).name') == 'Mi rutina nueva');
  await flush(); T('la copia es un registro más (sincronizable) y la original no cambia', ev(`!!Datos._idx().get('routine/${dup.id}')`) && J(rut()) == inicial);

  // Duplicar rutina: los bloques de la copia tienen ids propios (referencias, estados visuales, blFirma e histórico)
  seed(); await flush(); tab('rut'); ev(`st.active='re1';render()`);
  const hist0 = J(cp(ev('st.clients'))), re2_0 = J(rut('re2')), orig0 = J(rut());
  ev(`(()=>{blPleg.add('bea');blEdit='bea';blMenu='beb';blAb.add(st.routines[0].items[1]);render()})()`);
  clk('#app [data-a=erduprut]');
  const cpy = cp(ev('st.routines.find(x=>x.id==st.active)')), origR = rut(), idsO = origR.blocks.map(b => b.id), idsC = cpy.blocks.map(b => b.id);
  T('duplicar rutina: cada bloque de la copia tiene un id NUEVO (distinto de los de la original, único y con el formato de id de bloque)', idsC.length == 2 && idsC.every(i => !idsO.includes(i)) && new Set(idsC).size == 2 && idsC.every(i => /^b/.test(i)));
  T('ningún bloque de la copia comparte id con ninguna otra rutina, plan asignado ni día de semana', ev(`(()=>{const c=st.routines.find(x=>x.id==st.active),ids=c.blocks.map(b=>b.id);return blTodos().filter(x=>x!==c).every(x=>blLista(x).every(b=>!ids.includes(b.id)))})()`));
  T('los ejercicios de la copia apuntan (b) a los bloques de la copia, nunca a los de la original', cpy.items.every(i => !('b' in i) || idsC.includes(i.b)) && !cpy.items.some(i => idsO.includes(i.b)) && cpy.items.filter(i => i.b).length == origR.items.filter(i => i.b).length);
  T('el mapa de equivalencias respeta cada ejercicio: el que estaba en el 1.º bloque sigue en el 1.º y el del 2.º en el 2.º', J(cpy.items.map(i => i.b ? idsC.indexOf(i.b) : -1)) == J(origR.items.map(i => i.b ? idsO.indexOf(i.b) : -1)));
  T('misma estructura, orden, prescripción, nombres, modos y personalizaciones (solo cambian los ids de bloque)', normR(cpy) == normR(origR) && J(cpy.items.map(i => i.p || null)) == J(origR.items.map(i => i.p || null)) && J(cpy.blocks.map(b => [b.name, b.modo, b.def, b.restR])) == J(origR.blocks.map(b => [b.name, b.modo, b.def, b.restR])));
  T('la rutina original, las demás rutinas y lo asignado (planes y semanas) no cambian', J(rut()) == orig0 && J(rut('re2')) == re2_0 && J(cp(ev('st.clients'))) == hist0);
  T('estados visuales: el plegado, el menú y el ajuste del bloque de la original NO pasan a los de la copia', ev('blPleg.has("bea")') && ev('blEdit') == 'bea' && ev('blMenu') == 'beb' && !idsC.some(i => ev(`blPleg.has("${i}")||blEdit=="${i}"||blMenu=="${i}"`)) && [...d.querySelectorAll('#app .blk')].every(b => idsC.includes(b.dataset.blk) && !b.classList.contains('plegado')) && !d.querySelector('#app .blk-menu'));
  T('estados visuales: los ejercicios abiertos de la original tampoco se heredan', ev('st.routines.find(x=>x.id==st.active).items.every(i=>!blAb.has(i))'));
  clk(`#app .blk[data-blk="${idsC[0]}"] [data-a=blfold]`);
  T('plegar un bloque de la copia no pliega el de la original (ni al revés)', ev(`blPleg.has("${idsC[0]}")`) && !ev(`blPleg.has("${idsC[1]}")`) && ev('blPleg.has("bea")'));
  ev(`st.active='re1';render()`);
  T('al volver a la original sus bloques conservan su estado (A plegado, B no) y no se tocaron por plegar en la copia', d.querySelector('#app .blk[data-blk="bea"]').classList.contains('plegado') && !d.querySelector('#app .blk[data-blk="beb"]').classList.contains('plegado'));
  ev(`(()=>{const c=st.routines[st.routines.length-1];blPorId(c,'${idsC[0]}').name='Solo copia';blQuitaBloque(c,'${idsC[1]}',true)})()`);
  T('editar o quitar un bloque de la copia (por su id) no toca la original', J(rut()) == orig0);
  // blFirma (la usan las plantillas semanales para reconocer una sesión idéntica por su contenido al asignar)
  seed(); tab('rut'); ev(`st.active='re1';render()`); clk('#app [data-a=erduprut]');
  const fir = cp(ev(`(()=>{const o=st.routines.find(x=>x.id=='re1'),c=st.routines.find(x=>x.id==st.active);c.name=o.name;
    const fo=blFirma(o),fc=blFirma(c),dO=Object.assign({name:o.name},blCopia(o)),dC=Object.assign({name:c.name},blCopia(c));
    const busca=dia=>{const j=blFirma(dia);const r=st.routines.find(x=>x.name==dia.name&&blFirma(x)==j);return r&&r.id};
    return {distinta:fo!=fc,dO:busca(dO),dC:busca(dC),idO:o.id,idC:c.id,igualSinIds:fo.replace(/"id":"[^"]*"/g,'')==fc.replace(/"id":"[^"]*"/g,'').replace(/"b":"[^"]*"/g,m=>m)}})()`));
  T('blFirma incluye los ids de bloque: la copia tiene firma distinta de la original, aunque se llamen igual', fir.distinta);
  T('reconocer una rutina por su contenido (búsqueda por nombre + firma) distingue cada rutina por separado: un día de la original da la original y uno de la copia da la copia', fir.dO == fir.idO && fir.dC == fir.idC && fir.idO != fir.idC);
  clk('#app [data-a=erduprut]');
  T('duplicar otra vez (la copia de la copia) vuelve a generar ids nuevos, distintos de todas las rutinas anteriores', ev(`(()=>{const L=st.routines.filter(x=>x.blocks).map(x=>x.blocks.map(b=>b.id)).flat();return L.length==6&&new Set(L).size==6})()`));
  ev(`st.active='re2';render()`); clk('#app [data-a=erduprut]');
  T('una rutina sin bloques se duplica sin crear claves de bloques', !('blocks' in ev('st.routines.find(x=>x.id==st.active)')) && ev('st.routines.find(x=>x.id==st.active).items.every(i=>!("b" in i)&&!("p" in i))') && ev('st.routines.find(x=>x.id==st.active).items.length') == 3);
  await flush(); T('la copia se guarda con sus ids de bloque nuevos (registro sincronizable)', ev(`!!Datos._idx().get('routine/'+st.active)`));
  ev(`blPleg.clear();blEdit=null;blMenu=null`);   // estados visuales que usó esta sección (no deben afectar a las pruebas siguientes)
  seed(); tab('rut'); ev(`st.active='re1';render()`);

  // En rutinas sin bloques y en lo asignado
  ev(`st.active='re2';render()`); const plano0 = J(rut('re2'));
  clk('#app .bli[data-bi="1"] [data-a=erdup]');
  T('en una rutina sin bloques se duplica un ejercicio y NO aparecen claves de bloques', rut('re2').items.length == 4 && !('blocks' in rut('re2')) && rut('re2').items.every(i => !('b' in i) && !('p' in i)) && J(rut('re2').items[2]) == J(rut('re2').items[1]));
  seed(); tab('cli'); clk('#plist [data-a=selc][data-id=ke1]'); clk('[data-a=ptab][data-v=ej]'); ev('ENT.todo=true;render()');
  const plan0 = J(cp(ev(`st.clients[0].plans[0]`))), sem0 = J(cp(ev(`st.clients[0].weeks[0]`)));
  clk('#pp-pe1 [data-a=aeedit][data-k=p]'); clk('.aed .bli[data-bi="2"] [data-a=erdup]'); clk('.aed .blk[data-blk="beb"] [data-a=blmenu]'); clk('.aed .blk[data-blk="beb"] [data-a=erdupb]');
  T('en lo asignado se duplica en el BORRADOR y lo guardado no cambia hasta «Guardar cambios»', ev('aed.draft.items.length') == 9 && ev('aed.draft.blocks.length') == 3 && J(cp(ev(`st.clients[0].plans[0]`))) == plan0);
  clk('[data-a=aesave]'); T('al guardar quedan en el plan asignado; la rutina de «Rutinas» no cambia', cp(ev(`st.clients[0].plans[0]`)).items.length == 9 && J(rut()) == inicial);
  clk('#pw-we1 [data-a=aeedit][data-k=w]'); clk('.aed .bli[data-bi="1"] [data-a=erdup]');
  T('en un día de plan semanal se duplica en el borrador del día abierto', ev('aed.draft.days[0].items.length') == 7 && J(cp(ev(`st.clients[0].weeks[0]`))) == sem0);
  clk('[data-a=aecancel]'); T('cancelar descarta el borrador', J(cp(ev(`st.clients[0].weeks[0]`))) == sem0);

  // ============ 2. EDICIÓN CONJUNTA ============
  seed(); tab('rut'); ev(`st.active='re1';render()`);
  const pie = () => d.querySelector('.blpie') ? d.querySelector('.blpie').textContent : '';
  T('el modo de selección es opcional: no ocupa espacio permanente (solo el botón «Seleccionar varios» del pie)', !d.querySelector('.erbar') && !d.querySelector('.erhead') && /Seleccionar varios/.test(pie()) && !d.querySelector('.erck'));
  clk('#app [data-a=ersel][data-m="0"]');
  T('al activarlo aparece la barra con el contador y se ocultan las acciones de añadir', !!d.querySelector('.erbar') && d.querySelector('.erbar').hasAttribute('data-noswipe') && /Ninguno seleccionado/.test(d.getElementById('ercnt').textContent) && d.getElementById('eredit').disabled && !d.querySelector('.blpie') && !d.querySelector('.blk-add'));
  T('el modo evita los gestos de deslizar', !ev(`gsOrigenOk(document.querySelector('.erbar'))`));
  clk('#app .bli[data-bi="1"] .bli-h'); clk('#app .bli[data-bi="0"] .bli-h');
  T('tocar un ejercicio lo selecciona (indicador visual y contador) sin desplegarlo', /2 seleccionados/.test(d.getElementById('ercnt').textContent) && d.querySelectorAll('.bli.sel').length == 2 && !d.getElementById('eredit').disabled && !d.querySelector('.bli-b'));
  clk('#app [data-a=erbk][data-b="bea"]');
  T('se puede seleccionar todo un bloque (el que ya estaba seleccionado no se duplica)', /4 seleccionados/.test(d.getElementById('ercnt').textContent) && d.querySelector('.erbk[data-b="bea"]').classList.contains('all') && d.querySelector('.erbk[data-b="beb"]').classList.contains('none'));
  clk('#app [data-a=erbk][data-b="bea"]'); T('pulsar de nuevo el bloque lo deselecciona entero', /1 seleccionado/.test(d.getElementById('ercnt').textContent) && d.querySelector('.erbk[data-b="bea"]').classList.contains('none'));
  clk('#app [data-a=ertodos]'); T('«Todos» y «Ninguno»', /6 seleccionados/.test(d.getElementById('ercnt').textContent)); clk('#app [data-a=erninguno]'); T('«Ninguno» vacía la selección', /Ninguno seleccionado/.test(d.getElementById('ercnt').textContent));
  clk('#app .bli[data-bi="1"] .bli-h'); ev('render()');
  T('un render completo conserva la selección, el contador y el botón', /1 seleccionado/.test(d.getElementById('ercnt').textContent) && d.querySelectorAll('.bli.sel').length == 1 && !d.getElementById('eredit').disabled);
  clk('#app [data-a=ercancel]');
  T('cancelar la selección no cambia nada y cierra el modo', !d.querySelector('.erbar') && J(rut()) == inicial && ev('ER') === null);

  // Aplicar: solo los campos rellenados, solo ejercicios compatibles
  clk('#app [data-a=ersel][data-m="0"]'); clk('#app .bli[data-bi="0"] .bli-h'); clk('#app [data-a=erbk][data-b="bea"]');
  clk('#eredit');
  T('«Editar» abre la hoja con el nombre de los campos y el número de ejercicios', !!d.querySelector('.erov') && /4 seleccionados/.test(d.querySelector('.erov').textContent) && ['Series', 'Repeticiones', 'Tiempo', 'Descanso', 'Carga'].every(t => d.querySelector('.erov').textContent.includes(t)) && d.querySelector('.erov').hasAttribute('data-noswipe'));
  T('sin rellenar nada no se puede aplicar (un campo vacío no es una orden de sobrescribir)', d.getElementById('erok').disabled && /Los vacíos no se tocan/.test(d.getElementById('erinfo').textContent));
  set('[data-er=rest]', '   '); T('un campo con solo espacios cuenta como vacío', d.getElementById('erok').disabled);
  set('[data-er=sets]', '0'); T('un valor no válido se avisa y no se puede aplicar', d.getElementById('erok').disabled && /Series: escribe un número entero mayor que 0/.test(d.getElementById('erinfo').textContent));
  set('[data-er=sets]', '5'); set('[data-er=reps]', '12'); set('[data-er=hold]', '45'); set('[data-er=load]', '10 kg');
  T('antes de aplicar se informa de a cuántos ejercicios llega cada campo y de los que no se aplica', /Series → 5 · 4 de 4/.test(d.getElementById('erinfo').textContent) && /Repeticiones → 12 · 3 de 4/.test(d.getElementById('erinfo').textContent) && /Tiempo → 45 · 1 de 4/.test(d.getElementById('erinfo').textContent) && /no se aplica a/.test(d.getElementById('erinfo').textContent) && /Aplicar a 4 ejercicios/.test(d.getElementById('erok').textContent) && !d.getElementById('erok').disabled);
  ev('render()'); T('un render completo conserva lo escrito en la hoja y el botón', d.querySelector('[data-er=sets]').value == '5' && !d.getElementById('erok').disabled && /Aplicar a 4 ejercicios/.test(d.getElementById('erok').textContent));
  const antes = rut(); clk('#erok'); const y = its();
  T('series y carga se aplican a todos los seleccionados; repeticiones solo a los de repeticiones; duración solo al isométrico', y.slice(0, 4).every(i => i.sets == '5' && i.load == '10 kg') && [y[0], y[1], y[2]].every(i => i.reps == '12') && y[3].reps == antes.items[3].reps && y[3].hold == '45' && [y[0], y[1], y[2]].every((i, k) => i.hold == antes.items[k].hold));
  T('el descanso (vacío) no se tocó en ninguno', y.every((i, k) => i.rest == antes.items[k].rest));
  T('los ejercicios NO seleccionados no cambian', J(y.slice(4)) == J(antes.items.slice(4)));
  T('los valores generales del bloque no se modifican de forma implícita', J(rut().blocks) == J(antes.blocks));
  T('herencia: lo que difiere del valor general queda como personalizado y las personalizaciones anteriores de otros campos se mantienen', J(y[1].p) == J(['sets', 'reps']) && J(y[2].p) == J(['sets', 'reps']) && !('p' in y[0]) && J(y[3].p) == J(['sets']) && !y[1].p.includes('load'));
  T('se informa discretamente de lo que no se aplicó a algunos ejercicios', /Aplicado a 4 ejercicios/.test(msg()) && /Repeticiones no se aplicó a 1/.test(msg()) && /Tiempo no se aplicó a 3/.test(msg()));
  T('tras aplicar se sale del modo y el resumen refleja los nuevos valores (series efectivas)', !d.querySelector('.erbar') && ev('ER') === null && /6 ejercicios · 2 bloques · 25 series/.test(d.getElementById('rsmt').textContent));
  // Un valor igual al general vuelve a heredar
  clk('#app [data-a=ersel][data-m="0"]'); clk('#app .bli[data-bi="2"] .bli-h'); clk('#eredit'); set('[data-er=sets]', '3'); set('[data-er=reps]', '10'); clk('#erok');
  T('un valor igual al general del bloque deja de estar personalizado (solo en ese campo)', J(its()[2].p || []) == J([]) && its()[2].sets == '3' && its()[2].reps == '10');
  // Circuito: las series seleccionadas cambian las rondas
  clk('#app [data-a=ersel][data-m="0"]'); clk('#app [data-a=erbk][data-b="beb"]'); clk('#eredit'); set('[data-er=sets]', '4'); set('[data-er=rest]', '20'); clk('#erok');
  T('en un circuito, editar a la vez series y descanso actualiza cada ejercicio y las rondas reales', its().slice(4).every(i => i.sets == '4' && i.rest == '20') && ev('blRondas(st.routines[0],st.routines[0].blocks[1])') == 4 && rut().blocks[1].def.sets == '3');
  // Todos los seleccionados incompatibles
  clk('#app [data-a=ersel][data-m="0"]'); clk('#app .bli[data-bi="3"] .bli-h'); clk('#app .bli[data-bi="1"] .bli-h'); clk('#eredit'); set('[data-er=hold]', '20'); set('[data-er=reps]', '15');
  clk('#erok'); T('con ejercicios de distinto tipo cada campo llega solo a los compatibles', its()[3].hold == '20' && its()[3].reps != '15' && its()[1].reps == '15' && its()[1].hold != '20');
  // Si cambia el destino, la selección se descarta
  clk('#app [data-a=ersel][data-m="0"]'); clk('#app .bli[data-bi="1"] .bli-h'); ev(`st.active='re2';render()`);
  T('si cambia la rutina abierta la selección se descarta (nunca edita otra rutina)', ev('ER') === null && !d.querySelector('.erbar') && !d.querySelector('.erov'));
  ev(`st.active='re2';render()`); clk('#app [data-a=ersel][data-m="0"]'); clk('#app .bli[data-bi="0"] .bli-h'); clk('#eredit'); set('[data-er=rest]', '45'); clk('#erok');
  T('rutinas sin bloques: edición conjunta sin crear claves de bloques', its('re2')[0].rest == '45' && !('blocks' in rut('re2')) && its('re2').every(i => !('p' in i) && !('b' in i)) && its('re2')[1].rest == 90);
  // Cancelar la hoja (botón o Escape) descarta lo escrito y conserva la selección; nunca se aplican valores de una edición cancelada
  const hojaVacia = () => ['sets', 'reps', 'hold', 'rest', 'load'].every(f => { const e = d.querySelector(`[data-er=${f}]`); return e && e.value === '' && e.placeholder == 'Sin cambios'; });
  seed(); tab('rut'); ev(`st.active='re1';render();st.routines[0].items[2].load='20 kg';st.routines[0].items[0].load='5 kg'`);
  const cargas0 = its().map(i => i.load), rest0 = its().map(i => i.rest);
  clk('#app [data-a=ersel][data-m="0"]'); clk('#app .bli[data-bi="0"] .bli-h'); clk('#app .bli[data-bi="1"] .bli-h'); clk('#eredit'); set('[data-er=load]', '30 kg');
  T('cancelar: lo escrito está en la hoja antes de cancelar', d.querySelector('[data-er=load]').value == '30 kg' && ev('ER.v.load') == '30 kg');
  clk('[data-a=ercerrar]');
  T('cancelar la hoja la cierra, descarta los valores escritos (ER.v vacío) y conserva la selección', !d.querySelector('.erov') && J(ev('ER.v')) == '{}' && ev('ER.hoja') === false && ev('ER.sel.length') == 2 && /2 seleccionados/.test(d.getElementById('ercnt').textContent) && J(its().map(i => i.load)) == J(cargas0));
  clk('#app .bli[data-bi="1"] .bli-h'); clk('#app .bli[data-bi="2"] .bli-h'); clk('#app .bli[data-bi="3"] .bli-h');
  T('se puede cambiar la selección tras cancelar (ahora 3 ejercicios)', /3 seleccionados/.test(d.getElementById('ercnt').textContent));
  clk('#eredit');
  T('la siguiente apertura muestra todos los campos vacíos con «Sin cambios» y no deja aplicar nada', hojaVacia() && d.getElementById('erok').disabled && /Los vacíos no se tocan/.test(d.getElementById('erinfo').textContent));
  set('[data-er=rest]', '45'); clk('#erok'); const z = its();
  T('al aplicar solo el descanso, las cargas originales permanecen intactas (la carga cancelada no se aplica) y solo cambian los 3 seleccionados', J(z.map(i => i.load)) == J(cargas0) && z.every(i => i.load !== '30 kg') && [0, 2, 3].every(k => z[k].rest == '45') && [1, 4, 5].every(k => z[k].rest == rest0[k]));
  // Escape (mismo comportamiento) y también con la hoja cerrada por quedarse sin selección
  seed(); tab('rut'); ev(`st.active='re1';render()`);
  clk('#app [data-a=ersel][data-m="0"]'); clk('#app .bli[data-bi="1"] .bli-h'); clk('#eredit'); set('[data-er=load]', '30 kg'); set('[data-er=sets]', '9');
  d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  T('Escape cierra la hoja, descarta los valores y conserva la selección', !d.querySelector('.erov') && J(ev('ER.v')) == '{}' && ev('ER.sel.length') == 1 && J(its().map(i => i.load)) == J(rut().items.map(i => i.load)) && its().every(i => i.load !== '30 kg'));
  clk('#app .bli[data-bi="2"] .bli-h'); clk('#eredit');
  T('tras Escape la siguiente apertura vuelve a estar vacía', hojaVacia());
  set('[data-er=rest]', '15'); clk('#erok');
  T('y al aplicar solo el descanso no aparecen la carga ni las series escritas antes de pulsar Escape', its().every(i => i.load !== '30 kg') && its()[2].sets == '3' && its()[1].rest == '15' && its()[2].rest == '15' && its()[2].reps == '8');
  seed(); tab('rut'); ev(`st.active='re1';render()`);
  clk('#app [data-a=ersel][data-m="0"]'); clk('#app .bli[data-bi="1"] .bli-h'); clk('#eredit'); set('[data-er=load]', '30 kg');
  ev(`ER.c.items.splice(ER.c.items.indexOf(ER.sel[0]),1);render()`);
  T('si la selección se queda vacía y la hoja se cierra sola, también se descartan los valores', !d.querySelector('.erov') && J(ev('ER.v')) == '{}' && ev('ER.sel.length') == 0);
  // En lo asignado (borrador): lo mismo
  seed(); tab('cli'); clk('#plist [data-a=selc][data-id=ke1]'); clk('[data-a=ptab][data-v=ej]'); ev('ENT.todo=true;render()'); clk('#pp-pe1 [data-a=aeedit][data-k=p]');
  clk('.aed [data-a=ersel][data-m="1"]'); clk('.aed .bli[data-bi="0"] .bli-h'); clk('#eredit'); set('[data-er=load]', '30 kg'); clk('[data-a=ercerrar]');
  clk('.aed .bli[data-bi="0"] .bli-h'); clk('.aed .bli[data-bi="1"] .bli-h'); clk('#eredit');
  T('en lo asignado, cancelar descarta los valores y la siguiente apertura está vacía', hojaVacia() && J(ev('ER.v')) == '{}');
  set('[data-er=rest]', '30'); clk('#erok');
  T('y al aplicar solo el descanso, las cargas del borrador no cambian', ev('aed.draft.items.every(i=>i.load!="30 kg")') && ev('aed.draft.items[1].rest') == '30');
  clk('[data-a=aecancel]');
  // En lo asignado (borrador)
  seed(); tab('cli'); clk('#plist [data-a=selc][data-id=ke1]'); clk('[data-a=ptab][data-v=ej]'); ev('ENT.todo=true;render()');
  const plan1 = J(cp(ev(`st.clients[0].plans[0]`)));
  clk('#pp-pe1 [data-a=aeedit][data-k=p]'); clk('.aed [data-a=ersel][data-m="1"]'); clk('.aed [data-a=ertodos]'); clk('#eredit'); set('[data-er=load]', '5 kg'); clk('#erok');
  T('en lo asignado la edición conjunta cambia el BORRADOR y no lo guardado ni la rutina original', ev('aed.draft.items.every(i=>i.load=="5 kg")') && J(cp(ev(`st.clients[0].plans[0]`))) == plan1 && rut().items.every(i => i.load !== '5 kg'));
  clk('[data-a=aesave]'); T('al guardar queda en el plan asignado', cp(ev(`st.clients[0].plans[0]`)).items.every(i => i.load == '5 kg') && rut().items.every(i => i.load !== '5 kg'));
  clk('#pw-we1 [data-a=aeedit][data-k=w]'); clk('.aed [data-a=ersel][data-m="1"]'); clk('.aed .bli[data-bi="0"] .bli-h'); clk('#eredit'); set('[data-er=sets]', '8'); clk('#erok');
  T('en el día de un plan semanal edita solo el borrador de ese día', ev('aed.draft.days[0].items[0].sets')  == '8' && cp(ev(`st.clients[0].weeks[0]`)).days[0].items[0].sets == '2');
  clk('[data-a=aecancel]');

  // ============ 3. DESHACER ============
  seed(); tab('rut'); ev(`st.active='re1';render()`);
  const orig = J(rut()), orig2 = its()[2];
  clk('#app .bli[data-bi="2"] [data-a=rm]');
  T('al quitar un ejercicio aparece un aviso discreto con «Deshacer» (fuera de la pantalla y sin gestos)', its().length == 5 && !!d.getElementById('udbar') && /Deshacer/.test(d.getElementById('udbar').textContent) && d.getElementById('udbar').hasAttribute('data-noswipe') && !ev(`gsOrigenOk(document.getElementById('udbar'))`));
  clk('#udbar [data-a=udundo]');
  T('deshacer devuelve el ejercicio a su posición, su bloque, su prescripción, sus notas y sus personalizados', J(rut()) == orig && J(its()[2]) == J(orig2 ? orig2 : {}) && !d.getElementById('udbar'));
  await flush(); T('y se guarda', J(cp(JSON.parse(ev(`Datos._idx().get('routine/re1').json`))[2])) == J(rut()));
  clk('#app .bli[data-bi="1"] [data-a=rm]'); clk('#udbar [data-a=udundo]'); T('el primero de un bloque vuelve al principio de su bloque', J(rut()) == orig);
  clk('#app .bli[data-bi="0"] [data-a=rm]'); clk('#udbar [data-a=udundo]'); T('el único ejercicio fuera de bloques vuelve fuera de bloques y en primer lugar', J(rut()) == orig);
  clk('#app .bli[data-bi="5"] [data-a=rm]'); clk('#udbar [data-a=udundo]'); T('el último ejercicio vuelve al final', J(rut()) == orig);
  // Seguridad
  clk('#app .bli[data-bi="2"] [data-a=rm]'); ev(`(()=>{const c=st.routines[0];c.items[1].note='Editado después'})()`); clk('#udbar [data-a=udundo]');
  T('deshacer no pisa los cambios posteriores en otros ejercicios', its().length == 6 && its()[1].note == 'Editado después' && J(its()[2]) == J(JSON.parse(orig).items[2]));
  seed(); tab('rut'); ev(`st.active='re1';render()`);
  clk('#app .bli[data-bi="2"] [data-a=rm]'); ev(`(()=>{const c=st.routines[0];c.items.splice(1,1)})()`); const sinA1 = J(rut()); clk('#udbar [data-a=udundo]');
  T('si lo que había alrededor ya no está, ya no se puede deshacer: se avisa y no se toca nada', J(rut()) == sinA1 && /Ya no se puede deshacer/.test(msg()) && !d.getElementById('udbar'));
  seed(); tab('rut'); ev(`st.active='re1';render()`);
  clk('#app .bli[data-bi="2"] [data-a=rm]'); clk('#app .bli[data-bi="1"] [data-a=rm]'); clk('#udbar [data-a=udundo]');
  T('solo se deshace la última eliminación (no hay varios niveles)', its().length == 5 && its()[1].e == ids[0] && !its().some(i => i.e == ids[1]));
  seed(); tab('rut'); ev(`st.active='re1';render()`);
  clk('#app .bli[data-bi="2"] [data-a=rm]'); ev(`(()=>{const c=st.routines[0];c.blocks=c.blocks.filter(b=>b.id!='bea');c.items.forEach(i=>{if(i.b=='bea')delete i.b});blNormaliza(c)})()`); const sinB = J(rut()); clk('#udbar [data-a=udundo]');
  T('si el bloque del ejercicio ya no existe, no se restaura en otro sitio', J(rut()) == sinB && /Ya no se puede deshacer/.test(msg()));
  seed(); tab('rut'); ev(`st.active='re1';render()`);
  clk('#app .bli[data-bi="2"] [data-a=rm]'); ev(`st.routines[0]=JSON.parse(JSON.stringify(st.routines[0]))`); const sinC = J(rut()); clk('#udbar [data-a=udundo]');
  T('si la rutina fue sustituida (p. ej. por la sincronización), no se restaura una copia antigua ni se escribe en ella', J(rut()) == sinC && /Ya no se puede deshacer/.test(msg()));
  seed(); tab('rut'); ev(`st.active='re1';render()`);
  clk('#app .bli[data-bi="2"] [data-a=rm]'); ev(`st.active='re2';render()`);
  T('al cambiar de rutina o de pantalla el aviso desaparece y no se puede deshacer en otro sitio', !d.getElementById('udbar') && ev('UD') === null);
  seed(); tab('rut'); ev(`st.active='re1';render()`);
  clk('#app .bli[data-bi="2"] [data-a=rm]'); ev('udCierra()'); T('el aviso caduca y se retira', !d.getElementById('udbar') && ev('UD') === null);

  // Bloques
  seed(); tab('rut'); ev(`st.active='re1';render()`); const nc = w.__confirms.length;
  clk('#app .blk[data-blk="bea"] [data-a=blmenu]'); clk('#app .blk[data-blk="bea"] [data-a=bldelk]');
  T('quitar un bloque conservando los ejercicios no pregunta (se puede deshacer) y los deja fuera con todos sus valores', w.__confirms.length == nc && rut().blocks.length == 1 && its().filter(i => !i.b).length == 4 && /ejercicios conservados/.test(d.getElementById('udbar').textContent));
  clk('#udbar [data-a=udundo]'); T('deshacer devuelve el bloque en su sitio con sus valores generales y sus ejercicios con sus personalizaciones (rutina idéntica)', J(rut()) == inicial);
  clk('#app .blk[data-blk="bea"] [data-a=blmenu]'); clk('#app .blk[data-blk="bea"] [data-a=bldelx]');
  T('eliminar un bloque con su contenido mantiene la confirmación existente', /Se eliminarán el bloque A y sus 3 ejercicios/.test(w.__confirms[w.__confirms.length - 1]) && its().length == 3 && rut().blocks.length == 1);
  clk('#udbar [data-a=udundo]'); T('y también se deshace por completo (rutina idéntica)', J(rut()) == inicial);
  clk('#app .blk[data-blk="beb"] [data-a=blmenu]'); clk('#app .blk[data-blk="beb"] [data-a=bldelx]'); clk('#udbar [data-a=udundo]');
  T('un bloque que no era el primero vuelve a su posición', J(rut()) == inicial);
  clk('#app .blk[data-blk="bea"] [data-a=blmenu]'); clk('#app .blk[data-blk="bea"] [data-a=bldelk]'); ev(`(()=>{const c=st.routines[0];blMueve(c,c.items.findIndex(i=>i.e=='${ids[1]}'),'beb')})()`); const movido = J(rut()); clk('#udbar [data-a=udundo]');
  T('si los ejercicios del bloque se movieron entretanto, ya no se puede deshacer y no se toca nada', J(rut()) == movido && /Ya no se puede deshacer/.test(msg()));

  // En lo asignado
  seed(); tab('cli'); clk('#plist [data-a=selc][data-id=ke1]'); clk('[data-a=ptab][data-v=ej]'); ev('ENT.todo=true;render()');
  const plan2 = J(cp(ev(`st.clients[0].plans[0]`)));
  clk('#pp-pe1 [data-a=aeedit][data-k=p]'); clk('.aed .bli[data-bi="2"] [data-a=aerm]');
  T('en lo asignado se quita del BORRADOR (nada guardado) y aparece el aviso', ev('aed.draft.items.length') == 5 && !!d.getElementById('udbar') && J(cp(ev(`st.clients[0].plans[0]`))) == plan2);
  clk('#udbar [data-a=udundo]'); T('deshacer restaura en el borrador y el borrador queda como al abrir (sin cambios que guardar)', ev('aed.draft.items.length') == 6 && !ev('aeSucio()'));
  clk('.aed .blk[data-blk="bea"] [data-a=blmenu]'); clk('.aed .blk[data-blk="bea"] [data-a=bldelk]'); clk('#udbar [data-a=udundo]'); T('también los bloques del borrador', !ev('aeSucio()') && J(cp(ev(`st.clients[0].plans[0]`))) == plan2);
  clk('.aed .bli[data-bi="1"] [data-a=aerm]'); clk('.aed [data-a=aesave]'); T('al guardar o cambiar de edición el aviso desaparece', !d.getElementById('udbar') && ev('UD') === null);
  clk('#pw-we1 [data-a=aeedit][data-k=w]'); clk('.aed .bli[data-bi="1"] [data-a=aerm]'); clk('#udbar [data-a=udundo]');
  T('en el día de un plan semanal también', !ev('aeSucio()') && ev('aed.draft.days[0].items.length') == 6);
  clk('.aed .bli[data-bi="1"] [data-a=aerm]'); clk('.aed [data-a=aeday][data-d="1"]'); T('cambiar de día retira el aviso', !d.getElementById('udbar'));
  clk('[data-a=aecancel]');
  // Rutina sin bloques
  tab('rut'); ev(`st.active='re2';render()`); const p2 = J(rut('re2'));
  clk('#app .bli[data-bi="1"] [data-a=rm]'); clk('#udbar [data-a=udundo]'); T('en una rutina sin bloques también (idéntica, sin claves de bloques)', J(rut('re2')) == p2 && !('blocks' in rut('re2')));

  // ============ 4. RESUMEN ============
  seed(); tab('rut'); ev(`st.active='re1';render()`);
  const c1 = R(), rs = cp(ev('rsmCalcula(st.routines[0])'));
  T('resumen: nº de ejercicios, de bloques y series totales (en circuito, las series reales de cada ejercicio, no rondas × ejercicios)', rs.ejercicios == 6 && rs.bloques == 2 && rs.series == 16);
  T('el resumen no reparte por grupo ni músculo (decisión del usuario: información innecesaria)', !('grupos' in rs) && Object.keys(rs).sort().join() == 'bloques,ejercicios,series');
  T('la línea compacta resume ejercicios, bloques y series, sin desplegable, reparto, valoraciones ni duración', /6 ejercicios · 2 bloques · 16 series/.test(d.getElementById('rsmt').textContent) && !d.getElementById('rsmb') && !d.querySelector('.rsm-h,.rsg,[data-a=rsmtog]') && !/bien|mal|recomend|riesgo|excesiv|insuficient|carga alta|puntuaci|sem[aá]foro/i.test(d.querySelector('.rsm').textContent) && !/duraci[oó]n|minutos| min\b|grupo/i.test(d.querySelector('.rsm').textContent));
  const elRsm = d.getElementById('rsmt');
  set('#app .bli[data-bi="1"] [data-f=sets]', '5');
  T('cambiar un valor actualiza el resumen al instante, sin repintar la pantalla', d.getElementById('rsmt') === elRsm && /18 series/.test(elRsm.textContent));
  ev(`(()=>{const c=st.routines[0];c.items[4].sets='9'})()`); T('usa los valores EFECTIVOS (un valor heredado que no coincide con el del bloque cuenta con el del bloque)', ev('rsmCalcula(st.routines[0]).series') == 18);
  seed(); tab('rut'); ev(`st.active='re1';render()`);
  clk('#app .blk[data-blk="bea"] [data-a=blmenu]'); clk('#app .blk[data-blk="bea"] [data-a=bledit]'); clk('#app [data-a=blmodo][data-v=cir][data-b="bea"]'); T('secuencial o circuito suman las mismas series prescritas por ejercicio', ev('rsmCalcula(st.routines[0]).series') == 16);
  ev(`st.routines[0].items.push({e:'noexiste_zz',sets:'2',reps:'10',hold:30,rest:90,load:'',note:''});`); T('un ejercicio que ya no está en la biblioteca sigue sumando sus series prescritas', ev('rsmCalcula(st.routines[0]).series') == 18);
  ev(`st.active='re2';render()`); T('rutina sin bloques: «3 ejercicios · 10 series» (sin hablar de bloques)', /3 ejercicios · 10 series/.test(d.getElementById('rsmt').textContent) && !/bloque/.test(d.getElementById('rsmt').textContent));
  tab('cli'); clk('#plist [data-a=selc][data-id=ke1]'); clk('[data-a=ptab][data-v=ej]'); ev('ENT.todo=true;render()'); clk('#pp-pe1 [data-a=aeedit][data-k=p]');
  T('en lo asignado el resumen describe el borrador', /6 ejercicios · 2 bloques · 16 series/.test(d.querySelector('.aed #rsmt').textContent));
  set('.aed .bli[data-bi="1"] [data-ef=sets]', '4'); T('y se actualiza al editarlo', /17 series/.test(d.querySelector('.aed #rsmt').textContent)); clk('[data-a=aecancel]');
  // Nada cambia solo por mirar
  seed(); tab('rut'); ev(`st.active='re1';render()`); const v0 = J(rut()); clk('#app [data-a=ersel][data-m="0"]'); clk('#app [data-a=ercancel]'); clk('#app [data-a=bgabre][data-m="0"]'); clk('[data-a=bgcerrar]');
  T('abrir/cerrar el resumen, la selección y la hoja de bloques guardados no cambia datos', J(rut()) == v0);
});
