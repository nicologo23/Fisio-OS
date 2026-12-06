// Test «Frecuencia cardiaca» · FASE 2: CÁLCULO del pulso medio a partir de la señal de la cámara (sin pantalla, sin DOM, sin datos: solo funciones de números).
// Entrada: marcas de tiempo (ms) y media de rojo de cada fotograma. Salida: pulso medio (lpm) + calidad ('buena' | 'aceptable' | 'no fiable') + motivos.
// Principio acordado con el usuario: es mejor NO dar un número que dar uno dudoso. Si la señal no es buena, `lpm` es null y `motivos` dice por qué.
// Pasos: remuestreo a 100 Hz → filtro paso banda 0,6–4 Hz (ida y vuelta, sin retraso) → máximos de cada latido (interpolación parabólica) → intervalos entre latidos
// → limpieza (se descartan los que son la mitad o el doble de lo normal: latido perdido o doble) → pulso = 60 / media de los intervalos limpios.
// Calidad: concentración de la señal en la frecuencia del pulso (SNR espectral), acuerdo entre el pulso por espectro y por latidos, % de intervalos limpios,
// dedo presente en todo el tramo, fotogramas sin huecos y duración suficiente. Umbrales PROPIOS de Fisio-OS, calibrados con grabaciones comparadas con una banda de pecho;
// no son un estándar ni un criterio clínico. No calcula ni enseña variabilidad (fase 4). Sin estado ni efectos: se prueba con señales simuladas (tests/pulso-calculo.js).
const PPG_FS=100;                  // frecuencia de remuestreo (Hz)
const PPG_REC_BORDE=2.5;           // s que se descartan a cada extremo del tramo (el filtro necesita asentarse)
const PPG_MIN_SEG=20;              // s mínimos de señal útil para dar un número
// Filtro de segundo orden (biquad, Butterworth) paso bajo 'lp' o paso alto 'hp' a la frecuencia f
function ppgBq(tipo,f,fs){const w=2*Math.PI*f/fs,c=Math.cos(w),s=Math.sin(w),al=s/(2*Math.SQRT1_2),a0=1+al;let b0,b1;
 if(tipo=='lp'){b0=(1-c)/2;b1=1-c}else{b0=(1+c)/2;b1=-(1+c)}
 return{tipo,b:[b0/a0,b1/a0,b0/a0],a:[-2*c/a0,(1-al)/a0]}}
function ppgBqRun(x,q){const n=x.length,y=new Float64Array(n),b=q.b,a=q.a;let x1=x[0],x2=x[0],y1=q.tipo=='lp'?x[0]:0,y2=y1;
 for(let i=0;i<n;i++){const v=b[0]*x[i]+b[1]*x1+b[2]*x2-a[0]*y1-a[1]*y2;y[i]=v;x2=x1;x1=x[i];y2=y1;y1=v}return y}
// Filtro paso banda en los dos sentidos (sin retraso), con extensión de los extremos para que el filtro no «arranque» de golpe
function ppgBanda(x,fs,lo,hi){const n=x.length,p=Math.min(Math.round(2*fs),n-1),e=new Float64Array(n+2*p);
 for(let i=0;i<p;i++){e[i]=2*x[0]-x[p-i];e[n+p+i]=2*x[n-1]-x[n-2-i]}for(let i=0;i<n;i++)e[p+i]=x[i];
 let y=e;const sos=[ppgBq('hp',lo,fs),ppgBq('lp',hi,fs)];
 for(const q of sos){y=ppgBqRun(y,q)}y=y.reverse();for(const q of sos){y=ppgBqRun(y,q)}y=y.reverse();return y.slice(p,p+n)}
