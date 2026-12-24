// Editor de dibujo propio: se arrastra el muñeco y se guardan los mismos ángulos que usan los dibujos de serie (`frame()` lateral y `frameF()` frontal)
// Dato: claves OPCIONALES en el override del ejercicio (st.ov[id]): `pz` = [postura1, postura2?], `pzv:'f'` solo si es frontal y `pzo` = objetos sueltos (cajón, banco, polea, cable, cadena).
//   Lateral: cada postura = [t,ua,fa,th,sh,t2,s2,fo,lf,bx,hd,pl,hx?] (hasta 13).  Frontal: [t,aL,bL,aR,bR,tL,sL,tR,sR,lf,sl,ls,ts,bx,sx,ar,sw,hx?] (17 o 18). `hx` = posición horizontal de la cadera en la escena (sin él el muñeco se centra solo, como los de serie). Sin migración.
const PZ_MAT=[['Sin material',0,0],['De pie sobre un cajón',2,14],['Cajón delante del pie',1,0],['Banco bajo la cadera',3,0],['Cajón a un lado',4,0],['Pie trasero sobre un banco',5,0],['Tobillos sujetos',6,0],['En el aire (salto)',0,16],['Manos sobre un cajón',11,0],['Espalda apoyada en un banco',12,0],['Pelota bajo las piernas',13,0],['Pies en correas colgantes',14,0]];
const PZF_MAT=[['Sin material',0,0],['De pie sobre un cajón',2,14],['Cajón a un lado',1,0],['Tumbado en un banco',7,0],['Sentado en un asiento',8,0],['En el aire (salto)',0,16]];   // [nombre, bx, lf]
const PZ_H=['P','Hd','S','El','Ha','K2','A2','K','A','T'],PZ_IK=['P','Ha','A','A2'],PZF_H=['P','S','EL','ER','KL','KR','HaL','HaR','AL','AR'],PZF_IK=['P','HaL','HaR','AL','AR'];
const PZO_N={caj:'Cajón',ban:'Banco',pol:'Polea',cab:'Cable',cad:'Cadena'},PZO_NUEVO={caj:{k:'caj',x:78,y:81,w:26,h:14},ban:{k:'ban',x:74,y:84,w:34,h:8},pol:{k:'pol',x:86,y:14,r:4},cab:{k:'cab',x:86,y:14,x2:60,y2:50,a:'h'},cad:{k:'cad',x:86,y:84,x2:60,y2:60,a:'h'}};
const dzCl=(x,a,b)=>Math.min(Math.max(x,a),b),dzR1=x=>Math.round(x*10)/10;   // el último se pinta encima
const pzAng=a=>((a%360)+540)%360-180;
const pzNorm=p=>{const d=[0,10,10,0,0,null,null,90,0,0,0,0],q=[];for(let i=0;i<12;i++){let v=p[i];if(typeof v!='number'||!isFinite(v))v=i==5?q[3]:i==6?q[4]:d[i];q.push(v)}if(typeof p[12]=='number'&&isFinite(p[12]))q.push(p[12]);return q};
const pzNormF=p=>{const d=[0,-6,-6,6,6,-3,-3,3,3,0,0,1,1,0,0,0,7],q=[];for(let i=0;i<17;i++){const v=p[i];q.push(typeof v=='number'&&isFinite(v)?v:d[i])}if(typeof p[17]=='number'&&isFinite(p[17]))q.push(p[17]);return q};
const dzF=()=>dz.v=='f',dzN=p=>dzF()?pzNormF(p):pzNorm(p),dzIdx=()=>dzF()?{lf:9,bx:13}:{lf:8,bx:9},dzMats=()=>dzF()?PZF_MAT:PZ_MAT,dzHs=()=>dzF()?PZF_H:PZ_H,dzIKs=()=>dzF()?PZF_IK:PZ_IK;
// Geometría lateral igual que frame(): articulaciones en coordenadas del muñeco y transformación a pantalla (viewBox 100)
function dzJ(p){const R=Math.PI/180,ad=(P,a,l)=>[P[0]+Math.sin(a*R)*l,P[1]+Math.cos(a*R)*l];
 const[t,ua,fa,th,sh,t2,s2,fo,lf,bx,hd,pl,hz]=pzNorm(p),fc=silFace(dz&&dz.f&&dz.v!='f'?dzFr():[p]),z=.85,H=[0,0],S=[Math.sin(t*R)*24,-Math.cos(t*R)*24],Hd=[S[0]+Math.sin((t+hd)*R)*8,S[1]-Math.cos((t+hd)*R)*8],
 El=ad(S,ua,14),Ha=ad(El,fa,13),K=ad(H,th,22),A=ad(K,sh,22),K2=ad(H,t2,22),A2=ad(K2,s2,22),[T,T2]=silPuntas({H,S,Hd,El,Ha,K,A,K2,A2},sh,s2,fc,fo),
 P=[H,S,Hd,El,Ha,K,A,T,K2,A2,T2],xs=P.map(q=>q[0]*z),ys=P.map(q=>q[1]*z),dx=typeof hz=='number'?50+hz:50-(Math.min(...xs)+Math.max(...xs))/2,dy=88-lf-Math.max(...ys);
 return{H,S,Hd,El,Ha,K,A,T,K2,A2,T2,z,dx,dy}}
