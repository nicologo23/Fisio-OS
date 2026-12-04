// Test «Frecuencia cardiaca» de la ficha (dentro de la pestaña Tests) · FASE 1: laboratorio de la cámara.
// Solo COMPRUEBA que la cámara del móvil sirve para medir el pulso con el dedo: abre la cámara trasera, intenta encender el flash, mide los fotogramas por segundo
// reales, avisa si el iPhone cambia de lente y enseña la señal (media de rojo de cada fotograma). NO calcula ni guarda ningún valor de pulso ni de variabilidad.
// Nada se guarda en la app: la señal vive en memoria y solo sale si el usuario pulsa «Compartir señal» (un CSV con números, sin imagen).
// Estado solo en memoria: pg. La cámara y el flash se apagan solos al salir de la pantalla, al ocultar la app o al parar.
const PPG_MAX=3600,PPG_VENT=10000;   // máximo de muestras en memoria (≈1 min a 60 fps) y ventana del gráfico (ms)
const pg={estado:'ini',err:'',stream:null,vid:null,track:null,cv:null,cx:null,tmr:null,ts:[],rgb:[],lente:0,devId:'',info:{},luz:'',n0:0};
const ppgMed=a=>{if(!a.length)return 0;const s=a.slice().sort((x,y)=>x-y),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2};
// Fotogramas por segundo reales, irregularidad y fotogramas perdidos a partir de las marcas de tiempo (ms) de los fotogramas
function ppgStats(ts){const d=[];for(let i=1;i<ts.length;i++){const x=ts[i]-ts[i-1];if(x>0)d.push(x)}
 if(d.length<5)return null;const md=ppgMed(d),m=d.reduce((a,b)=>a+b,0)/d.length,sd=Math.sqrt(d.reduce((a,b)=>a+(b-m)*(b-m),0)/d.length);
 return{n:ts.length,fps:1000/md,jit:sd,perd:d.filter(x=>x>1.6*md).length,seg:(ts[ts.length-1]-ts[0])/1000}}
// ¿Parece que hay un dedo cubriendo la cámara? (orientativo: con el dedo y el flash la imagen es muy roja). Solo es un aviso del laboratorio, no una medida
const ppgDedo=(r,g,b)=>r>100&&r>1.6*g&&r>1.8*b;
// Variación relativa del rojo en una ventana (máx−mín)/media, en %: con buena señal el pulso asoma como una variación pequeña pero constante
function ppgVar(v){if(v.length<10)return null;let a=1e9,b=-1e9,s=0;for(const x of v){if(x<a)a=x;if(x>b)b=x;s+=x}const m=s/v.length;return m>0?(b-a)/m*100:null}
const ppgFin=()=>pg.estado=='activo'||pg.estado=='pidiendo';
function ppgInfoHTML(){const i=pg.info,s=ppgStats(pg.ts.slice(-300)),u=pg.rgb[pg.rgb.length-1],ts=pg.ts;
 const t5=[];for(let k=ts.length-1;k>=0&&ts[ts.length-1]-ts[k]<=5000;k--)t5.push(pg.rgb[k][0]);const va=ppgVar(t5.reverse());
 const f=(l,v)=>`<div class="ppgr"><span class="mut">${l}</span><b>${v}</b></div>`;
 return f('Cámara',esc(i.label||'—'))+f('Resolución',i.w?i.w+' × '+i.h:'—')+f('Fotogramas/s que declara la cámara',i.fpsAj?esc(String(i.fpsAj)):'—')+
 f('Fotogramas/s medidos',s?s.fps.toFixed(1)+' ('+s.seg.toFixed(0)+' s)':'—')+f('Irregularidad / perdidos',s?s.jit.toFixed(1)+' ms · '+s.perd+' de '+s.n:'—')+
 f('Flash',esc(i.torch||'—'))+f('Cambios de lente',pg.estado=='ini'&&!pg.ts.length?'—':String(pg.lente))+
 f('Dedo sobre la cámara',u?(ppgDedo(u[0],u[1],u[2])?'sí, parece que sí':'no parece'):'—')+f('Variación del rojo (5 s)',va==null?'—':va.toFixed(2)+' %')}
function ppgGrafHTML(){const n=pg.ts.length;if(n<10)return'<p class="mut ppgn">Aquí aparecerá la señal.</p>';
 const t1=pg.ts[n-1],ini=t1-PPG_VENT;let k=n-1;while(k>0&&pg.ts[k-1]>=ini)k--;
 const v=[];for(let j=k;j<n;j++)v.push(pg.rgb[j][0]);let a=1e9,b=-1e9;for(const x of v){if(x<a)a=x;if(x>b)b=x}const rg=Math.max(b-a,1e-6),W=320,H=90;
 const pts=v.map((x,j)=>((pg.ts[k+j]-ini)/PPG_VENT*W).toFixed(1)+','+(H-4-(x-a)/rg*(H-8)).toFixed(1)).join(' ');
 return`<svg viewBox="0 0 ${W} ${H}" class="ppgsv" role="img" aria-label="Señal del rojo de la cámara, últimos 10 segundos"><polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="1.5"/></svg><p class="mut ppgn">Rojo medio de cada fotograma, últimos 10 s (se ajusta a la escala de la ventana: no es un valor absoluto).</p>`}
