// Entrenamiento del paciente (PR 5A, rediseñado el 21/12/2026: js/04l-entrenamiento.js, js/04m-calendario.js, js/04n-entrenamiento-ui.js): sesiones fechadas, pestaña Ejercicio = calendario + contenido de la fecha elegida,
// varias sesiones por día (una sola = abierta; varias = cerradas), independencia, edición, «Añadir sesión» con el editor general de Rutinas (paciente y fecha puestos), Progreso (sin futuras), Informes por fecha real y PDF de la semana.
// El calendario en sí (cinco días, flechas, vista mensual, puntos, deslizar) y las anotaciones están en tests/calendario.js. Pacientes y fechas FICTICIOS (relativos a hoy salvo los de Informes).
const { open } = require('./lib.js');
const H = open({ jspdf: true });
H.run(async ({ w, d, clk, set, tab, T, S, flush, errs }) => {
  const ev = c => w.eval(c), J = JSON.stringify, cp = o => JSON.parse(JSON.stringify(o));
  const ids = ev('all().filter(e=>!isoOf(e)).slice(0,6).map(e=>e.id)'), HOY = ev('today()'), suma = (f, n) => ev(`entSuma('${f}',${n})`);
  const it = (e, o) => Object.assign({ e, sets: 3, reps: '10', hold: '', rest: '', load: '', note: '' }, o || {});
  const app = () => d.getElementById('app').textContent, q = s => d.querySelector(s), qa = s => [...d.querySelectorAll(s)];
  const LUN = ev('entLunes(today())'), D1 = suma(LUN, 1), D2 = suma(LUN, 2);
  const change = (sel, v) => { const e = q(sel); e.value = v; e.dispatchEvent(new w.Event('change', { bubbles: true })); };
  const inp = (sel, v) => { const e = q(sel); e.value = v; e.dispatchEvent(new w.Event('input', { bubbles: true })); };
  const pac = () => ev('st.clients.find(x=>x.id=="pa")');
  // ir a una fecha (como si se eligiera en el calendario) y abrir/cerrar sesiones a mano
  const irA = f => { ev(`(()=>{const e=entEstado(cc());e.sel=${J(f)}==today()?'':${J(f)};e.mes=false;e.nota=null;e.mn='';e.arm='';e.dmn=false;e.todo=false})()`); ev('render()'); };
  const abre = (id, v) => ev(`entEstado(cc()).abre[${J(id)}]=${v === undefined ? 'true' : v}`);
  const vis = () => qa('.cal-c:not([aria-hidden])').map(x => x.dataset.f);
  const NOM = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'], MESN = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const larga = f => { const [y, m, dd] = f.split('-').map(Number); return NOM[(new Date(Date.UTC(y, m - 1, dd)).getUTCDay() + 6) % 7] + ', ' + dd + ' de ' + MESN[m - 1]; };
  // Paciente ficticio con rutinas asignadas, un plan semanal antiguo (sin fecha de inicio) y rutinas para la biblioteca
  ev(`(()=>{const it=${it.toString()};const ids=${J(ids)};
    st.routines=[{id:'r1',name:'Fuerza tren inferior',items:[it(ids[0],{sets:4,load:'40 kg'}),it(ids[1])]},{id:'r2',name:'Movilidad',items:[it(ids[2],{sets:2})]}];st.active='r1';
    st.clients=[{id:'pa',name:'Paciente Ficticio A',notes:'',cases:[],plans:[
      {id:'q3',date:'${suma(LUN, 2)}',name:'Sentadilla S3',note:'',items:[it(ids[0],{sets:'3',reps:'8',load:'60 kg'})]},
      {id:'q2',date:'${suma(LUN, -5)}',name:'Sentadilla S2',note:'',items:[it(ids[0],{sets:'3',reps:'10',load:'50 kg'})]},
      {id:'q1',date:'${suma(LUN, -12)}',name:'Sentadilla S1',note:'',items:[it(ids[0],{sets:'3',reps:'10',load:'40 kg'})]}],
      weeks:[{id:'wv',date:'${suma(LUN, -10)}',name:'Plan antiguo',note:'',days:['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'].map((x,i)=>({day:x,name:i==0?'Fuerza A':i==2?'Fuerza B':'',items:i==0||i==2?[it(ids[1])]:[]}))},
        {id:'wc',date:'${LUN}',start:'${LUN}',name:'Plan actual',note:'',days:['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'].map((x,i)=>({day:x,name:i==2?'Fuerza C':'',items:i==2?[it(ids[2])]:[]}))}]},
      {id:'pb',name:'Paciente Ficticio B',notes:'',cases:[],plans:[],weeks:[]}];st.cc='pa';save();render()})()`);
  const ses = () => ev(`entSesiones(st.clients[0]).map(s=>s.id)`);

  // ============ 1. Fechas y entrada en la pestaña ============
  T('1 · la semana empieza en lunes y termina en domingo (siete días consecutivos)', (() => { const W = ev(`entSemana(st.clients[0],'${HOY}')`); return W.length == 7 && W[0].fecha == LUN && W[0].dow == 0 && W[6].dow == 6 && W[6].fecha == suma(LUN, 6); })());
  T('1 · semana dentro de un mes: «21–27 dic»', J(ev("entEtiqueta('2026-12-21')")) == J({ txt: '21–27 dic', anio: '2026' }));
  T('1 · semana que cruza de mes: «30 nov – 6 dic»', ev("entEtiqueta('2026-11-30').txt") == '30 nov – 6 dic');
  T('1 · semana que cruza de año: «28 dic – 3 ene» con «2026 – 2027»', J(ev("entEtiqueta('2026-12-28')")) == J({ txt: '28 dic – 3 ene', anio: '2026 – 2027' }) && ev("entLunes('2027-01-01')") == '2026-12-28');
  T('1 · años bisiestos y fin de mes (29 feb 2028; 6 días antes del lunes 6 mar)', ev("entSuma('2028-02-28',1)") == '2028-02-29' && ev("entLunes('2028-03-05')") == '2028-02-28' && ev("entSuma('2028-02-28',7)") == '2028-03-06');
  T('1 · sumar días ida y vuelta vuelve a la misma fecha (sin saltos de hora de verano)', ev("(()=>{let f='2026-10-19';for(let i=0;i<10;i++)f=entSuma(f,7);for(let i=0;i<10;i++)f=entSuma(f,-7);return f})()") == '2026-10-19' && ev("entSuma('2026-03-23',7)") == '2026-03-30');
  tab('cli'); clk('#plist [data-a=selc][data-id=pa]'); clk('[data-a=ptab][data-v=ej]'); ev('CAL_T=0');
  T('1 · al entrar, el calendario enseña cinco días consecutivos con HOY en el centro y la fecha en texto natural debajo', J(vis()) == J([-2, -1, 0, 1, 2].map(n => suma(HOY, n))) && q('.cal-c.sel').dataset.f == HOY && q('.ent-ti').textContent == larga(HOY) && ev('entSel()') == HOY && ev('ENT.sel') === '');
  const vacio = suma(LUN, 60); irA(vacio);
  T('1 · un día sin nada solo enseña la fecha y una acción discreta para añadir sesión (sin tarjetas vacías ni mensajes)', qa('#ent-dia .ent-s').length == 0 && !q('#ent-dia .ent-nb') && !q('#ent-dia .ent-ne') && !q('#ent-dia .card') && !/no hay|descanso|sin entrenamiento|todavía|aún/i.test(q('#ent-dia').textContent) && !!q('#ent-dia .ent-add[data-a=entnueva]') && q('.ent-ti').textContent.indexOf(',') > 0);
  irA(HOY);

  // ============ 2. Varias sesiones el mismo día, ids y orden ============
  ev(`(()=>{const c=st.clients[0];const it=${it.toString()};c.plans.unshift({id:'q4',date:'${D2}',name:'Readaptación en pista',note:'',cre:'${HOY}',items:[it(${J(ids[3])})]},{id:'q5',date:'${D2}',name:'Movilidad extra',note:'',cre:'${HOY}',items:[it(${J(ids[4])})]});save();render()})()`);
  T('2 · varias sesiones independientes en una misma fecha (rutinas asignadas y plan semanal juntos), cada una con su id', ev(`entDia(st.clients[0],'${D2}').length`) == 4 && new Set(ev(`entDia(st.clients[0],'${D2}').map(s=>s.id)`)).size == 4);
  T('2 · orden por defecto sin orden manual: primero el plan semanal, luego las rutinas por orden de creación', J(ev(`entDia(st.clients[0],'${D2}').map(s=>s.id)`)) == J(['w:wc:2', 'p:q3', 'p:q5', 'p:q4']));
  T('2 · el plan semanal antiguo no se duplica (cada día con contenido, una sola sesión) y respeta la fecha deducida (lunes de su semana)', ses().filter(i => i.startsWith('w:wv:')).length == 2 && ev("entSesiones(st.clients[0]).find(s=>s.id=='w:wv:0').fecha") == ev(`entLunes('${suma(LUN, -10)}')`) && ev("entSesiones(st.clients[0]).find(s=>s.id=='w:wv:0').ded") === true);
  T('2 · los ids son estables (leer dos veces da lo mismo) y no dependen de la posición', J(ses()) == J(ses()));
  const antes = J(cp(pac()));
  ev('entSesiones(st.clients[0]);entSemana(st.clients[0],today());render()');
  T('2 · consultar la planificación no modifica ningún registro', J(cp(pac())) == antes);
  const ord0 = ev(`entDia(st.clients[0],'${D2}').map(s=>s.id)`);
  ev(`entMueve(st.clients[0],${J(ord0[0])},1);save()`);
  const ord1 = ev(`entDia(st.clients[0],'${D2}').map(s=>s.id)`);
  T('2 · subir/bajar una sesión solo cambia el orden dentro de ese día (todas quedan numeradas 0..n-1) y no su contenido', ord1[1] == ord0[0] && ord1[0] == ord0[1] && J(ev(`entDia(st.clients[0],'${D2}').map(s=>s.cont.o)`)) == J([0, 1, 2, 3]) && J(ev("cp=0,st.clients[0].plans.find(p=>p.id=='q3').items")) == J(pac().plans.find(p => p.id == 'q3').items));
  T('2 · no se puede subir la primera ni bajar la última', ev(`entMueve(st.clients[0],entDia(st.clients[0],'${D2}')[0].id,-1)`) === false && ev(`entMueve(st.clients[0],entDia(st.clients[0],'${D2}')[3].id,1)`) === false);
  // tarjetas de sesión
  irA(D2);
  T('2 · el día con cuatro sesiones las enseña TODAS cerradas, cada una con su nombre y «N ejercicios» (sin series ni información secundaria en la cabecera)', qa('#ent-dia .ent-s').length == 4 && qa('#ent-dia .ent-s.open').length == 0 && qa('#ent-dia .ent-sm').every(b => /^.+1 ejercicio$/.test(b.textContent.trim()) && !/serie|programada|deducida|Plan semanal/.test(b.textContent)) && qa('#ent-dia .ent-s .ent-cu').length == 0);
  T('2 · una sesión cerrada solo lleva el indicador de expansión (nada de editar ni más opciones hasta abrirla)', !q('#ent-dia [data-a=entedit]') && !q('#ent-dia [data-a=entmn]') && qa('#ent-dia .ent-cv').length == 4);
  clk('#ent-dia .ent-s .ent-sm');
  T('2 · al abrir una sesión aparece su contenido, con «Editar» y el menú «⋯»; y puede volver a cerrarse', !!q('#ent-dia .ent-s.open .ent-cu') && qa('#ent-dia .ent-s.open').length == 1 && !!q('#ent-dia .ent-s.open [data-a=entedit]') && !!q('#ent-dia .ent-s.open [data-a=entmn]') && (clk('#ent-dia .ent-s.open .ent-sm'), !q('#ent-dia .ent-s.open')));
  clk('#ent-dia .ent-s .ent-sm'); const id1 = q('#ent-dia .ent-s.open').id; ev('render()');
  T('2 · lo que se abre a mano se respeta al repintar la pantalla', q('#ent-dia .ent-s.open') && q('#ent-dia .ent-s.open').id == id1 && qa('#ent-dia .ent-s.open').length == 1);
  irA(suma(LUN, 1)); irA(D2);
  T('2 · y también al ir a otra fecha y volver', !!q('#ent-dia .ent-s.open') && q('#ent-dia .ent-s.open').id == id1);
  // una sola sesión en el día: abierta de inicio, y cerrarla a mano se respeta
  const solo = suma(LUN, -5); irA(solo);
  T('2 · con una sola sesión ese día, se enseña abierta (con cabecera, resumen y contenido)', qa('#ent-dia .ent-s').length == 1 && qa('#ent-dia .ent-s.open').length == 1 && /Sentadilla S2/.test(q('#ent-dia .ent-sm').textContent) && !!q('#ent-dia .ent-s.open .ent-cu'));
  clk('#ent-dia .ent-s.open .ent-sm'); T('2 · si el usuario la cierra, se queda cerrada', !q('#ent-dia .ent-s.open')); clk('#ent-dia .ent-s .ent-sm');
  T('2 · y si la vuelve a abrir, abierta', !!q('#ent-dia .ent-s.open'));
  // menú «⋯» de una sesión
  irA(D2); abre('p:q3'); ev('render()'); const nAntes = ses().length;
  clk('[id="ent-p-q3"] [data-a=entmn]'); T('2 · el menú «⋯» de la sesión trae Subir, Bajar y Eliminar (hay varias sesiones ese día)', !!q('[id="ent-p-q3"] .ent-mn [data-a=entmv][data-d="-1"]') && !!q('[id="ent-p-q3"] .ent-mn [data-a=entmv][data-d="1"]') && !!q('[id="ent-p-q3"] .ent-mn [data-a=entdel]') && ses().length == nAntes);
  clk('[id="ent-p-q3"] .ent-mn [data-a=entmv][data-d="1"]'); T('2 · «Bajar» cambia el orden de esa sesión en el día sin tocar su contenido', ev(`entDia(st.clients[0],'${D2}').map(s=>s.id)`).indexOf('p:q3') == ord1.indexOf('p:q3') + 1 && qa('#ent-dia .ent-s').length == 4);
  clk('[id="ent-p-q3"] [data-a=entmn]'); T('2 · el menú se cierra al volver a pulsar «⋯»', !q('[id="ent-p-q3"] .ent-mn'));

  // ============ 3. Independencia de sesiones y plantillas ============
  const cr = ev(`(()=>{const r=st.routines.find(x=>x.id=='r1');const p=entCrea(st.clients[0],'${suma(LUN, 3)}','Desde plantilla',r);r.items[0].load='99 kg';r.items.push({e:${J(ids[5])},sets:1,reps:'1',hold:'',rest:'',load:'',note:''});r.name='Cambiada';return {id:p.id,load:p.items[0].load,n:p.items.length,name:p.name,cre:p.cre,o:p.o}})()`);
  T('3 · crear una sesión desde una rutina es una copia: cambiar la plantilla después no altera la sesión', cr.load == '40 kg' && cr.n == 2 && cr.name == 'Desde plantilla' && cr.cre == HOY && cr.o === 0);
  T('3 · y cambiar la sesión no altera la plantilla', ev(`(()=>{const p=st.clients[0].plans.find(x=>x.id=='${cr.id}');p.items[0].load='45 kg';return st.routines.find(x=>x.id=='r1').items[0].load})()`) == '99 kg');
  T('3 · eliminar la plantilla no afecta a la sesión ya asignada', ev(`(()=>{const k=st.routines.length;st.routines=st.routines.filter(x=>x.id!='r1');return st.clients[0].plans.some(x=>x.id=='${cr.id}')})()`) === true);
  ev("st.routines.unshift({id:'r1',name:'Fuerza tren inferior',items:[]});st.routines[0].items=[{e:" + J(ids[0]) + ",sets:4,reps:'10',hold:'',rest:'',load:'40 kg',note:''},{e:" + J(ids[1]) + ",sets:3,reps:'10',hold:'',rest:'',load:'',note:''}];save()");
  T('3 · sin referencias compartidas entre pacientes ni con la plantilla (se comprueba con objetos)', ev(`(()=>{const r=st.routines.find(x=>x.id=='r1'),a=st.clients[0],b=st.clients[1];const p1=entCrea(a,'${LUN}','X',r),p2=entCrea(b,'${LUN}','X',r);return p1.items!==r.items&&p1.items[0]!==r.items[0]&&p1.items[0]!==p2.items[0]&&p1!==p2&&p1.id!==p2.id})()`));
  ev("st.clients.forEach(c=>{c.plans=c.plans.filter(p=>p.name!='X')});save()");
  T('3 · una rutina sin ejercicios no crea ninguna sesión', ev(`entCrea(st.clients[1],'${LUN}','Vacía',{items:[]})`) === null && ev("st.clients[1].plans.filter(p=>p.name=='Vacía').length") == 0);
  ev("st.clients[1].plans=[];save()");

  // ============ 4. Edición individual, cargas anteriores y posteriores, cancelación ============
  const carga = id => ev(`st.clients[0].plans.find(p=>p.id=='${id}').items[0].load`);
  const edita = (id, valor, guardar) => {
    const f = ev(`st.clients[0].plans.find(p=>p.id=='${id}').date`); irA(f); abre('p:' + id); ev('render()');
    clk(`.ent-s[id="ent-p-${id}"] [data-a=entedit]`);
    ev(`aed.draft.items[0].load=${J(valor)}`);
    clk(guardar ? '[data-a=aesave]' : '[data-a=aecancel]');
  };
  edita('q3', '65 kg', true); T('4 · semana 3: 60 → 65 kg; las semanas 1 y 2 conservan 40 y 50 kg', carga('q3') == '65 kg' && carga('q2') == '50 kg' && carga('q1') == '40 kg');
  edita('q1', '45 kg', true); T('4 · corregir después la semana 1 a 45 kg no afecta a las semanas 2 y 3', carga('q1') == '45 kg' && carga('q2') == '50 kg' && carga('q3') == '65 kg');
  const ant = J(cp(pac()));
  edita('q2', '999 kg', false); T('4 · cancelar la edición restaura íntegramente el estado anterior', J(cp(pac())) == ant && ev('aed') === null);
  T('4 · se pueden modificar sesiones pasadas, actuales y futuras (la edición abre sobre cualquiera)', ev(`entFutura('${D2}','${HOY}')`) == (D2 > HOY) && carga('q1') == '45 kg');
  // mientras se edita una sesión, el calendario queda apagado (no se cambia de fecha: se perdería el borrador)
  { const f = ev("st.clients[0].plans.find(p=>p.id=='q2').date"); irA(f); abre('p:q2'); ev('render()'); clk('.ent-s[id="ent-p-q2"] [data-a=entedit]');
    const sel0 = ev('entSel()'); clk('[data-a=calnav][data-d="1"]'); clk(`.cal-c[data-f="${suma(f, 1)}"]`);
    T('4 · con el editor abierto, el calendario está apagado y no cambia de fecha (ni pegado arriba)', q('.cal').classList.contains('lock') && ev('entSel()') == sel0 && !!q('.aed')); clk('[data-a=aecancel]');
    T('4 · al cerrar el editor, el calendario vuelve a funcionar', !q('.cal.lock') && (clk('[data-a=calnav][data-d="1"]'), ev('entSel()') == suma(sel0, 1))); }
  // si se guarda con otra fecha, el calendario sigue a la sesión
  { const f3 = ev("st.clients[0].plans.find(p=>p.id=='q3').date"), nf = suma(f3, 9); irA(f3); abre('p:q3'); ev('render()'); clk('.ent-s[id="ent-p-q3"] [data-a=entedit]'); ev(`aed.draft.date=${J(nf)}`); clk('[data-a=aesave]');
    T('4 · al guardar una sesión con otra fecha, el calendario la sigue (selecciona la nueva fecha) y la deja abierta', ev('entSel()') == nf && q('.cal-c.sel').dataset.f == nf && !!q('.ent-s.open[id="ent-p-q3"]') && q('.ent-ti').textContent.startsWith(larga(nf).split(',')[0]));
    ev(`st.clients[0].plans.find(p=>p.id=='q3').date='${f3}';save()`); }
  // un día de plan semanal: se edita ese día y el resto del plan (y su orden manual) queda igual
  irA(ev("entSesiones(st.clients[0]).find(s=>s.id=='w:wv:0').fecha")); abre('w:wv:0'); ev('render()');
  const wAntes = J(cp(pac().weeks[0].days.map(x => x.name)));
  clk('[id="ent-w-wv-0"] [data-a=entedit]'); T('4 · «Editar» en un día de plan semanal abre ese día (y no otro)', ev('aed.k') == 'w' && ev('aed.d') == 0 && !!q('.aed'));
  ev("aed.draft.days[0].items[0].load='70 kg'"); clk('[data-a=aesave]');
  T('4 · guardar el día cambia solo ese día; los demás días y el nombre del plan no cambian', pac().weeks[0].days[0].items[0].load == '70 kg' && J(cp(pac().weeks[0].days.map(x => x.name))) == wAntes && pac().weeks[0].id == 'wv');
  // orden manual de un día de plan semanal sobrevive a guardar el plan
  ev(`entMueve(st.clients[0],'w:wv:2',1);save()`); const oW = pac().weeks[0].days[2].o;
  irA(ev("entSesiones(st.clients[0]).find(s=>s.id=='w:wv:2').fecha")); abre('w:wv:2'); ev('render()');
  clk('[id="ent-w-wv-2"] [data-a=entedit]'); clk('[data-a=aesave]');
  T('4 · guardar el editor de un plan semanal conserva el orden manual de sus días', Number.isFinite(oW) && pac().weeks[0].days[2].o === oW);

  // ============ 5. Eliminar una sesión sin afectar a otras ============
  const n0 = ev(`entDia(st.clients[0],'${D2}').length`), otras = ev(`entDia(st.clients[0],'${D2}').filter(s=>s.id!='p:q5').map(s=>s.id)`);
  ev(`entQuita(st.clients[0],'p:q5');save()`);
  T('5 · eliminar una rutina asignada no afecta a las demás sesiones del mismo día', ev(`entDia(st.clients[0],'${D2}').length`) == n0 - 1 && J(ev(`entDia(st.clients[0],'${D2}').map(s=>s.id)`)) == J(otras));
  const wid = ev(`entSesiones(st.clients[0]).find(s=>s.id=='w:wv:2')`);
  ev(`entQuita(st.clients[0],'w:wv:2');save()`);
  T('5 · eliminar un día de un plan semanal lo deja en descanso (el plan y sus otros días no cambian)', pac().weeks[0].days[2].name == '' && pac().weeks[0].days[2].items.length == 0 && pac().weeks[0].days[2].day == 'Miércoles' && pac().weeks[0].days[0].items.length == 1 && !ses().includes('w:wv:2'));
  irA(D2); abre('p:q4'); ev("entEstado(cc()).mn='p:q4'"); ev('render()');
  clk('[id="ent-p-q4"] [data-a=entdel]'); T('5 · en la pantalla, eliminar (menú «⋯») pide una segunda pulsación', !!q('[id="ent-p-q4"] .ent-mn .danger.arm') && /¿Eliminar\?/.test(q('[id="ent-p-q4"] .ent-mn').textContent) && ses().includes('p:q4'));
  const diaAntes = qa('.cal-c[data-f="' + D2 + '"] .cal-d i').length;
  clk('[id="ent-p-q4"] [data-a=entdel]'); T('5 · y a la segunda se elimina solo esa sesión', !ses().includes('p:q4') && ses().includes('p:q3') && !q('[id="ent-p-q4"]'));
  T('5 · los puntos del calendario se actualizan al eliminar (de 3 puntos, 3 y luego 2 sesiones: ver tests/calendario.js)', qa('.cal-c[data-f="' + D2 + '"] .cal-d i').length == Math.min(3, ev(`entDia(st.clients[0],'${D2}').length`)) && diaAntes >= qa('.cal-c[data-f="' + D2 + '"] .cal-d i').length);

  // ============ 6. Añadir una sesión desde el paciente ============
  ev("(()=>{const e=entEstado(cc());e.abre={};e.arm='';e.mn=''})()");
  const FD = suma(LUN, 4); irA(FD);
  const nPl = pac().plans.length, rutinasAntes = J(cp(ev('st.routines'))), activa = ev('st.active');
  T('6 · «Añadir sesión» está al final de la fecha elegida y no hay paso intermedio («Usar una rutina» / «Nueva rutina» ya no existen)', !!q('#ent-dia .ent-add[data-a=entnueva]') && !q('[data-a=entusar]') && !q('[data-a=entpick]') && !q('[data-a=entadd]') && !/Usar una rutina/.test(app()));
  clk('#ent-dia [data-a=entnueva]');
  T('6 · «Añadir sesión» abre DIRECTAMENTE el editor general de Rutinas con el paciente y la fecha elegida ya puestos', ev('tab') == 'rut' && !!q('.ses-ban') && /Paciente Ficticio A/.test(q('.ses-ban').textContent) && new RegExp(ev(`fmtC('${FD}')`)).test(q('.ses-ban').textContent) && ev('SES.fecha') == FD && ev('SES.cid') == 'pa' && !!q('[data-a=bladd]') && !q('[data-a=delr]') && !q('[data-a=erduprut]'));
  T('6 · el borrador NO está en las rutinas guardadas ni cambia la rutina activa', J(cp(ev('st.routines'))) == rutinasAntes && ev('st.active') == activa && ev('cur()===SES.draft'));
  T('6 · «guardar también como plantilla» está desmarcado por defecto', q('#sesplt') && q('#sesplt').checked === false);
  clk('[data-a=sesno]'); T('6 · cancelar no genera sesiones ni modifica rutinas, y vuelve al mismo paciente y a la misma fecha', pac().plans.length == nPl && J(cp(ev('st.routines'))) == rutinasAntes && ev('tab') == 'cli' && ev('ptab') == 'ej' && ev('entSel()') == FD && q('.cal-c.sel').dataset.f == FD && ev('SES') === null);
  clk('#ent-dia [data-a=entnueva]'); clk('[data-a=sesok]');
  T('6 · guardar sin ejercicios no crea una sesión vacía (se queda editando y avisa)', pac().plans.length == nPl && ev('SES') !== null && ev('tab') == 'rut');
  ev(`blAnade(cur(),${J(ids[0])},'')`); inp('#rn', 'Pliometría en pista'); ev('render()');
  T('6 · se reutiliza el editor de ejercicios (bloques, series, selector integrado) sobre el borrador', !!q('.bli') && ev('cur().items.length') == 1 && ev('cur().name') == 'Pliometría en pista');
  clk('[data-a=sesok]');
  const pn = pac().plans.find(p => p.name == 'Pliometría en pista');
  T('6 · guardar crea la sesión en esa fecha y paciente, vuelve a la misma fecha del paciente y no añade nada a Rutinas', !!pn && pn.date == FD && pn.items.length == 1 && J(cp(ev('st.routines'))) == rutinasAntes && ev('tab') == 'cli' && ev('ptab') == 'ej' && ev('st.cc') == 'pa' && ev('entSel()') == FD && q('.cal-c.sel').dataset.f == FD && ev('SES') === null);
  T('6 · la sesión recién creada aparece en su día (sola ese día: abierta) y el calendario le añade un punto', qa('#ent-dia .ent-s').length == ev(`entDia(st.clients[0],'${FD}').length`) && !!q(`.ent-s[id="ent-p-${pn.id}"].open`) && q(`.cal-c[data-f="${FD}"]`).querySelectorAll('.cal-d i').length >= 1);
  irA(suma(LUN, 5)); clk('#ent-dia [data-a=entnueva]'); ev(`blAnade(cur(),${J(ids[1])},'')`); ev('render()'); inp('#rn', 'Con plantilla'); q('#sesplt').checked = true; q('#sesplt').dispatchEvent(new w.Event('change', { bubbles: true })); clk('[data-a=sesok]');
  T('6 · con «Guardar también como plantilla» se crea además una rutina propia (copia) en Rutinas', ev("st.routines.some(r=>r.name=='Con plantilla')") && !!pac().plans.find(p => p.name == 'Con plantilla') && ev("st.routines.find(r=>r.name=='Con plantilla').items!==st.clients[0].plans.find(p=>p.name=='Con plantilla').items") && ev('st.active') == activa);
  T('6 · al guardar o cancelar el borrador desaparece del editor general (la pestaña Rutinas vuelve a la normalidad)', ev('SES') === null && (tab('rut'), !!q('[data-a=delr]') && !q('.ses-ban')));
  // el «Nueva rutina» de la pestaña Resumen de la ficha se comporta igual (fecha elegida, o hoy si no hay ninguna)
  tab('cli'); clk('#plist [data-a=selc][data-id=pa]'); ev('ENT.sel=""'); clk('[data-a=ptab][data-v=res]');
  T('6 · «Nueva rutina» del Resumen del paciente abre el mismo editor con ese paciente y HOY (no hay fecha elegida)', !!q('.pqa [data-a=entnueva]') && (clk('.pqa [data-a=entnueva]'), ev('tab') == 'rut' && ev('SES.cid') == 'pa' && ev('SES.fecha') == HOY && !!q('.ses-ban')));
  clk('[data-a=sesno]'); T('6 · y al cancelar vuelve a ese paciente en su calendario', ev('tab') == 'cli' && ev('ptab') == 'ej' && ev('entSel()') == HOY);
  ev("st.clients[0].plans=st.clients[0].plans.filter(p=>p.name!='Con plantilla'&&p.name!='Pliometría en pista');save()");
  tab('cli'); clk('#plist [data-a=selc][data-id=pa]'); clk('[data-a=ptab][data-v=ej]');

  // ============ 7. Compatibilidad con registros antiguos ============
  const viejo = { id: 'pv', date: '2025-03-10', name: 'Rutina de 2025', note: '', items: [it(ids[0], { load: '30 kg' })] };
  const nuevoSinClaves = cp(viejo);
  ev(`st.clients[1].plans=[${J(nuevoSinClaves)}];st.clients[1].weeks=[{id:'wz',date:'2025-03-12',name:'Semana vieja',note:'',days:[{day:'Lunes',name:'A',items:[${J(it(ids[1]))}]},{day:'Martes',name:'',items:[]}]}];save()`);
  T('7 · una rutina asignada antigua (sin cre ni o) conserva su fecha y entra una sola vez', ev("entSesiones(st.clients[1]).filter(s=>s.id=='p:pv').length") == 1 && ev("entSesiones(st.clients[1]).find(s=>s.id=='p:pv').fecha") == '2025-03-10');
  T('7 · un plan semanal antiguo sin fecha de inicio usa el lunes de su semana de asignación y lo señala como deducido', ev("entSesiones(st.clients[1]).find(s=>s.id=='w:wz:0').fecha") == '2025-03-10' && ev("entSesiones(st.clients[1]).find(s=>s.id=='w:wz:0').ded") === true && !('start' in ev('st.clients[1].weeks[0]')));
  tab('cli'); clk('#plist [data-a=selc][data-id=pb]'); clk('[data-a=ptab][data-v=ej]'); irA('2025-03-10'); abre('w:wz:0'); ev('render()');
  T('7 · en el calendario el plan antiguo aparece en su fecha real (con «fecha deducida» al abrirlo) y sin modificar el registro', /fecha deducida/.test(q('#ent-dia').textContent) && /Rutina de 2025/.test(q('#ent-dia').textContent) && /Semana vieja/.test(q('#ent-dia').textContent) && !('start' in ev('st.clients[1].weeks[0]')) && !('o' in ev('st.clients[1].plans[0]')) && /^Lunes, 10 de marzo de 2025$/.test(q('.ent-ti').textContent));
  tab('cli'); clk('#plist [data-a=selc][data-id=pa]'); tab('cli'); clk('#plist [data-a=selc][data-id=pb]'); clk('[data-a=ptab][data-v=ej]');
  T('7 · volver a abrir la ficha de un paciente reinicia el calendario en hoy', ev('entSel()') == HOY && q('.cal-c.sel').dataset.f == HOY);
  clk('[data-a=entdmn]'); clk('[data-a=enttodo]'); T('7 · las listas de siempre (con PDF, copiar, texto, borrar y «Asignar plantilla semanal») siguen disponibles en el menú «⋯» › «Planes y rutinas asignados»', !!q('[data-a=plsasigdesde]') && !!q('[data-a=ppdf]') && !!q('[data-a=pcopy]') && !!q('[data-a=wdel]')); clk('[data-a=enttodo]'); clk('[data-a=entdmn]');
  T('7 · y cerrar el menú las vuelve a ocultar (el día queda limpio)', !q('[data-a=plsasigdesde]') && !q('.ent-dm'));
  tab('cli'); clk('#plist [data-a=selc][data-id=pa]'); clk('[data-a=ptab][data-v=ej]');
  T('7 · asignar una plantilla semanal crea sesiones sueltas con fecha (rutinas asignadas, no un plan semanal) y el plan semanal antiguo sigue leyéndose', (() => { ev("(()=>{const p=plsCrea('Asignada ahora');plsAnade(p,0,st.routines[1]);plsAnade(p,2,st.routines[1]);plsAsigna(p,st.clients[1],lunesDe(today()));save()})()"); return ev("entSesiones(st.clients[1]).filter(s=>s.k=='p'&&/Movilidad/.test(s.nombre)).length") == 2 && ev("st.clients[1].weeks.length") == 1 && ev("entSesiones(st.clients[1]).some(s=>s.id=='w:wz:0')"); })());
  ev("st.clients[1].plans=[];st.plsem=[];save()");

  // ============ 8. Prescripciones avanzadas y series personalizadas ============
  ev(`(()=>{const c=st.clients[0];const t=${J(it(ids[0], { sets: '2', reps: '8', load: '40 kg' }))};const cc_={items:[t]};pscActiva(cc_,t);pscEditaSerie(cc_,t,1,'reps','6');pscEditaSerie(cc_,t,1,'load','2 × 12 kg');pscEditaSerie(cc_,t,0,'rir','0');cc_.items[0].rpe='8';c.plans.unshift({id:'qa',date:'${suma(LUN, -1)}',name:'Avanzada',note:'',items:cc_.items});save()})()`);
  const av = ev("st.clients[0].plans.find(p=>p.id=='qa').items[0]");
  T('8 · la sesión conserva series personalizadas, implementos, RIR 0 y RPE (copia completa)', Array.isArray(av.ser) && av.ser.length == 2 && av.ser[1].load == '2 × 12 kg' && (av.ser[0].rir === '0' || av.ser[0].rir === 0));
  const cop = ev(`(()=>{const p=entCrea(st.clients[0],'${suma(LUN, 6)}','Copia avanzada',st.clients[0].plans.find(x=>x.id=='qa'));return p.items[0]})()`);
  T('8 · al crear otra sesión desde ella se copian las series, los implementos y el RIR 0 sin compartir objetos', J(cop.ser) == J(av.ser) && cop.ser !== av.ser && ev("(()=>{const a=st.clients[0].plans.find(x=>x.id=='qa').items[0],b=st.clients[0].plans.find(x=>x.name=='Copia avanzada').items[0];b.ser[1].load='9 kg';return a.ser[1].load})()") == '2 × 12 kg');
  irA(suma(LUN, -1)); abre('p:qa'); ev('render()');
  T('8 · desplegada, la sesión muestra las series personalizadas y la información avanzada sin campos vacíos', /RIR 0/.test(q('[id="ent-p-qa"]').textContent) && /2 × 12 kg/.test(q('[id="ent-p-qa"]').textContent) && !/undefined|null|NaN/.test(q('[id="ent-p-qa"]').textContent));

  // ============ 9. Progreso: fechas reales, sin futuras ============
  const pts = () => { const L = ev('prVars(st.clients[0],"","")'); const k = 'c:' + ids[0] + '|kg'; const v = L.find(z => z.id == k); return v ? v.p.map(x => [x.d, x.v]) : []; };
  const futuraId = 'qf', hoyId = 'qh';
  ev(`(()=>{const c=st.clients[0];const it=${it.toString()};c.plans.unshift({id:'${futuraId}',date:'${suma(HOY, 20)}',name:'Futura',note:'',items:[it(${J(ids[0])},{load:'200 kg'})]},{id:'${hoyId}',date:'${HOY}',name:'De hoy',note:'',items:[it(${J(ids[0])},{load:'80 kg'})]});save()})()`);
  T('9 · las sesiones futuras no alimentan Progreso y las de hoy sí', !pts().some(p => p[1] == 200) && pts().some(p => p[0] == HOY && p[1] == 80));
  ev(`st.clients[0].plans.find(p=>p.id=='q1').items[0].load='41 kg';save()`);
  // (24/12/2026) Esta prueba solo salía bien los lunes y martes: otra sesión del propio test (la de la plantilla, a 45 kg) cae en LUN+3 y, de jueves a domingo, deja de ser futura y también entra en Progreso.
  // Se comprueba justo lo que importa —en la fecha de la sesión modificada hay un único punto, vale 41 y el valor antiguo (45) ya no está— sin depender de qué día de la semana se ejecute.
  const fq1 = ev("st.clients[0].plans.find(p=>p.id=='q1').date");
  T('9 · modificar una sesión pasada actualiza su punto en Progreso (sin segundo registro)', pts().filter(p => p[0] == fq1).length == 1 && pts().some(p => p[0] == fq1 && p[1] == 41) && !pts().some(p => p[0] == fq1 && p[1] == 45));
  const nP = pts().length; ev(`entQuita(st.clients[0],'p:q1');save()`);
  T('9 · eliminar una sesión quita su contribución a Progreso', pts().length == nP - 1 && !pts().some(p => p[1] == 41));
  ev(`entMueve(st.clients[0],'p:${hoyId}',-1);save()`);
  T('9 · las sesiones independientes del mismo día siguen siendo registros distintos', (() => { ev(`(()=>{const c=st.clients[0];const it=${it.toString()};c.plans.unshift({id:'qh2',date:'${HOY}',name:'De hoy 2',note:'',items:[it(${J(ids[0])},{load:'82 kg'})]});save()})()`); return pts().filter(p => p[0] == HOY && (p[1] == 80 || p[1] == 82)).length == 2; })());   // (24/12/2026) solo se cuentan las dos sesiones de este bloque (80 y 82 kg): según el día de la semana, otras del propio test también caen en «hoy»
  T('9 · un plan semanal usa la fecha real de cada día (inicio + día)', ev("(()=>{const L=entSesiones(st.clients[0]).filter(s=>s.id.startsWith('w:wv:'));return L.map(s=>s.fecha).join()})()") == [ev(`entLunes('${suma(LUN, -10)}')`)].join());
  T('9 · las anotaciones del calendario no cuentan como sesiones ni alimentan Progreso', (() => { const n = pts().length, s = ses().length; ev(`entNotaPon(st.clients[0],'${HOY}','Partido fuera de casa');save()`); const ok = pts().length == n && ses().length == s; ev(`entNotaQuita(st.clients[0],'${HOY}');save()`); return ok; })());

  // ============ 10. Informes por fecha real de sesión ============
  ev(`st.clients.push({id:'pi',name:'Paciente Ficticio I',notes:'',cases:[],plans:[],weeks:[{id:'wd',date:'2026-12-28',start:'2026-12-28',name:'Plan 28 dic',note:'',days:['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'].map((x,i)=>({day:x,name:i==0||i==3||i==4?'Sesión '+x:'',items:i==0||i==3||i==4?[{e:${J(ids[0])},sets:'3',reps:'10',hold:'',rest:'',load:'50 kg',note:''}]:[]}))}]});save()`);
  const inf = (desde, hasta, hoy) => ev(`(()=>{const c=st.clients.find(x=>x.id=='pi');const S={per:{ok:true,from:${J(desde)},to:${J(hasta)}}};const e=infiEjercicio(c,S,${J(hoy)});return {plans:e.plans.length,weeks:e.weeks.map(x=>[x.dias,x.n,x.date,x.fin]),dias:infiSesionesPeriodo(c,S.per,${J(hoy)}).map(s=>s.fecha)}})()`);
  const dic = inf('2026-12-01', '2026-12-31', '2027-02-01'), ene = inf('2027-01-01', '2027-01-31', '2027-02-01');
  T('10 · un plan asignado el 28 dic con sesiones del 28 dic al 3 ene: el informe de diciembre solo trae los días de diciembre (28 y 31)', J(dic.dias) == J(['2026-12-28', '2026-12-31']) && J(dic.weeks) == J([[2, 2, '2026-12-28', '2026-12-31']]));
  T('10 · el informe de enero trae solo el día de enero (1 ene) del mismo plan', J(ene.dias) == J(['2027-01-01']) && ene.weeks.length == 1 && ene.weeks[0][0] == 1);
  T('10 · las sesiones futuras (posteriores a hoy) no entran en el análisis histórico por defecto', inf('2026-12-01', '2027-01-31', '2026-12-30').dias.join() == '2026-12-28' && inf('2026-12-01', '2027-01-31', '2026-12-27').dias.length == 0);
  T('10 · las sesiones de hoy sí entran', inf('2026-12-01', '2027-01-31', '2026-12-31').dias.join() == '2026-12-28,2026-12-31');
  const sec = ev(`(()=>{const c=st.clients.find(x=>x.id=='pi');const S={per:{ok:true,from:'2026-12-01',to:'2026-12-31'}};const ej=infiEjercicio(c,S,'2027-02-01');const x={c,S,hoy:'2027-02-01',ej,cfg:{ej:{plans:[],weeks:['wd']}}};const r=infiSecEjercicio(x);return r.planes[0].dias.map(d=>d.dia+'|'+d.fecha)})()`);
  T('10 · el apartado del informe trae únicamente los días del periodo, cada uno con su fecha', J(sec) == J(['Lunes 28 dic|2026-12-28', 'Jueves 31 dic|2026-12-31']));
  T('10 · sin duplicidades: una rutina asignada y un plan semanal en el mismo periodo salen una sola vez cada uno', (() => { const e = ev(`(()=>{const c=st.clients.find(x=>x.id=='pi');c.plans.push({id:'pz',date:'2026-12-30',name:'Suelta',note:'',items:[{e:${J(ids[0])},sets:'1',reps:'5',hold:'',rest:'',load:'',note:''}]});const e=infiEjercicio(c,{per:{ok:true,from:'2026-12-01',to:'2026-12-31'}},'2027-02-01');return [e.plans.length,e.weeks.length]})()`); return e[0] == 1 && e[1] == 1; })());
  T('10 · las anotaciones del calendario no entran en los informes de Individuales ni en sus PDF (el paciente las tiene y el informe es idéntico)', (() => { const mk = () => ev(`(()=>{const c=st.clients.find(x=>x.id=='pi');const e=infiEjercicio(c,{per:{ok:true,from:'2026-12-01',to:'2026-12-31'}},'2027-02-01');return JSON.stringify(e)})()`); const a = mk(); ev("(()=>{const c=st.clients.find(x=>x.id=='pi');entNotaPon(c,'2026-12-29','Viaje');entNotaPon(c,'2026-12-31','Revisión médica')})()"); const b = mk(); ev("(()=>{const c=st.clients.find(x=>x.id=='pi');c.notasdia=[]})()"); return a == b && !/Viaje|Revisión médica/.test(b); })());

  // ============ 11. PDF de entrenamiento (incluye programadas y varias sesiones por día) ============
  const fut = ev(`entSpecSemana(st.clients[0],'${suma(LUN, 7)}')`);
  ev(`(()=>{const c=st.clients[0];const it=${it.toString()};c.plans.unshift({id:'qp1',date:'${suma(LUN, 8)}',name:'Futura A',note:'',items:[it(${J(ids[0])},{load:'60 kg'})]},{id:'qp2',date:'${suma(LUN, 8)}',name:'Futura B',note:'',items:[it(${J(ids[1])})]});save()})()`);
  const sp = ev(`entSpecSemana(st.clients[0],'${suma(LUN, 7)}')`);
  T('11 · el PDF de la semana incluye las sesiones programadas y las dos sesiones del mismo día sin perder ninguna', fut.sections.length == 0 && sp.sections.length == 2 && sp.week.length == 2 && sp.sections.map(s => s.heading.split(' - ')[1]).sort().join() == 'Futura A,Futura B' && sp.sections.every(s => s.items.length == 1));
  const pdf = await ev(`(async()=>{PDFX.png=async()=>'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';const doc=await buildPDF(entSpecSemana(st.clients[0],'${suma(LUN, 7)}'));return doc.getNumberOfPages()})()`);
  T('11 · el PDF de la semana se genera (varias páginas con las dos sesiones)', pdf >= 2);
  T('11 · los PDF de siempre (rutina asignada y plan semanal) siguen generándose', await ev(`(async()=>{const c=st.clients[0];const a=await buildPDF(specPlan(c,c.plans.find(p=>p.id=='q2')));const b=await buildPDF(specWeek(c,c.weeks[0]));return a.getNumberOfPages()>0&&b.getNumberOfPages()>0})()`));
  ev(`st.clients[0].notasdia=[{id:'nd-pa-${suma(LUN, 8)}',date:'${suma(LUN, 8)}',text:'Viaje largo'}]`);
  T('11 · el PDF de la semana no incluye las anotaciones del calendario', !/Viaje largo/.test(J(ev(`entSpecSemana(st.clients[0],'${suma(LUN, 7)}')`))));
  ev('st.clients[0].notasdia=[]');
  tab('cli'); clk('#plist [data-a=selc][data-id=pa]'); clk('[data-a=ptab][data-v=ej]'); irA(suma(LUN, 8));
  T('11 · el día programado con dos sesiones se consulta en el calendario (dos tarjetas cerradas) y el PDF de la semana está en el menú «⋯»', qa('#ent-dia .ent-s').length == 2 && qa('#ent-dia .ent-s.open').length == 0 && !q('[data-a=entpdf]') && (clk('[data-a=entdmn]'), !!q('#ent-dia .ent-dm [data-a=entpdf]')));
  irA(suma(LUN, 200)); clk('[data-a=entdmn]'); clk('[data-a=entpdf]');
  T('11 · «PDF de la semana» en una semana sin sesiones avisa y no genera nada', /no tiene sesiones/.test(d.getElementById('msg').textContent));
  T('11 · el menú «⋯» del día se cierra al elegir una acción y al cambiar de fecha', !q('.ent-dm') && (clk('[data-a=entdmn]'), !!q('.ent-dm')) && (clk(`.cal-c[data-f="${suma(LUN, 201)}"]`), !q('.ent-dm') && !ev('ENT.dmn') && !ev('ENT.todo')));

  // ============ 12. Persistencia, sincronización y copias ============
  await flush();
  const regs = ev("Datos.aplanar(st)"), plan = [...regs.values()].find(r => r.kind == 'plan' && r.id == 'qh');
  T('12 · cada sesión es un registro propio (rutina asignada) con sus claves nuevas opcionales (o, cre) y sin referencias a plantillas', !!plan && 'date' in plan.data && Object.keys(plan.data).every(k => ['id', 'date', 'name', 'note', 'items', 'blocks', 'o', 'cre'].includes(k)));
  T('12 · el orden manual de un día de plan semanal viaja dentro de su registro (se sincroniza con él)', [...regs.values()].some(r => r.kind == 'week' && r.data.days.some(x => Number.isFinite(x.o))));
  const rt = ev("(()=>{const e=Datos.ensamblar([...Datos.aplanar(JSON.parse(JSON.stringify(st))).values()].map(r=>Object.assign({},r,{vv:{},updatedAt:1,deletedAt:null})));return JSON.stringify(e.st.clients[0].plans.map(p=>p.id+'|'+p.date+'|'+(p.o===undefined?'':p.o)+'|'+(p.cre||'')).sort())==JSON.stringify(st.clients[0].plans.map(p=>p.id+'|'+p.date+'|'+(p.o===undefined?'':p.o)+'|'+(p.cre||'')).sort())})()");
  T('12 · exportar y volver a importar (copia de seguridad) conserva fechas, orden y fecha de creación; una copia antigua sin esas claves también se lee', rt === true && ev(`(()=>{const e=Datos.ensamblar([...Datos.aplanar({clients:[{id:'x',name:'N',plans:[{id:'a',date:'2025-01-02',name:'R',note:'',items:[]}],weeks:[]}],routines:[],week:{}}).values()].map(r=>Object.assign({},r,{vv:{},updatedAt:1,deletedAt:null})));return entSesiones(e.st.clients[0]).map(s=>s.id+s.fecha).join()})()`) == 'p:a2025-01-02');
  T('12 · el estado de la pantalla (fecha vista, vista mensual, borrador de nueva sesión, anotación a medias) no se guarda ni se sincroniza', !('ENT' in ev('st')) && !('SES' in ev('st')) && !J(ev('st')).includes('"sem"') && !J(ev('st')).includes('"abre"') && !J(ev('st')).includes('"mv"'));
  T('12 · sin errores en toda la prueba', errs.length == 0);
});
