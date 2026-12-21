// Sincronización: varios "dispositivos" (ventanas jsdom con su propia IndexedDB) contra una nube simulada de Google Drive.
// Usa el proveedor REAL (js/13-drive.js) y el motor real (js/12-sync.js); solo se simulan Google y la red. Datos ficticios.
const { IDBFactory } = require('fake-indexeddb');
const { open } = require('./lib.js');
const canon = o => Array.isArray(o) ? o.map(canon) : (o && typeof o == 'object') ? Object.fromEntries(Object.keys(o).sort().map(k => [k, canon(o[k])])) : o;
const norm = st => JSON.stringify(canon({ clients: st.clients.map(c => Object.assign({ plans: [], weeks: [], cases: [] }, c, { cases: (c.cases || []).map(f => Object.assign({ entries: [] }, f)) })), routines: st.routines, groups: st.groups, custom: st.custom, ov: st.ov, week: st.week }));
const CID = '123-abc.apps.googleusercontent.com';

// ---- Nube simulada: Drive (carpeta oculta) + token de Google ----
function crearNube() {
  const N = { files: new Map(), nid: 1, ver: 1, lecturas: 0, escrituras: 0, sinRed: false, caducado: false, limite: 0, llamadas: [] };
  N.fetch = async (url, op = {}) => {
    N.llamadas.push([op.method || 'GET', url]);
    if (N.sinRed) throw new TypeError('Failed to fetch');
    const h = op.headers || {};
    if (N.caducado || h.Authorization !== 'Bearer TOK') return { ok: false, status: 401, text: async () => 'sin permiso' };
    if (N.limite > 0) { N.limite--; return { ok: false, status: 429, text: async () => 'rateLimitExceeded' }; }
    const u = new URL(url), R = (o, s = 200) => ({ ok: s < 300, status: s, json: async () => o, text: async () => JSON.stringify(o) });
    const meta = f => ({ id: f.id, name: f.name, version: String(f.v), modifiedTime: 'T' + f.v });
    const m = (op.method || 'GET');
    if (u.pathname == '/drive/v3/files' && m == 'GET') {
      if (u.searchParams.get('spaces') != 'appDataFolder') return R({}, 400);
      const q = u.searchParams.get('q') || '', c = q.match(/name contains '([^']+)'/);
      return R({ files: [...N.files.values()].filter(f => !c || f.name.includes(c[1])).map(meta) });
    }
    if (u.pathname == '/upload/drive/v3/files' && m == 'POST') {
      const b = /boundary=(.+)$/.exec(h['Content-Type'])[1], partes = op.body.split('--' + b).filter(p => p.trim() && p.trim() != '--');
      const md = JSON.parse(partes[0].split('\r\n\r\n')[1].trim()), cont = partes[1].split('\r\n\r\n')[1].replace(/\r\n$/, '');
      if (!md.parents || md.parents[0] != 'appDataFolder') return R({}, 400);
      const f = { id: 'f' + N.nid++, name: md.name, body: cont, v: N.ver++ }; N.files.set(f.id, f); N.escrituras++; return R(meta(f));
    }
    const mm = u.pathname.match(/^\/(upload\/)?drive\/v3\/files\/(\w+)$/);
    if (mm) {
      const f = N.files.get(mm[2]); if (!f) return R({}, 404);
      if (m == 'PATCH') { f.body = op.body; f.v = N.ver++; N.escrituras++; return R(meta(f)); }
      if (u.searchParams.get('alt') == 'media') { N.lecturas++; return R(JSON.parse(f.body)); }
    }
    return R({}, 404);
  };
  N.poner = (nombre, doc) => { const f = { id: 'f' + N.nid++, name: nombre, body: JSON.stringify(doc), v: N.ver++ }; N.files.set(f.id, f); return f; };
  N.quitar = id => N.files.delete(id);
  N.instalar = w => {
    w.fetch = N.fetch;
    w.google = { accounts: { oauth2: {
      initTokenClient: c => ({ requestAccessToken: () => setTimeout(() => c.callback({ access_token: 'TOK', expires_in: '3599' }), 5) }),
      hasGrantedAllScopes: () => true, revoke: (t, cb) => cb && cb() } } };
  };
  return N;
}

