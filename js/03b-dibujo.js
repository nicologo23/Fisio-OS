// Editor de dibujo propio (vista lateral): se arrastra el muñeco y se guardan los mismos ángulos que usan los dibujos de serie (`frame()`)
// Dato: clave OPCIONAL `pz` dentro del override del ejercicio (st.ov[id].pz) = [postura1, postura2?], cada postura = [t,ua,fa,th,sh,t2,s2,fo,lf,bx,hd,pl]. Sin migración.
const PZ_MAT=[['Sin material',0,0],['De pie sobre un cajón',2,14],['Cajón delante del pie',1,0],['Banco bajo la cadera',3,0],['Cajón a un lado',4,0],['Pie trasero sobre un banco',5,0],['Tobillos sujetos',6,0],['En el aire (salto)',0,16]];
const PZ_H=['Hd','S','El','Ha','K2','A2','K','A','T'],PZ_IK=['Ha','A','A2'];   // el último se pinta encima
const pzAng=a=>((a%360)+540)%360-180;
const pzNorm=p=>{const d=[0,10,10,0,0,null,null,90,0,0,0,0],q=[];for(let i=0;i<12;i++){let v=p[i];if(typeof v!='number'||!isFinite(v))v=i==5?q[3]:i==6?q[4]:d[i];q.push(v)}return q};
// Geometría igual que frame(): articulaciones en coordenadas del muñeco y transformación a pantalla (viewBox 100)
function dzJ(p){const R=Math.PI/180,ad=(P,a,l)=>[P[0]+Math.sin(a*R)*l,P[1]+Math.cos(a*R)*l];
 const[t,ua,fa,th,sh,t2,s2,fo,lf,bx,hd]=pzNorm(p),z=.85,H=[0,0],S=[Math.sin(t*R)*24,-Math.cos(t*R)*24],Hd=[S[0]+Math.sin((t+hd)*R)*8,S[1]-Math.cos((t+hd)*R)*8],
 El=ad(S,ua,14),Ha=ad(El,fa,13),K=ad(H,th,22),A=ad(K,sh,22),T=ad(A,fo,9),K2=ad(H,t2,22),A2=ad(K2,s2,22),T2=ad(A2,fo,9),
 P=[H,S,Hd,El,Ha,K,A,T,K2,A2,T2],xs=P.map(q=>q[0]*z),ys=P.map(q=>q[1]*z),dx=50-(Math.min(...xs)+Math.max(...xs))/2,dy=88-lf-Math.max(...ys);
 return{H,S,Hd,El,Ha,K,A,T,K2,A2,T2,z,dx,dy}}
// Dos huesos de largo l1 y l2 desde el origen O hasta el objetivo: devuelve [ángulo del 1.º, ángulo del 2.º] (grados desde la vertical hacia abajo); elige la rama de la rodilla/codo más cercana a la actual
function pzIK(O,tg,l1,l2,cur){const R=180/Math.PI;let vx=tg[0]-O[0],vy=tg[1]-O[1];if(!vx&&!vy)vy=1;
 const L=Math.hypot(vx,vy),d=Math.min(Math.max(L,Math.abs(l1-l2)+.5),l1+l2-.01),aT=Math.atan2(vx,vy)*R,g=Math.acos(Math.max(-1,Math.min(1,(l1*l1+d*d-l2*l2)/(2*l1*d))))*R,
 c=[aT+g,aT-g],a1=Math.abs(pzAng(c[0]-cur))<=Math.abs(pzAng(c[1]-cur))?c[0]:c[1],
 K=[O[0]+Math.sin(a1/R)*l1,O[1]+Math.cos(a1/R)*l1],T=[O[0]+vx/L*d,O[1]+vy/L*d],a2=Math.atan2(T[0]-K[0],T[1]-K[1])*R;
 return[pzAng(Math.round(a1)),pzAng(Math.round(a2))]}

let dz=null;   // estado del editor (solo en memoria): {id,e,f:[p1,p2],t,two,snap,h:[historial],tr,drag,sucio,conf}
function dzBase(e){const k=arch(e),P=pzOk(e.pz)?e.pz:PO[k]||PO.stand,f=P.map(pzNorm);return{f:f.length==1?[f[0],f[0].slice()]:f,two:P.length==2}}
const dzSalida=()=>(dz.two?dz.f:[dz.f[0]]).map(p=>p.map(v=>Math.round(v*10)/10));
function dzAbre(id){const e=byId(id);if(!e)return;const b=dzBase(e);dz={id,e,f:b.f,two:b.two,t:0,snap:true,h:[],tr:null,drag:null,sucio:false,conf:false};
 let o=document.getElementById('dz');if(!o){o=document.createElement('div');o.id='dz';o.className='dzov';document.body.appendChild(o);dzEnlaza(o)}dzRender()}
