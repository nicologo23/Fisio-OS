// Vínculo entre los tests guardados (Salto, Dinamometría y los que vengan) y las LESIONES del mismo paciente (v-42, bloque 2; decisión del usuario, 10/12/2026).
// Dato: clave OPCIONAL «les» (id de la lesión) en el registro del test (client.saltos[] / client.dinamos[]). Sin «les» = evaluación GENERAL del paciente.
//   - Nunca se asocia por fecha ni solo: la elige el usuario (al guardar o después, desde el historial) y puede quitarla o cambiarla cuando quiera.
//   - Una lesión es siempre del MISMO paciente (el selector solo ofrece las suyas y al guardar se vuelve a comprobar).
//   - Borrar una lesión QUITA el vínculo de sus tests (los tests se conservan como evaluaciones generales). Si por una carrera entre dispositivos queda un «les» colgante, al leer se trata como general (no se escribe nada).
//   - No se guarda ningún valor derivado: quien necesite los tests de una lesión los consulta con tsDeLesion().
// Todos los nombres de este archivo empiezan por «ts».
// REGISTRO COMÚN DE TESTS (v-43): cada test que guarda resultados se da de alta aquí UNA vez y con eso entra en el vínculo con lesiones, en Progreso y (bloques siguientes) en la cronología y las tarjetas destacadas.
//   n = nombre; l = clave del array del paciente; pt = tipo en el desplegable de Progreso (también hay que darlo de alta en PR_T/PR_D de 05b);
//   ord = comparador para ordenar sus variables; vars(pseudoPaciente, ()=>true) = variables numéricas del test, formato común [{id, rk, s detalle, u unidad, p:[{d fecha, v valor, ent id del registro, n, src}]}] (se calculan al vuelo, nada se guarda duplicado).
const TESTREG={
  salto:{n:'Salto',l:'saltos',pt:'salto',vars:(c,f)=>sjVariables(c,f),ord:(a,b)=>a.rk-b.rk||a.s.localeCompare(b.s,'es')},
  dinamo:{n:'Dinamometría',l:'dinamos',pt:'dinamo',vars:(c,f)=>dmVariables(c,f),ord:(a,b)=>String(a.pr||'').localeCompare(String(b.pr||''),'es')||a.rk-b.rk}};
const TS_REG=TESTREG;   // (nombre anterior)
const tsLista=(c,kind)=>(TS_REG[kind]&&c&&c[TS_REG[kind].l])||[];
const tsLesOk=(c,id)=>id&&(c.cases||[]).some(f=>f.id==id)?id:'';                         // id de lesión válido de ESTE paciente, o ''
const tsLes=(c,r)=>{const id=r&&r.les;return id?(c.cases||[]).find(f=>f.id==id)||null:null};   // la lesión vinculada (de este paciente) o null = general
const tsLesTxt=f=>(f.name||'Lesión')+' · '+(lesAbierta(f)?lesNombre(f).toLowerCase():'de alta');
const tsLesOpt=(f,sel)=>`<option value="${esc(f.id)}"${f.id==sel?' selected':''}>${esc((f.name||'Lesión')+(f.opened?' · desde '+(fmtC(f.opened)||f.opened):''))}</option>`;
// Desplegable de lesiones del paciente: «Evaluación general» + lesiones en baja + lesiones en seguimiento + lesiones de alta (en grupos distintos; v-52)
function tsSelHTML(c,sel,dato){
  const LS=c.cases||[],ac=LS.filter(f=>lesId(f)=='Activa'),sg=LS.filter(f=>lesId(f)=='Seguimiento'),al=LS.filter(f=>!lesAbierta(f)),s=tsLesOk(c,sel);
  return`<select data-ts="${esc(dato)}" aria-label="Lesión a la que se vincula"><option value="">Evaluación general (sin lesión)</option>${ac.length?`<optgroup label="Lesiones en baja">${ac.map(f=>tsLesOpt(f,s)).join('')}</optgroup>`:''}${sg.length?`<optgroup label="Lesiones en seguimiento">${sg.map(f=>tsLesOpt(f,s)).join('')}</optgroup>`:''}${al.length?`<optgroup label="Lesiones de alta">${al.map(f=>tsLesOpt(f,s)).join('')}</optgroup>`:''}</select>`}
