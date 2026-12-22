// Rutinas › Plantillas semanales (PR 5B: js/04o-plantillas-semanales.js, js/04p-plantillas-ui.js) y recuperación de la semana antigua (st.week). Datos FICTICIOS, fechas relativas a hoy.
// Cubre: Rutinas con dos apartados (Mis rutinas sin cambios), crear / renombrar / duplicar / eliminar plantillas, varias sesiones por día, editar una sesión de la plantilla (borrador, guardar / cancelar),
// independencia total (rutinas ↔ plantilla ↔ sesiones asignadas), asignar a UN paciente con vista previa (nunca sobrescribe; avisa solo ante duplicados o sesiones ya existentes), «Guardar como plantilla»
// desde un plan semanal, conversión de la semana antigua (idempotente, sin pérdidas, no vuelve si se borra) y copias de seguridad antiguas. La sincronización entre dispositivos está en tests/plantillas-sync.js.
const { open } = require('./lib.js');
const H = open({ jspdf: true });
H.run(async ({ w, d, clk, set, tab, T, S, flush, errs }) => {
  const ev = c => w.eval(c), J = JSON.stringify, cp = o => JSON.parse(JSON.stringify(o));
  const q = s => d.querySelector(s), qa = s => [...d.querySelectorAll(s)], txt = s => (q(s) ? q(s).textContent.replace(/\s+/g, ' ').trim() : '');
  const ids = ev('all().filter(e=>!isoOf(e)).slice(0,6).map(e=>e.id)'), HOY = ev('today()');
  const suma = (f, n) => new Date(Date.UTC(+f.slice(0, 4), +f.slice(5, 7) - 1, +f.slice(8)) + n * 864e5).toISOString().slice(0, 10);
  const F = n => suma(HOY, n), LUN = ev('entLunes(today())');
  const it = (e, o) => Object.assign({ e, sets: 3, reps: '10', hold: '', rest: '', load: '', note: '' }, o || {});
  const inp = (sel, v) => { const e = q(sel); e.value = v; e.dispatchEvent(new w.Event('input', { bubbles: true })); };
  const chg = (sel, v) => { const e = q(sel); e.value = v; e.dispatchEvent(new w.Event('change', { bubbles: true })); };
  const pac = id => ev(`st.clients.find(x=>x.id=='${id}')`), pls = () => ev('st.plsem');
  const reset = () => { ev(`PLU=plsNuevoUI();RUTS='mis';CG=cgNuevo();ENTS.clear();SES=null;aed=null;ER=null;BG=null;SX=null`); w.__ok = true; w.__confirms.length = 0; };
  const dias = () => qa('.pls-d').map(s => s.querySelector('.pls-dh b').textContent);
  const sesDia = i => qa('.pls-d')[i].querySelectorAll('.ent-s');

  // ============ 0. La semana antigua del arranque (datos de demostración: lunes → r1, miércoles → r2) se recupera como plantilla ============
  const week0 = J(ev('st.week')), r1 = cp(ev("st.routines.find(r=>r.id=='r1')")), r2 = cp(ev("st.routines.find(r=>r.id=='r2')"));
  T('0 · al arrancar, la semana de trabajo antigua se recupera UNA vez como plantilla «Mi semana (recuperada)» con id fijo', pls().length == 1 && pls()[0].id == 'wt-legado' && pls()[0].name == 'Mi semana (recuperada)' && ev('st.semMig') == 1);
  T('0 · con una sesión el lunes (copia de r1) y otra el miércoles (copia de r2); el resto de días, vacíos', pls()[0].days.length == 7 && pls()[0].days[0].ses.length == 1 && pls()[0].days[2].ses.length == 1 && [1, 3, 4, 5, 6].every(i => pls()[0].days[i].ses.length == 0) && pls()[0].days[0].ses[0].name == r1.name && J(pls()[0].days[0].ses[0].items) == J(r1.items) && J(pls()[0].days[2].ses[0].items) == J(r2.items));
  T('0 · contenido determinista (ids fijos, sin fechas): dos dispositivos producen exactamente el mismo registro', pls()[0].days[0].ses[0].id == 'ts-legado-0' && pls()[0].days[2].ses[0].id == 'ts-legado-2' && pls()[0].cre === '');
  T('0 · st.week NO se toca (sigue como estaba: no se pierde nada, las versiones antiguas la siguen viendo)', J(ev('st.week')) == week0);
  T('0 · idempotente: volver a llamar no cambia nada ni duplica', ev('semanaMigra()') === false && pls().length == 1 && J(ev('st.week')) == week0);
  ev("st.plsem=[];save()"); T('0 · si el usuario la borra, NO vuelve (marcador st.semMig)', ev('semanaMigra()') === false && pls().length == 0);
  ev("st.semMig=undefined;delete st.semMig;st.week={};save()"); T('0 · sin semana con rutinas no se crea nada ni se deja marcador (se recuperará si otro dispositivo antiguo la rellena)', ev('semanaMigra()') === false && pls().length == 0 && ev('st.semMig') === undefined);
  ev("st.week={4:'r2'}"); T('0 · y si luego aparece una semana, se recupera (con sus sesiones en su día)', ev('semanaMigra()') === true && pls().length == 1 && pls()[0].days[4].ses.length == 1 && ev('st.semMig') == 1);
  ev("st.plsem=[];st.week={0:'r1',2:'r2'};st.semMig=1;save()");

  // ============ 1. Rutinas con dos apartados ============
  tab('rut');
  T('1 · Rutinas tiene el selector «Mis rutinas | Plantillas semanales» y por defecto enseña Mis rutinas (el editor de siempre, sin cambios)', !!q('.rsec') && qa('.rsec button').map(b => b.textContent).join() == 'Mis rutinas,Plantillas semanales' && q('.rsec button.on').textContent == 'Mis rutinas' && !!q('.split .pane-l') && !!q('[data-a=bladd]') && !q('.plsw'));
  T('1 · Mis rutinas conserva sus controles de siempre (eliminar, duplicar, añadir bloque, ejercicios)', !!q('[data-a=delr]') && !!q('[data-a=erduprut]') && !!q('[data-a=bladd]') && !!q('.bli'));
  clk('[data-a=plsec][data-v=pl]');
  T('1 · «Plantillas semanales» enseña la biblioteca de plantillas (sin el editor de rutinas)', q('.rsec button.on').textContent == 'Plantillas semanales' && !!q('.plsw') && !q('.split') && ev('RUTS') == 'pl');
  T('1 · sin plantillas: aviso claro con «Crear la primera»', /Aún no tienes plantillas semanales/.test(txt('.plsw')) && !!q('.plsw [data-a=plsnueva]'));
  clk('[data-a=plsec][data-v=mis]'); T('1 · volver a Mis rutinas deja todo como estaba', !!q('.split') && !q('.plsw') && q('.rsec button.on').textContent == 'Mis rutinas');
  clk('[data-a=plsec][data-v=pl]'); tab('hoy'); tab('rut'); T('1 · el apartado elegido se recuerda al volver a la pestaña (como cualquier pestaña)', ev('RUTS') == 'pl' && !!q('.plsw'));
  ev(`RUTS='mis'`);

  // ============ 2. Crear, renombrar, duplicar y eliminar ============
  tab('rut'); clk('[data-a=plsec][data-v=pl]'); clk('[data-a=plsnueva]');
  const t1 = pls()[0];
  T('2 · «Nueva plantilla» crea una con id estable, nombre por defecto, siete días vacíos y la abre para editarla', pls().length == 1 && /^wt/.test(t1.id) && /Plantilla semanal/.test(t1.name) && t1.days.length == 7 && t1.days.every(x => Array.isArray(x.ses) && x.ses.length == 0) && !!q('.pls-e') && q('#plsn').value == t1.name);
  T('2 · el editor enseña los siete días (lunes a domingo) cada uno con «Añadir sesión»', dias().join() == 'Lunes,Martes,Miércoles,Jueves,Viernes,Sábado,Domingo' && qa('.pls-d .pls-add').length == 7);
  chg('#plsn', '  Pretemporada   fuerza  '); T('2 · renombrar (al terminar de escribir): espacios limpios y se guarda', pls()[0].name == 'Pretemporada fuerza');
  chg('#plsn', '   '); T('2 · un nombre vacío no se acepta (se conserva el anterior)', pls()[0].name == 'Pretemporada fuerza' && q('#plsn').value == 'Pretemporada fuerza');
  chg('#plsn', 'N'.repeat(120)); T('2 · el nombre se limita a 80 caracteres', pls()[0].name.length == 80);
  chg('#plsn', 'Pretemporada fuerza');
  clk('[data-a=plsdup]');
  T('2 · «Duplicar» crea otra independiente: nombre «… (copia)», id nuevo, y la abre', pls().length == 2 && pls()[1].name == 'Pretemporada fuerza (copia)' && pls()[1].id != pls()[0].id && q('#plsn').value == 'Pretemporada fuerza (copia)');
  clk('[data-a=plsdel]'); T('2 · «Eliminar» pide una segunda pulsación', pls().length == 2 && /¿Eliminar plantilla\?/.test(txt('.pls-cab')));
  clk('[data-a=plsdel]'); T('2 · y a la segunda elimina SOLO esa (vuelve a la lista con la otra)', pls().length == 1 && pls()[0].name == 'Pretemporada fuerza' && !q('.pls-e') && /Pretemporada fuerza/.test(txt('.pls-l')));
  T('2 · la lista enseña nombre y resumen («Sin sesiones»)', /Sin sesiones/.test(txt('.pls-l .pls-t small')));

  // ============ 3. Sesiones de una plantilla: varias por día, copias independientes ============
  clk('[data-a=plsabre]'); const tid = ev('PLU.id');
  clk('.pls-d:nth-of-type(1) [data-a=plsadd]');
  T('3 · «Añadir sesión» ofrece una sesión vacía o copiar una de Mis rutinas', !!q('.pls-d .cg-pk') && /Sesión nueva, vacía/.test(txt('.cg-pk')) && qa('#plsl [data-a=plspick]').length == 2);
  clk('#plsl [data-a=plspick][data-r=r1]');
  T('3 · copiar una rutina añade ESA sesión al día (con sus ejercicios) y avisa de que es independiente', pls()[0].days[0].ses.length == 1 && pls()[0].days[0].ses[0].name == r1.name && pls()[0].days[0].ses[0].items.length == r1.items.length && sesDia(0).length == 1);
  clk('.pls-d:nth-of-type(1) [data-a=plsadd]'); clk('#plsl [data-a=plspick][data-r=r2]');
  T('3 · VARIAS sesiones en el mismo día (el lunes tiene dos)', pls()[0].days[0].ses.length == 2 && sesDia(0).length == 2 && /2 sesiones/.test(txt('.pls-d .pls-dh')));
  ev("st.routines.find(r=>r.id=='r1').items[0].load='99 kg';st.routines.find(r=>r.id=='r1').name='Renombrada'");
  T('3 · independencia: cambiar la rutina después NO cambia la sesión de la plantilla', pls()[0].days[0].ses[0].items[0].load != '99 kg' && pls()[0].days[0].ses[0].name == r1.name);
  ev("st.routines=st.routines.filter(r=>r.id!='r1');save();render()");
  T('3 · …ni borrarla de Mis rutinas la rompe (la plantilla sigue con su copia)', pls()[0].days[0].ses[0].items.length == r1.items.length && sesDia(0).length == 2);
  ev(`st.routines.unshift(${J(r1)});save()`);
  clk('.pls-d:nth-of-type(3) [data-a=plsadd]'); clk('.pls-d:nth-of-type(3) [data-a=plspick][data-r=""]');
  T('3 · una sesión vacía se abre directamente para editarla (nombre, ejercicios) con el editor de asignadas', ev('aed&&aed.tpl') == tid && !!q('.pls-d .aed') && /Editar sesión de la plantilla/.test(txt('.aed')) && !q('#aef') && q('#aen').value == 'Sesión');
  inp('#aen', 'Movilidad miércoles'); ev(`blAnade(aeCont(),${J(ids[3])},'')`); ev('render()');
  T('3 · se editan los ejercicios con el MISMO editor (bloques, series, selector) sobre un borrador: la plantilla no cambia hasta «Guardar»', pls()[0].days[2].ses[0].name == 'Sesión' && pls()[0].days[2].ses[0].items.length == 0 && ev('aeCont().items.length') == 1);
  clk('[data-a=aeadd]'); T('3 · el selector de ejercicios reconoce el destino: «Sesión … · plantilla …»', !!q('.sxov') && txt('.sxdest b') == 'Sesión «Movilidad miércoles» · plantilla «Pretemporada fuerza»'); clk('[data-a=sxcancel]');
  clk('[data-a=aesave]');
  T('3 · «Guardar» actualiza ESA sesión de la plantilla (mismo id) y cierra el editor', pls()[0].days[2].ses[0].name == 'Movilidad miércoles' && pls()[0].days[2].ses[0].items.length == 1 && !ev('aed') && !q('.pls-d .aed'));
  clk('.pls-d:nth-of-type(3) [data-a=plsedit]'); inp('#aen', 'No guardado'); clk('[data-a=aecancel]');
  T('3 · «Cancelar» (con cambios, tras confirmar) no toca la plantilla', w.__confirms.length == 1 && pls()[0].days[2].ses[0].name == 'Movilidad miércoles' && !ev('aed'));
  w.__confirms.length = 0;
  // menú ⋯: subir / bajar / pasar de día / quitar
  clk('.pls-d:nth-of-type(1) .ent-s .ent-sm'); clk('.pls-d:nth-of-type(1) [data-a=plsmn]');
  const n0 = pls()[0].days[0].ses.map(s => s.name).join();
  T('3 · el menú «⋯» de una sesión ofrece subir, bajar, pasar a otro día y quitar', !!q('.pls-d .ent-mn [data-a=plsmv][data-d="1"]') && !!q('.pls-d .ent-mn [data-a=plsdia]') && !!q('.pls-d .ent-mn [data-a=plsquita]') && q('.pls-d .ent-mn [data-a=plsmv][data-d="-1"]').disabled);
  clk('.pls-d .ent-mn [data-a=plsmv][data-d="1"]'); T('3 · «Bajar» cambia el orden dentro del día', pls()[0].days[0].ses.map(s => s.name).join() != n0 && pls()[0].days[0].ses.length == 2);
  const sid = pls()[0].days[0].ses[1].id; ev(`PLU.ab[${J(sid)}]=true;PLU.mn=${J(sid)}`); ev('render()');
  clk(`.pls-d .ent-mn [data-a=plsdia][data-d="4"]`);
  T('3 · «Pasar a» otro día la mueve (queda la última de ese día) sin perder nada', pls()[0].days[0].ses.length == 1 && pls()[0].days[4].ses.length == 1 && pls()[0].days[4].ses[0].id == sid);
  ev(`PLU.ab[${J(sid)}]=true;PLU.mn=${J(sid)}`); ev('render()'); clk('.pls-d .ent-mn [data-a=plsquita]'); T('3 · «Quitar» pide una segunda pulsación', pls()[0].days[4].ses.length == 1); clk('.pls-d .ent-mn [data-a=plsquita]');
  T('3 · y a la segunda la quita SOLO de la plantilla', pls()[0].days[4].ses.length == 0 && pls()[0].days[0].ses.length == 1 && pls()[0].days[2].ses.length == 1);
  T('3 · la lista resume las sesiones y los días (2 sesiones · Lun · Mié)', (clk('[data-a=plsvol]'), /2 sesiones · Lun · Mié/.test(txt('.pls-l'))));

  // ============ 4. Asignar a UN paciente ============
  ev(`st.clients=[{id:'pa',name:'Paciente Ficticio A',notes:'',cases:[],weeks:[],plans:[]},{id:'pb',name:'Paciente Ficticio B',notes:'',cases:[],weeks:[],plans:[]}];st.cc=null;save();render()`);
  clk('[data-a=plsabre]'); clk('.pls-cab [data-a=plsasig]');
  T('4 · «Asignar a un paciente» abre el panel: paciente, fecha de inicio (próximo lunes por defecto) y aviso si no se elige paciente', !!q('.pls-as') && q('#plsai').value == ev('plsInicioDefecto()') && ev('entDow(plsInicioDefecto())') == 0 && q('#plsac').value == '' && q('[data-a=plsasok]').disabled);
  chg('#plsac', 'pa'); chg('#plsai', F(7));
  T('4 · con paciente y fecha: vista previa compacta (nº de sesiones, rango y una fila por sesión con su fecha)', /2 sesiones/.test(txt('.pls-pt')) && qa('.pls-pv li').length == 2 && new RegExp(ev(`fmtC('${F(7)}')`)).test(txt('.pls-pv li:nth-child(1)')) && /Asignar 2 sesiones/.test(txt('[data-a=plsasok]')) && !q('[data-a=plsasok]').disabled);
  const inicio = LUN, plansA = () => pac('pa').plans;
  chg('#plsai', inicio); const pv = txt('.pls-pv');
  clk('[data-a=plsasok]');
  const asig = plansA().slice();
  T('4 · asignar crea SESIONES SUELTAS con fecha en el paciente (lunes y miércoles de esa semana), no un plan semanal', asig.length == 2 && asig.some(p => p.date == inicio && p.name == r2.name) && asig.some(p => p.date == suma(inicio, 2) && p.name == 'Movilidad miércoles') && (pac('pa').weeks || []).length == 0);
  T('4 · son copias INDEPENDIENTES (otras referencias, mismos ejercicios) y se leen con entSesiones (como cualquier sesión)', asig.every(p => p.items.length >= 1 && p.cre == HOY) && ev("entSesiones(st.clients[0]).length") == 2 && ev("st.clients[0].plans[0].items!==st.plsem[0].days[0].ses[0].items&&st.clients[0].plans[1].items!==st.plsem[0].days[2].ses[0].items"));
  T('4 · se avisa con una línea y un botón «Ver en el calendario»; el panel se cierra y el paciente elegido se olvida', /2 sesiones asignadas a Paciente Ficticio A/.test(txt('.pls-ok')) && !!q('.pls-ok [data-a=plsver]') && !q('.pls-as') && ev('PLU.cid') === '');
  ev(`st.plsem[0].days[0].ses[0].name='Cambiada después';st.plsem[0].days[0].ses[0].items[0].load='77 kg';save()`);
  T('4 · independencia: cambiar la plantilla DESPUÉS no toca lo ya asignado', !plansA().some(p => p.name == 'Cambiada después' || p.items.some(i => i.load == '77 kg')));
  clk('[data-a=plsvol]'); clk('[data-a=plsabre]'); clk('.pls-cab [data-a=plsdel]'); clk('.pls-cab [data-a=plsdel]');
  T('4 · y eliminar la plantilla tampoco borra las sesiones ya asignadas', pls().length == 0 && plansA().length == 2);
  // plantilla nueva para probar conflictos
  reset(); tab('rut'); clk('[data-a=plsec][data-v=pl]'); clk('[data-a=plsnueva]'); chg('#plsn', 'Semana test');
  clk('.pls-d:nth-of-type(1) [data-a=plsadd]'); clk('#plsl [data-a=plspick][data-r=r2]'); clk('.pls-d:nth-of-type(1) [data-a=plsadd]'); clk('#plsl [data-a=plspick][data-r=r1]');
  clk('.pls-d:nth-of-type(2) [data-a=plsadd]'); clk('.pls-d:nth-of-type(2) [data-a=plspick][data-r=""]'); clk('[data-a=aecancel]');   // sesión VACÍA el martes: no se asigna
  T('4 · (preparación) una plantilla con 2 sesiones el lunes y una vacía el martes', pls()[0].days[0].ses.length == 2 && pls()[0].days[1].ses.length == 1 && pls()[0].days[1].ses[0].items.length == 0);
  clk('.pls-cab [data-a=plsasig]'); chg('#plsac', 'pb'); chg('#plsai', F(14));
  T('4 · las sesiones sin ejercicios no se asignan y la vista previa lo dice', qa('.pls-pv li').length == 2 && /no tiene ejercicios y no se asignará/.test(txt('.pls-as')));
  ev(`entCrea(st.clients[1],'${F(14)}','Ya tenía esta',st.routines.find(r=>r.id=='r2'))`); ev('save();render()');
  T('4 · si el paciente YA tiene sesiones ese día se avisa («ya tiene 1 sesión ese día: se conservan»)', /ya tiene 1 sesión ese día: se conservan/.test(txt('.pls-pv')));
  chg('#plsai', suma(LUN, 15)); T('4 · si la fecha de inicio no es lunes se explica cómo cae el lunes de la plantilla', /no es lunes/.test(txt('.pls-as')) && /martes/.test(txt('.pls-nt')));
  chg('#plsai', F(14));
  const antes = J(pac('pb').plans); clk('[data-a=plsasok]');
  const despues = pac('pb').plans;
  T('4 · asignar NUNCA sobrescribe: la sesión que el paciente ya tenía sigue intacta y las nuevas van a continuación (orden en el día)', despues.length == 3 && JSON.stringify(despues.find(p => p.name == 'Ya tenía esta')) == JSON.stringify(JSON.parse(antes)[0]) && ev(`entDia(st.clients[1],'${F(14)}').map(s=>s.nombre).join()`) == 'Ya tenía esta,' + r2.name + ',' + r1.name);
  // duplicado exacto → confirmación
  clk('[data-a=plsvol]'); clk('[data-a=plsabre]'); clk('.pls-cab [data-a=plsasig]'); chg('#plsac', 'pb'); chg('#plsai', F(14));
  T('4 · una sesión idéntica ya existente se marca en la vista previa («ya tiene una igual ese día»)', qa('.pls-pv li.dup').length == 2 && /ya tiene una igual/.test(txt('.pls-pv')));
  w.__ok = false; w.__confirms.length = 0; clk('[data-a=plsasok]');
  T('4 · y al asignar de nuevo pregunta; si se dice que no, no se crea NADA', w.__confirms.length == 1 && /duplicar/.test(w.__confirms[0]) && pac('pb').plans.length == 3);
  w.__ok = true; clk('[data-a=plsasok]'); T('4 · si se confirma, se asigna (nunca borra ni mezcla)', pac('pb').plans.length == 5);
  clk('.pls-ok [data-a=plsver]');
  T('4 · «Ver en el calendario» abre el calendario general en la fecha de inicio, con ese paciente filtrado', ev('tab') == 'cal' && ev('CG.sel') == F(14) && ev('CG.fp') == 'pb' && !!q('.cg-chs') && /Paciente Ficticio B/.test(txt('#cg-dia')));
  T('4 · la asignación no toca los planes semanales ni st.week', (pac('pb').weeks || []).length == 0 && J(ev('st.week')) == week0);
  ev("st.clients[1].plans=[]"); reset();

  // ============ 5. Desde la ficha del paciente ============
  ev("st.plsem=[];plsCrea('Plantilla uno');plsCrea('Plantilla dos');save()");
  tab('cli'); clk('#plist [data-a=selc][data-id=pa]'); clk('[data-a=ptab][data-v=ej]'); clk('[data-a=entdmn]'); clk('[data-a=enttodo]');
  T('5 · en la ficha, el menú «⋯» › planes asignados ofrece «Asignar plantilla semanal» (ya no «Asignar mi semana actual»)', !!q('[data-a=plsasigdesde]') && !q('[data-a=awc]') && /Asignar plantilla semanal/.test(txt('[data-a=plsasigdesde]')));
  clk('[data-a=plsasigdesde]');
  T('5 · lleva a Rutinas › Plantillas semanales con el paciente ya elegido (aviso «Asignar a …» y botón «Asignar» en cada plantilla)', ev('tab') == 'rut' && ev('RUTS') == 'pl' && ev('PLU.cid') == 'pa' && /Asignar a Paciente Ficticio A/.test(txt('.pls-ban')) && qa('.pls-f [data-a=plsasig]').length == 2 && pls().length == 2);
  clk('[data-a=plscid]'); T('5 · el aviso se puede cancelar', ev('PLU.cid') === '' && !q('.pls-ban'));
  // un plan semanal ya asignado → «Guardar como plantilla»
  ev(`(()=>{const it=${it.toString()};st.clients[0].weeks=[{id:'wk1',date:'${LUN}',start:'${LUN}',name:'Plan de la fase 1',note:'',days:['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'].map((x,i)=>({day:x,name:i==0||i==3?'Día '+x:'',items:i==0||i==3?[it(${J(ids[0])},{load:'50 kg'}),it(${J(ids[1])})]:[]}))}];st.plsem=[];save()})()`);
  tab('cli'); clk('#plist [data-a=selc][data-id=pa]'); clk('[data-a=ptab][data-v=ej]'); clk('[data-a=entdmn]'); clk('[data-a=enttodo]');
  T('5 · cada plan semanal asignado ofrece «Guardar como plantilla» (antes «Copiar a mi semana»)', !!q('[data-a=plsdesde]') && !q('[data-a=wcopy]') && /Guardar como plantilla/.test(txt('[data-a=plsdesde]')));
  clk('[data-a=plsdesde]');
  T('5 · crea una plantilla con los días con contenido (lunes y jueves), copia independiente, y no cambia el plan del paciente', pls().length == 1 && pls()[0].name == 'Plan de la fase 1' && pls()[0].days[0].ses.length == 1 && pls()[0].days[3].ses.length == 1 && pls()[0].days[1].ses.length == 0 && pls()[0].days[0].ses[0].items[0].load == '50 kg' && pls()[0].days[0].ses[0].items !== pac('pa').weeks[0].days[0].items && pac('pa').weeks.length == 1);
  ev("st.clients[0].weeks=[];st.plsem=[];save()"); reset();

  // ============ 6. Hoy, Progreso, Informes y PDF ven las sesiones asignadas como cualquier otra ============
  ev('st.clients[0].plans=[];st.clients[0].weeks=[];st.clients[0].notasdia=[];st.plsem=[];save()');
  ev(`(()=>{const it=${it.toString()};st.routines.push({id:'rp',name:'Con carga',items:[it(${J(ids[0])},{load:'60 kg'})]});const c=st.clients[0],dw=entDow(today());
    const p=plsCrea('Para hoy');plsAnade(p,dw,st.routines.find(r=>r.id=='rp'));plsAsigna(p,c,entLunes(today()));      /* una sesión HOY */
    plsAsigna(p,c,entSuma(entLunes(today()),-14));                                                              /* y otra hace dos semanas (pasada) */
    plsAsigna(p,c,entSuma(entLunes(today()),14));                                                               /* y otra dentro de dos semanas (futura) */
    plsCrea('PLANTILLA-SOLO-XYZ');save()})()`);
  tab('hoy'); T('6 · las sesiones asignadas desde una plantilla entran en «Plan de hoy» el día que les toca', qa('#app [data-a=fichac]').length == 1 && /Con carga/.test(txt('#app')));
  T('6 · y en la lectura común (entSesiones): tres sesiones, cada una una sola vez', ev("entSesiones(st.clients[0]).length") == 3 && ev("new Set(entSesiones(st.clients[0]).map(s=>s.id)).size") == 3);
  const pts = () => { const L = ev('prVars(st.clients[0],"","")'); const v = L.find(z => z.id == 'c:' + ids[0] + '|kg'); return v ? v.p.map(x => [x.d, x.v]) : []; };
  T('6 · Progreso las lee como sesiones normales: la pasada y la de hoy cuentan, la futura NO', pts().length == 2 && pts().some(p => p[0] == HOY) && pts().some(p => p[0] == suma(LUN, -14) || p[0] == suma(ev(`entSuma(entLunes(today()),-14)`), ev('entDow(today())'))) && !pts().some(p => p[0] > HOY));
  const per = `{ok:true,from:'${F(-60)}',to:'${F(60)}'}`;
  T('6 · Informes (por fecha real) tampoco cuenta la futura (hoy como referencia)', ev(`infiSesionesPeriodo(st.clients[0],${per},'${HOY}').length`) == 2);
  T('6 · las PLANTILLAS en sí no entran en Informes, Progreso ni PDF (solo lo asignado, que son sesiones de ese paciente)', !/PLANTILLA-SOLO-XYZ/.test(J(ev(`(()=>{const c=st.clients[0];return {pdf:entSpecSemana(c,entLunes(today())),pr:prVars(c,'',''),inf:infiEjercicio(c,{per:${per}},'${HOY}'),ses:entSesiones(c).map(s=>s.nombre)}})()`))));
  ev("st.clients[0].plans=[];st.plsem=[];st.routines=st.routines.filter(r=>r.id!='rp');save()");

  // ============ 7. Copias de seguridad antiguas ============
  const viejo = { custom: [], routines: [r1, r2], week: { 1: 'r1', 5: 'r2' }, active: 'r1', ov: {}, groups: [], clients: [{ id: 'kv', name: 'Antiguo', notes: '', plans: [], weeks: [], cases: [] }] };   // copia hecha ANTES de las plantillas (sin plsem, notasgen ni semMig)
  tab('dat'); set('#bk', J(viejo)); clk('[data-a=imp]'); await flush();
  T('7 · importar una copia antigua recupera su semana como plantilla (martes y sábado) y no toca st.week', pls().length == 1 && pls()[0].id == 'wt-legado' && pls()[0].days[1].ses.length == 1 && pls()[0].days[5].ses.length == 1 && J(ev('st.week')) == J({ 1: 'r1', 5: 'r2' }) && ev('st.semMig') == 1);
  set('#bk', J(viejo)); clk('[data-a=imp]'); await flush(); T('7 · importarla otra vez no duplica la plantilla (idempotente)', pls().length == 1);
  const nueva = cp(S()); set('#bk', J(nueva)); clk('[data-a=imp]'); await flush();
  T('7 · una copia NUEVA (con plantillas, anotaciones generales y marcador) se importa tal cual y las plantillas siguen siendo las mismas', pls().length == 1 && pls()[0].id == 'wt-legado' && J(cp(ev('st.plsem'))) == J(nueva.plsem));
  ev("st.plsem=[];st.notasgen=[{id:'ng-" + HOY + "',date:'" + HOY + "',text:'Nota general'}];save()"); await flush();
  const exp = ev('JSON.stringify(st)'); const e2 = JSON.parse(exp);
  T('7 · la copia exportada lleva plantillas (aquí ninguna), anotaciones generales y el marcador', Array.isArray(e2.plsem) && e2.notasgen.length == 1 && e2.semMig == 1);
  set('#bk', exp); clk('[data-a=imp]'); await flush();
  T('7 · importar esa copia (la plantilla estaba borrada a propósito) NO la hace volver', pls().length == 0 && ev('st.notasgen.length') == 1 && ev('semanaMigra()') === false);

  T('FIN · sin errores de JavaScript en toda la prueba', errs.length == 0);
});
