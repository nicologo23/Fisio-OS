// Estados de las lesiones (v-51, bloque 2): parte visible. Cabecera con estado y días, botón rápido «Pasar a seguimiento/baja»,
// cambios de estado en la cronología y en la línea de tiempo (solo se CONSULTA el historial), selector al crear y pantalla Hoy en dos grupos.
const LOC = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const { open } = require('./lib.js');
const H = open({});
H.run(async ({ w, d, clk, set, tab, T, errs, S }) => {
  const ev = c => w.eval(c), J = JSON.stringify, dia = n => LOC(new Date(Date.now() - n * 864e5)), HOY = LOC(new Date());
  const en = (id, date, type, text, pain) => ({ id, n: Date.parse(date), date, type, text, pain: pain || '', meas: [] });
  const fila = (id, de, a, t) => ({ id, de, a, t: t + 'T00:00' });
  ev(`(()=>{st.clients.push({id:'kv',name:'Paciente Visual',notes:'',plans:[],weeks:[],cases:[
    {id:'V1',name:'Esguince tobillo',status:'Seguimiento',opened:'${dia(30)}',dx:'x',type:'Ligamentosa',act:'',contact:'',moment:'',zones:['tobillo-D'],zlv:{'tobillo-D':2},
     estados:${J([fila('h1', '', 'Activa', dia(30)), fila('h2', 'Activa', 'Seguimiento', dia(20)), fila('h3', 'Seguimiento', 'Activa', dia(12)), fila('h4', 'Activa', 'Seguimiento', dia(5))])},
     entries:${J([en('e1', dia(28), 'Evaluación', 'Inicio', '7'), en('e2', dia(12), 'Tratamiento', 'Manual', '3')])}},
    {id:'V2',name:'Hombro (antigua)',status:'Activa',opened:'${dia(10)}',dx:'',type:'',act:'',contact:'',moment:'',zones:[],entries:[]},
    {id:'V5',name:'Muñeca limpia',status:'Activa',opened:'${dia(4)}',dx:'',type:'',act:'',contact:'',moment:'',zones:[],entries:[]},
    {id:'V3',name:'Rodilla (alta)',status:'Alta',opened:'${dia(60)}',closed:'${dia(40)}',dx:'',type:'',act:'',contact:'',moment:'',zones:[],entries:[]},
    {id:'V4',name:'Cadera (nace en seguimiento)',status:'Seguimiento',opened:'${dia(3)}',dx:'',type:'',act:'',contact:'',moment:'',zones:[],estados:${J([fila('i1', '', 'Seguimiento', dia(3))])},entries:[]}]});
   st.cc='kv';save();render()})()`);
  const q = s => d.querySelector(s), qa = s => [...d.querySelectorAll(s)], txt = s => (q(s) || {}).textContent || '';
  const L = id => S().clients.find(c => c.id == 'kv').cases.find(f => f.id == id);
  const abre = id => { tab('cli'); clk('#plist [data-a=selc][data-id=kv]'); clk('[data-a=ptab][data-v=cli]'); clk(`#ptabc [data-a=fgo][data-id=${id}]`) };
  const antes = JSON.stringify(S().clients.find(c => c.id == 'kv'));

  // ============ Cabecera ============
  abre('V1');
  T('cabecera: el estado se enseña con su nombre y color (En seguimiento, ámbar)', txt('.fhero .fst') == 'En seguimiento' && /E8943A/i.test(q('.fhero .fst').getAttribute('style')));
  T('cabecera: días de baja, de seguimiento y de proceso (17 de baja, 13 de seguimiento, 30 de proceso)', (() => { const r = ev(`lesDur(fcase())`); return r.baja == 17 && r.seg == 13 && r.crono == 30 && /17 d en baja/.test(txt('.fdur')) && /13 d en seguimiento/.test(txt('.fdur')) && /30 d de proceso/.test(txt('.fdur')) })());
  T('los días en tratamiento de siempre siguen ahí (no se sustituyen)', /^30$/.test(txt('.fdias b')) && /días en tratamiento/.test(txt('.fdias')));
  T('las dos tarjetas destacadas y el resto de la pantalla siguen presentes', qa('.fkpis .fkpi').length == 2 && !!q('.ftl') && !!q('.fent'));
  T('botón rápido en seguimiento: «Pasar a baja» junto a «Dar de alta»', /Pasar a baja/.test(txt('.fhero [data-a=fcamb]')) && !!q('.fhero [data-a=faltaq]'));
  abre('V2');
  T('lesión en baja: «Pasar a seguimiento» junto a «Dar de alta»; estado «Baja» en rojo', /Pasar a seguimiento/.test(txt('.fhero [data-a=fcamb]')) && !!q('.fhero [data-a=faltaq]') && txt('.fhero .fst') == 'Baja' && /D64545/i.test(q('.fhero .fst').getAttribute('style')));
  T('lesión antigua sin historial: se muestran sus días (10 en baja) sin haber escrito nada', /10 d en baja/.test(txt('.fdur')) && !('estados' in L('V2')));
  abre('V3');
  T('lesión de alta: estado «Alta» en verde, solo «Reabrir lesión» (sin botón de seguimiento) y días hasta el alta', txt('.fhero .fst') == 'Alta' && /2B9E5B|2E9E5B/i.test(q('.fhero .fst').getAttribute('style')) && !!q('[data-a=freopen]') && !q('[data-a=fcamb]') && /20 d de proceso/.test(txt('.fdur')));

  // ============ Botón rápido: directo, sin confirmar ============
  abre('V2');
  const ant = J(L('V2'));
  clk('.fhero [data-a=fcamb]');
  T('«Pasar a seguimiento»: cambia al instante (sin confirmación, fecha ni anotación) y la lesión conserva todo lo demás', L('V2').status == 'Seguimiento' && L('V2').entries.length == 0 && L('V2').opened == dia(10) && txt('.fhero .fst') == 'En seguimiento' && /Pasar a baja/.test(txt('.fhero [data-a=fcamb]')));
  T('se registra en el historial (la lesión antigua recibe su inicio + el cambio, con fecha y hora del dispositivo)', J(L('V2').estados.map(x => x.de + '>' + x.a)) == '[">Activa","Activa>Seguimiento"]' && L('V2').estados[1].t.slice(0, 10) == HOY && /T\d\d:\d\d$/.test(L('V2').estados[1].t));
  clk('.fhero [data-a=fcamb]');
  T('«Pasar a baja»: vuelve a Baja y lo registra (3 filas)', L('V2').status == 'Activa' && L('V2').estados.length == 3 && L('V2').estados[2].a == 'Activa');
  clk('.fhero [data-a=fcamb]'); clk('[data-a=faltaq]'); clk('[data-a=falta]');
  T('«Dar de alta» sigue funcionando desde En seguimiento y la reapertura vuelve a Baja', L('V2').status == 'Alta' && L('V2').closed == HOY && (clk('[data-a=freopen]'), L('V2').status == 'Activa' && !L('V2').closed));

  // ============ Cronología ============
  abre('V1');
  const estF = qa('.fest').map(e => e.textContent.replace(/\s+/g, ' ').trim());
  T('cronología: cada cambio de estado sale una vez (3 cambios; el inicio en Baja no se repite)', qa('.fest').length == 3 && /Pasó a En seguimiento/.test(estF[0]) && /Pasó a Baja/.test(estF[1]) && /Pasó a En seguimiento/.test(estF[2]));
  T('cada cambio dice desde qué estado', /desde Baja/.test(estF[0]) && /desde En seguimiento/.test(estF[1]));
  T('los cambios no son anotaciones ni tests (otra forma y sin menú «⋯»): anotaciones siguen siendo 2', qa('.fent:not(.fest):not(.fts)').length == 2 && qa('.fest .fmore').length == 0 && qa('.fest .fring').length == 3);
  T('orden cronológico: anotación del día 28, cambio del 20, anotación y cambio del 12, cambio del 5', J(qa('.fent').map(e => e.classList.contains('fest') ? 'E' : 'A')) == J(['A', 'E', 'A', 'E', 'E']) || J(qa('.fent').map(e => e.classList.contains('fest') ? 'E' : 'A')) == J(['A', 'E', 'E', 'A', 'E']));
  T('en el mismo día la anotación va antes que el cambio de estado', (() => { const k = qa('.fent').map(e => e.classList.contains('fest') ? 'E' : 'A'); return k.join('') == 'AEAEE' })());
  abre('V4');
  T('una lesión que nace en seguimiento enseña «Inicio en En seguimiento»; una que nace en Baja no enseña nada de más', qa('.fest').length == 1 && /Inicio en En seguimiento/.test(txt('.fest')));
  abre('V3');
  T('lesión antigua de alta: se lee su alta en la cronología (sin haber escrito nada)', qa('.fest').length == 1 && /Alta/.test(txt('.fest')) && !('estados' in L('V3')));
  abre('V5');
  T('lesión en baja sin cambios: ninguna fila de estado', qa('.fest').length == 0);

  // ============ Varios cambios el mismo día: se enseña solo cómo termina el día ============
  ev(`(()=>{const c=cc();c.cases.push({id:'V6',name:'Gemelo (despistes)',status:'Seguimiento',opened:'${dia(10)}',dx:'',type:'',act:'',contact:'',moment:'',zones:[],entries:[],
    estados:${J([fila('m1', '', 'Activa', dia(10)), fila('m2', 'Activa', 'Seguimiento', dia(6)), fila('m3', 'Seguimiento', 'Activa', dia(6)), fila('m4', 'Activa', 'Seguimiento', dia(6)),
      fila('m5', 'Seguimiento', 'Activa', dia(3)), fila('m6', 'Activa', 'Seguimiento', dia(3))])}});save();render()})()`);
  const hist6 = J(L('V6').estados);
  abre('V6');
  T('varios cambios el mismo día: sale UNO solo con el estado en el que termina el día (día 6: tres cambios seguidos, sale Baja → En seguimiento; día 3: va y vuelve, no sale nada)', qa('.fest').length == 1 && /Pasó a En seguimiento/.test(txt('.fest')) && /desde Baja/.test(txt('.fest')));
  T('en la línea de tiempo también hay un solo anillo por día con cambio neto', qa('.ftlb .ftde').length == 1);
  T('el historial guardado conserva TODOS los cambios y los días de cada estado no cambian', J(L('V6').estados) == hist6 && L('V6').estados.length == 6 && (() => { const r = ev(`lesDur(cc().cases.find(f=>f.id=='V6'))`); return r.baja == 4 && r.seg == 6 && r.crono == 10 })());
  ev(`(()=>{const f=cc().cases.find(x=>x.id=='V6');f.estados=${J([fila('n1', '', 'Activa', dia(10)), fila('n2', 'Activa', 'Seguimiento', dia(4)), fila('n3', 'Seguimiento', 'Activa', dia(4))])};f.status='Activa';save();render()})()`);
  abre('V6');
  T('si en un día te equivocas y lo deshaces (Baja → Seguimiento → Baja), no sale ningún cambio ni anillo', qa('.fest').length == 0 && qa('.ftlb .ftde').length == 0 && !/Cambio de estado/.test(txt('.ftlg')));
  ev(`(()=>{const f=cc().cases.find(x=>x.id=='V6');f.estados=${J([fila('p1', '', 'Seguimiento', dia(2)), fila('p2', 'Seguimiento', 'Activa', dia(2))])};f.status='Activa';f.opened='${dia(2)}';save();render()})()`);
  abre('V6');
  T('una lesión creada y cambiada el mismo día se enseña con el estado en que acaba (nace en Baja: nada que contar)', qa('.fest').length == 0);

  // ============ Línea de tiempo ============
  abre('V1');
  T('línea de tiempo: un anillo del color del estado por cada cambio, distinto de anotaciones y tests', qa('.ftlb .ftde').length == 3 && qa('.ftlb .ftd:not(.ftde)').length == 2);
  T('la leyenda explica el anillo («Cambio de estado»)', /Cambio de estado/.test(txt('.ftlg')));
  T('conserva el deslizamiento lateral de siempre (contenedor .ftls y ancho mínimo)', !!q('.ftls') && /min-width/.test(q('.ftlb').getAttribute('style')));
  abre('V5');
  T('sin cambios de estado no hay anillos ni leyenda', qa('.ftlb .ftde').length == 0 && !/Cambio de estado/.test(txt('.ftlg')));

  // ============ Solo se consulta: nada se escribe al mirar ============
  ev('render();render()'); abre('V1'); abre('V3'); abre('V4');
  T('mirar cualquier lesión (cabecera, cronología, línea de tiempo) no escribe nada en los datos', J(L('V4').estados) == J([fila('i1', '', 'Seguimiento', dia(3))]) && !('estados' in L('V3')) && J(L('V1').estados.length) == 4);

  // ============ Crear ============
  tab('cli'); clk('#plist [data-a=selc][data-id=kv]'); clk('[data-a=ptab][data-v=cli]'); clk('[data-a=pnl]');
  T('«Nueva lesión»: selector «Estado» con Baja (por defecto), En seguimiento y Alta', [...d.querySelectorAll('#fns option')].map(o => o.value + ':' + o.textContent).join() == 'Activa:Baja,Seguimiento:En seguimiento,Alta:Alta' && q('#fns').value == 'Activa');
  set('#fns', 'Seguimiento');
  clk('[data-a=fnewx]'); clk('[data-a=pnl]');
  T('el borrador se vacía al cancelar (vuelve a Baja)', q('#fns').value == 'Activa');
  set('#fn', 'Lesión A'); set('#fns', 'Seguimiento'); clk('[data-a=fnew]');
  const A = S().clients.find(c => c.id == 'kv').cases.find(f => f.name == 'Lesión A');
  T('crear en seguimiento: queda en seguimiento, con su fila de inicio y abierta', A.status == 'Seguimiento' && A.estados.length == 1 && A.estados[0].a == 'Seguimiento' && A.estados[0].de === '' && !A.closed && txt('.fhero .fst') == 'En seguimiento');
  clk('[data-a=fback]'); clk('[data-a=pnl]'); set('#fn', 'Lesión B'); clk('[data-a=fnew]');
  const B = S().clients.find(c => c.id == 'kv').cases.find(f => f.name == 'Lesión B');
  T('crear sin tocar el selector: Baja, como siempre', B.status == 'Activa' && B.estados[0].a == 'Activa');
  clk('[data-a=fback]'); clk('[data-a=pnl]'); set('#fn', 'Lesión C'); set('#fns', 'Alta'); clk('[data-a=fnew]');
  const C = S().clients.find(c => c.id == 'kv').cases.find(f => f.name == 'Lesión C');
  T('crear ya de alta: alta el mismo día del inicio (0 días) y el estado se ve como Alta', C.status == 'Alta' && C.closed == C.opened && txt('.fhero .fst') == 'Alta' && /0 d de proceso/.test(txt('.fdur')));

  // ============ Hoy ============
  tab('hoy');
  const grupos = qa('#app h3').map(h => h.textContent.replace(/\s+/g, ' ').trim());
  const gi = n => grupos.findIndex(x => x.startsWith(n));
  T('Hoy: dos grupos «En baja» y «En seguimiento» con su número, y ya no «Lesiones activas»', gi('En baja') >= 0 && gi('En seguimiento') >= 0 && !grupos.some(x => /Lesiones activas/.test(x)));
  const nBaja = qa('#app [data-a=fgo2]').filter(e => ['V2', 'B'].includes(e.dataset.id) || true).length;
  const H3 = n => { const h = qa('#app h3').find(x => x.textContent.trim().startsWith(n)); const l = h && h.nextElementSibling; return l && l.classList.contains('lst') ? [...l.querySelectorAll('[data-a=fgo2]')].map(e => e.dataset.id) : [] };
  const idBaja = ['f1', L('V2').id, L('V5').id, L('V6').id, B.id], idSeg = [L('V1').id, L('V4').id, A.id];   // f1 = lesión en baja de los datos de demostración
  T('Hoy: en baja salen solo las lesiones en baja y en seguimiento solo las de seguimiento (las de alta, en ninguno)', J(H3('En baja').sort()) == J(idBaja.sort()) && J(H3('En seguimiento').sort()) == J(idSeg.sort()) && !qa('#app [data-a=fgo2]').some(e => [L('V3').id, C.id].includes(e.dataset.id)));
  T('Hoy: los números de los títulos coinciden con las filas', /\(5\)/.test(grupos[gi('En baja')]) && /\(3\)/.test(grupos[gi('En seguimiento')]));
  T('ambos grupos tienen la misma estructura de fila (nombre de lesión, paciente, días y flecha)', qa('#app [data-a=fgo2]').every(e => e.querySelector('.t b') && e.querySelector('.t .mut') && e.querySelector('.tag') && e.querySelector('.chev')));
  T('cada fila abre su lesión (acceso directo)', (() => { clk(`#app [data-a=fgo2][data-id=${L('V1').id}]`); return /Esguince tobillo/.test(txt('.lestit')) })());
  tab('hoy');
  // grupo vacío: dar de alta todas las de seguimiento
  ev(`cc().cases.filter(f=>f.status=='Seguimiento').forEach(f=>lesCambia(f,'Alta'));save();render()`); tab('hoy');
  T('un grupo sin lesiones se enseña igual, con su texto («No hay lesiones en seguimiento.») y (0)', /En seguimiento \(0\)/.test(qa('#app h3').map(h => h.textContent).join('|')) && /No hay lesiones en seguimiento/.test(txt('#app')));

  // ============ Datos intactos ============
  T('anotaciones, zonas, color por zona y datos de V1 intactos tras todo lo anterior', (() => { const o = JSON.parse(antes).cases.find(f => f.id == 'V1'), n = L('V1'); return J(o.entries) == J(n.entries) && J(o.zones) == J(n.zones) && J(o.zlv) == J(n.zlv) && o.dx == n.dx })());
  T('sin errores de JavaScript', errs.length == 0, errs.join(' | '));
});
