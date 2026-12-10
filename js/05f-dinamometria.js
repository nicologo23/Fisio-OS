// Test Dinamometría (dentro de Tests): el usuario mide con su dinamómetro y AQUÍ SOLO ESCRIBE los datos (no se conecta ningún aparato).
// Cada test guardado es un registro propio «dinamo» (st.clients[].dinamos[], hijo del paciente igual que «salto»):
//   {id, date, gesto, art?, cuerpo?, u, izq?, der?, peso?, note?}
//   gesto = qué se mide («Extensión de rodilla»); art = posición de la articulación («Rodilla a 90º»); cuerpo = posición del cuerpo («Sentado»);
//   u = unidad en la que se escribió la fuerza ('N' | 'kgf' | 'lb'); izq / der = UN valor por lado (los dos son opcionales, pero al menos uno);
//   peso = peso corporal (kg) COPIADO de la ficha en el momento del test (editable): si luego cambia el peso de la ficha, este test no cambia.
//   La fuerza relativa (N/kg) y la asimetría se CALCULAN al mostrar; nunca se guardan (así no pueden quedar desfasadas). Clave opcional: sin migración.
// Todos los nombres de este archivo empiezan por «dm» (acciones data-a="dm…", campos #dm…).
const DM_U={N:{f:1,t:'Newtons (N)',c:'N'},kgf:{f:9.80665,t:'Kilos de fuerza (kgf)',c:'kgf'},lb:{f:4.4482216,t:'Libras de fuerza (lbf)',c:'lbf'}};
const DM_G=9.80665;   // 1 kgf = 9,80665 N (se dice «9,81»)
let dm={c:'',gesto:'',art:'',cuerpo:'',u:'N',izq:'',der:'',peso:'',pesoEd:false,date:'',note:'',del:''};

// ---- Cálculos puros (sin redondear; null si falta un dato o el denominador no vale) ----
const dmNum=v=>{const n=parseFloat(String(v==null?'':v).replace(',','.'));return isFinite(n)&&n>0&&n<=100000?n:null};
const dmN=(v,u)=>{const x=dmNum(v);return x==null?null:x*(DM_U[u]||DM_U.N).f};            // fuerza en newtons
const dmPesoOk=v=>{const n=parseFloat(String(v==null?'':v).replace(',','.'));return isFinite(n)&&n>=1&&n<=400?n:null};
const dmRel=(n,pe)=>n==null||!(pe>0)?null:n/pe;                                            // N/kg
const dmAsim=(a,b)=>{if(a==null||b==null)return null;const m=Math.max(a,b);return m>0?(m-Math.min(a,b))/m*100:null};   // (mayor − menor) / mayor × 100
function dmRes(r){const pe=dmPesoOk(r.peso),i=dmN(r.izq,r.u),d=dmN(r.der,r.u);
  return{i,d,pe,ri:dmRel(i,pe),rd:dmRel(d,pe),asim:dmAsim(i,d),debil:i!=null&&d!=null&&i!=d?(i<d?'izquierdo':'derecho'):null}}
const dmNorm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
const dmProto=r=>[r.gesto,r.art,r.cuerpo].map(x=>String(x||'').trim()).filter(Boolean).join(' · ');   // «Extensión de rodilla · Rodilla a 90º · Sentado»
const dmClave=r=>[r.gesto,r.art,r.cuerpo].map(dmNorm).join('|');                                      // mismo protocolo = mismo gesto y posiciones (sin mayúsculas ni tildes)

// ---- Formato ----
const dmFr=(x,d=1)=>x.toLocaleString('es-ES',{minimumFractionDigits:0,maximumFractionDigits:d});
const dmFr2=x=>x.toLocaleString('es-ES',{minimumFractionDigits:2,maximumFractionDigits:2});
const dmVal=(v,u)=>{const x=dmNum(v);return x==null?'':dmFr(x)+' '+(DM_U[u]||DM_U.N).c};
// N/kg con su equivalente en kgf/kg y % del peso corporal
const dmEq=n=>{const k=n/DM_G;return dmFr2(k)+' kgf/kg · '+dmFr(k*100,0)+' % del peso corporal'};

// ---- Datos del paciente ----
const dmDe=c=>(c.dinamos||[]).map((r,i)=>[r,i]).sort((a,b)=>(b[0].date||'').localeCompare(a[0].date||'')||b[1]-a[1]).map(x=>x[0]);
function dmProtos(c){const v=new Set(),L=[];dmDe(c).forEach(r=>{const k=dmClave(r);if(!v.has(k)&&r.gesto){v.add(k);L.push({g:r.gesto,a:r.art||'',c:r.cuerpo||''})}});return L.slice(0,6)}
const dmPesoFicha=c=>{const n=paNum(c.weight,1,400);return n==null?'':String(n).replace('.',',')};
function dmAjustar(c){
  if(dm.c!=c.id){dm={c:c.id,gesto:'',art:'',cuerpo:'',u:'N',izq:'',der:'',peso:'',pesoEd:false,date:today(),note:'',del:''}}
  if(!dm.date)dm.date=today();
  if(!dm.pesoEd)dm.peso=dmPesoFicha(c)}

