// Calendario de la pestaña Ejercicio (js/04m-calendario.js: componente reutilizable) y anotaciones por fecha (js/04l-entrenamiento.js, js/04n-entrenamiento-ui.js, registro «notadia» en js/00-datos.js).
// Cubre: fecha elegida en el centro de cinco días consecutivos, flechas, pulsar un día, «Hoy», cambios de mes/año/bisiesto/horario de verano, vista mensual, puntos 0/1/2/3+, deslizar (sin tocar los gestos generales),
// movimiento (y «reducir movimiento»), calendario pegado arriba, y las anotaciones (crear, editar, borrar, independencia por fecha y paciente, texto seguro, persistencia, copia de seguridad y sincronización entre dispositivos). Datos FICTICIOS.
// Se prueba con jsdom (no hay diseño real ni dedos): el aspecto, el movimiento y los gestos en iPhone/iPad reales se comprueban a mano (docs/guia-pruebas-manuales.md).
process.env.TZ = 'Europe/Madrid';   // con horario de verano: las fechas del calendario deben seguir siendo consecutivas el día del cambio
const { open } = require('./lib.js');
const { IDBFactory } = require('fake-indexeddb');
const H0 = open({});
H0.run(async ({ w, d, clk, tab, T, errs, flush }) => {
  const ev = c => w.eval(c), J = JSON.stringify, cp = o => JSON.parse(JSON.stringify(o));
  const q = s => d.querySelector(s), qa = s => [...d.querySelectorAll(s)];
  const ids = ev('all().filter(e=>!isoOf(e)).slice(0,8).map(e=>e.id)'), HOY = ev('today()');
  const it = (e, o) => Object.assign({ e, sets: 3, reps: '10', hold: '', rest: '', load: '', note: '' }, o || {});
  const plan = (id, date, name, n) => ({ id, date, name, note: '', items: Array.from({ length: n || 1 }, (_, i) => it(ids[i % 8])) });
  const suma = (f, n) => new Date(Date.UTC(+f.slice(0, 4), +f.slice(5, 7) - 1, +f.slice(8)) + n * 864e5).toISOString().slice(0, 10);   // referencia independiente del código probado
  const NOM = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'], INI = 'LMXJVSD', MESN = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  const dow = f => (new Date(Date.UTC(+f.slice(0, 4), +f.slice(5, 7) - 1, +f.slice(8))).getUTCDay() + 6) % 7;
  const vis = () => qa('.cal-c:not([aria-hidden])').map(x => x.dataset.f), selF = () => q('.cal-c.sel').dataset.f;
  const sel = () => ev('entSel()'), label = () => q('.cal-mes span').textContent;
  const ir = f => { ev(`(()=>{const e=entEstado(cc());e.sel=${J(f)}==today()?'':${J(f)};e.mes=false;e.mv='';e.nota=null;e.mn='';e.arm=''})()`); ev('render()'); };
  const nav = n => clk(`[data-a=calnav][data-d="${n}"]`);
  const dots = f => { const c = q(`.cal-c[data-f="${f}"] .cal-d`); return c ? c.children.length : -1; };
  const dotsM = f => { const c = q(`.cal-m[data-f="${f}"] .cal-d`); return c ? c.children.length : -1; };
  const pac = id => ev(`st.clients.find(x=>x.id=='${id}')`);
  const inp = (sel_, v) => { const e = q(sel_); e.value = v; e.dispatchEvent(new w.Event('input', { bubbles: true })); };
  let reloj = 100000; w.Date.now = () => reloj;
  ev('CAL_T=0');   // sin movimiento: cada cambio es inmediato (el movimiento se prueba aparte)

  // Datos ficticios: fechas fijas de diciembre de 2026 con 1, 2, 3 y 5 sesiones, y otra con bloques
  const bloques = { id: 'bq1', date: '2026-12-19', name: 'Fuerza con bloques', note: '', items: [0, 1, 2, 3, 4, 5, 6].map(i => it(ids[i], { b: i < 3 ? 'k1' : i < 5 ? 'k2' : 'k3' })), blocks: [{ id: 'k1', name: 'Calentamiento', modo: 'sec', def: {} }, { id: 'k2', name: 'Fuerza', modo: 'sec', def: {} }, { id: 'k3', name: 'Final', modo: 'sec', def: {} }] };
  const P1 = [plan('s1', '2026-12-15', 'Una sola', 2), plan('s2a', '2026-12-16', 'Doble A'), plan('s2b', '2026-12-16', 'Doble B'), plan('s3a', '2026-12-17', 'Triple A'), plan('s3b', '2026-12-17', 'Triple B'), plan('s3c', '2026-12-17', 'Triple C'),
    ...['a', 'b', 'c', 'd', 'e'].map(x => plan('s5' + x, '2026-12-18', 'Cinco ' + x.toUpperCase())), bloques];
  ev(`(()=>{st.routines=[];st.clients=[{id:'ca',name:'Paciente Ficticio C',notes:'',cases:[],weeks:[],plans:${J(P1)}},{id:'cb',name:'Paciente Ficticio D',notes:'',cases:[],weeks:[],plans:[${J(plan('b1', '2026-12-16', 'De D'))}]}];st.cc='ca';save();render()})()`);
  tab('cli'); clk('#plist [data-a=selc][data-id=ca]'); clk('[data-a=ptab][data-v=ej]');
  T('0 · la pestaña Ejercicio tiene calendario y está replegado por defecto (vista mensual cerrada)', !!q('.cal[data-cal=ent]') && !q('.cal-mp') && q('.cal-mes').getAttribute('aria-expanded') == 'false' && ev('ENT.mes') === false);

  // ============ A. La fecha elegida, en el centro de cinco días consecutivos ============
  ir('2026-12-17');
  T('A · cinco días consecutivos visibles con la fecha elegida en el centro', J(vis()) == J([-2, -1, 0, 1, 2].map(n => suma('2026-12-17', n))) && vis()[2] == '2026-12-17' && selF() == '2026-12-17' && q('.cal-c[aria-pressed=true]').dataset.f == '2026-12-17' && qa('.cal-c.sel').length == 1);
  T('A · iniciales en español (L M X J V S D) correspondientes a cada fecha', qa('.cal-c:not([aria-hidden]) .cal-l').map(x => x.textContent).join('') == vis().map(f => INI[dow(f)]).join('') && qa('.cal-c .cal-l').every(x => INI.includes(x.textContent)));
  T('A · cada día enseña su número', qa('.cal-c:not([aria-hidden]) .cal-n').map(x => +x.textContent).join() == vis().map(f => +f.slice(8)).join());
  T('A · arriba, mes y año de la fecha elegida, «Hoy» y el icono de calendario; flechas a los lados', label() == 'Diciembre 2026' && !!q('.cal-h .cal-hoy') && !!q('.cal-ico[data-a=calmes]') && !!q('[data-a=calnav][data-d="-1"]') && !!q('[data-a=calnav][data-d="1"]'));
  T('A · debajo, la fecha en texto natural («Jueves, 17 de diciembre», con el año solo si no es el de hoy)', q('.ent-ti').textContent == 'Jueves, 17 de diciembre' + (HOY.slice(0, 4) != '2026' ? ' de 2026' : ''));
  T('A · la pista tiene 31 días y la ventana de 5 está desplazada 13 (el elegido queda en el centro)', qa('.cal-c').length == 31 && q('.cal-tr').style.getPropertyValue('--o') == '13' && q('.cal-tr').dataset.sel == '2026-12-17' && q('.cal-tr').dataset.base == suma('2026-12-17', -15));
  T('A · los días fuera de la ventana no se pueden enfocar ni leer (aria-hidden, sin tabulador)', qa('.cal-c[aria-hidden=true]').length == 26 && qa('.cal-c[aria-hidden=true]').every(x => x.tabIndex == -1));
  T('A · el calendario no distingue por colores de cumplimiento ni intensidad: los puntos son todos iguales y sin estilos propios', qa('.cal-d i').length > 0 && qa('.cal-d i').every(x => !x.getAttribute('style') && !x.className));
  const stAntes = J([cp(ev('ENT')), cp(ev('CALX'))]); ev("calHTML('ent');entHTML(cc())");
  T('A · pintar el calendario no cambia ningún estado (las vistas previas de los gestos pintan pantallas ajenas)', J([cp(ev('ENT')), cp(ev('CALX'))]) == stAntes);

  // ============ B. Flechas, pulsar un día y «Hoy» ============
  nav(1); T('B · flecha derecha: +1 día (se mueven los cinco días y la fecha de debajo)', sel() == '2026-12-18' && J(vis()) == J([-2, -1, 0, 1, 2].map(n => suma('2026-12-18', n))) && selF() == '2026-12-18' && vis()[2] == '2026-12-18' && q('.ent-ti').textContent.startsWith('Viernes, 18 de diciembre'));
  nav(-1); nav(-1); T('B · flecha izquierda (dos veces): −2 días', sel() == '2026-12-16' && vis()[2] == '2026-12-16');
  clk(`.cal-c[data-f="${suma('2026-12-16', 1)}"]`); T('B · pulsar el día contiguo lo selecciona y lo centra', sel() == '2026-12-17' && vis()[2] == '2026-12-17' && selF() == '2026-12-17');
  clk(`.cal-c[data-f="${suma('2026-12-17', -2)}"]`); T('B · pulsar un día a dos de distancia lo selecciona y lo centra', sel() == '2026-12-15' && vis()[2] == '2026-12-15' && selF() == '2026-12-15');
  clk(`.cal-c[data-f="${suma('2026-12-15', 2)}"]`); T('B · y al otro lado también', sel() == '2026-12-17' && vis()[2] == '2026-12-17');
  clk(`.cal-c[data-f="2026-12-17"]`); T('B · pulsar el día ya elegido no cambia nada', sel() == '2026-12-17' && J(vis()) == J([-2, -1, 0, 1, 2].map(n => suma('2026-12-17', n))));
  ir(suma(HOY, 40)); clk('.cal-h .cal-hoy');
  T('B · «Hoy» vuelve a la fecha de hoy, centrada, y se marca como actual', sel() == HOY && selF() == HOY && vis()[2] == HOY && q('.cal-h .cal-hoy').classList.contains('on') && ev('ENT.sel') === '');
  ir(suma(HOY, 1));
  T('B · con otra fecha elegida, hoy (si está a la vista) lleva solo un contorno discreto y «Hoy» no está marcado', !q('.cal-h .cal-hoy').classList.contains('on') && !!q('.cal-c.hoy:not(.sel)') && q('.cal-c.hoy').dataset.f == HOY && !q('.cal-c.sel').classList.contains('hoy'));
  T('B · el día elegido y el día de hoy se distinguen cuando coinciden y cuando no', (ir(HOY), q('.cal-c.sel').classList.contains('hoy')) && (ir(suma(HOY, 1)), !q('.cal-c.sel').classList.contains('hoy')));
  nav(-1); T('B · la flecha desde otra fecha hasta hoy marca «Hoy»', sel() == HOY && q('.cal-h .cal-hoy').classList.contains('on'));

  // ============ C. Mes, año, bisiestos y horario de verano ============
  ir('2026-12-31'); nav(1);
  T('C · fin de año: de 31 dic a 1 ene (continuo, no por semanas), con «Enero 2027» y los cinco días cruzando de año', sel() == '2027-01-01' && label() == 'Enero 2027' && J(vis()) == J(['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03']));
  nav(-1); T('C · y de vuelta: 31 dic, «Diciembre 2026»', sel() == '2026-12-31' && label() == 'Diciembre 2026');
  ir('2028-02-28'); nav(1); T('C · año bisiesto: 28 feb 2028 → 29 feb (existe)', sel() == '2028-02-29' && label() == 'Febrero 2028' && vis().includes('2028-02-29')); nav(1); T('C · … → 1 mar 2028', sel() == '2028-03-01' && label() == 'Marzo 2028');
  ir('2027-02-28'); nav(1); T('C · año no bisiesto: 28 feb 2027 → 1 mar (no hay 29)', sel() == '2027-03-01' && !vis().includes('2027-02-29') && label() == 'Marzo 2027');
  ir('2026-03-28'); const m1 = []; for (let i = 0; i < 4; i++) { nav(1); m1.push(sel()); }
  T('C · horario de verano de primavera (29 mar 2026): días consecutivos, sin saltarse ni repetir ninguno', J(m1) == J(['2026-03-29', '2026-03-30', '2026-03-31', '2026-04-01']) && J(vis()) == J([-2, -1, 0, 1, 2].map(n => suma('2026-04-01', n))));
  ir('2026-10-24'); const m2 = []; for (let i = 0; i < 4; i++) { nav(1); m2.push(sel()); }
  T('C · horario de verano de otoño (25 oct 2026): días consecutivos', J(m2) == J(['2026-10-25', '2026-10-26', '2026-10-27', '2026-10-28']));
  T('C · sumar días es aritmética de fechas (365 días desde el 1 ene 2026 = 1 ene 2027; 366 desde 2028 = 2029)', ev("calSuma('2026-01-01',365)") == '2027-01-01' && ev("calSuma('2028-01-01',366)") == '2029-01-01' && ev("calSuma('2026-03-29',-1)") == '2026-03-28' && ev("calSuma('2026-10-25',1)") == '2026-10-26');
  { let ok = true, f = '2026-03-20'; for (let i = 0; i < 40; i++) { const g = ev(`calSuma('${f}',1)`); if (g != suma(f, 1) || ev(`calDif('${g}','${f}')`) !== 1) ok = false; f = g; } T('C · 40 días seguidos a través del cambio de hora coinciden con la fecha de referencia y la diferencia es siempre 1', ok && f == suma('2026-03-20', 40)); }
  ir('2026-12-10'); for (let i = 0; i < 45; i++) nav(1); for (let i = 0; i < 45; i++) nav(-1);
  T('C · 45 pasos adelante y 45 atrás vuelven exactamente a la fecha de partida', sel() == '2026-12-10' && vis()[2] == '2026-12-10' && qa('.cal-c').length == 31);

  // ============ D. Vista mensual ============
  ir('2026-12-17'); T('D · la vista mensual empieza cerrada', !q('.cal-mp'));
  clk('.cal-mes'); const nm = qa('.cal-m');
  T('D · tocar el mes la abre: «Diciembre 2026», semana lunes–domingo, 42 días, el elegido marcado', !!q('.cal-mp') && q('.cal-mn b').textContent == 'Diciembre 2026' && qa('.cal-sm i').map(x => x.textContent).join('') == 'LMXJVSD' && nm.length == 42 && dow(nm[0].dataset.f) == 0 && dow(nm[41].dataset.f) == 6 && q('.cal-m.sel').dataset.f == '2026-12-17' && qa('.cal-m.sel').length == 1 && q('.cal-mes').getAttribute('aria-expanded') == 'true');
  T('D · los días de otros meses (que completan las semanas) se distinguen', nm.filter(x => !x.dataset.f.startsWith('2026-12')).every(x => x.classList.contains('fuera')) && nm.filter(x => x.dataset.f.startsWith('2026-12')).every(x => !x.classList.contains('fuera')) && nm.filter(x => x.dataset.f.startsWith('2026-12')).length == 31);
  T('D · hoy y el elegido se distinguen: hoy con contorno, elegido relleno (y si coinciden, ambos)', (HOY.startsWith('2026-12') ? q('.cal-m.hoy').dataset.f == HOY : true) && !q('.cal-m.sel').classList.contains('fuera'));
  clk('.cal-ico'); T('D · el icono de calendario la cierra (también abre y cierra)', !q('.cal-mp') && q('.cal-ico').getAttribute('aria-expanded') == 'false'); clk('.cal-ico'); T('D · y la vuelve a abrir', !!q('.cal-mp'));
  clk('[data-a=calmesnav][data-d="-1"]'); T('D · mes anterior: «Noviembre 2026» (sin cambiar la fecha elegida ni los cinco días)', q('.cal-mn b').textContent == 'Noviembre 2026' && sel() == '2026-12-17' && vis()[2] == '2026-12-17' && qa('.cal-m').length == 42);
  clk('[data-a=calmesnav][data-d="1"]'); clk('[data-a=calmesnav][data-d="1"]'); T('D · mes siguiente (dos veces): «Enero 2027»', q('.cal-mn b').textContent == 'Enero 2027' && sel() == '2026-12-17');
  clk('[data-a=calmesnav][data-d="-12"]'); T('D · año anterior (−12 meses)', q('.cal-mn b').textContent == 'Enero 2026'); clk('[data-a=calmesnav][data-d="12"]'); clk('[data-a=calmesnav][data-d="12"]'); T('D · año siguiente ×2', q('.cal-mn b').textContent == 'Enero 2028');
  T('D · al cambiar de mes la cuadrícula sigue siendo de 42 días de lunes a domingo (febrero 2027 empieza en lunes y no necesita días del mes anterior)', (() => { const idx = lab => { const [m, y] = lab.split(' '); return +y * 12 + MESN.indexOf(m); }; const dl = idx('Febrero 2027') - idx(q('.cal-mn b').textContent); for (let i = 0; i < Math.abs(dl); i++) clk(`[data-a=calmesnav][data-d="${dl < 0 ? -1 : 1}"]`); const m = qa('.cal-m'); return q('.cal-mn b').textContent == 'Febrero 2027' && m.length == 42 && m[0].dataset.f == '2027-02-01' && dow(m[0].dataset.f) == 0; })());
  clk('.cal-mes'); T('D · cerrar sin elegir mantiene la fecha anterior', !q('.cal-mp') && sel() == '2026-12-17' && vis()[2] == '2026-12-17');
  clk('.cal-mes'); T('D · y al volver a abrirla empieza en el mes de la fecha elegida (no en el último que se miraba)', q('.cal-mn b').textContent == 'Diciembre 2026');
  clk('[data-a=calmesnav][data-d="1"]'); clk('.cal-m[data-f="2027-01-12"]');
  T('D · elegir una fecha de otro mes la cierra, la centra en la tira y enseña sus sesiones', !q('.cal-mp') && sel() == '2027-01-12' && vis()[2] == '2027-01-12' && label() == 'Enero 2027' && q('.ent-ti').textContent.startsWith('Martes, 12 de enero') && ev('ENT.mes') === false);
  clk('.cal-mes'); clk('.cal-m[data-f="2027-01-12"]');
  T('D · elegir la fecha ya elegida también la cierra y la deja como estaba', !q('.cal-mp') && sel() == '2027-01-12');
  ir('2026-12-17'); clk('.cal-mes'); const fuera = qa('.cal-m.fuera').filter(x => x.dataset.f > '2026-12-31')[0]; clk(`.cal-m[data-f="${fuera.dataset.f}"]`);
  T('D · un día del mes siguiente que se ve en la cuadrícula también se puede elegir', sel() == fuera.dataset.f && !q('.cal-mp'));
  ir('2026-12-17'); clk('.cal-mes'); clk('[data-a=calmesnav][data-d="1"]'); clk('.cal-mp [data-a=calhoy]');
  T('D · el botón «Hoy» de la vista mensual elige hoy y la cierra', sel() == HOY && !q('.cal-mp') && vis()[2] == HOY);
  ir('2026-12-17'); clk('.cal-mes'); clk('.cal-mp [data-a=calmes]'); T('D · y el botón «Cerrar» la cierra sin cambiar nada', !q('.cal-mp') && sel() == '2026-12-17');
  T('D · la vista mensual y las flechas llevan data-noswipe (los gestos generales no los tocan)', q('.cal-row').hasAttribute('data-noswipe') && (clk('.cal-mes'), q('.cal-mp').hasAttribute('data-noswipe')) && ev("gsOrigenOk(document.querySelector('.cal-c'))") === false && ev("gsOrigenOk(document.querySelector('.cal-m'))") === false); clk('.cal-mes');

  // ============ E. Indicadores: 0, 1, 2 y 3 o más puntos ============
  ir('2026-12-17');
  T('E · tira: 0 sesiones = ningún punto; 1 = uno; 2 = dos; 3 = tres; 5 = tres (máximo)', dots('2026-12-14') == 0 && dots('2026-12-15') == 1 && dots('2026-12-16') == 2 && dots('2026-12-17') == 3 && dots('2026-12-18') == 3 && dots('2026-12-19') == 1);
  clk('.cal-mes');
  T('E · vista mensual: los mismos indicadores', dotsM('2026-12-14') == 0 && dotsM('2026-12-15') == 1 && dotsM('2026-12-16') == 2 && dotsM('2026-12-17') == 3 && dotsM('2026-12-18') == 3 && dotsM('2026-12-19') == 1 && dotsM('2026-12-01') == 0); clk('.cal-mes');
  T('E · los puntos se calculan con las sesiones del paciente (el de la ficha, no los de otro)', dots('2026-12-16') == 2 && ev("entCuentas(st.clients[1],'2026-12-14','2026-12-20').n['2026-12-16']") == 1);
  // eliminar desde la pantalla actualiza los puntos sin salir (5 → 4 → 3 → 2)
  ir('2026-12-18'); const borra = id => { ev(`(()=>{const e=entEstado(cc());e.abre['p:${id}']=true;e.mn='p:${id}'})()`); ev('render()'); clk(`[id="ent-p-${id}"] [data-a=entdel]`); clk(`[id="ent-p-${id}"] [data-a=entdel]`); };
  borra('s5a'); const d4 = dots('2026-12-18'); borra('s5b'); const d3 = dots('2026-12-18'); borra('s5c'); const d2 = dots('2026-12-18');
  T('E · al eliminar sesiones los puntos se actualizan solos: 5 y 4 y 3 sesiones = 3 puntos; con 2 quedan 2', d4 == 3 && d3 == 3 && d2 == 2 && qa('#ent-dia .ent-s').length == 2);
  // añadir desde la pantalla (con el editor general) actualiza los puntos
  ir('2026-12-14'); T('E · el día 14 aún no tiene sesiones', dots('2026-12-14') == 0 && qa('#ent-dia .ent-s').length == 0);
  clk('#ent-dia [data-a=entnueva]'); ev(`blAnade(cur(),${J(ids[0])},'')`); ev('render()'); inp('#rn', 'Nueva del 14'); clk('[data-a=sesok]');
  T('E · tras añadir una sesión vuelve al mismo día con 1 punto', sel() == '2026-12-14' && dots('2026-12-14') == 1 && qa('#ent-dia .ent-s').length == 1);
  // cambiar la fecha en el editor de una sesión mueve su punto
  ir('2026-12-15'); ev(`(()=>{const e=entEstado(cc());e.abre['p:s1']=true})()`); ev('render()'); clk('[id="ent-p-s1"] [data-a=entedit]'); ev("aed.draft.date='2026-12-14'"); clk('[data-a=aesave]');
  T('E · cambiar la fecha de una sesión mueve su punto (y el calendario la sigue)', sel() == '2026-12-14' && dots('2026-12-14') == 2 && dots('2026-12-15') == 0);
  ev("st.clients[0].plans.find(p=>p.id=='s1').date='2026-12-15';save()"); ev('render()');

  // ============ F. Sesiones: cabecera compacta, una sola abierta / varias cerradas ============
  ir('2026-12-19');
  T('F · una sola sesión ese día: abierta; cabecera «nombre · 3 bloques · 7 ejercicios»', qa('#ent-dia .ent-s').length == 1 && !!q('#ent-dia .ent-s.open') && q('#ent-dia .ent-st b').textContent == 'Fuerza con bloques' && q('#ent-dia .ent-st small').textContent == '3 bloques · 7 ejercicios' && !!q('#ent-dia .ent-si svg'));
  ir('2026-12-15'); T('F · sin bloques, solo el número de ejercicios («2 ejercicios»)', q('#ent-dia .ent-st small').textContent == '2 ejercicios');
  ir('2026-12-17'); T('F · tres sesiones: tres tarjetas cerradas', qa('#ent-dia .ent-s').length == 3 && qa('#ent-dia .ent-s.open').length == 0);
  T('F · abierta una sesión conserva lo de siempre (bloques, series, cargas…) en lectura', (() => { ir('2026-12-19'); const t = q('#ent-dia .ent-s.open .ent-cu').textContent; return /Calentamiento/.test(t) && /Fuerza/.test(t) && /Final/.test(t); })());

  // ============ G. Deslizar sobre la tira (y solo sobre ella) ============
  w.Element.prototype.getBoundingClientRect = () => ({ left: 0, right: 390, top: 0, bottom: 800, width: 390, height: 800 }); ev('GS_T=0');
  let auto = 10; const tch = (tipo, x, y, objetivo, dos) => { reloj += auto; const e = new w.Event(tipo, { bubbles: true, cancelable: true }), t = [{ clientX: x, clientY: y }]; if (dos && tipo == 'touchstart') t.push({ clientX: x + 30, clientY: y });
    Object.defineProperty(e, 'touches', { value: tipo == 'touchend' ? [] : t }); Object.defineProperty(e, 'changedTouches', { value: t }); (objetivo || d.getElementById('app')).dispatchEvent(e); return e; };
  const desliza = (x0, x1, o = {}) => { const y0 = o.y0 == null ? 300 : o.y0, y1 = o.y1 == null ? y0 : o.y1, t = o.t || q('.cal-vp'), n = o.pasos || 4; let prev = 0; auto = o.dt == null ? 10 : o.dt;
    tch('touchstart', x0, y0, t, o.dos); for (let i = 1; i <= n; i++) { const e = tch('touchmove', x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, t); if (e.defaultPrevented) prev++; } tch('touchend', x1, y1, t); auto = 10; return prev; };
  ir('2026-12-17'); ev("ptab='ej'");
  desliza(300, 150); T('G · deslizar a la izquierda sobre la tira: +1 día (un solo día por gesto), sin cambiar de pestaña', sel() == '2026-12-18' && ev('ptab') == 'ej' && ev('tab') == 'cli' && vis()[2] == '2026-12-18');
  reloj += 500; desliza(100, 250); T('G · a la derecha: −1 día', sel() == '2026-12-17' && ev('ptab') == 'ej');
  reloj += 500; const prevH = desliza(300, 100, { pasos: 6 }); T('G · el gesto horizontal evita el scroll nativo (preventDefault) y mueve un solo día aunque el dedo recorra mucho', prevH > 0 && sel() == '2026-12-18');
  reloj += 500; const pv = desliza(200, 200, { y0: 300, y1: 120 }); T('G · un gesto vertical no cambia de fecha ni se bloquea (scroll normal de la página)', sel() == '2026-12-18' && pv == 0);
  reloj += 500; desliza(300, 276, { dt: 8 }); T('G · un toque rápido y corto (24 px en ~32 ms) también pasa de día (impulso del dedo)', sel() == '2026-12-19');
  reloj += 500; desliza(300, 285, { dt: 250 }); T('G · un arrastre corto y lento (15 px) vuelve atrás: no cambia de fecha y la pista queda centrada', sel() == '2026-12-19' && q('.cal-tr').style.getPropertyValue('--o') == '13' && !q('.cal-tr').classList.contains('cal-drag'));
  reloj += 500; desliza(300, 100, { dos: true }); T('G · con dos dedos no se interpreta como deslizar de día', sel() == '2026-12-19');
  reloj += 500; tch('touchstart', 200, 300, q('.cal-c.sel')); tch('touchend', 200, 300, q('.cal-c.sel')); clk(`.cal-c[data-f="2026-12-20"]`);
  T('G · un toque sin arrastre no cuenta como deslizamiento y la pulsación del día funciona', sel() == '2026-12-20');
  reloj += 500; desliza(300, 150); const t0 = sel(); clk(`.cal-c[data-f="${suma(t0, -2)}"]`);
  T('G · la pulsación que sigue a un deslizamiento (menos de 0,35 s) no cambia de fecha por error', sel() == t0);
  reloj += 400; clk(`.cal-c[data-f="${suma(t0, -2)}"]`); T('G · pasado ese instante, pulsar un día funciona normalmente', sel() == suma(t0, -2));
  // los gestos generales siguen igual fuera de la franja
  ir('2026-12-17'); ev("ptab='ej'"); reloj += 500; desliza(300, 100, { t: q('#ent-dia'), y0: 500 }); T('G · fuera de la tira (en el contenido del día) el gesto de siempre cambia de pestaña de la ficha: Ejercicio → Progreso', ev('ptab') == 'pro' && sel() == '2026-12-17');
  ev("ptab='ej';render()"); reloj += 500; desliza(300, 100, { t: q('.cal-h'), y0: 120 }); T('G · y empezando en la cabecera del calendario (fuera de la tira) también', ev('ptab') == 'pro');
  ev("ptab='ej';render()"); reloj += 500; desliza(300, 100, { t: q('.cal-c.sel'), y0: 120 }); T('G · empezando dentro de la tira NO cambia de pestaña (solo de día)', ev('ptab') == 'ej');
  ev("ptab='ej';render()"); clk('.cal-mes'); reloj += 500; desliza(300, 100, { t: q('.cal-m.sel'), y0: 300 }); T('G · ni dentro de la vista mensual', ev('ptab') == 'ej' && !!q('.cal-mp')); clk('.cal-mes');
  // el editor abierto apaga el calendario
  ir('2026-12-15'); ev(`(()=>{entEstado(cc()).abre['p:s1']=true})()`); ev('render()'); clk('[id="ent-p-s1"] [data-a=entedit]'); reloj += 500; const s0 = sel(); desliza(300, 150);
  T('G · mientras se edita una sesión, deslizar sobre la tira no cambia de fecha', sel() == s0 && q('.cal').classList.contains('lock') && ev("(()=>{try{return getComputedStyle(document.querySelector('.cal')).position}catch(e){return ''}})()") != 'sticky'); clk('[data-a=aecancel]');

  // ============ H. Movimiento y «reducir movimiento» ============
  ir('2026-12-17'); ev('CAL_T=1');
  nav(1); const tr = () => q('.cal-tr');
  T('H · con movimiento, al pasar de día la pista se desplaza (no se repinta): el nuevo día toma el relieve y la ventana corre un día', tr().style.getPropertyValue('--o') == '14' && selF() == '2026-12-18' && qa('.cal-c').indexOf(q('.cal-c.sel')) == 16 && vis()[2] == '2026-12-18');
  nav(1); nav(1); nav(1); nav(1); T('H · varios pasos seguidos se encadenan sin saltos (la pista sigue corriendo)', tr().style.getPropertyValue('--o') == '18' && sel() == '2026-12-22' && vis()[2] == '2026-12-22');
  await H0.ready(520);
  T('H · al quedarse quieta, la pista se vuelve a centrar sin que se note (misma fecha, mismo aspecto)', tr().style.getPropertyValue('--o') == '13' && selF() == '2026-12-22' && tr().dataset.base == suma('2026-12-22', -15) && vis()[2] == '2026-12-22' && qa('.cal-c').length == 31);
  w.matchMedia = qq => ({ matches: /reduce/.test(qq), addListener() { }, addEventListener() { } });
  nav(1); T('H · con «reducir movimiento» no hay desplazamiento: la pista se rehace al instante, ya centrada', tr().style.getPropertyValue('--o') == '13' && selF() == '2026-12-23' && vis()[2] == '2026-12-23');
  w.matchMedia = () => ({ matches: false, addListener() { }, addEventListener() { } });
  ir('2026-12-17'); clk('.cal-mes'); clk('.cal-m[data-f="2026-12-28"]');
  T('H · un salto de más de 8 días (desde la vista mensual) no se anima: la pista se rehace ya centrada', sel() == '2026-12-28' && tr().style.getPropertyValue('--o') == '13' && vis()[2] == '2026-12-28');
  ev('CAL_T=0'); await H0.ready(50);
  const css = [...d.querySelectorAll('style')].map(x => x.textContent).join('');
  T('H · el CSS respeta «reducir movimiento» (sin transición ni animación)', /@media \(prefers-reduced-motion:reduce\)\{\.cal-tr[^}]*\{transition:none\}[^}]*animation:none/.test(css));

  // ============ I. Calendario pegado arriba ============
  ir('2026-12-17');
  T('I · el calendario es «pegajoso» (queda arriba al desplazar el contenido largo) bajo la zona segura', /\.cal\{[^}]*position:sticky[^}]*top:var\(--sat\)/.test(d.querySelectorAll('style')[0].ownerDocument.head.textContent + [...d.querySelectorAll('style')].map(x => x.textContent).join('')) && !q('.cal').classList.contains('lock') && !q('.cal').classList.contains('nofija'));
  T('I · está dentro del contenedor de toda la pestaña (si no, no se quedaría pegado mientras se baja)', q('.ent').contains(q('.cal')) && q('.ent').contains(q('#ent-dia')) && q('.cal').parentElement === q('.ent'));
  ev("calAlinea('ent',document.getElementById('ent-dia'))"); T('I · al cambiar de fecha se recoloca el principio del contenido sin errores (calAlinea)', errs.length == 0);

  // ============ J. Anotaciones por fecha ============
  ir('2026-12-20'); const N0 = J(cp(pac('ca').notasdia || [])), nSes0 = ev('entSesiones(st.clients[0]).length');
  T('J · sin anotación: solo un icono discreto (nada de bloque, tarjeta ni hueco)', !!q('#ent-dia .ent-th [data-a=entnota]') && !q('.ent-nb') && !q('.ent-ne') && !q('.cal-nt') && qa('#ent-dia .card').length == 0);
  clk('#ent-dia [data-a=entnota]');
  T('J · abrir la anotación: cuadro de texto (máx. 600), Guardar y Cancelar; el calendario SIGUE pegado arriba (v-81: solo se suelta al editar una sesión) y se reserva espacio para el teclado', !!q('#entnt') && q('#entnt').getAttribute('maxlength') == '600' && !!q('[data-a=entnotaok]') && !!q('[data-a=entnotano]') && !q('[data-a=entnotadel]') && !q('.cal').classList.contains('nofija') && !q('.cal').classList.contains('lock') && !!q('.ent.escribe'));
  inp('#entnt', '   '); clk('[data-a=entnotaok]'); T('J · guardar solo con espacios no crea ninguna anotación', J(cp(pac('ca').notasdia || [])) == N0 && !q('#entnt') && !q('.ent-nb') && !q('.cal').classList.contains('nofija') && !q('.cal').classList.contains('lock') && !q('.ent.escribe'));
  clk('#ent-dia [data-a=entnota]'); inp('#entnt', 'Partido fuera de casa'); clk('[data-a=entnotaok]');
  const n1 = pac('ca').notasdia;
  T('J · guardar crea UNA anotación de ese paciente y esa fecha con id fijo', n1.length == 1 && n1[0].id == 'nd-ca-2026-12-20' && n1[0].date == '2026-12-20' && n1[0].text == 'Partido fuera de casa' && Object.keys(n1[0]).sort().join() == 'date,id,text');
  T('J · aparece un bloque compacto con el texto y el calendario marca la fecha con un indicador distinto de los puntos', q('.ent-nb .ent-nt').textContent == 'Partido fuera de casa' && !q('#ent-dia .ent-th [data-a=entnota]') && !!q('.cal-c[data-f="2026-12-20"] .cal-nt') && dots('2026-12-20') == 0 && !q('.cal-c[data-f="2026-12-19"] .cal-nt'));
  T('J · NO cuenta como sesión: no hay tarjetas, ni puntos, ni cambia nada de las sesiones', qa('#ent-dia .ent-s').length == 0 && ev("entSesiones(st.clients[0]).length") == nSes0 && ev("entDia(st.clients[0],'2026-12-20').length") == 0);
  clk('.ent-nb'); T('J · tocar el bloque lo abre para editar, con el texto actual', q('#entnt').value == 'Partido fuera de casa' && !!q('[data-a=entnotadel]'));
  inp('#entnt', 'Partido fuera de casa (sale a las 9)'); clk('[data-a=entnotaok]');
  T('J · modificar guarda en el mismo registro (sin duplicar)', pac('ca').notasdia.length == 1 && pac('ca').notasdia[0].text == 'Partido fuera de casa (sale a las 9)' && pac('ca').notasdia[0].id == 'nd-ca-2026-12-20');
  // varias fechas y otro paciente: independientes
  ir('2026-12-16'); clk('#ent-dia [data-a=entnota]'); inp('#entnt', 'Revisión médica'); clk('[data-a=entnotaok]');
  T('J · la anotación puede convivir con sesiones: sale ENCIMA de ellas, compacta, y las sesiones siguen igual', qa('#ent-dia .ent-s').length == 2 && !!(q('.ent-nb').compareDocumentPosition(q('.ent-s')) & 4) && q('.ent-nb .ent-nt').textContent == 'Revisión médica' && dots('2026-12-16') == 2 && !!q('.cal-c[data-f="2026-12-16"] .cal-nt'));
  const nota20 = J(cp(pac('ca').notasdia.find(x => x.date == '2026-12-20')));
  clk('.ent-nb'); inp('#entnt', 'Revisión médica a las 10'); clk('[data-a=entnotaok]');
  T('J · editar la anotación de una fecha no toca la de otras fechas (ni su registro ni su id)', J(cp(pac('ca').notasdia.find(x => x.date == '2026-12-20'))) == nota20 && pac('ca').notasdia.length == 2 && pac('ca').notasdia.find(x => x.date == '2026-12-16').text == 'Revisión médica a las 10');
  ev("(()=>{const c=st.clients[1];entNotaPon(c,'2026-12-16','Solo del otro paciente');save()})()");
  T('J · las anotaciones son por paciente: el mismo día en otro paciente tiene la suya, distinta y con otro id', pac('cb').notasdia.length == 1 && pac('cb').notasdia[0].id == 'nd-cb-2026-12-16' && pac('ca').notasdia.find(x => x.date == '2026-12-16').text == 'Revisión médica a las 10');
  tab('cli'); clk('#plist [data-a=selc][data-id=cb]'); clk('[data-a=ptab][data-v=ej]'); ir('2026-12-16');
  T('J · en la ficha del otro paciente solo se ve la suya (y su calendario solo marca sus fechas)', q('.ent-nb .ent-nt').textContent == 'Solo del otro paciente' && !!q('.cal-c[data-f="2026-12-16"] .cal-nt') && !q('.cal-c[data-f="2026-12-20"] .cal-nt') && dots('2026-12-16') == 1);
  clk('.ent-nb'); clk('[data-a=entnotadel]'); T('J · borrar pide una segunda pulsación', !!q('#entnt') && /¿Eliminar\?/.test(q('[data-a=entnotadel]').textContent) && pac('cb').notasdia.length == 1);
  clk('[data-a=entnotadel]'); T('J · y a la segunda se elimina solo esa anotación (la del otro paciente sigue)', pac('cb').notasdia.length == 0 && !q('.ent-nb') && !q('.cal-c[data-f="2026-12-16"] .cal-nt') && pac('ca').notasdia.length == 2);
  tab('cli'); clk('#plist [data-a=selc][data-id=ca]'); clk('[data-a=ptab][data-v=ej]'); ir('2026-12-16');
  T('J · vuelve a salir la del primer paciente intacta', q('.ent-nb .ent-nt').textContent == 'Revisión médica a las 10');
  // independencia de las sesiones
  ev(`(()=>{const c=st.clients[0];c.plans=c.plans.filter(p=>p.date!='2026-12-16');save();render()})()`);
  T('J · eliminar las sesiones de un día no elimina su anotación (ni su indicador)', qa('#ent-dia .ent-s').length == 0 && !!q('.ent-nb') && !!q('.cal-c[data-f="2026-12-16"] .cal-nt') && dots('2026-12-16') == 0);
  T('J · tampoco existe «registro de lo ejecutado»: las anotaciones no entran en Progreso, en la actividad ni en las lesiones', (() => { const a = J(ev("prVars(st.clients[0],'','')")), cs = J(pac('ca').cases), act = ev("paActividad(st.clients[0],99)"); return !/Revisión|Partido/.test(a + cs + act) && pac('ca').cases.length == 0; })());
  // pasado, presente y futuro
  [suma(HOY, -400), suma(HOY, 400)].forEach((f, i) => { ir(f); clk('#ent-dia [data-a=entnota]'); inp('#entnt', 'Nota ' + ['pasada', 'futura'][i]); clk('[data-a=entnotaok]'); });
  tab('cli'); clk('#plist [data-a=selc][data-id=cb]'); clk('[data-a=ptab][data-v=ej]'); clk('.cal-h .cal-hoy'); clk('#ent-dia [data-a=entnota]'); inp('#entnt', 'Nota de hoy'); clk('[data-a=entnotaok]');
  T('J · se puede anotar en fechas pasadas, de hoy y futuras', pac('ca').notasdia.some(x => x.date == suma(HOY, -400) && x.text == 'Nota pasada') && pac('ca').notasdia.some(x => x.date == suma(HOY, 400) && x.text == 'Nota futura') && pac('cb').notasdia.some(x => x.date == HOY && x.text == 'Nota de hoy') && !!q('.ent-nb') && !!q(`.cal-c[data-f="${HOY}"] .cal-nt`));
  tab('cli'); clk('#plist [data-a=selc][data-id=ca]'); clk('[data-a=ptab][data-v=ej]');
  // texto seguro
  const raro = '<img src=x onerror="alert(1)"> & "comillas" </textarea><b id="inj">x</b>';
  ir('2026-11-03'); clk('#ent-dia [data-a=entnota]'); inp('#entnt', raro); clk('[data-a=entnotaok]');
  T('J · el texto se escribe como texto (sin interpretar etiquetas) en el bloque', q('.ent-nb .ent-nt').textContent == raro && !q('.ent-nb img') && !q('#inj') && pac('ca').notasdia.find(x => x.date == '2026-11-03').text == raro);
  clk('.ent-nb'); T('J · y en el cuadro de edición se recupera tal cual (sin cerrar el cuadro ni inyectar nada)', q('#entnt').value == raro && !q('#inj') && qa('#ent-dia textarea').length == 1); clk('[data-a=entnotano]');
  T('J · cancelar sin cambios no pregunta y cierra el cuadro (y el calendario sigue fijo)', !q('#entnt') && !!q('.ent-nb') && !q('.cal').classList.contains('nofija') && !q('.cal').classList.contains('lock') && !q('.ent.escribe'));
  ev("(()=>{const c=st.clients[0];entNotaPon(c,'2026-11-04','x'.repeat(700))})()"); T('J · el texto se limita a 600 caracteres', pac('ca').notasdia.find(x => x.date == '2026-11-04').text.length == 600);
  ev("entNotaQuita(st.clients[0],'2026-11-04')"); ev('render()'); ir('2026-11-03'); clk('.ent-nb');
  // dejar el cuadro vacío en una anotación que existe la elimina
  inp('#entnt', ''); clk('[data-a=entnotaok]'); T('J · vaciar una anotación existente y guardar la elimina (sin dejar registro vacío)', !pac('ca').notasdia.some(x => x.date == '2026-11-03') && !q('.ent-nb') && !q('.cal-c[data-f="2026-11-03"] .cal-nt'));
  // cambiar de fecha con una anotación a medias
  ir('2026-12-20'); clk('.ent-nb'); inp('#entnt', 'Cambio sin guardar'); w.__confirms.length = 0; w.__ok = false; nav(1);
  T('J · cambiar de fecha con una anotación sin guardar pregunta; si se dice que no, se queda en la misma fecha y con el texto', w.__confirms.length == 1 && sel() == '2026-12-20' && q('#entnt').value == 'Cambio sin guardar' && pac('ca').notasdia.find(x => x.date == '2026-12-20').text == 'Partido fuera de casa (sale a las 9)');
  w.__ok = true; nav(1); T('J · si se dice que sí, cambia de fecha, descarta lo escrito y no toca la anotación guardada', sel() == '2026-12-21' && !q('#entnt') && pac('ca').notasdia.find(x => x.date == '2026-12-20').text == 'Partido fuera de casa (sale a las 9)');
  ir('2026-12-20'); clk('.ent-nb'); inp('#entnt', 'Otro cambio'); w.__confirms.length = 0; w.__ok = false; clk('[data-a=entnotano]');
  T('J · cancelar con cambios sin guardar pregunta antes de descartarlos', w.__confirms.length == 1 && !!q('#entnt')); w.__ok = true; clk('[data-a=entnotano]'); T('J · y al aceptar se descartan', !q('#entnt') && q('.ent-nb .ent-nt').textContent == 'Partido fuera de casa (sale a las 9)');

  // ============ K. Persistencia, copia de seguridad y sincronización ============
  await flush();
  const regs = ev('Datos.aplanar(st)'), rg = regs.get('notadia/nd-ca-2026-12-20');
  T('K · cada anotación es un registro propio colgado de su paciente (sincronizable) y no cambia el registro del paciente', !!rg && rg.kind == 'notadia' && rg.parent == 'ca' && rg.data.text == 'Partido fuera de casa (sale a las 9)' && !('notasdia' in regs.get('client/ca').data));
  { const h = open({ idb: H0.idb, seed: false }); await h.ready();
    T('K · persistencia: tras cerrar y abrir siguen ahí (todas, sin duplicar), sin conflictos ni registros retenidos', J(h.S().clients.find(c => c.id == 'ca').notasdia.map(x => x.id).sort()) == J(pac('ca').notasdia.map(x => x.id).sort()) && !h.S().conflicts.length && h.S().clients.find(c => c.id == 'ca').notasdia.some(x => x.text == 'Partido fuera de casa (sale a las 9)'));
    h.close(); }
  const copia = ev('JSON.stringify(st)');
  T('K · la copia de seguridad (exportar) incluye las anotaciones', JSON.parse(copia).clients.find(c => c.id == 'ca').notasdia.length == pac('ca').notasdia.length);
  const rt = ev("(()=>{const e=Datos.ensamblar([...Datos.aplanar(JSON.parse(JSON.stringify(st))).values()].map(r=>Object.assign({},r,{vv:{},updatedAt:1,deletedAt:null})));return JSON.stringify(e.st.clients[0].notasdia.map(x=>x.id+x.date+x.text).sort())==JSON.stringify(st.clients[0].notasdia.map(x=>x.id+x.date+x.text).sort())})()");
  T('K · exportar y volver a importar conserva las anotaciones tal cual', rt === true);
  const sinN = JSON.parse(copia); sinN.clients.forEach(c => { delete c.notasdia; });
  ev(`(()=>{const d=${J(sinN)};st=Object.assign({custom:[],routines:[],week:{},active:null,clients:[],cc:null,ov:{},groups:[]},d);fixCases();save()})()`); await flush();
  T('K · importar una copia anterior (sin anotaciones) no falla: las anotaciones desaparecen con lápida y las sesiones siguen', !(pac('ca').notasdia || []).length && !!ev(`Datos._idx().get('notadia/nd-ca-2026-12-20').deletedAt`) && pac('ca').plans.length > 0);
  ev(`(()=>{const d=${copia};st=Object.assign({custom:[],routines:[],week:{},active:null,clients:[],cc:null,ov:{},groups:[]},d);fixCases();save();render()})()`); await flush();
  T('K · y volver a importar la copia con anotaciones las recupera', pac('ca').notasdia.some(x => x.date == '2026-12-20') && !ev(`Datos._idx().get('notadia/nd-ca-2026-12-20').deletedAt`));
  ev('ENT.nota=null;render()');
  // Dos dispositivos
  const A = open({ idb: new IDBFactory() }), B = open({ idb: new IDBFactory(), seed: false });
  await A.ready(); await B.ready();
  const regsD = async X => JSON.parse(JSON.stringify(await X.w.eval('Datos.registros(0)')));
  const pasa = async (de, a) => { const r = await regsD(de); a.w.eval(`Datos.fusionar(st,${J(r)})`); await a.flush(); };
  const NA = () => (A.S().clients.find(c => c.id == 'ca') || {}).notasdia || [], NB = () => (B.S().clients.find(c => c.id == 'ca') || {}).notasdia || [];
  A.w.eval(`st.clients=[{id:'ca',name:'Paciente Ficticio C',notes:'',cases:[],plans:[],weeks:[]}];st.cc='ca';save()`); await A.flush(); await pasa(A, B);
  A.w.eval(`entNotaPon(st.clients[0],'2026-12-20','Viaje');save()`); await A.flush(); await pasa(A, B);
  T('sync: una anotación escrita en A aparece en B', J(NB().map(x => [x.date, x.text])) == J([['2026-12-20', 'Viaje']]));
  B.w.eval(`entNotaPon(st.clients[0],'2026-12-21','Revisión');save()`); await B.flush(); A.w.eval(`entNotaPon(st.clients[0],'2026-12-22','Partido');save()`); await A.flush();
  await pasa(A, B); await pasa(B, A); await pasa(A, B);
  T('sync: anotaciones de fechas distintas escritas a la vez en cada dispositivo se suman sin conflicto', J(NA().map(x => x.date).sort()) == J(['2026-12-20', '2026-12-21', '2026-12-22']) && J(NB().map(x => x.date).sort()) == J(NA().map(x => x.date).sort()) && !A.S().conflicts.length && !B.S().conflicts.length);
  A.w.eval(`entNotaPon(st.clients[0],'2026-12-20','Viaje (A)');save()`); await A.flush(); await new Promise(r => setTimeout(r, 12)); B.w.eval(`entNotaPon(st.clients[0],'2026-12-20','Viaje (B)');save()`); await B.flush();
  await pasa(B, A); await pasa(A, B); await pasa(B, A);
  T('sync: la misma fecha editada a la vez en los dos dispositivos NO se duplica: queda una sola anotación (la más reciente) y la otra versión se conserva como conflicto', NA().filter(x => x.date == '2026-12-20').length == 1 && NA().find(x => x.date == '2026-12-20').text == 'Viaje (B)' && NB().find(x => x.date == '2026-12-20').text == 'Viaje (B)' && A.S().conflicts.some(c => c.kind == 'notadia' && c.data.text == 'Viaje (A)'));
  A.w.eval(`entNotaQuita(st.clients[0],'2026-12-21');save()`); await A.flush(); await pasa(A, B);
  T('sync: eliminar en un dispositivo la elimina en el otro (lápida) y conserva las demás', J(NB().map(x => x.date).sort()) == J(['2026-12-20', '2026-12-22']));
  // Dispositivo con código antiguo: no conoce «notadia» pero no debe perderlas
  { const r = await regsD(A);
    const viejo = (f, t) => f == 'js/00-datos.js' ? t.split(",'notasdia']").join("]").replace("else if(kind=='notadia'){const o=en(c.notasdia);if(o)return o}", '').split('\n').filter(l => !/notadia/.test(l) || /^\s*\/\//.test(l)).join('\n') : t;
    const C = open({ idb: new IDBFactory(), seed: false, js: viejo }); await C.ready();
    T('(simulación) el código antiguo no conoce el tipo «notadia»', !C.w.eval('Datos.aplanar({clients:[{id:"x",notasdia:[{id:"nd-x-1",date:"2026-12-20",text:"t"}]}],routines:[],groups:[],custom:[],ov:{},week:{}}).has("notadia/nd-x-1")'));
    C.w.eval(`Datos.fusionar(st,${J(r)})`); await C.flush(); C.w.eval('save()'); await C.flush();
    T('dispositivo antiguo: conserva los registros de anotaciones sin borrarlos aunque guarde', C.w.eval('[...Datos._idx().entries()].filter(([k,p])=>k.startsWith("notadia/")&&!p.deletedAt).length') >= 2);
    C.close(); }
  A.close(); B.close();
  // ============ L. Editar desde las listas de siempre: un solo editor y ningún id repetido ============
  ev('CAL_T=0'); tab('cli'); clk('#plist [data-a=selc][data-id=ca]'); clk('[data-a=ptab][data-v=ej]'); ir('2026-12-14'); clk('[data-a=entdmn]'); clk('[data-a=enttodo]');
  const n1ed = () => [qa('.aed').length, qa('[id="pp-s1"]').length];
  T('L · lista abierta, plan s1 que NO es de este día: antes de editar hay una sola tarjeta s1 y ningún editor', J(n1ed()) == J([0, 1]) && !!q('.ent-leg [id="pp-s1"]'));
  clk('#pp-s1 [data-a=aeedit][data-k=p]');
  T('L · al editar desde las listas, el editor ocupa el sitio de su tarjeta (un solo editor, un solo #pp-s1) y el calendario se apaga', J(n1ed()) == J([1, 1]) && q('[id="pp-s1"]').classList.contains('aed') && !!q('.ent-leg .aed') && q('.cal').classList.contains('lock'));
  clk('[data-a=entdmn]');
  T('L · si se cierran las listas con el editor abierto, el editor sigue a la vista (arriba), único y sin ids repetidos', J(n1ed()) == J([1, 1]) && !q('.ent-leg') && !!q('#ent-dia .aed') && q('.cal').classList.contains('lock'));
  clk('[data-a=aecancel]'); T('L · cancelar lo cierra sin cambiar nada y el calendario vuelve a funcionar', !q('.aed') && !!pac('ca').plans.find(p => p.id == 's1') && !q('.cal').classList.contains('lock'));
  ir('2026-12-15'); clk('[data-a=entdmn]'); clk('[data-a=enttodo]'); ev(`(()=>{entEstado(cc()).abre['p:s1']=true})()`); ev('render()'); clk('[id="ent-p-s1"] [data-a=entedit]');
  T('L · con las listas abiertas, editar la sesión del día deja un solo editor (el de la sesión) y la lista no repite la tarjeta ni su id', J(n1ed()) == J([1, 1]) && !q('.ent-leg .aed') && !q('.ent-leg [id="pp-s1"]') && !!q('#ent-dia > .aed'));
  clk('[data-a=aecancel]'); T('L · y al cancelar la lista vuelve a tener su tarjeta', J(n1ed()) == J([0, 1]) && !!q('.ent-leg [id="pp-s1"]'));
  // ============ M. Al abrir el mes, la página se desplaza lo justo para verlo entero ============
  ev('CAL_T=0'); tab('cli'); clk('#plist [data-a=selc][data-id=ca]'); clk('[data-a=ptab][data-v=ej]'); ir('2026-12-17');
  { const llamadas = [], proto = w.Element.prototype, gbr = proto.getBoundingClientRect, sb = w.scrollBy, ih = Object.getOwnPropertyDescriptor(w, 'innerHeight');
    let tarjeta = { top: 435, bottom: 964, height: 529 }, barra = { top: 744, bottom: 800, height: 56 };
    const rect = r => Object.assign({ left: 0, right: 390, width: 390, x: 0, y: r.top }, r);
    proto.getBoundingClientRect = function () { return this.classList && this.classList.contains('cal-card') ? rect(tarjeta) : this.id == 'tabbar' ? rect(barra) : gbr.call(this); };
    w.scrollBy = o => llamadas.push(o); Object.defineProperty(w, 'innerHeight', { value: 800, configurable: true });
    try {
      clk('.cal-mes');
      T('M · abrir el mes con el calendario más abajo de lo que cabe: la página baja lo justo para ver la tarjeta entera por encima de la barra inferior', llamadas.length == 1 && Math.abs(llamadas[0].top - (964 - (744 - 8))) < 0.01 && !!q('.cal-mp'));
      clk('.cal-mes[aria-expanded=true]'); llamadas.length = 0; tarjeta = { top: 100, bottom: 600, height: 500 };
      clk('.cal-mes');
      T('M · si el mes ya cabe entero, no se desplaza nada', llamadas.length == 0 && !!q('.cal-mp'));
      clk('.cal-mes[aria-expanded=true]'); llamadas.length = 0; tarjeta = { top: 0, bottom: 900, height: 900 };
      clk('.cal-mes');
      T('M · con el calendario ya pegado arriba (no hay más que subir), tampoco se desplaza', llamadas.length == 0);
      clk('.cal-mes[aria-expanded=true]'); llamadas.length = 0;
      T('M · cerrar el mes no desplaza la página', llamadas.length == 0 && !q('.cal-mp'));
    } finally { proto.getBoundingClientRect = gbr; w.scrollBy = sb; if (ih) Object.defineProperty(w, 'innerHeight', ih); else delete w.innerHeight; } }
  ev('render()');
  // ============ N. El color del calendario sigue el acento de Ajustes (decisión del usuario, 21/12/2026) ============
  { const css = require('fs').readFileSync(__dirname + '/../css/app.css', 'utf8');
    const raiz = (css.match(/:root\{--cal:[^}]*\}/) || [''])[0], reglas = css.split('}').map(r => r.split('{')), delCal = reglas.filter(r => /\.cal-[a-z]/.test(r[0]));
    T('N · las variables del calendario salen del acento de Ajustes (--ac), sin colores fijos', /--cal:var\(--ac\)/.test(raiz) && /--cal-tx:var\(--ac\)/.test(raiz) && /--cal-pt:var\(--ac\)/.test(raiz) && !/#[0-9a-f]{3,8}\b/i.test(raiz) && !/rgba?\(/.test(raiz));
    T('N · ya no queda ningún azul fijo del calendario en la hoja de estilos', !/16406b|2c6bb3|8fc0f4|3d7cc0|7db3ec|rgba\(22,\s*64,\s*107|rgba\(125,\s*179,\s*236/i.test(css));
    T('N · el día elegido (tira y mes) lleva el acento de fondo y el texto/los puntos con --act (el que va con el acento), no con blanco fijo', /\.cal-c\.sel::before\{[^}]*background:var\(--cal\)/.test(css) && /\.cal-m\.sel\{background:var\(--cal\)/.test(css) && /\.cal-c\.sel \.cal-n\{[^}]*color:var\(--act\)/.test(css) && /\.cal-c\.sel \.cal-d i\{background:var\(--act\)\}/.test(css) && /\.cal-m\.sel b\{[^}]*color:var\(--act\)/.test(css) && /\.cal-m\.sel \.cal-d i\{background:var\(--act\)\}/.test(css));
    T('N · ninguna regla del calendario usa blanco fijo (en modo oscuro el texto sobre el acento claro es oscuro)', delCal.length > 20 && delCal.every(r => !/#fff\b|#ffffff|rgba\(255,\s*255,\s*255/i.test(r[1] || '')));
    T('N · si el navegador no conoce color-mix, las versiones suaves quedan en neutro (--cal-bg = --fill) y el acento entero (--cal-pt = --ac)', /:root\{--cal:var\(--ac\);--cal-tx:var\(--ac\);--cal-pt:var\(--ac\);--cal-bg:var\(--fill\)\}/.test(css) && /@supports \(background:color-mix\([^)]*\)\)\{:root\{--cal-pt:color-mix\([^}]*--cal-bg:color-mix\(/.test(css));
    // Cada acento de la app tiene su par (acento, texto encima) en claro y oscuro: el texto es legible sobre el acento (contraste mínimo 3:1, el de un texto grande)
    const lum = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
    const con = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
    const ACC = ev('ACC'), malos = [];
    Object.keys(ACC).forEach(k => ACC[k].forEach((par, m) => { const c = con(par[0], par[1]); if (c < 3) malos.push(`${k}/${m ? 'oscuro' : 'claro'}: ${c.toFixed(2)}`); }));
    T('N · con cualquiera de los cinco acentos, en claro y en oscuro, el texto sobre el día elegido se lee (contraste ≥ 3:1)', Object.keys(ACC).length == 5 && malos.length == 0, J(malos)); }
  T('sin errores JS en toda la prueba', errs.length == 0);
});
