// PR 5C (vínculo OPCIONAL de una sesión con una lesión): lo que se ve y se toca (selector «Vincular a lesión» en el editor, en la sesión nueva y al asignar una plantilla; etiqueta «Lesión: …»;
// desplegable «Sesiones vinculadas» en la pantalla de la lesión), cerrar y borrar lesiones, y cómo lo leen Progreso (vinculadas / coincidentes en el tiempo / sin vincular) e Informes (elegir las vinculadas).
// Las reglas de los datos puros (copiar, duplicar, mover y repetir conservan el vínculo; rutinas y plantillas nunca lo llevan) están en tests/sesiones-acciones.js y tests/semanas.js.
// Datos FICTICIOS con fechas relativas a hoy. Sin tocar los gestos de deslizar.
process.env.TZ = 'Europe/Madrid';   // con horario de verano: las fechas de las copias deben seguir siendo consecutivas el día del cambio de hora
const { open } = require('./lib.js');
const H = open({ jspdf: true });
H.run(async ({ w, d, clk, set, tab, T, S, flush, errs }) => {
  const ev = c => w.eval(c), J = JSON.stringify, cp = o => JSON.parse(JSON.stringify(o));
  const q = s => d.querySelector(s), qa = s => [...d.querySelectorAll(s)], txt = s => (q(s) ? q(s).textContent.replace(/\s+/g, ' ').trim() : '');
  const ids = ev('all().filter(e=>!isoOf(e)).slice(0,8).map(e=>e.id)');
  const suma = (f, n) => new Date(Date.UTC(+f.slice(0, 4), +f.slice(5, 7) - 1, +f.slice(8)) + n * 864e5).toISOString().slice(0, 10);   // referencia independiente del código probado
  const it = (e, o) => Object.assign({ e, sets: 3, reps: '8', hold: '', rest: '', load: '', note: '' }, o || {});
  const HOY = ev('today()');
  const inp = (sel, v) => { const e = q(sel); e.value = v; e.dispatchEvent(new w.Event('input', { bubbles: true })); };
  const eid = sid => 'ent-' + sid.replace(/[^\w-]/g, '-');
  const pl = (id, f, nombre, items, o, ex) => Object.assign({ id, date: f, name: nombre, note: '', cre: suma(HOY, -40), o, items }, ex || {});
  const caso = (id, name, status, opened, ex) => Object.assign({ id, name, status, opened, estados: [{ id: id + 'h0', de: '', a: 'Activa', t: opened + 'T00:00' }].concat(status == 'Activa' ? [] : [{ id: id + 'h1', de: 'Activa', a: status, t: suma(opened, 20) + 'T00:00' }]), dx: '', type: 'Muscular', act: '', contact: '', moment: '', zones: [], entries: [] }, ex || {});
  const Z = () => ev("st.clients.find(x=>x.id=='kv')"), plan = id => cp(Z().plans.find(p => p.id == id) || null), planes = () => cp(Z().plans);
  const E0 = ids[0];

  // ---- Datos: Paciente Demo V con tres lesiones y seis sesiones; Paciente Demo W sin lesiones ----
  //   lA «Rodilla dcha» (activa desde hace 20 días) · lB «Tobillo izq» (con alta, hace 90 a 60 días) · lC «Hombro» (en seguimiento desde hace 10 días)
  //   v1 (−14 d, 40 kg) y v2 (−7 d, 45 kg) vinculadas a lA · v3 (−12 d, 30 kg) SIN vincular dentro del periodo de lA · v4 (−30 d, 20 kg) SIN vincular antes de lA
  //   v5 (−5 d, 10 kg) vinculada a lC (otra lesión) · v6 (+7 d, 50 kg) vinculada a lA pero FUTURA
  const LA = caso('lA', 'Rodilla dcha', 'Activa', suma(HOY, -20));
  const LB = caso('lB', 'Tobillo izq', 'Alta', suma(HOY, -90), { closed: suma(HOY, -60) });
  const LC = caso('lC', 'Hombro', 'Seguimiento', suma(HOY, -10));
  const P = [pl('v1', suma(HOY, -14), 'Fuerza A', [it(E0, { load: '40 kg' })], 0, { les: 'lA' }), pl('v2', suma(HOY, -7), 'Fuerza A', [it(E0, { load: '45 kg' })], 0, { les: 'lA' }),
    pl('v3', suma(HOY, -12), 'Fuerza B', [it(E0, { load: '30 kg' })], 0), pl('v4', suma(HOY, -30), 'Fuerza A', [it(E0, { load: '20 kg' })], 0),
    pl('v5', suma(HOY, -5), 'Hombro', [it(E0, { load: '10 kg' })], 0, { les: 'lC' }), pl('v6', suma(HOY, 7), 'Fuerza A', [it(E0, { load: '50 kg' })], 0, { les: 'lA' })];
  ev(`st.clients.push(${J({ id: 'kv', name: 'Paciente Demo V', notes: '', plans: P, weeks: [], cases: [LA, LB, LC] })},${J({ id: 'kw', name: 'Paciente Demo W', notes: '', plans: [pl('w1', suma(HOY, -3), 'Sin lesiones', [it(ids[1], { load: '15 kg' })], 0)], weeks: [], cases: [] })});save();render()`);
  await flush();
  const abreFicha = (id, pt) => { tab('cli'); clk('[data-a=pback]'); clk(`#plist [data-a=selc][data-id=${id}]`); clk(`[data-a=ptab][data-v=${pt || 'ej'}]`); };
  const irF = f => ev(`calIr('ent',${J(f)})`);
  const abre = sid => { if (q('#' + eid(sid)) && !q('#' + eid(sid)).classList.contains('open')) clk(`#${eid(sid)} [data-a=entop]`); };
  const reset = () => { ev('SAC=null;ENTS.clear();CG=cgNuevo();SES=null;aed=null;ER=null;BG=null;SX=null;PLU.asig=null'); w.__ok = true; w.__confirms.length = 0; };
  const snap0 = J(planes());
  const soloOriginales = () => { ev(`(()=>{const c=st.clients.find(x=>x.id=='kv');c.plans=c.plans.filter(p=>${J(P.map(x => x.id))}.includes(p.id));save();render()})()`); };
  const opts = sel => qa(sel + ' option').map(o => o.value + '|' + o.textContent), grupos = sel => qa(sel + ' optgroup').map(g => g.label + ':' + [...g.querySelectorAll('option')].map(o => o.textContent).join(','));

  // ============ 1. Selector en el editor de una sesión asignada ============
  abreFicha('kv'); irF(suma(HOY, -14)); abre('p:v1'); clk(`#${eid('p:v1')} [data-a=entedit]`);
  T('1 · el editor de una sesión suelta ofrece «Vincular a lesión» (paciente con lesiones)', !!q('#aeles') && /Vincular a lesión/.test(txt('.aed')));
  T('1 · la primera opción es «Sin vincular»; después las lesiones ABIERTAS (activas y en seguimiento) y por último las «Con alta»', opts('#aeles')[0] == '|Sin vincular' && J(grupos('#aeles')) == J(['Activas:Hombro,Rodilla dcha', 'Con alta:Tobillo izq']));
  T('1 · la sesión ya vinculada llega con su lesión elegida', q('#aeles').value == 'lA');
  T('1 · sin tocar nada, no hay cambios pendientes', ev('aeSucio()') === false);
  set('#aeles', 'lC');
  T('1 · cambiar el vínculo cuenta como cambio pendiente (se protege como cualquier otra edición) y no escribe nada todavía', ev('aeSucio()') === true && plan('v1').les == 'lA');
  clk('[data-a=aecancel]');
  T('1 · cancelar deja la sesión exactamente como estaba', J(planes()) == snap0 && ev('aed') === null);
  abre('p:v1'); clk(`#${eid('p:v1')} [data-a=entedit]`); set('#aeles', 'lB'); clk('[data-a=aesave]');
  T('1 · guardar con otra lesión (también una con alta) cambia SOLO el vínculo', plan('v1').les == 'lB' && J(Object.assign(plan('v1'), { les: 'lA' })) == J(P[0]) && J(planes().filter(p => p.id != 'v1')) == J(P.filter(p => p.id != 'v1')));
  abre('p:v1'); clk(`#${eid('p:v1')} [data-a=entedit]`); set('#aeles', ''); clk('[data-a=aesave]');
  T('1 · «Sin vincular» quita la clave (la sesión queda como las anteriores, sin «les»)', !('les' in plan('v1')));
  abre('p:v1'); clk(`#${eid('p:v1')} [data-a=entedit]`); set('#aeles', 'lA'); clk('[data-a=aesave]');
  T('1 · y se puede volver a vincular: queda igual que al principio', J(planes()) == snap0);

  // ============ 2. Lectura: etiqueta «Lesión: …» solo cuando hay vínculo ============
  irF(suma(HOY, -14)); abre('p:v1');
  T('2 · una sesión vinculada muestra «Lesión: Rodilla dcha» (una línea discreta dentro de la sesión abierta)', txt(`#${eid('p:v1')} .ent-mt`) == 'Lesión: Rodilla dcha');
  irF(suma(HOY, -12)); abre('p:v3');
  T('2 · una sesión SIN vínculo no reserva ningún espacio (no existe ni la línea)', !q(`#${eid('p:v3')} .ent-mt`) && !/Lesión:/.test(txt(`#${eid('p:v3')}`)));
  irF(suma(HOY, -5)); abre('p:v5');
  T('2 · cada sesión enseña SU lesión (otra lesión → «Lesión: Hombro»)', txt(`#${eid('p:v5')} .ent-mt`) == 'Lesión: Hombro');
  // calendario general
  tab('cal'); ev(`CG.fp='kv'`); ev(`calIr('gen',${J(suma(HOY, -14))})`);
  T('2 · el calendario general también la enseña, con el mismo texto', /Lesión: Rodilla dcha/.test(txt('#cg-dia')));
  ev(`calIr('gen',${J(suma(HOY, -12))})`);
  T('2 · y no la enseña cuando la sesión no está vinculada', !/Lesión:/.test(txt('#cg-dia')) && /Fuerza B/.test(txt('#cg-dia')));
  reset();

  // ============ 3. Paciente sin lesiones: no hay selector ============
  abreFicha('kw'); irF(suma(HOY, -3)); abre('p:w1'); clk(`#${eid('p:w1')} [data-a=entedit]`);
  T('3 · un paciente SIN lesiones no ve el selector en el editor (ni hueco)', !q('#aeles') && !/Vincular a lesión/.test(txt('.aed')));
  clk('[data-a=aecancel]');
  clk('#ent-dia [data-a=entnueva]');
  T('3 · tampoco en una sesión nueva', !q('#sesles') && !/Vincular a lesión/.test(txt('#app')));
  clk('[data-a=sesno]'); reset();

  // ============ 4. Sesión nueva con vínculo ============
  abreFicha('kv'); irF(suma(HOY, -2)); const n0 = Z().plans.length;
  clk('#ent-dia [data-a=entnueva]');
  T('4 · «Añadir sesión» abre el editor general con el selector «Vincular a lesión» en «Sin vincular»', !!q('#sesles') && q('#sesles').value == '' && J(grupos('#sesles')) == J(['Activas:Hombro,Rodilla dcha', 'Con alta:Tobillo izq']));
  ev(`blAnade(cur(),${J(ids[2])},'')`); ev('render()'); inp('#rn', 'Con lesión'); set('#sesles', 'lA'); clk('[data-a=sesok]');
  const nueva = planes().find(p => p.name == 'Con lesión');
  T('4 · al guardar, la sesión nueva queda vinculada a la lesión elegida y en la fecha del calendario', !!nueva && nueva.les == 'lA' && nueva.date == suma(HOY, -2) && Z().plans.length == n0 + 1);
  clk('#ent-dia [data-a=entnueva]'); ev(`blAnade(cur(),${J(ids[2])},'')`); ev('render()'); inp('#rn', 'Sin lesión'); clk('[data-a=sesok]');
  T('4 · por defecto («Sin vincular») no se guarda la clave «les»', !('les' in planes().find(p => p.name == 'Sin lesión')));
  clk('#ent-dia [data-a=entnueva]'); set('#sesles', 'lC'); clk('[data-a=sesno]');
  T('4 · cancelar no crea nada ni cambia el vínculo de otras', Z().plans.length == n0 + 2 && J(planes().filter(p => P.some(x => x.id == p.id))) == snap0);
  soloOriginales(); reset();
  T('4 · (se quitan las sesiones de prueba)', J(planes()) == snap0);

  // ============ 5. Asignar una plantilla semanal con vínculo opcional ============
  ev(`(()=>{const p=plsCrea('Semana lesión');plsAnade(p,0,Object.assign({name:'Lunes fuerza'},blCopia({items:[${J(it(ids[3], { load: '60 kg' }))}]})));plsAnade(p,2,Object.assign({name:'Miércoles'},blCopia({items:[${J(it(ids[4]))}]})));save();render()})()`);
  tab('rut'); clk('[data-a=plsec][data-v=pl]'); clk('[data-a=plsabre]'); clk('.pls-cab [data-a=plsasig]');
  T('5 · el panel de asignar NO ofrece vínculo hasta elegir paciente (no se puede saber sus lesiones)', !q('#plsal'));
  set('#plsac', 'kv'); set('#plsai', suma(ev('entLunes(today())'), 7));
  T('5 · con un paciente con lesiones aparece «Vincular a lesión», en «Sin vincular»', !!q('#plsal') && q('#plsal').value == '' && J(grupos('#plsal')) == J(['Activas:Hombro,Rodilla dcha', 'Con alta:Tobillo izq']));
  set('#plsal', 'lA'); const antes5 = planes().map(p => p.id); clk('[data-a=plsasok]');
  const nuevas = planes().filter(p => !antes5.includes(p.id));
  T('5 · las sesiones creadas quedan vinculadas a la lesión elegida (todas) y son sueltas con fecha', nuevas.length == 2 && nuevas.every(p => p.les == 'lA' && /^\d{4}-\d\d-\d\d$/.test(p.date)));
  T('5 · la PLANTILLA no guarda nunca el vínculo (ni la lesión ni su id)', !/"les"|lA|Rodilla/.test(J(ev('st.plsem'))));
  clk('[data-a=plsvol]'); clk('[data-a=plsabre]'); clk('.pls-cab [data-a=plsasig]'); set('#plsac', 'kv');
  T('5 · tras asignar, el vínculo no se recuerda (vuelve a «Sin vincular»)', q('#plsal').value == '');
  set('#plsal', 'lB'); set('#plsac', 'kw');
  T('5 · cambiar de paciente borra la lesión elegida y, sin lesiones, el selector desaparece', !q('#plsal') && ev('PLU.asig.les') === '');
  set('#plsac', 'kv'); set('#plsai', suma(ev('entLunes(today())'), 14)); const antes5b = planes().map(p => p.id); clk('[data-a=plsasok]');
  const nuevas2 = planes().filter(p => !antes5b.includes(p.id));
  T('5 · sin elegir lesión las sesiones se crean sin la clave «les»', nuevas2.length == 2 && nuevas2.every(p => !('les' in p)));
  soloOriginales(); ev('st.plsem=[];save();render()'); reset();
  T('5 · (se quitan las sesiones y la plantilla de prueba)', J(planes()) == snap0);

  // ============ 6. Pantalla de la lesión: «Sesiones vinculadas» ============
  abreFicha('kv', 'cli'); clk('[data-a=fgo][data-id=lA]');
  T('6 · la lesión con sesiones vinculadas muestra «Sesiones vinculadas (3)» (incluye la futura) y empieza CERRADA', /Sesiones vinculadas/.test(txt('#app')) && /\(3\)/.test(txt('#app [data-k=vinc]')) && !q('.sac-vl'));
  clk('[data-a=fsec][data-k=vinc]');
  T('6 · al abrirla: las más recientes primero y la futura marcada «programada»', qa('.sac-vr').length == 3 && qa('.sac-vr')[0].dataset.id == 'p:v6' && /programada/.test(qa('.sac-vr')[0].textContent) && qa('.sac-vr')[2].dataset.id == 'p:v1');
  T('6 · cada fila: día, nombre y nº de ejercicios (sin explicaciones fijas)', /Fuerza A/.test(qa('.sac-vr')[1].textContent) && /1 ejercicio/.test(qa('.sac-vr')[1].textContent));
  T('6 · el desplegable no escribe nada ni crea anotaciones en la evolución de la lesión', J(planes()) == snap0 && ev("st.clients.find(x=>x.id=='kv').cases.find(f=>f.id=='lA').entries.length") == 0);
  clk('.sac-vr[data-id="p:v2"]');
  T('6 · tocar una fila lleva a esa sesión: ficha › Ejercicio, en su fecha y abierta', ev('ptab') == 'ej' && ev('ples') === false && ev('st.fcase') === null && ev('entSel()') == suma(HOY, -7) && !!q('#' + eid('p:v2')) && q('#' + eid('p:v2')).classList.contains('open'));
  clk('[data-a=pback]'); clk('#plist [data-a=selc][data-id=kv]'); clk('[data-a=ptab][data-v=cli]'); clk('[data-a=fgo][data-id=lB]');
  T('6 · una lesión SIN sesiones vinculadas no enseña nada (ni título ni hueco)', !/Sesiones vinculadas/.test(txt('#app')) && !q('[data-k=vinc]'));
  reset(); ev('fsec.vinc=undefined');

  // ============ 7. Progreso (datos): vinculadas · coincidentes en el tiempo · sin vincular ============
  ev("var KV=()=>st.clients.find(x=>x.id=='kv')");
  const VV = (les, ori, cm) => cp(ev(`prVars(KV(),${J(les)},${J(ori)},${J(cm)})`)), carga = (V, e) => V.find(z => z.id == 'c:' + (e || E0) + '|kg');
  const pts = (les, cm, c) => { const z = carga(VV(les, '', cm)); return z ? z.p.map(q => [q.d, q.v, q.ser || '']) : null; };
  const dd = n => suma(HOY, n);
  T('7 · SIN lesión elegida el progreso general sigue siendo UNA línea: todas las sesiones de hasta hoy (vinculadas o no) y ninguna futura', J(pts('', '')) == J([[dd(-30), 20, ''], [dd(-14), 40, ''], [dd(-12), 30, ''], [dd(-7), 45, ''], [dd(-5), 10, '']]));
  T('7 · con la lesión «Rodilla dcha»: sus vinculadas (de cualquier fecha) + las coincidentes sin vincular, cada grupo con su serie; sin la futura, sin la de otra lesión y sin la anterior a la lesión', J(pts('lA', '')) == J([[dd(-14), 40, '«Rodilla dcha» (esta lesión)'], [dd(-12), 30, 'Sin vincular · periodo de la lesión'], [dd(-7), 45, '«Rodilla dcha» (esta lesión)']]));
  T('7 · «solo vinculadas»', J(pts('lA', 'v')) == J([[dd(-14), 40, ''], [dd(-7), 45, '']]));
  T('7 · «solo coincidentes en el tiempo»', J(pts('lA', 'p')) == J([[dd(-12), 30, '']]));
  T('7 · con «Hombro» solo sale su sesión vinculada: las de otra lesión (lA) no se mezclan ni siquiera dentro de su periodo', J(pts('lC', '')) == J([[dd(-5), 10, '']]));
  T('7 · una lesión con alta y sin sesiones en su periodo no dibuja cargas', pts('lB', '') === null);
  const src = (les, cm, fecha) => carga(VV(les, '', cm)).p.find(q => q.d == fecha).src;
  T('7 · el origen de cada punto dice si la sesión está vinculada (sin lesión elegida: solo las vinculadas)', /vinculada a «Rodilla dcha»/.test(src('', '', dd(-14))) && /vinculada a «Hombro»/.test(src('', '', dd(-5))) && !/vinculada|sin vincular/.test(src('', '', dd(-12))) && !/vinculada|sin vincular/.test(src('', '', dd(-30))));
  T('7 · con la lesión elegida, las coincidentes lo dicen («sin vincular, durante el periodo de la lesión»)', /sin vincular, durante el periodo de la lesión/.test(src('lA', '', dd(-12))) && /vinculada a «Rodilla dcha»/.test(src('lA', '', dd(-14))));
  T('7 · «el cálculo de cada punto» no cambia: la carga máxima por sesión y su unidad son las de siempre (40, 30 y 45 kg)', carga(VV('lA', '', '')).p.map(q => q.v).join() == '40,30,45' && carga(VV('lA', '', '')).u == 'kg');
  // sin vínculos todo queda EXACTAMENTE como antes de la 5C
  const sinV = `(()=>{const c=JSON.parse(JSON.stringify(KV()));c.plans.forEach(p=>delete p.les);const z=prVars(c,%L,'','%M').find(z=>z.id=='c:${E0}|kg');return z?JSON.stringify(z.p.map(q=>[q.d,q.v,q.ser===undefined?'∅':q.ser,q.src])):null})()`;
  const orig = ev("entSesiones(KV()).find(s=>s.id=='p:v1').origen");
  T('7 · sin NINGUNA sesión vinculada: una sola serie (sin «ser»), el origen es el de siempre y el periodo de la lesión decide qué sesiones salen (las cuatro de su periodo)', ev(sinV.replace('%L', "'lA'").replace('%M', '')) == J([[dd(-14), 40, '∅', 'Rutina «Fuerza A»'], [dd(-12), 30, '∅', 'Rutina «Fuerza B»'], [dd(-7), 45, '∅', 'Rutina «Fuerza A»'], [dd(-5), 10, '∅', 'Rutina «Hombro»']]) && orig == 'Rutina «Fuerza A»');
  T('7 · y el selector «solo vinculadas» sin vinculadas no existe (prVinc = 0)', ev(`(()=>{const c=JSON.parse(JSON.stringify(KV()));c.plans.forEach(p=>delete p.les);return JSON.stringify(prVinc(c,'lA'))})()`) == '{"v":0,"o":0}' && ev("JSON.stringify(prVinc(KV(),'lA'))") == '{"v":2,"o":1}');
  T('7 · otro paciente (sin lesiones) no cambia: una serie, origen de siempre', ev("(()=>{const c=st.clients.find(x=>x.id=='kw');const z=prVars(c,'').find(z=>z.id=='c:" + ids[1] + "|kg');return JSON.stringify(z.p.map(q=>[q.ser===undefined,/vinculada|sin vincular/.test(q.src)]))})()") == '[[true,false]]');
  // una lesión que ya no existe (otro dispositivo): se lee como «sin vincular», sin errores y sin tocar la sesión
  ev("KV().plans.find(p=>p.id=='v1').les='fantasma'");
  T('7 · una sesión vinculada a una lesión que ya no existe cuenta como «sin vincular»', J(pts('', '')) == J([[dd(-30), 20, ''], [dd(-14), 40, ''], [dd(-12), 30, ''], [dd(-7), 45, ''], [dd(-5), 10, '']]) && !/vinculada/.test(src('', '', dd(-14))) && J(pts('lA', '')) == J([[dd(-14), 40, 'Sin vincular · periodo de la lesión'], [dd(-12), 30, 'Sin vincular · periodo de la lesión'], [dd(-7), 45, '«Rodilla dcha» (esta lesión)']]));
  ev("KV().plans.find(p=>p.id=='v1').les='lA'");
  T('7 · (se restaura el vínculo)', J(planes()) == snap0);

  // ============ 8. Progreso (pantalla): selector y notas ============
  abreFicha('kv', 'pro');
  T('8 · sin lesión de referencia NO hay selector de sesiones (el progreso general se ve igual que siempre)', !q('#prcm') && !!q('#prles'));
  set('#prles', 'lA');
  T('8 · con una lesión con sesiones vinculadas aparece «Sesiones de ejercicio» con tres opciones (por defecto: vinculadas y coincidentes)', !!q('#prcm') && J(qa('#prcm option').map(o => o.value)) == J(['', 'v', 'p']) && q('#prcm').value == '' && /Sesiones de ejercicio/.test(txt('.prgc')));
  const filas = () => qa('.prtb tbody tr').map(tr => [...tr.children].map(td => td.textContent.replace(/\s+/g, ' ').trim()));
  T('8 · el gráfico distingue las dos procedencias con su leyenda (una serie por grupo) y la tabla dice el origen de cada punto', qa('.prleg .prlg').length == 2 && filas().length == 3 && /vinculada a «Rodilla dcha»/.test(filas()[0][2]) && /sin vincular, durante el periodo de la lesión/.test(filas()[1][2]));
  T('8 · la nota explica qué se muestra (vinculadas de cualquier fecha + coincidentes; las de otra lesión no)', /vinculadas a esta lesión \(de cualquier fecha\)/.test(txt('.prgc')) && /vinculadas a otra lesión no se incluyen/.test(txt('.prgc')) && /no significa que corresponda a su tratamiento/.test(txt('.prgc')));
  set('#prcm', 'v');
  T('8 · «Solo las vinculadas»: dos puntos y una sola serie (sin leyenda)', filas().length == 2 && !qa('.prleg .prlg').length && /Solo se muestran las sesiones vinculadas a esta lesión/.test(txt('.prgc')) && ev('prg.cm') == 'v');
  set('#prcm', 'p');
  T('8 · «Solo las coincidentes»: un punto', filas().length == 1 && /durante el periodo de esta lesión/.test(txt('.prgc')));
  set('#prles', 'lC');
  T('8 · al cambiar de lesión el filtro vuelve a «todas» y se adapta a la nueva lesión', ev('prg.cm') === '' && !!q('#prcm') && filas().length == 1 && /vinculada a «Hombro»/.test(filas()[0][2]));
  set('#prles', 'lB');
  T('8 · una lesión sin sesiones vinculadas no tiene el selector ni notas nuevas', !q('#prcm') && !/vinculadas a esta lesión/.test(txt('.prgc')));
  set('#prles', ''); set('#prles', 'lA'); set('#prcm', 'v'); set('#prles', '');
  T('8 · volver a «Todas las lesiones» quita el selector y el filtro (progreso general intacto)', !q('#prcm') && ev('prg.cm') === '' && filas().length == 5);
  T('8 · mirar Progreso no escribe nada', J(planes()) == snap0);
  reset();

  // ============ 9. Informes (individuales › Ejercicio): elegir las sesiones vinculadas a una lesión ============
  tab('grp'); clk('[data-a=infgo][data-v=ind]'); set('select[data-inf=ind]', 'kv');
  const marca = (sel, on) => { const e = q(sel); if (!e) return false; e.checked = on; e.dispatchEvent(new w.Event('change', { bubbles: true })); return true; };
  if (!q('.infap[data-sec=ejercicio].on')) marca('[data-inf="i:sec"][data-id=ejercicio]', true);
  const sel = () => cp(ev("infiCfgR('kv').ej.plans")).sort(), filaEj = id => q(`[data-inf="i:ej"][data-id=${id}]`);
  const lista = cp(ev("infiFuentes(KV(),infiCfgR('kv'),today()).ej.plans.map(p=>[p.id,p.les,p.lnom])"));
  T('9 · la lista del periodo lleva la lesión de cada rutina (v1, v2 → Rodilla dcha; v5 → Hombro; sin vincular → vacío) y no incluye la futura', J(lista.map(a => a[0]).sort()) == J(['v1', 'v2', 'v3', 'v4', 'v5']) && lista.find(a => a[0] == 'v1')[2] == 'Rodilla dcha' && lista.find(a => a[0] == 'v5')[1] == 'lC' && lista.find(a => a[0] == 'v3')[1] === '');
  T('9 · NO se marca nada por su cuenta (las sesiones vinculadas no se añaden solas)', sel().length == 0 && qa('[data-inf="i:ej"]:checked').length == 0);
  T('9 · cada fila vinculada lo dice («Lesión: Rodilla dcha») y las demás no añaden nada', /Lesión: Rodilla dcha/.test(filaEj('v1').closest('label').textContent) && /Lesión: Hombro/.test(filaEj('v5').closest('label').textContent) && !/Lesión:/.test(filaEj('v3').closest('label').textContent));
  const chips = () => qa('[data-a=infibulk][data-t=planles]').map(b => b.textContent.trim());
  T('9 · hay UN botón por lesión con rutinas vinculadas en el periodo, con su cantidad', J(chips()) == J(['Elegir las vinculadas a «Rodilla dcha» (2)', 'Elegir las vinculadas a «Hombro» (1)']) || J(chips()) == J(['Elegir las vinculadas a «Hombro» (1)', 'Elegir las vinculadas a «Rodilla dcha» (2)']));
  marca('[data-inf="i:ej"][data-k=plan][data-id=v3]', true);
  clk('[data-a=infibulk][data-t=planles][data-les=lA]');
  T('9 · «Elegir las vinculadas a Rodilla dcha» SUMA v1 y v2 a lo que ya había (v3 sigue elegida) y no toca el resto', J(sel()) == J(['v1', 'v2', 'v3']) && !!filaEj('v1').checked && !!filaEj('v3').checked && !filaEj('v5').checked);
  clk('[data-a=infibulk][data-t=planles][data-les=lA]');
  T('9 · pulsarlo otra vez no cambia nada (solo suma, nunca quita)', J(sel()) == J(['v1', 'v2', 'v3']));
  clk('[data-a=infibulk][data-t=planles][data-les=lC]');
  T('9 · el de otra lesión añade solo las suyas', J(sel()) == J(['v1', 'v2', 'v3', 'v5']));
  clk('[data-a=infibulk][data-t=plan][data-v="0"]');
  T('9 · «Quitar visibles» sigue funcionando como siempre', sel().length == 0);
  marca('[data-inf="i:ej"][data-k=plan][data-id=v1]', true); marca('[data-inf="i:ej"][data-k=plan][data-id=v4]', true);
  const modelo = cp(ev("infiSecEjercicio(infiFuentes(KV(),infiCfgR('kv'),today()))"));
  T('9 · el apartado del informe (y por tanto su vista previa y su PDF) NO cambia: mismas claves, sin datos de la lesión', modelo && J(Object.keys(modelo)) == J(['prescrito', 'realizado', 'rutinas', 'planes']) && J(Object.keys(modelo.rutinas[0])) == J(['id', 'nombre', 'date', 'nota', 'items']) && !/lA|Rodilla|"les"/.test(J(modelo)) && modelo.rutinas.length == 2);
  clk('[data-a=infivista][data-v=prev]');
  T('9 · la vista previa del informe tampoco enseña la lesión (el rediseño del PDF queda para el PR 6)', !/Lesión: Rodilla/.test(txt('[data-bloque=infi-ejercicio]')) && /Fuerza A/.test(txt('[data-bloque=infi-ejercicio]')));
  clk('[data-a=infivista][data-v=cfg]');
  // el periodo manda: con el periodo de los últimos 10 días solo cuenta v2 (v1 queda fuera)
  ev(`(()=>{const c=infiCfgW('kv');c.per={sin:false,desde:${J(suma(HOY, -10))},hasta:${J(HOY)}}})()`); ev('render()');
  T('9 · el botón cuenta solo lo que está en el periodo elegido', J(chips().filter(t => /Rodilla/.test(t))) == J(['Elegir las vinculadas a «Rodilla dcha» (1)']));
  ev("INF.ind.cfg=null;INF.ind.id=''"); reset();

  // ============ 10. Desde el menú ⋯: duplicar conserva el vínculo y guardar como rutina nunca lo lleva ============
  abreFicha('kv'); irF(suma(HOY, -14)); abre('p:v1');
  clk(`#${eid('p:v1')} [data-a=entmn]`); const nPl = Z().plans.length; clk(`#${eid('p:v1')} [data-a=sacdup]`);
  const copia = planes().find(p => p.name == 'Fuerza A (copia)');
  T('10 · Duplicar desde el menú conserva el vínculo (queda «Lesión: Rodilla dcha» también en la copia)', Z().plans.length == nPl + 1 && !!copia && copia.les == 'lA' && /Lesión: Rodilla dcha/.test(txt(`#${eid('p:' + copia.id)} .ent-mt`)));
  const nR = ev('st.routines.length'); abre('p:v1'); if (!q(`#${eid('p:v1')} .ent-mn`)) clk(`#${eid('p:v1')} [data-a=entmn]`); clk(`#${eid('p:v1')} [data-a=sacrut]`);
  T('10 · Guardar como rutina crea una rutina SIN vínculo con la lesión (ni fecha ni nada del paciente)', ev('st.routines.length') == nR + 1 && !/"les"|lA|Rodilla/.test(J(ev('st.routines[st.routines.length-1]'))) && !/"les"|lA|Rodilla/.test(J(ev('st.routines'))));
  ev(`st.routines=st.routines.slice(0,${nR});save()`); soloOriginales(); reset();
  T('10 · (se quitan la copia y la rutina de prueba)', J(planes()) == snap0);

  // ============ 11. Cerrar y borrar lesiones ============
  const lesA = `KV().cases.find(f=>f.id=='lA')`;
  T('11 · dar el alta a «Rodilla dcha» no cambia ninguna sesión', ev(`lesCambia(${lesA},'Alta',${J(suma(HOY, -1))})`) === '' && ev(`lesId(${lesA})`) == 'Alta' && J(planes()) == snap0);
  abreFicha('kv'); irF(suma(HOY, -14)); abre('p:v1'); clk(`#${eid('p:v1')} [data-a=entedit]`);
  T('11 · con el alta, la lesión sigue ofrecida (grupo «Con alta»), la sesión sigue vinculada y se ve su etiqueta', J(grupos('#aeles')) == J(['Activas:Hombro', 'Con alta:Rodilla dcha,Tobillo izq']) && q('#aeles').value == 'lA');
  clk('[data-a=aecancel]'); abre('p:v1');
  T('11 · y la sesión sigue diciendo «Lesión: Rodilla dcha»', txt(`#${eid('p:v1')} .ent-mt`) == 'Lesión: Rodilla dcha');
  abreFicha('kv', 'cli'); clk('[data-a=fgo][data-id=lA]');
  T('11 · la lesión cerrada conserva su historial de sesiones vinculadas (3)', /Sesiones vinculadas/.test(txt('#app')) && /\(3\)/.test(txt('[data-k=vinc]')));
  const nAntes = Z().plans.length; ev('delArm=null'); clk('[data-a=fcdel]');
  T('11 · borrar la lesión pide confirmar y mientras tanto no cambia nada', J(planes()) == snap0 && !!Z().cases.find(f => f.id == 'lA'));
  clk('[data-a=fcdel]');
  T('11 · al confirmar, la lesión desaparece y SUS SESIONES SE CONSERVAN (mismas ejercicios, fechas y nombres), solo sin vínculo', !Z().cases.find(f => f.id == 'lA') && Z().plans.length == nAntes && J(planes().map(p => { const o = Object.assign({}, p); delete o.les; return o; })) == J(P.map(p => { const o = Object.assign({}, p); delete o.les; return o; })));
  T('11 · pierden el vínculo con la lesión borrada (v1, v2 y la futura v6) pero v5 sigue vinculada a «Hombro»', !('les' in plan('v1')) && !('les' in plan('v2')) && !('les' in plan('v6')) && plan('v5').les == 'lC');
  abreFicha('kv'); irF(suma(HOY, -14)); abre('p:v1');
  T('11 · sin errores: la sesión se ve sin etiqueta y el editor ofrece solo las lesiones que quedan', !q(`#${eid('p:v1')} .ent-mt`) && (clk(`#${eid('p:v1')} [data-a=entedit]`), q('#aeles').value == '' && J(grupos('#aeles')) == J(['Activas:Hombro', 'Con alta:Tobillo izq'])));
  clk('[data-a=aecancel]');
  abreFicha('kv', 'pro'); set('#prles', ''); 
  T('11 · Progreso con la lesión borrada: las sesiones cuentan como «sin vincular» y no hay ningún error', ev("prVars(KV(),'').length") > 0 && qa('.prtb tbody tr').length == 5);

  T('SIN ERRORES DE PÁGINA', errs.length == 0);
  if (errs.length) console.log(errs.slice(0, 5));
});