// Selector del formulario de un test NUEVO (por defecto, ninguna lesión)
// Lesión FIJA cuando el test se abre desde una lesión («Realizar test», v-46): no hay desplegable y el resultado se guarda vinculado a esa lesión
const tsFija=()=>{try{return typeof tstLesOn=='function'&&tstLesOn()?tstLes:''}catch(e){return ''}};
const tsNuevoHTML=(c,kind,sel)=>tsFija()&&tsLesOk(c,tsFija())?`<div class="lb sjnl tsn tsfix"><span>Lesión a la que se vincula</span><b>«${esc((tsLes(c,{les:tsFija()})||{}).name||'Lesión')}»</b></div><p class="mut sjhint dmhint">Este test se guardará en esta lesión. Para otra lesión o una evaluación general, hazlo desde la pestaña Tests del paciente.</p>`:`<label class="lb sjnl tsn">Lesión a la que se vincula (opcional)${tsSelHTML(c,sel,'n:'+kind)}</label><p class="mut sjhint dmhint">Sin lesión, el resultado es una evaluación general del paciente. Después puedes vincularlo, cambiarlo o quitarlo desde la lista de resultados guardados.</p>`;
// Selector de una fila de «guardados»
const tsFilaHTML=(c,kind,r)=>`<div class="tsv${tsLes(c,r)?' on':''}"><span>Lesión:</span>${tsSelHTML(c,r.les,'r:'+kind+':'+r.id)}</div>`;
// Cambiar el vínculo de un resultado ya guardado (lesId '' = general)
function tsVincula(c,kind,id,lesId){
  const r=tsLista(c,kind).find(x=>x.id==id);if(!r)return false;
  const n=tsLesOk(c,lesId),a=tsLes(c,r)?r.les:'';if(n==a)return false;
  if(n)r.les=n;else delete r.les;save();return true}
// Al borrar una lesión, sus tests pasan a ser generales (no se borran)
function tsDesvincula(c,lesId){let n=0;Object.keys(TS_REG).forEach(k=>tsLista(c,k).forEach(r=>{if(r.les==lesId){delete r.les;n++}}));if(n)save();return n}
// Los resultados vinculados a una lesión (solo lectura; punto único de consulta para Clínica, Progreso y widgets)
const tsDeLesion=(c,lesId)=>{const o=[];Object.keys(TS_REG).forEach(k=>tsLista(c,k).forEach(r=>{if(lesId&&r.les==lesId&&(c.cases||[]).some(f=>f.id==lesId))o.push({kind:k,r})}));return o};
const tsLado=kind=>kind=='dinamo'?dm:kind=='salto'?sj:null;
const tsRepinta=kind=>{const c=cc();if(!c)return;if(kind=='dinamo'){const e=$('#dmlist');if(e)e.innerHTML=dmListaHTML(c)}else if(kind=='salto')sjListasPintar()};
// Campos del vínculo (data-ts): «n:<test>» = formulario nuevo; «r:<test>:<id>» = fila guardada
function tsInput(t){
  const k=t&&t.dataset&&t.dataset.ts;if(!k)return false;
  const c=cc();if(!c)return true;const p=k.split(':'),m=p[0],kind=p[1];
  if(m=='n'){if(tsFija())return true;const o=tsLado(kind);if(o)o.les=tsLesOk(c,t.value);return true}
  if(m=='r'){const id=p.slice(2).join(':'),f=(c.cases||[]).find(x=>x.id==t.value);
    if(tsVincula(c,kind,id,t.value)){flash(f?'Vinculado a «'+(f.name||'Lesión')+'»':'Ahora es una evaluación general');tsRepinta(kind)}
    return true}
  return true}

