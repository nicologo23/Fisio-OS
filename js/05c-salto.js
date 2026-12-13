// Pestaña Salto de la ficha del paciente: analiza un vídeo fotograma a fotograma, calcula la altura del salto y guarda los resultados.
// El vídeo NO se guarda en ningún sitio (solo se ve mientras la pantalla está abierta); se guardan únicamente los números del salto.
// Registro de cada salto (st.clients[].saltos[], tipo de registro «salto»): {id,date,tipo,fps,fd,fa,fc?,fi?,cajon?,note?,video?}
//   fd = fotograma de despegue (primero sin contacto), fa = fotograma de aterrizaje (primero con contacto), fc = contacto inicial (solo Drop jump),
//   cajon = altura del cajón en cm (solo Drop jump, opcional: nunca se rellena sola), fi = inicio del contramovimiento (solo CMJ, opcional).
//   Lo demás (tiempo de vuelo, altura, RSI…) se CALCULA al mostrarlo, nunca se guarda: así no puede quedar desfasado.
const SJ_TIPOS=['CMJ','SJ','Abalakov','Drop jump','Otro'];
const SJ_G=9.81;
const sjRecordado=()=>{try{const n=Number(localStorage.getItem('plan_sjfps'));return n>=1&&n<=2000?n:0}catch(e){return 0}};   // último valor elegido en este dispositivo (clave opcional)
const sjGuardaFps=n=>{try{localStorage.setItem('plan_sjfps',String(n))}catch(e){}};
let sj={conf:false,c:'',url:'',name:'',est:'',ok:false,cabOk:null,meta:false,id:0,auto:null,dt:0,irr:false,n:0,fps:240,tipo:'CMJ',date:'',fd:null,fa:null,fc:null,fi:null,cajon:null,note:'',dur:0,real:null,err:'',del:'',cmp:'',les:''};
sj.fps=sjRecordado()||240;
let sje=null;   // borrador (solo en memoria) del salto guardado que se está corrigiendo: {id,date,tipo,fps,fd,fa,fc,fi,cajon,note} con los campos como texto; null = no se edita ninguno

const sjFr=(x,d=1)=>(Math.round(x*Math.pow(10,d))/Math.pow(10,d)).toLocaleString('es-ES',{minimumFractionDigits:d,maximumFractionDigits:d});
const sjEnt=v=>{const n=numEst(v);return n!=null&&Number.isInteger(n)&&n>=0&&n<=10000000?n:null};
const sjFps=v=>{const n=numEst(v);return n!=null&&n>=1&&n<=2000?n:null};
// Lee la cabecera del archivo (.mov/.mp4) SIN cargarlo entero: cuántos fotogramas tiene el vídeo y cuánto dura el SONIDO.
// El sonido siempre va en tiempo real aunque el vídeo venga ralentizado, así que fotogramas / duración del sonido = fotogramas por segundo a los que se grabó.
async function sjCabecera(f){
  const rd=async(o,l)=>new DataView(await f.slice(o,o+l).arrayBuffer());
  const caja=(dv,o,fin)=>{if(o+8>fin)return null;let t=dv.getUint32(o),h=8;const ty=String.fromCharCode(dv.getUint8(o+4),dv.getUint8(o+5),dv.getUint8(o+6),dv.getUint8(o+7));
    if(t==1){if(o+16>fin)return null;t=dv.getUint32(o+8)*4294967296+dv.getUint32(o+12);h=16}else if(t==0)t=fin-o;
    return t<h||o+t>fin?null:{ty,o,h,fin:o+t}};
  let o=0,moov=null;const total=f.size;
  while(o+16<=total){const dv=await rd(o,16);const b=caja(dv,0,total-o+0);if(!b)break;
    let ty=b.ty,sz=dv.getUint32(0),h=8;if(sz==1){sz=dv.getUint32(8)*4294967296+dv.getUint32(12);h=16}else if(sz==0)sz=total-o;
    if(ty=='moov'){if(sz>64*1048576)return null;moov=await rd(o+h,sz-h);break}
    if(sz<8)break;o+=sz}
  if(!moov)return null;
  const hijos=(dv,a,z)=>{const L=[];let p=a;for(;;){const b=caja(dv,p,z);if(!b)break;L.push(b);p=b.fin}return L};
  const res={};
  for(const t of hijos(moov,0,moov.byteLength).filter(x=>x.ty=='trak')){
    const md=hijos(moov,t.o+t.h,t.fin).find(x=>x.ty=='mdia');if(!md)continue;const K=hijos(moov,md.o+md.h,md.fin);
    const hd=K.find(x=>x.ty=='hdlr'),mh=K.find(x=>x.ty=='mdhd'),mi=K.find(x=>x.ty=='minf');if(!hd||!mh)continue;
    const tipo=String.fromCharCode(moov.getUint8(hd.o+hd.h+8),moov.getUint8(hd.o+hd.h+9),moov.getUint8(hd.o+hd.h+10),moov.getUint8(hd.o+hd.h+11));
    const q=mh.o+mh.h,v1=moov.getUint8(q)==1,ts=moov.getUint32(v1?q+20:q+12),du=v1?moov.getUint32(q+24)*4294967296+moov.getUint32(q+28):moov.getUint32(q+16);
    const r={dur:ts?du/ts:0};
    if(tipo=='vide'&&mi){const sb=hijos(moov,mi.o+mi.h,mi.fin).find(x=>x.ty=='stbl');if(sb){const SB=hijos(moov,sb.o+sb.h,sb.fin),sz=SB.find(x=>x.ty=='stsz'),st=SB.find(x=>x.ty=='stts');if(sz)r.n=moov.getUint32(sz.o+sz.h+8);
      if(st&&ts){const c=moov.getUint32(st.o+st.h+4),D={};let q2=st.o+st.h+8;for(let i=0;i<c&&q2+8<=st.fin;i++,q2+=8){const k=moov.getUint32(q2+4);D[k]=(D[k]||0)+moov.getUint32(q2)}
        const ks=Object.keys(D).map(Number).filter(k=>k>0).sort((a,b)=>D[b]-D[a]);if(ks.length){r.dt=ks[0]/ts;r.irr=ks.some(k=>Math.abs(k/ks[0]-1)>0.02&&D[k]>1)}}}}
    res[tipo]=r}
  return res.vide?{n:res.vide.n,vdur:res.vide.dur,dt:res.vide.dt||0,irr:!!res.vide.irr,adur:res.soun&&res.soun.dur>0?res.soun.dur:0}:null}
// Velocidades de grabación habituales: se redondea a la más cercana si está a menos de un 8 %
const sjFpsNormales=[24,25,30,48,50,60,100,120,200,240,250,480,960];
const sjAjusta=x=>{let b=null;for(const n of sjFpsNormales)if(Math.abs(x/n-1)<0.08&&(b==null||Math.abs(x/n-1)<Math.abs(x/b-1)))b=n;return b};
async function sjLeer(f,id){
  let h=null;try{h=await sjCabecera(f)}catch(e){}
  if(id!==sj.id)return;
  if(h&&h.adur>0&&h.n>0){const real=h.n/h.adur,fp=sjAjusta(real);sj.auto={n:h.n,adur:h.adur,vdur:h.vdur,real:real,fps:fp};if(fp&&!(h.vdur>0&&Math.abs(h.adur/h.vdur-1)<0.03)){sj.fps=fp;sj.conf=true;const i=$('#sjfps');if(i)i.value=fp;sjGuardaFps(fp);sjFpsPintar()}}
  else if(h)sj.auto={n:h.n,adur:0,vdur:h.vdur};
  if(h&&h.dt>=0.0004&&h.dt<=0.2){sj.dt=h.dt;sj.irr=h.irr}   // la cabecera dice cada cuánto va cada fotograma: no hace falta reproducir para medir
  sj.cabOk=!!sj.dt;sjDecidir()}
// ---- Ecuaciones comunes: metros y segundos, SIN redondear (solo se redondea al mostrar). Si falta un dato o el denominador no es positivo → null ----
const sjPos=x=>typeof x=='number'&&isFinite(x)&&x>0;
const sjH=t=>SJ_G*t*t/8;                                                   // altura (m) = g·t²/8, con t = tiempo de vuelo (s)
const sjIE=(cmj,sjh)=>sjPos(cmj)&&sjPos(sjh)?(cmj-sjh)/sjh*100:null;      // IE (%) = [(CMJ − SJ) / SJ] × 100
const sjIUB=(abk,cmj)=>sjPos(abk)&&sjPos(cmj)?(abk-cmj)/cmj*100:null;      // IUB (%) = [(Abalakov − CMJ) / CMJ] × 100
const sjRSI=(h,tc)=>sjPos(h)&&sjPos(tc)?h/tc:null;                         // RSI (m/s) = altura (m) / tiempo de contacto (s)
const sjRSIm=(h,ti)=>sjPos(h)&&sjPos(ti)?h/ti:null;                        // RSI-mod (m/s) = altura del CMJ (m) / tiempo hasta el despegue (s)
const sjDRI=(h,caida,tc)=>sjPos(h)&&sjPos(caida)&&sjPos(tc)?(h+caida)/(SJ_G*tc*tc):null;   // DRI = (altura + altura de caída) / (g·tc²), SIN factor ½
const sjCajTxt=x=>sjFr(x,Number.isInteger(x)?0:1)+' cm';
const sjCaj=v=>{const n=numEst(v);return n!=null&&n>0&&n<=200?Math.round(n*10)/10:null};   // altura del cajón (cm): solo si el usuario la ha escrito o elegido
// Cálculos a partir de las marcas. Altura por tiempo de vuelo: h = g·t²/8 (t = fotogramas de vuelo / fotogramas por segundo).
// Marcas: fd despegue, fa aterrizaje; Drop jump: fc contacto inicial (+ cajón en cm, opcional); CMJ: fi inicio del contramovimiento (opcional).
function sjRes(s){
  const fps=s.fps,o={ok:false,msg:''};if(!sjPos(fps))return o;
  if(s.fd==null||s.fa==null){o.msg='Marca el despegue y el aterrizaje para ver el resultado.';return o}
  if(s.fa<=s.fd){o.msg='El aterrizaje tiene que ser posterior al despegue.';return o}
  o.ok=true;o.fv=s.fa-s.fd;o.t=o.fv/fps;o.hm=sjH(o.t);o.h=100*o.hm;     // hm en metros (sin redondear), h en cm
  if(s.tipo=='Drop jump'){
    if(s.fc==null)o.msg='Marca también el contacto inicial para calcular el tiempo de contacto y el RSI.';
    else if(s.fc>=s.fd){o.msg='El contacto inicial tiene que ser anterior al despegue.';o.err=1}
    else{o.fcn=s.fd-s.fc;o.tc=o.fcn/fps;o.tcms=o.tc*1000;o.rsi=sjRSI(o.hm,o.tc);
      if(sjPos(s.cajon)){o.caj=s.cajon;o.dri=sjDRI(o.hm,s.cajon/100,o.tc)}
      else o.msg='Opcional: indica la altura del cajón para calcular el DRI estimado.'}}
  else if(s.tipo=='CMJ'){
    if(s.fi==null)o.msg='Opcional: marca el inicio del contramovimiento para calcular el RSI-mod.';
    else if(s.fi>=s.fd){o.msg='El inicio del contramovimiento tiene que ser anterior al despegue.';o.err=1}
    else{o.fin=s.fd-s.fi;o.ti=o.fin/fps;o.tims=o.ti*1000;o.rsim=sjRSIm(o.hm,o.ti)}}
  return o}
