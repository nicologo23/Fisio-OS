// Estados de las lesiones (v-50, bloque 1): LÓGICA COMÚN. Aquí se decide el estado de una lesión, si está abierta o cerrada, su nombre visible y su color,
// y se registra el historial de cambios de estado y se calculan sus duraciones. Ningún otro archivo debe comparar f.status con textos sueltos (bloque 3: se irán cambiando).
//
// Estados (el usuario decide el estado; nunca se deduce del dolor, el tipo, la gravedad ni los tests):
//   id interno 'Activa'      → se ve «Baja»           (rojo)  · proceso abierto: limita total o parcialmente la actividad deportiva
//   id interno 'Seguimiento' → se ve «En seguimiento» (ámbar) · proceso abierto: requiere atención o control, pero permite la actividad habitual
//   id interno 'Alta'        → se ve «Alta»           (verde) · proceso cerrado
// Se conserva el id 'Activa' para «Baja» (compatibilidad con registros y dispositivos anteriores). El id de «En seguimiento» NO es el texto «En seguimiento»:
// los dispositivos con la versión anterior convertían ese texto en «Activa» al abrir y al sincronizar (fixCases) y habrían deshecho el estado nuevo.
//
// Historial: clave OPCIONAL `estados` dentro de la propia lesión (viaja con ella en copias y sincronización, así estado actual e historial no se descuadran):
//   [{id, de, a, t}]  id estable · de = estado anterior ('' en el inicio) · a = estado nuevo · t = 'AAAA-MM-DDTHH:MM' (hora local del dispositivo)
// Solo se escribe cuando el usuario cambia el estado (nunca al pintar, abrir la app, mirar una vista previa de gestos ni al recibir datos de otro dispositivo).
// Una lesión anterior a esta versión (sin `estados`) se LEE como «inicio en Baja en su fecha de inicio» (+ alta en su fecha de alta, si la tiene), que es lo que decía el
// estado «Activa»/«Alta»; no se inventa nada y no se escribe nada hasta su primer cambio real.
const LES_E=[
  {id:'Activa',n:'Baja',c:'#D64545',ab:true},
  {id:'Seguimiento',n:'En seguimiento',c:'#E8943A',ab:true},
  {id:'Alta',n:'Alta',c:'#2E9E5B',ab:false}];
