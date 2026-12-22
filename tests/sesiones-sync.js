// PR 5C: sincronización, copias de seguridad y borradores de lo nuevo (sesiones duplicadas, copiadas, movidas y repetidas; semanas; guardar como rutina o plantilla; vínculo con una lesión; «Aplicar a sesiones futuras»; «Última vez»).
// Varios «dispositivos» (ventanas jsdom con su propia IndexedDB) contra una nube simulada de Google Drive. Usa el proveedor REAL (js/13-drive.js) y el motor REAL (js/12-sync.js); solo se simulan Google y la red. Datos ficticios.
// Lo que se vigila: ids propios (nada se pisa ni se duplica al sincronizar), el vínculo con la lesión viaja y se conserva, un vínculo huérfano se lee como «sin vincular» sin errores,
// trabajar sin conexión y sincronizar después, exportar e importar una copia (también una antigua sin lo nuevo) y que una hoja o un borrador abiertos no se pierdan ni rompan cuando llega un cambio de otro dispositivo.
process.env.TZ = 'Europe/Madrid';   // con horario de verano: las fechas de las copias deben seguir siendo consecutivas el día del cambio de hora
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
  N.instalar = w => {
    w.fetch = N.fetch;
    w.google = { accounts: { oauth2: {
      initTokenClient: c => ({ requestAccessToken: () => setTimeout(() => c.callback({ access_token: 'TOK', expires_in: '3599' }), 5) }),
      hasGrantedAllScopes: () => true, revoke: (t, cb) => cb && cb() } } };
  };
  return N;
}
const J = JSON.stringify, cp = o => JSON.parse(JSON.stringify(o));
// ¿Lleva algo del paciente, de sus lesiones, de sus fechas o de sus anotaciones? (ids entre comillas: los ids son aleatorios y una subcadena como «ks» podría salir por casualidad)
const personal = o => /"ks"|Paciente Demo S|"fa"|"fb"|"les"|Anotación/.test(JSON.stringify(o)) || (o.days || []).some(d => (d.ses || []).some(x => 'date' in x || 'les' in x || 'o' in x));
const suma = (f, n) => new Date(Date.UTC(+f.slice(0, 4), +f.slice(5, 7) - 1, +f.slice(8)) + n * 864e5).toISOString().slice(0, 10);   // referencia independiente del código probado