function ppgAccHTML(){const act=ppgFin();
 return`<div class="row ppgacc">${act?'<button class="chip pri" data-a="ppgstop">Parar</button>':'<button class="chip pri" data-a="ppgini">Iniciar prueba</button>'}${!act&&pg.ts.length>30?'<button class="chip" data-a="ppgshare">Compartir señal (CSV)</button>':''}</div>`+
 (act||pg.ts.length?`<div class="ppgluz"><span class="mut">¿Se ha encendido la luz del flash?</span> <button class="chip${pg.luz=='sí'?' on':''}" data-a="ppgluz" data-v="sí">Sí</button><button class="chip${pg.luz=='no'?' on':''}" data-a="ppgluz" data-v="no">No</button></div>`:'')}
function paPulsoLab(c){
 return`<div class="card pcd ppg"><div class="pct">${ic('pulse',20)}<b>Frecuencia cardiaca · laboratorio de la cámara</b></div>
 <p class="mut pcn">Fase 1: solo comprobamos que la cámara del móvil sirve para medir el pulso. <b>No se calcula ni se guarda ningún valor</b>; la señal solo está en pantalla.</p>
 <ol class="ppgpas"><li>Pulsa «Iniciar prueba» y permite la cámara.</li><li>Cubre a la vez la cámara trasera y el flash con la yema del dedo, sin apretar fuerte.</li><li>Quédate quieto unos 30 segundos y mira los datos.</li></ol>
 <div id="ppgacc">${ppgAccHTML()}</div>${pg.err?`<div class="ppgerr" role="alert">${esc(pg.err)}</div>`:''}
 <div class="ppgvis"><canvas id="ppgpv" width="64" height="64" aria-label="Vista de la cámara"></canvas><div id="ppggr" class="ppggr">${ppgGrafHTML()}</div></div>
 <div id="ppginfo" class="ppginfo">${ppgInfoHTML()}</div>
 <p class="mut ppgn">El archivo de «Compartir señal» solo contiene números (tiempo y color medio de cada fotograma), sin imágenes.</p></div>`}
// ---- Cámara ----
function ppgFrame(now,md){
 if(pg.estado!='activo'||!pg.vid)return;
 try{const v=pg.vid,w=v.videoWidth,h=v.videoHeight;
  if(w&&h){const cw=Math.round(w*.5),ch=Math.round(h*.5);pg.cx.drawImage(v,Math.round((w-cw)/2),Math.round((h-ch)/2),cw,ch,0,0,32,32);
   const d=pg.cx.getImageData(0,0,32,32).data;let r=0,g=0,b=0;const N=d.length/4;for(let i=0;i<d.length;i+=4){r+=d[i];g+=d[i+1];b+=d[i+2]}
   const t=md&&md.captureTime?md.captureTime:now;pg.ts.push(t);pg.rgb.push([r/N,g/N,b/N]);
   if(pg.ts.length>PPG_MAX){pg.ts.shift();pg.rgb.shift()}
   const pv=document.getElementById('ppgpv');if(pv){const x=pv.getContext('2d');x.drawImage(pg.cv,0,0,32,32,0,0,pv.width,pv.height)}}}catch(e){}
 ppgSig()}
function ppgSig(){if(pg.estado!='activo')return;const v=pg.vid;
 if(v&&v.requestVideoFrameCallback)v.requestVideoFrameCallback(ppgFrame);else requestAnimationFrame(t=>ppgFrame(t,null))}
// Cada 250 ms: refresca los datos en pantalla, vigila el cambio de lente y apaga la cámara si ya no se está mirando esta pantalla
function ppgTic(){if(!ppgFin())return;
 const aqui=typeof tab!='undefined'&&tab=='cli'&&ptab=='sal'&&tstOn=='pulso'&&document.getElementById('ppginfo');
 if(!aqui){ppgParar(false);return}
 try{const st_=pg.track&&pg.track.getSettings?pg.track.getSettings():{};if(st_.deviceId&&pg.devId&&st_.deviceId!==pg.devId){pg.lente++}if(st_.deviceId)pg.devId=st_.deviceId;
  if(st_.width){pg.info.w=st_.width;pg.info.h=st_.height}}catch(e){}
 const a=document.getElementById('ppginfo'),g=document.getElementById('ppggr');if(a)a.innerHTML=ppgInfoHTML();if(g)g.innerHTML=ppgGrafHTML()}
