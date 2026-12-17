// Gestos de deslizar con el dedo (iPhone/iPad). Solo lee el estado y pulsa los mismos botones de siempre (no cambia datos).
// El gesto depende de DÓNDE empieza el dedo (zonas, ver gsZona):
//  · 'main'  (cabecera con el nombre, título de la pantalla, listas, Hoy, Grupos): cambia de pantalla principal en el orden de la barra inferior: Hoy · Pacientes · Grupos.
//  · 'sub'   (subpestañas y contenido de la ficha del paciente): cambia de subpestaña (Resumen · Clínica · Ejercicio · Progreso · Salto); a la derecha en la primera = volver a la lista (móvil)
//            o mostrarla si estaba minimizada (pantalla ancha).
//  · 'det'   (lesión abierta dentro de la ficha, Pacientes → paciente → Clínica → lesión): a la derecha = volver a Clínica; a la izquierda no hace nada.
//  · 'borde' (pantalla ancha, franja (56 px por fuera y 40 px por dentro del panel de la ficha) entre la barra lateral/lista y la ficha): a la derecha con la lista minimizada = mostrarla; a la izquierda con la lista visible = minimizarla.
// El movimiento SIGUE AL DEDO: al empezar a arrastrar se prepara la pantalla vecina aparte (gsVecinoDOM: se pinta en un «taller» oculto, sin tocar la pantalla real ni el estado) y las dos
// se desplazan pegadas al dedo. Al soltar se completa (pasado el 25 % del ancho, máx. 100 px, o con un gesto rápido) o se vuelve atrás sin haber cambiado nada. Las listas de iPad se despliegan igual.
// Si se toca otra vez mientras se asienta, el gesto nuevo engancha desde donde se veía la pantalla (gsCoger / x0): se puede pasar rápido por varias pestañas. El indicador blanco de las subpestañas y el sombreado de la barra inferior son una píldora (gsPildora) que también sigue al dedo.
// Seguridad (para no cambiar de pantalla por accidente): solo con un dedo y claramente horizontal; no empieza a menos de 28 px de los bordes de la pantalla (lo usa iOS);
// no se activa si se está escribiendo (campo con el cursor, o menos de 0,9 s después de cerrarlo), con texto seleccionado, con paneles de edición abiertos,
// arrastrando ejercicios, ni si el dedo empieza sobre un deslizador, vídeo, gráfico, dibujo del cuerpo, tabla con scroll lateral o elemento con data-noswipe.
const GS_ARRANQUE=7, GS_RATIO=1.5, GS_VERT=10, GS_BORDE=28, GS_ESPERA=900, GS_ANCHO=1000, GS_BANDA=56, GS_BANDA_IN=40;
const GS_FRAC=0.25, GS_PX=100, GS_VEL=0.3, GS_FRENO=0.2;   // completar al pasar el 25 % del ancho (máximo 100 px), o con velocidad ≥ 0,3 px/ms (y ≥16 px); resistencia (20 %) cuando no hay pantalla al otro lado
const GS_OMEGA=7;                                   // rigidez del muelle con que se asienta la pantalla al soltar (1/s): menor = más lento y suave (7 ≈ 0,6 s la mayor parte del recorrido, ~1 s hasta quedar quieta); mayor = más rápido
let GS_T=1;                                         // factor de tiempo (2 = el doble de lento; 0 = sin animación, solo las pruebas; «reducir movimiento» de iOS NO lo anula a propósito)
const GS_TABS=['hoy','cli','grp'];   // pantallas principales (orden de la barra inferior)
let GS={tok:0,x:0,y:0,ok:false,zona:'',eng:false,busy:false,lados:{},pts:[],dx:0,x0:0,dc:0,carry:false,set:null,cur:0}, gsBlur=0;
// ¿Empieza un arrastre horizontal claro? (dx, dy en píxeles)
const gsEsArrastre=(dx,dy)=>Math.abs(dx)>=GS_ARRANQUE&&Math.abs(dx)>=GS_RATIO*Math.abs(dy);
const gsCampo=el=>!!(el&&el.closest&&el.closest('input:not([type=range]):not([type=checkbox]):not([type=radio]):not([type=button]),textarea,select,[contenteditable]'));
// ¿El dedo empieza en un sitio donde deslizar es seguro?
function gsOrigenOk(t){
 if(!t||!t.closest)return false;
 if(t.closest('input,textarea,select,[contenteditable],video,canvas,[data-grip],[data-noswipe],.sjtw,#sjr'))return false;
 if(t.closest('svg')&&!t.closest('button'))return false;
 for(let e=t;e&&e!==document.body&&e.nodeType==1;e=e.parentElement){
  const cs=getComputedStyle(e),ox=cs.overflowX;
  if((ox=='auto'||ox=='scroll')&&e.scrollWidth>e.clientWidth+2)return false}
 return true}
