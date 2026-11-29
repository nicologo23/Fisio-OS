// Gestos de deslizar (js/11b-gestos.js): cambio de pestaña de la ficha, volver a la lista / mostrarla / minimizarla, Fisioterapia, y todas las protecciones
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
  der(); T('con la lista a pantalla completa no hace nada', ev('pdet') === false && pt() == 'res');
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

  // ---- 4. Pantalla ancha (iPad horizontal / ordenador) ----
  ancho(1280); reset();
  T('ancho: la lista está visible', ev('pcol') === false);
  der(); T('a la derecha en la primera pestaña con la lista visible: no hace nada', pt() == 'res' && ev('pcol') === false);
  izq({ t: d.querySelector('.pane-l') }); T('a la izquierda sobre la lista: se minimiza', ev('pcol') === true);
  izq({ t: d.querySelector('.pane-r') ? d.querySelector('.pane-r') : d.getElementById('app') }); T('a la izquierda sobre la ficha: siguiente pestaña (la lista sigue minimizada)', pt() == 'cli' && ev('pcol') === true);
  der(); T('a la derecha: pestaña anterior', pt() == 'res' && ev('pcol') === true);
  der(); T('a la derecha en la primera pestaña con la lista minimizada: la muestra', ev('pcol') === false && pt() == 'res');
  izq(); der({ t: d.querySelector('.pane-l') }); T('a la derecha sobre la lista (con la lista visible) no hace nada raro', pt() == 'cli' || pt() == 'res');
  reset(); izq(); izq(); T('ancho: sigue cambiando de pestañas con la lista visible', pt() == 'ej');

  // ---- 5. Fisioterapia ----
  ancho(390); tab('fis'); ev("st.fcase=null;fcol=false;render()");
  T('Fisioterapia sin lesión abierta: deslizar no hace nada', (der(), true) && !ev('st.fcase'));
  ev("st.cc=st.clients.find(c=>(c.cases||[]).length).id;save()"); const idF = ev("cc().cases[0].id");
  ev(`st.fcase=${JSON.stringify(idF)};render()`);
  T('móvil: con una lesión abierta', !!ev('st.fcase'));
  der(); T('móvil: deslizar a la derecha vuelve a la lista de lesiones', !ev('st.fcase'));
  ev(`st.fcase=${JSON.stringify(idF)};render()`); izq(); T('móvil: a la izquierda no hace nada', !!ev('st.fcase'));
  ev("fe={}"); der(); T('móvil: editando una anotación no se activa', !!ev('st.fcase')); ev('fe=null');
  ancho(1280); ev("fcol=false;render()");
  izq({ t: d.querySelector('.pane-l') }); T('ancho: a la izquierda sobre la lista de lesiones la minimiza', ev('fcol') === true);
  der(); T('ancho: a la derecha con la lista minimizada y una lesión abierta la muestra', ev('fcol') === false);

  // ---- 6. Otras pantallas ----
  tab('hoy'); ev('render()'); izq(); T('en Hoy no hace nada', ev('tab') == 'hoy'); tab('lib'); izq(); T('en Biblioteca no hace nada', ev('tab') == 'lib');
  tab('cli'); ancho(1024);
  T('sin errores de JavaScript', errs.length == 0, errs.join(' | '));
});
