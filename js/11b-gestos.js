// Gestos de deslizar con el dedo (iPhone/iPad). Solo lee el estado y pulsa los mismos botones de siempre (no cambia datos).
// Pantalla Pacientes: deslizar a la izquierda = siguiente pestaña de la ficha; a la derecha = anterior; a la derecha en la primera pestaña = volver a la lista (móvil)
// o mostrarla si estaba minimizada (pantalla ancha); a la izquierda sobre la propia lista (pantalla ancha) = minimizarla. Fisioterapia: lo mismo con la lista de lesiones.
// Seguridad (para no cambiar de pantalla por accidente): solo con un dedo, claramente horizontal, rápido y largo; no empieza en el borde de la pantalla (lo usa iOS);
// no se activa si se está escribiendo (campo con el cursor, o menos de 0,9 s después de cerrarlo), con texto seleccionado, con paneles de edición abiertos,
// arrastrando ejercicios, ni si el dedo empieza sobre un deslizador, vídeo, gráfico, dibujo del cuerpo, tabla con scroll lateral o elemento con data-noswipe.
const GS_MIN=80, GS_BORDE=28, GS_RATIO=2.5, GS_MAX_MS=700, GS_ESPERA=900, GS_ANCHO=1000;
let GS={x:0,y:0,t:0,ok:false,lista:false}, gsBlur=0;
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
// ¿Está la app en un estado en el que se puede cambiar de pestaña deslizando?
function gsPuede(){
 if(tab!='cli'&&tab!='fis')return false;
 if(masOn||document.body.classList.contains('arrastrando-ya'))return false;
 if(gsCampo(document.activeElement)||Date.now()-gsBlur<GS_ESPERA)return false;
 try{if(String(window.getSelection())!='')return false}catch(e){}
 if(tab=='cli'&&(pedit||pnewOn||aed))return false;
 if(tab=='fis'&&fe)return false;
 return true}
const gsClic=sel=>{const b=document.querySelector(sel);if(!b)return false;b.click();return true};
// dir: +1 = el dedo va hacia la izquierda (siguiente), -1 = hacia la derecha (anterior / atrás); lista = el dedo empezó sobre la lista de la izquierda.
// Devuelve true si hizo algo.
function gsAccion(dir,lista){
 const ancho=(window.innerWidth||0)>=GS_ANCHO;
 if(tab=='cli'){
  const c=cc();if(!c)return false;
  if(!ancho&&!pdet)return false;   // en móvil la lista ocupa toda la pantalla: nada que deslizar
  if(ancho&&dir>0&&lista&&!pcol)return gsClic('[data-a=ptog]');   // minimizar la lista
  const i=PTABS.findIndex(x=>x[0]==ptab);
  if(dir>0)return i>=0&&i<PTABS.length-1?gsClic('[data-a=ptab][data-v="'+PTABS[i+1][0]+'"]'):false;
  if(i>0)return gsClic('[data-a=ptab][data-v="'+PTABS[i-1][0]+'"]');
  return ancho?(pcol?gsClic('[data-a=ptog]'):false):gsClic('[data-a=pback]')}
 if(tab=='fis'){
  if(ancho){if(dir>0&&lista&&!fcol)return gsClic('[data-a=ftog]');if(dir<0&&fcol&&st.fcase)return gsClic('[data-a=ftog]');return false}
  return dir<0&&st.fcase?gsClic('[data-a=fback]'):false}
 return false}
// Pequeño desplazamiento al cambiar (se desactiva con «reducir movimiento» del sistema)
function gsAnim(dir){const a=document.getElementById('app');if(!a||(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches))return;
 a.classList.remove('gsl','gsr');void a.offsetWidth;a.classList.add(dir>0?'gsl':'gsr');setTimeout(()=>a.classList.remove('gsl','gsr'),260)}
document.addEventListener('touchstart',ev=>{
 GS.ok=false;if(!ev.touches||ev.touches.length!=1)return;
 const p=ev.touches[0],w=window.innerWidth||0;
 if(p.clientX<GS_BORDE||p.clientX>w-GS_BORDE)return;
 if(!gsPuede()||!gsOrigenOk(ev.target))return;
 GS.x=p.clientX;GS.y=p.clientY;GS.t=Date.now();GS.lista=!!(ev.target.closest&&ev.target.closest('.pane-l'));GS.ok=true},{passive:true});
document.addEventListener('touchmove',ev=>{if(ev.touches&&ev.touches.length>1)GS.ok=false},{passive:true});
document.addEventListener('touchcancel',()=>{GS.ok=false},{passive:true});
document.addEventListener('touchend',ev=>{
 if(!GS.ok)return;GS.ok=false;
 const p=ev.changedTouches&&ev.changedTouches[0];if(!p)return;
 const dx=p.clientX-GS.x,dy=p.clientY-GS.y;
 if(!gsEsDeslizar(dx,dy,Date.now()-GS.t)||!gsPuede())return;
 if(gsAccion(dx<0?1:-1,GS.lista))gsAnim(dx<0?1:-1)},{passive:true});
document.addEventListener('focusout',ev=>{if(gsCampo(ev.target))gsBlur=Date.now()});
