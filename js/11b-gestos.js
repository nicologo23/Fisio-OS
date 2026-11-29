// Gestos de deslizar con el dedo (iPhone/iPad). Solo lee el estado y pulsa los mismos botones de siempre (no cambia datos).
// El gesto depende de DÓNDE empieza el dedo (zonas, ver gsZona):
//  · 'main'  (cabecera con el nombre, título de la pantalla, listas, Hoy, Grupos): cambia de pantalla principal en el orden de la barra inferior: Hoy · Pacientes · Fisioterapia · Grupos.
//  · 'sub'   (subpestañas y contenido de la ficha del paciente): cambia de subpestaña (Resumen · Clínica · Ejercicio · Progreso · Salto); a la derecha en la primera = volver a la lista (móvil)
//            o mostrarla si estaba minimizada (pantalla ancha).
//  · 'det'   (detalle de una lesión en Fisioterapia): a la derecha = volver a la lista de lesiones (móvil) o mostrarla (pantalla ancha).
//  · 'borde' (pantalla ancha, franja (56 px por fuera y 40 px por dentro del panel de la ficha) entre la barra lateral/lista y la ficha): a la derecha con la lista minimizada = mostrarla; a la izquierda con la lista visible = minimizarla.
// Seguridad (para no cambiar de pantalla por accidente): solo con un dedo, claramente horizontal, rápido y largo; no empieza a menos de 28 px de los bordes de la pantalla (lo usa iOS);
// no se activa si se está escribiendo (campo con el cursor, o menos de 0,9 s después de cerrarlo), con texto seleccionado, con paneles de edición abiertos,
// arrastrando ejercicios, ni si el dedo empieza sobre un deslizador, vídeo, gráfico, dibujo del cuerpo, tabla con scroll lateral o elemento con data-noswipe.
const GS_MIN=80, GS_BORDE=28, GS_RATIO=2.5, GS_MAX_MS=700, GS_ESPERA=900, GS_ANCHO=1000, GS_BANDA=56, GS_BANDA_IN=40;
const GS_TABS=['hoy','cli','fis','grp'];   // pantallas principales (orden de la barra inferior)
let GS={x:0,y:0,t:0,ok:false,zona:''}, gsBlur=0;
// ¿Es un deslizamiento claro? (dx, dy en píxeles; ms de duración)
const gsEsDeslizar=(dx,dy,ms)=>Math.abs(dx)>=GS_MIN&&Math.abs(dx)>=GS_RATIO*Math.abs(dy)&&ms>=0&&ms<=GS_MAX_MS;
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
 if(!t||!t.closest||!t.closest('#content'))return '';
 const split=document.querySelector('#app .split'),pr=split&&split.querySelector('.pane-r');
 if((tab=='cli'||tab=='fis')&&pr&&(window.innerWidth||0)>=GS_ANCHO){
  const r=pr.getBoundingClientRect();
  if(x>=r.left-GS_BANDA&&x<=r.left+GS_BANDA_IN)return 'borde'}
 if(t.closest('#top,#pcab,.dh'))return 'main';
 if(pr&&t.closest('.pane-r')){if(tab=='cli'&&cc())return 'sub';if(tab=='fis')return 'det'}
 return 'main'}
// ¿Está la app en un estado en el que se puede deslizar?
function gsPuede(){
 if(GS_TABS.indexOf(tab)<0)return false;
 if(masOn||document.body.classList.contains('arrastrando-ya'))return false;
 if(gsCampo(document.activeElement)||Date.now()-gsBlur<GS_ESPERA)return false;
 try{if(String(window.getSelection())!='')return false}catch(e){}
 if(tab=='cli'&&(pedit||pnewOn||aed))return false;
 if(tab=='fis'&&fe)return false;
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
  // iPhone/iPad vertical con la ficha de un paciente abierta: a la derecha primero vuelve a la lista de pacientes; si se repite, va a la pantalla anterior (Hoy)
  if(dir<0&&tab=='cli'&&!ancho&&pdet&&cc())return gsClic('[data-a=pback]');
  // igual en Fisioterapia: con una lesión abierta (móvil/iPad vertical), a la derecha primero vuelve a la lista de lesiones
  if(dir<0&&tab=='fis'&&!ancho&&fcase())return gsClic('[data-a=fback]');
  return gsMain(dir)}
 if(zona=='borde'){
  const col=tab=='cli'?pcol:fcol,b=tab=='cli'?'[data-a=ptog]':'[data-a=ftog]';
  return (dir<0&&col)||(dir>0&&!col)?gsClic(b):false}
 if(zona=='sub'){
  if(!cc())return false;
  if(!ancho&&!pdet)return false;
  const i=PTABS.findIndex(x=>x[0]==ptab);
  if(dir>0)return i>=0&&i<PTABS.length-1?gsClic('[data-a=ptab][data-v="'+PTABS[i+1][0]+'"]'):false;
  if(i>0)return gsClic('[data-a=ptab][data-v="'+PTABS[i-1][0]+'"]');
  return ancho?(pcol?gsClic('[data-a=ptog]'):false):gsClic('[data-a=pback]')}
 if(zona=='det'){
  if(dir>0||!st.fcase)return false;
  return ancho?(fcol?gsClic('[data-a=ftog]'):false):gsClic('[data-a=fback]')}
 return false}
