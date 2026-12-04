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

  T('sin Bluetooth en el navegador (Safari): se explica que hay que usar Bluefy y no hay botón de conectar', /Bluefy/.test(P()) && !d.querySelector('[data-a=bdcon]'));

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
  T('CSV: cabecera con navegador, fps y respuesta de la luz; solo números después', /^# Fisio-OS/.test(lin[0]) && /luz vista: no/.test(csv) && lin.includes('t_ms,r,g,b,hr_banda,rr_banda_ms') && lin.slice(lin.indexOf('t_ms,r,g,b,hr_banda,rr_banda_ms') + 1).every(l => /^[\d.]+,[\d.]+,[\d.]+,[\d.]+,,$/.test(l)) && lin.length == 8 + 1 + 300 && /banda de pecho \(Bluetooth\): sin datos/.test(csv));
  T('CSV: el primer tiempo es 0 y no hay imágenes ni datos del paciente', lin[lin.indexOf('t_ms,r,g,b,hr_banda,rr_banda_ms') + 1].startsWith('0.00,') && !/Elena|k2|nombre/i.test(csv));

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

  // ---- 7. Banda de pecho (Bluetooth simulado) ----
  const pk = (...b) => `new DataView(new Uint8Array(${J(b)}).buffer)`;
  const P1 = ev(`bdParse(${pk(0x10, 60, 0, 4)})`), P2 = ev(`bdParse(${pk(0x11, 0x2c, 0x01, 0, 4, 0, 2)})`), P3 = ev(`bdParse(${pk(0x18, 70, 5, 0, 0, 4)})`), P4 = ev(`bdParse(${pk(0x00, 55)})`);
  T('paquete estándar: pulso de 8 bits y un R-R (1024 → 1000 ms)', P1.hr == 60 && P1.rr.length == 1 && near(P1.rr[0], 1000, 1e-9) && P1.contacto === null);
  T('paquete: pulso de 16 bits y dos R-R', P2.hr == 300 && P2.rr.length == 2 && near(P2.rr[0], 1000, 1e-9) && near(P2.rr[1], 500, 1e-9));
  T('paquete: salta la energía gastada (2 bytes) antes de los R-R', P3.hr == 70 && P3.rr.length == 1 && near(P3.rr[0], 1000, 1e-9));
  T('paquete sin R-R: solo pulso, lista vacía', P4.hr == 55 && P4.rr.length == 0);
  T('contacto con la piel: detectado / no detectado / no soportado', ev(`bdParse(${pk(0x16, 60, 0, 4)})`).contacto === true && ev(`bdParse(${pk(0x14, 60, 0, 4)})`).contacto === false && ev(`bdParse(${pk(0x12, 60, 0, 4)})`).contacto === null);
  T('paquetes inválidos o cortos: null, sin inventar', ev(`bdParse(${pk(0x10)})`) === null && ev(`bdParse(${pk(0x11, 5)})`) === null && ev('bdParse(null)') === null);

  // Banda simulada
  const BT = w.__bt = { modo: 'ok', args: null, L: {}, drop: null, discon: 0 };
  const ch = { addEventListener: (n, f) => { BT.L[n] = f }, removeEventListener: n => { delete BT.L[n] }, startNotifications: async () => {}, stopNotifications: async () => {} };
  const dev = { name: 'COOSPO H808S', _l: null, addEventListener(n, f) { this._l = f }, removeEventListener() { this._l = null },
    gatt: { connected: false, connect: async () => { if (BT.modo == 'red') { const e = new Error('x'); e.name = 'NetworkError'; throw e } dev.gatt.connected = true; return { getPrimaryService: async s => { BT.serv = s; return { getCharacteristic: async c => { BT.car = c; return ch } } } } }, disconnect() { dev.gatt.connected = false; BT.discon++ } } };
  Object.defineProperty(w.navigator, 'bluetooth', { configurable: true, value: { requestDevice: async o => { BT.args = J(o); if (BT.modo == 'cancel') { const e = new Error('x'); e.name = 'NotFoundError'; throw e } if (BT.modo == 'permiso') { const e = new Error('x'); e.name = 'SecurityError'; throw e } return dev } } });
  const nota = (...b) => BT.L.characteristicvaluechanged({ target: { value: new w.DataView(new w.Uint8Array(b).buffer) } });
  tab('cli'); clk('#plist [data-a=selc][data-id=k2]'); clk('[data-a=ptab][data-v=sal]'); clk('[data-a=tstgo][data-v=pulso]');
  T('con Bluetooth disponible: sale «Conectar banda», todo vacío y sin pulso inventado', !!d.querySelector('[data-a=bdcon]') && /Referencia|referencia/.test(P()) && [...d.querySelectorAll('#bdinfo .ppgr b')].every(b => b.textContent == '—'));
  BT.modo = 'cancel'; clk('[data-a=bdcon]'); await esp(30);
  T('si no se elige banda: mensaje claro y se puede reintentar', ev('bd.estado') == 'ini' && /No se ha elegido ninguna banda/.test(P()) && !!d.querySelector('[data-a=bdcon]'));
  BT.modo = 'permiso'; clk('[data-a=bdcon]'); await esp(30); T('sin permiso de Bluetooth: mensaje claro', /No se ha dado permiso al Bluetooth/.test(P()) && ev('bd.estado') == 'ini');
  BT.modo = 'red'; clk('[data-a=bdcon]'); await esp(30); T('banda ocupada por otra app: mensaje claro y nada conectado', /ninguna otra app/.test(P()) && ev('bd.estado') == 'ini' && !dev.gatt.connected);
  BT.modo = 'ok'; clk('[data-a=bdcon]'); await esp(30);
  T('conectar: pide el servicio estándar de pulso y se queda conectada', ev('bd.estado') == 'conectada' && /heart_rate/.test(BT.args) && BT.serv == 'heart_rate' && BT.car == 'heart_rate_measurement' && !!d.querySelector('[data-a=bddes]') && /COOSPO H808S/.test(d.getElementById('bdinfo').textContent));
  nota(0x16, 60, 0, 4, 0, 2); nota(0x16, 62, 0, 4);
  T('avisos de la banda: se enseñan pulso (referencia), contacto e intervalos recibidos', ev('bd.ev.length') == 3 && /62 lpm/.test(d.getElementById('bdinfo').textContent) && /Intervalos R-R recibidos\s*3/.test(d.getElementById('bdinfo').textContent) && /Último intervalo\s*1000 ms/.test(d.getElementById('bdinfo').textContent) && /Contacto con la piel\s*sí/.test(d.getElementById('bdinfo').textContent));
  T('el pulso solo cuenta en la primera fila de cada aviso (no se duplica)', ev('bd.ev[0].hr') == 60 && ev('bd.ev[1].hr') === null && ev('bd.ev[2].hr') == 62);
  // La cámara empieza a la vez: borra lo anterior de la banda
  w.__cam.modo = 'ok'; w.__cam.torch = true; clk('[data-a=ppgini]'); await esp(30);
  T('al iniciar la cámara, la banda (ya conectada) empieza a anotarse de cero', ev('pg.estado') == 'activo' && ev('bd.ev.length') == 0 && ev('bd.estado') == 'conectada');
  nota(0x10, 61, 0, 4); T('y sigue anotando mientras graba', ev('bd.ev.length') == 1); clk('[data-a=ppgstop]');
  T('parar la cámara no desconecta la banda', ev('bd.estado') == 'conectada');
  // CSV con los dos relojes
  ev("pg.ts=[1000,1016.67];pg.rgb=[[200,40,40],[201,40,40]];bd.ev=[{t:1010,hr:60,rr:1000},{t:1010,hr:null,rr:500},{t:500,hr:59,rr:900}]");
  const cv = ev('ppgCsvTexto()'), lv = cv.trim().split('\n'), k0 = lv.indexOf('t_ms,r,g,b,hr_banda,rr_banda_ms');
  T('CSV con banda: columnas de cámara y banda en un solo reloj, ordenado por tiempo', k0 > 0 && J(lv.slice(k0 + 1)) == J(['0.00,200.000,40.000,40.000,,', '10.00,,,,60,1000.0', '10.00,,,,,500.0', '16.67,201.000,40.000,40.000,,']));
  T('CSV con banda: avisos descartados si son anteriores a la cámara y nota del reloj común', /banda de pecho \(Bluetooth\): 2 avisos, 2 intervalos R-R/.test(cv) && /reloj comun/.test(cv) && !/COOSPO|k2|Elena/.test(cv));
  // Caída de la banda
  BT.drop = dev._l; dev._l(); await esp(30);
  T('si la banda se desconecta: aviso, estado «ini» y lo anotado se conserva', ev('bd.estado') == 'ini' && /La banda se ha desconectado/.test(P()) && ev('bd.ev.length') == 3);
  // Sin R-R
  ev('bd.ev=[]'); clk('[data-a=bdcon]'); await esp(30); for (let i = 0; i < 10; i++) nota(0x00, 70 + i);
  T('banda que no manda R-R: lo avisa (no servirá para variabilidad)', ev('bd.estado') == 'conectada' && /no intervalos R-R/.test(d.getElementById('bdinfo').textContent) && /Intervalos R-R recibidos\s*0/.test(d.getElementById('bdinfo').textContent));
  // Desconectar a mano
  BT.discon = 0; clk('[data-a=bddes]'); T('«Desconectar banda»: corta la conexión y deja de escuchar', ev('bd.estado') == 'ini' && !dev.gatt.connected && BT.discon == 1 && !BT.L.characteristicvaluechanged && !!d.querySelector('[data-a=bdcon]'));
  // Apagado automático
  clk('[data-a=bdcon]'); await esp(30); T('(vuelve a conectar)', ev('bd.estado') == 'conectada');
  clk('[data-a=tstback]'); await esp(700);
  T('salir de la pantalla con la banda conectada: se desconecta sola', ev('bd.estado') == 'ini' && !dev.gatt.connected);
  clk('[data-a=tstgo][data-v=pulso]'); clk('[data-a=bdcon]'); await esp(30);
  Object.defineProperty(d, 'visibilityState', { configurable: true, value: 'hidden' }); d.dispatchEvent(new w.Event('visibilitychange'));
  T('ocultar la app con la banda conectada: se desconecta', ev('bd.estado') == 'ini' && !dev.gatt.connected);
  Object.defineProperty(d, 'visibilityState', { configurable: true, value: 'visible' });
  // Salir mientras se elige la banda
  let fin; const espera = new Promise(r => { fin = r });
  Object.defineProperty(w.navigator, 'bluetooth', { configurable: true, value: { requestDevice: async () => { await espera; return dev } } });
  clk('[data-a=bdcon]'); T('buscando: botón bloqueado', ev('bd.estado') == 'buscando' && d.querySelector('[data-a=bdcon]').disabled); ev('bdDesconectar(true)'); fin(); await esp(30);
  T('si se sale mientras se elegía la banda, no queda conectada', ev('bd.estado') == 'ini' && !dev.gatt.connected);
  T('la banda no deja nada en los datos del paciente', !/banda|bd\b|pulso|ppg/.test(J(S().clients.find(c => c.id == 'k2'))));

  // ---- 6. Gesto y sin errores ----
  T('el laboratorio no deja datos en la ficha del paciente (sin claves nuevas en el registro)', J(Object.keys(S().clients.find(c => c.id == 'k2')).sort()) == J(Object.keys(S().clients.find(c => c.id == 'k2')).filter(k => !/pulso|ppg/.test(k)).sort()));
  T('sin errores en la página', errs.length == 0);
});
