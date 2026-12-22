// Edición de rutinas y planes semanales YA asignados a un paciente (pestaña Ejercicio de su ficha)
// Se trabaja sobre un BORRADOR (copia): solo «Guardar» cambia los datos del plan; «Cancelar» no toca nada.
// Guardar modifica ese mismo registro (conserva su id) y no toca la rutina original de «Rutinas», ni otros días, planes, semanas o pacientes.
// Estado solo en memoria: aed = {k 'p' rutina | 'w' plan semanal, id, draft copia editable, orig texto de la copia al abrir, d día abierto (planes semanales), ded fecha de inicio deducida, pick buscador de ejercicios,
//   tpl (PR 5B) id de la PLANTILLA SEMANAL cuando lo que se edita es una sesión de una plantilla (Rutinas › Plantillas semanales): k es 'p', id es el de la sesión y se guarda en la plantilla, no en un paciente,
//   cid (PR #76) id del PACIENTE PROPIETARIO del borrador (no hay en una sesión de plantilla): el borrador se busca y se guarda SIEMPRE en ese paciente, aunque el paciente seleccionado (st.cc) cambie mientras tanto}
let aed=null;
const aeCli=()=>aed&&aed.cid?(st.clients||[]).find(x=>x.id==aed.cid)||null:null;   // paciente propietario del borrador (nunca el seleccionado en ese momento)
const aeObj=()=>{const c=aeCli();return c?(aed.k=='p'?(c.plans||[]).find(x=>x.id==aed.id):cw(c).find(x=>x.id==aed.id)):null};
const aeCont=()=>aed.k=='p'?aed.draft:aed.draft.days[aed.d];   // contenedor que se edita: la rutina (borrador) o el día abierto del plan semanal
const aeItems=()=>aeCont().items;
const aeSucio=()=>!!aed&&JSON.stringify(aed.draft)!==aed.orig;
// ¿Se puede abrir la edición de la sesión `id` del paciente `cid`? Con OTRA edición con cambios sin guardar se pregunta UNA vez y ANTES de tocar ningún estado (paciente seleccionado, posición de la página, menús…): si se cancela, todo
// sigue exactamente igual; si se acepta, el borrador anterior se descarta. Abrir la que ya se está editando no pregunta ni descarta nada. Quien abra una edición desde otra pantalla (calendario general, ficha) llama aquí primero
function aeLibera(cid,id){
 if(!aed||(aed.cid==cid&&aed.id==id))return true;
 if(aeSucio()&&!confirm('Tienes cambios sin guardar en otra edición. ¿Descartarlos y abrir esta?'))return false;
 aed=null;return true}
// ¿Es esta pestaña un sitio donde se pinta el editor (y, con él, sus paneles: selector, bloques guardados, edición conjunta)? La ficha y el calendario general, para sesiones de un paciente; Rutinas, para una sesión de plantilla
const aeEnTab=()=>!!aed&&(aed.tpl?tab=='rut':(tab=='cli'||tab=='cal'));
const aeFechaOk=v=>/^\d{4}-\d{2}-\d{2}$/.test(v||'')&&!isNaN(pd(v));
function aeRes(){const q=paNorm(aed.pick.q).trim();if(q.length<2)return'<p class="mut aehint">Escribe al menos 2 letras del nombre del ejercicio.</p>';
 const r=all().filter(e=>exHay(e).includes(q)).slice(0,30);
 return r.length?r.map(e=>`<button type="button" class="aepi" data-a="aepick" data-id="${esc(e.id)}">${esc(e.n)}</button>`).join(''):'<p class="mut aehint">No hay ejercicios con ese nombre en la biblioteca.</p>'}
