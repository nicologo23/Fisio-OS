// Fugas de las vistas previas de los gestos (red de seguridad, solo lectura: no cambia nada de la app).
// Al empezar a deslizar, la app pinta la pantalla vecina en un «taller» oculto (gsVecinoDOM) y luego restaura las variables que
// guardó a mano (gsSnap/gsRest). Si una acción de navegación cambiara OTRA variable global, la pantalla real se quedaría tocada.
// Esta prueba lo comprueba de forma general: para muchas combinaciones de pantalla × botón × zona compara TODAS las variables
// globales de nivel superior, `st` y el almacenamiento local antes y después de pedir la vista previa.
// Excepciones conocidas y aceptadas por el usuario (14/12/2026): ver EXCEPCIONES.
const fs = require('fs'), path = require('path');
const { open } = require('./lib.js');

// Nombres de variables de nivel superior (let/const/var, también las separadas por comas). Se recoge de más: un nombre que no exista
// como variable global sale «indefinido» antes y después y no molesta.
const JS = path.resolve(__dirname, '..', 'js');
const nombres = new Set();
for (const f of fs.readdirSync(JS).filter(x => x.endsWith('.js'))) {
  const src = fs.readFileSync(path.join(JS, f), 'utf8');
  for (const m of src.matchAll(/\b(?:let|const|var)\s+([A-Za-z_$][\w$]*)/g)) nombres.add(m[1]);
  for (const m of src.matchAll(/\b(?:let|var)\s+[^;\n]*?,\s*([A-Za-z_$][\w$]*)\s*=(?!=)/g)) nombres.add(m[1]);
  for (const m of src.matchAll(/\b(?:let|var)\s+([A-Za-z_$][\w$]*(?:\s*,\s*[A-Za-z_$][\w$]*)+)\s*[;=]/g)) m[1].split(',').forEach(x => nombres.add(x.trim()));
}
// Caso conocido y sin importancia: `_all` es la caché derivada de la biblioteca (vale null hasta que se necesita; no es estado),
// y `prg` (configuración de las gráficas de Progreso) se reinicia al previsualizar Progreso de otro paciente.
const EXCEPCIONES = new Set(['_all', 'prg']);

