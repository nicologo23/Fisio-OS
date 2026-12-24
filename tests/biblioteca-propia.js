// Ejercicios propios en español con dibujo propio (30/11/2026): Sentadilla búlgara y Curl nórdico.
const { open } = require('./lib.js');
const H = open({ wait: 600 });
H.run(async ({ w, d, clk, set, tab, app, S, T, errs }) => {
  const ev = c => w.eval(c);
  const ex = n => ev(`all().find(e=>e.n==${JSON.stringify(n)})`);
  T('la biblioteca tiene 911 ejercicios (909 + 2 propios) y ids únicos', ev('LIB.length') === 911 && ev('new Set(LIB.map(r=>r[0])).size') === 911);
  const sb = ex('Sentadilla búlgara'), cn = ex('Curl nórdico');
  T('Sentadilla búlgara: grupo, función, equipo y acciones (extensión de rodilla y cadera)', !!sb && sb.g == 'Piernas' && sb.f == 'Dominante de rodilla' && sb.e == 'Peso corporal' && JSON.stringify(sb.a) == '[19,15]');
  T('Curl nórdico: grupo, función, equipo y acción (flexión de rodilla)', !!cn && cn.g == 'Piernas' && cn.f == 'Aislamiento' && cn.e == 'Peso corporal' && JSON.stringify(cn.a) == '[18]');
  T('ambos llevan músculos e instrucciones en español (sin texto en inglés copiado)', [sb, cn].every(e => /[áéíóú]/.test(e.m + e.i) && e.i.length > 400 && !/\bthe\b|\byour\b|\bbegin\b/i.test(e.i)) && /isquiotibiales/.test(cn.m) && /cuádriceps/.test(sb.m));
  T('se encuentran buscando en la biblioteca (nombre y músculo, sin tildes no hace falta)', ev(`all().filter(e=>(e.n+' '+(e.m||'')).toLowerCase().includes('búlgara')).length`) >= 1 && ev(`all().filter(e=>(e.n+' '+(e.m||'')).toLowerCase().includes('nórdico')).length`) >= 1);
  T('dibujo propio: arquetipos bulgara y nordic, con etiqueta', ev(`arch(all().find(e=>e.n=='Sentadilla búlgara'))`) == 'bulgara' && ev(`arch(all().find(e=>e.n=='Curl nórdico'))`) == 'nordic' && ev('ARL.bulgara') && ev('ARL.nordic'));
  T('las reglas nuevas no cambian el dibujo de ningún otro ejercicio (solo estos dos)', ev(`all().filter(e=>['bulgara','nordic'].includes(arch(e))).map(e=>e.n).sort().join('|')`) == 'Curl nórdico|Sentadilla búlgara');
  const fig = n => { const t = d.createElement('div'); t.innerHTML = ev(`pic(all().find(e=>e.n==${JSON.stringify(n)}),96)`); return t };
  const fb = fig('Sentadilla búlgara'), fn = fig('Curl nórdico');
  T('cada uno dibuja dos fotogramas (inicio y final) animables, sin valores inválidos', fb.querySelectorAll('svg').length == 2 && fn.querySelectorAll('svg').length == 2 && !/NaN|undefined|Infinity/.test(fb.innerHTML + fn.innerHTML) && fb.querySelector('.fig').classList.contains('an'));
  T('la sentadilla búlgara dibuja el banco bajo el pie trasero; el curl nórdico, el apoyo de los tobillos', fb.querySelectorAll('svg')[0].querySelector('path[stroke-width="2.5"]') && !!fn.querySelectorAll('svg')[0].querySelector('circle[fill="#64748B"][stroke="none"]'));   // v-86 (silueta): el material lleva su color como atributo (también vale en el PDF)
  T('los pies no se mueven entre inicio y final: el banco queda a la misma altura', (() => { const y = s => (s.querySelector('path[stroke-width="2.5"]').getAttribute('d').match(/V([\d.]+)H/) || [])[1]; const [a, b] = fb.querySelectorAll('svg'); return y(a) && Math.abs(+y(a) - +y(b)) < 1.5 })());   // v-86: el pie ya no es una raya; el banco sigue la parte más baja del pie y puede diferir ~1 unidad (1 px) entre fotogramas
  // en la app: aparecen en Biblioteca y se pueden añadir a una rutina
  tab('lib'); set('#q', 'búlgara'); T('Biblioteca: la sentadilla búlgara sale al buscar', /Sentadilla búlgara/.test(app()));
  set('#q', 'nórdico'); T('Biblioteca: el curl nórdico sale al buscar', /Curl nórdico/.test(app()));
  T('sin errores', errs.length == 0);
});
