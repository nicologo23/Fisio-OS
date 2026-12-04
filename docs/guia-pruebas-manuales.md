# Guía de pruebas manuales de la sincronización (iPhone, iPad y Opera)

Para hacer con calma, con **datos ficticios**. **No es en tiempo real:** los cambios se envían solos a los pocos segundos y se reciben al abrir la app, al volver a ella o con «Sincronizar ahora»; no hace falta recargar. Anota en cada prueba si salió **Bien**, **Raro** o **Mal** y, si no fue «Bien», qué viste exactamente (mejor con captura de pantalla). Con eso lo revisamos juntos antes de pasar la app de Google a producción. Hasta entonces **la app de Google se queda en modo Testing**.

Versión de la app que se prueba: **2026.11.26-19** (o la más nueva) (se ve abajo del todo en la pestaña **Datos**).

## 0. Preparación (una sola vez)

1. Fusiona la propuesta de cambios (pull request) en GitHub y espera 1–2 minutos a que GitHub Pages publique.
2. Abre la app en cada dispositivo. Si aparece el aviso **«Hay una versión nueva de la app»**, pulsa **Actualizar**.
3. Entra en **Datos** y comprueba que abajo pone la versión **2026.11.26-19** (o más nueva). Si pone una anterior, **cierra la app del todo** (deslizar hacia arriba en el selector de apps) y vuelve a abrirla; la actualización solo se busca al abrirla de nuevo, y a veces hay que hacerlo dos veces. Si añades la app a la pantalla de inicio desde Safari **por primera vez**, ya descarga la última versión (no verás botón «Actualizar») y empieza **sin datos**: es lo esperado, se recuperan al conectar con Google.
4. Ten a mano el **ID de cliente de Google** (el mismo que usaste en la página de prueba). Si en ese dispositivo ya lo usaste con la página de prueba, puede aparecer ya relleno y la tarjeta te pedirá directamente «Conectar con Google».
5. Antes de empezar, en Opera pulsa **Datos → Guardar copia como archivo** (copia de seguridad ficticia, por si acaso).

**Cómo leer la pantalla:** en **Datos → Sincronización entre dispositivos** verás una línea de estado («Sincronizado hoy a las 14:05», «Sincronizando…», «Sin conexión…», «Falta el permiso de Google…» o «Error: …») y debajo «Todo enviado» o «N cambios sin enviar». En las demás pestañas aparece la misma información en una línea pequeña bajo la cabecera (en recuadro destacado si hace falta que hagas algo).

## 1. Primera conexión en Opera (el que tiene los datos)

1. **Datos →** pega el ID de cliente → **Guardar ID**.
2. Pulsa **Conectar con Google**. Se abre una ventana de Google: elige tu cuenta y acepta. (Como la app está en modo Testing, Google puede avisar de que «no está verificada»: es normal, continúa.)
3. La ventana se cierra sola. **Esperado:** estado «Sincronizado hoy a las …» y «Todo enviado».
4. **Anota:** si Google te pidió algo más de lo normal.

## 2. Recuperar los datos en el iPhone (app instalada)

1. Abre la app instalada. **Datos →** ID de cliente (si no está) → **Guardar ID** → **Conectar con Google** → acepta.
2. **Esperado:** en unos segundos aparecen los **mismos pacientes, rutinas y lesiones** que en Opera. Estado «Sincronizado» y «Todo enviado».
3. Mira **Hoy** y **Pacientes** (la fisioterapia está dentro de la ficha del paciente, pestaña Clínica): ¿todo está como en Opera?

## 3. Lo mismo en el iPad

Repite la prueba 2. Como el iPhone ya funcionó, aquí solo importa que también salga bien. Anota si el iPad se comporta distinto en la ventana de Google.

## 4. Un cambio viaja entre dispositivos

1. En el **iPhone**: añade una anotación a una lesión (por ejemplo «prueba 4 iPhone») o cambia las notas de un paciente.
2. Espera unos 3 segundos y mira el estado: debe pasar por «1 cambio sin enviar» a «Todo enviado».
3. En **Opera** y en el **iPad**: abre la app (o pulsa **Sincronizar ahora**). **Esperado:** aparece el cambio y un aviso «Sincronizado: se han traído cambios de otro dispositivo».
4. Haz lo mismo al revés: cambio en Opera → verlo en el iPhone.
5. **Borrado:** en el iPad borra esa anotación y comprueba que desaparece también en los otros dos tras sincronizar.

## 5. Sin conexión

1. En el **iPhone** activa el **modo avión**.
2. Abre la app y haz un cambio (por ejemplo, otra anotación). **Esperado:** la app funciona con normalidad y avisa «Sin conexión…» y «1 cambio sin enviar».
3. **Cierra la app del todo** (deslizar hacia arriba) y vuelve a abrirla, todavía sin conexión. **Esperado:** el cambio sigue ahí y sigue pendiente.
4. Desactiva el modo avión y abre/pon en primer plano la app. **Esperado:** se sincroniza sola y queda «Todo enviado».
5. Comprueba en Opera que llegó el cambio.

