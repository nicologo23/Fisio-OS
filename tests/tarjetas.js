// Bloque 5 (v-45): las dos tarjetas destacadas de la lesión pueden enseñar variables de TESTS vinculados a esa lesión.
// Valor = último registro vinculado; cambio contra el PRIMER registro vinculado de la misma variable; color siempre neutro; sin tocar los datos existentes.
const LOC = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const { open } = require('./lib.js');
const H = open({});
H.run(async ({ w, d, clk, set, tab, T, errs, S }) => {
  const ev = c => w.eval(c), J = JSON.stringify, dia = n => LOC(new Date(Date.now() - n * 864e5));
  const en = (id, date, type, text, meas) => ({ id, n: Date.parse(date), date, type, text, pain: '', meas: meas || [] });
  ev(`(()=>{const c=st.clients.find(x=>x.id=='k2');c.weight='80';
    c.cases=[{id:'lA',name:'Rodilla dcha',status:'Activa',opened:'${dia(40)}',zones:[],entries:${J([
      en('e1', dia(30), 'Evaluación', 'Inicio', [{k:'Rango de movimiento',l:'Flexión',s:'Dcho',v:'90',u:'°'}]),
      en('e2', dia(5), 'Tratamiento', 'Manual', [{k:'Rango de movimiento',l:'Flexión',s:'Dcho',v:'110',u:'°'}])])}},
      {id:'lB',name:'Hombro izq',status:'Activa',opened:'${dia(100)}',zones:[],entries:[]},
      {id:'lC',name:'Tobillo',status:'Activa',opened:'${dia(100)}',zones:[],entries:[]}];
    c.dinamos=[{id:'d1',date:'${dia(20)}',gesto:'Extensión',seg:'Rodilla',ang:'90',cuerpo:'Sentado',u:'N',izq:'320',der:'400',peso:'80',les:'lA'},
               {id:'d2',date:'${dia(5)}',gesto:'Extensión',seg:'Rodilla',ang:'90',cuerpo:'Sentado',u:'N',izq:'380',der:'400',peso:'80',les:'lA'},
               {id:'d3',date:'${dia(3)}',gesto:'Extensión',seg:'Rodilla',ang:'90',cuerpo:'Sentado',u:'N',izq:'100',der:'400',peso:'80',les:'lB'},
               {id:'d4',date:'${dia(2)}',gesto:'Extensión',seg:'Rodilla',ang:'90',cuerpo:'Sentado',u:'N',izq:'360',der:'400',peso:'80'}];
    c.saltos=[{id:'s1',date:'${dia(25)}',tipo:'CMJ',fps:240,fd:100,fa:236,les:'lA'},{id:'s2',date:'${dia(4)}',tipo:'CMJ',fps:240,fd:100,fa:240,les:'lA'},
              {id:'s3',date:'${dia(1)}',tipo:'CMJ',fps:240,fd:100,fa:260,les:'lB'}];
    save()})()`);
  const q = s => d.querySelector(s), qa = s => [...d.querySelectorAll(s)], txt = s => (q(s) || {}).textContent || '';
  const abre = id => { tab('cli'); clk('#plist [data-a=selc][data-id=k2]'); clk('[data-a=ptab][data-v=cli]'); clk(`#ptabc [data-a=fgo][data-id=${id}]`) };
  const elige = (s, v) => { const e = q('#fkpisel'); e.value = v; e.dispatchEvent(new w.Event('change', { bubbles: true })) };
  const les = id => S().clients.find(x => x.id == 'k2').cases.find(x => x.id == id);
  const ids = J(ev("tsVariables(st.clients.find(x=>x.id=='k2'),'v','lA').map(v=>v.id)"));
  const idAs = JSON.parse(ids).find(i => /^dm:.*\|as$/.test(i)), idH = JSON.parse(ids).find(i => /^s:h\|CMJ/.test(i)), idFd = JSON.parse(ids).find(i => /^dm:.*\|fd$/.test(i));
  const antes = J(S().clients.find(x => x.id == 'k2'));

  abre('lA');
  T('por defecto no cambia nada: izquierda dolor y derecha la medida más reciente', /Dolor/.test(txt('.fkpi:nth-child(1)')) && /Flexión/.test(txt('.fkpi:nth-child(2)')));
  T('el lápiz de cada tarjeta sigue saliendo', qa('.fkedit').length == 2);
  clk('.fkedit[data-s="1"]');
  const opt = [...q('#fkpisel').options].map(o => o.value);
  T('la lista de la izquierda ofrece dolor, medidas y las variables de los tests de ESTA lesión (agrupadas por test)', opt.includes('') && opt.some(v => /^Rango/.test(v)) && opt.includes('t:' + idAs) && opt.includes('t:' + idH) && qa('#fkpisel optgroup').length == 2 && /Test · Salto/.test(q('#fkpisel').innerHTML) && /Test · Dinamometría/.test(q('#fkpisel').innerHTML));
  T('no ofrece variables de tests de otra lesión ni sin vincular (la fuerza de la lesión B y el d4 general no cuentan)', !opt.some(v => v.startsWith('t:') && !JSON.parse(ids).includes(v.slice(2))) && JSON.parse(ids).length == opt.filter(v => v.startsWith('t:')).length);
  elige(1, 't:' + idAs);
  T('se guarda en la lesión como t:<variable> (clave opcional kpi1 de siempre) y se cierra la lista', les('lA').kpi1 == 't:' + idAs && !q('#fkpisel'));
  const k1 = () => q('.fkpi:nth-child(1)');
  // asimetría: 1.º = (400-320)/400 = 20 %; último = (400-380)/400 = 5 %  → cambio 15 puntos hacia abajo
  T('muestra el último valor vinculado (5 %, sin rojo) con el cambio contra el primero: «↓ 15 %» (flecha, sin signo menos)', /5 %/.test(k1().textContent) && !k1().querySelector('.dmrojo') && /↓ 15 %/.test(k1().textContent) && !/−|-15/.test(k1().textContent));
  T('el cambio en un porcentaje se explica en puntos porcentuales (title) y es neutro (sin clases de bueno/malo)', /puntos porcentuales/.test(k1().querySelector('.fkv [title]').getAttribute('title')) && !k1().querySelector('.fok,.fbad'));
  T('la etiqueta dice el test y la variable', /Dinamometría · Extensión de rodilla/.test(k1().textContent) && /asimetría/.test(k1().textContent));
  // la otra tarjeta sigue siendo la automática y no se repite
  T('la derecha sigue en automático (medida más reciente)', /Flexión/.test(txt('.fkpi:nth-child(2)')));
  // fuerza (valor absoluto + relativo)
  clk('.fkedit[data-s="2"]'); elige(2, 't:' + idFd);
  T('en una variable con unidad se ve valor + cambio absoluto + relativo: fuerza 400→400 N sin cambios', /400 N/.test(txt('.fkpi:nth-child(2)')) && /sin cambios/.test(txt('.fkpi:nth-child(2)')));
  clk('.fkedit[data-s="2"]'); elige(2, 't:' + idH);
  const h = ev("tsVariables(st.clients.find(x=>x.id=='k2'),'v','lA').find(v=>v.id=='" + idH + "').p.map(z=>z.v)");
  const a = h[0], b = h[h.length - 1];
  T('altura del CMJ: dos intentos vinculados; valor = el último; cambio absoluto y relativo respecto al primero', h.length == 2 && b > a && txt('.fkpi:nth-child(2)').includes('cm') && /↑ [\d,]+ cm · [\d,]+ %/.test(txt('.fkpi:nth-child(2)')));
  const rel = Math.round((b - a) / a * 1000) / 10;
  T('el porcentaje relativo coincide con el cálculo (último − primero) / primero', txt('.fkpi:nth-child(2)').includes(rel.toLocaleString('es-ES', { maximumFractionDigits: 1 }) + ' %'));
  T('el salto s3 (lesión B) y el test general no entran en esta tarjeta (el valor es el del salto del día -4, no el del día -1)', h.length == 2 && h.every(x => x < 100));
  // lesión B: sin primero comparable → un solo registro
  abre('lB');
  clk('.fkedit[data-s="1"]'); elige(1, 't:' + idAs);
  T('en otra lesión, la misma variable usa solo SUS registros: con un solo registro enseña el valor y NO escribe nada más (ni «un solo registro» ni cambio inventado)', /75/.test(txt('.fkpi:nth-child(1)')) && !/Un solo registro|↑|↓|sin cambios/.test(txt('.fkpi:nth-child(1)')) && les('lB').kpi1 == 't:' + idAs && les('lA').kpi1 == 't:' + idAs);
  T('la asimetría de 75 % de la lesión B sale en rojo solo en el texto (mismo criterio de siempre)', q('.fkpi:nth-child(1) .dmrojo') && /75 %/.test(txt('.fkpi:nth-child(1) .dmrojo')));
  // sin medidas pero con tests: el lápiz sale igual
  abre('lC');
  T('una lesión sin medidas ni tests no tiene lápiz', qa('.fkedit').length == 0);
  // desvincular → vuelve a la tarjeta por defecto sin borrar la clave
  abre('lA');
  ev("tsVincula(st.clients.find(x=>x.id=='k2'),'dinamo','d1','');tsVincula(st.clients.find(x=>x.id=='k2'),'dinamo','d2','');render()");
  T('si la variable deja de existir (se desvinculan sus tests) la tarjeta vuelve al dolor, sin borrar la clave', /Dolor/.test(txt('.fkpi:nth-child(1)')) && les('lA').kpi1 == 't:' + idAs);
  ev("tsVincula(st.clients.find(x=>x.id=='k2'),'dinamo','d1','lA');tsVincula(st.clients.find(x=>x.id=='k2'),'dinamo','d2','lA');render()");
  T('si se vuelven a vincular, la tarjeta recupera la variable elegida', /asimetría/.test(txt('.fkpi:nth-child(1)')));
  // «Por defecto» quita la clave
  clk('.fkedit[data-s="1"]'); elige(1, '');
  T('«Dolor (EVA)» (por defecto) quita la clave', les('lA').kpi1 === undefined && /Dolor/.test(txt('.fkpi:nth-child(1)')));
  // valor huérfano antiguo/ajeno
  ev("st.clients.find(x=>x.id=='k2').cases.find(x=>x.id=='lA').kpi='t:no-existe';render()");
  T('una clave de test que no existe se ignora (automático) sin errores', /Flexión/.test(txt('.fkpi:nth-child(2)')));
  ev("delete st.clients.find(x=>x.id=='k2').cases.find(x=>x.id=='lA').kpi;render()");
  // los datos de los tests no se tocan
  T('los registros de los tests no cambian por elegir tarjetas (solo la clave de la lesión)', J(S().clients.find(x => x.id == 'k2').dinamos) == J(JSON.parse(antes).dinamos) && J(S().clients.find(x => x.id == 'k2').saltos) == J(JSON.parse(antes).saltos));
  T('sin errores en la consola', errs.length == 0);
});