// Zona donde empieza el dedo ('' = ninguna: fuera del contenido, p. ej. sobre la barra de navegación)
function gsZona(t,x){
 if(!t||!t.closest)return '';
 if(!t.closest('#content')){   // fuera del contenido: el fondo de la pantalla (debajo de las tarjetas) sirve para deslizar; la barra de navegación y los paneles no
  if(t.closest('#nav,#tabbar,#mas,[data-noswipe]'))return '';
  return t===document.getElementById('shell')||t===document.body||t===document.documentElement?'main':''}
 const split=document.querySelector('#app .split'),pr=split&&split.querySelector('.pane-r');
 if(tab=='cli'&&pr&&(window.innerWidth||0)>=GS_ANCHO){
  const r=pr.getBoundingClientRect();
  if(x>=r.left-GS_BANDA&&x<=r.left+GS_BANDA_IN)return 'borde'}
 if(tab=='cli'&&ples&&pr&&t.closest('.pane-r'))return 'det';   // lesión abierta dentro de la ficha (incluida su barra «Volver a Clínica»)
 if(t.closest('#top,#pcab,.dh'))return 'main';
 if(pr&&t.closest('.pane-r')&&tab=='cli'&&cc())return 'sub'
 return 'main'}
// ¿Está la app en un estado en el que se puede deslizar?
function gsPuede(){
 if(GS_TABS.indexOf(tab)<0)return false;
 if(masOn||document.body.classList.contains('arrastrando-ya'))return false;
 if(gsCampo(document.activeElement)||Date.now()-gsBlur<GS_ESPERA)return false;
 try{if(String(window.getSelection())!='')return false}catch(e){}
 if(tab=='cli'&&(pedit||pnewOn||aed||(ples&&fe)))return false;
 return true}
let gsSeco=false,gsUlt='';   // true = solo comprobar si la acción se podría hacer, sin hacerla
const gsClic=sel=>{const b=document.querySelector(sel);if(!b)return false;gsUlt=sel;if(!gsSeco)b.click();return true};
// Pantalla principal anterior/siguiente (dir +1 = el dedo va hacia la izquierda = siguiente)
function gsMain(dir){const i=GS_TABS.indexOf(tab),j=i+(dir>0?1:-1);
 return i<0||j<0||j>=GS_TABS.length?false:gsClic('[data-a=tab][data-k="'+GS_TABS[j]+'"]')}
