// Test Dinamometría (dentro de Tests): el usuario mide con su dinamómetro y AQUÍ SOLO ESCRIBE los datos (no se conecta ningún aparato).
// Cada test guardado es un registro propio «dinamo» (st.clients[].dinamos[], hijo del paciente igual que «salto»):
//   {id, date, gesto, seg, ang?, cuerpo?, u, izq?, der?, peso?, note?}
//   gesto = movimiento elegido de una lista («Extensión»); seg = articulación o zona de otra lista («Rodilla»); ang = grados de la articulación (número, opcional);
//   cuerpo = posición del cuerpo de una lista («Sentado»). (Los registros con la forma anterior, gesto libre + art de texto, se siguen mostrando igual.)
//   u = unidad en la que se escribió la fuerza ('N' | 'kgf' | 'lb'); izq / der = UN valor por lado (los dos son opcionales, pero al menos uno);
//   peso = peso corporal (kg) COPIADO de la ficha en el momento del test (editable): si luego cambia el peso de la ficha, este test no cambia.
//   La fuerza relativa (N/kg) y la asimetría se CALCULAN al mostrar; nunca se guardan (así no pueden quedar desfasadas). Clave opcional: sin migración.
// Todos los nombres de este archivo empiezan por «dm» (acciones data-a="dm…", campos #dm…).
const DM_U={N:{f:1,t:'Newtons (N)',c:'N'},kgf:{f:9.80665,t:'Kilos de fuerza (kgf)',c:'kgf'},lb:{f:4.4482216,t:'Libras de fuerza (lbf)',c:'lbf'}};
const DM_G=9.80665;   // 1 kgf = 9,80665 N (se dice «9,81»)
// Listas fijas (las eligió el usuario el 10/12/2026). «Flexión/extensión horizontal» se separó en dos movimientos porque son fuerzas distintas.
const DM_GESTOS=['Extensión','Flexión','Flexión horizontal','Extensión horizontal','Abducción','Aducción','Rotación interna','Rotación externa','Inclinación','Supinación','Pronación'];
const DM_SEG=['Cuello','Hombro','Codo','Muñeca','Tronco','Cadera','Rodilla','Tobillo'];
const DM_POS=['Decúbito supino','Decúbito prono','Sentado','Decúbito lateral','Bipedestación'];
const DM_ASIM=10;   // umbral GENERAL por defecto: asimetría igual o superior a este % se marca en rojo (criterio del usuario, no un punto de corte validado). Editable en Ajustes y, opcional, por protocolo
let dm={c:'',gesto:'',seg:'',ang:'',cuerpo:'',u:'N',izq:'',der:'',peso:'',pesoEd:false,date:'',note:'',del:'',les:'',edit:''};   // edit = id del test guardado que se está corrigiendo ('' = test nuevo)

// ---- Cálculos puros (sin redondear; null si falta un dato o el denominador no vale) ----
const dmNum=v=>{const n=numEst(v);return n!=null&&n>=0&&n<=100000?n:null};   // un 0 medido es un valor válido (no es «sin dato»)
const dmN=(v,u)=>{const x=dmNum(v);return x==null?null:x*(DM_U[u]||DM_U.N).f};            // fuerza en newtons
const dmPesoOk=v=>{const n=numEst(v);return n!=null&&n>=1&&n<=400?n:null};
const dmRel=(n,pe)=>n==null||!(pe>0)?null:n/pe;                                            // N/kg
const dmAsim=(a,b)=>{if(a==null||b==null)return null;const m=Math.max(a,b);return m>0?(m-Math.min(a,b))/m*100:null};   // (mayor − menor) / mayor × 100
function dmRes(r){const pe=dmPesoOk(r.peso),i=dmN(r.izq,r.u),d=dmN(r.der,r.u);
  return{i,d,pe,ri:dmRel(i,pe),rd:dmRel(d,pe),asim:dmAsim(i,d),debil:i!=null&&d!=null&&i!=d?(i<d?'izquierdo':'derecho'):null}}
