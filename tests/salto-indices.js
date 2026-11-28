// Índices de Salto (v-23): IE, IUB, RSI, RSI-mod y DRI estimado. Ecuaciones y unidades, límites de interpretación, datos ausentes y antiguos,
// orden de los fotogramas, marca de inicio del contramovimiento y altura del cajón (nunca automática), comparativas por intento, referencia de Sole,
// bibliografía e integración con Progreso (sin duplicar datos). La sincronización de los campos nuevos está en tests/sync.js.
const { open } = require('./lib.js');
const stubs = w => { w.URL.createObjectURL = () => 'blob:prueba'; w.URL.revokeObjectURL = () => {}; };
const H = open({ before: stubs });
H.run(async ({ w, d, clk, set, tab, T, errs, S, flush }) => {
  const ev = c => w.eval(c), near = (a, b, e = 1e-6) => Math.abs(a - b) < e, J = JSON.stringify;
  const G = 9.81, hm = n => G * (n / 240) ** 2 / 8;   // altura (m) de n fotogramas de vuelo a 240 fps

  // ---- 1. Ecuaciones con los ejemplos de comprobación (sin redondear los valores intermedios) ----
  T('IE: SJ 35 cm y CMJ 40 cm → 14,285714 %', near(ev('sjIE(40,35)'), 14.285714, 1e-6) && near(ev('sjIE(40,35)'), 100 / 7, 1e-12));
  T('IUB: CMJ 40 cm y Abalakov 48 cm → 20 %', near(ev('sjIUB(48,40)'), 20, 1e-12));
  T('RSI: Drop jump de 40 cm (0,40 m) y 200 ms de contacto → 2 m/s', near(ev('sjRSI(0.4,0.2)'), 2, 1e-12));
  T('RSI-mod: CMJ de 40 cm y 650 ms hasta el despegue → 0,615385 m/s', near(ev('sjRSIm(0.4,0.65)'), 0.615385, 1e-6));
  T('DRI: cajón 40 cm, salto 40 cm, contacto 200 ms → 2,038736 (sin factor ½)', near(ev('sjDRI(0.4,0.4,0.2)'), 2.038736, 1e-6) && near(ev('sjDRI(0.4,0.4,0.2)'), 0.8 / (9.81 * 0.04), 1e-12));
  T('IE negativo cuando el CMJ es menor que el SJ (no se corta a 0)', ev('sjIE(30,35)') < 0 && ev('sjIUB(38,40)') < 0);
  T('denominadores nulos o negativos y datos ausentes → null, nunca Infinity ni NaN',
    ['sjIE(40,0)', 'sjIE(40,-5)', 'sjIE(0,35)', 'sjIE(null,35)', 'sjIUB(48,0)', 'sjRSI(0.4,0)', 'sjRSI(0.4,-0.2)', 'sjRSI(0,0.2)', 'sjRSIm(0.4,0)', 'sjRSIm(0.4,-1)', 'sjDRI(0.4,0.4,0)', 'sjDRI(0.4,0,0.2)', 'sjDRI(0.4,-0.4,0.2)', 'sjDRI(0.4,undefined,0.2)', 'sjDRI(0.4,0.4,NaN)'].every(c => ev(c) === null));
  const q = ev("sjRes({fps:240,tipo:'CMJ',fd:300,fa:437})");
  T('altura: g·t²/8 en metros sin redondear (hm) y en centímetros para mostrar (h)', near(q.hm, hm(137), 1e-12) && near(q.h, 100 * hm(137), 1e-9) && q.fv == 137);

  // ---- 2. sjRes con las marcas nuevas, saltos antiguos y orden de fotogramas ----
  const R = o => ev(`sjRes(${J(Object.assign({ fps: 240, tipo: 'CMJ', fd: null, fa: null }, o))})`);
  let r = R({ fd: 300, fa: 437, fi: 144 });
  T('CMJ con inicio del contramovimiento: 156 fotogramas = 650 ms hasta el despegue y RSI-mod = altura(m) / tiempo(s)', r.ok && near(r.ti, 0.65) && near(r.tims, 650) && r.fin == 156 && near(r.rsim, hm(137) / 0.65, 1e-12));
  T('CMJ antiguo (sin marca de inicio): conserva la altura, no genera RSI-mod y lo dice como dato opcional', (r = R({ fd: 300, fa: 437 })).ok && near(r.h, 100 * hm(137), 1e-9) && r.rsim === undefined && !r.err && /Opcional/.test(r.msg));
  T('inicio del contramovimiento igual o posterior al despegue: error, sin RSI-mod', (r = R({ fd: 300, fa: 437, fi: 300 })).err == 1 && r.rsim === undefined && /anterior al despegue/.test(r.msg) && (r = R({ fd: 300, fa: 437, fi: 310 })).err == 1 && r.rsim === undefined);
  T('el inicio del contramovimiento solo cuenta en el CMJ (en un SJ se ignora)', R({ tipo: 'SJ', fd: 300, fa: 437, fi: 144 }).rsim === undefined && R({ tipo: 'Abalakov', fd: 300, fa: 437, fi: 144 }).rsim === undefined);
  r = R({ tipo: 'Drop jump', fc: 40, fd: 100, fa: 220, cajon: 40 });
  T('Drop jump con cajón: contacto 250 ms, RSI 1,226 m/s, DRI estimado = (h + cajón) / (g·t²) y mismo intento', r.ok && near(r.tcms, 250) && near(r.rsi, hm(120) / 0.25, 1e-12) && near(r.dri, (hm(120) + 0.4) / (G * 0.0625), 1e-12) && near(r.caj, 40));
  r = R({ tipo: 'Drop jump', fc: 40, fd: 100, fa: 220 });
  T('Drop jump antiguo (sin cajón): conserva el RSI y no genera DRI', r.ok && r.rsi > 0 && r.dri === undefined && r.caj === undefined && /altura del cajón/.test(r.msg) && !r.err);
  T('cajón nulo, negativo o no numérico: no se calcula el DRI', [0, -40, 'abc', null].every(c => R({ tipo: 'Drop jump', fc: 40, fd: 100, fa: 220, cajon: c }).dri === undefined));
  T('contacto inicial igual o posterior al despegue: error y sin RSI ni DRI', (r = R({ tipo: 'Drop jump', fc: 100, fd: 100, fa: 220, cajon: 40 })).err == 1 && r.rsi === undefined && r.dri === undefined);
  T('aterrizaje no posterior al despegue: sin resultado; fps sin definir: sin resultado', !R({ fd: 100, fa: 100, fi: 50 }).ok && !R({ fd: 100, fa: 220, fps: 0 }).ok && !R({ fd: 100, fa: 220, fps: -240 }).ok);

  // ---- 3. Analizador: marcas, cajón (nunca automático) y limpieza ----
  const cid1 = 'k2';
  tab('cli'); clk(`#plist [data-a=selc][data-id=${cid1}]`); clk('[data-a=ptab][data-v=sal]');
  const marcas = () => [...d.querySelectorAll('.sjmi')].map(e => e.id.replace('sjm-', ''));
  T('CMJ (por defecto): marcas inicio del contramovimiento, despegue y aterrizaje; sin cajón', marcas().join() == 'fi,fd,fa' && !d.getElementById('sjcaj') && /Marcar inicio del contramovimiento/.test(d.getElementById('sjinfo').textContent));
  set('#sjtipo', 'SJ'); T('SJ: solo despegue y aterrizaje', marcas().join() == 'fd,fa' && !d.getElementById('sjcaj'));
  set('#sjtipo', 'Drop jump');
  T('Drop jump: contacto inicial, despegue, aterrizaje y el campo «Altura del cajón (cm)» con 20, 30, 40, 50 y 60', marcas().join() == 'fc,fd,fa' && !!d.getElementById('sjcaj') && /Altura del cajón \(cm\)/.test(d.getElementById('sjcj').textContent) && [...d.querySelectorAll('[data-a=sjcj]')].map(b => b.dataset.v).join() == '20,30,40,50,60');
  T('el cajón NO se rellena solo: vacío, sin botón marcado y sin valor interno', d.getElementById('sjcaj').value == '' && ev('sj.cajon') === null && !d.querySelector('[data-a=sjcj].on'));
  ev('sj.fd=100;sj.fa=220;sj.fc=40;sjPintar()');
  T('sin cajón: sale el RSI con su altura y contacto en ms, pero no el DRI; avisa de que el cajón es opcional', /RSI/.test(d.getElementById('sjinfo').textContent) && /250 ms/.test(d.getElementById('sjinfo').textContent) && !/DRI estimado/.test(d.querySelector('#sjinfo .sjrs').textContent) && /altura del cajón/.test(d.getElementById('sjinfo').textContent));
  clk('[data-a=sjcj][data-v="40"]');
  T('botón 40: queda marcado, el campo dice 40, y aparecen el cajón y el DRI estimado', ev('sj.cajon') == 40 && d.querySelector('[data-a=sjcj].on').dataset.v == '40' && d.getElementById('sjcaj').value == '40' && /Cajón/.test(d.querySelector('#sjinfo .sjrs').textContent) && /DRI estimado/.test(d.querySelector('#sjinfo .sjrs').textContent));
  clk('[data-a=sjcj][data-v="40"]'); T('volver a pulsar el botón marcado lo quita', ev('sj.cajon') === null && !d.querySelector('[data-a=sjcj].on') && !/DRI estimado/.test(d.querySelector('#sjinfo .sjrs').textContent));
  set('#sjcaj', '37,5'); T('valor escrito a mano (37,5 con coma): se acepta y no marca ningún botón', ev('sj.cajon') === 37.5 && !d.querySelector('[data-a=sjcj].on') && /37,5 cm/.test(d.getElementById('sjinfo').textContent));
  set('#sjcaj', 'abc'); T('texto no numérico: se descarta (sin cajón)', ev('sj.cajon') === null);
  set('#sjcaj', '0'); T('cero o negativo: se descarta', ev('sj.cajon') === null); set('#sjcaj', '-30'); T('negativo: se descarta', ev('sj.cajon') === null);
  set('#sjcaj', '250'); T('más de 200 cm: se descarta', ev('sj.cajon') === null);
  clk('[data-a=sjcj][data-v="30"]');
  ev("sj.fi=5"); set('#sjtipo', 'CMJ');
  T('al pasar de Drop jump a CMJ se limpian el cajón y el contacto inicial', ev('sj.cajon') === null && ev('sj.fc') === null && !d.getElementById('sjcaj') && marcas().join() == 'fi,fd,fa');
  ev('sj.fi=144;sj.fd=300;sj.fa=437;sjPintar()');
  T('CMJ con inicio: resultados con altura, «Hasta el despegue» en ms y RSI-mod en m/s', /Hasta el despegue/.test(d.getElementById('sjinfo').textContent) && /650 ms/.test(d.getElementById('sjinfo').textContent) && /RSI-mod/.test(d.getElementById('sjinfo').textContent) && /m\/s/.test(d.getElementById('sjinfo').textContent));
  set('#sjtipo', 'SJ'); T('al pasar de CMJ a otra modalidad se limpia el inicio del contramovimiento', ev('sj.fi') === null);
  set('#sjtipo', 'CMJ'); set('#sjm-fi', '300'); T('inicio posterior o igual al despegue: avisa y no calcula RSI-mod', ev('sj.fi') == 300 && /anterior al despegue/.test(d.getElementById('sjinfo').textContent) && !/RSI-mod/.test(d.getElementById('sjinfo').textContent));
  ev('sj.n=0'); const n0 = S().clients.find(c => c.id == cid1).saltos; const antes = n0 ? n0.length : 0;
  clk('[data-a=sjsave]'); T('guardar con el inicio del contramovimiento mal puesto se bloquea (no se guarda nada)', (S().clients.find(c => c.id == cid1).saltos || []).length == antes);
  set('#sjm-fi', '144'); set('#sjd', '2026-11-01'); clk('[data-a=sjsave]');
  let s1 = S().clients.find(c => c.id == cid1).saltos.slice(-1)[0];
  T('CMJ guardado: lleva fi solo porque se marcó; sin cajón; marcas limpias salvo la modalidad', s1.fi == 144 && s1.fd == 300 && s1.fa == 437 && !('cajon' in s1) && !('fc' in s1) && ev('sj.fi') === null && ev('sj.fd') === null);
  ev('sj.fd=300;sj.fa=437;sjPintar()'); clk('[data-a=sjsave]');
  s1 = S().clients.find(c => c.id == cid1).saltos.slice(-1)[0];
  T('CMJ sin marcar el inicio: se guarda igualmente y NO lleva la clave fi', s1.fd == 300 && !('fi' in s1) && !('cajon' in s1));
  set('#sjtipo', 'Drop jump'); clk('[data-a=sjcj][data-v="50"]'); ev('sj.fc=40;sj.fd=100;sj.fa=220;sjPintar()'); clk('[data-a=sjsave]');
  s1 = S().clients.find(c => c.id == cid1).saltos.slice(-1)[0];
  T('Drop jump guardado con cajón: lleva cajon:50 y fc, no lleva fi', s1.cajon === 50 && s1.fc == 40 && !('fi' in s1) && ev('sj.cajon') === 50);
  clk('[data-a=sjcj][data-v="50"]'); ev('sj.fc=40;sj.fd=100;sj.fa=220;sjPintar()'); clk('[data-a=sjsave]');
  s1 = S().clients.find(c => c.id == cid1).saltos.slice(-1)[0];
  T('Drop jump sin cajón: se guarda y NO lleva la clave cajon (no se inventa ninguna altura)', s1.tipo == 'Drop jump' && !('cajon' in s1) && s1.fc == 40);
  clk('[data-a=sjcj][data-v="60"]'); ev("sj.fi=3"); const f = d.getElementById('sjf'); Object.defineProperty(f, 'files', { value: [{ name: 'otro.mov', size: 10, slice: () => ({ arrayBuffer: async () => new ArrayBuffer(0) }) }], configurable: true }); f.dispatchEvent(new w.Event('change', { bubbles: true }));
  T('al cambiar de vídeo se limpian las marcas, incluido el inicio del contramovimiento y el cajón', ev('sj.cajon') === null && ev('sj.fi') === null && ev('sj.fd') === null);
  ev("sj.tipo='Drop jump';sj.cajon=30;sj.fi=3"); clk('[data-a=sjx]'); T('«Quitar vídeo» limpia también el cajón y el inicio', ev('sj.cajon') === null && ev('sj.fi') === null);
  ev("sj.tipo='Drop jump';sj.cajon=30;sj.fi=3"); clk(`#plist [data-a=selc][data-id=k1]`); clk('[data-a=ptab][data-v=sal]');
  T('al cambiar de paciente se limpian las marcas nuevas y la modalidad vuelve a CMJ', ev('sj.cajon') === null && ev('sj.fi') === null && ev('sj.tipo') == 'CMJ');
  // Con un vídeo cargado y los fps sin confirmar no se calcula nada nuevo
  ev("sj.url='blob:x';sj.conf=false;sj.fi=144;sj.fd=300;sj.fa=437;sjPintar()");
  T('con vídeo y fps sin confirmar no se enseña ningún índice nuevo (ni RSI-mod)', /Elige arriba/.test(d.getElementById('sjinfo').textContent) && !/RSI-mod/.test(d.getElementById('sjinfo').textContent));
  ev("sj.url='';sj.fi=null;sj.fd=null;sj.fa=null");

  // ---- 4. Comparativas por intento (paciente k1) ----
  const cli = () => ev("st.clients.find(c=>c.id=='k1')");
  const sal = (id, date, tipo, fd, fa, x = {}) => Object.assign({ id, date, tipo, fps: 240, fd, fa }, x);
  const A = '2026-11-10', B = '2026-11-20';
  ev(`const c=st.clients.find(c=>c.id=='k1');c.saltos=${J([
    sal('a-sj', A, 'SJ', 100, 212), sal('a-c1', A, 'CMJ', 300, 420, { fi: 144 }), sal('a-c2', A, 'CMJ', 300, 410, { fi: 140 }), sal('a-ab', A, 'Abalakov', 100, 228),
    sal('a-d1', A, 'Drop jump', 100, 220, { fc: 40, cajon: 40 }), sal('a-d2', A, 'Drop jump', 100, 216, { fc: 60, cajon: 40 }), sal('a-d3', A, 'Drop jump', 100, 218, { fc: 50, cajon: 40 }),
    sal('a-e1', A, 'Drop jump', 100, 216, { fc: 50, cajon: 30 }), sal('a-n1', A, 'Drop jump', 100, 216, { fc: 50 }),
    sal('b-c1', B, 'CMJ', 300, 420, { fi: 168 }), sal('b-d1', B, 'Drop jump', 100, 216, { fc: 64, cajon: 40 }), sal('b-f1', B, 'Drop jump', 100, 214, { fc: 60, cajon: 50 })])};save()`);
  clk('[data-a=ptab][data-v=sal]'); ev('sj.cmp=""; sjListasPintar()');
  const SS = ev('sjSesiones(cc())'), dB = SS[0], dA = SS[1], g = (dia, cj) => dia.dj.find(x => x.cajon === cj);
  T('dos fechas, la más reciente primero', SS.length == 2 && dB.date == B && dA.date == A);
  T('Drop jump agrupado por altura de cajón (40, 30 y sin registrar): nunca se mezclan cajones distintos', dA.dj.length == 3 && g(dA, 40).att.length == 3 && g(dA, 30).att.length == 1 && g(dA, null).att.length == 1 && g(dA, null).g.includes('sin registrar'));
  const m40 = g(dA, 40).mej, alt = g(dA, 40).att.reduce((b, x) => x.r.h > b.r.h ? x : b);
  T('el intento destacado es el de mayor RSI (intento 2 de 3), que NO es el de mayor altura (intento 1)', m40.s.id == 'a-d2' && m40.n == 2 && m40.nt == 3 && alt.s.id == 'a-d1' && alt.r.h > m40.r.h);
  T('RSI, contacto y DRI salen del MISMO intento (altura y contacto de a-d2), no de combinar el más alto con el contacto más corto', near(m40.r.rsi, hm(116) / (40 / 240), 1e-12) && near(m40.r.dri, (hm(116) + 0.4) / (G * (40 / 240) ** 2), 1e-12) && !near(m40.r.rsi, alt.r.hm / (40 / 240), 1e-3));
  T('sin cajón registrado: hay RSI, no hay DRI (datos insuficientes)', g(dA, null).mej.r.rsi > 0 && g(dA, null).mej.r.dri == null);
  T('IE e IUB con la mejor altura de cada modalidad del día (CMJ más alto de dos intentos)', near(dA.best.CMJ, 100 * hm(120), 1e-9) && near(dA.elas, (100 * hm(120) - 100 * hm(112)) / (100 * hm(112)) * 100, 1e-9) && near(dA.brazos, (100 * hm(128) - 100 * hm(120)) / (100 * hm(120)) * 100, 1e-9) && dB.elas === null && dB.brazos === null);
  T('histórico comparable: el cajón de 40 compara con el de 40 del día anterior; el de 50 no tiene histórico (y avisa de que hay otros cajones)', g(dB, 40).prev && g(dB, 40).prev.a.s.id == 'a-d2' && g(dB, 40).prev.date == A && g(dB, 50).prev === null && g(dB, 50).otro === true && g(dA, 40).prev === null && g(dA, 40).otro === false);
  T('el CMJ comparable anterior es el de mayor RSI-mod del día anterior', dB.cm.prev && dB.cm.prev.a.s.id == 'a-c1' && dA.cm.mej.s.id == 'a-c1' && dA.cm.att.length == 2);

  const ind = () => d.getElementById('sjind').textContent;
  T('la fecha del test es la más reciente por defecto', d.getElementById('sjcmp').value == B);
  T('fecha más reciente: RSI con tiempo y cajón, comparado con el día anterior y causa del cambio', /RSI · Reactive Strength Index: 1,91 m\/s · cajón 40 cm/.test(ind()) && /Respecto al histórico comparable/.test(ind()) && /El cambio se asocia a menor tiempo de contacto/.test(ind()));
  T('DRI: misma altura y menor contacto → incremento por reducción del contacto; advierte del contacto al cuadrado', /Misma altura de salto y menor contacto: incremento del DRI por reducción del tiempo de contacto/.test(ind()) && /contacto elevado al cuadrado/.test(ind()) && /DRI · Dynamic Rebound Index \(estimado\)/.test(ind()));
  T('RSI-mod: misma altura y menor tiempo hasta el despegue → ejecución más rápida', /Misma altura y menor tiempo hasta el despegue: incremento del RSI-mod por una ejecución más rápida/.test(ind()) && /RSI-mod · Reactive Strength Index modificado/.test(ind()));
  T('cajón distinto sin histórico: evaluación inicial y aviso de que no se comparan alturas de caída distintas', /Sin registros comparables: evaluación inicial de referencia individual/.test(ind()) && /otra altura de cajón/.test(ind()));
  T('cada índice indica qué intento lo da y que es el del índice más alto, no el de mayor altura', /Intento con el RSI más alto de este grupo \(no necesariamente el de mayor altura\)/.test(ind()) && /intento 1 de 1/.test(ind()));
  T('cada bloque lleva su descripción, ecuación y referencias (en un desplegable)', d.querySelectorAll('#sjind .sjmas').length >= 4 && /DRI = \(altura del salto \+ altura de caída\) \/ \(g × tiempo de contacto²\)/.test(d.getElementById('sjind').innerHTML) && /sin factor ½/.test(ind()) && /RSI-mod = altura del CMJ \(m\) \/ tiempo hasta el despegue \(s\)/.test(ind()));
  set('#sjcmp', A); await flush();
  T('fecha anterior: tabla de intentos «2 de 3 ★» en el cajón de 40 y sin histórico comparable', /2 de 3 ★/.test(ind()) && /Sin registros comparables/.test(ind()) && !/Respecto al histórico comparable/.test(ind()));
  T('datos insuficientes: avisa de qué falta (altura del cajón) sin inventar el DRI de ese grupo', /Datos insuficientes/.test(ind()) && /falta la altura del cajón/.test(ind()));
  T('IE e IUB de ese día con su interpretación y las aclaraciones del índice', /IE · Índice de elasticidad: 14,\d %/.test(ind()) && /IUB · Índice de utilización de brazos: 13,\d %/.test(ind()) && /No mide directamente la elasticidad tendinosa/.test(ind()) && /ni permite diagnosticar por sí solo un déficit de coordinación/.test(ind()));
  const tab2 = () => [...d.querySelectorAll('#sjind table')].map(t => t.textContent).join('|');
  set('#sjcmp', 'all'); await flush();
  T('«Todas las fechas»: todos los intentos de las dos fechas en las tablas, un ★ por grupo', (tab2().match(/★/g) || []).length == 7 && /Cajón/.test(tab2()) && /sin registrar/.test(tab2()));
  T('sin colores de clasificación: sin estilos en línea ni clases de aviso en las comparativas', !/style=/.test(d.getElementById('sjind').innerHTML) && !/sjbad|sjw/.test(d.getElementById('sjind').innerHTML));
  const ms = ev("sjTxtRSI({r:{tcms:249}},null)"), ms2 = ev("sjTxtRSI({r:{tcms:250}},null)");
  T('RSI: contacto < 250 ms es «breve» y ≥ 250 ms no; ambos con la reserva de la clasificación convencional', /Contacto breve/.test(ms.tag) && /tarea reactiva rápida según la clasificación convencional/.test(ms.F[0]) && /250 ms o más/.test(ms2.tag) && /Valorar la estrategia de rebote/.test(ms2.F[0]));
  T('tolerancia del 5 %: un cambio menor se considera «similar»', ev('sjSgn(0.05)') == 0 && ev('sjSgn(-0.05)') == 0 && ev('sjSgn(0.051)') == 1 && ev('sjSgn(-0.051)') == -1);
  T('comentarios de cambio: sin cambios relevantes, combinación y un solo factor', /similares/.test(ev("sjCausa({h:0,t:0},'tiempo de contacto')")) && /combinación/.test(ev("sjCausa({h:1,t:-1},'tiempo de contacto')")) && ev("sjCausa({h:1,t:0},'x')") == 'mayor altura de salto');

  // ---- 5. Referencia de Sole et al. (2018): opcional, según el sexo registrado, nunca para menores ----
  const ref = (sx, x) => ev(`sjRefMod(${x},${J(sx)})`);
  T('percentiles: P10, P25, P75 y P90 son los límites (el límite inferior entra en su tramo) — hombres', ref('m', 0.307) == 'Muy inferior a la referencia' && ref('m', 0.308) == 'Inferior a la referencia' && ref('m', 0.351) == 'Inferior a la referencia' && ref('m', 0.352) == 'Intervalo central de referencia' && ref('m', 0.491) == 'Intervalo central de referencia' && ref('m', 0.492) == 'Superior a la referencia' && ref('m', 0.546) == 'Superior a la referencia' && ref('m', 0.547) == 'Muy superior a la referencia');
  T('percentiles — mujeres: P10 0,202 · P25 0,248 · P75 0,379 · P90 0,434', ref('f', 0.201) == 'Muy inferior a la referencia' && ref('f', 0.202) == 'Inferior a la referencia' && ref('f', 0.248) == 'Intervalo central de referencia' && ref('f', 0.379) == 'Superior a la referencia' && ref('f', 0.434) == 'Muy superior a la referencia');
  T('tablas de Sole íntegras (8 percentiles por sexo)', ev('SJ_SOLE.m.length') == 8 && ev('SJ_SOLE.f.length') == 8 && ev('SJ_SOLE.m[3][1]') == 0.419 && ev('SJ_SOLE.f[3][1]') == 0.308 && ev('SJ_SOLE.m[7][1]') == 0.630 && ev('SJ_SOLE.f[7][1]') == 0.497);
  T('sin sexo no se asigna referencia', ref(null, 0.4) === null && ref(undefined, 0.4) === null && ref('x', 0.4) === null);
  const refH = () => { ev('sjListasPintar()'); return d.getElementById('sjind').textContent; };
  ev("delete cc().sex;delete cc().birth"); let t = refH();
  T('sin sexo en la ficha: no hay tabla ni clasificación y se explica cómo indicarlo', /No hay sexo registrado/.test(t) && !/0,419/.test(t) && !/Intervalo central/.test(t));
  ev("cc().sex='m'"); t = refH();
  T('con sexo «hombre»: tabla de hombres, clasificación del valor y todas las cautelas (población NCAA, método distinto, no universal)', /Tabla de hombres/.test(t) && /0,419/.test(t) && /0,630/.test(t) && !/0,497/.test(t.split('Tabla de hombres')[1] || '') && /NCAA División I/.test(t) && /no es idéntico al análisis manual/.test(t) && /no la apliques a menores, pacientes lesionados ni deportistas profesionales/.test(t) && /no una clasificación validada por el estudio/.test(t));
  ev("cc().sex='f'"); t = refH(); T('con sexo «mujer»: tabla de mujeres', /Tabla de mujeres/.test(t) && /0,497/.test(t) && !/0,630/.test(t));
  ev(`cc().birth='${new Date().getFullYear() - 15}-01-01'`); t = refH(); T('menor de 18 años: la referencia no se aplica', /menor de 18 años/.test(t) && !/Tabla de mujeres/.test(t));
  ev(`cc().birth='${new Date().getFullYear() - 30}-01-01'`); ev("cc().cases=(cc().cases||[]).concat([{id:'zz-act',name:'Prueba',status:'Activa',opened:'2026-11-05',dx:'',type:'',act:'',contact:'',moment:'',zones:[],entries:[]}])"); t = refH();
  T('paciente con una lesión activa: se avisa de que la referencia no está pensada para lesionados', /lesión activa/.test(t) && /Tabla de mujeres/.test(t));
  ev("cc().cases=cc().cases.filter(c=>c.id!='zz-act')");

  // ---- 6. Bibliografía ----
  const bib = d.querySelector('.sjbib');
  const dois = ['10.1519/JSC.0000000000001913', '10.1080/17461391.2021.1936654', '19168915', '10.1123/ijspp.2014-0265', '10.3390/sports6040133', '10.3390/sports9070097', '10.24018/ejsport.2026.5.1.9272', '10.3390/s26103068'];
  T('desplegable de referencias con los 8 estudios, con enlace y abriéndose en otra pestaña', !!bib && dois.every(x => bib.innerHTML.includes(x)) && bib.querySelectorAll('a[target=_blank][rel*=noopener]').length == 8);
  T('las referencias distinguen lo publicado de los comentarios de Fisio-OS y no afirman la validez de My Jump Lab', /distinto de los comentarios e intervalos orientativos de Fisio-OS/.test(bib.textContent) && /no se asume que tenga la misma validez que My Jump Lab/.test(bib.textContent));
  T('Ningún índice se presenta como diagnóstico, riesgo de lesión ni criterio de retorno a la competición', /diagnóstico clínico, estimador del riesgo de lesión o criterio de retorno a la competición/.test(ind() + d.getElementById('sjind').textContent));

  // ---- 7. Progreso: variables, unidades, cajones, emparejado, lesión de referencia y sin duplicar datos ----
  const copia = J(S()), regsAntes = (await ev('Datos').registros(0)).length;
  const PV = (les = '') => ev(`prVars(cc(),${J(les)})`).filter(z => z.t == 'salto'), nom = (z) => z.s + ' (' + z.u + ')';
  let V = PV(); const por = n => V.find(z => z.s == n);
  const esperadas = [['Altura SJ', 'cm'], ['Altura CMJ', 'cm'], ['Altura Abalakov', 'cm'], ['Altura Drop jump · cajón 40 cm', 'cm'], ['Altura Drop jump · cajón 30 cm', 'cm'], ['Altura Drop jump · cajón 50 cm', 'cm'], ['Altura Drop jump · cajón sin registrar', 'cm'],
    ['Tiempo de vuelo · CMJ', 'ms'], ['Tiempo de vuelo · SJ', 'ms'], ['Tiempo de contacto · cajón 40 cm', 'ms'], ['Tiempo hasta el despegue · CMJ', 'ms'], ['Índice de elasticidad', '%'], ['Índice de utilización de brazos', '%'],
    ['RSI · cajón 40 cm', 'm/s'], ['RSI-mod · CMJ', 'm/s'], ['DRI estimado · cajón 40 cm', '']];
  T('Progreso: las 12 variables de salto con su unidad (cm, ms, %, m/s, sin unidad)', esperadas.every(([n, u]) => por(n) && por(n).u == u), esperadas.filter(([n]) => !por(n)).join());
  T('las alturas de cajón se diferencian en Drop jump (40, 30, 50 y sin registrar), y no hay DRI sin cajón', ['Altura Drop jump · cajón 30 cm', 'Altura Drop jump · cajón 50 cm', 'Altura Drop jump · cajón sin registrar'].every(n => por(n)) && !V.some(z => /DRI estimado · cajón sin registrar/.test(z.s)) && !V.some(z => /RSI-mod · (?!CMJ)/.test(z.s)));
  T('un punto por intento guardado: altura CMJ = 3 (2 + 1), RSI cajón 40 = 4, DRI cajón 40 = 4', por('Altura CMJ').p.length == 3 && por('RSI · cajón 40 cm').p.length == 4 && por('DRI estimado · cajón 40 cm').p.length == 4 && por('Altura Abalakov').p.length == 1);
  T('IE e IUB: un punto por fecha (mejor altura de cada modalidad) y solo el día con datos suficientes', por('Índice de elasticidad').p.length == 1 && por('Índice de elasticidad').p[0].d == A && near(por('Índice de elasticidad').p[0].v, dA.elas, 1e-12));
  T('los valores no están redondeados (alturas y RSI con todos los decimales; tiempos en ms)', near(por('Altura CMJ').p.find(p => p.ent == 'a-c1').v, 100 * hm(120), 1e-9) && near(por('Tiempo de contacto · cajón 40 cm').p.find(p => p.ent == 'a-d2').v, 40 / 240 * 1000, 1e-9) && near(por('RSI-mod · CMJ').p.find(p => p.ent == 'a-c1').v, hm(120) / 0.65, 1e-12));
  T('Progreso no duplica ni guarda nada: el estado y el número de registros no cambian', J(S()) == copia && (await ev('Datos').registros(0)).length == regsAntes);
  // Gráfico: tipo Salto en Y, unidades en eje, leyenda y tabla
  clk('[data-a=ptab][data-v=pro]');
  const pr = (k, dd, xk = 'fecha', xd = '') => { ev(`prg.t='lin';prg.les='';prg.k='salto';prg.d=${J(por(dd).id)};prg.xk=${J(xk)};prg.xd=${J(xd)};prPintar()`); return d.getElementById('prg'); };
  let el = pr('salto', 'Tiempo de contacto · cajón 40 cm');
  T('el desplegable de tipo incluye «Salto» y el de variable lista las de salto con su unidad y el cajón', [...el.querySelectorAll('#pry option')].some(o => o.textContent == 'Salto') && [...el.querySelectorAll('#pryd option')].map(o => o.textContent).includes('Tiempo de contacto · cajón 40 cm (ms)') && [...el.querySelectorAll('#pryd option')].map(o => o.textContent).includes('Altura Drop jump · cajón 30 cm (cm)') && [...el.querySelectorAll('#pryd option')].map(o => o.textContent).includes('DRI estimado · cajón 40 cm (sin unidad)') && /Variable del salto/.test(el.textContent));
  T('eje, leyenda y tabla con unidades: «Salto — Tiempo de contacto · cajón 40 cm (ms)» y valores en ms', /Y: Salto — Tiempo de contacto · cajón 40 cm \(ms\)/.test(el.innerHTML) && /Eje Y:<\/b> Salto — Tiempo de contacto · cajón 40 cm \(ms\)/.test(el.innerHTML) && /ms<\/td>/.test(el.querySelector('.prdet table').outerHTML) && /intento 2 de 3/.test(el.querySelector('.prdet table').textContent));
  el = pr('salto', 'DRI estimado · cajón 40 cm'); T('DRI estimado: sin unidad en el eje y en los valores', /\(sin unidad\)/.test(el.innerHTML) && !/sin unidad especificada/.test(el.innerHTML));
  el = pr('salto', 'Índice de elasticidad'); T('IE en %: eje «(%)» y valor «14,8 %»', /Índice de elasticidad \(%\)/.test(el.innerHTML) && /14,\d+ %/.test(el.querySelector('.prdet table').textContent));
  ev('prg.t="bar";prPintar()'); T('también se dibuja como barras sin errores', !!d.querySelector('#prg .prsvg') && errs.length == 0); ev('prg.t="lin"');
  // Emparejado fiable en X e Y
  const xs = (y, x) => ev(`(function(){const c=cc(),V=prVars(c,''),vy=V.find(z=>z.s==${J(y)}),vx=V.find(z=>z.s==${J(x)});prg.les='';return prPuntos(V,c,vx.id,vy)})()`);
  let P = xs('RSI · cajón 40 cm', 'Tiempo de contacto · cajón 40 cm');
  T('contacto (X) y RSI (Y) del mismo cajón se emparejan intento a intento: 4 puntos, cada uno con su propio contacto y RSI', P.pts.length == 4 && P.omit == 0 && P.pts.every(q => near(q.y * q.x / 1000, ev(`sjIntentos(cc()).find(x=>x.s.id==${J(q.ent)}).r.hm`), 1e-9)));
  P = xs('Índice de elasticidad', 'Índice de utilización de brazos'); T('IE (Y) frente a IUB (X): se emparejan por la misma fecha (1 punto)', P.pts.length == 1 && P.omit == 0 && near(P.pts[0].x, dA.brazos, 1e-12) && near(P.pts[0].y, dA.elas, 1e-12));
  P = xs('Índice de elasticidad', 'Altura CMJ'); T('altura CMJ (varios intentos el mismo día) frente a IE: no se emparejan al azar (se omite y se cuenta)', P.pts.length == 0 && P.omit >= 1);
  P = xs('RSI-mod · CMJ', 'Tiempo hasta el despegue · CMJ'); T('tiempo hasta el despegue (X) y RSI-mod (Y): emparejados por intento (3 puntos)', P.pts.length == 3 && P.omit == 0);
  el = pr('salto', 'RSI · cajón 40 cm', 'salto', por('Tiempo de contacto · cajón 40 cm').id);
  T('con otra variable de salto en X, el gráfico dibuja y rotula ambos ejes con su unidad', /X: Salto — Tiempo de contacto · cajón 40 cm \(ms\)/.test(el.innerHTML) && /Y: Salto — RSI · cajón 40 cm \(m\/s\)/.test(el.innerHTML));
  // Lesión de referencia: solo los saltos del periodo, sin afirmar que sean del tratamiento
  ev("cc().cases=(cc().cases||[]).concat([{id:'les-p',name:'Periodo',status:'Alta',opened:'2026-11-15',closed:'2026-11-30',dx:'',type:'',act:'',contact:'',moment:'',zones:[],entries:[]}])");
  V = PV('les-p');
  T('lesión de referencia: solo los saltos de su periodo (15–30 nov: el día 20, no el 10)', V.length > 0 && V.every(z => z.p.every(q => q.d >= '2026-11-15' && q.d <= '2026-11-30')) && V.some(z => z.s == 'Altura CMJ' && z.p.length == 1) && !V.some(z => z.s == 'Altura SJ'));
  ev("prg.les='les-p';prg.k='salto';prg.d=prVars(cc(),'les-p').find(z=>z.s=='Altura CMJ').id;prg.xk='fecha';prPintar()"); el = d.getElementById('prg');
  T('con una lesión elegida avisa de que los saltos son datos generales del paciente', /Los saltos son datos generales del paciente/.test(el.textContent) && /sin afirmar que correspondan a su tratamiento/.test(el.textContent) && /Drop jumps desde distintas alturas de cajón/.test(el.textContent));
  ev("prg.les='';cc().cases=cc().cases.filter(c=>c.id!='les-p')");
  T('sin errores de JavaScript en toda la prueba', errs.length == 0, errs.join(' | '));
});
