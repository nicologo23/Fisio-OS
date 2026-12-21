// Anotaciones del calendario SIN GUARDAR (ajustes finales del PR #74, v-81): el borrador no se pierde nunca sin avisar, y el calendario sigue pegado arriba mientras se escribe (solo se suelta al editar una sesión).
// Código: js/04n-entrenamiento-ui.js (estado por paciente, borrador, entAntes, entVuelve, entTrasEditar, entEntra, entNotaDy/entNotaVisible), js/04m-calendario.js, css/app.css.
// Cubre: crear una sesión (editor de Rutinas) y guardarla o cancelarla, editar una sesión (misma fecha o cambiándola) y guardarla o cancelarla, cambiar de fecha (con y sin cambios, mismo día, «Hoy»),
// cambiar de pestaña, de paciente, salir de la ficha y volver, el enlace «ver calendario» del Resumen, que la sincronización reconstruya los datos, los gestos de deslizar (sin avisos ni cambios), y el calendario fijo
// (estados con y sin «lock», reserva de espacio para el teclado, ajuste para que el cuadro y sus botones no queden tapados). Datos FICTICIOS.
// Se prueba con jsdom (no hay teclado ni diseño real): el comportamiento en iPhone/iPad reales se comprueba a mano (docs/guia-pruebas-manuales.md).
process.env.TZ = 'Europe/Madrid';
const { open } = require('./lib.js');
// visualViewport simulado ANTES de cargar la app (jsdom no lo trae): la app registra su escucha al cargar
const H0 = open({ before: w => { w.visualViewport = { offsetTop: 0, height: 500, scale: 1, escuchas: {}, addEventListener(t, f) { (this.escuchas[t] = this.escuchas[t] || []).push(f); } }; } });
H0.run(async ({ w, d, clk, tab, T, errs }) => {
  const ev = c => w.eval(c), J = JSON.stringify;
  const q = s => d.querySelector(s), qa = s => [...d.querySelectorAll(s)];
  const ids = ev('all().filter(e=>!isoOf(e)).slice(0,6).map(e=>e.id)'), HOY = ev('today()');
  const it = (e, o) => Object.assign({ e, sets: 3, reps: '10', hold: '', rest: '', load: '', note: '' }, o || {});
  const plan = (id, date, name, n) => ({ id, date, name, note: '', items: Array.from({ length: n || 1 }, (_, i) => it(ids[i % 6])) });
  const inp = (s, v) => { const e = q(s); e.value = v; e.dispatchEvent(new w.Event('input', { bubbles: true })); };
  const pac = id => ev(`st.clients.find(x=>x.id=='${id}')`);
  const sel = () => ev('entSel()'), borr = () => { const n = ev('entEstado(cc()).nota'); return n ? { f: n.f, text: n.text } : null; };
  const conf = () => w.__confirms.length, sinConf = () => { w.__confirms.length = 0; w.__ok = true; };
  const nav = n => clk(`[data-a=calnav][data-d="${n}"]`);
  const flushIdb = () => ev('Datos.vaciar()');
  const ir = f => { ev(`(()=>{const e=entEstado(cc());e.sel=${J(f)}==today()?'':${J(f)};e.mes=false;e.mv='';e.nota=null;e.mn='';e.arm='';e.dmn=false;e.todo=false})()`); ev('render()'); };
  const escribe = (f, texto) => { ir(f); clk('#ent-dia [data-a=entnota]'); inp('#entnt', texto); };   // abre el cuadro en esa fecha y escribe SIN guardar
  const hay = texto => !!q('#entnt') && q('#entnt').value == texto;
  const fija = () => { const c = q('.cal').classList; return !c.contains('lock') && !c.contains('nofija'); };
  const entra = id => { tab('cli'); clk(`#plist [data-a=selc][data-id=${id}]`); clk('[data-a=ptab][data-v=ej]'); };
  ev('CAL_T=0');
  const P1 = [plan('s1', '2026-12-15', 'Una sola', 2), plan('s2', '2026-12-16', 'Del dieciséis')];
  ev(`(()=>{st.routines=[];st.clients=[{id:'ca',name:'Paciente Ficticio C',notes:'',cases:[],weeks:[],plans:${J(P1)}},{id:'cb',name:'Paciente Ficticio D',notes:'',cases:[],weeks:[],plans:[${J(plan('b1', '2026-12-16', 'De D'))}]}];st.cc='ca';save();render()})()`);
  entra('ca');

  // ============ A. Crear una sesión (el escenario del fallo) ============
  escribe('2026-12-15', 'Borrador sin guardar');
  T('A · punto de partida: cuadro abierto con texto sin guardar, nada guardado y calendario en esa fecha', hay('Borrador sin guardar') && sel() == '2026-12-15' && !(pac('ca').notasdia || []).length && J(borr()) == J({ f: '2026-12-15', text: 'Borrador sin guardar' }));
  sinConf(); clk('#ent-dia [data-a=entnueva]');
  T('A · «Añadir sesión» abre el editor general de Rutinas (el borrador queda en memoria)', ev('tab') == 'rut' && ev('SES') !== null && J(borr()) == J({ f: '2026-12-15', text: 'Borrador sin guardar' }));
  clk('[data-a=sesno]');
  T('A · cancelar la sesión y volver: el cuadro SIGUE abierto con lo escrito, en la misma fecha y sin preguntar nada', ev('tab') == 'cli' && ev('ptab') == 'ej' && hay('Borrador sin guardar') && sel() == '2026-12-15' && conf() == 0);
  T('A · y lo escrito sigue sin guardarse como anotación', !(pac('ca').notasdia || []).length && !q('.ent-nb'));
  const nPl = pac('ca').plans.length;
  clk('#ent-dia [data-a=entnueva]'); ev(`blAnade(cur(),${J(ids[0])},'')`); ev('render()'); inp('#rn', 'Sesión nueva'); clk('[data-a=sesok]');
  T('A · guardar la sesión nueva también conserva el borrador (y la sesión creada aparece abierta en esa fecha)', pac('ca').plans.length == nPl + 1 && hay('Borrador sin guardar') && sel() == '2026-12-15' && !!q('.ent-s.open') && conf() == 0);
  // con una anotación ya guardada que se está editando
  ev("entNotaPon(st.clients[0],'2026-12-15','Original');save()"); ir('2026-12-15'); clk('.ent-nb'); inp('#entnt', 'Original (cambiada)');
  clk('#ent-dia [data-a=entnueva]'); clk('[data-a=sesno]');
  T('A · editando una anotación ya guardada: tras volver del editor de Rutinas sigue la versión cambiada y la guardada no se toca', hay('Original (cambiada)') && pac('ca').notasdia[0].text == 'Original' && conf() == 0);
  clk('[data-a=entnotano]'); T('A · (limpieza) cancelar descarta el borrador con aviso', conf() == 1 && !q('#entnt') && !borr()); sinConf();

  // ============ B. Editar una sesión ============
  escribe('2026-12-15', 'Otro borrador'); ev("entEstado(cc()).abre['p:s1']=true"); ev('render()');
  clk('[id="ent-p-s1"] [data-a=entedit]');
  T('B · mientras se edita una sesión el calendario se apaga y se suelta (lock), y el borrador sigue a la vista', !!q('.cal.lock') && hay('Otro borrador') && !!ev('aed'));
  ev("aed.draft.name='Una sola (editada)'"); clk('[data-a=aesave]');
  T('B · guardar la edición conserva el borrador, la fecha y el texto', hay('Otro borrador') && sel() == '2026-12-15' && pac('ca').plans.find(p => p.id == 's1').name == 'Una sola (editada)' && conf() == 0);
  T('B · y el calendario VUELVE a quedar fijo al guardar', fija() && !!q('.cal') && !q('.cal.lock'));
  clk('[id="ent-p-s1"] [data-a=entedit]'); T('B · (otra vez) al editar se apaga', !!q('.cal.lock')); clk('[data-a=aecancel]');
  T('B · cancelar la edición conserva el borrador (sin preguntar nada, no había cambios) y el calendario vuelve a quedar fijo', hay('Otro borrador') && sel() == '2026-12-15' && fija() && conf() == 0);
  // la sesión cambia de fecha al guardarla: el calendario NO se va (se perdería de vista el cuadro)
  clk('[id="ent-p-s1"] [data-a=entedit]'); ev("aed.draft.date='2026-12-18'"); clk('[data-a=aesave]');
  T('B · si al editar la sesión cambia de fecha y hay una anotación sin guardar, el calendario se queda en la fecha de la anotación con su texto', sel() == '2026-12-15' && hay('Otro borrador') && conf() == 0 && pac('ca').plans.find(p => p.id == 's1').date == '2026-12-18');
  T('B · y se avisa de dónde ha quedado la sesión', /Cambios guardados/.test(q('#msg').textContent) && /18/.test(q('#msg').textContent));
  w.__ok = true; ev("calIr('ent','2026-12-18')");
  T('B · al ir a esa fecha (con aviso de descartar el texto) la sesión editada está ahí, abierta', sel() == '2026-12-18' && conf() == 1 && !q('#entnt') && !!q('[id="ent-p-s1"].open')); sinConf();
  // sin anotación pendiente (o sin cambios) todo sigue como antes: el calendario va a la fecha de la sesión editada
  ir('2026-12-18'); clk('#ent-dia [data-a=entnota]'); ev("entEstado(cc()).abre['p:s1']=true"); ev('render()'); clk('[id="ent-p-s1"] [data-a=entedit]'); ev("aed.draft.date='2026-12-19'"); clk('[data-a=aesave]');
  T('B · con el cuadro abierto pero SIN cambios, el calendario sigue a la sesión como siempre (y el cuadro vacío se cierra sin avisar)', sel() == '2026-12-19' && !q('#entnt') && !borr() && conf() == 0 && !!q('[id="ent-p-s1"].open'));
  ev("(()=>{const p=st.clients[0].plans.find(x=>x.id=='s1');p.date='2026-12-15';p.name='Una sola';save()})()");

  // ============ C. Cambiar de fecha ============
  escribe('2026-12-15', 'Cambio sin guardar'); sinConf();
  clk('[data-a=calsel][data-f="2026-12-15"]');
  T('C · pulsar el día que ya está elegido no pregunta ni descarta nada', conf() == 0 && hay('Cambio sin guardar') && sel() == '2026-12-15');
  w.__ok = false; nav(1);
  T('C · con texto sin guardar, cambiar de fecha pregunta; si se dice que no, se queda en la fecha, con el cuadro y el texto', conf() == 1 && sel() == '2026-12-15' && hay('Cambio sin guardar') && J(borr()) == J({ f: '2026-12-15', text: 'Cambio sin guardar' }));
  w.__ok = true; nav(1);
  T('C · si se dice que sí, cambia de fecha y descarta SOLO el borrador', conf() == 2 && sel() == '2026-12-16' && !q('#entnt') && !borr() && !(pac('ca').notasdia || []).some(n => n.date == '2026-12-15' && /Cambio/.test(n.text)));
  sinConf(); ir('2026-12-15'); clk('#ent-dia [data-a=entnota]'); nav(1);
  T('C · con el cuadro abierto SIN cambios, cambiar de fecha no pregunta y lo cierra', conf() == 0 && sel() == '2026-12-16' && !q('#entnt'));
  escribe('2026-12-15', 'Texto'); w.__ok = false; sinConf(); w.__ok = false; clk('.cal-h .cal-hoy');
  T('C · «Hoy» respeta lo mismo: con texto sin guardar pregunta y, si no, se queda donde estaba', (HOY == '2026-12-15' ? conf() == 0 : conf() == 1 && sel() == '2026-12-15') && hay('Texto'));
  sinConf(); ir('2026-12-15');

  // ============ D. Cambiar de pestaña, de paciente o salir de la ficha ============
  escribe('2026-12-15', 'No me pierdas'); sinConf();
  clk('[data-a=ptab][data-v=res]'); clk('[data-a=ptab][data-v=ej]');
  T('D · cambiar de subpestaña de la ficha y volver conserva el cuadro con el texto', hay('No me pierdas') && sel() == '2026-12-15' && conf() == 0);
  tab('hoy'); entra('ca');
  T('D · salir de la ficha (otra pantalla) y volver a abrir al mismo paciente: la ficha se abre en la fecha de la anotación con el cuadro y el texto', hay('No me pierdas') && sel() == '2026-12-15' && conf() == 0);
  entra('cb');
  T('D · cambiar de paciente: el otro paciente empieza en hoy, sin cuadro ni texto ajeno', sel() == HOY && !q('#entnt') && !borr() && conf() == 0);
  entra('ca');
  T('D · y al volver al primero sigue su borrador (cada paciente conserva el suyo)', hay('No me pierdas') && sel() == '2026-12-15' && conf() == 0);
  // escribir en otro paciente a la vez
  entra('cb'); escribe('2026-12-16', 'Del otro'); entra('ca');
  T('D · cada paciente tiene su propio borrador, sin mezclarse', hay('No me pierdas') && J(borr()) == J({ f: '2026-12-15', text: 'No me pierdas' }));
  entra('cb'); T('D · … ni el de uno aparece en el otro', hay('Del otro') && sel() == '2026-12-16');
  clk('[data-a=entnotano]'); sinConf(); entra('ca');
  // sin cambios: nada que conservar (la ficha empieza en hoy como siempre)
  ir('2026-12-15'); clk('#ent-dia [data-a=entnota]'); tab('hoy'); entra('ca');
  T('D · con el cuadro abierto SIN cambios no se conserva nada: la ficha se abre en hoy, sin cuadro y sin preguntar', sel() == HOY && !q('#entnt') && !borr() && conf() == 0);
  // varias salidas seguidas
  escribe('2026-12-15', 'Texto largo\ncon dos líneas'); tab('grp'); tab('cli'); tab('hoy'); entra('ca');
  T('D · tras pasar por varias pantallas el texto sigue completo (con sus saltos de línea)', (ev('entEstado(cc()).nota') || {}).text == 'Texto largo\ncon dos líneas' && !!q('#entnt') && q('#entnt').value == 'Texto largo\ncon dos líneas' && conf() == 0);

  // ============ E. «Ver calendario» del Resumen ============
  ir('2026-12-15'); clk('#ent-dia [data-a=entnota]'); inp('#entnt', 'Antes de ir al Resumen'); clk('[data-a=ptab][data-v=res]');
  const ver = q('[data-a=entver]');
  T('E · el Resumen ofrece «ver calendario» (punto de partida)', !!ver && ver.dataset.f == HOY && ev('ptab') == 'res');
  if (HOY != '2026-12-15' && ver) {
    w.__ok = false; sinConf(); w.__ok = false; ver.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
    T('E · con texto sin guardar en OTRA fecha pregunta antes de ir; si se dice que no, no se mueve nada y el borrador sigue', conf() == 1 && ev('ptab') == 'res' && J(borr()) == J({ f: '2026-12-15', text: 'Antes de ir al Resumen' }));
    w.__ok = true; q('[data-a=entver]').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
    T('E · si se dice que sí, va a esa fecha y se descarta solo el borrador', ev('ptab') == 'ej' && sel() == HOY && !borr() && !q('#entnt'));
  }
  sinConf(); ev('entEntra(cc())'); ir(HOY); clk('#ent-dia [data-a=entnota]'); inp('#entnt', 'En la misma fecha'); clk('[data-a=ptab][data-v=res]'); q('[data-a=entver]').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  T('E · si la fecha pedida es la de la anotación, no pregunta y el cuadro sigue abierto con el texto', conf() == 0 && ev('ptab') == 'ej' && hay('En la misma fecha'));
  clk('[data-a=entnotano]'); sinConf();

  // ============ F. La sincronización reconstruye los datos ============
  escribe('2026-12-15', 'Texto A'); const antes = pac('ca');
  ev('Datos.fusionar(st,[])'); ev('render()');
  T('F · (punto de partida) tras una mezcla de datos de otro dispositivo los pacientes son objetos nuevos', pac('ca') !== antes && !!pac('ca'));
  T('F · el cuadro sigue abierto, en la misma fecha y con el texto', hay('Texto A') && sel() == '2026-12-15');
  inp('#entnt', 'Texto A y más'); T('F · y lo que se escribe después sigue guardándose en el borrador', J(borr()) == J({ f: '2026-12-15', text: 'Texto A y más' }));
  ev('Datos.fusionar(st,[])'); ev('render()'); clk('[data-a=entnotaok]');
  T('F · guardar tras otra mezcla guarda lo último que se escribió', pac('ca').notasdia.some(n => n.date == '2026-12-15' && n.text == 'Texto A y más') && !q('#entnt') && !borr());

  // ============ G. Gestos de deslizar (11b-gestos.js sin tocar) ============
  ir('2026-12-15'); clk('#ent-dia [data-a=entnota]'); inp('#entnt', 'Mientras deslizo'); sinConf();
  const PT = ev('PTABS.map(x=>x[0])'), i0 = PT.indexOf('ej');
  const prev = ev(`(()=>{const n=gsVecinoDOM('[data-a=ptab][data-v="${PT[i0 + 1]}"]','sub');return !!n})()`);
  T('G · preparar la vista previa de la pantalla vecina (al empezar a deslizar) no pregunta nada ni toca el borrador, la fecha ni la pestaña', prev && conf() == 0 && ev('ptab') == 'ej' && J(borr()) == J({ f: '2026-12-15', text: 'Mientras deslizo' }) && hay('Mientras deslizo'));
  ev("gsAccion(1,'sub')");
  T('G · completar el gesto hacia la siguiente subpestaña no pregunta y deja el borrador', ev('ptab') == PT[i0 + 1] && conf() == 0 && J(borr()) == J({ f: '2026-12-15', text: 'Mientras deslizo' }));
  ev("gsAccion(-1,'sub')");
  T('G · y el gesto contrario devuelve el cuadro con el texto', ev('ptab') == 'ej' && hay('Mientras deslizo') && conf() == 0);
  ev("gsAccion(-1,'sub')"); ev("gsAccion(-1,'sub')"); ev("gsAccion(-1,'sub')");
  T('G · saliendo de Ejercicio con varios gestos seguidos el borrador sigue guardado y no se pregunta nada', ev('ptab') != 'ej' && J(borr()) == J({ f: '2026-12-15', text: 'Mientras deslizo' }) && conf() == 0);
  entra('ca'); T('G · y al volver a la ficha se recupera', hay('Mientras deslizo'));
  T('G · la franja de días y el panel mensual siguen aislados de los gestos generales (data-noswipe)', !!q('.cal-row[data-noswipe]'));
  clk('[data-a=entnotano]'); sinConf();

  // ============ H. El calendario sigue fijo salvo al editar una sesión ============
  const css = [...d.querySelectorAll('style')].map(x => x.textContent).join('');
  T('H · el CSS solo suelta el calendario con «lock» (editar una sesión): ya no existe «nofija»', /\.cal\.lock\{position:static\}/.test(css) && !/nofija/.test(css) && /\.cal\{[^}]*position:sticky[^}]*top:var\(--sat\)/.test(css));
  T('H · el componente ya no tiene la opción «suelta» ni calClases (solo «bloqueado» suelta el calendario)', ev("typeof calClases") == 'undefined' && !/suelta/.test(ev('calHTML.toString()')) && !/suelta/.test(ev('String(CAL_USOS.ent.suelta)')) );
  ir('2026-12-15');
  T('H · consultar (sin abrir nada): fijo', fija());
  ev("entEstado(cc()).abre['p:s1']=true"); ev('render()'); T('H · desplegar una sesión: fijo', fija() && !!q('.ent-s.open'));
  ev("entEstado(cc()).abre['p:s1']=false"); ev('render()');
  clk('#ent-dia [data-a=entnota]'); T('H · crear una anotación: fijo (sin «lock» ni «nofija») y con la marca de «escribiendo»', fija() && !!q('.ent.escribe') && !!q('#entnt'));
  inp('#entnt', 'Fija'); T('H · escribir: sigue fijo', fija());
  nav(-1); T('H · navegar entre fechas mientras se escribe: sigue fijo y el calendario sigue usable (no hay «lock»)', fija() && !q('.cal.lock'));
  ir('2026-12-15'); clk('#ent-dia [data-a=entnota]'); inp('#entnt', 'X'); clk('[data-a=entnotaok]');
  T('H · guardar: fijo y sin la marca de «escribiendo»', fija() && !q('.ent.escribe') && !q('#entnt'));
  clk('.ent-nb'); T('H · editar una anotación existente: fijo, con la marca', fija() && !!q('.ent.escribe') && q('#entnt').value == 'X');
  clk('[data-a=entnotano]'); T('H · cancelar: fijo y sin la marca', fija() && !q('.ent.escribe'));
  clk('.ent-nb'); clk('[data-a=entnotadel]'); clk('[data-a=entnotadel]'); T('H · eliminar: fijo y sin la marca', fija() && !q('.ent.escribe') && !q('.ent-nb'));
  ev("entEstado(cc()).abre['p:s1']=true"); ev('render()'); clk('[id="ent-p-s1"] [data-a=entedit]');
  T('H · SOLO al editar una sesión se suelta (lock) y está apagado', !!q('.cal.lock') && q('.cal.lock').getAttribute('aria-disabled') == 'true');
  clk('[data-a=aecancel]'); T('H · y al cancelar vuelve a quedar fijo, solo', fija() && !q('.cal.lock') && !q('.cal').hasAttribute('aria-disabled'));
  clk('#ent-dia [data-a=entnota]'); clk('[id="ent-p-s1"] [data-a=entedit]'); T('H · con un cuadro abierto Y una sesión en edición: «lock»', !!q('.cal.lock') && !!q('.ent.escribe')); ev("aed.draft.name='Una sola'"); clk('[data-a=aesave]');
  T('H · guardar la sesión devuelve el calendario fijo con el cuadro aún abierto', fija() && !!q('.ent.escribe')); clk('[data-a=entnotano]');
  // reserva de espacio para el teclado y aviso en pantallas muy bajas (solo táctil)
  T('H · hay reserva de espacio al final mientras se escribe (para poder subir el cuadro sobre el teclado), solo en pantallas táctiles', /@media \(hover:none\) and \(pointer:coarse\)\{[^@]*\.ent\.escribe\{padding-bottom:max\(45vh,300px\)\}/.test(css));
  T('H · en pantallas táctiles MUY bajas (iPhone en horizontal) no cabe calendario fijo + cuadro + teclado: ahí y solo mientras se escribe se suelta', /@media \(hover:none\) and \(pointer:coarse\) and \(max-height:480px\)\{\.ent\.escribe \.cal\{position:static\}\}/.test(css));
  T('H · el cuadro de texto pide que, al enfocarlo, quede por debajo del calendario fijo (scroll-margin-top)', /\.ent-ne textarea\{[^}]*scroll-margin-top:/.test(css));
  T('H · la franja sigue sin llevar nada que la saque de su sitio (no hay «transform» fijo en .cal)', !/\.cal\{[^}]*transform/.test(css));

  // ============ I. Que el teclado no tape el cuadro ni sus botones ============
  const dy = (r, a, b, m) => ev(`entNotaDy(${J(r)},${a},${b},${m === undefined ? 'undefined' : m})`);
  const R = (top, bottom) => ({ top, bottom });
  T('I · entNotaDy: si el cuadro se ve entero entre el calendario y el teclado no se mueve nada (así no hay saltos)', dy(R(300, 480), 190, 520) === 0 && dy(R(198, 520 - 8), 190, 520) === 0);
  T('I · entNotaDy: con los botones bajo el teclado se baja la página lo justo para verlos', dy(R(300, 560), 190, 500) === 68);
  T('I · entNotaDy: con el principio del cuadro tapado por el calendario fijo se sube la página lo justo (negativo)', dy(R(150, 330), 190, 520) === -48);
  T('I · entNotaDy: si no cabe todo, manda el principio del cuadro (el campo) y los botones quedan al alcance del desplazamiento', dy(R(300, 700), 190, 500) === 102);
  T('I · entNotaDy: nunca deja el principio del cuadro por encima del calendario fijo', [[R(300, 700), 190, 500], [R(260, 900), 190, 400], [R(214, 800), 190, 450]].every(([r, a, b]) => r.top - dy(r, a, b) >= a + 8 - 0.001));
  T('I · entNotaDy: diferencias de 1 px o menos no mueven nada', dy(R(197.5, 400), 190, 520) === 0 && dy(R(300, 512.8), 190, 520) === 0);
  // entNotaVisible con un teclado simulado
  const pasos = []; w.scrollBy = (x, y) => pasos.push(y); const vv = w.visualViewport, espera = ms => new Promise(r => setTimeout(r, ms));
  ir('2026-12-15'); clk('#ent-dia [data-a=entnota]'); const ta = q('#entnt'), tarj = q('.ent-ne'), cal = q('.cal');
  const rc = (top, bottom) => ({ top, bottom, left: 0, right: 320, width: 320, height: bottom - top });
  tarj.getBoundingClientRect = () => rc(300, 560); cal.getBoundingClientRect = () => rc(0, 190); w.getComputedStyle = () => ({ position: 'sticky', top: '0px' });   // la franja ya pegada arriba (top 0, 190 px de alto)
  vv.offsetTop = 0; vv.height = 500;
  ta.focus(); pasos.length = 0; ev('entNotaVisible()');
  T('I · con el teclado abierto y el cuadro tapado, la página baja lo justo', J(pasos) == J([68]));
  tarj.getBoundingClientRect = () => rc(300, 480); pasos.length = 0; ev('entNotaVisible()');
  T('I · y con el cuadro ya visible no hace nada', pasos.length == 0);
  tarj.getBoundingClientRect = () => rc(120, 300); pasos.length = 0; ev('entNotaVisible()');
  T('I · con el cuadro bajo el calendario fijo, la página sube para que se vea', J(pasos) == J([-78]));
  vv.offsetTop = 40; tarj.getBoundingClientRect = () => rc(300, 560); pasos.length = 0; ev('entNotaVisible()');
  T('I · si la zona visible se ha desplazado (offsetTop) el límite de abajo la acompaña', J(pasos) == J([28]));
  vv.offsetTop = 0;
  // la franja AÚN no está pegada (la página está arriba del todo): al desplazar la página sube junto con el cuadro, así que el límite de arriba es donde quedará pegada, no donde está ahora
  cal.getBoundingClientRect = () => rc(250, 440); tarj.getBoundingClientRect = () => rc(500, 700); pasos.length = 0; ev('entNotaVisible()');
  T('I · con la franja aún sin pegar arriba (página arriba del todo) el cuadro sube entero sobre el teclado, sin quedarse a medias', J(pasos) == J([208]));
  cal.getBoundingClientRect = () => rc(47, 237); w.getComputedStyle = () => ({ position: 'sticky', top: '47px' }); tarj.getBoundingClientRect = () => rc(300, 560); pasos.length = 0; ev('entNotaVisible()');
  T('I · con zona segura arriba (top: 47px) el límite es esa distancia más el alto de la franja', J(pasos) == J([55]));
  cal.getBoundingClientRect = () => rc(0, 190);
  w.getComputedStyle = () => ({ position: 'static', top: '0px' }); tarj.getBoundingClientRect = () => rc(120, 300); pasos.length = 0; ev('entNotaVisible()');
  T('I · si el calendario no está fijo (editando una sesión o pantalla muy baja) no cuenta como obstáculo', pasos.length == 0);
  w.getComputedStyle = () => ({ position: 'sticky', top: '0px' }); tarj.getBoundingClientRect = () => rc(300, 560); ta.blur(); pasos.length = 0; ev('entNotaVisible()');
  T('I · si no se está escribiendo (campo sin foco) no toca el desplazamiento', pasos.length == 0);
  // escuchas: al enfocar el cuadro y al cambiar la zona visible (teclado) se vuelve a comprobar
  ta.focus(); pasos.length = 0; ta.dispatchEvent(new w.Event('focusin', { bubbles: true })); await espera(700);
  T('I · al enfocar el cuadro se comprueba (con el teclado ya desplegado) y se corrige', pasos.length >= 1 && pasos.every(y => y == 68));
  pasos.length = 0; vv.height = 450; (vv.escuchas.resize || []).forEach(f => f()); await espera(300);
  T('I · y al cambiar la zona visible (teclado que sube o baja, giro) también', (vv.escuchas.resize || []).length >= 1 && pasos.length >= 1 && pasos.every(y => y == 102));   // (sobraría 118, pero el principio del cuadro no puede quedar bajo el calendario: manda el tope de 102)
  vv.height = 500;
  Object.defineProperty(w, 'visualViewport', { configurable: true, value: undefined }); pasos.length = 0; ev('entNotaVisible()');
  T('I · sin visualViewport (navegadores antiguos) usa la altura de la ventana y no falla', errs.length == 0);
  Object.defineProperty(w, 'visualViewport', { configurable: true, value: vv });
  clk('[data-a=entnotano]');

  // ============ J. Lo demás sigue igual ============
  sinConf(); escribe('2026-12-15', 'Guardo este'); clk('[data-a=entnotaok]');
  T('J · guardar, cancelar y eliminar siguen funcionando y vacían el borrador', !borr() && pac('ca').notasdia.some(n => n.date == '2026-12-15' && n.text == 'Guardo este') && conf() == 0);
  clk('.ent-nb'); inp('#entnt', 'Guardo este (2)'); clk('[data-a=entnotano]'); T('J · cancelar con cambios pregunta', conf() == 1 && !borr()); sinConf();
  ev('entEntra(cc())'); T('J · (sin borrador) reabrir la ficha empieza en hoy', sel() == HOY);
  escribe('2026-12-15', 'SOLO-BORRADOR-123'); await flushIdb();
  T('J · el borrador vive solo en memoria: no está en los datos, ni en los registros que se sincronizan, ni en el almacenamiento local', !ev('JSON.stringify(st)').includes('SOLO-BORRADOR-123') && !ev("[...Datos.aplanar(st).values()].map(r=>JSON.stringify(r)).join('')").includes('SOLO-BORRADOR-123') && !J(Object.entries(w.localStorage)).includes('SOLO-BORRADOR-123'));
  clk('[data-a=entnotano]'); sinConf();
  T('J · ni errores de JavaScript', errs.length == 0);
});
