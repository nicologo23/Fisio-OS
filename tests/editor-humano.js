// Editor de dibujo propio: el muñeco se comporta como un cuerpo humano (PR 6A, 24/12/2026).
// Límites de articulaciones (rodilla, codo, cadera, hombro, cuello) en la vista lateral, rama natural de la rodilla/codo al arrastrar manos y tobillos,
// pie siempre posible (y «Pie automático»), materiales nuevos, una sola postura y vista frontal sin límites.
const { open } = require('./lib.js');
const H = open({ wait: 900 });
H.run(async ({ w, d, clk, set, tab, T, errs }) => {
  const ev = c => w.eval(c);
  const ID = 's33';   // Sentadilla búlgara (2 posturas, lateral)
  const abre = () => { tab('lib'); set('#q', 'Sentadilla búlgara'); if (d.querySelector(`[data-a=edit][data-id=${ID}]`)) clk(`[data-a=edit][data-id=${ID}]`); return clk(`[data-a=dzopen][data-id=${ID}]`); };
  const Z = a => d.querySelector(`#dz [data-z=${a}]`);
  const clz = a => { const b = Z(a); if (!b) { console.log('  (no existe data-z=' + a + ')'); return false; } b.dispatchEvent(new w.MouseEvent('click', { bubbles: true })); return true; };
  const chg = (a, v) => { const e = Z(a); if (e.type == 'checkbox') e.checked = v; else e.value = v; e.dispatchEvent(new w.Event('change', { bubbles: true })); };
  const R = Math.PI / 180;

  // ---- 1. Límites y función de acotar (con el editor cerrado: sin «ajustar a 5°») ----
  T('límites humanos del editor: rodilla −5…170, codo −5…180, cadera −45…175, hombro −100…210, cuello ±70', JSON.stringify(ev('DZ_L')) == JSON.stringify({ k: [-5, 170], e: [-5, 180], h: [-45, 175], s: [-100, 210], c: [-70, 70] }));
  const ac = (a, b, s, lo, hi) => ev(`dzAcota(${a},${b},${s},${lo},${hi})`);
  T('dzAcota: dentro del límite no toca nada; fuera lo lleva al tope más cercano', ac(100, 0, 1, -5, 170) == 100 && ac(175, 0, 1, -5, 170) == 170 && ac(-20, 0, 1, -5, 170) == -5 && ac(-175, 0, -1, -5, 170) == -170);
  T('dzAcota: los ángulos equivalentes (190 ≡ −170) y la zona prohibida se resuelven hacia el tope más cercano', ac(190, 0, 1, -5, 170) == 170 && ac(-170, 0, 1, -5, 170) == 170 && ac(200, 0, 1, -5, 170) == 170 && ac(300, 0, 1, -5, 170) == -5);
  const ventana = (x, lo, hi) => { const m = (lo + hi + 360) / 2; let y = x; while (y > m) y -= 360; while (y <= m - 360) y += 360; return y; };
  let mal = 0, rs = 99; const rnd = () => (rs = (rs * 1664525 + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < 600; i++) { const a = Math.round(rnd() * 720 - 360), b = Math.round(rnd() * 360 - 180), s = rnd() < .5 ? -1 : 1, [lo, hi] = [[-5, 170], [-5, 180], [-45, 175], [-100, 210], [-70, 70]][i % 5], c = ac(a, b, s, lo, hi), y = ventana(s * (c - b), lo, hi); if (!(y >= lo - 1e-9 && y <= hi + 1e-9)) mal++; }
  T('dzAcota: 600 ángulos al azar acaban siempre dentro del límite (en cualquier signo, base y ventana)', mal == 0);

  // ---- 2. Cinemática inversa con la rama natural ----
  const sg = r => Math.sin((r[0] - r[1]) * R), tip = (r, l1, l2) => [Math.sin(r[0] * R) * l1 + Math.sin(r[1] * R) * l2, Math.cos(r[0] * R) * l1 + Math.cos(r[1] * R) * l2];
  const a1 = ev('pzIK([0,0],[10,30],22,22,0,1)'), a2 = ev('pzIK([0,0],[10,30],22,22,0,-1)'), a0 = ev('pzIK([0,0],[10,30],22,22,0)');
  T('pzIK: con la misma meta, nat=+1 y nat=−1 eligen cada una su rama (la articulación se dobla hacia un lado o hacia el otro) y las dos llegan al objetivo', sg(a1) >= -.02 && sg(a2) <= .02 && a1[0] != a2[0] && [a1, a2].every(r => Math.hypot(tip(r, 22, 22)[0] - 10, tip(r, 22, 22)[1] - 30) < 1.2));
  const c1 = ev('pzIK([0,0],[10,30],22,22,-100)'), c2 = ev('pzIK([0,0],[10,30],22,22,100)');
  T('pzIK: sin rama natural (nat=0 o sin pasarla) elige la rama más cercana al ángulo actual, como siempre: dos posturas de partida opuestas dan las dos ramas', JSON.stringify(a0) == JSON.stringify(ev('pzIK([0,0],[10,30],22,22,0,0)')) && c1[0] != c2[0] && [c1, c2].every(r => Math.hypot(tip(r, 22, 22)[0] - 10, tip(r, 22, 22)[1] - 30) < 1.2));

  // ---- 3. Las 163+ posturas base cumplen los límites (se comprueba con la dirección en que mira cada una) ----
  const aud = ev(`(()=>{const out=[],L=DZ_L,win=(x,lo,hi)=>{const m=(lo+hi+360)/2;let y=x;while(y>m)y-=360;while(y<=m-360)y+=360;return y};let n=0;
    for(const k of Object.keys(PO)){const F=PO[k].map(pzNorm),fc=silFace(F);F.forEach((q,i)=>{n++;const[t,ua,fa,th,sh,t2,s2,fo,lf,bx,hd]=q,m=[['k1',win(fc*(th-sh),...L.k),L.k],['k2',win(fc*(t2-s2),...L.k),L.k],['e',win(fc*(fa-ua),...L.e),L.e],['h1',win(fc*(th+t),...L.h),L.h],['h2',win(fc*(t2+t),...L.h),L.h],['s',win(fc*(ua+t),...L.s),L.s],['c',fc*hd,L.c]];
      for(const[j,v,r]of m)if(v<r[0]||v>r[1])out.push(k+'['+i+'] '+j+' '+Math.round(v))})}return{n,out}})()`);
  T('todas las posturas base del dibujo lateral (' + aud.n + ' fotogramas) cumplen los límites de rodilla, codo, cadera, hombro y cuello' + (aud.out.length ? ' — ' + aud.out.slice(0, 4).join(' | ') : ''), aud.n > 200 && aud.out.length == 0);

  // ---- 4. Editor abierto ----
  abre();
  T('el editor se abre sobre la sentadilla búlgara (lateral, 2 posturas)', !!d.getElementById('dz') && ev('dz.v') == 'l' && ev('dz.two') === true);
  T('dzFr(): con dos posturas son las dos; con una sola, solo la primera (el muñeco mira siempre hacia donde dice la postura visible)', ev('dzFr().length') == 2 && (() => { ev('dz.two=false'); const n = ev('dzFr().length'), mismo = ev('dzFr()[0]===dz.f[0]'); ev('dz.two=true'); return n == 1 && mismo; })());
  // «Ajustar a 5°»: el ángulo corregido también es múltiplo de 5 y sigue dentro del tope
  ev('dz.snap=true'); let malS = 0;
  for (let i = 0; i < 400; i++) { const a = Math.round(rnd() * 720 - 360), b = Math.round((rnd() * 360 - 180) * 10) / 10, s = rnd() < .5 ? -1 : 1, [lo, hi] = [[-5, 170], [-5, 180], [-45, 175], [-100, 210], [-70, 70]][i % 5], c = ac(a, b, s, lo, hi); if (!(ventana(s * (c - b), lo, hi) >= lo - 1e-9 && ventana(s * (c - b), lo, hi) <= hi + 1e-9)) malS++; if (c != a && Math.abs(c % 5) > 1e-9) malS++; }
  T('dzAcota con «Ajustar a 5°»: el ángulo corregido es múltiplo de 5 y queda dentro del tope (400 casos al azar)', malS == 0);

  // ---- 5. Arrastres: ninguna combinación saca al muñeco del cuerpo humano ----
  const est = ev(`(()=>{
    const L=DZ_L,win=(x,lo,hi)=>{const m=(lo+hi+360)/2;let y=x;while(y>m)y-=360;while(y<=m-360)y+=360;return y};
    const keys=Object.keys(PO),hs=['S','Hd','El','Ha','K','A','K2','A2','T','P'];let n=0,nan=0,libres=0,comprob=0,viol=[];
    const EX={Hd:'',El:'e',Ha:'e',K:'k1',A:'k1',K2:'k2',A2:'k2',P:'k1k2'},CAD={Hd:['c'],El:['s','e'],Ha:['s','e'],K:['h1','k1'],A:['h1','k1'],K2:['h2','k2'],A2:['h2','k2'],P:['h1','h2','k1','k2'],S:[],T:[]};
    const RG={k1:L.k,k2:L.k,e:L.e,h1:L.h,h2:L.h,s:L.s,c:L.c};
    const rnd=(()=>{let s=777;return()=>(s=(s*1664525+1013904223)>>>0)/4294967296})();
    const med=q=>{const fc=silFace([q]),[t,ua,fa,th,sh,t2,s2,fo,lf,bx,hd]=q;return{k1:win(fc*(th-sh),...L.k),k2:win(fc*(t2-s2),...L.k),e:win(fc*(fa-ua),...L.e),h1:win(fc*(th+t),...L.h),h2:win(fc*(t2+t),...L.h),s:win(fc*(ua+t),...L.s),c:fc*hd}};
    for(const k of keys){const fr=PO[k][0];for(const h of hs){for(let i=0;i<4;i++){
      dz.v='l';dz.two=false;dz.t=0;dz.snap=rnd()<.5;dz.f=[pzNorm(fr).slice(),pzNorm(fr).slice()];dz.o=[];
      const p=dz.f[0];dz.tr=dzJ(p);dz.drag=h;if(h=='P'){const J=dz.tr,sc=q=>[q[0]*J.z+J.dx,q[1]*J.z+J.dy];dz.fix=[sc(J.A),sc(J.A2)]}
      const u=5+rnd()*90,v=5+rnd()*90,C=h in EX?dzCara(EX[h]):{libre:false};dzMover(h,u,v);n++;
      const q=dz.f[0];if(!q.every(x=>Number.isFinite(x))){nan++;continue}
      if(C.libre){libres++;continue}
      comprob++;const m=med(q),bad=[];for(const j of CAD[h]){const r=RG[j];if(m[j]<r[0]-.6||m[j]>r[1]+.6)bad.push(j+':'+Math.round(m[j]))}
      if(bad.length)viol.push(k+' '+h+' ('+u.toFixed(0)+','+v.toFixed(0)+') '+bad.join(' '))}}}
    dz.drag=null;return{n,nan,libres,comprob,viol:viol.length,muestra:viol.slice(0,5)}})()`);
  T('arrastrar cada punto del muñeco (' + est.n + ' arrastres: todas las posturas × 10 puntos × posiciones al azar) nunca da NaN' + (est.nan ? ' — ' + est.nan : ''), est.nan == 0 && est.n > 5000);
  T('y deja siempre las articulaciones de la cadena que se mueve dentro del límite humano (' + est.comprob + ' comprobados, ' + est.libres + ' tumbado «libre» sin doblez que decida)' + (est.viol ? ' — ' + est.muestra.join(' | ') : ''), est.viol == 0 && est.comprob > 4000);

  // Con el muñeco tumbado y sin ningún doblez, el primer doblez decide hacia dónde mira: no se limita nada (si no, no habría forma de empezar)
  const cara = (p, ex) => ev(`(()=>{dz.v='l';dz.two=false;dz.t=0;dz.f=[pzNorm(${JSON.stringify(p)}).slice(),pzNorm(${JSON.stringify(p)}).slice()];const c=dzCara(${JSON.stringify(ex)});return{fc:c.fc,libre:c.libre,act:c.act}})()`);
  const cDePie = cara([0, 10, 10, 0, 0], 'k1'), cTumbado = cara([-90, 10, 10, 0, 0], 'k1'), cTumbadoDoblado = cara([-90, 10, 10, 0, 0, 80, -20], 'k1');
  T('dzCara: de pie mira a la derecha y no es «libre»; tumbado y recto sí es libre; tumbado con la OTRA rodilla doblada ya no (ese doblez decide hacia dónde mira; la articulación que se arrastra no cuenta)', cDePie.fc == 1 && !cDePie.libre && cTumbado.libre && !cTumbadoDoblado.libre);
  ev('dz.f=[pzNorm([0,10,10,0,0]).slice(),pzNorm([0,10,10,0,0]).slice()];dz.two=true;dz.snap=true;dz.h=[];dz.sucio=false;dzRender()');

  // Arrastres concretos que ya fallaron: rodilla hacia atrás, tobillo muy atrás, mano hacia atrás
  const arr = (h, u, v) => ev(`(()=>{const p=dz.f[dz.t];dz.tr=dzJ(p);dz.drag='${h}';if('${h}'=='P'){const J=dz.tr,sc=q=>[q[0]*J.z+J.dx,q[1]*J.z+J.dy];dz.fix=[sc(J.A),sc(J.A2)]}dzMover('${h}',${u},${v});dz.drag=null;return dz.f[dz.t].slice()})()`);
  const pt = h => ev(`(()=>{const J=dzJ(dz.f[dz.t]),q='${h}'=='P'?J.H:J['${h}'];return[q[0]*J.z+J.dx,q[1]*J.z+J.dy]})()`);
  const de = () => ev('dz.f[0]=pzNorm([0,10,10,0,0]).slice();dz.snap=false;0');
  de(); let p = pt('K'); let n = arr('K', p[0] - 12, p[1] - 4);
  T('una rodilla no se dobla hacia atrás: llevarla detrás de la cadera la deja en el límite (rodilla ≥ −5°)', ev('silFace([dz.f[0]])') == 1 && (n[3] - n[4]) >= -5.6);
  de(); p = pt('A'); n = arr('A', p[0] + 16, p[1]);
  T('zancada: tobillo delante → cadera y rodilla dentro de los límites y el muñeco sigue mirando a la derecha', ev('silFace([dz.f[0]])') == 1 && (n[3] + n[0]) <= 175.6 && (n[3] - n[4]) >= -5.6 && (n[3] - n[4]) <= 170.6);
  de(); p = pt('Ha'); n = arr('Ha', p[0] - 6, p[1] - 8);
  T('la mano hacia atrás-arriba no dobla el codo al revés (codo ≥ −5°)', (n[2] - n[1]) >= -5.6 && (n[2] - n[1]) <= 180.6);
  de(); p = pt('A2'); n = arr('A2', p[0] - 25, p[1] - 8);
  T('pierna entera hacia atrás: la cadera no pasa de su extensión máxima (−45°)', (n[5] + n[0]) >= -45.6 && (n[5] + n[0]) <= 175.6);

  // ---- 6. El pie ----
  const phi = (sh, fc, a) => { const c = fc < 0 ? -1 : 1, sn = Math.sin(sh * R), cs = Math.cos(sh * R), nn = [c * cs, -c * sn], nd = [-sn, -cs], f = [Math.sin(a * R), Math.cos(a * R)]; let r = Math.atan2(f[0] * nd[0] + f[1] * nd[1], f[0] * nn[0] + f[1] * nn[1]) / R; while (r > 180) r -= 360; while (r <= -180) r += 360; return r; };
  de(); p = pt('A'); n = arr('T', p[0] - 9, p[1] - 3);
  T('llevar la punta del pie hacia atrás y arriba (contra la espinilla) la corrige a un ángulo de tobillo posible (−95…+50°)', (() => { const f = phi(n[4], 1, n[7]); return f >= -95.01 && f <= 50.01; })());
  de(); p = pt('A'); n = arr('T', p[0] + 8, p[1] + 4);
  T('una punta de pie ya posible se respeta tal cual (hacia delante y abajo)', Math.abs(n[7] - Math.round(Math.atan2(8, 4) / R)) <= 1.01 || Math.abs(n[7] - Math.round(Math.atan2(8, 4) / R / 5) * 5) <= 1.01);
  ev('dz.f[0][7]=200;dz.h=[];dzRender()');
  T('«Pie automático» está en el editor lateral', !!Z('fauto'));
  const hAntes = ev('dz.h.length'); clz('fauto');
  T('«Pie automático» devuelve el pie a la posición de siempre (90) en la postura actual y se puede deshacer', ev('dz.f[0][7]') == 90 && ev('dz.h.length') == hAntes + 1 && (clz('undo'), ev('dz.f[0][7]') == 200));
  ev('dz.f[0][7]=90;dz.h=[];dzRender()'); const h1 = ev('dz.h.length'); clz('fauto');
  T('«Pie automático» no hace nada (ni ensucia el historial) si el pie ya está automático', ev('dz.h.length') == h1);

  // ---- 7. Materiales nuevos ----
  const mats = ev('PZ_MAT.map(m=>m[0])');
  T('la lista de materiales conserva los 8 de siempre en su sitio (0–7) y añade manos sobre cajón, espalda en banco, pelota bajo las piernas y pies en correas', mats.length == 12 && mats[0] == 'Sin material' && mats[1] == 'De pie sobre un cajón' && mats[7] == 'En el aire (salto)' && /Manos sobre un cajón/.test(mats[8]) && /Espalda apoyada/.test(mats[9]) && /Pelota/.test(mats[10]) && /correas/.test(mats[11]));
  const bxs = [[8, 11], [9, 12], [10, 13], [11, 14]], htm = () => d.getElementById('dz').innerHTML;
  const vistos = bxs.map(([i, b]) => { chg('mat', String(i)); return [ev('dz.f[0][9]'), ev('dz.f[0][8]'), htm()]; });
  T('elegir cada material nuevo pone su código de caja en la postura (11, 12, 13, 14) con altura 0', vistos.every((v, i) => v[0] == bxs[i][1] && v[1] == 0));
  T('la pelota (13) y las correas (14) se dibujan en la vista previa del editor', /stroke-width="2.5"[^>]*opacity=".4"/.test(vistos[2][2]) && /stroke-width="1.1" opacity=".55"/.test(vistos[3][2]));
  chg('mat', '0');

  // ---- 8. Una sola postura y vista frontal ----
  ev('dz.f=[pzNorm([0,10,10,0,0]).slice(),pzNorm([-90,10,10,0,0]).slice()];dz.two=true;dzRender()');
  const dos = ev('silFace(dzFr())'); ev('dz.two=false;dzRender()');
  T('con «una sola postura» el muñeco se orienta solo con esa postura (la oculta no influye)', ev('silFace(dzFr())') == 1 && ev('dzFr().length') == 1 && (dos == 1 || dos == -1));
  clz('vf');
  T('la vista frontal se abre sin límites laterales (no hay botón de pie automático)', ev('dz.v') == 'f' && !Z('fauto'));
  ev('dz.f=[pzNormF([0,-6,-6,6,6,-3,-3,3,3]).slice(),pzNormF([0,-6,-6,6,6,-3,-3,3,3]).slice()];dz.two=false;dz.snap=false;dzRender()');
  const fr = ev(`(()=>{const p=dz.f[0];dz.tr=dzJF(p);const J=dz.tr;dz.drag='HaL';const tx=J.SL[0]*J.z+J.dx+30,ty=J.SL[1]*J.z+J.dy-4;dzMover('HaL',tx,ty);dz.drag=null;return dz.f[0].slice(0,3)})()`);
  T('en frontal el brazo llega donde se arrastra (sin tope): mano muy por encima del hombro y codo estirado', Number.isFinite(fr[1]) && Math.abs(fr[1] - fr[2]) < 25 && Math.abs(fr[1]) > 60);

  T('sin errores de JavaScript durante la prueba', errs.length === 0);
});