const sjDe=c=>(c.saltos||[]).slice().sort((a,b)=>(a.date<b.date?1:a.date>b.date?-1:0));
// Un «grupo» reúne los intentos comparables: la misma modalidad y, en el Drop jump, la misma altura de cajón (nunca se mezclan cajones distintos)
const sjGrupo=s=>s.tipo=='Drop jump'?'Drop jump · '+(sjPos(s.cajon)?'cajón '+sjCajTxt(s.cajon):'cajón sin registrar'):s.tipo;
// Todos los intentos válidos con su número dentro de (fecha, grupo): el intento n es el n-ésimo guardado ese día
function sjIntentos(c){
  const L=(c.saltos||[]).map(s=>({s,r:sjRes(s)})).filter(x=>x.r.ok),cnt={};
  L.forEach(x=>{x.g=sjGrupo(x.s);const k=x.s.date+'|'+x.g;x.n=cnt[k]=(cnt[k]||0)+1});
  L.forEach(x=>{x.nt=cnt[x.s.date+'|'+x.g]});return L}
// El intento con el índice MÁS ALTO (no el de mayor altura): RSI, contacto y DRI salen siempre del MISMO intento
const sjMej=(A,k)=>A.reduce((b,x)=>x.r[k]!=null&&(!b||x.r[k]>b.r[k])?x:b,null);
// Para cada día: mejor altura de cada tipo (IE, IUB) y los intentos con tiempo (Drop jump por cajón y CMJ) con su intento comparable anterior
function sjSesiones(c){
  const M={};sjIntentos(c).forEach(x=>{const d=M[x.s.date]=M[x.s.date]||{date:x.s.date,best:{},A:[]};d.A.push(x);if(!d.best[x.s.tipo]||x.r.h>d.best[x.s.tipo])d.best[x.s.tipo]=x.r.h});
  const S=Object.values(M).sort((a,b)=>a.date<b.date?1:-1);
  S.forEach(d=>{const b=d.best;d.elas=sjIE(b.CMJ,b.SJ);d.brazos=sjIUB(b.Abalakov,b.CMJ);
    const G={};d.A.filter(x=>x.s.tipo=='Drop jump').forEach(x=>(G[x.g]=G[x.g]||{g:x.g,cajon:sjPos(x.s.cajon)?x.s.cajon:null,att:[]}).att.push(x));
    d.dj=Object.values(G).map(g=>(g.mej=sjMej(g.att,'rsi'),g));
    const cm=d.A.filter(x=>x.s.tipo=='CMJ');d.cm={att:cm,mej:sjMej(cm,'rsim')}});
  // Intento comparable ANTERIOR: el mejor del día anterior más reciente con el mismo grupo (mismo cajón) y el índice calculado
  S.forEach((d,i)=>{d.dj.forEach(g=>{g.prev=null;g.otro=false;for(let j=i+1;j<S.length;j++){const q=S[j].dj.find(h=>h.g==g.g&&h.mej);if(q){g.prev={date:S[j].date,a:q.mej};break}}
      if(!g.prev)g.otro=S.slice(i+1).some(e=>e.dj.some(h=>h.mej))});
    d.cm.prev=null;for(let j=i+1;j<S.length;j++)if(S[j].cm.mej){d.cm.prev={date:S[j].date,a:S[j].cm.mej};break}});
  return S}
// Cambio entre dos intentos comparables: variación relativa de la altura y del tiempo; ±5 % se considera «similar» (criterio de Fisio-OS, no validado: un fotograma a 240 fps ya son ~2 % de un contacto de 200 ms)
const SJ_TOL=0.05,sjSgn=x=>x>SJ_TOL?1:x<-SJ_TOL?-1:0;
const sjCamb=(a,b,kt)=>{const dh=(b.hm-a.hm)/a.hm,dt=(b[kt]-a[kt])/a[kt];return{dh,dt,h:sjSgn(dh),t:sjSgn(dt)}};
const sjCausa=(ch,nt)=>{const p=[];if(ch.h)p.push(ch.h>0?'mayor altura de salto':'menor altura de salto');if(ch.t)p.push((ch.t>0?'mayor ':'menor ')+nt);
  return!p.length?'altura y tiempo similares (cambios inferiores al 5 %)':p.length==1?p[0]:'una combinación de ambos factores ('+p.join(' y ')+')'};

// Interpretación DESCRIPTIVA de los índices (texto aportado por el usuario, 27–28/11/2026): no son puntos de corte validados ni un baremo clínico.
// Cada fila: [límite inferior (incluido), nombre corto, resumen, aspectos que valorar]. Se elige la última fila cuyo límite es <= valor.
const SJ_IE=[[-1e9,'Negativo','CMJ inferior al SJ','Técnica, fatiga, dolor o error de medición.'],
  [0,'Escaso','Escaso incremento con contramovimiento','Estrategia excéntrica, frenado y transición.'],
  [5,'Moderado','Incremento moderado','Interpretar junto con las alturas absolutas.'],
  [10,'Considerable','Incremento considerable','Beneficio relevante del contramovimiento.'],
  [20,'Elevado','Incremento relativo elevado','Comprobar si existe un rendimiento reducido en SJ.']];
const SJ_IUB=[[-1e9,'Negativo','ABK inferior al CMJ','Revisar ejecución, dolor o error de medición.'],
  [0,'Muy reducido','Contribución relativa muy reducida','Coordinación y sincronización del braceo.'],
  [5,'Reducido','Contribución reducida','Técnica y amplitud del braceo.'],
  [10,'Considerable','Contribución considerable','Beneficio relevante de la acción de los brazos.'],
  [20,'Elevado','Contribución elevada','Incremento relativo elevado con braceo.'],
  [30,'Muy elevado','Contribución muy elevada','Revisar también el rendimiento del CMJ sin brazos.']];
const sjInterp=(T,x)=>{if(x==null||!isFinite(x))return null;let r=T[0];T.forEach(f=>{if(x>=f[0])r=f});return{corto:r[1],txt:r[2],ver:r[3]}};
const sjRangoTxt=T=>T.map((f,i)=>{const lo=f[0]<-1e8?null:f[0],hi=T[i+1]?T[i+1][0]:null;return(lo==null?'Menor de 0 %':hi==null?lo+' % o superior':(i==1?'De ':'')+lo+' a menos de '+hi+' %')+': <b>'+f[1]+'</b> — '+f[2]+'. '+f[3]}).map(x=>'<li>'+x+'</li>').join('');
// RSI: la referencia de 250 ms es convencional y orientativa; no determina por sí sola la calidad de la función reactiva
const SJ_RSI_T=[['Contacto inferior a 250 ms','Contacto breve, compatible con una tarea reactiva rápida según la clasificación convencional.'],
  ['Contacto igual o superior a 250 ms','Mayor tiempo disponible para generar impulso. Valorar la estrategia de rebote.'],
  ['RSI superior al histórico comparable','Mayor altura relativa al tiempo de contacto.'],
  ['RSI inferior al histórico comparable','Menor altura relativa al tiempo de contacto. Revisar ambas variables.']];
const SJ_DRI_T=[['DRI superior al histórico comparable','Mayor puntuación de rendimiento de rebote según el índice.'],
  ['DRI inferior al histórico comparable','Menor puntuación de rendimiento de rebote según el índice.'],
  ['Misma altura de salto y menor contacto','Incremento del DRI por reducción del tiempo de contacto.'],
  ['Misma altura de salto y mayor contacto','Descenso del DRI por prolongación del tiempo de contacto.'],
  ['Mayor altura de caída','Aumenta la demanda de caída incorporada a la ecuación.'],
  ['Sin registros comparables','Evaluación inicial de referencia individual.']];
const SJ_MOD_T=[['Misma altura y menor tiempo hasta el despegue','Incremento del RSI-mod por una ejecución más rápida.'],
  ['Misma altura y mayor tiempo hasta el despegue','Reducción del RSI-mod por una ejecución más prolongada.'],
  ['Mayor altura con un tiempo similar','Incremento asociado a un mayor rendimiento de salto.'],
  ['Menor altura con un tiempo similar','Reducción asociada a un menor rendimiento de salto.']];