function aeHTML(){const d=aed.draft,w=aed.k=='w',its=aeItems(),dy=w?d.days[aed.d]:null,fd=w&&aeFechaOk(d.start)?new Date(pd(d.start)+aed.d*864e5).toISOString().slice(0,10):'';
 const cab=`<label class="lb">${w?'Nombre del plan semanal':aed.tpl?'Nombre de la sesión':'Nombre de la rutina'}<input id="aen" value="${esc(d.name)}"></label>${aed.tpl?'':`<label class="lb">${w?'Fecha de inicio de la semana':'Fecha de la rutina'}<input type="date" id="aef" value="${esc((w?d.start:d.date)||'')}"></label>`}${aed.k=='p'&&!aed.tpl?sacLesSelHTML(aeCli(),d.les,'aeles'):''}`;
 const aviso=w?(aed.ded?'<p class="mut aenote">La fecha de inicio de este plan se había deducido de la fecha de asignación; al guardar quedará la que pongas aquí.</p>':'')+(aeFechaOk(d.start)&&new Date(pd(d.start)).getUTCDay()!=1?'<p class="mut aenote">La fecha de inicio no es lunes: el «Lunes» del plan se fechará ese día y los demás días contarán a partir de ahí.</p>':''):'';
 const dias=w?`<div class="segc aedays" role="tablist" aria-label="Días del plan semanal">${D.map((n,i)=>`<button role="tab" aria-selected="${aed.d==i}" data-a="aeday" data-d="${i}" class="${aed.d==i?'on':''}${d.days[i].name||d.days[i].items.length?' has':''}" title="${esc(n+(d.days[i].name?': '+d.days[i].name:': descanso'))}">${n.slice(0,3)}</button>`).join('')}</div>
<div class="aeday"><div class="aedh"><b>${D[aed.d]}${fd?' · '+esc(fmtC(fd)):''}</b><button type="button" data-a="aerest">Marcar como descanso</button></div><label class="lb">Rutina de este día<input id="aedn" value="${esc(dy.name)}" placeholder="Descanso (sin nombre)"></label></div>`:'';
 const lista=(its.length||blLista(aeCont()).length?blEditorHTML(aeCont(),1):'')||`<p class="mut aenote">${w&&!dy.name?'Día de descanso. Añade un ejercicio para convertirlo en día de entrenamiento.':'Sin ejercicios.'}</p>`;
 const pk=aed.pick?`<div class="card aepick"><b>Sustituir «${esc((byId(its[aed.pick.i].e)||{n:'ejercicio'}).n)}» por…</b><input id="aeq" type="search" placeholder="Buscar ejercicio…" autocomplete="off" value="${esc(aed.pick.q)}"><div id="aeres" class="aeres">${aeRes()}</div><div class="row"><button type="button" data-a="aepx">Cerrar buscador</button></div></div>`:'';
 return`<div class="card item aed" id="${w?'pw':'pp'}-${aed.id}"><div class="ih"><b>${w?'Editar plan semanal':aed.tpl?'Editar sesión de la plantilla':'Editar rutina asignada'}</b></div><div class="aecab">${cab}</div>${aviso}<label class="lb">Notas generales<input id="aeo" value="${esc(d.note||'')}" placeholder="Notas de la sesión / evolución"></label>${dias}${rsmHTML(aeCont(),1)}${lista}<div class="row"><button type="button" data-a="aeadd">${ic('plus',16)} Añadir ejercicio</button></div>${blPieHTML(aeCont(),1)}${pk}${erBarHTML(1)}${erHojaHTML(1)}${bgPanel(1)}${sxPanel(1)}<div class="row aebar"><button class="pri" data-a="aesave">Guardar cambios</button><button data-a="aecancel">Cancelar</button></div></div>`}