// Remuestrea (ts en ms, v) a fs Hz por interpolación lineal. Devuelve {t0 (ms), x}
function ppgRemuestrea(ts,v,fs){const n=ts.length;if(n<2)return{t0:0,x:new Float64Array(0)};const t0=ts[0],m=Math.floor((ts[n-1]-t0)/1000*fs)+1,x=new Float64Array(m);let j=0;
 for(let i=0;i<m;i++){const t=t0+i*1000/fs;while(j<n-2&&ts[j+1]<t)j++;const d=ts[j+1]-ts[j];x[i]=d>0?v[j]+(v[j+1]-v[j])*Math.min(1,Math.max(0,(t-ts[j])/d)):v[j]}return{t0,x}}
const ppgMediana=a=>{if(!a.length)return 0;const s=Array.from(a).sort((p,q)=>p-q),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2};
// Latidos: máximos de la señal filtrada (la sangre absorbe más rojo en cada latido; la señal se invierte antes de llamar). Devuelve los instantes (s) desde el inicio.
function ppgPicos(z,fs){const n=z.length,dmin=Math.round(.33*fs),w=Math.round(.4*fs),am=[],B=2*fs;
 for(let i=0;i+B<=n;i+=B){let a=1e9,b=-1e9;for(let j=i;j<i+B;j++){if(z[j]<a)a=z[j];if(z[j]>b)b=z[j]}am.push(b-a)}
 const A=ppgMediana(am);if(!(A>0))return[];
 const cand=[];for(let i=1;i<n-1;i++){if(z[i]>z[i-1]&&z[i]>=z[i+1]){let mn=z[i];for(let j=Math.max(0,i-w);j<i;j++)if(z[j]<mn)mn=z[j];if(z[i]-mn>=.4*A&&z[i]>0)cand.push(i)}}
 cand.sort((p,q)=>z[q]-z[p]);const ok=[],tomado=new Uint8Array(n);
 for(const i of cand){let libre=true;for(let j=Math.max(0,i-dmin);j<=Math.min(n-1,i+dmin);j++)if(tomado[j]){libre=false;break}if(libre){ok.push(i);tomado[i]=1}}
 ok.sort((p,q)=>p-q);
 return ok.map(i=>{const d=z[i-1]-2*z[i]+z[i+1],o=d?.5*(z[i-1]-z[i+1])/d:0;return(i+Math.max(-1,Math.min(1,o)))/fs})}
// Concentración espectral: parte de la potencia (0,6–4 Hz) que está junto a la frecuencia dominante y a su armónico. Devuelve {f0 (Hz), snr (0–1)}
function ppgEspectro(z,fs){const n=z.length,fr=[],P=[];let tot=0,mx=-1,f0=0;
 const h=new Float64Array(n);for(let i=0;i<n;i++)h[i]=z[i]*(.5-.5*Math.cos(2*Math.PI*i/(n-1)));
 for(let f=.6;f<=4.001;f+=.02){let re=0,im=0;const w=2*Math.PI*f/fs;for(let i=0;i<n;i+=2){re+=h[i]*Math.cos(w*i);im+=h[i]*Math.sin(w*i)}const p=re*re+im*im;fr.push(f);P.push(p);tot+=p;if(p>mx){mx=p;f0=f}}
 if(!(tot>0))return{f0:0,snr:0};let s=0;for(let k=0;k<fr.length;k++){if(Math.abs(fr[k]-f0)<=.12||(2*f0<=4&&Math.abs(fr[k]-2*f0)<=.12))s+=P[k]}
 return{f0,snr:s/tot}}
// ¿Hay un dedo cubriendo la cámara y la imagen es estable? (para empezar a contar). rgb = [[r,g,b]…]; ts en ms. Mira los últimos 3 s.
function ppgEstableAhora(ts,rgb,dedo){const n=ts.length;if(n<30)return false;const t1=ts[n-1];let k=n-1;while(k>0&&t1-ts[k-1]<=3000)k--;
 if(t1-ts[k]<2700)return false;let sat=0,a=0,na=0,b=0,nb=0;const tm=t1-1500;
 for(let j=k;j<n;j++){const p=rgb[j];if(!dedo(p[0],p[1],p[2]))return false;if(p[0]>=254.5)sat++;if(ts[j]<tm){a+=p[0];na++}else{b+=p[0];nb++}}
 if(sat>.05*(n-k)||!na||!nb)return false;return Math.abs(a/na-b/nb)<5}
