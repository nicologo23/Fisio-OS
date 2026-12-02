// Pantalla de la lesión rediseñada (02/12/2026): cabecera con estado, línea de tiempo, dos números, zona + evolución y anotaciones como línea de tiempo.
// Solo presentación: los registros (client.cases) no cambian de forma.
const LOC=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); // fecha LOCAL
const { open } = require('./lib.js');
const idb = new (require('fake-indexeddb').IDBFactory)();
const H = open({ idb, wait: 900 });
H.run(async ({ w, d, clk, set, tab, app, S, T, errs }) => {
  const ev = c => w.eval(c), dia = n => LOC(new Date(Date.now() - n * 864e5));
  const en = (id, date, type, text, pain, meas) => ({ id, n: Date.parse(date), date, type, text, pain, meas: meas || [] });
  w.eval(`(()=>{st.clients.push({id:'k9',name:'Paciente Lesión',notes:'',plans:[],weeks:[],cases:[
    {id:'L1',name:'Esguince de tobillo',status:'Activa',opened:'${dia(20)}',dx:'Inversión forzada',type:'Ligamentosa',act:'Giro / COD',contact:'Sin contacto',moment:'Temporada',zones:['tobillo-D'],zlv:{'tobillo-D':2},
      entries:${JSON.stringify([en('e1', dia(20), 'Evaluación', 'Edema moderado', '7', [{ k: 'Rango de movimiento', l: 'Flexión dorsal', s: 'Dcho', v: 10, u: '°' }]), en('e2', dia(10), 'Tratamiento', 'Terapia manual', '5'), en('e3', dia(2), 'Progreso', 'Marcha sin dolor', '3', [{ k: 'Rango de movimiento', l: 'Flexión dorsal', s: 'Dcho', v: 22, u: '°' }])])}},
    {id:'L2',name:'Lesión vacía',status:'Activa',opened:'${dia(3)}',dx:'',type:'',act:'',contact:'',moment:'',zones:[],entries:[]}]});st.cc='k9';save();render()})()`);
  w.eval('fixCases();save()');   // como al abrir la app o al importar una copia: «Progreso» (dato antiguo) pasa a «Tratamiento»
  const L1 = () => S().clients.find(c => c.id == 'k9').cases.find(f => f.id == 'L1');
  const abre = id => { tab('cli'); clk('#plist [data-a=selc][data-id=k9]'); clk('[data-a=ptab][data-v=cli]'); clk(`#ptabc [data-a=fgo][data-id=${id}]`); };
  const q = s => d.querySelector(s), qa = s => [...d.querySelectorAll(s)], txt = s => (q(s) || {}).textContent || '';
  const antes = JSON.stringify(L1());
  abre('L1');
  T('cabecera: desde cuándo, estado «En curso» y días en tratamiento en grande', /Desde el/.test(txt('.fhero')) && /En curso/.test(txt('.fhero .fst')) && /^20/.test(txt('.fdias b')) && /días en tratamiento/.test(txt('.fdias')));
  T('cabecera: tipo, acción, contacto y momento como etiquetas de solo lectura', ['Ligamentosa', 'Giro / COD', 'Sin contacto', 'Temporada'].every(x => qa('.fhero .tag').some(t => t.textContent == x)) && !q('.fhero select') && !q('#fcn'));
  T('cabecera: el diagnóstico aparece como texto breve', /Inversión forzada/.test(txt('.fhero .fdx')));
  T('línea de tiempo: un punto por anotación, de inicio a hoy, con la leyenda de colores', qa('.ftl .ftd').length == 3 && /Hoy/.test(txt('.ftlt')) && /Evaluación/.test(txt('.ftlg')) && qa('.ftd').map(x => parseFloat(x.style.left)).join() == '0,50,90');
  T('dos números: dolor actual con su cambio desde el inicio y la última medida', /3\/10/.test(txt('.fkpis')) && /4 desde el inicio/.test(txt('.fkpis .fok')) && /Flexión dorsal/.test(txt('.fkpis')) && /22°/.test(txt('.fkpis')) && /\+12°/.test(txt('.fkpis')));
  T('zona y evolución: figura corporal pequeña (no editable) con la zona coloreada y su etiqueta', qa('.fmsv').length == 2 && !q('.fmini [data-a=fz]') && /#f2c200/.test(q('.fmini .bz.on').getAttribute('style')) && qa('.fzev .tag').some(t => /Tobillo derecho/.test(t.textContent)) && !!q('.fzev svg[viewBox^="0 0 300"]'));
  T('«Editar zona» abre el mapa interactivo y «Listo» lo recoge', (clk('[data-a=fsec][data-k=mapa]'), !!q('.bodies [data-a=fz]') && !q('.fmini')) && (clk('[data-a=fsec][data-k=mapa]'), !q('.bodies') && !!q('.fmini')));
  T('anotaciones: línea de tiempo con un punto de color por tipo, más recientes arriba', qa('.fent').length == 3 && !/Progreso/.test(txt('.fent')) && qa('.fdot').map(x => x.style.background).length == 3);
  T('anotaciones: editar y borrar quedan tras «⋯» (no hay botones grandes en cada tarjeta)', !q('[data-a=feedit]') && !q('[data-a=fedel]') && qa('.fmore').length == 3);
  // Tipos de anotación (02/12/2026): solo Evaluación, Tratamiento y Nota; el dato antiguo «Progreso» (e3 del ejemplo) se convierte en «Tratamiento» al abrir
  T('«Progreso» ya no existe: la anotación antigua e3 pasó a «Tratamiento» (solo cambió el tipo; texto, fecha, dolor y medida intactos)', ev(`(()=>{const e=cc().cases.find(f=>f.id=='L1').entries.find(e=>e.id=='e3');return e.type=='Tratamiento'&&e.text=='Marcha sin dolor'&&e.pain=='3'&&e.meas[0].v==22})()`) && ev(`!st.clients.some(c=>(c.cases||[]).some(f=>f.entries.some(e=>e.type=='Progreso')))`));
  clk('.fent .fmore'); T('«⋯» enseña Editar y Borrar de esa anotación; otra pulsación lo recoge', qa('[data-a=feedit]').length == 1 && qa('[data-a=fedel]').length == 1 && (clk('.fent .fmore'), !q('[data-a=feedit]')));
  clk('.fent .fmore'); clk('[data-a=feedit]'); set('#fetxt', 'Marcha normal'); clk('[data-a=fesave]');
  T('editar desde el menú guarda y cierra el menú', L1().entries.find(e => e.id == 'e3').text == 'Marcha normal' && !q('[data-a=feedit]'));
  clk('.fent .fmore'); clk('[data-a=fedel]'); T('borrar pide confirmar antes de borrar', L1().entries.length == 3 && /Seguro/.test(txt('[data-a=fedel]')));
  clk('[data-a=fedel]'); T('al confirmar se borra solo esa anotación', L1().entries.length == 2 && !L1().entries.some(e => e.id == 'e3'));
  // «Nueva anotación»: panel que se abre con el botón
  T('«Nueva anotación» empieza cerrada: sin formulario en pantalla', !q('#fx') && !q('[data-a=fadd]') && /Nueva anotación/.test(txt('.fanot > .row button')));
  clk('.fanot > .row button'); T('al pulsar, aparece el formulario y el botón pasa a «Cerrar»', !!q('.fnew #fx') && !!q('[data-a=fadd]') && /Cerrar/.test(txt('.fanot > .row button')));
  T('el formulario solo ofrece los tipos Evaluación, Tratamiento y Nota (sin «Progreso»)', qa('#ft option').map(o => o.textContent).join('|') == 'Evaluación|Tratamiento|Nota');
  set('#fx', 'Primera carrera'); set('#fp', '2'); clk('.fanot > .row button');
  T('cerrar el panel no pierde lo escrito (borrador)', !q('#fx') && ev('fdraft.x') == 'Primera carrera');
  clk('.fanot > .row button'); T('al reabrir, el borrador sigue ahí', q('#fx').value == 'Primera carrera' && q('#fp').value == '2');
  clk('[data-a=fadd]'); T('guardar añade la anotación y cierra el panel', L1().entries.some(e => e.text == 'Primera carrera' && e.pain == '2') && !q('#fx'));
  // Alta con confirmación
  T('«Dar de alta» no da de alta a la primera: abre la fecha de alta con «Confirmar alta»', (clk('[data-a=faltaq]'), L1().status == 'Activa' && !!q('.falta #fcl') && !!q('[data-a=falta]')));
  clk('[data-a=faltaq]'); T('«Cancelar» la recoge sin cambiar nada', !q('.falta') && L1().status == 'Activa');
  clk('[data-a=faltaq]'); set('#fcl', dia(1)); clk('[data-a=falta]');
  T('confirmar da de alta con la fecha elegida; la cabecera pasa a «De alta» y ofrece «Reabrir lesión»', L1().status == 'Alta' && L1().closed == dia(1) && /De alta/.test(txt('.fhero .fst')) && /alta el/.test(txt('.fhero')) && /severidad/.test(txt('.fdias')) && !!q('[data-a=freopen]') && !q('[data-a=faltaq]'));
  T('línea de tiempo en una lesión de alta: termina en la fecha de alta', /Alta /.test(txt('.ftlt')) && !/Hoy/.test(txt('.ftlt')));
  clk('[data-a=freopen]'); T('reabrir vuelve a «En curso»', L1().status == 'Activa' && !L1().closed && /En curso/.test(txt('.fhero .fst')));
  // Editar datos
  T('«Editar datos» abre el formulario con todos los campos (nombre, estado, tipo, recaída, diagnóstico)', (clk('.fhero [data-a=fsec][data-k=datos]'), ['#fcn', '#fcs', '#ftp', '#fac', '#fco', '#fmo', '#fop', '#fcd', '#frc'].every(s => !!q(s))));
  set('#fcn', 'Esguince de tobillo (dcho.)'); T('los campos siguen guardando como antes', L1().name == 'Esguince de tobillo (dcho.)');
  T('no hay identificadores repetidos en la pantalla de la lesión', (() => { const ids = qa('#app [id]').map(x => x.id), s = new Set(ids); return ids.length == s.size })());
  clk('.fhero [data-a=fsec][data-k=datos]'); T('«Ocultar datos» lo recoge', !q('#fcn'));
  // Sin datos
  clk('[data-a=fback]'); clk('#ptabc [data-a=fgo][data-id=L2]');
  T('la leyenda de la línea de tiempo solo enseña los tres tipos', !/Progreso/.test(txt('.ftlg')) && /Evaluación/.test(txt('.ftlg')) && /Nota/.test(txt('.ftlg')));
  T('lesión sin anotaciones: sin errores, dolor y medidas «Sin registro», figura sin zonas y aviso en anotaciones', /Sin registro/.test(txt('.fkpis')) && !q('.fkpi .fok') && /Sin zonas marcadas/.test(txt('.fzev')) && /Sin anotaciones/.test(txt('.fanot')) && qa('.ftd').length == 0);
  // Los datos conservan su forma
  const f = L1();
  T('los datos de la lesión conservan su forma (solo se añadieron/cambiaron los campos editados)', Object.keys(f).every(k => ['id', 'name', 'status', 'opened', 'closed', 'dx', 'type', 'act', 'contact', 'moment', 'zones', 'zlv', 'entries', 'rel', 'relOf'].includes(k)) && Object.keys(JSON.parse(antes)).every(k => k in f || k == 'closed'));
  T('sin errores', errs.length == 0);
});
