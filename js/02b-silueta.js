// Silueta deportiva (PR 6A): capa de REPRESENTACIÓN que se dibuja sobre el esqueleto de frame()/frameF() (02-dibujos.js).
// El esqueleto (ángulos, longitudes de huesos, posición de cada articulación) NO cambia: las funciones de aquí reciben las articulaciones ya
// colocadas en la escena (viewBox 100) y devuelven solo la forma del cuerpo, con segmentos de grosor variable unidos en una sola mancha
// (sin círculos en las articulaciones). Todo se centraliza aquí: biblioteca, ficha, editor, selector, rutinas y PDF usan el mismo dibujo.
// Colores: atributos de presentación (valen en el PDF y en cualquier SVG suelto) + selectores por color en app.css que los repintan con
// variables (modo claro/oscuro y color de acento). Sin degradados, sombras, filtros ni imágenes externas.
const SILC={n:'#102E50',f:'#5489B8',m:'#64748B',a:'#3478B5',z:'#0f766e',b:'#FFFFFF',h:'#CBD5E1'};   // cuerpo · extremidades lejanas · material · flechas · zona resaltada · halo · buje
const silH=(a,b)=>Math.sqrt(a*a+b*b);   // Math.hypot es mucho más lento y aquí se llama miles de veces
let silK=1;                                   // escala del cuerpo en el fotograma que se está dibujando (1 = normal; menor si hay que encajarlo en el cuadro)
const silN=v=>(Math.round(v*10)/10)+'';
// Números de un trazado en la forma más corta (1 decimal, sin cero inicial, sin separador cuando no hace falta): el dibujo ocupa ~⅓ que con coordenadas absolutas.
// Todo se calcula con enteros en décimas (más rápido que convertir decimales a texto: el dibujo se genera para cada tarjeta de la lista).
const silR=v=>Math.round(v*10)/10,silI=m=>{if(!m)return'0';const g=m<0;if(g)m=-m;const i=(m/10)|0,f=m-i*10;return(g?'-':'')+(i||'')+(f?'.'+f:'')};
const silJi=a=>{let o='',q='';for(let k=0;k<a.length;k++){const t=silI(a[k]);o+=(k&&t.charCodeAt(0)!=45&&!(t.charCodeAt(0)==46&&q.indexOf('.')>=0)?' ':'')+t;q=t}return o};   // lista de enteros en décimas → «12.3-4.5.6» (sin espacio antes de «-», ni antes de un «.» si el número anterior ya tiene punto)
const silJ=a=>silJi(a.map(v=>Math.round(v*10)));
// Curva cerrada suave (Catmull-Rom → Bézier, comandos relativos) por una lista de puntos; siempre en sentido horario para que varias formas se UNAN con relleno «nonzero»
function silSpl(P){const n=P.length;let a=0;for(let i=0;i<n;i++){const p=P[i],q=P[(i+1)%n];a+=p[0]*q[1]-q[0]*p[1]}
 if(a<0)P=P.slice().reverse();
 const E=P.map(q=>[Math.round(q[0]*10),Math.round(q[1]*10)]);let x=E[0][0],y=E[0][1],d='M'+silJi(E[0]);
 for(let i=0;i<n;i++){const p0=P[(i+n-1)%n],p1=P[i],p2=P[(i+1)%n],p3=P[(i+2)%n],e=E[(i+1)%n];
  d+='c'+silJi([Math.round((p1[0]+(p2[0]-p0[0])/6)*10)-x,Math.round((p1[1]+(p2[1]-p0[1])/6)*10)-y,Math.round((p2[0]-(p3[0]-p1[0])/6)*10)-x,Math.round((p2[1]-(p3[1]-p1[1])/6)*10)-y,e[0]-x,e[1]-y]);x=e[0];y=e[1]}
 return d+'z'}