// Percentiles de Sole et al. (2018), CMJ sobre plataforma de fuerzas, 151 deportistas universitarios NCAA División I (76 hombres, 75 mujeres), RSI-mod en m/s
const SJ_SOLE={m:[[5,0.257],[10,0.308],[25,0.352],[50,0.419],[75,0.492],[90,0.547],[95,0.604],[97,0.630]],f:[[5,0.173],[10,0.202],[25,0.248],[50,0.308],[75,0.379],[90,0.434],[95,0.461],[97,0.497]]};
// Agrupación DESCRIPTIVA propuesta para Fisio-OS (no es una clasificación validada por el estudio)
function sjRefMod(x,sx){const T=SJ_SOLE[sx];if(!T||!sjPos(x))return null;const P=p=>T.find(a=>a[0]==p)[1];
  return x<P(10)?'Muy inferior a la referencia':x<P(25)?'Inferior a la referencia':x<P(75)?'Intervalo central de referencia':x<P(90)?'Superior a la referencia':'Muy superior a la referencia'}
const sjEdadN=c=>{const n=parseInt(paEdad(c),10);return Number.isFinite(n)?n:null};
const SJ_INFO={
  ie:{n:'Índice de elasticidad',a:'IE',u:'%',d:'Incremento porcentual de la altura del salto al incorporar un contramovimiento respecto a un salto desde una posición estática.',e:'IE = [(CMJ − SJ) / SJ] × 100',acl:'Un índice elevado no implica necesariamente una mejor capacidad elástica: puede deberse también a un rendimiento reducido en el SJ. No mide directamente la elasticidad tendinosa.'},
  iub:{n:'Índice de utilización de brazos',a:'IUB',u:'%',d:'Incremento porcentual de la altura del salto al incorporar la acción de los brazos.',e:'IUB = [(Abalakov − CMJ) / CMJ] × 100',acl:'Este índice no mide exclusivamente la fuerza de los brazos ni permite diagnosticar por sí solo un déficit de coordinación.'},
  rsi:{n:'Reactive Strength Index',a:'RSI',u:'m/s',d:'Relaciona la altura alcanzada durante el rebote con el tiempo disponible en contacto con el suelo. Permite explorar el rendimiento reactivo durante acciones que implican el ciclo estiramiento-acortamiento.',e:'Tiempo de contacto = (fotograma de despegue − fotograma de contacto inicial) / FPS · RSI = altura del salto (m) / tiempo de contacto (s)',acl:'La referencia de 250 ms es orientativa y no determina por sí sola la calidad de la función reactiva. Conviene comparar saltos desde la misma altura de cajón y bajo el mismo protocolo, y no tomar automáticamente cualquier incremento como una mejora clínicamente significativa.'},
  rsim:{n:'Reactive Strength Index modificado',a:'RSI-mod',u:'m/s',d:'Relaciona la altura alcanzada en el CMJ con el tiempo que necesita el deportista para ejecutar el contramovimiento y despegar. Permite detectar cambios en la estrategia de salto incluso cuando la altura alcanzada permanece constante.',e:'Tiempo hasta el despegue = (fotograma de despegue − fotograma de inicio del contramovimiento) / FPS · RSI-mod = altura del CMJ (m) / tiempo hasta el despegue (s)',acl:'No es una medida directa de la tasa de producción de fuerza (RFD). El inicio del contramovimiento es el primer fotograma con movimiento descendente desde la posición inicial estática, no el de máxima flexión.'},
  dri:{n:'Dynamic Rebound Index (estimado)',a:'DRI',u:'sin unidad',d:'Índice de rendimiento reactivo que incorpora la demanda de la caída previa al rebote, la altura alcanzada y el tiempo de contacto al cuadrado.',e:'DRI = (altura del salto + altura de caída) / (g × tiempo de contacto²) · alturas en m, tiempo en s, g = 9,81 m/s² · sin factor ½',acl:'Sin plataforma de fuerzas se usa la altura nominal del cajón como altura de caída, sin correcciones: por eso se llama «DRI estimado». Hoy no hay baremos poblacionales validados. Al estar el contacto elevado al cuadrado, el índice es más sensible tanto a cambios reales como a errores al elegir fotogramas; no se afirma que sea más fiable ni más reproducible que el RSI.'}};

function sjAjustar(c){if(sj.c!=c.id){sje=null;sjSoltar();sj.c=c.id;sj.date=today();sj.tipo='CMJ';sj.fd=sj.fa=sj.fc=sj.fi=null;sj.cajon=null;sj.note='';sj.del='';sj.cmp='';sj.les=''}if(!sj.date)sj.date=today()}
function sjSoltar(){if(sj.url){try{URL.revokeObjectURL(sj.url)}catch(e){}}sj.url='';sj.name='';sj.est='';sj.ok=false;clearTimeout(sj.tm);sj.medido=false;sj.cabOk=null;sj.meta=false;sj.dt=0;sj.irr=false;sj.auto=null;sj.conf=false;sj.id++;sj.n=0;sj.dur=0;sj.real=null;sj.err=''}
const sjV=()=>$('#sjv');
// Dos relojes distintos: la LÍNEA DE TIEMPO DEL VÍDEO (sj.dt = segundos del vídeo entre un fotograma y el siguiente, medido) y el TIEMPO REAL
// (cada fotograma dura 1/sj.fps s reales, con sj.fps = fotogramas por segundo a los que se grabó). El iPhone puede entregar el vídeo
// ya ralentizado, y entonces no coinciden: se avanza por la línea de tiempo del vídeo y se calcula con el tiempo real.
const sjDt=()=>sj.dt||(sj.fps?1/sj.fps:0);
const sjTot=()=>sj.dur&&sjDt()?Math.max(1,Math.round(sj.dur/sjDt())):0;
const sjT=n=>(n+0.5)*sjDt();        // se pide el centro del fotograma, así no depende de redondeos
function sjIr(n){const v=sjV();if(!v||!sj.url)return;const t=sjTot();n=Math.max(0,Math.min(t?t-1:0,Math.round(n)));sj.n=n;try{v.currentTime=sjT(n)}catch(e){}sjPintar()}
// Fotograma en el que está de verdad el vídeo (puede no coincidir si los fotogramas por segundo no son los del vídeo)
function sjSeek(){const v=sjV();if(!v)return;sj.real=Math.floor(v.currentTime/sjDt()+1e-3);sjPintar()}
// Mensaje de estado de la carga (así se ve qué pasa si el móvil tarda o no puede abrir el vídeo)
function sjEst(t,mal){sj.est=t;const e=$('#sjest');if(e){e.textContent=t;e.classList.toggle('sjw',!!mal)}}
function sjMeta(){const v=sjV();if(!v)return;sj.dur=v.duration||0;sj.err='';sj.ok=true;sj.meta=true;sj.medido=false;clearTimeout(sj.tm);
  sjEst('Vídeo abierto ('+v.videoWidth+'×'+v.videoHeight+' px, '+sjFr(sj.dur,2)+' s). Midiendo sus fotogramas…');
  if(sj.cabOk===null)setTimeout(()=>{if(sj.cabOk===null){sj.cabOk=false;sjDecidir()}},3000);
  sjDecidir()}
// Con la cabecera del archivo ya se sabe el paso de fotograma; si no (otro formato), se mide reproduciendo un instante
function sjDecidir(){const v=sjV();if(!v||!sj.meta||sj.cabOk===null||sj.medido)return;
  if(sj.dt){sj.medido=true;sjListo();return}
  sj.medido=true;
  if(v.readyState>=3)sjMedir(v);else{let h=0;const go=()=>{if(h)return;h=1;sjMedir(v)};v.addEventListener('canplay',go,{once:true});setTimeout(go,4000)}}
function sjListo(){sjInforme();if(sj.n>=sjTot())sj.n=0;sjIr(sj.n);const r=$('#sjr');if(r)r.max=Math.max(0,sjTot()-1)}
// Mide cuánto dura un fotograma en la línea de tiempo del vídeo: se reproduce muy despacio y en silencio un instante y se anotan las marcas de tiempo
function sjMedir(v){
  let t=[],hecho=false,tm=0;
  const fin=()=>{if(hecho)return;hecho=true;clearTimeout(tm);try{v.pause();v.playbackRate=1}catch(e){}
    const d=[];for(let i=1;i<t.length;i++)if(t[i]>t[i-1])d.push(t[i]-t[i-1]);
    if(d.length>=3){const m=Math.min.apply(null,d);if(m>=0.0004&&m<=0.2){sj.dt=m;sj.irr=d.some(x=>Math.abs(x/m-Math.round(x/m))>0.25)}}
    if(sj.dt&&!sj.irr)sjVerificar(v,sjListo);else sjListo()};
  if(!('requestVideoFrameCallback' in v)){fin();return}
  const cb=(now,md)=>{if(hecho)return;t.push(md.mediaTime);if(t.length>=14)fin();else v.requestVideoFrameCallback(cb)};
  try{v.playbackRate=0.1;v.requestVideoFrameCallback(cb);const p=v.play();if(p&&p.catch)p.catch(fin);tm=setTimeout(fin,7000)}catch(e){fin()}}
// Comprobación: en un vídeo uniforme, el fotograma n está en n·dt (respecto al primero). Si no, la cámara lenta está aplicada a trozos
function sjVerificar(v,fin){
  const tot=sjTot(),L=[0,Math.floor(tot/2),Math.floor(tot*0.75),tot-1].filter((x,i,a)=>a.indexOf(x)==i),dt=sj.dt,P={};let i=0,tm=0;
  const sig=()=>{clearTimeout(tm);if(i>=L.length){const o=P[0];if(o!=null)for(const n of L)if(P[n]!=null&&Math.abs(P[n]-o-n*dt)>1.5*dt)sj.irr=true;fin();return}
    const n=L[i++];let ok=false;const go=(now,md)=>{if(ok)return;ok=true;P[n]=md.mediaTime;sig()};
    try{v.requestVideoFrameCallback(go);v.currentTime=(n+0.5)*dt}catch(e){ok=true;sig();return}
    tm=setTimeout(()=>{if(!ok){ok=true;sig()}},900)};
  if(!('requestVideoFrameCallback' in v)){fin();return}
  sig()}
