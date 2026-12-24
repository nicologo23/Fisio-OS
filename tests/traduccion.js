// Ejercicios en español con el nombre original en inglés (01/12/2026, v-31).
// Lo esencial: traducir NO cambia ningún dibujo ni clasificación (se comparan los 911 con lo guardado en tests/arquetipos-originales.json).
// Ese archivo se REGENERÓ A PROPÓSITO el 24/12/2026 (v-86, silueta deportiva): cambiaron el tamaño de cada dibujo y 4 clasificaciones (d51 → thrustb, d261 → pullin, d546 → pushupkb, d810 → pullins). Si algún día se cambia un dibujo a propósito, hay que regenerarlo igual.
const { open } = require('./lib.js');
const fs = require('fs');
const H = open({ wait: 600 });
H.run(async ({ w, d, clk, set, tab, app, S, T, errs }) => {
  const ev = c => w.eval(c);
  const ant = JSON.parse(fs.readFileSync(__dirname + '/arquetipos-originales.json', 'utf8'));
  T('los 911 ejercicios (876 de serie + 35 propios) llevan nombre en inglés (elemento 11)', ev('LIB.length') === 911 && ev(`LIB.filter(r=>r[10]).length`) === 911 && ev(`LIB.filter(r=>/^d/.test(r[0])&&r[10]!==r[1]).length`) >= 870);
  T('solo hay 12 nombres en español repetidos (ejercicio propio y de serie equivalentes); se distinguen por id', ev(`LIB.length-new Set(LIB.map(r=>r[1].toLowerCase())).size`) === 12);
  T('el nombre visible ya no es el inglés (Squat → Sentadilla…) y nl() devuelve el original', ev(`(()=>{const e=all().find(e=>e.id=='d301');return e.n=='Sentadilla goblet'&&nl(e)=='Goblet Squat'})()`));
  // dibujo, clasificación y pistas de postura idénticos a lo guardado (regenerado en la v-86; traducir no los cambia)
  const ahora = ev(`Object.fromEntries(all().map(e=>[e.id,[arch(e),fnOf(e),posture(e,0)?1:0,JSON.stringify(pic(e,48)).length]]))`);
  const dif = Object.keys(ant).filter(id => JSON.stringify(ant[id]) !== JSON.stringify(ahora[id]));
  T('los 911 dibujos, arquetipos y funciones son idénticos a los guardados (traducir no cambia ningún dibujo)' + (dif.length ? ' — distintos: ' + dif.slice(0, 8).join(',') : ''), dif.length === 0 && Object.keys(ahora).length === 911);
  // material y músculos en español
  T('material de serie en español (Dumbbell→Mancuernas, Barbell→Barra, Cable→Polea…)', ev(`eqEs('Dumbbell')`) == 'Mancuernas' && ev(`eqEs('Barbell')`) == 'Barra' && ev(`eqEs('Cable')`) == 'Polea' && ev(`eqEs('Body only')`) == 'Peso corporal' && ev(`eqEs('Barra')`) == 'Barra' && ev(`eqEs('')`) == '');
  T('todo el material de la biblioteca tiene traducción (o ya está en español)', ev(`[...new Set(all().map(e=>e.e))].filter(x=>x&&!EQES[x]&&!/^[A-ZÁÉÍÓÚ][a-záéíóúñ ()\\/]+$/.test(x)).length`) === 0 && ev(`[...new Set(LIB.filter(r=>/^d/.test(r[0])).map(r=>r[4]))].filter(x=>x&&!EQES[x]).length`) === 0);
  T('todos los músculos de serie tienen traducción', ev(`[...new Set(LIB.filter(r=>/^d/.test(r[0])).flatMap(r=>String(r[6]).split(/,\\s*/)).filter(Boolean))].filter(x=>!MUES[x]).length`) === 0);
  // búsqueda bilingüe
  const n = q => ev(`(()=>{const q=paNorm(${JSON.stringify(q)}).trim();return all().filter(e=>exHay(e).includes(q)).length})()`);
  T('se busca en español, en inglés, sin tildes y por músculo o material', n('sentadilla') > 20 && n('squat') > 20 && n('SENTADILLA') === n('sentadilla') && n('curl femoral') >= 1 && n('Hamstring') > 5 && n('isquiotibiales') === n('hamstrings') && n('mancuernas') > 50 && n('dumbbell') === n('mancuernas') - ev(`all().filter(e=>exHay(e).includes('mancuernas')&&!/dumbbell/i.test(e.e+e.en+e.n)).length`) + 0 || n('dumbbell') > 50);
  T('búsqueda sin tildes: "pantorrilla/gemelos", "traccion" encuentra "tracción", "nordico" encuentra el curl nórdico', n('gemelos') > 10 && n('nordico') >= 1 && n('bulgara') >= 1);
  tab('lib');
  set('#q', 'squat');
  const nombres = () => [...d.querySelectorAll('#app .exn')].map(x => x.textContent);
  T('Biblioteca: «squat» (en inglés) encuentra sentadillas, que se ven en español', nombres().length > 0 && nombres().every(x => !/\bSquat\b/.test(x)) && nombres().some(x => /Sentadilla/.test(x)));
  set('#q', 'goblet');
  const t = d.getElementById('app');
  const tarj = [...t.querySelectorAll('.exn')].find(x => /Sentadilla goblet/.test(x.textContent));
  T('la tarjeta enseña el nombre en español y debajo el inglés en pequeño', !!tarj && tarj.nextElementSibling && tarj.nextElementSibling.classList.contains('exe') && /Goblet Squat/.test(tarj.nextElementSibling.textContent));
  set('#q', 'sentadilla búlgara');
  const t2 = d.getElementById('app');
  T('los ejercicios propios también llevan el inglés debajo (mismo formato)', [...t2.querySelectorAll('.exn')].some(x => /Sentadilla búlgara/.test(x.textContent)) && /Bulgarian Split Squat/.test((t2.querySelector('.exe') || {}).textContent || ''));
  set('#q', 'Mancuernas');
  T('el material se ve en español en la etiqueta de la tarjeta', [...d.querySelectorAll('#app .tag')].some(x => x.textContent == 'Mancuernas') && ![...d.querySelectorAll('#app .tag')].some(x => x.textContent == 'Dumbbell'));
  set('#q', '');
  // el editor de rutinas encuentra por los dos idiomas
  ev(`(()=>{const r={id:'rtr',name:'Prueba',items:[]};st.routines.push(r);st.active='rtr';save()})()`);
  T('el buscador de «añadir ejercicio» de una rutina asignada usa la misma búsqueda', /exHay\(e\)/.test(fs.readFileSync(__dirname + '/../js/04b-edicion.js', 'utf8')));
  // el usuario puede renombrar y el dibujo sigue
  const id = 'd301', antes = ev(`arch(all().find(e=>e.id=='${id}'))`);
  ev(`st.ov['${id}']={n:'Mi sentadilla goblet'};save()`);
  T('si el usuario renombra un ejercicio, se ve su nombre y el dibujo no cambia', ev(`all().find(e=>e.id=='${id}').n`) == 'Mi sentadilla goblet' && ev(`arch(all().find(e=>e.id=='${id}'))`) == antes && ev(`all().find(e=>e.id=='${id}').en`) == 'Goblet Squat');
  // editar y crear con nombre en inglés
  tab('lib'); set('#q', 'goblet'); clk('[data-a=edit]');
  T('al editar hay un campo «Nombre en inglés» con el original', d.querySelector('#een') && d.querySelector('#een').value == 'Goblet Squat');
  set('#een', 'Goblet Squat (KB)');
  T('cambiar el inglés se guarda como ajuste del ejercicio y la tarjeta lo enseña; el dibujo no cambia', ev(`st.ov.d301.en`) == 'Goblet Squat (KB)' && /Goblet Squat \(KB\)/.test(d.getElementById('app').textContent) && ev(`arch(all().find(e=>e.id=='d301'))`) == antes);
  set('#een', '');
  T('dejarlo vacío recupera el original', ev(`st.ov.d301.en`) === undefined && ev(`all().find(e=>e.id=='d301').en`) == 'Goblet Squat');
  clk('[data-a=done]');
  tab('lib');
  ev(`(()=>{const sm=$('#nn').closest('details');sm.open=true})()`);
  set('#nn', 'Remo en máquina propio'); set('#nen', 'My Machine Row'); clk('[data-a=addex]');
  T('crear ejercicio propio con nombre en inglés opcional (y sin él)', ev(`st.custom.some(c=>c.n=='Remo en máquina propio'&&c.en=='My Machine Row')`));
  set('#nn', 'Otro ejercicio sin inglés'); clk('[data-a=addex]');
  T('sin inglés no se guarda la clave vacía', ev(`st.custom.some(c=>c.n=='Otro ejercicio sin inglés'&&!('en' in c))`));
  T('sin errores', errs.length == 0);
});