// dir: +1 = el dedo va hacia la izquierda (siguiente), -1 = hacia la derecha (anterior / atrás). Devuelve true si hizo algo.
function gsAccion(dir,zona){
 const ancho=(window.innerWidth||0)>=GS_ANCHO;
 if(zona=='main'){
  // con una lesión abierta dentro de la ficha: a la izquierda no hace nada (no se salta a otra pantalla principal) y a la derecha vuelve a Clínica (en cualquier ancho)
  if(dir>0&&tab=='cli'&&ples)return false;
  if(dir<0&&tab=='cli'&&ples&&cc())return gsClic(tstLesOn()?(tstOn?'[data-a=tstback]':'[data-a=tstlvol]'):'[data-a=fback]');   // «Realizar test» desde una lesión: test → lista de tests → lesión
  // dentro de una pantalla interna de Informes (Individuales, Colectivos, Comparativas, Gestionar grupos): a la derecha vuelve primero a la portada de Informes; ya en la portada, a Pacientes. A la izquierda no cambia nada (Informes es la última pantalla)
  if(dir<0&&tab=='grp'&&INF.v)return gsClic('[data-a=infvol]');
  // iPhone/iPad vertical con la ficha de un paciente abierta: a la derecha primero vuelve a la lista de pacientes; si se repite, va a la pantalla anterior (Hoy)
  if(dir<0&&tab=='cli'&&!ancho&&pdet&&cc())return gsClic('[data-a=pback]');
  return gsMain(dir)}
 if(zona=='borde'){
  const col=pcolEf();   // con una lesión abierta la lista de pacientes está oculta; la franja del borde la despliega y la vuelve a ocultar
  return (dir<0&&col)||(dir>0&&!col)?gsClic('[data-a=ptog]'):false}
 if(zona=='sub'){
  if(!cc()||ples)return false;
  if(!ancho&&!pdet)return false;
  if(ptab=='sal'&&tstOn)return dir<0?gsClic('[data-a=tstback]'):false;   // dentro de un test: a la derecha vuelve a la lista de tests; a la izquierda no hace nada
  const i=PTABS.findIndex(x=>x[0]==ptab);
  if(dir>0)return i>=0&&i<PTABS.length-1?gsClic('[data-a=ptab][data-v="'+PTABS[i+1][0]+'"]'):false;
  if(i>0)return gsClic('[data-a=ptab][data-v="'+PTABS[i-1][0]+'"]');
  return ancho?(pcol?gsClic('[data-a=ptog]'):false):gsClic('[data-a=pback]')}
 if(zona=='det'){
  if(dir>0||!ples)return false;
  return gsClic(tstLesOn()?(tstOn?'[data-a=tstback]':'[data-a=tstlvol]'):'[data-a=fback]')}   // dentro de una lesión: a la derecha = volver a Clínica
 return false}
// ---- Pantalla vecina y movimiento que sigue al dedo ----
// Estado de pantalla que pueden tocar las acciones de navegación (para dejarlo igual tras preparar la vecina)
const gsSnap=()=>({infv:INF.v,tstOn,tstLes,tab,pdet,pcol,ptab,pedit,ples,plv,pmedQ,hoyPick,showTxt,fsum,delArm,masOn,fcase:st.fcase,cc:st.cc,bt:document.body.dataset.tab});
function gsRest(s){INF.v=s.infv;tstOn=s.tstOn;tstLes=s.tstLes;tab=s.tab;pdet=s.pdet;pcol=s.pcol;ptab=s.ptab;pedit=s.pedit;ples=s.ples;plv=s.plv;pmedQ=s.pmedQ;hoyPick=s.hoyPick;showTxt=s.showTxt;fsum=s.fsum;delArm=s.delArm;masOn=s.masOn;st.fcase=s.fcase;st.cc=s.cc;if(s.bt===undefined)delete document.body.dataset.tab;else document.body.dataset.tab=s.bt}
// Pinta la pantalla que saldría al hacer la acción `sel` en un «taller» oculto (copia de la estructura de la página) y devuelve una copia lista para colocar
// al lado de la real. La pantalla real, las variables y la posición de scroll quedan intactas.
function gsVecinoDOM(sel,k){
 const sh=document.getElementById('shell'),tb=document.getElementById('tabbar'),ct=document.getElementById('content'),ms=document.getElementById('mas');
 if(!sh||!tb||!ct)return null;
 const sb=document.createElement('div');sb.id='gsbx';sb.style.display='none';sb.setAttribute('aria-hidden','true');
 sb.appendChild(sh.cloneNode(true));sb.appendChild(tb.cloneNode(true));if(ms)sb.appendChild(ms.cloneNode(true));
 document.body.insertBefore(sb,document.body.firstChild);          // primero en el documento: es lo que encuentran los $('#app'), $('#ttl'), etc. durante el pintado
 const snap=gsSnap(),sc=window.scrollTo;window.scrollTo=function(){};let n=null;
 try{
  const b=sb.querySelector(sel);if(!b)return null;b.click();
  if(k=='main'){
   n=ct.cloneNode(true);const a=sb.querySelector('#app'),na=n.querySelector('#app');if(!a||!na)return null;na.innerHTML=a.innerHTML;
   const h=sb.querySelector('#top'),nh=n.querySelector('#top');if(h&&nh)nh.innerHTML=h.innerHTML}
  else{const c=sb.querySelector('#ptabc'),rc=document.getElementById('ptabc');if(!c||!rc)return null;n=rc.cloneNode(false);n.innerHTML=c.innerHTML}
  n.querySelectorAll('.fab,[autofocus]').forEach(e=>e.classList.contains('fab')?e.remove():e.removeAttribute('autofocus'));
  n.setAttribute('inert','');n.setAttribute('aria-hidden','true');n.classList.add('gsn');return n}
 catch(e){return null}
 finally{gsRest(snap);window.scrollTo=sc;sb.remove()}}
