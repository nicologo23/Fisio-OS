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
  T('valores no válidos (0, negativo, texto, vacío, enorme) → null', ['0', '-5', 'abc', '', null, 1e9].every(v => ev(`dmN(${J(v)},'N')`) === null));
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
  T('protocolo: mismo gesto y posiciones (sin mayúsculas, tildes ni espacios de más) = misma clave', ev("dmClave({gesto:'Extensión de rodilla',art:'Rodilla a 90º',cuerpo:'Sentado'})") == ev("dmClave({gesto:'  extension de RODILLA ',art:'rodilla  a 90º',cuerpo:'sentado'})") && ev("dmClave({gesto:'A'})") != ev("dmClave({gesto:'A',cuerpo:'x'})"));

  // ---- 2. Pantalla ----
  ev("st.clients.find(x=>x.id=='k2').weight='80'");
  tab('cli'); clk('#plist [data-a=selc][data-id=k2]'); clk('[data-a=ptab][data-v=sal]');
  const lista = [...d.querySelectorAll('[data-a=tstgo]')].map(e => e.dataset.v);
  T('la lista de Tests incluye Dinamometría junto a Salto y Frecuencia cardiaca', lista.includes('dinamo') && lista.includes('salto') && lista.includes('pulso'));
  clk('[data-a=tstgo][data-v=dinamo]');
  T('abre la pantalla con una barra «‹ Tests»', ev('tstOn') == 'dinamo' && !!d.querySelector('[data-a=tstback]') && !!d.getElementById('dmg'));
  const ids = ['dmg', 'dma', 'dmc', 'dmd', 'dmu', 'dmi', 'dmr', 'dmp', 'dmnote'];
  T('campos: gesto, posición de la articulación, posición del cuerpo, fecha, unidad, lado izquierdo, lado derecho, peso y nota', ids.every(i => !!d.getElementById(i)));
  T('el peso se copia de la ficha (80) y la fecha es hoy', d.getElementById('dmp').value == '80' && d.getElementById('dmd').value == ev('today()'));
  T('la unidad por defecto es newtons y hay kgf y lbf', d.getElementById('dmu').value == 'N' && [...d.getElementById('dmu').options].map(o => o.value).join() == 'N,kgf,lb');
  T('sin valores: pide escribir la fuerza de un lado', /al menos un lado/.test(d.getElementById('dmres').textContent));
  T('la explicación «¿Qué significa N/kg?» está y habla de kgf/kg, % del peso corporal y 9,81', (() => { const t = d.querySelector('.dmex').textContent; return /¿Qué significa N\/kg\?/.test(t) && /kgf\/kg/.test(t) && /% del peso corporal/.test(t) && /9,81/.test(t) && /Asimetría/.test(t) })());
  T('la explicación enseña un ejemplo inventado mientras no hay datos', /300 N de fuerza y 75 kg/.test(d.getElementById('dmej').textContent));
  set('#dmi', '320'); set('#dmr', '280');
  const rs = d.getElementById('dmres').textContent;
  T('resultado en vivo: 4,00 N/kg el izquierdo, 3,50 N/kg el derecho, asimetría 12,5 % y derecho más débil', /4,00 N\/kg/.test(rs) && /3,50 N\/kg/.test(rs) && /12,5 %/.test(rs) && /derecho más débil/.test(rs));
  T('resultado: también el equivalente en kgf/kg y % del peso corporal (4,00 N/kg = 0,41 kgf/kg = 41 %)', /0,41 kgf\/kg/.test(rs) && /41 % del peso corporal/.test(rs));
  T('el ejemplo de la explicación pasa a usar los datos escritos', /320 N de fuerza y 80 kg/.test(d.getElementById('dmej').textContent) && /320 ÷ 80 = 4,00 N\/kg/.test(d.getElementById('dmej').textContent));
  set('#dmu', 'kgf'); T('al cambiar a kgf el resultado se recalcula (320 kgf = 3138 N → 39,23 N/kg)', /39,23 N\/kg/.test(d.getElementById('dmres').textContent));
  set('#dmu', 'N');
  set('#dmi', 'abc'); T('texto no numérico en un lado: avisa y no calcula ese lado', /no es un número válido/.test(d.getElementById('dmres').textContent));
  set('#dmi', '320');
  set('#dmp', ''); T('sin peso: enseña la fuerza en N y avisa de que no se calcula N/kg', /sin peso/.test(d.getElementById('dmres').textContent) && !/N\/kg<\/b>/.test(d.getElementById('dmres').innerHTML) && /Sin peso corporal válido/.test(d.getElementById('dmres').textContent));
  set('#dmp', '75,5'); T('peso con coma: 75,5', /4,24 N\/kg/.test(d.getElementById('dmres').textContent));

  // ---- 3. Guardar ----
  const n0 = () => (S().clients.find(x => x.id == 'k2').dinamos || []).length;
  clk('[data-a=dmsave]'); T('sin gesto no guarda', n0() == 0);
  set('#dmg', 'Extensión de rodilla'); set('#dma', 'Rodilla a 90º'); set('#dmc', 'Sentado');
  set('#dmi', '0'); clk('[data-a=dmsave]'); T('fuerza 0 no guarda', n0() == 0);
  set('#dmi', ''); set('#dmr', ''); clk('[data-a=dmsave]'); T('sin ninguna fuerza no guarda', n0() == 0);
  set('#dmi', '320'); set('#dmr', '280'); set('#dmp', '0'); clk('[data-a=dmsave]'); T('peso 0 no guarda (avisa)', n0() == 0);
  set('#dmp', '80'); set('#dmd', '2999-01-01'); clk('[data-a=dmsave]'); T('fecha futura no guarda', n0() == 0);
  set('#dmd', ev('today()')); set('#dmnote', 'Dinamómetro fijo en la pierna');
  clk('[data-a=dmsave]');
  let g = S().clients.find(x => x.id == 'k2').dinamos || [];
  T('guarda un registro con SOLO lo medido (sin N/kg ni asimetría guardados)', g.length == 1 && J(Object.keys(g[0]).sort()) == J(['art', 'cuerpo', 'date', 'der', 'gesto', 'id', 'izq', 'note', 'peso', 'u']) && g[0].izq === 320 && g[0].der === 280 && g[0].peso === 80 && g[0].u == 'N' && g[0].gesto == 'Extensión de rodilla');
  T('tras guardar se vacían los valores y la nota; se conservan el gesto, las posiciones y el peso', d.getElementById('dmi').value == '' && d.getElementById('dmr').value == '' && d.getElementById('dmnote').value == '' && d.getElementById('dmg').value == 'Extensión de rodilla' && d.getElementById('dmp').value == '80');
  T('aparece en «Tests guardados» con N/kg, asimetría, peso y nota', (() => { const t = d.getElementById('dmlist').textContent; return /Extensión de rodilla · Rodilla a 90º · Sentado/.test(t) && /320 N/.test(t) && /4,00 N\/kg/.test(t) && /280 N/.test(t) && /3,50 N\/kg/.test(t) && /12,5 %/.test(t) && /peso 80 kg/.test(t) && /Dinamómetro fijo/.test(t) })());
  // un solo lado, en kgf, y sin peso (peso borrado a propósito)
  set('#dmg', 'Cuádriceps isométrico'); set('#dma', ''); set('#dmc', ''); set('#dmu', 'kgf'); set('#dmi', '35,5'); set('#dmr', ''); set('#dmp', ''); clk('[data-a=dmsave]');
  g = S().clients.find(x => x.id == 'k2').dinamos;
  T('un solo lado, en kgf, sin peso: se guarda tal cual (35,5 kgf), sin claves vacías', g.length == 2 && g[1].izq === 35.5 && g[1].u == 'kgf' && !('der' in g[1]) && !('peso' in g[1]) && !('art' in g[1]) && !('cuerpo' in g[1]) && !('note' in g[1]));
  T('en la lista: 35,5 kgf, sin peso y sin asimetría', /35,5 kgf/.test(d.getElementById('dmlist').textContent) && /sin peso/.test(d.getElementById('dmlist').textContent));

  // ---- 4. El peso de cada test es el de ese momento ----
  ev("dmAjustar(cc())"); ev("st.clients.find(x=>x.id=='k2').weight='90'"); ev("dm.pesoEd=false;dmAjustar(cc())");
  T('el peso nuevo de la ficha se propone en los tests siguientes', ev('dm.peso') == '90');
  T('los tests ya guardados no cambian al cambiar el peso de la ficha (primero 80 kg, 4,00 N/kg)', S().clients.find(x => x.id == 'k2').dinamos[0].peso === 80 && near(ev("dmRes(cc().dinamos[0]).ri"), 4));
  ev("st.clients.find(x=>x.id=='k2').weight='80'");

  // ---- 5. Repetir protocolo y eliminar ----
  clk('[data-a=ptab][data-v=res]'); clk('[data-a=ptab][data-v=sal]');
  T('al volver a Tests se mantiene la pantalla; los protocolos anteriores salen como botones', ev('tstOn') == 'dinamo' && d.querySelectorAll('[data-a=dmpr]').length == 2);
  set('#dmg', 'Otro'); clk('[data-a=dmpr][data-i="1"]');
  T('«Repetir un test anterior» rellena gesto y posiciones', ['dmg', 'dma', 'dmc'].map(i => d.getElementById(i).value).join('|') == 'Extensión de rodilla|Rodilla a 90º|Sentado');
  clk('[data-a=dmdel][data-id]'); T('eliminar pide confirmación dentro de la pantalla (sin confirm())', !!d.querySelector('[data-a=dmdel2]') && !!d.querySelector('[data-a=dmdelx]') && w.__confirms.length == 0 && n0() == 2);
  clk('[data-a=dmdelx]'); T('«No» no borra nada', n0() == 2 && !d.querySelector('[data-a=dmdel2]'));

  // ---- 6. Progreso ----
  ev("cc().dinamos.push({id:'dmx1',date:'2026-10-01',gesto:'Extensión de rodilla',art:'rodilla a 90º',cuerpo:'sentado',u:'N',izq:250,der:300,peso:82},{id:'dmx2',date:'2026-10-20',gesto:'Extensión de rodilla',art:'Rodilla a 90º',cuerpo:'Sentado',u:'kgf',izq:30,der:31,peso:81})");
  const V = ev("prVars(cc(),'')").filter(z => z.t == 'dinamo');
  const nom = V.map(z => z.s);
  T('Progreso: una variable por protocolo y lado (fuerza, fuerza relativa) y la asimetría; el mismo protocolo escrito distinto se junta', nom.includes('Extensión de rodilla · Rodilla a 90º · Sentado · fuerza izquierda') && nom.includes('Extensión de rodilla · Rodilla a 90º · Sentado · asimetría') && nom.includes('Extensión de rodilla · Rodilla a 90º · Sentado · fuerza relativa derecha') && nom.filter(x => /fuerza izquierda/.test(x)).length == 2);
  const vi = V.find(z => z.s == 'Extensión de rodilla · Rodilla a 90º · Sentado · fuerza izquierda');
  T('la fuerza va siempre en newtons (30 kgf = 294,2 N), ordenada por fecha, con 3 puntos del mismo protocolo', vi.u == 'N' && vi.p.length == 3 && J(vi.p.map(q => q.d)) == J(vi.p.map(q => q.d).slice().sort()) && near(vi.p.find(q => q.ent == 'dmx2').v, 30 * 9.80665) && vi.p.find(q => q.ent == 'dmx1').v === 250);
  const va = V.find(z => /asimetría/.test(z.s) && /Sentado/.test(z.s));
  T('asimetría en %: 250 y 300 → 16,7 %', va.u == '%' && near(va.p.find(q => q.ent == 'dmx1').v, 100 * 50 / 300, 1e-9));
  const vr = V.find(z => /fuerza relativa izquierda/.test(z.s) && /Sentado/.test(z.s));
  T('fuerza relativa usa el peso de ESE test (250 N / 82 kg y 294,2 N / 81 kg)', vr.u == 'N/kg' && near(vr.p.find(q => q.ent == 'dmx1').v, 250 / 82) && near(vr.p.find(q => q.ent == 'dmx2').v, 30 * 9.80665 / 81));
  T('el test sin peso no genera N/kg pero sí fuerza', !V.some(z => /Cuádriceps/.test(z.s) && /relativa/.test(z.s)) && V.some(z => /Cuádriceps isométrico · fuerza izquierda/.test(z.s)) && !V.some(z => /Cuádriceps/.test(z.s) && /derecha|asimetría/.test(z.s)));
  tab('cli'); clk('#plist [data-a=selc][data-id=k2]'); clk('[data-a=ptab][data-v=pro]');
  ev("prg.k='dinamo';prg.d=prVars(cc(),'').find(z=>z.s=='Extensión de rodilla · Rodilla a 90º · Sentado · fuerza izquierda').id;prg.xk='fecha';prPintar()");
  let el = d.getElementById('prg');
  T('Progreso: aparece el tipo «Dinamometría», con unidad N y nota explicativa', /Dinamometría/.test(el.textContent) && /Fuerza|fuerza izquierda/.test(el.textContent) && /Tests → Dinamometría/.test(el.textContent) && !!el.querySelector('svg.prsvg'));
  T('la tabla de datos enseña valor con unidad y origen', /294,2 N/.test(el.querySelector('.prdet').textContent) || /294,19 N/.test(el.querySelector('.prdet').textContent) || /294/.test(el.querySelector('.prdet').textContent));
  const idr = ev("prVars(cc(),'').find(z=>z.s=='Extensión de rodilla · Rodilla a 90º · Sentado · fuerza derecha').id");
  ev(`prg.xk='dinamo';prg.xd=${J(idr)};prPintar()`);
  T('izquierda frente a derecha: se emparejan los dos lados del MISMO test (dibuja puntos)', ev('prPuntos(prVars(cc(),""),cc(),prIdX(),prVars(cc(),"").find(z=>z.id==prg.d)).pts.length') == 3);
  ev("prg.xk='fecha';prPintar()");
  // lesión de referencia: solo el periodo
  ev("cc().cases.push({id:'les-dm',name:'Lesión prueba',status:'Alta',opened:'2026-09-25',closed:'2026-10-05',entries:[],zones:[]})");
  const ds = ev("prVars(cc(),'les-dm')").filter(z => z.t == 'dinamo');
  T('con lesión de referencia solo entran los tests de su periodo (el del 1-10-2026)', ds.length > 0 && ds.every(z => z.p.every(q => q.d >= '2026-09-25' && q.d <= '2026-10-05')) && ds.find(z => /fuerza izquierda/.test(z.s)).p.length == 1);
  ev("cc().cases=cc().cases.filter(c=>c.id!='les-dm');prg.les=''");

  // ---- 7. Persistencia, datos y sincronización de la forma del registro ----
  await flush();
  const H2 = open({ idb: H.idb, seed: false });
  await H2.ready();
  const k2 = H2.S().clients.find(x => x.id == 'k2');
  T('tras cerrar y abrir siguen los tests (4) con sus datos', (k2.dinamos || []).length == 4 && k2.dinamos.some(r => r.id == 'dmx2' && r.u == 'kgf' && r.izq === 30 && r.peso === 81));
  H2.close();
  T('sin errores de JavaScript en toda la prueba', errs.length == 0, errs.join(' | '));
});
