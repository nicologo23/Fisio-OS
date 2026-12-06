// Test «Frecuencia cardiaca» de la ficha (dentro de la pestaña Tests). FASE 1 (v-37/38): laboratorio de la cámara (+ banda de pecho Bluetooth como REFERENCIA).
// FASE 2 (v-39): «Medir pulso» = cuenta atrás de 10 s con pitidos (el móvil queda boca abajo) → espera a que la señal sea estable → mide unos 35 s → pulso medio con calidad
// o «medición no fiable» (el cálculo está en js/05e-pulso-calculo.js). El resultado SOLO se enseña en pantalla: no se guarda en la ficha ni se calcula variabilidad (fase 4).
// Laboratorio: abre la cámara trasera, intenta encender el flash, mide los fotogramas por segundo reales, avisa si el iPhone cambia de lente y enseña la señal.
// La señal vive en memoria y solo sale si el usuario pulsa «Compartir señal» (un CSV con números, sin imagen).
// Estado solo en memoria: pg (cámara), bd (banda) y pm (medición). La cámara, el flash y la banda se apagan/desconectan solos al salir de la pantalla, al ocultar la app o al parar.
// Banda: Web Bluetooth (servicio estándar «heart_rate»; solo en navegadores que lo tienen, p. ej. Bluefy en iPhone: Safari no). Lee pulso e intervalos R-R y los anota con el MISMO reloj
// que los fotogramas (performance.now) para compararlos a posteriori. Es solo una referencia: no se guarda nada en los datos y no se calcula ninguna variabilidad.
const PPG_MAX=18000,PPG_VENT=10000,BD_MAX=20000;   // máximo de muestras en memoria (≈5 min a 60 fps; avisos de la banda) y ventana del gráfico (ms)
const pg={estado:'ini',err:'',stream:null,vid:null,track:null,cv:null,cx:null,tmr:null,ts:[],rgb:[],lente:0,devId:'',info:{},luz:'',n0:0};
// Medición (fase 2): estado 'ini'|'pidiendo'|'cuenta'|'espera'|'midiendo'|'fin'. t* en ms (reloj performance.now para la cuenta atrás, reloj de la cámara para la medición)
const PM_CUENTA=10,PM_ESPERA_MAX=30,PM_OFF=3,PM_LARGO=35;   // s: cuenta atrás, máximo esperando señal estable, segundos tras la estabilidad antes de contar y duración del tramo
const pm={estado:'ini',pint:'',tc:0,te:0,tEst:0,ult:-1,res:null,cid:'',tmr:null,aud:null};
const bd={estado:'ini',err:'',nombre:'',dev:null,ch:null,hr:0,ev:[],npaq:0,nrrCon:0,tmr:null,contacto:null};   // banda: ev = [{t,hr,rr}] (t = reloj del navegador, ms)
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
const ppgAqui=()=>typeof tab!='undefined'&&tab=='cli'&&ptab=='sal'&&tstOn=='pulso'&&!!document.getElementById('ppginfo');   // ¿se está mirando esta pantalla?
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
 return`<div class="row ppgacc">${act?'<button class="chip pri" data-a="ppgstop">Parar</button>':'<button class="chip pri" data-a="ppgini">Iniciar prueba</button>'}${!act&&(pg.ts.length>30||bd.ev.length>30)?'<button class="chip" data-a="ppgshare">Compartir señal (CSV)</button>':''}</div>`+
 (act||pg.ts.length?`<div class="ppgluz"><span class="mut">¿Se ha encendido la luz del flash?</span> <button class="chip${pg.luz=='sí'?' on':''}" data-a="ppgluz" data-v="sí">Sí</button><button class="chip${pg.luz=='no'?' on':''}" data-a="ppgluz" data-v="no">No</button></div>`:'')}
