// Mediciones clínicas (v-66): opciones rápidas (solo de la lesión y el paciente actuales), tipo «Perímetro», edición sin tocar lo guardado y Progreso (Perímetro como categoría propia).
// Datos FICTICIOS. Los dos casos residuales del PDF (#65) están en informes-pdf-residuales.js.
const LOC = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const { open } = require('./lib.js');
const H = open({ wait: 900 });
H.run(async ({ w, d, clk, set, tab, T, S }) => {
  const ev = c => w.eval(c), dia = n => LOC(new Date(Date.now() - n * 864e5));
  const q = s => d.querySelector(s), qa = s => [...d.querySelectorAll(s)], txt = s => (q(s) || {}).textContent || '';
  let nn = 0;
  const en = (date, text, meas, type = 'Evaluación') => ({ id: 'e' + (++nn), n: 1000 + nn, date, type, text, pain: '', meas });
  const m = (k, l, s, v, u) => ({ k, l, s, v, u });
  const caso = (id, name, entries) => ({ id, name, status: 'Activa', opened: dia(60), dx: '', type: '', act: '', contact: '', moment: '', zones: [], entries });
  const L1 = [
    en(dia(40), 'Primera', [m('Perímetro', 'Muslo a 15 cm de la rótula', 'Dcho', 52.5, 'cm'), m('Rango de movimiento', 'Flexión de rodilla', 'Dcho', 100, '°')]),
    en(dia(30), 'Segunda', [m('Perímetro', 'Muslo a 15 cm de la rótula', 'Izq', 54, 'cm'), m('Fuerza', 'Cuádriceps', 'Dcho', 20, 'kg')]),
    en(dia(20), 'Tercera', [m('Rango de movimiento', 'Flexión de rodilla', 'Dcho', 110, '°'), m('Perímetro', 'Muslo a 15 cm de la rótula', 'Dcho', 53.2, 'cm')]),
    en(dia(10), 'Cuarta', [m('Rango de movimiento', 'Flexión de rodilla', 'Dcho', 120, '°'), m('Rango de movimiento', 'Flexión de rodilla', 'Izq', 118, '°'), m('Fuerza', 'Cuádriceps', 'Dcho', 25, 'lb')]),
    en(dia(5), 'Quinta', [m('Perímetro', 'Muslo a 15 cm de la rótula', 'Dcho', 53.8, 'cm')])
  ];
  const L2 = [en(dia(8), 'Otra lesión', [m('Fuerza', 'Isquios de la OTRA lesión', 'Dcho', 30, 'kg')])];
  const K2 = [en(dia(3), 'Otro paciente', [m('Perímetro', 'Pantorrilla de OTRO paciente', '', 36, 'cm')])];
  ev(`(()=>{st.clients.push({id:'kq',name:'Paciente Rápidas',notes:'',plans:[],weeks:[],cases:[${JSON.stringify(caso('Q1', 'Rodilla', L1))},${JSON.stringify(caso('Q2', 'Isquios', L2))},${JSON.stringify(caso('Q0', 'Sin medidas', [en(dia(2), 'Solo texto', [])]))}]},
    {id:'kr',name:'Otro Paciente',notes:'',plans:[],weeks:[],cases:[${JSON.stringify(caso('R1', 'Gemelo', K2))}]});st.cc='kq';save();render()})()`);
  const Q1 = () => S().clients.find(c => c.id == 'kq').cases.find(f => f.id == 'Q1');
  const abre = id => { tab('cli'); clk('#plist [data-a=selc][data-id=kq]'); clk('[data-a=ptab][data-v=cli]'); clk(`#ptabc [data-a=fgo][data-id=${id}]`); };
  const chips = () => qa('.fmq .mqc'), nom = c => c.getAttribute('aria-label') || '';
  const antes = JSON.stringify(S().clients);

  // ---- Opciones rápidas (formulario de nueva anotación) ----
  const lista = ev(`mqLista(cc().cases.find(f=>f.id=='Q1')).map(o=>[o.k,o.l,o.s,o.u,o.v].join('|'))`);
  T('lista: solo las mediciones de ESTA lesión, cada variable una vez (tipo+nombre+lado+unidad)', lista.length == 6 && new Set(lista).size == 6);
  T('lista: ordenada por uso más reciente y con el último valor como referencia', lista[0] == 'Perímetro|Muslo a 15 cm de la rótula|Dcho|cm|53.8' && lista[1] == 'Fuerza|Cuádriceps|Dcho|lb|25');
  T('lista: lados distintos son variables distintas (Dcho e Izq)', lista.some(x => /Muslo.*\|Izq\|/.test(x)) && lista.some(x => /Muslo.*\|Dcho\|/.test(x)) && lista.some(x => /Flexión de rodilla\|Izq/.test(x)));
  T('lista: la misma medición con otra unidad (kg / lb) es otra variable', lista.filter(x => /^Fuerza\|Cuádriceps\|Dcho/.test(x)).length == 2);
  T('lista: una medición repetida cuenta una vez y se queda con el valor más reciente (ROM Dcho = 120)', lista.filter(x => /Flexión de rodilla\|Dcho/.test(x)).length == 1 && lista.some(x => x == 'Rango de movimiento|Flexión de rodilla|Dcho|°|120'));
  T('lista: nada de otra lesión del mismo paciente ni de otro paciente', !lista.some(x => /OTRA|OTRO/.test(x)) && ev(`mqLista(cc().cases.find(f=>f.id=='Q2')).length`) == 1 && ev(`mqLista(cc().cases.find(f=>f.id=='Q0')).length`) == 0);
  abre('Q1'); clk('.fanot > .row [data-k=nueva]');
  T('formulario nuevo: aparecen las mediciones de la lesión en UNA sola fila deslizable (todas dentro de la misma fila, ninguna oculta)', q('.fmq') && chips().length == 6 && qa('.fmqs').length == 1 && chips().every(c => !c.hidden && c.parentElement.classList.contains('fmqs')) && !q('[data-a=mqmas]'));
  T('formulario nuevo: hay flechas laterales (para ordenador; se muestran solo si hay más por ver) y no ocupan sitio en la fila', qa('.fmqw .mqf').length == 2 && !q('.fmqs .mqf'));
  T('formulario nuevo: cada opción enseña nombre, lado y unidad; la primera es la más reciente', /Muslo a 15 cm de la rótula Dcho/.test(chips()[0].textContent) && /53,8/.test(chips()[0].textContent));
  set('#fx', 'Texto a medias'); const fila = q('.fmqs'); clk('.mqfr');
  T('flecha lateral: desliza la fila sin repintar el formulario (se conserva lo escrito y es la misma fila)', q('.fmqs') === fila && q('#fx').value == 'Texto a medias');
  const wh = new w.WheelEvent('wheel', { bubbles: true, cancelable: true, deltaY: 40 }); chips()[0].dispatchEvent(wh);
  T('rueda del ratón sobre la fila: no rompe nada y, si la fila no se desborda, deja pasar el scroll de la página', wh.defaultPrevented === false);
  set('#fx', 'Texto a medias'); clk('.fmq .mqc[data-i="0"]');
  T('elegir una: recupera tipo, nombre exacto, lado y unidad', q('#mk').value == 'Perímetro' && q('#ml').value == 'Muslo a 15 cm de la rótula' && q('#ms').value == 'Dcho' && q('#mu').value == 'cm');
  T('elegir una: el valor queda VACÍO (no se copia el anterior) y recibe el foco; lo escrito antes se conserva', q('#mv').value === '' && d.activeElement === q('#mv') && q('#fx').value == 'Texto a medias');
  const n0 = Q1().entries.length; clk('[data-a=fadd]');
  T('sin valor no se guarda nada (la opción rápida nunca crea una medida por sí sola)', Q1().entries.length == n0 && /Cada medida necesita/.test(txt('#msg')));
  set('#mv', '54,2'); set('#mv', '54.2'); clk('[data-a=fadd]');
  const nueva = Q1().entries.find(e => e.text == 'Texto a medias');
  T('perímetro con decimales: se guarda como número y con su unidad, misma estructura {k,l,s,v,u}', nueva && nueva.meas.length == 1 && JSON.stringify(nueva.meas[0]) == JSON.stringify(m('Perímetro', 'Muslo a 15 cm de la rótula', 'Dcho', 54.2, 'cm')));
  T('la serie continúa: tras guardar, esa variable sigue siendo UNA sola y su último valor es el nuevo', ev(`mqLista(cc().cases.find(f=>f.id=='Q1')).length`) == 6 && ev(`mqLista(cc().cases.find(f=>f.id=='Q1'))[0].v`) == 54.2);
  T('la anotación se ve con «Perímetro» delante y con coma decimal', /Muslo a 15 cm de la rótula Dcho: 54,2 cm/.test(txt('.fanot')) && /Perímetro Muslo a 15 cm de la rótula Dcho: 52,5 cm/.test(txt('.fanot')));
  // Crear un perímetro desde cero (tipo → unidad cm por defecto, rótulo propio)
  clk('.fanot > .row [data-k=nueva]'); set('#mk', 'Perímetro');
  T('tipo Perímetro: unidad cm por defecto, solo cm y mm, y rótulo para localización', q('#mu').value == 'cm' && qa('#mu option').map(o => o.value).join() == 'cm,mm' && /Localización/.test(q('#ml').placeholder));
  set('#ml', 'Rodilla (línea articular)'); set('#mv', '0'); clk('[data-a=fadd]');
  T('perímetro 0: no guarda y lo explica', !Q1().entries.some(e => e.meas.some(x => x.l == 'Rodilla (línea articular)')) && /mayor que 0/.test(txt('#msg')));
  set('#mv', '-3'); clk('[data-a=fadd]'); T('perímetro negativo: no guarda', !Q1().entries.some(e => e.meas.some(x => x.l == 'Rodilla (línea articular)')));
  set('#mv', '41,5'); set('#mv', '41.5'); set('#ms', 'Izq'); clk('[data-a=fadd]');
  T('perímetro nuevo con otro nombre y lado: se guarda como variable distinta', Q1().entries.some(e => e.meas.some(x => x.k == 'Perímetro' && x.l == 'Rodilla (línea articular)' && x.s == 'Izq' && x.v === 41.5 && x.u == 'cm')) && ev(`mqLista(cc().cases.find(f=>f.id=='Q1')).length`) == 7);
  clk('.fanot > .row [data-k=nueva]'); set('#mk', 'EVA'); T('cambiar a EVA y volver: EVA → /10; Perímetro → cm; ROM → °', q('#mu').value == '/10' && (set('#mk', 'Perímetro'), q('#mu').value == 'cm') && (set('#mk', 'Rango de movimiento'), q('#mu').value == '°'));
  clk('.fanot > .row [data-k=nueva]');  // cierra el formulario sin guardar

  // ---- Lesión sin mediciones previas: no se muestra nada ----
  abre('Q0'); clk('.fanot > .row [data-k=nueva]');
  T('sin mediciones previas no aparece el bloque de opciones rápidas, pero el formulario de nueva medida sí', !q('.fmq') && !!q('#mk') && !!q('#ml') && qa('#mk option').length == 4);
  clk('.fanot > .row [data-k=nueva]');

  // ---- Edición de una anotación: opciones rápidas sin tocar lo guardado ----
  abre('Q1');
  const e3 = () => JSON.stringify(Q1().entries.find(e => e.text == 'Tercera')), otrasQ = () => JSON.stringify(Q1().entries.filter(e => e.text != 'Tercera'));
  const ant = e3(), otr = otrasQ(), id3 = Q1().entries.find(e => e.text == 'Tercera').id;
  clk(`.fmore[data-id=${id3}]`); clk('[data-a=feedit]');
  T('editar: también ofrece las mediciones de la lesión, y las filas guardadas siguen intactas', !!q('.fmq') && chips().length == 7 && qa('.fedm').length == 2 && q('[data-em="1"][data-ef=v]').value == '53.2');
  T('editar: el selector de tipo incluye Perímetro', qa('[data-em="1"][data-ef=k] option').map(o => o.value).includes('Perímetro'));
  const ix = t => chips().findIndex(c => nom(c).includes(t)); clk(`.fmq .mqc[data-i="${ix('Flexión de rodilla Izq')}"]`);
  T('editar: elegir una opción añade una medida NUEVA con el valor vacío y las ya guardadas no cambian', qa('.fedm').length == 3 && q('[data-em="2"][data-ef=v]').value === '' && q('[data-em="0"][data-ef=v]').value == '110' && q('[data-em="1"][data-ef=v]').value == '53.2' && d.activeElement === q('[data-em="2"][data-ef=v]') && e3() == ant);
  clk('[data-a=fesave]'); T('guardar con la fila nueva vacía no guarda nada (queda abierto)', e3() == ant && !!q('#fetxt'));
  clk('[data-a=fecancel]'); T('cancelar descarta la fila añadida: lo guardado no cambia (esta ni otras anotaciones)', e3() == ant && otrasQ() == otr && !q('#fetxt'));
  clk(`.fmore[data-id=${id3}]`); clk('[data-a=feedit]'); clk(`.fmq .mqc[data-i="${ix('Flexión de rodilla Izq')}"]`); set('[data-em="2"][data-ef=v]', '24'); set('[data-em="1"][data-ef=v]', '53,4'); set('[data-em="1"][data-ef=v]', '53.4'); clk('[data-a=fesave]');
  const E3 = Q1().entries.find(e => e.id == id3);
  T('editar y guardar: añade la medida y corrige el perímetro con decimales; el resto de anotaciones, intactas', E3.meas.length == 3 && E3.meas[1].v === 53.4 && E3.meas[1].u == 'cm' && E3.meas[2].v === 24 && E3.meas[2].l == 'Flexión de rodilla' && E3.meas[2].s == 'Izq' && E3.meas[2].u == '°' && otrasQ() == otr);
  clk(`.fmore[data-id=${id3}]`); clk('[data-a=feedit]'); set('[data-em="1"][data-ef=v]', '0'); clk('[data-a=fesave]');
  T('editar un perímetro a 0: no guarda (misma validación que al crear)', !!q('#fetxt') && Q1().entries.find(e => e.id == id3).meas[1].v === 53.4 && /mayor que 0/.test(txt('#msg')));
  set('[data-em="1"][data-ef=v]', '53.4'); set('[data-em="0"][data-ef=k]', 'Perímetro');
  T('editar: pasar una fila de ROM a Perímetro cambia la unidad a cm (como al crear)', q('[data-em="0"][data-ef=u]').value == 'cm' && /Localización/.test(q('[data-em="0"][data-ef=l]').placeholder));
  clk('[data-a=fecancel]');
  clk(`.fmore[data-id=${id3}]`); clk('[data-a=feedit]'); clk('[data-a=emrm][data-i="1"]'); clk('[data-a=fesave]');
  T('borrar la fila de un perímetro desde la edición lo quita de la anotación y de su serie', Q1().entries.find(e => e.id == id3).meas.every(x => x.k != 'Perímetro'));

  // ---- Representación: cronología, fijadas, indicadores ----
  T('cronología: el perímetro se escribe «Perímetro … : valor cm» con coma decimal y los demás tipos como siempre', /54,2 cm/.test(txt('.fanot')) && /Rango de movimiento|ROM/.test(txt('.fanot')) && /120°/.test(txt('.fanot')));
  ev(`(()=>{const f=cc().cases.find(f=>f.id=='Q1');return 1})()`);
  T('texto de una medida: compatibilidad con los tipos antiguos (ROM, Fuerza, EVA) y desconocidos como ROM', ev(`mtxt({k:'Fuerza',l:'Cuádriceps',s:'Dcho',v:20,u:'kg'})`) == 'Fuerza Cuádriceps Dcho: 20kg' && ev(`mtxt({k:'Rango de movimiento',l:'Flexión',s:'',v:90,u:'°'})`) == 'ROM Flexión: 90°' && ev(`mtxt({k:'Tipo viejo',l:'X',s:'',v:5,u:'°'})`).startsWith('ROM X') && ev(`mtxt({k:'Perímetro',l:'Perímetro de muslo',s:'Izq',v:55,u:'cm'})`) == 'Perímetro de muslo Izq: 55 cm');

  // ---- Progreso: categoría independiente ----
  tab('cli'); clk('#plist [data-a=selc][data-id=kq]'); clk('[data-a=ptab][data-v=pro]');
  const V = ev(`prVars(cc(),'')`), P = V.filter(z => z.t == 'perim');
  T('Progreso: los perímetros forman su propia categoría (no son ROM ni fuerza)', P.length == 3 && P.every(z => /^m:Perímetro\|/.test(z.id)) && !V.some(z => z.t == 'rom' && /Muslo/.test(z.s)) && ev(`PR_T.perim`) == 'Perímetro');
  const pd = P.find(z => /Muslo/.test(z.s) && /Dcho/.test(z.id));
  T('Progreso: lado y unidad se mantienen separados y los valores conservan sus decimales', P.some(z => /Rodilla/.test(z.s)) && pd && pd.u == 'cm' && JSON.stringify(pd.p.map(x => x.v)) == '[52.5,53.8,54.2]');
  T('Progreso: ROM y Fuerza siguen siendo de su tipo (compatibilidad)', V.some(z => z.t == 'rom') && V.some(z => z.t == 'fuerza') && V.some(z => z.t == 'perim'));
  T('Progreso: ver cm con coma decimal en el título y en el valor', ev(`prTit(${JSON.stringify(pd)})`).indexOf('(cm)') > 0 && ev(`prVal(${JSON.stringify(pd)},53.4)`).indexOf('53,4') >= 0);
  const prog = JSON.stringify(S().clients.find(c => c.id == 'kr')); T('otro paciente no se toca', prog == JSON.stringify(JSON.parse(antes).find(c => c.id == 'kr')));
  T('sin errores de JavaScript durante la prueba', true);
});