## 6. Permiso caducado (la prueba más importante en iPhone/iPad)

El permiso de Google dura aproximadamente **1 hora**.

1. Conecta el iPhone y no lo uses durante **más de una hora** (o déjalo hasta el día siguiente).
2. Abre la app. **Esperado:** no sale ninguna tarjeta encima de las pantallas; aparece un **globito rojo** en «Más» (iPhone) o en «Ajustes» (iPad/ordenador) y el símbolo ✗ rojo bajo la rueda de ajustes o en el menú lateral. Entra en Ajustes (Datos): ahí está el texto del aviso y el botón **Reconectar**. La app sigue funcionando: haz un cambio y comprueba que se guarda y queda «1 cambio sin enviar».
3. Pulsa **Reconectar**. **Anota exactamente qué pasa:** ¿se abre una ventana que se cierra sola? ¿te pide elegir cuenta? ¿te pide aceptar de nuevo?
4. **Esperado:** vuelve a «Sincronizado» y «Todo enviado».
5. Repite en Opera y en el iPad.

> Esto decide si el sistema es cómodo en el día a día. Si con cada hora hay que hacer varios pasos, lo hablamos.

## 7. Conflicto: se cambia lo mismo en dos dispositivos

1. Pon el **iPhone en modo avión**.
2. En el iPhone cambia las **notas** de un paciente a «versión iPhone».
3. En **Opera** cambia las notas de **ese mismo** paciente a «versión Opera» (espera 3 s a que se envíe).
4. Quita el modo avión del iPhone y ábrela. **Esperado:** aviso «Sincronizado: hay 1 conflicto por revisar en Datos». En Datos sale **Conflictos por revisar (1)** con la versión que ha quedado de lado.
5. Comprueba que **no se ha perdido ninguna** de las dos versiones: una está en el paciente y la otra en el conflicto.
6. Pulsa **Usar esta versión**: las dos se intercambian. Pulsa **Descartar** (pide confirmar) para quitarlo.
7. En Opera, sincroniza y comprueba que ve el mismo resultado.

## 8. Recuperar desde cero (dispositivo nuevo)

1. En Opera abre una **ventana privada** con la dirección de la app (así no tiene datos).
2. **Datos →** ID de cliente → **Conectar con Google**.
3. **Esperado:** aparece **todo** igual que en tus otros dispositivos. Cierra la ventana privada al acabar.
4. (Opcional) En el iPad, borra la app instalada, vuelve a instalarla y repite: debe recuperar todo.

## 9. Copias manuales y desconectar

1. **Datos → Guardar copia como archivo** funciona como antes (se descarga o se abre la hoja de compartir).
2. **Exportar** avisa antes y la copia contiene **todos** los datos. **Importar** también avisa: **sustituye todo** lo que hay en el dispositivo (y llega a los demás al sincronizar). Pruébalo con datos ficticios: exporta, cambia algo, importa la copia y comprueba que todo vuelve a como estaba en ese dispositivo y, tras sincronizar, en los otros.
3. En el iPad pulsa **Desconectar**. **Esperado:** la sincronización queda desactivada en ese dispositivo, tus datos siguen ahí y la barra desaparece. Vuelve a conectarlo después.

## 10. Comprobaciones de que no se ha roto nada

