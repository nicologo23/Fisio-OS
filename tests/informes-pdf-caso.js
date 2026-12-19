// Datos FICTICIOS que reproducen el caso de un informe real exportado (PR 63): LCA de rodilla derecha con la flexión de rodilla anotada de tres formas distintas
// (tres variables que NO se unen por parecido de nombre), dinamometría repetida el mismo día y otra fecha. Fechas fijas (2026) para que el informe sea reproducible.
const demo = require('./demo.js')();
const c = demo.clients[0];
c.name = 'Paciente ficticio (caso PDF)'; c.sport = 'Fútbol'; c.weight = '85'; c.sex = 'm';
const dm = (id, date, izq, der, peso, x) => Object.assign({ id, date, gesto: 'Extensión', seg: 'Rodilla', ang: 90, cuerpo: 'Sentado', u: 'N', izq, der, peso }, x || {});
c.cases = [{
  id: 'lcaA', name: 'Cirugía LCA Rodilla Derecha', status: 'Activa', opened: '2026-11-13', type: 'Ligamentosa', act: 'Golpe / Caída', contact: 'Sin contacto', dx: '', zones: [], entries: [
    { id: 'a1', n: 1, date: '2026-11-13', type: 'Evaluación', text: 'Ingreso tras cirugía. Inicio de movilidad pasiva.', pain: 5, meas: [] },
    { id: 'a2', n: 2, date: '2026-11-27', type: 'Tratamiento', text: 'Trabajo de movilidad y activación del cuádriceps.\nBuena tolerancia.', pain: 4, meas: [] },
    { id: 'a3', n: 3, date: '2026-12-04', type: 'Evaluación', text: 'Primera medición de rango articular.', pain: 3, meas: [{ k: 'Rango de movimiento', l: 'Flexión Rodilla', s: 'Dcho', v: '105', u: '°' }] },
    { id: 'a4', n: 4, date: '2026-12-11', type: 'Tratamiento', text: 'Progresión de carga. Sin derrame.', pain: 2, meas: [{ k: 'Rango de movimiento', l: 'Flexión de rodilla', s: 'Dcho', v: '120', u: '°' }] },
    { id: 'a5', n: 5, date: '2026-12-18', type: 'Evaluación', text: 'Reevaluación.', pain: 2, meas: [{ k: 'Rango de movimiento', l: 'Flexión de rodilla', s: '', v: '117.89', u: '°' }] }]
}];
// dos registros del mismo día con los mismos valores (como en el informe original) y otra fecha
c.dinamos = [dm('dA1', '2026-12-04', 496.72, 279.64, 85.05, { les: 'lcaA' }), dm('dA2', '2026-12-04', 496.72, 279.64, 85.05, { les: 'lcaA' }), dm('dA3', '2026-12-18', 486.1, 347.92, 85.0, { les: 'lcaA' })];
c.saltos = []; c.plans = []; c.weeks = [];
demo.clients = [c];
module.exports = demo;