// Análisis completo de un tramo. ts (ms), r (rojo medio), dedoFrac (fracción de fotogramas con dedo, 0–1). Devuelve {lpm, calidad, motivos, nota, …}
function ppgAnaliza(ts,r,dedoFrac){const R={lpm:null,calidad:'no fiable',motivos:[],nota:'',latidos:0,seg:0,snr:0,difEsp:null,limpios:0};
 if(!ts||ts.length<50){R.motivos.push('hay muy pocos datos');return R}
 let gap=0;for(let i=1;i<ts.length;i++)if(ts[i]-ts[i-1]>gap)gap=ts[i]-ts[i-1];
 const rs=ppgRemuestrea(ts,r,PPG_FS),fs=PPG_FS;let z=ppgBanda(rs.x,fs,.6,4);for(let i=0;i<z.length;i++)z[i]=-z[i];
 const b=Math.round(PPG_REC_BORDE*fs);if(z.length<=2*b+fs){R.motivos.push('el tramo es demasiado corto');return R}z=z.slice(b,z.length-b);R.seg=z.length/fs;
 const pk=ppgPicos(z,fs);R.latidos=pk.length;const esp=ppgEspectro(z,fs);R.snr=esp.snr;
 const ibi=[];for(let i=1;i<pk.length;i++)ibi.push(pk[i]-pk[i-1]);
 if(ibi.length<8){R.motivos.push('no se distinguen latidos claros');return ppgDecide(R,dedoFrac,gap)}
 const md=ppgMediana(ibi),lim=ibi.filter(x=>x>=.6*md&&x<=1.4*md);R.limpios=lim.length/ibi.length;
 const m=lim.reduce((p,q)=>p+q,0)/lim.length;R.lpmBruto=60/m;R.difEsp=Math.abs(esp.f0*60-60/m);
 // pulso al principio y al final del tramo (por si cambia, p. ej. justo después de un esfuerzo)
 const mitad=pk.length>>1,h=(a,c)=>{const q=[];for(let i=Math.max(1,a);i<c;i++){const x=pk[i]-pk[i-1];if(x>=.6*md&&x<=1.4*md)q.push(x)}return q.length>3?60*q.length/q.reduce((p,s)=>p+s,0):null};
 R.lpm1=h(0,mitad);R.lpm2=h(mitad,pk.length);
 return ppgDecide(R,dedoFrac,gap)}
// Decide la calidad con umbrales propios. Si no es fiable, lpm queda en null.
function ppgDecide(R,dedoFrac,gap){const M=R.motivos;
 if(R.seg<PPG_MIN_SEG)M.push('la señal estable ha durado poco ('+Math.round(R.seg)+' s)');
 if(dedoFrac!=null&&dedoFrac<.95)M.push('el dedo se ha movido o se ha levantado de la cámara');
 if(gap>800)M.push('la cámara dejó de enviar imagen durante un momento');
 if(R.latidos>=8){
  if(R.snr<.4)M.push('la señal del pulso es muy débil o está mezclada con ruido');
  if(R.difEsp!=null&&R.difEsp>5)M.push('los latidos detectados no cuadran entre sí');
  if(R.limpios<.8)M.push('se han perdido o duplicado demasiados latidos')}
 if(M.length){R.calidad='no fiable';R.lpm=null;return R}
 R.lpm=Math.round(R.lpmBruto);
 R.calidad=R.snr>=.6&&R.difEsp<=2&&R.limpios>=.92?'buena':'aceptable';
 if(R.lpm1&&R.lpm2&&Math.abs(R.lpm1-R.lpm2)>=10)R.nota='El pulso fue cambiando durante la medición (de '+Math.round(R.lpm1)+' a '+Math.round(R.lpm2)+' lpm): la media no representa un valor de reposo.';
 return R}