const dmNorm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
const dmAng=v=>{const n=numEst(v);return n!=null&&n>=0&&n<=360?n:null};
const dmAngTxt=r=>{const n=r.ang!=null&&r.ang!==''?dmAng(r.ang):null;return n!=null?n.toLocaleString('es-ES',{maximumFractionDigits:1})+'º':String(r.art||'').trim()};
const dmGesto=r=>{const g=String(r.gesto||'').trim(),z=String(r.seg||'').trim();return z?g+' de '+z.toLowerCase():g};   // «Extensión de rodilla»
const dmProto=r=>[dmGesto(r),dmAngTxt(r),String(r.cuerpo||'').trim()].filter(Boolean).join(' · ');   // «Extensión de rodilla · 90º · Sentado»
const dmClave=r=>[r.gesto,r.seg,dmAngTxt(r),r.cuerpo].map(dmNorm).join('|');                          // mismo protocolo = mismo gesto, articulación, grados y posición (sin mayúsculas ni tildes)
// ---- Umbral de asimetría (decisión del usuario, 10/12/2026): un general (10 % por defecto) y, opcional, uno por protocolo (tiene prioridad). Se guarda en st.dmCfg = {g?:número, p?:{claveProtocolo:{u:número,t:'texto del protocolo'}}}
// (clave opcional de st: viaja en las copias y en la sincronización con el resto de ajustes; sin ella se usa el 10 %). Toda la app usa dmAlta / dmAsimHTML: un solo criterio de color.
const dmUm=v=>{const n=numEst(v);return n!=null&&n>0&&n<=100?n:null};
const dmCfg=()=>st.dmCfg&&typeof st.dmCfg=='object'?st.dmCfg:{};
const dmUmbG=()=>{const n=dmUm(dmCfg().g);return n==null?DM_ASIM:n};
const dmUmbralDe=k=>{const p=(dmCfg().p||{})[k],n=p?dmUm(p.u):null;return n==null?dmUmbG():n};
const dmUmbProto=k=>{const p=(dmCfg().p||{})[k],n=p?dmUm(p.u):null;return n};                       // el umbral propio del protocolo, o null
const dmAlta=(a,k)=>a!=null&&isFinite(a)&&a>=dmUmbralDe(k)-1e-9;                                         // ¿asimetría para marcar en rojo? Compara el valor SIN redondear (la tolerancia solo absorbe el error de los decimales binarios)
const dmAsimTxt=a=>(Math.floor(a*100+1e-7)/100).toLocaleString('es-ES',{minimumFractionDigits:0,maximumFractionDigits:2});   // asimetría redondeada a la BAJA con hasta dos decimales: el segundo solo si aporta (9,96 → «9,96», 12,5 → «12,5», 10 → «10»; decisión del usuario, 10/12/2026)
const dmAsimHTML=(a,k)=>a==null||!isFinite(a)?'':'<span class="'+(dmAlta(a,k)?'dmrojo':'')+'">'+dmAsimTxt(a)+' %</span>';   // número + símbolo %, solo el texto en rojo (nunca fondos ni mensajes)
function dmUmbGuarda(fn){const c=Object.assign({},dmCfg());c.p=Object.assign({},c.p||{});fn(c);st.dmCfg=c;save()}

// ---- Formato ----
const dmFr=(x,d=1)=>x.toLocaleString('es-ES',{minimumFractionDigits:0,maximumFractionDigits:d});
const dmFr2=x=>x.toLocaleString('es-ES',{minimumFractionDigits:2,maximumFractionDigits:2});
const dmVal=(v,u)=>{const x=dmNum(v);return x==null?'':dmFr(x)+' '+(DM_U[u]||DM_U.N).c};
// N/kg con su equivalente en kgf/kg y % del peso corporal
const dmEq=n=>{const k=n/DM_G;return dmFr2(k)+' kgf/kg · '+dmFr(k*100,0)+' % del peso corporal'};

// ---- Datos del paciente ----
const dmDe=c=>(c.dinamos||[]).map((r,i)=>[r,i]).sort((a,b)=>(b[0].date||'').localeCompare(a[0].date||'')||b[1]-a[1]).map(x=>x[0]);
function dmProtos(c){const v=new Set(),L=[];dmDe(c).forEach(r=>{const k=dmClave(r);if(!v.has(k)&&r.gesto){v.add(k);L.push({g:r.gesto,s:r.seg||'',a:r.ang!=null?String(r.ang).replace('.',','):'',c:r.cuerpo||'',t:dmProto(r)})}});return L.slice(0,6)}
const dmPesoFicha=c=>{const n=paNum(c.weight,1,400);return n==null?'':String(n).replace('.',',')};
function dmAjustar(c){
  if(dm.c!=c.id){dm={c:c.id,gesto:'',seg:'',ang:'',cuerpo:'',u:'N',izq:'',der:'',peso:'',pesoEd:false,date:today(),note:'',del:'',les:'',edit:''}}
  if(!dm.date)dm.date=today();
  if(!dm.pesoEd)dm.peso=dmPesoFicha(c)}

