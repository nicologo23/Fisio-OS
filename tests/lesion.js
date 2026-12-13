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
  T('línea de tiempo: un punto por anotación, en su fecha real (proporcional), con la fecha de cada punto debajo y la leyenda de colores', qa('.ftl .ftd').length == 3 && /Hoy/.test(txt('.ftlb')) && /Evaluación/.test(txt('.ftlg') ) && qa('.ftd').map(x => parseFloat(x.style.left.replace(/.*\+ /, ''))).join() == '0,0.5,0.9' && qa('.ftll').filter(x => !x.classList.contains('mut')).length == 3);
  T('dos números: dolor actual con su cambio desde el inicio y la última medida', /3\/10/.test(txt('.fkpis')) && /4 desde el inicio/.test(txt('.fkpis .fok')) && /Flexión dorsal/.test(txt('.fkpis')) && /22°/.test(txt('.fkpis')) && /\+12°/.test(txt('.fkpis')));
  T('zona y evolución: figura corporal pequeña (no editable) con la zona coloreada y su etiqueta', qa('.fmsv').length == 2 && !q('.fmini [data-a=fz]') && /#f2c200/.test(q('.fmini .bz.on').getAttribute('style')) && qa('.fzev .tag').some(t => /Tobillo derecho/.test(t.textContent)) && !!q('.fzev svg[viewBox^="0 0 300"]'));
  T('«Editar zona» abre el mapa interactivo y «Listo» lo recoge', (clk('[data-a=fsec][data-k=mapa]'), !!q('.bodies [data-a=fz]') && !q('.fmini')) && (clk('[data-a=fsec][data-k=mapa]'), !q('.bodies') && !!q('.fmini')));
  T('anotaciones: línea de tiempo con un punto de color por tipo, de la más antigua a la más reciente', qa('.fent').length == 3 && !/Progreso/.test(txt('.fent')) && qa('.fdot').map(x => x.style.background).length == 3);
  T('anotaciones: editar y borrar quedan tras «⋯» (no hay botones grandes en cada tarjeta)', !q('[data-a=feedit]') && !q('[data-a=fedel]') && qa('.fmore').length == 3);
  // Tipos de anotación (02/12/2026): solo Evaluación, Tratamiento y Nota; el dato antiguo «Progreso» (e3 del ejemplo) se convierte en «Tratamiento» al abrir
  T('«Progreso» ya no existe: la anotación antigua e3 pasó a «Tratamiento» (solo cambió el tipo; texto, fecha, dolor y medida intactos)', ev(`(()=>{const e=cc().cases.find(f=>f.id=='L1').entries.find(e=>e.id=='e3');return e.type=='Tratamiento'&&e.text=='Marcha sin dolor'&&e.pain=='3'&&e.meas[0].v==22})()`) && ev(`!st.clients.some(c=>(c.cases||[]).some(f=>f.entries.some(e=>e.type=='Progreso')))`));
  clk('.fmore[data-id=e3]'); T('«⋯» enseña Editar y Borrar de esa anotación; otra pulsación lo recoge', qa('[data-a=feedit]').length == 1 && qa('[data-a=fedel]').length == 1 && (clk('.fmore[data-id=e3]'), !q('[data-a=feedit]')));
  clk('.fmore[data-id=e3]'); clk('[data-a=feedit]'); set('#fetxt', 'Marcha normal'); clk('[data-a=fesave]');
  T('editar desde el menú guarda y cierra el menú', L1().entries.find(e => e.id == 'e3').text == 'Marcha normal' && !q('[data-a=feedit]'));
  // ---- Editar una anotación (04/12/2026): fecha, tipo, EVA, texto y medidas ----
  const E3 = () => L1().entries.find(e => e.id == 'e3'), E3j = () => JSON.stringify(E3()), otras = () => JSON.stringify(L1().entries.filter(e => e.id != 'e3'));
  const ant0 = E3j(), otrasAntes = otras(), nAntes = E3().n;
  clk('.fmore[data-id=e3]'); clk('[data-a=feedit]');
  T('editar: el formulario trae fecha, tipo, EVA, texto y la medida de la anotación', q('#fedate').value == E3().date && q('#fet').value == 'Tratamiento' && q('#fep').value == '3' && q('#fetxt').value == 'Marcha normal' && qa('.fedm').length == 1 && q('[data-em="0"][data-ef=l]').value == 'Flexión dorsal' && q('[data-em="0"][data-ef=v]').value == '22' && q('[data-em="0"][data-ef=s]').value == 'Dcho' && q('[data-em="0"][data-ef=u]').value == '°');
  T('editar: el tipo ofrece solo Evaluación, Tratamiento y Nota', qa('#fet option').map(o => o.textContent).join('|') == 'Evaluación|Tratamiento|Nota');
  set('#fet', 'Nota'); set('#fep', '8'); set('#fetxt', 'Texto a medias'); set('[data-em="0"][data-ef=v]', '99'); set('[data-em="0"][data-ef=l]', 'Otra cosa');
  T('editar: mientras no se guarda, la anotación no cambia', E3j() == ant0);
  clk('[data-a=fecancel]');
  T('cancelar descarta todo lo escrito y cierra el formulario', E3j() == ant0 && !q('#fetxt') && !q('[data-a=fesave]'));
  clk('.fmore[data-id=e3]'); clk('[data-a=feedit]');
  T('al volver a editar, el borrador empieza desde lo guardado (no de lo descartado)', q('#fep').value == '3' && q('[data-em="0"][data-ef=v]').value == '22');
  set('#fep', '11'); clk('[data-a=fesave]');
  T('EVA fuera de 0–10: no guarda y el formulario sigue abierto', E3j() == ant0 && !!q('#fetxt'));
  set('#fep', '8'); set('[data-em="0"][data-ef=v]', ''); clk('[data-a=fesave]');
  T('medida sin valor: no guarda', E3j() == ant0 && !!q('#fetxt'));
  set('[data-em="0"][data-ef=v]', '30'); set('[data-em="0"][data-ef=l]', ' '); clk('[data-a=fesave]');
  T('medida sin nombre: no guarda', E3j() == ant0 && !!q('#fetxt'));
  set('[data-em="0"][data-ef=l]', 'Flexión dorsal'); set('[data-em="0"][data-ef=s]', 'Izq'); set('[data-em="0"][data-ef=k]', 'Fuerza');
  T('cambiar el tipo de medida a Fuerza no deja la unidad en grados sin aviso (sigue siendo editable)', q('[data-em="0"][data-ef=u]').value == '°');
  set('[data-em="0"][data-ef=u]', 'kg');
  clk('[data-a=emadd]');
  T('«+ medida» añade una fila vacía sin perder lo escrito', qa('.fedm').length == 2 && q('[data-em="0"][data-ef=v]').value == '30' && q('#fep').value == '8' && q('#fetxt').value == 'Marcha normal');
  clk('[data-a=fesave]');
  T('una fila de medida vacía impide guardar', E3j() == ant0 && !!q('#fetxt'));
  set('[data-em="1"][data-ef=k]', 'EVA');
  T('medida de tipo EVA pasa sola a /10', q('[data-em="1"][data-ef=u]').value == '/10');
  set('[data-em="1"][data-ef=l]', 'Al correr'); set('[data-em="1"][data-ef=v]', '11'); clk('[data-a=fesave]');
  T('medida EVA > 10: no guarda', E3j() == ant0 && !!q('#fetxt'));
  set('[data-em="1"][data-ef=v]', '4'); set('#fedate', dia(3)); set('#fet', 'Nota'); set('#fetxt', 'Marcha con ligera cojera');
  clk('[data-a=fesave]');
  T('guardar: cambia fecha, tipo, EVA, texto y las dos medidas', E3().date == dia(3) && E3().type == 'Nota' && E3().pain == '8' && E3().text == 'Marcha con ligera cojera' && E3().meas.length == 2 && JSON.stringify(E3().meas[0]) == JSON.stringify({ k: 'Fuerza', l: 'Flexión dorsal', s: 'Izq', v: 30, u: 'kg' }) && JSON.stringify(E3().meas[1]) == JSON.stringify({ k: 'EVA', l: 'Al correr', s: '', v: 4, u: '/10' }));
  T('guardar: el id y el número de orden no cambian, y las demás anotaciones quedan idénticas', E3().id == 'e3' && E3().n == nAntes && otras() == otrasAntes && L1().entries.length == 3);
  T('guardar: se cierra el formulario y la anotación sale con lo nuevo', !q('#fetxt') && /Nota/.test((q('.fmore[data-id=e3]').closest('.fent').querySelector('.fh').textContent)) && /EVA 8/.test((q('.fmore[data-id=e3]').closest('.fent').querySelector('.fh').textContent)) && /Fuerza Flexión dorsal Izq: 30kg/.test(q('.fmore[data-id=e3]').closest('.fent').textContent) && /EVA Al correr: 4\/10/.test(q('.fmore[data-id=e3]').closest('.fent').textContent));
  T('guardar: los valores de las medidas son números (no texto)', E3().meas.every(m => typeof m.v == 'number'));
  clk('.fmore[data-id=e3]'); clk('[data-a=feedit]'); clk('[data-a=emrm][data-i="1"]'); set('#fep', '');
  T('quitar una medida (✕) y vaciar el EVA se refleja en el formulario', qa('.fedm').length == 1 && q('#fep').value == '');
  clk('[data-a=fesave]');
  T('guardar: queda 1 medida y sin EVA (la anotación ya no enseña etiqueta EVA)', E3().meas.length == 1 && E3().pain === '' && !/EVA 8/.test((q('.fmore[data-id=e3]').closest('.fent').querySelector('.fh').textContent)));
  clk('.fmore[data-id=e3]'); clk('[data-a=feedit]'); clk('[data-a=emrm][data-i="0"]'); set('#fetxt', '   ');
  clk('[data-a=fesave]');
  T('sin texto, sin medidas y sin EVA: no se guarda una anotación vacía', E3().meas.length == 1 && !!q('#fetxt'));
  set('#fep', '2'); clk('[data-a=fesave]');
  T('solo con EVA sí se puede guardar (vaciar texto y medidas)', E3().pain == '2' && E3().text == '   ' && E3().meas.length == 0);
  T('con las nuevas ediciones sigue sin haber errores y sin ids repetidos', errs.length == 0 && new Set(qa('[id]').map(x => x.id)).size == qa('[id]').length);
  clk('.fmore[data-id=e3]'); clk('[data-a=fedel]'); T('borrar pide confirmar antes de borrar', L1().entries.length == 3 && /Seguro/.test(txt('[data-a=fedel]')));
  clk('[data-a=fedel]'); T('al confirmar se borra solo esa anotación', L1().entries.length == 2 && !L1().entries.some(e => e.id == 'e3'));
  // «Nueva anotación»: panel que se abre con el botón
  T('«Nueva anotación» empieza cerrada: sin formulario en pantalla', !q('#fx') && !q('[data-a=fadd]') && /Nueva anotación/.test(txt('.fanot > .row [data-k=nueva]')));
  clk('.fanot > .row [data-k=nueva]'); T('al pulsar, aparece el formulario y el botón pasa a «Cerrar»', !!q('.fnew #fx') && !!q('[data-a=fadd]') && /Cerrar/.test(txt('.fanot > .row [data-k=nueva]')));
  T('el formulario solo ofrece los tipos Evaluación, Tratamiento y Nota (sin «Progreso»)', qa('#ft option').map(o => o.textContent).join('|') == 'Evaluación|Tratamiento|Nota');
  set('#fx', 'Primera carrera'); set('#fp', '2'); clk('.fanot > .row [data-k=nueva]');
  T('cerrar el panel no pierde lo escrito (borrador)', !q('#fx') && ev('fdraft.x') == 'Primera carrera');
  clk('.fanot > .row [data-k=nueva]'); T('al reabrir, el borrador sigue ahí', q('#fx').value == 'Primera carrera' && q('#fp').value == '2');
  clk('[data-a=fadd]'); T('guardar añade la anotación y cierra el panel', L1().entries.some(e => e.text == 'Primera carrera' && e.pain == '2') && !q('#fx'));
  // Crear y editar comparten la misma validación (anotValida)
  const nEnt = () => L1().entries.length, avisoMsg = () => d.querySelector('#msg').textContent;
  const base = nEnt(); clk('.fanot > .row [data-k=nueva]');
  set('#fx', 'Prueba EVA'); set('#fp', '11'); const n0 = nEnt(); clk('[data-a=fadd]');
  T('crear con EVA 11: no guarda, avisa igual que al editar y conserva el borrador', nEnt() == n0 && avisoMsg() == 'El dolor (EVA) va de 0 a 10' && q('#fx').value == 'Prueba EVA');
  set('#fp', '-1'); clk('[data-a=fadd]'); T('crear con EVA -1: no guarda', nEnt() == n0 && avisoMsg() == 'El dolor (EVA) va de 0 a 10');
  set('#fp', '10'); clk('[data-a=fadd]'); T('crear con EVA 10 (límite): sí guarda', nEnt() == n0 + 1 && L1().entries.some(e => e.text == 'Prueba EVA' && e.pain == '10'));
  clk('.fanot > .row [data-k=nueva]'); set('#fx', 'Medida a medias'); set('#ml', 'Flexión'); set('#mv', ''); const n1 = nEnt(); clk('[data-a=fadd]');
  T('crear con una medida a medias (nombre sin valor): no se pierde en silencio, avisa y no guarda', nEnt() == n1 && /Cada medida necesita/.test(avisoMsg()));
  set('#ml', 'Flexión'); set('#mv', '15'); set('#mk', 'EVA'); clk('[data-a=fadd]'); T('crear con una medida EVA de 15: no guarda', nEnt() == n1 && avisoMsg() == 'EVA: de 0 a 10');
  set('#mk', 'Rango de movimiento'); set('#mv', '30'); clk('[data-a=fadd]'); T('medida completa: guarda con el valor numérico', nEnt() == n1 + 1 && L1().entries.some(e => e.text == 'Medida a medias' && e.meas.length == 1 && e.meas[0].v === 30));
  clk('.fanot > .row [data-k=nueva]'); set('#fx', ''); set('#fp', '4'); const n2 = nEnt(); clk('[data-a=fadd]');
  T('solo dolor (sin texto ni medida) vale igual al crear que al editar', nEnt() == n2 + 1 && L1().entries[L1().entries.length - 1].pain == '4');
  clk('.fanot > .row [data-k=nueva]'); const n3 = nEnt(); clk('[data-a=fadd]'); T('totalmente vacía: no guarda y avisa', nEnt() == n3 && /Escribe la anotación/.test(avisoMsg()));
  clk('.fanot > .row [data-k=nueva]'); T('(se cierra el panel para seguir)', !q('#fx'));
  w.eval('fcase().entries.length=' + base + ';render()');   // deja la lesión como estaba para las pruebas siguientes
  // Alta con confirmación
  T('«Dar de alta» no da de alta a la primera: abre la fecha de alta con «Confirmar alta»', (clk('[data-a=faltaq]'), L1().status == 'Activa' && !!q('.falta #fcl') && !!q('[data-a=falta]')));
  clk('[data-a=faltaq]'); T('«Cancelar» la recoge sin cambiar nada', !q('.falta') && L1().status == 'Activa');
  clk('[data-a=faltaq]'); set('#fcl', dia(1)); clk('[data-a=falta]');
  T('confirmar da de alta con la fecha elegida; la cabecera pasa a «De alta» y ofrece «Reabrir lesión»', L1().status == 'Alta' && L1().closed == dia(1) && /De alta/.test(txt('.fhero .fst')) && /alta el/.test(txt('.fhero')) && /severidad/.test(txt('.fdias')) && !!q('[data-a=freopen]') && !q('[data-a=faltaq]'));
  T('línea de tiempo en una lesión de alta: termina en la fecha de alta', /Alta/.test(txt('.ftlb')) && !/Hoy/.test(txt('.ftlb')));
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
  // ---- Gráficas por fecha real, fecha de alta coherente y medida destacada elegible (04/12/2026) ----
  w.eval(`st.clients.find(c=>c.id=='k9').cases.push({id:'L3',name:'Rotura fibrilar',status:'Activa',opened:'${dia(40)}',dx:'',type:'Muscular',act:'',contact:'',moment:'',zones:[],entries:${JSON.stringify([
    en('a1', dia(40), 'Evaluación', 'Inicio', '8', [{ k: 'Rango de movimiento', l: 'Flexión dorsal', s: 'Dcho', v: 10, u: '°' }, { k: 'Fuerza', l: 'Cuádriceps', s: 'Dcho', v: 20, u: 'kg' }]),
    en('a2', dia(38), 'Tratamiento', 'Dos días después', '6', [{ k: 'Rango de movimiento', l: 'Flexión dorsal', s: 'Dcho', v: 20, u: '°' }]),
    en('a3', dia(10), 'Tratamiento', 'Un mes después', '2', [{ k: 'Rango de movimiento', l: 'Flexión dorsal', s: 'Dcho', v: 40, u: '°' }, { k: 'Fuerza', l: 'Cuádriceps', s: 'Dcho', v: 30, u: 'kg' }])])}}); save()`);
  const L3 = () => S().clients.find(c => c.id == 'k9').cases.find(f => f.id == 'L3');
  clk('[data-a=fback]'); clk('#ptabc [data-a=fgo][data-id=L3]');
  const cxs = sel => qa(sel).map(c => +c.getAttribute('cx')), prop = (xs) => Math.abs((xs[1] - xs[0]) / (xs[2] - xs[0]) - 2 / 30) < 0.005;
  T('gráfica de dolor: la posición horizontal sigue los días reales (0, 2 y 30 días), no puntos a igual distancia', cxs('.fev circle').length == 3 && prop(cxs('.fev circle')) && cxs('.fev circle')[0] == 10 && cxs('.fev circle')[2] == 290);
  T('gráfica de medidas: también por fecha real (ROM 0, 2 y 30 días; Fuerza solo los extremos)', prop(cxs('.grid .card:nth-child(1) circle')) || prop(cxs('.grid .card:nth-child(2) circle')));
  T('el eje enseña primera fecha, días entre medias y última fecha', qa('.fxa').length >= 2 && /30 días/.test(txt('.fxa')) && new RegExp(ev(`fmtD('${dia(40)}')`)).test(txt('.fxa')) && new RegExp(ev(`fmtD('${dia(10)}')`)).test(txt('.fxa')));
  T('fxPos: proporcional a los días (también al cruzar de mes y de año) y sin NaN con fechas raras', JSON.stringify(ev(`fxPos(['2026-11-01','2026-11-11','2026-12-01'],0,300)`)) == '[0,100,300]' && JSON.stringify(ev(`fxPos(['2026-12-30','2027-01-01'],0,100)`)) == '[0,100]' && JSON.stringify(ev(`fxPos(['2026-11-01','2026-11-01','2026-11-01'],0,100)`)) == '[0,50,100]' && ev(`fxPos(['x','2026-11-01'],0,100).every(isFinite)`) && ev(`fxPos(['2026-11-01'],0,100)`)[0] == 50);
  T('con la misma fecha en todos los registros no hay división por cero (eje: «mismo día»)', ev(`fxEje(['2026-11-01','2026-11-01'])`).includes('mismo día') && ev(`fxEje(['2026-11-01'])`) === '');
  // Medida destacada
  T('medida destacada: por defecto la más reciente (como siempre) y hay un botón para elegir', /ROM Flexión dorsal Dcho/.test(txt('.fkpis')) && /40°/.test(txt('.fkpis')) && qa('.fkedit').length == 2 && !q('#fkpisel') && !('kpi' in L3()));
  clk('.fkedit[data-s="2"]');
  T('al pulsar se ofrece la lista: Automática y cada medida de la lesión con su último valor', qa('#fkpisel option').map(o => o.textContent).join('|') == 'Automática (la más reciente)|Dolor (EVA) · 2/10|Fuerza Cuádriceps Dcho · 30kg|ROM Flexión dorsal Dcho · 40°');
  set('#fkpisel', 'Fuerza|Cuádriceps|Dcho|kg');
  T('elegir otra medida: se enseña esa, se guarda en la lesión y se cierra la lista', /Fuerza Cuádriceps Dcho/.test(txt('.fkpis')) && /30kg/.test(txt('.fkpis')) && L3().kpi == 'Fuerza|Cuádriceps|Dcho|kg' && !q('#fkpisel'));
  T('la medida destacada es de esta lesión: otra lesión del mismo paciente no cambia', !('kpi' in L1()) && !('kpi' in S().clients.find(c => c.id == 'k9').cases.find(f => f.id == 'L2')));
  clk('.fkedit[data-s="2"]'); T('la lista recuerda la elegida', q('#fkpisel').value == 'Fuerza|Cuádriceps|Dcho|kg'); set('#fkpisel', '');
  T('volver a «Automática» quita la clave y vuelve a la más reciente', !('kpi' in L3()) && /ROM Flexión dorsal Dcho/.test(txt('.fkpis')));
  w.eval("fcase().kpi='Fuerza|Medida que ya no existe||kg';render()");
  T('si la medida elegida ya no existe, sale la automática sin errores (la clave no se borra sola)', /ROM Flexión dorsal Dcho/.test(txt('.fkpis')) && L3().kpi.startsWith('Fuerza|Medida') && errs.length == 0);
  w.eval("delete fcase().kpi;render()");
  // Tarjeta de la izquierda (por defecto el dolor): también elegible
  T('tarjeta izquierda: por defecto el dolor, como siempre', /Dolor \(EVA\)/.test(txt('.fkpi:first-child')) && !('kpi1' in L3()));
  clk('.fkedit[data-s="1"]');
  T('su lista: el dolor (por defecto) y cada medida de la lesión', qa('#fkpisel option').map(o => o.textContent).join('|') == 'Dolor (EVA) · 2/10|Fuerza Cuádriceps Dcho · 30kg|ROM Flexión dorsal Dcho · 40°' && q('#fkpisel').dataset.s == '1');
  set('#fkpisel', 'Rango de movimiento|Flexión dorsal|Dcho|°');
  T('elegir una medida a la izquierda: se enseña, se guarda en kpi1 y la derecha (automática) pasa a otra medida distinta', L3().kpi1 == 'Rango de movimiento|Flexión dorsal|Dcho|°' && !('kpi' in L3()) && /ROM Flexión dorsal Dcho/.test(txt('.fkpi:first-child')) && /Fuerza Cuádriceps Dcho/.test(txt('.fkpi:last-child')) && !q('#fkpisel'));
  clk('.fkedit[data-s="2"]'); set('#fkpisel', '@dolor');
  T('la derecha puede enseñar el dolor (kpi = «@dolor»): intercambio de tarjetas', L3().kpi == '@dolor' && /Dolor \(EVA\)/.test(txt('.fkpi:last-child')) && /ROM Flexión dorsal Dcho/.test(txt('.fkpi:first-child')));
  clk('.fkedit[data-s="1"]'); T('la lista de la izquierda recuerda su elección', q('#fkpisel').value == 'Rango de movimiento|Flexión dorsal|Dcho|°');
  set('#fkpisel', ''); clk('.fkedit[data-s="2"]'); set('#fkpisel', '');
  T('volver a lo de siempre quita las dos claves', !('kpi1' in L3()) && !('kpi' in L3()) && /Dolor \(EVA\)/.test(txt('.fkpi:first-child')) && /ROM Flexión dorsal Dcho/.test(txt('.fkpi:last-child')));
  w.eval("fcase().kpi1='Fuerza|No existe||kg';render()");
  T('si la medida de la izquierda ya no existe, vuelve al dolor sin errores (la clave no se borra sola)', /Dolor \(EVA\)/.test(txt('.fkpi:first-child')) && L3().kpi1.startsWith('Fuerza|No') && errs.length == 0);
  w.eval("delete fcase().kpi1;render()");
  // Lesión con una sola medida: si va a la izquierda, la derecha enseña el dolor (no repite la misma tarjeta)
  clk('[data-a=fback]'); clk('#ptabc [data-a=fgo][data-id=L1]');
  clk('.fkedit[data-s="1"]'); set('#fkpisel', ev(`msKey(mseries(fcase().entries)[0])`));
  T('una sola medida elegida a la izquierda: la derecha enseña el dolor, sin repetir', /Flexión dorsal/.test(txt('.fkpi:first-child')) && /Dolor \(EVA\)/.test(txt('.fkpi:last-child')));
  clk('.fkedit[data-s="1"]'); set('#fkpisel', '');
  T('…y al volver a lo de siempre la lesión queda como estaba (sin claves nuevas)', !('kpi1' in L1()) && !('kpi' in L1()));
  clk('[data-a=fback]'); clk('#ptabc [data-a=fgo][data-id=L3]');
  // Fecha de alta
  T('fFechasMal: alta anterior al inicio = aviso; igual o posterior, correcto; vacío o raro, no estorba', /anterior/.test(ev(`fFechasMal('2026-11-10','2026-11-09')`)) && ev(`fFechasMal('2026-11-10','2026-11-10')`) === '' && ev(`fFechasMal('2026-11-10','2026-11-11')`) === '' && ev(`fFechasMal('','2026-11-11')`) === '' && ev(`fFechasMal('2026-11-10','')`) === '');
  clk('.fhero [data-a=faltaq]');
  T('«Dar de alta»: la fecha propuesta no es anterior al inicio y el campo no deja elegir antes (min)', q('#fcl').min == dia(40) && q('#fcl').value >= dia(40));
  set('#fcl', dia(41)); clk('[data-a=falta]');
  T('alta con fecha anterior al inicio de la lesión: NO se da de alta y el formulario sigue abierto', L3().status == 'Activa' && !L3().closed && !!q('#fcl'));
  set('#fcl', dia(5)); clk('[data-a=falta]');
  T('alta con fecha posterior al inicio: sí se da de alta', L3().status == 'Alta' && L3().closed == dia(5));
  clk('.fhero [data-a=fsec][data-k=datos]');
  T('en «Editar datos» la fecha de alta tiene como mínimo el inicio y el inicio como máximo el alta', q('#fcl').min == dia(40) && q('#fop').max == dia(5));
  set('#fcl', dia(45));
  T('cambiar la fecha de alta a antes del inicio: no se guarda (se mantiene la anterior)', L3().closed == dia(5) && q('#fcl').value == dia(5));
  set('#fop', dia(2));
  T('cambiar la fecha de inicio a después del alta: no se guarda', L3().opened == dia(40) && q('#fop').value == dia(40));
  set('#fcl', dia(40)); T('alta el mismo día del inicio: permitido', L3().closed == dia(40));
  set('#fcl', dia(20)); set('#fop', dia(30)); T('cambiar el inicio a una fecha válida (antes del alta): se guarda', L3().opened == dia(30) && L3().closed == dia(20));
  w.eval("fcase().closed='" + dia(60) + "';render()");
  T('datos antiguos ya incoherentes (alta antes del inicio) no rompen la pantalla ni se tocan solos', L3().closed == dia(60) && errs.length == 0 && !!q('#fcl'));
  // Los datos conservan su forma
  const f = L1();
  T('los datos de la lesión conservan su forma (solo se añadieron/cambiaron los campos editados)', Object.keys(f).every(k => ['id', 'name', 'status', 'opened', 'closed', 'dx', 'type', 'act', 'contact', 'moment', 'zones', 'zlv', 'entries', 'rel', 'relOf', 'estados', 'kpi1', 'kpi'].includes(k)) && Object.keys(JSON.parse(antes)).every(k => k in f || k == 'closed'));
  T('sin errores', errs.length == 0);
});