- **Rutinas → arrastrar y soltar:** puedes mover un ejercicio de dos formas. (1) Agarrándolo por cualquier parte del bloque que no sea un botón, un cuadro de texto, un desplegable o una etiqueta: con el ratón (Opera), pulsa y mueve; con el dedo (iPhone/iPad), mantén el dedo quieto unos 0,3 segundos y, cuando el bloque se «levante», arrastra. Si deslizas el dedo enseguida, la pantalla se desplaza como siempre y no se mueve nada. (2) Con el botón de seis puntos (⠿), que arrastra al instante. En ambos casos los demás ejercicios se apartan, y al soltar se guarda el orden y se sincroniza. Si arrastras cerca del borde de la pantalla, la lista se desplaza sola. Las flechas ↑ ↓ siguen funcionando. Comprueba también que se pueden seguir escribiendo series, repeticiones, etc. sin que se mueva el bloque.
- **Navegación nueva:** la barra de abajo (iPhone) es Hoy · Pacientes · Grupos · Más (Fisioterapia ya no es una pestaña: está dentro de la ficha del paciente). «Más» abre un panel con Biblioteca, Rutinas, Semana y Ajustes y se marca cuando estás en una de esas pantallas. En iPad y ordenador, el menú lateral tiene «Herramientas» (Biblioteca, Rutinas, Semana) y Ajustes abajo. Debajo del engranaje (iPhone) y abajo del menú lateral hay un símbolo de estado: ✓ verde sincronizado, flechas azules girando sincronizando, ✗ roja cambios sin enviar, y ⚠ si falta la copia de seguridad.
- **Listado de Pacientes (nuevo aspecto):** en iPhone, la lista ocupa toda la pantalla; al tocar un paciente se abre su ficha y «‹ Pacientes» vuelve a la lista. Comprueba la búsqueda (escribe «alvaro» y encuentra «Álvaro»), el filtro «En tratamiento», el filtro por grupo, el contador y el botón «+» flotante. En iPad vertical funciona como el iPhone; en iPad horizontal y ordenador, lista a la izquierda y ficha a la derecha. En el listado, una lesión activa muestra al lado los días que lleva en tratamiento. Cada paciente debe ser una tarjeta separada y el círculo del icono debe distinguirse bien en Deportivo y en oscuro. En la ficha, la tarjeta «Datos del paciente» (Mujer / Hombre / Sin indicar, fecha de nacimiento, deporte) debe cambiar el icono y la línea «edad · deporte» del listado, el campo «Deporte o actividad» se puede escribir y tiene una flecha que abre la lista de deportes ya usados en otros pacientes; al escribir también sugiere los que coinciden (compruébalo en iPhone, iPad y Opera), y los datos deben seguir ahí al cerrar y abrir la app y en el otro dispositivo tras sincronizar. Mira que las etiquetas de grupo se distinguen por color y que se ve bien en los 3 estilos y en claro/oscuro.
- **Aviso sin tarjeta, barra fija y pestaña marcada (27/11/2026):** (1) iPad y ordenador: al desplazarte por una lista larga (Biblioteca, Pacientes…), el menú lateral **no se mueve**. (2) Con algo que atender (permiso caducado o copia pendiente) sale un globito rojo en «Ajustes» del menú lateral, en «Más» y en «Ajustes» del panel «Más»; al arreglarlo desaparece. No debe salir ninguna tarjeta de aviso. (3) iPhone: la pestaña en la que estás tiene fondo gris suave, como en el iPad.
- **Ficha del paciente nueva (27/11/2026):** (1) Abre un paciente: arriba ves su nombre, edad, deporte, grupos y cuatro casillas (sexo, nacimiento, peso, altura). (2) «Editar datos»: cambia el nombre, escribe peso (78,5), altura (186 o 1,86) y objetivo; al escribir, la cabecera y el Resumen se actualizan solos; vacíalos y vuelven a «—». (3) Pestañas Resumen · Clínica · Ejercicio · Progreso · Salto (las dos últimas, vacías por ahora). (4) Resumen: siempre 3 tarjetas (Lesión · Objetivo · Notas). Con 2 o más lesiones activas sale una sola tarjeta que lleva a Clínica; con una, va directa a ella; sin lesión sale el corazón. (5) «Rutina actual» muestra la rutina que le toca **hoy** en su plan semanal y «Ver rutina» te lleva a ella; «Plan semanal» enseña la semana con «Día: rutina» y hoy resaltado; «Ver plan» abre el plan. (6) Atajos: «Nueva lesión» (abre el formulario), «Nueva rutina»/«Nuevo plan semanal» (llevan a esas pantallas), «Añadir medición» (abre la lesión activa). (7) **iPad y navegador:** con la lista desplegada la ficha va en una columna (atajos, Resumen, Actividad, Rutina, Plan); minimízala con la flecha y pasa a dos columnas con las últimas tarjetas igualadas por abajo; mira si se ve todo sin deslizar. (8) Crear un paciente nuevo abre «Editar datos». (9) **Hora local:** cerca de medianoche, la fecha de las rutinas asignadas y de «Hoy» debe ser la de tu país. (10) Mira los 3 estilos y claro/oscuro.
- **Progreso del paciente (pestaña Progreso):** (1) «Lesión de referencia»: prueba «Todas las lesiones» (el dolor sale en una serie por lesión) y cada lesión activa o de alta (solo sus datos; los desplegables se adaptan). (2) Elige «Líneas con puntos» o «Barras». (3) En «Eje vertical (Y)» elige el tipo (Dolor EVA, Fuerza, ROM, Carga, Intensidad, RPE) y de qué; en «Eje horizontal (X)» Fecha, «Días desde el inicio de la lesión» (pide elegir una lesión) u otra variable. (4) Comprueba que debajo del selector pone «Eje Y: … (unidad)» y «Eje X: …» y que los mismos nombres salen en el gráfico. (5) Toca un punto o barra: sale el valor con unidad, el origen y, en cargas, «Carga registrada» y el texto original. (6) «Ver los datos del gráfico» muestra la tabla con unidades. (7) Escribe en una rutina cargas raras («2 × 15 kg», «goma roja», «20-30 kg»): no se dibujan, salen en «N cargas sin interpretar» y siguen intactas en la rutina. (8) Un ejercicio con «40 kg», «70 % RM» y «RPE 8» da tres series distintas. (9) iPhone, iPad vertical/horizontal, 3 estilos y claro/oscuro.
- **Editar rutinas y planes asignados (pestaña Ejercicio):** (1) Pulsa «Editar» en una rutina asignada: cambia nombre, fecha, notas, series/reps/descanso/carga/notas, orden (↑↓), quita un ejercicio, añade uno de la biblioteca (buscador) y sustituye otro con el icono del lápiz; «Cancelar» (con aviso si hay cambios) no cambia nada y «Guardar cambios» sí. (2) Comprueba que la rutina original en «Rutinas» y las de otros pacientes NO han cambiado. (3) En un plan semanal: cambia la fecha de inicio (los días se re-fechan), edita solo el lunes y mira que los demás días quedan igual, marca un día como descanso y añade ejercicios a un día de descanso. (4) Mira que Progreso, el Resumen y el PDF reflejan el cambio. (5) Cierra la app del todo y ábrela; en el otro dispositivo, sincroniza y comprueba que llega. (6) Un plan semanal antiguo (sin fecha de inicio) muestra «fecha deducida»; al editarlo y guardar queda fijada. (7) Al asignar la semana (pestaña Semana) aparece «Inicio de la semana» con el lunes de esta semana.
- **Salto con vídeo real (27/11/2026) — LA PRUEBA IMPORTANTE:** (1) Graba un salto en cámara lenta a 240 fps con el iPhone, cámara fija. (2) En Fisio OS: paciente → pestaña **Salto** → «Elegir vídeo». Prueba las dos vías: elegirlo de **Fototeca** y elegirlo desde **Archivos** (si lo guardaste allí). (3) Pulsa «1 ›» varias veces: ¿cada pulsación avanza **un fotograma pequeño** (el cuerpo se mueve muy poco) o la imagen salta a trozos? (4) Mira el contador: «Fotograma n de N · tiempo». Para un vídeo de 4 s a 240 fps debería poner N ≈ 959. Si pone ≈ 119 o ≈ 29, el vídeo no trae los 240 fps (cambia «Fotogramas por segundo» al valor real, o prueba la otra vía de elegir el archivo). (5) Marca despegue y aterrizaje y comprueba que la altura sale razonable (un salto normal: 25–50 cm). (6) Guarda el salto, ciérralo, abre otro paciente y vuelve: el salto está y el vídeo ya no. (7) La app deduce sola los fotogramas por segundo a los que grabaste (por el sonido del vídeo) y los pone en el campo; compruébalo contra el ajuste de la cámara. Lee el texto de estado bajo «Cambiar vídeo»: dice cuántos fotogramas por segundo trae el vídeo, el total de fotogramas y a cuántos segundos reales equivale. Esos segundos reales deben cuadrar con lo que duró tu clip; si pone un aviso ⚠, cópiamelo. Cuéntame qué dispositivo usaste, si el paso es fino y los números del contador. Con esto vemos si el iPhone entrega todos los fotogramas. (8) **Fotogramas por segundo:** hasta que pulses 30 · 60 · 120 · 240 (o escribas otro valor) no sale ninguna altura; si el sonido del vídeo permite deducirlos, se eligen solos. Prueba también un vídeo recortado en Fotos o sin sonido: debe pedirte elegirlos. (9) **Interpretación:** guarda un SJ, un CMJ y un Abalakov del mismo día: en «Comparativas» cada índice lleva una etiqueta corta (p. ej. «Considerable»), debajo aparece el bloque «Interpretación» con el texto y «Aspectos que valorar», y el desplegable «Ver todos los rangos» los lista. Comprueba que cabe bien en el iPhone sin cortar texto. (10) **Fecha del test:** encima de la tabla hay un desplegable con las fechas (la más reciente por defecto) y «Todas las fechas»; al elegir una, solo ves ese día y su interpretación. (11) **Eliminar un salto:** la papelera cambia a «¿Eliminar? Sí, eliminar / No»; con «No» no borra. (12) **Mismo vídeo, dos vías:** elige el mismo clip de 240 fps desde la fototeca y desde Archivos/Drive en el iPhone y apunta cuántos fotogramas dice «Vídeo listo» en cada caso; con 240 fps reales deberían ser el doble que en el de 120.La cámara lenta del iPhone 14 suele ser de 120 fps aunque Fotos enseñe 30; mira el icono «HD 120/240» en el modo Cámara lenta.
- **Índices de salto nuevos (28/11/2026, v-23):** (1) Con un vídeo real a 240 fps, en **CMJ** marca primero el *inicio del contramovimiento* (primer fotograma en que empieza a bajar, no la flexión máxima), luego despegue y aterrizaje: salen altura, «Hasta el despegue» en ms y RSI-mod en m/s. (2) En **Drop jump** marca contacto inicial, despegue y aterrizaje: sale el RSI con el contacto en ms. **La altura del cajón no se rellena sola**: pulsa 20/30/40/50/60 o escríbela (también vale «37,5»); solo entonces aparece el «DRI estimado». Pulsa otra vez el botón marcado para quitarla. (3) Guarda varios intentos el mismo día (por ejemplo 3 Drop jumps con cajón de 40 y 1 con cajón de 30) y mira **Comparativas**: cada cajón va en su grupo, la ★ marca el intento con mejor índice (puede no ser el que más salta) y el contacto, la altura y el índice son siempre del mismo intento. (4) Cambia de paciente, de vídeo o de modalidad: las marcas nuevas y el cajón deben borrarse. (5) En la ficha pon el **sexo** y comprueba la referencia de Sole en el CMJ: sin sexo no debe salir tabla; con sexo sale la de hombres o mujeres con las cautelas. (6) En **Progreso** elige el tipo «Salto»: prueba Tiempo de contacto (X) frente a RSI (Y) del mismo cajón, el IE por fecha y los Drop jumps de distintos cajones; los ejes deben indicar la unidad (cm, ms, %, m/s). (7) Abre el mismo paciente en el iPad tras sincronizar: los saltos con inicio y cajón deben verse igual.
- **Gráficas, alta y medida destacada (04/12/2026, v-33):** (1) En una lesión con registros de varias fechas, comprueba que los puntos de las gráficas (dolor y medidas) están más separados cuanto más días pasan entre registros, y que debajo sale «primera fecha · N días · última fecha». (2) «Dar de alta» con una fecha anterior al inicio de la lesión: no debe dejar (avisa). Lo mismo al editar la fecha de alta o de inicio en «Editar datos». (3) El lápiz de la tarjeta junto al dolor: elige otra medida y comprueba que cambia solo en esa lesión; elige «Automática» y vuelve a la más reciente. Con la sincronización, comprueba que la elección llega al otro dispositivo.
- **Editar anotaciones (04/12/2026, v-33):** (1) En una lesión, «⋯» de una anotación → Editar: cambia la fecha, el tipo, el EVA, el texto y las medidas (cambia un valor, pulsa ✕ en una medida, «+ medida»). (2) «Cancelar» deja la anotación como estaba. (3) Prueba valores malos (EVA 11, medida sin valor): no debe guardar y el formulario sigue abierto con lo escrito. (4) Tras guardar, comprueba en el iPhone/iPad (con la sincronización) que el cambio llega al otro dispositivo. (5) En iPhone, que el formulario de medidas se ve bien (los campos caen en varias líneas).
- **Tipos de anotación (02/12/2026, v-32):** (1) En una lesión, «+ Nueva anotación»: el desplegable de tipo solo ofrece Evaluación, Tratamiento y Nota. (2) Las anotaciones que antes eran «Progreso» ahora salen como «Tratamiento» (mismo texto, fecha, dolor y medidas). (3) Con la app abierta en dos dispositivos, comprueba que en los dos se ven como «Tratamiento» tras sincronizar. (4) Importa una copia antigua: no debe quedar ningún «Progreso».
- **Gestos de deslizar (29/11/2026, v-24) — solo se pueden probar con el dedo:** (1) iPhone: abre un paciente y desliza con un dedo de lado sobre las **subpestañas** o el contenido: cambia de subpestaña (Resumen → Clínica → Ejercicio → Progreso → Salto); a la derecha en Resumen vuelve a la lista de pacientes. (2) Desliza de lado sobre el **nombre del paciente** (la cabecera) o sobre el título de la pantalla: cambia de pantalla principal (izquierda = siguiente, derecha = anterior; orden Hoy → Pacientes → Grupos). **En iPhone, con la ficha abierta, a la derecha primero vuelve a la lista de pacientes y, al repetirlo, va a Hoy; a la izquierda va directo a Grupos. Desde la lista de pacientes sin abrir ninguno, a la izquierda va a Grupos sin abrir el último paciente.** **Con una lesión abierta (dentro de la ficha), a la derecha vuelve a Clínica, luego Resumen, lista y Hoy; a la izquierda no hace nada (ver el apartado «Fisioterapia dentro de la ficha»).** Prueba también deslizando sobre la lista de pacientes, Hoy y Grupos. (3) En Salto, con un vídeo, arrastra el deslizador de fotogramas de lado: **no** debe cambiar de pestaña. En Progreso, pasa el dedo de lado sobre el gráfico: no debe cambiar. (4) Abre «Editar datos» o toca un cuadro de texto y desliza: no debe cambiar. Escribe algo, cierra el teclado y desliza **enseguida**: no debe cambiar hasta pasado casi un segundo. (5) Empieza el gesto pegado al borde de la pantalla: no debe hacer nada. (6) iPad horizontal con la ficha abierta: con la lista de pacientes visible, desliza a la izquierda **justo en la franja entre la lista y la ficha**: se minimiza. Con la lista minimizada, desliza a la derecha **justo en el borde entre la barra lateral y la ficha**: se muestra. (7) Fisioterapia: con una lesión abierta, desliza a la derecha en el móvil para volver a la lista de lesiones. (8) Cuéntame si alguna vez cambia de pestaña o de pantalla sin querer, si cuesta que responda, o si la franja del borde del iPad es demasiado estrecha o ancha. Los umbrales (80 px, 0,7 s, franja de 56/40 px) se ajustan fácil. Fíjate también en la **transición**: **el movimiento sigue al dedo:** empieza a arrastrar una pantalla y mira que la siguiente aparece pegada; sin soltar, vuelve hacia atrás y suelta: debe quedarse como estaba. Arrastra unos 100 px (o haz un gesto rápido y corto) y suelta: debe completarse con una animación suave. Prueba también arrastrando hacia un lado sin pantalla (p. ej. a la derecha en Hoy): se resiste un poco y vuelve. En iPad horizontal, arrastra desde el borde de la ficha: la lista de pacientes/lesiones se estrecha o se ensancha siguiendo al dedo. Prueba también a deslizar sobre el **fondo vacío** de la pantalla (p. ej. debajo de las tarjetas de Hoy en iPad): debe coger el gesto. Al soltar, la pantalla debe acomodarse con suavidad, continuando con la velocidad de tu dedo y frenando sin tirones (en iPhone y en iPad). ¿Te parece lenta, rápida o justa? (se ajusta con `GS_OMEGA`). ¿La barra inferior se queda quieta? (en iOS antiguos sin «View Transitions» se verá un desplazamiento más sencillo).
   - **Indicador de subpestañas:** en la ficha de un paciente, desliza por las subpestañas despacio: la barra blanca que marca la pestaña activa debe ir a medias entre las dos pestañas, siguiendo tu dedo, y volver sola si cancelas.
   - **Menú lateral (iPad):** lo mismo, pero el sombreado baja/sube entre Hoy · Pacientes · Grupos.
   - **Barra inferior (iPhone):** al deslizar entre Hoy · Pacientes · Grupos, el sombreado de la pestaña activa debe moverse con el dedo hacia la vecina (y los colores de las dos pestañas mezclarse), y volver si cancelas.
   - **Pasar rápido de pestañas:** da varios deslizamientos seguidos sin esperar a que termine la animación (en Hoy → Pacientes → Grupos y en las subpestañas): cada uno debe enganchar al instante y avanzar una pestaña más, sin esperas ni saltos. Si tocas y sueltas sin mover el dedo, la pantalla simplemente se acomoda.