function sjInforme(){
  const v=sjV(),dt=sjDt(),fv=1/dt,tot=sjTot(),A=sj.auto;let m='Vídeo listo: '+(v?v.videoWidth+'×'+v.videoHeight+' px, ':'')+sjFr(sj.dur,2)+' s de vídeo'+(sj.dt?', '+tot+' fotogramas':'')+'. ',mal=false;
  if(A&&A.adur>0){
    const igual=A.vdur>0&&Math.abs(A.adur/A.vdur-1)<0.03;
    if(!igual)m+='Por el sonido, el clip duró '+sjFr(A.adur,2)+' s reales: '+A.n+' fotogramas en ese tiempo son unos '+sjFr(A.real,0)+' por segundo'+(A.fps?', así que se grabó a '+A.fps+' fps':'')+'. ';
    if(A.vdur>0&&Math.abs(A.adur/A.vdur-1)<0.03){m+='⚠ El sonido dura lo mismo que el vídeo: o es un vídeo normal, o el iPhone lo ha convertido (por ejemplo al recortarlo en Fotos) y ha estirado también el sonido. En ese caso el archivo no dice a qué velocidad se grabó: elige tú abajo los fotogramas por segundo (30 o 60 si era normal; 120 o 240 si era cámara lenta).';mal=true}
    else if(A.fps&&sj.fps==A.fps)m+='Ya he puesto '+A.fps+' fotogramas por segundo abajo.';
    else if(A.fps){m+='⚠ Abajo tienes '+sj.fps+'; si no lo cambiaste tú a propósito, vuelve a poner '+A.fps+'.';mal=true}
    else{m+='⚠ No coincide con una velocidad de grabación habitual: revisa los fotogramas por segundo de abajo.';mal=true}}
  else if(!sj.dt)m+='No he podido medir sus fotogramas. Elige abajo a cuántos fotogramas por segundo grabaste.';
  else{m+='Este vídeo no trae sonido, así que no puedo saber a qué velocidad se grabó (su línea de tiempo va a '+sjFr(fv,0)+' fotogramas por segundo). Elige abajo cómo lo grabaste: 30 o 60 si era normal; 120 o 240 si era cámara lenta.';mal=true}
  if(sj.irr){m+=' ⚠ La velocidad del vídeo no es uniforme (cámara lenta aplicada a trozos): las medidas no serían fiables. Usa el vídeo original sin editar.';mal=true}
  sjEst(m,mal)}
function sjEsperar(){clearTimeout(sj.tm);sj.tm=setTimeout(()=>{if(sj.url&&!sj.ok)sjEst('El vídeo todavía no se ha abierto. Si es muy largo o pesado, espera unos segundos más. Si no aparece, prueba a elegirlo desde la app Archivos o a grabar un clip más corto.',true)},8000)}
function sjErr(){const v=sjV(),c=v&&v.error?v.error.code:'?';sj.err='Este navegador no ha podido abrir ese vídeo (código '+c+'). Prueba con el archivo original de la cámara (.mov o .mp4).';const e=$('#sjerr');if(e)e.textContent=sj.err;sjEst('No se pudo abrir el vídeo.',true)}

function sjFpsHTML(){return`<div class="segc sjfcs" role="group" aria-label="Fotogramas por segundo">${[30,60,120,240].map(n=>`<button data-a="sjf" data-v="${n}" class="${sj.conf&&sj.fps==n?'on':''}">${n}</button>`).join('')}</div><label class="lb sjfo">Otro valor<input id="sjfps" inputmode="decimal" value="${sj.fps}"></label>`}
function sjFpsPintar(){const e=$('#sjfc');if(e)e.innerHTML=sjFpsHTML()}
function sjMarcasHTML(){
  const m=[['fd','Despegue','Primer fotograma con los pies en el aire'],['fa','Aterrizaje','Primer fotograma con los pies en contacto']];
  if(sj.tipo=='Drop jump')m.unshift(['fc','Contacto inicial','Primer fotograma al caer desde el cajón']);
  if(sj.tipo=='CMJ')m.unshift(['fi','Inicio del contramovimiento','Primer fotograma con movimiento descendente desde la posición inicial estática (no la máxima flexión)']);
  return m.map(([k,t,h])=>`<div class="sjm"><button class="chip" data-a="sjm" data-v="${k}" title="${h}">Marcar ${t.toLowerCase()}</button><input id="sjm-${k}" class="sjmi" inputmode="numeric" aria-label="Fotograma de ${t.toLowerCase()}" placeholder="—" value="${sj[k]==null?'':sj[k]}"><button class="chip" data-a="sjg" data-v="${k}" ${sj[k]==null?'disabled':''}>Ir</button></div>`).join('')}
// Altura del cajón (solo Drop jump): el usuario la escribe o la elige; nunca se rellena sola
function sjCajHTML(){if(sj.tipo!='Drop jump')return'';
  return`<div class="sjcaj"><label class="lb">Altura del cajón (cm)<input id="sjcaj" inputmode="decimal" autocomplete="off" placeholder="Sin indicar" value="${sj.cajon==null?'':String(sj.cajon).replace('.',',')}"></label><div class="segc sjcjs" role="group" aria-label="Alturas habituales del cajón">${[20,30,40,50,60].map(n=>`<button data-a="sjcj" data-v="${n}" class="${sj.cajon==n?'on':''}">${n}</button>`).join('')}</div><p class="mut prnote">Opcional: sin la altura del cajón no se calcula el DRI estimado. Se usa la altura nominal del cajón como altura de caída, sin correcciones.</p></div>`}
function sjCajPintar(){const e=$('#sjcj');if(e)e.innerHTML=sjCajHTML()}
function sjInfoHTML(){
  const t=sjTot(),r=sjRes(sj),desv=sj.real!=null&&sj.url&&sj.real!=sj.n,ver=!sj.url||sj.conf;
  let h=`<div class="sjn"><b>Fotograma ${sj.n}</b>${t?` <span class="mut">de ${t-1}</span>`:''}${sj.fps?` · <span class="mut">${sjFr(sj.n/sj.fps,3)} s</span>`:''}</div>`;
  if(desv)h+=`<div class="sjw">⚠ El vídeo está en el fotograma ${sj.real}, no en el ${sj.n}. Revisa los fotogramas por segundo del vídeo.</div>`;
  h+=`<div class="sjmk">${sjMarcasHTML()}</div>`;
  if(sj.url&&!sj.conf)h+=`<p class="sjw">Elige arriba a cuántos fotogramas por segundo grabaste el vídeo (30 o 60 si era un vídeo normal; 120 o 240 si era cámara lenta) para ver la altura.</p>`;
  else if(r.ok){const c=(n,v,s)=>`<div><span class="mut">${n}</span><b>${v}</b>${s?`<small>${s}</small>`:''}</div>`;
    h+=`<div class="sjrs">${c('Tiempo de vuelo',sjFr(r.t,3)+' s',r.fv+' fotogramas')}${c('Altura',sjFr(r.h)+' cm')}`
      +(r.tc!=null?c('Contacto',sjFr(r.tcms,0)+' ms',r.fcn+' fotogramas')+c('RSI',sjFr(r.rsi,2)+' m/s')+(r.dri!=null?c('Cajón',sjCajTxt(r.caj))+c('DRI estimado',sjFr(r.dri,2)):''):'')
      +(r.rsim!=null?c('Hasta el despegue',sjFr(r.tims,0)+' ms',r.fin+' fotogramas')+c('RSI-mod',sjFr(r.rsim,2)+' m/s'):'')+`</div>`;
    if(sj.fps)h+=`<p class="mut prnote">Cada fotograma dura ${sjFr(1000/sj.fps,1)} ms a ${sjFr(sj.fps,0)} fps${sj.fps<240?': la precisión temporal es menor que a 240 fps (4,2 ms por fotograma), sobre todo en el tiempo de contacto, el RSI, el RSI-mod y el DRI.':'.'}</p>`}
  if(r.ok&&ver&&(r.h>70||r.h<3||r.t<0.2||r.t>0.75))h+=`<p class="sjw">⚠ ${sjFr(r.h)} cm (${sjFr(r.t,3)} s en el aire) es poco creíble para un salto. Revisa que despegue y aterrizaje estén bien marcados y que los fotogramas por segundo (${sj.fps}) sean los de la cámara: un salto normal dura en el aire entre 0,3 y 0,7 s, y con ${r.fv} fotogramas eso corresponde a unos ${sjFr(r.fv/0.7,0)}–${sjFr(r.fv/0.3,0)} fps.</p>`;
  if(r.msg&&ver)h+=`<p class="${r.err?'sjw':'mut pcn sjhint'}">${r.msg}</p>`;
  return h}
function sjPintar(){
  const e=$('#sjinfo');if(e&&!(document.activeElement&&e.contains(document.activeElement)&&document.activeElement.tagName=='INPUT'))e.innerHTML=sjInfoHTML();
  else if(e){/* se está escribiendo un número: no se repinta el campo, pero sí el resto */const a=document.activeElement.id;e.innerHTML=sjInfoHTML();const n=$('#'+a);if(n){n.focus();try{const l=n.value.length;n.setSelectionRange(l,l)}catch(x){}}}
  const r=$('#sjr');if(r){r.max=Math.max(0,sjTot()-1);r.value=sj.n}}
