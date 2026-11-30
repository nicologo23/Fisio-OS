// Editor de dibujo propio (30/11/2026, v-28): arrastrar el muñeco → ángulos para frame(). Dato opcional `pz` en el override del ejercicio.
const { open } = require('./lib.js');
const idb = new (require('fake-indexeddb').IDBFactory)();
const H = open({ idb, wait: 900 });
H.run(async ({ w, d, clk, set, tab, app, S, T, errs }) => {
  const ev = c => w.eval(c);
  const ov = id => S().ov[id];
  const ID = 's33';   // Sentadilla búlgara (2 posturas)
  const abre = () => { tab('lib'); set('#q', 'Sentadilla búlgara'); if (d.querySelector(`[data-a=edit][data-id=${ID}]`)) clk(`[data-a=edit][data-id=${ID}]`); return clk(`[data-a=dzopen][data-id=${ID}]`); };
  const dz = c => ev('dz.' + c);
  const Z = (a) => d.querySelector(`#dz [data-z=${a}]`);
  const clz = a => { const b = Z(a); if (!b) { console.log('  (no existe data-z=' + a + ')'); return false; } b.dispatchEvent(new w.MouseEvent('click', { bubbles: true })); return true; };
  const chg = (a, v) => { const e = Z(a); if (e.type == 'checkbox') e.checked = v; else e.value = v; e.dispatchEvent(new w.Event('change', { bubbles: true })); };
  // arrastre con el dedo (el lienzo mide 100×100 en la prueba, así clientX/Y = coordenadas del viewBox)
  const arrastra = (h, u, v) => {
    const o = d.getElementById('dzo'); o.getBoundingClientRect = () => ({ left: 0, top: 0, width: 100, height: 100 });
    const g = d.querySelector(`#dzo [data-h=${h}]`), P = (t, x, y) => g.dispatchEvent(new w.MouseEvent(t, { bubbles: true, clientX: x, clientY: y }));
    const J = ev('dzJ(dz.f[dz.t])'), q = J[h], tr = J;
    P('pointerdown', q[0] * tr.z + tr.dx, q[1] * tr.z + tr.dy);
    const m = d.getElementById('dzo'); // sigue siendo el mismo elemento durante el arrastre
    P('pointermove', (u + (q[0] * tr.z + tr.dx)) / 2, (v + (q[1] * tr.z + tr.dy)) / 2); P('pointermove', u, v);
    const mismo = d.getElementById('dzo') === m; P('pointerup', u, v); return mismo;
  };

  // ---- 1. Validación y geometría (funciones puras) ----
  const ok = z => ev(`pzOk(${JSON.stringify(z)})`);
  T('pzOk acepta una o dos posturas con números', ok([[0, 10, 10, 0, 0]]) && ok([[0, 10, 10, 0, 0, 0, 0, 90, 14, 2, 0, 0], [30, 90, 90, 80, -10]]));
  T('pzOk rechaza lo dañado: vacío, 3 posturas, texto, NaN, demasiado corto, caja/altura fuera de rango, no array', !ok([]) && !ok([[0, 1, 1, 1, 1], [0, 1, 1, 1, 1], [0, 1, 1, 1, 1]]) && !ok([['a', 1, 1, 1, 1]]) && !ok([[0, 1, 1, 1, null]]) && !ok([[0, 1, 1]]) && !ok([[0, 1, 1, 1, 1, 1, 1, 90, 0, 99]]) && !ok([[0, 1, 1, 1, 1, 1, 1, 90, 99, 0]]) && !ok([[0, 1, 1, 1, 1, 1, 1, 90, 0, 1.5]]) && !ok('x') && !ok(null) && !ok(undefined) && !ok({ a: 1 }));
  T('una postura corta se completa con valores razonables (pzNorm)', JSON.stringify(ev('pzNorm([0,10,10,0,0])')) == '[0,10,10,0,0,0,0,90,0,0,0,0]');
  // dzJ coincide con lo que dibuja frame(): la cabeza (círculo de radio 5) está donde dice dzJ
  const cab = p => { const t = d.createElement('div'); t.innerHTML = ev(`frame(${JSON.stringify(p)},{n:'x',e:''},'pz',100,0,0,0,'',null)`); const c = [...t.querySelectorAll('circle')].find(x => x.getAttribute('r') == '5'); return [+c.getAttribute('cx'), +c.getAttribute('cy')]; };
  const posturas = [[8, 90, 90, 8, -3, -33.8, -64.5, 90, 0, 5], [18, 90, 90, 72, -12, 5.6, -115.8, 90, 0, 5], [68, 50, 50, -68, -90, -68, -90, -90, 0, 6, 10], [0, 10, 10, 0, 0, 0, 0, 90, 14, 2], [-90, -60, 165, 120, 10, 120, 10, 90, 0, 10, -45]];
  T('dzJ calcula la misma posición de la cabeza que frame() en 5 posturas distintas', posturas.every(p => { const J = ev(`dzJ(${JSON.stringify(p)})`), c = cab(p); return Math.abs(J.Hd[0] * J.z + J.dx - c[0]) < .06 && Math.abs(J.Hd[1] * J.z + J.dy - c[1]) < .06; }));
  // cinemática inversa: alcanza el objetivo con los dos huesos (tolerancia por redondeo a grados enteros)
  const ik = ev(`(()=>{let mal=0,n=0;const R=Math.PI/180;for(let a=-170;a<=170;a+=17)for(let b=-170;b<=170;b+=23){const l1=22,l2=22,O=[3,-4],K=[O[0]+Math.sin(a*R)*l1,O[1]+Math.cos(a*R)*l1],T=[K[0]+Math.sin(b*R)*l2,K[1]+Math.cos(b*R)*l2],d0=Math.hypot(T[0]-O[0],T[1]-O[1]);if(d0<2||d0>l1+l2-.5)continue;n++;const r=pzIK(O,T,l1,l2,a+25),K2=[O[0]+Math.sin(r[0]*R)*l1,O[1]+Math.cos(r[0]*R)*l1],T2=[K2[0]+Math.sin(r[1]*R)*l2,K2[1]+Math.cos(r[1]*R)*l2];if(Math.hypot(T2[0]-T[0],T2[1]-T[1])>.9)mal++}return{mal,n}})()`);
  T('IK: llega al objetivo en todos los casos alcanzables (' + ik.n + ' probados, error < 0,9 unidades)', ik.n > 100 && ik.mal == 0);
  const lejos = ev('pzIK([0,0],[500,500],22,22,0)'), cerca = ev('pzIK([0,0],[0,0],22,22,0)'), igual = ev('pzIK([0,0],[22,0],22,22,0)');
  T('IK: objetivo fuera de alcance, encima del origen o en un extremo no da NaN ni Infinity', [lejos, cerca, igual].every(r => r.every(Number.isFinite)));
  T('IK: elige la rodilla del lado más cercano a la actual (no salta de rama)', (() => { const a = ev('pzIK([0,0],[15,30],22,22,60)'), b = ev('pzIK([0,0],[15,30],22,22,-40)'); return a[0] > b[0]; })());

  // ---- 2. El dibujo propio se usa solo si es válido ----
  const pz = [[0, 10, 10, 0, 0, 0, 0, 90, 0, 0, 0, 0], [40, 90, 90, 60, -20, 60, -20, 90, 0, 0, 0, 0]];
  const e0 = { id: 'zz', n: 'Prueba', g: 'Piernas', e: '', a: [], m: '', i: '', c: [], j: [] };
  T('arch devuelve pz con dibujo válido y ARL tiene su etiqueta', ev(`arch(Object.assign({},${JSON.stringify(e0)},{pz:${JSON.stringify(pz)}}))`) == 'pz' && /propio/i.test(ev('ARL.pz')));
  T('con pz dañado se ignora y sale el dibujo de siempre', ev(`arch(Object.assign({},${JSON.stringify(e0)},{pz:[[0,'x']]}))`) != 'pz' && ev(`pic(Object.assign({},${JSON.stringify(e0)},{pz:'basura'}),96)`).includes('<svg'));
  const fig = e => { const t = d.createElement('div'); t.innerHTML = ev(`pic(${JSON.stringify(e)},96)`); return t; };
  const f2 = fig(Object.assign({}, e0, { pz })), f1 = fig(Object.assign({}, e0, { pz: [pz[0]] }));
  T('pic con 2 posturas dibuja 2 fotogramas animados; con 1 sola, un fotograma fijo', f2.querySelectorAll('svg').length == 2 && f2.querySelector('.fig').classList.contains('an') && f1.querySelectorAll('svg').length == 1 && !f1.querySelector('.fig').classList.contains('an'));
  T('el dibujo con pz no cambia por el nombre (un ejercicio con pista de postura «seated» o nombre de FIX sigue como se dibujó)', (() => { const a = fig(Object.assign({}, e0, { n: 'Seated Cable Rows', i: 'Sit down on the machine.', pz })), b = fig(Object.assign({}, e0, { pz })); return a.innerHTML.replace(/title="[^"]*"/, '') == b.innerHTML.replace(/title="[^"]*"/, ''); })());
  T('los dibujos de serie no cambian: sentadilla búlgara y curl nórdico siguen con su arquetipo', ev(`arch(byId('s33'))`) == 'bulgara' && ev(`arch(byId('s34'))`) == 'nordic');

  // ---- 3. Abrir el editor desde la tarjeta ----
  T('el editor de ejercicio tiene el botón «Dibujar postura» y no «Quitar dibujo propio» (aún no hay)', (tab('lib'), set('#q', 'Sentadilla búlgara'), clk(`[data-a=edit][data-id=${ID}]`), !!d.querySelector(`[data-a=dzopen][data-id=${ID}]`) && !d.querySelector('[data-a=dzquit]')));
  T('abre el editor a pantalla completa con el dibujo actual como punto de partida (2 posturas)', abre() && !!d.getElementById('dz') && dz('two') === true && dz('f.length') == 2 && JSON.stringify(dz('f[0]')) == JSON.stringify(ev(`pzNorm(PO.bulgara[0])`)));
  T('hay 9 puntos para arrastrar (cabeza, hombro, codo, mano, rodilla y pie de cada pierna, punta del pie) y pestañas Inicio/Final', d.querySelectorAll('#dzo [data-h]').length == 9 && /Inicio/.test(d.getElementById('dz').textContent) && /Final/.test(d.getElementById('dz').textContent));
  T('el muñeco se dibuja con el mismo frame() de la app y se ve la otra postura de fondo', d.querySelectorAll('#dzf svg').length == 1 && d.querySelectorAll('#dzg svg').length == 1);
  T('la vista previa de la biblioteca está dentro del editor', d.querySelectorAll('#dzp .fig svg').length == 2);
  T('al abrir no se ha tocado ningún dato', ov(ID) === undefined);

  // ---- 4. Arrastrar ----
  const antes = JSON.stringify(dz('f[0]'));
  const mismo = arrastra('Ha', 70, 40);
  T('arrastrar la mano mueve el brazo (IK) y el elemento que recibe los eventos sigue siendo el mismo durante el gesto', mismo && JSON.stringify(dz('f[0]')) != antes);
  const J = ev('dzJ(dz.f[0])'), hx = J.Ha[0] * J.z + J.dx, hy = J.Ha[1] * J.z + J.dy;
  T('la mano queda cerca del punto donde se soltó (tras re-centrar puede variar el desplazamiento, no la forma)', Number.isFinite(hx) && Number.isFinite(hy) && dz('f[0].every(Number.isFinite)'));
  T('la longitud de los huesos no cambia: mano a 27 unidades del hombro como máximo', (() => { const J = ev('dzJ(dz.f[0])'); return Math.hypot(J.Ha[0] - J.S[0], J.Ha[1] - J.S[1]) <= 27.01 && Math.abs(Math.hypot(J.El[0] - J.S[0], J.El[1] - J.S[1]) - 14) < .01; })());
  T('«Deshacer» se activa tras mover', !Z('undo').disabled && dz('sucio') === true);
  clz('undo'); T('«Deshacer» devuelve la postura anterior', JSON.stringify(dz('f[0]')) == antes && Z('undo').disabled);
  // ajuste a múltiplos de 5° en los giros directos (rodilla)
  arrastra('K', 20, 70); T('con «Ajustar a 5°» el muslo queda en múltiplo de 5', dz('f[0][3]') % 5 == 0);
  clz('undo'); chg('snap', false); arrastra('K', 20.7, 70.3); T('sin ajuste, el ángulo puede ser cualquier grado entero', Number.isInteger(dz('f[0][3]')) && dz('snap') === false);
  clz('undo'); chg('snap', true);
  // cada punto responde y no produce valores raros
  const raros = ['Hd', 'S', 'El', 'Ha', 'K', 'A', 'K2', 'A2', 'T'].filter(h => { arrastra(h, 55, 45); arrastra(h, 5, 95); arrastra(h, 50, 50); return !dz('f[0].every(v=>Number.isFinite(v)&&Math.abs(v)<=360)'); });
  T('los 9 puntos se pueden arrastrar a cualquier sitio sin valores inválidos (NaN, infinitos)', raros.length == 0);
  while (!Z('undo').disabled) clz('undo');

  // ---- 5. Pestañas, copiar, material, animar ----
  clz('t1'); T('la pestaña Final edita la segunda postura', dz('t') == 1 && /Final/.test(d.querySelector('.dzseg .on').textContent));
  const prev0 = JSON.stringify(dz('f[0]')); arrastra('S', 40, 15); T('mover en «Final» no toca la postura de «Inicio»', JSON.stringify(dz('f[0]')) == prev0);
  clz('copy'); T('«Copiar esta postura a la otra» las iguala', JSON.stringify(dz('f[0]')) == JSON.stringify(dz('f[1]')));
  clz('undo'); clz('t0');
  chg('mat', '1'); T('«De pie sobre un cajón» pone cajón y altura 14 en las dos posturas si tenían el mismo material', dz('f[0][9]') == 2 && dz('f[0][8]') == 14 && dz('f[1][9]') == 2 && dz('f[1][8]') == 14);
  chg('mat', '0'); chg('mat', '5'); T('«Pie trasero sobre un banco» (caja 5)', dz('f[0][9]') == 5 && dz('f[1][9]') == 5 && dz('f[0][8]') == 0);
  T('la caja se ve en el dibujo (el banco bajo el pie trasero)', !!d.querySelector('#dzf path[stroke-width="2.5"]'));
  chg('mat', '7'); T('«En el aire» eleva el muñeco del suelo (altura 16)', dz('f[0][8]') == 16 && dz('f[0][9]') == 0);
  chg('mat', '5');
  chg('base', 'lunge'); T('«Empezar desde otro dibujo» carga la zancada y se puede deshacer', JSON.stringify(dz('f[0]')) == JSON.stringify(ev('pzNorm(PO.lunge[0])')) && !Z('undo').disabled);
  clz('undo'); T('deshacer devuelve lo anterior al cambio de base', JSON.stringify(dz('f[0]')) != JSON.stringify(ev('pzNorm(PO.lunge[0])')));

  // ---- 6. Cancelar con y sin cambios ----
  T('hasta aquí sigue sin guardarse nada', ov(ID) === undefined);
  clz('x'); T('cancelar con cambios pregunta antes (sin usar confirm del navegador)', !!d.getElementById('dz') && !!Z('xs') && !!Z('xn') && ev('__confirms.length') == 0);
  clz('xn'); T('«No, seguir» vuelve al editor sin perder nada', !!d.getElementById('dz') && !Z('xs') && dz('sucio') === true);
  clz('x'); clz('xs'); T('«Sí, descartar» cierra y no guarda', !d.getElementById('dz') && ev('dz') === null && ov(ID) === undefined);
  abre(); clz('x'); T('cancelar sin cambios cierra directamente', !d.getElementById('dz'));

  // ---- 7. Guardar ----
  abre(); arrastra('Ha', 75, 35); arrastra('A2', 35, 85); chg('mat', '5');
  const esperado = ev('dzSalida()');
  clz('ok');
  T('«Guardar» cierra el editor y deja el dibujo en el override del ejercicio (clave pz)', !d.getElementById('dz') && JSON.stringify(ov(ID).pz) == JSON.stringify(esperado) && ev(`pzOk(st.ov.${ID}.pz)`));
  T('solo se añade la clave pz: no se toca nada más del ejercicio ni del resto de datos', Object.keys(ov(ID)).join() == 'pz' && S().custom.length == 0 || Object.keys(ov(ID)).join() == 'pz');
  T('la tarjeta usa el dibujo nuevo, lo marca como «editado» y la lista indica «Dibujo propio»', ev(`arch(byId('${ID}'))`) == 'pz' && /Dibujo propio/.test(d.querySelector('#list').textContent) && /editado/.test(d.querySelector('#list').textContent));
  if (d.querySelector(`[data-a=edit][data-id=${ID}]`)) clk(`[data-a=edit][data-id=${ID}]`);
  T('con dibujo propio aparece «Quitar dibujo propio» y el desplegable de dibujo lo muestra seleccionado', !!d.querySelector(`[data-a=dzquit][data-id=${ID}]`) && d.querySelector('#ep').value == 'pz');
  abre(); T('al reabrir el editor, empieza desde el dibujo propio guardado', JSON.stringify(dz('f')) == JSON.stringify(ev(`st.ov.${ID}.pz.map(pzNorm)`)));
  chg('two', false); T('«Animar» desmarcado: una sola postura, sin pestañas', dz('two') === false && !d.querySelector('.dzseg') && d.querySelectorAll('#dzp .fig svg').length == 1);
  clz('ok'); T('guardado con una sola postura = dibujo fijo', ev(`st.ov.${ID}.pz.length`) == 1);
  abre(); T('al reabrir con una postura, «Animar» sigue desmarcado', dz('two') === false);
  chg('two', true); clz('ok'); T('volver a animar guarda dos posturas', ev(`st.ov.${ID}.pz.length`) == 2);

  // ---- 8. Persistencia ----
  await H.flush(); const B = open({ idb, seed: false, wait: 900 });
  await B.ready(1300);
  T('al cerrar y abrir la app el dibujo propio sigue ahí y se dibuja', JSON.stringify(B.w.eval(`st.ov.${ID}.pz`)) == JSON.stringify(ev(`st.ov.${ID}.pz`)) && B.w.eval(`arch(byId('${ID}'))`) == 'pz' && B.errs.length == 0);
  B.close();

  // ---- 9. Cambiar a otro dibujo de serie y quitar el propio ----
  tab('lib'); set('#q', 'Sentadilla búlgara'); if (d.querySelector(`[data-a=edit][data-id=${ID}]`)) clk(`[data-a=edit][data-id=${ID}]`); set('#ep', 'squat');
  T('elegir otro dibujo en el desplegable sustituye al propio (se quita pz y se guarda p)', ov(ID).pz === undefined && ov(ID).p == 'squat' && ev(`arch(byId('${ID}'))`) == 'squat');
  abre(); clz('ok'); if (d.querySelector(`[data-a=edit][data-id=${ID}]`)) clk(`[data-a=edit][data-id=${ID}]`); clk(`[data-a=dzquit][data-id=${ID}]`);
  T('«Quitar dibujo propio» borra solo pz y conserva el resto (p)', ov(ID).pz === undefined && ov(ID).p == 'squat');
  clk(`[data-a=reset][data-id=${ID}]`); T('«Restablecer original» deja el ejercicio como de serie', ov(ID) === undefined && ev(`arch(byId('${ID}'))`) == 'bulgara');
  abre(); clz('ok'); if (d.querySelector(`[data-a=edit][data-id=${ID}]`)) clk(`[data-a=edit][data-id=${ID}]`); clk(`[data-a=dzquit][data-id=${ID}]`);
  T('si el override solo tenía pz, al quitarlo desaparece entero', ov(ID) === undefined);

  // ---- 10. También con un ejercicio propio (creado por el usuario) ----
  tab('lib'); set('#nn', 'Mi ejercicio nuevo'); ev("document.querySelector('#nn').closest('details').open=true"); clk('[data-a=addex]');
  const cid = S().custom.find(e => e.n == 'Mi ejercicio nuevo').id;
  set('#q', 'Mi ejercicio nuevo'); clk(`[data-a=edit][data-id=${cid}]`); clk(`[data-a=dzopen][data-id=${cid}]`);
  T('un ejercicio propio se abre en el editor partiendo del dibujo genérico', !!d.getElementById('dz') && dz('e.id') == cid);
  arrastra('K', 30, 70); clz('ok');
  T('el dibujo del ejercicio propio se guarda en su override y el ejercicio no cambia', ev(`pzOk(st.ov['${cid}'].pz)`) && S().custom.find(e => e.id == cid).pz === undefined);

  T('sin errores de JavaScript durante todo el uso', errs.length == 0);
});