- **Estilo Deportivo afinado:** en Ajustes → Estilo → Deportivo recorre Hoy, Pacientes (lista, ficha y lesión), Biblioteca, Rutinas y Progreso. Solo el título de cada pantalla va en mayúsculas; los botones («Nuevo paciente», «Ver rutina», «+ Rutina») y los nombres van en minúsculas normales y no se parten ni se tapan unos a otros. Compáralo con iOS y Clínico en iPhone y iPad.
- **Pacientes:** la palabra «Deportistas» ha pasado a «Pacientes» en toda la app (menús, pantallas, PDFs y resúmenes).
- Abre cada pestaña (Hoy, Biblioteca, Rutinas, Semana, Pacientes, Grupos, Datos) y comprueba que **se ven y funcionan como antes**, en los 3 estilos y en claro/oscuro.
- Genera un PDF de un plan y de un informe.
- Con la sincronización activada, comprueba que la app sigue siendo igual de rápida al abrir.

## 11. Después de 7 días (modo Testing)

Google caduca el consentimiento a los 7 días en las apps en modo Testing. Anota qué pasa al **reconectar** pasado ese tiempo (te volverá a pedir aceptar). Es esperable.

## Qué contarme

Para cada prueba: **Bien / Raro / Mal**, el dispositivo (iPhone / iPad / Opera, app instalada o navegador), la hora aproximada y lo que ponía en pantalla. Si aparece un recuadro rojo o un «Error: …», copia el texto exacto.