function sjListaHTML(c){
  const L=sjDe(c);if(!L.length)return'<p class="mut pcn">Todavía no hay saltos guardados.</p>';
  const I={};sjIntentos(c).forEach(x=>{I[x.s.id]=x});
  return`<ul class="sjl">${L.map(s=>{const r=sjRes(s),x=I[s.id],ms=(v,d=0)=>sjFr(v,d)+' ms';
    const det=[esc(fmtC(s.date)||s.date),r.ok?'vuelo '+ms(r.t*1000):'sin resultado',sjFr(s.fps,0)+' fps'];
    if(r.tc!=null){det.push('contacto '+ms(r.tcms),'RSI '+sjFr(r.rsi,2)+' m/s');if(r.dri!=null)det.push('DRI estimado '+sjFr(r.dri,2))}
    if(r.rsim!=null)det.push('hasta el despegue '+ms(r.tims),'RSI-mod '+sjFr(r.rsim,2)+' m/s');
    if(sje&&sje.id==s.id)return`<li class="sjedli">${sjEdHTML()}</li>`;
    return`<li><div class="sjla"><b>${r.ok?sjFr(r.h)+' cm':'—'}</b> <span class="sjtp">${esc(s.tipo)}${s.tipo=='Drop jump'&&sjPos(s.cajon)?' · cajón '+esc(sjCajTxt(s.cajon)):''}</span>${x&&x.nt>1?` <span class="mut sjsub">intento ${x.n} de ${x.nt}</span>`:''}<div class="mut sjsub">${det.join(' · ')}</div>${s.note?`<div class="sjnt">${esc(s.note)}</div>`:''}${tsFilaHTML(c,'salto',s)}</div>${s.id==sj.del?`<div class="sjdq"><span>¿Eliminar?</span><button class="chip sjbad" data-a="sjdel2" data-id="${esc(s.id)}">Sí, eliminar</button><button class="chip" data-a="sjdelx">No</button></div>`:`<span class="sjbt"><button class="chip" data-a="sjedit" data-id="${esc(s.id)}" aria-label="Editar salto" title="Editar">${ic('edit',18)}</button><button class="chip" data-a="sjdel" data-id="${esc(s.id)}" aria-label="Eliminar salto">${ic('trash',18)}</button></span>`}</li>`}).join('')}</ul>`}
// ---- Corregir un salto ya guardado (sin vídeo): se editan los números guardados y se ve el resultado en vivo; «Guardar cambios» escribe en el mismo registro (id y lesión se conservan)
const sjEdRec=d=>({fps:sjFps(d.fps),fd:sjEnt(String(d.fd).trim()),fa:sjEnt(String(d.fa).trim()),fc:sjEnt(String(d.fc).trim()),fi:sjEnt(String(d.fi).trim()),cajon:sjCaj(d.cajon),tipo:d.tipo});
function sjEdResHTML(){
  if(!sje)return'';const r=sjRes(sjEdRec(sje));
  if(!r.ok)return`<p class="mut pcn sjhint">${esc(r.msg||'Revisa los datos.')}</p>`;
  let h=`<div class="sjrs"><div><span class="mut">Altura</span><b>${sjFr(r.h)} cm</b></div><div><span class="mut">Tiempo de vuelo</span><b>${sjFr(r.t,3)} s</b><small>${r.fv} fotogramas</small></div>`
    +(r.tc!=null?`<div><span class="mut">Contacto</span><b>${sjFr(r.tcms,0)} ms</b></div><div><span class="mut">RSI</span><b>${sjFr(r.rsi,2)} m/s</b></div>`+(r.dri!=null?`<div><span class="mut">DRI estimado</span><b>${sjFr(r.dri,2)}</b></div>`:''):'')
    +(r.rsim!=null?`<div><span class="mut">RSI-mod</span><b>${sjFr(r.rsim,2)} m/s</b></div>`:'')+`</div>`;
  if(r.h>70||r.h<3||r.t<0.2||r.t>0.75)h+=`<p class="sjw">⚠ ${sjFr(r.h)} cm (${sjFr(r.t,3)} s en el aire) es poco creíble para un salto. Revisa los fotogramas y los fotogramas por segundo.</p>`;
  if(r.msg)h+=`<p class="${r.err?'sjw':'mut pcn sjhint'}">${esc(r.msg)}</p>`;
  return h}
function sjEdHTML(){
  const d=sje,dj=d.tipo=='Drop jump',cm=d.tipo=='CMJ',f=(id,t,v,ph)=>`<label class="lb">${t}<input id="sjed-${id}" inputmode="numeric" autocomplete="off" placeholder="${ph||''}" value="${esc(v)}"></label>`;
  return`<div class="sjedp"><b>Editar salto guardado</b>
  <div class="sjpar"><label class="lb">Fecha<input id="sjed-date" type="date" max="${today()}" value="${esc(d.date)}"></label><label class="lb">Tipo de salto<select id="sjed-tipo">${SJ_TIPOS.map(t=>`<option${t==d.tipo?' selected':''}>${esc(t)}</option>`).join('')}</select></label></div>
  <div class="sjpar">${f('fps','Fotogramas por segundo',d.fps)}${f('fd','Fotograma de despegue',d.fd)}${f('fa','Fotograma de aterrizaje',d.fa)}</div>
  ${dj||cm?`<div class="sjpar">${dj?f('fc','Contacto inicial',d.fc)+`<label class="lb">Altura del cajón (cm)<input id="sjed-cajon" inputmode="decimal" autocomplete="off" placeholder="Sin indicar" value="${esc(d.cajon)}"></label>`:f('fi','Inicio del contramovimiento (opcional)',d.fi)}</div>`:''}
  <label class="lb sjnl">Nota (opcional)<input id="sjed-note" maxlength="200" autocomplete="off" value="${esc(d.note)}"></label>
  <div id="sjed-res">${sjEdResHTML()}</div>
  <div class="row sjgd"><button class="pri" data-a="sjedsave">Guardar cambios</button><button class="chip" data-a="sjedx">Cancelar</button></div>
  <p class="mut sjhint">Se conserva su lesión vinculada. Los valores se corrigen a mano: aquí no hace falta el vídeo.</p></div>`}
function sjEdInput(t){
  if(!sje)return true;const k=t.id.slice(5);
  if(!['date','tipo','fps','fd','fa','fc','fi','cajon','note'].includes(k))return true;
  sje[k]=t.value;
  if(k=='tipo'){sjListasPintar();return true}   // cambian los campos que se ven (contacto/cajón o contramovimiento)
  const e=$('#sjed-res');if(e)e.innerHTML=sjEdResHTML();return true}
// ---- Comentarios descriptivos de los índices con tiempo (RSI, RSI-mod, DRI): un único intento, comparado con el intento comparable anterior ----
function sjTxtRSI(a,p){const r=a.r,F=[],ms=sjFr(r.tcms,0);
  F.push(r.tcms<250?`Contacto de ${ms} ms: breve, compatible con una tarea reactiva rápida según la clasificación convencional.`:`Contacto de ${ms} ms: mayor tiempo disponible para generar impulso. Valorar la estrategia de rebote.`);
  let tag=r.tcms<250?'Contacto breve':'Contacto de 250 ms o más';
  if(!p)F.push('Sin registros comparables: evaluación inicial de referencia individual.');
  else{const ch=sjCamb(p.a.r,r,'tc'),si=sjSgn((r.rsi-p.a.r.rsi)/p.a.r.rsi);
    F.push(`Respecto al histórico comparable (${esc(fmtC(p.date)||p.date)}, mismo cajón): RSI ${si>0?'superior — mayor altura relativa al tiempo de contacto':si<0?'inferior — menor altura relativa al tiempo de contacto; revisar ambas variables':'similar (±5 %)'}.`);
    if(si)F.push(`El cambio se asocia a ${sjCausa(ch,'tiempo de contacto')}. No es automáticamente una mejora clínicamente significativa.`)}
  return{tag,F,ver:'Altura y tiempo de contacto por separado; estrategia de rebote; misma altura de cajón y mismo protocolo.'}}
function sjTxtMod(a,p){const r=a.r,F=[];
  if(!p){F.push('Sin registros comparables: evaluación inicial de referencia individual.');return{tag:'Evaluación inicial',F,ver:'Altura y tiempo hasta el despegue por separado; el RSI-mod no es una medida directa de RFD.'}}
  const ch=sjCamb(p.a.r,r,'ti'),si=sjSgn((r.rsim-p.a.r.rsim)/p.a.r.rsim);let t;
  if(!ch.h&&ch.t<0)t='Misma altura y menor tiempo hasta el despegue: incremento del RSI-mod por una ejecución más rápida.';
  else if(!ch.h&&ch.t>0)t='Misma altura y mayor tiempo hasta el despegue: reducción del RSI-mod por una ejecución más prolongada.';
  else if(ch.h>0&&!ch.t)t='Mayor altura con un tiempo similar: incremento asociado a un mayor rendimiento de salto.';
  else if(ch.h<0&&!ch.t)t='Menor altura con un tiempo similar: reducción asociada a un menor rendimiento de salto.';
  else if(!ch.h&&!ch.t)t='Altura y tiempo hasta el despegue similares (cambios inferiores al 5 %): sin cambio relevante en la estrategia.';
  else t=`Cambian a la vez la altura y el tiempo hasta el despegue (${sjCausa(ch,'tiempo hasta el despegue')}): revisar ambas variables.`;
  F.push(`Respecto al CMJ comparable del ${esc(fmtC(p.date)||p.date)}: ${t}`);
  return{tag:si>0?'Superior al anterior':si<0?'Inferior al anterior':'Similar al anterior',F,ver:'Altura y tiempo hasta el despegue por separado; el RSI-mod no es una medida directa de RFD.'}}