// ---- Pantalla ----
// Avisos de números mal escritos (grados y peso): solo salen si hay algo escrito que no es un número válido; no se guarda hasta corregirlo
const dmAvisosNum=()=>{const L=[];
  if(String(dm.ang).trim()!==''&&dmAng(dm.ang)==null)L.push('Los grados deben ser un número de 0 a 360 (con coma o punto).');
  if(String(dm.peso).trim()!==''&&dmPesoOk(dm.peso)==null)L.push('El peso debe ser un número de 1 a 400 kg (con coma o punto).');
  return L.map(x=>`<p class="sjw">${x}</p>`).join('')};
const dmUmbAviso=(id,v)=>{const e=$('#'+id);if(e)e.style.display=String(v).trim()!==''&&dmUm(v)==null?'':'none'};   // «No se guarda»: solo si hay algo escrito que no vale
const DM_UMB_MAL='No se guarda: escribe un número mayor que 0 y hasta 100 (con coma o punto).';
function dmResHTML(){return dmAvisosNum()+dmResHTML0()}
function dmResHTML0(){
  const r=dmRes({izq:dm.izq,der:dm.der,peso:dm.peso,u:dm.u}),mal=(dm.izq!==''&&dmNum(dm.izq)==null)||(dm.der!==''&&dmNum(dm.der)==null);
  if(r.i==null&&r.d==null)return`<p class="mut pcn">${mal?'Escribe la fuerza como un número igual o mayor que 0.':'Escribe la fuerza de al menos un lado para ver el resultado.'}</p>`;
  const lado=(t,n,rel)=>`<div><span>${t}</span><b>${rel!=null?dmFr2(rel)+' N/kg':n!=null?dmFr(n)+' N':'—'}</b><small>${n==null?'Sin valor':(rel!=null?dmFr(n)+' N · '+dmEq(rel):dmFr(n)+' N · sin peso: no se calcula N/kg')}</small></div>`;
  const k=dmClave({gesto:dm.gesto,seg:dm.seg,ang:dm.ang,cuerpo:dm.cuerpo}),as=r.asim!=null?`<div><span>Asimetría</span><b>${dmAsimHTML(r.asim,k)}</b><small>${r.debil?'Lado '+r.debil+' más débil':'Los dos lados iguales'}</small></div>`:'';
  return`<div class="sjrs dmrs">${lado('Izquierdo',r.i,r.ri)}${lado('Derecho',r.d,r.rd)}${as}</div>${mal?'<p class="sjw">Hay un valor que no es un número válido: no se podrá guardar así.</p>':''}${r.pe==null&&(r.i!=null||r.d!=null)?'<p class="mut pcn">Sin peso corporal válido (1–400 kg) no se calcula la fuerza relativa. Escríbelo en el campo «Peso corporal» de arriba.</p>':''}`}
function dmListaHTML(c){
  const L=dmDe(c);if(!L.length)return'<p class="mut pcn">Todavía no hay tests guardados.</p>';
  return`<ul class="sjl">${L.map(s=>{const r=dmRes(s),lado=(t,v,rel)=>v===''||v==null?'':`${t} <b>${esc(dmVal(v,s.u))}</b>${rel!=null?' ('+dmFr2(rel)+' N/kg)':''}`;
    const det=[lado('Izq',s.izq,r.ri),lado('Der',s.der,r.rd)].filter(Boolean);
    if(r.asim!=null)det.push('<span>asimetría <b>'+dmAsimHTML(r.asim,dmClave(s))+'</b>'+(r.debil?' (más débil: '+r.debil+')':'')+'</span>');
    if(r.pe!=null)det.push('peso '+dmFr(r.pe)+' kg');else det.push('sin peso');
    return`<li${s.id==dm.edit?' class="sjed"':''}><div class="sjla"><b>${esc(dmProto(s)||'—')}</b>${s.id==dm.edit?' <span class="mut sjsub">(editándose arriba)</span>':''} <span class="mut sjsub">${esc(fmtC(s.date)||s.date)}</span><div class="mut sjsub">${det.join(' · ')}</div>${s.note?`<div class="sjnt">${esc(s.note)}</div>`:''}${tsFilaHTML(c,'dinamo',s)}</div>${s.id==dm.del?`<div class="sjdq"><span>¿Eliminar?</span><button class="chip sjbad" data-a="dmdel2" data-id="${esc(s.id)}">Sí, eliminar</button><button class="chip" data-a="dmdelx">No</button></div>`:`<span class="sjbt"><button class="chip" data-a="dmedit" data-id="${esc(s.id)}" aria-label="Editar test" title="Editar">${ic('edit',18)}</button><button class="chip" data-a="dmdel" data-id="${esc(s.id)}" aria-label="Eliminar test">${ic('trash',18)}</button></span>`}</li>`}).join('')}</ul>`}