// Geometría frontal igual que frameF()
function dzJF(p){const R=Math.PI/180,ad=(P,a,l)=>[P[0]+Math.sin(a*R)*l,P[1]+Math.cos(a*R)*l];
 const[t,aL,bL,aR,bR,tL,sL,tR,sR,lf,sl,ls,ts,bx,sx,ar,sw,hz]=pzNormF(p),z=.85,c=Math.cos(t*R),sn=Math.sin(t*R),H=[0,0],S0=[sn*24*ts,-c*24*ts],S=[S0[0],S0[1]-sl],Hd=[S0[0]+sn*8,S0[1]-c*8],
 SL=[S[0]-c*sw,S[1]-sn*sw],SR=[S[0]+c*sw,S[1]+sn*sw],HL=[-4,0],HR=[4,0],
 EL=ad(SL,aL,14),HaL=ad(EL,bL,13),ER=ad(SR,aR,14),HaR=ad(ER,bR,13),KL=ad(HL,tL,22*ls),AL=ad(KL,sL,22*ls),KR=ad(HR,tR,22*ls),AR=ad(KR,sR,22*ls),
 P=[H,S,Hd,SL,SR,EL,HaL,ER,HaR,KL,AL,KR,AR],xs=P.map(q=>q[0]*z),ys=P.map(q=>q[1]*z),dx=typeof hz=='number'?50+hz:50+sx-(Math.min(...xs)+Math.max(...xs))/2,dy=88-lf-Math.max(...ys);
 return{H,S,S0,Hd,SL,SR,EL,HaL,ER,HaR,KL,AL,KR,AR,HL,HR,z,dx,dy,sl,ls}}
// Dos huesos de largo l1 y l2 desde el origen O hasta el objetivo: devuelve [ángulo del 1.º, ángulo del 2.º] (grados desde la vertical hacia abajo); elige la rama de la rodilla/codo más cercana a la actual
function pzIK(O,tg,l1,l2,cur,nat){const R=180/Math.PI;let vx=tg[0]-O[0],vy=tg[1]-O[1];if(!vx&&!vy)vy=1;
 const L=Math.hypot(vx,vy),d=Math.min(Math.max(L,Math.abs(l1-l2)+.5),l1+l2-.01),aT=Math.atan2(vx,vy)*R,g=Math.acos(Math.max(-1,Math.min(1,(l1*l1+d*d-l2*l2)/(2*l1*d))))*R,
 T=[O[0]+vx/L*d,O[1]+vy/L*d],sol=a1=>{const K=[O[0]+Math.sin(a1/R)*l1,O[1]+Math.cos(a1/R)*l1];return[a1,Math.atan2(T[0]-K[0],T[1]-K[1])*R]},c=[sol(aT+g),sol(aT-g)],
 ok=r=>nat*Math.sin((r[0]-r[1])/R)>=-.02,                      // nat = +1/−1: la rama en la que la articulación se dobla hacia el lado natural; 0 = la más cercana a la actual
 r=nat&&ok(c[0])!=ok(c[1])?(ok(c[0])?c[0]:c[1]):Math.abs(pzAng(c[0][0]-cur))<=Math.abs(pzAng(c[1][0]-cur))?c[0]:c[1];
 return[pzAng(Math.round(r[0])),pzAng(Math.round(r[1]))]}
