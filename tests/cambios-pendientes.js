// Cambios pendientes (correcciones del PR #76, v-83). Datos FICTICIOS, fechas relativas a hoy. Tres problemas, cada uno reproducido ANTES de corregirlo con esta misma prueba (falla con el código anterior):
//   1. EDICIÓN DE SESIONES: con una sesión de A en edición y cambios sin guardar, intentar editar una de B desde el calendario general cambiaba el paciente seleccionado (st.cc) ANTES de preguntar; al cancelar, el borrador de A ya
//      no se encontraba («Este elemento ya no existe») y se perdían los cambios. Ahora el borrador guarda su paciente propietario (aed.cid) y se pregunta antes de tocar nada.
//   2. ANOTACIONES: pulsar la anotación de B con texto sin guardar en la de A sustituía el borrador (CG.nl) sin preguntar. Ahora se pregunta (cgNlSucia) y, al cancelar, la de A queda abierta con todo su texto.
//   3. PLANTILLAS: asignar o duplicar una plantilla mientras se editaba una de sus sesiones usaba la versión GUARDADA (40 kg) aunque el editor mostrara otra (60 kg). Ahora se pregunta (guardar y continuar / cancelar),
//      se valida, se guarda antes y la asignación coincide con lo que se enseñó.
// El aspecto real (diálogos de iPhone/iPad) se comprueba a mano (docs/guia-pruebas-manuales.md).
const { open } = require('./lib.js');
const H = open({ jspdf: true });
H.run(async ({ w, d, clk, set, tab, T, S, flush, errs }) => {
  const ev = c => w.eval(c), J = JSON.stringify, cp = o => JSON.parse(JSON.stringify(o));
  const q = s => d.querySelector(s), qa = s => [...d.querySelectorAll(s)], txt = s => (q(s) ? q(s).textContent.replace(/\s+/g, ' ').trim() : '');
  const ids = ev('all().filter(e=>!isoOf(e)).slice(0,6).map(e=>e.id)'), HOY = ev('today()');
  const suma = (f, n) => new Date(Date.UTC(+f.slice(0, 4), +f.slice(5, 7) - 1, +f.slice(8)) + n * 864e5).toISOString().slice(0, 10);
  const F = n => suma(HOY, n);
  const it = (e, o) => Object.assign({ e, sets: 3, reps: '10', hold: '', rest: '', load: '', note: '' }, o || {});
  const inp = (sel, v) => { const e = q(sel); e.value = v; e.dispatchEvent(new w.Event('input', { bubbles: true })); };
  const chg = (sel, v) => { const e = q(sel); e.value = v; e.dispatchEvent(new w.Event('change', { bubbles: true })); };
  const pac = id => ev(`st.clients.find(x=>x.id=='${id}')`), por = id => J(pac(id));
  const msg = () => txt('#msg');
  const reset = () => { ev(`PLU=plsNuevoUI();RUTS='mis';CG=cgNuevo();ENTS.clear();SES=null;aed=null;ER=null;BG=null;SX=null`); w.__ok = true; w.__confirms.length = 0; };
  const conf = () => w.__confirms.slice();

  // ---- Datos ficticios ----
  //  Hoy: A (2 sesiones: A1, A2 y la anotación «Nota A»), B (B1 y «Nota B»), C (C1, sin anotación) y W (solo un PLAN SEMANAL: lunes «Fuerza W» hoy y «Movilidad W» dos días después). Todas con 40 kg en el primer ejercicio.
  const seed = () => { ev(`(()=>{const it=${it.toString()};const ids=${J(ids)};
    st.routines=[{id:'r1',name:'Fuerza tren inferior',items:[it(ids[0],{sets:4,load:'40 kg'}),it(ids[1])]},{id:'r2',name:'Movilidad',items:[it(ids[2],{sets:2})]}];st.active='r1';st.week={};st.plsem=[];st.notasgen=[];st.semMig=1;
    const pl=(id,date,name,o)=>({id,date,name,note:'',items:[it(ids[0],{load:'40 kg'}),it(ids[1])],o});
    const dia=(i,name,load)=>({day:['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'][i],name,items:name?[it(ids[0],{load})]:[]});
    st.clients=[
      {id:'pa',name:'Paciente Ficticio A',notes:'',cases:[],weeks:[],plans:[pl('A1','${F(0)}','Sentadilla A1',0),pl('A2','${F(0)}','Sentadilla A2',1)],notasdia:[{id:'nd-pa-${F(0)}',date:'${F(0)}',text:'Nota A'}]},
      {id:'pb',name:'Paciente Ficticio B',notes:'',cases:[],weeks:[],plans:[pl('B1','${F(0)}','Press B1',0)],notasdia:[{id:'nd-pb-${F(0)}',date:'${F(0)}',text:'Nota B'}]},
      {id:'pc',name:'Paciente Ficticio C',notes:'',cases:[],weeks:[],plans:[pl('C1','${F(0)}','Remo C1',0)]},
      {id:'pw',name:'Paciente Ficticio W',notes:'',cases:[],plans:[],weeks:[{id:'WA',date:'${F(0)}',start:'${F(0)}',name:'Plan W',note:'',days:[dia(0,'Fuerza W','40 kg'),dia(1,'',''),dia(2,'Movilidad W','20 kg'),dia(3,'',''),dia(4,'',''),dia(5,'',''),dia(6,'','')]}]}];
    st.groups=[{id:'g1',name:'Grupo uno',members:['pa','pb']}];st.cc=null;save();render()})()`); reset(); };
  // abrir la edición de una sesión desde el calendario general (la tarjeta se abre si estaba cerrada)
  const abre = (cid, sid) => { const e = `[data-a=cgedit][data-c="${cid}"][data-id="${sid}"]`; if (!q(e)) clk(`[data-a=cgop][data-c="${cid}"][data-id="${sid}"]`); return clk(e); };
  const tarjeta = (cid, sid) => { if (!q(`[data-a=cgedit][data-c="${cid}"][data-id="${sid}"]`)) clk(`[data-a=cgop][data-c="${cid}"][data-id="${sid}"]`); };
  const carga = v => set('.aed [data-psc=cv][data-i="0"]', v);   // se escribe en el editor como lo haría el usuario
  const load = (cid, pid) => ev(`st.clients.find(x=>x.id=='${cid}').plans.find(p=>p.id=='${pid}').items[0].load`);
  const loadW = () => ev(`st.clients.find(x=>x.id=='pw').weeks[0].days[0].items[0].load`);

  // ============ 1. EDICIÓN DE SESIONES: nunca se pierde un borrador al cambiar de paciente ============
  seed(); tab('cal');
  abre('pa', 'p:A1');
  T('1 · editar una sesión desde el calendario abre el editor de ese paciente y el borrador guarda su PROPIETARIO (aed.cid)', ev('aed&&aed.cid') == 'pa' && ev('aed.id') == 'A1' && ev('st.cc') == 'pa' && !!q('.aed') && ev('aeCli().id') == 'pa');
  carga('60'); T('1 · se escribe una carga nueva (60 kg) y hay cambios pendientes', ev('aeSucio()') === true && ev('aeItems()[0].load') == '60 kg' && load('pa', 'A1') == '40 kg');
  tarjeta('pb', 'p:B1');
  const snap = () => J({ cc: ev('st.cc'), aed: ev('aed'), clients: ev('st.clients'), cg: ev('CG'), tab: ev('tab') }), sin = ev('J=>0') && snap();
  const antes = snap(); w.__ok = false; w.__confirms.length = 0; clk('[data-a=cgedit][data-c="pb"][data-id="p:B1"]');
  T('1 · intentar editar la de B pregunta UNA vez («Tienes cambios sin guardar en otra edición»)', conf().length == 1 && /Tienes cambios sin guardar en otra edición/.test(conf()[0]));
  T('1 · al CANCELAR no cambia NADA: ni el paciente seleccionado, ni el borrador, ni los datos, ni el calendario (menús, posición)', snap() == antes && ev('st.cc') == 'pa' && ev('aed.cid') == 'pa' && ev('aed.id') == 'A1');
  T('1 · y el editor de A sigue en pantalla con el texto escrito (60), sin editor de B', !!q('.aed') && q('.aed [data-psc=cv][data-i="0"]').value == '60' && qa('.aed').length == 1 && !q('#cg-dia .cg-p:nth-of-type(2) .aed'));
  const bAntes = por('pb'), cAntes = por('pc'), wAntes = por('pw');
  clk('[data-a=aesave]');
  T('1 · guardar después funciona SIN errores: ni «ya no existe» ni borrador perdido (A queda con 60 kg)', load('pa', 'A1') == '60 kg' && ev('aed') === null && !/ya no existe/.test(msg()) && msg() == 'Cambios guardados');
  T('1 · y ningún otro paciente recibe modificaciones ajenas (B, C y W intactos; A2 también)', por('pb') == bAntes && por('pc') == cAntes && por('pw') == wAntes && load('pa', 'A2') == '40 kg');

  // aceptar descartar → se abre la de B correctamente
  seed(); tab('cal'); abre('pa', 'p:A1'); carga('60'); tarjeta('pb', 'p:B1'); w.__ok = true; w.__confirms.length = 0;
  clk('[data-a=cgedit][data-c="pb"][data-id="p:B1"]');
  T('1 · al ACEPTAR descartar, se abre la edición de B (borrador de B, paciente seleccionado B)', conf().length == 1 && ev('aed.cid') == 'pb' && ev('aed.id') == 'B1' && ev('st.cc') == 'pb' && ev('aeSucio()') === false && !!q('.aed'));
  T('1 · lo de A se descarta: A sigue con 40 kg y nadie ha cambiado', load('pa', 'A1') == '40 kg' && ev('aeItems()[0].load') == '40 kg');
  carga('70'); const aSin = por('pa'), cSin = por('pc'), wSin = por('pw'); clk('[data-a=aesave]');
  T('1 · se edita y se guarda B (70 kg) sin tocar a nadie más', load('pb', 'B1') == '70 kg' && por('pa') == aSin && por('pc') == cSin && por('pw') == wSin);

  // sin cambios pendientes: ninguna pregunta
  seed(); tab('cal'); abre('pa', 'p:A1'); tarjeta('pb', 'p:B1'); w.__confirms.length = 0; clk('[data-a=cgedit][data-c="pb"][data-id="p:B1"]');
  T('1 · con la edición abierta SIN cambios, abrir otra no pregunta nada y se abre', conf().length == 0 && ev('aed.cid') == 'pb');
  clk('[data-a=aecancel]'); T('1 · y con ninguna edición abierta tampoco se pregunta', (abre('pa', 'p:A2'), conf().length == 0 && ev('aed.cid') == 'pa'));
  // escribir un valor y devolverlo al original deja de ser un cambio
  carga('60'); carga('40'); tarjeta('pb', 'p:B1'); clk('[data-a=cgedit][data-c="pb"][data-id="p:B1"]');
  T('1 · si el valor vuelve al original no hay cambios y no se pregunta', ev('aed.cid') == 'pb' && conf().length == 0);
  clk('[data-a=aecancel]');

  // pulsar «editar» sobre la sesión que YA se está editando no reabre desde lo guardado (se perdería el borrador)
  seed(); tab('cal'); abre('pa', 'p:A1'); carga('60'); w.__confirms.length = 0;
  ev(`aeAccion('aeedit',{dataset:{c:'pa',k:'p',i:'0'}})`);
  T('1 · volver a pedir la edición de la MISMA sesión conserva el borrador y no pregunta', ev('aed.id') == 'A1' && ev('aeItems()[0].load') == '60 kg' && conf().length == 0 && ev('aeSucio()') === true);

  // el borrador no depende del paciente seleccionado: se puede visitar otra ficha y volver
  seed(); tab('cal'); abre('pa', 'p:A1'); carga('60');
  clk('#cg-dia [data-a=cgficha][data-id=pb]');
  T('1 · abrir la ficha de B desde el calendario cambia el paciente seleccionado pero el borrador de A sigue siendo de A', ev('st.cc') == 'pb' && ev('tab') == 'cli' && ev('aed.cid') == 'pa' && ev('aeSucio()') === true);
  clk('.dh [data-a=cgvol]');
  T('1 · al volver con «‹ Calendario» el editor de A sigue con su texto (aunque el seleccionado siga siendo B)', ev('tab') == 'cal' && ev('st.cc') == 'pb' && !!q('.aed') && q('.aed [data-psc=cv][data-i="0"]').value == '60');
  const bSin = por('pb'); clk('[data-a=aesave]');
  T('1 · y GUARDAR va al paciente propietario (A), no al seleccionado (B): sin errores y B intacto', load('pa', 'A1') == '60 kg' && por('pb') == bSin && !/ya no existe/.test(msg()) && ev("CG.abre['pa|p:A1']") === true);

  // el selector de ejercicios y el bloque de bloques guardados enseñan al propietario del borrador
  seed(); tab('cal'); abre('pa', 'p:A1'); ev("st.cc='pb';render()");
  clk('.aed [data-a=aeadd]');
  T('1 · el selector de ejercicios trabaja con el paciente PROPIETARIO del borrador (A), no con el seleccionado (B)', ev('SX&&SX.cid') == 'pa' && ev('st.cc') == 'pa' && /Paciente Ficticio A/.test(txt('.sxdest')));
  ev('SX=null;render()'); clk('[data-a=aecancel]');

  // sesiones procedentes de PLANES SEMANALES
  seed(); tab('cal'); abre('pw', 'w:WA:0');
  T('1 · plan semanal: el borrador guarda su propietario (W) y el plan/día abierto', ev('aed.k') == 'w' && ev('aed.cid') == 'pw' && ev('aed.id') == 'WA' && ev('aed.d') === 0 && ev('st.cc') == 'pw');
  carga('60'); tarjeta('pb', 'p:B1'); const antesW = snap(); w.__ok = false; w.__confirms.length = 0; clk('[data-a=cgedit][data-c="pb"][data-id="p:B1"]');
  T('1 · plan semanal: editar la sesión de B pregunta y, al cancelar, no cambia nada (paciente, plan, día, borrador)', conf().length == 1 && snap() == antesW && ev('aed.cid') == 'pw' && ev('aeItems()[0].load') == '60 kg');
  const bW = por('pb'), aW = por('pa'); clk('[data-a=aesave]');
  T('1 · plan semanal: guardar después funciona (60 kg en el lunes del plan de W) y nadie más cambia', loadW() == '60 kg' && ev(`st.clients.find(x=>x.id=='pw').weeks[0].days[2].items[0].load`) == '20 kg' && por('pb') == bW && por('pa') == aW && !/ya no existe/.test(msg()));
  seed(); tab('cal'); abre('pw', 'w:WA:0'); carga('60'); tarjeta('pb', 'p:B1'); w.__ok = true; w.__confirms.length = 0; clk('[data-a=cgedit][data-c="pb"][data-id="p:B1"]');
  T('1 · plan semanal: al aceptar descartar se abre la de B y el plan de W queda como estaba (40 kg)', ev('aed.cid') == 'pb' && ev('aed.k') == 'p' && loadW() == '40 kg');
  // y al revés: B en edición, se intenta la sesión del plan semanal
  clk('[data-a=aecancel]'); abre('pb', 'p:B1'); carga('55'); tarjeta('pw', 'w:WA:0'); w.__ok = false; w.__confirms.length = 0; clk('[data-a=cgedit][data-c="pw"][data-id="w:WA:0"]');
  T('1 · al revés (B con cambios, se pide la sesión del plan semanal de W): pregunta y, al cancelar, el borrador de B sigue intacto', conf().length == 1 && ev('aed.cid') == 'pb' && ev('aeItems()[0].load') == '55 kg' && ev('st.cc') == 'pb');
  clk('[data-a=aesave]'); T('1 · y B guarda su 55 kg (W intacto)', load('pb', 'B1') == '55 kg' && loadW() == '40 kg');
  w.__ok = true; abre('pb', 'p:B1'); carga('56'); tarjeta('pw', 'w:WA:0'); w.__confirms.length = 0; clk('[data-a=cgedit][data-c="pw"][data-id="w:WA:0"]');
  T('1 · al aceptar, se abre la sesión del plan semanal de W (k=w, propietario W)', ev('aed.k') == 'w' && ev('aed.cid') == 'pw' && load('pb', 'B1') == '55 kg');
  // otro día del MISMO plan: no pregunta y conserva el borrador
  carga('62'); w.__confirms.length = 0; ev(`cgEditar('pw','w:WA:2')`);
  T('1 · plan semanal: pasar a OTRO día del mismo plan en edición no pregunta ni pierde lo escrito', conf().length == 0 && ev('aed.d') === 2 && ev('aed.draft.days[0].items[0].load') == '62 kg');
  clk('[data-a=aecancel]'); w.__ok = true;

  // sesiones de PLANTILLAS semanales
  seed(); ev(`(()=>{const p=plsCrea('Semana X');plsAnade(p,0,st.routines[0]);save()})()`);
  const tid = ev('st.plsem[0].id'), sidT = ev('st.plsem[0].days[0].ses[0].id');
  ev(`RUTS='pl';PLU=plsNuevoUI();PLU.id=${J(tid)};PLU.ab[${J(sidT)}]=true`); tab('rut'); clk(`[data-a=plsedit][data-id="${sidT}"]`);
  T('1 · plantilla: la sesión de una plantilla se edita en Rutinas (borrador sin paciente: aed.tpl, sin aed.cid)', ev('aed.tpl') == tid && ev('aed.cid') === undefined && !!q('.aed'));
  carga('60'); const tplAntes = J(ev('aed'));
  tab('cal'); tarjeta('pa', 'p:A1'); w.__ok = false; w.__confirms.length = 0; const ccAntes = ev('st.cc'); clk('[data-a=cgedit][data-c="pa"][data-id="p:A1"]');
  T('1 · plantilla ↔ paciente: con la sesión de plantilla a medias, editar una de A pregunta y, al cancelar, nada cambia (borrador de plantilla, paciente seleccionado)', conf().length == 1 && J(ev('aed')) == tplAntes && ev('st.cc') == ccAntes && ev('aed.tpl') == tid);
  w.__ok = true; clk('[data-a=cgedit][data-c="pa"][data-id="p:A1"]');
  T('1 · y al aceptar se abre la de A y la plantilla sigue como estaba guardada (40 kg)', ev('aed.cid') == 'pa' && ev('aed.tpl') === undefined && ev('st.plsem[0].days[0].ses[0].items[0].load') == '40 kg');
  carga('61'); tab('rut'); w.__ok = false; w.__confirms.length = 0; clk(`[data-a=plsedit][data-id="${sidT}"]`);
  T('1 · paciente ↔ plantilla: con la sesión de A a medias, abrir la de la plantilla pregunta y, al cancelar, el borrador de A sigue intacto', conf().length == 1 && ev('aed.cid') == 'pa' && ev('aeItems()[0].load') == '61 kg');
  ev('aed=null'); w.__ok = true;

  // desde la FICHA de un paciente (pestaña Ejercicio): mismo criterio
  seed(); tab('cli'); clk('#plist [data-a=selc][data-id=pa]'); clk('[data-a=ptab][data-v=ej]');
  const entAbre = sid => { if (!q(`[data-a=entedit][data-id="${sid}"]`)) clk(`[data-a=entop][data-id="${sid}"]`); return clk(`[data-a=entedit][data-id="${sid}"]`); };
  entAbre('p:A1'); T('1 · ficha: el borrador guarda a su propietario', ev('aed.cid') == 'pa' && ev('aed.id') == 'A1');
  carga('60'); if (!q('[data-a=entedit][data-id="p:A2"]')) clk('[data-a=entop][data-id="p:A2"]'); const fAntes = snap(); w.__ok = false; w.__confirms.length = 0; clk('[data-a=entedit][data-id="p:A2"]');
  T('1 · ficha: editar otra sesión del mismo paciente con cambios pendientes pregunta y, al cancelar, NADA cambia', conf().length == 1 && snap() == fAntes && ev('aed.id') == 'A1' && ev('aeItems()[0].load') == '60 kg');
  clk('[data-a=aesave]'); T('1 · ficha: y se guarda sin problema', load('pa', 'A1') == '60 kg' && load('pa', 'A2') == '40 kg');
  w.__ok = true;

  // ============ 2. ANOTACIONES: el borrador de una anotación individual no se sustituye en silencio ============
  const nota = (cid) => `[data-a=cgnl][data-c="${cid}"]`, tx = () => (q('#cgnl') ? q('#cgnl').value : null), notaGuardada = cid => (ev(`(st.clients.find(x=>x.id=='${cid}').notasdia||[]).map(n=>n.text).join()`));
  seed(); tab('cal');
  clk(nota('pa')); inp('#cgnl', 'Nota A cambiada sin guardar');
  T('2 · abrir la anotación de A la deja editable con su texto y escribir crea un borrador con cambios', ev('CG.nl.cid') == 'pa' && tx() == 'Nota A cambiada sin guardar' && ev('cgNlSucia(CG.nl)') === true);
  const nl0 = J(ev('CG.nl')), dat0 = J(ev('st.clients'));
  w.__ok = false; w.__confirms.length = 0; clk(nota('pb'));
  T('2 · pulsar la anotación de B con cambios sin guardar en la de A PREGUNTA (nombra a los dos pacientes)', conf().length == 1 && /Paciente Ficticio A/.test(conf()[0]) && /Paciente Ficticio B/.test(conf()[0]));
  T('2 · al cancelar sigue abierta la de A con EXACTAMENTE su texto (el cuadro y el borrador), sin abrir la de B', J(ev('CG.nl')) == nl0 && tx() == 'Nota A cambiada sin guardar' && ev('CG.nl.cid') == 'pa' && qa('#cgnl').length == 1 && !!q(nota('pb')));
  T('2 · y no se ha guardado ni cambiado nada de nadie', J(ev('st.clients')) == dat0 && notaGuardada('pa') == 'Nota A' && notaGuardada('pb') == 'Nota B');
  w.__ok = true; w.__confirms.length = 0; clk(nota('pb'));
  T('2 · al aceptar descartar se abre la de B con SU texto (Nota B) y la de A queda como estaba guardada', conf().length == 1 && ev('CG.nl.cid') == 'pb' && tx() == 'Nota B' && notaGuardada('pa') == 'Nota A');
  clk(nota('pa')); // B no tiene cambios → no se pregunta
  T('2 · cambiar de una anotación SIN cambios a otra no pregunta nada', conf().length == 1 && ev('CG.nl.cid') == 'pa' && tx() == 'Nota A');
  inp('#cgnl', 'Nota A cambiada'); inp('#cgnl', 'Nota A'); w.__confirms.length = 0; clk(nota('pb'));
  T('2 · si el texto vuelve al original deja de haber cambios y no se pregunta', conf().length == 0 && ev('CG.nl.cid') == 'pb');
  // anotación individual NUEVA (paciente sin anotación) y abrir la de otro
  seed(); tab('cal'); ev(`cgAccion('cgnl',{dataset:{c:'pc'}})`); inp('#cgnl', 'Nota nueva de C');
  T('2 · una anotación individual NUEVA (C no tenía) queda como borrador con cambios', ev('CG.nl.cid') == 'pc' && ev('cgNlSucia(CG.nl)') === true && tx() == 'Nota nueva de C');
  w.__ok = false; w.__confirms.length = 0; clk(nota('pa'));
  T('2 · abrir la de A con la nueva de C a medias pregunta y, al cancelar, la nueva de C sigue abierta con su texto', conf().length == 1 && ev('CG.nl.cid') == 'pc' && tx() == 'Nota nueva de C' && notaGuardada('pc') === '');
  w.__ok = true; clk(nota('pa')); T('2 · al aceptar se abre la de A y la nueva de C no se guarda', ev('CG.nl.cid') == 'pa' && notaGuardada('pc') === '');
  // pulsar de nuevo la que ya se está editando
  inp('#cgnl', 'Nota A a medias'); w.__confirms.length = 0; const idObj = J(ev('CG.nl')); ev(`cgAccion('cgnl',{dataset:{c:'pa'}})`);
  T('2 · pulsar otra vez la anotación que ya se está editando no pregunta y no toca el texto', conf().length == 0 && J(ev('CG.nl')) == idObj && tx() == 'Nota A a medias');
  // cambiar filtros con una anotación pendiente
  clk('[data-a=cgfo]'); clk('#cgpl [data-a=cgfpac][data-id=pb]');
  T('2 · cambiar el filtro de paciente (se oculta A) no pierde ni pregunta: la anotación pendiente de A sigue a la vista con su texto', conf().length == 0 && ev('CG.nl.cid') == 'pa' && tx() == 'Nota A a medias' && ev('CG.fp') == 'pb');
  w.__ok = false; w.__confirms.length = 0; clk(nota('pb'));
  T('2 · con ese filtro, abrir la de B (visible) sigue protegiendo la de A: pregunta y, al cancelar, la de A se conserva', conf().length == 1 && ev('CG.nl.cid') == 'pa' && tx() == 'Nota A a medias');
  clk('[data-a=cgfq][data-k=p]'); ev(`CG.fg='g1';CG.fp='';render()`); T('2 · y cambiar al filtro de grupo tampoco la pierde', ev('CG.nl.cid') == 'pa' && tx() == 'Nota A a medias' && conf().length == 1);
  ev(`CG.fg='';render()`); w.__ok = true;
  // abrir una ficha desde el calendario con la anotación pendiente
  w.__confirms.length = 0; clk('#cg-dia [data-a=cgficha][data-id=pb]'); clk('.dh [data-a=cgvol]');
  T('2 · abrir la ficha de otro paciente y volver con «‹ Calendario» conserva la anotación pendiente, sin preguntar', ev('tab') == 'cal' && ev('CG.nl.cid') == 'pa' && tx() == 'Nota A a medias' && conf().length == 0);
  clk('#cg-dia [data-a=cgficha][data-id=pa]'); clk('.dh [data-a=cgvol]');
  T('2 · y lo mismo con la ficha del PROPIO paciente', ev('tab') == 'cal' && ev('CG.nl.cid') == 'pa' && tx() == 'Nota A a medias' && conf().length == 0 && notaGuardada('pa') == 'Nota A');
  // independencia entre la anotación GENERAL y las individuales
  seed(); tab('cal'); clk(nota('pa')); inp('#cgnl', 'Individual de A');
  clk('[data-a=cgnota]'); inp('#cgnt', 'General del día');
  T('2 · general e individual son borradores INDEPENDIENTES: abrir la general con una individual a medias no pregunta ni la toca', conf().length == 0 && ev('CG.nota.text') == 'General del día' && ev('CG.nl.text') == 'Individual de A' && !!q('#cgnt') && !!q('#cgnl'));
  w.__ok = false; w.__confirms.length = 0; clk(nota('pb'));
  T('2 · con las dos a medias, abrir la de B pregunta SOLO por la individual y la general no se toca', conf().length == 1 && /Paciente Ficticio A/.test(conf()[0]) && ev('CG.nota.text') == 'General del día' && ev('CG.nl.text') == 'Individual de A');
  w.__ok = true; w.__confirms.length = 0; clk('[data-a=cgnotaok]');
  T('2 · guardar la general no toca la individual', ev('cgNota(cgSel()).text') == 'General del día' && ev('CG.nl.text') == 'Individual de A' && ev('CG.nota') === null);
  clk('[data-a=cgnlok]'); T('2 · y guardar la individual no toca la general', notaGuardada('pa') == 'Individual de A' && ev('cgNota(cgSel()).text') == 'General del día');
  clk('[data-a=cgnota]'); inp('#cgnt', 'Otra general'); clk(nota('pb')); w.__ok = false; w.__confirms.length = 0; clk('[data-a=cgnotano]');
  T('2 · cancelar la general con cambios pregunta por la general (no por la individual) y, si se cancela, sigue abierta', conf().length == 1 && ev('CG.nota.text') == 'Otra general' && ev('CG.nl.cid') == 'pb');

  // ============ 3. PLANTILLAS: asignar o duplicar con cambios pendientes ============
  const tpl = () => { seed(); ev(`(()=>{const p=plsCrea('Semana X');plsAnade(p,0,st.routines[0]);save()})()`); const t = ev('st.plsem[0].id'), s = ev('st.plsem[0].days[0].ses[0].id'); ev(`RUTS='pl';PLU=plsNuevoUI();PLU.id=${J(t)};PLU.ab[${J(s)}]=true`); tab('rut'); clk(`[data-a=plsedit][data-id="${s}"]`); return { t, s }; };
  const tLoad = () => ev('st.plsem[0].days[0].ses[0].items[0].load'), tName = () => ev('st.plsem[0].days[0].ses[0].name');
  const recibido = (cid, f) => { const p = pac(cid).plans.filter(x => x.date == f); return p.length ? p[p.length - 1].items[0].load : null; };
  const asigna = (cid, f) => { chg('#plsac', cid); chg('#plsai', f); };
  let { t: T1, s: S1 } = tpl();
  T('3 · (preparación) se edita la sesión de la plantilla: 40 kg guardados', ev('aed.tpl') == T1 && tLoad() == '40 kg' && !!q('.aed'));
  carga('60'); T('3 · y en el editor (borrador) se pone 60 kg sin guardar', ev('aeSucio()') === true && tLoad() == '40 kg');
  w.__confirms.length = 0; clk('.pls-cab [data-a=plsasig]');
  T('3 · «Asignar a un paciente» con cambios pendientes pregunta con el mensaje acordado y explica las dos opciones', conf().length == 1 && /Hay cambios pendientes en esta plantilla\. ¿Quieres guardarlos antes de asignarla\?/.test(conf()[0]) && /guardar y continuar/i.test(conf()[0]) && /Cancelar/.test(conf()[0]));
  T('3 · «Guardar y continuar»: la sesión queda guardada (60 kg), el editor se cierra y se abre el panel de asignar', tLoad() == '60 kg' && ev('aed') === null && !!q('.pls-as') && ev('PLU.asig') !== null);
  asigna('pc', F(7)); const antesPc = por('pc'); clk('[data-a=plsasok]');
  T('3 · el paciente recibe 60 kg (lo que se guardó), con UNA sola confirmación en todo el proceso', recibido('pc', F(7)) == '60 kg' && conf().length == 1 && ev(`st.clients.find(x=>x.id=='pc').plans.length`) == 2 && /1 sesión asignada/.test(txt('.pls-ok')));
  T('3 · lo que ya tenía el paciente no se toca (nunca sobrescribe)', J(ev(`st.clients.find(x=>x.id=='pc').plans.find(p=>p.id=='C1')`)) == J(JSON.parse(antesPc).plans.find(p => p.id == 'C1')));

  // cancelar la asignación: se conserva el borrador
  ({ t: T1, s: S1 } = tpl()); carga('60'); w.__ok = false; w.__confirms.length = 0; const dr0 = J(ev('aed')), pls0 = J(ev('st.plsem'));
  clk('.pls-cab [data-a=plsasig]');
  T('3 · al CANCELAR no se abre el panel, no se guarda nada y el editor conserva TODOS los cambios (el borrador es idéntico)', conf().length == 1 && !q('.pls-as') && ev('PLU.asig') === null && J(ev('aed')) == dr0 && J(ev('st.plsem')) == pls0 && tLoad() == '40 kg' && !!q('.aed'));
  w.__ok = true;

  // los cambios se detectan de nuevo al CONFIRMAR la asignación (la plantilla se modificó después de abrir la vista previa)
  ({ t: T1, s: S1 } = tpl()); clk('[data-a=aecancel]'); w.__confirms.length = 0;
  clk('.pls-cab [data-a=plsasig]'); asigna('pc', F(7));
  T('3 · sin cambios pendientes, abrir el panel de asignar NO pregunta nada', conf().length == 0 && !!q('.pls-as') && /1 sesión/.test(txt('.pls-pt')));
  const sigVista = q('[data-a=plsasok]').dataset.sig;
  ev(`PLU.ab[${J(S1)}]=true`); ev('render()'); clk(`[data-a=plsedit][data-id="${S1}"]`); carga('60');
  w.__ok = false; w.__confirms.length = 0; clk('[data-a=plsasok]');
  T('3 · con el panel ya abierto, se edita la sesión (60) y se pulsa «Asignar»: vuelve a preguntar y, al cancelar, no se asigna nada y el borrador sigue', conf().length == 1 && recibido('pc', F(7)) === null && ev('aed.tpl') == T1 && ev('aeItems()[0].load') == '60 kg' && !!q('.pls-as') && tLoad() == '40 kg');
  w.__ok = true; w.__confirms.length = 0; clk('[data-a=plsasok]');
  T('3 · al aceptar se guarda y se asigna LA VERSIÓN CONFIRMADA (60 kg), no la antigua; la vista previa que se enseñó coincide', conf().length == 1 && recibido('pc', F(7)) == '60 kg' && tLoad() == '60 kg' && ev('aed') === null && !!sigVista);

  // si al guardar cambia lo que enseña la vista previa, se enseña la nueva ANTES de asignar
  ({ t: T1, s: S1 } = tpl()); clk('[data-a=aecancel]'); clk('.pls-cab [data-a=plsasig]'); asigna('pc', F(7)); const sig0 = q('[data-a=plsasok]').dataset.sig;
  clk(`[data-a=plsedit][data-id="${S1}"]`); set('.aed #aen', 'Sesión renombrada'); w.__ok = true; w.__confirms.length = 0; clk('[data-a=plsasok]');
  T('3 · si al guardar la sesión cambia lo que ENSEÑABA la vista previa (nombre), no se asigna: se enseña la nueva y se avisa', conf().length == 1 && recibido('pc', F(7)) === null && /ha cambiado desde que abriste la vista previa/.test(msg()) && /Sesión renombrada/.test(txt('.pls-pv')) && q('[data-a=plsasok]').dataset.sig != sig0 && ev('aed') === null && tName() == 'Sesión renombrada');
  w.__confirms.length = 0; clk('[data-a=plsasok]');
  T('3 · al volver a pulsar «Asignar» (ya sin cambios pendientes ni preguntas) se asigna exactamente lo que enseña la vista previa', conf().length == 0 && ev(`st.clients.find(x=>x.id=='pc').plans.some(p=>p.date=='${F(7)}'&&p.name=='Sesión renombrada')`));

  // duplicar con cambios pendientes
  ({ t: T1, s: S1 } = tpl()); carga('60'); w.__ok = false; w.__confirms.length = 0; const dr1 = J(ev('aed'));
  clk('.pls-cab [data-a=plsdup]');
  T('3 · duplicar con cambios pendientes pregunta («…antes de duplicarla?») y, al cancelar, no crea ninguna copia y el borrador sigue idéntico', conf().length == 1 && /antes de duplicarla\?/.test(conf()[0]) && ev('st.plsem.length') == 1 && J(ev('aed')) == dr1 && tLoad() == '40 kg');
  w.__ok = true; w.__confirms.length = 0; clk('.pls-cab [data-a=plsdup]');
  T('3 · al aceptar se guarda la sesión (60 kg) y se duplica ESA versión: la copia y la original llevan 60 kg', conf().length == 1 && ev('st.plsem.length') == 2 && ev('st.plsem.map(p=>p.days[0].ses[0].items[0].load).join()') == '60 kg,60 kg' && ev('aed') === null && /\(copia\)/.test(ev('PLU.id&&plsPorId(PLU.id).name')));
  // sin cambios pendientes: duplicar y asignar no preguntan nada (ni con el editor abierto pero sin tocar)
  ({ t: T1, s: S1 } = tpl()); w.__confirms.length = 0; clk('.pls-cab [data-a=plsdup]');
  T('3 · con el editor abierto SIN cambios, duplicar no pregunta', conf().length == 0 && ev('st.plsem.length') == 2);
  ev('aed=null;PLU=plsNuevoUI();PLU.id=st.plsem[0].id;render()'); w.__confirms.length = 0; clk('.pls-cab [data-a=plsdup]'); clk('.pls-cab [data-a=plsasig]');
  T('3 · y sin ningún editor abierto, duplicar y abrir asignar tampoco', conf().length == 0 && ev('st.plsem.length') == 3 && !!q('.pls-as') === false || (conf().length == 0 && ev('st.plsem.length') == 3));

  // errores de validación: se impide asignar o duplicar y se conserva el borrador
  ({ t: T1, s: S1 } = tpl()); set('.aed #aen', ''); w.__ok = true; w.__confirms.length = 0; const dr2 = J(ev('aed'));
  clk('.pls-cab [data-a=plsasig]');
  T('3 · con un error de validación (sesión sin nombre) se pregunta, pero al intentar guardar NO se asigna: aviso claro, panel sin abrir', conf().length == 1 && /Pon un nombre/.test(msg()) && !q('.pls-as') && ev('PLU.asig') === null && J(ev('st.plsem')).includes('"load":"40 kg"'));
  T('3 · y el borrador se conserva tal cual (con el error) para corregirlo', J(ev('aed')) == dr2 && ev('aed.draft.name') === '' && !!q('.aed'));
  w.__confirms.length = 0; clk('.pls-cab [data-a=plsdup]');
  T('3 · lo mismo al duplicar: no se crea copia, aviso y borrador intacto', conf().length == 1 && /Pon un nombre/.test(msg()) && ev('st.plsem.length') == 1 && J(ev('aed')) == dr2);
  set('.aed #aen', 'Con nombre'); carga('60'); w.__confirms.length = 0; clk('.pls-cab [data-a=plsasig]');
  T('3 · corregido el error, asignar guarda (nombre y 60 kg) y continúa', conf().length == 1 && tName() == 'Con nombre' && tLoad() == '60 kg' && !!q('.pls-as'));
  // error de validación con el panel ya abierto
  ({ t: T1, s: S1 } = tpl()); const nom0 = tName(); clk('[data-a=aecancel]'); clk('.pls-cab [data-a=plsasig]'); asigna('pc', F(7)); clk(`[data-a=plsedit][data-id="${S1}"]`); set('.aed #aen', ''); w.__confirms.length = 0;
  clk('[data-a=plsasok]');
  T('3 · con el panel abierto y la sesión en edición sin nombre: no se asigna, se avisa y el borrador y el panel se conservan', conf().length == 1 && /Pon un nombre/.test(msg()) && recibido('pc', F(7)) === null && ev('aed.draft.name') === '' && !!q('.pls-as') && tName() == nom0 && !!nom0);

  // los cambios pendientes de OTRA plantilla no bloquean esta
  seed(); ev(`(()=>{const a=plsCrea('Plantilla uno');plsAnade(a,0,st.routines[0]);const b=plsCrea('Plantilla dos');plsAnade(b,0,st.routines[1]);save()})()`);
  const sa = ev('st.plsem[0].days[0].ses[0].id'); ev(`RUTS='pl';PLU=plsNuevoUI();PLU.id=st.plsem[0].id;PLU.ab[${J(sa)}]=true`); tab('rut'); clk(`[data-a=plsedit][data-id="${sa}"]`); carga('60');
  w.__confirms.length = 0; ev(`plsAccion('plsasig',{dataset:{id:st.plsem[1].id}})`);
  T('3 · asignar OTRA plantilla (sin cambios pendientes) no pregunta aunque haya una sesión de la primera a medias', conf().length == 0 && ev('PLU.id') == ev('st.plsem[1].id') && ev('aed.tpl') == ev('st.plsem[0].id') && ev('aeSucio()') === true);
  w.__ok = false; ev(`plsAccion('plsasig',{dataset:{id:st.plsem[0].id}})`);
  T('3 · y asignar LA PRIMERA (la de la sesión a medias) sí pregunta, aunque se pida desde otra pantalla de Rutinas', conf().length == 1 && ev('aed.tpl') == ev('st.plsem[0].id'));
  w.__ok = true;

  // la huella de la vista previa (función pura)
  const L1 = ev(`(()=>{const c=st.clients[0];const p=plsCrea('H');plsAnade(p,0,st.routines[0]);plsAnade(p,2,st.routines[1]);return [plsFirma(plsPlan(p,c,'${F(7)}')),plsFirma(plsPlan(p,c,'${F(7)}')),plsFirma(plsPlan(p,c,'${F(8)}')),(p.days[0].ses[0].name='Otro',plsFirma(plsPlan(p,c,'${F(7)}'))),(p.days[0].ses[0].items[0].load='99 kg',plsFirma(plsPlan(p,c,'${F(7)}')))]})()`);
  T('3 · plsFirma: igual para lo mismo, distinta si cambian las fechas o el nombre, y NO depende de lo que la vista previa no enseña (la carga)', L1[0] == L1[1] && L1[0] != L1[2] && L1[0] != L1[3] && L1[3] == L1[4] && /^[0-9a-z]+$/.test(L1[0]));

  T('sin errores de JavaScript durante la prueba', errs.length === 0);
});
