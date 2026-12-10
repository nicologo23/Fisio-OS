// Test Dinamometría (v-40): cálculos (N/kg, asimetría, unidades), pantalla (campos, resultado en vivo, explicación de N/kg), peso copiado de la ficha,
// guardar solo lo medido, eliminar con confirmación en pantalla, protocolos repetibles, Progreso (variables, unidades, emparejado, lesión de referencia),
// persistencia al cerrar y abrir, y que Tests/gestos no se alteran. La sincronización entre dispositivos está en tests/sync.js.
const { open } = require('./lib.js');
const H = open({});
H.run(async ({ w, d, clk, set, tab, T, errs, S, flush }) => {
  const ev = c => w.eval(c), near = (a, b, e = 1e-9) => Math.abs(a - b) < e, J = JSON.stringify;

  // ---- 1. Cálculos puros ----
  T('unidades: 1 kgf = 9,80665 N y 1 lbf = 4,4482216 N', near(ev("dmN(10,'kgf')"), 98.0665) && near(ev("dmN(10,'lb')"), 44.482216) && ev("dmN(320,'N')") === 320);
  T('coma decimal: «32,5» = 32,5', near(ev("dmN('32,5','N')"), 32.5));
  T('valores no válidos (negativo, texto, vacío, enorme) → null; un 0 medido SÍ es un valor válido (no es «sin dato»)', ['-5', 'abc', '', null, 1e9].every(v => ev(`dmN(${J(v)},'N')`) === null) && ev("dmN('0','N')") === 0 && ev("dmN(0,'N')") === 0);
  T('N/kg = N ÷ peso (320 N y 80 kg → 4)', near(ev('dmRel(320,80)'), 4) && ev('dmRel(320,0)') === null && ev('dmRel(320,null)') === null && ev('dmRel(null,80)') === null);
  T('asimetría = (mayor − menor) ÷ mayor × 100 (320 y 280 → 12,5 %), igual aunque se cambien los lados', near(ev('dmAsim(320,280)'), 12.5) && near(ev('dmAsim(280,320)'), 12.5) && ev('dmAsim(300,300)') === 0);
  T('asimetría sin un lado, o con denominador 0 → null (nunca NaN ni Infinity)', ev('dmAsim(300,null)') === null && ev('dmAsim(null,null)') === null && ev('dmAsim(0,0)') === null);
  let r = ev("dmRes({izq:320,der:280,peso:80,u:'N'})");
  T('dmRes: N/kg de cada lado, asimetría y lado más débil', near(r.ri, 4) && near(r.rd, 3.5) && near(r.asim, 12.5) && r.debil == 'derecho' && r.pe === 80);
  r = ev("dmRes({izq:32.6,der:30,peso:'80',u:'kgf'})");
  T('con kgf se convierte a newtons antes de dividir por el peso (32,6 kgf = 319,7 N → 4,00 N/kg)', near(r.i, 32.6 * 9.80665) && near(r.ri, 32.6 * 9.80665 / 80));
  r = ev("dmRes({izq:320,u:'N'})");
  T('un solo lado y sin peso: fuerza sí, N/kg y asimetría no', r.i === 320 && r.d === null && r.ri === null && r.asim === null && r.debil === null);
  T('peso fuera de 1–400 kg no vale', ev("dmRes({izq:300,peso:0,u:'N'})").ri === null && ev("dmRes({izq:300,peso:500,u:'N'})").ri === null);
  T('protocolo: mismo gesto, articulación, grados y posición (sin mayúsculas, tildes ni espacios de más) = misma clave', ev("dmClave({gesto:'Extensión',seg:'Rodilla',ang:90,cuerpo:'Sentado'})") == ev("dmClave({gesto:' extension',seg:'RODILLA ',ang:'90',cuerpo:'sentado'})") && ev("dmClave({gesto:'Extensión',seg:'Rodilla',ang:90})") != ev("dmClave({gesto:'Extensión',seg:'Rodilla',ang:45})") && ev("dmClave({gesto:'Extensión',seg:'Rodilla'})") != ev("dmClave({gesto:'Extensión',seg:'Codo'})"));
  T('nombre del protocolo: «Extensión de rodilla · 90º · Sentado»; sin grados ni posición, solo «Flexión de hombro»; los registros con la forma anterior se siguen mostrando', ev("dmProto({gesto:'Extensión',seg:'Rodilla',ang:90,cuerpo:'Sentado'})") == 'Extensión de rodilla · 90º · Sentado' && ev("dmProto({gesto:'Flexión',seg:'Hombro'})") == 'Flexión de hombro' && ev("dmProto({gesto:'Extensión de rodilla',art:'Rodilla a 90º',cuerpo:'Sentado'})") == 'Extensión de rodilla · Rodilla a 90º · Sentado');
  T('umbral: 9,9 no, 10 sí, 25 sí, sin dato no; compara el valor SIN redondear (9,96 no se marca y se ve «9,96»)', !ev('dmAlta(9.9)') && ev('dmAlta(10)') && ev('dmAlta(100*32/320)') && ev('dmAlta(100*(320-288)/320)') && ev('dmAlta(25)') && !ev('dmAlta(9.96)') && !ev('dmAlta(null)') && !ev('dmAlta(NaN)') && ev('dmUmbralDe("x")') === 10);
  T('un lado a 0 y el otro con fuerza: asimetría 100 %; los dos a 0: sin asimetría (nunca NaN ni Infinity); 0 y 300 → el lado a 0 es el más débil', near(ev('dmAsim(0,300)'), 100) && ev('dmAsim(0,0)') === null && ev("dmRes({izq:0,der:300,u:'N'})").debil == 'izquierdo' && ev("dmRes({izq:0,der:300,peso:75,u:'N'})").ri === 0);
  T('dmAsimHTML: solo el texto va en rojo (número y %), sin tarjeta ni mensaje; bajo el umbral, color normal; sin dato, vacío', /^<span class="dmrojo">12,5 %<\/span>$/.test(ev('dmAsimHTML(12.5,"x")')) && /^<span class="">6,25 %<\/span>$/.test(ev('dmAsimHTML(6.25,"x")')) && ev('dmAsimHTML(null,"x")') === '');
  T('la asimetría se redondea a la BAJA con hasta dos decimales y el segundo solo si aporta: 9,96 → «9,96 %» (sin marcar), 9,999 → «9,99 %», 12,5 → «12,5 %» (sin «12,50»), 10 → «10 %» (marcada), 16,666 → «16,66 %», 100 → «100 %», 0 → «0 %»', ev('dmAsimTxt(9.96)') === '9,96' && ev('dmAsimTxt(9.999)') === '9,99' && ev('dmAsimTxt(12.5)') === '12,5' && ev('dmAsimTxt(10)') === '10' && ev('dmAsimTxt(100*50/300)') === '16,66' && ev('dmAsimTxt(100)') === '100' && ev('dmAsimTxt(0)') === '0' && ev('dmAsimTxt(12.1)') === '12,1' && !ev('dmAsimHTML(9.96,"x")').includes('dmrojo') && ev('dmAsimHTML(10,"x")').includes('dmrojo'));

  // ---- 2. Pantalla ----
  ev("st.clients.find(x=>x.id=='k2').weight='80'");
  tab('cli'); clk('#plist [data-a=selc][data-id=k2]'); clk('[data-a=ptab][data-v=sal]');
  const lista = [...d.querySelectorAll('[data-a=tstgo]')].map(e => e.dataset.v);
  T('la lista de Tests incluye Dinamometría junto a Salto y Frecuencia cardiaca', lista.includes('dinamo') && lista.includes('salto') && lista.includes('pulso'));
  clk('[data-a=tstgo][data-v=dinamo]');
  T('abre la pantalla con una barra «‹ Tests»', ev('tstOn') == 'dinamo' && !!d.querySelector('[data-a=tstback]') && !!d.querySelector('.dmch[data-k=gesto]'));
  const ids = ['dma', 'dmd', 'dmu', 'dmi', 'dmr', 'dmp', 'dmnote'], chips = k => [...d.querySelectorAll('.dmch[data-k=' + k + '] .chip')].map(e => e.dataset.v);
  T('el gesto, la articulación y la posición del cuerpo se eligen con botones de listas fijas', J(chips('gesto')) == J(['Extensión', 'Flexión', 'Flexión horizontal', 'Extensión horizontal', 'Abducción', 'Aducción', 'Rotación interna', 'Rotación externa', 'Inclinación', 'Supinación', 'Pronación']) && J(chips('seg')) == J(['Cuello', 'Hombro', 'Codo', 'Muñeca', 'Tronco', 'Cadera', 'Rodilla', 'Tobillo']) && J(chips('cuerpo')) == J(['Decúbito supino', 'Decúbito prono', 'Sentado', 'Decúbito lateral', 'Bipedestación']));
  T('campos: grados, fecha, unidad, lado izquierdo, lado derecho, peso y nota (ya no hay cuadros de texto para el gesto ni las posiciones)', ids.every(i => !!d.getElementById(i)) && !d.getElementById('dmg') && !d.getElementById('dmc'));
  T('el peso se copia de la ficha (80) y la fecha es hoy', d.getElementById('dmp').value == '80' && d.getElementById('dmd').value == ev('today()'));
  T('la unidad por defecto es newtons y hay kgf y lbf', d.getElementById('dmu').value == 'N' && [...d.getElementById('dmu').options].map(o => o.value).join() == 'N,kgf,lb');
  T('sin valores: pide escribir la fuerza de un lado', /al menos un lado/.test(d.getElementById('dmres').textContent));
  T('ya no hay explicación «¿Qué significa N/kg?» ni ejemplo', !d.querySelector('.dmex') && !d.getElementById('dmej') && !/¿Qué significa/.test(d.getElementById('app').textContent));
  const pick = (k, v) => clk('[data-a=dmsel][data-k=' + k + '][data-v="' + v + '"]'), on = k => [...d.querySelectorAll('.dmch[data-k=' + k + '] .chip.on')].map(e => e.dataset.v).join();
  pick('gesto', 'Extensión'); T('elegir un gesto lo marca (solo uno)', on('gesto') == 'Extensión' && ev('dm.gesto') == 'Extensión'); pick('gesto', 'Flexión'); T('elegir otro cambia la marca', on('gesto') == 'Flexión'); pick('gesto', 'Flexión'); T('volver a pulsar el elegido lo quita', on('gesto') == '' && ev('dm.gesto') == '');

  set('#dmi', '320'); set('#dmr', '280');
  const rs = d.getElementById('dmres').textContent;
  T('resultado en vivo: 4,00 N/kg el izquierdo, 3,50 N/kg el derecho, asimetría 12,5 % y derecho más débil', /4,00 N\/kg/.test(rs) && /3,50 N\/kg/.test(rs) && /12,5 %/.test(rs) && !/12,50/.test(rs) && /derecho más débil/.test(rs));
  T('resultado: también el equivalente en kgf/kg y % del peso corporal (4,00 N/kg = 0,41 kgf/kg = 41 %)', /0,41 kgf\/kg/.test(rs) && /41 % del peso corporal/.test(rs));

  T('asimetría del 12,5 %: el número y el % salen en rojo, sin fondo ni mensaje añadido', !!d.querySelector('#dmres .dmrs b .dmrojo') && /^12,5 %$/.test(d.querySelector('#dmres .dmrojo').textContent) && !d.querySelector('#dmres .dmal') && !/≥/.test(d.getElementById('dmres').textContent));
  set('#dmr', '300'); T('asimetría del 6,25 % (320 y 300): sin rojo', !d.querySelector('#dmres .dmrojo') && /6,25 %/.test(d.getElementById('dmres').textContent)); set('#dmr', '288'); T('asimetría justo del 10 % (320 y 288): en rojo', !!d.querySelector('#dmres .dmrojo')); set('#dmr', '280');
  set('#dmu', 'kgf'); T('al cambiar a kgf el resultado se recalcula (320 kgf = 3138 N → 39,23 N/kg)', /39,23 N\/kg/.test(d.getElementById('dmres').textContent));
  set('#dmu', 'N');
  set('#dmi', 'abc'); T('texto no numérico en un lado: avisa y no calcula ese lado', /no es un número válido/.test(d.getElementById('dmres').textContent));
  set('#dmi', '320');
  set('#dmp', ''); T('sin peso: enseña la fuerza en N y avisa de que no se calcula N/kg', /sin peso/.test(d.getElementById('dmres').textContent) && !/N\/kg<\/b>/.test(d.getElementById('dmres').innerHTML) && /Sin peso corporal válido/.test(d.getElementById('dmres').textContent));
  set('#dmp', '75,5'); T('peso con coma: 75,5', /4,24 N\/kg/.test(d.getElementById('dmres').textContent));

  // ---- 2b. Umbral de asimetría por protocolo (pantalla del test) ----
  const KP = 'dmClave({gesto:"Extensión",seg:"Rodilla",ang:"90",cuerpo:"Sentado"})';
  T('sin gesto ni articulación no hay campo de umbral de protocolo', !d.getElementById('dmup'));
  pick('gesto', 'Extensión'); pick('seg', 'Rodilla'); set('#dma', '90'); pick('cuerpo', 'Sentado');
  T('con el protocolo elegido sale el campo de umbral (vacío = usa el general: 10 %)', !!d.getElementById('dmup') && d.getElementById('dmup').value === '' && /10 %/.test(d.getElementById('dmumb').textContent) && ev('st.dmCfg') === undefined);
  set('#dmup', '15');
  T('umbral propio 15 %: la asimetría del 12,5 % deja de salir en rojo y queda guardado con el nombre del protocolo', !d.querySelector('#dmres .dmrojo') && ev(`st.dmCfg.p[${KP}].u`) === 15 && ev(`st.dmCfg.p[${KP}].t`) === 'Extensión de rodilla · 90º · Sentado');
  set('#dmup', '12,5'); T('umbral propio de 12,5 %: 12,5 % exacto sí se marca (igual o superior)', !!d.querySelector('#dmres .dmrojo'));
  ['abc', '0', '-3', '101'].forEach(v => { set('#dmup', v); });
  T('valores no válidos (texto, 0, negativo, más de 100) no cambian el umbral guardado', ev(`st.dmCfg.p[${KP}].u`) === 12.5);
  set('#dma', '60'); T('otro protocolo (60º) no hereda el umbral: usa el general y 12,5 % sale en rojo', d.getElementById('dmup').value === '' && !!d.querySelector('#dmres .dmrojo'));
  set('#dma', '90'); T('al volver a 90º reaparece su umbral (12,5)', d.getElementById('dmup').value === '12,5');
  set('#dmup', '15'); set('#dmup', ''); T('vaciar el campo quita el umbral propio (vuelve al general)', ev(`st.dmCfg.p[${KP}]`) === undefined && !!d.querySelector('#dmres .dmrojo'));
  // dejar la pantalla como estaba para las pruebas siguientes
  set('#dma', ''); pick('cuerpo', 'Sentado'); pick('seg', 'Rodilla'); pick('gesto', 'Extensión');
  T('estado restablecido (sin gesto) para seguir', ev('dm.gesto') === '' && ev('dm.seg') === '' && ev('dm.cuerpo') === '');

  // ---- 3. Guardar ----
  const n0 = () => (S().clients.find(x => x.id == 'k2').dinamos || []).length;

  clk('[data-a=dmsave]'); T('con la fuerza escrita pero sin gesto no guarda', n0() == 0);
  pick('gesto', 'Extensión'); clk('[data-a=dmsave]'); T('sin articulación no guarda', n0() == 0);
  pick('seg', 'Rodilla'); pick('cuerpo', 'Sentado'); set('#dma', 'abc'); clk('[data-a=dmsave]'); T('grados que no son un número: no guarda', n0() == 0); set('#dma', '400'); clk('[data-a=dmsave]'); T('grados fuera de 0–360: no guarda', n0() == 0); set('#dma', '90');
  set('#dmi', '-5'); clk('[data-a=dmsave]'); T('fuerza negativa no guarda', n0() == 0);
  set('#dmi', '0'); set('#dmr', '300'); T('una fuerza de 0 medida es válida (no se confunde con «sin dato»): asimetría 100 % en rojo y el izquierdo más débil, sin NaN', /100 %/.test(d.getElementById('dmres').textContent) && !/100,00/.test(d.getElementById('dmres').textContent) && /izquierdo más débil/.test(d.getElementById('dmres').textContent) && !!d.querySelector('#dmres .dmrojo') && !/NaN|Infinity/.test(d.getElementById('dmres').textContent) && /0 N/.test(d.getElementById('dmres').textContent));
  set('#dmr', '0'); T('los dos lados a 0: se enseña la fuerza (0 N) pero no hay asimetría (denominador 0) ni NaN', !/Asimetría/.test(d.getElementById('dmres').textContent) && !/NaN|Infinity/.test(d.getElementById('dmres').textContent));
  set('#dmi', ''); set('#dmr', ''); clk('[data-a=dmsave]'); T('sin ninguna fuerza no guarda', n0() == 0);
  set('#dmi', '320'); set('#dmr', '280'); set('#dmp', '0'); clk('[data-a=dmsave]'); T('peso 0 no guarda (avisa)', n0() == 0);
  set('#dmp', '80'); set('#dmd', '2999-01-01'); clk('[data-a=dmsave]'); T('fecha futura no guarda', n0() == 0);
  set('#dmd', ev('today()')); set('#dmnote', 'Dinamómetro fijo en la pierna');
  clk('[data-a=dmsave]');
  let g = S().clients.find(x => x.id == 'k2').dinamos || [];
  T('guarda un registro con SOLO lo medido (sin N/kg ni asimetría guardados) y con grados como número', g.length == 1 && J(Object.keys(g[0]).sort()) == J(['ang', 'cuerpo', 'date', 'der', 'gesto', 'id', 'izq', 'note', 'peso', 'seg', 'u']) && g[0].izq === 320 && g[0].der === 280 && g[0].peso === 80 && g[0].u == 'N' && g[0].gesto == 'Extensión' && g[0].seg == 'Rodilla' && g[0].ang === 90 && g[0].cuerpo == 'Sentado');
  T('tras guardar se vacían los valores y la nota; se conservan el gesto, la articulación, los grados, la posición y el peso', d.getElementById('dmi').value == '' && d.getElementById('dmr').value == '' && d.getElementById('dmnote').value == '' && on('gesto') == 'Extensión' && on('seg') == 'Rodilla' && on('cuerpo') == 'Sentado' && d.getElementById('dma').value == '90' && d.getElementById('dmp').value == '80');
  T('aparece en «Tests guardados» con N/kg, asimetría en rojo, peso y nota', (() => { const t = d.getElementById('dmlist').textContent; return /Extensión de rodilla · 90º · Sentado/.test(t) && /320 N/.test(t) && /4,00 N\/kg/.test(t) && /280 N/.test(t) && /3,50 N\/kg/.test(t) && /12,5 %/.test(t) && !/12,50/.test(t) && /peso 80 kg/.test(t) && /Dinamómetro fijo/.test(t) && !!d.querySelector('#dmlist .dmrojo') })());
  // un solo lado, en kgf, y sin peso (peso borrado a propósito)
  pick('gesto', 'Extensión'); pick('gesto', 'Flexión'); pick('seg', 'Rodilla'); pick('seg', 'Codo'); pick('cuerpo', 'Sentado'); set('#dma', ''); set('#dmu', 'kgf'); set('#dmi', '35,5'); set('#dmr', ''); set('#dmp', ''); clk('[data-a=dmsave]');
  g = S().clients.find(x => x.id == 'k2').dinamos;
  T('un solo lado, en kgf, sin peso: se guarda tal cual (35,5 kgf), sin claves vacías', g.length == 2 && g[1].izq === 35.5 && g[1].u == 'kgf' && !('der' in g[1]) && !('peso' in g[1]) && !('ang' in g[1]) && !('cuerpo' in g[1]) && !('note' in g[1]));
  T('en la lista: Flexión de codo sin grados ni posición, 35,5 kgf, sin peso y sin asimetría', /Flexión de codo(?! ·)/.test(d.getElementById('dmlist').textContent) && /35,5 kgf/.test(d.getElementById('dmlist').textContent) && /sin peso/.test(d.getElementById('dmlist').textContent));

  // ---- 4. El peso de cada test es el de ese momento ----
  ev("dmAjustar(cc())"); ev("st.clients.find(x=>x.id=='k2').weight='90'"); ev("dm.pesoEd=false;dmAjustar(cc())");
  T('el peso nuevo de la ficha se propone en los tests siguientes', ev('dm.peso') == '90');
  T('los tests ya guardados no cambian al cambiar el peso de la ficha (primero 80 kg, 4,00 N/kg)', S().clients.find(x => x.id == 'k2').dinamos[0].peso === 80 && near(ev("dmRes(cc().dinamos[0]).ri"), 4));
  ev("st.clients.find(x=>x.id=='k2').weight='80'");

  // ---- 5. Repetir protocolo y eliminar ----
  clk('[data-a=ptab][data-v=res]'); clk('[data-a=ptab][data-v=sal]');
  T('al volver a Tests se mantiene la pantalla; los protocolos anteriores salen como botones', ev('tstOn') == 'dinamo' && d.querySelectorAll('[data-a=dmpr]').length == 2);
  pick('gesto', 'Aducción'); clk('[data-a=dmpr][data-i="1"]');
  T('«Repetir un test anterior» rellena gesto, articulación, grados y posición', on('gesto') == 'Extensión' && on('seg') == 'Rodilla' && on('cuerpo') == 'Sentado' && d.getElementById('dma').value == '90');
  clk('[data-a=dmdel][data-id]'); T('eliminar pide confirmación dentro de la pantalla (sin confirm())', !!d.querySelector('[data-a=dmdel2]') && !!d.querySelector('[data-a=dmdelx]') && w.__confirms.length == 0 && n0() == 2);
  clk('[data-a=dmdelx]'); T('«No» no borra nada', n0() == 2 && !d.querySelector('[data-a=dmdel2]'));

  // ---- 6. Progreso ----
  ev("cc().dinamos.push({id:'dmx1',date:'2026-10-01',gesto:'Extensión',seg:'Rodilla',ang:90,cuerpo:'Sentado',u:'N',izq:250,der:300,peso:82},{id:'dmx2',date:'2026-10-20',gesto:'extensión',seg:'rodilla',ang:90.0,cuerpo:'sentado',u:'kgf',izq:30,der:31,peso:81})");
  const V = ev("prVars(cc(),'')").filter(z => z.t == 'dinamo');
  const nom = V.map(z => z.s);
  T('Progreso: una variable por protocolo y lado (fuerza, fuerza relativa) y la asimetría; el mismo protocolo escrito distinto se junta', nom.includes('Extensión de rodilla · 90º · Sentado · fuerza izquierda') && nom.includes('Extensión de rodilla · 90º · Sentado · asimetría') && nom.includes('Extensión de rodilla · 90º · Sentado · fuerza relativa derecha') && nom.filter(x => /fuerza izquierda/.test(x)).length == 2);
  const vi = V.find(z => z.s == 'Extensión de rodilla · 90º · Sentado · fuerza izquierda');
  T('la fuerza va siempre en newtons (30 kgf = 294,2 N), ordenada por fecha, con 3 puntos del mismo protocolo', vi.u == 'N' && vi.p.length == 3 && J(vi.p.map(q => q.d)) == J(vi.p.map(q => q.d).slice().sort()) && near(vi.p.find(q => q.ent == 'dmx2').v, 30 * 9.80665) && vi.p.find(q => q.ent == 'dmx1').v === 250);
  const va = V.find(z => /asimetría/.test(z.s) && /Sentado/.test(z.s));
  T('asimetría en %: 250 y 300 → 16,7 %', va.u == '%' && near(va.p.find(q => q.ent == 'dmx1').v, 100 * 50 / 300, 1e-9));
  const vr = V.find(z => /fuerza relativa izquierda/.test(z.s) && /Sentado/.test(z.s));
  T('fuerza relativa usa el peso de ESE test (250 N / 82 kg y 294,2 N / 81 kg)', vr.u == 'N/kg' && near(vr.p.find(q => q.ent == 'dmx1').v, 250 / 82) && near(vr.p.find(q => q.ent == 'dmx2').v, 30 * 9.80665 / 81));
  T('el test sin peso no genera N/kg pero sí fuerza', !V.some(z => /Flexión de codo/.test(z.s) && /relativa/.test(z.s)) && V.some(z => /Flexión de codo · fuerza izquierda/.test(z.s)) && !V.some(z => /Flexión de codo/.test(z.s) && /derecha|asimetría/.test(z.s)));
  tab('cli'); clk('#plist [data-a=selc][data-id=k2]'); clk('[data-a=ptab][data-v=pro]');
  ev("prg.k='dinamo';prg.d=prVars(cc(),'').find(z=>z.s=='Extensión de rodilla · 90º · Sentado · fuerza izquierda').id;prg.xk='fecha';prPintar()");
  let el = d.getElementById('prg');
  T('Progreso: aparece el tipo «Dinamometría», con unidad N y nota explicativa', /Dinamometría/.test(el.textContent) && /Fuerza|fuerza izquierda/.test(el.textContent) && /Tests → Dinamometría/.test(el.textContent) && !!el.querySelector('svg.prsvg'));
  T('la tabla de datos enseña valor con unidad y origen', /294,2 N/.test(el.querySelector('.prdet').textContent) || /294,19 N/.test(el.querySelector('.prdet').textContent) || /294/.test(el.querySelector('.prdet').textContent));
  const idr = ev("prVars(cc(),'').find(z=>z.s=='Extensión de rodilla · 90º · Sentado · fuerza derecha').id");
  ev(`prg.xk='dinamo';prg.xd=${J(idr)};prPintar()`);
  T('izquierda frente a derecha: se emparejan los dos lados del MISMO test (dibuja puntos)', ev('prPuntos(prVars(cc(),""),cc(),prIdX(),prVars(cc(),"").find(z=>z.id==prg.d)).pts.length') == 3);
  ev("prg.xk='fecha';prPintar()");
  // lesión de referencia: solo el periodo
  ev("cc().cases.push({id:'les-dm',name:'Lesión prueba',status:'Alta',opened:'2026-09-25',closed:'2026-10-05',entries:[],zones:[]})");
  const ds = ev("prVars(cc(),'les-dm','vp')").filter(z => z.t == 'dinamo');
  T('con lesión de referencia y el modo «esta lesión + su periodo» solo entran los tests de su periodo (el del 1-10-2026)', ds.length > 0 && ds.every(z => z.p.every(q => q.d >= '2026-09-25' && q.d <= '2026-10-05')) && ds.find(z => /fuerza izquierda/.test(z.s)).p.length == 1);
  ev("cc().cases=cc().cases.filter(c=>c.id!='les-dm');prg.les=''");

  // ---- 6b. Asimetría en rojo en Progreso y umbral general en Ajustes ----
  ev("prg.k='dinamo';prg.d=prVars(cc(),'').find(z=>/Sentado · asimetría/.test(z.s)).id;prg.xk='fecha';prPintar()");
  T('Progreso: en la tabla de datos la asimetría ≥ 10 % (16,66 %) sale en rojo, solo el texto', !!d.querySelector('#prg .prdet .dmrojo') && /16,66 %/.test(d.querySelector('#prg .prdet .dmrojo').textContent));
  tab('dat');
  T('Ajustes: hay un campo del umbral general con el 10 % por defecto y sin umbrales propios', d.getElementById('dmug') && d.getElementById('dmug').value === '10' && !d.querySelector('[data-a=dmuq]'));
  set('#dmug', '20'); T('umbral general 20 %: se guarda en st.dmCfg.g y 15 ya no se marca, 20 sí', ev('st.dmCfg.g') === 20 && !ev('dmAlta(15)') && ev('dmAlta(20)') && ev('dmUmbralDe("cualquiera")') === 20);
  ['abc', '0', '150', '-1'].forEach(v => set('#dmug', v)); T('un valor no válido en Ajustes no cambia nada', ev('st.dmCfg.g') === 20);
  ev("dmUmbGuarda(c=>{c.p['k1']={u:15,t:'Flexión de codo · 30º'}})"); ev('render()');
  T('Ajustes: el umbral propio de un protocolo sale en la lista con «Quitar» y tiene prioridad sobre el general', /Flexión de codo · 30º/.test(d.getElementById('app').textContent) && ev('dmUmbralDe("k1")') === 15 && ev('dmUmbralDe("otro")') === 20);
  clk('[data-a=dmuq][data-k=k1]'); T('«Quitar» borra solo ese umbral propio', ev('st.dmCfg.p.k1') === undefined && ev('dmUmbralDe("k1")') === 20 && !d.querySelector('[data-a=dmuq]'));
  set('#dmug', ''); T('vaciar el campo del umbral general vuelve al 10 % por defecto', ev('dmUmbralDe("k1")') === 10 && ev('st.dmCfg.g') === undefined);
  set('#dmug', '12'); T('el umbral general cambia el rojo en todas partes (12 %: 12,5 sí; 11 no)', ev('dmAlta(12.5)') && !ev('dmAlta(11)') && ev('dmAsimHTML(11,"x")').includes('class=""'));
  T('sin cuadros ni mensajes de alarma: ninguna clase de tarjeta roja en el CSS de dinamometría', !/dmal/.test(d.documentElement.innerHTML));

  // ---- 7. Persistencia, datos y sincronización de la forma del registro ----
  await flush();
  const H2 = open({ idb: H.idb, seed: false });
  await H2.ready();
  const k2 = H2.S().clients.find(x => x.id == 'k2');
  T('el umbral general (12 %) también se guarda y vuelve al reabrir', H2.S().dmCfg && H2.S().dmCfg.g === 12);
  T('tras cerrar y abrir siguen los tests (4) con sus datos', (k2.dinamos || []).length == 4 && k2.dinamos.some(r => r.id == 'dmx2' && r.u == 'kgf' && r.izq === 30 && r.peso === 81));
  H2.close();
  T('sin errores de JavaScript en toda la prueba', errs.length == 0, errs.join(' | '));
});