// Límites humanos del editor (grados, en el sentido natural de cada articulación): rodilla [−5, 170], codo [−5, 180], cadera [−45, 175], hombro [−100, 210], cuello [−70, 70].
// Son anchos a propósito: el dibujo es una proyección plana y poses como «sentado sobre los talones» o «brazo estirado hacia atrás» necesitan ángulos aparentes mayores que los reales.
const DZ_L={k:[-5,170],e:[-5,180],h:[-45,175],s:[-100,210],c:[-70,70]};
// Corrige el ángulo a para que s·(a−b) quede dentro de [lo,hi] (se mide en una ventana de 360° centrada en la zona PROHIBIDA, así 190° y −170° son el mismo ángulo). Si ya está dentro, no lo toca.
const dzAcota=(a,b,s,lo,hi)=>{const m=(lo+hi+360)/2,f=v=>{let y=s*(v-b);while(y>m)y-=360;while(y<=m-360)y+=360;return y},x=f(a);if(x>=lo&&x<=hi)return a;
 let c=pzAng(Math.round(b+s*(x<lo?lo:hi)));
 if(dz&&dz.snap){c=Math.round(c/5)*5;for(let i=0;i<3&&(f(c)<lo||f(c)>hi);i++)c=c+(f(c)<lo?5*s:-5*s)}   // con «Ajustar a 5°» el ángulo corregido también queda en múltiplo de 5 (hacia dentro del tope)
 return pzAng(c)};

let dz=null;   // estado del editor (solo en memoria): {id,e,v:'l'|'f',f:[p1,p2],t,two,snap,h:[historial],tr,drag,sucio,conf}
// Pone la cadera en coordenadas absolutas de la escena (si no las tenía, las calcula con el centrado automático: el dibujo no se mueve)
const dzEsc=(v,p)=>{const q=v=='f'?pzNormF(p):pzNorm(p),i=v=='f'?17:12;if(typeof q[i]!='number')q[i]=dzR1((v=='f'?dzJF:dzJ)(q).dx-50);return q};
const dzDe=(v,P)=>{const f=P.map(x=>dzEsc(v,x));return f.length==1?[f[0],f[0].slice()]:f};
function dzBase(e){const o=pzoOk(e.pzo)?JSON.parse(JSON.stringify(e.pzo)):[];
 if(pzOk(e.pz,e.pzv)){const v=e.pzv=='f'?'f':'l';return{v,f:dzDe(v,e.pz),two:e.pz.length==2,o}}
 const k=arch(e),v=PF[k]?'f':'l',P=PF[k]||PO[k]||PO.stand;return{v,f:dzDe(v,P),two:P.length==2,o}}
const dzFr=()=>dz.two?dz.f:[dz.f[0]];
// Hacia dónde mira el muñeco para los límites del arrastre, sin contar la articulación que se mueve (ex). libre = tumbado y sin ningún doblez que lo decida: el primer doblez manda y no se limita nada
const dzCara=ex=>{const q=silFaceQ(dzFr(),ex),t=dz.f[dz.t][0]*Math.PI/180;return{fc:q<-.25?-1:1,libre:Math.abs(q)<.25&&Math.abs(Math.sin(t))>.7,act:silFace(dzFr())}};
// IK de dos huesos con las reglas humanas: rama natural (nat) y límites del hueso de arriba respecto al tronco (top=[b,s,lo,hi]) y de la articulación (mid=[s,lo,hi]); si el hueso de arriba se corrige, el de abajo apunta lo más cerca posible al objetivo
function dzIKh(O,q,l1,l2,cur,nat,L,top,mid){let r=pzIK(O,q,l1,l2,cur,nat);if(!L)return r;
 const R=180/Math.PI;let a=dzAcota(r[0],top[0],top[1],top[2],top[3]),b=r[1];
 if(a!=r[0]){const K=[O[0]+Math.sin(a/R)*l1,O[1]+Math.cos(a/R)*l1];b=pzAng(Math.round(Math.atan2(q[0]-K[0],q[1]-K[1])*R))}
 return[a,dzAcota(b,a,mid[0],mid[1],mid[2])]}