const dmChips=(k,L,cur)=>`<div class="row dmch" data-k="${k}" role="group">${L.map(x=>`<button type="button" class="chip${x==cur?' on':''}" aria-pressed="${x==cur}" data-a="dmsel" data-k="${k}" data-v="${esc(x)}">${esc(x)}</button>`).join('')}</div>`;
function dmUmbHTML(){
  const r={gesto:dm.gesto,seg:dm.seg,ang:dm.ang,cuerpo:dm.cuerpo};if(!dm.gesto||!dm.seg)return'';
  const k=dmClave(r),n=dmUmbProto(k);
  return`<label class="lb sjnl">Umbral de asimetría solo para este protocolo, en % (opcional)<input id="dmup" inputmode="decimal" autocomplete="off" placeholder="General: ${esc(dmFr(dmUmbG()))}" value="${n==null?'':esc(String(n).replace('.',','))}"></label><p class="sjw" id="dmupw" style="display:none">${DM_UMB_MAL}</p><p class="mut sjhint dmhint">${esc(dmProto(r))}. Si lo dejas vacío se usa el umbral general (${esc(dmFr(dmUmbG()))} %), que se cambia en Ajustes. La asimetría que lo iguale o supere se marca en rojo.</p>`}
const dmUmbPintar=()=>{const a=$('#dmumb');if(a)a.innerHTML=dmUmbHTML();dmPintar()};
// Tarjeta de Ajustes: umbral general + los umbrales propios de protocolo (con «Quitar»)
function dmAjustesHTML(){
  const P=Object.entries(dmCfg().p||{}).filter(([k,v])=>dmUm(v&&v.u)!=null).sort((a,b)=>String(a[1].t||'').localeCompare(String(b[1].t||''),'es'));
  return`<div class="card"><b>Dinamometría</b><label class="lb sjnl">Umbral general de asimetría (%)<input id="dmug" inputmode="decimal" autocomplete="off" value="${esc(String(dmUmbG()).replace('.',','))}"></label><p class="sjw" id="dmugw" style="display:none">${DM_UMB_MAL}</p><div class="mut s">Cuando la asimetría iguala o supera este valor, el número se marca en rojo (por defecto, ${DM_ASIM} %). Es un criterio tuyo, no un punto de corte validado. Si lo borras, vuelve al ${DM_ASIM} %.</div>${P.length?`<div class="lb">Umbrales propios de protocolo</div><ul class="sjl">${P.map(([k,v])=>`<li><div class="sjla"><b>${esc(v.t||k)}</b> <span class="mut sjsub">${esc(dmFr(dmUm(v.u)))} %</span></div><button class="chip" data-a="dmuq" data-k="${esc(k)}">Quitar</button></li>`).join('')}</ul>`:'<div class="mut s">Puedes poner un umbral distinto a un protocolo concreto desde la pantalla del test (Tests → Dinamometría).</div>'}</div>`}