function paPulsoLab(c){
 if(pm.estado=='fin'&&pm.cid!=st.cc){pm.estado='ini';pm.res=null}   // un resultado no se arrastra a otro paciente
 return`<div class="card pcd ppg"><div class="pct">${ic('pulse',20)}<b>Frecuencia cardiaca</b></div>
 <div id="pmbox" class="pmbox">${pmHTML()}</div>
 <div class="ppgbd"><b>Laboratorio de la cámara</b>
 <p class="mut ppgn">Para comprobar la cámara y la señal. No calcula nada: la señal solo está en pantalla.</p>
 <ol class="ppgpas"><li>Pulsa «Iniciar prueba» y permite la cámara.</li><li>Cubre a la vez la cámara trasera y el flash con la yema del dedo, sin apretar fuerte.</li><li>Quédate quieto unos 30 segundos y mira los datos.</li></ol>
 <div id="ppgacc">${ppgAccHTML()}</div>${pg.err?`<div class="ppgerr" role="alert">${esc(pg.err)}</div>`:''}
 <div class="ppgvis"><canvas id="ppgpv" width="64" height="64" aria-label="Vista de la cámara"></canvas><div id="ppggr" class="ppggr">${ppgGrafHTML()}</div></div>
 <div id="ppginfo" class="ppginfo">${ppgInfoHTML()}</div></div>
 ${bdHTML()}
 <p class="mut ppgn">El archivo de «Compartir señal» solo contiene números (tiempo y color medio de cada fotograma y, si has conectado la banda, su pulso e intervalos), sin imágenes.</p></div>`}
// ---- Medir pulso (fase 2) ----
function pmAudio(){try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;if(!pm.aud)pm.aud=new C();if(pm.aud.state=='suspended')pm.aud.resume()}catch(e){pm.aud=null}}
function pmPip(f,d){try{const a=pm.aud;if(!a)return;const o=a.createOscillator(),g=a.createGain(),t=a.currentTime;o.frequency.value=f;o.connect(g);g.connect(a.destination);
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.3,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.start(t);o.stop(t+d+.02)}catch(e){}}
function pmHTML(){const e=pm.estado,x=pm.res;pm.pint=e;
 if(e=='pidiendo')return'<p class="mut pcn">Abriendo la cámara… permite el acceso si te lo pide.</p>';
 if(e=='cuenta'){const r=Math.max(0,Math.ceil((pm.tc-performance.now())/1000));
  return`<div class="pmbig" aria-hidden="true"><span id="pmn">${r}</span></div><p class="pcn"><b>Pon el móvil boca abajo y cubre la cámara trasera y el flash con la yema del dedo</b>, sin apretar fuerte. Sonarán 3 pitidos y uno largo cuando empiece. Si el iPhone está en silencio no se oirán: míralo antes de colocarlo.</p><div class="row ppgacc"><button class="chip" data-a="ppgmedx">Cancelar</button></div>`}
 if(e=='espera')return`<div class="pmbig pmq" aria-hidden="true">…</div><p class="pcn"><b>Buscando la señal.</b> Mantén el dedo quieto sobre la cámara y el flash. Sonará un pitido cuando empiece a medir.</p><div class="row ppgacc"><button class="chip" data-a="ppgmedx">Cancelar</button></div>`;
 if(e=='midiendo'){const n=pg.ts.length,t=n?(pg.ts[n-1]-pm.tEst)/1000:0,f=Math.max(0,Math.min(1,t/(PM_OFF+PM_LARGO)));
  return`<div class="pmbig" aria-hidden="true"><span id="pmn">${Math.max(0,Math.ceil(PM_OFF+PM_LARGO-t))}</span><span class="pmu"> s</span></div><div id="pmb" class="pmbar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(f*100)}" aria-label="Medición en curso"><i style="width:${(f*100).toFixed(0)}%"></i></div><p class="pcn"><b>Midiendo.</b> No muevas el dedo. Sonarán dos pitidos al terminar.</p><div class="row ppgacc"><button class="chip" data-a="ppgmedx">Cancelar</button></div>`}
 const btn='<div class="row ppgacc"><button class="chip pri" data-a="ppgmed">'+(e=='fin'?'Medir otra vez':'Medir pulso en reposo')+'</button></div>';
 if(e=='fin'&&x){
  if(x.lpm==null)return`<div class="pmres" role="status"><b class="pmno">Medición no fiable</b><p class="pcn">No te doy un número porque la señal no era buena: ${x.motivos.map(esc).join('; ')||'no se ha podido medir'}.</p><p class="mut ppgn">Prueba otra vez: manos calientes, dedo quieto y apoyado sin apretar, cubriendo a la vez la cámara y el flash.</p></div>`+btn;
  return`<div class="pmres" role="status"><div class="pmbig">${x.lpm}<span class="pmu"> lpm</span></div><b>Calidad ${x.calidad}</b>${x.calidad=='aceptable'?'<span class="mut ppgn"> · orientativa</span>':''}${x.nota?`<p class="pcn">${esc(x.nota)}</p>`:''}
  <p class="mut ppgn">Pulso medio de unos ${Math.round(x.seg)} s (${x.latidos} latidos). Solo se enseña aquí: no se guarda en la ficha.</p></div>`+btn}
 return'<p class="mut pcn">Mide el pulso medio con la cámara del móvil: cuenta atrás de 10 s para colocarte, unos 40 s de medición y el resultado con su calidad. Si la señal no es buena, lo dirá en vez de dar un número. Hazlo sentado y en reposo.</p>'+btn}