// ---- Pantalla ----
function dmResHTML(){
  const r=dmRes({izq:dm.izq,der:dm.der,peso:dm.peso,u:dm.u}),mal=(dm.izq!==''&&dmNum(dm.izq)==null)||(dm.der!==''&&dmNum(dm.der)==null);
  if(r.i==null&&r.d==null)return`<p class="mut pcn">${mal?'Escribe la fuerza como un número mayor que 0.':'Escribe la fuerza de al menos un lado para ver el resultado.'}</p>`;
  const lado=(t,n,rel)=>`<div><span>${t}</span><b>${rel!=null?dmFr2(rel)+' N/kg':n!=null?dmFr(n)+' N':'—'}</b><small>${n==null?'Sin valor':(rel!=null?dmFr(n)+' N · '+dmEq(rel):dmFr(n)+' N · sin peso: no se calcula N/kg')}</small></div>`;
  const as=r.asim!=null?`<div><span>Asimetría</span><b>${dmFr(r.asim)} %</b><small>${r.debil?'Lado '+r.debil+' más débil':'Los dos lados iguales'}</small></div>`:'';
  return`<div class="sjrs dmrs">${lado('Izquierdo',r.i,r.ri)}${lado('Derecho',r.d,r.rd)}${as}</div>${mal?'<p class="sjw">Hay un valor que no es un número válido: no se podrá guardar así.</p>':''}${r.pe==null&&(r.i!=null||r.d!=null)?'<p class="mut pcn">Sin peso corporal válido (1–400 kg) no se calcula la fuerza relativa. Escríbelo en el campo «Peso corporal» de arriba.</p>':''}`}
// Ejemplo del cuadro de explicación: con los datos que hay escritos o, si no hay, uno inventado
function dmEjHTML(){
  const r=dmRes({izq:dm.izq,der:dm.der,peso:dm.peso,u:dm.u}),n=r.i!=null?r.i:r.d,rel=r.i!=null?r.ri:r.rd;
  if(n!=null&&rel!=null&&r.pe!=null){const k=rel/DM_G;return`Con tus datos: ${dmFr(n)} N de fuerza y ${dmFr(r.pe)} kg de peso → ${dmFr(n)} ÷ ${dmFr(r.pe)} = <b>${dmFr2(rel)} N/kg</b> → ${dmFr2(rel)} ÷ 9,81 = <b>${dmFr2(k)} kgf/kg</b> = <b>${dmFr(k*100,0)} % del peso corporal</b>.`}
  return`Ejemplo: 300 N de fuerza y 75 kg de peso → 300 ÷ 75 = <b>4 N/kg</b> → 4 ÷ 9,81 = <b>0,41 kgf/kg</b> = <b>41 % del peso corporal</b>.`}
function dmListaHTML(c){
  const L=dmDe(c);if(!L.length)return'<p class="mut pcn">Todavía no hay tests guardados.</p>';
  return`<ul class="sjl">${L.map(s=>{const r=dmRes(s),lado=(t,v,rel)=>v==''||v==null?'':`${t} <b>${esc(dmVal(v,s.u))}</b>${rel!=null?' ('+dmFr2(rel)+' N/kg)':''}`;
    const det=[lado('Izq',s.izq,r.ri),lado('Der',s.der,r.rd)].filter(Boolean);
    if(r.asim!=null)det.push('asimetría <b>'+dmFr(r.asim)+' %</b>'+(r.debil?' (más débil: '+r.debil+')':''));
    if(r.pe!=null)det.push('peso '+dmFr(r.pe)+' kg');else det.push('sin peso');
    return`<li><div class="sjla"><b>${esc(dmProto(s)||'—')}</b> <span class="mut sjsub">${esc(fmtC(s.date)||s.date)}</span><div class="mut sjsub">${det.join(' · ')}</div>${s.note?`<div class="sjnt">${esc(s.note)}</div>`:''}</div>${s.id==dm.del?`<div class="sjdq"><span>¿Eliminar?</span><button class="chip sjbad" data-a="dmdel2" data-id="${esc(s.id)}">Sí, eliminar</button><button class="chip" data-a="dmdelx">No</button></div>`:`<button class="chip" data-a="dmdel" data-id="${esc(s.id)}" aria-label="Eliminar test">${ic('trash',18)}</button>`}</li>`}).join('')}</ul>`}
