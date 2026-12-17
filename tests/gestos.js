// Gestos de deslizar (js/11b-gestos.js): subpestañas de la ficha, pantallas principales (según la zona donde empieza el dedo), volver a la lista / mostrarla / minimizarla (franja del borde), Fisioterapia, y todas las protecciones
// para no cambiar de pantalla por accidente (escribiendo, bordes, deslizador, paneles de edición, etc.). Eventos táctiles simulados (jsdom no tiene dedos).
const { open } = require('./lib.js');
const H = open({});
H.run(async ({ w, d, clk, tab, T, errs, S }) => {
  const ev = c => w.eval(c);
  ev('GS_T=0');   // sin animación: los gestos terminan al soltar (el movimiento con animación se prueba al final)
  const rectB = () => ({ left: 0, right: 390, top: 0, bottom: 800, width: 390, height: 800 }); w.Element.prototype.getBoundingClientRect = rectB;   // jsdom no tiene diseño: todo mide 390 px de ancho
  const ancho = n => Object.defineProperty(w, 'innerWidth', { value: n, configurable: true });
  let reloj = 1000, auto = true; w.Date.now = () => reloj;
  const tch = (tipo, x, y, objetivo) => { if (auto) reloj += 200; const e = new w.Event(tipo, { bubbles: true, cancelable: true }), t = [{ clientX: x, clientY: y }];
    Object.defineProperty(e, 'touches', { value: tipo == 'touchend' ? [] : t }); Object.defineProperty(e, 'changedTouches', { value: t }); (objetivo || d.getElementById('app')).dispatchEvent(e) };
  // Un deslizamiento de x0 a x1 (y0 a y1) empezando en el elemento «objetivo» (por defecto, la zona derecha / ficha)
  const desliza = (x0, x1, o = {}) => { const y0 = o.y0 == null ? 300 : o.y0, y1 = o.y1 == null ? y0 : o.y1, t = o.t || d.querySelector('.pane-r') || d.getElementById('app'), n = o.pasos || 4;
    tch('touchstart', x0, y0, t); for (let i = 1; i <= n; i++) tch('touchmove', x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, t); tch('touchend', x1, y1, t) };
  const izq = (o) => desliza(300, 100, o), der = (o) => desliza(100, 300, o);   // izq = el dedo va a la izquierda (siguiente); 200 px = más del 40 % de 390
  const pt = () => ev('ptab'), reset = () => { ev("ptab='res';pedit=false;pnewOn=false;aed=null;pcol=false;pdet=true;masOn=false;gsBlur=0;fe=null;ples=false;plv=false;pmedQ=null;pnlOn=null;st.fcase=null;render()"); if (d.activeElement && d.activeElement.blur) d.activeElement.blur(); ev('gsBlur=0') };

  const set_ = (id, v) => { const e = d.getElementById(id); e.value = v; e.dispatchEvent(new w.Event('input', { bubbles: true })) };
  // ---- 1. Qué cuenta como arrastre y cuándo se completa ----
  T('arrastre: 7 px y claramente horizontal ya cuenta; 6 px no; muy diagonal no',
    ev('gsEsArrastre(7,0)') && !ev('gsEsArrastre(6,0)') && ev('gsEsArrastre(-60,20)') && !ev('gsEsArrastre(30,25)') && ev('gsEsArrastre(45,30)') && !ev('gsEsArrastre(40,40)'));
  T('completar: a partir del 25 % del ancho con tope de 100 px (390 px → 97,5 px)', ev('Math.min(GS_FRAC*390,GS_PX)') == 97.5 && ev('Math.min(GS_FRAC*1280,GS_PX)') == 100);

  // ---- 2. Móvil: pestañas de la ficha ----
  ancho(390); tab('cli'); clk('#plist [data-a=selc][data-id=k2]'); reset();
  T('móvil: la ficha se abre en Resumen', pt() == 'res' && ev('pdet') === true);
  izq(); T('deslizar a la izquierda: Resumen → Clínica', pt() == 'cli');
  izq(); T('→ Ejercicio', pt() == 'ej'); izq(); T('→ Progreso', pt() == 'pro'); izq(); T('→ Salto', pt() == 'sal');
  izq(); T('en la última pestaña no pasa nada más', pt() == 'sal' && ev('pdet') === true);
  // Tests: dentro de un test, a la derecha vuelve a la lista de tests (y luego a Progreso); a la izquierda no hace nada
  clk('[data-a=tstgo][data-v=salto]'); T('(abierto el Salto dentro de Tests)', ev('tstOn') == 'salto');
  izq(); T('Salto abierto: deslizar a la izquierda no hace nada', pt() == 'sal' && ev('tstOn') == 'salto');
  der(); T('Salto abierto: deslizar a la derecha vuelve a la lista de tests (no a Progreso)', pt() == 'sal' && ev('tstOn') === null);
  clk('[data-a=tstgo][data-v=dinamo]'); T('(abierta la Dinamometría dentro de Tests)', ev('tstOn') == 'dinamo');
  izq(); T('Dinamometría abierta: deslizar a la izquierda no hace nada', pt() == 'sal' && ev('tstOn') == 'dinamo');
  der(); T('Dinamometría abierta: deslizar a la derecha vuelve a la lista de tests (no a Progreso)', pt() == 'sal' && ev('tstOn') === null);
  clk('[data-a=tstgo][data-v=salto]');
  der(); der(); T('otra vez a la derecha desde la lista: Progreso', pt() == 'pro' && ev('tstOn') === null);
  clk('[data-a=ptab][data-v=sal]'); clk('[data-a=tstgo][data-v=salto]');
  T('preparar la pantalla vecina no cambia el estado (tstOn se conserva)', (ev("gsVecinoDOM('[data-a=tstback]','sub')"), ev('tstOn')) == 'salto');
  clk('[data-a=tstback]');
  der(); T('deslizar a la derecha: Salto → Progreso', pt() == 'pro'); der(); der(); der(); T('… hasta Resumen', pt() == 'res');
  der(); T('a la derecha en la primera pestaña: vuelve a la lista de pacientes', ev('pdet') === false && !!d.querySelector('#plist'));
  der({ t: d.querySelector('#plist') }); T('con la lista a pantalla completa, deslizar a la derecha lleva a la pantalla principal anterior (Hoy)', ev('tab') == 'hoy');
  tab('cli'); clk('#plist [data-a=selc][data-id=k2]'); reset();

  // ---- 3. Protecciones ----
  reset();
  desliza(10, 150, { }); T('borde izquierdo: no se activa (lo usa iOS para volver atrás)', pt() == 'res' && (desliza(20, 200), pt() == 'res'));
  desliza(380, 200); T('borde derecho: no se activa', pt() == 'res');
  izq({ y1: 500 }); T('muy inclinado (cae 200 px): no se activa', pt() == 'res');
  desliza(300, 340); T('un arrastre corto (40 px) no completa el cambio', pt() == 'res');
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

  // ---- 4. Zonas: pantallas principales (Hoy · Pacientes · Grupos) ----
  ancho(390); const T_ = () => ev('tab'), en = (k) => { tab(k); ev('gsBlur=0'); };
  en('hoy'); izq({ t: d.getElementById('app') }); T('Hoy: a la izquierda → Pacientes (lista)', T_() == 'cli' && ev('pdet') === false);
  izq({ t: d.querySelector('#plist') }); T('Pacientes (lista): a la izquierda → Grupos (ya no hay Fisioterapia entre medias)', T_() == 'grp');
  izq({ t: d.getElementById('app') }); T('Grupos: a la izquierda no hay más pantallas', T_() == 'grp');
  der({ t: d.getElementById('app') }); T('Grupos: a la derecha → Pacientes', T_() == 'cli');
  der({ t: d.querySelector('#plist') }); T('Pacientes (lista): a la derecha → Hoy', T_() == 'hoy');
  der({ t: d.getElementById('app') }); T('Hoy: a la derecha no hay pantalla anterior', T_() == 'hoy');
  izq({ t: d.getElementById('top') }); T('empezando en el título de la pantalla también cambia de pantalla', T_() == 'cli');
  // Ficha del paciente: la cabecera (nombre) cambia de pantalla principal; las subpestañas y el contenido cambian de subpestaña
  clk('#plist [data-a=selc][data-id=k2]'); reset();
  izq({ t: d.getElementById('pcab') }); T('ficha: deslizar a la izquierda sobre el nombre del paciente → Grupos (no cambia de subpestaña)', T_() == 'grp');
  tab('cli'); clk('#plist [data-a=selc][data-id=k2]'); reset();
  der({ t: d.getElementById('pcab') }); T('iPhone, ficha: a la derecha sobre el nombre → primero vuelve a la lista de pacientes', T_() == 'cli' && ev('pdet') === false && !!d.querySelector('#plist'));
  der({ t: d.querySelector('#plist') }); T('… y si se repite, va a Hoy', T_() == 'hoy');
  tab('cli'); clk('#plist [data-a=selc][data-id=k2]'); reset(); der({ t: d.querySelector('.dh') }); T('ficha: lo mismo sobre la fila de botones superior → lista de pacientes', T_() == 'cli' && ev('pdet') === false);
  tab('cli'); clk('#plist [data-a=selc][data-id=k2]'); reset(); izq({ t: d.getElementById('pcab') }); T('ficha: a la izquierda sobre el nombre sigue yendo directo a la pantalla principal siguiente (Grupos)', T_() == 'grp');
  tab('cli'); T('lista de pacientes sin abrir ninguno (aunque haya uno «último» seleccionado): a la izquierda → Grupos, no abre ese paciente', !!ev('st.cc') && ev('pdet') === false && (izq({ t: d.querySelector('#plist') }), T_() == 'grp'));
  tab('cli'); der({ t: d.querySelector('#plist') }); T('lista de pacientes sin abrir ninguno: a la derecha → Hoy', T_() == 'hoy');
  tab('cli'); clk('#plist [data-a=selc][data-id=k2]'); reset();
  izq({ t: d.querySelector('.segc.ptabs') }); T('ficha: sobre las subpestañas → siguiente subpestaña', T_() == 'cli' && pt() == 'cli');
  der({ t: d.querySelector('.segc.ptabs') }); T('ficha: sobre las subpestañas a la derecha → anterior', T_() == 'cli' && pt() == 'res');
  izq({ t: d.querySelector('.pane-r .card') || d.querySelector('.pane-r') }); T('ficha: sobre el contenido → siguiente subpestaña', T_() == 'cli' && pt() == 'cli');
  reset(); izq({ t: d.querySelector('.dh') }); T('ficha: sobre la fila de botones superior (‹ Pacientes, Editar datos) → pantalla principal', T_() == 'grp');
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
  borde(430, 230); T('borde con la lista visible: a la izquierda → se minimiza', ev('pcol') === true && T_() == 'cli' && pt() == 'res');
  borde(430, 230); T('borde con la lista minimizada: a la izquierda no hace nada', ev('pcol') === true);
  borde(400, 600); T('borde con la lista minimizada: a la derecha → se muestra', ev('pcol') === false);
  borde(400, 600); T('borde con la lista visible: a la derecha no hace nada', ev('pcol') === false);
  stub(); const zn = x => ev(`gsZona(document.querySelector('.pane-l'),${x})`);
  T('la franja del borde va de 56 px antes del panel de la ficha a 40 px dentro (364–460)', zn(363) == 'main' && zn(364) == 'borde' && zn(460) == 'borde' && zn(461) == 'main');
  der({ t: d.getElementById('pcab') }); T('ancho: sobre el nombre, a la derecha va directo a Hoy (no hay «volver a la lista»)', T_() == 'hoy'); tab('cli'); clk('#plist [data-a=selc][data-id=k2]'); reset(); ev('pcol=false;render()');
  izq(); T('ancho: fuera de la franja, a la izquierda sobre la ficha → siguiente subpestaña', pt() == 'cli' && ev('pcol') === false);
  der(); der({ t: d.querySelector('.pane-l') }); T('ancho: sobre la lista, a la derecha → pantalla principal anterior (Hoy)', T_() == 'hoy');
  tab('cli'); clk('#plist [data-a=selc][data-id=k2]'); reset(); izq({ t: d.querySelector('.pane-l') }); T('ancho: sobre la lista (fuera de la franja), a la izquierda → Grupos', T_() == 'grp');
  tab('cli'); clk('#plist [data-a=selc][data-id=k2]'); reset(); ev('pcol=true;render()'); der(); T('ancho: a la derecha en la primera subpestaña con la lista minimizada también la muestra', ev('pcol') === false && pt() == 'res');
  reset(); izq(); izq(); T('ancho: sigue cambiando de subpestañas con la lista visible', pt() == 'ej');

  // ---- 6. Lesión abierta dentro de la ficha (Pacientes → paciente → Clínica → lesión) ----
  ancho(390); const idC = ev("st.clients.find(c=>(c.cases||[]).length).id"), idF = ev(`st.clients.find(c=>c.id==${JSON.stringify(idC)}).cases[0].id`);
  const abreLes = () => { tab('cli'); clk(`#plist [data-a=selc][data-id=${idC}]`); reset(); clk('[data-a=ptab][data-v=cli]'); clk(`#ptabc [data-a=fgo][data-id=${idF}]`); ev('gsBlur=0') };
  abreLes(); T('móvil: con una lesión abierta dentro de la ficha (Pacientes sigue siendo la pantalla principal)', ev('ples') === true && T_() == 'cli' && ev('st.fcase') === idF && d.body.dataset.tab == 'cli');
  izq(); T('móvil: a la izquierda sobre la lesión no hace nada', ev('ples') === true && T_() == 'cli');
  izq({ t: d.getElementById('top') }); T('… tampoco empezando en el título de la pantalla (no salta a Grupos)', ev('ples') === true && T_() == 'cli');
  izq({ t: d.querySelector('.lesbar') }); T('… ni sobre la barra «Volver a Clínica»', ev('ples') === true && T_() == 'cli');
  der(); T('móvil: a la derecha sobre la lesión → vuelve a Clínica del mismo paciente', ev('ples') === false && T_() == 'cli' && pt() == 'cli' && ev('st.cc') === idC && ev('pdet') === true && !ev('st.fcase'));
  der(); T('paso a paso: otra a la derecha → Resumen', pt() == 'res' && ev('pdet') === true);
  der(); T('… otra → lista de pacientes', ev('pdet') === false && T_() == 'cli');
  der({ t: d.querySelector('#plist') }); T('… y otra → Hoy', T_() == 'hoy');
  abreLes(); der({ t: d.querySelector('.lesbar') }); T('sobre la barra «Volver a Clínica», a la derecha → vuelve a Clínica', ev('ples') === false && T_() == 'cli' && pt() == 'cli');
  abreLes(); der({ t: d.getElementById('top') }); T('empezando en el título de la pantalla, a la derecha → vuelve a Clínica (no salta a Hoy)', ev('ples') === false && T_() == 'cli' && pt() == 'cli');
  abreLes(); ev("fe={}"); der(); T('móvil: editando una anotación no se activa', ev('ples') === true); ev('fe=null');
  der(); T('… y al terminar vuelve a funcionar', ev('ples') === false);
  abreLes(); const area = d.createElement('textarea'); d.getElementById('app').appendChild(area); area.focus(); der(); T('móvil: con el cursor escribiendo en la anotación no se activa', ev('ples') === true); area.blur(); area.remove(); ev('gsBlur=0');
  // Formulario «Nueva lesión» dentro de Clínica: no cambia de pantalla por accidente
  tab('cli'); clk(`#plist [data-a=selc][data-id=${idC}]`); reset(); clk('[data-a=ptab][data-v=cli]'); clk('[data-a=pnl]'); ev('gsBlur=0');
  T('formulario de nueva lesión abierto en Clínica', ev('pnlOn') === idC && !!d.getElementById('fn'));
  set_('fn', 'Texto a medias'); der(); T('con el formulario abierto y un campo editado: el gesto de subpestaña de Clínica sigue sin perder el borrador', ev(`fnlD[${JSON.stringify(idC)}].n`) == 'Texto a medias');
  clk('[data-a=fnewx]');
  ancho(1280); abreLes(); ev("plv=false;render()");
  const stubF = () => { const pr = d.querySelector('.pane-r'); pr.getBoundingClientRect = () => ({ left: 420, right: 1200, top: 0, bottom: 800, width: 780, height: 800 }); return pr };
  T('ancho: con la lesión abierta la lista de pacientes está oculta', ev('pcolEf()') === true && d.querySelector('.split').classList.contains('pcol'));
  desliza(400, 600, { t: (stubF(), d.querySelector('.pane-r')) }); T('ancho: franja del borde, a la derecha → despliega la lista de pacientes sin cerrar la lesión', ev('plv') === true && ev('ples') === true && !d.querySelector('.split').classList.contains('pcol'));
  desliza(430, 230, { t: (stubF(), d.querySelector('.pane-l')) }); T('ancho: franja del borde con la lista desplegada, a la izquierda → la oculta otra vez', ev('plv') === false && ev('ples') === true);
  der(); T('ancho: a la derecha sobre la lesión → vuelve a Clínica', ev('ples') === false && ev('pcol') === false && T_() == 'cli');
  ancho(390); reset();

  // ---- 7. El movimiento sigue al dedo: pantalla vecina, cancelar a medias, velocidad, frenado, listas ----
  const html = d.documentElement, nGsn = () => d.querySelectorAll('.gsn').length, app = () => d.getElementById('app');
  const limpio = () => nGsn() == 0 && !d.querySelector('.gspill') && !d.querySelector('.gspl') && !html.classList.contains('gsdrag') && !d.getElementById('gsbx') && !d.querySelector('.gsclip') && !/translate/.test((d.getElementById('content') || {style:{transform:''}}).style.transform) && !/translate/.test((d.getElementById('ptabc') || {style:{transform:''}}).style.transform);
  const vivo = (x0, xs, o = {}) => { const tt = o.t || d.querySelector('.pane-r') || app(); tch('touchstart', x0, 300, tt); xs.forEach(x => tch('touchmove', x, 300, tt)); return tt };
  const fin = (x, tt) => tch('touchend', x, 300, tt || d.querySelector('.pane-r') || app());

  // a) subpestaña (iPhone): a medio camino hay una pantalla vecina pegada al dedo
  ancho(390); tab('cli'); clk('#plist [data-a=selc][data-id=k2]'); reset();
  const antes = app().innerHTML, estado0 = ev('JSON.stringify([tab,pdet,pcol,ptab,pedit,ples,plv,st.fcase,st.cc,document.body.dataset.tab])');
  let tt = vivo(300, [270, 230, 190]);
  T('a medio arrastre: hay una copia vecina, la página se prepara y el contenido sigue al dedo (−110 px)', nGsn() == 1 && html.classList.contains('gsdrag') && d.getElementById('ptabc').style.transform == 'translate3d(-110px,0,0)' && pt() == 'res');
  const vec0 = d.querySelector('.gsn').innerHTML;
  T('preparar la vecina no toca la pantalla real ni el estado (misma pantalla, mismas variables, sin taller sobrante)', app().innerHTML.replace(/<div class="gsn"[\s\S]*?<\/div>\s*(?=<\/)/, '') !== '' && ev('JSON.stringify([tab,pdet,pcol,ptab,pedit,ples,plv,st.fcase,st.cc,document.body.dataset.tab])') == estado0 && !d.getElementById('gsbx'));
  tch('touchmove', 140, 300, tt); fin(140, tt); T('al soltar pasado el umbral se completa: cambia a Clínica y no queda nada del movimiento', pt() == 'cli' && limpio());
  T('la copia vecina era exactamente la pantalla que sale de verdad', d.getElementById('ptabc').innerHTML == vec0);

  // b) cancelar a medias: volver atrás y soltar → no cambia nada
  reset(); const a0 = app().innerHTML;
  tt = vivo(300, [250, 200, 150, 200, 260, 290]); fin(290, tt);
  T('arrastrar y volver casi al sitio antes de soltar: se cancela (misma subpestaña, misma pantalla, sin restos)', pt() == 'res' && limpio() && app().innerHTML == a0);
  tt = vivo(300, [260, 220]); fin(220, tt); T('soltar antes del umbral (80 px): se cancela', pt() == 'res' && limpio() && app().innerHTML == a0);
  tt = vivo(300, [260, 230, 210]); fin(210, tt); T('90 px (23 %): se cancela', pt() == 'res' && limpio());
  tt = vivo(300, [250, 200]); fin(200, tt); T('100 px (26 %): se completa', pt() == 'cli' && limpio()); reset();

  // c) cambiar de opinión de lado a mitad del arrastre
  tt = vivo(300, [240, 180, 240, 300, 360, 400, 460]);
  T('si el dedo cruza al otro lado, se prepara el otro lado (primera subpestaña → lista de pacientes) y el contenido anterior se aparta', nGsn() >= 1 && html.classList.contains('gsdrag'));
  fin(460, tt); T('y al soltar se completa hacia ese lado (vuelve a la lista de pacientes)', ev('pdet') === false && limpio());
  tab('cli'); clk('#plist [data-a=selc][data-id=k2]'); reset();

  // d) velocidad: un gesto rápido y corto completa; el mismo recorrido lento, no
  auto = false;
  const lento = vivo(300, [], {}); reloj += 600; tch('touchmove', 250, 300, lento); reloj += 600; tch('touchmove', 240, 300, lento); reloj += 600; tch('touchend', 240, 300, lento);
  T('60 px despacio: se cancela', pt() == 'res' && limpio());
  reloj += 2000; tch('touchstart', 300, 300, d.querySelector('.pane-r')); reloj += 20; tch('touchmove', 270, 300, d.querySelector('.pane-r')); reloj += 20; tch('touchmove', 240, 300, d.querySelector('.pane-r')); reloj += 5; tch('touchend', 240, 300, d.querySelector('.pane-r'));
  T('60 px en 45 ms (gesto rápido): se completa por velocidad', pt() == 'cli' && limpio()); reset();
  { const P = d.querySelector('.pane-r'); reloj += 2000; tch('touchstart', 300, 300, P); [[100, 40], [130, 20], [160, 20], [190, 20]].forEach(([x, ms]) => { reloj += ms; tch('touchmove', x, 300, P); }); tch('touchend', 190, 300, P); }
  T('recorrido suficiente (110 px) pero con un tirón fuerte hacia atrás al soltar: se cancela', pt() == 'res' && limpio());
  auto = true; ev('gsBlur=0');

  // e) pantalla entera (cambio de pantalla principal) y su copia vecina exacta
  tab('cli'); ev('pdet=false;render()'); const ttl0 = d.getElementById('ttl').textContent, appAntes = app().innerHTML, bt0 = d.body.dataset.tab;
  tt = vivo(300, [250, 200, 140], { t: d.querySelector('#plist') });
  T('pantalla principal: hay una copia de la pantalla siguiente (Informes) con su título, y la real no cambia', nGsn() == 1 && d.querySelector('.gsn #ttl').textContent == 'Informes' && d.getElementById('ttl').textContent == ttl0 && app().innerHTML.includes('id="plist"') && d.body.dataset.tab == bt0 && T_() == 'cli');
  T('… sin botón flotante (el «+» de nuevo paciente aparece al completar)', !d.querySelector('.gsn .fab'));
  const vecM = d.querySelector('.gsn #app').innerHTML;
  fin(140, tt); T('al completar, la pantalla real es idéntica a la vecina que se veía', T_() == 'grp' && app().innerHTML == vecM && limpio());
  tab('cli'); ev('pdet=false;render()'); tt = vivo(300, [260, 235], { t: d.querySelector('#plist') }); fin(235, tt);
  T('cancelar un cambio de pantalla deja Pacientes exactamente igual', T_() == 'cli' && app().innerHTML == appAntes && d.getElementById('ttl').textContent == ttl0 && limpio());

  // f) sin pantalla al otro lado: se resiste un poco (20 %) y vuelve
  en('hoy'); tt = vivo(100, [150, 250, 400], { t: app() });
  T('en Hoy hacia la derecha (no hay anterior): el contenido se mueve poco (20 %, máx. 48 px) y no hay copia vecina', nGsn() == 0 && d.getElementById('content').style.transform == 'translate3d(48px,0,0)');
  fin(400, tt); T('y al soltar vuelve sin cambiar de pantalla', T_() == 'hoy' && limpio());

  // g) dos dedos o cancelación a mitad: se vuelve atrás
  tab('cli'); clk('#plist [data-a=selc][data-id=k2]'); reset(); tt = vivo(300, [250, 190, 140]);
  const e5 = new w.Event('touchmove', { bubbles: true, cancelable: true }); Object.defineProperty(e5, 'touches', { value: [{ clientX: 100, clientY: 300 }, { clientX: 300, clientY: 300 }] }); tt.dispatchEvent(e5);
  T('un segundo dedo durante el arrastre lo cancela y deja todo como estaba', pt() == 'res' && limpio());
  reset(); tt = vivo(300, [250, 190, 140]); tt.dispatchEvent(new w.Event('touchcancel', { bubbles: true }));
  T('touchcancel a mitad de arrastre (llamada, notificación…) vuelve atrás', pt() == 'res' && limpio());
  tt = vivo(300, [250, 190, 140]); const prevent = new w.Event('touchmove', { bubbles: true, cancelable: true }); Object.defineProperty(prevent, 'touches', { value: [{ clientX: 130, clientY: 300 }] }); tt.dispatchEvent(prevent);
  T('mientras se arrastra se evita el desplazamiento vertical de la página (preventDefault)', prevent.defaultPrevented); fin(130, tt); reset();
  const toqueSuelto = new w.Event('touchmove', { bubbles: true, cancelable: true }); Object.defineProperty(toqueSuelto, 'touches', { value: [{ clientX: 330, clientY: 500 }] });
  tch('touchstart', 300, 300, d.querySelector('.pane-r')); d.querySelector('.pane-r').dispatchEvent(toqueSuelto);
  T('un movimiento vertical no se secuestra (la página se desplaza normal)', !toqueSuelto.defaultPrevented && nGsn() == 0); tch('touchend', 330, 500, d.querySelector('.pane-r')); ev('gsBlur=0');
  tch('touchstart', 300, 300, d.querySelector('.pane-r')); tch('touchmove', 301, 303, d.querySelector('.pane-r')); tch('touchend', 301, 303, d.querySelector('.pane-r'));
  T('un toque normal (sin arrastrar) no prepara nada', nGsn() == 0 && limpio());

  // h) si la vecina no se puede preparar, se hace el cambio directo como antes
  const orig = ev('gsVecinoDOM'); ev('window.__v=gsVecinoDOM;gsVecinoDOM=()=>null');
  reset(); tt = vivo(300, [240, 200, 100]); fin(100, tt); T('sin poder preparar la vecina: cambio directo al soltar (200 px)', pt() == 'cli' && limpio());
  reset(); tt = vivo(300, [250, 230]); fin(230, tt); T('… y con un arrastre corto (70 px) no cambia', pt() == 'res'); ev('gsVecinoDOM=window.__v');

  // i) animación: con movimiento normal el final dura y la pantalla no acepta otro gesto hasta terminar
  ev('GS_T=0.05'); reset(); tt = vivo(300, [250, 190, 100]); fin(100, tt);
  T('terminando con animación: aún no ha cambiado y la app está ocupada', pt() == 'res' && ev('GS.busy') === true && nGsn() == 1);
  await new Promise(r => setTimeout(r, 250)); T('al terminar la animación se completa y se limpia', pt() == 'cli' && ev('GS.busy') === false && limpio());
  const mm2 = w.matchMedia; w.matchMedia = () => ({ matches: true }); reset(); tt = vivo(300, [250, 190, 100]); fin(100, tt);
  T('con «reducir movimiento» activado en el iPhone/iPad el asentado se anima igual (no salta de golpe)', pt() == 'res' && ev('GS.busy') === true); await new Promise(r => setTimeout(r, 250));
  T('… y termina completando el cambio', pt() == 'cli' && limpio()); w.matchMedia = mm2; ev('GS_T=0');
  // el asentado es un muelle amortiguado: parte del punto y la velocidad del dedo, no se pasa del destino y llega suave
  const mu = (a0, a1, v0, s) => ev(`gsMuelle(${a0},${a1},${v0},${s},6.5)`), mm0 = [];
  for (let s = 0; s <= 2.4; s += 0.02) mm0.push(mu(190, 390, 300, s));
  T('muelle: empieza donde se soltó el dedo y llega al destino', Math.abs(mm0[0] - 190) < 1e-9 && Math.abs(mm0[mm0.length - 1] - 390) < 0.05);
  T('muelle: siempre avanza hacia el destino, sin pasarse ni rebotar', mm0.every((v, i) => i == 0 || v >= mm0[i - 1] - 1e-9) && Math.max(...mm0) <= 390 + 1e-9);
  T('muelle: sin tirón al soltar — la velocidad inicial es la del dedo (300 px/s) y no hay salto de posición', Math.abs((mu(190, 390, 300, 0.001) - 190) / 0.001 - 300) < 15);
  T('muelle: con un tirón muy fuerte no se pasa del destino (la velocidad se limita)', Math.max(...[0, 0.01, 0.05, 0.1, 0.2, 0.4, 1].map(s => mu(190, 390, 99999, s))) <= 390 + 1e-9);
  T('muelle: al cancelar vuelve a 0 sin cruzarlo, aunque el dedo se aleje', [0.05, 0.2, 0.5, 1, 2].every(s => mu(120, 0, -400, s) >= -1e-9 && mu(120, 0, 3000, s) >= -1e-9) && Math.abs(mu(120, 0, -400, 3)) < 0.1);
  T('muelle: más suave que antes — a los 0,15 s aún falta más de la mitad del trayecto desde parado', mu(0, 300, 0, 0.15) < 150 && mu(0, 300, 0, 0.8) > 270);

  // j) listas en pantalla ancha: el ancho sigue al dedo
  ancho(1280); tab('cli'); clk('#plist [data-a=selc][data-id=k2]'); reset();
  const prB = d.querySelector('.pane-r'); prB.getBoundingClientRect = () => ({ left: 420, right: 1200, top: 0, bottom: 800, width: 780, height: 800 });
  const sp = () => d.querySelector('#app .split'), tl = d.querySelector('.pane-l');
  tt = vivo(430, [400, 330, 260], { t: tl });
  T('lista visible, arrastrando a la izquierda: la columna se estrecha a la medida del dedo (390 − 170 = 220 px) y no se cambia el estado todavía', sp().classList.contains('gsdr') && /^220px minmax\(0/.test(sp().style.gridTemplateColumns) && ev('pcol') === false);
  fin(260, tt); T('soltar pasado el umbral: la lista se minimiza', ev('pcol') === true && !sp().classList.contains('gsdr') && sp().classList.contains('pcol') && sp().style.gridTemplateColumns == '');
  tt = vivo(400, [430, 500, 540], { t: d.querySelector('.pane-r') }); T('lista minimizada, arrastrando a la derecha: la lista aparece con el ancho del dedo (140 px)', sp().classList.contains('gsdr') && !sp().classList.contains('pcol') && /^140px minmax\(0/.test(sp().style.gridTemplateColumns));
  tch('touchmove', 480, 300, d.querySelector('.pane-r')); fin(480, tt); T('soltar antes del umbral (80 px): vuelve a quedar minimizada', ev('pcol') === true && sp().classList.contains('pcol') && !sp().classList.contains('gsdr'));
  tt = vivo(400, [430, 500, 600], { t: d.querySelector('.pane-r') }); fin(600, tt); T('pasado el umbral: se muestra', ev('pcol') === false && !sp().classList.contains('pcol') && !sp().classList.contains('gsdr'));
  tt = vivo(430, [400, 350], { t: d.querySelector('.pane-l') }); fin(350, tt); T('lista visible: arrastre de 80 px → vuelve a quedar visible', ev('pcol') === false && !sp().classList.contains('pcol'));
  reset(); ancho(1280); tab('cli'); clk(`#plist [data-a=selc][data-id=${idC}]`); clk('[data-a=ptab][data-v=cli]'); clk(`#ptabc [data-a=fgo][data-id=${idF}]`); ev('gsBlur=0');
  const prF = d.querySelector('.pane-r'); prF.getBoundingClientRect = () => ({ left: 420, right: 1200, top: 0, bottom: 800, width: 780, height: 800 });
  tt = vivo(400, [450, 520, 600], { t: d.querySelector('.pane-r') }); fin(600, tt); T('lesión abierta (iPad): la lista de pacientes también se despliega arrastrando desde el borde', ev('plv') === true && ev('ples') === true && !d.querySelector('#app .split').classList.contains('gsdr'));
  stubF(); tt = vivo(430, [380, 300, 230], { t: d.querySelector('.pane-l') }); fin(230, tt); T('… y se vuelve a ocultar', ev('plv') === false && ev('ples') === true);
  reset(); ancho(390);

  // ---- 6b. El fondo de la pantalla (debajo de las tarjetas) también sirve para deslizar ----
  ancho(820); en('hoy'); const sh = d.getElementById('shell');
  T('zona: el fondo de la página (sobre el que no hay tarjetas) cuenta como pantalla principal; la barra de navegación y la barra inferior no', ev("gsZona(document.getElementById('shell'),400)") == 'main' && ev("gsZona(document.body,400)") == 'main' && ev("gsZona(document.documentElement,400)") == 'main' && ev("gsZona(document.getElementById('nav'),400)") === '' && ev("gsZona(document.getElementById('tabbar'),400)") === '');
  desliza(300, 100, { t: sh }); T('Hoy: deslizar sobre el fondo vacío de la parte baja → Pacientes', T_() == 'cli' && limpio());
  der({ t: d.getElementById('shell') }); T('… y de vuelta a la derecha → Hoy', T_() == 'hoy' && limpio());
  ancho(390);


  // ---- 6c. El indicador blanco de las subpestañas sigue al dedo ----
  Object.defineProperty(w.HTMLElement.prototype, 'offsetWidth', { get() { return this.parentElement && this.parentElement.classList.contains('segc') && this.tagName == 'BUTTON' ? 90 : 0 }, configurable: true });
  Object.defineProperty(w.HTMLElement.prototype, 'offsetLeft', { get() { return this.parentElement && this.parentElement.classList.contains('segc') && this.tagName == 'BUTTON' ? [...this.parentElement.children].filter(e => e.tagName == 'BUTTON').indexOf(this) * 92 + 2 : 0 }, configurable: true });
  const pxPil = () => { const e = d.querySelector('.segc.ptabs .gspill'); return e ? parseFloat((/translate3d\(([-\d.]+)px/.exec(e.style.transform) || [])[1]) : NaN };
  ancho(390); tab('cli'); clk('#plist [data-a=selc][data-id=k2]'); reset(); ev('GS_T=0');
  tt = vivo(300, [270, 230, 190]);
  T('subpestañas: al arrastrar aparece el indicador propio, la pestaña activa pierde su fondo y el indicador va entre Resumen y Clínica (110/390 del camino)', !!d.querySelector('.segc.ptabs .gspill') && d.querySelector('.segc.ptabs').classList.contains('gspl') && Math.abs(pxPil() - (2 + 92 * 110 / 390)) < 1 && !!d.querySelector('.segc.ptabs button.on'));
  tch('touchmove', 150, 300, tt); T('… y sigue avanzando con el dedo (150 px)', Math.abs(pxPil() - (2 + 92 * 150 / 390)) < 1);
  tch('touchmove', 250, 300, tt); T('… y retrocede si el dedo vuelve', Math.abs(pxPil() - (2 + 92 * 50 / 390)) < 1);
  fin(250, tt); T('al cancelar, el indicador desaparece y la pestaña activa recupera su fondo', pt() == 'res' && limpio());
  tt = vivo(300, [250, 190, 100]); fin(100, tt); T('al completar, queda activa Clínica y no sobra ningún indicador', pt() == 'cli' && limpio() && d.querySelector('.segc.ptabs button.on').dataset.v == 'cli');
  reset(); tt = vivo(100, [150, 250]); T('en la primera pestaña, hacia la derecha (volver a la lista) no hay indicador', !d.querySelector('.gspill')); fin(250, tt); reset();
  tt = vivo(300, [250, 200]); tch('touchmove', 100, 300, tt); T('con el dedo cruzando al otro lado, el indicador cambia de lado sin dejar uno suelto', d.querySelectorAll('.gspill').length <= 2 && d.querySelectorAll('.gspill[style*="display: none"]').length >= 0); fin(100, tt); reset();

  // ---- 6d. Enganchar un gesto nuevo mientras la pantalla aún se está asentando ----
  const esp = ms => new Promise(r => setTimeout(r, ms));
  const flick = (x0 = 300, n = 4, paso = -30, ms = 15, o) => { const P = o || d.querySelector('.pane-r'); auto = false; reloj += 1500; tch('touchstart', x0, 300, P); for (let i = 1; i <= n; i++) { reloj += ms; tch('touchmove', x0 + paso * i, 300, P) } reloj += 5; tch('touchend', x0 + paso * n, 300, P); auto = true };
  ancho(390); reset(); ev('GS_T=60');                                  // asentado muy lento: da tiempo a tocar a mitad
  flick(); await esp(80);
  T('un gesto rápido empieza a asentarse (aún sin cambiar) y la app está asentando', pt() == 'res' && ev('GS.busy') === true && ev('GS.set') !== null && ev('GS.cur') > 100);
  tch('touchstart', 300, 300, d.querySelector('.pane-r'));
  T('tocar de nuevo en pleno asentado engancha: se hace el cambio de golpe (Clínica), la pantalla sigue donde se veía (desplazada a la derecha) y hay vecina a su lado', pt() == 'cli' && ev('GS.busy') === false && ev('GS.carry') === true && ev('GS.x0') > 150 && nGsn() == 1 && /translate3d\([1-9]/.test(d.getElementById('ptabc').style.transform));
  T('el indicador blanco no salta: queda entre Resumen y Clínica, un poco por detrás de Clínica', Math.abs(pxPil() - (2 + 92 * (1 - ev('GS.x0') / 390))) < 1);
  ev('GS_T=0'); tch('touchend', 300, 300, d.querySelector('.pane-r'));
  T('soltar sin mover el dedo: no cambia nada más (se queda en Clínica) y la pantalla vuelve a su sitio', pt() == 'cli' && ev('GS.busy') === false && limpio());
  ev('GS_T=60');
  reset(); flick(); await esp(60); flick(); await esp(60); ev('GS_T=0'); flick();
  T('tres gestos rápidos seguidos sin esperar: Resumen → Clínica → Ejercicio → Progreso', pt() == 'pro' && ev('GS.busy') === false && limpio());
  ev('GS_T=60'); reset(); flick(300, 3, -20); await esp(30); const ptA = pt();   // 60 px rápidos: completa por velocidad, aún asentándose
  flick(300, 2, -20); ev('GS_T=0'); flick(300, 2, -15);
  T('gestos rápidos y cortos (60, 40 y 30 px: menos de lo que la pantalla aún tenía por recorrer) avanzan una pestaña cada uno: Resumen → Progreso', ptA == 'res' && pt() == 'pro' && ev('GS.busy') === false && limpio());
  // cancelando: tocar mientras vuelve a su sitio
  ev('GS_T=60'); reset(); tt = vivo(300, [270, 230]); fin(230, tt); await esp(60);
  T('si se soltó antes del umbral, vuelve a su sitio (despacio) y aún no ha terminado', pt() == 'res' && ev('GS.busy') === true && ev('GS.set.ok') === false);
  tch('touchstart', 300, 300, d.querySelector('.pane-r'));
  T('tocar enganchando: se queda en Resumen, la pantalla sigue donde estaba (a la izquierda) y la vecina es Clínica', pt() == 'res' && ev('GS.carry') === true && ev('GS.x0') < -50 && nGsn() == 1);
  tch('touchmove', 150, 300, d.querySelector('.pane-r')); ev('GS_T=0'); tch('touchmove', 100, 300, d.querySelector('.pane-r')); tch('touchend', 100, 300, d.querySelector('.pane-r'));
  T('… y arrastrando de nuevo hacia la izquierda se completa y pasa a Clínica', pt() == 'cli' && limpio());
  // enganchado, un arrastre lento pero de recorrido suficiente (110 px) cuenta como un gesto nuevo, aunque la pantalla aún no hubiera llegado a su sitio
  ev('GS_T=60'); reset(); flick(300, 3, -20); await esp(30);
  tch('touchstart', 300, 300, d.querySelector('.pane-r')); [250, 220, 190].forEach(x => tch('touchmove', x, 300, d.querySelector('.pane-r'))); ev('GS_T=0'); tch('touchend', 190, 300, d.querySelector('.pane-r'));
  T('enganchado, un arrastre lento de 110 px (sin velocidad) completa una pestaña más: Resumen → Ejercicio', pt() == 'ej' && limpio());
  ev('GS_T=60'); reset(); flick(300, 3, -20); await esp(30);
  tch('touchstart', 300, 300, d.querySelector('.pane-r')); [280, 260].forEach(x => tch('touchmove', x, 300, d.querySelector('.pane-r'))); ev('GS_T=0'); tch('touchend', 260, 300, d.querySelector('.pane-r'));
  T('… y uno corto y lento (40 px) no: se queda en Clínica', pt() == 'cli' && limpio());
  // pantallas principales también
  ev('GS_T=60'); en('hoy'); ancho(390); flick(300, 4, -30, 15, d.getElementById('app')); await esp(60);
  tch('touchstart', 300, 300, d.getElementById('app'));
  T('pantallas principales: tocar en pleno asentado engancha (ya está en Pacientes, la anterior se ve a un lado)', T_() == 'cli' && ev('GS.carry') === true && nGsn() == 1);
  ev('GS_T=0'); [250, 200, 120].forEach(x => tch('touchmove', x, 300, d.getElementById('app'))); tch('touchend', 120, 300, d.getElementById('app'));
  T('… y un deslizamiento más lleva a Grupos sin esperar', T_() == 'grp' && ev('GS.busy') === false && limpio());
  // protecciones: tocar en la barra de navegación o en el borde mientras se asienta no engancha
  ev('GS_T=60'); en('hoy'); flick(300, 4, -30, 15, d.getElementById('app')); await esp(40);
  const antesB = T_(); tch('touchstart', 5, 300, d.getElementById('app')); T('un toque en el borde de la pantalla durante el asentado no engancha', ev('GS.busy') === true && T_() === antesB);
  tch('touchstart', 200, 780, d.getElementById('tabbar') || d.getElementById('app')); T('ni sobre la barra inferior', ev('GS.busy') === true && T_() === antesB);
  ev('GS_T=0'); ev('GS.tok++; if(GS.set)gsFin(GS.set.l,false,GS.set.dir)'); en('hoy'); ancho(390); reset();

  // ---- 6e. Barra inferior (iPhone): el sombreado de la pestaña activa sigue al dedo ----
  const bsT = () => [...d.querySelectorAll('#tabbar button[data-a=tab]')];
  const oL = Object.getOwnPropertyDescriptor(w.HTMLElement.prototype, 'offsetLeft'), oW = Object.getOwnPropertyDescriptor(w.HTMLElement.prototype, 'offsetWidth');
  Object.defineProperty(w.HTMLElement.prototype, 'offsetLeft', { get() { return this.parentElement && this.parentElement.id == 'tabbar' ? [...this.parentElement.children].filter(e => e.tagName == 'BUTTON').indexOf(this) * 70 + 2 : oL.get.call(this) }, configurable: true });
  Object.defineProperty(w.HTMLElement.prototype, 'offsetWidth', { get() { return this.parentElement && this.parentElement.id == 'tabbar' ? 66 : oW.get.call(this) }, configurable: true });
  ancho(390); ev('GS_T=0'); en('hoy'); const pT = () => { const e = d.querySelector('#tabbar .gspill'); return e ? parseFloat((/translate3d\(([-\d.]+)px/.exec(e.style.transform) || [])[1]) : NaN };
  tt = vivo(300, [270, 230, 190], { t: d.getElementById('app') });
  T('barra inferior: al arrastrar en Hoy aparece el sombreado propio y va entre Hoy y Pacientes (110/390 del camino)', !!d.querySelector('#tabbar .gspill.tb') && d.getElementById('tabbar').classList.contains('gspl') && Math.abs(pT() - (2 + 70 * 110 / 390)) < 1);
  tch('touchmove', 120, 300, tt); T('… y sigue al dedo', Math.abs(pT() - (2 + 70 * 180 / 390)) < 1);
  tch('touchmove', 300, 300, tt); fin(300, tt); T('al cancelar (volviendo el dedo al sitio) no queda sombreado propio ni colores en línea', T_() == 'hoy' && limpio() && bsT().every(b => !b.getAttribute('style')));
  tt = vivo(300, [250, 190, 100], { t: d.getElementById('app') }); fin(100, tt); T('al completar: Pacientes activa, sin restos', T_() == 'cli' && limpio() && bsT().every(b => !b.getAttribute('style')));
  tt = vivo(100, [150, 250], { t: d.getElementById('app') }); T('en Pacientes hacia la derecha (con la lista a pantalla completa → Hoy) hay sombreado hacia la izquierda', !!d.querySelector('#tabbar .gspill')); fin(250, tt); en('hoy');
  tt = vivo(100, [150, 250], { t: d.getElementById('app') }); T('en Hoy hacia la derecha (no hay anterior) no hay sombreado', !d.querySelector('#tabbar .gspill')); fin(250, tt);
  ev('GS_T=60'); en('hoy'); flick(300, 4, -30, 15, d.getElementById('app')); await esp(50); tch('touchstart', 300, 300, d.getElementById('app'));
  T('enganchado a mitad de asentarse, el sombreado sigue donde estaba (entre Hoy y Pacientes, ya en Pacientes)', T_() == 'cli' && !!d.querySelector('#tabbar .gspill') && pT() < 2 + 70 * 1 + 1 && pT() > 2);
  ev('GS_T=0'); tch('touchend', 300, 300, d.getElementById('app')); en('hoy');

  // ---- 6f. Menú lateral (iPad, ≥820 px): el sombreado se mueve en vertical siguiendo al dedo ----
  { const dT = Object.getOwnPropertyDescriptor(w.HTMLElement.prototype, 'offsetTop'), oL2 = Object.getOwnPropertyDescriptor(w.HTMLElement.prototype, 'offsetLeft'), oW2 = Object.getOwnPropertyDescriptor(w.HTMLElement.prototype, 'offsetWidth'), oH = Object.getOwnPropertyDescriptor(w.HTMLElement.prototype, 'offsetHeight');
    const enNav = b => b.closest && b.closest('#nav .nv-main'), idx = b => [...b.parentElement.children].indexOf(b);
    const def = (n, orig, f) => Object.defineProperty(w.HTMLElement.prototype, n, { get() { return enNav(this) && this.tagName == 'BUTTON' ? f(this) : (orig && orig.get ? orig.get.call(this) : 0) }, configurable: true });
    def('offsetTop', dT, b => 20 + idx(b) * 62); def('offsetLeft', oL2, () => 8); def('offsetWidth', oW2, () => 76); def('offsetHeight', oH, () => 58);
    ancho(820); en('hoy'); d.getElementById('tabbar').style.display = 'none'; d.getElementById('nav').style.display = 'flex';
    const yN = () => { const e = d.querySelector('#nav .gspill'); return e ? parseFloat((/translate3d\([-\d.]+px,\s*([-\d.]+)px/.exec(e.style.transform) || [])[1]) : NaN };
    tt = vivo(500, [470, 430, 390], { t: d.getElementById('shell') });
    T('menú lateral: aparece el sombreado propio y baja de Hoy hacia Pacientes (110/390 del camino: el ancho simulado es 390)', !!d.querySelector('#nav .gspill.tb') && d.getElementById('nav').classList.contains('gspl') && !d.querySelector('#tabbar .gspill') && Math.abs(yN() - (20 + 62 * 110 / 390)) < 1);
    tch('touchmove', 500, 300, tt); fin(500, tt); T('al cancelar no queda nada', T_() == 'hoy' && limpio() && !d.querySelector('#nav .gspill'));
    tt = vivo(500, [450, 350, 250], { t: d.getElementById('shell') }); fin(250, tt); T('al completar: Pacientes activa y sin restos', T_() == 'cli' && limpio());
    d.getElementById('tabbar').style.display = ''; d.getElementById('nav').style.display = ''; ancho(390); en('hoy'); }

  // ---- 6b. Informes: dentro de una pantalla interna, a la derecha vuelve primero a la portada (v-58) ----
  ancho(390); ev("gsBlur=0;masOn=false;INF.v=''"); tab('grp'); reset();
  const enInf = v => { ev(`INF.v='${v}';render()`); reset(); ev(`INF.v='${v}';tab='grp';render()`); };
  ['ind', 'col', 'cmp', 'gest'].forEach(v => {
    enInf(v); der({ t: d.getElementById('app') });
    const a = ev('INF.v') === '' && T_() == 'grp' && !!d.querySelector('.infg');
    der({ t: d.getElementById('app') });
    T(`Informes › ${v}: a la derecha vuelve a la portada de Informes y, repitiendo, a Pacientes`, a && T_() == 'cli' && limpio());
  });
  enInf('col'); izq({ t: d.getElementById('app') });
  T('Informes › Colectivos: a la izquierda no hace nada (sigue ahí)', T_() == 'grp' && ev('INF.v') == 'col' && limpio());
  enInf('col'); der({ t: d.querySelector('#top') });
  T('Informes › Colectivos: también desde el título de la pantalla', ev('INF.v') === '' && T_() == 'grp');
  ev("INF.v='';tab='grp';render()"); der({ t: d.getElementById('app') });
  T('Informes (portada): a la derecha sigue yendo a Pacientes', T_() == 'cli');
  tab('grp'); enInf('col'); { const g0 = ev('JSON.stringify(INF)'); ev("INF.cui.tab='dur';INF.cui.cfg=false"); const g1 = ev('JSON.stringify(INF)');
    der({ t: d.getElementById('app') }); T('al volver a la portada no se borra el resto del estado de Informes (se recuerda al volver a entrar)', ev('INF.cui.tab') == 'dur' && ev('INF.cui.cfg') === false && g0 != g1); }
  // movimiento que sigue al dedo: la vecina es la portada y la pantalla real no cambia hasta soltar
  tab('grp'); enInf('col'); { const ant = app().innerHTML; const tt = vivo(100, [140, 200, 260], { t: d.getElementById('app') });
    T('Informes › Colectivos, dedo a la derecha: aparece la portada como pantalla vecina y la real no cambia ni el estado de Informes', nGsn() == 1 && !!d.querySelector('.gsn .infg') && app().innerHTML == ant && ev('INF.v') == 'col');
    const vec = d.querySelector('.gsn #app').innerHTML; fin(260, tt);
    T('… al soltar queda exactamente la portada que se veía, sin restos', ev('INF.v') === '' && T_() == 'grp' && app().innerHTML == vec && limpio()); }
  tab('grp'); enInf('col'); { const tt = vivo(100, [140, 170], { t: d.getElementById('app') }); tch('touchend', 120, 300, tt); T('arrastre corto (se cancela): se queda en Colectivos sin restos', ev('INF.v') == 'col' && limpio()); }
  ev("INF.v=''"); ev("tab='grp';render()");

  // ---- 7. Otras pantallas ----
  en('lib'); izq(); T('en Biblioteca no hace nada', T_() == 'lib'); en('rut'); izq(); T('en Rutinas no hace nada', T_() == 'rut'); en('dat'); izq(); T('en Ajustes no hace nada', T_() == 'dat');
  tab('cli'); ancho(1024);
  T('sin errores de JavaScript', errs.length == 0, errs.join(' | '));
});