// ---- Guardar (PR #77, v-85): «Guardar cambios» y «Guardar y aplicar» (04t) usan ESTA MISMA construcción de «cómo quedaría» ----
// Un día de un plan semanal a partir del borrador (nombre «Sesión» si tiene ejercicios y no nombre; mismo orden manual `o`)
const aeDia=(x,k)=>{const nm=x.items.length&&!String(x.name||'').trim()?'Sesión':String(x.name||'').trim(),y=Object.assign({day:x.day||D[k],name:nm},nm||x.items.length?blCopia(x):{items:[]});if(Number.isFinite(x.o))y.o=x.o;blNormaliza(y);return y};
// Cómo quedaría el registro que se edita si se guardara AHORA, SIN tocar ningún dato: { ok:false, msg[, gone] } si no se puede guardar, o { ok:true, cl, o (el registro guardado), after (copia suya con el borrador ya aplicado) }.
// Parte de lo guardado AHORA, no de lo que había al abrir el editor: en un plan semanal solo se reescriben los DÍAS que el borrador ha cambiado respecto a lo que se abrió; los demás se quedan como estén ahora
// (un cambio hecho mientras tanto a otro día del plan —«Aplicar a sesiones futuras», copiar o mover una sesión, otro dispositivo— no se deshace al guardar con un borrador desactualizado)
function aePlan(){
 const cl=aeCli(),o=aeObj();if(!o)return{ok:false,gone:true,msg:'Este elemento ya no existe'};
 const d=aed.draft,nm=String(d.name||'').trim(),f=aed.k=='w'?d.start:d.date;
 if(!nm)return{ok:false,msg:'Pon un nombre'};
 if(!aeFechaOk(f))return{ok:false,msg:aed.k=='w'?'La fecha de inicio no es válida':'La fecha no es válida'};
 const after=JSON.parse(JSON.stringify(o));after.name=nm;after.note=d.note||'';
 if(aed.k=='p'){after.date=f;blAsigna(after,d);blNormaliza(after);sacVinPon(cl,after,d.les||'')}
 else{after.start=f;let od=[];try{od=JSON.parse(aed.orig).days||[]}catch(e){}
  after.days=d.days.map((x,k)=>od[k]&&after.days[k]&&JSON.stringify(x)===JSON.stringify(od[k])?after.days[k]:aeDia(x,k))}
 return{ok:true,cl,o,after}}
// Escribe lo que quedaría en el registro guardado (el MISMO objeto: nadie pierde su referencia). Es la única escritura de una sesión editada
function aeCompromete(P){const o=P.o;Object.keys(o).forEach(k=>{delete o[k]});Object.assign(o,P.after)}
// Tras «Guardar y aplicar» el editor SIGUE abierto con lo ya guardado (sin cambios pendientes ficticios): un plan semanal toma de lo guardado los días que «Aplicar a sesiones futuras» ha tocado o que se han normalizado
// (el día abierto se queda como está: es el borrador, con su estado de pantalla); lo nuevo que se escriba después se guarda o se cancela como siempre
function aeTrasGuardar(P){
 if(aed.k=='w'){P.after.days.forEach((dy,k)=>{if(k!=aed.d&&JSON.stringify(dy)!==JSON.stringify(aed.draft.days[k]))aed.draft.days[k]=JSON.parse(JSON.stringify(dy))});aed.ded=false}
 aed.orig=JSON.stringify(aed.draft)}