// Pacientes ficticios con tests (Salto y Dinamometría, con y sin lesión vinculada) para pintar Comparativas y la pestaña Tests de Colectivos
const CMP_DATOS = "if(!st.clients.some(c=>c.id=='zc1'))st.clients.push({id:'zc1',name:'Zeta C',sport:'Fútbol',plans:[],weeks:[],cases:[{id:'zl1',name:'L',status:'Activa',opened:'2026-11-05',estados:[{id:'zh',de:'',a:'Activa',t:'2026-11-05T00:00'}],zones:[],entries:[]}],saltos:[{id:'zs1',date:'2026-11-02',tipo:'CMJ',fps:100,fd:20,fa:60,fi:0},{id:'zs2',date:'2026-12-01',tipo:'CMJ',fps:100,fd:20,fa:70,fi:0,les:'zl1'},{id:'zs3',date:'2026-12-01',tipo:'SJ',fps:100,fd:20,fa:60,les:'zl1'}],dinamos:[{id:'zd1',date:'2026-11-03',gesto:'Extensión',seg:'Rodilla',ang:90,cuerpo:'Sentado',u:'N',izq:200,der:250,peso:70},{id:'zd2',date:'2026-12-02',gesto:'Extensión',seg:'Rodilla',ang:90,cuerpo:'Sentado',u:'N',izq:300,der:280,peso:70}]})";
const H = open({ wait: 900 });
H.run(async ({ w, d, clk, tab, T, errs }) => {
  const ev = s => w.eval(s);
  // Una sola evaluación en el ámbito global que serializa todas las variables (las muy grandes —biblioteca, dibujos— se saltan por tamaño).
  const lista = [...nombres].filter(n => !EXCEPCIONES.has(n));
  const codigo = '(()=>{const o={};const ser=v=>{try{const s=JSON.stringify(v,(k,x)=>typeof x==="function"?"[fn]":(x&&x.nodeType?"[dom]":x));return s&&s.length>200000?"[grande]":s}catch(e){return "[ciclico]"}};' +
    lista.map(n => `try{o[${JSON.stringify(n)}]=typeof ${n}==="undefined"?"[sin definir]":ser(${n})}catch(e){o[${JSON.stringify(n)}]="[tdz]"}`).join('') + 'return o})()';
  const snap = () => {
    const o = ev(codigo);
    o['<st>'] = ev('JSON.stringify(st)');
    o['<localStorage>'] = JSON.stringify(Object.keys(w.localStorage).sort().map(k => [k, w.localStorage.getItem(k)]));
    return o;
  };
  const dif = (a, b) => Object.keys(a).filter(k => a[k] !== b[k]);

  const estados = [
    ['Hoy', () => tab('hoy')],
    ['Pacientes (lista)', () => tab('cli')],
    ['Ficha · Resumen', () => { tab('cli'); clk('[data-a=selc]'); }],
    ...['cli', 'ej', 'pro', 'sal'].map(v => ['Ficha · ' + v, () => { tab('cli'); clk('[data-a=selc]'); clk('[data-a=ptab][data-v=' + v + ']'); }]),
    ['Lesión abierta', () => { tab('cli'); clk('[data-a=selc]'); clk('[data-a=ptab][data-v=cli]'); clk('[data-a=fgo]'); }],
    ['Lesión + nueva anotación', () => { tab('cli'); clk('[data-a=selc]'); clk('[data-a=ptab][data-v=cli]'); clk('[data-a=fgo]'); clk('[data-a=fsec][data-k=nueva]'); }],
    ['Lesión + realizar test', () => { tab('cli'); clk('[data-a=selc]'); clk('[data-a=ptab][data-v=cli]'); clk('[data-a=fgo]'); clk('[data-a=tstles]'); }],
    ['Tests (lista)', () => { tab('cli'); clk('[data-a=selc]'); clk('[data-a=ptab][data-v=sal]'); }],
    ['Tests · Salto', () => { tab('cli'); clk('[data-a=selc]'); clk('[data-a=ptab][data-v=sal]'); clk('[data-a=tstgo][data-v=salto]'); }],
    ['Informes (portada)', () => { ev("INF.v=''"); tab('grp'); }],
    ['Informes · Colectivos', () => { ev("INF.v=''"); tab('grp'); clk('[data-a=infgo][data-v=col]'); clk('[data-a=infmodo][data-v=manual]'); }],
    ['Informes · Colectivos · Lesiones con lista de consulta', () => { ev("INF.v=''"); tab('grp'); clk('[data-a=infgo][data-v=col]'); clk('[data-a=inftab][data-v=les]'); clk('[data-bloque=les-tipo] .inubar'); }],
    ['Informes · Colectivos · Duración (tabla por paciente)', () => { ev("INF.v=''"); tab('grp'); clk('[data-a=infgo][data-v=col]'); clk('[data-a=inftab][data-v=dur]'); clk('[data-a=inffold][data-id=dur-pac]'); }],
    ['Informes · Colectivos · configuración plegada', () => { ev("INF.v=''"); tab('grp'); clk('[data-a=infgo][data-v=col]'); clk('[data-a=infcfg]'); }],
    ['Informes · Individuales (configuración)', () => { ev("INF.v='';INF.ind.id=st.clients[0].id;INF.ind.vista='cfg'"); tab('grp'); clk('[data-a=infgo][data-v=ind]'); }],
    ['Informes · Individuales (vista previa con apartados)', () => { ev("INF.v='';INF.ind.id=st.clients[0].id;INF.ind.vista='prev';(()=>{const c=infiCfgW(st.clients[0].id);['historial','evolucion','anotaciones','objetivos','tests','ejercicio'].forEach(s=>c.sec[s]=true);const x=infiFuentes(st.clients[0],c);c.ev.vars=x.vars.map(z=>z.id);c.an.ids=x.anots.map(a=>a.id);c.ts.ids=x.tests.map(t=>t.id);c.ej.plans=x.ej.plans.map(p=>p.id);c.ej.weeks=x.ej.weeks.map(p=>p.id)})()"); tab('grp'); clk('[data-a=infgo][data-v=ind]'); }],
    ['Informes · Individuales (periodo inválido)', () => { ev("INF.v='';INF.ind.id=st.clients[0].id;INF.ind.vista='prev';infiCfgW(st.clients[0].id).per={sin:false,desde:'2026-02-31',hasta:''}"); tab('grp'); clk('[data-a=infgo][data-v=ind]'); }],
    ['Informes · Comparativas', () => { ev("INF.v=''"); tab('grp'); clk('[data-a=infgo][data-v=cmp]'); clk('[data-a=infmodo][data-v=grupos]'); }],
    ['Informes · Comparativas (comparación con tests)', () => { ev(CMP_DATOS); ev("INF.v=''"); tab('grp'); clk('[data-a=infgo][data-v=cmp]'); }],
    ['Informes · Comparativas (evolución, configuración plegada)', () => { ev(CMP_DATOS); ev("INF.v=''"); tab('grp'); clk('[data-a=infgo][data-v=cmp]'); clk('[data-a=inftstcfg]'); clk('[data-a=inftstvista][data-v=evo]'); }],
    ['Informes · Colectivos · Tests', () => { ev(CMP_DATOS); ev("INF.v=''"); tab('grp'); clk('[data-a=infgo][data-v=col]'); clk('[data-a=inftab][data-v=tes]'); }],
    ['Informes · Comparativas (periodo inválido)', () => { ev("INF.v=''"); tab('grp'); clk('[data-a=infgo][data-v=cmp]'); ev("INF.cmp.per={sin:false,desde:'2026-12-31',hasta:'2026-01-01'};render()"); }],
    ['Informes · Exportar PDF (individual)', () => { ev("INF.v='';INF.ind.id=st.clients[0].id;INF.ind.vista='prev'"); tab('grp'); clk('[data-a=infgo][data-v=ind]'); clk('[data-a=infxabre][data-v=ind]'); }],
    ['Informes · Exportar PDF (colectivo)', () => { ev(CMP_DATOS); ev("INF.v=''"); tab('grp'); clk('[data-a=infgo][data-v=col]'); clk('[data-a=infxabre][data-v=col]'); }],
    ['Informes · Exportar PDF (comparativa)', () => { ev(CMP_DATOS); ev("INF.v=''"); tab('grp'); clk('[data-a=infgo][data-v=cmp]'); clk('[data-a=infxabre][data-v=cmp]'); }],
    ['Informes · Gestionar grupos', () => { ev("INF.v=''"); tab('grp'); clk('[data-a=infgo][data-v=gest]'); }],
    ['Biblioteca', () => tab('lib')],
    // PR 5B (v-82): Calendario general, Rutinas › Plantillas semanales y una ficha abierta DESDE el calendario (con «‹ Calendario» activo: CG.vol). Cada estado parte de cero para no arrastrar filtros ni borradores de otro.
    ['Calendario general', () => { ev("CG=cgNuevo();RUTS='mis'"); tab('cal'); }],
    ['Calendario general · filtro de paciente y panel de filtros', () => { ev("CG=cgNuevo();RUTS='mis';CG.fp=st.clients[0].id;CG.fo=true"); tab('cal'); }],
    ['Calendario general · selector de paciente para añadir sesión', () => { ev("CG=cgNuevo();RUTS='mis';CG.pick={q:''}"); tab('cal'); }],
    ['Rutinas · Plantillas semanales', () => { ev("CG=cgNuevo();RUTS='pl'"); tab('rut'); }],
    ['Rutinas · Plantillas semanales · una plantilla abierta', () => { ev("CG=cgNuevo();RUTS='pl';st.plsem=st.plsem||[];(st.plsem.some(p=>p.id=='wt-prueba')||st.plsem.push(plsAsegura({id:'wt-prueba',name:'Prueba',note:'',cre:today()})));PLU=plsNuevoUI();PLU.id='wt-prueba'"); tab('rut'); }],
    ['Ficha abierta desde el Calendario general («‹ Calendario» activo)', () => { ev("CG=cgNuevo();RUTS='mis'"); tab('cal'); ev("cgFicha(st.clients[0].id)"); }],
    ['Ficha abierta desde el Calendario general · otra subpestaña', () => { ev("CG=cgNuevo();RUTS='mis'"); tab('cal'); ev("cgFicha(st.clients[0].id)"); clk('[data-a=ptab][data-v=pro]'); }],
  ];
  const botones = ['[data-a=tab][data-k=hoy]', '[data-a=tab][data-k=cli]', '[data-a=tab][data-k=grp]', '[data-a=pback]', '[data-a=fback]', '[data-a=tstback]', '[data-a=tstlvol]',
    '[data-a=ptab][data-v=res]', '[data-a=ptab][data-v=cli]', '[data-a=ptab][data-v=ej]', '[data-a=ptab][data-v=pro]', '[data-a=ptab][data-v=sal]', '[data-a=ptog]'];

  const aviso = console.log; console.log = (...a) => { if (!/^\s*\(no existe/.test(String(a[0]))) aviso(...a); };   // los botones que no existen en un estado son normales
  let total = 0, conVista = 0; const fugas = [];
  for (const [nombre, ir] of estados) {
    ir(); let a = snap();   // se parte del estado de pantalla y se comprueba tras CADA vista previa; si una dejara algo cambiado, se vuelve a empezar desde cero
    for (const sel of botones) for (const zona of ['main', 'sub', 'det']) {
      let r;
      try { r = ev(`gsVecinoDOM(${JSON.stringify(sel)},${JSON.stringify(zona)})`); } catch (e) { r = 'ERR ' + e.message; fugas.push({ nombre, sel, zona, vars: ['<excepción: ' + e.message + '>'] }); }
      const b = snap(); total++; if (r != null && !String(r).startsWith('ERR')) conVista++;
      const df = dif(a, b); if (df.length) { fugas.push({ nombre, sel, zona, vars: df }); ir(); a = snap(); }
    }
  }
  console.log = aviso;
  ev("CG=cgNuevo();RUTS='mis';PLU=plsNuevoUI();st.plsem=(st.plsem||[]).filter(p=>p.id!='wt-prueba')");

  T('la prueba recorre muchas combinaciones (' + total + ')', total >= 400);
  T('y de ellas muchas generan de verdad una vista previa (' + conVista + '), así la prueba no pasa «en vacío»', conVista >= 150);
  T('se vigilan bastantes variables globales (' + lista.length + ')', lista.length > 150);
  T('ninguna vista previa deja cambiada una variable global, `st` ni el almacenamiento local' + (fugas.length ? ' → ' + fugas.slice(0, 5).map(f => f.nombre + ' | ' + f.sel + ' | ' + f.zona + ' → ' + f.vars.join(',')).join(' ;; ') : ''), fugas.length === 0);
  T('sin errores de JavaScript durante la prueba', errs.length === 0);

  // Control positivo: si una vista previa SÍ dejara una variable tocada, la prueba debe detectarlo.
  tab('cli'); clk('[data-a=selc]'); clk('[data-a=ptab][data-v=cli]'); clk('[data-a=fgo]');
  ev('window.__orig=gsVecinoDOM;gsVecinoDOM=function(s,k){const r=window.__orig(s,k);fpPlg=!fpPlg;return r}');
  const a = snap(); ev("gsVecinoDOM('[data-a=fback]','det')"); const b = snap();
  T('control: la prueba detecta una variable que una vista previa deje cambiada (fpPlg)', dif(a, b).includes('fpPlg'));
  ev('gsVecinoDOM=window.__orig');
  T('control: la excepción conocida `prg` es la única reservada y `_all` la caché', [...EXCEPCIONES].sort().join() === '_all,prg');
});