## Cuándo pasar a producción

Solo cuando las pruebas 1–8 estén en **Bien** en los tres dispositivos y hayamos decidido juntos qué hacer con lo «Raro». Hasta entonces la app de Google permanece en **Testing**.

## Fisioterapia dentro de la ficha (v-25) — se prueba con el dedo en iPhone e iPad
1. **Pacientes → un paciente → Clínica:** ves la lista de sus lesiones (activas primero, luego altas) y «Nueva lesión». Toca una: se abre la lesión con la barra «‹ Volver a Clínica» y «Paciente · Lesión». No debe haber selector de paciente ni lista de otras lesiones; abajo, «Pacientes» sigue marcado.
2. **Gestos (iPhone):** dentro de la lesión desliza a la derecha desde una zona libre (el título, el nombre de la lesión o el borde de una tarjeta; **no** sobre un campo de texto): vuelve a Clínica; otra vez → Resumen; otra → lista de pacientes; otra → Hoy. A la izquierda dentro de la lesión no debe pasar nada.
3. **iPad horizontal:** con la lesión abierta la lista de pacientes está oculta. El botón «‹ Pacientes» y arrastrar desde el borde izquierdo de la lesión la despliegan; al elegir otro paciente se cierra la lesión y se ve su ficha.
4. **Desde Hoy:** toca una lesión activa → Pacientes → paciente → Clínica → lesión. «Nueva lesión»: con varios pacientes pregunta cuál; elígelo y aparece el formulario dentro de su Clínica.
5. **Desde la ficha (Resumen):** «Nueva lesión» abre el formulario en Clínica; «Añadir medición» con 2 lesiones activas pregunta cuál (con una sola, la abre directamente).
6. **No se pierde lo escrito:** escribe una anotación sin guardar, vuelve a Clínica, abre otra lesión (campo vacío) y regresa a la primera (el texto sigue). Igual con el formulario de nueva lesión al cambiar de paciente y volver.
7. **Alta / borrar:** dar de alta actualiza Resumen, Clínica y Hoy; borrar una lesión vuelve a la lista de Clínica del mismo paciente.
8. **Datos y sincronización sin cambios:** crea una lesión y una anotación en el iPhone, sincroniza y comprueba que aparecen en el iPad dentro del mismo paciente.
9. **Mapa corporal con colores (v-26):** en una lesión toca una zona: se marca en neutro; toca otra vez → verde, → amarillo, → rojo, → se quita. Cada zona lleva su color y la leyenda (Marcada · Duele poco · Duele algo · Duele mucho) está al lado. Cierra y abre la app, y sincroniza con el otro dispositivo: los colores deben conservarse. Las lesiones antiguas con zonas ya marcadas salen en neutro.