function dzCierra(){const o=document.getElementById('dz');if(o)o.remove();dz=null}
const dzHTML=()=>{const p=dz.f[dz.t],m=PZ_MAT.findIndex(x=>x[1]==p[9]&&x[2]==p[8]);
 return`<div class="dzp"><div class="dzbar"><button data-z="x">‹ Cancelar</button><b>Dibujar postura</b><button class="pri" data-z="ok">Guardar</button></div>
${dz.conf?'<div class="card dzconf"><b>¿Descartar los cambios?</b><div class="row"><button class="pri" data-z="xs">Sí, descartar</button><button data-z="xn">No, seguir</button></div></div>':''}
<div class="mut dzn">${esc(dz.e.n)}</div>
${dz.two?`<div class="segc dzseg"><button data-z="t0" class="${dz.t==0?'on':''}">1 · Inicio</button><button data-z="t1" class="${dz.t==1?'on':''}">2 · Final</button></div>`:''}
<div class="dzc" id="dzc"><div id="dzg" class="dzg"></div><div id="dzf" class="dzf"></div><svg id="dzo" class="dzo" viewBox="0 0 100 100">${PZ_H.map(h=>`<g data-h="${h}"><circle r="8" class="dzhit"/><circle r="${PZ_IK.includes(h)?3.6:2.5}" class="dzdot${h=='K2'||h=='A2'?' b':''}"/></g>`).join('')}</svg></div>
<div class="mut dzay">Arrastra los puntos para colocar el muñeco. Los grandes llevan la mano o el pie; los pequeños giran el hombro, el codo, la rodilla, la cabeza o la punta del pie. Los de la pierna de atrás son huecos. Si dos puntos coinciden, mueve primero el de encima.</div>
<div class="row dzr"><label class="lb">Material<select data-z="mat">${PZ_MAT.map((x,i)=>`<option value="${i}" ${i==m?'selected':''}>${x[0]}</option>`).join('')}${m<0?'<option value="-1" selected>Personalizado</option>':''}</select></label><label class="lb">Empezar desde otro dibujo<select data-z="base"><option value="">Elegir…</option>${Object.keys(PO).filter(k=>ARL[k]).map(k=>`<option value="${k}">${esc(ARL[k])}</option>`).join('')}</select></label></div>
<div class="row dzr"><label><input type="checkbox" data-z="two" ${dz.two?'checked':''}> Animar con dos posturas</label><label><input type="checkbox" data-z="snap" ${dz.snap?'checked':''}> Ajustar a múltiplos de 5°</label></div>
<div class="row dzr"><button data-z="undo" ${dz.h.length?'':'disabled'}>↶ Deshacer</button>${dz.two?'<button data-z="copy">Copiar esta postura a la otra</button>':''}</div>
<div class="dzprev"><span class="mut">Así se verá en la biblioteca</span><div id="dzp"></div></div></div>`};
function dzRender(){const o=document.getElementById('dz');if(!o||!dz)return;const sc=o.scrollTop;o.innerHTML=dzHTML();o.scrollTop=sc;dzPintar()}
// Pinta el muñeco con el mismo frame() de la app y coloca los puntos. Mientras se arrastra la transformación queda congelada (el punto sigue al dedo) y al soltar se vuelve a centrar.
function dzPintar(){if(!dz)return;const f=document.getElementById('dzf'),g=document.getElementById('dzg'),o=document.getElementById('dzo');if(!f||!o)return;
 const p=dz.f[dz.t],J=dzJ(p),tr=dz.tr||J,ox=(tr.dx-J.dx).toFixed(2),oy=(tr.dy-J.dy).toFixed(2),svg=(q,st)=>frame(q,dz.e,'pz',300,0,0,0,'',null).replace('<svg ','<svg '+st);
 f.innerHTML=svg(p,`style="transform:translate(${ox}%,${oy}%)" `);g.innerHTML=dz.two?svg(dz.f[1-dz.t],''):'';
 const pos={Hd:J.Hd,S:J.S,El:J.El,Ha:J.Ha,K:J.K,A:J.A,K2:J.K2,A2:J.A2,T:J.T};
 PZ_H.forEach(h=>{const n=o.querySelector('[data-h="'+h+'"]'),q=pos[h];if(n)n.setAttribute('transform','translate('+(q[0]*tr.z+tr.dx).toFixed(2)+','+(q[1]*tr.z+tr.dy).toFixed(2)+')')});
 const pv=document.getElementById('dzp');if(pv&&!dz.drag)pv.innerHTML=pic(Object.assign({},dz.e,{pz:dzSalida()}),96)}