(async () => {
  const H0 = open({ seed: false, wait: 1 }), { T } = H0;
  const nube = crearNube();
  const disp = (idb, o) => open(Object.assign({ idb, wait: 400, seed: false, before: w => { nube.instalar(w); if (nube.sinRed) w.console.error = () => {}; },   // sin conexión la app avisa por consola (esperado): se calla para no ensuciar la salida

    ls: { plan_cid: CID, plan_sync_on: '1', plan_tok: JSON.stringify({ t: 'TOK', e: Date.now() + 3600e3 }) } }, o || {}));
  const sync = async D => { await D.w.eval('Sync.ahora()'); await D.flush(); };
  const pend = D => D.Datos.pendientes();
  const edit = async (D, js) => { D.w.eval(js); await D.flush(); };
  const pausa = ms => new Promise(r => setTimeout(r, ms));
  const KS = D => D.S().clients.find(x => x.id == 'ks');
  // Lo que importa de un dispositivo para esta prueba (las sesiones en su orden, las lesiones, las rutinas, las plantillas y los conflictos)
  const mio = D => J(canon({ plans: KS(D).plans, cases: KS(D).cases.map(f => ({ id: f.id, name: f.name, status: f.status })), routines: D.S().routines, plsem: D.S().plsem || [], notasdia: KS(D).notasdia || [] }));
  const ids = D => KS(D).plans.map(p => p.id).sort();
  const mudo = (D, si) => D.w.eval(si ? 'window.__ce=console.error;console.error=function(){}' : 'console.error=window.__ce||console.error');
  const nombres = (D, f) => D.w.eval(`entDia(st.clients.find(x=>x.id=='ks'),${J(f)}).map(s=>s.nombre)`);

  // ---- 1. A: un paciente con sesiones y lesiones, y todas las operaciones nuevas ----
  const idbA = new IDBFactory(); let A = disp(idbA, { seed: true }); await A.ready();
  const HOY = A.w.eval('today()'), dd = n => suma(HOY, n);
  const [X, Y, Z] = A.w.eval('all().filter(e=>!isoOf(e)).slice(0,3).map(e=>e.id)');
  const it = (e, o) => Object.assign({ e, sets: 3, reps: '10', hold: 30, rest: 90, load: '', note: '' }, o || {});
  const SER = [{ reps: '8', load: '40 kg' }, { reps: '6', load: '45 kg' }, { reps: '5', load: '50 kg' }];
  const pl = (id, f, nombre, items, o, ex) => Object.assign({ id, date: f, name: nombre, note: '', cre: dd(-60), o, items }, ex || {});
  // La semana de referencia: la que contiene dd(-14) (lunes a domingo); dos sesiones el mismo día para ver el orden
  const LO = A.w.eval(`entLunes(${J(dd(-14))})`), dl = n => suma(LO, n);
  const base = [pl('sa', dl(0), 'Fuerza A', [it(X, { sets: 3, reps: '8', load: '60 kg' }), it(Y, { sets: '3', reps: '8', load: '40 kg', ser: cp(SER) })], 0, { les: 'fa' }),
    pl('sb', dl(0), 'Movilidad', [it(Z, { mod: 't', sets: 3, hold: '45' })], 1), pl('sc', dl(2), 'Fuerza B', [it(X, { sets: 4, reps: '6', load: '2 × 20 kg' })], 0, { les: 'fa' }),
    pl('sd', dl(4), 'Libre', [it(Y, { sets: 2, reps: '12' })], 0), pl('sf', dd(3), 'Futura 1', [it(X, { sets: 3, reps: '10', load: '50 kg' })], 0), pl('sg', dd(5), 'Futura 2', [it(X, { sets: 3, reps: '10', load: '55 kg' })], 0)];
  const cases = [{ id: 'fa', name: 'Hombro (ficticia)', status: 'Activa', opened: dd(-30), zones: [], entries: [] }, { id: 'fb', name: 'Tobillo (ficticia)', status: 'Alta', opened: dd(-90), closed: dd(-60), zones: [], entries: [] }];
  await edit(A, `st.clients.push(${J({ id: 'ks', name: 'Paciente Demo S', notes: '', plans: base, weeks: [], cases, notasdia: [{ id: 'nd-ks-' + dd(-14), date: dd(-14), text: 'Anotación que NO se copia' }] })});save();render()`);
  await sync(A);
  T('1 · A: el paciente de prueba está y todo ha subido', KS(A).plans.length == 6 && pend(A) == 0 && nube.files.size == 1);

  // Las operaciones nuevas, de una en una, con las funciones reales
  const op = js => A.w.eval(`(()=>{const c=st.clients.find(x=>x.id=='ks');const r=${js};save();return r})()`);
  const dup = cp(op(`sacDuplica(c,'p:sa')`));
  const cop = cp(op(`sacCopia(c,'p:sb',${J(dd(9))})`));
  const mov = cp(op(`sacMueve(c,'p:sd',${J(dl(5))})`));
  const sem = cp(op(`sacSemanaCopia(c,${J(dl(0))},${J(dd(21))})`));
  const rep = cp(op(`sacRepite(c,${J(dl(0))},2)`));
  const rut = cp(op(`sacRutina(c,'p:sa')`));
  const pls = cp(op(`sacPlantilla(c,${J(dl(0))},'Semana S')`));
  await A.flush();
  T('1 · duplicar: copia independiente (otro id) con su «(copia)», conserva el vínculo con la lesión y deja la original', !!dup && dup.id != 'sa' && dup.name == 'Fuerza A (copia)' && dup.les == 'fa' && KS(A).plans.some(p => p.id == 'sa' && p.name == 'Fuerza A'));
  T('1 · copiar a otra fecha: otra sesión con otro id y la original intacta', !!cop && cop.id != 'sb' && cop.date == dd(9) && KS(A).plans.find(p => p.id == 'sb').date == dl(0));
  T('1 · mover: es la MISMA sesión (mismo id) con otra fecha', !!mov && mov.id == 'sd' && mov.date == dl(5) && KS(A).plans.filter(p => p.id == 'sd').length == 1);
  const LD = A.w.eval(`entLunes(${J(dd(21))})`);   // lunes de la semana de destino
  T('1 · copiar la semana: las 5 sesiones de la semana (sa, su duplicada, sb, sc y sd movida) llegan al MISMO día de la semana destino, con sus vínculos; las anotaciones no se copian', sem.length == 5
    && J(sem.map(p => p.date).sort()) == J([LD, LD, LD, suma(LD, 2), suma(LD, 5)].sort()) && sem.filter(p => p.les == 'fa').length == 3 && KS(A).notasdia.length == 1 && KS(A).notasdia[0].date == dd(-14));
  T('1 · repetir la semana 2 veces: 2 × las 5 sesiones de la semana (cada una con su id)', rep.length == 10 && new Set(rep.map(p => p.id)).size == 10 && rep.every(p => p.id.startsWith('p')));
  T('1 · guardar como rutina: sin nada del paciente (ni fecha, ni vínculo, ni nota)', !!rut && !('les' in rut) && !('date' in rut) && rut.name == 'Fuerza A' && A.S().routines.some(r => r.id == rut.id));
  T('1 · guardar la semana como plantilla: sin paciente, fechas, vínculos ni anotaciones', !!pls && pls.name == 'Semana S' && pls.days.flatMap(d => d.ses).length == 5 && !personal(pls) && A.S().plsem.some(p => p.id == pls.id));
  // Aplicar a sesiones futuras: solo las dos futuras (sf y sg) y solo la carga; la sesión de referencia y el pasado no se tocan
  const aplic = cp(A.w.eval(`(()=>{const c=st.clients.find(x=>x.id=='ks'),ref=c.plans.find(p=>p.id=='sa').items[0],ob=sfuObjetivos(c,ref.e,${J(dl(0))},'p:sa',today()).filter(o=>o.sid=='p:sf'||o.sid=='p:sg');const r=sfuAplica(c,ref,['load'],ob.map(o=>({sid:o.sid,j:o.j})),${J(dl(0))},'p:sa',today());save();return r})()`));
  await A.flush();
  T('1 · aplicar a sesiones futuras: cambia la carga de esas dos y nada más', aplic.ok && aplic.n == 2 && KS(A).plans.find(p => p.id == 'sf').items[0].load == '60 kg' && KS(A).plans.find(p => p.id == 'sg').items[0].load == '60 kg'
    && KS(A).plans.find(p => p.id == 'sf').items[0].reps == '10' && KS(A).plans.find(p => p.id == 'sc').items[0].load == '2 × 20 kg');
  // Vincular otra sesión a la lesión con alta
  op(`sacVinPon(c,c.plans.find(p=>p.id=='sb'),'fb')`); await A.flush();
  T('1 · vincular una sesión a una lesión (también a una con alta)', KS(A).plans.find(p => p.id == 'sb').les == 'fb');
  const totalA = KS(A).plans.length;
  await sync(A);
  T('1 · A: todo subido sin errores', pend(A) == 0 && A.errs.length == 0 && KS(A).plans.length == totalA && new Set(ids(A)).size == totalA);

  // ---- 2. B (dispositivo nuevo): recibe exactamente lo mismo ----
  const idbB = new IDBFactory(); let B = disp(idbB); await B.ready(); await sync(B);
  T('2 · B: recibe el paciente con las MISMAS sesiones (cada una con su id), lesiones, rutina y plantilla', mio(B) == mio(A) && KS(B).plans.length == totalA);
  T('2 · B: los vínculos con lesión viajan (la duplicada y las de origen) y la sesión vinculada a la lesión con alta', KS(B).plans.find(p => p.id == dup.id).les == 'fa' && KS(B).plans.find(p => p.id == 'sc').les == 'fa' && KS(B).plans.find(p => p.id == 'sb').les == 'fb');
  T('2 · B: las series personalizadas, las modalidades y las cargas con implementos llegan intactas', J(canon(KS(B).plans.find(p => p.id == 'sa').items[1].ser)) == J(canon(SER)) && KS(B).plans.find(p => p.id == 'sb').items[0].mod == 't' && KS(B).plans.find(p => p.id == 'sc').items[0].load == '2 × 20 kg');
  T('2 · B: lo que la plantilla guardó no lleva ningún dato personal', !personal(B.S().plsem.find(p => p.id == pls.id)) && !personal(B.S().routines.find(r => r.id == rut.id)));
  T('2 · B: el orden de las sesiones de un día es el mismo (el del día)', J(nombres(B, dl(0))) == J(nombres(A, dl(0))));
  T('2 · A y B: sin conflictos ni errores y en reposo no se vuelve a escribir', KS(A).cases.length == 2 && A.S().conflicts.length == 0 && B.S().conflicts.length == 0 && B.errs.length == 0);
  { const w0 = nube.escrituras; await sync(A); await sync(B); T('2 · A y B: en reposo no se escribe nada más', nube.escrituras == w0 && pend(A) == 0 && pend(B) == 0); }
  T('2 · en B se ve el calendario y la lesión con sus sesiones vinculadas (sin errores)', (B.tab('cli'), B.clk('[data-a=pback]'), B.clk('#plist [data-a=selc][data-id=ks]'), B.clk('[data-a=ptab][data-v=cli]'), B.clk('[data-a=fgo][data-id=fa]'), /Sesiones vinculadas/.test(B.d.querySelector('#app').textContent) && B.errs.length == 0));

  // ---- 3. Cambios en B llegan a A: mover una sesión, cambiar y quitar un vínculo ----
  await edit(B, `(()=>{const c=st.clients.find(x=>x.id=='ks');sacMueve(c,'p:sc',${J(dl(6))});sacVinPon(c,c.plans.find(p=>p.id=='sa'),'');sacVinPon(c,c.plans.find(p=>p.id=='sb'),'fa');save()})()`);
  await sync(B); await sync(A);
  T('3 · A: ve la sesión movida (misma id, otra fecha), el vínculo quitado y el vínculo cambiado', KS(A).plans.find(p => p.id == 'sc').date == dl(6) && !('les' in KS(A).plans.find(p => p.id == 'sa')) && KS(A).plans.find(p => p.id == 'sb').les == 'fa' && A.S().conflicts.length == 0 && mio(A) == mio(B));

  // ---- 4. Borrar una lesión en B: sus sesiones se conservan y solo pierden el vínculo; en A también ----
  await edit(B, `(()=>{const c=st.clients.find(x=>x.id=='ks');sacDesvincula(c,'fa');c.cases=c.cases.filter(f=>f.id!='fa');save()})()`);
  await sync(B); await sync(A);
  T('4 · A: la lesión borrada ya no está, sus sesiones SIGUEN y sin vínculo', !KS(A).cases.some(f => f.id == 'fa') && KS(A).plans.length == totalA && !KS(A).plans.some(p => p.les == 'fa') && KS(A).plans.find(p => p.id == dup.id) && A.S().conflicts.length == 0 && mio(A) == mio(B));
  // Vínculo huérfano por una edición a la vez: A vincula una sesión a 'fb' mientras B borra 'fb'
  await edit(A, `(()=>{const c=st.clients.find(x=>x.id=='ks');sacVinPon(c,c.plans.find(p=>p.id=='sg'),'fb');save()})()`);
  await pausa(8);
  await edit(B, `(()=>{const c=st.clients.find(x=>x.id=='ks');sacDesvincula(c,'fb');c.cases=c.cases.filter(f=>f.id!='fb');save()})()`);
  await sync(B); await sync(A); await sync(B);
  const huerfana = KS(A).plans.find(p => p.id == 'sg');
  T('4 · vínculo huérfano (A vinculó y B borró la lesión a la vez): la sesión sigue, el vínculo se lee como «sin vincular» y nada falla', !!huerfana && KS(A).cases.length == 0 && A.w.eval(`sacLes(st.clients.find(x=>x.id=='ks'),sacSes(st.clients.find(x=>x.id=='ks'),'p:sg'))`) === null && mio(A) == mio(B));
  T('4 · …y se puede ver en pantalla (calendario, lesión y Progreso) sin errores en ninguno', (A.tab('cli'), A.clk('[data-a=pback]'), A.clk('#plist [data-a=selc][data-id=ks]'), A.clk('[data-a=ptab][data-v=ej]'), A.clk('[data-a=ptab][data-v=pro]'), A.errs.length == 0 && B.errs.length == 0));

  // ---- 5. Trabajo sin conexión en dos dispositivos: dos sesiones nuevas distintas, nada se pisa ni se duplica ----
  nube.sinRed = true; mudo(A, true); mudo(B, true);
  const antes = KS(A).plans.length;
  await edit(A, `(()=>{const c=st.clients.find(x=>x.id=='ks');sacCopia(c,'p:sa',${J(dd(12))});save()})()`);
  await edit(B, `(()=>{const c=st.clients.find(x=>x.id=='ks');sacCopia(c,'p:sb',${J(dd(13))});sacRepite(c,${J(dl(0))},1);save()})()`);
  const nB = KS(B).plans.length - antes;   // 1 + las de la semana repetida
  nube.sinRed = false; mudo(A, false); mudo(B, false);
  await sync(A); await sync(B); await sync(A);
  T('5 · tras volver la conexión, los dos tienen las sesiones de los dos (cada una con su id) y son iguales', KS(A).plans.length == antes + 1 + nB && KS(B).plans.length == antes + 1 + nB && new Set(ids(A)).size == KS(A).plans.length && mio(A) == mio(B));
  T('5 · sin conflictos (no hay nada que se pisara: cada sesión nueva tiene su registro)', A.S().conflicts.length == 0 && B.S().conflicts.length == 0 && pend(A) == 0 && pend(B) == 0);
  { const w1 = nube.escrituras; await sync(A); await sync(B); T('5 · y se quedan en reposo', nube.escrituras == w1); }

  // ---- 6. Editar lo mismo a la vez: se conserva la más reciente y la otra queda como conflicto restaurable ----
  await edit(A, `(()=>{const c=st.clients.find(x=>x.id=='ks');c.plans.find(p=>p.id=='sd').items[0].load='70 kg';save()})()`); await pausa(8);
  await edit(B, `(()=>{const c=st.clients.find(x=>x.id=='ks');c.plans.find(p=>p.id=='sd').items[0].load='75 kg';save()})()`);
  await sync(B); await sync(A); await sync(B);
  T('6 · dos ediciones de la MISMA sesión a la vez: gana la más reciente, la otra se guarda como conflicto (restaurable) y los dos ven lo mismo', KS(A).plans.find(p => p.id == 'sd').items[0].load == '75 kg' && A.S().conflicts.length == 1 && A.S().conflicts[0].kind == 'plan' && mio(A) == mio(B));

  // ---- 7. Hojas y borradores abiertos cuando llega un cambio de otro dispositivo ----
  A.tab('cli'); A.clk('[data-a=pback]'); A.clk('#plist [data-a=selc][data-id=ks]'); A.clk('[data-a=ptab][data-v=ej]');
  A.w.eval(`calIr('ent',${J(dl(0))})`);
  const eid = sid => 'ent-' + sid.replace(/[^\w-]/g, '-');
  // 7a. Hoja «Copiar a otra fecha» abierta sobre una sesión que otro dispositivo elimina
  A.w.eval(`ENTS.clear()`);
  A.w.eval(`sacAbre({t:'cop',cid:'ks',sid:'p:sb',fecha:${J(dl(0))},sel:${J(dd(8))}})`);
  T('7 · (A) la hoja de copiar está abierta (pantalla completa, fuera de la app)', A.w.eval('!!SAC') && !!A.d.querySelector('#sacov .sac-l') && !A.d.querySelector('#app #sacov'));
  await edit(B, `(()=>{const c=st.clients.find(x=>x.id=='ks');entQuita(c,'p:sb');save()})()`);
  await sync(B); await sync(A);
  T('7 · (A) al llegar el borrado de esa sesión, la hoja se cierra sola y sin errores (no copia nada)', A.w.eval('SAC') === null && A.d.querySelector('#sacov').innerHTML == '' && !KS(A).plans.some(p => p.id == 'sb') && A.errs.length == 0);
  // 7b. Un borrador (editando otra sesión) con cambios sin guardar sobrevive a la llegada de cambios del mismo paciente
  A.w.eval(`calIr('ent',${J(dl(0))})`); A.clk(`#${eid('p:sa')} [data-a=entop]`); A.clk(`#${eid('p:sa')} [data-a=entedit]`);
  A.set('#aen', 'Nombre sin guardar');
  T('7 · (A) el borrador tiene cambios sin guardar', A.w.eval('aeSucio()') === true && A.w.eval('aed.cid') == 'ks');
  await edit(B, `(()=>{const c=st.clients.find(x=>x.id=='ks');sacCopia(c,'p:sc',${J(dd(15))});c.plans.find(p=>p.id=='sd').items[0].load='80 kg';save()})()`);
  await sync(B); await sync(A);
  T('7 · (A) llegan cambios del mismo paciente y el borrador sigue ahí, con su paciente y su texto', A.w.eval('aed&&aed.cid') == 'ks' && A.w.eval('aed.draft.name') == 'Nombre sin guardar' && KS(A).plans.find(p => p.id == 'sd').items[0].load == '80 kg');
  A.clk('[data-a=aesave]'); await A.flush();
  T('7 · (A) al guardar el borrador se guarda en SU sesión (y no se pierde lo que llegó)', KS(A).plans.find(p => p.id == 'sa').name == 'Nombre sin guardar' && KS(A).plans.find(p => p.id == 'sd').items[0].load == '80 kg');
  await sync(A); await sync(B);
  T('7 · y los dos terminan iguales, sin conflictos nuevos y sin errores', mio(A) == mio(B) && A.errs.length == 0 && B.errs.length == 0);

  // ---- 8. Copias de seguridad: exportar e importar ----
  A.tab('dat'); A.w.__ok = true; A.clk('[data-a=exp]'); const bk = A.d.querySelector('#bk').value, doc = JSON.parse(bk);
  const kb = doc.clients.find(x => x.id == 'ks');
  T('8 · la copia incluye todo lo nuevo: sesiones con su `o`, `cre`, vínculos y series, rutinas y plantillas', kb.plans.length == KS(A).plans.length && kb.plans.every(p => typeof p.o == 'number') && kb.plans.some(p => p.les) && J(canon(doc)) == J(canon(A.S())));
  T('8 · y no lleva nada del ámbito de la pantalla (hojas, borradores, estado de «Última vez»)', (() => { const K = new Set(); (function r(o) { if (o && typeof o == 'object') for (const k in o) { K.add(k); r(o[k]); } })(doc); return ![...K].some(k => /^(uvz|sac|sfu|SAC|SFU)/.test(k)); })());
  // Importar en C (dispositivo nuevo, sin sincronizar): queda igual
  nube.sinRed = true;
  const idbC = new IDBFactory(); let C = disp(idbC); await C.ready();
  C.tab('dat'); C.set('#bk', bk); C.w.__ok = true; C.clk('[data-a=imp]'); await C.flush();
  T('8 · importar la copia restaura TODO igual (sesiones, vínculos, series, plantillas)', mio(C) == mio(A) && J(canon(C.S().clients.find(x => x.id == 'ks'))) == J(canon(KS(A))));
  C.close(); let C2 = disp(idbC); await C2.ready();
  T('8 · y sobrevive a cerrar y abrir', mio(C2) == mio(A));
  // Una copia ANTIGUA (sin ningún dato nuevo): se importa sin errores y las sesiones quedan sin vincular
  const viejo = cp(doc); viejo.clients.find(x => x.id == 'ks').plans.forEach(p => { delete p.les; delete p.o; delete p.cre; }); delete viejo.plsem;
  C2.tab('dat'); C2.set('#bk', J(viejo)); C2.w.__ok = true; C2.clk('[data-a=imp]'); await C2.flush();
  T('8 · una copia antigua (sin vínculos, sin orden ni fecha de creación) se importa y las sesiones se leen igual, sin vínculo', KS(C2).plans.length == KS(A).plans.length && !KS(C2).plans.some(p => p.les) && C2.w.eval(`entSesiones(st.clients.find(x=>x.id=='ks')).length`) == KS(A).plans.length && C2.errs.length == 0);
  // Una copia con un vínculo a una lesión que no existe: se importa y se lee como sin vincular
  const raro = cp(doc); raro.clients.find(x => x.id == 'ks').plans.find(p => p.id == 'sd').les = 'no-existe';
  C2.set('#bk', J(raro)); C2.w.__ok = true; C2.clk('[data-a=imp]'); await C2.flush();
  T('8 · una copia con un vínculo a una lesión que no existe se importa y ese vínculo se lee como «sin vincular»', C2.w.eval(`sacLes(st.clients.find(x=>x.id=='ks'),sacSes(st.clients.find(x=>x.id=='ks'),'p:sd'))`) === null && C2.errs.length == 0);
  nube.sinRed = false;

  T('FIN · sin errores de JavaScript en ningún dispositivo', [A, B, C2].every(X => X.errs.length == 0));
  if ([A, B, C2].some(X => X.errs.length)) console.log([A, B, C2].flatMap(X => X.errs).slice(0, 5));
  H0.finish();
})();