## Editor de dibujo propio (v-28) — se prueba con el dedo en iPhone e iPad
1. **Biblioteca → un ejercicio → Editar → «Dibujar postura»:** se abre el editor a pantalla completa con el dibujo actual como punto de partida y dos pestañas (Inicio / Final).
2. **Arrastrar:** mueve la mano o el pie (puntos grandes): el brazo o la pierna siguen al dedo y la pantalla **no se desplaza**. Mueve el hombro, la rodilla, el codo o la cabeza (puntos pequeños): giran. La pierna de atrás tiene los puntos huecos.
3. **Dos posturas:** en «Final» coloca la segunda postura (la primera se ve en gris de fondo). La vista previa de abajo se anima igual que en la biblioteca.
4. **Material:** prueba «De pie sobre un cajón» y «Pie trasero sobre un banco». «Deshacer» y «Copiar esta postura a la otra» funcionan.
5. **Guardar:** vuelves a la tarjeta, que ya enseña el dibujo nuevo con «Dibujo propio (del editor)» y la etiqueta «editado». **Cancelar con cambios** pregunta antes de descartar.
6. **Sincronización:** guarda un dibujo en el iPhone, sincroniza y comprueba que sale igual en el iPad. «Quitar dibujo propio» y «Restablecer original» devuelven el dibujo de serie.