const silCir=(c,r)=>{r*=silK;return'M'+silJ([c[0]-r,c[1]])+'a'+silJ([r,r,0,1,1,2*r,0])+'a'+silJ([r,r,0,1,1,-2*r,0])+'z'};
// Segmento de P a Q con perfil [[t,detrás,delante],…] (t de 0 a 1; mitades de grosor en unidades de la escena). «Delante» es el lado anterior del cuerpo
// (s=+1 figura que mira a la derecha; s=−1 la que mira a la izquierda). c0/c1: cuánto se redondea cada extremo (0 = recto).
function silSeg(P,Q,pf,c0,c1,s){const dx=Q[0]-P[0],dy=Q[1]-P[1],L=silH(dx,dy)||1,ux=dx/L,uy=dy/L,nx=uy*s,ny=-ux*s,F=[],B=[],k=silK;
 pf.forEach(([t,b,f])=>{const cx=P[0]+dx*t,cy=P[1]+dy*t;F.push([cx+nx*f*k,cy+ny*f*k]);B.push([cx-nx*b*k,cy-ny*b*k])});
 const a=pf[0],b=pf[pf.length-1],r0=(a[1]+a[2])/2*c0*k,r1=(b[1]+b[2])/2*c1*k;
 return silSpl(F.concat(c1?[[Q[0]+ux*r1,Q[1]+uy*r1]]:[],B.reverse(),c0?[[P[0]-ux*r0,P[1]-uy*r0]]:[]))}
// Une en un solo <path> las capas consecutivas que se pintan igual (menos marcado). Cada capa: [atributos, trazado]
const silP=L=>{const O=[];L.forEach(([a,d])=>{if(!d)return;const l=O[O.length-1];if(l&&l[0]==a)l[1]+=d;else O.push([a,d])});return O.map(([a,d])=>`<path${a} d="${d}"/>`).join('')};
const silSum=(a,b,c)=>[a[0]+(b[0]-a[0])*c,a[1]+(b[1]-a[1])*c];
const silDir=(P,Q)=>{const d=silH(Q[0]-P[0],Q[1]-P[1])||1;return[(Q[0]-P[0])/d,(Q[1]-P[1])/d]};
// Cabeza de perfil: óvalo con frente, nariz y mentón. Eje: del cuello (S) a la cabeza (Hd); s = hacia dónde mira.
function silHead(Hd,S,s){const[ax,ay]=silDir(S,Hd),fx=-ay*s,fy=ax*s,k=1.06*silK;
 const T=[[-.3,4.7],[2.4,4],[3.6,2],[4.1,.1],[4.7,-1],[3.8,-2.4],[3,-4.1],[.9,-4.7],[-2,-3.8],[-3.8,-.9],[-3.4,2.7]];
 return silSpl(T.map(([f,a])=>[Hd[0]+ax*a*k+fx*f*k,Hd[1]+ay*a*k+fy*f*k]))}
// Zapatilla: A = tobillo, T = punta (la línea A→T es la suela del esqueleto); s = lado de la suela. Medidas en unidades de la escena: ~10 de largo y ~4,4 de alto
// (un pie real mide ≈15 % de la estatura; la figura mide ≈69 en pantalla). La suela queda 1,9 por debajo de A→T para apoyarse en el suelo.
function silFoot(A,T,s){const dx=T[0]-A[0],dy=T[1]-A[1],L=silH(dx,dy)||1,ux=dx/L,uy=dy/L,vx=-uy*s,vy=ux*s,k=silK,m=L/7.65;
 const Q=[[-2,.3],[-1.8,1.7],[2.8,1.9],[5.9,1.9],[7.7,.5],[6.1,-1],[2.8,-1.8],[-.3,-2.6],[-2,-1.6]];
 return silSpl(Q.map(([a,v])=>[A[0]+ux*a*m+vx*v*k,A[1]+uy*a*m+vy*v*k]))}
