// Ejercicios favoritos (PR 2 de «Ejercicio», 21/12/2026): estrella en la Biblioteca y en el selector, filtro, persistencia, copia de seguridad,
// ejercicios propios borrados y sincronización entre dispositivos (altas independientes, quitar con lápida, sin conflictos). Datos FICTICIOS.
const { IDBFactory } = require('fake-indexeddb');
const { open } = require('./lib.js');
const idb = new IDBFactory();
const H = open({ idb });
H.run(async ({ w, d, clk, set, tab, T, S, flush }) => {
  const ev = c => w.eval(c), J = JSON.stringify;
  const ids = ev('all().slice(0,8).map(e=>e.id)'), LIB0 = ev('JSON.stringify(all().filter(e=>e.id[0]!="c").map(e=>[e.id,e.n,e.g]))');
  const fav = () => ev('(st.fav||[]).slice()');

  // ---- Biblioteca: estrella ----
  tab('lib');
  T('cada tarjeta de la Biblioteca tiene su estrella y empieza sin marcar', d.querySelectorAll('#list .card.ex .favb').length > 0 && d.querySelectorAll('#list .favb.on').length == 0 && !ev('Array.isArray(st.fav)&&st.fav.length'));
  const n0 = ev('st.routines.length'), items0 = J(ev('st.routines.map(r=>r.items.length)'));
  clk(`#list .favb[data-id="${ids[0]}"]`);
  T('marcar un favorito lo guarda en st.fav sin añadirlo a ninguna rutina ni seleccionarlo', J(fav()) == J([ids[0]]) && ev('st.routines.length') == n0 && J(ev('st.routines.map(r=>r.items.length)')) == items0);
  T('la estrella cambia de estado (aria-pressed y clase) sin repintar la lista', d.querySelector(`#list .favb[data-id="${ids[0]}"]`).classList.contains('on') && d.querySelector(`#list .favb[data-id="${ids[0]}"]`).getAttribute('aria-pressed') == 'true');
  clk(`#list .favb[data-id="${ids[1]}"]`); clk(`#list .favb[data-id="${ids[2]}"]`);
  clk(`#list .favb[data-id="${ids[1]}"]`);
  T('desmarcar lo quita (y los demás siguen)', J(fav()) == J([ids[0], ids[2]]));
  clk('[data-a=favf]');
  T('filtro «Favoritos» de la Biblioteca: solo salen los marcados', d.querySelectorAll('#list .card.ex').length == 2 && [...d.querySelectorAll('#list .card.ex .favb')].every(b => b.classList.contains('on')) && d.querySelector('[data-a=favf]').getAttribute('aria-pressed') == 'true');
  clk(`#list .favb[data-id="${ids[2]}"]`);
  T('con el filtro activo, desmarcar un favorito lo saca de la lista', d.querySelectorAll('#list .card.ex').length == 1);
  clk(`#list .favb[data-id="${ids[0]}"]`);
  T('sin favoritos el filtro explica qué hacer', /Aún no has marcado ningún favorito/.test(d.querySelector('#list').textContent));
  clk('[data-a=favf]');
  T('quitar el filtro vuelve a mostrar la Biblioteca completa', d.querySelectorAll('#list .card.ex').length > 10);
  T('la Biblioteca conserva sus funciones (crear, editar, importar)', !!d.querySelector('[data-a=addex]') && !!d.querySelector('[data-a=edit]') && !!d.querySelector('[data-a=bulk]'));

  // ---- No se tocan los datos de la biblioteca ni los ajustes de ejercicios ----
  clk(`#list .favb[data-id="${ids[3]}"]`); clk(`#list .favb[data-id="${ids[4]}"]`);
  T('los datos originales de la biblioteca no cambian y no se crean ajustes (st.ov)', ev('JSON.stringify(all().filter(e=>e.id[0]!="c").map(e=>[e.id,e.n,e.g]))') == LIB0 && !Object.keys(S().ov).length && !S().custom.length);

  // ---- Persistencia: un registro independiente por favorito ----
  await flush();
  const claves = ev('[...Datos._idx().keys()].filter(k=>k.startsWith("favorito/")).sort()');
  T('un registro «favorito» por ejercicio favorito (id = id del ejercicio)', J(claves) == J([ids[3], ids[4]].sort().map(x => 'favorito/' + x)));
  T('«favorito» no genera conflictos ni registros retenidos', !S().conflicts.length);
  { const h = open({ idb, seed: false }); await h.ready();
    T('recargar: los favoritos vuelven (y los ejercicios de la biblioteca siguen igual)', J(h.S().fav.slice().sort()) == J([ids[3], ids[4]].sort()));
    h.close(); }

  // ---- Copia de seguridad: exportar / importar ----
  const copia = ev('JSON.stringify(st)');
  T('exportar incluye los favoritos', J(JSON.parse(copia).fav.slice().sort()) == J([ids[3], ids[4]].sort()));
  const sin = JSON.parse(copia); delete sin.fav;
  tab('dat'); d.querySelector('#bk').value = J(sin); clk('[data-a=imp]'); await flush();
  T('importar una copia ANTERIOR (sin favoritos) no falla y sustituye todo (los favoritos desaparecen con lápida)', ev('favLista().length') == 0 && ev('Datos._idx().get("favorito/' + ids[3] + '").deletedAt') > 0);
  d.querySelector('#bk').value = copia; clk('[data-a=imp]'); await flush();
  T('importar una copia con favoritos los restaura', J(fav().slice().sort()) == J([ids[3], ids[4]].sort()) && !ev('Datos._idx().get("favorito/' + ids[3] + '").deletedAt'));

  // ---- Ejercicios propios: borrar uno que era favorito ----
  ev(`st.custom.push({id:'cprop1',g:'Piernas',n:'Ejercicio propio de prueba',e:'',a:[]});save()`); ev('_all=null');
  ev(`favPon('cprop1',true);save()`); await flush();
  T('un ejercicio propio puede ser favorito y aparece en la vista de favoritos', ev('favLista().includes("cprop1")'));
  tab('lib'); ev(`ed=null;fq='propio de prueba';lim=60`); ev('list()');
  clk('[data-a=delex][data-id=cprop1]'); await flush(); ev(`fq='';render()`);
  T('borrar un ejercicio propio favorito lo quita también de favoritos (sin huérfanos) y deja lápida', !fav().includes('cprop1') && ev('!!Datos._idx().get("favorito/cprop1").deletedAt'));
  ev(`st.fav.push('noexiste_x');save()`);
  T('un favorito de un ejercicio que no existe no se muestra ni se cuenta, pero tampoco se borra solo', !ev('favLista().includes("noexiste_x")') && fav().includes('noexiste_x'));
  ev(`favPon('noexiste_x',false);save()`);

  // ---- Sincronización entre dos dispositivos (registros reales de la capa de datos) ----
  const A = open({ idb: new IDBFactory() }), B = open({ idb: new IDBFactory(), seed: false });
  await A.ready(); await B.ready();
  const regs = async X => JSON.parse(JSON.stringify(await X.w.eval('Datos.registros(0)')));
  const pasa = async (de, a) => { const r = await regs(de); a.w.eval(`Datos.fusionar(st,${J(r)})`); await a.flush(); };
  const FA = () => (A.S().fav || []).slice().sort(), FB = () => (B.S().fav || []).slice().sort(), SRT = a => a.slice().sort();
  const X = ids[0], Y = ids[1], Z = ids[2], P = ids[5], Q = ids[6];
  A.w.eval(`favPon(${J(X)},true);favPon(${J(Y)},true);save()`); await A.flush();
  await pasa(A, B);
  T('sync: los favoritos de un dispositivo llegan al otro', J(FB()) == J(SRT([X, Y])));
  B.w.eval(`favPon(${J(Z)},true);save()`); await B.flush();
  await pasa(B, A);
  T('sync: favoritos distintos marcados en dispositivos distintos se SUMAN', J(FA()) == J(SRT([X, Y, Z])));
  A.w.eval(`favPon(${J(X)},false);save()`); await A.flush(); await pasa(A, B);
  T('sync: quitar un favorito se propaga (lápida) y no se pierden los demás', J(FB()) == J(SRT([Y, Z])) && B.w.eval(`!!Datos._idx().get("favorito/${X}").deletedAt`));
  A.w.eval(`favPon(${J(P)},true);save()`); B.w.eval(`favPon(${J(Q)},true);save()`); await A.flush(); await B.flush();
  await pasa(A, B); await pasa(B, A);
  T('sync: altas independientes a la vez en los dos dispositivos se conservan en ambos', J(FA()) == J(SRT([Y, Z, P, Q])) && J(FB()) == J(SRT([Y, Z, P, Q])));
  B.w.eval(`favPon(${J(X)},true);save()`); await B.flush(); await pasa(B, A);
  T('sync: volver a marcar un favorito quitado antes lo recupera', FA().includes(X) && FB().includes(X));
  T('sync: nunca hay conflictos con favoritos', !A.S().conflicts.length && !B.S().conflicts.length);
  // El mismo favorito marcado a la vez en los dos dispositivos: un solo favorito
  A.w.eval(`favPon(${J(ids[7])},true);save()`); B.w.eval(`favPon(${J(ids[7])},true);save()`); await A.flush(); await B.flush();
  await pasa(A, B); await pasa(B, A);
  T('sync: el mismo favorito marcado a la vez en los dos dispositivos no se duplica ni da conflicto', FA().filter(x => x == ids[7]).length == 1 && FB().filter(x => x == ids[7]).length == 1 && !A.S().conflicts.length && !B.S().conflicts.length);
  // Un dispositivo con la versión anterior no reconoce el tipo «favorito»: conserva sus registros sin borrarlos (se simula con el código de 00-datos.js sin favoritos)
  { const r = await regs(A);
    const viejo = (f, t) => f == 'js/00-datos.js' ? t.replace("'conflicts','fav']", "'conflicts']").split('\n').filter(l => !/favorito/.test(l) || /^\s*\/\//.test(l)).join('\n') : t;
    const C = open({ idb: new IDBFactory(), seed: false, js: viejo }); await C.ready();
    T('(simulación) el código antiguo no conoce el tipo «favorito»', !C.w.eval('Datos.aplanar({fav:["x"],clients:[],routines:[],groups:[],custom:[],ov:{},week:{}}).has("favorito/x")'));
    C.w.eval(`Datos.fusionar(st,${J(r)})`); await C.flush(); C.w.eval('save()'); await C.flush();
    const vivos = () => C.w.eval('[...Datos._idx().entries()].filter(([k,p])=>k.startsWith("favorito/")&&!p.deletedAt).length');
    T('dispositivo antiguo: no usa los favoritos pero conserva sus registros sin borrarlos aunque guarde', vivos() >= 4);
    C.close(); }
  A.close(); B.close();
});