// Transición. Con «View Transitions» (Safari/iOS recientes, Chrome) el navegador desliza y funde la pantalla saliente y la entrante a la vez (más fluido);
// si no existen, desplazamiento simple del contenido nuevo (.gsl/.gsr panel derecho, .gml/.gmr pantalla entera). Con «reducir movimiento» no hay animación.
const gsReducido=()=>!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
function gsAnim(dir,zona){const a=document.getElementById('app');if(!a||gsReducido())return;
 const k=zona=='main'?'gm':'gs',cl=k+(dir>0?'l':'r');
 a.classList.remove('gsl','gsr','gml','gmr');void a.offsetWidth;a.classList.add(cl);setTimeout(()=>a.classList.remove(cl),300)}
// Hace la acción del gesto con la mejor transición disponible. Devuelve true si hizo algo.
function gsEjecutar(dir,zona){
 gsSeco=true;gsUlt='';let ok=false;try{ok=gsAccion(dir,zona)}finally{gsSeco=false}
 if(!ok)return false;                                   // nada que hacer: no se anima
 // Qué se desliza: la pantalla entera (cambio de pantalla o volver a una lista), solo el contenido de la ficha (subpestañas) o nada (mostrar/ocultar la lista)
 const k=/ptab/.test(gsUlt)?'sub':/ptog|ftog/.test(gsUlt)?'':'main',a=document.getElementById('app');
 if(!k||zona=='borde'||!a||gsReducido()){gsAccion(dir,zona);return true}
 if(typeof document.startViewTransition=='function'){
  const h=document.documentElement,fin=()=>{a.classList.remove('gsvt');h.removeAttribute('data-gs');h.removeAttribute('data-gsz')};
  a.classList.add('gsvt');h.setAttribute('data-gs',dir>0?'l':'r');h.setAttribute('data-gsz',k);
  try{const v=document.startViewTransition(()=>{gsAccion(dir,zona)});
   if(v&&v.finished&&v.finished.then)v.finished.then(fin,fin);else fin()}
  catch(e){fin();gsAccion(dir,zona);gsAnim(dir,zona)}
  return true}
 gsAccion(dir,zona);gsAnim(dir,zona);return true}
document.addEventListener('touchstart',ev=>{
 GS.ok=false;if(!ev.touches||ev.touches.length!=1)return;
 const p=ev.touches[0],w=window.innerWidth||0;
 if(p.clientX<GS_BORDE||p.clientX>w-GS_BORDE)return;
 if(!gsPuede()||!gsOrigenOk(ev.target))return;
 const z=gsZona(ev.target,p.clientX);if(!z)return;
 GS.x=p.clientX;GS.y=p.clientY;GS.t=Date.now();GS.zona=z;GS.ok=true},{passive:true});
document.addEventListener('touchmove',ev=>{if(ev.touches&&ev.touches.length>1)GS.ok=false},{passive:true});
document.addEventListener('touchcancel',()=>{GS.ok=false},{passive:true});
document.addEventListener('touchend',ev=>{
 if(!GS.ok)return;GS.ok=false;
 const p=ev.changedTouches&&ev.changedTouches[0];if(!p)return;
 const dx=p.clientX-GS.x,dy=p.clientY-GS.y,z=GS.zona;
 if(!gsEsDeslizar(dx,dy,Date.now()-GS.t)||!gsPuede())return;
 gsEjecutar(dx<0?1:-1,z)},{passive:true});
document.addEventListener('focusout',ev=>{if(gsCampo(ev.target))gsBlur=Date.now()});