const dzSalida=()=>(dz.two?dz.f:[dz.f[0]]).map(p=>p.map(v=>Math.round(v*10)/10));
const dzEst=()=>JSON.stringify({f:dz.f,v:dz.v,two:dz.two,o:dz.o});
function dzAbre(id){const e=byId(id);if(!e)return;const b=dzBase(e);dz={id,e,v:b.v,f:b.f,two:b.two,o:b.o,sel:-1,t:0,snap:true,h:[],tr:null,drag:null,sucio:false,conf:false};
 let o=document.getElementById('dz');if(!o){o=document.createElement('div');o.id='dz';o.className='dzov';document.body.appendChild(o);dzEnlaza(o)}dzRender()}
function dzCierra(){const o=document.getElementById('dz');if(o)o.remove();dz=null}
// Manejadores de los objetos (solo del objeto elegido): mover, tamaño y final del cable
const dzOHs=b=>!b?[]:b.k=='cab'||b.k=='cad'?(b.a?['om']:['om','oe']):['om','os'];
const dzOP=(b,h)=>h=='om'?[b.x,b.y]:h=='oe'?[b.x2,b.y2]:b.k=='pol'?[b.x+b.r,b.y]:[b.x+b.w/2,b.y+b.h/2];
const dzPol=(x,y)=>{const c=dz.o.filter(b=>b.k=='pol').map(b=>[b.x,b.y]).filter(q=>Math.hypot(q[0]-x,q[1]-y)<4.5)[0];return c||[x,y]};
const dzHTML=()=>{const p=dz.f[dz.t],I=dzIdx(),M=dzMats(),m=M.findIndex(x=>x[1]==p[I.bx]&&x[2]==p[I.lf]),HS=dzHs(),IK=dzIKs(),B=dzF()?PF:PO,sb=dz.o[dz.sel],cable=sb&&(sb.k=='cab'||sb.k=='cad');
 const aOp=dzF()?[['','Un punto libre'],['h','Mano izquierda'],['h2','Mano derecha'],['a','Tobillo izquierdo'],['a2','Tobillo derecho']]:[['','Un punto libre'],['h','La mano'],['a','El tobillo']];
 return`<div class="dzp"><div class="dzbar"><button data-z="x">‹ Cancelar</button><b>Dibujar postura</b><button class="pri" data-z="ok">Guardar</button></div>
${dz.conf?'<div class="card dzconf"><b>¿Descartar los cambios?</b><div class="row"><button class="pri" data-z="xs">Sí, descartar</button><button data-z="xn">No, seguir</button></div></div>':''}
<div class="mut dzn">${esc(dz.e.n)}</div>
<div class="segc dzvw"><button data-z="vl" class="${dzF()?'':'on'}">Vista lateral</button><button data-z="vf" class="${dzF()?'on':''}">Vista frontal</button></div>
${dz.two?`<div class="segc dzseg"><button data-z="t0" class="${dz.t==0?'on':''}">1 · Inicio</button><button data-z="t1" class="${dz.t==1?'on':''}">2 · Final</button></div>`:''}
<div class="dzc" id="dzc"><div id="dzg" class="dzg"></div><div id="dzf" class="dzf"></div><svg id="dzo" class="dzo" viewBox="0 0 100 100">${HS.map(h=>`<g data-h="${h}"><circle r="8" class="dzhit"/><circle r="${IK.includes(h)?3.6:2.5}" class="dzdot${h=='K2'||h=='A2'?' b':''}"/></g>`).join('')}${dzOHs(sb).map(h=>`<g data-h="${h}"><circle r="8" class="dzhit"/><circle r="3" class="dzdot o"/></g>`).join('')}</svg></div>
<div class="mut dzay">Arrastra los puntos para colocar el muñeco. El punto grande del centro es la <b>pelvis</b>: al moverlo, los pies se quedan donde están. Los demás puntos grandes llevan ${dzF()?'las manos o los pies':'la mano o el pie'}; los pequeños giran ${dzF()?'el tronco, los codos o las rodillas':'el hombro, el codo, la rodilla, la cabeza o la punta del pie'}.${dzF()?'':' Los de la pierna de atrás son huecos.'} Si dos puntos coinciden, mueve primero el de encima. Al cambiar de vista se empieza de cero (puedes deshacer).</div>
${dzF()?'':'<div class="mut dzay">El muñeco se comporta como una persona: rodillas y codos solo se doblan hacia su lado natural y cada articulación tiene su tope. El pie se coloca solo (plano, de puntillas o relajado en el aire); si quieres otro ángulo mueve la punta del pie, y «Pie automático» vuelve al de siempre. Si lo tumbas, el primer doblez de una rodilla o un codo decide si queda boca arriba o boca abajo.</div>'}
<div class="row dzr"><label class="lb">Material fijo<select data-z="mat">${M.map((x,i)=>`<option value="${i}" ${i==m?'selected':''}>${x[0]}</option>`).join('')}${m<0?'<option value="-1" selected>Personalizado</option>':''}</select></label><label class="lb">Empezar desde otro dibujo<select data-z="base"><option value="">Elegir…</option>${Object.keys(B).filter(k=>ARL[k]).map(k=>`<option value="${k}">${esc(ARL[k])}</option>`).join('')}</select></label></div>
<div class="dzob"><b>Objetos</b> <span class="mut">(se mueven y cambian de tamaño; son iguales en las dos posturas)</span>
<div class="row dzr">${Object.keys(PZO_N).map(k=>`<button data-z="oadd" data-k="${k}" ${dz.o.length>=8?'disabled':''}>+ ${PZO_N[k]}</button>`).join('')}</div>
${dz.o.length?`<div class="dzch">${dz.o.map((b,i)=>`<button data-z="osel" data-i="${i}" class="${i==dz.sel?'on':''}">${PZO_N[b.k]} ${i+1}</button>`).join('')}</div>`:''}
${sb?`<div class="row dzr">${cable?`<label class="lb">${sb.k=='cad'?'La cadena':'El cable'} termina en<select data-z="oa">${aOp.map(x=>`<option value="${x[0]}" ${(sb.a||'')==x[0]?'selected':''}>${x[1]}</option>`).join('')}</select></label>`:''}<button class="danger" data-z="odel">Quitar este objeto</button></div><div class="mut dzay">Arrastra los puntos naranjas: el del centro (o el de inicio) lo mueve${cable?'; el otro marca el final':sb.k=='pol'?'; el del borde cambia el radio':'; el de la esquina cambia el tamaño'}. ${cable?'Si acercas el inicio a una polea, se pega a ella. ':''}${sb.k=='caj'||sb.k=='ban'?'Si lo acercas al suelo, se apoya en él.':''}</div>`:''}</div>
<div class="row dzr"><label><input type="checkbox" data-z="two" ${dz.two?'checked':''}> Animar con dos posturas</label><label><input type="checkbox" data-z="snap" ${dz.snap?'checked':''}> Ajustar a múltiplos de 5°</label></div>
<div class="row dzr"><button data-z="undo" ${dz.h.length?'':'disabled'}>↶ Deshacer</button>${dz.two?'<button data-z="copy">Copiar esta postura a la otra</button>':''}${dzF()?'':'<button data-z="fauto">Pie automático</button>'}</div>
<div class="dzprev"><span class="mut">Así se verá en la biblioteca</span><div id="dzp"></div></div></div>`};
function dzRender(){const o=document.getElementById('dz');if(!o||!dz)return;const sc=o.scrollTop;o.innerHTML=dzHTML();o.scrollTop=sc;dzPintar()}
const dzEjer=()=>Object.assign({},dz.e,{pz:dzSalida(),pzv:dzF()?'f':undefined,pzo:dz.o});
// Pinta el muñeco con el mismo frame()/frameF() de la app y coloca los puntos. Mientras se arrastra la transformación vertical queda congelada (el punto sigue al dedo) y al soltar se vuelve a apoyar en el suelo.
function dzPintar(){if(!dz)return;const f=document.getElementById('dzf'),g=document.getElementById('dzg'),o=document.getElementById('dzo');if(!f||!o)return;
 const F=dzF(),p=dz.f[dz.t],J=(F?dzJF:dzJ)(p),tr=dz.tr||J,ox=(tr.dx-J.dx).toFixed(2),oy=(tr.dy-J.dy).toFixed(2),
 svg=(q,ee,st)=>(F?frameF(q,ee,'pz',300,null):frame(q,ee,'pz',300,0,0,0,'',null,silFace(dzFr()))).replace('<svg ','<svg '+st),ej=Object.assign({},dz.e,{pzo:dz.o}),sf=Object.assign({},dz.e,{pzo:[]});
 f.innerHTML=svg(p,ej,`style="transform:translate(${ox}%,${oy}%)" `);g.innerHTML=dz.two?svg(dz.f[1-dz.t],sf,''):'';
 const pos=F?{P:J.H,S:J.S,EL:J.EL,ER:J.ER,KL:J.KL,KR:J.KR,HaL:J.HaL,HaR:J.HaR,AL:J.AL,AR:J.AR}:{P:J.H,Hd:J.Hd,S:J.S,El:J.El,Ha:J.Ha,K:J.K,A:J.A,K2:J.K2,A2:J.A2,T:J.T};
 dzHs().forEach(h=>{const n=o.querySelector('[data-h="'+h+'"]'),q=pos[h];if(n)n.setAttribute('transform','translate('+(q[0]*tr.z+tr.dx).toFixed(2)+','+(q[1]*tr.z+tr.dy).toFixed(2)+')')});
 const sb=dz.o[dz.sel];dzOHs(sb).forEach(h=>{const n=o.querySelector('[data-h="'+h+'"]'),q=dzOP(sb,h);if(n)n.setAttribute('transform','translate('+q[0].toFixed(2)+','+q[1].toFixed(2)+')')});
 const pv=document.getElementById('dzp');if(pv&&!dz.drag)pv.innerHTML=pic(dzEjer(),96)}
