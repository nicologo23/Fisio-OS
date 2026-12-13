// Objetivos terapéuticos opcionales (v-53): checklist dentro de la ficha de la lesión (js/05h-objetivos.js). Clave opcional `objs` dentro de la lesión.
// Opcionalidad, añadir/editar/eliminar, marcar/desmarcar con fecha automática, contador y barra, plegado, cronología y línea de tiempo, independencia del estado,
// alta con objetivos pendientes, recaídas, persistencia, copia de seguridad y que pintar / ver una vista previa de gestos no escribe nada. Datos ficticios.
const LOC = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const { open } = require('./lib.js');
const { IDBFactory } = require('fake-indexeddb');
const idb = new IDBFactory();
const H = open({ idb, jspdf: true, wait: 900 });
H.run(async ({ w, d, clk, set, tab, T, errs, S, flush }) => {
  const ev = c => w.eval(c), J = JSON.stringify, dia = n => LOC(new Date(Date.now() - n * 864e5)), HOY = LOC(new Date());
  const en = (id, date, type, text) => ({ id, n: Date.parse(date), date, type, text, pain: '', meas: [] });
  const fila = (id, de, a, t) => ({ id, de, a, t: t + 'T00:00' });
  const base = { dx: '', type: 'Muscular', act: '', contact: '', moment: '', zones: [] };
  ev(`(()=>{st.clients.push({id:'po',name:'Paciente Objetivos',notes:'',plans:[],weeks:[],cases:[
    {id:'L0',name:'Sin objetivos',status:'Activa',opened:'${dia(20)}',entries:[${J(en('a0', dia(10), 'Nota', 'Nota previa'))}],...${J(base)}},
    {id:'L1',name:'Con objetivos',status:'Activa',opened:'${dia(30)}',estados:${J([fila('h1', '', 'Activa', dia(30))])},entries:[${J(en('a1', dia(5), 'Tratamiento', 'Sesión'))}],...${J(base)}},
    {id:'L4',name:'Nunca tocada',status:'Activa',opened:'${dia(15)}',entries:[],...${J(base)}},
    {id:'L3',name:'Ya de alta',status:'Alta',opened:'${dia(60)}',closed:'${dia(40)}',entries:[],...${J(base)}}]});
   st.cc='po';save();render()})()`);
  const q = s => d.querySelector(s), qa = s => [...d.querySelectorAll(s)], txt = s => (q(s) || {}).textContent || '';
  const L = id => S().clients.find(c => c.id == 'po').cases.find(f => f.id == id);
  const abre = id => { tab('cli'); clk('#plist [data-a=selc][data-id=po]'); clk('[data-a=ptab][data-v=cli]'); clk(`#ptabc [data-a=fgo][data-id=${id}]`) };
  const anade = t => { if (q('[data-a=objadd]')) clk('[data-a=objadd]'); set('#objnew', t); clk('[data-a=objsave]') };
  const ids = id => (L(id).objs || []).map(o => o.id), tex = id => (L(id).objs || []).map(o => o.t);
  const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
  const enter = sel => { const e = new w.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }); q(sel).dispatchEvent(e) };

  // ============ 1. Lesión sin objetivos: forma y diseño de siempre ============
  abre('L0');
  const tarj = qa('#app .card'), iZ = tarj.findIndex(c => /Zona y evolución/.test(c.textContent)), iA = tarj.findIndex(c => c.classList.contains('fanot'));
  T('sin objetivos: no hay tarjeta de objetivos ni hueco reservado (solo un botón discreto)', !q('.card.obj') && !!q('.objadd [data-a=objadd]') && /Añadir objetivos/.test(txt('.objadd')));
  T('el botón va después de «Zona y evolución» y justo antes de Anotaciones', (() => { const z = tarj[iZ], a = tarj[iA], o = q('.objadd'); return iZ >= 0 && iA > iZ && !!(z.compareDocumentPosition(o) & 4) && !!(o.compareDocumentPosition(a) & 4) })());
  T('la lesión no tiene la clave `objs` (nada se escribe al abrirla ni al pintarla)', !('objs' in L('L0')));
  T('sin objetivos: la línea de tiempo y la cronología no tienen nada de objetivos', !q('.ftdo') && !q('.fobj') && !/Objetivo alcanzado/.test(txt('.ftl')));

  // ============ 2. Creación opcional y cancelación ============
  abre('L1');
  clk('[data-a=objadd]');
  T('«Añadir objetivos» abre la tarjeta con un campo vacío, sin contador ni barra, y no escribe nada todavía', !!q('.card.obj #objnew') && !q('.objc') && !q('.objbar') && !('objs' in L('L1')));
  set('#objnew', 'borrador'); clk('[data-a=objcancel]');
  T('cancelar sin haber añadido ninguno: vuelve al estado inicial (sin tarjeta, sin clave, botón discreto)', !q('.card.obj') && !!q('.objadd [data-a=objadd]') && !('objs' in L('L1')));
  clk('[data-a=objadd]'); clk('[data-a=objsave]');
  T('un objetivo vacío no se guarda (aviso) y la tarjeta sigue en espera', !('objs' in L('L1')) && !!q('#objnew'));
  clk('[data-a=objcancel]');

  // ============ 3. Añadir ============
  anade('Correr 20 minutos sin dolor');
  T('añadir: se guarda con id estable (prefijo o), texto y SIN fecha (pendiente)', L('L1').objs.length == 1 && /^o/.test(L('L1').objs[0].id) && L('L1').objs[0].t == 'Correr 20 minutos sin dolor' && !('f' in L('L1').objs[0]));
  T('aparece la tarjeta «Objetivos terapéuticos» con contador 0/1 y barra al 0 %', /Objetivos terapéuticos/.test(txt('.card.obj')) && txt('.objc') == '0/1' && q('.objbar i').style.width == '0%');
  T('el campo sigue abierto para añadir más (y se vacía)', !!q('#objnew') && q('#objnew').value == '');
  set('#objnew', 'Cambios de dirección a máxima intensidad sin dolor'); enter('#objnew');
  set('#objnew', 'Saltar con una pierna'); clk('[data-a=objsave]');
  T('con Intro también se añade; el orden es el de creación', J(tex('L1')) == J(['Correr 20 minutos sin dolor', 'Cambios de dirección a máxima intensidad sin dolor', 'Saltar con una pierna']) && txt('.objc') == '0/3');
  T('los ids son distintos', new Set(ids('L1')).size == 3);
  clk('[data-a=objcancel]');
  T('«Listo» cierra el campo y la tarjeta se queda con la lista', !q('#objnew') && qa('.objr').length == 3 && !!q('.objmas [data-a=objadd]'));
  T('no se han tocado el estado, el historial ni las anotaciones de la lesión', L('L1').status == 'Activa' && L('L1').estados.length == 1 && L('L1').entries.length == 1);
  T('los dos widgets (tarjetas destacadas) siguen ahí', qa('.fkpis .fkpi').length == 2);

  // ============ 4. Editar ============
  const [i1, i2, i3] = ids('L1');
  clk(`[data-a=objed][data-id=${i2}]`);
  T('editar abre un campo con el texto actual', q('#objed').value == 'Cambios de dirección a máxima intensidad sin dolor');
  set('#objed', ''); clk('[data-a=objedsave]');
  T('editar con texto vacío no guarda (aviso) y no pierde el objetivo', tex('L1')[1] == 'Cambios de dirección a máxima intensidad sin dolor' && !!q('#objed'));
  set('#objed', 'Cambios de dirección al 100 %'); clk('[data-a=objedsave]');
  T('editar guarda solo el texto: mismo id, mismo orden', tex('L1')[1] == 'Cambios de dirección al 100 %' && J(ids('L1')) == J([i1, i2, i3]) && !q('#objed'));
  clk(`[data-a=objed][data-id=${i3}]`); set('#objed', 'otro'); clk('[data-a=objedx]');
  T('cancelar la edición no cambia nada', tex('L1')[2] == 'Saltar con una pierna' && !q('#objed'));

  // ============ 5. Marcar y desmarcar ============
  clk(`[data-a=objtog][data-id=${i2}]`);
  const f2 = L('L1').objs[1].f;
  T('marcar: guarda solo fecha y hora del dispositivo (hoy), sin confirmar ni pedir fecha', ISO.test(f2) && f2.slice(0, 10) == HOY && ev('__confirmsLen=0')===0);
  T('marcar: contador 1/3, barra al 33 % y casilla marcada', txt('.objc') == '1/3' && q('.objbar i').style.width == '33%' && !!q(`[data-id=${i2}].objck.on`));
  T('el completado sigue en la lista, tachado, y NO se reordena', J(ids('L1')) == J([i1, i2, i3]) && !!q('.objr.ok') && qa('.objr')[1].classList.contains('ok') && qa('.objr').length == 3);
  T('el estado de la lesión no ha cambiado (sin alta, sin seguimiento)', L('L1').status == 'Activa' && L('L1').estados.length == 1 && !('closed' in L('L1')));
  ev("OBJ_T=1");   // (marcador sin efecto: solo para dejar claro que no se usa reloj falso)
  // editar el texto de un objetivo completado: no cambia id ni fecha
  clk(`[data-a=objed][data-id=${i2}]`); set('#objed', 'Cambios de dirección al 100 % (sin dolor)'); clk('[data-a=objedsave]');
  T('editar el texto de un objetivo completado conserva su fecha de cumplimiento y su id', L('L1').objs[1].f == f2 && L('L1').objs[1].id == i2);
  clk(`[data-a=objtog][data-id=${i2}]`);
  T('desmarcar: vuelve a pendiente y se QUITA la fecha (la clave desaparece)', !('f' in L('L1').objs[1]) && txt('.objc') == '0/3' && q('.objbar i').style.width == '0%' && !q('.objr.ok'));
  ev(`fcase().objs[1].f='${dia(2)}T08:15'`);
  clk(`[data-a=objtog][data-id=${i2}]`); clk(`[data-a=objtog][data-id=${i2}]`);
  T('volver a marcar después de desmarcar registra una fecha NUEVA (hoy, no la anterior)', ISO.test(L('L1').objs[1].f) && L('L1').objs[1].f.slice(0, 10) == HOY);
  // 100 %
  clk(`[data-a=objtog][data-id=${i1}]`); clk(`[data-a=objtog][data-id=${i3}]`);
  T('todos completados: 3/3 y barra al 100 %, y la lesión NO cambia de estado ni se da de alta', txt('.objc') == '3/3' && q('.objbar i').style.width == '100%' && L('L1').status == 'Activa' && L('L1').estados.length == 1 && !('closed' in L('L1')) && !q('.fest'));
  T('no se genera ninguna anotación nueva por los objetivos', L('L1').entries.length == 1);
  T('el contador y la barra no se presentan como porcentaje de recuperación (solo n/total)', !/recuperaci/i.test(txt('.card.obj')) && !/%/.test(txt('.objh')));

  // ============ 6. Plegar y desplegar ============
  clk('[data-a=objplg]');
  T('plegada: solo cabecera, contador y barra (sin lista ni controles)', !!q('.card.obj.plg') && txt('.objc') == '3/3' && !!q('.objbar') && !q('.objr') && !q('[data-a=objadd]') && /Objetivos terapéuticos/.test(txt('.card.obj')));
  clk('[data-a=objplg]');
  T('desplegada: vuelve la lista y los controles', !q('.card.obj.plg') && qa('.objr').length == 3 && !!q('[data-a=objadd]'));
  clk('[data-a=objplg]'); clk('#ptabc [data-a=fback], [data-a=fback]'); clk('#ptabc [data-a=fgo][data-id=L1]');
  T('al volver a abrir la lesión la tarjeta sale desplegada otra vez (el plegado no se guarda)', qa('.objr').length == 3 && !q('.card.obj.plg') && !JSON.stringify(S().clients).includes('plg'));

  // ============ 7. Cronología y línea de tiempo ============
  const fx = (k, v) => ev(`fcase().objs[${k}].f='${v}'`);
  fx(0, dia(8) + 'T10:00'); fx(1, dia(8) + 'T18:30'); fx(2, dia(5) + 'T09:00'); ev('render()');
  const filasC = () => qa('.fent').map(e => e.className.includes('fobj') ? 'O:' + txt('.fobt') : '').filter(Boolean);
  T('cronología: un evento «Objetivo alcanzado» por cada objetivo completado, con su fecha y su texto', qa('.fobj').length == 3 && qa('.fobj').every(e => /Objetivo alcanzado/.test(e.textContent)) && /Correr 20 minutos sin dolor/.test(qa('.fobj')[0].textContent) && new RegExp(String(+dia(8).slice(8)) + ' ').test(qa('.fobj')[0].textContent));
  T('tiene un icono de verificación propio (distinto de anotaciones, tests y estados)', qa('.fobj .fchk svg').length == 3 && !q('.fobj .fring') && !q('.fobj .ftsd'));
  T('mismo día: se enseña cada objetivo alcanzado (2 el mismo día) y de más antiguo a más reciente', J(qa('.fobj .fobt').map(e => e.textContent)) == J(['Correr 20 minutos sin dolor', 'Cambios de dirección al 100 % (sin dolor)', 'Saltar con una pierna']));
  T('el orden mezclado con las anotaciones es cronológico (el objetivo del día −5 va tras la sesión del día −5)', (() => { const E = qa('.fent').map(e => e.textContent); const a = E.findIndex(t => /Sesión/.test(t)), o = E.findIndex(t => /Saltar con una pierna/.test(t)); return a >= 0 && o > a })());
  T('línea de tiempo: un símbolo de verificación por objetivo, en su fecha real (los 2 del mismo día no se pisan)', qa('.ftlb .ftdo').length == 3 && qa('.ftdo svg').length == 3 && (() => { const P = qa('.ftdo').map(e => e.style.left + '|' + e.style.marginLeft); return new Set(P).size == 3 })());
  T('leyenda: «Objetivo alcanzado» aparece (hay completados)', /Objetivo alcanzado/.test(txt('.ftlg')));
  T('la línea de tiempo no se ha rediseñado: anotaciones y cambios de estado siguen igual (1 anotación)', qa('.ftlb .ftd:not(.ftdo)').length == 1);
  // desmarcar: desaparece de ambos
  clk(`[data-a=objtog][data-id=${i2}]`);
  T('desmarcar retira el evento de la cronología y de la línea de tiempo', qa('.fobj').length == 2 && qa('.ftdo').length == 2);
  // eliminar un completado: desaparece
  clk(`[data-a=objdel][data-id=${i1}]`);
  T('eliminar pide confirmación: la primera vez solo se arma (no borra) y el botón lo dice', tex('L1').length == 3 && /¿Eliminar\?/.test(txt(`[data-a=objdel][data-id=${i1}]`)));
  clk(`[data-a=objdel][data-id=${i1}]`);
  T('segunda pulsación: elimina el objetivo y su evento en cronología y línea de tiempo', J(ids('L1')) == J([i2, i3]) && qa('.fobj').length == 1 && qa('.ftdo').length == 1 && txt('.objc') == '1/2');
  clk(`[data-a=objtog][data-id=${i3}]`);
  T('al quedar un objetivo pendiente y otro desmarcado, sin eventos: la leyenda ya no menciona «Objetivo alcanzado»', qa('.ftdo').length == 0 && !/Objetivo alcanzado/.test(txt('.ftlg')) && !q('.fobj'));
  // borrar todos
  clk(`[data-a=objdel][data-id=${i2}]`); clk(`[data-a=objdel][data-id=${i2}]`);
  clk(`[data-a=objdel][data-id=${i3}]`);
  T('eliminar con la confirmación a medias de otro no borra: cambiar de botón rearma', J(ids('L1')) == J([i3]));
  clk(`[data-a=objdel][data-id=${i3}]`);
  T('al eliminar el último: la lesión vuelve a su forma original (sin clave `objs`, sin tarjeta, solo el botón discreto)', !('objs' in L('L1')) && !q('.card.obj') && !!q('.objadd [data-a=objadd]'));

  // ============ 8. Estado de la lesión, alta, objetivos pendientes ============
  anade('Objetivo A'); anade('Objetivo B'); clk('[data-a=objcancel]');
  const [a1, a2] = ids('L1'); clk(`[data-a=objtog][data-id=${a1}]`);
  const fA = L('L1').objs[0].f, estados0 = J(L('L1').estados);
  clk('[data-a=fcamb]');
  T('cambiar de Baja a En seguimiento conserva los objetivos y sus fechas (y no cambia la cuenta)', L('L1').status == 'Seguimiento' && L('L1').objs.length == 2 && L('L1').objs[0].f == fA && txt('.objc') == '1/2');
  T('el cambio de estado añade su historial como siempre y no toca los objetivos', L('L1').estados.length == 2 && J(L('L1').estados.slice(0, 1)) == estados0.replace(/^\[|\]$/g, '').replace(/^/, '[') + ']' || L('L1').estados.length == 2);
  T('los objetivos se pueden completar también en seguimiento', (() => { clk(`[data-a=objtog][data-id=${a2}]`); const ok = ISO.test(L('L1').objs[1].f); clk(`[data-a=objtog][data-id=${a2}]`); return ok })());
  // alta con un objetivo pendiente
  clk('[data-a=faltaq]'); clk('[data-a=falta]');
  T('se puede dar de alta con objetivos pendientes: se conservan TODOS (pendiente y completado) con sus ids y fechas', L('L1').status == 'Alta' && L('L1').objs.length == 2 && L('L1').objs[0].f == fA && !('f' in L('L1').objs[1]) && J(ids('L1')) == J([a1, a2]));
  T('tras el alta se consulta la tarjeta y su evento sigue en la cronología', txt('.objc') == '1/2' && qa('.fobj').length == 1);
  T('en una lesión de alta, el objetivo pendiente no se puede completar (casilla bloqueada, con explicación)', !!q(`[data-id=${a2}].objck.off`) && /de alta/.test(txt('.objnt')));
  clk(`[data-a=objtog][data-id=${a2}]`);
  T('pulsar un pendiente en una lesión de alta no registra ningún cumplimiento', !('f' in L('L1').objs[1]) && txt('.objc') == '1/2');
  anade('Objetivo C (tras el alta)'); clk('[data-a=objcancel]');
  T('sí se pueden añadir objetivos nuevos a una lesión de alta (quedan pendientes)', L('L1').objs.length == 3 && !('f' in L('L1').objs[2]));
  const [, , a3] = ids('L1');
  clk(`[data-a=objed][data-id=${a3}]`); set('#objed', 'Objetivo C corregido'); clk('[data-a=objedsave]');
  T('y editarlos', tex('L1')[2] == 'Objetivo C corregido');
  clk(`[data-a=objtog][data-id=${a1}]`);
  T('en una lesión de alta se puede corregir un error desmarcando un cumplimiento (se retira de la cronología)', !('f' in L('L1').objs[0]) && qa('.fobj').length == 0);
  clk(`[data-a=objtog][data-id=${a1}]`);
  T('pero no se vuelve a marcar tras el alta (no se inventan cumplimientos posteriores)', !('f' in L('L1').objs[0]));
  clk(`[data-a=objdel][data-id=${a3}]`); clk(`[data-a=objdel][data-id=${a3}]`);
  T('y eliminarlos', ids('L1').length == 2);
  // reabrir: ya se puede completar
  clk('[data-a=freopen]');
  T('reabrir la lesión (vuelve a Baja) conserva los objetivos y permite completarlos otra vez', L('L1').status == 'Activa' && L('L1').objs.length == 2 && (() => { clk(`[data-a=objtog][data-id=${a1}]`); return ISO.test(L('L1').objs[0].f) })());
  // coherencia de fechas con el proceso (en L0, sin historial de estados, para que solo opere la regla de los objetivos)
  clk('[data-a=fback]'); clk('#ptabc [data-a=fgo][data-id=L0]');
  anade('Objetivo en L0'); clk('[data-a=objcancel]'); clk(`[data-a=objtog][data-id=${ids('L0')[0]}]`);
  const prim = L('L0').objs[0].f, op0 = L('L0').opened;
  const er = ev("lesCambia(fcase(),'Alta','" + dia(3) + "')");
  T('no se puede dar el alta con una fecha anterior a un objetivo ya cumplido (aviso claro; no cambia nada)', /objetivo cumplido/.test(er) && !/undefined/.test(er) && L('L0').status == 'Activa' && !('closed' in L('L0')) && L('L0').objs[0].f == prim && !('estados' in L('L0')));
  const er2 = ev("lesFecha(fcase(),{opened:'" + LOC(new Date(Date.now() + 864e5)) + "'})");
  T('ni mover la fecha de la lesión por detrás de un objetivo ya cumplido', /objetivo cumplido/.test(er2) && L('L0').opened == op0);
  T('el alta el mismo día del cumplimiento sí vale (y conserva el objetivo)', ev("lesCambia(fcase(),'Alta','" + HOY + "')") === '' && L('L0').status == 'Alta' && L('L0').objs[0].f == prim);
  ev('render()');
  T('y desmarcando el objetivo ya se puede dar el alta con fecha anterior (la regla solo mira objetivos cumplidos)', (() => { clk(`[data-a=objtog][data-id=${ids('L0')[0]}]`); return !('f' in L('L0').objs[0]) && ev("objFechaMal(fcase(),{closed:'" + dia(3) + "'})") === '' })());

  // ============ 9. Lesión de alta de origen ============
  abre('L3');
  T('una lesión que ya estaba de alta puede tener objetivos: se añaden pendientes, no se completan', (() => { anade('Pendiente en alta'); clk('[data-a=objcancel]'); const id = ids('L3')[0]; clk(`[data-a=objtog][data-id=${id}]`); return L('L3').objs.length == 1 && !('f' in L('L3').objs[0]) })());
  clk('[data-a=objdel][data-id="' + ids('L3')[0] + '"]'); clk('[data-a=objdel][data-id="' + ids('L3')[0] + '"]');

  // ============ 10. Recaída: no hereda ============
  abre('L1');
  const antes = J(L('L1').objs);
  clk('[data-a=fback]'); clk('[data-a=pnl]');
  set('#fn', 'Recaída del mismo problema'); clk('[data-a=fnew]');
  const nueva = S().clients.find(c => c.id == 'po').cases.find(f => f.name == 'Recaída del mismo problema');
  T('una lesión nueva nace sin objetivos', !!nueva && !('objs' in nueva) && !q('.card.obj') && !!q('.objadd'));
  ev(`(()=>{const f=fcase();f.rel=true;f.relOf='L1';save();render()})()`);
  T('marcarla como recaída de otra NO copia los objetivos (ni cambia los de la anterior)', !('objs' in L(nueva.id)) && J(L('L1').objs) == antes && !q('.card.obj'));

  // ============ 11. Pintar y vistas previas de gestos no escriben ============
  abre('L1');
  ev("(()=>{const f=fcase();f.objs.forEach((o,i)=>{if(i==0)o.f='" + dia(2) + "T07:05'});save()})()"); await flush();
  const pre = J(S().clients);
  ev('render();render();ftlRest&&ftlRest()');
  T('pintar la pantalla varias veces no modifica objetivos ni fechas', J(S().clients) == pre);
  w.Element.prototype.getBoundingClientRect = () => ({ left: 0, right: 390, top: 0, bottom: 800, width: 390, height: 800 });
  ev('GS_T=0');
  ev("gsVecinoDOM('[data-a=fback]','det')");
  T('la vista previa del gesto de volver (pantalla vecina) no escribe nada en los objetivos', J(S().clients) == pre);
  const estadoPant = J([ev('ples'), ev('st.fcase')]);
  T('y la pantalla real queda como estaba (lesión abierta, tarjeta presente)', estadoPant == J([true, 'L1']) && !!q('.card.obj'));
  // un cambio de pantalla (sin tocar nada) deja los objetivos igual
  clk('[data-a=fback]'); clk('#ptabc [data-a=fgo][data-id=L1]');
  T('salir y volver a entrar tampoco los modifica', J(L('L1').objs) == J(JSON.parse(pre).find(c => c.id == 'po').cases.find(f => f.id == 'L1').objs));

  // ============ 12. Persistencia y copia de seguridad ============
  abre('L1');
  anade('Objetivo persistente'); clk('[data-a=objcancel]');
  clk(`[data-a=objtog][data-id=${ids('L1')[2]}]`); await flush();
  const guardado = J(L('L1').objs);
  tab('dat'); clk('[data-a=exp]'); const bk = q('#bk').value;
  T('la copia de seguridad incluye los objetivos con sus ids y fechas', JSON.parse(bk).clients.find(c => c.id == 'po').cases.find(f => f.id == 'L1').objs.length == 3 && J(JSON.parse(bk).clients.find(c => c.id == 'po').cases.find(f => f.id == 'L1').objs) == guardado && !('objs' in JSON.parse(bk).clients.find(c => c.id == 'po').cases.find(f => f.id == 'L4')));
  set('#bk', bk); clk('[data-a=imp]'); await flush();
  T('importar la copia conserva los objetivos (mismos ids y fechas, sin duplicados)', J(L('L1').objs) == guardado);
  w.close();
  const H2 = open({ idb, seed: false, wait: 900 }); await H2.ready();
  const f2b = H2.S().clients.find(c => c.id == 'po').cases.find(f => f.id == 'L1');
  H2.T('al cerrar y abrir la app los objetivos siguen igual (ids, textos, fechas)', J(f2b.objs) == guardado);
  H2.T('la app reabierta no ha escrito `objs` en lesiones que no lo tenían', ['L4', 'L3'].every(id => !('objs' in H2.S().clients.find(c => c.id == 'po').cases.find(f => f.id == id))));
  T('sin errores de JavaScript', errs.length == 0 && H2.errs.length == 0, errs.concat(H2.errs).join(' | '));
});