// Si cambia el estado se repinta el bloque entero; si no, solo el número y la barra (así un botón no se sustituye mientras se está pulsando)
function pmPinta(){const x=document.getElementById('pmbox');if(!x)return;if(pm.pint!==pm.estado){x.innerHTML=pmHTML();return}
 const n=document.getElementById('pmn'),b=document.getElementById('pmb');
 if(pm.estado=='cuenta'&&n)n.textContent=Math.max(0,Math.ceil((pm.tc-performance.now())/1000));
 if(pm.estado=='midiendo'&&n&&pg.ts.length){const t=(pg.ts[pg.ts.length-1]-pm.tEst)/1000,f=Math.max(0,Math.min(1,t/(PM_OFF+PM_LARGO)));n.textContent=Math.max(0,Math.ceil(PM_OFF+PM_LARGO-t));
  if(b){b.setAttribute('aria-valuenow',Math.round(f*100));const i=b.firstElementChild;if(i)i.style.width=(f*100).toFixed(0)+'%'}}}
async function pmEmpezar(){
 if(pm.estado!='ini'&&pm.estado!='fin')return;if(ppgFin())return;
 pmAudio();pm.res=null;pm.cid=st.cc;pm.estado='pidiendo';pm.ult=-1;render();
 await ppgIniciar();
 if(pm.estado!='pidiendo')return;   // se canceló mientras se pedía el permiso
 if(pg.estado!='activo'){pm.estado='ini';render();return}
 pm.tc=performance.now()+PM_CUENTA*1000;pm.estado='cuenta';pm.tmr=setInterval(pmTic,100);render()}
// Se llama al parar la cámara o al cancelar: deja la medición como estaba (no toca un resultado ya terminado)
function pmCancela(conPantalla){if(pm.estado=='cuenta'||pm.estado=='espera'||pm.estado=='midiendo'||pm.estado=='pidiendo'){pm.estado='ini';clearInterval(pm.tmr);pm.tmr=null;if(conPantalla!==false&&typeof render=='function')render()}}
function pmFin(res){clearInterval(pm.tmr);pm.tmr=null;pm.res=res;pm.estado='fin';pmPip(res.lpm==null?300:880,.18);setTimeout(()=>pmPip(res.lpm==null?300:1100,.18),260);
 ppgParar(false);setTimeout(()=>{try{if(pm.aud&&pm.estado!='cuenta'){pm.aud.close();pm.aud=null}}catch(e){}},900);render()}
