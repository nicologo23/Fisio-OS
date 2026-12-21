// Bloques de ejercicios (PR 1 de «Ejercicio», 21/12/2026): lógica (04c), editor (04d), copias y asignaciones, normalización, textos, persistencia y compatibilidad.
// Datos FICTICIOS. Ver docs/ejercicio-diseno.md.
const { IDBFactory } = require('fake-indexeddb');
const { open } = require('./lib.js');
const idb = new IDBFactory();
const H = open({ jspdf: true, idb });
H.run(async ({ w, d, clk, set, tab, T, S, flush }) => {
  const ev = code => w.eval(code), J = JSON.stringify;
  const ids = ev('all().filter(e=>!isoOf(e)).slice(0,6).map(e=>e.id)'), iso = ev('all().find(e=>isoOf(e)).id');
  const it0 = (e, o) => Object.assign({ e, sets: 3, reps: '10', hold: 30, rest: 90, load: '', note: '' }, o || {});
  const nueva = () => ev(`(()=>{const r={id:'rb'+Math.random().toString(36).slice(2,6),name:'x',items:[]};st.routines.push(r);return r})()`);

  // ---- 1) Rutinas antiguas (sin bloques): idénticas antes y después de guardar, recargar y normalizar ----
  const viejas = [{ id: 'rv1', name: 'Antigua', items: [it0(ids[0], { load: '50 kg' }), it0(ids[1], { note: 'lento' }), it0(iso, { hold: 45 })] }];
  ev(`st.routines.push(...${J(viejas)});save();render()`); await flush();
  const antes = J(S().routines.find(r => r.id == 'rv1'));
  T('rutina antigua: la normalización no cambia nada (0 contenedores modificados)', ev('blNormalizaTodo()') == 0 && J(S().routines.find(r => r.id == 'rv1')) == antes);
  T('rutina antigua: sin claves nuevas (ni blocks ni b ni p)', !('blocks' in S().routines.find(r => r.id == 'rv1')) && S().routines.find(r => r.id == 'rv1').items.every(i => !('b' in i) && !('p' in i)));
  tab('rut'); ev(`st.active='rv1'`); tab('rut');
  T('rutina sin bloques: tarjetas compactas, sin cabecera de bloque, numeradas 1. 2. 3.', d.querySelectorAll('#app .bli').length == 3 && d.querySelectorAll('#app .blk').length == 0 && /^1\./.test(d.querySelector('#app .bli .bli-t b').textContent.trim()));
  T('rutina sin bloques: el ejercicio de isométrico muestra Segundos y no Reps; el normal al revés', !!d.querySelector('#app .bli[data-bi="2"] [data-campo=hold]') && !d.querySelector('#app .bli[data-bi="2"] [data-campo=reps]') && !!d.querySelector('#app .bli[data-bi="0"] [data-campo=reps]') && !d.querySelector('#app .bli[data-bi="0"] [data-campo=hold]'));
  T('al pulsar el resumen se despliega la edición completa y se pliega otra vez', (clk('#app .bli[data-bi="0"] [data-a=bltog]'), !d.querySelector('#app .bli[data-bi="0"] .bli-b').hidden) && (clk('#app .bli[data-bi="0"] [data-a=bltog]'), d.querySelector('#app .bli[data-bi="0"] .bli-b').hidden));
  T('desplegar/plegar no cambia datos', J(S().routines.find(r => r.id == 'rv1')) == antes);

  // ---- 2) Crear, renombrar, ordenar bloques; numeración A1, A2, B1 ----
  const R = nueva(); const rid = R.id;
  const run = c => ev(`(()=>{const r=st.routines.find(x=>x.id=='${rid}');${c}})()`);
  run(`${[0, 1, 2, 3].map(k => `blAnade(r,${J(ids[k])},'')`).join(';')}`);
  T('sin bloques: ejercicios 1..4 en orden', run('return blNums(r).join(",")') == '1,2,3,4');
  run(`const a=blNuevoBloque(r),b=blNuevoBloque(r);a.name='Activación';blMueve(r,0,a.id);blMueve(r,0,a.id);blMueve(r,0,b.id)`);
  T('agrupar sin volver a añadir: 4 ejercicios en total, ninguno duplicado ni perdido', run('return r.items.length') == 4 && run('return new Set(r.items.map(i=>i.e)).size') == 4);
  T('numeración: sin bloque 1, bloque A → A1 A2, bloque B → B1; letras automáticas', run('return blNums(r).join(",")') == '1,A1,A2,B1');
  T('los ejercicios sin bloque quedan SIEMPRE los primeros', run('return blOrdenOk(r)') && !run('return r.items[0].b'));
  T('nombre del bloque opcional: A con nombre, B sin él', run('const s=blSecciones(r).filter(x=>x.bk);return s[0].nombre=="Activación"&&!s[1].nombre&&s[0].letra=="A"&&s[1].letra=="B"'));
  run('blPasoBloque(r,r.blocks[0].id,1)');
  T('reordenar bloques: las letras siguen el orden (la letra se calcula, no se guarda)', run('const s=blSecciones(r).filter(x=>x.bk);return s[0].nombre==""&&s[1].nombre=="Activación"&&s[1].letra=="B"') && !run('return "letra" in r.blocks[0]'));
  T('reordenar bloques no pierde ni duplica ejercicios', run('return r.items.length')==4);

  // ---- 3) Herencia por campos, personalización y 0 explícito ----
  const R2 = nueva(), r2 = R2.id, run2 = c => ev(`(()=>{const r=st.routines.find(x=>x.id=='${r2}');${c}})()`);
  run2(`const b=blNuevoBloque(r);${[0, 1, 2].map(k => `blAnade(r,${J(ids[k])},b.id)`).join(';')};blAnade(r,${J(iso)},b.id)`);
  const bloq = '(r.blocks[0])';
  T('bloque sin valores generales: los ejercicios nuevos llevan los valores de siempre (3×10, 90 s)', run2('const i=r.items[0];return i.sets==3&&i.reps=="10"&&i.rest==90'));
  run2(`blFijaGeneral(r,${bloq},'sets','3',false);blEdita(r,r.items[1],'sets','5')`);
  T('definir un valor general igual al que ya tienen los ejercicios: todos lo heredan; el que se cambia a mano queda personalizado', run2('return r.items[1].sets=="5"&&r.items[1].p.includes("sets")&&!r.items[0].p&&!r.items[2].p'));
  run2(`blFijaGeneral(r,${bloq},'sets','6',false)`);
  T('cambiar el valor general actualiza solo a los que lo heredan', run2('return r.items[0].sets=="6"&&r.items[2].sets=="6"&&r.items[1].sets==5'));
  run2(`blEdita(r,r.items[0],'sets','2')`);
  T('editar un ejercicio a un valor distinto lo marca como personalizado (sin tocar a los demás)', run2('return r.items[0].sets=="2"&&r.items[0].p.includes("sets")&&r.items[2].sets=="6"'));
  run2(`blEdita(r,r.items[0],'sets','6')`);
  T('escribir un valor igual al del bloque lo vuelve a heredar', run2('return !r.items[0].p'));
  run2(`blRestablece(r,r.items[1],'sets')`);
  T('«restablecer» devuelve el campo al valor del bloque', run2('return r.items[1].sets=="6"&&!r.items[1].p'));
  run2(`blFijaGeneral(r,${bloq},'rest','0',true)`);
  T('descanso 0 s es un valor definido (no «sin definir») y se hereda', run2('const b=r.blocks[0];return blDefine(b,"rest")&&r.items.every(i=>i.rest=="0")&&blEfectivo(r,r.items[0]).rest=="0"'));
  run2(`blFijaGeneral(r,${bloq},'rest','',false)`);
  T('quitar el valor general no borra los valores de los ejercicios', run2('return !blDefine(r.blocks[0],"rest")&&r.items.every(i=>i.rest=="0")'));
  run2(`blFijaGeneral(r,${bloq},'reps','12',true);blFijaGeneral(r,${bloq},'hold','40',true)`);
  T('compatibilidad: las repeticiones generales no pasan al isométrico ni los segundos al normal', run2('const iso=r.items[3],n=r.items[0];return n.reps=="12"&&n.hold==30&&iso.hold=="40"&&iso.reps=="10"'));
  run2(`blFijaGeneral(r,${bloq},'load','20 kg',true);blEdita(r,r.items[2],'load','')`);
  T('carga vacía en un ejercicio con carga general = personalizada (vacío ≠ sin definir)', run2('return r.items[2].p.includes("load")&&r.items[2].load===""&&r.items[0].load=="20 kg"'));

  const R2b = nueva(), r2b = R2b.id, run2b = c => ev(`(()=>{const r=st.routines.find(x=>x.id=='${r2b}');${c}})()`);
  run2b(`const b=blNuevoBloque(r);blAnade(r,${J(ids[0])},b.id);blAnade(r,${J(ids[1])},b.id);r.items[1].sets=5;blFijaGeneral(r,b,'sets','4',false)`);
  T('primera definición con ejercicios distintos y «cada uno conserva el suyo»: todos quedan personalizados y no se cambia ningún valor', run2b('return r.items[0].sets==3&&r.items[1].sets==5&&r.items.every(i=>i.p.includes("sets"))'));
  run2b(`blFijaGeneral(r,r.blocks[0],'sets','',false);blFijaGeneral(r,r.blocks[0],'sets','4',true)`);
  T('primera definición «aplicar a todos»: todos pasan al valor general y lo heredan', run2b('return r.items.every(i=>i.sets=="4"&&!i.p)'));

  // Regresión PR #69: un ejercicio personalizado que coincide con el valor general NO vuelve a heredar solo
  const R2c = nueva(), r2c = R2c.id, run2c = c => ev(`(()=>{const r=st.routines.find(x=>x.id=='${r2c}');${c}})()`);
  run2c(`const b=blNuevoBloque(r);blAnade(r,${J(ids[0])},b.id);blAnade(r,${J(ids[1])},b.id);blFijaGeneral(r,b,'sets','3',false);blEdita(r,r.items[0],'sets','4');blFijaGeneral(r,b,'sets','4',false)`);
  T('bloque a 3, ejercicio personalizado a 4, bloque a 4: el ejercicio sigue personalizado', run2c('return r.items[0].p.includes("sets")&&r.items[0].sets=="4"&&r.items[1].sets=="4"&&!r.items[1].p'));
  run2c(`blFijaGeneral(r,r.blocks[0],'sets','5',false)`);
  T('…y al pasar el bloque a 5 conserva sus 4 series (y el que heredaba pasa a 5)', run2c('return r.items[0].sets=="4"&&r.items[0].p.includes("sets")&&r.items[1].sets=="5"'));
  run2c(`blRestablece(r,r.items[0],'sets')`);
  T('solo «restablecer» devuelve el ejercicio a la herencia', run2c('return r.items[0].sets=="5"&&!r.items[0].p'));
  run2c(`blEdita(r,r.items[0],'sets','2');blFijaGeneral(r,r.blocks[0],'sets','2',false);blAplicaTodos(r,r.blocks[0])`);
  T('«aplicar a todos» también devuelve los personalizados a la herencia', run2c('return r.items.every(i=>i.sets=="2"&&!i.p)'));
  // Regresión PR #69: el resumen de un circuito distingue «series por defecto» de las rondas reales
  run2c(`const b=r.blocks[0];b.modo='cir';b.def.sets='9';r.items[0].sets=3;r.items[1].sets=2;r.items[0].p=['sets'];r.items[1].p=['sets']`);
  const sub = ev(`(()=>{const r=st.routines.find(x=>x.id=='${r2c}');const s=blSecciones(r).find(x=>x.bk);return {rondas:s.rondas,resumen:s.resumen,sub:blSubTxt(s,false),tit:blTitulo(s),lin:exLines(r),lec:blLectura(r)}})()`);
  T('circuito con 9 series por defecto y ejercicios de 3 y 2 series: rondas reales = 3 (no 9) en título, subtítulo, texto y lectura', sub.rondas == 3 && /3 rondas/.test(sub.tit) && /3 rondas/.test(sub.sub) && !/9 rondas/.test(sub.tit + sub.sub + sub.lin + sub.lec) && /9 series por defecto/.test(sub.resumen) && /3 rondas/.test(sub.lin));
  tab('rut'); ev(`st.active='${r2c}'`); tab('rut');
  T('pantalla de Rutinas: el subtítulo del circuito muestra 3 rondas y no 9', /3 rondas/.test(d.querySelector('#app .blk-x small').textContent) && !/9 rondas/.test(d.querySelector('#app').textContent));

  // ---- 4) Mover entre bloques / fuera: la prescripción efectiva no cambia ----
  const R3 = nueva(), r3 = R3.id, run3 = c => ev(`(()=>{const r=st.routines.find(x=>x.id=='${r3}');${c}})()`);
  run3(`const a=blNuevoBloque(r),b=blNuevoBloque(r);blFijaGeneral(r,a,'sets','4',false);blFijaGeneral(r,b,'sets','2',false);blAnade(r,${J(ids[0])},a.id);blAnade(r,${J(ids[1])},a.id);r.items[1].reps='7'`);
  const ef0 = run3('return J(blEfectivo(r,r.items[1]))'.replace('J(', 'JSON.stringify('));
  run3('blMueve(r,1,r.blocks[1].id)');
  const mv = run3('return r.items.find(i=>i.reps=="7")');
  T('mover a otro bloque conserva TODA la prescripción efectiva (lo distinto queda como personalizado)', run3('const i=r.items.find(i=>i.reps=="7");return i.sets=="4"&&i.p.includes("sets")&&i.b==r.blocks[1].id') && run3('return JSON.stringify(blEfectivo(r,r.items.find(i=>i.reps=="7")))') == ef0);
  run3('blMueve(r,r.items.findIndex(i=>i.reps=="7"),"")');
  T('sacar un ejercicio del bloque conserva sus valores y queda sin b ni p', run3('const i=r.items.find(i=>i.reps=="7");return i.sets=="4"&&!("b" in i)&&!("p" in i)&&blOrdenOk(r)') && run3('return r.items.length')==2);
  T('mover ↑ ↓ dentro del bloque no cruza de bloque', run3('const g=blGrupos(r);return blPaso(r,0,-1)===false') );

  // ---- 5) Eliminar bloque: conservar o borrar contenido ----
  const R4 = nueva(), r4 = R4.id, run4 = c => ev(`(()=>{const r=st.routines.find(x=>x.id=='${r4}');${c}})()`);
  run4(`const a=blNuevoBloque(r);blFijaGeneral(r,a,'sets','4',false);blAnade(r,${J(ids[0])},a.id);blAnade(r,${J(ids[1])},a.id);r.items[0].load='5 kg'`);
  run4('blQuitaBloque(r,r.blocks[0].id,true)');
  T('quitar bloque conservando ejercicios: siguen todos, con sus valores efectivos y sin clave blocks', run4('return r.items.length')==2 && run4('return !("blocks" in r)&&r.items.every(i=>i.sets=="4"&&!i.b&&!i.p)'));
  run4(`const a=blNuevoBloque(r);blMueve(r,0,a.id)`); run4('blQuitaBloque(r,r.blocks[0].id,false)');
  T('eliminar bloque con su contenido: solo desaparecen los ejercicios de ese bloque', run4('return r.items.length')==1);

  // ---- 6) Circuito: rondas = mayor número de series; no se igualan; descanso entre rondas ----
  const R5 = nueva(), r5 = R5.id, run5 = c => ev(`(()=>{const r=st.routines.find(x=>x.id=='${r5}');${c}})()`);
  run5(`const b=blNuevoBloque(r);b.modo='cir';blAnade(r,${J(ids[0])},b.id);blAnade(r,${J(ids[1])},b.id);blAnade(r,${J(ids[2])},b.id);r.items[0].sets=3;r.items[1].sets=2;r.items[2].sets=3;b.restR='60'`);
  T('circuito: rondas = mayor número de series (3), sin igualar las series', run5('return blRondas(r,r.blocks[0])')==3 && run5('return r.items.map(i=>i.sets).join()')=='3,2,3');
  T('circuito: el ejercicio con menos series no aparece en las rondas sobrantes', run5('const p=blPlanRondas(r,r.blocks[0]);return p.length==3&&p[0].length==3&&p[1].length==3&&p[2].length==2'));
  T('circuito: descanso entre rondas es del bloque y distinto del descanso del ejercicio', run5('return r.blocks[0].restR=="60"&&r.items[0].rest==90'));
  run5(`blFijaGeneral(r,r.blocks[0],'sets','3',false)`);
  T('circuito con series generales: personalizar un ejercicio sigue funcionando', run5(`blEdita(r,r.items[1],'sets','1');return r.items[1].p.includes('sets')&&blRondas(r,r.blocks[0])==3`));

  // ---- 7) Copias y asignaciones: profundas, con bloques, independientes ----
  const orig = run5('return JSON.parse(JSON.stringify(r))');
  ev(`st.clients.push({id:'kc',name:'Paciente C',notes:'',cases:[],plans:[],weeks:[]});save()`);
  const c1 = ev(`(()=>{const r=st.routines.find(x=>x.id=='${r5}');const c=st.clients.find(x=>x.id=='kc');c.plans.unshift(Object.assign({id:uid('p'),date:today(),name:r.name,note:''},blCopia(r)));return c.plans[0]})()`);
  T('asignar rutina con bloques: el plan lleva blocks, b y p y los mismos ejercicios', !!c1.blocks && c1.items.length == 3 && c1.items.every(i => i.b) && J(c1.blocks) == J(orig.blocks));
  run5(`r.blocks[0].name='CAMBIADO';r.items[0].load='99 kg'`);
  T('independencia: cambiar el original NO cambia el plan ya asignado', ev(`st.clients.find(x=>x.id=='kc').plans[0].blocks[0].name`) != 'CAMBIADO' && ev(`st.clients.find(x=>x.id=='kc').plans[0].items[0].load`) != '99 kg');
  ev(`st.clients.find(x=>x.id=='kc').plans[0].items[1].load='1 kg'`);
  T('independencia: cambiar el plan asignado NO cambia la rutina', run5('return r.items[1].load')!='1 kg');
  const ws = ev(`(()=>{const r=st.routines.find(x=>x.id=='${r5}');st.week={0:r.id};const s=D.map((d,i)=>{const r=st.routines.find(x=>x.id===st.week[i]);return Object.assign({day:d,name:r?r.name:''},blCopia(r||{items:[]}))});return JSON.parse(JSON.stringify(s))})()`);
  T('plan semanal (copia de la semana): el día lleva bloques copiados en profundidad', ws.length == 7 && !!ws[0].blocks && ws[0].items.length == 3 && !ws[1].blocks && ws[1].items.length == 0 && ws[0].blocks !== undefined);
  T('copiar un plan a Rutinas: con bloques y sin compartir objetos', ev(`(()=>{const p=st.clients.find(x=>x.id=='kc').plans[0];const x=Object.assign({id:'rx',name:'c'},blCopia(p));return x.blocks!==p.blocks&&x.items[0]!==p.items[0]&&x.blocks.length==p.blocks.length})()`));
  T('comparación por contenido incluye la estructura de bloques', ev(`(()=>{const a={items:[{e:'1'}],blocks:[{id:'b1'}]},b={items:[{e:'1'}]};return blFirma(a)!=blFirma(b)&&blFirma(b)==blFirma({items:[{e:'1'}]})})()`));

  // ---- 8) Normalización tolerante ----
  const n1 = ev(`(()=>{const c={items:[{e:'a',sets:4,b:'b1'},{e:'b',sets:3},{e:'c',sets:9,b:'zzz'}],blocks:[{id:'b1',name:'',modo:'sec',def:{sets:'4'}},{id:'b1'}]};const ch=blNormaliza(c);return JSON.parse(JSON.stringify({ch,c}))})()`);
  T('normalizar: bloques duplicados se limpian, el huérfano pasa a «sin bloque» tratado como tal y no se pierde ningún ejercicio', n1.ch && n1.c.items.length == 3 && n1.c.blocks.length == 1 && n1.c.items[0].e == 'b');
  const n2 = ev(`(()=>{const c={items:[{e:'a',sets:'7',b:'b1'}],blocks:[{id:'b1',modo:'sec',def:{sets:'4'}}]};blNormaliza(c);return JSON.parse(JSON.stringify(c))})()`);
  T('normalizar: un valor cambiado por una versión antigua se conserva y se marca como personalizado (no se sobrescribe)', n2.items[0].sets == '7' && n2.items[0].p.includes('sets'));
  T('normalizar es idempotente', ev(`(()=>{const c={items:[{e:'a',sets:'7',b:'b1'},{e:'z'}],blocks:[{id:'b1',modo:'sec',def:{sets:'4'}}]};blNormaliza(c);const s=JSON.stringify(c);const ch=blNormaliza(c);return !ch&&JSON.stringify(c)==s})()`));
  T('p corrupta (no es lista) no rompe nada', ev(`(()=>{const c={items:[{e:'a',b:'b1',p:'sets'}],blocks:[{id:'b1',modo:'sec',def:{}}]};blNormaliza(c);return Array.isArray(c.items)&&c.items.length==1})()`));

  // ---- 9) Editor en pantalla (Rutinas): crear bloque, ajustes, mover, quitar con confirmación ----
  ev(`st.active='${rid}';save()`); tab('rut');
  T('Rutinas: cabeceras de bloque con letra y nombre, y botón «Añadir bloque»', d.querySelectorAll('#app .blk').length == 2 && !!d.querySelector('#app [data-a=blnew]') && /Activación/.test(d.querySelector('#app').textContent));
  clk('#app [data-a=blnew]');
  T('«Añadir bloque» crea un bloque nuevo (C) con sus ajustes abiertos', d.querySelectorAll('#app .blk').length == 3 && !!d.querySelector('#app .blk-set'));
  const bid = ev(`st.routines.find(x=>x.id=='${rid}').blocks[2].id`);
  set(`#app [data-bl=nom][data-b="${bid}"]`, 'Final');
  T('el nombre del bloque se guarda al escribir', ev(`st.routines.find(x=>x.id=='${rid}').blocks[2].name`) == 'Final');
  clk(`#app [data-a=blmodo][data-v=cir][data-b="${bid}"]`);
  T('cambiar el modo a Circuito', ev(`st.routines.find(x=>x.id=='${rid}').blocks[2].modo`) == 'cir');
  const nItems = () => ev(`st.routines.find(x=>x.id=='${rid}').items.length`);
  const sel = d.querySelector('#app .bli[data-bi="0"] select[data-bl=mv]'); sel.value = bid; sel.dispatchEvent(new w.Event('change', { bubbles: true }));
  T('«Mover a» cambia de bloque sin perder ejercicios', nItems() == 4 && ev(`st.routines.find(x=>x.id=='${rid}').items.filter(i=>i.b=='${bid}').length`) == 1);
  w.__confirms.length = 0; w.__ok = false; clk(`#app [data-a=blmenu][data-b="${bid}"]`); clk(`#app [data-a=bldelx][data-b="${bid}"]`);
  T('eliminar bloque con contenido pide confirmación y, si se cancela, no cambia nada', w.__confirms.length == 1 && nItems() == 4 && ev(`st.routines.find(x=>x.id=='${rid}').blocks.length`) == 3);
  w.__ok = true; clk(`#app [data-a=bldelk][data-b="${bid}"]`);
  T('quitar bloque conservando ejercicios: siguen los 4 ejercicios', nItems() == 4 && ev(`st.routines.find(x=>x.id=='${rid}').blocks.length`) == 2);
  clk(`#app [data-a=blfold]`);
  T('plegar un bloque es solo visual: el contenido sigue en los datos', d.querySelector('#app .blk').classList.contains('plegado') && nItems() == 4);
  clk(`#app [data-a=blfold]`);

  { const x0 = J(S()); tab('rut'); tab('hoy'); tab('rut'); ev('render();render()'); T('pintar y cambiar de pestaña con bloques (también lo que hace la vista previa de los gestos) no cambia ningún dato', J(S()) == x0); }

  // ---- 10) Biblioteca: «Rutina» añade fuera de los bloques (el destino por bloque lo da el selector integrado: tests/selector.js) ----
  ev(`(()=>{const r=st.routines.find(x=>x.id=='${rid}');blAnade(r,${J(ids[5])},r.blocks[0].id)})()`);
  T('añadir con blAnade a un bloque: entra en ese bloque y respeta el orden', ev(`(()=>{const r=st.routines.find(x=>x.id=='${rid}');const i=r.items.find(x=>x.e==${J(ids[5])});return i&&i.b==r.blocks[0].id&&blOrdenOk(r)})()`));
  ev(`addToR(${J(ids[4])})`);
  T('desde la Biblioteca se añade fuera de los bloques', ev(`(()=>{const r=st.routines.find(x=>x.id=='${rid}');const i=r.items.find(x=>x.e==${J(ids[4])});return i&&!i.b&&r.items.indexOf(i)<r.items.findIndex(x=>x.b)})()`));

  // ---- 11) Textos, PDF, Progreso, Informes ----
  const txt = ev(`exLines(st.routines.find(x=>x.id=='${rid}'))`);
  T('texto de la rutina: representa los bloques y conserva todos los ejercicios', /A/.test(txt) && /A1/.test(txt) && txt.split('\n').filter(l => / — /.test(l)).length >= 6);
  T('texto de una rutina sin bloques: la lista numerada de siempre', ev(`exLines(st.routines.find(x=>x.id=='rv1'))`).split('\n')[0].startsWith('1. '));
  T('lectura de solo lectura: sin bloques es la <ol> de siempre', /<ol>/.test(ev(`blLectura(st.routines.find(x=>x.id=='rv1'))`)) && !/blr/.test(ev(`blLectura(st.routines.find(x=>x.id=='rv1'))`)));
  T('lectura con bloques: cabeceras A/B', /class="blr"/.test(ev(`blLectura(st.routines.find(x=>x.id=='${rid}'))`)));
  const pl = ev(`(()=>{const c=st.clients.find(x=>x.id=='kc');return typeof prCarga=='function'?c.plans[0].items.map(i=>prCarga(i.load)):[]})()`);
  T('Progreso sigue leyendo las cargas materializadas de un plan con bloques', Array.isArray(pl));
  const pdf = await ev(`(async()=>{PDFX.png=async()=>'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';const c=st.clients.find(x=>x.id=='kc'),r=st.routines.find(x=>x.id=='${rid}');c.plans.unshift(Object.assign({id:'ppdf',date:today(),name:'PDF bloques',note:''},blCopia(r)));const doc=await buildPDF(specPlan(c,c.plans[0]));const t=doc.output('arraybuffer').byteLength;const sp=specPlan(c,c.plans[0]);return {t,n:sp.sections[0].items.length}})()`);
  T('PDF de entrenamiento con bloques: se genera y recibe todos los ejercicios del plan', pdf.t > 1500 && pdf.n == 6);
  const pdf0 = await ev(`(async()=>{const c=st.clients.find(x=>x.id=='ka')||st.clients[0];const p={id:'pp0',date:today(),name:'Sin bloques',note:'',items:st.routines.find(x=>x.id=='rv1').items};const doc=await buildPDF(specPlan(c,p));return doc.output('arraybuffer').byteLength})()`);
  T('PDF de una rutina sin bloques: igual que siempre (se genera)', pdf0 > 1500);

  const ii = ev(`(()=>{const p=st.clients.find(x=>x.id=='kc').plans.find(x=>x.id=='ppdf');return JSON.parse(JSON.stringify(infiItems(p)))})()`), i0 = ev(`JSON.parse(JSON.stringify(infiItems(st.routines.find(x=>x.id=='rv1'))))`);
  T('Informes: con bloques cada ejercicio lleva su número y el primero de cada bloque su cabecera (todo lo prescrito se conserva)', ii.length == 6 && ii.every(x => x.num && x.dosis !== undefined) && ii.filter(x => x.cab).length == 2);
  T('Informes: sin bloques los ejercicios salen exactamente como antes (sin num ni cab)', i0.length == 3 && i0.every(x => !('num' in x) && !('cab' in x)));

  // ---- 12) Persistencia: guardar, recargar, sincronización (merge) y exportar/importar ----
  await flush(); const dump = J(S().routines.find(r => r.id == rid)), dumpP = J(S().clients.find(c => c.id == 'kc').plans[0]);
  const H2 = open({ idb, seed: false, wait: 900 });
  { const h = H2; await h.ready();
    const s2 = h.S();
    h.T('recargar: la rutina con bloques vuelve idéntica (blocks, b, p y orden)', J(s2.routines.find(r => r.id == rid)) == dump);
    h.T('recargar: la rutina antigua sigue idéntica y sin claves nuevas', J(s2.routines.find(r => r.id == 'rv1')) == antes);
    h.T('recargar: el plan asignado con bloques vuelve idéntico', J(s2.clients.find(c => c.id == 'kc').plans[0]) == dumpP);
  }
  const exp = ev(`JSON.stringify(st)`), imp = JSON.parse(exp);
  T('exportar incluye blocks, b y p', !!imp.routines.find(r => r.id == rid).blocks && imp.routines.find(r => r.id == rid).items.some(i => i.b));
  ev(`(()=>{const d=JSON.parse(${J(exp)});Object.assign(st,{custom:[],routines:[],week:{},active:null,clients:[],cc:null,ov:{},groups:[]},d);blNormalizaTodo();save()})()`);
  T('importar una copia con bloques conserva la estructura', J(S().routines.find(r => r.id == rid)) == dump);

  // ---- 12b) Editar lo ya asignado con bloques (borrador → «Guardar cambios») y plan semanal con bloques ----
  ev(`(()=>{const r=st.routines.find(x=>x.id=='${r5}'),c=st.clients.find(x=>x.id=='kc');st.week={0:r.id,2:r.id};const sn=D.map((d,i)=>{const r=st.routines.find(x=>x.id===st.week[i]);return Object.assign({day:d,name:r?r.name:''},blCopia(r||{items:[]}))});c.weeks.unshift(Object.assign({id:'wbk',date:today(),start:'2026-12-14',name:'Semana con bloques',note:'',days:sn},{}));save();render()})()`);
  await flush();
  const wk0 = J(S().clients.find(c => c.id == 'kc').weeks[0]);
  T('plan semanal asignado (antiguo): los días con rutina de bloques llevan sus bloques y los de descanso no', S().clients.find(c => c.id == 'kc').weeks[0].days.filter(x => x.blocks).length == 2);
  tab('cli'); clk('#plist [data-a=selc][data-id=kc]'); clk('[data-a=ptab][data-v=ej]'); ev('ENT.todo=true;render()');
  const planKC = () => S().clients.find(c => c.id == 'kc').plans.find(p => p.id == 'ppdf');
  const antesP = J(planKC());
  clk('#pp-ppdf [data-a=aeedit][data-k=p]');
  T('editar un plan con bloques: aparecen las cabeceras de bloque dentro del editor', d.querySelectorAll('.aed .blk').length == 2 && d.querySelectorAll('.aed .bli').length == 6);
  const pb = d.querySelector('.aed .blk[data-blk]'); const pbid = pb.dataset.blk;
  clk(`.aed [data-a=blmenu][data-b="${pbid}"]`); clk(`.aed [data-a=bledit][data-b="${pbid}"]`);
  set(`.aed [data-bl=nom][data-b="${pbid}"]`, 'Nombre en borrador');
  T('mientras se edita lo asignado, nada se guarda (todo es borrador)', J(planKC()) == antesP);
  const selm = d.querySelector('.aed .bli select[data-bl=mv]'); selm.value = ''; selm.dispatchEvent(new w.Event('change', { bubbles: true }));
  clk('[data-a=aesave]');
  const pp = planKC();
  T('guardar lo asignado: conserva los bloques y el nombre editado, y no pierde ejercicios', !!pp.blocks && pp.blocks.some(b => b.name == 'Nombre en borrador') && pp.items.length == 6 && blOk(pp));
  function blOk(c) { return ev(`blOrdenOk(${J(c)})`); }
  tab('cli'); clk('#plist [data-a=selc][data-id=kc]'); clk('[data-a=ptab][data-v=ej]'); ev('ENT.todo=true;render()');
  T('el plan semanal asignado tiene su botón Editar', !!d.querySelector('#pw-wbk [data-a=aeedit]'));
  clk('#pw-wbk [data-a=aeedit]');
  T('editar el plan semanal con bloques: el primer día con rutina muestra sus bloques', d.querySelectorAll('.aed .blk').length >= 1);
  clk('[data-a=aesave]');
  T('guardar un plan semanal con bloques conserva los bloques de cada día', S().clients.find(c => c.id == 'kc').weeks[0].days.filter(x => x.blocks && x.blocks.length).length == 2 && S().clients.find(c => c.id == 'kc').weeks[0].days.every(x => x.items.every(i => !i.b || x.blocks.some(b => b.id == i.b))));
  await flush();
  const H3 = open({ idb, seed: false, wait: 900 });
  { const h = H3; await h.ready();
    const k = h.S().clients.find(c => c.id == 'kc');
    h.T('recargar: el plan semanal con bloques por día vuelve con su estructura', k.weeks[0].days.filter(x => x.blocks && x.blocks.length).length == 2 && k.weeks[0].days.find(x => x.blocks).items.every(i => i.b));
    h.T('recargar: el plan asignado editado conserva bloques y orden', k.plans.find(p => p.id == 'ppdf').blocks.length >= 1);
  }

  // ---- 13) Registros incompletos y referencias a bloques inexistentes ----
  ev(`st.routines.push({id:'rinc',name:'Incompleta',items:[{e:${J(ids[0])},b:'noexiste',p:['sets']},{e:${J(ids[1])}}],blocks:null});save();render()`);
  let ok13 = true; try { tab('rut'); ev(`st.active='rinc'`); tab('rut'); ev(`exLines(st.routines.find(x=>x.id=='rinc'))`); } catch (e) { ok13 = false; }
  T('bloque inexistente / blocks nulo: se muestra y se trata como «sin bloque» sin romper nada ni perder ejercicios', ok13 && ev(`st.routines.find(x=>x.id=='rinc').items.length`) == 2);

  // ---- 14) Arrastrar dentro de un bloque (blReordena, 04c): solo cambia el orden DENTRO del grupo; los demás grupos y todos los valores quedan igual ----
  // blReordena(c, i, a): i = posición del ejercicio en c.items; a = puesto de destino DENTRO de su grupo (0 = el primero).
  const RD1 = nueva(), rd1 = RD1.id, runD1 = c => ev(`(()=>{const r=st.routines.find(x=>x.id=='${rd1}');${c}})()`);
  runD1(`const E=${J(ids)},a=blNuevoBloque(r),b=blNuevoBloque(r);a.modo='cir';
    const P=(e,bk,n,o)=>Object.assign(blAnade(r,e,bk),{note:n},o||{});
    P(E[0],'','L0');P(E[1],'','L1',{load:'20 kg'});P(E[2],'','L2');
    P(E[3],a.id,'A0',{sets:2});P(E[4],a.id,'A1',{sets:3,reps:'7'});P(E[5],a.id,'A2',{sets:3});
    P(E[0],b.id,'B0');P(E[1],b.id,'B1',{rest:45})`);
  const ORIG = 'L0,L1,L2,A0,A1,A2,B0,B1';
  const ordD1 = () => runD1('return r.items.map(i=>i.note).join()'), fotoD1 = () => runD1('return JSON.stringify(r.items.map(i=>JSON.stringify(i)).sort())');
  const fD1 = fotoD1();
  T('arrastre: punto de partida (ejercicios sin bloque, bloque A en circuito y bloque B)', ordD1() == ORIG && runD1('return blOrdenOk(r)'));
  T('arrastre: llevar el primero de un bloque al último puesto de ESE bloque (los demás grupos no se mueven)', runD1('return blReordena(r,3,2)') === true && ordD1() == 'L0,L1,L2,A1,A2,A0,B0,B1');
  T('arrastre: y devolverlo al primer puesto de su bloque', runD1('return blReordena(r,5,0)') === true && ordD1() == ORIG);
  T('arrastre: mover uno sin bloque solo reordena los ejercicios sin bloque', runD1('return blReordena(r,0,2)') === true && ordD1() == 'L1,L2,L0,A0,A1,A2,B0,B1');
  T('arrastre: el segundo bloque, igual (B1 al primer puesto)', runD1('return blReordena(r,7,0)') === true && ordD1() == 'L1,L2,L0,A0,A1,A2,B1,B0');
  T('arrastre: un puesto intermedio (A2 al puesto central de su bloque)', runD1('return blReordena(r,5,1)') === true && ordD1() == 'L1,L2,L0,A0,A2,A1,B1,B0');
  T('arrastre: el orden canónico se conserva siempre (sin bloque primero, cada bloque seguido y en su orden)', runD1('return blOrdenOk(r)'));
  T('arrastre: solo se recolocan los MISMOS objetos: ningún valor, bloque ni personalización cambia (ni se pierde ni se duplica nada)', fotoD1() == fD1 && runD1('return r.items.length') == 8);
  T('arrastre: el ejercicio movido es el mismo objeto (no una copia)', runD1('const m=r.items[4];blReordena(r,4,0);return r.items[3]===m&&r.items.filter(i=>i===m).length===1') && ordD1() == 'L1,L2,L0,A2,A0,A1,B1,B0');
  runD1('blReordena(r,2,0);blReordena(r,3,2);blReordena(r,6,1)');
  T('arrastre: con una cadena de movimientos se vuelve al orden original sin tocar nada más', ordD1() == ORIG && fotoD1() == fD1 && runD1('return blOrdenOk(r)'));
  // Movimientos que NO deben hacer nada: devuelven false y el orden queda como estaba
  const nada = (i, a) => runD1(`return blReordena(r,${J(i)},${J(a)})`) === false && ordD1() == ORIG;
  T('arrastre: dejarlo en su sitio no hace nada', nada(4, 1) && nada(0, 0) && nada(7, 1));
  T('arrastre: no se puede salir del grupo (un puesto que no existe en ese bloque no mueve nada)', nada(3, 3) && nada(3, -1) && nada(6, 2) && nada(0, 3));
  T('arrastre: valores inválidos o un ejercicio que no existe no hacen nada', nada(99, 0) && nada(-1, 0) && nada(3, 1.5) && nada(3, NaN) && nada(3, '1') && nada(3, null) && runD1('return blReordena(r,3)') === false);
  const RD3 = nueva(), rd3 = RD3.id, runD3 = c => ev(`(()=>{const r=st.routines.find(x=>x.id=='${rd3}');${c}})()`);
  runD3(`const a=blNuevoBloque(r);blAnade(r,${J(ids[0])},a.id)`);
  T('arrastre: un bloque con un solo ejercicio no tiene nada que reordenar', runD3('return blReordena(r,0,0)') === false && runD3('return r.items.length') == 1);
  // Circuito: la numeración sigue la POSICIÓN y las rondas siguen el nuevo orden (cambia dónde se ve cada ejercicio, no lo que se prescribe)
  const rondas = () => JSON.stringify(runD1('return blPlanRondas(r,r.blocks[0]).map(x=>x.join("·"))'));
  T('arrastre en circuito: antes de mover, la última ronda la hacen A2 y A3 (A1 solo tiene 2 series)', rondas() == JSON.stringify(['A1·A2·A3', 'A1·A2·A3', 'A2·A3']));
  runD1('blReordena(r,3,2)');
  T('arrastre en circuito: con el de 2 series al final, la numeración sigue la posición y la última ronda pasa a A1 y A2 (siguen siendo 3 rondas)', runD1('return blNums(r).slice(3,6).join()') == 'A1,A2,A3' && rondas() == JSON.stringify(['A1·A2·A3', 'A1·A2·A3', 'A1·A2']) && runD1('return blRondas(r,r.blocks[0])') == 3);
  runD1('blReordena(r,5,0)');
  T('arrastre en circuito: devolverlo restablece las rondas', rondas() == JSON.stringify(['A1·A2·A3', 'A1·A2·A3', 'A2·A3']) && ordD1() == ORIG);
  // Rutina sin bloques: igual que siempre
  const RD2 = nueva(), rd2 = RD2.id, runD2 = c => ev(`(()=>{const r=st.routines.find(x=>x.id=='${rd2}');${c}})()`);
  runD2(`[0,1,2,3].forEach(k=>Object.assign(blAnade(r,${J(ids)}[k],''),{note:'n'+k}))`);
  T('arrastre sin bloques: reordena como siempre (el 4.º al primer puesto)', runD2('return blReordena(r,3,0)') === true && runD2('return r.items.map(i=>i.note).join()') == 'n3,n0,n1,n2');
  T('arrastre sin bloques: no aparecen claves nuevas (sin bloques, sin b ni p)', !runD2('return "blocks" in r') && runD2('return r.items.every(i=>!("b" in i)&&!("p" in i))'));
});
