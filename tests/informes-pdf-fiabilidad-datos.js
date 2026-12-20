// Datos FICTICIOS para las pruebas de fiabilidad del PDF individual (PR 65): procedencia de los tests, mediciones de dos lesiones en fechas coincidentes y tests sin resultados calculables.
// Paciente «Paciente ficticio (fiabilidad)» con DOS lesiones que se llaman igual («Rodilla») y una tercera («Hombro»). Fechas fijas (2026) para que el informe sea reproducible.
const demo = require('./demo.js')();
const c = demo.clients[0];
c.name = 'Paciente ficticio (fiabilidad)'; c.sport = 'Baloncesto'; c.weight = '80'; c.sex = 'm';
const en = (id, n, date, type, v, x) => Object.assign({ id, n, date, type, text: 'Medición.', pain: '', meas: v == null ? [] : [{ k: 'Rango de movimiento', l: 'Flexión de rodilla', s: '', v: String(v), u: '°' }] }, x || {});
c.cases = [
  { id: 'lesR', name: 'Rodilla', status: 'Activa', opened: '2026-10-01', type: 'Ligamentosa', act: 'Golpe / Caída', contact: 'Sin contacto', entries: [
    en('r1', 1, '2026-12-04', 'Evaluación', 105), en('r2', 2, '2026-12-11', 'Evaluación', 120),
    en('r3', 3, '2026-12-18', 'Evaluación', 126), en('r4', 4, '2026-12-18', 'Evaluación', 128)] },   // dos mediciones de la misma lesión el mismo día
  { id: 'lesL', name: 'Rodilla', status: 'Seguimiento', opened: '2026-11-01', type: 'Ligamentosa', act: 'Golpe / Caída', contact: 'Sin contacto', entries: [
    en('l1', 1, '2026-12-04', 'Evaluación', 115), en('l2', 2, '2026-12-11', 'Evaluación', 125)] },
  { id: 'lesH', name: 'Hombro', status: 'Activa', opened: '2026-11-20', type: 'Muscular', act: 'Sobrecarga', contact: 'Sin contacto', entries: [en('h1', 1, '2026-12-05', 'Evaluación', null, { pain: 4 }), en('h2', 2, '2026-12-12', 'Evaluación', null, { pain: 2 })] }
];
const dm = (id, date, izq, der, x) => Object.assign({ id, date, gesto: 'Extensión', seg: 'Rodilla', ang: 90, cuerpo: 'Sentado', u: 'N', izq, der, peso: 80 }, x || {});
c.dinamos = [
  dm('dg1', '2026-11-06', 300, 280), dm('dg2', '2026-11-20', 320, 300), dm('dg3', '2026-12-01', 330, 310),   // evaluación general (3 fechas: con gráfica)
  dm('dr1', '2026-12-04', 340, 310, { les: 'lesR' }), dm('dr2', '2026-12-11', 360, 330, { les: 'lesR' }),   // vinculados a Rodilla (lesR)
  dm('dl1', '2026-12-04', 400, 380, { les: 'lesL' }), dm('dl2', '2026-12-11', 410, 395, { les: 'lesL' }),   // vinculados a la OTRA Rodilla (lesL), mismas fechas
  dm('dz1', '2026-12-12', 0, 0, { les: 'lesH' }),                                                // valor cero (válido)
  dm('dn1', '2026-12-13', '', '', { les: 'lesH' }),                                              // sin resultados calculables (sin valores)
  dm('de1', '2026-12-14', 'abc', '', { les: 'lesH' })                                           // error: valor no numérico
];
const sj = (id, date, tipo, fa, x) => Object.assign({ id, date, tipo, fps: 240, fd: 100, fa }, x || {});
c.saltos = [
  sj('sg1', '2026-11-06', 'CMJ', 225), sj('sg0', '2026-11-06', 'SJ', 218), sj('sg2', '2026-11-20', 'CMJ', 230), sj('sg3', '2026-11-20', 'SJ', 222), sj('sg4', '2026-12-01', 'CMJ', 232),   // generales (el 6 y el 20 de nov hay CMJ + SJ: índice de elasticidad)
  sj('sr1', '2026-12-04', 'CMJ', 228, { les: 'lesR' }), sj('sr2', '2026-12-11', 'CMJ', 233, { les: 'lesR' }), sj('sr3', '2026-12-11', 'SJ', 226, { les: 'lesR' }),
  sj('sl1', '2026-12-04', 'CMJ', 236, { les: 'lesL' }),
  sj('sn1', '2026-12-15', 'CMJ', 0, { fd: null, fa: null }),                                      // sin resultados calculables (marcas sin poner)
  sj('se1', '2026-12-16', 'CMJ', 100)                                                            // error: aterrizaje no posterior al despegue
];
c.plans = []; c.weeks = [];
demo.clients = [c];
module.exports = demo;