function paDinamo(c){
  dmAjustar(c);
  const P=dm.edit?[]:dmProtos(c),cmp=P.length?`<div class="lb">Repetir un test anterior</div><div class="row dmpr">${P.map((p,i)=>`<button class="chip" data-a="dmpr" data-i="${i}">${esc(p.t)}</button>`).join('')}</div>`:'';
  return`<div class="card pcd sjc"><div class="pct">${ic('pulse',20)}<b>${dm.edit?'Editar test guardado':'Nuevo test de fuerza'}</b></div>
  <p class="mut pcn">${dm.edit?'Estás corrigiendo un test ya guardado: cambia lo que haga falta y pulsa «Guardar cambios». Se conserva su lesión vinculada. «Cancelar» lo deja como estaba.':'Mide con tu dinamómetro y escribe aquí el valor. La app calcula la fuerza relativa al peso y la asimetría entre los dos lados.'}</p>
  ${cmp}
  <div class="lb">Gesto que mides</div>${dmChips('gesto',DM_GESTOS,dm.gesto)}
  <div class="lb">Articulación</div>${dmChips('seg',DM_SEG,dm.seg)}
  <label class="lb sjnl">Grados de la articulación (opcional)<input id="dma" inputmode="decimal" autocomplete="off" placeholder="Ej.: 90" value="${esc(dm.ang)}"></label>
  <div class="lb">Posición del cuerpo</div>${dmChips('cuerpo',DM_POS,dm.cuerpo)}
  <div class="sjpar"><label class="lb">Fecha<input id="dmd" type="date" max="${today()}" value="${esc(dm.date)}"></label><label class="lb">Unidad del dinamómetro<select id="dmu">${Object.keys(DM_U).map(k=>`<option value="${k}"${k==dm.u?' selected':''}>${DM_U[k].t}</option>`).join('')}</select></label></div>
  <div class="sjpar"><label class="lb">Lado izquierdo<input id="dmi" inputmode="decimal" autocomplete="off" placeholder="Fuerza" value="${esc(dm.izq)}"></label><label class="lb">Lado derecho<input id="dmr" inputmode="decimal" autocomplete="off" placeholder="Fuerza" value="${esc(dm.der)}"></label></div>
  <label class="lb sjnl">Peso corporal (kg)<input id="dmp" inputmode="decimal" autocomplete="off" placeholder="Sin peso en la ficha" value="${esc(dm.peso)}"></label>
  <p class="mut sjhint dmhint">Se copia del peso de la ficha y se guarda con este test. Si lo cambias aquí, solo cambia este test; si más adelante cambia el peso de la ficha, los tests ya guardados no se tocan.</p>
  <div id="dmres">${dmResHTML()}</div>
  <div id="dmumb">${dmUmbHTML()}</div>
  <label class="lb sjnl">Nota (opcional)<input id="dmnote" maxlength="200" autocomplete="off" value="${esc(dm.note)}"></label>
  ${dm.edit?'':tsNuevoHTML(c,'dinamo',dm.les)}
  <div class="row sjgd"><button class="pri" data-a="dmsave">${dm.edit?'Guardar cambios':'Guardar test'}</button>${dm.edit?'<button class="chip" data-a="dmeditx">Cancelar</button>':''}</div></div>
  <div class="card pcd"><div class="pct">${ic('clock',20)}<b>Tests guardados</b></div><div id="dmlist">${dmListaHTML(c)}</div></div>`}