function pmTic(){
 if(!ppgFin()||!ppgAqui()){pmCancela(false);return}
 const now=performance.now(),n=pg.ts.length;
 if(pm.estado=='cuenta'){const r=Math.ceil((pm.tc-now)/1000);
  if(r<=3&&r>=1&&r!=pm.ult){pm.ult=r;pmPip(660,.12)}
  if(now>=pm.tc){pmPip(1000,.5);pm.estado='espera';pm.te=now}}
 else if(pm.estado=='espera'){
  if(n&&ppgEstableAhora(pg.ts,pg.rgb,ppgDedo)){pm.tEst=pg.ts[n-1];pm.estado='midiendo';pmPip(880,.15)}
  else if(now-pm.te>PM_ESPERA_MAX*1000){pmFin({lpm:null,calidad:'no fiable',motivos:['no se ha detectado el dedo cubriendo la cámara con una imagen estable'],latidos:0,seg:0});return}}
 else if(pm.estado=='midiendo'){
  if(n&&pg.ts[n-1]-pm.tEst>=(PM_OFF+PM_LARGO)*1000){
   let a=0;const t0=pm.tEst+PM_OFF*1000;while(a<n&&pg.ts[a]<t0)a++;
   const ts=pg.ts.slice(a),r=pg.rgb.slice(a),df=r.length?r.filter(p=>ppgDedo(p[0],p[1],p[2])).length/r.length:0;
   pmFin(ppgAnaliza(ts,r.map(p=>p[0]),df));return}}
 pmPinta()}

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
 if(!ppgAqui()){ppgParar(false);return}
 try{const st_=pg.track&&pg.track.getSettings?pg.track.getSettings():{};if(st_.deviceId&&pg.devId&&st_.deviceId!==pg.devId){pg.lente++}if(st_.deviceId)pg.devId=st_.deviceId;
  if(st_.width){pg.info.w=st_.width;pg.info.h=st_.height}}catch(e){}
 const a=document.getElementById('ppginfo'),g=document.getElementById('ppggr');if(a)a.innerHTML=ppgInfoHTML();if(g)g.innerHTML=ppgGrafHTML()}
async function ppgIniciar(){
 if(ppgFin())return;
 pg.err='';pg.ts=[];pg.rgb=[];pg.lente=0;pg.devId='';pg.luz='';pg.info={};bd.ev=[];   // la banda empieza a anotarse a la vez que la cámara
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
function ppgParar(conPantalla){const act=ppgFin();pg.estado='ini';ppgLimpia();pmCancela(false);if(act&&conPantalla!==false&&typeof render=='function')render()}
// Archivo CSV con la señal (solo números): lo único que sale de la app, y solo al pulsar el botón
function ppgCsvTexto(){const s=ppgStats(pg.ts),i=pg.info,hayCam=pg.ts.length>0,t0=hayCam?pg.ts[0]:(bd.ev.length?bd.ev[0].t:0);
 const ev=hayCam?bd.ev.filter(x=>x.t>=t0):bd.ev,nrr=ev.filter(x=>x.rr!=null).length;
 const h=['# Fisio-OS · laboratorio de camara para pulso (fase 2)','# fecha: '+today(),'# navegador: '+(navigator.userAgent||''),'# camara: '+(i.label||'')+' '+(i.w||'')+'x'+(i.h||''),'# fps pedidos: '+(i.fpsAj||'')+' · medidos: '+(s?s.fps.toFixed(2):''),'# flash: '+(i.torch||'')+' · luz vista: '+(pg.luz||'sin contestar'),'# cambios de lente: '+pg.lente,
  '# banda de pecho (Bluetooth): '+(ev.length?ev.length+' avisos, '+nrr+' intervalos R-R':'sin datos')];
 if(pm.res)h.push('# medicion (fase 2): '+(pm.res.lpm==null?'no fiable ('+pm.res.motivos.join('; ')+')':pm.res.lpm+' lpm, calidad '+pm.res.calidad)+' · snr '+(pm.res.snr||0).toFixed(2)+' · latidos '+pm.res.latidos+' · tramo desde t='+Math.round(pm.tEst+PM_OFF*1000-t0)+' ms');
 if(ev.length)h.push('# reloj comun: t_ms desde el primer fotograma; la banda se anota al llegar el aviso por Bluetooth (unas decenas de ms de retraso) y cada aviso trae los R-R de los latidos anteriores; hr_banda solo en la primera fila de cada aviso');
 h.push('t_ms,r,g,b,hr_banda,rr_banda_ms');
 const f=pg.ts.map((t,k)=>({t,s:(t-t0).toFixed(2)+','+pg.rgb[k].map(x=>x.toFixed(3)).join(',')+',,'})).concat(ev.map(x=>({t:x.t,s:(x.t-t0).toFixed(2)+',,,,'+(x.hr!=null?x.hr:'')+','+(x.rr!=null?x.rr.toFixed(1):'')})));
 f.sort((x,y)=>x.t-y.t);return h.join('\n')+'\n'+f.map(x=>x.s).join('\n')+'\n'}
async function ppgCompartir(){
 const txt=ppgCsvTexto(),f=new File([txt],'pulso-camara-'+today()+'.csv',{type:'text/csv'});
 try{if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:'Señal de la cámara (laboratorio de pulso)'});return}}catch(e){if(e&&e.name=='AbortError')return}
 try{const u=URL.createObjectURL(f),a=document.createElement('a');a.href=u;a.download=f.name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)}catch(e){flash('No se ha podido compartir el archivo')}}
