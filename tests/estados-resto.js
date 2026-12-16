// Estados de las lesiones (v-52, bloque 3): el resto de pantallas con los tres estados. Lista de pacientes, Resumen, Clínica, «Añadir medición»,
// selectores de lesión (tests y Progreso), informe de Grupos (pantalla y PDF), aviso de Salto y que la vista previa de los gestos no escribe nada.
const LOC = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const { open } = require('./lib.js');
const H = open({ jspdf: true, wait: 900 });
H.run(async ({ w, d, clk, set, tab, T, errs, S }) => {
  const ev = c => w.eval(c), J = JSON.stringify, dia = n => LOC(new Date(Date.now() - n * 864e5));
  const fila = (id, de, a, t) => ({ id, de, a, t: t + 'T00:00' });
  const base = { dx: '', type: 'Ligamentosa', act: '', contact: '', moment: '', zones: [], entries: [] };
  const mk = (id, name, status, op, extra) => Object.assign({ id, name, status, opened: dia(op) }, base, extra || {});
  ev(`(()=>{st.clients.push(
   {id:'pB',name:'Solo Baja',notes:'',plans:[],weeks:[],cases:[${J(mk('B1', 'Lumbar', 'Activa', 10))}]},
   {id:'pS',name:'Solo Seguimiento',notes:'',plans:[],weeks:[],cases:[${J(mk('S1', 'Hombro', 'Seguimiento', 20, { estados: [fila('a1', '', 'Activa', dia(20)), fila('a2', 'Activa', 'Seguimiento', dia(8))] }))}]},
   {id:'pM',name:'Mixto',notes:'',plans:[],weeks:[],cases:[${J(mk('M3', 'Codo (alta)', 'Alta', 90, { closed: dia(60) }))},${J(mk('M2', 'Rodilla', 'Seguimiento', 15, { estados: [fila('b1', '', 'Seguimiento', dia(15))] }))},${J(mk('M1', 'Tobillo', 'Activa', 5))}]},
   {id:'pM2',name:'Dos seguimientos',notes:'',plans:[],weeks:[],cases:[${J(mk('D1', 'Cuello', 'Seguimiento', 7, { estados: [fila('c1', '', 'Seguimiento', dia(7))] }))},${J(mk('D2', 'Pie', 'Seguimiento', 3, { estados: [fila('c2', '', 'Seguimiento', dia(3))] }))}]},
   {id:'pA',name:'Solo Alta',notes:'',plans:[],weeks:[],cases:[${J(mk('A1', 'Muñeca', 'Alta', 50, { closed: dia(30) }))}]});
   st.groups.push({id:'gE',name:'Grupo estados',members:['pB','pS','pM','pM2','pA']});save();render()})()`);
  const q = s => d.querySelector(s), qa = s => [...d.querySelectorAll(s)], txt = s => (q(s) || {}).textContent || '';
  const fil = id => q(`#plist [data-a=selc][data-id=${id}]`), filTxt = id => (fil(id) || {}).textContent || '';
  const abrePac = id => { tab('cli'); clk(`#plist [data-a=selc][data-id=${id}]`) };
  const clinica = id => { abrePac(id); clk('[data-a=ptab][data-v=cli]') };
  const ant = () => J(S().clients);

  // ============ Lista de pacientes ============
  tab('cli');
  T('lista: una lesión en baja → su nombre y días, color de baja', /Lumbar/.test(filTxt('pB')) && /D64545/i.test(fil('pB').querySelector('.pls').getAttribute('style')));
  T('lista: una lesión en seguimiento → su nombre, «en seguimiento» y días, color ámbar', /Hombro/.test(filTxt('pS')) && /en seguimiento/.test(filTxt('pS')) && /E8943A/i.test(fil('pS').querySelector('.pls').getAttribute('style')));
  T('lista: baja + seguimiento → «1 en baja · 1 en seguimiento» (color de baja)', /1 en baja · 1 en seguimiento/.test(filTxt('pM')) && /D64545/i.test(fil('pM').querySelector('.pls').getAttribute('style')));
  T('lista: dos en seguimiento → «2 lesiones en seguimiento» (color ámbar)', /2 lesiones en seguimiento/.test(filTxt('pM2')) && /E8943A/i.test(fil('pM2').querySelector('.pls').getAttribute('style')));
  T('lista: solo altas → «Última alta hace…», sin color de aviso', /Última alta/.test(filTxt('pA')) && !fil('pA').querySelector('.pls.act'));
  ev("pfl='treat';paPintar()");
  T('filtro «En tratamiento»: incluye pacientes en baja y en seguimiento, no los de solo alta', !!fil('pB') && !!fil('pS') && !!fil('pM') && !!fil('pM2') && !fil('pA'));
  ev("pfl='all';paPintar()");

  // ============ Ficha: cabecera, Resumen, Clínica ============
  abrePac('pM');
  T('ficha: la etiqueta de la cabecera dice «1 en baja · 1 en seguimiento»', /1 en baja · 1 en seguimiento/.test(txt('.pchip')));
  T('Resumen: con varias abiertas una sola fila con su estado y días de cada una', /1 en baja · 1 en seguimiento/.test(txt('#pres')) && /Tobillo · Baja · 5 días/.test(txt('#pres')) && /Rodilla · En seguimiento · 15 días/.test(txt('#pres')));
  abrePac('pS');
  T('Resumen: una lesión en seguimiento lo dice y lleva su color', /Hombro/.test(txt('#pres')) && /seguimiento/.test(txt('#pres')));
  clinica('pM');
  const orden = qa('#ptabc [data-a=fgo]').map(x => x.getAttribute('data-id'));
  T('Clínica: orden Baja → En seguimiento → Alta', J(orden) == '["M1","M2","M3"]');
  T('Clínica: cada fila dice su estado', /Baja/.test(txt('#ptabc [data-id=M1]')) && /En seguimiento/.test(txt('#ptabc [data-id=M2]')) && /Alta/.test(txt('#ptabc [data-id=M3]')));
  const a0 = ant();
  clk('[data-a=ptab][data-v=res]'); clk('[data-a=pmed]');
  T('«Añadir medición» con 2 abiertas pregunta cuál, con su estado (nunca elige sola)', qa('[data-a=pmedx]').length == 2 && /Baja/.test(txt('#ptabc')) && /En seguimiento/.test(txt('#ptabc')));
  T('nada se ha escrito solo al navegar', ant() == a0);

  // ============ Selector de lesión de los tests ============
  clinica('pM'); clk('[data-a=fgo][data-id=M1]');
  const tsH = ev("tsSelHTML(st.clients.find(x=>x.id=='pM'),'','x')");
  T('selector de tests: tres grupos (en baja, en seguimiento, de alta) con sus lesiones', /label="Lesiones en baja"/.test(tsH) && /label="Lesiones en seguimiento"/.test(tsH) && /label="Lesiones de alta"/.test(tsH) && tsH.indexOf('Lesiones en baja') < tsH.indexOf('Lesiones en seguimiento') && tsH.indexOf('Lesiones en seguimiento') < tsH.indexOf('Lesiones de alta'));
  T('selector de tests: el texto de cada lesión lleva su estado', /Rodilla/.test(tsH) && /Codo/.test(tsH));

  // ============ Progreso: selector de lesión de referencia y periodo ============
  ev("(()=>{const f=st.clients.find(x=>x.id=='pM').cases.find(x=>x.id=='M1');f.entries=[{id:'ee1',n:1,date:'"+dia(3)+"',type:'Evaluación',text:'x',pain:'5',meas:[]},{id:'ee2',n:2,date:'"+dia(1)+"',type:'Tratamiento',text:'y',pain:'3',meas:[]}];save()})()");
  abrePac('pM'); clk('[data-a=ptab][data-v=pro]');
  const pr = txt('#prles');
  T('Progreso: selector con tres grupos y símbolos ● ◐ ✓', /Lesiones en baja/.test(q('#prles').innerHTML) && /Lesiones en seguimiento/.test(q('#prles').innerHTML) && /Lesiones dadas de alta/.test(q('#prles').innerHTML) && /●/.test(pr) && /◐/.test(pr) && /✓/.test(pr));
  const per = ev("prPeriodo(st.clients.find(x=>x.id=='pM').cases.find(f=>f.id=='M2'))"), perA = ev("prPeriodo(st.clients.find(x=>x.id=='pM').cases.find(f=>f.id=='M3'))");
  T('Progreso: el periodo de una lesión en seguimiento llega hasta hoy y el de una de alta hasta su alta', J(per).includes(dia(15)) && !J(per).includes('null') && J(perA).includes(dia(60)));

  // ============ Grupos: informe y PDF ============
  const R = ev("grpReport(st.groups.find(g=>g.id=='gE'))");
  T('informe: 8 lesiones (2 en baja, 4 en seguimiento, 2 de alta; 6 abiertas)', R.total == 8 && R.baja == 2 && R.seg == 4 && R.alt == 2 && R.act == 6);
  T('informe: cada lesión lleva sus duraciones (d) y hay una suma (dur)', R.les.every(l => l.d && typeof l.d.baja == 'number' && typeof l.d.seg == 'number') && R.dur.n == R.total && R.dur.abierto == R.dur.baja + R.dur.seg);
  T('informe: la suma de días en seguimiento coincide con la suma de cada lesión', R.dur.seg == R.les.reduce((s, l) => s + l.d.seg, 0) && R.dur.baja == R.les.reduce((s, l) => s + l.d.baja, 0));
  T('informe: por paciente baja/seg/act coherentes', R.per.every(p => p.baja + p.seg == p.act));
  const sent = ev("grpSent(grpReport(st.groups.find(g=>g.id=='gE')))").join(' ');
  T('frase resumen: «N abiertas (B en baja · S en seguimiento) · M con alta»', /6 abiertas \(2 en baja · 4 en seguimiento\)/.test(sent) && /2 con alta/.test(sent));
  tab('grp'); clk('[data-a=infgo][data-v=gest]'); ev("st.gsel='gE';render()");
  const g = txt('#app');
  T('Informes › Gestionar grupos (pantalla de Grupos de siempre): columnas En baja / En seguimiento, sección «Lesiones abiertas» y barras de gravedad', /En baja/.test(g) && /En seguimiento/.test(g) && /Lesiones abiertas/.test(g));
  try {
    const r = await w.eval(`(async()=>{PDFX.png=async()=>'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';const e=await buildGroupPDF(grpReport(st.groups.find(g=>g.id=='gE')));return e.getNumberOfPages()+':'+e.output('arraybuffer').byteLength})()`);
    T('PDF de grupo con los tres estados se genera sin error', +r.split(':')[0] >= 1 && +r.split(':')[1] > 2000);
  } catch (e) { T('PDF de grupo: ' + e.message, false); }
  const R0 = ev("(()=>{const g={id:'gv',name:'Vacío',members:[]};return grpReport(g)})()");
  T('grupo vacío: todo a cero sin errores', R0.total == 0 && R0.baja == 0 && R0.seg == 0 && R0.dur.n == 0);

  // ============ Salto: aviso de lesión abierta ============
  const av = ev("(()=>{const c=st.clients.find(x=>x.id=='pS');return lesAbiertas(c).length})()");
  T('lesión en seguimiento cuenta como abierta para el aviso del test de Salto', av == 1);

  // ============ Los gestos: la vista previa no escribe nada ============
  const wd = o => Object.defineProperty(w, 'innerWidth', { value: o, configurable: true }); wd(390);
  ev('GS_T=0'); w.Element.prototype.getBoundingClientRect = () => ({ left: 0, right: 390, top: 0, bottom: 800, width: 390, height: 800 });
  clinica('pM'); clk('[data-a=fgo][data-id=M2]');
  const pre = ant(), preSt = J([ev('ples'), ev('st.fcase')]);
  ev("gsVecinoDOM('[data-a=fback]','det')");
  T('vista previa del gesto con una lesión en seguimiento abierta: datos e historial intactos', ant() == pre);
  T('vista previa del gesto: el estado de pantalla se restaura', J([ev('ples'), ev('st.fcase')]) == preSt);
  T('sin errores en la consola', errs.length == 0);
});