// Mano simplificada: continúa el antebrazo (de El a Ha)
function silHand(El,Ha,s){const[ux,uy]=silDir(El,Ha),l=4.2*silK;return silSeg(Ha,[Ha[0]+ux*l,Ha[1]+uy*l],[[0,1.3,1.4],[.4,1.6,1.8],[1,.8,.8]],0,.8,s)}
// Extremidades (de perfil)
const silBrazo=(S,El,Ha,s,D)=>silCir(D,2.9)+silSeg(S,El,[[0,2.6,2.7],[.45,2.4,2.8],[1,1.9,1.9]],0,1,s)+silSeg(El,Ha,[[0,1.9,1.9],[.3,2.1,2.3],[1,1.25,1.25]],0,.6,s)+silHand(El,Ha,s);
const silPierna=(H,K,A,T,s)=>silCir(H,4)+silSeg(H,K,[[0,4.4,4.1],[.3,4.2,4.4],[.7,3.4,3.6],[1,2.8,2.9]],0,1,s)+silSeg(K,A,[[0,2.8,2.8],[.2,3.3,2.8],[.55,2.8,2.3],[1,1.6,1.7]],0,.8,s)+silFoot(A,T,s);
// Cuerpo de perfil. J = articulaciones en la escena; o = {fc: hacia dónde mira (+1 derecha, −1 izquierda), hl: zonas resaltadas, ks: escala del cuerpo}
// Devuelve las capas: lejos (extremidades del plano de atrás) y cerca (cabeza, tronco, brazo y pierna cercanos)
function silLat(J,o){const{H,S,Hd,El,Ha,K,A,T,K2,A2,T2}=J,s=o.fc||1,hl=o.hl,D=silSum(S,H,.06);silK=o.ks||1;
 const z=g=>hl&&hl.has(g),hz=(g,far)=>z(g)?(far?` fill="${SILC.z}" fill-opacity=".55"`:` fill="${SILC.z}"`):(far?` fill="${SILC.f}"`:` fill="${SILC.n}"`);
 const mv=(P,v)=>[P[0]+v[0],P[1]+v[1]],off=silH(K2[0]-K[0],K2[1]-K[1])+silH(A2[0]-A[0],A2[1]-A[1])<.4?[-1.8*s*silK,0]:[0,0],
  ha=J.El2?[0,0]:[-1.1*s*silK,1.3*silK],E2=J.El2||El,H2=J.Ha2||Ha;
 const lejos=silP([[hz('arm',1),silBrazo(mv(S,ha),mv(E2,ha),mv(H2,ha),s,mv(D,ha))],[hz('leg',1),silPierna(mv(H,off),mv(K2,off),mv(A2,off),mv(T2,off),s)]]);
 const cuello=silSeg(Hd,S,[[0,1.9,1.7],[1,2.3,2.1]],.6,0,s);
 const tronco=silSeg(S,H,[[0,3.3,2.7],[.14,4.4,4.5],[.55,3.8,4.2],[.88,4.6,4],[1,4.9,3.8]],.55,.4,s);
 const cerca=silP([[hz('trunk'),tronco],[hz('leg'),silPierna(H,K,A,T,s)],[` fill="${SILC.n}"`,cuello+silHead(Hd,S,s)],[hz('arm')+` stroke="${SILC.b}" stroke-width="${silN(.9*silK)}" stroke-linejoin="round" paint-order="stroke"`,silBrazo(S,El,Ha,s,D)]]);
 return{lejos,cerca}}