// ---- Acciones y campos ----
const dmPintar=()=>{const a=$('#dmres');if(a)a.innerHTML=dmResHTML()};
function dmAccion(a,b){
  if(a=='dmuq'){const k=b.dataset.k;dmUmbGuarda(c=>{delete c.p[k]});render();return true}
  const c=cc();if(!c)return false;
  if(a=='dmsel'){const k=b.dataset.k,v=b.dataset.v;if(!['gesto','seg','cuerpo'].includes(k))return true;dm[k]=dm[k]==v?'':v;   // volver a pulsar el elegido lo quita
    const g=document.querySelector('.dmch[data-k="'+k+'"]');if(g)g.querySelectorAll('.chip').forEach(x=>{const on=x.dataset.v==dm[k];x.classList.toggle('on',on);x.setAttribute('aria-pressed',on)});dmUmbPintar();return true}
  if(a=='dmpr'){const p=dmProtos(c)[+b.dataset.i];if(p){dm.gesto=p.g;dm.seg=p.s;dm.ang=p.a;dm.cuerpo=p.c;render()}return true}
  if(a=='dmedit'){const r=(c.dinamos||[]).find(s=>s.id==b.dataset.id);if(!r)return true;
    const tx=v=>v==null||v===''?'':String(v).replace('.',',');
    dm={c:c.id,gesto:r.gesto||'',seg:r.seg||'',ang:r.ang!=null?tx(r.ang):'',cuerpo:r.cuerpo||'',u:DM_U[r.u]?r.u:'N',izq:tx(r.izq),der:tx(r.der),peso:tx(r.peso),pesoEd:true,date:r.date||today(),note:r.note||'',del:'',les:'',edit:r.id};
    render();window.scrollTo(0,0);return true}
  if(a=='dmeditx'){dm.edit='';dm.c='';render();return true}   // descarta el borrador: el test guardado no se ha tocado
  if(a=='dmdel'){dm.del=b.dataset.id;const e=$('#dmlist');if(e)e.innerHTML=dmListaHTML(c);return true}
  if(a=='dmdelx'){dm.del='';const e=$('#dmlist');if(e)e.innerHTML=dmListaHTML(c);return true}
  if(a=='dmdel2'){dm.del='';const i=(c.dinamos||[]).findIndex(s=>s.id==b.dataset.id);const eraEd=dm.edit==b.dataset.id;if(eraEd){dm.edit='';dm.c=''}if(i>=0){c.dinamos.splice(i,1);if(!c.dinamos.length)delete c.dinamos;save();flash('Test eliminado')}if(eraEd){render();return true}const e=$('#dmlist');if(e)e.innerHTML=dmListaHTML(c);return true}
  if(a=='dmsave'){
    if(!dm.gesto){flash('Elige el gesto que mides');return true}if(!dm.seg){flash('Elige la articulación');return true}
    const ang=dm.ang.trim()===''?null:dmAng(dm.ang);if(dm.ang.trim()!==''&&ang==null){flash('Los grados deben ser un número entre 0 y 360');return true}
    if(!/^\d{4}-\d{2}-\d{2}$/.test(dm.date||'')||dm.date>today()){flash('Revisa la fecha: no puede estar vacía ni ser futura');return true}
    const i=dmNum(dm.izq),d=dmNum(dm.der);
    if((dm.izq!==''&&i==null)||(dm.der!==''&&d==null)){flash('La fuerza debe ser un número igual o mayor que 0');return true}
    if(i==null&&d==null){flash('Escribe la fuerza de al menos un lado');return true}
    const pe=dmPesoOk(dm.peso);if(String(dm.peso).trim()!==''&&pe==null){flash('El peso debe estar entre 1 y 400 kg');return true}
    if(dm.edit){   // corregir un test ya guardado: mismo registro (id y lesión vinculada se conservan); solo se cambia lo escrito
      const e=(c.dinamos||[]).find(s=>s.id==dm.edit);if(!e){flash('Ese test ya no existe');dm.edit='';dm.c='';render();return true}
      e.date=dm.date;e.gesto=dm.gesto;e.seg=dm.seg;e.u=dm.u;
      const poner=(k,v)=>{if(v==null||v==='')delete e[k];else e[k]=v};
      poner('ang',ang);poner('cuerpo',dm.cuerpo);poner('izq',i);poner('der',d);poner('peso',pe);poner('note',dm.note.trim());
      save();dm.edit='';dm.c='';render();flash('Cambios guardados');return true}
    const r={id:uid('dm'),date:dm.date,gesto:dm.gesto,seg:dm.seg,u:dm.u};
    if(ang!=null)r.ang=ang;if(dm.cuerpo)r.cuerpo=dm.cuerpo;
    if(i!=null)r.izq=i;if(d!=null)r.der=d;if(pe!=null)r.peso=pe;if(dm.note.trim())r.note=dm.note.trim();
    const les=tsLesOk(c,tsFija()||dm.les);if(les)r.les=les;
    (c.dinamos=c.dinamos||[]).push(r);save();dm.izq=dm.der='';dm.note='';dm.del='';render();flash('Test guardado');return true}
  return false}
function dmInput(t){
  if(!t||!t.id||t.id.slice(0,2)!='dm')return false;
  if(t.id=='dma'){dm.ang=t.value;dmUmbPintar();return true}
  if(t.id=='dmug'){const n=dmUm(t.value),v=String(t.value).trim();if(v==='')dmUmbGuarda(c=>{delete c.g});else if(n!=null)dmUmbGuarda(c=>{c.g=n});dmUmbAviso('dmugw',t.value);return true}   // vacío = vuelve al general por defecto; un valor no válido no cambia nada
  if(t.id=='dmup'){const n=dmUm(t.value),v=String(t.value).trim(),r={gesto:dm.gesto,seg:dm.seg,ang:dm.ang,cuerpo:dm.cuerpo};if(!dm.gesto||!dm.seg)return true;const k=dmClave(r);
    if(v==='')dmUmbGuarda(c=>{delete c.p[k]});else if(n!=null)dmUmbGuarda(c=>{c.p[k]={u:n,t:dmProto(r)}});dmUmbAviso('dmupw',t.value);dmPintar();return true}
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