// Acciones (todas empiezan por «ae»). Devuelve true si la acción era de este archivo.
function aeAccion(a,b){const i=+b.dataset.i;
 if(a=='aeedit'){const c=b.dataset.c?(st.clients||[]).find(x=>x.id==b.dataset.c):cc(),o=c&&(b.dataset.k=='p'?(c.plans||[])[i]:cw(c)[i]);if(!o)return true;   // data-c (PR #76): el paciente dueño de la sesión, sin depender del seleccionado (calendario general)
  if(aed&&aed.cid==c.id&&aed.id==o.id){   // la que YA se está editando: nunca se reabre desde lo guardado (se perdería el borrador)
   if(aed.k=='w'){aed.d=b.dataset.d!==undefined?Math.max(0,Math.min(o.days.length-1,+b.dataset.d)):aed.d}   // PR 5A: otro día del MISMO plan que ya se está editando: se cambia de día sin perder el borrador
   aed.pick=null;render();return true}
  if(!aeLibera(c.id,o.id))return true;
  const dr=JSON.parse(JSON.stringify(o));let ded=false;if(b.dataset.k=='w'){const ini=wkInicio(o);dr.start=ini.iso;ded=ini.ded}
  aed={k:b.dataset.k,cid:c.id,id:o.id,draft:dr,orig:JSON.stringify(dr),d:b.dataset.k=='w'?(b.dataset.d!==undefined&&+b.dataset.d>=0&&+b.dataset.d<dr.days.length?+b.dataset.d:Math.max(0,dr.days.findIndex(x=>x.name||x.items.length))):0,ded,pick:null};render();return true}
 if(!aed)return false;
 if(a=='aeday'){aed.d=+b.dataset.d;aed.pick=null;render()}
 else if(a=='aeup'){if(blPaso(aeCont(),i,-1)){aed.pick=null;render()}}
 else if(a=='aedn'){if(blPaso(aeCont(),i,1)){aed.pick=null;render()}}
 else if(a=='aerm'){if(udQuitaItem(aeCont(),i,1)){aed.pick=null;render()}}
 else if(a=='aeadd'){sxAbre(1,'')}   // selector integrado (04e): varios ejercicios a la vez; la sustitución individual (aesub) sigue con su buscador
 else if(a=='aesub'){aed.pick={mode:'sub',i,q:''};render();const q=$('#aeq');if(q)q.focus()}
 else if(a=='aepx'){aed.pick=null;render()}
 else if(a=='aepick'){const L=aeItems(),id=b.dataset.id;
  if(aed.pick&&aed.pick.mode=='sub'&&L[aed.pick.i])L[aed.pick.i].e=id;
  aed.pick=null;render()}
 else if(a=='aerest'){const dy=aed.draft.days[aed.d];dy.name='';dy.items=[];delete dy.blocks;aed.pick=null;render()}
 else if(a=='aecancel'){if(aeSucio()&&!confirm('Se perderán los cambios sin guardar. ¿Cancelar la edición?'))return true;aed=null;render()}
 else if(a=='aesave'&&aed.tpl){const e=aeGuardaTpl();if(e){flash(e);if(!aed)render();return true}flash('Cambios guardados');render()}
 else if(a=='aesave'){const P=aePlan();   // se guarda SOLO en el paciente propietario del borrador (aed.cid), nunca en el seleccionado
  if(P.gone){aed=null;flash(P.msg);render();return true}
  if(!P.ok){flash(P.msg);return true}
  const f=aed.k=='w'?aed.draft.start:aed.draft.date,sid=aed.k=='p'?'p:'+aed.id:'w:'+aed.id+':'+aed.d,fs=aed.k=='p'?f:new Date(pd(f)+aed.d*864e5).toISOString().slice(0,10);   // 5A: el calendario se queda en la fecha de la sesión editada
  aeCompromete(P);aed=null;save();flash('Cambios guardados');if(typeof entTrasEditar=='function')entTrasEditar(P.cl,sid,fs);render()}
 else return false;
 return true}
// Guarda el borrador de una sesión de PLANTILLA en su plantilla (validando antes). Devuelve '' si se ha guardado o el motivo por el que no se ha podido (el borrador se conserva tal cual). Lo usan «Guardar cambios» y,
// con confirmación, asignar y duplicar la plantilla (04p: plsPendiente)
function aeGuardaTpl(){
 const p=plsPorId(aed.tpl),bs=p&&plsBusca(p,aed.id);
 if(!bs){aed=null;return'Esta sesión ya no existe'}
 const d=aed.draft,nm=String(d.name||'').trim();if(!nm)return'Pon un nombre';
 bs.s.name=nm;bs.s.note=d.note||'';blAsigna(bs.s,d);blNormaliza(bs.s);aed=null;save();return''}
// Escritura en los campos del editor (no repinta: así no se pierde el cursor; nada se guarda hasta «Guardar cambios»)
function aeInput(t){if(!aed||!t.closest||!t.closest('.aed'))return false;const d=aed.draft;
 if(t.id=='aen')d.name=t.value;
 else if(t.id=='aef'){if(aed.k=='w')d.start=t.value;else d.date=t.value}
 else if(t.id=='aeo')d.note=t.value;
 else if(t.id=='aeles'){if(t.value)d.les=t.value;else delete d.les}   // PR 5C: vínculo opcional con una lesión del paciente (solo en rutinas asignadas sueltas; se valida al guardar)
 else if(t.id=='aedn')d.days[aed.d].name=t.value;
 else if(t.id=='aeq'){aed.pick.q=t.value;const r=$('#aeres');if(r)r.innerHTML=aeRes()}
 else if(t.dataset.ef){blCampoIn(true,t)}
 else return false;
 return true}