function ppgAccion(a,b){
 if(a=='ppgini'){ppgIniciar();return true}
 if(a=='ppgmed'){pmEmpezar();return true}
 if(a=='ppgmedx'){pmCancela(false);ppgParar(false);pm.estado='ini';render();return true}
 if(a=='ppgstop'){ppgParar(true);return true}
 if(a=='ppgshare'){ppgCompartir();return true}
 if(a=='bdcon'){bdConectar();return true}
 if(a=='bddes'){bdDesconectar(true);return true}
 if(a=='ppgluz'){pg.luz=b.dataset.v;const x=document.getElementById('ppgacc');if(x)x.innerHTML=ppgAccHTML();return true}
 return false}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState!='hidden')return;if(ppgFin())ppgParar(true);if(bd.estado=='conectada'||bd.estado=='buscando')bdDesconectar(true)});

// ---- Banda de pecho (Bluetooth, solo referencia) ----
// Medida estándar del servicio «heart_rate» (0x2A37): byte de banderas (bit0 pulso en 16 bits, bit1 contacto, bit2 contacto soportado, bit3 energía, bit4 hay R-R),
// pulso (1 o 2 bytes), energía opcional (2 bytes) y, si hay, intervalos R-R de 2 bytes en 1/1024 s. Devuelve null si el paquete no es válido.
function bdParse(dv){if(!dv||dv.byteLength<2)return null;const fl=dv.getUint8(0);let o,hr;
 if(fl&1){if(dv.byteLength<3)return null;hr=dv.getUint16(1,true);o=3}else{hr=dv.getUint8(1);o=2}
 if(fl&8)o+=2;const rr=[];if(fl&16)for(;o+1<dv.byteLength;o+=2)rr.push(dv.getUint16(o,true)/1024*1000);
 return{hr,rr,contacto:(fl&4)?!!(fl&2):null}}
function bdInfoHTML(){const f=(l,v)=>`<div class="ppgr"><span class="mut">${l}</span><b>${v}</b></div>`,e=bd.ev,u=e.length?e[e.length-1]:null,nrr=e.filter(x=>x.rr!=null).length,con=bd.estado=='conectada';
 return f('Banda',con?esc(bd.nombre||'conectada'):'—')+f('Pulso de la banda (referencia)',con&&bd.hr?bd.hr+' lpm':'—')+f('Contacto con la piel',con&&bd.contacto!=null?(bd.contacto?'sí':'no detectado'):'—')+
 f('Intervalos R-R recibidos',con||e.length?String(nrr):'—')+f('Último intervalo',u&&u.rr!=null?Math.round(u.rr)+' ms':'—')+
 (con&&bd.npaq>=10&&!bd.nrrCon?'<div class="ppgerr">La banda envía el pulso pero no intervalos R-R: no servirá para comprobar la variabilidad.</div>':'')}
function bdHTML(){
 if(!navigator.bluetooth)return`<div class="ppgbd"><b>Banda de pecho (referencia)</b><p class="mut ppgn">Este navegador no puede conectar la banda por Bluetooth. Para usarla, abre Fisio-OS en el navegador gratuito <b>Bluefy</b>.</p></div>`;
 const con=bd.estado=='conectada',bus=bd.estado=='buscando';
 return`<div class="ppgbd"><b>Banda de pecho (referencia)</b>
 <p class="mut ppgn">Opcional: conecta tu banda para comparar. Ponte la banda húmeda y cierra antes otras apps que la usen (solo admite una conexión). Se anota a la vez que la cámara, con el mismo reloj.</p>
 <div class="row ppgacc">${con?'<button class="chip" data-a="bddes">Desconectar banda</button>':`<button class="chip pri" data-a="bdcon"${bus?' disabled':''}>${bus?'Buscando…':'Conectar banda'}</button>`}</div>
 ${bd.err?`<div class="ppgerr" role="alert">${esc(bd.err)}</div>`:''}<div id="bdinfo" class="ppginfo">${bdInfoHTML()}</div></div>`}
