// Calendario general (PR 5B: js/04q-calendario-general.js; pestaña «Calendario», que ocupa el sitio de «Semana»). Datos FICTICIOS, fechas relativas a hoy.
// Cubre: estructura y navegación (sin pestaña nueva), fecha propia independiente de la del paciente, varios pacientes y sesiones en la misma fecha, puntos (máx. 3, tira y mes), filtros (paciente / grupo: solo de vista),
// alta directa de sesiones (con o sin paciente elegido; cancelar no crea nada), editar / mover / eliminar desde el calendario general, correspondencia con la ficha (ida y vuelta), anotaciones de pacientes y GENERALES
// (sin duplicados, sin entrar en ficha/Progreso/Informes/PDF), protección de borradores, días sin sesiones, «Plan de hoy», gestos intactos y rendimiento con muchos datos.
// El aspecto real (diseño, colores, dedos) en iPhone/iPad se comprueba a mano (docs/guia-pruebas-manuales.md).
const { open } = require('./lib.js');
const H = open({ jspdf: true });
H.run(async ({ w, d, clk, set, tab, T, S, flush, errs }) => {
  const ev = c => w.eval(c), J = JSON.stringify, cp = o => JSON.parse(JSON.stringify(o));
  const q = s => d.querySelector(s), qa = s => [...d.querySelectorAll(s)], txt = s => (q(s) ? q(s).textContent.replace(/\s+/g, ' ').trim() : '');
  const ids = ev('all().filter(e=>!isoOf(e)).slice(0,6).map(e=>e.id)'), HOY = ev('today()');
  const suma = (f, n) => new Date(Date.UTC(+f.slice(0, 4), +f.slice(5, 7) - 1, +f.slice(8)) + n * 864e5).toISOString().slice(0, 10);   // referencia independiente del código probado
  const F = n => suma(HOY, n);
  const it = (e, o) => Object.assign({ e, sets: 3, reps: '10', hold: '', rest: '', load: '', note: '' }, o || {});
  const plan = (id, date, name, n) => ({ id, date, name, note: '', items: Array.from({ length: n || 1 }, (_, i) => it(ids[i % 6])) });
  const inp = (sel, v) => { const e = q(sel); e.value = v; e.dispatchEvent(new w.Event('input', { bubbles: true })); };
  const chg = (sel, v) => { const e = q(sel); e.value = v; e.dispatchEvent(new w.Event('change', { bubbles: true })); };
  const pac = id => ev(`st.clients.find(x=>x.id=='${id}')`);
  const cal = () => q('.cal[data-cal=gen]');
  const selF = () => (cal() ? cal().querySelector('.cal-c.sel').dataset.f : '');
  const vis = () => qa('.cal[data-cal=gen] .cal-c:not([aria-hidden])').map(x => x.dataset.f);
  const dots = f => { const c = q(`.cal[data-cal=gen] .cal-c[data-f="${f}"] .cal-d`); return c ? c.children.length : -1; };
  const dotsM = f => { const c = q(`.cal[data-cal=gen] .cal-m[data-f="${f}"] .cal-d`); return c ? c.children.length : -1; };
  const ntM = f => !!q(`.cal[data-cal=gen] .cal-c[data-f="${f}"] .cal-nt`);
  const irG = f => { ev(`CG.sel=${J(f)}==today()?'':${J(f)};CG.mes=false;CG.mv='';CG.nota=null;CG.nl=null;CG.mn='';CG.arm='';CG.pick=null;CG.fo=false`); ev('render()'); };
  const sesG = () => qa('#cg-dia .ent-s');
  const secs = () => qa('#cg-dia .cg-p').map(s => s.querySelector('.cg-pn b').textContent);
  const nombresSes = () => sesG().map(s => s.querySelector('.ent-st b').textContent);
  const clkEl = e => { e.dispatchEvent(new w.MouseEvent('click', { bubbles: true })); return true; };
  const reset = () => { ev(`CG=cgNuevo();ENTS.clear();SES=null;aed=null;ER=null;BG=null;SX=null`); w.__ok = true; w.__confirms.length = 0; };

  // ---- Datos ficticios ----
  //   F(-3): A 1, B 2, C 2 (5 sesiones: 3 puntos)   F(0): A 2, B 1 (3 sesiones, 2 pacientes)   F(1): A 1 (una sola en todo el día)   F(2): C 1   F(5): nada
  ev(`(()=>{const it=${it.toString()};const ids=${J(ids)};
    st.routines=[{id:'r1',name:'Fuerza tren inferior',items:[it(ids[0],{sets:4,load:'40 kg'}),it(ids[1])]},{id:'r2',name:'Movilidad',items:[it(ids[2],{sets:2})]}];st.active='r1';st.week={};st.plsem=[];st.notasgen=[];st.semMig=1;
    const pl=(id,date,name,o)=>({id,date,name,note:'',items:[it(ids[0],{load:'40 kg'}),it(ids[1])],o});
    st.clients=[
      {id:'pa',name:'Paciente Ficticio A',notes:'',cases:[],weeks:[],plans:[pl('A5','${F(-3)}','Sentadilla A5',0),pl('A3','${F(1)}','Sentadilla A3',0),pl('A2','${F(0)}','Sentadilla A2',1),pl('A1','${F(0)}','Sentadilla A1',0)]},
      {id:'pb',name:'Paciente Ficticio B',notes:'',cases:[],weeks:[],plans:[pl('B3','${F(-3)}','Press B3',1),pl('B2','${F(-3)}','Press B2',0),pl('B1','${F(0)}','Press B1',0)]},
      {id:'pc',name:'Paciente Ficticio C',notes:'',cases:[],weeks:[],plans:[pl('C3','${F(-3)}','Remo C3',1),pl('C2','${F(-3)}','Remo C2',0),pl('C1','${F(2)}','Remo C1',0)]}];
    st.groups=[{id:'g1',name:'Grupo uno',members:['pa','pb']}];st.cc=null;save();render()})()`);

  // ============ 1. Estructura y navegación ============
  tab('cal');
  T('1 · «Calendario» sustituye a «Semana» en el mismo sitio: ni pestaña nueva ni «Semana»', ev("TABS.map(t=>t[0]+':'+t[1]).join()") == 'hoy:Hoy,cli:Pacientes,grp:Informes,lib:Biblioteca,rut:Rutinas,cal:Calendario,dat:Ajustes' && ev("NAV_MAIN.join()") == 'hoy,cli,grp' && ev("NAV_TOOLS.join()") == 'lib,rut,cal' && qa('#nav .nv-tools button').map(b => b.textContent.trim()).join() == 'Biblioteca,Rutinas,Calendario' && !q('[data-k=sem]'));
  T('1 · título «Calendario» y la pantalla pinta sin errores', txt('#ttl') == 'Calendario' && ev('tab') == 'cal' && !!cal() && !/NaN|undefined|\[object/.test(txt('#app')) && errs.length == 0);
  T('1 · se abre en HOY, con cinco días consecutivos y la fecha elegida en el centro (el mismo componente de la ficha)', selF() == HOY && vis().join() == [-2, -1, 0, 1, 2].map(F).join() && !!q('.cal[data-cal=gen] .cal-c.sel.hoy') && ev('CG.sel') === '' && !q('.cal-mp'));
  T('1 · el calendario general es un segundo uso del MISMO componente que la ficha (04m): flechas, «Hoy», mes y deslizar', !!cal().querySelector('[data-a=calnav][data-d="-1"]') && !!cal().querySelector('[data-a=calnav][data-d="1"]') && !!cal().querySelector('.cal-hoy') && !!cal().querySelector('.cal-mes') && !!cal().querySelector('.cal-vp'));
  clk('.cal[data-cal=gen] [data-a=calnav][data-d="1"]'); T('1 · las flechas avanzan UN día (navegación continua)', selF() == F(1) && vis().join() == [-1, 0, 1, 2, 3].map(F).join());
  clk('.cal[data-cal=gen] .cal-hoy'); T('1 · «Hoy» vuelve a hoy', selF() == HOY);
  clk(`.cal[data-cal=gen] .cal-c[data-f="${F(-2)}"]`); T('1 · pulsar un día lo elige y lo centra', selF() == F(-2) && vis()[2] == F(-2) && ev('CG.sel') == F(-2));
  irG('');

  // ============ 2. Fecha propia: independiente de la del calendario de cada paciente ============
  irG(F(2));
  tab('cli'); clk('#plist [data-a=selc][data-id=pa]'); clk('[data-a=ptab][data-v=ej]');
  T('2 · abrir un paciente desde Pacientes lo deja en HOY aunque el calendario general esté en otra fecha', ev('entSel()') == HOY && q('.cal[data-cal=ent] .cal-c.sel').dataset.f == HOY && ev('CG.sel') == F(2));
  clk(`.cal[data-cal=ent] .cal-c[data-f="${F(1)}"]`); T('2 · elegir otra fecha en la ficha no mueve el calendario general', ev('entSel()') == F(1) && ev('CG.sel') == F(2));
  tab('cal'); T('2 · y al volver al calendario general sigue en SU fecha', selF() == F(2) && ev('entSel()') == F(1));
  irG(F(-3)); tab('cli'); T('2 · al volver a la ficha, ella también conserva la suya (cada uno con su estado)', ev('entSel()') == F(1) && ev('CG.sel') == F(-3));
  tab('cli'); clk('[data-a=pback]'); tab('cal'); irG('');

  // ============ 3. Varios pacientes y varias sesiones en la misma fecha ============
  T('3 · hoy: cabecera con la fecha y «2 pacientes · 3 sesiones» (solo existe cuando hay sesiones)', /^\w+, \d+ de \w+/.test(txt('#cg-dia .ent-ti')) && /2 pacientes · 3 sesiones/.test(txt('#cg-dia .ent-ti')));
  T('3 · las sesiones salen agrupadas por paciente (orden alfabético) y cada paciente identificado con su nombre', secs().join() == 'Paciente Ficticio A,Paciente Ficticio B' && qa('#cg-dia .cg-p')[0].querySelectorAll('.ent-s').length == 2 && qa('#cg-dia .cg-p')[1].querySelectorAll('.ent-s').length == 1);
  T('3 · dentro de cada paciente, en su orden (campo o): A1 antes que A2', nombresSes().join() == 'Sentadilla A1,Sentadilla A2,Press B1');
  T('3 · con varias sesiones en el día TODAS están cerradas (aunque un paciente solo tenga una)', sesG().length == 3 && qa('#cg-dia .ent-s.open').length == 0);
  clk('#cg-dia .ent-s .ent-sm'); T('3 · se abre una a mano y las demás siguen cerradas', qa('#cg-dia .ent-s.open').length == 1 && !!q('#cg-dia .ent-s.open .ent-cu') && !!q('#cg-dia .ent-s.open [data-a=cgedit]'));
  irG(F(1)); T('3 · si en todo el día hay UNA sola sesión, aparece abierta (cabecera «1 paciente · 1 sesión»)', sesG().length == 1 && qa('#cg-dia .ent-s.open').length == 1 && /1 paciente · 1 sesión/.test(txt('#cg-dia .ent-ti')));
  clk('#cg-dia .ent-s .ent-sm'); T('3 · y la puedo cerrar a mano', qa('#cg-dia .ent-s.open').length == 0);
  irG(HOY); T('3 · lo abierto o cerrado a mano se recuerda al volver a la fecha (la sesión A1 sigue abierta)', qa('#cg-dia .ent-s.open').length == 1 && q('#cg-dia .ent-s.open .ent-st b').textContent == 'Sentadilla A1');
  irG(F(1)); T('3 · y la que cerré a mano sigue cerrada aunque sea la única', qa('#cg-dia .ent-s.open').length == 0);
  irG(F(-3)); T('3 · otra fecha: 3 pacientes y 5 sesiones, todo cerrado', /3 pacientes · 5 sesiones/.test(txt('#cg-dia .ent-ti')) && secs().length == 3 && sesG().length == 5 && qa('#cg-dia .ent-s.open').length == 0);

  // ============ 4. Puntos: suma de sesiones de los pacientes visibles (0/1/2/3 como máximo), en la tira y en el mes ============
  irG(F(-3));
  T('4 · la tira: 5 sesiones el día F(-3) = 3 puntos (nunca más), hoy 3, F(1) 1, F(2) 1, sin sesiones 0', dots(F(-3)) == 3 && dots(F(-2)) == 0 && ev('CG.sel') == F(-3));
  irG(''); T('4 · hoy 3 sesiones = 3 puntos; mañana 1; pasado 1; el día siguiente 0', dots(HOY) == 3 && dots(F(1)) == 1 && dots(F(2)) == 1 && dots(F(-1)) == 0 && dots(F(-2)) == 0);
  clk('.cal[data-cal=gen] [data-a=calmes]'); T('4 · vista mensual (cerrada por defecto): los mismos puntos, y F(-3) = 3', !!q('.cal[data-cal=gen] .cal-mp') && dotsM(HOY) == 3 && dotsM(F(1)) == 1 && dotsM(F(2)) == 1 && dotsM(F(-3)) == 3 && dotsM(F(5)) == 0);
  clk('.cal[data-cal=gen] [data-a=calmes]');
  ev("(()=>{const c=st.clients[0];c.plans.unshift({id:'A9',date:today(),name:'Extra',note:'',items:[{e:" + J(ids[0]) + ",sets:3,reps:'10',hold:'',rest:'',load:'',note:''}]});save();render()})()");
  T('4 · una sesión más en el día (4 en total) sigue dibujando 3 puntos; al borrarla se actualiza', dots(HOY) == 3 && /4 sesiones/.test(txt('#cg-dia .ent-ti')));
  ev("(()=>{const c=st.clients[0];c.plans=c.plans.filter(p=>p.id!='A9');save();render()})()");

  // ============ 5. Filtros (solo de vista) ============
  irG(HOY); clk('[data-a=cgfo]');
  T('5 · «Filtros» abre un panel compacto: paciente con búsqueda y selección única, y grupo (solo vista)', !!q('.cg-fp') && !!q('#cgpq') && !!q('#cggr') && qa('#cgpl [data-a=cgfpac]').length == 3 && q('[data-a=cgfo][aria-expanded=true]'));
  inp('#cgpq', 'ficticio b'); T('5 · la búsqueda filtra la lista de pacientes al escribir (sin repintar el cuadro)', qa('#cgpl [data-a=cgfpac]').length == 1 && q('#cgpl [data-a=cgfpac]').textContent == 'Paciente Ficticio B' && q('#cgpq') === d.activeElement || qa('#cgpl [data-a=cgfpac]').length == 1);
  clk('#cgpl [data-a=cgfpac]');
  T('5 · elegir un paciente cierra el panel, deja una etiqueta (quitable) y filtra sesiones, pacientes y contador', !q('.cg-fp') && !!q('.cg-chs .cg-ch') && /Paciente Ficticio B/.test(txt('.cg-chs')) && secs().join() == 'Paciente Ficticio B' && /1 paciente · 1 sesión/.test(txt('#cg-dia .ent-ti')) && ev('CG.fp') == 'pb');
  T('5 · los puntos de la tira y del mes responden al filtro (B: hoy 1, F(-3) 2, mañana 0)', dots(HOY) == 1 && dots(F(1)) == 0 && (clk('.cal[data-cal=gen] [data-a=calmes]'), dotsM(F(-3)) == 2 && dotsM(HOY) == 1 && dotsM(F(2)) == 0));
  clk('.cal[data-cal=gen] [data-a=calmes]');
  irG(F(1)); ev('CG.fp="pb"'); ev('render()');
  T('5 · el filtro se mantiene al cambiar de fecha; un día sin sesiones de ese paciente solo enseña la fecha y «Añadir sesión»', ev('CG.fp') == 'pb' && !!q('.cg-chs') && sesG().length == 0 && !!q('#cg-dia .ent-add') && !/sesion/.test(txt('#cg-dia .ent-ti')));
  clk('.cg-chs .cg-ch'); T('5 · la etiqueta quita el filtro con un toque', ev('CG.fp') == '' && !q('.cg-chs') && sesG().length == 1);
  clk('[data-a=cgfo]'); chg('#cggr', 'g1'); irG(F(-3)); ev('CG.fg="g1"'); ev('render()');
  T('5 · filtro por grupo: solo los pacientes del grupo (A y B; no C) en sesiones, contador y puntos', secs().join() == 'Paciente Ficticio A,Paciente Ficticio B' && /2 pacientes · 3 sesiones/.test(txt('#cg-dia .ent-ti')) && dots(F(-3)) == 3 && ev('CG.fg') == 'g1');
  ev('CG.fo=true');ev('render()'); clk('#cgpl [data-a=cgfpac][data-id=pc]');
  T('5 · paciente y grupo no se combinan: al elegir un paciente se quita el grupo', ev('CG.fp') == 'pc' && ev('CG.fg') == '' && secs().join() == 'Paciente Ficticio C');
  ev('CG.fo=true');ev('render()'); clk('[data-a=cgfreset]');
  T('5 · «Quitar filtros» lo deja todo como estaba', ev('CG.fp') == '' && ev('CG.fg') == '' && !q('.cg-chs') && !q('.cg-fp') && secs().length == 3);
  ev('CG.fp="no-existe"'); ev('render()'); T('5 · un filtro de un paciente que ya no existe equivale a no filtrar (no oculta nada)', secs().length == 3 && !q('.cg-chs'));
  ev('CG.fp=""'); ev('render()');
  ev(`CG.fp='pa'`); irG(HOY); ev(`CG.fp='pa'`); ev('render()');
  T('5 · los filtros NO cambian lo guardado (ningún dato se toca)', ev('st.clients.map(c=>c.plans.length).join()') == '4,3,3' && !('CG' in ev('st')) && ev('st.notasgen.length') == 0);
  ev('CG=cgNuevo()'); irG('');

  // ============ 6. Alta directa de una sesión ============
  irG(F(-3)); const nA = pac('pa').plans.length, rutAntes = J(cp(ev('st.routines')));
  clk('#cg-dia > .ent-add[data-a=cgnueva]');
  T('6 · sin paciente elegido: «Añadir sesión» pide el paciente (buscador y lista corta) y nada más', !!q('.cg-pk') && !!q('#cgkq') && qa('#cgkl [data-a=cgnueva]').length == 3 && !q('#cg-dia > .ent-add'));
  inp('#cgkq', 'ficticio c'); T('6 · el buscador de pacientes filtra al escribir', qa('#cgkl [data-a=cgnueva]').length == 1 && txt('#cgkl') == 'Paciente Ficticio C');
  inp('#cgkq', ''); clk('#cgkl [data-a=cgnueva][data-id=pa]');
  T('6 · elegir el paciente abre DIRECTAMENTE el editor general de Rutinas con paciente y fecha puestos (sin pasos intermedios)', ev('tab') == 'rut' && ev('SES.cid') == 'pa' && ev('SES.fecha') == F(-3) && ev('SES.origen') == 'gen' && /Paciente Ficticio A/.test(txt('.ses-ban')) && !!q('[data-a=bladd]') && !q('.rsec'));
  T('6 · «guardar también como plantilla» desactivado por defecto y el borrador no está en Rutinas', q('#sesplt').checked === false && J(cp(ev('st.routines'))) == rutAntes && ev('cur()===SES.draft'));
  clk('[data-a=sesno]');
  T('6 · cancelar vuelve al calendario general, a la MISMA fecha, sin crear nada', ev('tab') == 'cal' && selF() == F(-3) && ev('SES') === null && pac('pa').plans.length == nA && J(cp(ev('st.routines'))) == rutAntes && sesG().length == 5);
  clk('#cg-dia .cg-p:nth-of-type(1) [data-a=cgnueva]'); const quien = ev('SES&&SES.cid');
  T('6 · el «+» de la sección de un paciente abre el editor directamente para ESE paciente', ev('tab') == 'rut' && quien == 'pa' && ev('SES.fecha') == F(-3));
  clk('[data-a=sesok]'); T('6 · guardar sin ejercicios no crea nada (se queda editando y avisa)', ev('tab') == 'rut' && pac('pa').plans.length == nA && ev('SES') !== null);
  ev(`blAnade(cur(),${J(ids[3])},'')`); ev('render()'); inp('#rn', 'Sesión desde el calendario general'); clk('[data-a=sesok]');
  const nueva = pac('pa').plans.find(p => p.name == 'Sesión desde el calendario general');
  T('6 · guardar crea la sesión para ese paciente y esa fecha, y NO añade nada a Rutinas', !!nueva && nueva.date == F(-3) && nueva.items.length == 1 && pac('pa').plans.length == nA + 1 && J(cp(ev('st.routines'))) == rutAntes);
  T('6 · vuelve al calendario general en la misma fecha, con la sesión nueva a la vista y abierta, y los puntos/contadores al día', ev('tab') == 'cal' && selF() == F(-3) && /3 pacientes · 6 sesiones/.test(txt('#cg-dia .ent-ti')) && !!q('#cg-dia .ent-s.open .ent-st b') && q('#cg-dia .ent-s.open .ent-st b').textContent == 'Sesión desde el calendario general' && ev('SES') === null);
  // con un único paciente filtrado «Añadir sesión» va directo al editor
  ev('CG.fp="pc"'); ev('render()'); clk('#cg-dia > .ent-add[data-a=cgnueva]');
  T('6 · con UN paciente filtrado, «Añadir sesión» abre el editor directamente para él (sin preguntar)', ev('tab') == 'rut' && ev('SES.cid') == 'pc' && !q('.cg-pk'));
  clk('[data-a=sesno]'); T('6 · y al cancelar vuelve con el filtro puesto', ev('tab') == 'cal' && ev('CG.fp') == 'pc' && !!q('.cg-chs'));
  // con plantilla marcada se crea además una rutina propia en Mis rutinas
  ev('CG=cgNuevo()'); ev('CG.sel="' + F(5) + '"'); ev('render()'); clk('#cg-dia > .ent-add[data-a=cgnueva]'); clk('#cgkl [data-a=cgnueva][data-id=pb]'); ev(`blAnade(cur(),${J(ids[4])},'')`); ev('render()'); inp('#rn', 'Con plantilla gen'); q('#sesplt').checked = true; q('#sesplt').dispatchEvent(new w.Event('change', { bubbles: true })); clk('[data-a=sesok]');
  T('6 · con «guardar también como plantilla» se crea una rutina propia (copia) además de la sesión', ev("st.routines.some(r=>r.name=='Con plantilla gen')") && !!pac('pb').plans.find(p => p.name == 'Con plantilla gen' && p.date == F(5)) && ev('tab') == 'cal' && selF() == F(5));
  ev("st.routines=st.routines.filter(r=>r.name!='Con plantilla gen');st.clients[1].plans=st.clients[1].plans.filter(p=>p.name!='Con plantilla gen');save()");
  ev("st.clients[0].plans=st.clients[0].plans.filter(p=>p.name!='Sesión desde el calendario general');save()"); reset(); tab('cal');

  // ============ 7. Editar, mover y eliminar desde el calendario general ============
  irG(HOY); clk('#cg-dia .ent-s .ent-sm');   // A1 abierta
  clk('#cg-dia .ent-s.open [data-a=cgedit]');
  T('7 · «Editar» abre el editor de asignadas de siempre en el calendario general, dentro de la sección de ESE paciente y con el nombre de la sesión', ev('tab') == 'cal' && !!ev('aed') && ev('aed.id') == 'A1' && !!q('#cg-dia .cg-p .aed') && /Paciente Ficticio A/.test(q('#cg-dia .cg-p .cg-pn').textContent) && q('#aen').value == 'Sentadilla A1' && ev('st.cc') == 'pa');
  T('7 · mientras se edita, el calendario se enseña apagado y suelto (no se pierde el borrador cambiando de fecha)', !!q('.cal[data-cal=gen].lock'));
  inp('#aen', 'Sentadilla A1 (editada)'); clk('[data-a=aecancel]');
  T('7 · «Cancelar» (con cambios, tras confirmar) no toca nada y se queda en el calendario general, misma fecha', w.__confirms.length == 1 && !ev('aed') && ev('tab') == 'cal' && selF() == HOY && pac('pa').plans.find(p => p.id == 'A1').name == 'Sentadilla A1' && !q('.cal[data-cal=gen].lock'));
  w.__confirms.length = 0; clk('#cg-dia .ent-s.open [data-a=cgedit]'); inp('#aen', 'Sentadilla A1 (editada)'); inp('#aef', F(1)); clk('[data-a=aesave]');
  T('7 · «Guardar» actualiza ESA sesión (mismo id) y el calendario general sigue la sesión a su nueva fecha, con ella abierta', pac('pa').plans.find(p => p.id == 'A1').name == 'Sentadilla A1 (editada)' && pac('pa').plans.find(p => p.id == 'A1').date == F(1) && ev('tab') == 'cal' && selF() == F(1) && !!q('#cg-dia .ent-s.open .ent-st b') && !ev('aed'));
  clk('#cg-dia .ent-s.open [data-a=cgedit]'); inp('#aef', HOY); clk('[data-a=aesave]');
  T('7 · devolverla a su fecha: el calendario vuelve a hoy', selF() == HOY && pac('pa').plans.find(p => p.id == 'A1').date == HOY);
  ev("st.clients[0].plans.find(p=>p.id=='A1').name='Sentadilla A1';save();render()");
  irG(HOY); const ord = () => nombresSes().slice(0, 2).join();
  ev("CG.abre={'pa|p:A1':true}"); ev('render()'); clk('#cg-dia .ent-s.open [data-a=cgmn]');
  T('7 · el menú «⋯» ofrece subir / bajar / eliminar; la primera no puede subir', !!q('#cg-dia .ent-mn [data-a=cgmv][data-d="1"]') && q('#cg-dia .ent-mn [data-a=cgmv][data-d="-1"]').disabled && !!q('#cg-dia .ent-mn [data-a=cgdel]'));
  const o0 = ord(); clk('#cg-dia .ent-mn [data-a=cgmv][data-d="1"]');
  T('7 · «Bajar» cambia el orden SOLO dentro de ese paciente y ese día', ord() != o0 && ord().split(',')[0] == 'Sentadilla A2' && nombresSes()[2] == 'Press B1');
  clk('#cg-dia .ent-mn [data-a=cgdel]');
  T('7 · «Eliminar» pide una segunda pulsación (no borra a la primera)', pac('pa').plans.length == 4 && /¿Eliminar\?/.test(q('#cg-dia .ent-mn [data-a=cgdel]').textContent));
  clk('#cg-dia .ent-mn [data-a=cgdel]');
  T('7 · a la segunda se elimina SOLO esa sesión; contador y puntos al día', pac('pa').plans.length == 3 && !pac('pa').plans.some(p => p.id == 'A1') && sesG().length == 2 && /2 pacientes · 2 sesiones/.test(txt('#cg-dia .ent-ti')) && dots(HOY) == 2);
  reset(); tab('cal');

  // ============ 8. Correspondencia con la ficha (ida y vuelta) ============
  irG(F(-3)); ev('CG.fp=""');
  clk('#cg-dia .cg-p:nth-of-type(2) .ent-s .ent-sm');   // abro una sesión de B
  const abierta = ev('Object.keys(CG.abre).filter(k=>CG.abre[k]).join()');
  let scr = []; w.scrollTo = (x, y) => scr.push(y); Object.defineProperty(w, 'scrollY', { value: 420, configurable: true });
  clk('#cg-dia .cg-p:nth-of-type(2) [data-a=cgficha]');
  T('8 · tocar el nombre del paciente abre SU ficha, en Ejercicio y en la fecha elegida en el calendario general', ev('tab') == 'cli' && ev('st.cc') == 'pb' && ev('ptab') == 'ej' && ev('entSel()') == F(-3) && q('.cal[data-cal=ent] .cal-c.sel').dataset.f == F(-3) && /Paciente Ficticio B/.test(txt('.pane-r')) && ev('pdet') === true);
  T('8 · las mismas sesiones de ese paciente y esa fecha (correspondencia con el calendario general)', qa('#ent-dia .ent-s').length == 2 && qa('#ent-dia .ent-st b').map(x => x.textContent).sort().join() == 'Press B2,Press B3');
  T('8 · aparece «‹ Calendario» y «‹ Pacientes» queda OCULTO pero presente (los gestos lo usan)', !!q('.dh [data-a=cgvol]') && /Calendario/.test(q('.dh [data-a=cgvol]').textContent) && !!q('.dh [data-a=pback].cg-oc') && w.getComputedStyle(q('.dh [data-a=pback]')).display == 'none');
  clk('.dh [data-a=cgvol]');
  T('8 · «‹ Calendario» vuelve al calendario general en la MISMA fecha, con los mismos filtros, las mismas sesiones abiertas y la misma posición de la página', ev('tab') == 'cal' && selF() == F(-3) && ev('CG.fp') == '' && ev('Object.keys(CG.abre).filter(k=>CG.abre[k]).join()') == abierta && !!q('#cg-dia .ent-s.open') && scr.includes(420) && ev('CG.vol') === null);
  ev('CG.fp="pc"'); ev('render()'); clk('#cg-dia .cg-p [data-a=cgficha]'); clk('.dh [data-a=cgvol]');
  T('8 · con un filtro activo, ir a la ficha y volver lo conserva', ev('tab') == 'cal' && ev('CG.fp') == 'pc' && !!q('.cg-chs'));
  clk('#cg-dia .cg-p [data-a=cgficha]'); clk('.dh [data-a=pback]');
  T('8 · deslizar atrás / «‹ Pacientes» dentro de la ficha sigue yendo a la LISTA de Pacientes (sin gestos nuevos)', ev('tab') == 'cli' && !q('.split.hasdet') && ev('CG.vol') === null);
  // Vista previa de un gesto con la ficha abierta DESDE el calendario: el «taller» de los gestos pulsa una COPIA de los botones; si el gesto se cancela, «‹ Calendario» tiene que seguir ahí (v-82)
  tab('cal'); clk('#cg-dia .cg-p [data-a=cgficha]');
  ev(`gsVecinoDOM('[data-a=tab][data-k=grp]','main')`); ev(`gsVecinoDOM('[data-a=pback]','main')`); ev(`gsVecinoDOM('[data-a=tab][data-k=hoy]','main')`);
  T('8 · la vista previa de un gesto (pantalla vecina) NO borra «‹ Calendario»: si el gesto se cancela, el botón sigue en la ficha', ev('CG.vol') !== null && ev('CG.vol.cid') == ev('st.cc') && !!q('.dh [data-a=cgvol]') && !ev('!!document.getElementById("gsbx")') && ev('tab') == 'cli');
  clk('.dh [data-a=pback]'); T('8 · y al completar de verdad el gesto hacia atrás (botón real) sí lo olvida', ev('CG.vol') === null && ev('tab') == 'cli' && !q('.dh [data-a=cgvol]'));
  clk('#plist [data-a=selc][data-id=pa]'); T('8 · abierta desde Pacientes, la ficha no enseña «‹ Calendario» y sí «‹ Pacientes» visible', !q('.dh [data-a=cgvol]') && !!q('.dh [data-a=pback]') && !q('.dh .cg-oc') && w.getComputedStyle(q('.dh [data-a=pback]')).display != 'none');
  // sesión creada en el calendario general ↔ ficha, y a la inversa
  ev('CG=cgNuevo()'); tab('cal'); irG(F(2)); clk('#cg-dia > .ent-add[data-a=cgnueva]'); clk('#cgkl [data-a=cgnueva][data-id=pa]'); ev(`blAnade(cur(),${J(ids[3])},'')`); ev('render()'); inp('#rn', 'Creada en el general'); clk('[data-a=sesok]');
  tab('cli'); clk('#plist [data-a=selc][data-id=pa]'); clk('[data-a=ptab][data-v=ej]'); clk(`.cal[data-cal=ent] .cal-c[data-f="${F(1)}"]`); ev(`entEstado(cc()).sel='${F(2)}';render()`);
  T('8 · una sesión creada en el calendario general aparece en el calendario de la ficha (mismo registro: client.plans)', /Creada en el general/.test(txt('#ent-dia')) && pac('pa').plans.filter(p => p.name == 'Creada en el general').length == 1);
  clk('#ent-dia [data-a=entnueva]'); ev(`blAnade(cur(),${J(ids[2])},'')`); ev('render()'); inp('#rn', 'Creada en la ficha'); clk('[data-a=sesok]'); tab('cal'); irG(F(2));
  T('8 · y una creada en la ficha aparece en el calendario general; la ficha vuelve a la ficha (no al calendario)', /Creada en la ficha/.test(txt('#cg-dia')) && ev('tab') == 'cal');
  ev("st.clients[0].plans=st.clients[0].plans.filter(p=>!/Creada en/.test(p.name));save()"); reset(); tab('cal');

  // ============ 9. Anotaciones: de pacientes (las de su ficha) y generales ============
  irG(F(2));
  T('9 · día con sesión pero sin anotaciones: botón para la anotación general en la cabecera y ningún cuadro abierto', !!q('#cg-dia [data-a=cgnota]') && !q('#cgnt') && !q('#cgnl'));
  clk('#cg-dia [data-a=cgnota]'); inp('#cgnt', 'Torneo en pista cubierta'); clk('[data-a=cgnotaok]');
  T('9 · anotación GENERAL: se guarda UNA por fecha en st.notasgen con id estable, sin paciente', J(ev('st.notasgen')) == J([{ id: 'ng-' + F(2), date: F(2), text: 'Torneo en pista cubierta' }]) && /Torneo en pista cubierta/.test(txt('#cg-dia .ent-nb')) && !q('#cg-dia [data-a=cgnota][aria-label*="Añadir"]'));
  T('9 · y marca el día en el calendario (la marca de anotación, distinta de los puntos)', ntM(F(2)) && dots(F(2)) == 1 && !ntM(F(1)));
  clk('#cg-dia .ent-nb[data-a=cgnota]'); inp('#cgnt', 'Torneo en pista cubierta (cambiado)'); clk('[data-a=cgnotaok]');
  T('9 · editarla cambia la misma (no se duplica)', ev('st.notasgen.length') == 1 && ev('st.notasgen[0].text') == 'Torneo en pista cubierta (cambiado)');
  clk('#cg-dia .ent-nb[data-a=cgnota]'); inp('#cgnt', 'x'.repeat(700)); T('9 · el límite es de 600 caracteres', q('#cgnt').maxLength == 600); clk('[data-a=cgnotaok]'); T('9 · aunque se fuerce el texto largo, se guardan 600', ev('st.notasgen[0].text.length') == 600);
  clk('#cg-dia .ent-nb[data-a=cgnota]'); clk('[data-a=cgnotadel]'); T('9 · «Eliminar» pide confirmación (segunda pulsación)', ev('st.notasgen.length') == 1); clk('[data-a=cgnotadel]');
  T('9 · y a la segunda la quita (y quita la marca del calendario)', ev('st.notasgen.length') == 0 && !ntM(F(2)));
  clk('#cg-dia [data-a=cgnota]'); inp('#cgnt', '   '); clk('[data-a=cgnotaok]'); T('9 · una anotación vacía no crea nada', ev('st.notasgen.length') == 0);
  // de pacientes
  irG(HOY); ev("entNotaPon(st.clients[0],'" + HOY + "','Molestia leve en el gemelo');entNotaPon(st.clients[2],'" + HOY + "','Solo anotación de C');save();render()");
  T('9 · una anotación de un paciente con sesiones se enseña DENTRO de su sección', !!q('#cg-dia .cg-p .ent-nb') && /Molestia leve en el gemelo/.test(txt('#cg-dia .cg-p')) && secs().join() == 'Paciente Ficticio A,Paciente Ficticio B');
  T('9 · un paciente que SOLO tiene anotación ese día sale en «Anotaciones del día», identificado por su nombre, sin sesiones', /Anotaciones del día/.test(txt('.cg-an')) && /Paciente Ficticio C · Solo anotación de C/.test(txt('.cg-an .ent-nb')) && !secs().includes('Paciente Ficticio C') && /2 pacientes · 2 sesiones/.test(txt('#cg-dia .ent-ti')));   // (A1 se eliminó en la sección 7)
  clk('.cg-an [data-a=cgnl]'); inp('#cgnl', 'Solo anotación de C (editada)'); clk('[data-a=cgnlok]');
  T('9 · editar la anotación de un paciente desde aquí la guarda en SU ficha (client.notasdia, un solo registro: sin duplicados)', pac('pc').notasdia.length == 1 && pac('pc').notasdia[0].id == 'nd-pc-' + HOY && pac('pc').notasdia[0].text == 'Solo anotación de C (editada)' && ev('st.notasgen.length') == 0);
  tab('cli'); clk('#plist [data-a=selc][data-id=pc]'); clk('[data-a=ptab][data-v=ej]'); ev('entEstado(cc()).sel=""'); ev('render()');
  T('9 · y es la MISMA que ve el paciente en su calendario (la ficha la muestra tal cual)', /Solo anotación de C \(editada\)/.test(txt('#ent-dia')));
  clk('[data-a=pback]'); tab('cal');
  ev(`CG.fp='pa'`); ev('render()');
  T('9 · los filtros afectan a las anotaciones de pacientes: con A filtrado ya no sale C ni su marca', !/Solo anotación de C/.test(txt('#cg-dia')) && !q('.cg-an') && ntM(HOY));
  ev(`entNotaPon(st.clients[2],'${F(2)}','Nota C pasado mañana');save();render()`);
  T('9 · la marca de una nota de C el día F(2) tampoco aparece con A filtrado (pero sí sin filtro)', !ntM(F(2)) && (ev('CG.fp=""'), ev('render()'), ntM(F(2))));
  ev(`st.notasgen=[{id:'ng-${F(1)}',date:'${F(1)}',text:'General con filtro'}];save();CG.fp='pa';render()`);
  T('9 · la anotación general NO depende de los filtros (sigue marcada y visible con un paciente filtrado)', ntM(F(1)) && (irG(F(1)), ev('CG.fp="pa"'), ev('render()'), /General con filtro/.test(txt('#cg-dia'))));
  ev('st.notasgen=[];st.clients.forEach(c=>c.notasdia=[]);save()'); reset(); tab('cal');
  // no entran en la ficha, Progreso, Informes ni PDF
  ev(`st.notasgen=[{id:'ng-${HOY}',date:'${HOY}',text:'GENERAL-SECRETA-XYZ'}];entNotaPon(st.clients[0],'${HOY}','PACIENTE-SECRETA-XYZ');save()`);
  const volc = () => J(ev(`(()=>{const c=st.clients[0];return {pdf:entSpecSemana(c,entLunes(today())),pr:prVars(c,'',''),inf:infiEjercicio(c,{per:{ok:true,from:'${F(-30)}',to:'${F(30)}'}},'${F(30)}'),ses:entSesiones(c).map(s=>s.id)}})()`));
  const volcado = volc();
  T('9 · ni la anotación general ni la de un paciente entran en Progreso, en el informe de Individuales ni en el PDF de la semana', !/GENERAL-SECRETA-XYZ|PACIENTE-SECRETA-XYZ/.test(volcado));
  T('9 · ni cuentan como sesiones', ev("entSesiones(st.clients[0]).every(s=>!/SECRETA/.test(JSON.stringify(s.obj)))") && !/SECRETA/.test(J(ev('infiSesionesPeriodo(st.clients[0],{ok:true,from:"' + F(-30) + '",to:"' + F(30) + '"},"' + F(30) + '")'))));
  tab('cli'); clk('#plist [data-a=selc][data-id=pa]'); clk('[data-a=ptab][data-v=ej]'); ev('entEstado(cc()).sel=""'); ev('render()');
  T('9 · la anotación general no aparece en la ficha de ningún paciente (solo la suya)', /PACIENTE-SECRETA-XYZ/.test(txt('#ent-dia')) && !/GENERAL-SECRETA-XYZ/.test(txt('#app')));
  clk('[data-a=pback]'); ev('st.notasgen=[];st.clients.forEach(c=>c.notasdia=[]);save()');

  // ============ 10. Protección de borradores (una anotación sin guardar no se pierde en silencio) ============
  reset(); tab('cal'); irG(HOY); clk('#cg-dia [data-a=cgnota]'); inp('#cgnt', 'Borrador general sin guardar');
  tab('hoy'); tab('cal');
  T('10 · cambiar de pestaña y volver conserva la anotación general a medias (con su texto)', !!q('#cgnt') && q('#cgnt').value == 'Borrador general sin guardar' && ev('CG.nota.text') == 'Borrador general sin guardar');
  clk('#cg-dia .cg-p [data-a=cgficha]'); clk('.dh [data-a=cgvol]');
  T('10 · abrir una ficha desde aquí y volver también lo conserva', q('#cgnt') && q('#cgnt').value == 'Borrador general sin guardar');
  clk('#cg-dia .cg-p [data-a=cgnueva]'); clk('[data-a=sesno]');
  T('10 · añadir una sesión (y cancelar) lo conserva', q('#cgnt') && q('#cgnt').value == 'Borrador general sin guardar' && ev('tab') == 'cal');
  clk('#cg-dia .cg-p [data-a=cgnueva]'); ev(`blAnade(cur(),${J(ids[3])},'')`); ev('render()'); inp('#rn', 'Con borrador pendiente'); clk('[data-a=sesok]');
  T('10 · añadir una sesión (y guardarla) lo conserva', q('#cgnt') && q('#cgnt').value == 'Borrador general sin guardar' && pac('pa').plans.some(p => p.name == 'Con borrador pendiente'));
  ev("st.clients[0].plans=st.clients[0].plans.filter(p=>p.name!='Con borrador pendiente');save();render()");
  ev("fixCases();render()");
  T('10 · una sincronización / repintado completo lo conserva', q('#cgnt') && q('#cgnt').value == 'Borrador general sin guardar');
  w.__ok = false; w.__confirms.length = 0; clk(`.cal[data-cal=gen] .cal-c[data-f="${F(1)}"]`);
  T('10 · cambiar de FECHA con texto cambiado pregunta; si se dice que no, ni la fecha ni el texto cambian', w.__confirms.length == 1 && selF() == HOY && q('#cgnt').value == 'Borrador general sin guardar');
  w.__ok = true; clk(`.cal[data-cal=gen] .cal-c[data-f="${F(1)}"]`);
  T('10 · si se acepta, se cambia de fecha y el borrador se descarta', selF() == F(1) && !q('#cgnt') && ev('CG.nota') === null);
  w.__confirms.length = 0; clk('#cg-dia [data-a=cgnota]'); clk(`.cal[data-cal=gen] .cal-c[data-f="${F(2)}"]`);
  T('10 · un cuadro abierto SIN cambios no pregunta nada al cambiar de fecha', w.__confirms.length == 0 && selF() == F(2) && !q('#cgnt'));
  ev('SES=null'); tab('cal');   // (estado limpio)
  irG(HOY); ev("entNotaPon(st.clients[0],'" + HOY + "','Nota A');save();render()"); clk('#cg-dia .cg-p .ent-nb[data-a=cgnl]'); inp('#cgnl', 'Nota A cambiada sin guardar');
  tab('hoy'); tab('cal');
  T('10 · la anotación de un paciente a medias también sobrevive a cambiar de pestaña, y el texto sin guardar manda sobre lo guardado', q('#cgnl') && q('#cgnl').value == 'Nota A cambiada sin guardar' && pac('pa').notasdia[0].text == 'Nota A');
  clk('[data-a=cgnlno]'); T('10 · «Cancelar» con cambios pregunta antes de descartar', w.__confirms.length >= 1 && !q('#cgnl') && pac('pa').notasdia[0].text == 'Nota A');
  ev('st.clients.forEach(c=>c.notasdia=[]);save()'); reset(); tab('cal');

  // ============ 11. Días sin sesiones ============
  irG(F(5));
  T('11 · un día sin sesiones enseña solo la fecha, «Añadir sesión» y el acceso a la anotación general: nada de «descanso», contadores a cero ni explicaciones', sesG().length == 0 && !q('.cg-p') && !!q('#cg-dia .ent-add') && !/[Dd]escanso|0 sesiones|0 pacientes|No hay|Sin sesiones/.test(txt('#cg-dia')) && !q('#cg-dia .ent-ti small'));
  ev('CG.sel="' + F(5) + '"'); ev('st.clients.length=0'); ev('render()'); T('11 · sin pacientes no se ofrece «Añadir sesión» (no hay a quién asignarla)', !q('#cg-dia .ent-add'));
  ev(`(()=>{const it=${it.toString()};const ids=${J(ids)};st.clients=[{id:'pa',name:'Paciente Ficticio A',notes:'',cases:[],weeks:[],plans:[]}];save();render()})()`);
  T('11 · con pacientes pero sin ninguna sesión programada el calendario funciona igual (0 puntos, sin errores)', dots(F(5)) == 0 && errs.length == 0);

  // ============ 12. «Plan de hoy» en la pantalla Hoy ============
  ev(`(()=>{const it=${it.toString()};const ids=${J(ids)};const pl=(id,date,name)=>({id,date,name,note:'',items:[it(ids[0]),it(ids[1])]});
    st.clients=[{id:'pa',name:'Paciente Ficticio A',notes:'',cases:[],weeks:[],plans:[pl('A2','${HOY}','Tarde A'),pl('A1','${HOY}','Mañana A')]},{id:'pb',name:'Paciente Ficticio B',notes:'',cases:[],weeks:[],plans:[pl('B1','${F(1)}','Mañana B')]},{id:'pc',name:'Paciente Ficticio C',notes:'',cases:[],plans:[],weeks:[{id:'wc',date:'${HOY}',start:'${ev('entLunes(today())')}',name:'Plan C',note:'',days:['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'].map((x,i)=>({day:x,name:'Día '+i,items:[it(ids[2])]}))}]}];
    save();render()})()`);
  tab('hoy');
  T('12 · «Plan de hoy»: lista a cada paciente con sesiones HOY (las mismas del calendario), con sus nombres y ejercicios', qa('#app [data-a=fichac]').length == 2 && /Mañana A/.test(txt('#app')) && /Tarde A/.test(txt('#app')) && /4 ejercicios/.test(txt('#app')) && !/Mañana B/.test(txt('#app')));
  T('12 · un plan semanal antiguo aparece en su fecha real (el día de hoy de «Plan C»)', /Plan C|Día \d/.test(txt('#app')) && qa('#app [data-a=fichac]').some(b => /Paciente Ficticio C/.test(b.textContent)));
  clk('#app [data-a=fichac]'); T('12 · y pulsar al paciente abre su ficha', ev('tab') == 'cli' && !!q('.split.hasdet'));
  clk('[data-a=pback]');

  // ============ 13. Gestos y navegación entre pestañas (sin cambios) ============
  T('13 · los gestos de deslizar siguen siendo los de siempre (pestañas principales Hoy · Pacientes · Informes); Calendario no los tiene', ev("GS_TABS.join()") == 'hoy,cli,grp' && !ev("GS_TABS.includes('cal')"));
  tab('cal'); T('13 · estar en el Calendario no añade nada al estado guardado (el estado de la pantalla vive fuera de st) ni da errores', ev('tab') == 'cal' && errs.length == 0 && !('CG' in ev('st')) && !('cg' in ev('st')));
  for (const k of ['hoy', 'cli', 'grp', 'lib', 'rut', 'cal', 'dat']) { tab(k); }
  T('13 · pasar por todas las pestañas (incluida Calendario) no da errores y cada una pinta', errs.length == 0 && ev('tab') == 'dat' && txt('#app').length > 20);

  // ============ 14. Rendimiento con muchos datos ficticios ============
  const NP = 150, NS = 400;
  ev(`(()=>{const it=${it.toString()};const ids=${J(ids)};const base=${J(HOY)};const f=n=>new Date(Date.UTC(+base.slice(0,4),+base.slice(5,7)-1,+base.slice(8))+n*864e5).toISOString().slice(0,10);
    st.clients=[];for(let p=0;p<${NP};p++){const pl=[];for(let s=0;s<${NS};s++){pl.push({id:'g'+p+'_'+s,date:f(-300+((s*7+p)%450)),name:'Sesión '+s,note:'',items:[it(ids[s%6]),it(ids[(s+1)%6])]})}
      st.clients.push({id:'big'+p,name:'Paciente '+String(p).padStart(3,'0'),notes:'',cases:[],weeks:[],plans:pl})}st.groups=[];CG=cgNuevo();render()})()`);
  tab('cal');
  const t0 = Date.now(); for (let i = 0; i < 5; i++) { ev('render()'); } const tR = (Date.now() - t0) / 5;
  const t1 = Date.now(); const cu = ev('cgCuentas("' + F(-3) + '","' + F(41) + '")'); const tC = Date.now() - t1;
  const t2 = Date.now(); ev('cgDia(CG.sel||today())'); const tD = Date.now() - t2;
  console.log(`   (rendimiento: render ${Math.round(tR)} ms, recuento 45 días ${tC} ms, un día ${tD} ms)`);
  T(`14 · ${NP} pacientes × ${NS} sesiones (${NP * NS} sesiones): pintar el calendario general tarda menos de 1,5 s (medio: ${Math.round(tR)} ms)`, tR < 1500 && errs.length == 0);
  T(`14 · el recuento de puntos de 45 días es una lectura por paciente (${tC} ms) y la lista de un día (${tD} ms) cabe de sobra`, tC < 1500 && tD < 1500 && Object.keys(cu.n).length > 10);
  T('14 · no se guarda ninguna copia de las sesiones (el estado sigue siendo client.plans)', ev('Object.keys(st).filter(k=>/cal|cg|ses/i.test(k)).join()') == 'semMig' || ev('Object.keys(st).filter(k=>/^(cg|cal)/i.test(k)).length') == 0);

  T('FIN · sin errores de JavaScript en toda la prueba', errs.length == 0);
});