(async () => {
  const H0 = open({ seed: false, wait: 1 }), { T } = H0;
  const nube = crearNube();
  // Un "dispositivo": ventana con su base de datos; ya conectado a Google (permiso vigente) y con la sincronización activada.
  const disp = (idb, o) => open(Object.assign({ idb, wait: 400, seed: false, before: w => nube.instalar(w),
    ls: { plan_cid: CID, plan_sync_on: '1', plan_tok: JSON.stringify({ t: 'TOK', e: Date.now() + 3600e3 }) } }, o || {}));
  const sync = async D => { await D.w.eval('Sync.ahora()'); await D.flush(); };
  const est = D => D.w.eval('Sync.estado()');
  const pend = D => D.Datos.pendientes();
  const edit = async (D, js) => { D.w.eval(js); await D.flush(); };
  const pausa = ms => new Promise(r => setTimeout(r, ms));
  const C0 = D => D.S().clients[0];

  // 1. Primer dispositivo (con datos) sube todo
  const idbA = new IDBFactory(); let A = disp(idbA, { seed: true }); await A.ready();
  await sync(A);
  T('A: estado "ok" tras sincronizar', est(A).estado == 'ok' && est(A).ultima > 0);
  T('A: se crea su archivo en la nube', nube.files.size == 1 && [...nube.files.values()][0].name == 'fisio-os--' + A.Datos.id() + '.json');
  const docA = JSON.parse([...nube.files.values()][0].body);
  T('A: el archivo tiene formato, esquema y registros', docA.formato == 'fisio-os-sync' && docA.esquema == 2 && docA.dispositivo == A.Datos.id() && docA.registros.length == A.Datos.aplanar(A.S()).size);
  T('A: el archivo no contiene marcas internas (pend)', docA.registros.every(r => !('pend' in r) && r.vv && r.k));
  T('A: nada pendiente tras subir', pend(A) == 0);
  const esc0 = nube.escrituras; await sync(A);
  T('A: sin cambios no vuelve a subir', nube.escrituras == esc0);

  // 2. Dispositivo nuevo (vacío) recupera todo desde la nube
  const idbB = new IDBFactory(); let B = disp(idbB); await B.ready();
  T('B: al abrir la app se sincroniza sola y recupera los datos (sin tocar nada)', B.S().clients.length == 3 && est(B).estado == 'ok');
  await sync(B);
  T('B: recupera exactamente los datos de A', norm(B.S()) == norm(A.S()) && B.S().clients.length == 3);
  T('B: sin errores de JavaScript', B.errs.length == 0);
  T('B: nada pendiente tras recuperar (salvo lo que sube de su archivo)', pend(B) == 0);
  T('B: tiene su propio archivo', nube.files.size == 2);
  T('B: la pantalla se repintó con los pacientes', (B.tab('hoy'), B.d.body.textContent.length > 0));
  const lec0 = nube.lecturas; await sync(B);
  T('B: no vuelve a descargar un archivo que no ha cambiado', nube.lecturas == lec0);

  // 3. Un cambio en A llega a B (solo ese registro)
  const idCaso = C0(A).cases[0].id;
  await edit(A, "st.clients[0].cases[0].entries.push({id:uid('n'),n:9,date:'2026-11-20',type:'Nota',text:'desde A',pain:'1',meas:[]});save()");
  T('A: 1 cambio pendiente tras editar', pend(A) == 1);
  await sync(A); T('A: 0 pendientes tras subir', pend(A) == 0);
  await sync(B);
  T('B: recibe la anotación de A', C0(B).cases[0].entries.some(e => e.text == 'desde A') && est(B).res.nuevos == 1);
  T('A y B iguales', norm(A.S()) == norm(B.S()));

  // 4. Un borrado en B llega a A (lápida)
  await edit(B, "st.clients[0].cases[0].entries=st.clients[0].cases[0].entries.filter(e=>e.text!='desde A');save()");
  await sync(B); await sync(A);
  T('A: ve el borrado de B', !C0(A).cases[0].entries.some(e => e.text == 'desde A'));
  T('A y B iguales tras el borrado', norm(A.S()) == norm(B.S()));

  // 5. Sin conexión: se sigue trabajando; al volver se envía
  nube.sinRed = true;
  await edit(A, "st.clients[0].notes='nota sin conexión';save()");
  await sync(A);
  T('sin red: estado "sin-conexion"', est(A).estado == 'sin-conexion' && /Sin conexión/.test(est(A).texto));
  T('sin red: el cambio sigue pendiente y en memoria', pend(A) == 1 && C0(A).notes == 'nota sin conexión');
  await edit(A, "st.clients[0].notes='nota sin conexión 2';save()");
  A.close();
  let A2 = disp(idbA); await A2.ready();   // se cierra y se reabre la app todavía sin red
  T('sin red: tras reabrir, la nota y lo pendiente se conservan', C0(A2).notes == 'nota sin conexión 2' && pend(A2) == 1);
  A = A2;
  nube.sinRed = false; await sync(A);
  T('red vuelve: estado ok y 0 pendientes', est(A).estado == 'ok' && pend(A) == 0);
  await sync(B);
  T('red vuelve: B recibe la nota', C0(B).notes == 'nota sin conexión 2');

  // 6. Permiso caducado: la app sigue funcionando en local y se avisa; reconectar lo arregla
  nube.caducado = true;
  await edit(A, "st.clients[0].notes='con permiso caducado';save()");
  await sync(A);
  T('permiso caducado: estado "sin-permiso"', est(A).estado == 'sin-permiso' && !A.w.localStorage.getItem('plan_tok'));
  { const ii = A.w.eval('Sync.indicador()'); T('indicador: permiso caducado → ✗ roja y pide atención', ii.k == 'err' && ii.aten && /reconectar/i.test(ii.texto)); }
  T('permiso caducado: la app sigue guardando en local', pend(A) == 1 && C0(A).notes == 'con permiso caducado');
  A.tab('hoy');
  T('permiso caducado: ya no hay tarjeta de aviso en la pantalla', !A.d.getElementById('syncb') && !A.d.querySelector('#app [data-a=syconn]'));
  T('permiso caducado: globito rojo en «Más» y en Ajustes', A.d.querySelector('#tabbar [data-a=mas]').classList.contains('av') && A.d.querySelector('#nav .nv-foot button[data-k=dat]').classList.contains('av'));
  A.tab('dat');
  T('permiso caducado: la pantalla Datos lo explica y muestra pendientes', /Falta el permiso/.test(A.d.getElementById('sy-est').textContent) && /1 cambio sin enviar/.test(A.d.getElementById('sy-pend').textContent));
  nube.caducado = false;
  A.clk('[data-a=syconn]'); await pausa(120); await A.flush();
  { const ii = A.w.eval('Sync.indicador()'); T('indicador: sincronizado → ✓ verde', ii.k == 'ok' && ii.texto == 'Sincronizado' && !ii.aten); }
  T('reconectar: vuelve a sincronizar y envía lo pendiente', est(A).estado == 'ok' && pend(A) == 0);
  await sync(B); T('reconectar: B recibe el cambio', C0(B).notes == 'con permiso caducado');

  // 7. Conflicto real: se edita lo mismo en A y en B sin sincronizar entre medias
  await edit(A, "st.clients[0].notes='versión de A';save()");
  await pausa(8);
  await edit(B, "st.clients[0].notes='versión de B';save()");
  await sync(B);   // B sube primero
  await sync(A);   // A descarga: su versión (más antigua) pierde, pero se guarda
  const cfA = A.S().conflicts;
  T('conflicto: A conserva la versión más reciente (B)', C0(A).notes == 'versión de B');
  T('conflicto: la versión perdedora queda guardada', cfA.length == 1 && cfA[0].kind == 'client' && cfA[0].data.notes == 'versión de A');
  T('conflicto: se avisa en pantalla', est(A).res.conflictos == 1 && (A.tab('hoy'), A.d.querySelector('#tabbar [data-a=mas]').classList.contains('av') && /conflicto/.test(A.w.eval('Sync.indicador().texto'))));
  await sync(A); await sync(B);
  T('conflicto: B llega al mismo estado y ve el mismo conflicto', norm(A.S()) == norm(B.S()) && B.S().conflicts.length == 1 && B.S().conflicts[0].id == cfA[0].id);
  const e1 = nube.escrituras; await sync(A); await sync(B); await sync(A);
  T('conflicto: no se queda discutiendo (sin más escrituras)', nube.escrituras == e1 && pend(A) == 0 && pend(B) == 0);

  // 8. Usar la versión guardada intercambia las dos (no se pierde ninguna) y se sincroniza
  A.tab('dat');
  T('conflicto: la pantalla Datos lo lista', /Conflictos por revisar \(1\)/.test(A.d.body.textContent) && /versión de A/.test(A.d.body.textContent));
  A.clk('[data-a=sycuse]'); await A.flush();
  T('usar versión: A vuelve a "versión de A" y guarda la otra', C0(A).notes == 'versión de A' && A.S().conflicts[0].data.notes == 'versión de B');
  await sync(A); await sync(B);
  T('usar versión: B recibe el cambio', C0(B).notes == 'versión de A' && B.S().conflicts[0].data.notes == 'versión de B');
  A.tab('dat'); A.clk('[data-a=sycdel]');
  T('descartar: pide confirmación', A.S().conflicts.length == 1 && /Confirmar/.test(A.d.body.textContent));
  A.clk('[data-a=sycdel]'); await A.flush();
  T('descartar: se quita', A.S().conflicts.length == 0);
  await sync(A); await sync(B);
  T('descartar: se quita también en B', B.S().conflicts.length == 0 && norm(A.S()) == norm(B.S()));

  // 9. Los dos dispositivos resuelven por su cuenta el mismo conflicto y llegan exactamente al mismo resultado
  await edit(A, "st.clients[1].notes='A decide';save()"); await pausa(8);
  await edit(B, "st.clients[1].notes='B decide';save()");
  const rA = JSON.parse(JSON.stringify(A.Datos.exportar())), rB = JSON.parse(JSON.stringify(B.Datos.exportar()));
  A.w.eval('Datos.fusionar(st,' + JSON.stringify(rB) + ')'); B.w.eval('Datos.fusionar(st,' + JSON.stringify(rA) + ')');
  await A.flush(); await B.flush();
  const kc = D => D.Datos.exportar().find(r => r.k == 'client/' + D.S().clients[1].id);
  T('resolución independiente: mismo texto ganador', C1txt(A) == 'B decide' && C1txt(B) == 'B decide');
  function C1txt(D) { return D.S().clients[1].notes; }
  T('resolución independiente: misma versión y mismo conflicto en los dos', JSON.stringify(canon(kc(A).vv)) == JSON.stringify(canon(kc(B).vv)) && A.S().conflicts.length == 1 && B.S().conflicts.length == 1 && A.S().conflicts[0].id == B.S().conflicts[0].id);
  await sync(A); await sync(B); await sync(A);
  T('resolución independiente: convergen sin más conflictos', norm(A.S()) == norm(B.S()) && A.S().conflicts.length == 1 && B.S().conflicts.length == 1 && pend(A) == 0 && pend(B) == 0);

  // 10. Editado en un sitio y borrado en otro: se conserva lo editado
  await edit(A, "st.clients[0].cases[0].entries.push({id:'nBorra',n:5,date:'2026-11-21',type:'Nota',text:'original',pain:'0',meas:[]});save()");
  await sync(A); await sync(B);
  await edit(A, "st.clients[0].cases[0].entries.find(e=>e.id=='nBorra').text='editada en A';save()"); await pausa(8);
  await edit(B, "{const f=st.clients[0].cases[0];f.entries=f.entries.filter(e=>e.id!='nBorra')};save()");
  await sync(B); await sync(A); await sync(B);
  T('editar vs borrar: la anotación sobrevive con la edición', C0(A).cases[0].entries.some(e => e.id == 'nBorra' && e.text == 'editada en A') && C0(B).cases[0].entries.some(e => e.id == 'nBorra' && e.text == 'editada en A'));

  // 11. Reloj atrasado en un dispositivo: lo que edita sigue contando como "más nuevo" que lo que ya vio
  await sync(A); await sync(B);
  const visto = B.Datos.exportar().reduce((m, r) => Math.max(m, r.updatedAt), 0);
  B.w.Date.now = () => 1000;
  await edit(B, "st.clients[2].notes='reloj atrasado';save()");
  const rr = B.Datos.exportar().find(r => r.k == 'client/' + B.S().clients[2].id);
  T('reloj atrasado: la edición sigue siendo posterior a lo ya visto', rr.updatedAt > visto);
  B.w.Date.now = () => Date.now();
  await sync(B); await sync(A);
  T('reloj atrasado: A recibe el cambio', A.S().clients[2].notes == 'reloj atrasado');

  // 12. Dispositivo nuevo con la base de datos vacía (p. ej. app reinstalada): restaura TODO desde la nube
  const idbC = new IDBFactory(); let Cd = disp(idbC); await Cd.ready();
  await sync(Cd);
  T('restaurar: dispositivo nuevo recupera todo (incl. lo de A y B)', norm(Cd.S()) == norm(A.S()) && Cd.S().conflicts.length == A.S().conflicts.length && Cd.errs.length == 0);
  T('restaurar: lo restaurado se guarda en el dispositivo (sobrevive a cerrar y abrir)', (Cd.close(), true));
  Cd = disp(idbC); await Cd.ready();
  T('restaurar: tras reabrir sin red los datos siguen', (nube.sinRed = true, norm(Cd.S()) == norm(A.S())));
  nube.sinRed = false; Cd.close();

  // 13. Archivos extraños en la nube no estropean nada
  const antes = norm(A.S());
  const mal = nube.poner('fisio-os--zzz.json', { formato: 'otra-cosa' });
  await sync(A);
  T('archivo con otro formato: error claro y datos intactos', est(A).estado == 'error' && /formato/.test(est(A).texto) && norm(A.S()) == antes);
  nube.quitar(mal.id);
  const nueva = nube.poner('fisio-os--yyy.json', { formato: 'fisio-os-sync', esquema: 99, dispositivo: 'yyy', generado: '', registros: [] });
  await sync(A);
  T('archivo de una versión más nueva: se avisa y no se toca nada', est(A).estado == 'error' && /más nueva/.test(est(A).texto) && norm(A.S()) == antes);
  nube.quitar(nueva.id);
  const roto = nube.poner('fisio-os--xxx.json', { formato: 'fisio-os-sync', esquema: 2, dispositivo: 'xxx', generado: '', registros: [
    null, { k: 'client/mal', kind: 'client', id: 'otro' }, { k: 'client/sinversion', kind: 'client', id: 'sinversion', updatedAt: 1, data: { id: 'sinversion', name: 'x' } },
    { k: 'client/bueno', kind: 'client', id: 'bueno', parent: null, ord: 9, data: { id: 'bueno', name: 'Deportista nuevo', notes: '' }, updatedAt: Date.now(), deletedAt: null, vv: { xxx: 1 } }] });
  await sync(A);
  T('registros inválidos: se ignoran los malos y se aplica el bueno', est(A).estado == 'ok' && est(A).res.ignorados == 3 && A.S().clients.some(c => c.id == 'bueno'));
  nube.quitar(roto.id);

  // 14. Google limita (429): se reintenta y acaba bien
  A.w.eval('Drive.espera=1'); nube.limite = 2;
  await edit(A, "st.clients[0].notes='tras límite';save()"); await sync(A);
  T('límite de Google: reintenta y sincroniza', est(A).estado == 'ok' && pend(A) == 0);

  // 15. Desconectar: la app sigue con sus datos y deja de sincronizar
  A.tab('dat'); A.clk('[data-a=sydis]');
  T('desconectar: se desactiva, sin permiso guardado y con los datos intactos', !A.w.localStorage.getItem('plan_sync_on') && !A.w.localStorage.getItem('plan_tok') && est(A).estado == 'apagado' && A.S().clients.length >= 3);
  const ll = nube.llamadas.length; await edit(A, "st.clients[0].notes='sin nube';save()"); await sync(A);
  T('desconectado: no llama a Google', nube.llamadas.length == ll && C0(A).notes == 'sin nube');
  { const ii = A.w.eval('Sync.indicador()'); T('indicador: desconectado → neutro «Sin sincronizar»', ii.k == 'off' && !ii.aten); }
  T('desconectado: sin globito rojo', !A.d.querySelector('#tabbar [data-a=mas]').classList.contains('av'));

  // 16. Pantalla Datos sin configurar: pide el ID y lo valida; ningún token ni ID viaja en el código
  const idbD = new IDBFactory(); let Dv = open({ idb: idbD, wait: 300, seed: false, before: w => nube.instalar(w) }); await Dv.ready();
  Dv.tab('dat');
  T('sin configurar: la tarjeta pide el ID de cliente', /Sincronización entre dispositivos/.test(Dv.d.body.textContent) && !!Dv.d.getElementById('sycid') && !Dv.d.querySelector('#tabbar [data-a=mas]').classList.contains('av'));
  Dv.set('#sycid', 'esto no vale'); Dv.clk('[data-a=sycid]');
  T('ID mal formado: se rechaza', !Dv.w.localStorage.getItem('plan_cid'));
  Dv.set('#sycid', CID); Dv.clk('[data-a=sycid]');
  T('ID válido: se guarda en este dispositivo', Dv.w.localStorage.getItem('plan_cid') == CID && !!Dv.d.querySelector('[data-a=syconn]'));
  Dv.clk('[data-a=syconn]'); await pausa(120); await Dv.flush();
  T('conectar con Google: queda activada y sincronizada', Dv.w.localStorage.getItem('plan_sync_on') == '1' && est(Dv).estado == 'ok' && nube.files.size >= 2);
  T('el permiso pedido es solo la carpeta oculta', Dv.w.eval('Drive').conectado() && require('fs').readFileSync(require('path').join(__dirname, '..', 'js', '13-drive.js'), 'utf8').match(/https:\/\/www\.googleapis\.com\/auth\/[\w.]+/g).every(s => s.endsWith('/drive.appdata')));
  T('ningún dispositivo dio error de JavaScript', [A, B, Dv].every(D => D.errs.length == 0));
  const src = ['js/12-sync.js', 'js/13-drive.js', 'index.html'].map(f => require('fs').readFileSync(require('path').join(__dirname, '..', f), 'utf8')).join('\n');
  T('el código no incluye ID de cliente ni claves', !/\d{6,}-[\w]+\.apps\.googleusercontent\.com/.test(src) && !/AIza|GOCSPX|ya29\./.test(src));

  // 17. Simulación al azar: 3 dispositivos hacen cambios y sincronizan en desorden; al final todos tienen lo mismo
  let semilla = +process.env.SEMILLA || 12345; const rnd = n => { semilla = (semilla * 1103515245 + 12345) & 0x7fffffff; return semilla % n; };
  nube.sinRed = false;
  const idbX = new IDBFactory(), idbY = new IDBFactory(), idbZ = new IDBFactory();
  const X = disp(idbX), Y = disp(idbY), Z = disp(idbZ); await Promise.all([X.ready(), Y.ready(), Z.ready()]);
  await edit(X, "st.clients.push({id:'cx1',name:'Ficticio 1',notes:'',plans:[],weeks:[],cases:[{id:'fx1',name:'Lesión 1',status:'Activa',zones:[],entries:[]}]},{id:'cx2',name:'Ficticio 2',notes:'',plans:[],weeks:[],cases:[]});save()");
  await sync(X); await sync(Y); await sync(Z);
  // Color de las zonas del mapa corporal (clave opcional zlv de la lesión): viaja entre dispositivos y no rompe las zonas
  await edit(X, "{const f=st.clients[0].cases[0];f.zones=['rodilla-D','tobillo-D'];f.zlv={'rodilla-D':3};save()}"); await sync(X); await sync(Y);
  T('colores del mapa corporal: llegan a otro dispositivo junto con las zonas', JSON.stringify(Y.S().clients[0].cases[0].zlv) == '{"rodilla-D":3}' && JSON.stringify(Y.S().clients[0].cases[0].zones) == '["rodilla-D","tobillo-D"]');
  await edit(Y, "{const f=st.clients[0].cases[0];f.zlv['tobillo-D']=1;save()}"); await sync(Y); await sync(X);
  T('… y un cambio de color hecho allí vuelve al primero', JSON.stringify(X.S().clients[0].cases[0].zlv) == '{"rodilla-D":3,"tobillo-D":1}');
  // Dibujo propio de un ejercicio (clave opcional pz del override, v-28): viaja entre dispositivos y se dibuja allí
  await edit(X, "{st.ov.s33=Object.assign({},st.ov.s33,{pz:[[8,108,111,25,-3,-33.8,-64.5,90,0,5,0,0],[30,90,90,72,-12,5.6,-115.8,90,0,5,0,0]]});save()}"); await sync(X); await sync(Y);
  T('dibujo propio del editor: llega a otro dispositivo y allí se usa para dibujar', JSON.stringify(Y.S().ov.s33.pz) == JSON.stringify(X.S().ov.s33.pz) && Y.w.eval("arch(byId('s33'))") == 'pz');
  await edit(Y, "{const o=Object.assign({},st.ov.s33);delete o.pz;Object.keys(o).length?st.ov.s33=o:delete st.ov.s33;save()}"); await sync(Y); await sync(X);
  await edit(X, "{st.ov.s34=Object.assign({},st.ov.s34,{pz:[[0,-6,-6,6,6,-3,-3,3,3,0,0,1,1,0,0,0,7],[0,-90,-90,90,90,-3,-3,3,3,0,0,1,1,0,0,0,7]],pzv:'f'});save()}"); await sync(X); await sync(Y);
  T('dibujo propio frontal (pz + pzv): llega a otro dispositivo y allí se dibuja en vista frontal', Y.S().ov.s34.pzv == 'f' && Y.S().ov.s34.pz[0].length == 17 && Y.w.eval("arch(byId('s34'))") == 'pz' && Y.w.eval("pic(byId('s34'),96)").includes('<svg'));
  await edit(Y, "{delete st.ov.s34;save()}"); await sync(Y); await sync(X);
  await edit(X, "{const q=dzEsc('l',PO.bulgara[0]);st.ov.s34=Object.assign({},st.ov.s34,{pz:[q,q],pzo:[{k:'pol',x:86,y:14,r:4},{k:'cab',x:86,y:14,x2:60,y2:50,a:'h'}]});save()}"); await sync(X); await sync(Y);
  T('dibujo con cadera en la escena y objetos (pzo): llega a otro dispositivo y allí se dibuja con la polea y el cable', Y.S().ov.s34.pz[0].length == 13 && Y.S().ov.s34.pzo.length == 2 && Y.w.eval("pzoOk(byId('s34').pzo)") && /stroke-dasharray="3 2"/.test(Y.w.eval("pic(byId('s34'),96)")));
  await edit(Y, "{delete st.ov.s34;save()}"); await sync(Y); await sync(X);
  T('… y quitarlo allí lo quita también en el primero (vuelve el dibujo de serie)', X.S().ov.s33 === undefined && X.w.eval("arch(byId('s33'))") == 'bulgara');
  await sync(Z);
  const D3 = [X, Y, Z]; const conf0 = X.S().conflicts.length;
  for (let i = 0; i < 45; i++) {
    const D = D3[rnd(3)], op = rnd(6);
    if (op == 0) await edit(D, "st.clients[0].notes='n" + i + "';save()");
    else if (op == 1) await edit(D, "st.clients[1].notes='m" + i + "';save()");
    else if (op == 2) await edit(D, "st.clients[0].cases[0].entries.push({id:uid('n'),n:" + i + ",date:'2026-11-2" + (i % 9) + "',type:'Nota',text:'t" + i + "',pain:'1',meas:[]});save()");
    else if (op == 3) await edit(D, "{const e=st.clients[0].cases[0].entries;if(e.length)e[0].text='ed" + i + "'};save()");
    else if (op == 4) await edit(D, "{const e=st.clients[0].cases[0].entries;if(e.length)e.splice(e.length-1,1)};save()");
    else await sync(D);
    if (rnd(4) == 0) await pausa(2);
  }
  for (let r = 0; r < 3; r++) for (const D of D3) await sync(D);
  const e2 = nube.escrituras; for (const D of D3) await sync(D);
  T('azar: los 3 dispositivos acaban con los mismos datos', norm(X.S()) == norm(Y.S()) && norm(Y.S()) == norm(Z.S()));
  T('azar: los mismos conflictos', JSON.stringify(X.S().conflicts.map(c => c.id).sort()) == JSON.stringify(Y.S().conflicts.map(c => c.id).sort()) && JSON.stringify(Y.S().conflicts.map(c => c.id).sort()) == JSON.stringify(Z.S().conflicts.map(c => c.id).sort()));
  T('azar: nada pendiente y la nube está estable', D3.every(D => pend(D) == 0) && nube.escrituras == e2);
  T('azar: sin errores', D3.every(D => D.errs.length == 0));
  console.log('  (azar: ' + X.S().clients[0].cases[0].entries.length + ' anotaciones, ' + (X.S().conflicts.length - conf0) + ' conflictos nuevos conservados, ' + conf0 + ' de antes)');
  // Restaurar desde cero reproduce lo mismo
  const idbW = new IDBFactory(); const W = disp(idbW); await W.ready(); await sync(W);
  T('azar: un dispositivo nuevo restaura el mismo estado final', norm(W.S()) == norm(X.S()) && W.S().conflicts.length == X.S().conflicts.length);


  // 18. Importar una copia sustituye todo y esa sustitución llega a los demás dispositivos (decisión del usuario); exportar incluye todo
  const nube2 = crearNube(); const disp2 = (idb, o) => open(Object.assign({ idb, wait: 400, seed: false, before: w => nube2.instalar(w),
    ls: { plan_cid: CID, plan_sync_on: '1', plan_tok: JSON.stringify({ t: 'TOK', e: Date.now() + 3600e3 }) } }, o || {}));
  const P = disp2(new IDBFactory(), { seed: true }); await P.ready(); await sync(P);
  const Q = disp2(new IDBFactory()); await Q.ready(); await sync(Q);
  T('importar+sync: partimos de dos dispositivos iguales', norm(P.S()) == norm(Q.S()) && P.S().clients.length == 3);
  P.tab('dat'); P.clk('[data-a=exp]'); const copia = P.d.querySelector('#bk').value;
  await edit(P, "st.clients.splice(0,1);st.clients.push({id:'nuevoP',name:'Añadido después',notes:'',plans:[],weeks:[],cases:[]});save()");
  await sync(P); await sync(Q);
  T('importar+sync: el cambio posterior llega a Q', Q.S().clients.length == 3 && Q.S().clients.some(c => c.id == 'nuevoP'));
  P.set('#bk', copia); P.clk('[data-a=imp]'); await P.flush();
  T('importar+sync: P vuelve exactamente a la copia', norm(P.S()) == norm(JSON.parse(copia)));
  await sync(P); await sync(Q);
  T('importar+sync: Q recibe la sustitución completa (vuelve el borrado y se va lo añadido)', norm(Q.S()) == norm(P.S()) && !Q.S().clients.some(c => c.id == 'nuevoP') && Q.S().clients.length == 3 && Q.S().conflicts.length == 0);
  T('importar+sync: sin errores', P.errs.length == 0 && Q.errs.length == 0);
  // Tiempo "real": un cambio en P llega a Q solo con abrir/volver a primer plano (sin pulsar nada)
  await edit(P, "st.clients[0].notes='sin pulsar nada';save()"); await pausa(2900); await P.flush();
  T('envío automático: a los pocos segundos P queda "Todo enviado" sin pulsar nada', pend(P) == 0 && C0(P).notes == 'sin pulsar nada');
  Q.d.dispatchEvent(new Q.w.Event('visibilitychange')); await pausa(900); await Q.flush();
  T('al volver a primer plano Q se actualiza solo', C0(Q).notes == 'sin pulsar nada');
  // Edición de rutinas y planes semanales ya asignados: el cambio viaja a los demás dispositivos (el id se conserva)
  {
    const cid = C0(P).id, pid = C0(P).plans[0].id, wid = C0(P).weeks[0].id, off = D => D.d.querySelector('[data-a=aecancel]');
    P.tab('cli'); P.clk(`#plist [data-a=selc][data-id=${cid}]`); P.clk('[data-a=ptab][data-v=ej]'); P.clk('[data-a=entdmn]'); P.clk('[data-a=enttodo]');
    P.clk(`#pp-${pid} [data-a=aeedit][data-k=p]`); P.set('#aen', 'Rutina ajustada en P'); P.set('.aed [data-psc=cv][data-i="0"]', '99'); P.clk('[data-a=aesave]');
    P.clk(`#pw-${wid} [data-a=aeedit][data-k=w]`); P.set('#aef', '2026-12-28'); P.clk('[data-a=aesave]');
    T('editar: el plan asignado y el plan semanal quedan con los cambios en P y con su mismo id', C0(P).plans[0].id == pid && C0(P).plans[0].name == 'Rutina ajustada en P' && C0(P).weeks[0].id == wid && C0(P).weeks[0].start == '2026-12-28');
    await P.flush(); T('editar: 2 registros pendientes (el plan y el plan semanal, nada más)', pend(P) == 2);
    await sync(P); await sync(Q);
    T('editar: Q recibe la rutina editada y el nuevo inicio del plan semanal, con los mismos ids', C0(Q).plans[0].id == pid && C0(Q).plans[0].name == 'Rutina ajustada en P' && C0(Q).plans[0].items[0].load == '99 kg' && C0(Q).weeks[0].id == wid && C0(Q).weeks[0].start == '2026-12-28');
    T('editar: P y Q quedan iguales y sin conflictos nuevos', norm(P.S()) == norm(Q.S()));
    // Cambios simultáneos en el mismo plan desde dos dispositivos: se conserva uno y el otro queda como conflicto (nunca se pierde)
    const c0 = Q.S().conflicts ? Q.S().conflicts.length : 0;
    Q.tab('cli'); Q.clk(`#plist [data-a=selc][data-id=${cid}]`); Q.clk('[data-a=ptab][data-v=ej]'); Q.clk('[data-a=entdmn]'); Q.clk('[data-a=enttodo]');
    P.clk(`#pp-${pid} [data-a=aeedit][data-k=p]`); P.set('#aen', 'Versión de P'); P.clk('[data-a=aesave]');
    Q.clk(`#pp-${pid} [data-a=aeedit][data-k=p]`); Q.set('#aen', 'Versión de Q'); Q.clk('[data-a=aesave]');
    await P.flush(); await Q.flush(); await sync(P); await sync(Q); await sync(P);
    T('edición simultánea del mismo plan: los dos dispositivos terminan con el mismo resultado', C0(P).plans[0].name == C0(Q).plans[0].name && /^Versión de [PQ]$/.test(C0(P).plans[0].name));
    T('edición simultánea: la versión perdedora se guarda como conflicto restaurable', (P.S().conflicts || []).length > c0 || (Q.S().conflicts || []).length > c0);
    T('editar y sincronizar: sin errores de JavaScript', P.errs.length == 0 && Q.errs.length == 0);
  }
  // «Progreso» ya no es un tipo de anotación (02/12/2026): si un dispositivo con la versión anterior manda una, al llegar se convierte en «Tratamiento» y eso se mantiene en todos
  await edit(X, "st.clients[0].cases[0].entries.push({id:'epx',n:5,date:'2026-11-23',type:'Progreso',text:'desde versión antigua',pain:'2',meas:[]});save()"); await sync(X); await sync(Y); await sync(X);
  { const tp = D => (D.S().clients[0].cases[0].entries.find(e => e.id == 'epx') || {}).type;
    T('«Progreso» enviado por un dispositivo antiguo: en los otros llega como «Tratamiento»', tp(Y) == 'Tratamiento');
    T('… y los dos dispositivos acaban con lo mismo (sin discusiones entre versiones)', tp(X) == 'Tratamiento' && norm(X.S()) == norm(Y.S())); }
  // Medida destacada de la lesión (clave opcional `kpi`, 04/12/2026): viaja entre dispositivos y se puede quitar
  await edit(X, "st.clients[0].cases[0].kpi='Fuerza|Cuádriceps|Dcho|kg';save()"); await sync(X); await sync(Y);
  T('medida destacada: la elegida en un dispositivo llega a otro', Y.S().clients[0].cases[0].kpi == 'Fuerza|Cuádriceps|Dcho|kg');
  await edit(Y, "delete st.clients[0].cases[0].kpi;save()"); await sync(Y); await sync(X);
  T('… y al volver a «Automática» (clave quitada) también llega', !('kpi' in X.S().clients[0].cases[0]));
  await edit(X, "st.clients[0].cases[0].kpi1='Rango de movimiento|Flexión dorsal|Dcho|°';st.clients[0].cases[0].kpi='@dolor';save()"); await sync(X); await sync(Y);
  T('tarjeta izquierda elegida (kpi1) y dolor a la derecha: llegan al otro dispositivo', Y.S().clients[0].cases[0].kpi1 == 'Rango de movimiento|Flexión dorsal|Dcho|°' && Y.S().clients[0].cases[0].kpi == '@dolor');
  await edit(Y, "delete st.clients[0].cases[0].kpi1;delete st.clients[0].cases[0].kpi;save()"); await sync(Y); await sync(X);
  T('… y al volver a lo de siempre se quitan en los dos', !('kpi1' in X.S().clients[0].cases[0]) && !('kpi' in X.S().clients[0].cases[0]));
  // Saltos: cada salto es su propio registro; llega a los demás dispositivos, se elimina en todos y un cambio simultáneo no pierde nada
  {
    const cid = C0(P).id, nS = D => (C0(D).saltos || []).length;
    await edit(P, "st.clients[0].saltos=[{id:'sjA',date:'2026-11-20',tipo:'CMJ',fps:240,fd:100,fa:220},{id:'sjB',date:'2026-11-20',tipo:'SJ',fps:240,fd:100,fa:212,note:'de P'}];save()"); await P.flush();
    T('saltos: 2 registros pendientes (los 2 saltos; el paciente no cambia porque no los lleva dentro)', pend(P) == 2);
    await sync(P); await sync(Q);
    T('saltos: Q recibe los 2 saltos con sus datos', nS(Q) == 2 && C0(Q).saltos.find(s => s.id == 'sjB').note == 'de P' && C0(Q).saltos.find(s => s.id == 'sjA').fd == 100);
    await edit(Q, "st.clients[0].saltos.push({id:'sjC',date:'2026-11-21',tipo:'Abalakov',fps:240,fd:90,fa:225});save()"); await Q.flush(); await sync(Q); await sync(P);
    T('saltos: un salto nuevo en Q llega a P', nS(P) == 3 && nS(Q) == 3);
    await edit(P, "st.clients[0].saltos.splice(0,1);save()"); await P.flush(); await sync(P); await sync(Q);
    T('saltos: eliminar un salto en P lo elimina también en Q (lápida) y no toca los demás', nS(Q) == 2 && !C0(Q).saltos.some(s => s.id == 'sjA') && C0(Q).saltos.some(s => s.id == 'sjB'));
    const c0 = Q.S().conflicts ? Q.S().conflicts.length : 0;
    await edit(P, "st.clients[0].saltos.find(s=>s.id=='sjB').note='nota P';save()"); await edit(Q, "st.clients[0].saltos.find(s=>s.id=='sjB').note='nota Q';save()");
    await P.flush(); await Q.flush(); await sync(P); await sync(Q); await sync(P);
    T('saltos: edición simultánea del mismo salto: los dos terminan igual y la otra versión queda como conflicto', C0(P).saltos.find(s => s.id == 'sjB').note == C0(Q).saltos.find(s => s.id == 'sjB').note && ((P.S().conflicts || []).length > c0 || (Q.S().conflicts || []).length > c0));
    T('saltos: P y Q quedan iguales y sin errores', norm(P.S()) == norm(Q.S()) && P.errs.length == 0 && Q.errs.length == 0);
    // Restaurar la versión perdedora (Datos → Conflictos) vuelve a poner esos datos en el salto
    const DD = [P, Q].find(D => (D.S().conflicts || []).some(x => x.kind == 'salto')), cf = DD && DD.S().conflicts.find(x => x.kind == 'salto'), ganadora = DD && C0(DD).saltos.find(s => s.id == 'sjB').note;
    T('saltos: el conflicto se identifica como «Salto»', !!cf && cf.rid == 'sjB' && cf.data.note != ganadora);
    const r = DD.w.eval(`Datos.usarConflicto(st,${JSON.stringify(cf.id)})`), sb = C0(DD).saltos.find(s => s.id == 'sjB');
    T('saltos: «Usar esta versión» devuelve la nota perdedora al mismo salto sin tocar sus marcas', r.ok && sb.note == cf.data.note && sb.fd == 100 && sb.fa == 212 && C0(DD).saltos.length == 2);
    // Campos nuevos (v-23): inicio del contramovimiento (fi) y altura del cajón; viajan dentro del mismo registro y los saltos antiguos no cambian
    await edit(P, "st.clients[0].saltos.push({id:'sjFi',date:'2026-11-21',tipo:'CMJ',fps:240,fd:300,fa:420,fi:144},{id:'sjCj',date:'2026-11-21',tipo:'Drop jump',fps:240,fc:40,fd:100,fa:220,cajon:40});save()"); await P.flush();
    await sync(P); await sync(Q); await sync(P);
    const qc = C0(Q).saltos.find(s => s.id == 'sjFi'), qd = C0(Q).saltos.find(s => s.id == 'sjCj'), qa = C0(Q).saltos.find(s => s.id == 'sjB');
    T('saltos: «inicio del contramovimiento» y «altura del cajón» llegan a otro dispositivo con su valor', !!qc && qc.fi == 144 && !!qd && qd.cajon === 40 && qd.fc == 40);
    T('saltos: los saltos antiguos (sin fi ni cajón) siguen igual, sin claves nuevas inventadas', !!qa && !('fi' in qa) && !('cajon' in qa) && qa.fd == 100 && qa.fa == 212);
    await edit(Q, "st.clients[0].saltos.find(s=>s.id=='sjCj').cajon=50;save()"); await Q.flush(); await sync(Q); await sync(P);
    T('saltos: cambiar la altura del cajón en un dispositivo se replica al otro y todo queda igual', C0(P).saltos.find(s => s.id == 'sjCj').cajon === 50 && norm(P.S()) == norm(Q.S()) && P.errs.length == 0 && Q.errs.length == 0);
  }
  // Dinamometría (v-40): cada test es su propio registro «dinamo», igual que los saltos
  {
    const nD = D => (C0(D).dinamos || []).length;
    await edit(P, "st.clients[0].dinamos=[{id:'dmA',date:'2026-12-10',gesto:'Extensión de rodilla',art:'Rodilla a 90º',cuerpo:'Sentado',u:'N',izq:320,der:280,peso:80},{id:'dmB',date:'2026-12-10',gesto:'Cuádriceps',u:'kgf',izq:35.5,note:'de P'}];save()"); await P.flush();
    T('dinamometría: 2 registros pendientes (los 2 tests; el paciente no cambia porque no los lleva dentro)', pend(P) == 2);
    await sync(P); await sync(Q);
    T('dinamometría: Q recibe los 2 tests con todos sus datos', nD(Q) == 2 && C0(Q).dinamos.find(s => s.id == 'dmA').peso === 80 && C0(Q).dinamos.find(s => s.id == 'dmA').art == 'Rodilla a 90º' && C0(Q).dinamos.find(s => s.id == 'dmB').u == 'kgf' && !('der' in C0(Q).dinamos.find(s => s.id == 'dmB')));
    await edit(P, "st.clients[0].dinamos.splice(0,1);save()"); await P.flush(); await sync(P); await sync(Q);
    T('dinamometría: eliminar un test en P lo elimina en Q y no toca los demás', nD(Q) == 1 && C0(Q).dinamos[0].id == 'dmB');
    await edit(P, "st.clients[0].dinamos.find(s=>s.id=='dmB').note='nota P';save()"); await edit(Q, "st.clients[0].dinamos.find(s=>s.id=='dmB').note='nota Q';save()");
    await P.flush(); await Q.flush(); await sync(P); await sync(Q); await sync(P);
    T('dinamometría: edición simultánea: los dos terminan igual y la otra versión queda como conflicto «Dinamometría»', C0(P).dinamos[0].note == C0(Q).dinamos[0].note && [P, Q].some(D => (D.S().conflicts || []).some(x => x.kind == 'dinamo')));
    T('dinamometría: P y Q quedan iguales y sin errores', norm(P.S()) == norm(Q.S()) && P.errs.length == 0 && Q.errs.length == 0);
    // Umbral de asimetría (v-41): clave opcional st.dmCfg; viaja con el resto de ajustes
    T('umbral: sin configurar, los dos usan el 10 % por defecto y no existe la clave', P.w.eval('dmUmbralDe("x")') === 10 && Q.w.eval('dmUmbralDe("x")') === 10 && P.S().dmCfg === undefined);
    await edit(P, "dmUmbGuarda(c=>{c.g=15;c.p['k|1']={u:12,t:'Extensión de rodilla · 90º · Sentado'}})"); await P.flush(); await sync(P); await sync(Q);
    T('umbral: el general (15 %) y el de un protocolo (12 %) llegan al otro dispositivo', Q.w.eval('dmUmbralDe("x")') === 15 && Q.w.eval('dmUmbralDe("k|1")') === 12 && Q.S().dmCfg.p['k|1'].t == 'Extensión de rodilla · 90º · Sentado');
    await edit(Q, "dmUmbGuarda(c=>{c.g=20})"); await Q.flush(); await sync(Q); await sync(P);
    T('umbral: cambiarlo en el otro dispositivo se replica y todo queda igual', P.w.eval('dmUmbralDe("x")') === 20 && norm(P.S()) == norm(Q.S()) && P.errs.length == 0 && Q.errs.length == 0);
    // Vínculo test ↔ lesión (v-42): clave opcional «les» dentro del propio test
    await edit(P, "st.clients[0].cases=st.clients[0].cases||[];st.clients[0].cases.push({id:'lesV',name:'Lesión vínculo',status:'Activa',opened:'2026-12-01',zones:[],entries:[]});st.clients[0].dinamos.find(s=>s.id=='dmB').les='lesV';save()"); await P.flush(); await sync(P); await sync(Q);
    T('vínculo: el test vinculado llega al otro dispositivo con su lesión', C0(Q).dinamos.find(s => s.id == 'dmB').les == 'lesV' && C0(Q).cases.some(f => f.id == 'lesV') && Q.w.eval("tsDeLesion(st.clients[0],'lesV').length") === 1);
    await edit(Q, "delete st.clients[0].dinamos.find(s=>s.id=='dmB').les;save()"); await Q.flush(); await sync(Q); await sync(P);
    T('vínculo: quitar el vínculo en el otro dispositivo se replica (la clave desaparece) y todo queda igual', !('les' in C0(P).dinamos.find(s => s.id == 'dmB')) && norm(P.S()) == norm(Q.S()));
    await edit(P, "st.clients[0].dinamos.find(s=>s.id=='dmB').les='lesV';save()"); await P.flush(); await sync(P); await sync(Q);
    await edit(Q, "tsDesvincula(st.clients[0],'lesV');st.clients[0].cases=st.clients[0].cases.filter(f=>f.id!='lesV');save()"); await Q.flush(); await sync(Q); await sync(P);
    T('vínculo: borrar la lesión en un dispositivo deja el test en el otro como general, sin borrarlo', C0(P).dinamos.some(s => s.id == 'dmB') && !('les' in C0(P).dinamos.find(s => s.id == 'dmB')) && !C0(P).cases.some(f => f.id == 'lesV') && norm(P.S()) == norm(Q.S()) && P.errs.length == 0 && Q.errs.length == 0);
    // carrera: P vincula a una lesión justo cuando Q ya la había borrado → referencia colgante; se lee como general
    await edit(P, "st.clients[0].dinamos.find(s=>s.id=='dmB').les='lesV';save()"); await P.flush(); await sync(P); await sync(Q);
    T('vínculo colgante (lesión ya borrada): no rompe nada y se trata como general', P.w.eval("tsLes(st.clients[0],st.clients[0].dinamos.find(s=>s.id=='dmB'))") === null && P.w.eval("tsDeLesion(st.clients[0],'lesV').length") === 0 && P.errs.length == 0 && Q.errs.length == 0);
    await edit(P, "delete st.clients[0].dinamos.find(s=>s.id=='dmB').les;save()"); await P.flush(); await sync(P); await sync(Q);
    // Estados de las lesiones (v-50/52): el estado y su historial (clave opcional «estados» dentro de la lesión) viajan juntos
    const J_ = JSON.stringify, caso = (D, id) => C0(D).cases.find(f => f.id == id), filas = (D, id) => (caso(D, id).estados || []).map(x => x.de + '>' + x.a).join(' ');
    await edit(P, "st.clients[0].cases=st.clients[0].cases||[];(()=>{const f={id:'lesE',name:'Lesión estados',opened:'2026-12-01',zones:[],entries:[]};lesIni(f,'Activa');st.clients[0].cases.push(f)})();save()"); await P.flush(); await sync(P); await sync(Q);
    T('estados: la lesión nueva llega con su estado y su fila de inicio', !!caso(Q, 'lesE') && caso(Q, 'lesE').status == 'Activa' && filas(Q, 'lesE') == '>Activa');
    await edit(P, "lesCambia(st.clients[0].cases.find(f=>f.id=='lesE'),'Seguimiento');save()"); await P.flush(); await sync(P); await sync(Q);
    T('estados: pasar a seguimiento en un dispositivo llega al otro con su historial (sin filas duplicadas)', caso(Q, 'lesE').status == 'Seguimiento' && filas(Q, 'lesE') == '>Activa Activa>Seguimiento' && new Set(caso(Q, 'lesE').estados.map(x => x.id)).size == 2 && norm(P.S()) == norm(Q.S()));
    await edit(Q, "lesCambia(st.clients[0].cases.find(f=>f.id=='lesE'),'Activa');save()"); await Q.flush(); await sync(Q); await sync(P);
    T('estados: volver a baja en el otro dispositivo se replica (3 filas, mismas ids en los dos)', filas(P, 'lesE') == '>Activa Activa>Seguimiento Seguimiento>Activa' && J_(caso(P, 'lesE').estados.map(x => x.id)) == J_(caso(Q, 'lesE').estados.map(x => x.id)));
    T('estados: las duraciones calculadas son idénticas en los dos dispositivos', J_(P.w.eval("lesDur(st.clients[0].cases.find(f=>f.id=='lesE'),'2026-12-20')")) == J_(Q.w.eval("lesDur(st.clients[0].cases.find(f=>f.id=='lesE'),'2026-12-20')")));
    // Cambio simultáneo: P → seguimiento, Q → alta, sin sincronizar entre medias
    const cE0 = (Q.S().conflicts || []).length + (P.S().conflicts || []).length;
    await edit(P, "lesCambia(st.clients[0].cases.find(f=>f.id=='lesE'),'Seguimiento');save()"); await edit(Q, "lesCambia(st.clients[0].cases.find(f=>f.id=='lesE'),'Alta',lesAhora().slice(0,10));save()");
    await P.flush(); await Q.flush(); await sync(P); await sync(Q); await sync(P);
    const ganE = caso(P, 'lesE');
    T('estados: cambio simultáneo en dos dispositivos: los dos terminan con la misma lesión y se guarda la otra versión como conflicto', J_(caso(P, 'lesE')) == J_(caso(Q, 'lesE')) && (P.S().conflicts || []).length + (Q.S().conflicts || []).length > cE0);
    T('estados: la versión ganadora es coherente (el estado coincide con su último cambio, sin filas repetidas)', P.w.eval("lesDur(st.clients[0].cases.find(f=>f.id=='lesE')).incoherente") === false && ganE.estados[ganE.estados.length - 1].a == ganE.status && new Set(ganE.estados.map(x => x.id)).size == ganE.estados.length);
    T('estados: la versión perdedora se puede recuperar desde Datos y deja la lesión coherente', (() => { const D = [P, Q].find(x => (x.S().conflicts || []).some(c => c.kind == 'case' && c.rid == 'lesE')); if (!D) return false; const cf = D.S().conflicts.find(c => c.kind == 'case' && c.rid == 'lesE'); const r = D.w.eval(`Datos.usarConflicto(st,${J_(cf.id)})`); const f = caso(D, 'lesE'); return r.ok && f.estados[f.estados.length - 1].a == f.status && D.w.eval("lesDur(st.clients[0].cases.find(f=>f.id=='lesE')).incoherente") === false })());
    await P.flush(); await Q.flush(); await sync(P); await sync(Q); await sync(P);
    // Correcciones de fecha (inicio y alta) viajan con la lesión
    await edit(P, "(()=>{const f=st.clients[0].cases.find(x=>x.id=='lesE');f.status!='Activa'&&lesCambia(f,'Activa');lesFecha(f,{opened:'2026-11-28'});save()})()"); await P.flush(); await sync(P); await sync(Q);
    T('estados: corregir la fecha de inicio se replica y mueve la primera fila del historial en los dos', caso(Q, 'lesE').opened == '2026-11-28' && caso(Q, 'lesE').estados[0].t == '2026-11-28T00:00' && norm(P.S()) == norm(Q.S()));
    // Sin conexión: el cambio de estado se guarda en el dispositivo y llega al volver la red
    nube2.sinRed = true; await edit(P, "lesCambia(st.clients[0].cases.find(f=>f.id=='lesE'),'Seguimiento');save()"); await P.flush(); await sync(P);
    T('estados: sin conexión el cambio se queda en el dispositivo (pendiente) y la app no falla', caso(P, 'lesE').status == 'Seguimiento' && pend(P) >= 1 && P.errs.length == 0);
    nube2.sinRed = false; await sync(P); await sync(Q);
    T('estados: al volver la red llega al otro dispositivo con su historial', caso(Q, 'lesE').status == 'Seguimiento' && caso(Q, 'lesE').estados[caso(Q, 'lesE').estados.length - 1].a == 'Seguimiento' && norm(P.S()) == norm(Q.S()));
    // Un dispositivo con la versión anterior que escriba el texto «En seguimiento»: al recibirlo se convierte en el estado nuevo (no se pierde)
    await edit(P, "st.clients[0].cases.find(f=>f.id=='lesE').status='En seguimiento';save()"); await P.flush(); await sync(P); await sync(Q);
    T('estados: el texto antiguo «En seguimiento» se convierte en «Seguimiento» al llegar (no vuelve a Baja)', caso(Q, 'lesE').status == 'Seguimiento' && Q.w.eval("lesAbierta(st.clients[0].cases.find(f=>f.id=='lesE'))") === true);
    await sync(P); await sync(Q);
    T('estados: P y Q quedan iguales y sin errores', norm(P.S()) == norm(Q.S()) && P.errs.length == 0 && Q.errs.length == 0);
    // Objetivos terapéuticos (v-53): clave opcional `objs` dentro de la lesión; viaja con ella, con sus ids y fechas
    const obs = (D, id) => (caso(D, id).objs || []), oid = (D, id) => obs(D, id).map(o => o.id).join(','), fe_ = (D, id) => J_(obs(D, id));
    await edit(P, "st.clients[0].cases.push({id:'lesO',name:'Lesión objetivos',status:'Activa',opened:'2026-12-01',zones:[],entries:[]});save()"); await P.flush(); await sync(P); await sync(Q);
    T('objetivos: una lesión sin objetivos no tiene la clave (en ninguno de los dos dispositivos)', !('objs' in caso(P, 'lesO')) && !('objs' in caso(Q, 'lesO')));
    await edit(P, "(()=>{const f=st.clients[0].cases.find(x=>x.id=='lesO');f.objs=[{id:uid('o'),t:'Objetivo uno'},{id:uid('o'),t:'Objetivo dos'}];f.objs[0].f=lesAhora();save()})()"); await P.flush(); await sync(P); await sync(Q);
    T('objetivos: llegan al otro dispositivo con sus ids, textos y fecha de cumplimiento (idénticos)', obs(Q, 'lesO').length == 2 && fe_(P, 'lesO') == fe_(Q, 'lesO') && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(obs(Q, 'lesO')[0].f) && !('f' in obs(Q, 'lesO')[1]));
    await sync(Q); await sync(P);
    T('objetivos: sincronizar de nuevo no duplica nada', obs(P, 'lesO').length == 2 && obs(Q, 'lesO').length == 2 && new Set(obs(Q, 'lesO').map(o => o.id)).size == 2 && norm(P.S()) == norm(Q.S()));
    const f0 = obs(Q, 'lesO')[0].f, id0 = obs(Q, 'lesO')[0].id;
    await edit(Q, "(()=>{const o=st.clients[0].cases.find(x=>x.id=='lesO').objs[0];o.t='Objetivo uno (editado)';save()})()"); await Q.flush(); await sync(Q); await sync(P);
    T('objetivos: editar el texto en otro dispositivo conserva el id y la fecha de cumplimiento', obs(P, 'lesO')[0].t == 'Objetivo uno (editado)' && obs(P, 'lesO')[0].id == id0 && obs(P, 'lesO')[0].f == f0);
    await edit(Q, "(()=>{const o=st.clients[0].cases.find(x=>x.id=='lesO').objs[0];delete o.f;save()})()"); await Q.flush(); await sync(Q); await sync(P);
    T('objetivos: desmarcar en un dispositivo quita la fecha también en el otro', !('f' in obs(P, 'lesO')[0]) && fe_(P, 'lesO') == fe_(Q, 'lesO'));
    // sin conexión: crear y completar, luego sincronizar
    nube2.sinRed = true;
    await edit(P, "(()=>{const f=st.clients[0].cases.find(x=>x.id=='lesO');f.objs.push({id:uid('o'),t:'Objetivo sin conexión'});f.objs[f.objs.length-1].f=lesAhora();save()})()"); await P.flush(); await sync(P);
    const ofl = obs(P, 'lesO')[2];
    T('objetivos: sin conexión se crean y se completan en el dispositivo (pendiente de sincronizar, sin errores)', !!ofl && !!ofl.f && pend(P) >= 1 && P.errs.length == 0 && obs(Q, 'lesO').length == 2);
    nube2.sinRed = false; await sync(P); await sync(Q);
    T('objetivos: al volver la red llegan con el mismo id y la misma fecha, sin duplicados', obs(Q, 'lesO').length == 3 && obs(Q, 'lesO')[2].id == ofl.id && obs(Q, 'lesO')[2].f == ofl.f && new Set(obs(Q, 'lesO').map(o => o.id)).size == 3 && norm(P.S()) == norm(Q.S()));
    // conflicto: cambios distintos a la vez en los dos dispositivos
    const cO0 = (P.S().conflicts || []).length + (Q.S().conflicts || []).length;
    await edit(P, "(()=>{const f=st.clients[0].cases.find(x=>x.id=='lesO');f.objs.push({id:uid('o'),t:'Añadido en P'});save()})()");
    await edit(Q, "(()=>{const f=st.clients[0].cases.find(x=>x.id=='lesO');f.objs[0].f=lesAhora();save()})()");
    await P.flush(); await Q.flush(); await sync(P); await sync(Q); await sync(P);
    T('objetivos: cambio simultáneo en dos dispositivos: los dos acaban idénticos, sin duplicados y con la otra versión guardada como conflicto', fe_(P, 'lesO') == fe_(Q, 'lesO') && new Set(obs(P, 'lesO').map(o => o.id)).size == obs(P, 'lesO').length && (P.S().conflicts || []).length + (Q.S().conflicts || []).length > cO0);
    T('objetivos: la versión ganadora es una lista válida (ids únicos y fechas con su formato)', obs(P, 'lesO').every(o => o.id && typeof o.t == 'string' && (!('f' in o) || /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(o.f))));
    // eliminar todos: vuelve a no tener la clave
    await sync(P); await sync(Q);
    await edit(P, "(()=>{const f=st.clients[0].cases.find(x=>x.id=='lesO');f.objs=[];delete f.objs;save()})()"); await P.flush(); await sync(P); await sync(Q);
    T('objetivos: al eliminar todos, la lesión vuelve a no tener la clave en los dos dispositivos', !('objs' in caso(P, 'lesO')) && !('objs' in caso(Q, 'lesO')) && norm(P.S()) == norm(Q.S()));
    T('objetivos: sin errores de JavaScript en ninguno de los dos', P.errs.length == 0 && Q.errs.length == 0);
    // Anotaciones fijadas (v-54): clave opcional `pin` dentro de la propia anotación; viaja con ella, sin copia ni colección aparte
    const ent = (D, lid, eid) => caso(D, lid).entries.find(x => x.id == eid), pins = (D, lid) => caso(D, lid).entries.filter(x => x.pin === true).map(x => x.id).sort().join(',');
    await edit(P, "st.clients[0].cases.push({id:'lesF',name:'Lesión fijadas',status:'Activa',opened:'2026-12-01',zones:[],entries:[{id:'ef1',n:1,date:'2026-12-02',type:'Evaluación',text:'Una',pain:'',meas:[]},{id:'ef2',n:2,date:'2026-12-03',type:'Tratamiento',text:'Dos',pain:'',meas:[]},{id:'ef3',n:3,date:'2026-12-04',type:'Nota',text:'Tres',pain:'',meas:[]}]});save()"); await P.flush(); await sync(P); await sync(Q);
    T('fijadas: una anotación sin fijar no tiene la clave en ninguno de los dos dispositivos', caso(P, 'lesF').entries.every(x => !('pin' in x)) && caso(Q, 'lesF').entries.every(x => !('pin' in x)));
    await edit(P, "(()=>{const f=st.clients[0].cases.find(x=>x.id=='lesF');f.entries.find(x=>x.id=='ef1').pin=true;f.entries.find(x=>x.id=='ef3').pin=true;save()})()"); await P.flush(); await sync(P); await sync(Q);
    T('fijadas: la fijación llega al otro dispositivo dentro de la propia anotación (sin copias)', pins(Q, 'lesF') == 'ef1,ef3' && caso(Q, 'lesF').entries.length == 3 && ent(Q, 'lesF', 'ef2').pin === undefined);
    await sync(Q); await sync(P);
    T('fijadas: sincronizar de nuevo no duplica nada y P y Q quedan idénticos', caso(P, 'lesF').entries.length == 3 && caso(Q, 'lesF').entries.length == 3 && norm(P.S()) == norm(Q.S()));
    await edit(Q, "(()=>{const e=st.clients[0].cases.find(x=>x.id=='lesF').entries.find(x=>x.id=='ef1');e.text='Una (editada)';save()})()"); await Q.flush(); await sync(Q); await sync(P);
    T('fijadas: editar el contenido de una anotación fijada en otro dispositivo conserva la fijación y el id', ent(P, 'lesF', 'ef1').text == 'Una (editada)' && ent(P, 'lesF', 'ef1').pin === true && caso(P, 'lesF').entries.length == 3);
    await edit(Q, "(()=>{const e=st.clients[0].cases.find(x=>x.id=='lesF').entries.find(x=>x.id=='ef3');delete e.pin;save()})()"); await Q.flush(); await sync(Q); await sync(P);
    T('fijadas: desfijar en un dispositivo quita la clave también en el otro (la anotación sigue)', pins(P, 'lesF') == 'ef1' && !('pin' in ent(P, 'lesF', 'ef3')) && ent(P, 'lesF', 'ef3').text == 'Tres');
    // sin conexión
    nube2.sinRed = true;
    await edit(P, "(()=>{const e=st.clients[0].cases.find(x=>x.id=='lesF').entries.find(x=>x.id=='ef2');e.pin=true;save()})()"); await P.flush(); await sync(P);
    T('fijadas: sin conexión se fija en el dispositivo (pendiente de sincronizar, sin errores)', ent(P, 'lesF', 'ef2').pin === true && pend(P) >= 1 && P.errs.length == 0 && ent(Q, 'lesF', 'ef2').pin === undefined);
    nube2.sinRed = false; await sync(P); await sync(Q);
    T('fijadas: al volver la red llega al otro dispositivo, sin duplicados', pins(Q, 'lesF') == 'ef1,ef2' && caso(Q, 'lesF').entries.length == 3 && norm(P.S()) == norm(Q.S()));
    // conflicto: se fija en uno y se edita en otro a la vez (mismo registro)
    const cF0 = (P.S().conflicts || []).length + (Q.S().conflicts || []).length;
    await edit(P, "(()=>{const e=st.clients[0].cases.find(x=>x.id=='lesF').entries.find(x=>x.id=='ef3');e.pin=true;save()})()");
    await edit(Q, "(()=>{const e=st.clients[0].cases.find(x=>x.id=='lesF').entries.find(x=>x.id=='ef3');e.text='Tres (editada en Q)';save()})()");
    await P.flush(); await Q.flush(); await sync(P); await sync(Q); await sync(P);
    T('fijadas: cambio simultáneo en dos dispositivos: los dos acaban idénticos, sin duplicar y con la otra versión como conflicto', norm(P.S()) == norm(Q.S()) && caso(P, 'lesF').entries.length == 3 && new Set(caso(P, 'lesF').entries.map(x => x.id)).size == 3 && (P.S().conflicts || []).length + (Q.S().conflicts || []).length > cF0);
    T('fijadas: la versión ganadora es una anotación válida (id, texto y `pin` solo si es true)', caso(P, 'lesF').entries.every(x => x.id && typeof x.text == 'string' && (!('pin' in x) || x.pin === true)));
    T('fijadas: sin errores de JavaScript en ninguno de los dos', P.errs.length == 0 && Q.errs.length == 0);
  }
  [P, Q].forEach(D => D.close());
  [A, B, Dv, X, Y, Z, W].forEach(D => D.close());
  H0.finish();
})().catch(e => { console.log('EXCEPCIÓN:', e.stack); process.exit(1); });