function dzMover(h,u,v){const p=dz.f[dz.t],tr=dz.tr,q=[(u-tr.dx)/tr.z,(v-tr.dy)/tr.z],R=180/Math.PI,sn=a=>pzAng(dz.snap?Math.round(a/5)*5:Math.round(a)),J=dzJ(p),n=p.slice(),dir=(o,x)=>Math.atan2(x[0]-o[0],x[1]-o[1])*R;
 if(h=='S')n[0]=sn(Math.atan2(q[0],-q[1])*R);
 else if(h=='Hd')n[10]=sn(Math.atan2(q[0]-J.S[0],-(q[1]-J.S[1]))*R-n[0]);
 else if(h=='El')n[1]=sn(dir(J.S,q));
 else if(h=='Ha'){const r=pzIK(J.S,q,14,13,n[1]);n[1]=r[0];n[2]=r[1]}
 else if(h=='K')n[3]=sn(dir(J.H,q));
 else if(h=='A'){const r=pzIK(J.H,q,22,22,n[3]);n[3]=r[0];n[4]=r[1]}
 else if(h=='K2')n[5]=sn(dir(J.H,q));
 else if(h=='A2'){const r=pzIK(J.H,q,22,22,n[5]);n[5]=r[0];n[6]=r[1]}
 else if(h=='T')n[7]=sn(dir(J.A,q));
 dz.f[dz.t]=n}
const dzGuarda=()=>{dz.h.push(JSON.stringify(dz.f));if(dz.h.length>40)dz.h.shift();dz.sucio=true};
function dzEnlaza(o){
 o.addEventListener('pointerdown',ev=>{const g=ev.target.closest&&ev.target.closest('[data-h]');if(!g||!dz)return;ev.preventDefault();dz.drag=g.dataset.h;dz.tr=dzJ(dz.f[dz.t]);dz.mov=false;dz.pre=JSON.stringify(dz.f);try{g.setPointerCapture(ev.pointerId)}catch(e){}});
 o.addEventListener('pointermove',ev=>{if(!dz||!dz.drag)return;ev.preventDefault();const r=document.getElementById('dzo').getBoundingClientRect();if(!r.width)return;dzMover(dz.drag,(ev.clientX-r.left)/r.width*100,(ev.clientY-r.top)/r.height*100);dz.mov=true;dzPintar()});
 const fin=()=>{if(!dz||!dz.drag)return;const mov=dz.mov;dz.drag=null;dz.tr=null;if(mov){dz.h.push(dz.pre);if(dz.h.length>40)dz.h.shift();dz.sucio=true}dzRender()};
 o.addEventListener('pointerup',fin);o.addEventListener('pointercancel',fin);
 o.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('button[data-z]');if(!b||!dz)return;const a=b.dataset.z;
  if(a=='x'){if(dz.sucio&&!dz.conf){dz.conf=true;dzRender()}else dzCierra()}
  else if(a=='xs')dzCierra();else if(a=='xn'){dz.conf=false;dzRender()}
  else if(a=='ok'){const out=dzSalida();if(!pzOk(out)){flash('No se puede guardar este dibujo');return}const id=dz.id;st.ov[id]=Object.assign({},st.ov[id],{pz:out});save();dzCierra();if(tab=='lib'&&document.getElementById('list'))list();flash('Dibujo guardado')}
  else if(a=='t0'||a=='t1'){dz.t=a=='t1'?1:0;dzRender()}
  else if(a=='undo'){const s=dz.h.pop();if(s){dz.f=JSON.parse(s);dzRender()}}
  else if(a=='copy'){dzGuarda();dz.f[1-dz.t]=dz.f[dz.t].slice();dzRender()}});
 o.addEventListener('change',ev=>{const t=ev.target,a=t.dataset&&t.dataset.z;if(!a||!dz)return;
  if(a=='mat'){const i=+t.value;if(i<0)return;dzGuarda();const p=dz.f[dz.t],ant=[p[9],p[8]],m=PZ_MAT[i];p[9]=m[1];p[8]=m[2];const q=dz.f[1-dz.t];if(dz.two&&q[9]==ant[0]&&q[8]==ant[1]){q[9]=m[1];q[8]=m[2]}dzRender()}
  else if(a=='base'){const P=PO[t.value];if(!P)return;dzGuarda();const f=P.map(pzNorm);dz.f=f.length==1?[f[0],f[0].slice()]:f;dz.two=P.length==2;dz.t=0;dzRender()}
  else if(a=='two'){dz.two=t.checked;if(!dz.two)dz.t=0;dz.sucio=true;dzRender()}
  else if(a=='snap')dz.snap=t.checked})}
