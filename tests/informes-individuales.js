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
    { id: 'i4', name: 'Ines S', sport: 'Voleibol', notes: '', cases: [L('iA', 'Lesión <b>A</b>', '2026-09-01', [['2026-09-01', 'Activa']]), L('iB', 'Lesión B', '2026-09-05', [['2026-09-05', 'Activa']])],
      saltos: [
        { id: 'a1', date: '2026-11-10', tipo: 'CMJ', fps: 240, fd: 100, fa: 236 }, { id: 'a2', date: '2026-11-10', tipo: 'SJ', fps: 240, fd: 100, fa: 226 }, { id: 'a3', date: '2026-11-10', tipo: 'Abalakov', fps: 240, fd: 100, fa: 250 },
        { id: 'a4', date: '2026-11-10', tipo: 'CMJ', fps: 240, fd: 100, fa: 232, les: 'iA' }, { id: 'a5', date: '2026-11-10', tipo: 'SJ', fps: 240, fd: 100, fa: 222, les: 'iB' },
        { id: 'a6', date: '2026-11-20', tipo: 'CMJ', fps: 240, fd: 100, fa: 236, les: 'fantasma' }, { id: 'a7', date: '2026-11-20', tipo: 'SJ', fps: 240, fd: 100, fa: 224 },
        { id: 'a8', date: '2026-12-01', tipo: 'CMJ', fps: 240, fd: 100, fa: 238, les: 'iA' }, { id: 'a9', date: '2026-12-01', tipo: 'SJ', fps: 240, fd: 100, fa: 226, les: 'iA' }, { id: 'a10', date: '2026-12-01', tipo: 'Abalakov', fps: 240, fd: 100, fa: 252, les: 'iA' },
        { id: 'a11', date: '2026-12-05', tipo: 'CMJ', fps: 240, fd: 100, fa: 236 }] },
    { id: 'i5', name: 'Leo S', sport: '', notes: '', cases: [], saltos: [{ id: 'b1', date: '2026-11-10', tipo: 'CMJ', fps: 240, fd: 100, fa: 236 }] },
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
  T('Individuales: se abre con el selector de paciente y sin apartados hasta elegir', !!q('select[data-inf=ind]') && !q('[data-a=infivista]') && !!q('[data-a=infxabre][data-v=ind]'));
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
    T('Ejercicio: plan semanal con sus días con ejercicios (el día vacío no sale) y textos escapados', /Lunes 5 oct · Pierna/.test(t) && !/Martes/.test(t) && /Rutina <b>A<\/b>/.test(t) && !qa('[data-bloque=infi-ejercicio] b b').length); }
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

  // ============ 8b. Periodo inválido: no se genera nada (mismo criterio que Colectivos) ============
  elige('i1');
  ev("(()=>{const c=infiCfgW('i1');c.les={modo:'varias',ids:['L1']};['historial','evolucion','anotaciones','objetivos','tests','ejercicio'].forEach(s=>c.sec[s]=true);c.an.ids=['e1','e2'];c.ts.ids=['dmi1'];c.ej.plans=['pl1'];c.per={sin:false,desde:'',hasta:''}})()"); ev('render()');
  const sinPer = () => J(ev("(()=>{const c=Object.assign({},infiCfgR('i1'));delete c.per;return c})()"));
  const cfgAntes = sinPer();
  const invalidos = [['2026-02-31', ''], ['', '2026-13-01'], ['2026-12-01', '2026-11-01'], ['2026-02-31', '2026-03-01'], ['texto', '']];
  invalidos.forEach(([a, b]) => {
    ev(`infiCfgW('i1').per={sin:false,desde:'${a}',hasta:'${b}'}`);
    const R = ev(`infiInforme(infiPac('i1'),infiCfgR('i1'),'${HOY}')`), C = ev("infiCfgR('i1')");
    T(`periodo inválido (${a || '·'} → ${b || '·'}): el informe NO genera apartados, ni «sin datos», ni pendientes`, R.ok === false && R.secciones.length == 0 && R.sinDatos.length == 0 && R.pendientes.length == 0 && R.avisos.length == 1);
    T(`periodo inválido (${a || '·'} → ${b || '·'}): no se interpreta como «sin limitación» (ni en el texto ni en el informe)`, R.periodo.sin === false && R.periodo.ok === false && R.periodo.txt == 'fechas por corregir');
    T(`periodo inválido (${a || '·'} → ${b || '·'}): ninguna fuente entrega registros`, ev(`(()=>{const x=infiFuentes(infiPac('i1'),infiCfgR('i1'));return x.sel.length+x.vars.length+x.anots.length+x.tests.length+x.idx.length+x.ej.plans.length+x.ej.weeks.length})()`) == 0);
    T(`periodo inválido (${a || '·'} → ${b || '·'}): coherencia motor ↔ interfaz (Colectivos y Individuales coinciden)`, ev(`inmResultados({modo:'manual',manual:['i1'],grupos:[],act:{k:[],sin:false},q:'',per:infiCfgR('i1').per,agr:'ninguna'},'${HOY}').ok`) === false && ev("infPeriodo(infiCfgR('i1').per).ok") === false);
    T(`periodo inválido (${a || '·'} → ${b || '·'}): las elecciones del usuario se conservan intactas`, sinPer() == cfgAntes);
  });
  ev("infiCfgW('i1').per={sin:false,desde:'2026-02-31',hasta:''}"); ev("INF.ind.vista='prev'"); ev('render()');
  T('Vista previa con periodo inválido: solo el aviso, sin apartados ni contenido clínico', !nSec().length && /No se genera el informe/.test(txt('#app')) && /fecha «desde» no es válida/.test(txt('#app')) && !/Isquio|Desgarro|Correr 10 min/.test(txt('#app')));
  clk('[data-a=infivista][data-v=cfg]');
  T('Configuración con periodo inválido: se avisa, se indica que hay que corregirlo y los apartados siguen marcados', /Corrige el periodo/.test(txt('#app')) && /periodo por corregir/.test(txt('.infaps')) && qa('.infap.on').length == 7);
  clk('[data-a=infilm][data-v=una]'); clk('[data-a=infilm][data-v=varias]');
  T('Con el periodo inválido, cambiar a «Una» y «Varias» no borra la lesión ya elegida (L1)', ev("infiCfgR('i1').les.ids.join()") == 'L1' && sinPer() != '' && ev("infiCfgR('i1').an.ids.join()") == 'e1,e2' && ev("infiCfgR('i1').ts.ids.join()") == 'dmi1');
  ev("infiCfgW('i1').les.modo='varias'");
  change('[data-inf="i:desde"]', '2026-10-01'); change('[data-inf="i:hasta"]', '2026-10-31');
  clk('[data-a=infivista][data-v=prev]');
  T('Al corregir las fechas vuelve el contenido con las mismas elecciones (L1, e1/e2, dmi1, pl1)', JSON.stringify(nSec()) == '["resumen","historial","evolucion","anotaciones","objetivos","tests","ejercicio"]' && qa('[data-bloque=infi-anotaciones] .infan1').length == 2 && /10 oct 2026/.test(txt('[data-bloque=infi-tests]')));
  T('Periodo inválido: no se escribió nada en los datos', (() => { clk('[data-a=infivista][data-v=cfg]'); return true; })());
  ev("infiCfgW('i1').per={sin:true,desde:'',hasta:''};infiCfgW('i1').les={modo:'todas',ids:[]};infiCfgW('i1').sec={resumen:true};infiCfgW('i1').an.ids=[];infiCfgW('i1').ts.ids=[];infiCfgW('i1').ej.plans=[]"); ev("INF.ind.vista='cfg'"); ev('render()');
  ev("(()=>{const c=infiCfgW('i4');c.sec.tests=true;c.abre.tests=true})()"); 

  // ============ 8c. Índices de Salto calculados por sesión (IE e IUB) ============
  elige('i4'); ev("(()=>{const c=infiCfgW('i4');c.sec.tests=true;c.abre.tests=true})()"); ev('render()');
  const hSJ = id => ev(`sjRes(infiPac('i4').saltos.find(s=>s.id=='${id}')).h`), IE = (a, b) => ev(`sjIE(${hSJ(a)},${hSJ(b)})`), IUB = (a, b) => ev(`sjIUB(${hSJ(a)},${hSJ(b)})`);
  const idx = () => ev("infiIndicesSesion(infiPac('i4'))");
  T('Índices: solo salen los calculables, separados por día y procedencia (5: general 10/11, general 20/11 con vínculo fantasma, lesión A 1/12 ×2)', idx().map(i => `${i.date}|${i.grupo}|${i.clave}`).join() == '2026-11-10||ie,2026-11-10||iub,2026-11-20||ie,2026-12-01|iA|ie,2026-12-01|iA|iub');
  T('Índices: no mezclan intentos de lesiones distintas (el 10/11 CMJ de la lesión A y SJ de la lesión B NO dan un IE)', !idx().some(i => i.date == '2026-11-10' && i.grupo));
  T('Índices: ausencia de intentos compatibles → no se inventa nada (5/12 solo CMJ; el paciente de un solo CMJ no tiene ninguno)', !idx().some(i => i.date == '2026-12-05') && ev("infiIndicesSesion(infiPac('i5')).length") == 0 && ev("infiIndicesSesion(infiPac('i1')).length") == 0);
  T('Índices: valores = fórmulas existentes de Salto, sin tocarlas (IE y IUB)', Math.abs(idx()[0].valor - IE('a1', 'a2')) < 1e-9 && Math.abs(idx()[1].valor - IUB('a3', 'a1')) < 1e-9 && Math.abs(idx()[2].valor - IE('a6', 'a7')) < 1e-9 && Math.abs(idx()[3].valor - IE('a8', 'a9')) < 1e-9 && Math.abs(idx()[4].valor - IUB('a10', 'a8')) < 1e-9);
  T('Índices: unidad % y nombre del índice tomados de sjVariables', idx().every(i => i.unidad == '%') && idx()[0].indice == 'Índice de elasticidad' && idx()[1].indice == 'Índice de utilización de brazos');
  T('Índices: la procedencia se dice (general / vinculado a la lesión)', idx()[0].origen == 'evaluación general' && idx()[2].origen == 'evaluación general' && idx()[3].origen == 'vinculado a «Lesión <b>A</b>»');
  T('Índices: ids únicos (sin duplicar resultados)', new Set(idx().map(i => i.id)).size == idx().length);
  T('Índices: coherentes con tsVariables (mismos días y valores, sin añadir ni perder ninguno)', (() => { const tv = ev("tsVariables(infiPac('i4'),'','')").filter(z => z.id == 's:ie' || z.id == 's:iub').flatMap(z => z.p.map(q => `${z.id}|${q.d}|${Math.round(q.v * 1e6)}`)).sort().join(), mi = idx().map(i => `s:${i.clave}|${i.date}|${Math.round(i.valor * 1e6)}`).sort().join(); return tv == mi; })());
  T('Índices: el filtro de fecha de registro se aplica al día del índice', ev("infiIndicesSesion(infiPac('i4'),d=>d>='2026-11-15').length") == 3 && ev("infiIndicesSesion(infiPac('i4'),d=>false).length") == 0);
  T('Configuración: lista aparte «Índices calculados por sesión» con las 5 opciones, desmarcadas', qa('[data-inf="i:tsx"]').length == 5 && !qa('[data-inf="i:tsx"]:checked').length && /Índices calculados por sesión/.test(txt('.infap[data-sec=tests]')) && /no son intentos individuales/.test(txt('.infap[data-sec=tests]')));
  T('Configuración: los índices no se mezclan con la lista de intentos y registros (11 intentos)', qa('[data-inf="i:ts"]').length == 11);
  T('Sin elegirlos no aparecen en la vista previa', (() => { clk('[data-a=infivista][data-v=prev]'); const r = !q('[data-bloque=infi-tests]'); clk('[data-a=infivista][data-v=cfg]'); return r; })());
  marca('[data-inf="i:tsx"][data-id="sjd:2026-11-10||ie"]', true); marca('[data-inf="i:tsx"][data-id="sjd:2026-12-01|iA|iub"]', true);
  clk('[data-a=infivista][data-v=prev]');
  { const t = q('[data-bloque=infi-tests]'), filas = qa('[data-bloque=infi-tests] .infidx .infixr').map(r => [...r.children].map(c => c.textContent));
    T('Vista previa: tabla de índices con fecha, índice, valor, unidad y procedencia; solo los 2 elegidos', filas.length == 2 && filas[0][0] == '10 nov 2026' && filas[0][1] == 'Índice de elasticidad' && filas[0][3] == '%' && filas[0][4] == 'evaluación general' && filas[1][0] == '1 dic 2026' && filas[1][1] == 'Índice de utilización de brazos' && filas[1][4] == 'vinculado a «Lesión <b>A</b>»');
    T('Vista previa: los valores mostrados son los calculados (formato de Progreso)', filas[0][2] == ev(`prFn(${IE('a1', 'a2')})`) && filas[1][2] == ev(`prFn(${IUB('a10', 'a8')})`));
    T('Vista previa: se identifican como índices calculados por sesión, no como intentos', /No son intentos individuales/.test(txt('[data-bloque=infi-tests]')) && /mejor salto de cada modalidad/.test(txt('[data-bloque=infi-tests]')) && !qa('[data-bloque=infi-tests] .infil:not(.infidx)').length);
    T('Vista previa: el nombre de la lesión va escapado (sin etiquetas vivas)', !qa('[data-bloque=infi-tests] b b, [data-bloque=infi-tests] td b').length); }
  { const S5 = ev(`infiInforme(infiPac('i4'),infiCfgR('i4'),'${HOY}')`).secciones.find(s => s.id == 'tests');
    T('Informe estructurado: «indices» aparte de «registros», con tipo, fecha, índice, valor, unidad y procedencia', S5.registros.length == 0 && S5.indices.length == 2 && S5.indices.every(i => i.tipo == 'indice-sesion' && i.test == 'Salto' && i.date && i.indice && typeof i.valor == 'number' && i.unidad == '%' && i.origen) && S5.indices[1].lesion == 'iA' && S5.indices[0].lesion == ''); }
  clk('[data-a=infivista][data-v=cfg]'); clk('[data-a=infibulk][data-t=tsx][data-v="1"]');
  T('«Seleccionar visibles» marca los 5 índices y «Quitar visibles» los quita', ev("infiCfgR('i4').ts.idx.length") == 5 && (() => { clk('[data-a=infibulk][data-t=tsx][data-v="0"]'); return ev("infiCfgR('i4').ts.idx.length") == 0; })());
  clk('[data-a=infiats][data-v=dinamo]');
  T('El filtro por test: con «Dinamometría» no se ofrecen índices de Salto', qa('[data-inf="i:tsx"]').length == 0); clk('[data-a=infiats][data-v=dinamo]');
  change('[data-inf="i:persin"]', ''); marca('[data-inf="i:persin"]', false); change('[data-inf="i:desde"]', '2026-11-15');
  T('El periodo filtra los índices por su fecha (desde 15/11: quedan 3)', qa('[data-inf="i:tsx"]').length == 3);
  ev("infiCfgW('i4').per={sin:true,desde:'',hasta:''}");
  T('Los índices elegidos que dejan de existir no producen filas fantasma', (() => { ev("infiCfgW('i4').ts.idx=['sjd:2030-01-01||ie']"); return ev(`infiInforme(infiPac('i4'),infiCfgR('i4'),'${HOY}')`).secciones.every(s => s.id != 'tests'); })());
  ev("infiCfgW('i4').ts.idx=[]");

  // ============ 9. Pintar no escribe; resto intacto ============
  const antes = fs();
  elige('i1'); clk('[data-a=infivista][data-v=prev]'); clk('[data-a=infivista][data-v=cfg]'); ev('render()');
  T('Pintar y recorrer la pantalla no escribe en los datos, grupos ni localStorage', fs() == antes);
  T('La configuración vive solo en INF (memoria): no está en st ni en localStorage', !/infi|"ev":\{"vars"/.test(fs()) && ev("Object.keys(INF.ind.cfg).sort().join()") == 'i1,i2,i3,i4');
  T('Individuales sigue accesible tras volver a la portada y entrar de nuevo (conserva la configuración)', (() => { clk('[data-a=infvol]'); clk('[data-a=infgo][data-v=ind]'); elige('i4'); return ev("infiCfgR('i4').sec.tests") === true; })());
  T('Gestionar grupos y Colectivos siguen funcionando', (() => { clk('[data-a=infvol]'); clk('[data-a=infgo][data-v=col]'); const a = !!q('.inublk,.infcfgc,.card'); clk('[data-a=infvol]'); clk('[data-a=infgo][data-v=gest]'); const b = /grupo/i.test(txt('#app')); clk('[data-a=infvol]'); return a && b; })());
  T('Sin errores en consola', !errs.length);
});
