// Objetivos terapéuticos OPCIONALES de una lesión (v-53): checklist sencilla dentro de la ficha de la lesión. Todo el código de esta función está en este archivo; solo hay enganches mínimos en 05-fisioterapia.js (tarjeta, cronología, línea de tiempo), 11-eventos.js (acciones y campo de texto) y 01b-estados.js (coherencia de fechas).
// DATO: clave OPCIONAL `objs` dentro de la propia lesión (igual que `estados`): [{id, t, f?}] = id estable (uid('o')), texto libre y, SOLO si está completado, `f` = 'AAAA-MM-DDTHH:MM' (fecha y hora del dispositivo al marcarlo). Completado = tiene `f`. Una lesión sin objetivos NO tiene la clave (al borrar el último se quita). Viaja sola en copias de seguridad y sincronización (solo `entries` es registro hijo). Sin migración.
// Solo se escribe cuando el usuario actúa (añadir, editar, marcar, desmarcar, eliminar); nunca al pintar, abrir, reiniciar, ver una vista previa de gestos ni recibir datos de otro dispositivo.
// Independiente del estado de la lesión: completar objetivos no cambia el estado, ni da el alta, ni genera recomendaciones; la proporción de la barra NO es el porcentaje de recuperación.
const OBJ_ISO=/^\d{4}-\d{2}-\d{2}/;
const objLista=f=>Array.isArray(f&&f.objs)?f.objs.filter(o=>o&&typeof o=='object'&&o.id&&typeof o.t=='string'):[];
const objHecho=o=>typeof o.f=='string'&&OBJ_ISO.test(o.f);
const objDia=o=>String(o.f||'').slice(0,10);
const objHechos=f=>objLista(f).filter(objHecho);
// Eventos «Objetivo alcanzado» (de la cronología y de la línea de tiempo): se CONSULTAN de los objetivos; no se copia nada. De más antiguo a más reciente (mismo instante: orden de creación)
const objEventos=f=>objHechos(f).map((o,i)=>({o,i})).sort((a,b)=>String(a.o.f).localeCompare(String(b.o.f))||a.i-b.i).map((x,k)=>({o:x.o,date:objDia(x.o),n:k}));
// Estado de pantalla SOLO en memoria, por lesión (se reinicia al abrir una lesión → la tarjeta sale siempre desplegada). `objE` no escribe nada (se usa al pintar); `objPon` solo desde acciones
const OBJ0=id=>({id,add:false,txt:'',ed:null,edt:'',plg:false});
let OBJ=OBJ0(null);
const objE=f=>OBJ.id===f.id?OBJ:OBJ0(f.id);
const objPon=f=>{if(OBJ.id!==f.id)OBJ=OBJ0(f.id);return OBJ};
const objReinicia=()=>{OBJ=OBJ0(null)};
// Coherencia de fechas del proceso: un objetivo ya cumplido no puede quedar antes del inicio ni después del alta (lo usan lesCambia/lesFecha; devuelve el aviso o '')
const objFechaMal=(f,o)=>{o=o||{};const g=objHechos(f).find(x=>(o.opened&&objDia(x)<o.opened)||(o.closed&&objDia(x)>o.closed));if(!g)return'';
  const n='«'+(g.t.length>40?g.t.slice(0,40)+'…':g.t)+'» ('+fmtD(objDia(g))+')';
  return o.opened&&objDia(g)<o.opened?'La fecha de la lesión no puede ser posterior al objetivo cumplido '+n+'. Desmárcalo antes si quieres cambiarla':'La fecha de alta no puede ser anterior al objetivo cumplido '+n+'. Desmárcalo antes si quieres cambiarla'};