// Hacia dónde mira la figura (+1 derecha, −1 izquierda) según cómo se doblan codos y rodillas en TODOS los fotogramas del ejercicio (así no cambia de uno a otro).
// Un cuerpo de frente se dobla siempre hacia el mismo lado; en las posturas tumbado boca abajo (plancha, flexiones) el esqueleto está «al revés» y esto lo detecta.
// Hacia dónde mira el muñeco (1 = derecha, −1 = izquierda): lo deciden los dobleces de rodillas y codos, que solo se doblan hacia delante. Un doblez recto no decide nada (por defecto, derecha).
// ex (solo lo usa el editor): articulaciones que NO cuentan para decidir hacia dónde mira ('k1' rodilla delantera, 'k2' rodilla trasera, 'e' codo): así se sabe qué doblez es el natural sin que lo decida la propia articulación que se arrastra
const silFaceQ=(F,ex)=>{let q=0;F.forEach(p=>{const R=Math.PI/180,ua=p[1],fa=p[2],th=p[3],sh=p[4],t2=typeof p[5]=='number'?p[5]:th,s2=typeof p[6]=='number'?p[6]:sh;q+=(ex&&ex.includes('k1')?0:Math.sin((th-sh)*R))+(ex&&ex.includes('k2')?0:Math.sin((t2-s2)*R))+(ex&&ex.includes('e')?0:Math.sin((fa-ua)*R))});return q},
silFace=(F,ex)=>silFaceQ(F,ex)<-.25?-1:1;
// Orientación del pie (en grados como «fo»: 0 = hacia abajo, 90 = hacia la derecha) que un cuerpo puede tener de verdad.
// φ = ángulo del tobillo respecto al pie «neutro» (perpendicular a la espinilla, hacia delante): + dorsiflexión (puntera hacia la rodilla), − flexión plantar (puntera hacia abajo).
// Un ángulo de 90 (el de siempre, también en los dibujos propios ya guardados) significa «pie plano mirando hacia delante»: se deja así si el tobillo lo permite y, si no (tumbado
// boca arriba, plancha, arrodillado…), se coloca lo más parecido que sí es posible (φ entre −30 y +40). Un ángulo puesto a mano solo se corrige si es imposible (φ fuera de −95…+50).
// sh = ángulo de la espinilla, fc = hacia dónde mira la figura (+1 derecha, −1 izquierda)
function silFo(sh,fc,fo,md){const R=Math.PI/180,c=fc<0?-1:1,sn=Math.sin(sh*R),cs=Math.cos(sh*R),n=[c*cs,-c*sn],nd=[-sn,-cs],au=typeof fo!='number'||fo==90;
 if(au&&md==2)return sh;               // arrodillado o tumbado boca abajo (rodilla y tobillo en lo más bajo y la espinilla apoya su cara delantera): el empeine descansa en el suelo, el pie sigue la línea de la espinilla
 const a0=au?90*c:fo,f=[Math.sin(a0*R),Math.cos(a0*R)],ph=Math.atan2(f[0]*nd[0]+f[1]*nd[1],f[0]*n[0]+f[1]*n[1])/R,lo=au?-30:-95,hi=au?(md==1?40:10):50;   // pie en el aire: relajado (hasta +10); apoyado: puede flexionarse hasta +40
 if(ph>=lo&&ph<=hi)return a0;
 const q=ph>hi?(ph-hi<=lo+360-ph?hi:lo):(lo-ph<=ph+360-hi?lo:hi),qr=q*R,g=[n[0]*Math.cos(qr)+nd[0]*Math.sin(qr),n[1]*Math.cos(qr)+nd[1]*Math.sin(qr)];
 return Math.atan2(g[0],g[1])/R}
// Puntas de los dos pies [T, T2] (unidades sin escalar) a partir del resto del esqueleto J = {H,S,Hd,El,Ha,K,A,K2,A2}. Las usan frameJ() y el editor (dzJ), así el dibujo y los puntos de agarre coinciden.
// Modo del pie: 2 = arrodillado/boca abajo (rodilla y tobillo entre lo más bajo del cuerpo y la cara delantera de la espinilla mirando al suelo), 1 = apoyado (tobillo cerca del suelo), 0 = en el aire.
function silPuntas(J,sh,s2,fc,fo){const{H,S,Hd,El,Ha,K,A,K2,A2}=J,R=Math.PI/180,c=fc<0?-1:1,fl=Math.max(H[1],S[1],Hd[1],El[1],Ha[1],K[1],A[1],K2[1],A2[1]),
 md=(Kp,Ap,g)=>(-c*Math.sin(g*R)>.5&&Kp[1]>=fl-4.5&&Ap[1]>=fl-4.5)?2:Ap[1]>=fl-4?1:0,pu=(Q,g,m)=>{const a=silFo(g,fc,fo,m),q=Math.PI/180*a;return[Q[0]+Math.sin(q)*9,Q[1]+Math.cos(q)*9]};
 return[pu(A,sh,md(K,A,sh)),pu(A2,s2,md(K2,A2,s2))]}
