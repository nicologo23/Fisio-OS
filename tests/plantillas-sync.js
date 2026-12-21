// Sincronización de las plantillas semanales, las anotaciones generales y la recuperación de la semana antigua (PR 5B). Varios «dispositivos» (ventanas jsdom con su propia IndexedDB) contra una nube simulada de Google Drive.
// Usa el proveedor REAL (js/13-drive.js) y el motor REAL (js/12-sync.js); solo se simulan Google y la red. Datos ficticios. Igual que tests/sync.js.
const { IDBFactory } = require('fake-indexeddb');
const { open } = require('./lib.js');
const canon = o => Array.isArray(o) ? o.map(canon) : (o && typeof o == 'object') ? Object.fromEntries(Object.keys(o).sort().map(k => [k, canon(o[k])])) : o;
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


const J = JSON.stringify;
// Lo que importa de un dispositivo para esta prueba: plantillas, anotaciones generales, marcador y semana antigua (ordenado)
const mio = D => J(canon({ plsem: D.S().plsem || [], notasgen: D.S().notasgen || [], semMig: D.S().semMig || 0, week: D.S().week || {} }));

(async () => {
  const H0 = open({ seed: false, wait: 1 }), { T } = H0;
  const nube = crearNube();
  const disp = (idb, o) => open(Object.assign({ idb, wait: 400, seed: false, before: w => nube.instalar(w),
    ls: { plan_cid: CID, plan_sync_on: '1', plan_tok: JSON.stringify({ t: 'TOK', e: Date.now() + 3600e3 }) } }, o || {}));
  const sync = async D => { await D.w.eval('Sync.ahora()'); await D.flush(); };
  const est = D => D.w.eval('Sync.estado()');
  const pend = D => D.Datos.pendientes();
  const edit = async (D, js) => { D.w.eval(js); await D.flush(); };
  const pausa = ms => new Promise(r => setTimeout(r, ms));
  const docs = () => [...nube.files.values()].map(f => JSON.parse(f.body));
  const regs = (kind) => docs().flatMap(d => d.registros.filter(r => r.kind == kind));

  // 1. Un dispositivo con la semana antigua: la recupera al arrancar y la plantilla viaja como un registro propio
  const idbA = new IDBFactory(); let A = disp(idbA, { seed: true }); await A.ready(); await sync(A);
  T('A: al arrancar recupera la semana antigua como plantilla (id fijo) y marca st.semMig', A.S().plsem.length == 1 && A.S().plsem[0].id == 'wt-legado' && A.S().semMig == 1);
  T('A: la plantilla viaja como UN registro «plantillasem» (y la semana antigua sigue como «ajuste/semana»)', regs('plantillasem').length == 1 && docs()[0].registros.some(r => r.kind == 'ajuste' && r.id == 'semana') && regs('notagen').length == 0);
  T('A: el marcador viaja con el resto de ajustes (registro «ajuste/resto»)', docs()[0].registros.some(r => r.kind == 'ajuste' && r.id == 'resto' && r.data && r.data.semMig == 1));
  T('A: nada pendiente tras subir', pend(A) == 0);

  // 2. Un dispositivo nuevo recibe la plantilla, el marcador y la semana antigua (y no la convierte otra vez)
  const idbB = new IDBFactory(); let B = disp(idbB); await B.ready(); await sync(B);
  T('B: recupera la plantilla, el marcador y la semana antigua exactamente como A', mio(B) == mio(A) && B.S().plsem.length == 1 && B.S().semMig == 1);
  T('B: no hay conflictos ni errores de JavaScript', B.S().conflicts.length == 0 && A.S().conflicts.length == 0 && B.errs.length == 0);
  const w0 = nube.escrituras; await sync(A); await sync(B); T('A y B: en reposo no se escribe nada más (no discuten)', nube.escrituras == w0 && pend(A) == 0 && pend(B) == 0);

  // 3. Una plantilla nueva y una anotación general creadas en A llegan a B
  await edit(A, `(()=>{const p=plsCrea('Semana de A');plsAnade(p,0,st.routines[0]);plsAnade(p,0,st.routines[1]);plsAnade(p,3,st.routines[1]);notasgenA();function notasgenA(){(st.notasgen||(st.notasgen=[])).push({id:'ng-2026-12-24',date:'2026-12-24',text:'Nochebuena: sin entrenamiento'})}save()})()`);
  T('A: 2 cambios pendientes tras crear la plantilla y la anotación (un registro de cada)', pend(A) == 2);
  await sync(A); await sync(B);
  T('B: recibe la plantilla (con sus 3 sesiones en 2 días) y la anotación general', B.S().plsem.length == 2 && B.S().plsem.find(p => p.name == 'Semana de A').days[0].ses.length == 2 && B.S().notasgen.length == 1 && B.S().notasgen[0].id == 'ng-2026-12-24');
  T('A y B: iguales', mio(A) == mio(B) && A.S().conflicts.length == 0 && B.S().conflicts.length == 0);
  T('B: la pantalla de B enseña la plantilla y la anotación (se repinta tras sincronizar)', (B.tab('rut'), B.clk('[data-a=plsec][data-v=pl]'), /Semana de A/.test(B.d.querySelector('#app').textContent)) && (B.tab('cal'), B.w.eval("CG.sel='2026-12-24';render()"), /Nochebuena/.test(B.d.querySelector('#app').textContent)));
  B.w.eval("RUTS='mis';CG=cgNuevo()");

  // 4. Cambios en B (renombrar plantilla, editar anotación) llegan a A; borrar en A llega a B (lápida)
  await edit(B, `st.plsem.find(p=>p.name=='Semana de A').name='Semana de A (editada en B)';st.notasgen[0].text='Nochebuena: solo movilidad';save()`);
  await sync(B); await sync(A);
  T('A: ve el cambio de nombre y el de la anotación', A.S().plsem.some(p => p.name == 'Semana de A (editada en B)') && A.S().notasgen[0].text == 'Nochebuena: solo movilidad' && A.S().conflicts.length == 0);
  await edit(A, `st.plsem=st.plsem.filter(p=>p.id=='wt-legado');st.notasgen=[];save()`);
  await sync(A); await sync(B);
  T('B: ve el borrado de la plantilla y de la anotación (lápidas)', B.S().plsem.length == 1 && B.S().plsem[0].id == 'wt-legado' && B.S().notasgen.length == 0 && mio(A) == mio(B));

  // 5. Borrar la plantilla recuperada en un dispositivo: no vuelve ni en él ni en el otro (marcador) aunque se arranque de nuevo
  await edit(A, `st.plsem=[];save()`); await sync(A); await sync(B);
  T('borrar la plantilla recuperada: desaparece en los dos', A.S().plsem.length == 0 && B.S().plsem.length == 0 && A.S().semMig == 1 && B.S().semMig == 1);
  A.close(); A = disp(idbA); await A.ready(); await sync(A); await sync(B);
  T('…y tras cerrar y reabrir la app, y sincronizar, NO vuelve a aparecer (la semana antigua sigue ahí, pero ya está recuperada)', A.S().plsem.length == 0 && B.S().plsem.length == 0 && J(A.S().week) == J(B.S().week) && Object.keys(A.S().week).length == 2);

  // 6. Conflictos: se edita lo mismo en A y en B sin sincronizar entre medias (plantilla y anotación general)
  await edit(A, `(()=>{const p=plsCrea('Para conflicto');st.notasgen=[{id:'ng-2026-12-25',date:'2026-12-25',text:'Navidad'}];save()})()`); await sync(A); await sync(B);
  await edit(A, `st.plsem.find(p=>p.name=='Para conflicto').name='Nombre de A';st.notasgen[0].text='Texto de A';save()`); await pausa(8);
  await edit(B, `st.plsem.find(p=>p.name=='Para conflicto').name='Nombre de B';st.notasgen[0].text='Texto de B';save()`);
  await sync(B); await sync(A); await sync(B);
  const cfA = A.S().conflicts;
  T('conflicto: gana la versión más reciente (B) para la plantilla y para la anotación', A.S().plsem.some(p => p.name == 'Nombre de B') && A.S().notasgen[0].text == 'Texto de B');
  T('conflicto: las versiones perdedoras se guardan (una de «plantillasem» y una de «notagen»), con nombre legible en pantalla', cfA.length == 2 && cfA.some(c => c.kind == 'plantillasem' && c.data.name == 'Nombre de A') && cfA.some(c => c.kind == 'notagen' && c.data.text == 'Texto de A') && (A.tab('dat'), /Plantilla semanal/.test(A.d.body.textContent) && /Anotación general del calendario/.test(A.d.body.textContent)));
  T('conflicto: A y B ven lo mismo y no discuten más', mio(A) == mio(B) && B.S().conflicts.length == 2 && pend(A) == 0 && pend(B) == 0);
  A.tab('dat'); A.clk('[data-a=sycuse]'); await A.flush();
  T('usar la versión guardada intercambia las dos (no se pierde ninguna) para un tipo nuevo', A.S().conflicts.length == 2 && (A.S().plsem.some(p => p.name == 'Nombre de A') || A.S().notasgen[0].text == 'Texto de A'));
  await sync(A); await sync(B); T('…y se sincroniza a B', mio(A) == mio(B));

  // 7. Dos dispositivos con la semana antigua SIN sincronizar (sin red) la recuperan por su cuenta y, al conectarse, no hay duplicados ni conflictos
  nube.sinRed = true;
  const idbC = new IDBFactory(), idbD = new IDBFactory();
  let C = disp(idbC, { seed: true }), D = disp(idbD, { seed: true }); await C.ready(); await D.ready();
  T('C y D (sin red): cada uno la recupera por su cuenta, con la MISMA plantilla (mismo id y mismo contenido)', C.S().plsem.length == 1 && D.S().plsem.length == 1 && J(canon(C.S().plsem)) == J(canon(D.S().plsem)) && C.S().plsem[0].id == 'wt-legado');
  nube.sinRed = false; nube.files.clear();
  await sync(C); await sync(D); await sync(C);
  T('C y D (al conectarse): una sola plantilla en cada uno, sin duplicados', C.S().plsem.length == 1 && D.S().plsem.length == 1 && regs('plantillasem').filter(r => r.id == 'wt-legado').length >= 1);
  T('C y D: ningún conflicto por la plantilla recuperada (los dos registros son idénticos)', !C.S().conflicts.some(c => c.kind == 'plantillasem') && !D.S().conflicts.some(c => c.kind == 'plantillasem') && mio(C) == mio(D));
  const w1 = nube.escrituras; await sync(C); await sync(D); await sync(C); T('C y D: se quedan en reposo', nube.escrituras == w1);
  // si uno la edita después, el otro recibe la edición (no la «recupera» otra vez)
  await edit(C, `st.plsem[0].name='Mi semana (editada)';save()`); await sync(C); await sync(D);
  T('C y D: una edición posterior de la plantilla recuperada llega al otro', D.S().plsem.length == 1 && D.S().plsem[0].name == 'Mi semana (editada)' && D.S().semMig == 1);

  T('FIN · sin errores de JavaScript en ningún dispositivo', [A, B, C, D].every(X => X.errs.length == 0));
  H0.finish();
})();
