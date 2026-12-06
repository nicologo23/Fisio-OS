// Test «Frecuencia cardiaca» · FASE 2, CÁLCULO (js/05e-pulso-calculo.js): filtro, remuestreo, detección de latidos, espectro, pulso medio y calidad, con señales SIMULADAS
// (nunca grabaciones reales: el repositorio es público). Comprueba la exactitud en un rango amplio de pulsos, que con ruido/movimiento/sin señal diga «no fiable» y no invente
// un número, que se vea el cambio de pulso durante la medición y que no haya NaN. La cámara real se prueba a mano (docs/guia-pruebas-manuales.md).
const { open } = require('./lib.js');
const H = open({});
H.run(async ({ w, T, errs }) => {
  const ev = c => w.eval(c), J = JSON.stringify;
  let sem = 424242; const alea = () => (sem = (sem * 1664525 + 1013904223) % 4294967296) / 4294967296, gauss = () => Math.sqrt(-2 * Math.log(alea() + 1e-12)) * Math.cos(2 * Math.PI * alea());
  // Pulso simulado: el rojo BAJA con cada latido (la sangre absorbe). lpm puede ser una función del tiempo; rsa = variación latido a latido (s)
  const onda = ph => Math.sin(ph) + .35 * Math.sin(2 * ph) + .1 * Math.sin(3 * ph);
  const gen = ({ lpm = 66, seg = 35, amp = 3, ruido = .4, fps = 60, deriva = 0, rsa = 0, jit = 0 } = {}) => { const ts = [], r = []; let ph = 0, t = 0;
    while (t < seg) { const f = (typeof lpm == 'function' ? lpm(t) : lpm) / 60 * (1 + rsa * Math.sin(2 * Math.PI * .25 * t)); ph += 2 * Math.PI * f / fps;
      ts.push(t * 1000 + (jit ? (alea() - .5) * jit : 0)); r.push(200 + deriva * t - amp * onda(ph) + gauss() * ruido); t += 1 / fps }
    return { ts, r } };
  const A = (s, df = 1) => { const R = w.eval(`ppgAnaliza(${J(s.ts)},${J(s.r)},${df})`); return R };
  const bien = R => R && Object.values(R).every(v => typeof v != 'number' || Number.isFinite(v));

  // ---- Filtro y remuestreo ----
  const fs = 100, x = Array.from({ length: 3000 }, (_, i) => 50 + 10 * Math.sin(2 * Math.PI * 1.2 * i / fs) + 0.05 * i + 5 * Math.sin(2 * Math.PI * .1 * i / fs) + 3 * Math.sin(2 * Math.PI * 20 * i / fs));
  const y = ev(`Array.from(ppgBanda(${J(x)},100,.6,4))`).slice(300, 2700), rms = a => Math.sqrt(a.reduce((p, q) => p + q * q, 0) / a.length);
  T('filtro: deja pasar 1,2 Hz (pulso) casi intacto y quita la deriva lenta, el 0,1 Hz y el ruido de 20 Hz', rms(y) > 6.5 && rms(y) < 7.5 && Math.abs(y.reduce((p, q) => p + q, 0) / y.length) < .3);
  T('filtro sin retraso: el máximo del filtrado cae en el mismo sitio que el del pulso (±20 ms)', (() => { const p = Array.from({ length: 3000 }, (_, i) => Math.sin(2 * Math.PI * 1.2 * i / fs)), z = ev(`Array.from(ppgBanda(${J(p)},100,.6,4))`); let m = 1000; for (let i = 1000; i < 1100; i++) if (z[i] > z[m]) m = i; let m2 = 1000; for (let i = 1000; i < 1100; i++) if (p[i] > p[m2]) m2 = i; return Math.abs(m - m2) <= 2 })());
  const rm = ev(`(()=>{const q=ppgRemuestrea([0,100,200,300],[0,10,20,30],100);return{t0:q.t0,n:q.x.length,a:Array.from(q.x)}})()`);
  T('remuestreo: interpola linealmente a 100 Hz', rm.t0 == 0 && rm.n == 31 && Math.abs(rm.a[5] - 5) < 1e-9 && Math.abs(rm.a[30] - 30) < 1e-9);
  T('remuestreo con huecos de fotogramas: sigue siendo continuo', ev(`(()=>{const q=ppgRemuestrea([0,10,20,500,510],[1,1,1,1,1],100);return Array.from(q.x).every(v=>Math.abs(v-1)<1e-9)})()`));

  // ---- Exactitud en un rango amplio de pulsos ----
  let peor = 0, malos = [];
  for (const lpm of [42, 48, 55, 60, 66, 72, 80, 90, 100, 120, 140, 160]) { const R = A(gen({ lpm })); const e = R.lpm == null ? 99 : Math.abs(R.lpm - lpm); if (e > peor) peor = e; if (e > 1) malos.push(lpm + ':' + R.lpm) }
  T('pulso medio: entre 42 y 160 lpm acierta a ±1 lpm con señal limpia (' + (malos.join(' ') || 'sin fallos') + ')', peor <= 1);
  T('por encima de unos 175 lpm (límite de la detección) no mide: no fiable, sin inventar', (() => { const R = A(gen({ lpm: 190 })); return R.lpm === null || Math.abs(R.lpm - 190) <= 3 })());
  T('señal limpia: calidad «buena» y sin motivos', (() => { const R = A(gen({ lpm: 66 })); return R.calidad == 'buena' && R.motivos.length == 0 && R.snr > .9 && R.limpios == 1 })());
  T('con 60 fps y con 30 fps da el mismo pulso', Math.abs(A(gen({ lpm: 72, fps: 30 })).lpm - 72) <= 1 && Math.abs(A(gen({ lpm: 72, fps: 60 })).lpm - 72) <= 1);
  T('con marcas de tiempo irregulares (±4 ms) sigue acertando', Math.abs(A(gen({ lpm: 66, jit: 8 })).lpm - 66) <= 1);
  T('con una deriva lenta del rojo (el dedo se va asentando) sigue acertando', Math.abs(A(gen({ lpm: 66, deriva: -.4 })).lpm - 66) <= 1);
  T('con amplitud pequeña (señal débil pero limpia, como en una piel poco perfundida) acierta', (() => { const R = A(gen({ lpm: 47, amp: .6, ruido: .08 })); return R.lpm != null && Math.abs(R.lpm - 47) <= 1 })());
  T('con arritmia sinusal respiratoria fuerte (±15 %) acierta el pulso medio', (() => { const R = A(gen({ lpm: 50, rsa: .15 })); return R.lpm != null && Math.abs(R.lpm - 50) <= 2 })());
  T('pocos fotogramas perdidos (huecos de 200 ms) no estropean el resultado', (() => { const s = gen({ lpm: 66 }); const k = s.ts.map((t, i) => i).filter(i => !(i % 400 > 0 && i % 400 < 13)); const R = A({ ts: k.map(i => s.ts[i]), r: k.map(i => s.r[i]) }); return R.lpm != null && Math.abs(R.lpm - 66) <= 2 })());

  // ---- Lo que NO debe medir ----
  T('solo ruido: no fiable y sin número', (() => { const R = A({ ts: gen({}).ts, r: gen({}).ts.map(() => 200 + gauss() * 3) }); return R.lpm === null && R.calidad == 'no fiable' && R.motivos.length > 0 })());
  T('imagen plana (nada que medir): no fiable', (() => { const s = gen({ amp: 0, ruido: 0 }); const R = A(s); return R.lpm === null && R.motivos.length > 0 && bien(R) })());
  let nfi = 0, n = 0, invent = 0;
  for (const ruido of [10, 14, 24]) for (let k = 0; k < 4; k++) { const R = A(gen({ lpm: 60 + k * 10, ruido })); n++; if (R.lpm == null) nfi++; else if (Math.abs(R.lpm - (60 + k * 10)) > 4) invent++ }
  T('con ruido 3 a 8 veces mayor que el pulso (muestra a muestra): casi siempre «no fiable» y nunca un número equivocado (' + nfi + '/' + n + ' no fiables, ' + invent + ' errores)', nfi >= 10 && invent == 0);
  T('con movimiento (saltos bruscos del rojo cada pocos segundos): no fiable', (() => { const s = gen({ lpm: 66 }); for (let i = 0; i < s.r.length; i++) s.r[i] += (Math.floor(i / 90) % 2 ? 25 : 0) * (alea() > .3 ? 1 : 0.6); const R = A(s); return R.lpm === null })());
  T('dedo levantado un rato (menos del 95 % de fotogramas con dedo): no fiable y lo dice', (() => { const R = A(gen({ lpm: 66 }), .9); return R.lpm === null && /dedo/.test(R.motivos.join(' ')) })());
  T('tramo demasiado corto (15 s): no fiable y lo dice', (() => { const R = A(gen({ lpm: 66, seg: 15 })); return R.lpm === null && /poco|corto/.test(R.motivos.join(' ')) })());
  T('casi sin datos: no fiable, sin errores', (() => { const R = A({ ts: [0, 16, 33], r: [200, 201, 200] }); return R.lpm === null && R.motivos.length > 0 && bien(R) })());
  T('la cámara se quedó parada más de 0,8 s: no fiable', (() => { const s = gen({ lpm: 66 }); const k = s.ts.map((t, i) => i).filter(i => !(i > 900 && i < 970)); const R = A({ ts: k.map(i => s.ts[i]), r: k.map(i => s.r[i]) }); return R.lpm === null && /imagen/.test(R.motivos.join(' ')) })());
  T('nunca devuelve NaN ni infinitos, ni con señales raras', [{ ts: Array.from({ length: 200 }, (_, i) => i * 16), r: Array(200).fill(0) }, { ts: Array.from({ length: 200 }, (_, i) => i * 16), r: Array(200).fill(255) }, gen({ amp: 1e-9, ruido: 0 })].every(s => bien(A(s))));

  // ---- Pulso que cambia ----
  T('si el pulso cambia mucho durante la medición (p. ej. tras un esfuerzo) lo avisa y da la media', (() => { const R = A(gen({ lpm: t => 95 - t * 0.9 })); return R.lpm != null && /cambiando/.test(R.nota) && R.lpm1 > R.lpm2 + 10 })());
  T('con pulso estable no hay ese aviso', A(gen({ lpm: 66 })).nota == '');
  T('calidad «aceptable» (no «buena») cuando la señal es algo ruidosa', (() => { let ac = 0; for (let k = 0; k < 6; k++) { const R = A(gen({ lpm: 70, ruido: 6 })); if (R.calidad == 'aceptable') ac++ } return ac >= 1 })());

  // ---- Estabilidad para empezar ----
  const rgb = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const est = (ts, c) => ev(`ppgEstableAhora(${J(ts)},${J(c)},ppgDedo)`);
  const t200 = Array.from({ length: 200 }, (_, i) => i * 1000 / 60);
  T('estable: dedo rojo y rojo constante 3 s → sí', est(t200, rgb(200, () => [200, 40, 40])) === true);
  T('estable: con el pulso normal encima (variación de unos niveles) → sí', est(t200, rgb(200, i => [200 - 3 * Math.sin(i / 6), 40, 40])) === true);
  T('estable: aún cambiando de nivel (el dedo se está asentando: 230 → 215) → no', est(t200, rgb(200, i => [230 - 15 * i / 200, 40, 40])) === false);
  T('estable: un fotograma sin dedo en los últimos 3 s → no', est(t200, rgb(200, i => i == 150 ? [100, 100, 100] : [200, 40, 40])) === false);
  T('estable: con menos de 3 s de datos → no', est(t200.slice(0, 100), rgb(100, () => [200, 40, 40])) === false);
  T('estable: saturado (rojo 255) → no', est(t200, rgb(200, () => [255, 40, 40])) === false);
  T('estable: pantalla sin dedo → no', est(t200, rgb(200, () => [60, 120, 90])) === false);

  T('determinista: el mismo tramo da siempre el mismo resultado', (() => { const s = gen({ lpm: 66 }); return J(A(s)) == J(A(s)) })());
  T('sin errores en la página', errs.length == 0);
});