function sjTxtDRI(g){const a=g.mej,p=g.prev,F=[];
  if(!p){F.push('Sin registros comparables: evaluación inicial de referencia individual.');
    if(g.otro)F.push('Hay Drop jumps anteriores desde otra altura de cajón: no se comparan directamente. Una mayor altura de caída aumenta la demanda de caída incorporada a la ecuación.')}
  else{const ch=sjCamb(p.a.r,a.r,'tc'),si=sjSgn((a.r.dri-p.a.r.dri)/p.a.r.dri);
    F.push(`Respecto al histórico comparable (${esc(fmtC(p.date)||p.date)}, mismo cajón): ${si>0?'mayor puntuación de rendimiento de rebote según el índice':si<0?'menor puntuación de rendimiento de rebote según el índice':'puntuación similar (±5 %)'}.`);
    if(si){F.push(!ch.h&&ch.t<0?'Misma altura de salto y menor contacto: incremento del DRI por reducción del tiempo de contacto.':!ch.h&&ch.t>0?'Misma altura de salto y mayor contacto: descenso del DRI por prolongación del tiempo de contacto.':`El cambio se asocia a ${sjCausa(ch,'tiempo de contacto')}.`)}}
  F.push('El tiempo de contacto elevado al cuadrado hace al DRI más sensible a cambios reales y también a errores al elegir fotogramas.');
  return{tag:p?(sjSgn((a.r.dri-p.a.r.dri)/p.a.r.dri)>0?'Superior al anterior':sjSgn((a.r.dri-p.a.r.dri)/p.a.r.dri)<0?'Inferior al anterior':'Similar al anterior'):'Evaluación inicial',F,ver:'Misma altura de cajón y mismo protocolo; altura de salto y contacto por separado; el cajón es nominal (sin correcciones).'}}
// Referencia publicada (opcional) para el RSI-mod: solo con el sexo registrado, nunca para menores
function sjRefModHTML(c,x){
  let h='<p>Población de referencia: 151 deportistas universitarios de la NCAA División I (76 hombres y 75 mujeres), con CMJ sobre plataforma de fuerzas. El método del estudio no es idéntico al análisis manual con vídeo de Fisio-OS. La clasificación en tramos es una agrupación descriptiva propuesta para Fisio-OS, no una clasificación validada por el estudio. No es un baremo universal: no la apliques a menores, pacientes lesionados ni deportistas profesionales, y prioriza siempre la evolución individual.</p>';
  const sx=c.sex=='m'||c.sex=='f'?c.sex:null,ed=sjEdadN(c);
  if(!sx)return h+'<p class="mut">No hay sexo registrado en la ficha del paciente, así que no se asigna ninguna referencia. Puedes indicarlo en «Editar datos».</p>';
  if(ed!=null&&ed<18)return h+'<p class="mut">Este paciente es menor de 18 años: la referencia no se aplica.</p>';
  const T=SJ_SOLE[sx];
  if(lesAbiertas(c).length)h+='<p class="sjw">Este paciente tiene una lesión abierta (en baja o en seguimiento): la referencia no está pensada para pacientes lesionados; úsala solo como contexto.</p>';
  return h+`<p>Tabla de ${sx=='m'?'hombres':'mujeres'} (según el sexo registrado en la ficha). Con ${sjFr(x,3)} m/s: <b>${sjRefMod(x,sx)}</b>.</p><div class="sjtw"><table class="prtb"><thead><tr><th>Percentil</th><th>RSI-mod (m/s)</th></tr></thead><tbody>${T.map(a=>`<tr><td>P${a[0]}</td><td>${sjFr(a[1],3)}</td></tr>`).join('')}</tbody></table></div><ul><li>Inferior a P10: muy inferior a la referencia.</li><li>P10 a menos de P25: inferior a la referencia.</li><li>P25 a menos de P75: intervalo central de referencia.</li><li>P75 a menos de P90: superior a la referencia.</li><li>P90 o superior: muy superior a la referencia.</li></ul>`}
// Bloque de un índice: resultado y comentario breve a la vista; descripción y ecuación en un desplegable
function sjBloque(k,val,tag,F,ver,intento,tabla,extra){const I=SJ_INFO[k];
  return`<div class="sjit"><div><b>${I.a} · ${I.n}: ${val}</b>${tag?` <span class="sjtag2">${esc(tag)}</span>`:''}</div>${F.map(x=>`<div>${x}</div>`).join('')}<div class="mut">Aspectos que valorar: ${ver}</div>${intento?`<div class="mut sjsub">${intento}</div>`:''}
  <details class="sjtips sjmas"><summary>Descripción y ecuación</summary><p>${I.d}</p><p><b>Ecuación:</b> ${esc(I.e)}</p><p>${I.acl}</p>${tabla?`<div class="lb">Interpretación orientativa (Fisio-OS)</div><ul>${tabla}</ul>`:''}${extra||''}</details></div>`}
const sjTabla2=T=>T.map(f=>`<li><b>${f[0]}:</b> ${f[1]}</li>`).join('');
function sjIndHTML(c){
  const S=sjSesiones(c);if(!S.length)return'<p class="mut pcn">Cuando guardes saltos aparecerán aquí las alturas y los índices.</p>';
  const f=(x,d=1,u='')=>x==null?'<span class="mut">—</span>':sjFr(x,d)+u;
  const ce=(x,T)=>{const i=sjInterp(T,x);return f(x,1,' %')+(i?`<div class="sjtag">${i.corto}</div>`:'')};
  // Fecha del test: por defecto la más reciente; «Todas» enseña un día por fila. Si la fecha elegida ya no existe, vuelve a la más reciente.
  let sel=sj.cmp;if(sel!='all'&&!S.some(d=>d.date==sel))sel=S[0].date;
  const R=sel=='all'?S:S.filter(d=>d.date==sel),U=R[0],fe=d=>esc(fmtC(d.date)||d.date);
  const I=SJ_INFO,ie=sjInterp(SJ_IE,U.elas),iu=sjInterp(SJ_IUB,U.brazos),B=[];
  if(ie)B.push(sjBloque('ie',sjFr(U.elas,1)+' %',ie.corto,[ie.txt+'.'],ie.ver,'Se usa la mejor altura de cada modalidad de la fecha (el salto de mayor altura de cada tipo).',sjTabla2(SJ_IE.map(x=>[x[1],x[2]+'. '+x[3]]))+'',''));
  if(iu)B.push(sjBloque('iub',sjFr(U.brazos,1)+' %',iu.corto,[iu.txt+'.'],iu.ver,'Se usa la mejor altura de cada modalidad de la fecha (el salto de mayor altura de cada tipo).',sjTabla2(SJ_IUB.map(x=>[x[1],x[2]+'. '+x[3]])),''));
  const idx=(a,g)=>`${g||a.g} · intento ${a.n} de ${a.nt}: salto de ${sjFr(a.r.h)} cm`;
  U.dj.filter(g=>g.mej).forEach(g=>{const m=g.mej,T=sjTxtRSI(m,g.prev),cj=g.cajon!=null?` · cajón ${sjCajTxt(g.cajon)}`:'';
    B.push(sjBloque('rsi',sjFr(m.r.rsi,2)+' m/s'+cj,T.tag,T.F,T.ver,`${esc(idx(m))}, contacto ${sjFr(m.r.tcms,0)} ms. Intento con el RSI más alto de este grupo (no necesariamente el de mayor altura).`,sjTabla2(SJ_RSI_T)));
    if(m.r.dri!=null){const D=sjTxtDRI(g);B.push(sjBloque('dri',sjFr(m.r.dri,2)+cj,D.tag,D.F,D.ver,`${esc(idx(m))}, contacto ${sjFr(m.r.tcms,0)} ms, cajón ${sjCajTxt(m.r.caj)}. Mismo intento que el RSI de arriba.`,sjTabla2(SJ_DRI_T)))}});
  if(U.cm.mej){const m=U.cm.mej,T=sjTxtMod(m,U.cm.prev);
    B.push(sjBloque('rsim',sjFr(m.r.rsim,2)+' m/s',T.tag,T.F,T.ver,`${esc(idx(m))}, hasta el despegue ${sjFr(m.r.tims,0)} ms. Intento con el RSI-mod más alto del día (no necesariamente el de mayor altura).`,sjTabla2(SJ_MOD_T),
      `<details class="sjtips"><summary>Comparar con la referencia publicada (opcional)</summary>${sjRefModHTML(c,m.r.rsim)}</details>`))}
  // Qué falta para calcular cada índice ese día (solo de las modalidades que sí se hicieron)
  const b=U.best,fal=[];
  if(!!b.CMJ!=!!b.SJ&&(b.CMJ||b.SJ))fal.push('IE (falta '+(b.CMJ?'SJ':'CMJ')+')');
  if((b.Abalakov||b.CMJ)&&!(b.Abalakov&&b.CMJ))fal.push('IUB (falta '+(b.Abalakov?'CMJ':'Abalakov')+')');
  if(U.cm.att.length&&!U.cm.mej)fal.push('RSI-mod (falta marcar el inicio del contramovimiento)');
  U.dj.forEach(g=>{if(g.mej&&g.mej.r.dri==null)fal.push('DRI estimado ('+g.g.replace('cajón sin registrar','falta la altura del cajón')+')')});
  const falta=fal.length?`<p class="mut prnote">Datos insuficientes: ${esc(fal.join('; '))}.</p>`:'';
  // Tablas
  const tA=`<div class="sjtw"><table class="prtb"><thead><tr><th>Día</th><th>SJ</th><th>CMJ</th><th>Abalakov</th><th>IE</th><th>IUB</th></tr></thead><tbody>${R.map(d=>`<tr><td>${fe(d)}</td><td>${f(d.best.SJ)}</td><td>${f(d.best.CMJ)}</td><td>${f(d.best.Abalakov)}</td><td>${ce(d.elas,SJ_IE)}</td><td>${ce(d.brazos,SJ_IUB)}</td></tr>`).join('')}</tbody></table></div>`;
  const rowsDJ=R.flatMap(d=>d.dj.flatMap(g=>g.att.map(a=>`<tr><td>${fe(d)}</td><td>${g.cajon!=null?sjCajTxt(g.cajon):'<span class="mut">sin registrar</span>'}</td><td>${a.n} de ${a.nt}${a===g.mej?' ★':''}</td><td>${f(a.r.h)}</td><td>${f(a.r.tcms,0)}</td><td>${f(a.r.rsi,2)}</td><td>${f(a.r.dri,2)}</td></tr>`)));
  const rowsCM=R.flatMap(d=>d.cm.att.filter(a=>a.r.rsim!=null).map(a=>`<tr><td>${fe(d)}</td><td>${a.n} de ${a.nt}${a===d.cm.mej?' ★':''}</td><td>${f(a.r.h)}</td><td>${f(a.r.tims,0)}</td><td>${f(a.r.rsim,2)}</td></tr>`));
  const tDJ=rowsDJ.length?`<div class="lb">Drop jump · un intento por fila</div><div class="sjtw"><table class="prtb"><thead><tr><th>Día</th><th>Cajón</th><th>Intento</th><th>Altura (cm)</th><th>Contacto (ms)</th><th>RSI (m/s)</th><th>DRI estimado</th></tr></thead><tbody>${rowsDJ.join('')}</tbody></table></div>`:'';
  const tCM=rowsCM.length?`<div class="lb">CMJ con inicio del contramovimiento · un intento por fila</div><div class="sjtw"><table class="prtb"><thead><tr><th>Día</th><th>Intento</th><th>Altura (cm)</th><th>Hasta el despegue (ms)</th><th>RSI-mod (m/s)</th></tr></thead><tbody>${rowsCM.join('')}</tbody></table></div>`:'';
  return`<label class="lb sjcm">Fecha del test<select id="sjcmp">${S.map(d=>`<option value="${esc(d.date)}"${d.date==sel?' selected':''}>${fe(d)}</option>`).join('')}<option value="all"${sel=='all'?' selected':''}>Todas las fechas</option></select></label>
  ${tA}${tDJ}${tCM}
  ${(rowsDJ.length||rowsCM.length)?'<p class="mut prnote">★ = intento con el índice más alto de su grupo (es el que se comenta abajo; no es necesariamente el de mayor altura). Cada fila usa las variables de un solo intento.</p>':''}
  ${B.length?`<div class="sjint"><div class="lb">Interpretación · ${fe(U)}</div>${B.join('')}</div>`:''}${falta}
  <details class="sjtips"><summary>Ver todos los rangos de interpretación</summary><div class="lb">Índice de elasticidad (IE)</div><ul>${sjRangoTxt(SJ_IE)}</ul><div class="lb">Índice de utilización de brazos (IUB)</div><ul>${sjRangoTxt(SJ_IUB)}</ul></details>
  <p class="mut prnote">Alturas en cm. Para IE e IUB se usa la mejor altura de cada modalidad de la misma fecha; para RSI, RSI-mod y DRI estimado, un único intento completo (nunca se mezclan la altura de un intento con el tiempo de otro). IE = (CMJ − SJ) / SJ × 100. IUB = (Abalakov − CMJ) / CMJ × 100. Los intervalos y comentarios son <b>orientativos y propios de Fisio-OS</b>, no puntos de corte validados. Ningún índice debe usarse de forma aislada como diagnóstico clínico, estimador del riesgo de lesión o criterio de retorno a la competición.</p>`}
