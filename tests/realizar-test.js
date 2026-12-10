// Bloque 6 (v-46): «Realizar test» desde una lesión. Lista de tests (todos los de TSTS), paciente y lesión fijos, el resultado queda vinculado a esa lesión,
// barra «‹ Volver a la lesión» y gestos: test → lista de tests → lesión.
const { open } = require('./lib.js');
const H = open({ before: w => { w.URL.createObjectURL = () => 'blob:prueba'; w.URL.revokeObjectURL = () => {}; } });
H.run(async ({ w, d, clk, set, tab, T, errs, S }) => {
  const ev = c => w.eval(c), J = JSON.stringify;
  const C = id => S().clients.find(x => x.id == id);
  ev(`(()=>{const c=st.clients.find(x=>x.id=='k2');c.weight='80';
    c.cases=[{id:'lA',name:'Rodilla dcha',status:'Activa',opened:'2026-11-01',zones:[],entries:[]},{id:'lB',name:'Hombro izq',status:'Alta',opened:'2026-09-01',closed:'2026-10-01',zones:[],entries:[]}];save()})()`);
  const q = s => d.querySelector(s), qa = s => [...d.querySelectorAll(s)], txt = s => (q(s) || {}).textContent || '';
  const abre = id => { tab('cli'); clk('#plist [data-a=selc][data-id=k2]'); clk('[data-a=ptab][data-v=cli]'); clk(`#ptabc [data-a=fgo][data-id=${id}]`) };
  const gest = (dir, z = 'det') => ev(`gsAccion(${dir},'${z}')`);

  abre('lA');
  T('en la lesión hay un botón «Realizar test» junto a «+ Nueva anotación»', !!q('.fanb [data-a=tstles]') && !!q('.fanb [data-a=fsec][data-k=nueva]') && /Realizar test/.test(txt('.fanb')));
  const antes = J(C('k2'));
  clk('[data-a=tstles]');
  T('abre la lista de tests dentro de la pantalla de la lesión (barra «‹ Volver a la lesión» y título con paciente y lesión)', !!q('[data-a=tstlvol]') && /Volver a la lesión/.test(txt('.lesbar')) && /Rodilla dcha/.test(txt('.lestit')) && ev('tstLes') == 'lA');
  T('no salen las subpestañas del paciente ni «Volver a Clínica»', !q('.ptabs') && !q('[data-a=fback]') && !q('[data-a=ptab]'));
  T('sale la lista de TODOS los tests de la pestaña Tests', qa('.tsti').length == ev('TSTS.length') && qa('.tsti').length >= 3);
  ev("TSTS.push(['futuro','Test futuro','Un test que se añade más adelante'])"); ev('render()');
  T('un test que se añada a TSTS en el futuro sale también aquí, sin tocar nada más', qa('.tsti').length == ev('TSTS.length') && /Test futuro/.test(txt('#app')));
  ev('TSTS.pop()'); ev('render()');
  T('no cambia ningún dato solo por abrir la lista', J(C('k2')) == antes);

  // Dinamometría con la lesión fija
  clk('[data-a=tstgo][data-v=dinamo]');
  T('dentro de un test hay «‹ Tests» y también «‹ Volver a la lesión»', !!q('[data-a=tstback]') && !!q('[data-a=tstlvol]') && ev('tstOn') == 'dinamo');
  T('no hay desplegable de lesión: sale la lesión fija con su nombre', !q('select[data-ts="n:dinamo"]') && /Rodilla dcha/.test(txt('.tsfix')) && /se guardará en esta lesión/.test(txt('#app')));
  clk('[data-a=dmsel][data-k=gesto][data-v=Extensión]'); clk('[data-a=dmsel][data-k=seg][data-v=Rodilla]'); set('#dma', '90'); set('#dmi', '320'); set('#dmr', '400');
  clk('[data-a=dmsave]');
  let g = C('k2').dinamos || [];
  T('el test guardado queda vinculado a la lesión sin elegir nada', g.length == 1 && g[0].les == 'lA' && g[0].izq === 320);
  T('sigue en el test (no se sale solo)', ev('tstOn') == 'dinamo' && ev('tstLes') == 'lA');
  // Salto
  clk('[data-a=tstback]');
  T('«‹ Tests» vuelve a la lista de tests sin salir de la lesión', ev('tstOn') === null && ev('tstLes') == 'lA' && qa('.tsti').length >= 3);
  clk('[data-a=tstgo][data-v=salto]');
  T('Salto también trae la lesión fija y sin desplegable', !q('select[data-ts="n:salto"]') && /Rodilla dcha/.test(txt('.tsfix')));
  // cambiar el campo de lesión a mano no es posible, pero un valor ajeno tampoco se cuela
  ev("sj.les='lB'");
  T('aunque el estado del formulario tuviera otra lesión, manda la lesión fija', ev("tsFija()") == 'lA');

  // Volver a la lesión: el test aparece en la cronología
  clk('[data-a=tstlvol]');
  T('«‹ Volver a la lesión» vuelve a la pantalla de la lesión con el test en la cronología', !q('[data-a=tstlvol]') && !!q('.fanb') && ev('tstLes') === null && ev('tstOn') === null && qa('.fts').length == 1 && /Dinamometría/.test(txt('.fts')));
  // Tests desde la pestaña del paciente: nada cambia (selector, lista, sin lesión fija)
  clk('[data-a=fback]'); clk('[data-a=ptab][data-v=sal]'); clk('[data-a=tstgo][data-v=dinamo]');
  T('desde la pestaña Tests del paciente sigue el desplegable de siempre (sin lesión fija)', !!q('select[data-ts="n:dinamo"]') && !q('.tsfix') && ev('tsFija()') === '');

  // ---- Gestos ----
  abre('lA');
  T('con la lesión abierta y sin test: derecha = volver a Clínica (como siempre)', gest(-1) === true && ev('ples') === false && ev("cc()&&ptab") == 'cli');
  abre('lA'); clk('[data-a=tstles]'); clk('[data-a=tstgo][data-v=dinamo]');
  T('dentro de un test: izquierda no hace nada', gest(1) === false && ev('tstOn') == 'dinamo');
  T('dentro de un test: derecha vuelve a la lista de tests (no a la lesión)', gest(-1) === true && ev('tstOn') === null && ev('tstLes') == 'lA' && ev('ples') === true);
  T('en la lista de tests: izquierda no hace nada', gest(1) === false && ev('tstLes') == 'lA');
  T('en la lista de tests: derecha vuelve a la lesión', gest(-1) === true && ev('tstLes') === null && !!q('.fanb'));
  T('y de nuevo derecha vuelve a Clínica (paso a paso)', gest(-1) === true && ev('ples') === false);
  // desde la zona principal (título/barra) también
  abre('lA'); clk('[data-a=tstles]'); clk('[data-a=tstgo][data-v=salto]');
  T('desde la zona principal pasa lo mismo: test → lista', gest(-1, 'main') === true && ev('tstOn') === null && ev('tstLes') == 'lA');
  T('desde la zona principal: lista → lesión y a la izquierda nada', gest(1, 'main') === false && gest(-1, 'main') === true && ev('tstLes') === null);
  // la vista previa de la pantalla vecina no cambia el estado
  abre('lA'); clk('[data-a=tstles]'); clk('[data-a=tstgo][data-v=dinamo]');
  const snap = ev('JSON.stringify(gsSnap())');
  T('gsSnap/gsRest guardan y restauran tstLes (la pantalla vecina no cambia el estado real)', /"tstLes":"lA"/.test(snap) && (ev("(()=>{const s=gsSnap();tstLes=null;tstOn=null;gsRest(s);return tstLes+'|'+tstOn})()") == 'lA|dinamo'));
  // al abrir otra lesión o salir, el modo se limpia
  clk('[data-a=tstlvol]'); clk('[data-a=fback]'); abre('lB');
  T('al abrir otra lesión no se arrastra el modo «Realizar test»', ev('tstLes') === null && !!q('.fanb') && !q('[data-a=tstlvol]'));
  clk('[data-a=tstles]'); tab('hoy'); abre('lB');
  T('si se sale con una pestaña principal y se vuelve, la lesión se ve normal', !q('[data-a=tstlvol]') && !!q('.fanb'));
  // pulso (no guarda): se puede abrir y salir sin dejar nada
  clk('[data-a=tstles]'); clk('[data-a=tstgo][data-v=pulso]');
  T('la frecuencia cardiaca también sale y se abre (no guarda nada)', ev('tstOn') == 'pulso' && !q('.tsfix') && J(C('k2').dinamos.length) == '1');
  clk('[data-a=tstlvol]');
  T('volver a la lesión apaga el test (la pantalla ya no es la del test)', ev('tstAqui()') === false);
  T('no se han guardado más datos que el test de dinamometría', C('k2').dinamos.length == 1 && !(C('k2').saltos || []).length);
  T('sin errores en consola', errs.length == 0);
});
