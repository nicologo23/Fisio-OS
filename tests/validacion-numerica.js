// Validación numérica ESTRICTA (v-48) en Dinamometría y Salto: solo números enteros o decimales (coma o punto, un solo separador, cifras a los dos lados);
// nada de «12abc», «1,2,3», «1e3», «0x10», «5,», «-3»… Se mantienen los límites de cada campo, el cero es un valor válido (no «vacío»), una entrada mala impide guardar
// con aviso y sin perder lo escrito, y los umbrales mal escritos no se guardan. Cubre crear y editar, y el analizador de Salto y su formulario de edición.
const { open } = require('./lib.js');
const H = open({ before: w => { w.URL.createObjectURL = () => 'blob:prueba'; w.URL.revokeObjectURL = () => {}; } });
H.run(async ({ w, d, clk, set, tab, T, errs, S }) => {
  const ev = c => w.eval(c), J = JSON.stringify;
  const C = id => S().clients.find(x => x.id == id);
  const q = s => d.querySelector(s), txt = s => (q(s) || {}).textContent || '';
  const flashes = () => txt('#flash') || '';   // último aviso (si la app usa otro contenedor, se comprueba con ev)
  ev(`(()=>{const c=st.clients.find(x=>x.id=='k2');c.weight='80';c.cases=[];c.dinamos=[];c.saltos=[];save()})()`);

  // ================= 1. Función común =================
  const OK = { '12': 12, '12,5': 12.5, '12.5': 12.5, ' 7 ': 7, '0': 0, '0,0': 0, '007': 7, '0.25': 0.25, '100000': 100000 };
  Object.entries(OK).forEach(([k, v]) => T(`numEst acepta «${k}» → ${v}`, ev(`numEst(${J(k)})`) === v));
  const MAL = ['', ' ', '12abc', 'abc', '1,2,3', '1.2.3', '1.000,5', '1,000.5', '5,', '5.', ',5', '.5', '1e3', '1E3', '1,5e2', '0x10', '0b11', '-3', '+3', '3 4', '3-', '--3', 'Infinity', 'NaN', '٣', '１２', '12 kg', '1/2', '(5)', '5%'];
  MAL.forEach(k => T(`numEst rechaza «${k}»`, ev(`numEst(${J(k)})`) === null));
  T('numEst: null, undefined y objetos → null; un número guardado finito se acepta, NaN/Infinity no',
    ev('numEst(null)') === null && ev('numEst(undefined)') === null && ev('numEst({})') === null && ev('numEst([5])') === null && ev('numEst(3200)') === 3200 && ev('numEst(0)') === 0 && ev('numEst(NaN)') === null && ev('numEst(Infinity)') === null);
  T('un cero escrito es 0 (no null) y se distingue de un campo vacío', ev("numEst('0')") === 0 && ev("numEst('')") === null && ev("dmNum('0')") === 0 && ev("dmNum('')") === null && ev("dmNum('0,0')") === 0);

  // ================= 2. Límites de cada campo (sin cambios) =================
  const L = (f, v) => ev(`${f}(${J(v)})`);
  T('fuerza: 0 y 100000 valen; 100000,1 y 100001 no', L('dmNum', '0') === 0 && L('dmNum', '100000') === 100000 && L('dmNum', '100000,1') === null && L('dmNum', '100001') === null);
  T('peso: de 1 a 400 kg', L('dmPesoOk', '1') === 1 && L('dmPesoOk', '400') === 400 && L('dmPesoOk', '82,5') === 82.5 && L('dmPesoOk', '0,9') === null && L('dmPesoOk', '0') === null && L('dmPesoOk', '400,1') === null && L('dmPesoOk', '80kg') === null);
  T('grados: de 0 a 360 (el 0 vale)', L('dmAng', '0') === 0 && L('dmAng', '90') === 90 && L('dmAng', '360') === 360 && L('dmAng', '360,1') === null && L('dmAng', '9o') === null && L('dmAng', '') === null);
  T('umbral: mayor que 0 y hasta 100', L('dmUm', '0') === null && L('dmUm', '0,1') === 0.1 && L('dmUm', '12,5') === 12.5 && L('dmUm', '100') === 100 && L('dmUm', '100,1') === null && L('dmUm', '10%') === null && L('dmUm', '10abc') === null && L('dmUm', '1,0,5') === null);
  T('los valores ya guardados (números) siguen valiendo', L('dmNum', 3200) === 3200 && L('dmPesoOk', 80) === 80 && L('dmAng', 90) === 90 && L('dmUm', 15) === 15);
  T('Salto: fotogramas enteros de 0 a 10 000 000; «5,0» vale, «5,5», «1e2» y «0x10» no', L('sjEnt', '0') === 0 && L('sjEnt', '120') === 120 && L('sjEnt', '5,0') === 5 && L('sjEnt', '5,5') === null && L('sjEnt', '1e2') === null && L('sjEnt', '0x10') === null && L('sjEnt', '12abc') === null && L('sjEnt', '') === null && L('sjEnt', ' 12 ') === 12);
  T('Salto: fps de 1 a 2000 (admite decimales como 29,97); «0», «2001», «1e2», «0x10» no', L('sjFps', '240') === 240 && L('sjFps', '29,97') === 29.97 && L('sjFps', '1') === 1 && L('sjFps', '2000') === 2000 && L('sjFps', '0') === null && L('sjFps', '2001') === null && L('sjFps', '1e2') === null && L('sjFps', '0x10') === null && L('sjFps', '24o') === null && L('sjFps', '') === null);
  T('Salto: cajón mayor que 0 y hasta 200 cm (un decimal); «0», «201», «3e1», «30cm» no', L('sjCaj', '37,5') === 37.5 && L('sjCaj', '40') === 40 && L('sjCaj', '200') === 200 && L('sjCaj', '0') === null && L('sjCaj', '201') === null && L('sjCaj', '3e1') === null && L('sjCaj', '30cm') === null && L('sjCaj', '') === null && L('sjCaj', '1,2,3') === null);

  // ================= 3. Dinamometría: crear =================
  const abre = k => { tab('cli'); clk('#plist [data-a=selc][data-id=k2]'); clk('[data-a=ptab][data-v=sal]'); if (ev('tstOn')) clk('[data-a=tstback]'); clk('[data-a=tstgo][data-v=' + k + ']') };
  abre('dinamo');
  const llena = () => { if (ev('dm.gesto') != 'Extensión') clk('[data-a=dmsel][data-k=gesto][data-v=Extensión]'); if (ev('dm.seg') != 'Rodilla') clk('[data-a=dmsel][data-k=seg][data-v=Rodilla]') };   // pulsar el elegido lo quita: solo se pulsa si falta
  llena();
  const n0 = () => (C('k2').dinamos || []).length;
  const intenta = (campo, valor, base = { dmi: '300', dmr: '280' }) => {
    // vuelve a un formulario válido, rompe UN campo y pulsa Guardar
    set('#dma', ''); set('#dmi', base.dmi); set('#dmr', base.dmr); set('#dmp', '80');
    set(campo, valor); const antes = n0(); clk('[data-a=dmsave]'); return n0() == antes };
  ['12abc', '1,2,3', '1e3', '0x10', '-5', '5,', '3 4', 'abc'].forEach(v => {
    T(`fuerza izquierda «${v}»: no se guarda y el campo conserva lo escrito`, intenta('#dmi', v) && q('#dmi').value === v);
    T(`fuerza derecha «${v}»: no se guarda`, intenta('#dmr', v));
  });
  T('un valor malo en un lado no se «salva» porque el otro sea bueno (no se guarda solo el lado bueno)', intenta('#dmi', '12abc', { dmi: '300', dmr: '280' }) && n0() == 0);
  ['80kg', '1,2,3', '0', '401', '1e2', '-80'].forEach(v => T(`peso «${v}»: no se guarda y se conserva lo escrito`, intenta('#dmp', v) && q('#dmp').value === v));
  ['9o', '1,2,3', '361', '-1', '9e1', '0x5'].forEach(v => T(`grados «${v}»: no se guardan y se conserva lo escrito`, intenta('#dma', v) && q('#dma').value === v));
  set('#dma', '9o');
  T('el resultado en vivo avisa de los grados mal escritos y del peso mal escrito', /grados deben ser un número/.test(txt('#dmres')));
  set('#dmp', '80kg');
  T('…y del peso', /peso debe ser un número/.test(txt('#dmres')));
  set('#dma', ''); set('#dmp', '80');
  T('sin nada mal escrito no hay avisos de números', !/deben ser un número|debe ser un número/.test(txt('#dmres')));
  // aviso al guardar (mensaje de la app)
  set('#dmi', '12abc'); ev('window.__flash=[];(()=>{const f=flash;window.flash=function(m){window.__flash.push(m);return f.apply(this,arguments)}})()');
  clk('[data-a=dmsave]');
  T('al guardar con una fuerza mal escrita sale un aviso', ev('window.__flash.length') >= 1 && /fuerza/i.test(ev('window.__flash[0]')));
  // válidos: coma, punto, enteros, cero
  set('#dmi', '300,5'); set('#dmr', '280.25'); set('#dmp', '82,5'); set('#dma', '90');
  clk('[data-a=dmsave]');
  let g = C('k2').dinamos;
  T('coma y punto decimales se aceptan al crear (300,5 y 280.25; peso 82,5; 90º)', g.length == 1 && g[0].izq === 300.5 && g[0].der === 280.25 && g[0].peso === 82.5 && g[0].ang === 90);
  llena(); set('#dma', '0'); set('#dmi', '0'); set('#dmr', ''); set('#dmp', '80'); clk('[data-a=dmsave]');
  g = C('k2').dinamos;
  T('un 0 escrito en la fuerza y 0º en los grados son valores válidos y se guardan (0 ≠ vacío); el lado vacío no se guarda', g.length == 2 && g[1].izq === 0 && !('der' in g[1]) && g[1].ang === 0);
  llena(); set('#dma', ''); set('#dmi', ''); set('#dmr', ''); clk('[data-a=dmsave]');
  T('con los dos lados vacíos no se guarda', C('k2').dinamos.length == 2);
  llena(); set('#dmi', '10'); set('#dmp', ''); set('#dma', ''); clk('[data-a=dmsave]');
  T('un peso vacío sí se acepta (sin peso: no se calcula N/kg)', C('k2').dinamos.length == 3 && !('peso' in C('k2').dinamos[2]));

  // ================= 4. Dinamometría: editar =================
  const idE = C('k2').dinamos[0].id, copia = J(C('k2').dinamos[0]);
  clk(`[data-a=dmedit][data-id=${idE}]`);
  const ed = (campo, valor) => { set('#dmi', '300,5'); set('#dmr', '280,25'); set('#dmp', '82,5'); set('#dma', '90'); set(campo, valor); clk('[data-a=dmsave]'); return J(C('k2').dinamos[0]) == copia && ev('dm.edit') == idE };
  ['12abc', '1,2,3', '1e3', '3 4', '-5'].forEach(v => T(`editar: fuerza «${v}» no guarda, sigue en edición y conserva lo escrito`, ed('#dmi', v) && q('#dmi').value === v));
  T('editar: peso «80kg» no guarda', ed('#dmp', '80kg') && q('#dmp').value === '80kg');
  T('editar: grados «9o» no guarda', ed('#dma', '9o') && q('#dma').value === '9o');
  set('#dmi', '310,75'); set('#dmr', '0'); set('#dmp', '82,5'); set('#dma', '90'); clk('[data-a=dmsave]');
  const e0 = C('k2').dinamos[0];
  T('editar con valores válidos (coma/punto y un 0) guarda en el mismo registro', e0.id == idE && e0.izq === 310.75 && e0.der === 0 && e0.peso === 82.5 && ev('dm.edit') === '');

  // ================= 5. Umbrales de asimetría =================
  tab('dat');
  ev('st.dmCfg=undefined'); ev('render()');
  set('#dmug', '20');
  T('umbral general válido se guarda (20)', ev('st.dmCfg.g') === 20 && q('#dmugw').style.display == 'none');
  ['20abc', '1,2,3', '1e1', '0x10', '10%', '-5', '5,', '0', '101'].forEach(v => { set('#dmug', v); });
  T('ningún umbral general mal escrito se guarda ni se interpreta a medias (sigue el 20)', ev('st.dmCfg.g') === 20);
  set('#dmug', '12abc');
  T('un umbral general mal escrito enseña «No se guarda…» y deja el valor anterior', q('#dmugw').style.display != 'none' && /No se guarda/.test(txt('#dmugw')) && ev('st.dmCfg.g') === 20 && q('#dmug').value === '12abc');
  set('#dmug', '12,5'); T('al corregirlo se guarda y desaparece el aviso', ev('st.dmCfg.g') === 12.5 && q('#dmugw').style.display == 'none');
  set('#dmug', ''); T('vaciarlo vuelve al 10 % por defecto (sin cambios)', ev('st.dmCfg.g') === undefined && ev('dmUmbG()') === 10);
  abre('dinamo'); llena(); set('#dma', '90');
  T('el campo de umbral de protocolo existe y sale vacío', !!q('#dmup') && q('#dmup').value === '' && !!q('#dmupw') && q('#dmupw').style.display == 'none');
  const KP = ev("JSON.stringify(dmClave({gesto:dm.gesto,seg:dm.seg,ang:dm.ang,cuerpo:dm.cuerpo}))");
  set('#dmup', '15'); T('umbral de protocolo válido se guarda', ev(`st.dmCfg.p[${KP}].u`) === 15);
  ['15abc', '1,2,3', '2e1', '0x10', '-3', '0', '101', '15%'].forEach(v => set('#dmup', v));
  T('ningún umbral de protocolo mal escrito se guarda: sigue el 15', ev(`st.dmCfg.p[${KP}].u`) === 15);
  set('#dmup', '15abc'); T('un umbral de protocolo mal escrito enseña el aviso', q('#dmupw').style.display != 'none');
  set('#dmup', '17,5'); T('al corregirlo se guarda (17,5) y se quita el aviso', ev(`st.dmCfg.p[${KP}].u`) === 17.5 && q('#dmupw').style.display == 'none');
  T('el umbral general por defecto sigue siendo el 10 %', ev('DM_ASIM') === 10 && ev("(()=>{const a=st.dmCfg;st.dmCfg=undefined;const r=dmUmbG();st.dmCfg=a;return r})()") === 10);
  T('la asimetría de un 10 % exacto se sigue marcando (criterio sin cambios)', ev('dmAlta(10,"x")') === true && ev('dmAlta(9.99,"x")') === false);

  // ================= 6. Salto: analizador (crear) =================
  abre('salto');
  const mk = id => q('#' + id);
  T('los campos de marca existen (CMJ: inicio, despegue, aterrizaje)', !!mk('sjm-fd') && !!mk('sjm-fa'));
  set('#sjm-fd', '12abc'); T('un fotograma «12abc» no se interpreta (queda sin marca)', ev('sj.fd') === null);
  set('#sjm-fd', '1e2'); T('un fotograma «1e2» no vale', ev('sj.fd') === null);
  set('#sjm-fd', '0x10'); T('un fotograma «0x10» no vale', ev('sj.fd') === null);
  set('#sjm-fd', '5,5'); T('un fotograma decimal no vale', ev('sj.fd') === null);
  set('#sjm-fd', '100'); T('un fotograma «100» vale', ev('sj.fd') === 100);
  set('#sjm-fd', '0'); T('el fotograma 0 es una marca válida (0 ≠ vacío)', ev('sj.fd') === 0);
  set('#sjm-fd', ''); T('vaciar la marca la quita', ev('sj.fd') === null);
  set('#sjm-fd', '100'); set('#sjm-fa', '190');
  ev('window.__flash=[]'); set('#sjm-fa', '19x');
  T('una marca mal escrita avisa', ev('window.__flash.length') >= 1 && /fotograma/i.test(ev('window.__flash[0]')));
  set('#sjm-fa', '190');
  // fps «otro valor»
  ev('sj.conf=true;sj.fps=240;sj.url="";render()'); abre('salto');
  set('#sjm-fd', '100'); set('#sjm-fa', '190');
  if (q('#sjfps')) {
    set('#sjfps', '24o'); const nS = (C('k2').saltos || []).length; clk('[data-a=sjsave]');
    T('«Otro valor» de fps mal escrito («24o»): no se guarda el salto', (C('k2').saltos || []).length == nS);
    set('#sjfps', '1e2'); clk('[data-a=sjsave]'); T('«1e2» tampoco', (C('k2').saltos || []).length == nS);
    set('#sjfps', '240'); clk('[data-a=sjsave]'); T('con «240» sí se guarda', (C('k2').saltos || []).length == nS + 1);
  } else T('(el campo «Otro valor» solo sale con vídeo: se comprueba por el formulario de edición)', true);
  // cajón en el analizador
  set('#sjtipo', 'Drop jump'); set('#sjm-fc', '80'); set('#sjm-fd', '100'); set('#sjm-fa', '190');
  const nJ = () => (C('k2').saltos || []).length;
  set('#sjcaj', '30cm'); let a = nJ(); clk('[data-a=sjsave]');
  T('cajón «30cm»: no se guarda el salto (antes se guardaba sin cajón en silencio) y el campo conserva el texto', nJ() == a && q('#sjcaj').value === '30cm');
  set('#sjcaj', '3e1'); clk('[data-a=sjsave]'); T('cajón «3e1»: no se guarda', nJ() == a);
  set('#sjcaj', '0'); clk('[data-a=sjsave]'); T('cajón «0»: no se guarda', nJ() == a);
  set('#sjcaj', '37,5'); clk('[data-a=sjsave]'); T('cajón «37,5»: se guarda con 37,5', nJ() == a + 1 && C('k2').saltos[a].cajon === 37.5);
  set('#sjm-fc', '80'); set('#sjm-fd', '100'); set('#sjm-fa', '190'); set('#sjcaj', ''); clk('[data-a=sjsave]');
  T('sin cajón escrito (vacío) sí se guarda sin cajón (es opcional)', nJ() == a + 2 && !('cajon' in C('k2').saltos[a + 1]));

  // ================= 7. Salto: formulario de edición =================
  const idJ = C('k2').saltos[0].id; const sCopia = () => J(C('k2').saltos.find(s => s.id == idJ));
  const base = sCopia();
  clk(`[data-a=sjedit][data-id=${idJ}]`);
  const ej = (campo, valor) => { set('#sjed-fps', '240'); set('#sjed-fd', '100'); set('#sjed-fa', '190'); set(campo, valor); clk('[data-a=sjedsave]'); return sCopia() == base && !!q('.sjedli') };
  ['12abc', '1e2', '0x10', '5,5', '-3', '3 4'].forEach(v => {
    T(`editar salto: despegue «${v}» no guarda y el panel sigue abierto con lo escrito`, ej('#sjed-fd', v) && q('#sjed-fd').value === v);
    T(`editar salto: aterrizaje «${v}» no guarda`, ej('#sjed-fa', v));
  });
  ['24o', '1e2', '0x10', '0', '2001', '1,2,3'].forEach(v => T(`editar salto: fps «${v}» no guarda`, ej('#sjed-fps', v) && q('#sjed-fps').value === v));
  // el cajón, solo en Drop jump: el salto 1 de la lista es el último guardado (cajón 37,5 o sin cajón)
  clk('[data-a=sjedx]');
  const idD = C('k2').saltos[a].id, baseD = J(C('k2').saltos[a]);
  clk(`[data-a=sjedit][data-id=${idD}]`);
  const ec = v => { set('#sjed-fps', '240'); set('#sjed-fc', '80'); set('#sjed-fd', '100'); set('#sjed-fa', '190'); set('#sjed-cajon', v); clk('[data-a=sjedsave]'); return J(C('k2').saltos[a]) == baseD && !!q('.sjedli') };
  ['30cm', '3e1', '0', '201', '1,2,3'].forEach(v => T(`editar salto: cajón «${v}» no guarda (antes se perdía en silencio) y conserva lo escrito`, ec(v) && q('#sjed-cajon').value === v));
  set('#sjed-cajon', '42,5'); clk('[data-a=sjedsave]');
  T('editar salto: cajón «42,5» guarda en el mismo registro', C('k2').saltos[a].id == idD && C('k2').saltos[a].cajon === 42.5 && !q('.sjedli'));
  clk(`[data-a=sjedit][data-id=${idD}]`); set('#sjed-fd', '0'); set('#sjed-fa', '90'); set('#sjed-fc', '0'); clk('[data-a=sjedsave]');
  T('editar salto: el fotograma 0 se acepta; un contacto igual al despegue lo rechaza el orden de fotogramas (no la validación numérica)', !!q('.sjedli') && C('k2').saltos[a].fd === 100);
  clk('[data-a=sjedx]');

  // ================= 8. Peso y altura de la ficha del paciente (v-49) =================
  clk('[data-a=ptab][data-v=res]'); if (!ev('pedit')) clk('[data-a=pedit]');
  const K2 = () => C('k2'), vis = id => (q('#' + id) || {}).style.display == '';
  const peso = v => { set('#cweight', v); return K2().weight };
  const alt = v => { set('#cheight', v); return K2().height };
  T('paNum/paCm: la misma función común (numEst); los límites no cambian', ev("paNum('1',1,400)") === 1 && ev("paNum('400',1,400)") === 400 && ev("paNum('400,1',1,400)") === null && ev("paNum('0,9',1,400)") === null && ev("paNum('78,55',1,400)") === 78.6 && ev("paCm('30')") === 30 && ev("paCm('260')") === 260 && ev("paCm('261')") === null && ev("paCm('29')") === null && ev("paCm('1,86')") === 186 && ev("paCm('1.86')") === 186);
  T('un número ya guardado sigue valiendo (peso 78,5 y altura 186)', ev('paNum(78.5,1,400)') === 78.5 && ev('paCm(186)') === 186);
  T('el cero y lo vacío no valen como peso ni altura (fuera de rango), sin que nada reviente', ev("paNum('0',1,400)") === null && ev("paNum('',1,400)") === null && ev("paCm('0')") === null && ev("paCm('')") === null && ev('paNum(null,1,400)') === null && ev('paCm(undefined)') === null);
  T('peso «78,5» y «78.5» se guardan; la altura «186», «1,86» y «1.86» también', peso('78,5') === 78.5 && peso('78.5') === 78.5 && alt('186') === 186 && alt('1,86') === 186 && alt('1.86') === 186);
  const MALP = ['78abc', '7,8,5', '1.000,5', '78,', ',5', '1e2', '0x10', '-70', '+70', '7 8', '78 kg', 'abc', '500', '0', '0,5'];
  MALP.forEach(v => { peso('80'); const r = peso(v); T(`peso «${v}» no se interpreta: no cambia lo guardado (80), avisa y conserva lo escrito`, r === 80 && vis('cweightw') && q('#cweight').value === v) });
  const MALA = ['186abc', '1,8,6', '1.860,5', '186,', ',5', '1e2', '0x10', '-180', '+180', '18 6', '186 cm', 'abc', '999', '0', '29'];
  MALA.forEach(v => { alt('180'); const r = alt(v); T(`altura «${v}» no se interpreta: no cambia lo guardado (180), avisa y conserva lo escrito`, r === 180 && vis('cheightw') && q('#cheight').value === v) });
  peso('78,5'); T('al corregir el peso a algo válido se guarda y el aviso desaparece', K2().weight === 78.5 && !vis('cweightw'));
  alt('1,86'); T('al corregir la altura a algo válido se guarda y el aviso desaparece', K2().height === 186 && !vis('cheightw'));
  T('vaciar quita la clave (no queda vacía ni a 0) y no avisa', peso('') === undefined && !('weight' in K2()) && !vis('cweightw') && alt('') === undefined && !('height' in K2()) && !vis('cheightw'));
  peso('78,5'); alt('186'); peso('78abc'); alt('186abc');
  T('con la ficha ya guardada, una entrada mal escrita nunca borra ni cambia el dato', K2().weight === 78.5 && K2().height === 186);
  T('la cabecera sigue enseñando el último dato válido', (d.querySelector('#pcab').textContent || '').includes('78,5 kg') && (d.querySelector('#pcab').textContent || '').includes('1,86 m'));
  T('el peso de la ficha sigue alimentando a Dinamometría (peso copiado) sin cambios', ev('dmPesoFicha(st.clients.find(x=>x.id=="k2"))') === '78,5');
  peso('78,5'); alt('186');

  // ================= 9. Nada más ha cambiado =================
  T('las fórmulas no cambian (altura, IE, IUB, RSI, RSI-mod, DRI, asimetría, N/kg)', Math.abs(ev('sjRes({fps:240,tipo:"CMJ",fd:300,fa:437}).h') - 100 * 9.81 * (137 / 240) ** 2 / 8) < 1e-9 && Math.abs(ev('sjIE(40,35)') - 100 / 7) < 1e-9 && ev('sjIUB(48,40)') === 20 && ev('sjRSI(0.4,0.2)') === 2 && Math.abs(ev('sjDRI(0.4,0.4,0.2)') - 2.038736) < 1e-6 && Math.abs(ev('dmAsim(300,200)') - 100 / 3) < 1e-9 && ev('dmRel(800,80)') === 10);
  T('sin errores de JavaScript en toda la prueba', errs.length == 0, errs.join(' | '));
});
