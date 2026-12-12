// Editar resultados ya guardados de Dinamometría y Salto: botón «Editar», formulario relleno, Guardar cambios / Cancelar,
// mismo registro (id y lesión conservados), validaciones, borrar durante la edición, persistencia y que nada más cambie.
const { open } = require('./lib.js');
const H = open({ before: w => { w.URL.createObjectURL = () => 'blob:prueba'; w.URL.revokeObjectURL = () => {}; } });
H.run(async ({ w, d, clk, set, tab, T, errs, S, flush }) => {
  const ev = c => w.eval(c), J = JSON.stringify;
  const C = id => S().clients.find(x => x.id == id);
  const q = s => d.querySelector(s), qa = s => [...d.querySelectorAll(s)], txt = s => (q(s) || {}).textContent || '';
  ev(`(()=>{const c=st.clients.find(x=>x.id=='k2');c.weight='80';
    c.cases=[{id:'lA',name:'Rodilla dcha',status:'Activa',opened:'2026-11-01',zones:[],entries:[]}];
    c.dinamos=[{id:'dmA',date:'2026-12-01',gesto:'Extensión',seg:'Rodilla',ang:90,cuerpo:'Sentado',u:'N',izq:3200,der:400,peso:80,note:'primero',les:'lA'},
               {id:'dmB',date:'2026-12-05',gesto:'Flexión',seg:'Codo',u:'kgf',izq:20,peso:80}];
    c.saltos=[{id:'jA',date:'2026-12-02',tipo:'CMJ',fps:240,fd:100,fa:190,fi:60,note:'uno',les:'lA'},
              {id:'jB',date:'2026-12-03',tipo:'Drop jump',fps:240,fd:120,fa:210,fc:90,cajon:30},
              {id:'jC',date:'2026-12-04',tipo:'SJ',fps:240,fd:50,fa:140}];save()})()`);
  const abre = k => { tab('cli'); clk('#plist [data-a=selc][data-id=k2]'); clk('[data-a=ptab][data-v=sal]'); if (ev('tstOn')) clk('[data-a=tstback]'); clk('[data-a=tstgo][data-v=' + k + ']') };

  // ================= Dinamometría =================
  abre('dinamo');
  const copia0 = J(C('k2'));
  T('cada resultado guardado tiene botón «Editar» junto a la papelera', qa('#dmlist [data-a=dmedit]').length == 2 && qa('#dmlist [data-a=dmdel]').length == 2);
  clk('[data-a=dmedit][data-id=dmA]');
  T('«Editar» abre el MISMO formulario relleno con los datos del test', /Editar test guardado/.test(txt('.sjc')) && !!q('[data-a=dmeditx]') && /Guardar cambios/.test(txt('[data-a=dmsave]'))
    && q('#dmi').value == '3200' && q('#dmr').value == '400' && q('#dma').value == '90' && q('#dmd').value == '2026-12-01' && q('#dmp').value == '80' && q('#dmnote').value == 'primero'
    && q('.dmch[data-k=gesto] .chip.on').dataset.v == 'Extensión' && q('.dmch[data-k=seg] .chip.on').dataset.v == 'Rodilla' && q('.dmch[data-k=cuerpo] .chip.on').dataset.v == 'Sentado');
  T('en edición no salen «Repetir un test anterior» ni el desplegable de lesión (el vínculo se cambia en la lista)', !q('.dmpr') && !q('.sjc select[data-ts]') && !!q('#dmlist select[data-ts]'));
  T('abrir el editor no cambia ningún dato', J(C('k2')) == copia0);
  T('el resultado en vivo usa los valores cargados (asimetría 87,5 %)', /87,5/.test(txt('#dmres')));
  set('#dmi', '320');   // el error: faltaba un cero
  T('al corregir el valor se ve el resultado nuevo (asimetría 20 %)', /20\s*%/.test(txt('#dmres')));
  T('sin pulsar Guardar el dato guardado sigue igual', C('k2').dinamos[0].izq === 3200);
  clk('[data-a=dmeditx]');
  T('«Cancelar» deja el test como estaba y vuelve al formulario de test nuevo', J(C('k2')) == copia0 && /Nuevo test de fuerza/.test(txt('.sjc')) && !q('[data-a=dmeditx]') && q('#dmi').value === '');
  clk('[data-a=dmedit][data-id=dmA]'); set('#dmi', '320'); set('#dmnote', ''); clk('[data-a=dmsave]');
  let a = C('k2').dinamos.find(r => r.id == 'dmA');
  T('«Guardar cambios» corrige el valor en el mismo registro (id y lesión conservados, nota vaciada se quita)', C('k2').dinamos.length == 2 && a.izq === 320 && a.der === 400 && a.les == 'lA' && a.peso === 80 && a.ang === 90 && !('note' in a));
  T('tras guardar vuelve a «Nuevo test» y la lista enseña el valor nuevo', /Nuevo test de fuerza/.test(txt('.sjc')) && /320 N/.test(txt('#dmlist')) && !/3\.200/.test(txt('#dmlist')));
  T('el otro test no se ha tocado', J(C('k2').dinamos.find(r => r.id == 'dmB')) == J({ id: 'dmB', date: '2026-12-05', gesto: 'Flexión', seg: 'Codo', u: 'kgf', izq: 20, peso: 80 }));
  // quitar un lado y la nota/grados; cambiar unidad y fecha
  clk('[data-a=dmedit][data-id=dmA]'); set('#dmr', ''); set('#dma', ''); set('#dmd', '2026-12-03'); ev("document.querySelector('#dmu').value='kgf'"); w.eval("document.querySelector('#dmu').dispatchEvent(new Event('change',{bubbles:true}))");
  clk('[data-a=dmsave]'); a = C('k2').dinamos.find(r => r.id == 'dmA');
  T('se pueden quitar el lado derecho y los grados (las claves desaparecen) y cambiar fecha y unidad', !('der' in a) && !('ang' in a) && a.date == '2026-12-03' && a.u == 'kgf' && a.izq === 320 && a.les == 'lA');
  // validaciones
  clk('[data-a=dmedit][data-id=dmB]');
  set('#dmi', ''); clk('[data-a=dmsave]');
  T('sin fuerza en ningún lado no guarda y sigue en edición', C('k2').dinamos.find(r => r.id == 'dmB').izq === 20 && ev('dm.edit') == 'dmB');
  set('#dmi', 'abc'); clk('[data-a=dmsave]');
  T('un valor que no es número no guarda', C('k2').dinamos.find(r => r.id == 'dmB').izq === 20);
  set('#dmi', '25'); set('#dmd', '2999-01-01'); clk('[data-a=dmsave]');
  T('una fecha futura no guarda', C('k2').dinamos.find(r => r.id == 'dmB').izq === 20 && ev('dm.edit') == 'dmB');
  set('#dmd', '2026-12-05'); set('#dmp', '900'); clk('[data-a=dmsave]');
  T('un peso fuera de 1–400 kg no guarda', C('k2').dinamos.find(r => r.id == 'dmB').izq === 20);
  set('#dmp', '82,5'); clk('[data-a=dmsave]');
  T('con datos válidos guarda (decimales con coma) y el peso queda en ESE test', C('k2').dinamos.find(r => r.id == 'dmB').izq === 25 && C('k2').dinamos.find(r => r.id == 'dmB').peso === 82.5 && ev('dm.edit') === '');
  // un 0 medido es válido
  clk('[data-a=dmedit][data-id=dmB]'); set('#dmi', '0'); clk('[data-a=dmsave]');
  T('un 0 medido es un valor válido al editar', C('k2').dinamos.find(r => r.id == 'dmB').izq === 0);
  // peso de la ficha no cambia los guardados ni el editor lo pisa
  ev("st.clients.find(x=>x.id=='k2').weight='95'"); clk('[data-a=dmedit][data-id=dmA]');
  T('al editar se carga el peso del TEST, no el de la ficha', q('#dmp').value == '80');
  clk('[data-a=dmeditx]');
  // borrar el test que se está editando
  clk('[data-a=dmedit][data-id=dmB]'); clk('[data-a=dmdel][data-id=dmB]'); clk('[data-a=dmdel2][data-id=dmB]');
  T('borrar el test que se estaba editando cierra la edición', ev('dm.edit') === '' && C('k2').dinamos.length == 1 && /Nuevo test de fuerza/.test(txt('.sjc')));
  // otro paciente
  clk('[data-a=dmedit][data-id=dmA]'); tab('cli'); clk('#plist [data-a=selc][data-id=k1]'); clk('[data-a=ptab][data-v=sal]'); if (ev('tstOn')) clk('[data-a=tstback]'); clk('[data-a=tstgo][data-v=dinamo]');
  T('al cambiar de paciente la edición se descarta', ev('dm.edit') === '' && /Nuevo test de fuerza/.test(txt('.sjc')));

  // ================= Salto =================
  abre('salto');
  const s0 = J(C('k2').saltos);
  T('cada salto guardado tiene botón «Editar» junto a la papelera', qa('#sjlist [data-a=sjedit]').length == 3 && qa('#sjlist [data-a=sjdel]').length == 3);
  clk('[data-a=sjedit][data-id=jA]');
  T('«Editar» abre en el sitio un formulario con los números guardados', !!q('.sjedli') && q('#sjed-date').value == '2026-12-02' && q('#sjed-tipo').value == 'CMJ' && q('#sjed-fps').value == '240' && q('#sjed-fd').value == '100' && q('#sjed-fa').value == '190' && q('#sjed-fi').value == '60' && q('#sjed-note').value == 'uno');
  T('abrirlo no cambia ningún dato y no necesita vídeo', J(C('k2').saltos) == s0 && ev('sj.url') === '');
  T('se ve el resultado en vivo (90 fotogramas a 240 fps = 0,375 s → 17,2 cm)', /17,2 cm/.test(txt('#sjed-res')) && /0,375/.test(txt('#sjed-res')) && /RSI-mod/.test(txt('#sjed-res')));
  set('#sjed-fa', '170');
  T('al corregir el aterrizaje cambia el resultado y NO se guarda aún', /10,4 cm/.test(txt('#sjed-res')) && C('k2').saltos[0].fa === 190);
  clk('[data-a=sjedx]');
  T('«Cancelar» cierra el editor sin tocar nada', !q('.sjedli') && J(C('k2').saltos) == s0);
  clk('[data-a=sjedit][data-id=jA]'); set('#sjed-fa', '170'); set('#sjed-note', ''); clk('[data-a=sjedsave]');
  let j = C('k2').saltos.find(r => r.id == 'jA');
  T('«Guardar cambios» corrige el mismo salto (id y lesión conservados; nota vaciada se quita)', C('k2').saltos.length == 3 && j.fa === 170 && j.fd === 100 && j.fi === 60 && j.les == 'lA' && !('note' in j) && !q('.sjedli'));
  T('la lista y las comparativas se actualizan (altura nueva)', /10,4 cm/.test(txt('#sjlist')));
  // cambiar de tipo: CMJ → Drop jump necesita contacto; los campos propios del tipo anterior se quitan
  clk('[data-a=sjedit][data-id=jA]'); set('#sjed-tipo', 'Drop jump');
  T('al cambiar a Drop jump salen contacto inicial y cajón y se ocultan los del CMJ', !!q('#sjed-fc') && !!q('#sjed-cajon') && !q('#sjed-fi'));
  clk('[data-a=sjedsave]');
  T('Drop jump sin contacto inicial no guarda', C('k2').saltos.find(r => r.id == 'jA').tipo == 'CMJ' && !!q('.sjedli'));
  set('#sjed-fc', '80'); set('#sjed-cajon', '40'); clk('[data-a=sjedsave]'); j = C('k2').saltos.find(r => r.id == 'jA');
  T('con contacto y cajón guarda como Drop jump y se quita el inicio del contramovimiento', j.tipo == 'Drop jump' && j.fc === 80 && j.cajon === 40 && !('fi' in j) && j.les == 'lA');
  // Drop jump → SJ quita fc y cajón
  clk('[data-a=sjedit][data-id=jB]'); set('#sjed-tipo', 'SJ'); clk('[data-a=sjedsave]'); j = C('k2').saltos.find(r => r.id == 'jB');
  T('de Drop jump a SJ se quitan contacto y cajón', j.tipo == 'SJ' && !('fc' in j) && !('cajon' in j) && j.fd === 120 && j.fa === 210);
  // validaciones
  clk('[data-a=sjedit][data-id=jC]');
  set('#sjed-fa', '40'); clk('[data-a=sjedsave]');
  T('aterrizaje anterior al despegue no guarda', C('k2').saltos.find(r => r.id == 'jC').fa === 140 && !!q('.sjedli') && /posterior/.test(txt('#sjed-res')));
  set('#sjed-fa', '1,5'); clk('[data-a=sjedsave]');
  T('un fotograma que no es entero no guarda', C('k2').saltos.find(r => r.id == 'jC').fa === 140);
  set('#sjed-fa', '140'); set('#sjed-fps', '0'); clk('[data-a=sjedsave]');
  T('fotogramas por segundo no válidos no guardan', C('k2').saltos.find(r => r.id == 'jC').fps === 240);
  set('#sjed-fps', '120'); set('#sjed-date', '2999-01-01'); clk('[data-a=sjedsave]');
  T('fecha futura no guarda', C('k2').saltos.find(r => r.id == 'jC').fps === 240);
  set('#sjed-date', '2026-12-04'); clk('[data-a=sjedsave]');
  T('con todo válido guarda (fps corregidos a 120)', C('k2').saltos.find(r => r.id == 'jC').fps === 120 && !q('.sjedli'));
  // borrar mientras se edita
  clk('[data-a=sjedit][data-id=jC]');
  T('mientras se edita un salto, su fila no tiene papelera (se cancela o se guarda)', !q('#sjlist [data-a=sjdel][data-id=jC]') && !!q('#sjlist [data-a=sjdel][data-id=jA]'));
  clk('[data-a=sjdel][data-id=jA]');
  T('al pedir borrar OTRO salto la edición sigue (no se pierde el borrador)', ev('sje&&sje.id') == 'jC');
  clk('[data-a=sjdelx]'); clk('[data-a=sjedx]'); clk('[data-a=sjdel][data-id=jC]'); clk('[data-a=sjdel2][data-id=jC]');
  T('borrar un salto sigue funcionando como antes', C('k2').saltos.length == 2 && ev('sje') === null);
  // cambiar de paciente
  clk('[data-a=sjedit][data-id=jA]'); tab('cli'); clk('#plist [data-a=selc][data-id=k1]'); clk('[data-a=ptab][data-v=sal]'); if (ev('tstOn')) clk('[data-a=tstback]'); clk('[data-a=tstgo][data-v=salto]');
  T('al cambiar de paciente el borrador se descarta', ev('sje') === null);
  // persistencia
  // persistencia: lo corregido sigue ahí al cerrar y abrir, y sin tocar el resto
  await flush();
  const H2 = open({ idb: H.idb, seed: false }); await H2.ready();
  const k2 = H2.S().clients.find(x => x.id == 'k2');
  T('tras cerrar y abrir los tests corregidos siguen corregidos (mismos ids, lesión conservada)', k2.dinamos.find(r => r.id == 'dmA').izq === 320 && k2.dinamos.find(r => r.id == 'dmA').les == 'lA' && k2.saltos.find(r => r.id == 'jA').tipo == 'Drop jump' && k2.saltos.find(r => r.id == 'jA').fc === 80 && k2.saltos.find(r => r.id == 'jA').les == 'lA');
  H2.close();
  T('no ha habido errores en la consola', errs.length == 0, errs.join(' | '));
});