const lesDef=id=>LES_E.find(e=>e.id===id)||null;
// id canónico de una lesión (o de un texto): lo que no sea «Alta» ni «Seguimiento» es «Activa» (igual que antes: todo lo que no era «Alta» estaba abierto)
const lesId=f=>{const s=f&&typeof f=='object'?f.status:f;return s=='Alta'?'Alta':(s=='Seguimiento'||s=='En seguimiento')?'Seguimiento':'Activa'};
const lesE=f=>lesDef(lesId(f)),lesNombre=f=>lesE(f).n,lesColor=f=>lesE(f).c,lesAbierta=f=>lesE(f).ab;
const lesAbiertas=c=>((c&&c.cases)||[]).filter(lesAbierta);
const LES_ISO=/^\d{4}-\d{2}-\d{2}$/;
const lesDia=t=>String(t||'').slice(0,10);
const lesAhora=()=>{const d=new Date();return fechaLocal(d)+'T'+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
// día (fecha local, sin hora) → milisegundos UTC; NaN si no es una fecha
const lesMs=x=>{const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(x||'');return m?Date.UTC(+m[1],+m[2]-1,+m[3]):NaN};
const lesDias=(a,b)=>{const x=lesMs(a),y=lesMs(b);return isNaN(x)||isNaN(y)?0:Math.round((y-x)/864e5)};
const lesFmt=d=>{const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(d||'');return m?`${m[3]}/${m[2]}/${m[1]}`:(d||'')};

// Línea de estados de una lesión (de la más antigua a la más reciente). Es una LECTURA: no escribe nada. Las filas deducidas llevan imp:1.
const lesLinea=f=>{
  let L=Array.isArray(f.estados)?f.estados.filter(x=>x&&lesDef(x.a)&&/^\d{4}-\d{2}-\d{2}/.test(x.t||'')):[];
  const cur=lesId(f);
  if(!L.length){   // lesión sin historial (anterior a v-50)
    if(!LES_ISO.test(f.opened||''))return [];
    L=[{de:'',a:cur=='Alta'?'Activa':cur,t:f.opened+'T00:00',imp:1}];
    if(cur=='Alta'&&LES_ISO.test(f.closed||'')&&f.closed>=f.opened)L.push({de:'Activa',a:'Alta',t:f.closed+'T00:00',imp:1});
  }
  const u=L[L.length-1];
  if(u.a!=cur){   // el estado actual no coincide con el último cambio (p. ej. lo cambió un dispositivo con la versión anterior): se lee como cambio en la fecha del último registro (o del alta)
    const dia=cur=='Alta'&&LES_ISO.test(f.closed||'')&&f.closed>=lesDia(u.t)?f.closed:lesDia(u.t);
    L=L.concat([{de:u.a,a:cur,t:dia+'T00:00',imp:1,inco:1}]);
  }
  return L};

// Duraciones en DÍAS NATURALES, calculadas siempre a partir de la línea de estados (no se guarda nada; las lesiones abiertas crecen solas con el tiempo).
// baja / seg: días acumulados en cada estado abierto · abierto = baja + seg · crono = días entre el inicio y el final (alta, o hoy), contando los periodos de alta de una reapertura.
// Los periodos en «Alta» no suman a nada. Varios cambios el mismo día no cuentan días de más (el día es la unidad: cada periodo va de la fecha de un cambio a la del siguiente).
const lesDur=(f,hoy)=>{
  const L=lesLinea(f);if(!L.length)return null;
  hoy=hoy||today();
  const alta=lesId(f)=='Alta',ult=lesDia(L[L.length-1].t);
  const fin=alta?ult:(hoy>ult?hoy:ult);   // si el reloj del dispositivo va por detrás del último cambio, no sale tiempo negativo
  const R={baja:0,seg:0,alta:0,inicio:lesDia(L[0].t),fin,crono:0,reabierta:false,incoherente:L.some(x=>x.inco),periodos:[]};
  L.forEach((x,i)=>{
    const d0=lesDia(x.t),d1=i+1<L.length?lesDia(L[i+1].t):fin,n=Math.max(0,lesDias(d0,d1));
    R.periodos.push({a:x.a,desde:d0,hasta:d1,dias:n});
    if(x.a=='Activa')R.baja+=n;else if(x.a=='Seguimiento')R.seg+=n;else{R.alta+=n;if(i+1<L.length)R.reabierta=true}});
  R.abierto=R.baja+R.seg;R.crono=Math.max(0,lesDias(R.inicio,R.fin));
  return R};

// Fecha 'AAAA-MM-DD' REAL del calendario (v-57): rechaza 2026-02-31 (que lesMs() normalizaría a 3 de marzo), texto suelto y años absurdos (fuera de 1900-2100). Solo lee.
const lesFechaReal=s=>{
  if(!LES_ISO.test(s||''))return false;
  const d=new Date(s+'T00:00:00Z');
  return !isNaN(d)&&d.toISOString().slice(0,10)==s&&s>='1900-01-01'&&s<='2100-12-31'};

// ¿Se pueden CALCULAR duraciones y gravedad de esta lesión con fiabilidad? (v-57; criterio ÚNICO: lo usan sev() de la Clínica y el motor de Informes, así que coinciden.)
// Devuelve la lista de motivos (vacía = fiable). No modifica ni inventa datos; una lesión no fiable sigue contando en los recuentos (estado, tipo…) pero no en duraciones ni gravedad.
//   sin-inicio · fecha-invalida (inicio o fila del historial que no es una fecha real) · estado-incoherente (el estado actual no coincide con el historial)
//   estado-desconocido (fila del historial con un estado que no existe o que no es un registro) · historial-invalido (`estados` no es una lista) · transicion-incoherente (una fila no parte del estado de la anterior, o no cambia de estado)
//   historial-desordenado · alta-fecha-invalida · alta-anterior-al-inicio · inicio-no-coincide / alta-no-coincide (fecha de inicio o de alta distinta de los extremos del historial)
//   fecha-futura (inicio o cambio de estado posterior a la fecha de referencia `hoy`)
const lesFiable=(f,hoy)=>{
  const M=[];hoy=hoy||today();
  if(!f||!f.opened)return ['sin-inicio'];
  if(!lesFechaReal(f.opened))return ['fecha-invalida'];
  // Historial (v-59, revisión del bloque 4): lesLinea() IGNORA en silencio las filas con estado desconocido o fecha ilegible y, si no queda ninguna, lee la lesión como «antigua sin historial».
  // Eso no puede dar una lesión fiable sin avisar: una fila rara hace la lesión no fiable. Un historial ausente o vacío SÍ es legítimo (lesiones anteriores a v-50).
  const H=f.estados;
  if(H!==undefined&&H!==null&&!Array.isArray(H))M.push('historial-invalido');
  const E=Array.isArray(H)?H:[];
  if(E.some(x=>!x||typeof x!='object'||!lesDef(x.a)))M.push('estado-desconocido');
  else{
    if(E.some(x=>!lesFechaReal(lesDia(x.t))))M.push('fecha-invalida');
    // transiciones: cada fila parte del estado al que llegó la anterior (la primera, de «nada»), y cambia de estado de verdad
    if(E.some((x,i)=>(i?x.de!==E[i-1].a:!!x.de)||(i>0&&x.a===x.de)))M.push('transicion-incoherente')}
  const L=lesLinea(f),dur=L.length?lesDur(f,hoy):null,abierta=lesAbierta(f);
  if(!dur||dur.incoherente)M.push('estado-incoherente');
  for(let i=1;i<L.length;i++)if(lesDia(L[i].t)<lesDia(L[i-1].t)){M.push('historial-desordenado');break}
  if(!abierta&&f.closed){
    if(!lesFechaReal(f.closed))M.push('alta-fecha-invalida');
    else if(f.closed<f.opened)M.push('alta-anterior-al-inicio')}
  const R=L.filter(x=>!x.imp);   // solo filas reales del historial (las deducidas salen de opened/closed)
  if(R.length){
    if(lesDia(R[0].t)!=f.opened&&!M.includes('fecha-invalida'))M.push('inicio-no-coincide');
    const u=R[R.length-1];
    if(!abierta&&f.closed&&lesFechaReal(f.closed)&&u.a=='Alta'&&lesDia(u.t)!=f.closed)M.push('alta-no-coincide')}
  if(f.opened>hoy||L.some(x=>lesDia(x.t)>hoy))M.push('fecha-futura');
  return [...new Set(M)]};

// Lesión NUEVA: fija el estado inicial y su primera fila de historial en la fecha de inicio de la lesión. (Una lesión nueva dada ya de alta tiene alta el mismo día del inicio.)
const lesIni=(f,estado)=>{
  f.status=lesDef(estado)?estado:'Activa';
  f.estados=[{id:uid('h'),de:'',a:f.status,t:(LES_ISO.test(f.opened||'')?f.opened:today())+'T00:00'}];
  if(f.status=='Alta')f.closed=lesDia(f.estados[0].t);else delete f.closed;
  return f};

// ÚNICO punto por el que cambia el estado de una lesión que ya existe (botones rápidos, «Editar datos», alta y reapertura).
// fecha: solo para «Alta» (la fecha elegida por el usuario). Los demás cambios usan la fecha y hora del dispositivo.
// Devuelve '' si todo va bien (también si el estado no cambia: entonces NO se registra nada) o un aviso en español si no se puede (no cambia nada).
const lesCambia=(f,nuevo,fecha)=>{
  if(!f||!lesDef(nuevo))return 'Estado no válido';
  const cur=lesId(f);if(cur==nuevo)return '';
  const hoy=today(),base=lesLinea(f),ult=base.length?lesDia(base[base.length-1].t):'';
  let dia,t;
  if(nuevo=='Alta'){
    dia=LES_ISO.test(fecha||'')?fecha:hoy;
    if(LES_ISO.test(f.opened||'')&&dia<f.opened)return 'La fecha de alta no puede ser anterior a la fecha de la lesión ('+lesFmt(f.opened)+')';
    if(ult&&dia<ult)return 'La fecha de alta no puede ser anterior al último cambio de estado ('+lesFmt(ult)+')';
    const eo=typeof objFechaMal=='function'?objFechaMal(f,{closed:dia}):'';if(eo)return eo;   // objetivos terapéuticos: no se da el alta antes de un objetivo ya cumplido
  }else dia=ult&&hoy<ult?ult:hoy;   // un cambio automático no puede quedar antes del anterior si el reloj del dispositivo va por detrás
  t=dia==hoy?lesAhora():dia+'T00:00';
  // una lesión sin historial lo recibe ahora, con lo que ya constaba (inicio, y alta si la tenía)
  f.estados=base.map(x=>({id:x.id||uid('h'),de:x.de,a:x.a,t:x.t}));   // las filas reales conservan su id; las deducidas (lesión antigua o incoherencia) pasan a ser reales ahora
  f.estados.push({id:uid('h'),de:cur,a:nuevo,t});
  f.status=nuevo;
  if(nuevo=='Alta')f.closed=dia;else delete f.closed;
  return ''};

// Corrección de la fecha de inicio o de alta: la primera fila de historial sigue a la fecha de inicio y la fila del alta actual, a la fecha de alta.
// Rechaza (sin cambiar nada) lo que dejaría el historial al revés. Devuelve '' o un aviso.
const lesFecha=(f,o)=>{
  o=o||{};const E=Array.isArray(f.estados)?f.estados:null,n=E?E.length:0;
  if(o.opened!==undefined){
    if(!LES_ISO.test(o.opened||''))return 'Fecha no válida';
    if(n>1&&o.opened>lesDia(E[1].t))return 'La fecha de la lesión no puede ser posterior al primer cambio de estado ('+lesFmt(lesDia(E[1].t))+')';
  }
  if(o.closed!==undefined){
    if(!LES_ISO.test(o.closed||''))return 'Fecha no válida';
    if(n>1&&E[n-1].a=='Alta'&&o.closed<lesDia(E[n-2].t))return 'La fecha de alta no puede ser anterior al último cambio de estado ('+lesFmt(lesDia(E[n-2].t))+')';
  }
  const eo=typeof objFechaMal=='function'?objFechaMal(f,o):'';if(eo)return eo;   // objetivos terapéuticos: las fechas no pueden dejar un objetivo cumplido fuera del proceso
  if(o.opened!==undefined){f.opened=o.opened;if(n)E[0].t=o.opened+'T00:00'}
  if(o.closed!==undefined){f.closed=o.closed;if(n>1&&E[n-1].a=='Alta')E[n-1].t=o.closed+'T00:00'}
  return ''};
// Suma de duraciones de varias lesiones (para estadísticas e informes futuros; solo lee): {n, baja, seg, abierto, crono, alta} en días acumulados. Las lesiones sin fecha de inicio no cuentan
function lesDurSuma(fs,hoy){const R={n:0,baja:0,seg:0,abierto:0,crono:0,alta:0};(fs||[]).forEach(f=>{const d=lesDur(f,hoy);if(!d)return;R.n++;R.baja+=d.baja;R.seg+=d.seg;R.abierto+=d.abierto;R.crono+=d.crono;R.alta+=d.alta});return R}
