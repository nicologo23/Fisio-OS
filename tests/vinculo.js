// Bloque 2 (v-42): vincular los tests guardados (Salto, Dinamometría) a una lesión del MISMO paciente, de forma opcional y editable.
const { open } = require('./lib.js');
const H = open({ before: w => { w.URL.createObjectURL = () => 'blob:prueba'; w.URL.revokeObjectURL = () => {}; } });
H.run(async ({ w, d, clk, set, tab, T, errs, S, flush, ready, idb, close }) => {
  const ev = c => w.eval(c), J = JSON.stringify;
  const C = id => S().clients.find(x => x.id == id);
  ev(`st.clients.find(x=>x.id=='k2').weight='80';
      st.clients.find(x=>x.id=='k2').cases=[{id:'lA',name:'Rodilla dcha',status:'Activa',opened:'2026-11-01',zones:[],entries:[]},{id:'lB',name:'Hombro izq',status:'Alta',opened:'2026-09-01',closed:'2026-10-01',zones:[],entries:[]}];
      st.clients.find(x=>x.id=='k1').cases=[{id:'lX',name:'Tobillo otro paciente',status:'Activa',opened:'2026-11-05',zones:[],entries:[]}];save()`);
  const abre = k => { tab('cli'); clk('#plist [data-a=selc][data-id=k2]'); clk('[data-a=ptab][data-v=sal]'); if (ev('tstOn')) clk('[data-a=tstback]'); clk('[data-a=tstgo][data-v=' + k + ']') };

  // ---- 1. Selector en los formularios nuevos ----
  abre('dinamo');
  const sel = () => d.querySelector('select[data-ts="n:dinamo"]');
  T('Dinamometría: hay un selector de lesión y por defecto está en «Evaluación general» (sin lesión)', !!sel() && sel().value === '' && /Evaluación general/.test(sel().options[0].textContent));
  const grupos = [...sel().querySelectorAll('optgroup')].map(g => g.label + ':' + [...g.querySelectorAll('option')].map(o => o.value).join());
  T('ofrece SOLO las lesiones de este paciente, activas y de alta en grupos distintos', J(grupos) == J(['Lesiones activas:lA', 'Lesiones de alta:lB']) && !sel().innerHTML.includes('lX'));
  T('el texto de la opción trae el nombre y desde cuándo', /Rodilla dcha · desde 1 nov/.test(sel().querySelector('option[value=lA]').textContent));
  T('hay una nota que explica que sin lesión es evaluación general y que se puede cambiar después', /evaluación general/.test(d.getElementById('dmres').parentNode.textContent) && /lista de resultados guardados/.test(d.getElementById('app').textContent));
  const llena = () => { clk('[data-a=dmsel][data-k=gesto][data-v=Extensión]'); clk('[data-a=dmsel][data-k=seg][data-v=Rodilla]'); set('#dma', '90'); set('#dmi', '320'); set('#dmr', '280') };
  llena(); clk('[data-a=dmsave]');
  let g = C('k2').dinamos || [];
  T('guardar sin elegir lesión → test general (sin la clave «les»)', g.length == 1 && !('les' in g[0]));
  sel().value = 'lA'; sel().dispatchEvent(new w.Event('change', { bubbles: true }));
  T('al elegir una lesión se recuerda en el formulario', ev('dm.les') == 'lA' && sel().value === 'lA');
  set('#dmi', '330'); clk('[data-a=dmsave]'); g = C('k2').dinamos;
  T('guardar con lesión → el test lleva «les» con el id de esa lesión', g.length == 2 && g.filter(r => r.les == 'lA').length == 1);
  ev("dm.les='lX'"); set('#dmi', '340'); clk('[data-a=dmsave]'); g = C('k2').dinamos;
  T('una lesión de OTRO paciente nunca se guarda (se ignora y el test queda general)', g.length == 3 && g.filter(r => r.les == 'lX').length == 0 && g.filter(r => !('les' in r)).length == 2);
  tab('cli'); clk('#plist [data-a=selc][data-id=k1]'); clk('[data-a=ptab][data-v=sal]'); clk('[data-a=tstgo][data-v=dinamo]');
  T('al abrir otro paciente el selector vuelve a «general»', ev('dm.les') === '' && d.querySelector('select[data-ts="n:dinamo"]').value === '' && !d.querySelector('select[data-ts="n:dinamo"]').innerHTML.includes('lA'));

  // ---- 2. Cambiar el vínculo desde la lista de guardados ----
  abre('dinamo');
  const filas = () => [...d.querySelectorAll('#dmlist select[data-ts]')];
  T('cada resultado guardado trae su selector de lesión con el valor actual', filas().length == 3 && J(filas().map(s => s.value).sort()) == J(['', '', 'lA']));
  T('los vinculados se ven distintos de los generales (clase «on»)', d.querySelectorAll('#dmlist .tsv.on').length == 1 && d.querySelectorAll('#dmlist .tsv').length == 3);
  const idG = g.find(r => !r.les).id;
  const cambia = (id, v) => { const s = d.querySelector('#dmlist select[data-ts$=":' + id + '"]'); s.value = v; s.dispatchEvent(new w.Event('input', { bubbles: true })); s.dispatchEvent(new w.Event('change', { bubbles: true })) };
  cambia(idG, 'lB');
  T('vincular a posteriori un test general a una lesión de alta', C('k2').dinamos.find(r => r.id == idG).les == 'lB' && d.querySelector('#dmlist select[data-ts$=":' + idG + '"]').value === 'lB');
  cambia(idG, 'lA'); T('cambiarlo a otra lesión', C('k2').dinamos.find(r => r.id == idG).les == 'lA');
  cambia(idG, ''); T('quitar el vínculo → vuelve a general y desaparece la clave «les»', !('les' in C('k2').dinamos.find(r => r.id == idG)));
  cambia(idG, 'lX'); T('un id de otro paciente se rechaza y no cambia nada', !('les' in C('k2').dinamos.find(r => r.id == idG)));
  T('vincular no cambia ningún otro dato del test (fuerza, fecha, peso…)', (() => { const r = C('k2').dinamos.find(x => x.id == idG); return r.izq === 320 && r.der === 280 && r.gesto == 'Extensión' && r.peso === 80 })());
  T('sin asociar por fecha: los tests antiguos sin «les» siguen siendo generales', C('k2').dinamos.filter(r => !r.les).length == 2);

  // ---- 3. Salto ----
  abre('salto');
  const ss = () => d.querySelector('select[data-ts="n:salto"]');
  T('Salto: selector de lesión por defecto en general, con las mismas opciones', !!ss() && ss().value === '' && ss().querySelectorAll('option').length == 3);
  ev("sj.fd=100;sj.fa=220;sj.tipo='CMJ';sjPintar()"); set('#sjd', '2026-11-20'); clk('[data-a=sjsave]');
  T('guardar un salto sin lesión → general (sin «les»)', C('k2').saltos.length == 1 && !('les' in C('k2').saltos[0]));
  ss().value = 'lA'; ss().dispatchEvent(new w.Event('change', { bubbles: true }));
  ev("sj.fd=100;sj.fa=230;sjPintar()"); clk('[data-a=sjsave]');
  T('guardar un salto con lesión → lleva «les»', C('k2').saltos.length == 2 && C('k2').saltos.filter(r => r.les == 'lA').length == 1);
  const idS = C('k2').saltos.find(r => !r.les).id;
  const cambiaS = (id, v) => { const s = d.querySelector('#sjlist select[data-ts$=":' + id + '"]'); s.value = v; s.dispatchEvent(new w.Event('change', { bubbles: true })) };
  cambiaS(idS, 'lB'); T('Salto: vincular un resultado guardado a una lesión de alta', C('k2').saltos.find(r => r.id == idS).les == 'lB');
  cambiaS(idS, ''); T('Salto: quitar el vínculo', !('les' in C('k2').saltos.find(r => r.id == idS)));
  T('la lista de saltos y de dinamometría enseñan el selector sin errores de JavaScript', errs.length == 0, errs.join(' | '));

  // ---- 4. Consulta común y lesiones borradas ----
  cambiaS(idS, 'lA');
  const dl = ev("tsDeLesion(st.clients.find(x=>x.id=='k2'),'lA')").map(x => x.kind + ':' + x.r.id).sort();
  T('tsDeLesion devuelve los tests de una lesión (de los dos tipos), sin duplicar nada', dl.length == 3 && dl.filter(x => x.startsWith('salto')).length == 2 && dl.filter(x => x.startsWith('dinamo')).length == 1);
  T('y no devuelve los de otras lesiones ni de lesiones inexistentes', ev("tsDeLesion(st.clients.find(x=>x.id=='k2'),'lB')").length == 0 && ev("tsDeLesion(st.clients.find(x=>x.id=='k2'),'nada')").length == 0 && ev("tsDeLesion(st.clients.find(x=>x.id=='k2'),'')").length == 0);
  ev("st.clients.find(x=>x.id=='k2').dinamos[1].les='lB';save()"); const idB = C('k2').dinamos[1].id;
  const n0 = C('k2').dinamos.length + C('k2').saltos.length;
  // borrar la lesión desde su pantalla (dos pulsaciones)
  tab('cli'); clk('#plist [data-a=selc][data-id=k2]'); clk('[data-a=ptab][data-v=cli]'); clk('[data-a=fgo][data-id=lA]');
  clk('[data-a=fcdel]'); clk('[data-a=fcdel]');
  T('borrar la lesión: ya no existe', !C('k2').cases.some(f => f.id == 'lA'));
  T('sus tests SE CONSERVAN (no se borra ninguno) y pasan a ser generales (sin «les»)', C('k2').dinamos.length + C('k2').saltos.length == n0 && ![...C('k2').dinamos, ...C('k2').saltos].some(r => r.les == 'lA'));
  T('el vínculo con OTRA lesión (la de alta) no se toca', C('k2').dinamos.find(x => x.id == idB).les == 'lB' && C('k2').cases.length == 1);
  // referencia colgante (carrera entre dispositivos): se lee como general y no se escribe nada
  ev("st.clients.find(x=>x.id=='k2').dinamos[0].les='fantasma';");
  T('un «les» que apunta a una lesión que ya no existe se trata como general al leer', ev("tsLes(st.clients.find(x=>x.id=='k2'),st.clients.find(x=>x.id=='k2').dinamos[0])") === null && ev("tsDeLesion(st.clients.find(x=>x.id=='k2'),'fantasma')").length == 0 && ev("tsLesOk(st.clients.find(x=>x.id=='k2'),'fantasma')") === '');
  ev("delete st.clients.find(x=>x.id=='k2').dinamos[0].les");

  // ---- 5. Persistencia y compatibilidad ----
  ev("st.clients.find(x=>x.id=='k2').dinamos[0].les='lB';save()"); await flush();
  const H2 = open({ idb: H.idb, seed: false }); await H2.ready();
  T('tras cerrar y abrir el vínculo sigue ahí', H2.S().clients.find(x => x.id == 'k2').dinamos[0].les == 'lB');
  H2.close();
  T('sin errores de JavaScript en toda la prueba', errs.length == 0, errs.join(' | '));
});