// ---- Procedencia de los resultados (v-43, Progreso) ----
// Respecto a una lesión de referencia, cada resultado es: «v» vinculado a ESA lesión · «p» sin vincular y registrado durante su periodo · «g» general (sin vincular, fuera de su periodo) · «o» vinculado a OTRA lesión.
// Sin lesión de referencia: «v» vinculado a alguna lesión · «g» general. Nunca se mezclan resultados de otra lesión con los de la elegida.
const TS_MODOS_L=[['t','Todos los registros de la variable: esta lesión, otras lesiones y sin vincular (cada uno en su color)'],['vpo','Sin los sin vincular de fuera del periodo (esta lesión + su periodo + otras lesiones)'],['vp','Esta lesión + su periodo sin vincular (sin otras lesiones)'],['v','Solo los vinculados a esta lesión'],['p','Solo los del periodo de la lesión sin vincular'],['g','Solo los sin vincular a ninguna lesión']];
const TS_MODOS_G=[['t','Todos los resultados del paciente'],['g','Solo evaluaciones generales (sin lesión)'],['v','Solo los vinculados a alguna lesión']];
const tsModo=(les,ori)=>{const L=les?TS_MODOS_L:TS_MODOS_G;return L.some(x=>x[0]==ori)?ori:L[0][0]};
const tsHay=c=>Object.keys(TESTREG).some(k=>tsLista(c,k).length>0);
function tsCat(c,r,f,per){const lk=tsLes(c,r);
  if(!f)return lk?'v':'g';
  if(lk)return lk.id==f.id?'v':'o';
  return PR_ISO.test(r.date||'')&&r.date>=per[0]&&r.date<=per[1]?'p':'g'}
const tsOriTxt=(c,r,cat)=>{const lk=tsLes(c,r);return cat=='p'?'sin vincular, durante el periodo de la lesión':lk?'vinculado a «'+(lk.name||'Lesión')+'»':'evaluación general'};
// Variables de TODOS los tests con la procedencia pedida (la lesión de referencia es opcional). Es el único sitio que filtra: Progreso (y los bloques siguientes) lo reutilizan.
// Los resultados se calculan POR GRUPOS (esta lesión + su periodo sin vincular / cada otra lesión por separado / generales) y luego se unen punto a punto por variable:
// así un índice (IE, IUB…) nunca mezcla intentos de lesiones distintas, pero la misma variable (mismo protocolo, modalidad, cajón…) se ve junta y cada punto lleva su serie (q.ser, q.so) para dibujarlo con su propio color.
const tsNm=f=>(f&&f.name)||'Lesión';
function tsSerTxt(x,f){const lk=x.lk;
  if(x.cat=='v')return f&&lk.id==f.id?'«'+tsNm(lk)+'» (esta lesión)':'«'+tsNm(lk)+'»';
  if(x.cat=='o')return '«'+tsNm(lk)+'» (otra lesión)';
  return x.cat=='p'?'Sin vincular · periodo de la lesión':f?'Sin vincular · fuera de su periodo':'General (sin lesión)'}