function sjListasPintar(){const c=cc();if(!c)return;const a=$('#sjlist'),b=$('#sjind');if(a)a.innerHTML=sjListaHTML(c);if(b)b.innerHTML=sjIndHTML(c)}

function paSalto(c){
  sjAjustar(c);
  const v=sj.url?`<div class="sjvw"><video id="sjv" src="${sj.url}#t=0.001" muted playsinline preload="auto" disablepictureinpicture onloadedmetadata="sjMeta()" onseeked="sjSeek()" onerror="sjErr()"></video></div>
  <div id="sjerr" class="sjw">${esc(sj.err)}</div>
  <div class="sjst"><button class="chip" data-a="sjs" data-v="-10" aria-label="Retroceder 10 fotogramas">−10</button><button class="chip" data-a="sjs" data-v="-1" aria-label="Fotograma anterior">‹ 1</button><button class="chip" data-a="sjs" data-v="1" aria-label="Fotograma siguiente">1 ›</button><button class="chip" data-a="sjs" data-v="10" aria-label="Avanzar 10 fotogramas">+10</button></div>
  <input id="sjr" type="range" min="0" max="${Math.max(0,sjTot()-1)}" value="${sj.n}" step="1" aria-label="Posición en el vídeo">`:'';
  return`<div class="card pcd sjc"><div class="pct">${ic('pulse',20)}<b>Analizar un salto</b></div>
  <p class="mut pcn">Elige el vídeo del salto (cámara fija). El vídeo solo se usa para medir: no se guarda en la app, solo los resultados.</p>
  <details class="sjtips"><summary>Consejos para medir bien</summary><ul><li>Graba a 240 fps con la cámara fija y el cuerpo entero a la vista.</li><li>En iPhone, elige el vídeo original en cámara lenta, sin comprimir. Si al pulsar «1 ›» la imagen salta mucho, el vídeo no conserva todos los fotogramas.</li><li>Con menos de 240 fps (por ejemplo 120 o 60) los tiempos tienen menos precisión: sobre todo el contacto, el RSI, el RSI-mod y el DRI.</li><li>Despegue = primer fotograma con los pies en el aire. Aterrizaje = primer fotograma con los pies en contacto.</li><li>CMJ (opcional, para el RSI-mod): marca también el inicio del contramovimiento, el primer fotograma con movimiento descendente desde la posición inicial estática (no la máxima flexión).</li><li>Drop jump: indica la altura del cajón para calcular el DRI estimado y compara saltos desde la misma altura.</li><li>En ordenador puedes usar las flechas ← → (con Mayús, de 10 en 10).</li></ul></details>
  <div class="row sjfile"><label class="chip pri sjfl">${sj.url?'Cambiar vídeo':'Elegir vídeo'}<input id="sjf" type="file" accept="video/*" hidden></label>${sj.url?`<span class="mut sjnm">${esc(sj.name)}</span><button class="chip" data-a="sjx">Quitar vídeo</button>`:''}</div>
  ${sj.url?`<div id="sjest" class="mut sjest">${esc(sj.est)}</div>`:''}
  ${v}
  <div id="sjinfo">${sjInfoHTML()}</div>
  <div class="sjfq"><div class="lb">¿A cuántos fotogramas por segundo grabaste?</div><div id="sjfc">${sjFpsHTML()}</div></div>
  <div class="sjpar"><label class="lb">Tipo de salto<select id="sjtipo">${SJ_TIPOS.map(t=>`<option${t==sj.tipo?' selected':''}>${t}</option>`).join('')}</select></label><label class="lb">Fecha<input id="sjd" type="date" max="${today()}" value="${esc(sj.date)}"></label></div>
  <div id="sjcj">${sjCajHTML()}</div>
  <label class="lb sjnl">Nota (opcional)<input id="sjnote" maxlength="200" autocomplete="off" value="${esc(sj.note)}"></label>
  ${tsNuevoHTML(c,'salto',sj.les)}
  <div class="row sjgd"><button class="pri" data-a="sjsave">Guardar salto</button></div></div>
  <div class="card pcd"><div class="pct">${ic('clock',20)}<b>Saltos guardados</b></div><div id="sjlist">${sjListaHTML(c)}</div></div>
  <div class="card pcd"><div class="pct">${ic('file',20)}<b>Comparativas</b></div><div id="sjind">${sjIndHTML(c)}</div></div>`}

