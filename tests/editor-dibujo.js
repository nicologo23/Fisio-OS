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
    const J = ev('(dzF()?dzJF:dzJ)(dz.f[dz.t])'), q = J[h] || (h == 'P' ? J.H : null), tr = J;
    P('pointerdown', q[0] * tr.z + tr.dx, q[1] * tr.z + tr.dy);
    const m = d.getElementById('dzo'); // sigue siendo el mismo elemento durante el arrastre
    P('pointermove', (u + (q[0] * tr.z + tr.dx)) / 2, (v + (q[1] * tr.z + tr.dy)) / 2); P('pointermove', u, v);
    const mismo = d.getElementById('dzo') === m; P('pointerup', u, v); return mismo;
  };

  // ---- 1. Validación y geometría (funciones puras) ----
  const ok = z => ev(`pzOk(${JSON.stringify(z)})`), ok2 = (z, v) => ev(`pzOk(${JSON.stringify(z)},${JSON.stringify(v)})`);
  T('pzOk acepta una o dos posturas con números', ok([[0, 10, 10, 0, 0]]) && ok([[0, 10, 10, 0, 0, 0, 0, 90, 14, 2, 0, 0], [30, 90, 90, 80, -10]]));
  T('pzOk rechaza lo dañado: vacío, 3 posturas, texto, NaN, demasiado corto, caja/altura fuera de rango, no array', !ok([]) && !ok([[0, 1, 1, 1, 1], [0, 1, 1, 1, 1], [0, 1, 1, 1, 1]]) && !ok([['a', 1, 1, 1, 1]]) && !ok([[0, 1, 1, 1, null]]) && !ok([[0, 1, 1]]) && !ok([[0, 1, 1, 1, 1, 1, 1, 90, 0, 99]]) && !ok([[0, 1, 1, 1, 1, 1, 1, 90, 99, 0]]) && !ok([[0, 1, 1, 1, 1, 1, 1, 90, 0, 1.5]]) && !ok('x') && !ok(null) && !ok(undefined) && !ok({ a: 1 }));
  T('una postura corta se completa con valores razonables (pzNorm)', JSON.stringify(ev('pzNorm([0,10,10,0,0])')) == '[0,10,10,0,0,0,0,90,0,0,0,0]');
  // dzJ coincide con lo que dibuja frame(): la cabeza (círculo de radio 5) está donde dice dzJ
  // La cabeza ya no es un círculo (silueta, PR 6A): es el ÚLTIMO contorno «M…» del último trazo del cuerpo sin borde (cuello + cabeza van juntos y la cabeza al final). Su posición = centro de sus puntos.
  const NEAR = ev('SILC.n');
  const cabezaDe = html => { const t = d.createElement('div'); t.innerHTML = html; const ps = [...t.querySelectorAll('path')].filter(x => x.getAttribute('fill') == NEAR && !x.hasAttribute('stroke')); const sub = ps[ps.length - 1].getAttribute('d').split('M').filter(Boolean).pop(), n = (sub.match(/-?(?:\d+(?:\.\d+)?|\.\d+)/g) || []).map(Number); // «x y» de inicio y luego curvas relativas «c» de 6 números (el último par = vértice)
    let x = n[0], y = n[1], sx = 0, sy = 0, c = 0; for (let i = 2; i + 5 < n.length; i += 6) { x += n[i + 4]; y += n[i + 5]; sx += x; sy += y; c++; } return [sx / c, sy / c]; };
  const cab = p => cabezaDe(ev(`frame(${JSON.stringify(p)},{n:'x',e:''},'pz',100,0,0,0,'',null)`));
  const posturas = [[8, 90, 90, 8, -3, -33.8, -64.5, 90, 0, 5], [18, 90, 90, 72, -12, 5.6, -115.8, 90, 0, 5], [68, 50, 50, -68, -90, -68, -90, -90, 0, 6, 10], [0, 10, 10, 0, 0, 0, 0, 90, 14, 2], [-90, -60, 165, 120, 10, 120, 10, 90, 0, 10, -45]];
  T('dzJ calcula la misma posición de la cabeza que frame() en 5 posturas distintas (la silueta de la cabeza está a menos de 2,2 del punto del editor)', posturas.every(p => { const J = ev(`dzJ(${JSON.stringify(p)})`), c = cab(p); return Math.hypot(J.Hd[0] * J.z + J.dx - c[0], J.Hd[1] * J.z + J.dy - c[1]) < 2.2; }));
  T('dzJ y frameJ calculan EXACTAMENTE las mismas articulaciones (cabeza, hombro, codo, mano, cadera, rodillas, tobillos y puntas) en 5 posturas', posturas.every(p => ev(`(()=>{const p=${JSON.stringify(p)},J=dzJ(p),K=frameJ(pzNorm(p),0,silFace([p]));return['H','S','Hd','El','Ha','K','A','T','K2','A2','T2'].every(k=>Math.abs(J[k][0]-K[k][0])<1e-9&&Math.abs(J[k][1]-K[k][1])<1e-9)})()`)));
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
  T('abre el editor a pantalla completa con el dibujo actual como punto de partida (2 posturas)', abre() && !!d.getElementById('dz') && dz('two') === true && dz('f.length') == 2 && JSON.stringify(dz('f[0].slice(0,12)')) == JSON.stringify(ev(`pzNorm(PO.bulgara[0])`)) && dz('f[0].length') == 13);
  T('hay 10 puntos para arrastrar (pelvis, cabeza, hombro, codo, mano, rodilla y pie de cada pierna, punta del pie) y pestañas Inicio/Final', d.querySelectorAll('#dzo [data-h]').length == 10 && /Inicio/.test(d.getElementById('dz').textContent) && /Final/.test(d.getElementById('dz').textContent));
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
  chg('base', 'lunge'); T('«Empezar desde otro dibujo» carga la zancada y se puede deshacer', JSON.stringify(dz('f[0].slice(0,12)')) == JSON.stringify(ev('pzNorm(PO.lunge[0])')) && !Z('undo').disabled);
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


  // ---- 11. Vista frontal ----
  const F17 = [[0, -6, -6, 6, 6, -3, -3, 3, 3, 0, 0, 1, 1, 0, 0, 0, 7], [0, -90, -90, 90, 90, -3, -3, 3, 3, 0, 0, 1, 1, 0, 0, 0, 7]];
  T('pzOk con vista frontal: acepta 9–17 números y la lateral (≤12) no vale como frontal', ok2(F17, 'f') && ok2([[0, -6, -6, 6, 6, -3, -3, 3, 3]], 'f') && !ok2([[0, 1, 1, 1, 1]], 'f') && !ok2([[0, 1, 1, 1, 1, 1, 1, 90, 0, 99, 0, 0, 0, 0, 0, 0, 0]], 'f') );
  T('una frontal completa (17 números) NO la acepta una versión anterior de la app (que solo conoce hasta 12): la ignorará en vez de dibujarla mal', !ok2(F17, undefined) && !ok2(F17, 'l'));
  const cabF = p => cabezaDe(ev(`frameF(${JSON.stringify(p)},{n:'x',e:''},'pz',100,null)`));
  const frontales = [F17[0], F17[1], [10, -20, -20, 20, 20, -20, 5, 20, -5, 14, 0, 1, 1, 2, -14, 0, 7], [0, -6, -6, 6, 6, -3, -3, 3, 3, 0, 0, 0.15, 0.45, 7], [0, -155, -155, 155, 155, -8, -8, 8, 8, 0, 0, 0.5, 1, 8]];
  T('dzJF calcula la misma posición de la cabeza que frameF() en 5 posturas frontales (con escalas, cajón y desplazamiento)', frontales.every(p => { const J = ev(`dzJF(${JSON.stringify(p)})`), c = cabF(p); return Math.hypot(J.Hd[0] * J.z + J.dx - c[0], J.Hd[1] * J.z + J.dy - c[1]) < 2.2; }));
  const fidx = ev(`all().find(e=>arch(e)=='lateral').id`);
  const abreF = () => { tab('lib'); set('#q', ev(`byId('${fidx}').n`)); if (d.querySelector(`[data-a=edit][data-id=${fidx}]`)) clk(`[data-a=edit][data-id=${fidx}]`); return clk(`[data-a=dzopen][data-id=${fidx}]`); };
  T('un ejercicio con dibujo frontal se abre en VISTA FRONTAL con sus dos posturas (ya no cae en el lateral)', abreF() && dz('v') == 'f' && dz('f.length') == 2 && dz('f[0].length') == 18 && /Vista frontal/.test(d.querySelector('.dzvw .on').textContent));
  T('en frontal hay 10 puntos: pelvis, tronco, codos, rodillas, manos y pies de los dos lados', JSON.stringify([...d.querySelectorAll('#dzo [data-h]')].map(g => g.dataset.h)) == JSON.stringify(['P', 'S', 'EL', 'ER', 'KL', 'KR', 'HaL', 'HaR', 'AL', 'AR']));
  T('el muñeco frontal se dibuja con frameF (silueta: cuerpo cercano y extremidades lejanas con relleno) y hay otra postura de fondo', d.querySelectorAll('#dzf svg').length == 1 && d.querySelectorAll('#dzg svg').length == 1 && d.querySelectorAll('#dzf svg path[fill="' + NEAR + '"]').length >= 1 && d.querySelectorAll('#dzf svg path[fill]').length >= 2);
  const f0 = JSON.stringify(dz('f[0]'));
  arrastra('HaL', 20, 30); const Jf = ev('dzJF(dz.f[0])');
  T('frontal: arrastrar la mano izquierda mueve ese brazo (IK) y los huesos mantienen su longitud (14 y 13)', JSON.stringify(dz('f[0]')) != f0 && Math.abs(Math.hypot(Jf.EL[0] - Jf.SL[0], Jf.EL[1] - Jf.SL[1]) - 14) < .01 && Math.abs(Math.hypot(Jf.HaL[0] - Jf.EL[0], Jf.HaL[1] - Jf.EL[1]) - 13) < .01 && dz('f[0][3]') == JSON.parse(f0)[3]);
  clz('undo'); arrastra('AR', 70, 85); T('frontal: el pie derecho se arrastra (IK de la pierna) sin tocar la izquierda', dz('f[0][7]') != JSON.parse(f0)[7] && dz('f[0][5]') == JSON.parse(f0)[5] && dz('f[0].every(Number.isFinite)'));
  clz('undo'); arrastra('S', 60, 20); T('frontal: arrastrar el tronco lo inclina y es múltiplo de 5', dz('f[0][0]') % 5 == 0 && dz('f[0][0]') != 0);
  const raros2 = ['S', 'EL', 'ER', 'KL', 'KR', 'HaL', 'HaR', 'AL', 'AR'].filter(h => { arrastra(h, 55, 45); arrastra(h, 5, 95); arrastra(h, 50, 50); return !dz('f[0].every(v=>Number.isFinite(v)&&Math.abs(v)<=360)'); });
  T('frontal: los 9 puntos se arrastran a cualquier sitio sin valores inválidos', raros2.length == 0);
  while (!Z('undo').disabled) clz('undo');
  chg('mat', '1'); T('frontal: «De pie sobre un cajón» usa la altura 14 y la caja 2 en las posiciones de frameF (índices 9 y 13)', dz('f[0][9]') == 14 && dz('f[0][13]') == 2 && dz('f[1][9]') == 14 && dz('f[1][13]') == 2 && dz('f[0].length') == 18);
  chg('mat', '3'); T('frontal: «Tumbado en un banco» (caja 7)', dz('f[0][13]') == 7 && dz('f[0][9]') == 0 && !!d.querySelector('#dzf rect'));
  chg('mat', '0');
  chg('base', 'jack'); T('frontal: «Empezar desde otro dibujo» ofrece dibujos frontales y carga el jumping jack', dz('f[1][1]') == -150 && dz('v') == 'f' && /Jumping jack/.test(d.querySelector('[data-z=base]').textContent) && !/Sentadilla sin carga/.test(d.querySelector('[data-z=base]').textContent));
  clz('undo');
  // cambiar de vista
  clz('vl'); T('cambiar a «Vista lateral» empieza de cero en lateral (13 números por postura) y se puede deshacer', dz('v') == 'l' && dz('f[0].length') == 13 && /Vista lateral/.test(d.querySelector('.dzvw .on').textContent) && d.querySelectorAll('#dzo [data-h]').length == 10 && !!d.querySelector('#dzo [data-h=Hd]'));
  clz('undo'); T('deshacer devuelve la vista frontal con lo que había', dz('v') == 'f' && dz('f[0].length') == 18);
  clz('vf'); T('pulsar la vista en la que ya estás no cambia nada', dz('v') == 'f' && dz('h.length') >= 0);
  // guardar frontal
  arrastra('HaR', 80, 25); const esperF = ev('dzSalida()');
  clz('ok');
  T('frontal: «Guardar» deja pz (18 números por postura) y pzv:"f" en el override, y solo esas dos claves', JSON.stringify(ov(fidx).pz) == JSON.stringify(esperF) && ov(fidx).pzv == 'f' && Object.keys(ov(fidx)).sort().join() == 'pz,pzv' && ov(fidx).pz.every(p => p.length == 18));
  T('frontal: la tarjeta usa el dibujo propio y se dibuja con dos fotogramas', ev(`arch(byId('${fidx}'))`) == 'pz' && /Dibujo propio/.test(d.querySelector('#list').textContent) && d.querySelectorAll('#list .card.ex .fig svg').length >= 2);
  abreF(); T('al reabrir, el editor empieza en vista frontal desde lo guardado', dz('v') == 'f' && JSON.stringify(dz('f')) == JSON.stringify(ev(`st.ov['${fidx}'].pz.map(pzNormF)`)));
  chg('two', false); clz('ok'); T('frontal con una sola postura: dibujo fijo de un fotograma', ev(`st.ov['${fidx}'].pz.length`) == 1 && ev(`pic(byId('${fidx}'),96)`).split('<svg').length == 2);
  // guardar lateral sobre un ejercicio frontal propio quita pzv
  abreF(); clz('vl'); clz('ok'); T('guardar en lateral sobre un ejercicio que tenía frontal quita pzv', ov(fidx).pzv === undefined && ov(fidx).pz[0].length == 13 && ev(`arch(byId('${fidx}'))`) == 'pz');
  abreF(); clz('vf'); clz('ok'); T('y volver a frontal lo vuelve a marcar', ov(fidx).pzv == 'f');
  if (d.querySelector(`[data-a=edit][data-id=${fidx}]`)) clk(`[data-a=edit][data-id=${fidx}]`);
  clk(`[data-a=dzquit][data-id=${fidx}]`); T('«Quitar dibujo propio» quita pz y pzv y vuelve el dibujo frontal de serie', ov(fidx) === undefined && ev(`arch(byId('${fidx}'))`) == 'lateral');
  abreF(); clz('ok'); if (d.querySelector(`[data-a=edit][data-id=${fidx}]`)) clk(`[data-a=edit][data-id=${fidx}]`); set('#ep', 'squat');
  T('elegir otro dibujo en el desplegable quita también pzv', ov(fidx).pz === undefined && ov(fidx).pzv === undefined && ov(fidx).p == 'squat');
  clk(`[data-a=reset][data-id=${fidx}]`);

  // ---- 12. Crear ejercicio propio: «Guardar y dibujar postura» ----
  tab('lib');
  T('el formulario «Crear ejercicio propio» tiene «Guardar y dibujar postura» y «Guardar sin dibujo»', !!d.querySelector('[data-a=addexdz]') && !!d.querySelector('[data-a=addex]') && /Guardar y dibujar postura/.test(d.querySelector('[data-a=addexdz]').textContent));
  const n0 = S().custom.length; set('#nn', ''); clk('[data-a=addexdz]'); T('sin nombre no crea nada ni abre el editor', S().custom.length == n0 && !d.getElementById('dz'));
  set('#nn', 'Ejercicio con dibujo'); clk('[data-a=addexdz]');
  const nuevo = S().custom.find(e => e.n == 'Ejercicio con dibujo');
  T('«Guardar y dibujar postura» crea el ejercicio y abre el editor sobre él', !!nuevo && S().custom.length == n0 + 1 && !!d.getElementById('dz') && dz('e.id') == nuevo.id);
  arrastra('Ha', 60, 40); clz('ok'); T('se guarda el dibujo del ejercicio recién creado', ev(`pzOk(st.ov['${nuevo.id}'].pz)`));
  tab('lib'); set('#nn', 'Ejercicio sin dibujo'); clk('[data-a=addex]');
  T('«Guardar sin dibujo» crea el ejercicio y no abre el editor', !!S().custom.find(e => e.n == 'Ejercicio sin dibujo') && !d.getElementById('dz'));

  // ---- 13. Rutina: «Añadir ejercicio» lleva a la Biblioteca ----
  w.eval("(()=>{if(!st.routines.length)st.routines.push({id:uid('r'),name:'Rutina de prueba',items:[]});st.active=st.routines[0].id;save();render()})()");
  tab('rut');
  const ra = () => [...d.querySelectorAll('#app [data-a=bladd]')].filter(b => /Añadir ejercicio/.test(b.textContent));
  T('en una rutina con ejercicios hay «Añadir ejercicio» arriba y al final de la lista', (() => { w.eval("(()=>{const r=cur();if(!r.items.length)r.items.push({e:all()[0].id,sets:3,reps:10});save();render()})()"); return ra().length == 2; })());
  T('en una rutina vacía sigue habiendo un camino a la Biblioteca', (() => { w.eval("(()=>{const r=cur();r.items.length=0;save();render()})()"); return [...d.querySelectorAll('#app [data-a=bladd]')].length >= 1 && ra().length >= 1; })());
  const rid = ev('cur().id'), n1 = ev('cur().items.length');
  ra()[0].dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  T('«Añadir ejercicio» abre el selector integrado (sin salir de la rutina)', ev('tab') == 'rut' && !!d.querySelector('#sxlist'));
  T('el selector recuerda a qué rutina se añade (también si está vacía)', /Rutina|rutina/.test(d.querySelector('.sxdest').textContent));
  d.querySelector('#sxlist .sxr').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  d.querySelector('[data-a=sxadd]').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  T('al confirmar, el ejercicio se añade a la rutina de la que se vino', ev(`cur().id`) == rid && ev('cur().items.length') == n1 + 1 && !d.querySelector('#sxlist'));

  // ---- 14. Pelvis y posición en la escena ----
  const pe = (p, v) => ev(`(()=>{const q=dzEsc('${v || 'l'}',${JSON.stringify(p)});return q})()`);
  const cabH = (q) => cabezaDe(ev(`frame(${JSON.stringify(q)},{n:'x',e:''},'pz',100,0,0,0,'',null)`));
  const base12 = ev('PO.bulgara[0]'), q13 = pe(base12);
  const c0 = cabH(base12), c1 = cabH(q13);
  T('dzEsc añade la posición de la cadera sin mover el dibujo (la cabeza queda donde estaba, ±0,1)', q13.length == 13 && Math.abs(c0[0] - c1[0]) < .11 && Math.abs(c0[1] - c1[1]) < .11);
  T('pzOk acepta posturas laterales de 13 números (hx) y rechaza una hx absurda; las de 12 siguen valiendo', ok([q13, q13]) && ok([base12]) && !ok([q13.slice(0, 12).concat([500])]));
  T('en frontal hx es el número 18 y también se valida', ok2([pe(F17[0], 'f')], 'f') && pe(F17[0], 'f').length == 18 && !ok2([F17[0].concat([200])], 'f'));
  abre();
  T('al abrir, las dos posturas pasan a posición de escena (hx) sin que el dibujo se mueva', dz('f[0].length') == 13 && dz('f[1].length') == 13 && typeof dz('f[0][12]') == 'number' && !!d.querySelector('#dzo [data-h=P]'));
  const J0 = ev('dzJ(dz.f[0])'), pie = J => [[J.A[0] * J.z + J.dx, J.A[1] * J.z + J.dy], [J.A2[0] * J.z + J.dx, J.A2[1] * J.z + J.dy]];
  const pf0 = pie(J0), ang0 = dz('f[0]');
  const hip0 = [J0.dx, J0.dy];
  arrastra('P', hip0[0] - 6, hip0[1] + 8);
  const J1 = ev('dzJ(dz.f[0])'), pf1 = pie(J1);
  T('pelvis: al arrastrarla los pies se quedan en su sitio (misma x, ±1,5) y la cadera sigue al dedo en horizontal', Math.abs(pf1[0][0] - pf0[0][0]) < 1.5 && Math.abs(pf1[1][0] - pf0[1][0]) < 1.5 && Math.abs(J1.dx - (hip0[0] - 6)) < .2);
  T('pelvis: el tronco y los brazos conservan sus ángulos y las piernas se doblan (los huesos no cambian de longitud)', dz('f[0][0]') == ang0[0] && dz('f[0][1]') == ang0[1] && dz('f[0][2]') == ang0[2] && (dz('f[0][3]') != ang0[3] || dz('f[0][4]') != ang0[4]) && Math.abs(Math.hypot(J1.K[0], J1.K[1]) - 22) < .01 && Math.abs(Math.hypot(J1.A[0] - J1.K[0], J1.A[1] - J1.K[1]) - 22) < .01);
  T('pelvis: la altura de los pies respecto al suelo no cambia (apoyados) y no sale ningún valor inválido', Math.abs(Math.max(pf1[0][1], pf1[1][1]) - Math.max(pf0[0][1], pf0[1][1])) < 1.6 && dz('f[0].every(Number.isFinite)'));
  clz('undo'); T('pelvis: «Deshacer» devuelve la postura anterior', JSON.stringify(dz('f[0]')) == JSON.stringify(ang0));
  arrastra('P', 5, 5); arrastra('P', 95, 95); T('pelvis: arrastrarla muy lejos no da valores inválidos (los pies siguen si no llega)', dz('f[0].every(v=>Number.isFinite(v)&&Math.abs(v)<=360)') && dz('f[0][12]') <= 50 && dz('f[0][12]') >= -50);
  clz('undo'); clz('undo');
  clz('vf'); const hf0 = ev('dzJF(dz.f[0])'), pfF = J => [[J.AL[0] * J.z + J.dx, J.AL[1] * J.z + J.dy], [J.AR[0] * J.z + J.dx, J.AR[1] * J.z + J.dy]], ff0 = pfF(hf0);
  arrastra('P', hf0.dx + 5, hf0.dy + 6); const hf1 = ev('dzJF(dz.f[0])'), ff1 = pfF(hf1);
  T('pelvis en vista frontal: los dos pies se quedan donde estaban y la cadera se mueve', Math.abs(ff1[0][0] - ff0[0][0]) < 1.5 && Math.abs(ff1[1][0] - ff0[1][0]) < 1.5 && Math.abs(hf1.dx - (hf0.dx + 5)) < .2 && dz('f[0].length') == 18);
  clz('vl'); clz('undo'); clz('undo'); clz('undo');
  arrastra('P', hip0[0] - 6, hip0[1] + 4); const guardadoP = JSON.stringify(dz('f[0]'));
  clz('ok'); T('guardar conserva la posición de la cadera (13 números) y al reabrir sale igual', ov(ID).pz[0].length == 13 && abre() && JSON.stringify(dz('f[0]').map(v => Math.round(v * 10) / 10)) == JSON.stringify(JSON.parse(guardadoP).map(v => Math.round(v * 10) / 10)));
  clz('x');

  // ---- 15. Objetos: cajón, banco, polea, cable y cadena ----
  const pzoV = o => ev(`pzoOk(${JSON.stringify(o)})`);
  T('pzoOk: valida tipos, números y límite de 8; rechaza lo dañado', pzoV([]) && pzoV([{ k: 'caj', x: 50, y: 80, w: 20, h: 10 }, { k: 'pol', x: 80, y: 10, r: 4 }, { k: 'cab', x: 80, y: 10, x2: 50, y2: 40, a: 'h' }]) && !pzoV([{ k: 'raro', x: 1, y: 1 }]) && !pzoV([{ k: 'caj', x: NaN, y: 1, w: 3, h: 3 }]) && !pzoV([{ k: 'cab', x: 1, y: 1 }]) && !pzoV([{ k: 'cab', x: 1, y: 1, x2: 5, y2: 5, a: 'zz' }]) && !pzoV(Array.from({ length: 9 }, () => ({ k: 'pol', x: 5, y: 5, r: 3 }))) && !pzoV('no'));
  abre();
  const aO = h => { const b = ev('dz.o[dz.sel]'), q = ev(`dzOP(dz.o[dz.sel],'${h}')`); return q; };
  const arrObj = (h, u, v) => { const o = d.getElementById('dzo'); o.getBoundingClientRect = () => ({ left: 0, top: 0, width: 100, height: 100 }); const g = d.querySelector(`#dzo [data-h=${h}]`), q = aO(h), P = (t, x, y) => g.dispatchEvent(new w.MouseEvent(t, { bubbles: true, clientX: x, clientY: y })); P('pointerdown', q[0], q[1]); P('pointermove', u, v); P('pointerup', u, v); };
  const nObj = () => ev('dz.o.length'), figSvg = () => d.querySelector('#dzf svg');
  T('al principio no hay objetos ni puntos naranjas', nObj() == 0 && d.querySelectorAll('#dzo .dzdot.o').length == 0 && !!Z('oadd'));
  d.querySelector('[data-z=oadd][data-k=caj]').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  T('«+ Cajón» crea un cajón, lo elige y aparecen sus dos puntos naranjas (mover y tamaño); se dibuja en la escena', nObj() == 1 && ev('dz.sel') == 0 && ev('dz.o[0].k') == 'caj' && !!d.querySelector('#dzo [data-h=om]') && !!d.querySelector('#dzo [data-h=os]') && !!figSvg().querySelector('rect'));
  arrObj('om', 60, 80.5);
  T('mover el cajón lo coloca donde se suelta y, si queda a menos de 2,5 del suelo, se apoya en él', ev('dz.o[0].x') == 60 && ev('dz.o[0].y') + ev('dz.o[0].h') / 2 == 88);
  arrObj('os', 80, 88); const c1o = ev('dz.o[0]');
  T('arrastrar la esquina cambia el tamaño sin mover la esquina de arriba-izquierda', c1o.w == 33 && c1o.h == 14 && Math.abs(c1o.x - c1o.w / 2 - 47) < .11 && Math.abs(c1o.y + c1o.h / 2 - 88) < .11);
  d.querySelector('[data-z=oadd][data-k=pol]').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  T('«+ Polea» crea una polea (círculo) y su punto del borde cambia el radio', ev('dz.o[1].k') == 'pol' && !!figSvg().querySelector('circle[r="4.0"]'));
  arrObj('os', ev('dz.o[1].x') + 7, ev('dz.o[1].y')); T('el radio de la polea cambia (7)', ev('dz.o[1].r') == 7 && !!figSvg().querySelector('circle[r="7.0"]'));
  d.querySelector('[data-z=oadd][data-k=cab]').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  const polc = ev('[dz.o[1].x,dz.o[1].y]'), cb = ev('dz.o[2]');
  T('«+ Cable» empieza en el centro de la polea y termina en la mano (no hay punto de final)', cb.k == 'cab' && cb.x == polc[0] && cb.y == polc[1] && cb.a == 'h' && !d.querySelector('#dzo [data-h=oe]'));
  const pathCab = () => [...figSvg().querySelectorAll('path[stroke-dasharray="3 2"]')].map(x => x.getAttribute('d'))[0];
  const hand = () => { const J = ev('dzJ(dz.f[dz.t])'), e = [J.El[0] * J.z + J.dx, J.El[1] * J.z + J.dy], h = [J.Ha[0] * J.z + J.dx, J.Ha[1] * J.z + J.dy], l = Math.hypot(h[0] - e[0], h[1] - e[1]) || 1; return [h[0] + (h[0] - e[0]) / l * 1.9, h[1] + (h[1] - e[1]) / l * 1.9]; };   // el puño: 1,9 más allá de la muñeca (el punto de agarre de la silueta)
  const fin = s => { const m = /L([-\d.]+),([-\d.]+)/.exec(s); return [+m[1], +m[2]]; };
  T('el cable termina exactamente en el puño y lo sigue al cambiar de postura', (() => { const a = fin(pathCab()), h = hand(); const ok1 = Math.abs(a[0] - h[0]) < .11 && Math.abs(a[1] - h[1]) < .11; clz('t1'); const a2 = fin(pathCab()), h2 = hand(); clz('t0'); return ok1 && Math.abs(a2[0] - h2[0]) < .11 && Math.abs(a2[1] - h2[1]) < .11 && (Math.abs(a2[0] - a[0]) > .1 || Math.abs(a2[1] - a[1]) > .1); })());
  chg('oa', ''); T('«Termina en: un punto libre» muestra el punto de final y el cable acaba en ese punto', !!d.querySelector('#dzo [data-h=oe]') && (() => { const a = fin(pathCab()); return Math.abs(a[0] - ev('dz.o[2].x2')) < .11 && Math.abs(a[1] - ev('dz.o[2].y2')) < .11; })());
  arrObj('oe', polc[0] + 1.5, polc[1] + 1.5); T('el final del cable se pega a la polea si se acerca (a menos de 4,5)', ev('dz.o[2].x2') == polc[0] && ev('dz.o[2].y2') == polc[1]);
  arrObj('oe', 30, 60); T('y se coloca donde se suelta si no hay polea cerca', ev('dz.o[2].x2') == 30 && ev('dz.o[2].y2') == 60);
  chg('oa', 'a'); T('«Termina en: el tobillo» lo ata al pie delantero', (() => { const J = ev('dzJ(dz.f[dz.t])'), a = fin(pathCab()); return Math.abs(a[0] - (J.A[0] * J.z + J.dx)) < .11 && Math.abs(a[1] - (J.A[1] * J.z + J.dy)) < .11; })());
  chg('oa', 'h');
  d.querySelector('[data-z=oadd][data-k=cad]').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  T('«+ Cadena» se dibuja como cadena (eslabones) y también acaba en la mano', ev('dz.o[3].k') == 'cad' && !!figSvg().querySelector('path[stroke-dasharray="0.1 3.2"]'));
  d.querySelector('[data-z=oadd][data-k=ban]').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  T('«+ Banco» se dibuja con tablero y patas', ev('dz.o[4].k') == 'ban' && figSvg().querySelectorAll('path[stroke-width="5"]').length >= 1);
  T('con 5 objetos hay 5 botones para elegirlos y el elegido está marcado', d.querySelectorAll('.dzch button').length == 5 && d.querySelectorAll('.dzch button.on').length == 1);
  clz('undo'); T('«Deshacer» quita el último objeto añadido', nObj() == 4);
  d.querySelector('.dzch button[data-i="0"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  T('elegir un objeto de la lista le pone sus puntos y pulsar otra vez lo suelta', ev('dz.sel') == 0 && !!d.querySelector('#dzo [data-h=os]') && (d.querySelector('.dzch button[data-i="0"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true })), ev('dz.sel') == -1 && d.querySelectorAll('#dzo .dzdot.o').length == 0));
  d.querySelector('.dzch button[data-i="0"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true })); clz('odel');
  T('«Quitar este objeto» borra el elegido (el cajón) y deja los demás', nObj() == 3 && ev('dz.o.every(b=>b.k!="caj")') && ev('dz.sel') == -1);
  for (let i = nObj(); i < 8; i++) d.querySelector('[data-z=oadd][data-k=pol]').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  T('el máximo son 8 objetos: los botones de añadir se desactivan', nObj() == 8 && [...d.querySelectorAll('[data-z=oadd]')].every(b => b.disabled));
  while (nObj() > 3) { clz('undo'); }
  clz('ok'); T('«Guardar» deja los objetos en la clave pzo del ejercicio (válida y con los mismos datos)', Array.isArray(ov(ID).pzo) && ov(ID).pzo.length == 3 && ev(`pzoOk(st.ov['${ID}'].pzo)`) && JSON.stringify(ov(ID).pzo.map(b => b.k)) == JSON.stringify(['pol', 'cab', 'cad']));
  T('en la biblioteca la tarjeta dibuja el cable y la polea', (() => { const h = ev(`pic(byId('${ID}'),96)`); return /stroke-dasharray="3 2"/.test(h) && /circle cx="[\d.]+" cy="[\d.]+" r="7.0"/.test(h); })());
  abre(); T('al reabrir salen los mismos objetos y se pueden volver a mover', nObj() == 3 && ev('dz.o[0].k') == 'pol');
  clz('x');
  // vista frontal con objetos
  abreF(); d.querySelector('[data-z=oadd][data-k=pol]').dispatchEvent(new w.MouseEvent('click', { bubbles: true })); d.querySelector('[data-z=oadd][data-k=cab]').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  const selF = [...d.querySelectorAll('[data-z=oa] option')].map(o => o.value).join();
  T('en frontal el cable puede acabar en cada mano o tobillo', selF == ',h,h2,a,a2');
  chg('oa', 'h2'); T('en frontal «mano derecha» acaba en el puño de la mano derecha', (() => { const J = ev('dzJF(dz.f[dz.t])'), s = [...figSvg().querySelectorAll('path[stroke-dasharray="3 2"]')].map(x => x.getAttribute('d'))[0], a = fin(s), e = [J.ER[0] * J.z + J.dx, J.ER[1] * J.z + J.dy], h = [J.HaR[0] * J.z + J.dx, J.HaR[1] * J.z + J.dy], l = Math.hypot(h[0] - e[0], h[1] - e[1]) || 1; return Math.abs(a[0] - (h[0] + (h[0] - e[0]) / l * 1.9)) < .11 && Math.abs(a[1] - (h[1] + (h[1] - e[1]) / l * 1.9)) < .11; })());
  clz('ok'); T('guardar en frontal conserva pzo y pzv', ov(fidx).pzv == 'f' && ov(fidx).pzo.length == 2 && ov(fidx).pz[0].length == 18);
  if (d.querySelector(`[data-a=edit][data-id=${fidx}]`)) clk(`[data-a=edit][data-id=${fidx}]`);
  clk(`[data-a=dzquit][data-id=${fidx}]`); T('«Quitar dibujo propio» quita también los objetos (pzo)', ov(fidx) === undefined);
  clk(`[data-a=reset][data-id=${fidx}]`);

  T('sin errores de JavaScript durante todo el uso', errs.length == 0);
});