async function ppgIniciar(){
 if(ppgFin())return;
 pg.err='';pg.ts=[];pg.rgb=[];pg.lente=0;pg.devId='';pg.luz='';pg.info={};
 if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){pg.err='Este navegador no permite usar la cámara desde la app.';render();return}
 pg.estado='pidiendo';render();
 try{
  const s=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:640},height:{ideal:480},frameRate:{ideal:60}}});
  if(pg.estado!='pidiendo'){s.getTracks().forEach(t=>t.stop());return}   // el usuario salió mientras se pedía el permiso
  pg.stream=s;pg.track=s.getVideoTracks()[0];const v=document.createElement('video');v.muted=true;v.playsInline=true;v.setAttribute('playsinline','');v.setAttribute('muted','');v.autoplay=true;
  v.style.cssText='position:fixed;left:-9999px;top:0;width:2px;height:2px;opacity:0;pointer-events:none';v.srcObject=s;document.body.appendChild(v);pg.vid=v;
  pg.cv=document.createElement('canvas');pg.cv.width=32;pg.cv.height=32;pg.cx=pg.cv.getContext('2d',{willReadFrequently:true});
  const set=pg.track.getSettings?pg.track.getSettings():{},cap=pg.track.getCapabilities?pg.track.getCapabilities():{};
  pg.devId=set.deviceId||'';pg.info={label:pg.track.label||'sin nombre',w:set.width,h:set.height,fpsAj:set.frameRate,torch:'—'};
  // Flash: se intenta encender; desde la web no se puede confirmar, por eso se pregunta al usuario si ha visto la luz
  if(cap&&'torch' in cap&&!cap.torch)pg.info.torch='la cámara dice que no tiene flash';
  else{try{await pg.track.applyConstraints({advanced:[{torch:true}]});pg.info.torch='orden aceptada'+(cap&&'torch' in cap?'':' (el navegador no informa de si hay flash)')}catch(e){pg.info.torch='rechazada ('+(e&&e.name||'error')+')'}}
  try{await v.play()}catch(e){}
  pg.estado='activo';pg.tmr=setInterval(ppgTic,250);ppgSig();render()}
 catch(e){pg.estado='ini';pg.err=e&&e.name=='NotAllowedError'?'No se ha dado permiso a la cámara. Se puede cambiar en los ajustes del navegador.':'No se ha podido abrir la cámara ('+(e&&e.name||'error')+').';ppgLimpia();render()}}
function ppgLimpia(){clearInterval(pg.tmr);pg.tmr=null;
 try{if(pg.track)pg.track.applyConstraints({advanced:[{torch:false}]}).catch(()=>{})}catch(e){}
 try{if(pg.stream)pg.stream.getTracks().forEach(t=>t.stop())}catch(e){}
 try{if(pg.vid){pg.vid.pause();pg.vid.srcObject=null;pg.vid.remove()}}catch(e){}
 pg.stream=null;pg.track=null;pg.vid=null;pg.cv=null;pg.cx=null}
// Apaga la cámara y el flash. conPantalla: repintar (false si ya se está saliendo de la pantalla)
function ppgParar(conPantalla){const act=ppgFin();pg.estado='ini';ppgLimpia();if(act&&conPantalla!==false&&typeof render=='function')render()}
// Archivo CSV con la señal (solo números): lo único que sale de la app, y solo al pulsar el botón
function ppgCsvTexto(){const s=ppgStats(pg.ts),i=pg.info;
 const h=['# Fisio-OS · laboratorio de camara para pulso (fase 1)','# fecha: '+today(),'# navegador: '+(navigator.userAgent||''),'# camara: '+(i.label||'')+' '+(i.w||'')+'x'+(i.h||''),'# fps pedidos: '+(i.fpsAj||'')+' · medidos: '+(s?s.fps.toFixed(2):''),'# flash: '+(i.torch||'')+' · luz vista: '+(pg.luz||'sin contestar'),'# cambios de lente: '+pg.lente,'t_ms,r,g,b'];
 const t0=pg.ts[0]||0;return h.join('\n')+'\n'+pg.ts.map((t,k)=>(t-t0).toFixed(2)+','+pg.rgb[k].map(x=>x.toFixed(3)).join(',')).join('\n')+'\n'}
async function ppgCompartir(){
 const txt=ppgCsvTexto(),f=new File([txt],'pulso-camara-'+today()+'.csv',{type:'text/csv'});
 try{if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:'Señal de la cámara (laboratorio de pulso)'});return}}catch(e){if(e&&e.name=='AbortError')return}
 try{const u=URL.createObjectURL(f),a=document.createElement('a');a.href=u;a.download=f.name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)}catch(e){flash('No se ha podido compartir el archivo')}}
function ppgAccion(a,b){
 if(a=='ppgini'){ppgIniciar();return true}
 if(a=='ppgstop'){ppgParar(true);return true}
 if(a=='ppgshare'){ppgCompartir();return true}
 if(a=='ppgluz'){pg.luz=b.dataset.v;const x=document.getElementById('ppgacc');if(x)x.innerHTML=ppgAccHTML();return true}
 return false}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState=='hidden'&&ppgFin())ppgParar(true)});