// Acciones (data-a="sj…") y campos
function sjAccion(a,b){
  const c=cc();if(!c)return false;
  if(a=='sjf'){sj.fps=+b.dataset.v;sj.conf=true;sjGuardaFps(sj.fps);sjFpsPintar();sjIr(sj.n);if(sj.meta)sjInforme();return true}
  if(a=='sjs'){sjIr(sj.n+(+b.dataset.v));return true}
  if(a=='sjm'){if(!sj.url){flash('Primero elige un vídeo');return true}sj[b.dataset.v]=sj.n;sjPintar();return true}
  if(a=='sjcj'){const n=+b.dataset.v;sj.cajon=sj.cajon==n?null:n;sjCajPintar();sjPintar();return true}
  if(a=='sjg'){const n=sj[b.dataset.v];if(n!=null)sjIr(n);return true}
  if(a=='sjx'){sjSoltar();sj.fd=sj.fa=sj.fc=sj.fi=null;sj.cajon=null;render();return true}
  // Confirmación dentro de la pantalla (no confirm(): hay entornos, como la vista previa o algunas PWA, que lo bloquean sin avisar)
  if(a=='sjedit'){const s=(c.saltos||[]).find(x=>x.id==b.dataset.id);if(!s)return true;const tx=v=>v==null?'':String(v).replace('.',',');
    sje={id:s.id,date:s.date||today(),tipo:SJ_TIPOS.includes(s.tipo)?s.tipo:'Otro',fps:tx(s.fps),fd:tx(s.fd),fa:tx(s.fa),fc:tx(s.fc),fi:tx(s.fi),cajon:tx(s.cajon),note:s.note||''};sj.del='';sjListasPintar();return true}
  if(a=='sjedx'){sje=null;sjListasPintar();return true}   // descarta el borrador: el salto guardado no se ha tocado
  if(a=='sjedsave'){
    if(!sje)return true;const e=(c.saltos||[]).find(x=>x.id==sje.id);if(!e){sje=null;sjListasPintar();flash('Ese salto ya no existe');return true}
    const d=sjEdRec(sje),r=sjRes(d);
    if(!/^\d{4}-\d{2}-\d{2}$/.test(sje.date||'')||sje.date>today()){flash('Revisa la fecha: no puede estar vacía ni ser futura');return true}
    if(d.fps==null){flash('Los fotogramas por segundo deben ser un número');return true}
    if(sje.fd.trim()!==''&&d.fd==null||sje.fa.trim()!==''&&d.fa==null||sje.fc.trim()!==''&&d.fc==null||sje.fi.trim()!==''&&d.fi==null){flash('Los fotogramas deben ser números enteros (0 o más)');return true}
    if(d.tipo=='Drop jump'&&sje.cajon.trim()!==''&&d.cajon==null){flash('La altura del cajón no es un número válido (mayor que 0 y hasta 200 cm)');return true}
    if(!r.ok){flash(r.msg||'Faltan marcas');return true}
    if(r.err){flash(r.msg);return true}
    if(d.tipo=='Drop jump'&&(d.fc==null||r.tc==null)){flash('Escribe el fotograma de contacto inicial');return true}
    const poner=(k,v)=>{if(v==null||v==='')delete e[k];else e[k]=v};
    e.date=sje.date;e.tipo=d.tipo;e.fps=d.fps;e.fd=d.fd;e.fa=d.fa;
    poner('fc',d.tipo=='Drop jump'?d.fc:null);poner('cajon',d.tipo=='Drop jump'&&sjPos(d.cajon)?d.cajon:null);poner('fi',d.tipo=='CMJ'?d.fi:null);poner('note',sje.note.trim());
    sje=null;save();sjListasPintar();flash('Cambios guardados: '+sjFr(r.h)+' cm');return true}
  if(a=='sjdel'){sj.del=b.dataset.id;sjListasPintar();return true}
  if(a=='sjdelx'){sj.del='';sjListasPintar();return true}
  if(a=='sjdel2'){sj.del='';const i=(c.saltos||[]).findIndex(s=>s.id==b.dataset.id);if(i<0){sjListasPintar();return true}if(sje&&sje.id==b.dataset.id)sje=null;c.saltos.splice(i,1);if(!c.saltos.length)delete c.saltos;save();sjListasPintar();flash('Salto eliminado');return true}
  if(a=='sjsave'){
    if(sj.url&&!sj.conf){flash('Elige primero los fotogramas por segundo');return true}
    // Campos de texto con algo escrito que no es un número válido: no se guarda y se avisa (lo escrito se queda en su campo para corregirlo)
    const raw=id=>{const e=$('#'+id);return e?String(e.value).trim():''};
    if(raw('sjfps')!==''&&sjFps(raw('sjfps'))==null){flash('Los fotogramas por segundo de «Otro valor» no son un número válido (de 1 a 2000)');return true}
    if(sj.tipo=='Drop jump'&&raw('sjcaj')!==''&&sjCaj(raw('sjcaj'))==null){flash('La altura del cajón no es un número válido (mayor que 0 y hasta 200 cm)');return true}
    const r=sjRes(sj);if(!r.ok){flash(r.msg||'Faltan marcas');return true}
    if(r.err){flash(r.msg);return true}
    if(sj.tipo=='Drop jump'&&sj.fc==null){flash('Marca el contacto inicial');return true}
    if(sj.tipo=='Drop jump'&&r.tc==null){flash(r.msg);return true}
    if(!/^\d{4}-\d{2}-\d{2}$/.test(sj.date)||sj.date>today()){flash('Revisa la fecha');return true}
    const s={id:uid('j'),date:sj.date,tipo:sj.tipo,fps:sj.fps,fd:sj.fd,fa:sj.fa};
    if(sj.tipo=='Drop jump'){s.fc=sj.fc;if(sjPos(sj.cajon))s.cajon=sj.cajon}   // el cajón solo se guarda si el usuario lo indicó
    if(sj.tipo=='CMJ'&&sj.fi!=null)s.fi=sj.fi;
    if(sj.note.trim())s.note=sj.note.trim();if(sj.name)s.video=sj.name;
    const les=tsLesOk(c,tsFija()||sj.les);if(les)s.les=les;
    (c.saltos=c.saltos||[]).push(s);save();
    sj.fd=sj.fa=sj.fc=sj.fi=null;sj.note='';const n=$('#sjnote');if(n)n.value='';
    sjPintar();sjListasPintar();flash('Salto guardado: '+sjFr(r.h)+' cm');return true}
  return false}
function sjInput(t){
  if(!t||!t.id)return false;
  if(t.id.slice(0,5)=='sjed-')return sjEdInput(t);
  if(t.id=='sjf'){const f=t.files&&t.files[0];if(!f)return true;sjSoltar();sj.url=URL.createObjectURL(f);sj.name=f.name;sj.n=0;sj.fd=sj.fa=sj.fc=sj.fi=null;sj.cajon=null;sj.est='Cargando «'+f.name+'» ('+sjFr((f.size||0)/1048576,1)+' MB)…';render();sjEsperar();sjLeer(f,sj.id);return true}
  if(t.id=='sjfps'){const n=sjFps(t.value);if(n){sj.fps=n;sj.conf=true;sjGuardaFps(n);const e=$('#sjfc .segc');if(e)e.querySelectorAll('button').forEach(x=>x.classList.toggle('on',+x.dataset.v==n));sjIr(sj.n);if(sj.meta)sjInforme()}return true}
  if(t.id=='sjtipo'){sj.tipo=t.value;if(sj.tipo!='Drop jump'){sj.fc=null;sj.cajon=null}if(sj.tipo!='CMJ')sj.fi=null;sjCajPintar();sjPintar();return true}
  if(t.id=='sjcaj'){sj.cajon=sjCaj(t.value);const e=$('#sjcj .segc');if(e)e.querySelectorAll('button').forEach(x=>x.classList.toggle('on',+x.dataset.v==sj.cajon));sjPintar();return true}
  if(t.id=='sjd'){sj.date=t.value;return true}
  if(t.id=='sjcmp'){sj.cmp=t.value;sjListasPintar();return true}
  if(t.id=='sjnote'){sj.note=t.value;return true}
  if(t.id=='sjr'){sjIr(+t.value);return true}
  const m=/^sjm-(fd|fa|fc|fi)$/.exec(t.id);if(m){const v=t.value.trim();sj[m[1]]=sjEnt(v);if(v!==''&&sj[m[1]]==null)flash('El fotograma debe ser un número entero (0 o más)');sjPintar();return true}
  return false}
// Flechas del teclado (ordenador): fotograma a fotograma
document.addEventListener('keydown',ev=>{if(typeof tab=='undefined'||tab!='cli'||!tstAqui()||tstOn!='salto'||!sj.url)return;const t=ev.target&&ev.target.tagName;if(t=='INPUT'||t=='SELECT'||t=='TEXTAREA')return;
  if(ev.key=='ArrowRight'){sjIr(sj.n+(ev.shiftKey?10:1));ev.preventDefault()}else if(ev.key=='ArrowLeft'){sjIr(sj.n-(ev.shiftKey?10:1));ev.preventDefault()}});

// ---- Variables de Salto para la pestaña Progreso (solo lectura: se calculan al vuelo con las mismas funciones; nada se duplica ni se guarda aparte) ----
// Cada variable = {id, s detalle, u unidad, rk orden, p:[{d fecha, v valor, ent, n, src}]}. Los valores de un mismo intento comparten `ent` (= id del salto): así se pueden emparejar
// de forma fiable (p. ej. contacto en X y RSI en Y). IE e IUB son uno por fecha (mejor altura de cada modalidad): comparten `ent` = «sjd:fecha». «dentro» filtra por el periodo de la lesión elegida.
function sjVariables(c,dentro){
  const V={},ord=[];let o=0;
  const add=(id,rk,s,u,d,v,ent,src)=>{if(!PR_ISO.test(d||'')||!dentro(d)||v==null||!isFinite(v))return;const z=V[id]||(ord.push(id),V[id]={id:'s:'+id,rk,s,u,p:[]});z.p.push({d,v,ent,n:o++,src})};
  sjIntentos(c).forEach(x=>{const s=x.s,r=x.r,t=s.tipo;if(t=='Otro')return;
    const src='Salto · '+x.g+(x.nt>1?' · intento '+x.n+' de '+x.nt:''),dj=t=='Drop jump',cj=x.g.replace('Drop jump · ','');
    add('h|'+x.g,0,'Altura '+x.g,'cm',s.date,r.h,s.id,src);
    add('v|'+x.g,1,'Tiempo de vuelo · '+x.g,'ms',s.date,r.t*1000,s.id,src);
    if(dj){add('c|'+cj,2,'Tiempo de contacto · '+cj,'ms',s.date,r.tcms,s.id,src);add('r|'+cj,6,'RSI · '+cj,'m/s',s.date,r.rsi,s.id,src);add('d|'+cj,8,'DRI estimado · '+cj,'',s.date,r.dri,s.id,src)}
    if(t=='CMJ'){add('ti',3,'Tiempo hasta el despegue · CMJ','ms',s.date,r.tims,s.id,src);add('rm',7,'RSI-mod · CMJ','m/s',s.date,r.rsim,s.id,src)}});
  sjSesiones(c).forEach(d=>{const src='Salto · mejor altura de cada modalidad del día';
    add('ie',4,'Índice de elasticidad','%',d.date,d.elas,'sjd:'+d.date,src);add('iub',5,'Índice de utilización de brazos','%',d.date,d.brazos,'sjd:'+d.date,src)});
  return ord.map(k=>V[k]).sort((a,b)=>a.rk-b.rk||a.s.localeCompare(b.s,'es'))}