// Tipo de material que se sostiene según el equipo del ejercicio
const silKind=e=>{const q=(e&&e.e)||'';return/kettlebell|pesa rusa/i.test(q)?'kb':/medicine|ball|bal[oó]n/i.test(q)?'ball':/dumbbell|mancuerna/i.test(q)?'db':/barbell|e-z|barra|plate|disco/i.test(q)?'bar':''};
// Peso en la mano o sobre el cuerpo: barra/disco visto de canto, mancuerna, pesa rusa o balón. c = centro en la escena
function silPeso(kind,c,op){const f=silN,M=SILC.m,k=silK,a=op?` opacity="${op}"`:'',x=f(c[0]),y=f(c[1]);
 if(kind=='db')return`<circle cx="${x}" cy="${y}" r="${f(3.5*k)}" fill="${M}"${a}/>`;
 if(kind=='kb')return`<g${a}><circle cx="${x}" cy="${f(c[1]+5*k)}" r="${f(4.3*k)}" fill="${M}"/><path d="M${f(c[0]-2.4*k)},${f(c[1]+2.4*k)}V${f(c[1]-.4*k)}h${f(4.8*k)}V${f(c[1]+2.4*k)}" fill="none" stroke="${M}" stroke-width="${f(1.6*k)}" stroke-linejoin="round"/></g>`;
 if(kind=='ball')return`<circle cx="${x}" cy="${y}" r="${f(5*k)}" fill="${M}"${a}/>`;
 return`<g${a}><circle cx="${x}" cy="${y}" r="${f(5.2*k)}" fill="${M}"/><circle cx="${x}" cy="${y}" r="${f(1.5*k)}" fill="${SILC.h}"/></g>`}

// ---- Vista frontal ---------------------------------------------------------------------------------------------------------------------------------
// J = articulaciones en la escena: H, S, Hd, SL, SR, EL, ER, HaL, HaR, KL, KR, AL, AR, HL, HR; o = {hl: zonas resaltadas, ks: escala}.
// Torso, cabeza y piernas en el tono principal; los brazos en el tono claro (así se distinguen cuando cruzan el tronco: brazos colgando, manos en la cintura…).
function silTorsoF(H,S,SL,SR,HL,HR){const k=silK,L=silH(S[0]-H[0],S[1]-H[1])||1,u=silDir(H,S),r=[-u[1],u[0]],sh=silH(SR[0]-SL[0],SR[1]-SL[1])/2+.9*k,hp=silH(HR[0]-HL[0],HR[1]-HL[1])/2+2.6*k,
 W=[[hp,-.04],[hp-.8*k,.36],[sh*.86,.66],[sh*.94,.86],[sh,1],[2.6*k,1.07]];
 const pt=(w,a)=>[H[0]+u[0]*L*a+r[0]*w,H[1]+u[1]*L*a+r[1]*w],A=W.map(([w,a])=>pt(w,a)),B=W.slice().reverse().map(([w,a])=>pt(-w,a));
 return silSpl(A.concat(B))}
function silHeadF(Hd,S){const k=1.04*silK,u=silDir(S,Hd),r=[-u[1],u[0]],T=[[0,5],[3.2,3.8],[3.9,.2],[2.3,-3.8],[0,-4.8],[-2.3,-3.8],[-3.9,.2],[-3.2,3.8]];
 return silSpl(T.map(([x,a])=>[Hd[0]+u[0]*a*k+r[0]*x*k,Hd[1]+u[1]*a*k+r[1]*x*k]))}
function silBrazoF(S,El,Ha){const[ux,uy]=silDir(El,Ha),l=4.2*silK;return silCir(S,2.9)+silSeg(S,El,[[0,2.7,2.7],[.45,2.5,2.5],[1,1.9,1.9]],0,1,1)+silSeg(El,Ha,[[0,1.9,1.9],[.3,2.2,2.2],[1,1.25,1.25]],0,.6,1)+silSeg(Ha,[Ha[0]+ux*l,Ha[1]+uy*l],[[0,1.3,1.3],[.4,1.7,1.7],[1,.8,.8]],0,.8,1)}
// Zapatilla vista de frente, alineada con la espinilla (K→A); sd = hacia dónde se abre la puntera
function silPieF(K,A,sd){const u=silDir(K,A),r=[-u[1],u[0]],k=silK,T=[[-1.9,-1.6],[1.9,-1.6],[2.6,.5],[1.8,1.8],[-1.8,1.8],[-2.6,.5]];
 return silSpl(T.map(([x,a])=>[A[0]+(u[0]*(a+.1)+r[0]*(x+sd*.4))*k,A[1]+(u[1]*(a+.1)+r[1]*(x+sd*.4))*k]))}
