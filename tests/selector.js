// Selector integrado de ejercicios (PR 2 de «Ejercicio», 21/12/2026): buscar, filtrar, accesos rápidos, selección múltiple, destino (rutina, bloque, día de lo asignado),
// herencia de los bloques, cancelar, recientes calculados, favoritos desde el selector e independencia de lo asignado. Datos FICTICIOS.
const { open } = require('./lib.js');
const H = open({ jspdf: true });
H.run(async ({ w, d, clk, set, tab, T, S, flush }) => {
  const ev = c => w.eval(c), J = JSON.stringify;
  const ids = ev('all().filter(e=>!isoOf(e)).slice(0,12).map(e=>e.id)'), iso = ev('all().find(e=>isoOf(e)).id');
  const dia = n => ev(`(()=>{const x=new Date();x.setDate(x.getDate()+(${n}));return fechaLocal(x)})()`);
  const it = (e, o) => Object.assign({ e, sets: 3, reps: '10', hold: 30, rest: 90, load: '', note: '' }, o || {});
  const rut = id => ev(`JSON.parse(JSON.stringify(st.routines.find(x=>x.id=='${id}')))`);
  const filas = () => [...d.querySelectorAll('#sxlist .sxr')], idsFilas = () => filas().map(f => f.dataset.id);
  const tx = () => d.querySelector('.sxov') ? d.querySelector('.sxov').textContent : '';

  // ---- Datos de prueba ----
  ev(`(()=>{st.clients.length=0;st.routines.length=0;st.week={};st.routines.push({id:'rs1',name:'Rutina del selector',items:[${J(it(ids[4]))}],blocks:[{id:'bsa',name:'Fuerza',modo:'sec',def:{sets:'4',reps:'6',rest:'120',load:'20 kg'}},{id:'bsb',name:'',modo:'sec',def:{}}]},{id:'rs2',name:'Otra rutina',items:[${J(it(ids[9]))}]});
    st.active='rs1';
    st.clients.push({id:'ks1',name:'Paciente S1',notes:'',cases:[],
      plans:[{id:'ps1',date:'${dia(-10)}',name:'Antigua',note:'',items:[${J(it(ids[0]))},${J(it(ids[1]))}]},{id:'ps2',date:'${dia(-3)}',name:'Reciente',note:'',items:[${J(it(ids[1]))},${J(it(ids[2]))}]}],
      weeks:[{id:'ws1',date:'${dia(-1)}',start:'${dia(14)}',name:'Futura',note:'',days:[{day:'Lunes',name:'Sesión',items:[${J(it(ids[3]))}]},{day:'Martes',name:'',items:[]},{day:'Miércoles',name:'',items:[]},{day:'Jueves',name:'',items:[]},{day:'Viernes',name:'',items:[]},{day:'Sábado',name:'',items:[]},{day:'Domingo',name:'',items:[]}]}]},
      {id:'ks2',name:'Paciente S2',notes:'',cases:[],plans:[{id:'ps3',date:'${dia(-5)}',name:'De otro paciente',note:'',items:[${J(it(ids[6]))}]}],weeks:[]});
    st.custom.push({id:'cs1',g:'Piernas',n:'Zancada mía de prueba',e:'',a:[]});save();_all=null;render()})()`);
  await flush();

  // ---- Recientes: cálculo (función pura) ----
  const U = ev(`JSON.parse(JSON.stringify(exUsos('')))`), Up = ev(`JSON.parse(JSON.stringify(exUsos('ks1')))`);
  T('recientes: lo usado (hasta hoy) va primero y por fecha, más reciente primero; un ejercicio sale una sola vez', J(U.filter(u => u.grupo == 'usado').map(u => u.id)) == J([ids[1], ids[2], ids[6], ids[0]]) && new Set(U.map(u => u.id)).size == U.length);
  T('recientes: la planificación futura va aparte, después, con su fecha real (día del plan semanal)', J(U.filter(u => u.grupo == 'plan').map(u => [u.id, u.f])) == J([[ids[3], dia(14)]]));
  T('recientes: los ejercicios de las rutinas (sin fecha) van al final y sin fecha inventada', U.filter(u => u.grupo == 'rutina').length >= 2 && U.filter(u => u.grupo == 'rutina').every(u => u.f === '') && U.findIndex(u => u.grupo == 'rutina') > U.findIndex(u => u.grupo == 'plan'));
  T('recientes: los planes asignados cuentan por su fecha de asignación', U.find(u => u.id == ids[2]).f == dia(-3));
  T('recientes del paciente: solo sus planes y semanas (nunca los de otro paciente ni las rutinas)', J(Up.map(u => u.id)) == J([ids[1], ids[2], ids[0], ids[3]]) && !Up.some(u => u.id == ids[6]) && !Up.some(u => u.grupo == 'rutina'));
  T('recientes: no se crea ningún registro nuevo (nada guardado de lo consultado)', !ev('[...Datos._idx().keys()].some(k=>/reciente/.test(k))') && !('rec' in S()) && !('recientes' in S()));

  // ---- Rutinas: abrir el selector ----
  tab('rut'); ev(`st.active='rs1'`); tab('rut');
  const rutina0 = J(rut('rs1'));
  clk('#app [data-a=bladd][data-b="bsa"]');
  T('«Añadir ejercicio» de un bloque abre el selector integrado sin salir de Rutinas', !!d.querySelector('.sxov') && ev('tab') == 'rut' && !!d.getElementById('sxq'));
  T('el destino está claramente identificado: rutina y bloque', /Rutina «Rutina del selector»/.test(tx()) && /Bloque A · Fuerza/.test(d.querySelector('.sxdest').textContent));
  T('el selector evita los gestos de deslizar (data-noswipe)', d.querySelector('.sxov').hasAttribute('data-noswipe') && !ev(`gsOrigenOk(document.querySelector('#sxlist .sxr'))`));
  T('accesos rápidos: Todos, Favoritos, Recientes y Propios (y «Este paciente» solo al editar lo asignado)', ['Todos', 'Favoritos', 'Recientes', 'Propios'].every(t => new RegExp(t).test(d.getElementById('sxvistas').textContent)) && !/Este paciente/.test(d.getElementById('sxvistas').textContent));
  T('lista compacta: no carga toda la biblioteca (40 filas y «Mostrar más») y cada fila lleva ilustración, nombre y estrella', filas().length == 40 && !!d.querySelector('#sxmore [data-a=sxmas]') && filas().every(f => f.querySelector('.sxfig svg') && f.querySelector('.favb') && f.querySelector('.sxt b')));
  clk('#sxmore [data-a=sxmas]'); T('«Mostrar más» amplía la lista', filas().length == 80);

  // ---- Búsqueda y filtros (mismo criterio que la Biblioteca) ----
  const nom = ev(`byId(${J(ids[0])}).n`), antesQ = d.getElementById('sxq');
  set('#sxq', nom);
  T('buscar por nombre filtra la lista sin repintar el selector (el cuadro conserva el foco/valor)', idsFilas().includes(ids[0]) && idsFilas().length < 40 && d.getElementById('sxq') === antesQ && antesQ.value == nom);
  const crit = q => ev(`all().filter(e=>exCumple(e,{q:${J(q)},g:'',f:'',t:[],j:[]})).length`);
  T('el criterio de búsqueda es el de la Biblioteca (exCumple): mismas cifras', idsFilas().length == Math.min(40, crit(nom)));
  set('#sxq', ''); const g0 = ev(`G[0]`);
  set('#sxg', g0);
  T('filtro por grupo muscular', idsFilas().length > 0 && idsFilas().every(id => ev(`byId(${J(id)}).g`) == g0) && /Filtros \(1\)/.test(d.getElementById('sxfb').textContent));
  clk('[data-a=sxpan]'); clk('#sxchips [data-a=sxt][data-v="Flexión"]');
  T('filtros por tipo de acción y articulación (los de la Biblioteca)', ev(`SX.t`).includes('Flexión') && d.getElementById('sxpan').classList.contains('open') && idsFilas().every(id => ev(`exCumple(byId(${J(id)}),{q:'',g:${J(g0)},f:'',t:['Flexión'],j:[]})`)));
  clk('#sxchips [data-a=sxclr]'); T('«Limpiar» quita los filtros', !ev('SX.t.length') && !ev('SX.g') && /Todos los grupos/.test(d.getElementById('sxg').selectedOptions[0].textContent));
  set('#sxq', 'zzzzzzqqq'); T('sin resultados se explica', /Sin resultados/.test(d.getElementById('sxlist').textContent)); set('#sxq', '');

  // ---- Selección múltiple ----
  const Ls = () => ev('SX.sel.slice()');
  clk(`#sxlist .sxr[data-id="${ids[7]}"]`); clk(`#sxlist .sxr[data-id="${ids[5]}"]`); clk(`#sxlist .sxr[data-id="${ids[8]}"]`);
  T('seleccionar con una pulsación: indicador visual, número de orden y contador', J(Ls()) == J([ids[7], ids[5], ids[8]]) && d.querySelector(`#sxlist .sxr[data-id="${ids[7]}"]`).classList.contains('on') && d.querySelector(`#sxlist .sxr[data-id="${ids[7]}"] .sxck`).textContent == '1' && d.querySelector(`#sxlist .sxr[data-id="${ids[5]}"] .sxck`).textContent == '2' && /3 seleccionados/.test(d.getElementById('sxcnt').textContent));
  T('botón inferior: «Añadir 3 ejercicios» e indica el destino', /Añadir 3 ejercicios · Bloque A/.test(d.getElementById('sxadd').textContent) && !d.getElementById('sxadd').disabled);
  clk(`#sxlist .sxr[data-id="${ids[5]}"]`); clk(`#sxlist .sxr[data-id="${ids[5]}"]`);
  T('pulsar de nuevo deselecciona; volver a pulsar lo selecciona (sin duplicados dentro de la selección) y pasa al final del orden', J(Ls()) == J([ids[7], ids[8], ids[5]]) && new Set(Ls()).size == 3);
  set('#sxq', 'a'); set('#sxq', ''); clk('[data-a=sxv][data-v=fav]'); clk('[data-a=sxv][data-v=todos]'); set('#sxg', g0); set('#sxg', '');
  T('la selección se mantiene al cambiar de búsqueda, de filtro y de vista', J(Ls()) == J([ids[7], ids[8], ids[5]]) && /3 seleccionados/.test(d.getElementById('sxcnt').textContent));

  // ---- Render completo con ejercicios seleccionados (ajuste PR 2) ----
  const sel0 = J(Ls());
  ev('render()');
  T('tras un render completo del editor, la selección se conserva en SX.sel y en las filas marcadas', J(Ls()) == sel0 && !!d.querySelector('.sxov') && sel0 && d.querySelectorAll('#sxlist .sxr.on').length == 3);
  T('tras un render completo, el contador sigue diciendo «3 seleccionados»', /3 seleccionados/.test(d.getElementById('sxcnt').textContent));
  T('tras un render completo, el botón sigue habilitado, con el número y el destino', !d.getElementById('sxadd').disabled && /Añadir 3 ejercicios · Bloque A/.test(d.getElementById('sxadd').textContent));
  T('tras un render completo, se puede seguir pulsando el botón de añadir (no se reinicia a «Selecciona ejercicios»)', !/Selecciona ejercicios/.test(d.getElementById('sxadd').textContent) && d.getElementById('sxadd').getAttribute('disabled') === null);

  // ---- Cancelar ----
  clk('[data-a=sxcancel]');
  T('cancelar cierra el selector y NO añade ni cambia nada', !d.querySelector('.sxov') && J(rut('rs1')) == rutina0 && ev('SX') === null);
  clk('#app [data-a=bladd][data-b="bsa"]'); T('al volver a abrirlo, la selección empieza vacía', !ev('SX.sel.length') && d.getElementById('sxadd').disabled);

  // ---- Añadir al bloque correcto: orden y herencia ----
  clk(`#sxlist .sxr[data-id="${ids[7]}"]`); clk(`#sxlist .sxr[data-id="${ids[5]}"]`);
  // el isométrico se busca por su nombre
  set('#sxq', ev(`byId(${J(iso)}).n`).slice(0, 8)); clk(`#sxlist .sxr[data-id="${iso}"]`); set('#sxq', '');
  clk('#sxadd');
  const r1 = rut('rs1'), nuevos = r1.items.filter(i => i.b == 'bsa');
  T('se añaden al bloque elegido, en el orden de selección y al final del bloque', !d.querySelector('.sxov') && J(nuevos.map(i => i.e)) == J([ids[7], ids[5], iso]) && r1.items.length == 4);
  T('heredan los valores generales del bloque (reps no pasan al isométrico, segundos sí por defecto)', nuevos[0].sets == '4' && nuevos[0].reps == '6' && nuevos[0].rest == '120' && nuevos[0].load == '20 kg' && nuevos[2].sets == '4' && nuevos[2].hold == 30 && nuevos[2].rest == '120' && nuevos.every(i => !i.p));
  T('el orden de los bloques y los ejercicios sin bloque no se altera', ev(`blOrdenOk(st.routines.find(x=>x.id=='rs1'))`) && r1.items[0].e == ids[4] && !r1.items[0].b);
  T('se guardó (las rutinas se guardan al instante) y el mensaje indica el destino', S().routines.find(x => x.id == 'rs1').items.length == 4);

  // ---- Fuera de bloques, un bloque sin valores generales, y duplicados voluntarios ----
  clk('#app [data-a=bladd][data-b=""]');
  T('el destino «fuera de los bloques» se indica', /Fuera de los bloques/.test(d.querySelector('.sxdest').textContent));
  clk(`#sxlist .sxr[data-id="${ids[4]}"]`);
  T('un ejercicio que ya está en la rutina lo avisa, pero se puede añadir otra vez a propósito', /ya está/.test(d.querySelector(`#sxlist .sxr[data-id="${ids[4]}"]`).textContent) && J(Ls()) == J([ids[4]]));
  clk('#sxadd'); const r2 = rut('rs1');
  T('añadir fuera de bloques: entra tras el último ejercicio sin bloque, con valores por defecto, y se permite repetir', r2.items.filter(i => i.e == ids[4]).length == 2 && !r2.items[1].b && r2.items[1].e == ids[4] && r2.items[1].sets == 3 && blOk(r2));
  function blOk(r) { return ev(`blOrdenOk(${J(r)})`); }
  clk('#app [data-a=bladd][data-b="bsb"]'); clk(`#sxlist .sxr[data-id="${ids[7]}"]`); clk('#sxadd');
  T('un ejercicio presente en un bloque puede añadirse también a otro', rut('rs1').items.filter(i => i.e == ids[7]).map(i => i.b).sort().join() == 'bsa,bsb');

  // ---- Favoritos desde el selector ----
  clk('#app [data-a=bladd][data-b="bsb"]');
  const nSel0 = Ls().length; clk(`#sxlist .favb[data-id="${ids[10]}"]`);
  T('marcar favorito desde el selector no selecciona ni añade el ejercicio', ev('favEs(' + J(ids[10]) + ')') && !Ls().length && nSel0 == 0 && rut('rs1').items.every(i => i.e != ids[10]) && !d.querySelector(`#sxlist .sxr[data-id="${ids[10]}"]`).classList.contains('on'));
  clk('[data-a=sxv][data-v=fav]');
  T('vista «Favoritos»: solo los marcados y el contador de la pestaña', J(idsFilas()) == J(ev('favLista()')) && /Favoritos \(1\)/.test(d.getElementById('sxvistas').textContent));
  clk(`#sxlist .favb[data-id="${ids[10]}"]`);
  T('desmarcar en la vista Favoritos lo quita de la lista', idsFilas().length == 0 && /Aún no has marcado ningún favorito/.test(d.getElementById('sxlist').textContent) && !ev('favEs(' + J(ids[10]) + ')'));
  clk('[data-a=sxv][data-v=prop]');
  T('vista «Propios»: solo los ejercicios creados por el usuario', J(idsFilas()) == J(['cs1']));
  clk(`#sxlist .favb[data-id="cs1"]`); clk('[data-a=sxv][data-v=fav]');
  T('un ejercicio propio puede ser favorito', J(idsFilas()) == J(['cs1']));
  clk('[data-a=sxv][data-v=rec]');
  T('vista «Recientes»: con los grupos «Usados», «Planificados» y «En tus rutinas» y la fecha de cada uso', /Usados anteriormente/.test(d.getElementById('sxlist').textContent) && /Planificados \(fechas futuras\)/.test(d.getElementById('sxlist').textContent) && /En tus rutinas/.test(d.getElementById('sxlist').textContent) && new RegExp('Usado el').test(d.getElementById('sxlist').textContent) && idsFilas()[0] == ids[1]);
  set('#sxq', ev(`byId(${J(ids[2])}).n`).slice(0, 8)); T('los recientes también se pueden buscar', idsFilas().includes(ids[2])); set('#sxq', '');
  clk('[data-a=sxcancel]');

  // ---- El destino correcto: cambiar de rutina, bloque o paciente ----
  clk('#app [data-a=bladd][data-b="bsa"]'); clk(`#sxlist .sxr[data-id="${ids[8]}"]`);
  const rs1 = J(rut('rs1')); ev(`st.active='rs2';render()`);
  T('cambiar de rutina cierra el selector: no queda abierto para otra rutina', !d.querySelector('.sxov') && ev('SX') === null);
  ev(`st.active='rs1';render()`); T('y no se añadió nada a ninguna rutina', J(rut('rs1')) == rs1);
  clk('#app [data-a=bladd][data-b="bsb"]'); clk(`#sxlist .sxr[data-id="${ids[8]}"]`);
  ev(`(()=>{const r=st.routines.find(x=>x.id=='rs1');blQuitaBloque(r,'bsb',true);save()})()`); const rs1b = J(rut('rs1'));
  clk('#sxadd'); T('si el bloque de destino desaparece, no se añade nada (ni a otro bloque) y se avisa', !d.querySelector('.sxov') && J(rut('rs1')) == rs1b && /destino ya no está disponible/.test(d.getElementById('msg') ? d.getElementById('msg').textContent : ''));

  // ---- Editar lo asignado (rutina asignada y plan semanal): borrador, patient, independencia ----
  const orig = J(rut('rs1')); tab('cli'); clk('#plist [data-a=selc][data-id=ks1]'); clk('[data-a=ptab][data-v=ej]'); ev('ENT.todo=true;render()');
  clk('#pp-ps2 [data-a=aeedit][data-k=p]');
  clk('.aed [data-a=aeadd]');
  T('en lo asignado el selector muestra rutina asignada y paciente, y la vista «Este paciente»', /Rutina asignada «Reciente»/.test(d.querySelector('.sxdest').textContent) && /Paciente S1/.test(d.querySelector('.sxdest').textContent) && /Este paciente/.test(d.getElementById('sxvistas').textContent));
  clk('[data-a=sxv][data-v=pac]');
  T('«Este paciente»: ejercicios usados con ese paciente (sin los de otro paciente ni rutinas)', J(idsFilas()) == J([ids[1], ids[2], ids[0], ids[3]]) && !idsFilas().includes(ids[6]) && /Planificado el/.test(d.getElementById('sxlist').textContent));
  clk(`#sxlist .sxr[data-id="${ids[0]}"]`); clk(`#sxlist .sxr[data-id="${ids[3]}"]`);
  const guardado = J(S().clients.find(c => c.id == 'ks1').plans.find(p => p.id == 'ps2'));
  clk('#sxadd');
  T('en lo asignado, los ejercicios van al BORRADOR (en orden) y no se toca lo guardado hasta «Guardar cambios»', d.querySelectorAll('.aed .bli').length == 4 && J(S().clients.find(c => c.id == 'ks1').plans.find(p => p.id == 'ps2')) == guardado);
  clk('[data-a=aesave]');
  const ps2 = S().clients.find(c => c.id == 'ks1').plans.find(p => p.id == 'ps2');
  T('guardar cambios: la asignación recoge los ejercicios añadidos, en orden', J(ps2.items.map(i => i.e)) == J([ids[1], ids[2], ids[0], ids[3]]));
  T('independencia: ni la rutina original ni otras sesiones del paciente ni de otro paciente cambian', J(rut('rs1')) == orig && S().clients.find(c => c.id == 'ks1').plans.find(p => p.id == 'ps1').items.length == 2 && S().clients.find(c => c.id == 'ks2').plans[0].items.length == 1);
  clk('#pp-ps2 [data-a=aeedit][data-k=p]'); clk('.aed [data-a=aeadd]'); clk(`#sxlist .sxr[data-id="${ids[5]}"]`); clk('[data-a=sxcancel]'); const ant = J(ps2);
  T('cancelar el selector en lo asignado no añade nada ni al borrador', d.querySelectorAll('.aed .bli').length == 4 && J(S().clients.find(c => c.id == 'ks1').plans.find(p => p.id == 'ps2')) == ant);
  clk('[data-a=aecancel]'); w.__ok = true;
  // Plan semanal: día de descanso → «Sesión»; el selector indica el día
  clk('#pw-ws1 [data-a=aeedit]'); clk('.aedays [data-d="2"]'); clk('.aed [data-a=aeadd]');
  T('plan semanal: el destino indica el plan y el día', /Plan semanal «Futura» · Miércoles/.test(d.querySelector('.sxdest').textContent));
  clk(`#sxlist .sxr[data-id="${ids[5]}"]`); clk(`#sxlist .sxr[data-id="${ids[6]}"]`); clk('#sxadd');
  T('plan semanal: se añaden al día elegido y un día de descanso pasa a «Sesión»', d.getElementById('aedn').value == 'Sesión' && d.querySelectorAll('.aed .bli').length == 2);
  const ws0 = J(S().clients.find(c => c.id == 'ks1').weeks[0]); clk('[data-a=aesave]');
  const ws1 = S().clients.find(c => c.id == 'ks1').weeks[0];
  T('plan semanal: al guardar solo cambia ese día (el lunes sigue igual) y los demás no se tocan', ws1.days[2].items.map(i => i.e).join() == [ids[5], ids[6]].join() && J(ws1.days[0]) == J(JSON.parse(ws0).days[0]) && ws1.days[1].items.length == 0);
  // Cambiar de paciente con el selector abierto
  clk('#pp-ps2 [data-a=aeedit][data-k=p]'); clk('.aed [data-a=aeadd]'); const abierto = !!d.querySelector('.sxov');
  ev(`st.cc='ks2';render()`);
  T('cambiar de paciente cierra el selector (no se añade al paciente equivocado)', abierto && !d.querySelector('.sxov') && ev('SX') === null);
  ev(`aed=null;st.cc='ks1';render()`); tab('cli'); clk('#plist [data-a=selc][data-id=ks1]'); clk('[data-a=ptab][data-v=ej]'); ev('ENT.todo=true;render()');

  // ---- Sustitución individual: sigue como antes (no es una selección múltiple) ----
  clk('#pp-ps2 [data-a=aeedit][data-k=p]'); clk('.aed [data-a=aesub][data-i="0"]');
  T('«Sustituir» conserva su buscador individual y no abre el selector múltiple', !!d.getElementById('aeq') && !d.querySelector('.sxov')); clk('[data-a=aecancel]'); w.__ok = true;

  // ---- Ausencia de cambios involuntarios (también durante las vistas previas de los gestos) ----
  tab('rut'); ev(`st.active='rs1'`); tab('rut'); clk('#app [data-a=bladd][data-b="bsa"]'); clk(`#sxlist .sxr[data-id="${ids[8]}"]`);
  const x0 = J(S()); ev('render();render()'); set('#sxq', 'sent'); clk('[data-a=sxv][data-v=rec]'); clk('[data-a=sxv][data-v=todos]');
  T('abrir, buscar, filtrar, repintar y cambiar de vista no modifican ningún dato', J(S()) == x0);
  clk('[data-a=sxcancel]');
  // Escape cierra
  clk('#app [data-a=bladd][data-b="bsa"]'); d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  T('Escape cierra el selector sin añadir', !d.querySelector('.sxov') && J(S()) == x0);
});