function tsVariables(c,ori,les){
  const f=les?(c.cases||[]).find(x=>x.id==les)||null:null,m=tsModo(f?les:'',ori),per=f?prPeriodo(f):null,cas=c.cases||[],ix=id=>cas.findIndex(x=>x.id==id);
  const pasa=f?{vpo:['v','p','o'],vp:['v','p'],v:['v'],p:['p'],g:['g','p'],t:['v','p','g','o']}[m]:{t:['v','g'],g:['g'],v:['v']}[m],res=[];
  Object.keys(TESTREG).forEach(k=>{const R=TESTREG[k],G=new Map(),M=new Map();
    tsLista(c,k).forEach(r=>{const cat=tsCat(c,r,f,per);if(!pasa.includes(cat))return;const lk=tsLes(c,r);
      const gk=f?(cat=='v'||cat=='p'?'M':cat=='o'?'L:'+lk.id:'G'):(cat=='v'?'L:'+lk.id:'G');
      (G.get(gk)||G.set(gk,[]).get(gk)).push({r,cat,lk})});
    G.forEach((arr,gk)=>{const pc={};pc[R.l]=arr.map(x=>x.r);const por={};arr.forEach(x=>{por[x.r.id]=x});
      // serie de los puntos que no son de un solo test (índices del día): la del grupo
      const gl=gk=='M'?'«'+tsNm(f)+'» (esta lesión y su periodo)':gk=='G'?(f?'Sin vincular · fuera de su periodo':'General (sin lesión)'):tsSerTxt({cat:f?'o':'v',lk:cas.find(x=>x.id==gk.slice(2))||{}},f),
            gs=gk=='M'?0:gk=='G'?91:1+ix(gk.slice(2));
      R.vars(pc,()=>true).forEach(z=>{z.p.forEach(q=>{const x=por[q.ent];
          if(x){q.src=(q.src||R.n)+' · '+tsOriTxt(c,x.r,x.cat);q.ser=tsSerTxt(x,f);q.so=f?(x.cat=='v'?0:x.cat=='o'?1+ix(x.lk.id):x.cat=='p'?90:91):(x.cat=='v'?ix(x.lk.id):91)}
          else{q.ser=gl;q.so=gs}});
        let v=M.get(z.id);if(!v){v=Object.assign({t:R.pt},z,{p:[]});M.set(z.id,v)}v.p.push(...z.p)})});
    const L=[...M.values()];L.sort(R.ord||(()=>0));
    L.forEach(v=>{v.p.sort((a,b)=>a.d.localeCompare(b.d)||(a.n-b.n));v.p.forEach((q,i)=>{q.n=i})});
    res.push(...L)});
  return res}
// Nota que acompaña a un gráfico de tests: qué procedencia se está viendo
function tsNotaOri(les,ori,f){const m=tsModo(f?les:'',ori);
  if(!f)return{t:'Se muestran todos los resultados de tests del paciente: los generales y los vinculados a lesiones, cada lesión con su color.',g:'Solo se muestran las evaluaciones generales (tests sin lesión vinculada).',v:'Solo se muestran los tests vinculados a alguna lesión.'}[m];
  const per=prPeriodo(f),pe=esc(fmtD(per[0]))+' – '+esc(fmtD(per[1]));
  return{vpo:'Se muestran los tests vinculados a esta lesión, los registrados durante su periodo ('+pe+') sin vincular y los vinculados a otras lesiones (mismo test o protocolo), cada grupo con su color y su marcador; en la tabla de datos se indica la procedencia de cada punto. Los índices que combinan varios intentos (elasticidad, brazos) se calculan dentro de cada grupo, nunca mezclando lesiones. Que un test sea del periodo no significa que corresponda a su tratamiento.',
    vp:'Se muestran los tests vinculados a esta lesión y los registrados durante su periodo ('+pe+') que no están vinculados a ninguna; en la tabla de datos se indica de cuál se trata. Los vinculados a otras lesiones no se incluyen, y que un test sea del periodo no significa que corresponda a su tratamiento.',
    v:'Solo se muestran los tests vinculados a esta lesión, de cualquier fecha.',
    p:'Solo se muestran los tests sin vincular registrados durante el periodo de esta lesión ('+pe+'), sin afirmar que correspondan a su tratamiento.',
    g:'Solo se muestran los tests sin vincular a ninguna lesión y fuera del periodo de esta, de cualquier fecha.',
    t:'Se muestran todos los registros de la variable elegida: los de esta lesión, los vinculados a otras lesiones y los sin vincular (incluidos los de antes o después de esta lesión), cada grupo con su color. Los índices que combinan varios intentos se calculan dentro de cada grupo. Que un test sea del periodo no significa que corresponda a su tratamiento.'}[m]}