// ---- Pantalla ----
const OBJ_COL='#2E9E5B';
const objBoton=f=>`<div class="objadd"><button class="chip objb" data-a="objadd">${ic('plus',14)} Añadir objetivos</button></div>`;
const objFila=(f,o,E,alta)=>{const hecho=objHecho(o),ed=E.ed===o.id,arm=delArm=='o'+o.id,bloq=alta&&!hecho;
  const ck=`<button class="objck${hecho?' on':''}${bloq?' off':''}" data-a="objtog" data-id="${esc(o.id)}" role="checkbox" aria-checked="${hecho}"${bloq?' aria-disabled="true"':''} aria-label="${hecho?'Marcar como pendiente':'Marcar como completado'}">${hecho?ic('check',14):''}</button>`;
  if(ed)return`<div class="objr objre">${ck}<input id="objed" class="objin" maxlength="300" value="${esc(E.edt)}" aria-label="Texto del objetivo" autocomplete="off"><button class="chip pri" data-a="objedsave">Guardar</button><button class="chip" data-a="objedx">Cancelar</button></div>`;
  return`<div class="objr${hecho?' ok':''}">${ck}<span class="objt">${esc(o.t)}${hecho?`<span class="mut objd">${esc(fmtD(objDia(o)))}</span>`:''}</span><span class="objacts"><button class="objbt" data-a="objed" data-id="${esc(o.id)}" aria-label="Editar objetivo" title="Editar">${ic('edit',16)}</button><button class="objbt${arm?' arm':''}" data-a="objdel" data-id="${esc(o.id)}" aria-label="${arm?'Confirmar: eliminar objetivo':'Eliminar objetivo'}" title="${arm?'Pulsa otra vez para eliminar':'Eliminar'}">${arm?'¿Eliminar?':ic('trash',16)}</button></span></div>`};
const objCard=f=>{const L=objLista(f),E=objE(f);
  if(!L.length&&!E.add)return objBoton(f);   // sin objetivos y sin crear ninguno: no hay tarjeta (ni hueco)
  const alta=!lesAbierta(f),n=L.length,h=L.filter(objHecho).length,pct=n?Math.round(h/n*100):0,abierta=!n||!E.plg;
  const cab=`<div class="objh"><b>Objetivos terapéuticos</b>${n?`<span class="objc" title="Objetivos completados respecto al total (no es el porcentaje de recuperación)">${h}/${n}</span><button class="objplg" data-a="objplg" aria-expanded="${abierta}" aria-label="${abierta?'Plegar':'Desplegar'} los objetivos">${ic('chev',16)}</button>`:''}</div>${n?`<div class="objbar" role="progressbar" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${h}" aria-label="Objetivos completados"><i style="width:${pct}%"></i></div>`:''}`;
  if(!abierta)return`<div class="card obj plg">${cab}</div>`;
  const nuevo=E.add?`<div class="objr objre"><input id="objnew" class="objin" maxlength="300" placeholder="Nuevo objetivo" value="${esc(E.txt)}" aria-label="Nuevo objetivo" autocomplete="off"><button class="chip pri" data-a="objsave">Añadir</button><button class="chip" data-a="objcancel">${n?'Listo':'Cancelar'}</button></div>`:`<div class="objmas"><button class="chip objb" data-a="objadd">${ic('plus',14)} Añadir objetivo</button></div>`;
  return`<div class="card obj">${cab}<div class="objl">${L.map(o=>objFila(f,o,E,alta)).join('')}</div>${alta&&L.some(o=>!objHecho(o))?'<div class="mut objnt">Lesión dada de alta: los objetivos pendientes no se pueden completar (reabre la lesión para hacerlo).</div>':''}${nuevo}</div>`};
// Evento en la cronología: fila fina con un check verde (distinto de anotaciones, tests y cambios de estado)
const fObjetivo=x=>`<div class="fent fobj" style="--c:${OBJ_COL}"><i class="fdot fchk" aria-hidden="true"><svg viewBox="0 0 12 12"><path d="M2.6 6.5l2.2 2.2 4.6-5"/></svg></i><div class="fbody"><b>${esc(fmtD(x.date))}</b><span class="fesn">Objetivo alcanzado</span><div class="fobt">${esc(x.o.t)}</div></div></div>`;
// Punto de la línea de tiempo (un check dentro del círculo verde) y símbolo de la leyenda
const OBJ_SVG='<svg viewBox="0 0 12 12"><path d="M2.6 6.5l2.2 2.2 4.6-5"/></svg>';
const objPuntos=f=>objEventos(f).filter(x=>typeof pd=='function'&&!isNaN(pd(x.date))).map(x=>({d:x.date,col:OBJ_COL,tt:fmtD(x.date)+' · Objetivo alcanzado: '+x.o.t,cl:'ftd ftdo',h:OBJ_SVG}));