### Editor de dibujo: vista frontal y accesos (v-29)
- Biblioteca → ejercicio con vista frontal (p. ej. Jumping jack) → Editar → «Dibujar postura»: debe abrirse en «Vista frontal» con los dos brazos y las dos piernas; arrastra manos y pies con el dedo y guarda.
- Cambia a «Vista lateral» y «Deshacer» para volver.
- Crear ejercicio propio → «Guardar y dibujar postura»: abre el editor sobre el ejercicio nuevo.
- Rutinas → una rutina → «Añadir ejercicio» (arriba y abajo): abre Biblioteca y «+ Rutina» añade a esa rutina.

### Editor de dibujo: pelvis y objetos (v-30)
- Abre un ejercicio en el editor y arrastra el punto grande de la **pelvis** (cadera): los pies deben quedarse donde estaban y las piernas doblarse; prueba con una sentadilla y con vista frontal.
- «+ Polea», «+ Cable»: el cable empieza en la polea y acaba en la mano; en la animación de dos posturas se estira siguiendo la mano. Cambia «termina en» a tobillo o punto libre.
- «+ Cajón» / «+ Banco»: arrástralos (se apoyan en el suelo) y cambia el tamaño con el punto de la esquina; «+ Cadena» se ve con eslabones.
- Guarda, sal y reabre: la pelvis, los objetos y el dibujo de la tarjeta deben salir igual. En un dispositivo sin actualizar se verá el dibujo de serie.

