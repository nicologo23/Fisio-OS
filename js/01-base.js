// Constantes, estado global (st), guardado en localStorage y utilidades comunes
const AM=[["Flexión","Hombro"],["Extensión","Hombro"],["Abducción","Hombro"],["Aducción","Hombro"],["Flexión horizontal","Hombro"],["Extensión horizontal","Hombro"],["Rotación interna","Hombro"],["Rotación externa","Hombro"],["Retracción","Escápula"],["Elevación","Escápula"],["Flexión","Codo"],["Extensión","Codo"],["Flexión","Muñeca"],["Extensión","Muñeca"],["Flexión","Cadera"],["Extensión","Cadera"],["Abducción","Cadera"],["Aducción","Cadera"],["Flexión","Rodilla"],["Extensión","Rodilla"],["Flexión plantar","Tobillo"],["Flexión","Tronco"],["Extensión","Tronco"],["Rotación","Tronco"],["Estabilización isométrica","Tronco"],["Flexión","Cuello"],["Extensión","Cuello"],["Flexión dorsal","Tobillo"],["Desviación radial","Muñeca"],["Desviación cubital","Muñeca"],["Flexión lateral","Tronco"],["Flexión lateral","Cuello"],["Rotación interna","Cadera"],["Rotación externa","Cadera"],["Protracción","Escápula"],["Depresión","Escápula"],["Flexión","Pie"],["Extensión","Pie"],["Abducción","Pie"],["Aducción","Pie"],["Estabilización isométrica","Pie"]];
const G=['Pecho','Espalda','Piernas','Hombros','Bíceps','Tríceps','Core','Cardio','Otro'];
const D=['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'];
const T=[['lib','Biblioteca'],['rut','Rutinas'],['sem','Semana'],['cli','Pacientes'],['grp','Grupos'],['dat','Datos']];
const FN=['Empuje','Tracción','Dominante de rodilla','Bisagra de cadera','Core / estabilidad','Aislamiento','Cardio','Movilidad','Rehabilitación','Otra'];
const GF={Pecho:'Empuje',Espalda:'Tracción',Piernas:'Dominante de rodilla',Hombros:'Empuje',Bíceps:'Aislamiento',Tríceps:'Aislamiento',Core:'Core / estabilidad',Cardio:'Cardio',Otro:'Otra'};
const FOV={'Peso muerto':'Bisagra de cadera','Peso muerto rumano':'Bisagra de cadera','Curl femoral':'Bisagra de cadera','Puente de glúteo':'Bisagra de cadera','Pájaros':'Tracción','Face pull':'Tracción','Elevaciones laterales':'Aislamiento','Aperturas con mancuernas':'Aislamiento','Elevación de talones':'Aislamiento','Extensión de cuádriceps':'Aislamiento','Press francés':'Aislamiento'};
const fnOf=e=>e.f||FOV[e.n]||GF[e.g]||'Otra';
let st={custom:[],routines:[],week:{},active:null,clients:[],cc:null,ov:{},groups:[]},tab='hoy',fq='',fg='',ff='',ft=[],fj=[],ed=null,fpan=false,lim=60,delArm=null,showTxt='',fe=null,fdraft={d:'',t:'Evaluación',p:'',x:'',m:[],mk:'Rango de movimiento',ms:'',mu:'°'},fopt={v:0,t:1,n:0},fsrec='',fsum='',gper='1y',gfrom='',gto='';
function fixCases(){try{const TM={'Ligamentosa / articular':'Ligamentosa','Meniscal / cartilaginosa':'Articular','Contusión':'Otra','Sobrecarga':'Otra'};st.clients.forEach(c=>(c.cases||[]).forEach(f=>{if(f.status=='En seguimiento')f.status='Seguimiento';if(f.area){if(!String(f.name).toLowerCase().includes(String(f.area).toLowerCase()))f.name+=' - '+f.area;delete f.area}if(TM[f.type])f.type=TM[f.type];if(f.mech!==undefined){if(!f.contact)f.contact=f.mech=='Con contacto'?'Con contacto':f.mech?'Sin contacto':'';delete f.mech}if(f.ctx!==undefined)delete f.ctx;(f.entries||[]).forEach(e=>{if(e.type=='Progreso')e.type='Tratamiento'})}))}catch(e){}try{if(typeof blNormalizaTodo=='function')blNormalizaTodo()}catch(e){}}   // + (21/12/2026) ejercicios de rutinas/planes con bloques: orden y valores heredados coherentes (tolerante: no descarta ni sobrescribe)  // 02/12/2026: el tipo «Progreso» desaparece; sus anotaciones pasan a «Tratamiento» (solo cambia el tipo; se ejecuta al abrir, al importar y al mezclar con otros dispositivos)
let _all=null;const save=()=>{_all=null;Datos.programar(()=>st)};
const NM0={s10:'Back squat (sentadilla trasera)'};// nombre antiguo con el que se eligió el dibujo antes de renombrar
const seed=LIB.map(x=>({id:x[0],n:x[1],g:x[2],f:x[3],e:x[4],a:x[5],m:x[6],i:x[7],c:x[8]||[],j:x[9]||[],en:x[10]||'',nm:(x[0][0]=='d'&&x[10])||NM0[x[0]]||x[1]}));
// Nombre original en inglés (`nm` = nombre fijo con el que se eligen los dibujos y las reglas; no cambia aunque se edite `n` o `en`)
const nl=e=>e.nm||e.en||e.n;
// Material y músculos de serie vienen en inglés: se enseñan en español y se buscan en los dos idiomas
const EQES={'Body only':'Peso corporal','Machine':'Máquina','Other':'Otro','Foam roll':'Rodillo (foam roller)','Kettlebells':'Pesa rusa','Dumbbell':'Mancuernas','Cable':'Polea','Barbell':'Barra','Bands':'Bandas elásticas','Medicine ball':'Balón medicinal','Exercise ball':'Pelota de ejercicio','E-z curl bar':'Barra Z'};
const MUES={abdominals:'abdominales',hamstrings:'isquiotibiales',calves:'gemelos',shoulders:'hombros',adductors:'aductores',glutes:'glúteos',quadriceps:'cuádriceps',biceps:'bíceps',forearms:'antebrazos',abductors:'abductores',triceps:'tríceps','lower back':'zona lumbar',traps:'trapecios','middle back':'espalda media',lats:'dorsales',chest:'pecho',neck:'cuello'};
const eqEs=s=>EQES[s]||s||'',muEs=m=>String(m||'').split(/,\s*/).filter(Boolean).map(x=>MUES[x]||x).join(', ');
const exHay=e=>String([e.n,e.en,eqEs(e.e),e.e,muEs(e.m),e.m].filter(Boolean).join(' ')).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const all=()=>_all||(_all=seed.concat(st.custom).map(e=>st.ov[e.id]?Object.assign({},e,st.ov[e.id]):e));
const byId=id=>all().find(e=>e.id===id);
const cur=()=>st.routines.find(r=>r.id===st.active)||st.routines[0];
const $=s=>document.querySelector(s);
// Número escrito a mano, ESTRICTO (usado por Dinamometría y Salto): solo cifras con, como mucho, UN separador decimal (coma o punto) con cifras a los dos lados.
// Se rechaza todo lo demás en vez de interpretarlo a medias: «12abc», «1,2,3», «1.000,5», «5,», «,5», «1e3», «0x10», «-3», «+3», «3 4», «Infinity». Espacios solo al principio o al final.
// Devuelve el número o null; los límites de cada campo los pone quien lo llama (un 0 escrito es 0, nunca null). Un número ya guardado (tipo number) se acepta si es finito.
const numEst=v=>{if(typeof v=='number')return isFinite(v)?v:null;if(typeof v!='string')return null;const s=v.trim();if(!/^\d+(?:[.,]\d+)?$/.test(s))return null;const n=Number(s.replace(',','.'));return isFinite(n)?n:null};
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const opts=(a,s)=>a.map(x=>`<option ${x==s?'selected':''}>${esc(x)}</option>`).join('');
function flash(t,ms){const m=$('#msg');m.textContent=t;m.style.opacity=1;clearTimeout(flash.t);flash.t=setTimeout(()=>m.style.opacity=0,ms||1400)}
const APPV='2026.12.21-73';