// Asentado con un muelle amortiguado (sin rebote): parte de donde soltó el dedo y con la velocidad que llevaba (sin tirones) y se frena con suavidad hasta el destino.
// Posición a los t segundos: a0 = punto de partida, a1 = destino, v0 = velocidad inicial (px/s, positiva = hacia a1), w = rigidez.
function gsMuelle(a0,a1,v0,t,w){w=w||GS_OMEGA;const A=a0-a1,s=A<0?1:-1,m=Math.abs(A);
 const hacia=v0*s;                                   // velocidad hacia el destino (negativa = se aleja)
 v0=hacia>0?s*Math.min(hacia,0.9*w*m):-s*Math.min(-hacia,2*w*m);   // con tope: así nunca se pasa del destino
 return a1+(A+(v0+w*A)*t)*Math.exp(-w*t)}
const gsFrame=f=>typeof requestAnimationFrame=='function'?requestAnimationFrame(f):setTimeout(()=>f(performance.now()),16);
function gsAsentar(m,a0,a1,v0,fin){
 if(a0===a1||!(GS_T>0)){m.mover(a1);fin();return}   
 const w=GS_OMEGA/GS_T,t0=performance.now(),tk=GS.tok;
 (function paso(now){if(GS.tok!==tk)return;                   // un gesto nuevo ha cogido la pantalla: este asentado se para
  const t=Math.max(0,(now-t0)/1000),x=gsMuelle(a0,a1,v0,t,w);
  if(Math.abs(x-a1)<1.5||t>12/w){m.mover(a1);fin();return}
  GS.cur=x;m.mover(x);gsFrame(paso)})(t0)}