function bdNota(e){const p=bdParse(e&&e.target&&e.target.value);if(!p)return;const t=performance.now();bd.npaq++;bd.nrrCon+=p.rr.length;if(p.hr>0)bd.hr=p.hr;bd.contacto=p.contacto;
 if(p.rr.length)p.rr.forEach((r,k)=>bd.ev.push({t,hr:k?null:p.hr,rr:r}));else bd.ev.push({t,hr:p.hr,rr:null});
 if(bd.ev.length>BD_MAX)bd.ev.splice(0,bd.ev.length-BD_MAX);
 const x=document.getElementById('bdinfo');if(x)x.innerHTML=bdInfoHTML()}
// Quita la conexión y los avisos del dispositivo (no borra lo anotado: se puede seguir compartiendo)
function bdLimpia(){clearInterval(bd.tmr);bd.tmr=null;
 try{if(bd.ch){bd.ch.removeEventListener('characteristicvaluechanged',bdNota);if(bd.ch.stopNotifications)bd.ch.stopNotifications().catch(()=>{})}}catch(e){}
 try{if(bd.dev){bd.dev.removeEventListener('gattserverdisconnected',bdCaida);if(bd.dev.gatt&&bd.dev.gatt.connected)bd.dev.gatt.disconnect()}}catch(e){}
 bd.ch=null;bd.dev=null}
function bdCaida(){if(bd.estado!='conectada')return;bdLimpia();bd.estado='ini';bd.err='La banda se ha desconectado.';if(ppgAqui()&&typeof render=='function')render()}
function bdDesconectar(conPantalla){const act=bd.estado=='conectada'||bd.estado=='buscando';bdLimpia();bd.estado='ini';bd.hr=0;if(act&&conPantalla!==false&&typeof render=='function')render()}
function bdTic(){if(bd.estado=='conectada'&&!ppgAqui())bdDesconectar(false)}
async function bdConectar(){
 if(bd.estado=='buscando'||bd.estado=='conectada')return;
 bd.err='';if(!navigator.bluetooth){bd.err='Este navegador no puede conectar por Bluetooth. Abre Fisio-OS en Bluefy.';render();return}
 bd.estado='buscando';render();
 try{
  const d=await navigator.bluetooth.requestDevice({filters:[{services:['heart_rate']},{namePrefix:'COOSPO'},{namePrefix:'H808'}],optionalServices:['heart_rate']});
  if(bd.estado!='buscando')return;   // el usuario salió de la pantalla mientras elegía
  bd.dev=d;bd.nombre=d.name||'banda';d.addEventListener('gattserverdisconnected',bdCaida);
  const sv=await d.gatt.connect(),s=await sv.getPrimaryService('heart_rate'),c=await s.getCharacteristic('heart_rate_measurement');
  bd.ch=c;c.addEventListener('characteristicvaluechanged',bdNota);await c.startNotifications();
  if(bd.estado!='buscando'){bdLimpia();return}
  bd.estado='conectada';bd.hr=0;bd.npaq=0;bd.nrrCon=0;bd.contacto=null;bd.tmr=setInterval(bdTic,500);render()}
 catch(e){const n=e&&e.name||'error';bdLimpia();bd.estado='ini';bd.hr=0;
  bd.err=n=='NotFoundError'?'No se ha elegido ninguna banda (o no se ha encontrado). Comprueba que está puesta y húmeda, y que ninguna otra app la está usando.':
   n=='SecurityError'||n=='NotAllowedError'?'No se ha dado permiso al Bluetooth. Se puede cambiar en los ajustes del navegador.':
   n=='NetworkError'?'No se ha podido conectar con la banda. Comprueba que ninguna otra app la está usando (solo admite una conexión).':'No se ha podido conectar con la banda ('+n+').';
  render()}}
