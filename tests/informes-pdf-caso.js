// Datos FICTICIOS que reproducen el caso de un informe real exportado (PR 63): LCA de rodilla derecha con la flexión de rodilla anotada de tres formas distintas
// (tres variables que NO se unen por parecido de nombre), dinamometría repetida el mismo día y otra fecha. Fechas fijas (2026) para que el informe sea reproducible.
const demo = require('./demo.js')();
const c = demo.clients[0];
c.name = 'Paciente ficticio (caso PDF)'; c.sport = 'Fútbol'; c.weight = '85'; c.sex = 'm';
const dm = (id, date, izq, der, peso, x) => Object.assign({ id, date, gesto: 'Extensión', seg: 'Rodilla', ang: 90, cuerpo: 'Sentado', u: 'N', izq, der, peso }, x || {});
c.cases = [{
  id: 'lcaA', name: 'Cirugía LCA Rodilla Derecha', status: 'Activa', opened: '2026-11-13', type: 'Ligamentosa', act: 'Golpe / Caída', contact: 'Sin contacto', dx: 'Recuperación de LCA tras cirugía de injerto de semitendinoso con sutura meniscal y refuerzo de Lemaire', zones: [], entries: [
    { id: 'a1', n: 1, date: '2026-11-13', type: 'Evaluación', text: 'Presenta inflamación estable, apenas edema en región posteromedial de la rodilla. Clara atrofia de cuádriceps e inhibición. Cicatrices en buen estado. Movilidad de rótula conservada y normal.\n\nPrimeras sesiones enfocadas a movilidad y a ganar la extensión completa. Nos ayudamos de electroestimulación para ayudar a la activación del cuádriceps.\n\nDe forma complementaria, trabajo de glúteo, tobillo y aductores adaptadas a condición del paciente.', pain: 5, meas: [] },
    { id: 'a2', n: 2, date: '2026-11-27', type: 'Tratamiento', text: 'Movilizaciones en extensión (casi completa en pasiva) y en flexión. Hoy ya podemos pasar de los 90º tras 3 semanas como indicó el trauma.\n\nElectroestimulación en extensión de cuádriceps terminal y en rango de 90-0º.\n\nPerímetros de muslo:\n- Derecha: 53 cm\n- Izquierda: 56 cm\n\nResistencias manuales de flexión de rodilla en sentado 3x8', pain: 4, meas: [] },
    { id: 'a3', n: 3, date: '2026-12-04', type: 'Evaluación', text: 'Primer día apoyando para andar con las muletas.\n\nInflamación reducida, cicatrices con buena movilidad aunque a la grande le falta un poco todavía.\n\nExtensión completa comparada con bilateral.\n\nPlanteamos ejercicios ya de sentadillas apoyando y ir introduciendo la marcha', pain: 3, meas: [{ k: 'Rango de movimiento', l: 'Flexión Rodilla', s: 'Dcho', v: '105', u: '°' }] },
    { id: 'a4', n: 4, date: '2026-12-11', type: 'Tratamiento', text: 'Viene con rodilla algo más molesta. En los últimos días ha tenido más dolor e inflamación y le limita un poco tanto movilidad como fuerza.\nDamos descanso y ponemos ejercicios lunes, miércoles y viernes.\n\nCicatrices bien. La grande está más suelta y las pequeñas queda una un pelín adherida todavía.\n\nRealizamos movilidad de rodilla suave, activaciones en extensión y extensión terminal con electroestimulación y medimos.\n\nPerímetro de muslo:\n- Derecha: 54 cm\n- Izquierda: 57 cm', pain: 2, meas: [{ k: 'Rango de movimiento', l: 'Flexión de rodilla', s: 'Dcho', v: '120', u: '°' }] },
    { id: 'a5', n: 5, date: '2026-12-18', type: 'Evaluación', text: 'Reevaluación.', pain: 2, meas: [{ k: 'Rango de movimiento', l: 'Flexión de rodilla', s: '', v: '117.89', u: '°' }] }]
}];
// dos registros del mismo día con los mismos valores (como en el informe original) y otra fecha
c.dinamos = [dm('dA1', '2026-12-04', 496.72, 279.64, 85.05, { les: 'lcaA' }), dm('dA2', '2026-12-04', 496.72, 279.64, 85.05, { les: 'lcaA' }), dm('dA3', '2026-12-18', 486.1, 347.92, 85.0, { les: 'lcaA' })];
c.saltos = []; c.plans = []; c.weeks = [];
demo.clients = [c];
module.exports = demo;