### Biblioteca en español (v-31)
- Biblioteca: **todos** los ejercicios (también los tuyos) salen con nombre en español y, **debajo y en pequeño, el nombre en inglés**.
- Editar un ejercicio → campo «Nombre en inglés»: cámbialo, sal del campo y comprueba que se actualiza la tarjeta y que el dibujo no cambia; déjalo vacío y vuelve el original. «Crear ejercicio propio» tiene también «Nombre en inglés (opcional)».
- Busca «squat» y «sentadilla»: salen las mismas sentadillas. Busca «hamstring» e «isquiotibiales», «dumbbell» y «mancuernas», «cable» y «polea». Escribe sin tildes («traccion», «nordico»): también funciona.
- La etiqueta de material de cada ejercicio (Mancuernas, Barra, Polea, Peso corporal…) ya no sale en inglés.
- Los dibujos son exactamente los de antes (abre 6-8 ejercicios de distintos grupos y compara con el iPhone sin actualizar si lo tienes a mano).
- Una rutina o plan que ya tenías con ejercicios de la biblioteca sigue igual, ahora con los nombres en español. En «Editar» de una rutina asignada, «Añadir ejercicio» busca en español y en inglés.

### Pantalla de la lesión rediseñada (v-32)
- Pacientes → paciente → Clínica → una lesión: arriba la cabecera con los **días en tratamiento** en grande y el estado; debajo la **línea de tiempo** con un punto de color por anotación, los **dos números** (dolor y última medida), «Zona y evolución» y las anotaciones.
- «Editar datos» abre el formulario de siempre; «Ocultar datos» lo recoge. «Dar de alta» pide la fecha y «Confirmar alta»; «Reabrir lesión» la reabre.
- «+ Nueva anotación» despliega el formulario en el sitio; ciérralo a mitad de escribir y vuelve a abrirlo: el texto sigue ahí. Al guardar se cierra solo. Desde Resumen, «Añadir medición» abre la lesión con el formulario ya desplegado.
- Cada anotación tiene «⋯»: al pulsarlo salen Editar y Borrar (borrar pide confirmar).
- «Editar zona» abre el mapa de siempre (toques verde, amarillo, rojo); «Listo» vuelve a la figura pequeña.
- **Gestos (iPhone/iPad):** dentro de la lesión, deslizar a la derecha sigue volviendo a Clínica, también empezando sobre la cabecera, la línea de tiempo o las anotaciones. No debe cambiar nada al deslizar sobre el formulario ni sobre el campo de fecha.
- Con la lesión abierta en iPad horizontal (≥1000 px) comprueba que la figura, el gráfico y los dos números caben sin cortarse.
- **Tarjeta del dolor elegible (04/12/2026, v-34):** en una lesión con medidas, pulsa el lápiz de la tarjeta de la izquierda (Dolor EVA) y elige una medida: debe verse en esa tarjeta, y la de la derecha no debe repetirla. Pulsa el de la derecha y elige «Dolor (EVA)»: las dos cambian de sitio. Vuelve a «Dolor (EVA)» / «Automática» y debe quedar como al principio. Otra lesión del mismo paciente no debe cambiar. Con el dedo, comprueba que el lápiz se pulsa bien en iPhone y que deslizar hacia la derecha en la lesión sigue volviendo a Clínica.
- **Pestaña Tests (04/12/2026, v-36):** en la ficha de un paciente, la última pestaña ahora se llama «Tests» y enseña una lista con «Salto». Tócalo: debe abrirse el analizador de siempre con «‹ Tests» arriba. Con el dedo: dentro del Salto, deslizar a la derecha vuelve a la lista de tests (y otra vez a la derecha, a Progreso); a la izquierda no hace nada. Comprueba que el vídeo elegido no se pierde al volver a la lista y abrir el Salto otra vez, y que los saltos guardados siguen ahí.
- **Laboratorio de la cámara para el pulso (04/12/2026, v-37; hay que hacerlo en el iPhone):** Tests → Frecuencia cardiaca → «Iniciar prueba» (permite la cámara). Cubre la cámara trasera y el flash con la yema del dedo. Anota: (1) ¿se enciende la luz del flash? (respóndelo con Sí/No en la pantalla); (2) los «Fotogramas/s medidos» (¿30 o 60?); (3) «Cambios de lente» tras 30 s (debe ser 0); (4) si «Dedo sobre la cámara» dice sí y si el gráfico muestra una onda con tu pulso; (5) si la imagen de la esquina se ve roja. Prueba también con la app instalada (PWA) y con Safari normal, y comprueba que al salir a la lista de tests o cambiar de pestaña **la luz se apaga**. Luego pulsa «Compartir señal (CSV)» y mándame el archivo por el chat (no se sube al repositorio). Si puedes, repite con la banda puesta y graba a la vez los intervalos R-R con HRV Logger o HeartPeace, y mándame también ese archivo.
