// Arrastrar ejercicios DENTRO de un bloque (v-80): asa y «mantener pulsado» como fuera del bloque; solo reordena entre los ejercicios del mismo grupo.
// Datos FICTICIOS. Lógica de datos: blReordena (04c, también en tests/bloques.js); arrastre en pantalla: 11-eventos.js; asa: 04d. Ver docs/gestos.md y docs/ejercicio-diseno.md.
const { IDBFactory } = require('fake-indexeddb');
const { open } = require('./lib.js');
const idb = new IDBFactory();
const H = open({ idb, wait: 900 });
H.run(async ({ w, d, clk, tab, S, T, errs, flush }) => {
  const J = JSON.stringify, esp = ms => new Promise(r => setTimeout(r, ms));
  w.scrollBy = () => {};
  w.eval(`(()=>{const E=all().filter(e=>!isoOf(e)).slice(0,8).map(e=>e.id),r={id:'rarr',name:'Rutina con bloques',items:[]};st.routines.push(r);
    const a=blNuevoBloque(r),b=blNuevoBloque(r);b.modo='cir';const P=(e,bk,n)=>Object.assign(blAnade(r,e,bk),{note:n});
    P(E[0],'','L0');P(E[1],'','L1');P(E[2],a.id,'A0');P(E[3],a.id,'A1');P(E[4],a.id,'A2');P(E[5],b.id,'B0');P(E[6],b.id,'B1');P(E[7],b.id,'B2');st.active='rarr';save()})()`);
  const rut = () => S().routines.find(r => r.id == 'rarr'), orden = () => rut().items.map(i => i.note).join(',');
  const foto = () => J(rut().items.map(i => J(i)).sort());
  const ORIG = 'L0,L1,A0,A1,A2,B0,B1,B2', F0 = foto();
  const libres = () => [...d.querySelectorAll('#app .card.item')];
  const bloque = k => [...d.querySelectorAll('#app .blk')[k].querySelectorAll('.blk-body > .bli')];
  const maq = fs => fs.forEach((f, i) => { f.getBoundingClientRect = () => ({ top: i * 100, height: 90, bottom: i * 100 + 90, left: 0, right: 300, width: 300 }); });
  const ev = (tipo, y, el) => (el || d).dispatchEvent(new w.MouseEvent(tipo, { bubbles: true, clientY: y }));
  const evp = (tipo, y, el, pt, x) => { const e = new w.MouseEvent(tipo, { bubbles: true, clientY: y, clientX: x || 20 }); Object.defineProperty(e, 'pointerType', { value: pt }); (el || d).dispatchEvent(e); };
  const grip = f => f.querySelector('[data-grip]'), titulo = f => f.querySelector('.bli-t b');
  const limpio = () => !d.body.classList.contains('arrastrando-ya') && [...d.querySelectorAll('#app [data-rit]')].every(f => !f.style.transform && !f.classList.contains('mov') && !f.classList.contains('arrastrando'));
  const nombres = k => bloque(k).map(f => f.querySelector('.bli-t b').textContent.replace(/^\s*[A-Z]?\d+\.?\s*/, '').trim()), nombresDatos = (a, b) => rut().items.slice(a, b).map(i => w.eval('byId(' + J(i.e) + ').n'));
  const nums = k => bloque(k).map(f => f.querySelector('.bli-n').textContent.trim()).join(',');
  const vuelve = () => { tab('rut'); };

  // ---- 1) Cada ejercicio, con o sin bloque, tiene su asa; el aspecto de las tarjetas de un bloque no cambia ----
  tab('rut');
  T('punto de partida: 2 ejercicios sin bloque y 2 bloques de 3 (A secuencial, B circuito)', orden() == ORIG && libres().length == 2 && bloque(0).length == 3 && bloque(1).length == 3);
  T('cada ejercicio tiene su asa (también los de dentro de un bloque) y su marca de arrastrable', d.querySelectorAll('#app [data-grip]').length == 8 && d.querySelectorAll('#app .bli[data-rit]').length == 8 && bloque(0).every(f => !!grip(f) && f.hasAttribute('data-rit')));
  T('el asa de un ejercicio de bloque lleva su posición real en la rutina (data-grip = posición en c.items)', bloque(0).map(f => grip(f).dataset.grip).join() == '2,3,4' && bloque(1).map(f => grip(f).dataset.grip).join() == '5,6,7');
  T('las tarjetas de un bloque NO reciben la clase «item» (su aspecto sigue igual); las de fuera sí, como siempre', d.querySelectorAll('#app .blk .bli.item').length == 0 && libres().every(f => f.classList.contains('bli')));
  T('el asa está dentro de la cabecera de la tarjeta, a la derecha (misma disposición que fuera del bloque)', bloque(0).every(f => f.querySelector('.blit > [data-grip]') && f.querySelector('.blit').lastElementChild === grip(f)));

  // ---- 2) Arrastrar con el asa dentro del bloque ----
  const arrastrar = (fs, de, y0, y1) => { maq(fs); ev('pointerdown', y0, grip(fs[de])); const raro = d.body.classList.contains('arrastrando-ya'); ev('pointermove', y1); ev('pointerup', y1); return raro; };
  { const fs = bloque(0); const agarrado = arrastrar(fs, 0, 45, 250);
    T('asa: al pulsar el asa se agarra enseguida', agarrado === true);
    T('asa: llevar el 1.º de un bloque hasta después del 3.º lo deja el último de SU bloque', orden() == 'L0,L1,A1,A2,A0,B0,B1,B2');
    T('asa: los ejercicios sin bloque y el otro bloque no se mueven; ningún valor cambia', rut().items.slice(0, 2).map(i => i.note).join() == 'L0,L1' && rut().items.slice(5).map(i => i.note).join() == 'B0,B1,B2' && foto() == F0);
    T('asa: la pantalla queda limpia y se repinta con el nuevo orden, que coincide con los datos (numeración A1, A2, A3 por posición)', limpio() && nums(0) == 'A1,A2,A3' && nombres(0).join('|') == nombresDatos(2, 5).join('|') && bloque(0).map(f => grip(f).dataset.grip).join() == '2,3,4'); }
  tab('rut'); arrastrar(bloque(0), 2, 245, 20);
  T('asa: llevar el último al primer puesto', orden() == 'L0,L1,A0,A1,A2,B0,B1,B2' && foto() == F0);
  tab('rut'); arrastrar(bloque(1), 0, 45, 60);
  T('asa: un arrastre pequeño no cambia el orden', orden() == ORIG);
  tab('rut'); arrastrar(bloque(1), 1, 145, 250);
  T('asa en el bloque circuito: el 2.º pasa al último puesto', orden() == 'L0,L1,A0,A1,A2,B0,B2,B1');
  T('circuito: la numeración sigue la posición (B1, B2, B3) y el resumen de rondas se actualiza', nums(1) == 'B1,B2,B3' && /Ronda 1: B1 · B2 · B3/.test(d.querySelectorAll('#app .blk')[1].textContent));
  tab('rut'); arrastrar(bloque(1), 2, 245, 100);
  T('devolverlo (el último al puesto central) deja el bloque como al principio', orden() == ORIG && foto() == F0);
  tab('rut'); { const fs = bloque(0); maq(fs); ev('pointerdown', 145, grip(fs[1])); ev('pointermove', 300); d.dispatchEvent(new w.MouseEvent('pointercancel', { bubbles: true }));
    T('cancelar el arrastre dentro del bloque no cambia nada y limpia la pantalla', orden() == ORIG && limpio()); }

  // ---- 3) No se sale del bloque ----
  tab('rut'); arrastrar(bloque(0), 0, 45, 900);
  T('llevarlo muy lejos (más allá del bloque siguiente) solo lo deja el último de SU bloque: nunca cruza a otro', orden() == 'L0,L1,A1,A2,A0,B0,B1,B2' && S().routines.find(r => r.id == 'rarr').items.filter(i => i.b).length == 6 && rut().items[4].b == rut().items[2].b && rut().items[4].b != rut().items[5].b);
  tab('rut'); arrastrar(bloque(0), 2, 245, -900);
  T('llevarlo muy arriba (por encima de los ejercicios sin bloque) solo lo deja el primero de su bloque', orden() == 'L0,L1,A0,A1,A2,B0,B1,B2' && foto() == F0);
  tab('rut'); arrastrar(libres(), 0, 45, 160);
  T('fuera de los bloques sigue igual: el 1.º pasa al puesto 2 y los bloques no se mueven', orden() == 'L1,L0,A0,A1,A2,B0,B1,B2');
  tab('rut'); arrastrar(libres(), 1, 145, 20);
  T('… y vuelve', orden() == ORIG);

  // ---- 4) Arrastrar desde la tarjeta (ratón y dedo), dentro del bloque ----
  tab('rut'); { const fs = bloque(0); maq(fs); evp('pointerdown', 45, titulo(fs[0]), 'mouse'); evp('pointermove', 47, null, 'mouse');
    T('ratón: un movimiento de menos de 5 px no agarra la tarjeta del bloque', !d.body.classList.contains('arrastrando-ya'));
    evp('pointermove', 250, null, 'mouse');
    T('ratón: al mover desde la tarjeta se agarra', d.body.classList.contains('arrastrando-ya'));
    evp('pointerup', 250, null, 'mouse');
    T('ratón: arrastrar desde la tarjeta reordena dentro del bloque', orden() == 'L0,L1,A1,A2,A0,B0,B1,B2' && limpio()); }
  tab('rut'); { const fs = bloque(0); maq(fs); evp('pointerdown', 245, titulo(fs[2]), 'touch'); await esp(400);
    T('dedo: tras mantener pulsado 0,3 s se agarra la tarjeta del bloque', d.body.classList.contains('arrastrando-ya'));
    const e = new w.Event('touchmove', { bubbles: true, cancelable: true }); d.dispatchEvent(e);
    T('dedo: mientras se arrastra la pantalla no se desplaza', e.defaultPrevented === true);
    evp('pointermove', 20, null, 'touch'); evp('pointerup', 20, null, 'touch');
    T('dedo: mantener y arrastrar reordena dentro del bloque', orden() == ORIG && limpio()); }
  tab('rut'); { const fs = bloque(0); maq(fs); evp('pointerdown', 45, titulo(fs[0]), 'touch'); evp('pointermove', 80, null, 'touch'); await esp(400); evp('pointermove', 250, null, 'touch'); evp('pointerup', 250, null, 'touch');
    T('dedo: si se mueve antes de 0,3 s es desplazamiento de la pantalla y no reordena', orden() == ORIG && limpio()); }
  tab('rut'); { const fs = bloque(0); maq(fs); evp('pointerdown', 45, titulo(fs[0]), 'touch'); evp('pointerup', 45, null, 'touch'); await esp(400);
    T('dedo: un toque corto no agarra nada', limpio() && orden() == ORIG); }
  tab('rut'); { const fs = bloque(1); maq(fs); evp('pointerdown', 145, titulo(fs[1]), 'touch'); await esp(400); evp('pointercancel', 145, null, 'touch');
    T('dedo: cancelar a mitad limpia la pantalla y no cambia nada', limpio() && orden() == ORIG); }

  // ---- 5) Botones, cuadros, desplegables y etiquetas de dentro de la tarjeta no arrastran ----
  tab('rut'); clk('#app .blk .bli[data-bi="2"] [data-a=bltog]');   // despliega el ejercicio A0 para tener cuadros y botones a la vista
  { const fs = bloque(0), f0 = fs[0];
    const prueba = (nombre, el, pt) => { maq(bloque(0)); evp('pointerdown', 45, el, pt); evp('pointermove', 200, null, pt); evp('pointerup', 200, null, pt); return orden() == ORIG && !d.body.classList.contains('arrastrando-ya'); };
    T('ratón: desde un cuadro de texto no arrastra', prueba('cuadro', f0.querySelector('input'), 'mouse'));
    T('ratón: desde un botón (↓) no arrastra', prueba('botón', f0.querySelector('[data-a=dn]'), 'mouse'));
    T('ratón: desde el desplegable «Mover a» no arrastra', prueba('select', f0.querySelector('select[data-bl=mv]'), 'mouse'));
    T('ratón: desde una etiqueta no arrastra', prueba('label', f0.querySelector('label'), 'mouse'));
    maq(bloque(0)); evp('pointerdown', 45, f0.querySelector('input'), 'touch'); await esp(400);
    T('dedo: pulsar un cuadro de texto no agarra la tarjeta', !d.body.classList.contains('arrastrando-ya')); evp('pointerup', 45, null, 'touch'); }

  // ---- 6) Los botones ↑ ↓ y «Mover a» siguen igual ----
  tab('rut'); clk('#app .blk [data-a=dn][data-i="2"]');
  T('el botón ↓ sigue funcionando dentro del bloque', orden() == 'L0,L1,A1,A0,A2,B0,B1,B2');
  tab('rut'); clk('#app .blk [data-a=up][data-i="3"]');
  T('el botón ↑ también', orden() == ORIG);
  { const sel = d.querySelector('#app .bli[data-bi="2"] select[data-bl=mv]'), otro = rut().blocks[1].id; sel.value = otro; sel.dispatchEvent(new w.Event('change', { bubbles: true }));
    T('«Mover a» sigue pasando un ejercicio a OTRO bloque (el arrastre no lo hace)', rut().items.find(i => i.note == 'A0').b == otro && rut().items.length == 8 && rut().items.filter(i => i.b == otro).length == 4);
    const s2 = d.querySelector('#app .bli[data-bi="' + rut().items.findIndex(i => i.note == 'A0') + '"] select[data-bl=mv]'); s2.value = rut().blocks[0].id; s2.dispatchEvent(new w.Event('change', { bubbles: true })); }
  w.eval(`(()=>{const r=st.routines.find(x=>x.id=='rarr'),i=r.items.findIndex(x=>x.note=='A0');blReordena(r,i,0);save()})()`);
  T('(se devuelve A0 a su bloque y a su puesto: el orden vuelve a ser el de partida)', orden() == ORIG && foto() == F0);

  // ---- 7) Otros modos: seleccionar varios (sin asa) y editar lo ya asignado (M=1: sin arrastre, como antes) ----
  tab('rut'); clk('[data-a=ersel][data-m="0"]');
  T('en «Seleccionar varios» no hay asas ni arrastre (ni dentro ni fuera de los bloques)', d.querySelectorAll('#app [data-grip]').length == 0 && d.querySelectorAll('#app [data-rit]').length == 0);
  clk('[data-a=ercancel]'); tab('rut');
  T('al salir del modo vuelven las asas', d.querySelectorAll('#app [data-grip]').length == 8);
  { const html = w.eval(`(()=>{const r=JSON.parse(JSON.stringify(st.routines.find(x=>x.id=='rarr')));try{return blEditorHTML(r,1)}catch(e){return 'ERR '+e.message}})()`);
    T('editar lo ya asignado (M=1) sigue sin arrastre: ni asa ni marca de arrastrable, con o sin bloque (siguen los botones ↑ ↓)', !/^ERR/.test(html) && html.indexOf('data-grip') < 0 && html.indexOf('data-rit') < 0 && html.indexOf('data-a="aeup"') > 0); }

  // ---- 8) Rutina sin bloques, y rutina con un bloque de un solo ejercicio ----
  w.eval(`(()=>{const E=all().filter(e=>!isoOf(e)).slice(0,4).map(e=>e.id),r={id:'rsin',name:'Sin bloques',items:E.map((e,i)=>({e,sets:3,reps:'10',rest:60,note:'s'+i}))};st.routines.push(r);
    const u={id:'runo',name:'Bloque de uno',items:[]};st.routines.push(u);const a=blNuevoBloque(u);Object.assign(blAnade(u,E[0],a.id),{note:'U0'});Object.assign(blAnade(u,E[1],''),{note:'U1'});Object.assign(blAnade(u,E[2],''),{note:'U2'});save()})()`);
  w.eval(`st.active='rsin'`); tab('rut');
  { const fs = libres(); maq(fs); ev('pointerdown', 345, grip(fs[3])); ev('pointermove', 20); ev('pointerup', 20);
    T('rutina sin bloques: se arrastra igual que siempre (el 4.º al primer puesto)', S().routines.find(r => r.id == 'rsin').items.map(i => i.note).join() == 's3,s0,s1,s2' && !('blocks' in S().routines.find(r => r.id == 'rsin'))); }
  w.eval(`st.active='runo'`); tab('rut');
  { const fs = libres(); maq(fs); ev('pointerdown', 45, grip(fs[0])); ev('pointermove', 160); ev('pointerup', 160);
    const u = () => S().routines.find(r => r.id == 'runo').items.map(i => i.note).join();
    T('con un bloque de un solo ejercicio: los de fuera se reordenan y el del bloque no se mueve', u() == 'U2,U1,U0');
    const f1 = bloque(0); maq(f1); ev('pointerdown', 45, grip(f1[0])); ev('pointermove', 300); ev('pointerup', 300);
    T('un ejercicio solo en su bloque no tiene hermanos: arrastrarlo no cambia nada', S().routines.find(r => r.id == 'runo').items.length == 3 && S().routines.find(r => r.id == 'runo').items[2].note == 'U0' && limpio()); }

  // ---- 8b) «Añadir sesión» desde la ficha (SES): el borrador se reordena igual y no se crea nada en Rutinas ----
  w.eval(`SES={cid:'k1',fecha:today(),plt:false,draft:{id:'rses',name:'Sesión',items:[]}};tab='rut'`);
  w.eval(`(()=>{const r=cur(),E=all().filter(e=>!isoOf(e)).slice(0,4).map(e=>e.id),a=blNuevoBloque(r);E.forEach((e,i)=>Object.assign(blAnade(r,e,i?a.id:''),{note:'S'+i}));render()})()`);
  { const ses = () => w.eval(`cur().items.map(i=>i.note).join()`), nr = S().routines.length;
    T('sesión nueva: el editor es el general de Rutinas, con un ejercicio fuera y un bloque de tres', ses() == 'S0,S1,S2,S3' && w.eval('cur()===SES.draft') && bloque(0).length == 3 && libres().length == 1);
    const fs = bloque(0); maq(fs); ev('pointerdown', 45, grip(fs[0])); ev('pointermove', 250); ev('pointerup', 250);
    T('sesión nueva: arrastrar dentro del bloque reordena el borrador (el primero pasa al último puesto del bloque)', ses() == 'S0,S2,S3,S1' && limpio());
    T('sesión nueva: no se ha creado ninguna rutina ni se ha cerrado la sesión (sigue sin guardar)', S().routines.length == nr && w.eval('!!SES') && !S().routines.some(r => r.id == 'rses'));
    w.eval('SES=null'); }

  // ---- 9) Se guarda y sobrevive a cerrar y abrir ----
  w.eval(`st.active='rarr'`); tab('rut'); arrastrar(bloque(1), 0, 45, 250);
  const esperado = orden(); await flush();
  T('tras arrastrar dentro de un bloque el nuevo orden queda en la rutina', esperado == 'L0,L1,A0,A1,A2,B1,B2,B0');
  const H2 = open({ idb, seed: false, wait: 900 }); await H2.ready();
  { const r2 = H2.S().routines.find(r => r.id == 'rarr');
    H2.T('recargar: la rutina conserva el orden nuevo dentro del bloque', r2 && r2.items.map(i => i.note).join() == esperado);
    H2.T('recargar: bloques, personalización y demás valores intactos', r2 && r2.blocks.length == 2 && r2.blocks[1].modo == 'cir' && r2.items.filter(i => i.b == r2.blocks[1].id).length == 3);
    const f0 = H2.w.eval('blOrdenOk(st.routines.find(r=>r.id=="rarr"))'); H2.T('recargar: el orden canónico se conserva (sin bloque primero, cada bloque seguido)', f0 === true); H2.close(); }
  T('sin errores JS', errs.length == 0);
});
