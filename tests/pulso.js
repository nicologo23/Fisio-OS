// Test «Frecuencia cardiaca» · FASE 1 (laboratorio de la cámara, js/05d-pulso.js): estadísticas de fotogramas, detección orientativa de dedo, pantalla,
// cámara simulada (permiso, flash, cambio de lente, señal), apagado automático al salir, errores de cámara, exportar solo números y que NO se guarde ni calcule nada.
// La cámara real (iPhone) no se puede probar aquí: ver docs/guia-pruebas-manuales.md.
const { open } = require('./lib.js');
let LOG = [];
const stubs = w => {
  w.HTMLCanvasElement.prototype.getContext = () => ({ drawImage() {}, getImageData: () => ({ data: new Uint8ClampedArray(32 * 32 * 4).map((_, i) => i % 4 == 0 ? 200 : i % 4 == 3 ? 255 : 40) }) });
  w.HTMLMediaElement.prototype.play = function () { return Promise.resolve() }; w.HTMLMediaElement.prototype.pause = function () {};
  w.URL.createObjectURL = () => 'blob:prueba'; w.URL.revokeObjectURL = () => {};
  w.__cam = { modo: 'ok', torch: true, dev: 'dev-A', parar: 0 };
  Object.defineProperty(w.navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: async c => {
    LOG.push(['gum', JSON.stringify(c)]); if (w.__cam.modo == 'denegado') { const e = new Error('x'); e.name = 'NotAllowedError'; throw e }
    if (w.__cam.modo == 'sin') { const e = new Error('x'); e.name = 'NotFoundError'; throw e }
    const tr = { label: 'Cámara trasera', stop() { w.__cam.parar++ }, getSettings: () => ({ width: 640, height: 480, frameRate: 60, deviceId: w.__cam.dev }),
      getCapabilities: () => w.__cam.torch === 'noinfo' ? {} : { torch: w.__cam.torch }, applyConstraints: async c => { LOG.push(['apply', JSON.stringify(c)]); if (w.__cam.torch === 'rechaza') { const e = new Error('x'); e.name = 'OverconstrainedError'; throw e } } };
    return { getVideoTracks: () => [tr], getTracks: () => [tr] } } } });
};
const H = open({ before: stubs });
H.run(async ({ w, d, clk, tab, T, errs, S }) => {
  const ev = c => w.eval(c), J = JSON.stringify, esp = ms => new Promise(r => setTimeout(r, ms));
  const near = (a, b, e = 1e-6) => Math.abs(a - b) < e;

  // ---- 1. Cálculos puros ----
  const ts60 = Array.from({ length: 120 }, (_, i) => i * 1000 / 60);
  const s60 = ev(`ppgStats(${J(ts60)})`);
  T('fotogramas/s: 60 exactos → 60, sin irregularidad ni perdidos', near(s60.fps, 60, 1e-6) && s60.jit < 1e-9 && s60.perd == 0 && s60.n == 120 && near(s60.seg, 119 / 60, 1e-9));
  const tsPerd = ts60.filter((_, i) => i % 10 != 5);   // se pierde 1 de cada 10
  const sP = ev(`ppgStats(${J(tsPerd)})`);
  T('fotogramas/s: con fotogramas perdidos los cuenta y la mediana sigue siendo ~60', sP.perd == 12 && near(sP.fps, 60, 0.5) && sP.jit > 1);
  T('fotogramas/s: con muy pocas marcas no inventa nada (null)', ev('ppgStats([0,16,33])') === null && ev('ppgStats([])') === null);
  T('mediana', ev('ppgMed([3,1,2])') == 2 && ev('ppgMed([1,2,3,4])') == 2.5 && ev('ppgMed([])') == 0);
  T('dedo: muy rojo → sí; pantalla gris o verde → no', ev('ppgDedo(200,40,30)') === true && ev('ppgDedo(120,120,120)') === false && ev('ppgDedo(40,200,40)') === false && ev('ppgDedo(90,10,10)') === false);
  T('variación del rojo: constante → 0; con pulso → porcentaje; pocas muestras → null', ev('ppgVar(Array(20).fill(100))') === 0 && near(ev('ppgVar([99,100,101,100,99,100,101,100,99,101])'), 2, 1e-9) && ev('ppgVar([1,2])') === null);

  // ---- 2. Pantalla ----
  tab('cli'); clk('#plist [data-a=selc][data-id=k2]'); clk('[data-a=ptab][data-v=sal]');
  T('en Tests hay dos tarjetas: Salto y Frecuencia cardiaca', d.querySelectorAll('.tsti').length == 2 && /Frecuencia cardiaca/.test(d.querySelectorAll('.tsti')[1].textContent));
  clk('[data-a=tstgo][data-v=pulso]');
  const P = () => d.getElementById('ptabc').textContent;
  T('abrir: laboratorio con barra «‹ Tests», aviso de que no calcula ni guarda nada y botón «Iniciar prueba»', /laboratorio de la cámara/.test(P()) && /No se calcula ni se guarda ningún valor/.test(P()) && !!d.querySelector('.tstbar [data-a=tstback]') && !!d.querySelector('[data-a=ppgini]') && !d.querySelector('[data-a=ppgstop]') && !d.querySelector('[data-a=ppgshare]') && !d.querySelector('[data-a=ppgluz]'));
  T('sin haber empezado: todo vacío («—»), sin inventar valores', [...d.querySelectorAll('.ppgr b')].every(b => b.textContent == '—') && ev('pg.estado') == 'ini' && /Aquí aparecerá la señal/.test(P()));
  T('no aparece ningún pulso, latido ni RMSSD en pantalla', !/ppm|lpm|bpm|RMSSD|SDNN|HRV|variabilidad cardiaca/i.test(P().replace(/Frecuencia cardiaca/g, '')));

  // ---- 3. Cámara simulada ----
  LOG = []; clk('[data-a=ppgini]'); await esp(30);
  T('iniciar: pide la cámara trasera sin audio, 640×480 y 60 fps', LOG[0] && LOG[0][0] == 'gum' && /"facingMode":\{"ideal":"environment"\}/.test(LOG[0][1]) && /"audio":false/.test(LOG[0][1]) && /"frameRate":\{"ideal":60\}/.test(LOG[0][1]));
  T('intenta encender el flash', LOG.some(l => l[0] == 'apply' && /"torch":true/.test(l[1])));
  T('estado activo: botón «Parar», pregunta por la luz y datos de la cámara', ev('pg.estado') == 'activo' && !!d.querySelector('[data-a=ppgstop]') && !!d.querySelector('[data-a=ppgluz]') && /Cámara trasera/.test(P()) && /640 × 480/.test(P()) && /orden aceptada/.test(P()));
  // Fotogramas a 60 fps con el rojo oscilando (pulso simulado de 1 Hz)
  ev("Object.defineProperty(pg.vid,'videoWidth',{value:640});Object.defineProperty(pg.vid,'videoHeight',{value:480})");
  ev('pg.ts=[];pg.rgb=[]'); for (let i = 0; i < 300; i++) ev(`ppgFrame(${i * 1000 / 60},null)`);
  ev('ppgTic()');
  T('señal: 300 muestras en memoria con t, r, g, b', ev('pg.ts.length') == 300 && ev('pg.rgb[0].length') == 3 && near(ev('pg.rgb[0][0]'), 200, 1e-9));
  T('el gráfico y los datos se actualizan solos: 60 fps medidos y «sí» dedo', !!d.querySelector('.ppgsv polyline') && /60\.0/.test(d.getElementById('ppginfo').textContent) && /sí, parece que sí/.test(d.getElementById('ppginfo').textContent));
  w.__cam.dev = 'dev-B'; ev('ppgTic()'); ev('ppgTic()');
  T('cambio de lente: se cuenta una sola vez y se enseña', ev('pg.lente') == 1 && /Cambios de lente\s*1/.test(d.getElementById('ppginfo').textContent));
  clk('[data-a=ppgluz][data-v=no]'); T('«¿Se ha encendido la luz?»: se recuerda la respuesta (solo en memoria)', ev('pg.luz') == 'no' && d.querySelector('[data-a=ppgluz][data-v=no]').classList.contains('on'));
  T('con la cámara activa no se guarda nada en los datos (st sin claves nuevas)', !/pulso|ppg|pg\b/.test(J(S().clients.find(c => c.id == 'k2'))));
  // Parar apaga cámara y flash
  LOG = []; w.__cam.parar = 0; clk('[data-a=ppgstop]');
  T('parar: apaga el flash, detiene la cámara y vuelve a «Iniciar prueba»', ev('pg.estado') == 'ini' && w.__cam.parar == 1 && LOG.some(l => l[0] == 'apply' && /"torch":false/.test(l[1])) && !!d.querySelector('[data-a=ppgini]') && ev('pg.stream') === null && ev('pg.track') === null);
  T('tras parar, los datos siguen en pantalla y aparece «Compartir señal»', !!d.querySelector('[data-a=ppgshare]') && ev('pg.ts.length') == 300);
  // CSV
  const csv = ev('ppgCsvTexto()'), lin = csv.trim().split('\n');
  T('CSV: cabecera con navegador, fps y respuesta de la luz; solo números después', /^# Fisio-OS/.test(lin[0]) && /luz vista: no/.test(csv) && lin.includes('t_ms,r,g,b') && lin.slice(lin.indexOf('t_ms,r,g,b') + 1).every(l => /^[\d.]+,[\d.]+,[\d.]+,[\d.]+$/.test(l)) && lin.length == 7 + 1 + 300);
  T('CSV: el primer tiempo es 0 y no hay imágenes ni datos del paciente', lin[lin.indexOf('t_ms,r,g,b') + 1].startsWith('0.00,') && !/Elena|k2|nombre/i.test(csv));

  // ---- 4. Apagado automático ----
  LOG = []; w.__cam.parar = 0; clk('[data-a=ppgini]'); await esp(30); T('(vuelve a iniciar)', ev('pg.estado') == 'activo');
  clk('[data-a=tstback]'); await esp(300);
  T('salir a la lista de Tests con la cámara activa: se apaga sola (cámara y flash)', ev('pg.estado') == 'ini' && w.__cam.parar == 1 && LOG.some(l => l[0] == 'apply' && /"torch":false/.test(l[1])));
  clk('[data-a=tstgo][data-v=pulso]'); clk('[data-a=ppgini]'); await esp(30); w.__cam.parar = 0;
  clk('[data-a=ptab][data-v=pro]'); await esp(300); T('cambiar de subpestaña con la cámara activa: se apaga sola', ev('pg.estado') == 'ini' && w.__cam.parar == 1);
  clk('[data-a=ptab][data-v=sal]'); clk('[data-a=ppgini]'); await esp(30); w.__cam.parar = 0;
  tab('hoy'); await esp(300); T('cambiar de pantalla principal con la cámara activa: se apaga sola', ev('pg.estado') == 'ini' && w.__cam.parar == 1);
  tab('cli'); clk('#plist [data-a=selc][data-id=k2]'); clk('[data-a=ptab][data-v=sal]'); clk('[data-a=tstgo][data-v=pulso]'); clk('[data-a=ppgini]'); await esp(30); w.__cam.parar = 0;
  Object.defineProperty(d, 'visibilityState', { configurable: true, value: 'hidden' }); d.dispatchEvent(new w.Event('visibilitychange'));
  T('ocultar la app con la cámara activa: se apaga', ev('pg.estado') == 'ini' && w.__cam.parar == 1);
  Object.defineProperty(d, 'visibilityState', { configurable: true, value: 'visible' });

  // ---- 5. Errores de cámara ----
  w.__cam.modo = 'denegado'; clk('[data-a=ppgini]'); await esp(30);
  T('permiso denegado: mensaje claro, nada activo y se puede reintentar', ev('pg.estado') == 'ini' && /No se ha dado permiso a la cámara/.test(P()) && !!d.querySelector('[data-a=ppgini]'));
  w.__cam.modo = 'sin'; clk('[data-a=ppgini]'); await esp(30); T('sin cámara: mensaje con el tipo de error', /No se ha podido abrir la cámara \(NotFoundError\)/.test(P()) && ev('pg.estado') == 'ini');
  w.__cam.modo = 'ok'; w.__cam.torch = 'rechaza'; clk('[data-a=ppgini]'); await esp(30);
  T('si el flash se rechaza, la prueba sigue y se dice qué pasó', ev('pg.estado') == 'activo' && /rechazada \(OverconstrainedError\)/.test(P())); clk('[data-a=ppgstop]');
  w.__cam.torch = false; clk('[data-a=ppgini]'); await esp(30); T('cámara sin flash: se dice', /no tiene flash/.test(P())); clk('[data-a=ppgstop]');
  w.__cam.torch = 'noinfo'; clk('[data-a=ppgini]'); await esp(30); T('el navegador no informa del flash: se dice y se intenta igual', /el navegador no informa/.test(P())); clk('[data-a=ppgstop]');
  const mdv = w.navigator.mediaDevices; Object.defineProperty(w.navigator, 'mediaDevices', { configurable: true, value: undefined });
  clk('[data-a=ppgini]'); T('sin soporte de cámara en el navegador: mensaje y sin errores', /no permite usar la cámara/.test(P()) && ev('pg.estado') == 'ini');
  Object.defineProperty(w.navigator, 'mediaDevices', { configurable: true, value: mdv });

  // ---- 6. Gesto y sin errores ----
  T('el laboratorio no deja datos en la ficha del paciente (sin claves nuevas en el registro)', J(Object.keys(S().clients.find(c => c.id == 'k2')).sort()) == J(Object.keys(S().clients.find(c => c.id == 'k2')).filter(k => !/pulso|ppg/.test(k)).sort()));
  T('sin errores en la página', errs.length == 0);
});
