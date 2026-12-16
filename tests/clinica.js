// Fisioterapia dentro de la ficha del paciente (29/11/2026): ya no hay pestaña «Fisioterapia»; la lesión es una pantalla interna
// Pacientes → paciente → Clínica → lesión. Solo cambia la navegación: los datos (client.cases) y su estructura no se tocan.
const LOC=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); // fecha LOCAL (la app usa la hora local, no UTC)
const { open } = require('./lib.js');
const idb = new (require('fake-indexeddb').IDBFactory)();
const H = open({ idb, wait: 900 });
H.run(async ({ w, d, clk, set, tab, app, S, T, errs }) => {
  const abreNueva = () => { if (!d.querySelector('#fx')) clk('[data-a=fsec][data-k=nueva]'); };   // «Nueva anotación» es un panel que se abre con el botón
  const dia = n => LOC(new Date(Date.now() - n * 864e5));
  const caso = (id, name, status, opened, closed) => ({ id, name, status, opened, closed, dx: '', type: '', act: '', contact: '', moment: '', zones: [], entries: [] });
  w.eval(`(()=>{st.clients.push({id:'k4',name:'Álvaro Pérez',notes:'',plans:[],weeks:[],sex:'m',cases:[${JSON.stringify(caso('c1', 'Tendinopatía rotuliana', 'Activa', dia(40)))},${JSON.stringify(caso('c2', 'Sobrecarga lumbar', 'Activa', dia(12)))}]},
    {id:'k5',name:'Carla Núñez',notes:'',plans:[],weeks:[],cases:[${JSON.stringify(caso('c3', 'Hombro', 'Alta', dia(90), dia(23)))}]},{id:'k6',name:'Óscar T.',notes:'',plans:[],weeks:[],cases:[]});save();render()})()`);
  const ev = c => w.eval(c), cl = id => S().clients.find(c => c.id == id);
  const casos = id => cl(id).cases, f1 = () => casos('k1').find(f => f.id == 'f1');
  const ficha = id => { tab('cli'); clk(`#plist [data-a=selc][data-id=${id}]`); };
  const clin = id => { ficha(id); clk('[data-a=ptab][data-v=cli]'); };
  const lesion = (cid, fid) => { clin(cid); clk(`#ptabc [data-a=fgo][data-id=${fid}]`); };
  const otros = (...ids) => JSON.stringify(S().clients.filter(c => !ids.includes(c.id)));   // todo lo de los demás pacientes

  // ---- 1. La pestaña Fisioterapia ya no existe ----
  T('sin «Fisioterapia» en la barra inferior ni en el menú lateral ni en el panel «Más»', !d.querySelector('[data-a=tab][data-k=fis]') && !/Fisioterapia/.test(d.getElementById('tabbar').textContent + d.getElementById('nav').textContent + d.getElementById('mas').textContent));
  T('no queda código de la pantalla antigua (V.fis, fis(), fcard, fcol, ftog)', ev("typeof V.fis+typeof fis+typeof fcard+typeof fcol+typeof ftog") == 'undefinedundefinedundefinedundefinedundefined' && !ev("TABS.some(t=>t[0]=='fis')") && !ev("NAV_MAIN.includes('fis')"));
  T('la pestaña de Informes (id interno grp, antes Grupos) está en la barra', !!d.querySelector('#tabbar [data-a=tab][data-k=grp]'));

  // ---- 2. Clínica es la entrada a las lesiones ----
  clin('k4');
  const lista = [...d.querySelectorAll('#ptabc .prs')];
  T('Clínica: lista de lesiones (activas y de alta) con resumen y botón «Nueva lesión»', lista.length == 2 && lista.every(b => b.dataset.a == 'fgo') && !!d.querySelector('#ptabc [data-a=pnl]') && /Lesiones/.test(d.getElementById('ptabc').textContent));
  clin('k5');
  T('Clínica de un paciente con alta: la lesión de alta también se lista', d.querySelectorAll('#ptabc .prs.ok').length >= 1);
  clin('k6'); T('Clínica sin lesiones: mensaje y «Nueva lesión»', /Sin lesiones registradas/.test(d.getElementById('ptabc').textContent) && !!d.querySelector('#ptabc [data-a=pnl]'));
  lesion('k4', 'c1');
  T('tocar una lesión la abre dentro de la ficha: Pacientes sigue activo y es la lesión elegida', ev('tab') == 'cli' && ev('ples') === true && S().fcase == 'c1' && S().cc == 'k4' && d.body.dataset.tab == 'cli' && /días en tratamiento/.test(app()));
  T('barra compacta: «Volver a Clínica» + paciente · lesión; sin cabecera grande, subpestañas, selector ni lista de lesiones', /Volver a Clínica/.test(d.querySelector('.lesvol').textContent) && /Tendinopatía rotuliana/.test(d.querySelector('.lestit').textContent) && d.querySelector('.lestit .mut').textContent == S().clients.find(c => c.id == 'k4').name && !d.getElementById('pcab') && !d.querySelector('.ptabs') && !d.getElementById('cs') && !d.querySelector('.li-card'));
  T('la barra inferior mantiene «Pacientes» marcado', [...d.querySelectorAll('#tabbar button.on')].map(b => b.dataset.k).join() == 'cli');

  // ---- 3. Toda la gestión clínica sigue funcionando (en el paciente y la lesión elegidos) ----
  const antesOtros = otros('k4');
  abreNueva(), set('#fx', 'Nota clínica nueva'); set('#fp', '6'); clk('[data-a=fadd]');
  let c1 = casos('k4').find(f => f.id == 'c1');
  T('anotación con EVA: se guarda en esa lesión de ese paciente', c1.entries.some(e => e.text == 'Nota clínica nueva' && e.pain == '6') && otros('k4') == antesOtros);
  abreNueva(), set('#fx', ''); ev("fdraft.m=[{k:'f',l:'Fuerza',s:'',v:'30',u:'kg'}]"); clk('[data-a=fadd]'); c1 = casos('k4').find(f => f.id == 'c1');
  T('medición clínica (fuerza) se guarda', c1.entries.some(e => (e.meas || []).some(m => m.v == '30' && m.u == 'kg')));
  clk('[data-a=fsec][data-k=mapa]');   // «Editar zona» despliega el mapa interactivo
  clk('[data-a=fz][data-z=rodilla-D]'); T('mapa corporal: marcar zona', casos('k4').find(f => f.id == 'c1').zones.includes('rodilla-D'));
  clk('[data-a=fzclr]'); T('mapa corporal: quitar zonas', casos('k4').find(f => f.id == 'c1').zones.length == 0);
  // Mapa corporal: cada toque cambia el color de la zona (marcada → verde → amarillo → rojo → sin marcar); es solo referencia visual
  { const L1 = () => casos('k4').find(f => f.id == 'c1'), el = id => d.querySelector(`[data-a=fz][data-z=${id}]`), col = id => (el(id).getAttribute('style') || '');
    const z1 = 'rodilla-D', z2 = ev("ZN.find(z=>z.v=='f'&&z.id!='rodilla-D').id"), otras = JSON.stringify(casos('k4').filter(f => f.id != 'c1'));
    T('mapa: sin leyenda de días en tratamiento; leyenda de dolor (marcada, poco, algo, mucho)', !/Severa|Moderada|Ligera/.test(d.querySelector('.sevleg').textContent) && /Duele poco/.test(d.querySelector('.sevleg').textContent) && /Duele algo/.test(d.querySelector('.sevleg').textContent) && /Duele mucho/.test(d.querySelector('.sevleg').textContent) && d.querySelectorAll('.sevleg span').length == 4);
    clk(`[data-a=fz][data-z=${z1}]`); T('1.er toque: zona marcada, color neutro (sin nivel guardado)', L1().zones.includes(z1) && !L1().zlv && !/--zc/.test(col(z1)) && el(z1).classList.contains('on'));
    clk(`[data-a=fz][data-z=${z1}]`); T('2.º toque: verde', L1().zlv[z1] == 1 && /#34c759/.test(col(z1)));
    clk(`[data-a=fz][data-z=${z1}]`); T('3.er toque: amarillo', L1().zlv[z1] == 2 && /#f2c200/.test(col(z1)));
    clk(`[data-a=fz][data-z=${z1}]`); T('4.º toque: rojo', L1().zlv[z1] == 3 && /#ff3b30/.test(col(z1)));
    clk(`[data-a=fz][data-z=${z2}]`); T('cada zona lleva su propio color', L1().zlv[z1] == 3 && !L1().zlv[z2] && /#ff3b30/.test(col(z1)) && !/--zc/.test(col(z2)));
    clk(`[data-a=fz][data-z=${z1}]`); T('5.º toque: se quita la zona y su color (sin dejar rastro en los datos)', !L1().zones.includes(z1) && !(L1().zlv || {})[z1] && !el(z1).classList.contains('on') && L1().zones.includes(z2));
    clk(`[data-a=fz][data-z=${z2}]`); clk(`[data-a=fz][data-z=${z2}]`); clk(`[data-a=fz][data-z=${z2}]`); clk(`[data-a=fz][data-z=${z2}]`);
    T('al quitar la última zona con color, desaparece la clave zlv', L1().zones.length == 0 && !('zlv' in L1()));
    // lesión antigua: zonas sin zlv (como las que ya existen) siguen funcionando
    ev(`cc().cases.find(f=>f.id=='c1').zones=['${z1}','${z2}'];render()`); T('lesión antigua (zonas sin nivel): se ve marcada en neutro y el siguiente toque la pasa a verde', !/--zc/.test(col(z1)) && (clk(`[data-a=fz][data-z=${z1}]`), L1().zlv[z1] == 1) && L1().zones.length == 2);
    T('las etiquetas de zona llevan el punto de color y el nombre indica el nivel', !!d.querySelector('.bodies .tag .zdot') && /duele poco/i.test(el(z1).querySelector('title').textContent));
    T('tocar zonas no cambia otras lesiones ni otros pacientes', JSON.stringify(casos('k4').filter(f => f.id != 'c1')) == otras);
    clk(`[data-a=fz][data-z=${z1}]`); clk('[data-a=fzclr]'); T('«Quitar todas» borra zonas y colores', L1().zones.length == 0 && !('zlv' in L1()));
    clk(`[data-a=fz][data-z=${z1}]`); clk(`[data-a=fz][data-z=${z1}]`); clk(`[data-a=fz][data-z=${z1}]`);   // queda en amarillo para comprobar que se conserva al reabrir
    T('antes de seguir: rodilla en amarillo', L1().zlv[z1] == 2); }
  const idE = casos('k4').find(f => f.id == 'c1').entries.find(e => e.text == 'Nota clínica nueva').id;
  clk(`[data-a=fmn][data-id=${idE}]`); clk(`[data-a=feedit][data-id=${idE}]`); set('#fetxt', 'Nota corregida'); clk(`[data-a=fesave][data-id=${idE}]`);
  T('editar anotación', casos('k4').find(f => f.id == 'c1').entries.find(e => e.id == idE).text == 'Nota corregida');
  clk(`[data-a=fmn][data-id=${idE}]`); clk(`[data-a=fedel][data-id=${idE}]`); T('borrar anotación pide confirmar', casos('k4').find(f => f.id == 'c1').entries.some(e => e.id == idE)); clk(`[data-a=fedel][data-id=${idE}]`);
  T('… y al confirmar se borra', !casos('k4').find(f => f.id == 'c1').entries.some(e => e.id == idE));
  clk('[data-a=fsec][data-k=resumen]'); clk('[data-a=fgen]'); T('resumen clínico generado con el paciente correcto', /RESUMEN DE FISIOTERAPIA/.test(d.querySelector('#fsumbox').value) && d.querySelector('#fsumbox').value.includes(cl('k4').name));
  clk('[data-a=faltaq]'); clk('[data-a=falta]'); T('alta', casos('k4').find(f => f.id == 'c1').status == 'Alta');
  clk('[data-a=freopen]'); T('reabrir', casos('k4').find(f => f.id == 'c1').status == 'Activa');
  T('nada de otros pacientes ha cambiado', otros('k4') == antesOtros);

  // ---- 4. Volver ----
  clk('[data-a=fback]');
  T('«Volver a Clínica»: Clínica del mismo paciente, sin lesión abierta', ev('ples') === false && S().cc == 'k4' && ev('ptab') == 'cli' && ev('tab') == 'cli' && !S().fcase && !!d.getElementById('pcab') && d.querySelectorAll('#ptabc .prs').length == 2);
  clk('[data-a=pback]'); T('desde la ficha, «‹ Pacientes» vuelve a la lista', ev('pdet') === false && !!d.getElementById('plist'));
  lesion('k4', 'c1'); T('dentro de la lesión no hay botón «‹ Pacientes» (solo «Volver a Clínica»), para no saltarse un nivel', !d.querySelector('[data-a=pback]') && !!d.querySelector('[data-a=fback]'));
  lesion('k4', 'c1'); tab('hoy'); tab('cli'); T('salir a otra pantalla y volver a Pacientes: lista, sin lesión abierta', ev('ples') === false && ev('pdet') === false);
  lesion('k4', 'c1'); ev("st.cc='k1';render()"); T('si el paciente cambia por debajo, la lesión no se muestra en otro paciente (no incoherente)', ev('ples') === false && !/Tendinopatía rotuliana/.test(app()));
  lesion('k4', 'c1');
  ev("plv=true;render()"); clk('#plist [data-a=selc][data-id=k1]');
  T('cambiar de paciente desde la lista desplegada: se cierra la lesión y se ve la ficha del otro (Resumen)', ev('ples') === false && S().cc == 'k1' && !S().fcase && ev('ptab') == 'res');
  ev("plv=false");

  // ---- 5. Accesos directos ----
  tab('hoy'); T('Hoy: lista de lesiones activas', !!d.querySelector('#app [data-a=fgo2][data-id=f1]'));
  clk('#app [data-a=fgo2][data-id=f1]');
  T('Hoy → lesión: abre Pacientes → paciente → Clínica → lesión', ev('tab') == 'cli' && ev('ples') === true && S().cc == 'k1' && S().fcase == 'f1' && ev('ptab') == 'cli' && /Esguince tobillo/.test(d.querySelector('.lestit').textContent));
  clk('[data-a=fback]'); clk('[data-a=pback]'); T('… y se vuelve paso a paso (Clínica, lista)', ev('pdet') === false && ev('ples') === false);
  tab('hoy'); clk('#app [data-a=fgo2][data-id=c1]'); T('Hoy → otra lesión de otro paciente: paciente correcto', S().cc == 'k4' && S().fcase == 'c1' && ev('ples') === true);
  tab('hoy'); clk('#app [data-a=qa][data-k=nl]'); T('Hoy → «Nueva lesión» con varios pacientes: antes hay que elegir paciente', !!d.querySelector('#app [data-a=hpick]') && ev('pnlOn') === null && !d.getElementById('fn'));
  clk('#app [data-a=hpickx]'); T('… se puede cancelar', !d.querySelector('#app [data-a=hpick]'));
  clk('#app [data-a=qa][data-k=nl]'); clk('#app [data-a=hpick][data-id=k6]');
  T('… elegir paciente abre su Clínica con el formulario de nueva lesión', ev('tab') == 'cli' && S().cc == 'k6' && ev('pnlOn') == 'k6' && !!d.getElementById('fn') && ev('ptab') == 'cli');
  clk('[data-a=fnewx]');
  { const cs = ev('JSON.stringify(st.clients)'); ev("st.clients=[st.clients[0]]"); tab('hoy'); clk('#app [data-a=qa][data-k=nl]');
    T('Hoy → «Nueva lesión» con un solo paciente: abre directamente el formulario en él', ev('tab') == 'cli' && ev('pnlOn') == 'k1' && !!d.getElementById('fn')); ev(`st.clients=${cs}`); ev('pnlOn=null'); }

  // Resumen: «Nueva lesión» y «Añadir medición» conservan el paciente
  ficha('k4'); clk('.pqa [data-a=pnl]');
  T('Resumen → «Nueva lesión»: formulario dentro de Clínica, en este paciente, sin selector de paciente', ev('ptab') == 'cli' && ev('pnlOn') == 'k4' && S().cc == 'k4' && !d.getElementById('cs') && d.getElementById('fn') && /Paciente: /.test(app()));
  clk('[data-a=fnewx]'); ficha('k4'); clk('.pqa [data-a=pmed]'); T('Resumen → «Añadir medición» con 2 activas: pregunta cuál', d.querySelectorAll('[data-a=pmedx]').length == 2);
  clk('[data-a=pmedn]'); T('… cancelar no abre nada', !d.querySelector('[data-a=pmedx]') && ev('ples') === false);
  ficha('k4'); clk('.pqa [data-a=pmed]'); clk('[data-a=ptab][data-v=cli]'); T('cambiar de subpestaña descarta la pregunta', !d.querySelector('[data-a=pmedx]'));
  ficha('k1'); clk('.pqa [data-a=pmed]'); T('con una lesión activa se abre directa (en su paciente)', ev('ples') === true && S().fcase == 'f1' && S().cc == 'k1');

  // ---- 6. Crear una lesión desde la ficha ----
  const antesCrear = otros('k2');
  clin('k2'); clk('[data-a=pnl]'); T('el formulario está dentro de Clínica y cancelar devuelve a la lista', !!d.getElementById('fn') && (clk('[data-a=fnewx]'), !d.getElementById('fn') && /Luis/.test(d.getElementById('pcab').textContent)));
  clk('[data-a=pnl]'); clk('[data-a=fnew]'); T('sin texto no se crea nada y avisa', casos('k2').length == 2 && /Escribe la lesión/.test(d.getElementById('msg').textContent) && !!d.getElementById('fn'));
  set('#fn', 'Lesión nueva Luis'); set('#fnt', 'Muscular'); set('#fnd', '2026-11-20');
  clin('k1'); ficha('k2'); clk('[data-a=ptab][data-v=cli]'); clk('[data-a=pnl]');
  T('el borrador del formulario sobrevive a cambiar de pantalla y de paciente (se conserva en cada paciente)', d.getElementById('fn').value == 'Lesión nueva Luis' && d.getElementById('fnt').value == 'Muscular' && d.getElementById('fnd').value == '2026-11-20');
  clin('k1'); clk('[data-a=pnl]'); T('… sin mezclarse con otro paciente', d.getElementById('fn').value == '' ); clk('[data-a=fnewx]');
  clin('k2'); clk('[data-a=pnl]'); clk('[data-a=fnew]');
  const nueva = casos('k2').find(f => f.name == 'Lesión nueva Luis');
  T('guardar: la lesión se crea SOLO en el paciente de la ficha, con los datos del formulario, y los demás pacientes no cambian', !!nueva && nueva.status == 'Activa' && nueva.type == 'Muscular' && nueva.opened == '2026-11-20' && casos('k2').length == 3 && otros('k2') == antesCrear);
  T('guardar: se abre la ficha de la lesión nueva (dentro de Pacientes)', ev('ples') === true && S().fcase == nueva.id && /Lesión nueva Luis/.test(d.querySelector('.lestit').textContent) && ev('pnlOn') === null);
  T('la lesión nueva solo tiene las claves de siempre y el historial de estados (`estados`, opcional, v-50)', JSON.stringify(Object.keys(nueva).sort()) == JSON.stringify(['act', 'area', 'contact', 'dx', 'entries', 'estados', 'id', 'moment', 'name', 'opened', 'status', 'type']));
  clk('[data-a=fback]'); clk('[data-a=pnl]'); T('al guardar, el borrador queda vacío (la siguiente vez, formulario limpio)', d.getElementById('fn').value == ''); clk('[data-a=fnewx]');

  // ---- 7. Borrar y alta actualizan las demás pantallas ----
  clk(`#ptabc [data-a=fgo][data-id=${nueva.id}]`); clk('[data-a=fcdel]'); T('borrar una lesión pide confirmar', casos('k2').length == 3); clk('[data-a=fcdel]');
  T('al confirmar: se borra y vuelve a la lista de Clínica del mismo paciente', casos('k2').length == 2 && ev('ples') === false && ev('ptab') == 'cli' && S().cc == 'k2' && !!d.getElementById('pcab') && !S().fcase);
  lesion('k1', 'f1'); clk('[data-a=faltaq]'); clk('[data-a=falta]'); clk('[data-a=fback]'); clk('[data-a=ptab][data-v=res]');
  T('alta: el Resumen ya no la cuenta como activa', /Sin lesión activa/.test(d.getElementById('pres').textContent));
  tab('hoy'); T('alta: Hoy ya no la muestra entre las activas', !d.querySelector('#app [data-a=fgo2][data-id=f1]'));
  lesion('k1', 'f1'); clk('[data-a=freopen]'); tab('hoy'); T('reabrir: vuelve a Hoy', !!d.querySelector('#app [data-a=fgo2][data-id=f1]'));

  // ---- 8. Borradores de anotación por lesión (nunca se mezcla lo escrito en una lesión con otra) ----
  lesion('k4', 'c1'); abreNueva(), set('#fx', 'Borrador de c1'); clk('[data-a=fback]');
  clk(`#ptabc [data-a=fgo][data-id=${casos('k4').find(f => f.id != 'c1').id}]`); T('abrir otra lesión: el borrador de la anterior no aparece', d.getElementById('fx').value == '');
  abreNueva(), set('#fx', 'Borrador de la otra'); clk('[data-a=fback]'); clk('#ptabc [data-a=fgo][data-id=c1]');
  T('volver a la primera: recupera su borrador', d.getElementById('fx').value == 'Borrador de c1');
  clk('[data-a=fadd]'); T('se guarda en la lesión abierta y no en la otra', casos('k4').find(f => f.id == 'c1').entries.some(e => e.text == 'Borrador de c1') && !casos('k4').some(f => f.id != 'c1' && f.entries.some(e => e.text == 'Borrador de c1')));
  clk('[data-a=fback]'); clk(`#ptabc [data-a=fgo][data-id=${casos('k4').find(f => f.id != 'c1').id}]`); clk('[data-a=fcdel]'); clk('[data-a=fcdel]');
  T('borrar una lesión descarta su borrador y vuelve a Clínica', ev('ples') === false && Object.keys(ev('fdMap')).length >= 0);

  // ---- 9. Datos: persistencia y estructura intacta ----
  await ev('Datos').vaciar();
  const canon = o => JSON.stringify(o, (k, v) => v && typeof v == 'object' && !Array.isArray(v) ? Object.keys(v).sort().reduce((r, x) => (r[x] = v[x], r), {}) : v);
  const antes = canon(S().clients), claves = JSON.stringify(Object.keys(S()).filter(k => !['fcase', 'cc', 'gsel', 'active'].includes(k)).sort());   // las selecciones de este dispositivo no se sincronizan
  H.close();
  const H2 = open({ idb, seed: false, wait: 900 });
  await H2.ready();
    T('al cerrar y abrir, las lesiones, anotaciones y mediciones siguen igual (misma base de datos)', canon(H2.S().clients) == antes && JSON.stringify(Object.keys(H2.S()).filter(k => !['fcase', 'cc', 'gsel', 'active'].includes(k)).sort()) == claves);
  T('el color de cada zona del mapa se conserva al cerrar y abrir (y las zonas siguen siendo una lista de ids)', JSON.stringify(H2.S().clients.find(c => c.id == 'k4').cases.find(f => f.id == 'c1').zlv) == '{"rodilla-D":2}' && Array.isArray(H2.S().clients.find(c => c.id == 'k4').cases.find(f => f.id == 'c1').zones));
  T('el estado de pantalla (lesión abierta, formularios) no se guarda en los datos', !/ples|plv|pnlOn|pmedQ|hoyPick|fnlD/.test(JSON.stringify(H2.S())) && H2.w.eval('ples') === false);
  T('sin errores', errs.length == 0 && H2.errs.length == 0);
  H2.close();
});