function dzMover(h,u,v){
 if(h[0]=='o'){const b=dz.o[dz.sel];if(!b)return;u=dzCl(u,0,100);v=dzCl(v,0,100);
  if(h=='om'){let x=u,y=v;if(b.k=='caj'||b.k=='ban'){if(Math.abs(y+b.h/2-88)<2.5)y=88-b.h/2}else if(b.k=='cab'||b.k=='cad'){const s=dzPol(x,y);x=s[0];y=s[1]}b.x=dzR1(x);b.y=dzR1(y)}
  else if(h=='oe'){const s=dzPol(u,v);b.x2=dzR1(s[0]);b.y2=dzR1(s[1])}
  else if(b.k=='pol')b.r=dzR1(dzCl(Math.abs(u-b.x),1.5,20));
  else{const x0=b.x-b.w/2,y0=b.y-b.h/2,w=dzCl(u-x0,4,80);let hh=dzCl(v-y0,3,60);if(Math.abs(y0+hh-88)<2.5)hh=88-y0;b.w=dzR1(w);b.h=dzR1(hh);b.x=dzR1(x0+b.w/2);b.y=dzR1(y0+b.h/2)}
  return}
 const p=dz.f[dz.t],tr=dz.tr,q=[(u-tr.dx)/tr.z,(v-tr.dy)/tr.z],R=180/Math.PI,sn=a=>pzAng(dz.snap?Math.round(a/5)*5:Math.round(a)),n=p.slice(),dir=(o,x)=>Math.atan2(x[0]-o[0],x[1]-o[1])*R;
 if(h=='P'){u=dzCl(u,5,95);v=dzCl(v,5,95);const rel=pt=>[(pt[0]-u)/tr.z,(pt[1]-v)/tr.z],Fx=dz.fix;
  if(dzF()){const J=dzJF(p),l=22*J.ls,a=pzIK(J.HL,rel(Fx[0]),l,l,n[5]),b=pzIK(J.HR,rel(Fx[1]),l,l,n[7]);n[5]=a[0];n[6]=a[1];n[7]=b[0];n[8]=b[1];n[17]=dzR1(u-50)}
  else{const C=dzCara('k1k2'),L=!C.libre,fc=L?C.fc:C.act,top=[-n[0],fc,...DZ_L.h],mid=[-fc,...DZ_L.k],a=dzIKh([0,0],rel(Fx[0]),22,22,n[3],fc,L,top,mid),b=dzIKh([0,0],rel(Fx[1]),22,22,n[5],fc,L,top,mid);n[3]=a[0];n[4]=a[1];n[5]=b[0];n[6]=b[1];n[12]=dzR1(u-50)}
  tr.dx=u;tr.dy=v}
 else if(dzF()){const J=dzJF(p),l=22*J.ls;
  if(h=='S')n[0]=sn(Math.atan2(q[0],-(q[1]+J.sl))*R);
  else if(h=='EL')n[1]=sn(dir(J.SL,q));else if(h=='ER')n[3]=sn(dir(J.SR,q));
  else if(h=='HaL'){const r=pzIK(J.SL,q,14,13,n[1]);n[1]=r[0];n[2]=r[1]}
  else if(h=='HaR'){const r=pzIK(J.SR,q,14,13,n[3]);n[3]=r[0];n[4]=r[1]}
  else if(h=='KL')n[5]=sn(dir(J.HL,q));else if(h=='KR')n[7]=sn(dir(J.HR,q));
  else if(h=='AL'){const r=pzIK(J.HL,q,l,l,n[5]);n[5]=r[0];n[6]=r[1]}
  else if(h=='AR'){const r=pzIK(J.HR,q,l,l,n[7]);n[7]=r[0];n[8]=r[1]}}
 else{const J=dzJ(p),C=dzCara(h=='K'||h=='A'?'k1':h=='K2'||h=='A2'?'k2':h=='El'||h=='Ha'?'e':''),L=!C.libre,fc=L?C.fc:C.act;
  if(h=='S')n[0]=sn(Math.atan2(q[0],-q[1])*R);
  else if(h=='Hd'){let a=sn(Math.atan2(q[0]-J.S[0],-(q[1]-J.S[1]))*R-n[0]);if(L)a=dzAcota(a,0,fc,...DZ_L.c);n[10]=a}
  else if(h=='El'){let a=sn(dir(J.S,q));if(L){a=dzAcota(a,-n[0],fc,...DZ_L.s);n[2]=dzAcota(n[2],a,fc,...DZ_L.e)}n[1]=a}   // el tope del hombro manda; si el codo se pasa, el antebrazo se deja arrastrar
  else if(h=='Ha'){const r=dzIKh(J.S,q,14,13,n[1],-fc,L,[-n[0],fc,...DZ_L.s],[fc,...DZ_L.e]);n[1]=r[0];n[2]=r[1]}
  else if(h=='K'||h=='K2'){const i=h=='K'?3:5;let a=sn(dir(J.H,q));if(L){a=dzAcota(a,-n[0],fc,...DZ_L.h);n[i+1]=dzAcota(n[i+1],a,-fc,...DZ_L.k)}n[i]=a}   // el tope de la cadera manda; si la rodilla se pasa, la pierna se deja arrastrar
  else if(h=='A'||h=='A2'){const i=h=='A'?3:5,r=dzIKh(J.H,q,22,22,n[i],fc,L,[-n[0],fc,...DZ_L.h],[-fc,...DZ_L.k]);n[i]=r[0];n[i+1]=r[1]}
  else if(h=='T'){const a=sn(dir(J.A,q));n[7]=L?pzAng(Math.round(silFo(n[4],fc,a,1))):a}}
 dz.f[dz.t]=n}
