// Informes (bloque 1, js/07b-informes-base.js y 07c-informes.js): pestaña «Informes» (id interno grp), portada de 4 tarjetas, pantallas internas,
// selector común de pacientes (Todos / Grupos / Manual), filtro de actividad, periodo, agrupación, «Gestionar grupos» intacto y que NADA se guarda. Datos ficticios.
const { open } = require('./lib.js');
const { IDBFactory } = require('fake-indexeddb');
const idb = new IDBFactory();
const H = open({ idb, jspdf: true, wait: 900 });
H.run(async ({ w, d, clk, set, tab, T, errs, S, flush }) => {
  const ev = c => w.eval(c), J = JSON.stringify;
  const q = s => d.querySelector(s), qa = s => [...d.querySelectorAll(s)], txt = s => (q(s) || {}).textContent || '';
  const mk = (id, name, sport) => ({ id, name, notes: '', plans: [], weeks: [], cases: [], ...(sport === undefined ? {} : { sport }) });
  ev(`(()=>{st.clients.push(${[mk('ia', 'Álvaro Basket', 'Baloncesto'), mk('ib', 'Berta Basket', ' baloncesto '), mk('ic', 'Carla Fútbol', 'Fútbol'), mk('id', 'Dani Sin', ''), mk('ie', 'Elena Futbol', 'futbol'), mk('if', 'Félix Nada')].map(J).join(',')});
    st.groups.push({id:'gA',name:'Grupo A',members:['ia','ic']},{id:'gB',name:'Grupo B',members:['ic','id','fantasma']},{id:'gV',name:'Vacío',members:[]});save();render()})()`);
  await flush();
  const gsel0 = ev('st.gsel'), antes = J(S()), nTodos = S().clients.length;
  const ids = (cfg) => ev(`infSeleccion(${J(cfg)}).ids`).slice().sort();
  const cfg = (o) => ({ modo: 'todos', grupos: [], manual: [], q: '', act: { k: [], sin: false }, per: { sin: true, desde: '', hasta: '' }, ...o });

  // ============ 1. Navegación y portada ============
  tab('hoy');
  T('la barra dice Informes (ya no Grupos) y conserva el id interno grp', qa('#tabbar [data-a=tab][data-k=grp]').some(b => /Informes/.test(b.textContent)) && !qa('#tabbar button').some(b => /Grupos/.test(b.textContent)));
  tab('grp');
  T('título de la pantalla: Informes', txt('#ttl') == 'Informes');
  T('portada: exactamente 4 tarjetas, en este orden', J(qa('.infc b').map(e => e.textContent)) == J(['Individuales', 'Colectivos', 'Comparativas', 'Gestionar grupos']));
  T('portada: cada tarjeta lleva su descripción', /Información clínica y evolución de un paciente/.test(txt('.infg')) && /Estadísticas clínicas y análisis de grupos/.test(txt('.infg')) && /Comparación de resultados entre pacientes/.test(txt('.infg')) && /Crear, editar y organizar grupos de pacientes/.test(txt('.infg')));
  T('portada: sin botones ni estadísticas falsas (solo las 4 tarjetas)', qa('#app button').length == 4 && !/\d+ pacientes/.test(txt('#app')));
  T('la portada no deja el grupo seleccionado ni mezcla la pantalla antigua', !q('#gs') && !/Resumen/.test(txt('#app')));

  // ============ 2. Pantallas internas y botón volver ============
  for (const [v, t] of [['ind', 'Informes individuales'], ['col', 'Informes colectivos'], ['cmp', 'Comparativas'], ['gest', 'Gestionar grupos']]) {
    clk(`[data-a=infgo][data-v=${v}]`);
    T(`«${t}»: se abre con su título y el botón ‹ Informes`, txt('.lestit') == t && !!q('[data-a=infvol]') && /Informes/.test(txt('[data-a=infvol]')));
    clk('[data-a=infvol]');
    T(`«${t}»: ‹ Informes vuelve a la portada`, qa('.infc').length == 4);
  }
  clk('[data-a=infgo][data-v=col]'); clk('[data-a=infmodo][data-v=manual]');
  tab('cli'); tab('grp');
  T('al volver a la pestaña Informes se queda como se dejó (pantalla y filtros)', txt('.lestit') == 'Informes colectivos' && q('[data-a=infmodo][data-v=manual]').classList.contains('on'));
  clk('[data-a=infvol]'); clk('[data-a=infgo][data-v=bogus]');
  T('una pantalla desconocida no rompe nada', qa('.infc').length == 4 && !errs.length);

  // ============ 3. Gestionar grupos: lo de siempre, intacto ============
  clk('[data-a=infgo][data-v=gest]');
  T('Gestionar grupos: lista de grupos, crear, miembros y el informe de siempre', !!q('#gs') && !!q('[data-a=gnew]') && /Resumen/.test(txt('#app')) && qa('[data-gm]').length >= 3);
  const nG = S().groups.length;
  set('#gn', 'Grupo de prueba'); clk('[data-a=gnew]');
  T('Gestionar grupos: crear un grupo sigue funcionando (y se guarda)', S().groups.length == nG + 1);
  const nuevo = S().groups[S().groups.length - 1];
  T('Gestionar grupos: el grupo nuevo lleva el nombre escrito y vacío de miembros', nuevo.name == 'Grupo de prueba' && nuevo.members.length == 0);
  // restaura el estado inicial para el resto de pruebas
  ev(`(()=>{st.groups=st.groups.filter(g=>['g1','gA','gB','gV'].includes(g.id));st.gsel=${J(gsel0)};save()})()`); await flush();
  clk('[data-a=infvol]');

  // ============ 4. Selección de pacientes (funciones puras) ============
  T('Todos: incluye todos los pacientes', ids(cfg({})).length == nTodos);
  T('Grupos: un grupo → sus miembros que existen (ignora ids desconocidos)', J(ids(cfg({ modo: 'grupos', grupos: ['gA'] }))) == J(['ia', 'ic']) && J(ids(cfg({ modo: 'grupos', grupos: ['gB'] }))) == J(['ic', 'id']));
  T('Grupos: varios grupos → unión sin duplicar (ic está en A y B)', J(ids(cfg({ modo: 'grupos', grupos: ['gA', 'gB'] }))) == J(['ia', 'ic', 'id']));
  T('Grupos: ninguno elegido, un grupo vacío o un id que no existe → nadie', ids(cfg({ modo: 'grupos' })).length == 0 && ids(cfg({ modo: 'grupos', grupos: ['gV'] })).length == 0 && ids(cfg({ modo: 'grupos', grupos: ['nope'] })).length == 0);
  T('Manual: solo los marcados, sin duplicar y sin ids desconocidos', J(ids(cfg({ modo: 'manual', manual: ['ib', 'ib', 'ie', 'zzz'] }))) == J(['ib', 'ie']) && ids(cfg({ modo: 'manual' })).length == 0);
  T('la selección no modifica los datos', J(S()) == antes);

  // ============ 5. Actividad ============
  const act = ev('infActividades()');
  T('actividades: dinámicas, sin repetir por mayúsculas/tildes/espacios («Baloncesto», « baloncesto ») y sin la vacía', act.filter(a => a.k == 'baloncesto').length == 1 && act.find(a => a.k == 'baloncesto').cnt == 2 && act.find(a => a.k == 'futbol').cnt == 2 && act.every(a => a.k));
  T('actividades: el nombre mostrado es el primero escrito, ordenadas', act.find(a => a.k == 'baloncesto').n == 'Baloncesto' && J(act.map(a => a.n)) == J(act.map(a => a.n).slice().sort((x, y) => x.localeCompare(y, 'es', { sensitivity: 'base' }))));
  T('filtro: una actividad (sin importar mayúsculas)', J(ids(cfg({ act: { k: ['baloncesto'], sin: false } }))) == J(['ia', 'ib']));
  T('filtro: varias a la vez', J(ids(cfg({ act: { k: ['baloncesto', 'futbol'], sin: false } }))) == J(['ia', 'ib', 'ic', 'ie']));
  T('filtro: «Sin actividad» incluye vacío y sin campo', ids(cfg({ act: { k: [], sin: true } })).includes('id') && ids(cfg({ act: { k: [], sin: true } })).includes('if') && !ids(cfg({ act: { k: [], sin: true } })).includes('ia'));
  T('filtro: actividad + sin actividad', ids(cfg({ act: { k: ['futbol'], sin: true } })).includes('ic') && ids(cfg({ act: { k: ['futbol'], sin: true } })).includes('if') && !ids(cfg({ act: { k: ['futbol'], sin: true } })).includes('ia'));
  T('filtro: se combina con grupos y con selección manual', J(ids(cfg({ modo: 'grupos', grupos: ['gA', 'gB'], act: { k: ['futbol'], sin: false } }))) == J(['ic']) && J(ids(cfg({ modo: 'manual', manual: ['ia', 'ic', 'id'], act: { k: [], sin: true } }))) == J(['id']));
  T('filtro: actividad que ya no existe → nadie, sin error', ids(cfg({ act: { k: ['hockey'], sin: false } })).length == 0);
  T('resumen interno: nBase cuenta antes del filtro', ev(`infSeleccion(${J(cfg({ modo: 'grupos', grupos: ['gA'], act: { k: ['futbol'], sin: false } }))}).nBase`) == 2);

  // ============ 6. Periodo ============
  const per = p => ev(`infPeriodo(${J(p)})`);
  T('periodo: sin limitación por defecto', per({ sin: true, desde: '2026-01-01', hasta: '' }).sin === true && per(undefined).ok);
  T('periodo: desde/hasta válidos', per({ sin: false, desde: '2026-01-01', hasta: '2026-03-31' }).ok && per({ sin: false, desde: '2026-01-01', hasta: '' }).ok && per({ sin: false, desde: '', hasta: '2026-03-31' }).ok);
  T('periodo: desde posterior a hasta → aviso de incoherencia', !per({ sin: false, desde: '2026-05-01', hasta: '2026-03-31' }).ok && /posterior/.test(per({ sin: false, desde: '2026-05-01', hasta: '2026-03-31' }).aviso));
  T('periodo: fechas imposibles o absurdas se rechazan', !per({ sin: false, desde: '2026-02-31', hasta: '' }).ok && !per({ sin: false, desde: '', hasta: '1800-01-01' }).ok && !per({ sin: false, desde: 'hola', hasta: '' }).ok);
  T('periodo: mismo día es válido', per({ sin: false, desde: '2026-04-01', hasta: '2026-04-01' }).ok);

  // ============ 7. Agrupación ============
  const agr = (ps, m) => ev(`infAgrupa(${J(ps.map(id => S().clients.find(c => c.id == id)))},'${m}')`);
  const todos = ['ia', 'ib', 'ic', 'id', 'ie', 'if'];
  const g0 = agr(todos, 'ninguna');
  T('agrupar: sin agrupar → un solo bloque con todos', g0.cubos.length == 1 && g0.total == 6 && g0.cubos[0].pacientes.length == 6 && !g0.compartidos);
  const gg = agr(['ia', 'ic', 'id', 'ie'], 'grupo');
  T('agrupar por grupo: un paciente en dos grupos sale en ambos pero el total global lo cuenta una vez', gg.total == 4 && gg.compartidos && gg.cubos.find(b => b.nombre == 'Grupo A').pacientes.length == 2 && gg.cubos.find(b => b.nombre == 'Grupo B').pacientes.length == 2);
  T('agrupar por grupo: los que no tienen grupo van a «Sin grupo»; no aparecen grupos vacíos', gg.cubos.find(b => b.nombre == 'Sin grupo').pacientes.map(c => c.id).join() == 'ie' && !gg.cubos.some(b => b.nombre == 'Vacío'));
  const gd = agr(todos, 'deporte');
  T('agrupar por deporte: fusiona mayúsculas/tildes y deja «Sin actividad registrada» al final', gd.cubos.length == 3 && gd.cubos[2].nombre == 'Sin actividad registrada' && gd.cubos[2].pacientes.length == 2 && gd.cubos.find(b => b.id == 'baloncesto').pacientes.length == 2 && !gd.compartidos && gd.total == 6);
  const gp = agr(todos, 'paciente');
  T('agrupar por paciente: un bloque por paciente, ordenado por nombre', gp.cubos.length == 6 && gp.cubos[0].nombre == 'Álvaro Basket' && gp.cubos.every(b => b.pacientes.length == 1));
  T('agrupar: sin pacientes → sin bloques, sin error', agr([], 'grupo').cubos.length == 0 && agr([], 'ninguna').cubos.length == 0);
  T('las funciones puras no han escrito nada', J(S()) == antes);

  // ============ 8. Pantallas: selector común ============
  ev("INF.col=Object.assign(infCfg(),{agr:'ninguna'});INF.cmp=infCfg();INF.ind.id='';INF.v='';render()");
  const abre = v => { tab('grp'); if (!q('.infc')) clk('[data-a=infvol]'); clk(`[data-a=infgo][data-v=${v}]`) };
  abre('col');
  T('Colectivos: modos Todos · Grupos · Manual, con «Todos» elegido', J(qa('[data-a=infmodo]').map(b => b.textContent)) == J(['Todos', 'Grupos', 'Manual']) && q('[data-a=infmodo][data-v=todos]').classList.contains('on'));
  T('Colectivos: resumen con el nº de pacientes y periodo sin limitar', new RegExp(nTodos + ' pacientes incluidos').test(txt('#infres-col')) && /Sin limitación temporal/.test(txt('#infres-col')));
  T('Colectivos: muestra el aviso de lo que queda pendiente, sin botones falsos', /En desarrollo/.test(txt('#app')) && !qa('#app button').some(b => /PDF|Exportar|Generar/i.test(b.textContent)));
  clk('[data-a=infmodo][data-v=grupos]');
  T('Grupos: un botón por grupo, con su nº de pacientes que existen (ids desconocidos no cuentan)', qa('[data-a=infgrp]').length == 4 && qa('[data-a=infgrp]').some(b => /Grupo B · 2/.test(b.textContent)));
  T('Grupos: sin elegir ninguno el resumen lo explica', /Ningún paciente incluido/.test(txt('#infres-col')) && /Elige uno o varios grupos/.test(txt('#infres-col')));
  clk('[data-a=infgrp][data-id=gA]'); clk('[data-a=infgrp][data-id=gB]');
  T('Grupos: dos grupos con un paciente común → 3 pacientes, no 4', /3 pacientes incluidos/.test(txt('#infres-col')) && qa('[data-a=infgrp].on').length == 2);
  clk('[data-a=infgrp][data-id=gB]');
  T('Grupos: se puede quitar un grupo', /2 pacientes incluidos/.test(txt('#infres-col')));
  clk('[data-a=infmodo][data-v=manual]');
  T('Manual: lista con casilla por paciente, ordenada, sin marcar', qa('#infl-col input[type=checkbox]').length == nTodos && qa('#infl-col input:checked').length == 0 && /Ningún paciente incluido/.test(txt('#infres-col')));
  const primero = q('#infl-col input[data-id=ib]'); primero.checked = true; primero.dispatchEvent(new w.Event('change', { bubbles: true }));
  T('Manual: marcar un paciente actualiza el resumen sin repintar la lista', /1 paciente incluido/.test(txt('#infres-col')) && q('#infl-col input[data-id=ib]') === primero && primero.checked);
  set('input[data-inf=q][data-w=col]', 'ÁLVARO');
  T('Manual: la búsqueda no distingue mayúsculas ni tildes y solo repinta la lista (el campo conserva el texto)', qa('#infl-col input').length == 1 && q('input[data-inf=q][data-w=col]').value == 'ÁLVARO');
  clk('[data-a=infvis][data-v=1]');
  T('Manual: «Seleccionar visibles» añade solo los visibles y respeta lo ya marcado', J(ev('INF.col.manual').slice().sort()) == J(['ia', 'ib']));
  clk('[data-a=infvis][data-v=0]');
  T('Manual: «Quitar visibles» quita solo los visibles', J(ev('INF.col.manual')) == J(['ib']));
  set('input[data-inf=q][data-w=col]', 'zzzz');
  T('Manual: búsqueda sin resultados → mensaje', /Ningún paciente coincide/.test(txt('#infl-col')));
  set('input[data-inf=q][data-w=col]', '');
  clk('[data-a=infvis][data-v=1]');
  T('Manual: «Seleccionar visibles» con la búsqueda vacía marca a todos', ev('INF.col.manual').length == nTodos);
  T('Manual: no se ha creado ningún grupo permanente', S().groups.length == 4 && J(S().groups.map(g => g.id)) == J(['g1', 'gA', 'gB', 'gV']));
  T('el texto avisa de que no crea ningún grupo', /no crea ningún grupo/.test(txt('#app')));

  // actividad en pantalla
  clk('[data-a=infmodo][data-v=todos]');
  T('Actividad: «Todas» activa por defecto, un chip por actividad existente y «Sin actividad»', q('[data-a=infact][data-t=todas]').classList.contains('on') && qa('[data-a=infact][data-t=act]').length == 2 && !!q('[data-a=infact][data-t=sin]'));
  clk('[data-a=infact][data-k=baloncesto]');
  T('Actividad: elegir una desmarca «Todas» y filtra', !q('[data-a=infact][data-t=todas]').classList.contains('on') && /2 pacientes incluidos/.test(txt('#infres-col')));
  clk('[data-a=infact][data-k=futbol]');
  T('Actividad: varias a la vez', /4 pacientes incluidos/.test(txt('#infres-col')));
  clk('[data-a=infact][data-t=sin]');
  T('Actividad: «Sin actividad» se suma', new RegExp((4 + S().clients.filter(c => !c.sport || !String(c.sport).trim()).length) + ' pacientes incluidos').test(txt('#infres-col')));
  clk('[data-a=infact][data-t=todas]');
  T('Actividad: «Todas» limpia el filtro', new RegExp(nTodos + ' pacientes incluidos').test(txt('#infres-col')) && ev('INF.col.act.k.length') == 0 && ev('INF.col.act.sin') === false);
  ev('INF.col.grupos=[]'); clk('[data-a=infact][data-k=baloncesto]'); clk('[data-a=infmodo][data-v=grupos]'); clk('[data-a=infgrp][data-id=gA]');
  T('Actividad + grupos: A (Álvaro, Carla) filtrado por baloncesto → 1, y avisa de cuántos había antes', /1 paciente incluido/.test(txt('#infres-col')) && /2 antes del filtro/.test(txt('#infres-col')));
  clk('[data-a=infact][data-t=todas]'); clk('[data-a=infmodo][data-v=todos]');

  // periodo en pantalla
  T('Periodo: «Sin limitación temporal» marcado y sin campos de fecha', q('input[data-inf=persin][data-w=col]').checked && !q('input[data-inf=desde]'));
  const ps = q('input[data-inf=persin][data-w=col]'); ps.checked = false; ps.dispatchEvent(new w.Event('change', { bubbles: true }));
  T('Periodo: al desmarcar aparecen desde y hasta', !!q('input[data-inf=desde][data-w=col]') && !!q('input[data-inf=hasta][data-w=col]') && /Aún no has indicado fechas/.test(txt('#infav-col')));
  set('input[data-inf=desde][data-w=col]', '2026-05-01'); set('input[data-inf=hasta][data-w=col]', '2026-03-01');
  T('Periodo: rango incoherente → aviso en rojo, sin perder lo escrito', /posterior/.test(txt('#infav-col')) && !!q('#infav-col .mal') && q('input[data-inf=desde][data-w=col]').value == '2026-05-01');
  set('input[data-inf=hasta][data-w=col]', '2026-06-01');
  T('Periodo: rango correcto → sin aviso y resumen con las fechas', txt('#infav-col') == '' && /01\/05\/2026|1\/5\/2026|2026/.test(txt('#infres-col')));
  const ps2 = q('input[data-inf=persin][data-w=col]'); ps2.checked = true; ps2.dispatchEvent(new w.Event('change', { bubbles: true }));
  T('Periodo: volver a «sin limitación» oculta los campos', !q('input[data-inf=desde]') && /Sin limitación temporal/.test(txt('#infres-col')));

  // agrupación en pantalla
  T('Agrupar: cuatro opciones, «Sin agrupar» por defecto', qa('[data-a=infagr]').length == 4 && q('[data-a=infagr][data-v=ninguna]').getAttribute('aria-checked') == 'true');
  clk('[data-a=infagr][data-v=grupo]');
  T('Agrupar por grupo: el resumen enseña los bloques y avisa de pacientes compartidos', /Se agrupará así/.test(txt('#infres-col')) && /Grupo A/.test(txt('#infres-col')) && /pacientes compartidos/.test(txt('#infres-col')));
  clk('[data-a=infagr][data-v=deporte]');
  T('Agrupar por deporte: bloques por actividad y «Sin actividad registrada»', /Baloncesto/.test(txt('#infres-col')) && /Sin actividad registrada/.test(txt('#infres-col')) && !/compartidos/.test(txt('#infres-col')));
  clk('[data-a=infagr][data-v=paciente]'); clk('[data-a=infagr][data-v=ninguna]');
  T('Agrupar: se puede volver a «Sin agrupar»', q('[data-a=infagr][data-v=ninguna]').getAttribute('aria-checked') == 'true' && !/Se agrupará así/.test(txt('#infres-col')));
  clk('[data-a=infagr][data-v=raro]');
  T('Agrupar: un valor desconocido se ignora', ev('INF.col.agr') == 'ninguna');

  // Comparativas e Individuales
  clk('[data-a=infvol]'); clk('[data-a=infgo][data-v=cmp]');
  T('Comparativas: usa el mismo selector, pero su estado es independiente del de Colectivos', !q('[data-a=infagr]') && q('[data-a=infmodo][data-v=todos]').classList.contains('on') && ev('INF.cmp.manual.length') == 0 && ev('INF.col.manual.length') == nTodos);
  clk('[data-a=infmodo][data-v=grupos]'); clk('[data-a=infgrp][data-id=gB]');
  T('Comparativas: su selección no afecta a Colectivos', /2 pacientes incluidos/.test(txt('#infres-cmp')) && ev('INF.col.modo') == 'todos' && J(ev('INF.col.grupos')) == J(['gA']));
  clk('[data-a=infvol]'); clk('[data-a=infgo][data-v=ind]');
  T('Individuales: selector de un paciente con todos los pacientes y aviso de pendiente', qa('select[data-inf=ind] option').length == nTodos + 1 && /En desarrollo/.test(txt('#app')));
  set('select[data-inf=ind]', 'ia');
  T('Individuales: elegir paciente se recuerda (solo en pantalla)', ev('INF.ind.id') == 'ia' && q('select[data-inf=ind]').value == 'ia');
  ev(`(()=>{st.clients=st.clients.filter(c=>c.id!='ia')})()`); ev('render()');
  T('Individuales: si el paciente elegido desaparece, vuelve a «Elige un paciente» sin error', q('select[data-inf=ind]').value == '' && !errs.length);
  ev(`(()=>{st.clients.unshift(${J(mk('ia', 'Álvaro Basket', 'Baloncesto'))})})()`); ev('render()');
  clk('[data-a=infvol]');

  // ============ 9. Textos peligrosos, vacíos y datos intactos ============
  ev(`(()=>{st.clients.push(${J(mk('ix', '<img src=x onerror=window.__x=1>', '<b>Pádel</b>'))});st.groups.push({id:'gX',name:'<script>window.__x=1</script>',members:['ix']})})()`);
  clk('[data-a=infgo][data-v=col]'); clk('[data-a=infmodo][data-v=manual]'); clk('[data-a=infmodo][data-v=grupos]'); clk('[data-a=infagr][data-v=deporte]'); clk('[data-a=infmodo][data-v=manual]');
  T('HTML en nombres, deportes y grupos se muestra como texto, no se ejecuta', !q('#app img') && !q('#app script') && ev('window.__x') === undefined && /<img/.test(txt('#app')));
  ev(`(()=>{st.clients=st.clients.filter(c=>c.id!='ix');st.groups=st.groups.filter(g=>g.id!='gX')})()`);
  clk('[data-a=infvol]');
  ev(`(()=>{const a=st.clients,b=st.groups;st.clients=[];st.groups=[]; INF.col.modo='todos';INF.cmp.modo='grupos';INF.v='col';render();window.__v=document.querySelector('#app').textContent;INF.v='cmp';render();window.__v2=document.querySelector('#app').textContent;INF.v='ind';render();window.__v3=document.querySelector('#app').textContent;INF.v='';st.clients=a;st.groups=b;render()})()`);
  T('sin pacientes ni grupos: todas las pantallas se pintan con un mensaje claro', /Aún no hay pacientes/.test(ev('window.__v')) && /Aún no hay grupos/.test(ev('window.__v2')) && /Aún no hay pacientes/.test(ev('window.__v3')));
  ev("INF.col=Object.assign(infCfg(),{agr:'ninguna'});INF.cmp=infCfg();INF.ind.id='';INF.v='';render()");

  // nada se ha guardado: ni datos, ni claves de almacenamiento nuevas
  await flush();
  ev(`(()=>{st.clients=st.clients.filter(c=>!['ia','ib','ic','id','ie','if'].includes(c.id));st.groups=st.groups.filter(g=>g.id=='g1');save()})()`); await flush();
  const claves = ev('Object.keys(localStorage)').filter(k => /inf/i.test(k));
  T('Informes no guarda nada propio: ni localStorage ni registros nuevos', claves.length == 0 && !J(S()).includes('infg') && !Object.keys(S()).some(k => /^inf/i.test(k)));
  T('sin errores de JavaScript en toda la prueba', errs.length == 0);
});
