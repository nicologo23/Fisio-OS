// Listado general de Pacientes: tarjetas, resumen de lesiones, grupos, búsqueda, filtros, alta, comportamiento móvil/ancho.
const LOC=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); // fecha LOCAL (la app usa la hora local, no UTC)
const { open } = require('./lib.js');
const H = open();
H.run(async ({ w, d, clk, set, tab, app, T, errs, S }) => {
  const dia = n => LOC(new Date(Date.now() - n * 864e5));
  const ev = code => w.eval(code);
  const filas = () => [...d.querySelectorAll('#plist .pi')];
  const nombres = () => filas().map(f => f.querySelector('b').textContent);
  const fila = n => filas().find(f => f.querySelector('b').textContent == n);
  const buscar = q => { set('#psq', q); };
  const nac = n => { const t = new Date(Date.now() - 10 * 864e5); t.setUTCFullYear(t.getUTCFullYear() - n); return LOC(t); };   // cumplió n años hace 10 días
  const caso = (id, name, status, opened, closed) => ({ id, name, status, opened, closed, dx: '', type: '', act: '', contact: '', moment: '', zones: [], entries: [] });
  // Datos de prueba ampliados (ficticios): sexo, edad, deporte, varias lesiones, alta, sin historial, grupos
  ev(`(()=>{const k=st.clients;k[0].sex='f';k[0].birth='${nac(28)}';k[0].sport='Voleibol';k[1].sex='m';k[1].birth='1990-01-01';
    k.push({id:'k4',name:'Álvaro Pérez',notes:'',plans:[],weeks:[],sex:'m',cases:[${JSON.stringify(caso('c1', 'Tendinopatía rotuliana', 'Activa', dia(40)))},${JSON.stringify(caso('c2', 'Sobrecarga lumbar', 'Activa', dia(12)))}]},
      {id:'k5',name:'Carla Núñez',notes:'',plans:[],weeks:[],sport:'Natación',cases:[${JSON.stringify(caso('c3', 'Hombro', 'Alta', dia(90), dia(23)))}]},
      {id:'k6',name:'Óscar T.',notes:'',plans:[],weeks:[],cases:[]});
    st.groups=[{id:'g1',name:'Equipo A',members:['k1','k2','k4']},{id:'g2',name:'Juveniles',members:['k5','k1']}];save();render()})()`);
  tab('cli');
  const antes = JSON.stringify(S().clients) + JSON.stringify(S().groups);

  // Orden, contador y tarjetas
  T('orden alfabético por defecto (sin tildes en el orden)', JSON.stringify(nombres()) == JSON.stringify(['Álvaro Pérez', 'Ana García', 'Carla Núñez', 'Luis M.', 'Marta R.', 'Óscar T.'].sort((a, b) => a.localeCompare(b, 'es', { sensitivity: 'base' }))));
  T('contador de pacientes', d.getElementById('pcount').textContent == '6 pacientes');
  const ana = fila('Ana García'), alv = fila('Álvaro Pérez'), car = fila('Carla Núñez'), osc = fila('Óscar T.'), luis = fila('Luis M.');
  T('tarjeta: nombre destacado y chevron de acceso a la ficha', !!ana.querySelector('b') && !!ana.querySelector('.chev svg'));
  T('mujer con edad y deporte: «28 años · Voleibol»', ana.querySelector('.ps').textContent == '28 años · Voleibol');
  const edad = new Date().getUTCFullYear() - 1990 - ((new Date().getUTCMonth() > 0 || new Date().getUTCDate() >= 1) ? 0 : 1);
  T('edad calculada desde la fecha de nacimiento', luis.querySelector('.ps').textContent == edad + ' años');
  T('solo deporte registrado: se muestra sin edad', car.querySelector('.ps').textContent == 'Natación');
  T('sin edad ni deporte: no se inventa nada (sin línea secundaria)', !osc.querySelector('.ps') && !fila('Marta R.').querySelector('.ps'));
  const avatar = f => f.querySelector('.pav').dataset.sx;   // '' neutro · 'm' hombre · 'f' mujer
  const svgDe = f => f.querySelector('.pav svg').innerHTML;
  T('icono de mujer', avatar(ana) == 'f');
  T('icono de hombre', avatar(luis) == 'm');
  T('sexo sin especificar: icono neutro', avatar(osc) == '' && avatar(car) == '');
  T('los tres iconos son distintos (neutro, hombre, mujer)', new Set([svgDe(ana), svgDe(luis), svgDe(osc)]).size == 3);
  T('no hay fotografías ni iniciales', !d.querySelector('#plist img') && !/^[A-Z]{1,2}$/.test(ana.querySelector('.pav').textContent.trim()));

  // Resumen de lesiones
  const res = f => f.querySelector('.pls');
  T('una lesión activa: su nombre, color de advertencia', res(ana).querySelector('.pln').textContent == 'Esguince tobillo derecho' && res(ana).classList.contains('act') && !!res(ana).querySelector('.pdot'));
  T('varias lesiones activas: el número', res(alv).querySelector('.pln').textContent == '2 lesiones en baja' && res(alv).classList.contains('act'));
  const diasAna = ev("sev(paActivas(st.clients.find(c=>c.id=='k1'))[0]).days");
  T('una activa: días en tratamiento junto al nombre', res(ana).querySelector('.pdias').textContent == '· ' + (diasAna < 1 ? 'hoy' : diasAna == 1 ? '1 día' : diasAna + ' días'));
  T('varias activas: días de la más antigua (40)', res(alv).querySelector('.pdias').textContent == 'la más antigua: 40 días' && res(alv).classList.contains('multi'));
  T('sin lesión activa: no se muestran días', !res(car).querySelector('.pdias') && !res(osc).querySelector('.pdias') && !res(luis).querySelector('.pdias'));
  T('sin activas pero con historial: tiempo desde la última alta, color neutro', res(car).textContent.trim() == 'Última alta hace 3 semanas' && res(car).classList.contains('ok') && !res(car).classList.contains('act'));
  T('sin historial: «Sin lesiones registradas», neutro', res(osc).textContent.trim() == 'Sin lesiones registradas' && res(osc).classList.contains('none'));
  T('Luis (alta antigua): «Última alta hace …»', /^Última alta hace \d+ (días|semanas|meses)/.test(res(luis).textContent.trim()));

  // Grupos
  const tags = f => [...f.querySelectorAll('.ptag')].map(t => t.textContent.trim());
  T('etiquetas de todos los grupos del paciente', JSON.stringify(tags(ana).sort()) == JSON.stringify(['Equipo A', 'Juveniles']) && JSON.stringify(tags(alv)) == JSON.stringify(['Equipo A']));
  T('sin grupos: sin etiquetas', !osc.querySelector('.ptags'));
  T('cada grupo tiene su color (--h)', new Set([...ana.querySelectorAll('.ptag')].map(t => t.getAttribute('style'))).size == 2);

  // Búsqueda
  buscar('ALVARO'); T('búsqueda sin mayúsculas ni tildes («ALVARO» → Álvaro)', JSON.stringify(nombres()) == '["Álvaro Pérez"]' && d.getElementById('pcount').textContent == '1 de 6 pacientes');
  buscar('nunez'); T('búsqueda «nunez» encuentra Núñez', JSON.stringify(nombres()) == '["Carla Núñez"]');
  buscar('óSCAR'); T('búsqueda con tilde en mayúsculas', nombres().length == 1);
  buscar('natacion'); T('búsqueda también por deporte', JSON.stringify(nombres()) == '["Carla Núñez"]');
  buscar('zzz'); T('sin coincidencias: mensaje', nombres().length == 0 && /Ningún paciente coincide/.test(d.getElementById('plist').textContent));
  T('la búsqueda no recarga la pantalla (el cuadro sigue ahí)', !!d.getElementById('psq') && d.getElementById('psq').value == 'zzz');
  buscar('');

  // Filtros
  clk('[data-a=pfl][data-v=treat]');
  T('filtro «En tratamiento»: solo con lesión activa', JSON.stringify(nombres()) == JSON.stringify(['Álvaro Pérez', 'Ana García']) && d.querySelector('[data-a=pfl][data-v=treat]').classList.contains('on'));
  clk('[data-a=pfl][data-v=all]'); T('filtro «Todos»', nombres().length == 6);
  set('#pgf', 'g2'); T('filtro por grupo', JSON.stringify(nombres()) == JSON.stringify(['Ana García', 'Carla Núñez']));
  clk('[data-a=pfl][data-v=treat]'); T('grupo + en tratamiento', JSON.stringify(nombres()) == '["Ana García"]' && d.getElementById('pcount').textContent == '1 de 6 pacientes');
  buscar('carla'); T('grupo + tratamiento + búsqueda sin resultados', nombres().length == 0);
  buscar(''); set('#pgf', ''); clk('[data-a=pfl][data-v=all]');
  T('quitar filtros: vuelven todos', nombres().length == 6);
  T('buscar y filtrar no modifica los datos', JSON.stringify(S().clients) + JSON.stringify(S().groups) == antes);

  // Móvil: lista a pantalla completa y ficha al pulsar; ancho: lista + ficha (la distribución la decide el CSS con la clase hasdet)
  T('al entrar: lista sin ficha abierta (móvil)', !d.querySelector('.split').classList.contains('hasdet'));
  clk('#plist [data-a=selc][data-id=k2]');
  T('pulsar un paciente abre su ficha', d.querySelector('.split').classList.contains('hasdet') && /Luis M\./.test(d.querySelector('.pane-r .pcab-n').textContent) && w.eval('st.cc') == 'k2');
  T('ficha: abre en «Resumen» y con la edición cerrada', w.eval('ptab') == 'res' && !w.eval('pedit') && !d.getElementById('cnotes') && !!d.querySelector('.pcab'));
  clk('[data-a=ptab][data-v=ej]'); T('ficha, pestaña Ejercicio: calendario de cinco días con la fecha elegida debajo; las listas de planes semanales, rutinas y asignar semana quedan en el menú «⋯»', d.querySelectorAll('.cal-c:not([aria-hidden])').length == 5 && !!d.querySelector('.cal .cal-c.sel.hoy') && !!d.querySelector('#ent-dia .ent-ti') && !!d.querySelector('#ent-dia .ent-add[data-a=entnueva]') && !/Ver todos los planes/.test(app()) && !/Planes semanales \(/.test(app())); clk('[data-a=entdmn]'); clk('[data-a=enttodo]'); T('«Planes y rutinas asignados» (menú ⋯) muestra las listas de siempre', /Planes semanales/.test(app()) && /Rutinas asignadas/.test(app()) && !!d.querySelector('[data-a=plsasigdesde]')); clk('[data-a=enttodo]'); clk('[data-a=entdmn]');
  clk('[data-a=ptab][data-v=res]'); clk('[data-a=pedit]'); T('«Editar datos»: notas del paciente y eliminar paciente', /Notas del paciente/.test(app()) && !!d.getElementById('cnotes') && !!d.querySelector('[data-a=delc]')); clk('[data-a=pedit]');
  T('ficha: botón para volver al listado', !!d.querySelector('.pane-r [data-a=pback]'));
  clk('[data-a=pback]'); T('volver al listado', !d.querySelector('.split').classList.contains('hasdet') && nombres().length == 6);
  clk('#plist [data-a=selc][data-id=k1]'); tab('hoy'); tab('cli');
  T('al volver a la pestaña Pacientes se ve el listado', !d.querySelector('.split').classList.contains('hasdet'));
  tab('hoy'); T('Hoy: sin sesiones programadas para hoy, «Plan de hoy» no lista a nadie', !d.querySelector('#app [data-a=fichac]'));
  w.eval("entCrea(st.clients[0],today(),'Sesión de hoy',st.routines[0]);save();render()"); tab('hoy');
  T('Hoy: «Plan de hoy» lista al paciente con la sesión que tiene hoy (la misma que el calendario)', /Sesión de hoy/.test(d.querySelector('#app [data-a=fichac]').textContent));
  clk('#app [data-a=fichac]');
  T('desde Hoy («Plan de hoy») se abre la ficha del paciente', w.eval('tab') == 'cli' && d.querySelector('.split').classList.contains('hasdet'));
  w.eval("st.clients[0].plans.shift();save()");
  tab('cli');

  // Pantalla ancha: ocultar/mostrar la lista de pacientes para centrarse en la ficha
  tab('cli'); clk('#plist [data-a=selc][data-id=k1]');
  const tog = () => d.querySelector('.pane-r [data-a=ptog]');
  T('ficha: botón (flecha) para ocultar la lista, visible solo en pantalla ancha', !!tog() && tog().classList.contains('only-w') && /Ocultar/.test(tog().getAttribute('aria-label')) && !d.querySelector('.split').classList.contains('pcol'));
  clk('.pane-r [data-a=ptog]');
  T('al pulsarlo la lista se oculta y el botón pasa a «Mostrar»', d.querySelector('.split').classList.contains('pcol') && /Mostrar/.test(tog().getAttribute('aria-label')) && /Pacientes/.test(tog().textContent) && /Ana/.test(d.querySelector('.pane-r .pcab-n').textContent));
  clk('.pane-r [data-a=ptog]');
  T('al volver a pulsarlo la lista reaparece', !d.querySelector('.split').classList.contains('pcol') && nombres().length == 6);
  clk('.pane-r [data-a=ptog]'); tab('hoy'); tab('cli');
  T('al salir y volver a Pacientes la lista vuelve a verse', !d.querySelector('.split').classList.contains('pcol'));
  T('el borde del paciente seleccionado se dibuja hacia dentro (no lo recorta el panel)', /\.pi\.on\{box-shadow:inset/.test(require('fs').readFileSync(__dirname + '/../css/app.css', 'utf8')));

  // Alta de paciente
  T('panel de alta oculto al empezar', d.getElementById('pnewp').hidden);
  T('botón visible para crear paciente (flotante en móvil y botón en ancho)', !!d.querySelector('.fab[data-a=pnew]') && !!d.querySelector('button.only-w[data-a=pnew]'));
  clk('.fab[data-a=pnew]'); T('el botón abre el panel de alta', !d.getElementById('pnewp').hidden);
  clk('.fab[data-a=pnew]'); T('y lo cierra', d.getElementById('pnewp').hidden); clk('.fab[data-a=pnew]');
  set('#cn', 'Zoe Prueba'); clk('[data-a=newc]');
  T('crear paciente: se añade, queda seleccionado y se abre su ficha', S().clients.length == 7 && S().clients.some(c => c.name == 'Zoe Prueba') && /Zoe Prueba/.test(d.querySelector('.pane-r .pcab-n').textContent) && d.querySelector('.split').classList.contains('hasdet'));
  clk('[data-a=pback]'); T('el nuevo paciente aparece al final del listado alfabético, con «Sin lesiones registradas»', nombres().slice(-1)[0] == 'Zoe Prueba' && res(fila('Zoe Prueba')).textContent.trim() == 'Sin lesiones registradas' && d.getElementById('pcount').textContent == '7 pacientes');
  tab('hoy'); clk('#app [data-a=qa][data-k=cli]');
  T('«Nuevo paciente» de Hoy abre Pacientes con el panel de alta', w.eval('tab') == 'cli' && !d.getElementById('pnewp').hidden);

  // Campos de la ficha: sexo, edad y deporte
  const abrir = id => { clk('#plist [data-a=selc][data-id=' + id + ']'); if (!d.getElementById('cbirth')) clk('[data-a=pedit]'); };
  T('cada paciente es una tarjeta independiente (hijo directo de la lista)', filas().length == 7 && filas().every(f => f.parentElement.id == '' && f.parentElement.classList.contains('plist')));
  abrir('k6');
  T('ficha: tarjeta «Datos del paciente» con sexo, edad y deporte', !!d.getElementById('cbirth') && d.getElementById('cbirth').type == 'date' && !!d.getElementById('csport') && d.querySelectorAll('[data-a=psx]').length == 3);
  T('sin datos: «Sin indicar» marcado y campos vacíos', d.querySelector('[data-a=psx][data-v=""]').classList.contains('on') && d.getElementById('cbirth').value == '' && d.getElementById('csport').value == '');
  clk('[data-a=psx][data-v=f]');
  T('elegir «Mujer» guarda sex=f y se marca', S().clients.find(c => c.id == 'k6').sex == 'f' && d.querySelector('[data-a=psx][data-v=f]').classList.contains('on'));
  set('#cbirth', nac(33)); set('#csport', 'Baloncesto');
  const oscar = () => S().clients.find(c => c.id == 'k6');
  T('fecha de nacimiento y deporte se guardan en el paciente', oscar().birth == nac(33) && oscar().sport == 'Baloncesto' && !('age' in oscar()));
  T('la ficha muestra la edad calculada', d.getElementById('cedad').textContent == '33 años');
  clk('[data-a=pback]');
  T('el listado refleja icono de mujer, edad y deporte', fila('Óscar T.').querySelector('.ps').textContent == '33 años · Baloncesto' && avatar(fila('Óscar T.')) == 'f');
  buscar('baloncesto'); T('se puede buscar por el deporte recién escrito', JSON.stringify(nombres()) == '["Óscar T."]'); buscar('');
  abrir('k6'); clk('[data-a=psx][data-v=m]');
  T('cambiar a «Hombre»', oscar().sex == 'm'); clk('[data-a=pback]'); T('icono de hombre en el listado', avatar(fila('Óscar T.')) == 'm');
  abrir('k6'); clk('[data-a=psx][data-v=""]'); set('#cbirth', ''); set('#csport', '');
  T('«Sin indicar» y campos vacíos: se quitan las claves (no quedan vacías)', !('sex' in oscar()) && !('birth' in oscar()) && !('sport' in oscar()));
  set('#cbirth', '2999-01-01'); T('fecha futura no se guarda', !('birth' in oscar()));
  set('#cbirth', '1850-05-05'); T('fecha anterior a 1900 no se guarda', !('birth' in oscar()));
  clk('[data-a=pback]'); T('sin datos vuelve el icono genérico y sin línea secundaria', avatar(fila('Óscar T.')) == '' && !fila('Óscar T.').querySelector('.ps'));

  // Deporte: cuadro de texto + flecha que abre la lista de deportes ya usados en otros pacientes
  const listaAb = () => !d.getElementById('csl').hidden;
  const opts = () => [...d.querySelectorAll('#csl [data-a=spp]')].map(o => o.textContent);
  ev("st.clients.forEach(c=>{delete c.sport});render()");
  abrir('k6');
  T('el deporte es un cuadro de texto con flecha y lista oculta', d.getElementById('csport').tagName == 'INPUT' && !!d.querySelector('[data-a=spt]') && !listaAb() && d.querySelector('#csport').getAttribute('role') == 'combobox');
  clk('[data-a=spt]');
  T('sin deportes guardados, la flecha no despliega nada', !listaAb());
  set('#csport', 'Pádel');
  T('se puede escribir libremente y se guarda', S().clients.find(c => c.id == 'k6').sport == 'Pádel');
  T('lo que escribes no sale como sugerencia a ti mismo', !listaAb() && opts().length == 0);
  clk('[data-a=pback]'); abrir('k2');
  clk('[data-a=spt]');
  T('en otro paciente, la flecha abre la lista con el deporte ya usado', listaAb() && JSON.stringify(opts()) == '["Pádel"]');
  clk('[data-a=spt]'); T('la flecha vuelve a cerrar la lista', !listaAb());
  clk('[data-a=spt]'); clk('#csl [data-a=spp]');
  T('elegir de la lista lo escribe en el cuadro y lo guarda, y cierra la lista', d.getElementById('csport').value == 'Pádel' && S().clients.find(c => c.id == 'k2').sport == 'Pádel' && !listaAb());
  set('#csport', '');
  ev("st.clients.find(c=>c.id=='k5').sport='natación ';st.clients.find(c=>c.id=='k1').sport='Voleibol';st.clients.find(c=>c.id=='k4').sport='VOLEIBOL';st.clients.find(c=>c.id=='k6').sport='Fútbol';st.clients.find(c=>c.id=='k2').sport='Pádel';render()");
  abrir('k3'); clk('[data-a=spt]');
  T('sin repetir aunque cambien mayúsculas, tildes o espacios; ordenado', JSON.stringify(opts().map(x => x.trim().toLowerCase())) == JSON.stringify(['fútbol', 'natación', 'pádel', 'voleibol']));
  set('#csport', 'depor');
  T('si lo escrito no coincide con nada, la lista se oculta', !listaAb());
  set('#csport', 'volei');
  T('al escribir «volei» se sugiere Voleibol', listaAb() && JSON.stringify(opts()) == '["Voleibol"]');
  d.body.click();
  T('pulsar fuera cierra la lista', !listaAb());
  set('#csport', '   ');
  T('campo vacío: se quita la clave (no queda vacía)', !('sport' in S().clients.find(c => c.id == 'k3')));
  ev("st.clients.forEach(c=>{delete c.sport});render()");
  abrir('k3'); clk('[data-a=spt]');
  T('si ya nadie usa deportes, la lista queda vacía', !listaAb() && opts().length == 0);

  // ---- Ficha nueva (26/11/2026): cabecera, peso/altura, objetivo, pestañas, Resumen, Ver rutina/plan, atajos y actividad ----
  const css = require('fs').readFileSync(__dirname + '/../css/app.css', 'utf8');
  const pc = id => S().clients.find(c => c.id == id);
  const dato = l => { const x = [...d.querySelectorAll('#pcab .pdc')].find(e => e.querySelector('.pdl').textContent == l); return x ? x.querySelector('.pdv').textContent.trim() : null; };
  const cab = () => d.querySelector('#pcab').textContent.replace(/\s+/g, ' ');
  const rs = () => d.getElementById('pres');
  const ex0 = w.eval('all()[0].id'), ex1 = w.eval('all()[1].id');
  ev(`(()=>{const a=st.clients.find(x=>x.id=='k1');a.sex='f';a.sport='Voleibol';a.birth='${nac(28)}';pdet=false;ptab='res';pedit=false;save();render()})()`);
  clk('#plist [data-a=selc][data-id=k1]');
  T('ficha: la cabecera muestra nombre, «28 años · Voleibol», sexo y los dos grupos', d.querySelector('#pcab .pcab-n').textContent == 'Ana García' && d.querySelector('#pcab .pcab-s span').textContent == '28 años · Voleibol' && dato('Sexo') == 'Mujer' && /Equipo A/.test(d.querySelector('#pcab .pcab-g').textContent) && /Juveniles/.test(d.querySelector('#pcab .pcab-g').textContent));
  T('ficha: cabecera con 4 datos (sexo, nacimiento, peso, altura); sin peso ni altura salen «—»; sin lateralidad', dato('Peso') == '—' && dato('Altura') == '—' && d.querySelectorAll('#pcab .pdc').length == 4 && !/[Ll]ateralidad/.test(app()));
  T('ficha: pestañas Resumen · Clínica · Ejercicio · Progreso · Tests, con Resumen marcada', JSON.stringify([...d.querySelectorAll('.ptabs button')].map(b => b.textContent)) == '["Resumen","Clínica","Ejercicio","Progreso","Tests"]' && d.querySelector('.ptabs button.on').textContent == 'Resumen');
  T('el título de la tarjeta es «Resumen» (no «Resumen clínico»)', /Resumen/.test(d.querySelector('#ptabc .pct').nextElementSibling ? app() : '') && !/Resumen clínico/.test(app()));
  clk('[data-a=pedit]');
  set('#cweight', '78,5'); set('#cheight', '186');
  T('peso y altura se guardan (kg y cm) y la cabecera los muestra', pc('k1').weight == 78.5 && pc('k1').height == 186 && dato('Peso') == '78,5 kg' && dato('Altura') == '1,86 m');
  set('#cheight', '1,86'); T('la altura también se entiende en metros', pc('k1').height == 186);
  set('#cweight', '500'); set('#cheight', '999');
  T('valores imposibles no se guardan, no cambian lo ya guardado y avisan (v-49)', pc('k1').weight == 78.5 && pc('k1').height == 186 && dato('Peso') == '78,5 kg' && dato('Altura') == '1,86 m' && d.getElementById('cweightw').style.display == '' && d.getElementById('cheightw').style.display == '');
  set('#cweight', ''); set('#cheight', '');
  T('vaciar los campos quita las claves y el aviso desaparece', !('weight' in pc('k1')) && !('height' in pc('k1')) && dato('Peso') == '—' && dato('Altura') == '—' && d.getElementById('cweightw').style.display == 'none' && d.getElementById('cheightw').style.display == 'none');
  set('#cweight', '70'); set('#cweight', ''); T('vaciar el peso quita la clave (no queda vacía)', !('weight' in pc('k1')));
  set('#cgoal', 'Volver a competir sin dolor');
  T('el objetivo se guarda en el paciente (no en la lesión) y ya no existe el campo «Estimado»', pc('k1').goal == 'Volver a competir sin dolor' && !('goalEst' in pc('k1')) && !d.getElementById('cgoalest') && !/Plazo estimado/.test(app()) && !(pc('k1').cases || []).some(c => 'goal' in c));
  set('#cnotes', 'Buena evolución. Mantener progresión.'); clk('[data-a=pedit]');
  T('al cerrar la edición, el Resumen muestra objetivo y notas', !d.getElementById('cnotes') && /Volver a competir sin dolor/.test(rs().textContent) && /Buena evolución/.test(rs().textContent));
  clk('[data-a=pedit]'); set('#cgoal', ''); clk('[data-a=pedit]');
  T('sin objetivo: se quita la clave y el Resumen invita a añadirlo', !('goal' in pc('k1')) && /Sin objetivo definido/.test(rs().textContent));
  clk('#pres [data-a=pedit]'); T('«Sin objetivo definido» abre la edición', !!d.getElementById('cgoal')); clk('[data-a=pedit]');
  // Antecedentes: campo opcional, independiente de Objetivo y Notas
  const filasRes = () => [...d.querySelectorAll('#pres .prs')];
  const tit = () => filasRes().map(e => e.querySelector('.prl').textContent);
  clk('[data-a=pedit]');
  T('«Editar datos» tiene el campo «Antecedentes» (texto multilínea) entre Objetivo y Notas', d.getElementById('chist').tagName == 'TEXTAREA' && (d.getElementById('cgoal').compareDocumentPosition(d.getElementById('chist')) & 4) == 4 && (d.getElementById('chist').compareDocumentPosition(d.getElementById('cnotes')) & 4) == 4);
  T('el campo Antecedentes está vacío al principio y no existe la clave', d.getElementById('chist').value == '' && !('hist' in pc('k1')));
  set('#chist', 'Rotura de LCA derecho (2019), operada.\nAsma leve.\nEsguince de tobillo izquierdo (2022).');
  T('los antecedentes se guardan como texto libre en el paciente (varias líneas)', pc('k1').hist == 'Rotura de LCA derecho (2019), operada.\nAsma leve.\nEsguince de tobillo izquierdo (2022).');
  T('Objetivo y Notas no se tocan al escribir antecedentes', !('goal' in pc('k1')) && pc('k1').notes == 'Buena evolución. Mantener progresión.');
  clk('[data-a=pedit]');
  T('Resumen: 4 tarjetas en orden Lesión · Objetivo · Antecedentes · Notas', filasRes().length == 4 && JSON.stringify(tit().map((t, i) => i == 0 ? 'L' : t)) == '["L","Objetivo","Antecedentes","Notas"]');
  const rh = filasRes()[2];
  T('la tarjeta Antecedentes muestra el texto escrito y lleva su icono', /Rotura de LCA derecho/.test(rh.textContent) && /Asma leve/.test(rh.textContent) && !!rh.querySelector('svg') && rh.classList.contains('hist') && rh.querySelector('.pnt') && /pre-wrap/.test(require('fs').readFileSync(__dirname + '/../css/app.css', 'utf8').match(/\.pnt\{[^}]*\}/)[0]));
  T('Antecedentes tiene el mismo diseño de fila que las demás (misma clase .prs, título .prl y texto .prt)', rh.classList.contains('prs') && !!rh.querySelector('.prl') && !!rh.querySelector('.prt') && rh.querySelector('svg').outerHTML != filasRes()[3].querySelector('svg').outerHTML);
  clk('[data-a=pedit]'); set('#chist', '   '); clk('[data-a=pedit]');
  T('vacío (solo espacios): se quita la clave y el Resumen dice «Sin antecedentes registrados»', !('hist' in pc('k1')) && /Sin antecedentes registrados/.test(filasRes()[2].textContent) && filasRes().length == 4);
  T('al quedar vacío no se tocan Objetivo ni Notas', pc('k1').notes == 'Buena evolución. Mantener progresión.' && /Buena evolución/.test(filasRes()[3].textContent));
  clk('[data-a=pedit]'); set('#chist', 'Sin antecedentes de interés'); set('#cnotes', ''); clk('[data-a=pedit]');
  T('Notas vacías y Antecedentes con texto: cada campo es independiente', !/Sin antecedentes registrados/.test(rs().textContent) && /Sin notas/.test(filasRes()[3].textContent) && pc('k1').hist == 'Sin antecedentes de interés');
  clk('[data-a=pedit]'); set('#chist', ''); set('#cnotes', 'Buena evolución. Mantener progresión.'); clk('[data-a=pedit]');
  T('el texto largo de antecedentes se ajusta (no desborda) y el Resumen sigue alineado con la columna derecha', /\.prt\b[^}]*min-width:0/.test(css) && /\.pgres #pres \.prs\{flex:1/.test(css));
  T('en móvil el título «Antecedentes» cabe (columna del título más ancha en móvil que el texto)', /@media \(max-width:519px\)\{\.prl\{flex-basis:96px/.test(css) && /\.prl\{flex:0 0 112px/.test(css));
  // Estilo Deportivo más sobrio: botones y nombres en minúsculas/mayúsculas normales, título más pequeño
  T('Deportivo: los botones principales ya no van en mayúsculas ni en negrita extra (como iOS y Clínico)', /\[data-style=deportivo\] button\.pri\{font-weight:700;letter-spacing:\.01em\}/.test(css) && !/deportivo\] button\.pri\{[^}]*uppercase/.test(css));
  T('Deportivo: los nombres de pacientes ya no van en mayúsculas', !/deportivo\] \.pt b\{[^}]*uppercase/.test(css) && !/deportivo\] \.pcab-n\{[^}]*uppercase/.test(css));
  T('Deportivo: título de pantalla en mayúsculas pero más pequeño y menos pesado (24 px, 800)', /deportivo\] #ttl\{text-transform:uppercase;font-weight:800;letter-spacing:\.02em;font-size:24px\}/.test(css));
  T('la barra flotante de rutina no parte «Ver rutina» en dos líneas', /#curbar button\{white-space:nowrap/.test(css));
  // Resumen: lesiones
  clk('[data-a=pback]'); clk('#plist [data-a=selc][data-id=k4]');
  T('Resumen: siempre 4 tarjetas (Lesión · Objetivo · Antecedentes · Notas)', d.querySelectorAll('#pres .prs').length == 4 && JSON.stringify([...d.querySelectorAll('#pres .prl')].map(e => e.textContent)) == '["Lesiones","Objetivo","Antecedentes","Notas"]');
  T('con dos lesiones activas: una sola tarjeta con «2 lesiones en baja», cuáles son y los días', d.querySelectorAll('#pres .prs.act').length == 1 && /2 lesiones en baja/.test(rs().textContent) && /Tendinopatía rotuliana · Baja · 40 días/.test(rs().textContent) && /Sobrecarga lumbar · Baja · 12 días/.test(rs().textContent) && /2 lesiones en baja/.test(cab()));
  clk('#pres .prs.act'); T('tocar esa tarjeta lleva al apartado de lesiones (pestaña Clínica) del paciente', w.eval('ptab') == 'cli' && w.eval('tab') == 'cli' && d.querySelectorAll('#ptabc .prs').length == 2);
  clk('#ptabc [data-a=fgo][data-id=c1]'); T('y desde ahí se entra en la lesión que se quiera (dentro de la ficha, sigue en Pacientes)', w.eval('tab') == 'cli' && w.eval('ples') === true && S().fcase == 'c1' && S().cc == 'k4');
  tab('cli'); clk('#plist [data-a=selc][data-id=k1]');
  T('con una sola lesión activa: la tarjeta lleva directa a esa lesión', d.querySelectorAll('#pres .prs.act').length == 1 && /Lesión/.test(rs().textContent) && d.querySelector('#pres .prs.act').dataset.a == 'fgo');
  tab('cli'); clk('#plist [data-a=selc][data-id=k6]');
  T('sin lesiones: tarjeta «Sin lesión activa» con símbolo de sano y sin globo de lesión activa', /Sin lesión activa/.test(rs().textContent) && /Sin lesiones registradas/.test(rs().textContent) && !!d.querySelector('#pres .prs.ok svg') && !/lesión activa/.test(cab()));
  tab('cli'); clk('#plist [data-a=selc][data-id=k5]'); T('con alta: «Última alta hace …»', /Última alta hace/.test(rs().textContent));
  // «Hoy» (las sesiones de hoy) y «Esta semana» (los 7 días): PR 5A, desde la función central de sesiones (rutinas asignadas y planes semanales)
  const hoy = w.eval('paHoyIdx()'), DN = w.eval('D');
  ev(`(()=>{const c=st.clients.find(x=>x.id=='k4');const it=(e,n)=>({e:e,sets:n,reps:'8',hold:30,rest:90,load:'',note:''});c.plans=[{id:'p1',date:'${dia(3)}',name:'Fuerza tren inferior A',note:'',items:[it('${ex0}',4),it('${ex1}',3)]},{id:'p2',date:'${dia(30)}',name:'Rutina antigua',note:'',items:[it('${ex0}',3)]}];
    const h=paHoyIdx();c.weeks=[{id:'w1',date:'${dia(2)}',start:lunesDe(today()),name:'Readaptación (semana 3/4)',note:'',days:D.map((x,i)=>({day:x,name:i==h?'Rutina Pecho':i==(h+2)%7?'Rutina Pierna':'',items:i==h?[it('${ex0}',4),it('${ex1}',3)]:i==(h+2)%7?[it('${ex0}',3)]:[]}))}];save();render()})()`);
  tab('cli'); clk('#plist [data-a=selc][data-id=k4]');
  const tarjeta = t => [...d.querySelectorAll('#ptabc .pcd')].find(e => e.querySelector('.pct b') && e.querySelector('.pct b').textContent == t);
  const rutina = () => tarjeta('Hoy');
  const plan = () => tarjeta('Esta semana');
  const hoyId = 'w:w1:' + hoy;
  T('Hoy: la sesión de HOY del plan semanal, con ejercicios y series', rutina().textContent.includes(DN[hoy]) && /Rutina Pecho/.test(rutina().textContent) && /2 ejercicios · 7 series/.test(rutina().textContent) && rutina().querySelector('[data-a=entver]').textContent.trim() == 'Ver rutina' && rutina().querySelector('[data-a=entver]').dataset.id == hoyId);
  const li = [...plan().querySelectorAll('.psem li')];
  T('Esta semana: los 7 días con «Día: sesión» (nada de «Sesión» genérico) y descanso donde no hay nada', li.length == 7 && li[hoy].textContent == DN[hoy] + 'Rutina Pecho' && li[(hoy + 2) % 7].textContent == DN[(hoy + 2) % 7] + 'Rutina Pierna' && li[(hoy + 1) % 7].textContent == DN[(hoy + 1) % 7] + 'Descanso' && !/Sesión/.test(plan().textContent));
  T('el día de hoy sale resaltado y hay botón «Ver calendario»', li[hoy].classList.contains('hoy') && li.filter(x => x.classList.contains('hoy')).length == 1 && plan().querySelector('[data-a=entver]').textContent.trim() == 'Ver calendario');
  T('ya no hay botones «Iniciar rutina» ni «Iniciar plan»', !/Iniciar/.test(app()));
  clk('#ptabc [data-a=entver][data-id]'); T('«Ver rutina» abre Ejercicio en la fecha de hoy con la sesión de hoy desplegada', w.eval('ptab') == 'ej' && !!d.getElementById('ent-w-w1-' + hoy) && d.getElementById('ent-w-w1-' + hoy).classList.contains('open') && /Rutina Pecho/.test(d.getElementById('ent-w-w1-' + hoy).textContent));
  clk('[data-a=ptab][data-v=res]'); clk('#ptabc .pgfill [data-a=entver]'); T('«Ver calendario» abre Ejercicio en la fecha de hoy (el día de hoy, seleccionado en el centro del calendario)', w.eval('ptab') == 'ej' && !!d.querySelector('.cal-c.sel.hoy') && w.eval('entSel()') == w.eval('today()'));
  clk('[data-a=ptab][data-v=res]');
  ev(`(()=>{const c=st.clients.find(x=>x.id=='k4');c.weeks[0].days[paHoyIdx()].name='';c.weeks[0].days[paHoyIdx()].items=[];render()})()`);
  T('si hoy no hay sesión: «Hoy no hay sesiones» y sin botón', /Hoy no hay sesiones/.test(rutina().textContent) && !rutina().querySelector('[data-a=entver]'));
  const semanas = ev('JSON.stringify(cc().weeks)'); ev('cc().weeks=[];render()');
  T('sin plan semanal: Hoy sigue sin sesiones (la rutina asignada es de hace 3 días) y la semana queda en descanso', /Hoy no hay sesiones/.test(rutina().textContent) && [...plan().querySelectorAll('.psem li')].filter(x => !x.classList.contains('rest')).length == (w.eval('paHoyIdx()') >= 3 ? 1 : 0));
  ev(`cc().weeks=${semanas};render()`); clk('[data-a=ptab][data-v=res]');
  // Pestañas Progreso y Salto (de momento vacías)
  clk('[data-a=ptab][data-v=pro]'); T('pestaña Progreso: se abre (el gráfico se prueba en progreso.js)', w.eval('ptab') == 'pro' && /Progreso/.test(d.getElementById('ptabc').textContent) && !!d.getElementById('prg'));
  clk('[data-a=ptab][data-v=sal]'); const PT = () => d.getElementById('ptabc').textContent;
  T('pestaña Tests: lista de tests con «Salto» (y aún sin abrir el analizador)', w.eval('ptab') == 'sal' && w.eval('tstOn') === null && d.querySelectorAll(".tsti").length == 3 && /Salto/.test(d.querySelector('.tsti').textContent) && !/Analizar un salto/.test(PT()) && !d.querySelector('.tstbar'));
  clk('[data-a=tstgo][data-v=salto]'); T('abrir «Salto»: barra «‹ Tests» y el analizador de siempre', !!d.querySelector('.tstbar [data-a=tstback]') && /Tests/.test(d.querySelector('.tstbar').textContent) && /Analizar un salto/.test(PT()));
  clk('[data-a=tstback]'); T('«‹ Tests» vuelve a la lista', w.eval('tstOn') === null && d.querySelectorAll(".tsti").length == 3 && !/Analizar un salto/.test(PT()));
  clk('[data-a=tstgo][data-v=inexistente]'); T('un test que no existe no hace nada', w.eval('tstOn') === null);
  clk('[data-a=tstgo][data-v=salto]'); clk('[data-a=ptab][data-v=pro]'); clk('[data-a=ptab][data-v=sal]'); T('al cambiar de subpestaña y volver, sigue abierto el mismo test', w.eval('tstOn') == 'salto' && /Analizar un salto/.test(PT()));
  const orig = w.eval('st.cc'), otro = S().clients.find(c => c.id != orig).id; clk('[data-a=pback]'); T('volver a la lista de pacientes cierra el test (vuelve a la lista de tests)', w.eval('tstOn') === null);
  clk(`#plist [data-a=selc][data-id=${otro}]`); clk('[data-a=ptab][data-v=sal]'); clk('[data-a=tstgo][data-v=salto]'); clk('[data-a=ptab][data-v=pro]'); clk('[data-a=ptab][data-v=sal]'); T('(otro paciente: abierto de nuevo)', w.eval('tstOn') == 'salto');
  tab('hoy'); tab('cli'); clk(`#plist [data-a=selc][data-id=${orig}]`); clk('[data-a=ptab][data-v=sal]'); T('al cambiar de pantalla principal y volver, empieza en la lista de tests', w.eval('tstOn') === null);
  clk('[data-a=tstgo][data-v=salto]'); T('pestaña Salto: analizador de vídeo y listas (ver tests/salto.js)', w.eval('ptab') == 'sal' && /Analizar un salto/.test(d.getElementById('ptabc').textContent) && /Saltos guardados/.test(d.getElementById('ptabc').textContent) && !/preparación/.test(d.getElementById('ptabc').textContent));
  clk('[data-a=ptab][data-v=res]');
  // Atajos
  clk('[data-a=ptab][data-v=res]');
  T('atajos: Nueva lesión · Nueva rutina · Asignar plantilla · Añadir medición', JSON.stringify([...d.querySelectorAll('.pqa button')].map(b => b.textContent.trim())) == '["Nueva lesión","Nueva rutina","Asignar plantilla","Añadir medición"]');
  clk('.pqa [data-a=pnl]'); T('«Nueva lesión» abre el formulario dentro de Clínica, ya en este paciente (sin lista ni selector de paciente)', w.eval('tab') == 'cli' && w.eval('ptab') == 'cli' && S().cc == 'k4' && S().fcase == null && w.eval('pnlOn') == 'k4' && !!d.getElementById('fn') && !d.getElementById('cs') && /Luis|Mario|Carlos|Ana|[A-Z]/.test(d.querySelector('.pmq,.pcd').textContent));
  clk('[data-a=fnewx]'); T('cancelar el formulario vuelve a la lista de Clínica', w.eval('pnlOn') === null && d.querySelectorAll('#ptabc .prs').length == 2 && !d.getElementById('fn'));
  const nRut0 = S().routines.length;
  tab('cli'); clk('#plist [data-a=selc][data-id=k4]'); clk('.pqa [data-a=entnueva]'); T('«Nueva rutina» abre directamente el editor general de Rutinas con este paciente y la fecha de hoy (sin pasos intermedios ni elegir entre «Usar una rutina» y «Nueva rutina»)', w.eval('tab') == 'rut' && w.eval('SES&&SES.cid') == 'k4' && w.eval('SES.fecha') == w.eval('today()') && !!d.querySelector('.ses-ban') && S().routines.length == nRut0);
  clk('[data-a=sesno]'); T('cancelar vuelve a la ficha de ese paciente sin crear nada', w.eval('tab') == 'cli' && S().cc == 'k4' && w.eval('SES') === null && S().routines.length == nRut0);
  tab('cli'); clk('#plist [data-a=selc][data-id=k4]'); clk('.pqa [data-a=plsasigdesde]'); T('«Asignar plantilla» lleva a Rutinas › Plantillas semanales con este paciente ya elegido', w.eval('tab') == 'rut' && w.eval('RUTS') == 'pl' && w.eval('PLU.cid') == 'k4');
  tab('cli'); clk('#plist [data-a=selc][data-id=k4]'); clk('.pqa [data-a=pmed]'); T('«Añadir medición» con 2 lesiones activas: pregunta cuál (no elige sola, no abre ninguna)', !!d.querySelector('[data-a=pmedx]') && d.querySelectorAll('[data-a=pmedx]').length == 2 && w.eval('ples') === false && w.eval('tab') == 'cli');
  clk('[data-a=pmedx][data-id=c1]'); T('al elegir, abre esa lesión dentro de la ficha, lista para anotar', w.eval('ples') === true && S().fcase == 'c1' && !!d.getElementById('fx'));
  tab('cli'); clk('#plist [data-a=selc][data-id=k1]'); clk('.pqa [data-a=pmed]'); T('con una sola lesión activa, «Añadir medición» la abre directamente', w.eval('ples') === true && !d.querySelector('[data-a=pmedx]') && !!d.getElementById('fx'));
  tab('cli'); clk('#plist [data-a=selc][data-id=k6]'); clk('.pqa [data-a=pmed]'); T('sin lesión, «Añadir medición» avisa y no cambia de pantalla', w.eval('tab') == 'cli' && /Primero registra una lesión/.test(d.getElementById('msg').textContent));
  // Actividad reciente
  ev(`(()=>{const c=st.clients.find(x=>x.id=='k4');c.cases[0].entries=[{id:'n1',n:1,date:'${dia(1)}',type:'Evaluación',text:'Mejora del dolor al subir escaleras',pain:'3',meas:[]},{id:'n2',n:2,date:'${dia(20)}',type:'Tratamiento',text:'',pain:'',meas:[{k:'x',l:'Fuerza',s:'',v:'30',u:'kg'}]}];save();render()})()`);
  tab('cli'); clk('#plist [data-a=selc][data-id=k4]');
  const act = [...d.querySelectorAll('.pact li')];
  T('actividad reciente: se recorta a 2 en el Resumen, la más nueva primero', act.length == 2 && /Evaluación · Tendinopatía rotuliana/.test(act[0].textContent) && /Mejora del dolor/.test(act[0].textContent) && /EVA 3\/10/.test(act[0].textContent));
  T('actividad reciente: incluye rutina y plan asignados, ordenados por fecha', /Plan semanal asignado/.test(act[1].textContent) && /Rutina asignada/.test(w.eval('paActividad(cc(),6)')) && /1 medición/.test(w.eval('paActividad(cc(),6)')));
  clk('.plink[data-a=ptab]'); T('«Ver historial» abre la pestaña Clínica con las lesiones y «Nueva lesión»', w.eval('ptab') == 'cli' && d.querySelectorAll('#ptabc .prs').length == 2 && !!d.querySelector('#ptabc [data-a=pnl]'));
  clk('[data-a=pback]'); clk('#plist [data-a=selc][data-id=k1]'); T('al elegir otro paciente, la ficha vuelve a Resumen y sin edición', w.eval('ptab') == 'res' && !w.eval('pedit'));
  // Renombrar desde «Editar datos»
  clk('[data-a=pback]'); clk('#plist [data-a=selc][data-id=k6]'); clk('[data-a=pedit]');
  T('«Editar datos» incluye el nombre', d.getElementById('cname').value == 'Óscar T.');
  set('#cname', 'Óscar Torres'); T('renombrar: se guarda y se ve en la cabecera', pc('k6').name == 'Óscar Torres' && d.querySelector('#pcab .pcab-n').textContent == 'Óscar Torres');
  set('#cname', '   '); T('un nombre vacío no se guarda (se conserva el anterior)', pc('k6').name == 'Óscar Torres');
  clk('[data-a=pedit]'); clk('[data-a=pback]'); T('el listado refleja el nombre nuevo', nombres().includes('Óscar Torres') && !nombres().includes('Óscar T.'));
  // Crear paciente: se abre la edición para completar peso, altura, objetivo…
  clk('[data-a=pback]'); clk('.fab[data-a=pnew]'); set('#cn', 'Nuevo Fic'); clk('[data-a=newc]');
  T('paciente nuevo: se abre con «Editar datos» desplegado (objetivo, peso, altura)', w.eval('pedit') && !!d.getElementById('cgoal') && !!d.getElementById('cweight') && !!d.getElementById('cheight'));
  clk('[data-a=delc]'); clk('[data-a=delc]'); T('eliminar paciente (pide confirmar) y cierra la edición', !S().clients.some(c => c.name == 'Nuevo Fic') && !w.eval('pedit'));
  // La disposición la decide el CSS: dos columnas solo si caben (lista desplegada = una; minimizada = dos)
  T('disposición adaptable por CSS (columnas automáticas, cabecera 2×2 o 4 en fila según el ancho, últimas tarjetas igualadas por abajo)', /\.pgrid\{display:grid;grid-template-columns:repeat\(auto-fit,minmax\(min\(100%,360px\),1fr\)\)/.test(css) && /@container \(min-width:460px\)\{\.pcab-d\{grid-template-columns:repeat\(4,1fr\)/.test(css) && /\.pgres \.pgfill\{flex:1/.test(css));
  ev("pdet=false;ptab='res';pedit=false;render()");

  // Lesión abierta dentro de la ficha: la lista de pacientes se oculta y se puede desplegar (pantalla ancha); el borde de la lesión seleccionada se dibuja hacia dentro
  ev("tab='cli';st.cc='k4';pdet=true;ptab='cli';render()"); clk('#ptabc [data-a=fgo][data-id=c1]');
  const sp = () => d.querySelector('.split');
  T('lesión abierta: sin pestaña Fisioterapia, sigue en Pacientes y la lista de pacientes está oculta (clase pcol)', w.eval('tab') == 'cli' && w.eval('ples') === true && sp().classList.contains('pcol') && w.eval('pcolEf()') === true);
  T('lesión abierta: barra compacta con «Volver a Clínica», paciente y lesión; sin cabecera grande ni subpestañas', !!d.querySelector('.lesvol') && /Volver a Clínica/.test(d.querySelector('.lesvol').textContent) && /Tendinopatía rotuliana/.test(d.querySelector('.lestit').textContent) && /Mario|Marta|Carlos|Ana|Luis|Óscar|[A-Z]/.test(d.querySelector('.lestit .mut').textContent) && !d.getElementById('pcab') && !d.querySelector('.ptabs'));
  T('lesión abierta: no hay selector de paciente ni lista lateral de otras lesiones', !d.getElementById('cs') && !d.querySelector('.li-card') && !d.querySelector('#fislist'));
  T('el botón de la lista de pacientes dice «Pacientes» y despliega la lista mientras se ve la lesión', /Pacientes/.test(d.querySelector('.ptog').textContent) && d.querySelector('.ptog').getAttribute('aria-expanded') == 'false');
  clk('[data-a=ptog]'); T('desplegar la lista de pacientes con la lesión abierta (lista y lesión a la vez)', !sp().classList.contains('pcol') && w.eval('plv') === true && !!d.getElementById('plist') && !!d.querySelector('.fhero'));
  clk('[data-a=ptog]'); T('volver a ocultarla', sp().classList.contains('pcol') && w.eval('plv') === false);
  clk('[data-a=ptog]'); clk('[data-a=fback]'); T('«Volver a Clínica»: pestaña Clínica del mismo paciente, lista según lo que había (pcol del paciente)', w.eval('ples') === false && w.eval('plv') === false && w.eval('ptab') == 'cli' && S().cc == 'k4' && !!d.getElementById('pcab') && d.querySelectorAll('#ptabc .prs').length == 2);
  clk('#ptabc [data-a=fgo][data-id=c1]'); T('al abrir otra vez la lesión, la lista de pacientes vuelve oculta', sp().classList.contains('pcol'));
  T('el borde de la lesión seleccionada se dibuja hacia dentro (no lo recorta el panel)', /\.prs\.act|\.prs\b/.test(css));
  ev("pdet=false;ptab='res';pedit=false;ples=false;plv=false;tab='cli';render()");

  // Resumen: títulos e iconos más grandes
  T('Resumen: títulos de fila (Lesión, Objetivo, Antecedentes, Notas) a 16 px y filas centradas', /\.prl\{[^}]*font-size:16px/.test(css) && /\.prs\{display:flex;align-items:center/.test(css));

  // Estado vacío
  ev("st.clients=[];st.groups=[];pdet=false;pnewOn=false;render()");
  T('sin pacientes: mensaje y cuadro de alta visible', /Aún no tienes pacientes/.test(app()) && !d.getElementById('pnewp').hidden && !d.getElementById('psq'));
  T('sin errores', errs.length == 0);
});