const dzGuarda=()=>{dz.h.push(dzEst());if(dz.h.length>40)dz.h.shift();dz.sucio=true};
function dzEnlaza(o){
 o.addEventListener('pointerdown',ev=>{const g=ev.target.closest&&ev.target.closest('[data-h]');if(!g||!dz)return;ev.preventDefault();dz.drag=g.dataset.h;dz.tr=(dzF()?dzJF:dzJ)(dz.f[dz.t]);dz.mov=false;dz.pre=dzEst();
  if(dz.drag=='P'){const J=dz.tr,sc=q=>[q[0]*J.z+J.dx,q[1]*J.z+J.dy];dz.fix=dzF()?[sc(J.AL),sc(J.AR)]:[sc(J.A),sc(J.A2)]}
  try{g.setPointerCapture(ev.pointerId)}catch(e){}});
 o.addEventListener('pointermove',ev=>{if(!dz||!dz.drag)return;ev.preventDefault();const r=document.getElementById('dzo').getBoundingClientRect();if(!r.width)return;dzMover(dz.drag,(ev.clientX-r.left)/r.width*100,(ev.clientY-r.top)/r.height*100);dz.mov=true;dzPintar()});
 const fin=()=>{if(!dz||!dz.drag)return;const mov=dz.mov;dz.drag=null;dz.tr=null;if(mov){dz.h.push(dz.pre);if(dz.h.length>40)dz.h.shift();dz.sucio=true}dzRender()};
 o.addEventListener('pointerup',fin);o.addEventListener('pointercancel',fin);
 o.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('button[data-z]');if(!b||!dz)return;const a=b.dataset.z;
  if(a=='x'){if(dz.sucio&&!dz.conf){dz.conf=true;dzRender()}else dzCierra()}
  else if(a=='xs')dzCierra();else if(a=='xn'){dz.conf=false;dzRender()}
  else if(a=='ok'){const out=dzSalida();if(!pzOk(out,dzF()?'f':'l')||!pzoOk(dz.o)){flash('No se puede guardar este dibujo');return}const id=dz.id,ov=Object.assign({},st.ov[id],{pz:out});if(dzF())ov.pzv='f';else delete ov.pzv;if(dz.o.length)ov.pzo=JSON.parse(JSON.stringify(dz.o));else delete ov.pzo;st.ov[id]=ov;save();dzCierra();if(tab=='lib'&&document.getElementById('list'))list();flash('Dibujo guardado')}
  else if(a=='t0'||a=='t1'){dz.t=a=='t1'?1:0;dzRender()}
  else if(a=='vl'||a=='vf'){const v=a=='vf'?'f':'l';if(v==dz.v)return;dzGuarda();dz.v=v;dz.f=dzDe(v,[(v=='f'?PF.lateral:PO.stand)[0]]);dz.t=0;dzRender()}
  else if(a=='undo'){const s=dz.h.pop();if(s){const q=JSON.parse(s);dz.f=q.f;dz.v=q.v;dz.two=q.two;dz.o=q.o||[];if(dz.sel>=dz.o.length)dz.sel=-1;dz.t=Math.min(dz.t,dz.two?1:0);dzRender()}}
  else if(a=='copy'){dzGuarda();dz.f[1-dz.t]=dz.f[dz.t].slice();dzRender()}
  else if(a=='fauto'){if(dzF()||dz.f[dz.t][7]==90)return;dzGuarda();dz.f[dz.t][7]=90;dzRender()}
  else if(a=='oadd'){const k=b.dataset.k;if(!PZO_NUEVO[k]||dz.o.length>=8)return;dzGuarda();const nb=Object.assign({},PZO_NUEVO[k]),pl=dz.o.filter(x=>x.k=='pol')[0];if(pl&&(k=='cab'||k=='cad')){nb.x=pl.x;nb.y=pl.y}dz.o.push(nb);dz.sel=dz.o.length-1;dzRender()}
  else if(a=='osel'){const i=+b.dataset.i;dz.sel=dz.sel==i?-1:i;dzRender()}
  else if(a=='odel'){if(!dz.o[dz.sel])return;dzGuarda();dz.o.splice(dz.sel,1);dz.sel=-1;dzRender()}});
 o.addEventListener('change',ev=>{const t=ev.target,a=t.dataset&&t.dataset.z;if(!a||!dz)return;
  if(a=='mat'){const i=+t.value;if(i<0)return;dzGuarda();const I=dzIdx(),p=dz.f[dz.t],ant=[p[I.bx],p[I.lf]],m=dzMats()[i];p[I.bx]=m[1];p[I.lf]=m[2];const q=dz.f[1-dz.t];if(dz.two&&q[I.bx]==ant[0]&&q[I.lf]==ant[1]){q[I.bx]=m[1];q[I.lf]=m[2]}dzRender()}
  else if(a=='base'){const P=(dzF()?PF:PO)[t.value];if(!P)return;dzGuarda();dz.f=dzDe(dz.v,P);dz.two=P.length==2;dz.t=0;dzRender()}
  else if(a=='oa'){const b=dz.o[dz.sel];if(!b)return;dzGuarda();b.a=t.value;dzRender()}
  else if(a=='two'){dz.two=t.checked;if(!dz.two)dz.t=0;dz.sucio=true;dzRender()}
  else if(a=='snap')dz.snap=t.checked})}
