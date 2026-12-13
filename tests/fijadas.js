// Anotaciones fijadas (v-54): fijar/desfijar anotaciones clínicas y sección «Anotaciones fijadas» dentro de Anotaciones (js/05-fisioterapia.js).
// Clave opcional `pin:true` dentro de la propia anotación. Sin copias, sin eventos clínicos, sin cambiar la cronología. Datos ficticios.
const LOC = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const { open } = require('./lib.js');
const { IDBFactory } = require('fake-indexeddb');
const idb = new IDBFactory();
const H = open({ idb, jspdf: true, wait: 900 });
H.run(async ({ w, d, clk, set, tab, T, errs, S, flush }) => {
  const ev = c => w.eval(c), J = JSON.stringify, dia = n => LOC(new Date(Date.now() - n * 864e5));
  const en = (id, n, date, type, text, pain, meas) => ({ id, n, date, type, text, pain: pain || '', meas: meas || [] });
  const base = { dx: '', type: 'Muscular', act: '', contact: '', moment: '', zones: [] };
  const med = { k: 'Rango de movimiento', l: 'Flexión rodilla', s: 'Dcho', v: 120, u: '°' };
  ev(`(()=>{st.clients.push({id:'pf',name:'Paciente Fijadas',notes:'',plans:[],weeks:[],cases:[
    {id:'F0',name:'Sin fijadas',status:'Activa',opened:'${dia(30)}',entries:[${J(en('s1', 1, dia(10), 'Nota', 'Nota normal'))}],...${J(base)}},
    {id:'F1',name:'Con fijadas',status:'Activa',opened:'${dia(40)}',entries:[
      ${J(en('e1', 1, dia(30), 'Evaluación', 'Evaluación inicial', '6', [med]))},
      ${J(en('e2', 2, dia(20), 'Tratamiento', 'Plan: carga progresiva\nsin impacto', '3'))},
      ${J(en('e3', 3, dia(10), 'Nota', 'Restricción: no apoyar 4 semanas'))},
      ${J(en('e4', 4, dia(5), 'Tratamiento', 'Sesión de fuerza'))}],...${J(base)}},
    {id:'F4',name:'Nunca tocada',status:'Activa',opened:'${dia(15)}',entries:[${J(en('t1', 1, dia(3), 'Nota', 'Intacta'))}],...${J(base)}},
    {id:'F3',name:'Ya de alta',status:'Alta',opened:'${dia(60)}',closed:'${dia(40)}',entries:[${J(en('a1', 1, dia(50), 'Tratamiento', 'Sesión antigua'))}],...${J(base)}}]});
   st.groups.push({id:'gF',name:'Grupo fijadas',members:['pf']});
   st.cc='pf';save();render()})()`);
  const q = s => d.querySelector(s), qa = s => [...d.querySelectorAll(s)], txt = s => (q(s) || {}).textContent || '';
  const L = id => S().clients.find(c => c.id == 'pf').cases.find(f => f.id == id);
  const E = (lid, eid) => L(lid).entries.find(x => x.id == eid);
  const abre = id => { tab('cli'); clk('#plist [data-a=selc][data-id=pf]'); clk('[data-a=ptab][data-v=cli]'); clk(`#ptabc [data-a=fgo][data-id=${id}]`) };
  const fija = id => { clk(`.fent [data-a=fmn][data-id=${id}]`); clk(`.fent [data-a=fpin][data-id=${id}]`) };
  const desfijaSec = id => clk(`.fpins [data-a=fpin][data-id=${id}]`);
  const ordenCron = () => qa('.fent').map(x => x.querySelector('[data-a=fmn]').dataset.id).join(',');
  const idsSec = () => qa('.fpins .fpr [data-a=fpin]').map(x => x.dataset.id).join(',');
  const pins = id => L(id).entries.filter(x => x.pin === true).map(x => x.id).join(',');

  // ============ 1. Lesión sin anotaciones fijadas: nada adicional ============
  abre('F0');
  T('sin fijadas: no hay sección, ni encabezado, ni tarjeta vacía, ni chinchetas', !q('.fpins') && !q('.fpin') && !/Anotaciones fijadas/.test(txt('#app')));
  T('sin fijadas: ninguna anotación tiene la clave `pin` (no se escribe nada al abrir ni al pintar)', L('F0').entries.every(x => !('pin' in x)));
  clk('[data-a=fmn][data-id=s1]');
  T('el menú «⋯» ofrece «Fijar anotación» si no está fijada (y sigue ofreciendo Editar y Borrar)', /Fijar anotación/.test(txt('.fent')) && !/Desfijar/.test(txt('.fent')) && !!q('[data-a=feedit][data-id=s1]') && !!q('[data-a=fedel][data-id=s1]'));
  clk('[data-a=fmn][data-id=s1]');

  // ============ 2. Fijar los tres tipos, acción directa ============
  abre('F1');
  const ant = J(L('F1').entries.map(x => ({ id: x.id, date: x.date, type: x.type, text: x.text, pain: x.pain, meas: x.meas, n: x.n })));
  const cron0 = ordenCron(), tiempo0 = txt('.ftl') + q('.ftl').innerHTML.length;
  const prog0 = J(ev("prVars(st.clients.find(c=>c.id=='pf'),'')")), res0 = ev("summCard(fcase())"), grp0 = J(ev("grpReport(st.groups.find(g=>g.id=='gF'))"));
  fija('e1');
  T('fijar una Evaluación: es directa (sin confirmación ni formulario) y guarda `pin:true` en la propia anotación', E('F1', 'e1').pin === true && !q('.fedit') && !q('#fcl') && qa('.fent').length == 4);
  fija('e2');
  fija('e3');
  T('fijar Tratamiento y Nota también funciona; varias fijadas a la vez, sin límite artificial', pins('F1') == 'e1,e2,e3');
  fija('e4');
  T('se pueden fijar todas las anotaciones de la lesión (4 de 4)', pins('F1') == 'e1,e2,e3,e4' && qa('.fpins .fpr').length == 4);
  desfijaSec('e4');
  T('desfijar desde la sección es directo; la anotación sigue en la cronología', pins('F1') == 'e1,e2,e3' && !('pin' in E('F1', 'e4')) && !!q('.fent [data-id=e4]'));

  // ============ 3. Sección: posición, contador, orden, contenido ============
  const tarj = q('.card.fanot'), sec = q('.fpins');
  T('la sección está DENTRO de la tarjeta Anotaciones y no existe ninguna otra fuera', !!sec && tarj.contains(sec) && qa('.fpins').length == 1);
  T('va después del encabezado (título y botones) y antes de la cronología', (() => { const cab = tarj.querySelector('.row'), cr = tarj.querySelector('.fent'); return !!(cab.compareDocumentPosition(sec) & 4) && !!(sec.compareDocumentPosition(cr) & 4) })());
  T('encabezado con icono de chincheta, título y número de fijadas', !!q('.fpinh svg') && /Anotaciones fijadas/.test(txt('.fpinh')) && txt('.fpinh .objc') == '3');
  T('orden: de más antigua a más reciente según la fecha clínica, igual que la cronología (e1, e2, e3), y no por orden de fijado (se fijaron e1, e2, e3, e4 en ese orden y e4 se desfijó)', idsSec() == 'e1,e2,e3');
  const f1 = qa('.fpins .fpr').pop(), ftx = f1.textContent;   // la última fila es la más reciente (e3)
  T('cada fijada enseña fecha, tipo y contenido', ftx.includes(ev(`fmtD('${dia(10)}')`)) && /Nota/.test(ftx) && /Restricción: no apoyar 4 semanas/.test(ftx));
  T('una Evaluación fijada enseña también su EVA y su medida', /EVA 6/.test(txt('.fpins')) && /Flexión rodilla/.test(txt('.fpins')));
  T('el texto multilínea se conserva (saltos de línea)', /Plan: carga progresiva\nsin impacto/.test(qa('.fpins .fpt').map(x => x.textContent).join('|')));
  T('la cronología sigue con las 4 anotaciones, sin cambios', qa('.fent').length == 4);
  T('en la cronología las fijadas llevan una chincheta discreta y las demás no', qa('.fent .fpin').length == 3 && !q('.fent [data-id=e4]').closest('.fent').querySelector('.fpin'));
  clk('.fent [data-a=fmn][data-id=e3]');
  T('el menú de una fijada ofrece «Desfijar anotación»', /Desfijar anotación/.test(txt('.fent [data-a=fpin][data-id=e3]')));
  clk('.fent [data-a=fmn][data-id=e3]');

  // ============ 4. Conservación de la cronología ============
  T('el orden cronológico original de la cronología no cambia al fijar', ordenCron() == cron0);
  T('fecha, tipo, id, texto, dolor, mediciones y número de orden intactos', J(L('F1').entries.map(x => ({ id: x.id, date: x.date, type: x.type, text: x.text, pain: x.pain, meas: x.meas, n: x.n }))) == ant);
  T('la línea de tiempo no cambia (ni puntos nuevos ni fechas)', txt('.ftl') + q('.ftl').innerHTML.length == tiempo0 && qa('.ftl .ftd').length == 4);
  T('fijar no crea anotaciones (siguen siendo 4) ni cambia la fecha de inicio ni el estado', L('F1').entries.length == 4 && L('F1').opened == dia(40) && L('F1').status == 'Activa' && !('estados' in L('F1')));
  T('no se duplican mediciones en Progreso ni en el resumen ni en el informe de grupo', J(ev("prVars(st.clients.find(c=>c.id=='pf'),'')")) == prog0 && ev("summCard(fcase())") == res0 && J(ev("grpReport(st.groups.find(g=>g.id=='gF'))")).replace(/,"pin":true/g, '') == grp0.replace(/,"pin":true/g, ''));   // el informe arrastra la lesión tal cual; lo único que cambia es la clave `pin` de la anotación
  T('el contador «Anotaciones (n)» sigue contando solo las anotaciones reales', /\(4\)/.test(txt('.card.fanot > .row b')));

  // ============ 5. Plegar y desplegar ============
  T('la sección sale desplegada', !!q('.fpl') && q('[data-a=fpplg]').getAttribute('aria-expanded') == 'true');
  clk('[data-a=fpplg]');
  T('plegada: solo cabecera con el número; la lista desaparece y no se pierde ninguna fijación', !q('.fpl') && txt('.fpinh .objc') == '3' && pins('F1') == 'e1,e2,e3' && q('[data-a=fpplg]').getAttribute('aria-expanded') == 'false');
  clk('[data-a=fpplg]');
  T('desplegada otra vez: vuelve la lista completa', qa('.fpins .fpr').length == 3);
  clk('[data-a=fpplg]'); clk('[data-a=fback]'); clk('#ptabc [data-a=fgo][data-id=F1]');
  T('al volver a abrir la lesión la sección sale siempre desplegada', qa('.fpins .fpr').length == 3);

  // el orden de fijado no cuenta: se desfijan todas y se fijan al revés (la más reciente primero)
  ['e1', 'e2', 'e3'].forEach(id => desfijaSec(id));
  fija('e3'); fija('e1'); fija('e2');
  T('fijar en otro orden (e3, e1, e2) no cambia la sección: sigue por fecha clínica (e1, e2, e3)', idsSec() == 'e1,e2,e3' && pins('F1') == 'e1,e2,e3');

  // ============ 6. Edición de una fijada: sin duplicar ============
  clk('.fent [data-a=fmn][data-id=e2]'); clk('[data-a=feedit][data-id=e2]');
  set('#fetxt', 'Plan actualizado: añadir saltos'); clk('[data-a=fesave][data-id=e2]');
  T('editar una fijada actualiza la cronología y la sección a la vez (misma anotación, sin copias)', /Plan actualizado: añadir saltos/.test(txt('.fent [data-id=e2]') + txt('#app')) && qa('.fpins .fpr').map(x => x.textContent).filter(t => /Plan actualizado/.test(t)).length == 1 && E('F1', 'e2').text == 'Plan actualizado: añadir saltos');
  T('la edición conserva la fijación, el id y el número de anotaciones', E('F1', 'e2').pin === true && L('F1').entries.length == 4 && new Set(L('F1').entries.map(x => x.id)).size == 4);
  clk('.fent [data-a=fmn][data-id=e2]'); clk('[data-a=feedit][data-id=e2]'); set('#fedate', dia(2)); clk('[data-a=fesave][data-id=e2]');
  T('si cambia su fecha clínica, la sección se reordena por la fecha (e2 ahora la más reciente, al final) y la cronología también', idsSec() == 'e1,e3,e2' && ordenCron().split(',').pop() == 'e2');
  clk('.fent [data-a=fmn][data-id=e2]'); clk('[data-a=feedit][data-id=e2]'); set('#fedate', dia(20)); clk('[data-a=fesave][data-id=e2]');
  clk('.fent [data-a=fmn][data-id=e2]'); clk('[data-a=feedit][data-id=e2]'); clk('[data-a=fecancel]');
  T('cancelar una edición no cambia nada (ni la fijación)', E('F1', 'e2').pin === true && E('F1', 'e2').text == 'Plan actualizado: añadir saltos');

  // ============ 7. Eliminar y desfijar la última ============
  clk('.fent [data-a=fmn][data-id=e3]'); clk('[data-a=fedel][data-id=e3]'); clk('[data-a=fedel][data-id=e3]');
  T('eliminar una anotación fijada la quita también de la sección y el contador baja', !E('F1', 'e3') && idsSec() == 'e1,e2' && txt('.fpinh .objc') == '2' && L('F1').entries.length == 3);
  desfijaSec('e2');
  T('desfijar no elimina la anotación ni toca su contenido', !!E('F1', 'e2') && !('pin' in E('F1', 'e2')) && E('F1', 'e2').text == 'Plan actualizado: añadir saltos' && idsSec() == 'e1');
  desfijaSec('e1');
  T('al desfijar la última la sección desaparece por completo (sin tarjeta, encabezado ni hueco)', !q('.fpins') && !q('.fpin') && !/Anotaciones fijadas/.test(txt('#app')) && L('F1').entries.every(x => !('pin' in x)));
  fija('e1'); clk('.fent [data-a=fmn][data-id=e1]'); clk('[data-a=fedel][data-id=e1]'); clk('[data-a=fedel][data-id=e1]');
  T('eliminar la única fijada también hace desaparecer la sección', !q('.fpins') && !E('F1', 'e1'));

  // ============ 8. Estado de la lesión y recaídas ============
  fija('e2');
  ev("lesCambia(fcase(),'Seguimiento')"); ev('render()');
  T('al pasar a En seguimiento se conservan las fijadas', pins('F1') == 'e2' && !!q('.fpins') && txt('.fpinh .objc') == '1');
  ev("lesCambia(fcase(),'Alta','" + dia(0) + "')"); ev('render()');
  T('al dar de alta se conservan y la sección sigue visible', pins('F1') == 'e2' && !!q('.fpins') && L('F1').status == 'Alta');
  clk('.fent [data-a=fmn][data-id=e2]');
  T('en una lesión de alta se puede fijar y desfijar', /Desfijar anotación/.test(txt('.fent [data-a=fpin][data-id=e2]')));
  clk('.fent [data-a=fpin][data-id=e2]');
  T('desfijar en una lesión de alta funciona', pins('F1') == '' && !q('.fpins'));
  fija('e2');
  abre('F3'); clk('.fent [data-a=fmn][data-id=a1]'); clk('.fent [data-a=fpin][data-id=a1]');
  T('una lesión que nació de alta también deja fijar', E('F3', 'a1').pin === true && !!q('.fpins'));
  ev("lesCambia(fcase(),'Activa')"); ev('render()');
  T('reabrir la lesión conserva la fijación', E('F3', 'a1').pin === true && !!q('.fpins'));
  abre('F1');
  const antF1 = pins('F1');
  clk('[data-a=fback]'); clk('[data-a=pnl]'); set('#fn', 'Recaída fijadas'); clk('[data-a=fnew]');
  const nueva = S().clients.find(c => c.id == 'pf').cases.find(f => f.name == 'Recaída fijadas');
  ev(`(()=>{const f=fcase();f.rel=true;f.relOf='F1';save();render()})()`);
  T('una recaída es una lesión nueva sin anotaciones ni fijaciones heredadas, y la anterior no cambia', !!nueva && nueva.entries.length == 0 && !q('.fpins') && pins('F1') == antF1 && L('F1').entries.some(x => x.pin === true));

  // ============ 9. Pintar y vistas previas de gestos no escriben ============
  abre('F1');
  await flush();
  const pre = J(S().clients);
  ev('render();render();ftlRest&&ftlRest()');
  T('pintar la pantalla varias veces no modifica ninguna anotación ni su fijación', J(S().clients) == pre);
  w.Element.prototype.getBoundingClientRect = () => ({ left: 0, right: 390, top: 0, bottom: 800, width: 390, height: 800 });
  ev('GS_T=0');
  ev("gsVecinoDOM('[data-a=fback]','det')");
  T('la vista previa del gesto de volver no escribe nada', J(S().clients) == pre);
  T('y la pantalla real queda como estaba (lesión abierta, sección presente)', J([ev('ples'), ev('st.fcase')]) == J([true, 'F1']) && !!q('.fpins'));
  clk('[data-a=fpplg]'); ev("gsVecinoDOM('[data-a=fback]','det')");
  T('plegar la sección y ver una vista previa tampoco escribe datos', J(S().clients) == pre);
  clk('[data-a=fpplg]');

  // ============ 10. Persistencia y copia de seguridad ============
  abre('F1');
  fija('e4'); await flush();
  const guardado = J(L('F1').entries);
  tab('dat'); clk('[data-a=exp]'); const bk = q('#bk').value;
  const bkF1 = JSON.parse(bk).clients.find(c => c.id == 'pf').cases.find(f => f.id == 'F1');
  T('la copia de seguridad incluye la fijación dentro de la propia anotación (y no inventa otras)', J(bkF1.entries) == guardado && bkF1.entries.filter(x => x.pin === true).length == pins('F1').split(',').length && !('pin' in JSON.parse(bk).clients.find(c => c.id == 'pf').cases.find(f => f.id == 'F4').entries[0]));
  set('#bk', bk); clk('[data-a=imp]'); await flush();
  T('importar la copia conserva las fijaciones sin duplicar', J(L('F1').entries) == guardado);
  w.close();
  const H2 = open({ idb, seed: false, wait: 900 }); await H2.ready();
  const f2 = H2.S().clients.find(c => c.id == 'pf').cases.find(f => f.id == 'F1');
  H2.T('al cerrar y abrir la app las fijaciones siguen igual', J(f2.entries) == guardado);
  H2.T('la app reabierta no ha escrito `pin` en anotaciones que no lo tenían', H2.S().clients.find(c => c.id == 'pf').cases.every(f => f.entries.every(x => x.pin === true || !('pin' in x))) && !('pin' in H2.S().clients.find(c => c.id == 'pf').cases.find(f => f.id == 'F4').entries[0]));
  T('sin errores de JavaScript', errs.length == 0 && H2.errs.length == 0, errs.concat(H2.errs).join(' | '));
});
