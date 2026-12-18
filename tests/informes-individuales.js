// Informes · INDIVIDUALES (bloque 4: js/07g-informes-ind-datos.js, js/07h-informes-ind-ui.js) y revisión de lesFiable (historial con estados desconocidos o transiciones incoherentes).
// Datos ficticios, sin depender del reloj. Comprueba: selección de paciente / lesiones / periodo, configuración independiente por paciente, correspondencia apartados ↔ vista previa,
// ausencia de datos, lesiones sin objetivos, pacientes sin lesiones ni tests, textos escapados, coherencia con el motor, que pintar no escribe nada y que el informe estructurado no depende del HTML.
const { open } = require('./lib.js');
const { IDBFactory } = require('fake-indexeddb');
const idb = new IDBFactory();
const H = open({ idb, jspdf: true, wait: 900 });
H.run(async ({ w, d, clk, set, tab, T, errs, S, flush }) => {
  const ev = c => w.eval(c), J = JSON.stringify, HOY = '2026-12-16';
  const q = s => d.querySelector(s), qa = s => [...d.querySelectorAll(s)], txt = s => (q(s) || {}).textContent || '';
  const change = (sel, v) => { const e = q(sel); e.value = v; e.dispatchEvent(new w.Event('change', { bubbles: true })); };
  const marca = (sel, on) => { const e = q(sel); if (!e) return false; e.checked = on; e.dispatchEvent(new w.Event('change', { bubbles: true })); return true; };
  const nSec = () => qa('[data-bloque^=infi-]').map(x => x.dataset.bloque.slice(5)).filter(x => x != 'cabecera');
  const SCRIPT = '<img src=x onerror=window.__xss=1>';

  // ---- datos ficticios ----
  const E = (id, hist) => hist.map(([f, a], i) => ({ id: id + 'h' + i, de: i ? hist[i - 1][1] : '', a, t: f + 'T00:00' }));
  const L = (id, name, opened, hist, x = {}) => ({ id, name, status: hist[hist.length - 1][1], opened, estados: E(id, hist), dx: '', type: 'Muscular', act: '', contact: '', moment: '', zones: [], entries: [], ...(hist[hist.length - 1][1] == 'Alta' ? { closed: hist[hist.length - 1][0] } : {}), ...x });
  const ex = ev('LIB[0][0]');
  const clientes = [
    { id: 'i1', name: 'Iris Z', sport: 'Tenis', notes: '', cases: [
      L('L1', 'Isquio ' + SCRIPT, '2026-10-01', [['2026-10-01', 'Activa'], ['2026-10-11', 'Seguimiento'], ['2026-10-21', 'Alta']], { dx: 'Desgarro <b>grado I</b>', zones: ['rodilla-D'], act: 'Carrera / Sprint', contact: 'Sin contacto', moment: 'Entrenamiento',
        objs: [{ id: 'o1', t: 'Correr 10 min', f: '2026-10-18' }, { id: 'o2', t: 'Saltar <i>sin dolor</i>' }],
        entries: [{ id: 'e1', n: 1, date: '2026-10-02', type: 'Evaluación', text: 'Dolor al <script>x</script> correr ' + SCRIPT, pain: 7, meas: [{ k: 'ROM', l: 'Flexión', s: '', v: 90, u: '°' }] },
          { id: 'e2', n: 2, date: '2026-10-15', type: 'Tratamiento', text: 'Terapia manual', pain: 4, meas: [{ k: 'ROM', l: 'Flexión', s: '', v: 110, u: '°' }] },
          { id: 'e3', n: 3, date: '2026-10-20', type: 'Nota', text: 'Nota fijada', pain: 2, pin: true, meas: [] }] }),
      L('L2', 'Hombro', '2026-12-01', [['2026-12-01', 'Activa']], { rel: true, relOf: 'L1', zones: ['hombro-D'], entries: [{ id: 'e4', n: 1, date: '2026-12-02', type: 'Evaluación', text: 'Valoración', pain: 6, meas: [] }] })],
      plans: [{ id: 'pl1', date: '2026-10-05', name: 'Rutina <b>A</b>', note: 'Nota <i>x</i>', items: [{ e: ex, sets: 3, reps: 10, hold: '', rest: 60, load: '20 kg', note: 'despacio' }] }],
      weeks: [{ id: 'wk1', date: '2026-10-06', start: '2026-10-05', name: 'Plan 1', note: '', days: [{ day: 'Lunes', name: 'Pierna', items: [{ e: ex, sets: 2, reps: 8, hold: '', rest: '', load: '', note: '' }] }, { day: 'Martes', name: '', items: [] }] }],
      dinamos: [{ id: 'dmi1', date: '2026-10-10', gesto: 'Extensión', seg: 'Rodilla', ang: 90, cuerpo: 'Sentado', u: 'N', izq: 250, der: 300, peso: 80, les: 'L1' }, { id: 'dmi2', date: '2026-12-05', gesto: 'Extensión', seg: 'Rodilla', ang: 90, cuerpo: 'Sentado', u: 'N', izq: 270, der: 300, peso: 80 }], saltos: [] },
    { id: 'i2', name: 'Jon Z', sport: 'Remo' },   // sin lesiones, sin tests, sin la clave cases
    { id: 'i3', name: 'Kira Z', sport: '', notes: '', cases: [
      L('M1', 'Sin fecha', '2026-02-31', [['2026-02-28', 'Activa']]),
      L('M2', 'Con fecha', '2026-11-05', [['2026-11-05', 'Activa'], ['2026-11-10', 'Alta']]),
      { id: 'M3', name: 'Antigua', status: 'Alta', opened: '2026-06-01', closed: '2026-06-20', type: 'Ósea', zones: [], entries: [] }] }
  ];
  ev(`(()=>{st.clients.push(${clientes.map(J).join(',')});save();render()})()`);
  await flush();
  const i2antes = J(ev("infiPac('i2')"));
  const fs = () => J({ c: ev('st.clients'), g: ev('st.groups'), ls: Object.keys(w.localStorage).sort().map(k => [k, w.localStorage.getItem(k)]) });
  const abre = () => { tab('grp'); clk('[data-a=infgo][data-v=ind]'); };
  const elige = id => { set('select[data-inf=ind]', id); };

  // ============ 1. lesFiable: historial con filas desconocidas o incoherentes ============
  const fia = (f, h) => ev(`lesFiable(${J(f)},${J(h || HOY)})`);
  const base = () => L('X', 'X', '2026-10-01', [['2026-10-01', 'Activa'], ['2026-10-11', 'Seguimiento'], ['2026-10-21', 'Alta']]);
  T('lesFiable: un historial coherente sigue siendo fiable', fia(base()).length == 0);
  { const f = base(); f.estados[1].a = 'Inventado'; f.status = 'Alta'; f.estados[2].de = 'Inventado';
    T('lesFiable: una fila con estado DESCONOCIDO ya no se ignora en silencio (no fiable)', fia(f).includes('estado-desconocido')); }
  { const f = base(); f.estados.splice(1, 0, null);
    T('lesFiable: una fila vacía (null) en el historial hace la lesión no fiable', fia(f).includes('estado-desconocido')); }
  { const f = L('X', 'X', '2026-10-01', [['2026-10-01', 'Activa']]); f.estados = [{ id: 'z', de: '', a: 'Raro', t: '2026-10-01T00:00' }];
    T('lesFiable: si el ÚNICO cambio es desconocido no se lee como lesión antigua fiable', fia(f).includes('estado-desconocido')); }
  { const f = base(); f.estados[1].de = 'Alta';
    T('lesFiable: una fila que no parte del estado de la anterior es transición incoherente', fia(f).includes('transicion-incoherente')); }
  { const f = base(); f.estados[0].de = 'Activa';
    T('lesFiable: la primera fila no puede partir de otro estado', fia(f).includes('transicion-incoherente')); }
  { const f = base(); f.estados[1].a = 'Activa';
    T('lesFiable: una fila que no cambia de estado es incoherente', fia(f).includes('transicion-incoherente')); }
  { const f = base(); f.estados = 'texto';
    T('lesFiable: historial que no es una lista → no fiable (historial-invalido)', fia(f).includes('historial-invalido')); }
  { const f = { id: 'v', name: 'v', status: 'Alta', opened: '2026-06-01', closed: '2026-06-20', zones: [], entries: [] };
    T('compatibilidad: lesión antigua SIN historial sigue siendo fiable', fia(f).length == 0);
    f.estados = []; T('compatibilidad: historial vacío (lista vacía) sigue siendo fiable', fia(f).length == 0);
    f.estados = undefined; T('compatibilidad: historial ausente (undefined) sigue siendo fiable', fia(f).length == 0); }
  { const f = base(); delete f.estados[0].de;
    T('compatibilidad: la primera fila sin «de» (antigua) es legítima', fia(f).length == 0); }
  { const f = base(); f.estados[1].de = 'Activa'; f.estados[2].de = 'Seguimiento';
    T('compatibilidad: cadena correcta de transiciones → fiable', fia(f).length == 0); }
  { const f = base(); f.estados[1].a = 'Inventado'; f.status = 'Seguimiento'; f.estados.pop();
    ev(`st.clients.push({id:'zz',name:'ZZ',cases:[${J(f)}]});save()`);
    const s1 = ev(`sev(st.clients.find(c=>c.id=='zz').cases[0],'${HOY}')`), m = ev(`inmLesion(st.clients.find(c=>c.id=='zz'),st.clients.find(c=>c.id=='zz').cases[0],'${HOY}',[])`);
    T('una sola regla: sev() (Clínica) y el motor (Informes) coinciden con la fila desconocida', s1.baja == null && m.fiable === false && m.motivos.includes('estado-desconocido'));
    ev("st.clients=st.clients.filter(c=>c.id!='zz');save()"); }
  T('lesFiable: no modifica la lesión que revisa', (() => { const f = base(); f.estados[1].a = 'Inventado'; const a = J(f); fia(f); return a == J(f); })());
  T('los motivos nuevos tienen texto legible en Informes', ['estado-desconocido', 'historial-invalido', 'transicion-incoherente'].every(m => ev(`!!INFC_MOT['${m}']`)));
  await flush();

  // ============ 2. Pantalla: entrada, paciente y estructura ============
  abre();
  T('Individuales: se abre con el selector de paciente y sin apartados hasta elegir', !!q('select[data-inf=ind]') && !q('[data-a=infivista]') && /En desarrollo/.test(txt('#app')));
  elige('i1');
  T('Individuales: al elegir paciente salen Configurar / Vista previa y las tarjetas de configuración', qa('.infiv [data-a=infivista]').length == 2 && /Lesiones/.test(txt('#app')) && /Periodo/.test(txt('#app')) && /Apartados del informe/.test(txt('#app')));
  T('Individuales: el criterio temporal se ve en la configuración', /fecha de inicio/.test(txt('#app')) && /fecha de registro/.test(txt('#app')));
  T('Individuales: los 7 apartados con id estable (checklist)', JSON.stringify(qa('.infap').map(x => x.dataset.sec)) == JSON.stringify(['resumen', 'historial', 'evolucion', 'anotaciones', 'objetivos', 'tests', 'ejercicio']));
  T('Individuales: el registro de apartados es ampliable (cada id tiene su presentación)', ev("INFI_SEC.every(s=>!!INFI_VISTA[s.id])"));
  T('Plan de actuación: no se ofrece (decisión del usuario); no hay apartado «plan»', !q('.infap[data-sec=plan]') && !/Plan de actuación/.test(txt('.infaps')));
  T('por defecto solo está marcado el Resumen clínico', qa('.infap.on').length == 1 && q('.infap.on').dataset.sec == 'resumen');
  T('al principio no se ha creado ninguna configuración (pintar no escribe)', ev("Object.keys(INF.ind.cfg).length") == 0);

  // ============ 3. Lesiones y periodo ============
  T('Lesiones: por defecto «Todas»: 2 de 2', /2 lesiones seleccionadas de 2/.test(txt('#app')));
  clk('[data-a=infilm][data-v=una]');
  T('Lesiones «Una»: preselecciona la primera por fecha y la selección es de 1', ev("infiSeleccion(infiPac('i1'),infiCfgR('i1')).sel.length") == 1 && /1 lesión seleccionada/.test(txt('#app')));
  change('select[data-inf="i:les1"]', 'L2');
  T('Lesiones «Una»: se puede elegir otra', ev("infiSeleccion(infiPac('i1'),infiCfgR('i1')).sel.map(f=>f.id).join()") == 'L2');
  clk('[data-a=infilm][data-v=varias]');
  T('Lesiones «Varias»: lista de comprobación', qa('[data-inf="i:lesm"]').length == 2);
  clk('[data-a=infibulk][data-t=les][data-v=0]');
  T('Lesiones «Varias»: «Ninguna» deja 0 y lo dice', ev("infiSeleccion(infiPac('i1'),infiCfgR('i1')).sel.length") == 0 && /Marca al menos una lesión/.test(txt('#app')));
  marca('[data-inf="i:lesm"][data-id=L1]', true);
  T('Lesiones «Varias»: marcar una', ev("infiSeleccion(infiPac('i1'),infiCfgR('i1')).sel.map(f=>f.id).join()") == 'L1');
  clk('[data-a=infilm][data-v=ninguna]');
  T('Lesiones «Ninguna»: selección vacía', ev("infiSeleccion(infiPac('i1'),infiCfgR('i1')).sel.length") == 0 && /ninguna lesión/i.test(txt('#app')));
  clk('[data-a=infilm][data-v=todas]');
  marca('[data-inf="i:persin"]', false);
  change('[data-inf="i:desde"]', '2026-11-15');
  T('Periodo: las lesiones entran por su fecha de INICIO (L2 sí, L1 no)', ev("infiSeleccion(infiPac('i1'),infiCfgR('i1')).sel.map(f=>f.id).join()") == 'L2');
  change('[data-inf="i:hasta"]', '2026-11-01');
  T('Periodo: «desde» posterior a «hasta» avisa y no rompe', /posterior/.test(txt('#app')) && !errs.length);
  ev("infiCfgW('i1').per.hasta='2026-10-31'");
  ev("infiCfgW('i1').per.desde='2026-10-01'");
  T('Periodo: límites inclusivos (desde 01/10 hasta 31/10 → L1)', ev("infiSeleccion(infiPac('i1'),infiCfgR('i1')).sel.map(f=>f.id).join()") == 'L1');
  T('Periodo: la fecha de REGISTRO decide anotaciones (cuatro, solo las de octubre de L1)', ev("(()=>{const c=infiPac('i1');return infiAnotaciones(c,infiSeleccion(c,infiCfgR('i1'))).map(a=>a.id).join()})()") == 'e1,e2,e3');
  T('Periodo: la fecha de registro decide los tests (solo el de octubre)', ev("(()=>{const c=infiPac('i1');return infiTests(c,infiSeleccion(c,infiCfgR('i1'))).map(a=>a.id).join()})()") == 'dmi1');
  T('Periodo: la fecha de asignación decide rutinas y planes', ev("(()=>{const c=infiPac('i1');const e=infiEjercicio(c,infiSeleccion(c,infiCfgR('i1')));return e.plans.length+','+e.weeks.length})()") == '1,1');
  ev("infiCfgW('i1').per={sin:true,desde:'',hasta:''}");
  render0 = () => ev('render()');

  // ============ 4. Configuración independiente por paciente ============
  elige('i3');
  T('Otro paciente: su configuración es la inicial (no hereda la de Iris)', ev("infiCfgR('i3').per.sin") === true && ev("infiCfgR('i3').les.modo") == 'todas');
  clk('[data-a=infilm][data-v=ninguna]');
  elige('i1');
  T('Volver a Iris: conserva lo suyo (Todas) sin mezclar con Kira (Ninguna)', ev("infiCfgR('i1').les.modo") == 'todas' && ev("infiCfgR('i3').les.modo") == 'ninguna');
  elige('i3'); clk('[data-a=infilm][data-v=todas]'); elige('i1');

  // ============ 5. Vista previa: solo lo seleccionado ============
  clk('[data-a=infivista][data-v=prev]');
  T('Vista previa: por defecto solo el Resumen clínico', JSON.stringify(nSec()) == '["resumen"]');
  T('Vista previa: cabecera con paciente, periodo, lesiones y criterio', /Iris Z/.test(txt('.infihead')) && /Sin limitación temporal/.test(txt('.infihead')) && /fecha de inicio/.test(txt('.infihead')));
  T('Vista previa: sin controles de edición de la ficha', !qa('#app [data-a=fed],#app [data-a=fsave],#app [data-a=fdel],#app textarea').length);
  T('Vista previa: sin activar nada, no aparecen Historial, Evolución, Anotaciones, Objetivos, Tests ni Ejercicio', !/Historial de lesiones|Evolución clínica|Anotaciones clínicas|Objetivos terapéuticos|Resultados de tests|Ejercicio terapéutico/.test(txt('#app').replace(/Iris Z.*/, '')) || nSec().length == 1);
  T('Resumen: diagnóstico, zona, lateralidad, acción y momento', /Desgarro/.test(txt('#app')) && /Rodilla derecha/i.test(txt('#app')) && /Derecho/.test(txt('.infil')) && /Carrera/.test(txt('#app')) && /Entrenamiento/.test(txt('#app')));
  T('Resumen: días por estado de L1 coinciden con el motor (10 baja, 10 seguimiento, 20 proceso)', (() => { const m = ev(`inmLesion(infiPac('i1'),infiPac('i1').cases[0],'${HOY}',infiPac('i1').cases)`); return m.dur.baja == 10 && m.dur.seg == 10 && m.dur.crono == 20 && /10 días/.test(txt('.infil[data-les=L1]')) && /20 días/.test(txt('.infil[data-les=L1]')); })());
  T('Resumen: gravedad definitiva solo en la lesión con alta (L1 Moderada; L2 «Se calcula al dar el alta»)', /Moderada/.test(txt('.infil[data-les=L1]')) && /al dar el alta/.test(txt('.infil[data-les=L2]')));
  T('Resumen: recaída de L2 indica la lesión anterior', /de «Isquio/.test(txt('.infil[data-les=L2]')));
  T('Textos escapados: el HTML de nombres y diagnósticos se ve como texto y no se ejecuta', !qa('#app img').length && !w.__xss && /<b>grado I<\/b>/.test(txt('.infil[data-les=L1]')));
  T('Volver a configurar sin perder lo elegido', (() => { clk('[data-a=infivista][data-v=cfg]'); return !!q('.infaps') && ev("infiCfgR('i1').sec.resumen") === true; })());

  // ============ 6. Cada apartado ↔ vista previa ============
  const activa = id => { if (!q(`.infap[data-sec=${id}].on`)) marca(`[data-inf="i:sec"][data-id=${id}]`, true); };
  activa('historial'); activa('evolucion'); activa('anotaciones'); activa('objetivos'); activa('tests'); activa('ejercicio');
  T('Configuración: activar un apartado lo despliega con sus ajustes', !!q('.infap[data-sec=evolucion] .infapb') && !!q('.infap[data-sec=anotaciones] .infapb'));
  clk('[data-a=infivista][data-v=prev]');
  T('Sin elegir contenido concreto, Evolución, Anotaciones, Tests y Ejercicio NO aparecen (nada se incluye solo)', JSON.stringify(nSec()) == '["resumen","historial","objetivos"]');
  T('La vista previa avisa de lo marcado que no tiene datos con esta configuración', /Sin datos con esta configuración/.test(txt('#app')) && /Evolución clínica/.test(txt('.infisd')) && /Anotaciones clínicas/.test(txt('.infisd')));
  // Historial
  { const m = ev(`(()=>{const c=infiPac('i1');const L=c.cases.map(f=>inmLesion(c,f,'${HOY}',c.cases));return inmPaciente(c,L)})()`);
    T('Historial: el resumen individual sale del motor (2 lesiones, 1 recaída, acumulado = efectivo)', m.lesiones == 2 && m.recaidas == 1 && ev(`infiInforme(infiPac('i1'),infiCfgR('i1'),'${HOY}').secciones.find(s=>s.id=='historial').resumen.acumulado.baja`) == m.acumulado.baja); }
  T('Historial: aclara días acumulados y efectivos', /acumulados/.test(txt('[data-bloque=infi-historial]')) && /efectivos/.test(txt('[data-bloque=infi-historial]')));
  T('Historial: marca la recaída y enseña estado y duración de cada lesión', /recaída/.test(txt('[data-bloque=infi-historial]')) && /10 días en Baja/.test(txt('[data-bloque=infi-historial]')));
  // Objetivos
  T('Objetivos: solo la lesión con objetivos (L2 no tiene y no sale)', /Correr 10 min/.test(txt('[data-bloque=infi-objetivos]')) && !/Hombro/.test(txt('[data-bloque=infi-objetivos]')) && /1 de 2 cumplidos/.test(txt('[data-bloque=infi-objetivos]')) && /18 oct 2026/.test(txt('[data-bloque=infi-objetivos]')));
  T('Objetivos: texto escapado', /<i>sin dolor<\/i>/.test(txt('[data-bloque=infi-objetivos]')));
  // Evolución
  clk('[data-a=infivista][data-v=cfg]');
  T('Evolución: ofrece dolor (EVA) y la medición de ROM, una variable por unidad', qa('[data-inf="i:ev"]').length == 2 && /Dolor \(EVA 0–10\)/.test(txt('.infap[data-sec=evolucion]')));
  const prgAntes = J(ev('prg'));
  qa('[data-inf="i:ev"]').forEach(e => marca(`[data-inf="i:ev"][data-id="${e.dataset.id}"]`, true));
  clk('[data-a=infivista][data-v=prev]');
  T('Evolución: gráfica de cada variable elegida y valores inicial / último / cambio', qa('[data-bloque=infi-evolucion] .prsvg').length == 2 && /primero 7\/10 \(2 oct 2026\)/.test(txt('[data-bloque=infi-evolucion]')) && /último 2\/10/.test(txt('[data-bloque=infi-evolucion]')));
  T('Evolución: el cambio es una diferencia (−5) sin interpretación', /cambio −5/.test(txt('[data-bloque=infi-evolucion]')) && !/mejor|empeor|recuper/i.test(txt('[data-bloque=infi-evolucion]')));
  T('Evolución: el estado de Progreso se restaura (prg igual que antes)', J(ev('prg')) == prgAntes);
  { const r = ev(`infiInforme(infiPac('i1'),infiCfgR('i1'),'${HOY}').secciones.find(s=>s.id=='evolucion').variables`);
    const rom = r.find(v => /ROM/.test(v.titulo));
    T('Evolución: ROM usa su unidad y no se mezcla con el dolor', !!rom && rom.unidad == '°' && rom.grupos[0].cambio == 20 && r.length == 2); }
  // Anotaciones
  clk('[data-a=infivista][data-v=cfg]');
  T('Anotaciones: lista de las de las lesiones elegidas (4) y ninguna marcada', qa('[data-inf="i:an"]').length == 4 && !qa('[data-inf="i:an"]:checked').length);
  clk('[data-a=infian][data-v=Nota]');
  T('Anotaciones: el filtro por tipo muestra solo ese tipo (la Nota fijada)', qa('[data-inf="i:an"]').length == 1 && /fijada/.test(txt('.infap[data-sec=anotaciones]')));
  T('Anotaciones: la fijada NO está incluida de forma automática', !qa('[data-inf="i:an"]:checked').length);
  clk('[data-a=infian][data-v=""]');
  marca('[data-inf="i:an"][data-id=e2]', true); marca('[data-inf="i:an"][data-id=e1]', true);
  clk('[data-a=infivista][data-v=prev]');
  T('Anotaciones: solo las marcadas, en orden cronológico', JSON.stringify(qa('[data-bloque=infi-anotaciones] .infan1').map(x => x.querySelector('b').textContent)) == JSON.stringify(['2 oct 2026', '15 oct 2026']));
  T('Anotaciones: el texto clínico va escapado (sin etiquetas vivas)', !qa('[data-bloque=infi-anotaciones] img, [data-bloque=infi-anotaciones] script').length && /<script>x<\/script>/.test(txt('[data-bloque=infi-anotaciones]')) && !w.__xss);
  T('Anotaciones: se enseña EVA y medición de cada una', /7\/10/.test(txt('[data-bloque=infi-anotaciones]')) && /Flexión/.test(txt('[data-bloque=infi-anotaciones]')));
  // Tests
  clk('[data-a=infivista][data-v=cfg]');
  T('Tests: lista de los registros del paciente con su procedencia', qa('[data-inf="i:ts"]').length == 2 && /vinculado a «Isquio/.test(txt('.infap[data-sec=tests]')) && /evaluación general/.test(txt('.infap[data-sec=tests]')));
  marca('[data-inf="i:ts"][data-id=dmi1]', true);
  clk('[data-a=infivista][data-v=prev]');
  T('Tests: solo el registro elegido, con fecha, variable, unidad, resultado y protocolo', (() => { const t = txt('[data-bloque=infi-tests]'); return /10 oct 2026/.test(t) && /fuerza izquierda/.test(t) && /250/.test(t) && /N/.test(t) && /Extensión/.test(t) && !/5 dic 2026/.test(t); })());
  T('Tests: los resultados son los de las funciones de cada test (dmVariables), sin fórmulas nuevas', ev("tsVariables(infiPac('i1'),'','').some(z=>z.p.some(q=>q.ent=='dmi1'&&q.v===250))"));
  // Ejercicio
  clk('[data-a=infivista][data-v=cfg]');
  T('Ejercicio: lista rutinas y planes semanales', qa('[data-inf="i:ej"]').length == 2);
  marca('[data-inf="i:ej"][data-k=plan][data-id=pl1]', true); marca('[data-inf="i:ej"][data-k=week][data-id=wk1]', true);
  clk('[data-a=infivista][data-v=prev]');
  { const t = txt('[data-bloque=infi-ejercicio]');
    T('Ejercicio: lo prescrito, con dosis, y aclara que no se registra lo realizado', /Prescrito/.test(t) && /3 series × 10 repeticiones/.test(t) && /descanso 60 s/.test(t) && /carga 20 kg/.test(t) && /no registra el entrenamiento realizado/.test(t) && !/cumpli(ó|do) el \d/i.test(t));
    T('Ejercicio: plan semanal con sus días con ejercicios (el día vacío no sale) y textos escapados', /Lunes · Pierna/.test(t) && !/Martes/.test(t) && /Rutina <b>A<\/b>/.test(t) && !qa('[data-bloque=infi-ejercicio] b b').length); }
  T('La vista previa solo contiene los apartados marcados y en el orden lógico', JSON.stringify(nSec()) == '["resumen","historial","evolucion","anotaciones","objetivos","tests","ejercicio"]');

  // ============ 7. Representación estructurada ============
  { const R = ev(`infiInforme(infiPac('i1'),infiCfgR('i1'),'${HOY}')`);
    T('Informe estructurado: datos puros (sin HTML) con paciente, periodo, criterios y secciones', R.version == 1 && R.paciente.nombre == 'Iris Z' && R.secciones.length == 7 && R.criterios.length == 1 && !/<(div|span|section|svg)/.test(J(R.secciones.map(s => { const c = Object.assign({}, s); delete c.variables; return c; }))));
    T('Informe estructurado: la vista previa sale de él (mismos ids y mismo orden)', JSON.stringify(R.secciones.map(s => s.id)) == JSON.stringify(nSec()));
    T('Informe estructurado: prescrito y realizado diferenciados (realizado: null)', R.secciones.find(s => s.id == 'ejercicio').prescrito === true && R.secciones.find(s => s.id == 'ejercicio').realizado === null); }

  // ============ 8. Sin datos ============
  elige('i2');
  T('Paciente sin lesiones ni tests: no falla y lo explica', /no tiene lesiones registradas/.test(txt('#app')) && !errs.length);
  ev("(()=>{const c=infiCfgW('i2');['historial','evolucion','anotaciones','objetivos','tests','ejercicio'].forEach(s=>c.sec[s]=true)})()"); ev('render()');
  clk('[data-a=infivista][data-v=prev]');
  T('Paciente vacío: la vista previa no inventa nada (sin apartados con contenido) y lo dice', nSec().length == 0 && /No hay nada que enseñar/.test(txt('#app')) && !/NaN|undefined|null/.test(txt('#app')));
  T('Paciente vacío: el informe no le añade nada al leer (el registro queda igual)', J(ev("infiPac('i2')")) == i2antes);
  elige('i3');
  ev("(()=>{const c=infiCfgW('i3');c.per={sin:false,desde:'2026-11-01',hasta:''}})()"); ev('render()');
  T('Lesión sin fecha de inicio real: con periodo no se incluye y se avisa', /sin fecha de inicio real/.test(txt('#app')));
  clk('[data-a=infivista][data-v=prev]');
  T('Lesión sin fecha real: la vista previa también avisa', /no se puede incluir/.test(txt('#app')));
  ev("infiCfgW('i3').per={sin:true,desde:'',hasta:''}"); clk('[data-a=infivista][data-v=cfg]');
  T('Lesiones de Kira: resumen de la antigua sin historial (fiable) y de la de fecha imposible (no calculable)', (() => { clk('[data-a=infivista][data-v=prev]'); const t = txt('#app'); return /Antigua/.test(t) && /No se pueden calcular/.test(t) && /19 días|19\s*días/.test(txt('.infil[data-les=M3]')); })());

  // ============ 9. Pintar no escribe; resto intacto ============
  const antes = fs();
  elige('i1'); clk('[data-a=infivista][data-v=prev]'); clk('[data-a=infivista][data-v=cfg]'); ev('render()');
  T('Pintar y recorrer la pantalla no escribe en los datos, grupos ni localStorage', fs() == antes);
  T('La configuración vive solo en INF (memoria): no está en st ni en localStorage', !/infi|"ev":\{"vars"/.test(fs()) && ev("Object.keys(INF.ind.cfg).sort().join()") == 'i1,i2,i3');
  T('Individuales sigue accesible tras volver a la portada y entrar de nuevo (conserva la configuración)', (() => { clk('[data-a=infvol]'); clk('[data-a=infgo][data-v=ind]'); elige('i1'); return ev("infiCfgR('i1').sec.tests") === true; })());
  T('Gestionar grupos y Colectivos siguen funcionando', (() => { clk('[data-a=infvol]'); clk('[data-a=infgo][data-v=col]'); const a = !!q('.inublk,.infcfgc,.card'); clk('[data-a=infvol]'); clk('[data-a=infgo][data-v=gest]'); const b = /grupo/i.test(txt('#app')); clk('[data-a=infvol]'); return a && b; })());
  T('Sin errores en consola', !errs.length);
});
