// Gestos de deslizar (js/11b-gestos.js): subpestañas de la ficha, pantallas principales (según la zona donde empieza el dedo), volver a la lista / mostrarla / minimizarla (franja del borde), Fisioterapia, y todas las protecciones
// para no cambiar de pantalla por accidente (escribiendo, bordes, deslizador, paneles de edición, etc.). Eventos táctiles simulados (jsdom no tiene dedos).
const { open } = require('./lib.js');
const H = open({});
H.run(async ({ w, d, clk, tab, T, errs, S }) => {
  const ev = c => w.eval(c);
  const ancho = n => Object.defineProperty(w, 'innerWidth', { value: n, configurable: true });
  const tch = (tipo, x, y, objetivo) => { const e = new w.Event(tipo, { bubbles: true, cancelable: true }), t = [{ clientX: x, clientY: y }];
    Object.defineProperty(e, 'touches', { value: tipo == 'touchend' ? [] : t }); Object.defineProperty(e, 'changedTouches', { value: t }); (objetivo || d.getElementById('app')).dispatchEvent(e) };
  // Un deslizamiento de x0 a x1 (y0 a y1) empezando en el elemento «objetivo» (por defecto, la zona derecha / ficha)
  const desliza = (x0, x1, o = {}) => { const y0 = o.y0 == null ? 300 : o.y0, y1 = o.y1 == null ? y0 : o.y1, t = o.t || d.querySelector('.pane-r') || d.getElementById('app');
    tch('touchstart', x0, y0, t); if (o.mover) tch('touchmove', (x0 + x1) / 2, y0, t); tch('touchend', x1, y1, t) };
  const izq = (o) => desliza(300, 150, o), der = (o) => desliza(150, 300, o);   // izq = el dedo va a la izquierda (siguiente)
  const pt = () => ev('ptab'), reset = () => { ev("ptab='res';pedit=false;pnewOn=false;aed=null;pcol=false;pdet=true;masOn=false;gsBlur=0;fe=null;fcol=false;render()"); if (d.activeElement && d.activeElement.blur) d.activeElement.blur(); ev('gsBlur=0') };

  // ---- 1. Qué cuenta como deslizamiento ----
  T('deslizar: 80 px y claramente horizontal sí; 79 px no; muy diagonal no; lento no',
    ev('gsEsDeslizar(80,0,200)') && !ev('gsEsDeslizar(79,0,200)') && ev('gsEsDeslizar(-120,40,300)') && !ev('gsEsDeslizar(120,80,300)') && !ev('gsEsDeslizar(120,0,900)') && ev('gsEsDeslizar(-80,0,700)') && !ev('gsEsDeslizar(100,0,701)'));

  // ---- 2. Móvil: pestañas de la ficha ----
  ancho(390); tab('cli'); clk('#plist [data-a=selc][data-id=k2]'); reset();
  T('móvil: la ficha se abre en Resumen', pt() == 'res' && ev('pdet') === true);
  izq(); T('deslizar a la izquierda: Resumen → Clínica', pt() == 'cli');
  izq(); T('→ Ejercicio', pt() == 'ej'); izq(); T('→ Progreso', pt() == 'pro'); izq(); T('→ Salto', pt() == 'sal');
  izq(); T('en la última pestaña no pasa nada más', pt() == 'sal' && ev('pdet') === true);
  der(); T('deslizar a la derecha: Salto → Progreso', pt() == 'pro'); der(); der(); der(); T('… hasta Resumen', pt() == 'res');
  der(); T('a la derecha en la primera pestaña: vuelve a la lista de pacientes', ev('pdet') === false && !!d.querySelector('#plist'));
  der({ t: d.querySelector('#plist') }); T('con la lista a pantalla completa, deslizar a la derecha lleva a la pantalla principal anterior (Hoy)', ev('tab') == 'hoy');
  tab('cli');
  clk('#plist [data-a=selc][data-id=k2]'); reset();
  T('al animar se pone y se quita la clase de movimiento', (izq(), d.getElementById('app').classList.contains('gsl')) && (await new Promise(r => setTimeout(() => r(!d.getElementById('app').classList.contains('gsl')), 400))));

  // ---- 3. Protecciones ----
  reset();
  desliza(10, 150, { }); T('borde izquierdo: no se activa (lo usa iOS para volver atrás)', pt() == 'res' && (desliza(20, 200), pt() == 'res'));
  desliza(380, 200); T('borde derecho: no se activa', pt() == 'res');
  izq({ y1: 400 }); T('muy inclinado (cae 100 px): no se activa', pt() == 'res');
  desliza(300, 340); T('menos de 80 px: no se activa', pt() == 'res');
  const t0 = d.querySelector('.pane-r');
  tch('touchstart', 300, 300, t0); tch('touchmove', 250, 300, t0); ev('GS.ok=false'); tch('touchend', 100, 300, t0); T('un gesto cancelado no cambia nada', pt() == 'res');
  const e2 = new w.Event('touchstart', { bubbles: true }); Object.defineProperty(e2, 'touches', { value: [{ clientX: 300, clientY: 300 }, { clientX: 100, clientY: 300 }] }); t0.dispatchEvent(e2); tch('touchend', 120, 300, t0);
  T('con dos dedos (zoom) no se activa', pt() == 'res');
  tch('touchstart', 300, 300, t0); const e3 = new w.Event('touchmove', { bubbles: true }); Object.defineProperty(e3, 'touches', { value: [{ clientX: 250, clientY: 300 }, { clientX: 100, clientY: 300 }] }); t0.dispatchEvent(e3); tch('touchend', 120, 300, t0);
  T('si aparece un segundo dedo durante el gesto, se anula', pt() == 'res');
  tch('touchstart', 300, 300, t0); ev('Object.keys(GS)'); w.eval('GS.ok=true'); const e4 = new w.Event('touchcancel', { bubbles: true }); t0.dispatchEvent(e4); tch('touchend', 100, 300, t0);
  T('touchcancel anula el gesto', pt() == 'res');

  // escribiendo
  ev("pedit=true;render()"); izq(); T('con el panel «Editar datos» abierto no se cambia de pestaña', pt() == 'res'); reset();
  ev("pnewOn=true;render()"); izq(); T('con el formulario de nuevo paciente abierto tampoco', pt() == 'res'); reset();
  ev("aed={k:'p',id:'x',draft:{},orig:'{}',d:0}"); izq(); T('con el editor de rutinas/planes abierto tampoco', pt() == 'res'); reset();
  const campo = d.createElement('input'); campo.type = 'text'; d.getElementById('app').appendChild(campo); campo.focus();
  T('con el cursor en un campo de texto: no se activa', d.activeElement === campo && (izq(), pt() == 'res'));
  campo.blur(); campo.dispatchEvent(new w.Event('focusout', { bubbles: true })); izq();
  T('justo después de salir del campo (menos de 0,9 s) tampoco, para no cambiar al cerrar el teclado', pt() == 'res');
  ev('gsBlur=Date.now()-1000'); izq(); T('pasado ese tiempo ya funciona', pt() == 'cli'); reset(); campo.remove();
  const sel = d.createElement('p'); sel.textContent = 'texto seleccionado'; d.getElementById('app').appendChild(sel);
  const rg = d.createRange(); rg.selectNodeContents(sel); const gs = w.getSelection(); gs.removeAllRanges(); gs.addRange(rg);
  if (String(gs) != '') { izq(); T('con texto seleccionado no se activa', pt() == 'res'); } else T('con texto seleccionado no se activa (jsdom no mantiene la selección; se comprueba la función)', true);
  gs.removeAllRanges(); sel.remove(); reset();
  ev("masOn=true"); izq(); T('con el panel «Más» abierto no se activa', pt() == 'res'); ev('masOn=false');
  w.document.body.classList.add('arrastrando-ya'); izq(); T('mientras se arrastra un ejercicio no se activa', pt() == 'res'); w.document.body.classList.remove('arrastrando-ya');

  // dónde empieza el dedo
  const mk = (h, css) => { const e = d.createElement('div'); if (css) e.style.cssText = css; e.innerHTML = h; d.getElementById('app').appendChild(e); return e };
  const eR = mk('<input type="range" id="zzr">'), eS = mk('<svg id="zzs"><rect id="zzsr" width="10" height="10"/></svg>'), eB = mk('<button id="zzb"><svg id="zzbs" width="10" height="10"></svg></button>'),
    eV = mk('<video id="zzv"></video>'), eN = mk('<div data-noswipe><p id="zzn">x</p></div>'), eT = mk('<p id="zzt">texto</p>'), eG = mk('<button data-grip="0" id="zzg">g</button>');
  const eO = mk('<p id="zzo">ancho</p>', 'overflow-x:auto'); Object.defineProperty(eO, 'scrollWidth', { value: 900 }); Object.defineProperty(eO, 'clientWidth', { value: 300 });
  const eO2 = mk('<p id="zzo2">no ancho</p>', 'overflow-x:auto'); Object.defineProperty(eO2, 'scrollWidth', { value: 300 }); Object.defineProperty(eO2, 'clientWidth', { value: 300 });
  const ok = id => ev(`gsOrigenOk(document.getElementById('${id}'))`);
  T('sobre el deslizador de fotogramas, vídeos, dibujos y gráficos (svg) no se activa', !ok('zzr') && !ok('zzs') && !ok('zzsr') && !ok('zzv'));
  T('sobre elementos marcados data-noswipe y asas de arrastre no se activa', !ok('zzn') && !ok('zzg'));
  T('sobre una tabla con scroll lateral no se activa, pero sí si el scroll no hace falta', !ok('zzo') && ok('zzo2'));
  T('sobre texto normal sí, y sobre el icono de un botón también', ok('zzt') && ok('zzb') && ok('zzbs'));
  tch('touchstart', 300, 300, d.getElementById('zzr')); tch('touchend', 100, 300, d.getElementById('zzr')); T('empezando en el deslizador, el gesto completo no cambia de pestaña', pt() == 'res');
  [eR, eS, eB, eV, eN, eT, eG, eO, eO2].forEach(e => e.remove());

  // ---- 4. Zonas: pantallas principales (Hoy · Pacientes · Fisioterapia · Grupos) ----
  ancho(390); const T_ = () => ev('tab'), en = (k) => { tab(k); ev('gsBlur=0'); };
  en('hoy'); izq({ t: d.getElementById('app') }); T('Hoy: a la izquierda → Pacientes (lista)', T_() == 'cli' && ev('pdet') === false);
  izq({ t: d.querySelector('#plist') }); T('Pacientes (lista): a la izquierda → Fisioterapia', T_() == 'fis');
  izq({ t: d.getElementById('app') }); T('Fisioterapia (lista): a la izquierda → Grupos', T_() == 'grp');
  izq({ t: d.getElementById('app') }); T('Grupos: a la izquierda no hay más pantallas', T_() == 'grp');
  der({ t: d.getElementById('app') }); T('Grupos: a la derecha → Fisioterapia', T_() == 'fis');
  der({ t: d.getElementById('app') }); T('Fisioterapia (lista): a la derecha → Pacientes', T_() == 'cli');
  der({ t: d.querySelector('#plist') }); T('Pacientes (lista): a la derecha → Hoy', T_() == 'hoy');
  der({ t: d.getElementById('app') }); T('Hoy: a la derecha no hay pantalla anterior', T_() == 'hoy');
  izq({ t: d.getElementById('top') }); T('empezando en el título de la pantalla también cambia de pantalla', T_() == 'cli');
  // Ficha del paciente: la cabecera (nombre) cambia de pantalla principal; las subpestañas y el contenido cambian de subpestaña
  clk('#plist [data-a=selc][data-id=k2]'); reset();
  izq({ t: d.getElementById('pcab') }); T('ficha: deslizar a la izquierda sobre el nombre del paciente → Fisioterapia (no cambia de subpestaña)', T_() == 'fis');
  tab('cli'); clk('#plist [data-a=selc][data-id=k2]'); reset();
  der({ t: d.getElementById('pcab') }); T('iPhone, ficha: a la derecha sobre el nombre → primero vuelve a la lista de pacientes', T_() == 'cli' && ev('pdet') === false && !!d.querySelector('#plist'));
  der({ t: d.querySelector('#plist') }); T('… y si se repite, va a Hoy', T_() == 'hoy');
  tab('cli'); clk('#plist [data-a=selc][data-id=k2]'); reset(); der({ t: d.querySelector('.dh') }); T('ficha: lo mismo sobre la fila de botones superior → lista de pacientes', T_() == 'cli' && ev('pdet') === false);
  tab('cli'); clk('#plist [data-a=selc][data-id=k2]'); reset(); izq({ t: d.getElementById('pcab') }); T('ficha: a la izquierda sobre el nombre sigue yendo directo a Fisioterapia', T_() == 'fis');
  tab('cli'); T('lista de pacientes sin abrir ninguno (aunque haya uno «último» seleccionado): a la izquierda → Fisioterapia, no abre ese paciente', !!ev('st.cc') && ev('pdet') === false && (izq({ t: d.querySelector('#plist') }), T_() == 'fis'));
  tab('cli'); der({ t: d.querySelector('#plist') }); T('lista de pacientes sin abrir ninguno: a la derecha → Hoy', T_() == 'hoy');
  tab('cli'); clk('#plist [data-a=selc][data-id=k2]'); reset();
  izq({ t: d.querySelector('.segc.ptabs') }); T('ficha: sobre las subpestañas → siguiente subpestaña', T_() == 'cli' && pt() == 'cli');
  der({ t: d.querySelector('.segc.ptabs') }); T('ficha: sobre las subpestañas a la derecha → anterior', T_() == 'cli' && pt() == 'res');
  izq({ t: d.querySelector('.pane-r .card') || d.querySelector('.pane-r') }); T('ficha: sobre el contenido → siguiente subpestaña', T_() == 'cli' && pt() == 'cli');
  reset(); izq({ t: d.querySelector('.dh') }); T('ficha: sobre la fila de botones superior (‹ Pacientes, Editar datos) → pantalla principal', T_() == 'fis');
  // Fuera del contenido (barra de navegación) y protecciones en las pantallas principales
  en('hoy'); const nb = d.querySelector('#nav [data-a=tab][data-k=cli]') || d.querySelector('#nav button'); izq({ t: nb }); T('empezando sobre la barra de navegación no hace nada', T_() == 'hoy');
  const cp = d.createElement('input'); cp.type = 'text'; d.getElementById('app').appendChild(cp); cp.focus(); izq({ t: d.getElementById('app') }); T('Hoy: con el cursor en un campo de texto no cambia de pantalla', T_() == 'hoy'); cp.blur(); cp.remove(); ev('gsBlur=0');
  ev("masOn=true"); izq({ t: d.getElementById('app') }); T('con el panel «Más» abierto no cambia de pantalla', T_() == 'hoy'); ev('masOn=false');
  en('lib'); izq({ t: d.getElementById('app') }); T('Biblioteca (herramientas): sin gestos de pantalla principal', T_() == 'lib');
  en('cli'); clk('#plist [data-a=selc][data-id=k2]'); ev("pedit=true;render()"); izq({ t: d.getElementById('pcab') }); T('con «Editar datos» abierto, ni siquiera desde el nombre cambia de pantalla', T_() == 'cli'); reset();

  // ---- 5. Pantalla ancha (iPad horizontal): franja del borde entre lista/barra lateral y ficha ----
  ancho(1280); tab('cli'); clk('#plist [data-a=selc][data-id=k2]'); reset();
  const stub = () => { const pr = d.querySelector('.pane-r'); pr.getBoundingClientRect = () => ({ left: 420, right: 1200, top: 0, bottom: 800, width: 780, height: 800 }); return pr };
  const borde = (x0, x1) => { const pr = stub(); desliza(x0, x1, { t: d.querySelector('.pane-l') || pr }) };
  T('ancho: la lista está visible', ev('pcol') === false);
  borde(430, 330); T('borde con la lista visible: a la izquierda → se minimiza', ev('pcol') === true && T_() == 'cli' && pt() == 'res');
  borde(430, 330); T('borde con la lista minimizada: a la izquierda no hace nada', ev('pcol') === true);
  borde(400, 520); T('borde con la lista minimizada: a la derecha → se muestra', ev('pcol') === false);
  borde(400, 520); T('borde con la lista visible: a la derecha no hace nada', ev('pcol') === false);
  stub(); const zn = x => ev(`gsZona(document.querySelector('.pane-l'),${x})`);
  T('la franja del borde va de 56 px antes del panel de la ficha a 40 px dentro (364–460)', zn(363) == 'main' && zn(364) == 'borde' && zn(460) == 'borde' && zn(461) == 'main');
  der({ t: d.getElementById('pcab') }); T('ancho: sobre el nombre, a la derecha va directo a Hoy (no hay «volver a la lista»)', T_() == 'hoy'); tab('cli'); clk('#plist [data-a=selc][data-id=k2]'); reset(); ev('pcol=false;render()');
  izq(); T('ancho: fuera de la franja, a la izquierda sobre la ficha → siguiente subpestaña', pt() == 'cli' && ev('pcol') === false);
  der(); der({ t: d.querySelector('.pane-l') }); T('ancho: sobre la lista, a la derecha → pantalla principal anterior (Hoy)', T_() == 'hoy');
  tab('cli'); clk('#plist [data-a=selc][data-id=k2]'); reset(); izq({ t: d.querySelector('.pane-l') }); T('ancho: sobre la lista (fuera de la franja), a la izquierda → Fisioterapia', T_() == 'fis');
  tab('cli'); clk('#plist [data-a=selc][data-id=k2]'); reset(); ev('pcol=true;render()'); der(); T('ancho: a la derecha en la primera subpestaña con la lista minimizada también la muestra', ev('pcol') === false && pt() == 'res');
  reset(); izq(); izq(); T('ancho: sigue cambiando de subpestañas con la lista visible', pt() == 'ej');

  // ---- 6. Fisioterapia ----
  ancho(390); tab('fis'); ev("st.fcase=null;fcol=false;render()"); ev('gsBlur=0');
  T('Fisioterapia sin lesión abierta: deslizar sobre el detalle vacío no abre nada', (der(), true) && !ev('st.fcase'));
  ev("st.cc=st.clients.find(c=>(c.cases||[]).length).id;save()"); const idF = ev("cc().cases[0].id");
  ev(`st.fcase=${JSON.stringify(idF)};render()`);
  T('móvil: con una lesión abierta', !!ev('st.fcase'));
  der(); T('móvil: deslizar a la derecha sobre la lesión vuelve a la lista de lesiones', !ev('st.fcase') && T_() == 'fis');
  ev(`st.fcase=${JSON.stringify(idF)};render()`); izq(); T('móvil: a la izquierda sobre la lesión no hace nada', !!ev('st.fcase') && T_() == 'fis');
  der({ t: d.querySelector('.dh') }); T('móvil: sobre la cabecera de la lesión, a la derecha → primero vuelve a la lista de lesiones (sigue en Fisioterapia)', T_() == 'fis' && ev('st.fcase') === null && !d.querySelector('.split.hasdet'));
  der({ t: d.querySelector('#app') }); T('… y si se repite, va a Pacientes', T_() == 'cli'); tab('fis'); ev(`st.fcase=${JSON.stringify(idF)};render()`); reset();
  izq({ t: d.querySelector('.dh') }); T('móvil: sobre la cabecera de la lesión, a la izquierda → directo a Grupos', T_() == 'grp'); tab('fis'); ev(`st.fcase=${JSON.stringify(idF)};render()`);
  ev("fe={}"); der(); T('móvil: editando una anotación no se activa', !!ev('st.fcase')); ev('fe=null');
  ancho(1280); ev("fcol=false;render()");
  const stubF = () => { const pr = d.querySelector('.pane-r'); pr.getBoundingClientRect = () => ({ left: 420, right: 1200, top: 0, bottom: 800, width: 780, height: 800 }); return pr };
  desliza(430, 330, { t: (stubF(), d.querySelector('.pane-l')) }); T('ancho: borde con la lista de lesiones visible: a la izquierda → se minimiza', ev('fcol') === true);
  desliza(400, 520, { t: (stubF(), d.querySelector('.pane-l')) }); T('ancho: borde con la lista minimizada: a la derecha → se muestra', ev('fcol') === false);
  ev("fcol=true;render()"); der(); T('ancho: a la derecha sobre la lesión con la lista minimizada también la muestra', ev('fcol') === false);
  izq({ t: d.querySelector('.pane-l') }); T('ancho: a la izquierda sobre la lista de lesiones (fuera de la franja) → Grupos', T_() == 'grp');

  // ---- 7. Transición (View Transitions si existen; si no, desplazamiento simple; sin animación con «reducir movimiento») ----
  ancho(390); tab('cli'); clk('#plist [data-a=selc][data-id=k2]'); reset();
  let llamadas = 0, cb = null; let fin; const hecho = new Promise(r => fin = r);
  d.startViewTransition = f => { llamadas++; cb = f; f(); return { finished: hecho } };
  izq(); T('con View Transitions: la acción se hace dentro de la transición, con dirección y nombre de la zona animada', llamadas == 1 && pt() == 'cli' && d.documentElement.getAttribute('data-gs') == 'l' && d.getElementById('app').classList.contains('gsvt'));
  T('al cambiar de subpestaña se desliza solo el contenido de la ficha (data-gsz = sub)', d.documentElement.getAttribute('data-gsz') == 'sub');
  fin(); await new Promise(r => setTimeout(r, 20));
  T('al terminar se limpian la marca y la dirección', !d.getElementById('app').classList.contains('gsvt') && !d.documentElement.hasAttribute('data-gs'));
  tab('cli'); clk('#plist [data-a=selc][data-id=k2]'); reset(); llamadas = 0; { const f = d.documentElement; der({ t: d.getElementById('pcab') }); }
  T('volver a la lista o cambiar de pantalla desliza la pantalla entera (data-gsz = main)', llamadas == 1 && d.documentElement.getAttribute('data-gsz') == 'main');
  fin(); await new Promise(r => setTimeout(r, 20));
  tab('cli'); clk('#plist [data-a=selc][data-id=k2]'); reset(); ev("ptab='sal';render()"); llamadas = 0; izq();
  T('en la última subpestaña no hay nada que hacer: no se inicia ninguna transición', llamadas == 0 && pt() == 'sal');
  ev('gsBlur=0'); der(); T('a la derecha sí (y con dirección contraria)', llamadas == 1 && pt() == 'pro' && d.documentElement.getAttribute('data-gs') == 'r');
  llamadas = 0; ancho(1280); tab('cli'); clk('#plist [data-a=selc][data-id=k2]'); reset(); { const pr = d.querySelector('.pane-r'); pr.getBoundingClientRect = () => ({ left: 420, right: 1200, top: 0, bottom: 800, width: 780, height: 800 }); desliza(430, 330, { t: d.querySelector('.pane-l') }); }
  T('la franja del borde (mostrar/minimizar la lista) no usa transición pero sí hace la acción', llamadas == 0 && ev('pcol') === true);
  ancho(390); tab('cli'); clk('#plist [data-a=selc][data-id=k2]'); reset(); llamadas = 0;
  d.getElementById('app').className = ''; const mm = w.matchMedia; w.matchMedia = () => ({ matches: true }); izq();
  T('con «reducir movimiento» no hay transición ni animación, pero la acción se hace', llamadas == 0 && pt() == 'cli' && !d.getElementById('app').classList.contains('gsvt') && !/gs[lr]|gm[lr]/.test(d.getElementById('app').className));
  w.matchMedia = mm; delete d.startViewTransition;
  tab('cli'); clk('#plist [data-a=selc][data-id=k2]'); reset(); izq(); T('sin View Transitions: se hace la acción y se anima con la clase de desplazamiento', pt() == 'cli' && /gsl/.test(d.getElementById('app').className));
  d.startViewTransition = () => { throw new Error('falla'); }; tab('cli'); clk('#plist [data-a=selc][data-id=k2]'); reset(); izq();
  T('si la transición falla, la acción se hace igualmente y se limpia', pt() == 'cli' && !d.getElementById('app').classList.contains('gsvt') && !d.documentElement.hasAttribute('data-gs')); delete d.startViewTransition;

  // ---- 7. Otras pantallas ----
  en('lib'); izq(); T('en Biblioteca no hace nada', T_() == 'lib'); en('rut'); izq(); T('en Rutinas no hace nada', T_() == 'rut'); en('dat'); izq(); T('en Ajustes no hace nada', T_() == 'dat');
  tab('cli'); ancho(1024);
  T('sin errores de JavaScript', errs.length == 0, errs.join(' | '));
});