const silPiernaF=(Hp,K,A,sd)=>silCir(Hp,3.9)+silSeg(Hp,K,[[0,4.2,4.2],[.3,4.2,4.2],[.7,3.3,3.3],[1,2.7,2.7]],0,1,1)+silSeg(K,A,[[0,2.7,2.7],[.2,3.1,3.1],[.55,2.6,2.6],[1,1.6,1.6]],0,.8,1)+silPieF(K,A,sd);
function silFro(J,o){const hl=o.hl,z=g=>hl&&hl.has(g);silK=o.ks||1;
 const at=g=>z(g)?` fill="${SILC.z}"`:` fill="${SILC.n}"`,at2=g=>z(g)?` fill="${SILC.z}"`:` fill="${SILC.f}"`;
 const{H,S,Hd,SL,SR,EL,ER,HaL,HaR,KL,KR,AL,AR,HL,HR}=J;
 return silP([[at('leg'),silPiernaF(HL,KL,AL,-1)+silPiernaF(HR,KR,AR,1)],[at('trunk'),silTorsoF(H,S,SL,SR,HL,HR)],[` fill="${SILC.n}"`,silSeg(Hd,S,[[0,1.9,1.9],[1,2.5,2.5]],.6,0,1)+silHeadF(Hd,S)],[at2('arm'),silBrazoF(SL,EL,HaL)+silBrazoF(SR,ER,HaR)]])}

// ---- Encaje en el cuadro ---------------------------------------------------------------------------------------------------------------------------
// Escala común de un ejercicio: 1, o menor si alguna postura (salto, brazos arriba, zancada amplia…) se saldría del cuadro con el cuerpo ya dibujado.
// Se calcula con TODOS los fotogramas a la vez, así mantienen la misma escala. Los márgenes son lo que sobresale de cada articulación (cabeza, mano con peso, pie…).
// El suelo y los pies no se mueven (se escala hacia el nivel de los pies), así el contacto con cajas y bancos se conserva.
function silFit(F,fr,O,fc){let zf=1;const z0=.85;
 F.forEach((p,i)=>{const J=fr?frameJF(p):frameJ(p,O&&O[i],fc),hz=typeof J.hz=='number',
  M=fr?[[J.H,4.8],[J.S,4.6],[J.Hd,5.8],[J.SL,3.8],[J.SR,3.8],[J.EL,3.4],[J.ER,3.4],[J.HaL,7.2],[J.HaR,7.2],[J.KL,4.2],[J.KR,4.2],[J.AL,4],[J.AR2,4],[J.HL,4.8],[J.HR,4.8]]
     :[[J.H,4.9],[J.S,4.9],[J.Hd,5.8],[J.El,3.4],[J.Ha,7.2],[J.K,4.4],[J.A,4],[J.T,4],[J.K2,4.4],[J.A2,4],[J.T2,4]].concat(J.El2?[[J.El2,3.4],[J.Ha2,7.2]]:[]),
  ys=J.P.map(q=>q[1]),xs=J.P.map(q=>q[0]),maxY=Math.max(...ys),xr=hz?0:z0*(Math.min(...xs)+Math.max(...xs))/2,cx=hz?50+J.hz:50+(fr?J.sx:0),
  Ey=Math.max(...M.map(([q,m])=>z0*(maxY-q[1])+m)),lw=xr-Math.min(...M.map(([q,m])=>z0*q[0]-m)),rw=Math.max(...M.map(([q,m])=>z0*q[0]+m))-xr;
  zf=Math.min(zf,(86.8-J.lf)/Ey,lw>0?(cx-1.2)/lw:9,rw>0?(98.8-cx)/rw:9)});
 return zf>=.995?1:Math.max(.5,Math.floor(zf*100)/100)}