// Indicador que acompaña al dedo en una barra de pestañas: una píldora propia que se desliza entre la pestaña actual y la vecina.
//  · subpestañas de la ficha (.segc.ptabs): barra blanca;  · barra inferior (#tabbar, iPhone/iPad vertical) y menú lateral (#nav, ≥820 px; se mueve en vertical): sombreado de la pestaña activa, y los colores de las dos pestañas se mezclan.
// t = fracción del recorrido hacia la pestaña `dir` (0 = en su sitio, 1 = en la vecina; negativa = hacia el otro lado). Mientras se ve, la pestaña activa pierde su fondo (clase .gspl en la barra).
function gsPildora(dir,inf){
 inf=inf||{bar:'#app .segc.ptabs',bs:'button',tb:false};
 const bar=document.querySelector(inf.bar);if(!bar)return null;
 try{if(getComputedStyle(bar).display=='none')return null}catch(e){}
 const bs=[].slice.call(bar.querySelectorAll(inf.bs)),i=bs.findIndex(b=>b.classList.contains('on'));
 if(i<0||bs.length<2||i+dir<0||i+dir>=bs.length)return null;
 if(inf.key&&(bs[i+dir].dataset.k!==inf.key))return null;           // la pestaña vecina de la barra tiene que ser la que se va a abrir
 const el=document.createElement('i');el.className='gspill'+(inf.tb?' tb':'');el.style.display='none';bar.insertBefore(el,bar.firstChild);
 const pinta=p=>{if(inf.tb)[i-dir,i,i+dir].forEach(k=>{if(bs[k])bs[k].style.color='color-mix(in srgb,var(--ac) '+Math.round(100*Math.max(0,1-Math.abs(p-k)))+'%,var(--mut))'})},
  quita=()=>{if(inf.tb)bs.forEach(b=>{b.style.color='';gsSinEstilo(b)})};
 return{
  mover(t){const p=Math.max(0,Math.min(bs.length-1,i+dir*t)),k=Math.min(Math.floor(p),bs.length-2),f=p-k,b0=bs[k],b1=bs[k+1];
   const li=(a,b)=>a+(b-a)*f;el.style.width=li(b0.offsetWidth,b1.offsetWidth)+'px';
   el.style.transform='translate3d('+li(b0.offsetLeft,b1.offsetLeft)+'px,'+(inf.tb?li(b0.offsetTop,b1.offsetTop):0)+'px,0)';
   if(inf.tb)el.style.height=li(b0.offsetHeight,b1.offsetHeight)+'px'
   el.style.display='';bar.classList.add('gspl');pinta(p)},
  ocultar(){el.style.display='none';bar.classList.remove('gspl');quita()},
  quitar(){el.remove();bar.classList.remove('gspl');quita()}}}