function paDinamo(c){
  dmAjustar(c);
  const P=dmProtos(c),cmp=P.length?`<div class="lb">Repetir un test anterior</div><div class="row dmpr" style="flex-wrap:wrap;gap:6px;margin:4px 0 8px">${P.map((p,i)=>`<button class="chip" data-a="dmpr" data-i="${i}">${esc([p.g,p.a,p.c].filter(Boolean).join(' · '))}</button>`).join('')}</div>`:'';
  return`<div class="card pcd sjc"><div class="pct">${ic('pulse',20)}<b>Nuevo test de fuerza</b></div>
  <p class="mut pcn">Mide con tu dinamómetro y escribe aquí el valor. La app calcula la fuerza relativa al peso y la asimetría entre los dos lados.</p>
  ${cmp}
  <label class="lb sjnl">Gesto que mides<input id="dmg" maxlength="80" autocomplete="off" placeholder="Ej.: Extensión de rodilla" value="${esc(dm.gesto)}"></label>
  <div class="sjpar"><label class="lb">Posición de la articulación<input id="dma" maxlength="80" autocomplete="off" placeholder="Ej.: Rodilla a 90º" value="${esc(dm.art)}"></label><label class="lb">Posición del cuerpo<input id="dmc" maxlength="80" autocomplete="off" placeholder="Ej.: Sentado" value="${esc(dm.cuerpo)}"></label></div>
  <div class="sjpar"><label class="lb">Fecha<input id="dmd" type="date" max="${today()}" value="${esc(dm.date)}"></label><label class="lb">Unidad del dinamómetro<select id="dmu">${Object.keys(DM_U).map(k=>`<option value="${k}"${k==dm.u?' selected':''}>${DM_U[k].t}</option>`).join('')}</select></label></div>
  <div class="sjpar"><label class="lb">Lado izquierdo<input id="dmi" inputmode="decimal" autocomplete="off" placeholder="Fuerza" value="${esc(dm.izq)}"></label><label class="lb">Lado derecho<input id="dmr" inputmode="decimal" autocomplete="off" placeholder="Fuerza" value="${esc(dm.der)}"></label></div>
  <label class="lb sjnl">Peso corporal (kg)<input id="dmp" inputmode="decimal" autocomplete="off" placeholder="Sin peso en la ficha" value="${esc(dm.peso)}"></label>
  <p class="mut sjhint dmhint">Se copia del peso de la ficha y se guarda con este test. Si lo cambias aquí, solo cambia este test; si más adelante cambia el peso de la ficha, los tests ya guardados no se tocan.</p>
  <div id="dmres">${dmResHTML()}</div>
  <label class="lb sjnl">Nota (opcional)<input id="dmnote" maxlength="200" autocomplete="off" value="${esc(dm.note)}"></label>
  <div class="row sjgd"><button class="pri" data-a="dmsave">Guardar test</button></div>
  <details class="sjtips dmex"><summary>¿Qué significa N/kg?</summary><p><b>N/kg</b> = fuerza en newtons dividida entre el peso corporal en kilos. Sirve para comparar a personas de distinto peso, o al mismo paciente cuando su peso cambia.</p>
  <p>La otra forma de expresarlo es <b>kgf/kg</b> (o «% del peso corporal»): cuántos kilos de fuerza hace por cada kilo que pesa. Se pasa de una a otra dividiendo entre 9,81 (1 kgf ≈ 9,81 N) y, para el porcentaje, multiplicando por 100.</p>
  <p>Referencias: 9,81 N/kg = 1 kgf/kg = 100 % (hace tanta fuerza como pesa); 4,9 N/kg = 0,5 kgf/kg = 50 %.</p>
  <p id="dmej">${dmEjHTML()}</p>
  <p><b>Asimetría</b> = (lado más fuerte − lado más débil) ÷ lado más fuerte × 100. Se calcula con un solo valor por lado y no depende de cuál sea el lado lesionado.</p>
  <p class="mut">Son cálculos descriptivos: aquí no hay tramos de «normal» ni semáforos, y no diagnostican.</p></details></div>
  <div class="card pcd"><div class="pct">${ic('clock',20)}<b>Tests guardados</b></div><div id="dmlist">${dmListaHTML(c)}</div></div>`}