// ---- Acciones (data-a="obj…") ----
const objFoco=id=>{const i=$('#'+id);if(i)try{i.focus({preventScroll:true})}catch(e){i.focus()}};
function objAccion(a,b){
  const f=fcase();if(!f)return false;
  if(a=='objadd'){const E=objPon(f);E.add=true;E.txt='';E.ed=null;delArm=null;render();objFoco('objnew');return true}
  if(a=='objcancel'){const E=objPon(f);E.add=false;E.txt='';render();return true}
  if(a=='objsave'){const E=objPon(f),i=$('#objnew'),t=((i?i.value:E.txt)||'').trim();if(!t){flash('Escribe el objetivo');return true}
    if(!Array.isArray(f.objs))f.objs=[];f.objs.push({id:uid('o'),t});E.txt='';E.add=true;save();render();objFoco('objnew');return true}
  if(a=='objplg'){const E=objPon(f);E.plg=!E.plg;E.ed=null;delArm=null;render();return true}
  const id=b&&b.dataset?b.dataset.id:null,o=objLista(f).find(x=>x.id===id);
  if(a=='objtog'){if(!o)return true;delArm=null;
    if(objHecho(o))delete o.f;   // desmarcar: vuelve a pendiente, sin fecha (y desaparece de la cronología y de la línea de tiempo)
    else{if(!lesAbierta(f)){flash('La lesión está de alta: reábrela para completar objetivos');return true}o.f=lesAhora()}   // marcar: fecha y hora del dispositivo, sin confirmar ni pedir fecha
    save();render();return true}
  if(a=='objed'){if(!o)return true;const E=objPon(f);E.ed=o.id;E.edt=o.t;E.add=false;delArm=null;render();objFoco('objed');return true}
  if(a=='objedx'){const E=objPon(f);E.ed=null;E.edt='';render();return true}
  if(a=='objedsave'){const E=objPon(f),i=$('#objed'),t=((i?i.value:E.edt)||'').trim(),q=objLista(f).find(x=>x.id===E.ed);if(!q){E.ed=null;render();return true}
    if(!t){flash('El objetivo no puede estar vacío');return true}
    if(t!==q.t){q.t=t;save()}   // solo cambia el texto: el id y la fecha de cumplimiento no se tocan
    E.ed=null;E.edt='';render();return true}
  if(a=='objdel'){if(!o)return true;if(delArm!='o'+o.id){delArm='o'+o.id;render();return true}   // confirmación: se pulsa dos veces
    f.objs=objLista(f).filter(x=>x.id!==o.id);if(!f.objs.length)delete f.objs;   // sin objetivos, la lesión vuelve a su forma de siempre (sin clave y sin tarjeta)
    const E=objPon(f);if(E.ed===o.id){E.ed='';}delArm=null;save();render();return true}
  return false}
// Texto que se está escribiendo (se conserva si la pantalla se repinta)
function objInput(t){if(!t||(t.id!='objnew'&&t.id!='objed'))return false;const f=fcase();if(!f)return true;const E=objPon(f);if(t.id=='objnew')E.txt=t.value;else E.edt=t.value;return true}
// Intro en el campo = Añadir / Guardar
document.addEventListener('keydown',ev=>{if(ev.key!='Enter'||ev.isComposing)return;const t=ev.target;if(!t)return;
  if(t.id=='objnew'){ev.preventDefault();objAccion('objsave')}else if(t.id=='objed'){ev.preventDefault();objAccion('objedsave')}});