// Barra de pestañas principales que se vea: la inferior (<820 px) o el menú lateral (≥820 px)
function gsPildoraBarra(dir,sel){const key=(/data-k="?(\w+)/.exec(sel)||[])[1];
 return gsPildora(dir,{bar:'#tabbar',bs:'button[data-a=tab]',tb:true,key})||gsPildora(dir,{bar:'#nav',bs:'.nv-main button[data-a=tab]',tb:true,key})}
const gsLadoDirecto=(dir,sel)=>({k:'directo',dir,sel,W:1,mover(){},frac:()=>0,reset(){},limpiar(){}});
const gsSinEstilo=e=>{if(e&&e.getAttribute&&e.getAttribute('style')==='')e.removeAttribute('style')};   // no dejar style="" suelto
const gsPx=el=>{const r=el&&el.getBoundingClientRect?el.getBoundingClientRect().width:0;return r||0};
// «Lado» = lo que pasa al arrastrar hacia una dirección. dir: +1 = dedo a la izquierda (siguiente), −1 = a la derecha (anterior / atrás).
// Cada lado sabe: mover(a) (a = píxeles arrastrados en su dirección), frac(a), reset(), limpiar(ok). El asentado final lo hace gsAsentar (muelle) llamando a mover(a).
function gsLadoSlide(dir,L,n,W,sel){
 const tr=x=>'translate3d('+x+'px,0,0)',m={k:'slide',dir,W,sel},pl=/ptab/.test(sel||'')?gsPildora(dir):(/data-a=tab/.test(sel||'')?gsPildoraBarra(dir,sel):null);
 m.mover=a=>{a=Math.max(-W,Math.min(W,a));n.style.display='';L.style.transform=tr(-dir*a);n.style.transform=tr(dir*(W-a));if(pl)pl.mover(a/W)};   // a < 0: la pantalla aún no ha vuelto a su sitio (gesto enganchado a mitad de otro)
 m.frac=a=>a/W;
 m.reset=()=>{L.style.transform='';n.style.display='none';if(pl)pl.ocultar()};
 m.limpiar=()=>{L.style.transform='';gsSinEstilo(L);n.remove();if(pl)pl.quitar()};
 n.style.display='none';return m}
function gsLadoFreno(dir,L){      // no hay pantalla de ese lado: el contenido se resiste un poco y vuelve
 const m={k:'freno',dir,W:1};
 m.mover=a=>{if(L)L.style.transform='translate3d('+(-dir*(a<0?a:Math.min(a*GS_FRENO,48)))+'px,0,0)'};
 m.frac=()=>0;m.reset=()=>{if(L)L.style.transform=''};
 m.limpiar=()=>{if(L){L.style.transform='';gsSinEstilo(L)}};return m}
function gsLadoLista(dir,sp,pl,mostrar){   // lista de pacientes/lesiones en pantalla ancha: su ancho sigue al dedo
 const m={k:'lista',dir,mostrar},gap=20;
 if(mostrar)sp.classList.remove('pcol');
 const W=gsPx(pl)||340;m.W=W;
 const pon=p=>{m.p=p;sp.style.gridTemplateColumns=(W*p)+'px minmax(0,1fr)';sp.style.columnGap=(gap*p)+'px'};
 sp.classList.add('gsdr');sp.style.setProperty('--gsw',W+'px');pon(mostrar?0:1);
 m.mover=a=>pon(mostrar?Math.min(1,a/W):Math.max(0,1-a/W));
 m.frac=a=>mostrar?Math.min(1,a/W):Math.min(1,a/W);
 m.reset=()=>pon(mostrar?0:1);
 m.limpiar=ok=>{const abierta=ok?mostrar:!mostrar;   // estado final de la lista
  if(sp.isConnected){sp.classList.toggle('pcol',!abierta);sp.classList.remove('gsdr');sp.style.gridTemplateColumns=sp.style.columnGap='';sp.style.removeProperty('--gsw');gsSinEstilo(sp)}};
 return m}
// Prepara lo que ocurre al arrastrar hacia `dir` desde la zona `zona`. null = no hay nada que hacer de ese lado.
function gsPrepara(dir,zona){
 gsSeco=true;gsUlt='';let ok=false;try{ok=gsAccion(dir,zona)}finally{gsSeco=false}
 const sel=gsUlt,ct=document.getElementById('content'),rc=document.getElementById('ptabc');
 const libre=zona=='main'?ct:zona=='sub'?rc:null;
 if(!ok){if(zona=='borde'||zona=='det'||!libre)return null;document.documentElement.classList.add('gsdrag');return gsLadoFreno(dir,libre)}
 if(/ptog/.test(sel)){
  const sp=document.querySelector('#app .split'),pl=sp&&sp.querySelector('.pane-l');if(!sp||!pl)return gsLadoDirecto(dir,sel);
  return gsLadoLista(dir,sp,pl,pcolEf())}
 const k=/ptab/.test(sel)?'sub':'main',L=k=='main'?ct:rc;
 if(!L)return gsLadoDirecto(dir,sel);
 const W=gsPx(L)||window.innerWidth||390,n=gsVecinoDOM(sel,k);
 if(!n)return gsLadoDirecto(dir,sel);
 document.documentElement.classList.add('gsdrag');
 if(k=='main'){const c=L.getBoundingClientRect();n.style.cssText+=';left:'+L.offsetLeft+'px;width:'+(c.width||W)+'px';L.after(n)}
 else{const pr=L.parentElement;pr.classList.add('gsclip');n.style.cssText+=';left:'+L.offsetLeft+'px;top:'+L.offsetTop+'px;width:'+(L.offsetWidth||W)+'px';L.after(n)}
 return gsLadoSlide(dir,L,n,W,sel)}
const gsLado=dir=>GS.lados[dir]!==undefined?GS.lados[dir]:(GS.lados[dir]=gsPrepara(dir,GS.zona));
// Deja todo como estaba y, si se completó, hace la acción de verdad (los mismos botones de siempre)
function gsFin(lado,ok,dir){
 Object.keys(GS.lados).forEach(d=>{const l=GS.lados[d];if(l)try{l.limpiar(l===lado&&ok)}catch(e){}});
 document.documentElement.classList.remove('gsdrag');
 document.querySelectorAll('.gsclip').forEach(e=>e.classList.remove('gsclip'));
 const z=GS.zona;GS.lados={};GS.eng=false;GS.busy=false;GS.ok=false;GS.set=null;GS.carry=false;GS.x0=0;
 if(ok)gsAccion(dir,z)}
// Un dedo nuevo mientras la pantalla aún se está asentando: se para el asentado, se termina de golpe (se hace el cambio si iba a completarse) y el gesto nuevo
// ENGANCHA desde donde se veía la pantalla (x0 = desplazamiento visible respecto a su sitio), sin saltos: así se puede pasar rápido por varias pestañas.
function gsCoger(){
 const s=GS.set,l=s.l;GS.tok++;let x0=0;                 // GS.tok: para el asentado y su seguro
 if(l.k=='slide'){const W=l.W,c=Math.max(-W,Math.min(W,GS.cur));x0=s.ok?s.dir*(W-c):-s.dir*c;x0=Math.max(-W,Math.min(W,x0))}
 gsFin(l,s.ok,s.dir);
 return{zona:s.zona,x0:Math.abs(x0)<1?0:x0}}
document.addEventListener('touchstart',ev=>{
 let s=null;
 if(GS.busy){
  if(!GS.set||!ev.touches||ev.touches.length!=1)return;
  const q=ev.touches[0],t=ev.target,w0=window.innerWidth||0;
  if(q.clientX<GS_BORDE||q.clientX>w0-GS_BORDE||!t||!t.closest||t.closest('#nav,#tabbar,#mas')||!gsOrigenOk(t))return;
  s=gsCoger()}
 GS.ok=false;GS.eng=false;if(!ev.touches||ev.touches.length!=1)return;
 const p=ev.touches[0],w=window.innerWidth||0;
 if(p.clientX<GS_BORDE||p.clientX>w-GS_BORDE)return;
 if(!gsPuede()||!gsOrigenOk(ev.target))return;
 const z=s?s.zona:gsZona(ev.target,p.clientX);if(!z)return;
 GS.x=p.clientX;GS.y=p.clientY;GS.zona=z;GS.ok=true;GS.lados={};GS.pts=[{x:p.clientX,t:Date.now()}];GS.dx=0;GS.x0=0;GS.carry=false;GS.dc=0;
 if(s&&s.x0){                                           // la pantalla ya va desplazada: se prepara el lado que se veía y se sigue desde ahí
  const dc=s.x0>0?-1:1,l=gsLado(dc);GS.dc=dc;
  if(l&&l.k=='slide'){GS.x0=s.x0;GS.carry=true;GS.eng=true;l.mover(Math.abs(s.x0))}
  else gsFin(null,false,dc)}
 if(s&&GS.ok&&ev.target&&ev.target.isConnected===false)gsSeguir(ev.target)},{passive:true});
function gsToqueMover(ev){
 if(!GS.ok||GS.busy)return;
 if(ev.touches&&ev.touches.length>1){if(GS.eng)gsSoltar(true);else GS.ok=false;return}
 const p=ev.touches&&ev.touches[0];if(!p)return;
 const dx=p.clientX-GS.x,dy=p.clientY-GS.y;
 if(!GS.eng){
  const ax=Math.abs(dx),ay=Math.abs(dy);
  if(gsEsArrastre(dx,dy)){if(!gsPuede()){GS.ok=false;return}GS.eng=true}      // claramente horizontal: es nuestro desde ya (7 px)
  else if(ay>=GS_VERT&&ay>ax){GS.ok=false;return}                              // claramente vertical: es un desplazamiento normal de la página
  else return}                                                                 // todavía ambiguo: se espera a ver hacia dónde va
 if(ev.cancelable)ev.preventDefault();                 // desde aquí el dedo es nuestro: la página no se desplaza
 GS.dx=dx;GS.pts.push({x:p.clientX,t:Date.now()});if(GS.pts.length>6)GS.pts.shift();
 const dir=GS.carry&&Math.abs(dx)<4?GS.dc:(dx<0?1:-1),l=gsLado(dir);          // enganchado: hasta 4 px el lado es el que ya se veía
 [1,-1].forEach(d=>{const o=GS.lados[d];if(o&&d!==dir)o.reset()});
 if(l)l.mover(-dir*(GS.x0+dx))}                                           // a = lo que la pantalla se ha movido hacia `dir` (con x0 = lo que ya traía)
document.addEventListener('touchmove',gsToqueMover,{passive:false});
const gsToqueCancel=()=>{if(GS.eng)gsSoltar(true);else GS.ok=false},gsToqueFin=()=>{if(GS.eng)gsSoltar(false);else GS.ok=false};
document.addEventListener('touchcancel',gsToqueCancel,{passive:true});
document.addEventListener('touchend',gsToqueFin,{passive:true});
// Al enganchar, la pantalla se vuelve a pintar dentro del propio touchstart y el elemento tocado puede desaparecer: el navegador sigue mandando los
// eventos del dedo a ESE elemento (ya fuera de la página, sin llegar al documento), así que se le escucha directamente hasta que termine el toque.
function gsSeguir(tg){
 const q=()=>{tg.removeEventListener('touchmove',gsToqueMover);tg.removeEventListener('touchend',f);tg.removeEventListener('touchcancel',c)},
  f=e=>{q();gsToqueFin(e)},c=e=>{q();gsToqueCancel(e)};
 tg.addEventListener('touchmove',gsToqueMover,{passive:false});tg.addEventListener('touchend',f,{passive:true});tg.addEventListener('touchcancel',c,{passive:true})}
// Suelta el dedo (o se interrumpe): decide si se completa o se vuelve atrás y termina el movimiento
function gsSoltar(cancelado){
 const dx=GS.dx,mov=!GS.carry||Math.abs(dx)>=4,dir=!mov?GS.dc:(dx<0?1:-1),l=GS.lados[dir]||null,a=-dir*(GS.x0+dx);GS.busy=true;
 if(!mov)cancelado=true;                                // enganchó y soltó sin mover el dedo: la pantalla vuelve a su sitio
 document.documentElement.classList.add('gsdrag');
 if(!l){gsFin(null,false,dir);return}
 if(l.k=='directo'){gsFin(null,a>=80&&!cancelado,dir);return}
 // velocidad en los últimos ~120 ms (px/ms, positiva = en el sentido del arrastre)
 const q=GS.pts,u=q[q.length-1];let o=q[0];for(let i=q.length-1;i>=0;i--){if(u.t-q[i].t>=60){o=q[i];break}}
 const v=u.t>o.t?(u.x-o.x)/(u.t-o.t)*(-dir):0;
 const umbral=Math.min(GS_FRAC*l.W,GS_PX),ok=!cancelado&&(l.k=='slide'||l.k=='lista')&&v>-GS_VEL&&(-dir*dx>=umbral||(v>=GS_VEL&&Math.abs(dx)>=16));   // el recorrido del DEDO cuenta como en un gesto nuevo (aunque la pantalla aún traiga desplazamiento)
 // se asienta desde donde está el dedo y con su velocidad (px/s en el sentido del arrastre; solo si va hacia el destino)
 const a0=l.k=='freno'?Math.min(a,48/GS_FRENO):a,a1=ok?l.W:0,v0=l.k=='freno'?0:(ok?Math.max(v,0):Math.min(v,0))*1000;
 const tok=++GS.tok;GS.set={l,ok,dir,zona:GS.zona};GS.cur=a0;gsAsentar(l,a0,a1,v0,()=>{if(GS.tok==tok)gsFin(l,ok,dir)});
 setTimeout(()=>{if(GS.busy&&GS.tok==tok){GS.tok++;gsFin(l,false,dir)}},3000)}   // seguro: si algo impide terminar, se vuelve atrás
document.addEventListener('focusout',ev=>{if(gsCampo(ev.target))gsBlur=Date.now()});