// ---- Acciones y campos ----
const dmPintar=()=>{const a=$('#dmres'),b=$('#dmej');if(a)a.innerHTML=dmResHTML();if(b)b.innerHTML=dmEjHTML()};
function dmAccion(a,b){
  const c=cc();if(!c)return false;
  if(a=='dmpr'){const p=dmProtos(c)[+b.dataset.i];if(p){dm.gesto=p.g;dm.art=p.a;dm.cuerpo=p.c;render()}return true}
  if(a=='dmdel'){dm.del=b.dataset.id;const e=$('#dmlist');if(e)e.innerHTML=dmListaHTML(c);return true}
  if(a=='dmdelx'){dm.del='';const e=$('#dmlist');if(e)e.innerHTML=dmListaHTML(c);return true}
  if(a=='dmdel2'){dm.del='';const i=(c.dinamos||[]).findIndex(s=>s.id==b.dataset.id);if(i>=0){c.dinamos.splice(i,1);if(!c.dinamos.length)delete c.dinamos;save();flash('Test eliminado')}const e=$('#dmlist');if(e)e.innerHTML=dmListaHTML(c);return true}
  if(a=='dmsave'){
    const g=dm.gesto.trim();if(!g){flash('Escribe el gesto que mides');return true}
    if(!/^\d{4}-\d{2}-\d{2}$/.test(dm.date||'')||dm.date>today()){flash('Revisa la fecha: no puede estar vacía ni ser futura');return true}
    const i=dmNum(dm.izq),d=dmNum(dm.der);
    if((dm.izq!==''&&i==null)||(dm.der!==''&&d==null)){flash('La fuerza debe ser un número mayor que 0');return true}
    if(i==null&&d==null){flash('Escribe la fuerza de al menos un lado');return true}
    const pe=dmPesoOk(dm.peso);if(String(dm.peso).trim()!==''&&pe==null){flash('El peso debe estar entre 1 y 400 kg');return true}
    const r={id:uid('dm'),date:dm.date,gesto:g,u:dm.u};
    if(dm.art.trim())r.art=dm.art.trim();if(dm.cuerpo.trim())r.cuerpo=dm.cuerpo.trim();
    if(i!=null)r.izq=i;if(d!=null)r.der=d;if(pe!=null)r.peso=pe;if(dm.note.trim())r.note=dm.note.trim();
    (c.dinamos=c.dinamos||[]).push(r);save();dm.izq=dm.der='';dm.note='';dm.del='';render();flash('Test guardado');return true}
  return false}
function dmInput(t){
  if(!t||!t.id||t.id.slice(0,2)!='dm')return false;
  if(t.id=='dmg'){dm.gesto=t.value;return true}
  if(t.id=='dma'){dm.art=t.value;return true}
  if(t.id=='dmc'){dm.cuerpo=t.value;return true}
  if(t.id=='dmd'){dm.date=t.value;return true}
  if(t.id=='dmu'){dm.u=DM_U[t.value]?t.value:'N';dmPintar();return true}
  if(t.id=='dmi'){dm.izq=t.value.trim();dmPintar();return true}
  if(t.id=='dmr'){dm.der=t.value.trim();dmPintar();return true}
  if(t.id=='dmp'){dm.peso=t.value.trim();dm.pesoEd=true;dmPintar();return true}
  if(t.id=='dmnote'){dm.note=t.value;return true}
  return false}

// ---- Variables para Progreso (solo lectura; se calculan al vuelo, no se guarda nada duplicado) ----
// Una variable por protocolo (gesto + posiciones) y lado: fuerza (N, siempre en newtons aunque se escribiera en kgf o lbf), fuerza relativa (N/kg) y asimetría (%).
function dmVariables(c,dentro){
  const V={},o={n:0};
  (c.dinamos||[]).slice().sort((a,b)=>(a.date||'').localeCompare(b.date||'')).forEach(r=>{
    if(!/^\d{4}-\d{2}-\d{2}$/.test(r.date||'')||!dentro(r.date))return;
    const pr=dmProto(r);if(!pr)return;const k=dmClave(r),x=dmRes(r),src='Dinamometría · '+pr;
    const add=(id,rk,s,u,v)=>{if(v==null||!isFinite(v))return;const z=V[k+'|'+id]||(V[k+'|'+id]={id:'dm:'+k+'|'+id,rk,pr,s:'',u,p:[]});z.pr=pr;z.s=pr+' · '+s;z.p.push({d:r.date,v,ent:r.id,n:o.n++,src})};
    add('fi',0,'fuerza izquierda','N',x.i);add('fd',1,'fuerza derecha','N',x.d);
    add('ri',2,'fuerza relativa izquierda','N/kg',x.ri);add('rd',3,'fuerza relativa derecha','N/kg',x.rd);
    add('as',4,'asimetría','%',x.asim)});
  return Object.values(V).sort((a,b)=>a.pr.localeCompare(b.pr,'es')||a.rk-b.rk)}
