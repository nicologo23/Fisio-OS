# CLAUDE.md — Planificador de entrenamiento y fisioterapia

Instrucciones para Claude (y cualquier otro asistente) al trabajar en este repositorio.
Basado en la auditoría técnica del 24/11/2026. Si algo de aquí contradice el código, manda el código: avisa y corrige este archivo.

## Índice de documentación (léelo antes de tocar esa zona)
`CLAUDE.md` solo lleva **reglas, decisiones cerradas y el mapa básico**. El detalle de cada tema está en `docs/`. Antes de modificar una zona, lee su documento; al terminar, actualiza **ese documento** (no este archivo), salvo que cambie una regla o una decisión cerrada.
| Tema | Documento |
|---|---|
| Navegación, listado de Pacientes, ficha, Clínica, estilos visuales | `docs/pacientes-y-navegacion.md` |
| Pantalla de la lesión, estados Baja/En seguimiento/Alta, objetivos, anotaciones fijadas | `docs/lesiones.md` |
| Tests (Salto, Dinamometría, Frecuencia cardiaca), vínculo test ↔ lesión | `docs/tests-clinicos.md` |
| Informes (antes Grupos): portada, selector de pacientes, decisiones para los siguientes bloques | `docs/informes.md` |
| Progreso y edición de rutinas/planes ya asignados | `docs/progreso-y-asignadas.md` |
| Gestos de deslizar | `docs/gestos.md` |
| Biblioteca, editor de dibujo propio, traducción, ejercicios propios | `docs/biblioteca-y-dibujo.md` |
| Almacenamiento y sincronización (diseño completo / resumen operativo y decisiones sobre Google) | `docs/sincronizacion.md` · `docs/almacenamiento-y-sincronizacion.md` |
| Actualización de Ejercicio (bloques, circuito, favoritos, series, asignación, PDF): diseño de datos y plan de 6 PR; **calendario general y plantillas semanales (§20; correcciones del PR #76 en §20.11)** | `docs/ejercicio-diseno.md` |
| Lista de pruebas automáticas | `docs/pruebas.md` |
| Detalle de funciones por archivo JS | `docs/mapa-de-archivos.md` |
| Pruebas a mano en iPhone/iPad | `docs/guia-pruebas-manuales.md` |

## Decisiones cerradas: cosas que NO hacer
Una línea por decisión (el motivo y el detalle están en el documento indicado). Si algo aquí choca con una petición, avisar al usuario antes de seguir.
- **Datos reales de pacientes:** parar y volver a decidir (RGPD, Google, cifrado). → «Alcance» y `docs/sincronizacion.md`.
- **Repositorio público:** nunca subir datos reales ni copias `Planificador_copia_*.json`; sin claves ni IDs de Google en el código. → «Regla nº 1».
- **Forma de los datos:** solo con migración probada (una clave opcional nueva no la necesita). → «Regla nº 1» y «Modelo de datos».
- **Gestos de deslizar:** si un cambio puede afectarlos (sobre todo en las pestañas principales), comentarlo con el usuario ANTES y ajustarlo juntos. → `docs/gestos.md`.
- **Frecuencia cardiaca:** es BETA, no guarda nada y no enseña variabilidad hasta validarla con más personas. → `docs/tests-clinicos.md`.
- **Salto y Dinamometría:** no cambiar fórmulas existentes; sin baremos, semáforos ni diagnóstico; no inventar umbrales ni criterios clínicos; la asimetría solo en texto rojo (nunca tarjetas rojas ni alarmas). → `docs/tests-clinicos.md`.
- **Ratios agonista/antagonista:** el usuario los pedirá más adelante de forma específica; no implementarlos antes. → `docs/tests-clinicos.md`.
- **Bibliografía en pantalla (Salto):** no volver a añadirla sin que el usuario la pida. → `docs/tests-clinicos.md`.
- **Estado de una lesión:** lo decide el usuario; nunca se deduce del dolor, el tipo, la gravedad ni los tests. → `docs/lesiones.md`.
- **Objetivos terapéuticos:** no se crean solos ni predefinidos; completarlos todos no da el alta ni cambia el estado. → `docs/lesiones.md`.
- **Importar una copia sustituye todo a propósito** (avisa antes y se replica a los demás dispositivos): no «arreglarlo». → «Problemas conocidos».
- **Verificación de marca de Google:** abandonada; no volver a proponerla (salvo que el usuario compre un dominio propio). No pasar la app de Google a producción sin comprobarlo con el usuario. → `docs/almacenamiento-y-sincronizacion.md`.
- **Archivos `google…html` de la raíz:** no borrarlos ni cambiarlos. → tabla de «Archivos del repositorio».
- **Biblioteca:** no copiar ejercicios, textos ni imágenes de Wibbi ni de otras plataformas; los ejercicios propios se redactan y dibujan desde cero. → `docs/biblioteca-y-dibujo.md`.
- **Estilo Deportivo:** no volver a poner `text-transform:uppercase` en botones ni tarjetas. → `docs/pacientes-y-navegacion.md`.
- **Aparcado por el usuario:** carrusel del Resumen y «Ver historial». → `docs/pacientes-y-navegacion.md`.
- **Informes (bloques 1 a 5 y PDF hechos; el resto, por bloques):** la pestaña «Informes» (id interno `grp`) sustituye a «Grupos»; el motor `07d` es la única fuente de estadísticas de Informes; **gravedad = días acumulados en Baja** (no la duración del proceso); lesiones incluidas por fecha de inicio con duración completa; Individuales: constructor transitorio por paciente, sin apartado «Plan de actuación» (el usuario no quiere añadirlo de momento); Comparativas/Tests de Colectivos: un solo motor (`07i`); varios intentos el mismo día = mejor según Salto o media; **sin «mejor resultado del periodo»** en ninguna variable; procedencias juntas mostrando el origen; sin semáforos ni baremos; media colectiva temporal pendiente; no añadir paneles, gráficas ni PDFs ni cambiar criterios sin pedirlo; **PDF de Informes hecho (v-62)**: capa común `06b` + generadores `06c` + pantalla `07k`, sin tocar `06-pdf.js` ni ningún cálculo. **Revisión v-63**: Resumido (por defecto)/Detallado en el mismo generador, apartados con paginación semántica, gráfica solo con 2+ mediciones, tests en tablas por fechas, varios registros del mismo día siempre por separado (nunca elegir ni promediar), **sin unir variables por parecido de nombre**. **v-64**: el PDF se autoajusta (densidad con menos páginas y reparto del espacio sobrante entre gráficas, tarjetas y apartados; la letra nunca baja de 8 pt ni cambia dentro del documento). **v-65**: en el PDF individual la procedencia de los tests se identifica por el **id** de la lesión (una tabla, gráfica y cambio por procedencia; nunca variaciones ni líneas entre procedencias), las columnas de mediciones no se duplican y los tests sin resultados calculables se conservan («Sin resultados calculables» / «Error de cálculo»). → `docs/informes.md`.
- **Cada novedad de la app, a Informes (decisión del usuario, 18/12/2026):** al añadir o cambiar algo (datos nuevos de lesiones, pacientes, tests, ejercicio, objetivos…) comprobar siempre si debe entrar en Informes (motor `07d`, Individuales, Colectivos) y proponerlo o incluirlo, igual que se vigila el efecto sobre los gestos. → `docs/informes.md`.
- **Ejercicio (diseño del 21/12/2026, PR 0):** bloques = nombre libre + modo Secuencial/Circuito; el ejercicio **sigue guardando su valor real** y `p` marca lo personalizado (herencia viva del bloque); circuito: rondas = mayor `sets`, el que tiene menos no aparece en las rondas sobrantes; variar serie a serie (`ser`) es opcional y nunca por defecto; favoritos = un registro por ejercicio (sincronizado), recientes calculados (no se guardan); sin registro de lo ejecutado. Solo claves opcionales (sin migración). **PR 3 (21/12/2026):** los bloques guardados son **plantillas (copia profunda), no referencias vivas**; deshacer actúa solo sobre la última operación concreta y se invalida si ya no es seguro (nunca restaura una copia antigua del estado); el resumen es una sola línea de prescripción (ejercicios · bloques · series), **sin reparto por grupo**, sin valoraciones y sin duración estimada; la edición conjunta solo cambia los campos rellenados y cancelar la hoja descarta lo escrito (conserva la selección); duplicar una rutina da **ids nuevos a sus bloques** (`blFirma` los incluye). → `docs/ejercicio-diseno.md` §14.
- **Prescripción avanzada (PR 4, 21/12/2026):** modalidad por ejercicio (`mod`, solo si ≠ la de por defecto; `dist` nuevo); la carga sigue siendo el texto `load` en forma canónica («60 kg», «2 × 20 kg», «75 % RM», «50 % PC», «PC», «Goma roja»), sin libras ni calorías; implementos solo con «N × V kg» y carga total N × V; RPE/RIR/tempo opcionales, independientes y sin heredar del bloque; con `ser` **cada serie es la fuente de sus valores** y `sets` es siempre propio (un cambio general del bloque no pisa lo personalizado); edición conjunta = todas las series; Progreso = carga máxima por sesión + repeticiones de esa carga, sin volumen ni medias; **texto solo con lo que tiene información** (un único formateador). → `docs/ejercicio-diseno.md` §15.
- **Entrenamiento del paciente (PR 5A, 21/12/2026; interfaz rediseñada en la v-79):** una **sesión** es una rutina asignada (`plans`) o un día de un plan semanal (`weeks[].days[]`), leídas SIEMPRE con `entSesiones` (ids `p:`/`w:`; ninguna otra lectura cronológica); las sesiones nuevas son rutinas asignadas con claves opcionales `o` (orden en el día) y `cre`; **sin migración ni datos duplicados**; los **planes semanales ya existentes** (`weeks[]`) se siguen leyendo y editando como siempre, pero **desde el 5B (v-82) asignar una plantilla semanal crea sesiones sueltas con fecha** (ver el punto «Calendario general y plantillas»). **Interfaz:** la pestaña Ejercicio de la ficha es un **calendario horizontal de cinco días** (la fecha elegida siempre en el centro, navegación continua día a día —no por semanas—) con el contenido de **solo esa fecha** debajo; vista mensual desplegable (cerrada por defecto); puntos de sesiones 0/1/2/3 como máximo y **sin colores de cumplimiento**; el calendario usa el **color de acento de Ajustes** (decisión del usuario, 21/12/2026), nunca un color propio; una sola sesión en el día = abierta, varias = cerradas. «Añadir sesión» y cualquier «Nueva rutina» de la ficha abren **directamente el editor general de Rutinas** con paciente y fecha (`SES`: el borrador no está en `st.routines`; cancelar no crea ni cambia nada; «guardar también como plantilla» desactivado por defecto). Deslizar en la tira se aísla con **`data-noswipe`**: `11b-gestos.js` **no se toca**. El calendario es un **componente reutilizable** (`04m-calendario.js`, `calUso`) pensado para el calendario general del 5B. Progreso e Informes usan la **fecha real** de cada sesión y **excluyen las posteriores a hoy**. → `docs/ejercicio-diseno.md` §16 y §17.
- **Entrenamiento: toda asignación es individual (decisión del usuario, 21/12/2026):** cada sesión se asigna a **un solo paciente**. Fuera de la hoja de ruta (no volver a proponerlo): asignar a varios pacientes a la vez, asignar a grupos, prescripciones compartidas entre pacientes y agrupar entrenamientos por rutina para modificarlos en bloque. Los grupos se mantienen en el resto de la app (Informes). Organización futura: **Biblioteca** (ejercicios) · **Rutinas** (rutinas y plantillas semanales) · **Calendario** (planificación general; el 5B —hecho en la v-82— sustituyó la pestaña Semana, cada entrenamiento sigue siendo individual) · **Ficha › Ejercicio** (planificación individual). → `docs/ejercicio-diseno.md` §17.
- **Anotaciones del calendario (21/12/2026, v-79):** una anotación de texto plano por paciente y fecha (`client.notasdia[]` = `{id,date,text}`; registro propio `notadia` con id `nd-<paciente>-<fecha>`; máx. 600 caracteres). **No son sesiones**: no cuentan en los puntos, ni en Progreso, ni en la evolución de una lesión, ni en Informes ni en ningún PDF; son independientes de las rutinas. **Anotación sin guardar (PR #74, v-81, 21/12/2026):** una anotación con cambios **nunca se pierde en silencio** (añadir/guardar/cancelar una sesión, editar una sesión, salir de la ficha y volver, cambiar de pestaña o de paciente, una sincronización): el borrador vive en memoria **por id de paciente** (no por objeto) y solo se pregunta al cambiar de **fecha** con cambios; no se ponen preguntas en la navegación entre pestañas (los gestos ensayan la pantalla vecina pulsando copias de los botones). **El calendario es fijo siempre**, también al escribir; solo se suelta al **editar una sesión** (`bloqueado`) —y, por falta de sitio, en iPhone en horizontal mientras se escribe—; no volver a añadir `suelta`/`.nofija`. Con el teclado: reserva de espacio al final y `entNotaVisible` (corrige lo justo). → `docs/ejercicio-diseno.md` §17 y §19.
- **Calendario general y plantillas semanales (PR 5B, 21/12/2026, v-82):** la pestaña **Semana desaparece**; en su sitio, en «Más», está el **Calendario** (`cal`; el mismo componente de cinco días de la ficha, `04m-calendario.js` **sin tocar**, con fecha y filtros propios en memoria `CG`, que **no se guardan ni se sincronizan**). Los **puntos** suman las sesiones de los pacientes visibles (máx. 3, sin colores de cumplimiento) y responden a los filtros; el contenido es **solo el de la fecha elegida**, agrupado por paciente; una sola sesión en todo el día = abierta, varias = cerradas; el nombre del paciente abre su ficha y **solo «‹ Calendario» vuelve** (deslizar atrás dentro de la ficha sigue yendo a Pacientes: **gestos sin cambios, `11b-gestos.js` no se toca**). **Toda asignación sigue siendo individual:** los **grupos solo son un filtro visual** del calendario (nunca asignan). «Añadir sesión» abre el editor general de Rutinas con paciente y fecha (sin plantilla por defecto; cancelar no crea nada). **Anotaciones:** las de paciente son las de su ficha (`notasdia`, sin duplicar); las **generales** son nuevas (`st.notasgen`, una por fecha, 600 caracteres, registro `notagen`) y, como todas, **no entran** en ficha, Progreso, Informes ni PDF; misma protección de borradores que en la ficha. **Rutinas** pasa a tener «**Mis rutinas | Plantillas semanales**» (Mis rutinas intacta). **Plantilla semanal** (`st.plsem`, registro `plantillasem`): nombre + lunes a domingo con **varias sesiones por día**; cada sesión es una **copia por valor** (no enlazada con Mis rutinas); **asignar** (a **un** paciente, con fecha de inicio y vista previa) crea sesiones **sueltas con fecha** (`client.plans`), independientes de la plantilla, **nunca sobrescribe** y solo pide confirmar si ya existe una idéntica; los planes semanales ya asignados no se tocan. La **semana de trabajo antigua** (`st.week`) **no se borra ni se modifica nunca**: `semanaMigra` la recupera **una vez** como «Mi semana (recuperada)» (id fijo `wt-legado`, contenido determinista, marcador `st.semMig`; idempotente, sin conflictos entre dispositivos, no reaparece si se borra, copias antiguas compatibles). **Hoy › «Plan de hoy»** muestra las sesiones de hoy de cada paciente. Fuera de alcance (no hacer sin pedirlo): repetición automática, edición conjunta, progresiones, copiar o mover sesiones entre fechas, vínculo con lesiones, rediseño de PDF, registro de lo ejecutado y asignar a varios pacientes o grupos. Clase CSS del contenedor de plantillas: `.plsw` (no `.pls`). → `docs/ejercicio-diseno.md` §20.
- **Borradores y asignaciones pendientes (PR #76, 22/12/2026, v-83):** el borrador de una sesión asignada (`aed`) **guarda a su paciente propietario** (`aed.cid`; las sesiones de plantilla usan `aed.tpl`) y se lee y se guarda SIEMPRE por él, **nunca por el paciente seleccionado (`st.cc`)**; antes de abrir otra edición se pregunta (`aeLibera`) **sin tocar nada** (cancelar = todo igual: paciente, borrador, valores, calendario). La anotación individual del calendario general **no se sustituye** con texto sin guardar (`cgNlAbre`); la general y las individuales son borradores **independientes**. **Asignar o duplicar una plantilla** con cambios pendientes en una de sus sesiones pregunta, valida y guarda antes (`plsPendiente`), y lo que se asigna es exactamente lo que enseñó la vista previa (`plsFirma`/`data-sig`). Los diálogos son los nativos (`confirm()`); **ninguna pregunta en `tab`, `selc` ni `pback`** y `11b-gestos.js` sin tocar. Sin claves de datos nuevas. → `docs/ejercicio-diseno.md` §20.11.
- **Marca/identidad visual:** aplazada; no proponerla sin que la pida. → «Cómo trabajar con el usuario».

## Qué es
- App web original (inspirada en Harbiz, no una copia) para **planificar entrenamientos** y **seguir tratamientos de fisioterapia** de deportistas.
- Usuario: un único fisioterapeuta/preparador que trabaja solo, en **iPhone y iPad** (Safari, instalada como PWA). Interfaz y textos en **español**; los nombres de ejercicios pueden quedar en inglés.
- Sin servidor propio. Los datos viven **en el navegador de cada dispositivo** (IndexedDB, base de datos `fisio-os`) y, si el usuario lo activa, se sincronizan entre dispositivos a través de la carpeta oculta de **su** Google Drive (ver "Almacenamiento y sincronización" y `docs/sincronizacion.md`). La app funciona igual sin conexión y sin Google.

## Alcance: uso personal, un solo usuario, datos ficticios (decisión del usuario, 25/11/2026)
- Fisio-OS es de **uso exclusivamente personal y de un único usuario**. Se usan **siempre datos ficticios** (apodos inventados), nunca datos clínicos ni personales de pacientes reales. Por tanto **no** se desarrolla documentación de protección de datos de pacientes (RGPD), ni cifrado propio extra, ni cuentas profesionales: se usa la cuenta gratuita de Google del usuario y el cifrado de Google + HTTPS. La política de privacidad se queda en el mínimo que exige Google (`privacidad.html`).
- **Si algún día se quisieran usar datos reales de pacientes, hay que parar y volver a decidir** (RGPD de datos de salud, contratos con Google, cifrado, acuerdos de tratamiento, copia de seguridad). Está resumido en `docs/sincronizacion.md`, apartado "Si algún día hubiera datos reales".
- Como los datos son ficticios, cambiar el modelo de datos es barato, pero **ahora hay sincronización**: cualquier cambio de la forma de los registros necesita migración probada en todos los dispositivos (ver regla nº 1).

## Regla nº 1: los datos del usuario son lo más valioso (obligatoria; con la sincronización también cuenta aunque sean ficticios)
- Nunca cambiar la forma de `st`, los registros de IndexedDB (`js/00-datos.js`) ni las claves de localStorage (`plan_ui`, `plan_bk`, `plan_v1` antigua) sin una migración que conserve los datos existentes y sin probarla.
- Cualquier cambio que borre, sobrescriba o importe datos debe pedir confirmación al usuario y ser reversible o ir precedido de una copia.
- **Este repositorio es público.** No subir nunca datos reales de deportistas o pacientes, ni copias de seguridad (`Planificador_copia_*.json`). Las pruebas usan datos ficticios (`tests/demo.js`).
- No añadir claves API, credenciales ni servicios externos sin hablarlo antes. El único servicio externo es Google (inicio de sesión + carpeta oculta de Drive del propio usuario), sin ninguna clave ni ID en el código.

## Archivos del repositorio (raíz = lo que se publica en GitHub Pages)
No hay paso de compilación: lo que está en el repositorio es lo que se publica y lo que se edita.
| Archivo | Para qué sirve |
|---|---|
| `index.html` | Solo la estructura de la página (cabecera, contenedores) y la carga de los demás archivos. |
| `css/app.css` | Todos los estilos (3 estilos visuales, claro/oscuro, iPhone/iPad/ordenador). |
| `datos/pdf-recursos.js` | Fuente Inter (subconjunto, base64) e icono para los PDF de Informes. Licencia de Inter: SIL OFL 1.1. No editar a mano |
| `datos/ejercicios.js` | Biblioteca `LIB`: 911 ejercicios en una sola línea (~710 KB; fila = `[id,nombre,grupo,función,equipo,[acción,articulación],músculos,instrucciones,imágenes,etiquetas,nombreInglés?]`). **No abrir entero**: leerlo por trozos o con búsquedas. Cambia rara vez. |
| `js/00-datos.js` | **Capa de datos**: `Datos` (IndexedDB, registros sincronizables) y `uid()`. Ver abajo. |
| `js/01-base.js` … `js/14-inicio.js` | Toda la lógica, dividida por temas y numerada **en orden de carga** (ver tabla de abajo). Primera línea de cada archivo: qué contiene. |
| `sw.js` | Service worker: caché primero, precarga los archivos de `FILES` y activa la nueva versión al instante. |
| `manifest.webmanifest`, `icon-*.png` | Instalación como PWA. |
| `googlee66ed85ab908e76c.html` | Verificación de propiedad de la página en Google Search Console (la pide la verificación de marca de Google). **No borrar ni cambiar.** |
| `googleddba0880507b136f.html` | Segunda verificación de propiedad en Search Console (añadida 26/11/2026 por si la primera se hizo con otra cuenta de Google). **No borrar ni cambiar** (ni tampoco la anterior) hasta que el usuario confirme con qué cuenta quedó verificada. |
| `jspdf.umd.min.js` | jsPDF 4.2.1 en local (PDFs sin internet). |
| `tests/`, `package.json` | Pruebas automáticas (ver abajo). `node_modules/` no se sube. |

Orden de carga (scripts clásicos, sin módulos; comparten el ámbito global, así que una función de un archivo se puede usar desde otro): `jspdf` → `datos/ejercicios.js` → `js/00…14`. El orden está en `index.html` y la precarga en `sw.js`.

| Archivo | Contenido (versión compacta; el detalle completo está en `docs/mapa-de-archivos.md`) |
|---|---|
| `01-base.js` | Constantes, estado `st` (vacío al cargar el script), `save()` (→ `Datos.programar`), `all()/byId()`, utilidades (`$`, `esc`, `flash`), `APPV` |
| `01b-estados.js` | **Estados de las lesiones** (`LES_E`, `lesId/lesE/lesNombre/lesColor/lesAbierta`), historial (`lesIni`, `lesCambia`, `lesFecha`) y duraciones (`lesDur`). Ver `docs/lesiones.md` |
| `02-dibujos.js` | Figuras de palitos: posturas `PO/PF`, reglas `AR/SR/FIX`, `frame`, `pic` |
| `03-biblioteca.js` | Filtros, editor de ejercicio, `lib()`, `list()`, tarjeta `card` |
| `03b-dibujo.js` | **Editor de dibujo propio** (lateral y frontal): `dz`, `dzAbre`, `dzJ`/`dzJF`, `pzIK`, objetos `pzo`. Ver `docs/biblioteca-y-dibujo.md` |
| `03c-favoritos.js` | **Favoritos** (PR 2 de «Ejercicio»): `st.fav` (lista de ids; un registro `favorito` por ejercicio en la capa de datos), `favEs/favPon/favLista/favQuita/favBtn/favAccion`, filtro `ffav` de la Biblioteca |
| `04-planificacion.js` | Pacientes (`cli`), rutinas (`rut`, arrastrando el bloque o el asa para reordenar ejercicios; con el selector «Mis rutinas \| Plantillas semanales»), `weekCard` (planes semanales asignados), `addToR`. La antigua pestaña Semana se retiró en la v-82 |
| `04b-edicion.js` | **Edición de rutinas y planes ya asignados**: `aed` (borrador; lleva su paciente propietario `aed.cid`), `aeCli`/`aeObj`, `aeLibera` (preguntar antes de abrir otra edición), `aeGuardaTpl`, `aeHTML`, `aeAccion`, `aeInput`. Reutiliza el editor de bloques (04d) |
| `04c-bloques.js` | **Bloques de ejercicios** (lógica pura, sin HTML): `BL_CAMPOS`, `blEfectivo`, `blNums`, `blSecciones`, `blAnade/blMueve/blPaso/blReordena`, `blFijaGeneral`, `blEdita`, `blCopia/blAsigna/blFirma` (TODA copia o asignación de ejercicios pasa por `blCopia`), `blNormaliza/blNormalizaTodo`. Ver `docs/ejercicio-diseno.md` |
| `04d-bloques-editor.js` | **Editor compacto de bloques y ejercicios** (rutinas y lo asignado): `blEditorHTML`, `blLectura`, `blAccion` (acciones `bl…`), `blInput` (campos `data-bl`), destino de la Biblioteca (`blDest`) |
| `04e-selector.js` | **Selector integrado de ejercicios** (rutinas y edición de lo asignado): estado `SX`, `sxAbre/sxPanel/sxAccion/sxInput`, accesos rápidos Todos · Favoritos · Recientes · Propios · Este paciente, selección múltiple, recientes calculados (`exUsos`) |
| `04f-bloques-guardados.js` | **Bloques guardados** (PR 3 de «Ejercicio»): plantillas `st.bq` (un registro `bloqueguardado` por plantilla), hoja «Añadir bloque guardado»: `bgGuarda/bgAnade/bgAccion/bgPanel` |
| `04g-edicion-rapida.js` | **Edición rápida** (PR 3): duplicar ejercicio/bloque/rutina (`erDup…`) y edición conjunta con modo de selección (`ER`, `erAplica`, `erAccion`, `erInput`) |
| `04h-deshacer.js` | **Deshacer eliminaciones** del editor (PR 3): `udQuitaItem/udQuitaBloque/udDeshace`, aviso `#udbar` |
| `04j-prescripcion.js` | **Prescripción avanzada** (PR 4 de «Ejercicio»): modalidades (reps/tiempo/distancia), carga con unidad e implementos, series personalizadas `ser`, formateador único de texto (`pscPartes`, `pscLinea`). Ver `docs/ejercicio-diseno.md` §15 |
| `04k-prescripcion-editor.js` | **Editor de la prescripción** (PR 4): dosis y carga con unidad, series, «Más opciones»; acciones `psc…` |
| `04l-entrenamiento.js` | **Entrenamiento del paciente** (PR 5A, datos puros): `entSesiones` (lectura cronológica ÚNICA de rutinas asignadas y días de planes semanales, ids `p:`/`w:`), `entSemana`, `entCrea`, `entQuita`, `entMueve` y las **anotaciones por fecha** (`entNota`, `entNotaPon`, `entNotaQuita`, `entCuentas`). Ver `docs/ejercicio-diseno.md` §16–§17 |
| `04m-calendario.js` | **Calendario de cinco días** (v-79, componente reutilizable; no sabe nada de pacientes): `calUso` (cada pantalla se registra con su estado y sus datos por fecha), `calHTML`, `calAccion`, vista mensual, deslizar con `data-noswipe` (no toca `11b-gestos.js`). Ver `docs/ejercicio-diseno.md` §17 |
| `04n-entrenamiento-ui.js` | **Pestaña Ejercicio de la ficha** (PR 5A + rediseño v-79): `entHTML` (calendario + contenido de la fecha elegida), sesiones plegables, anotaciones (borrador sin guardar conservado, teclado al escribir: v-81), estado `ENT` (por id de paciente), modo «nueva sesión» del editor de Rutinas (`SES`; `cur()` devuelve su borrador), `entAccion`/`entInput`, `entSpecSemana` |
| `04o-plantillas-semanales.js` | **Plantillas semanales** (PR 5B, datos puros): `plsLista`, `plsCrea`, `plsRenombra`, `plsDuplica`, `plsBorra`, `plsAnade`, `plsQuita`, `plsMueve`, `plsMueveDia`, `plsPlan` (vista previa de asignar), `plsAsigna`, `plsDesdePlan` y `semanaMigra` (recupera `st.week`, idempotente). Ver `docs/ejercicio-diseno.md` §20 |
| `04p-plantillas-ui.js` | **Rutinas › Plantillas semanales** (PR 5B): estado `RUTS`/`PLU`, selector `rutSel`/`rutMis`, biblioteca y editor de plantillas, asignar con vista previa (`plsHTML`, `plsAccion`, `plsInput`, `plsEdita` = sesión de plantilla en el editor de asignadas `aed.tpl`; `plsPendiente` = guardar antes de asignar/duplicar) |
| `04q-calendario-general.js` | **Calendario general** (PR 5B, pestaña `cal`): estado `CG`, filtros (`cgFiltros`, `cgVisibles`), anotaciones generales (`cgNota…`), `cgCuentas`/`cgDia` (lecturas por rango y por fecha), `cgPantalla`/`cgDiaHTML`, navegación (`cgVuelve`, `cgFicha`, `cgNueva`, `cgEditar`), `cgNlAbre` (abrir la anotación de otro paciente protegiendo la pendiente) y `cgAccion`/`cgInput`; usa `calUso('gen', …)` |
| `04i-resumen.js` | **Resumen informativo** de la rutina (PR 3): `rsmCalcula`, `rsmHTML` |
| `05-fisioterapia.js` | Gestión de **una lesión** (`fdet(f,c)`), formulario «Nueva lesión», mapa corporal (`ZN`, `bodyChart`), severidad (`sev`), anotaciones, fijadas y cronología. Ver `docs/lesiones.md` |
| `05b-progreso.js` | Pestaña **Progreso** (solo lee datos): `prCarga`, `prVars`, `prPuntos`, `prSVG`, `prTabla`. Ver `docs/progreso-y-asignadas.md` |
| `05c-salto.js` | Test **Salto** (vídeo fotograma a fotograma): `paSalto`, `sj`, `sjRes`, `sjSesiones`, `sjAccion`. Ver `docs/tests-clinicos.md` |
| `05d-pulso.js` | Test **Frecuencia cardiaca** (BETA; no guarda nada): laboratorio de la cámara, banda Bluetooth y «Medir pulso» |
| `05e-pulso-calculo.js` | Cálculo del pulso (funciones puras, sin DOM ni datos): `ppgBanda`, `ppgPicos`, `ppgEspectro`, `ppgAnaliza`, `ppgDecide` |
| `05f-dinamometria.js` | Test **Dinamometría**: cálculos puros `dmN/dmRel/dmAsim`, pantalla `paDinamo`, `dmAccion`, `dmVariables` |
| `05g-tests.js` | **Registro común de tests** (`TESTREG`: un test nuevo se da de alta UNA vez) y vínculo test ↔ lesión (`tsVariables`, `tsDeLesion`) |
| `05h-objetivos.js` | **Objetivos terapéuticos** opcionales de una lesión: `objLista`, `objCard`, `fObjetivo`, `objAccion` |
| `05i-mediciones.js` | **Mediciones de las anotaciones**: tipos (ROM, Fuerza, EVA, Perímetro), formato, validación y **opciones rápidas** (repetir una medición ya usada en la misma lesión): `MEAS_T`, `measVal`, `mqLista`, `mqHTML`, `mqAccion` |
| `06-pdf.js` | `buildPDF`, `buildGroupPDF`, `pdfSave` y compartir/descargar (rutinas, planes y Gestionar grupos: **no tocar** al trabajar en los PDF de Informes) |
| `06b-pdf-informes.js` | **PDF de Informes**: capa de presentación común (`PDFI`, `pdfiRender`), sin cálculos |
| `06c-pdf-informes-doc.js` | **PDF de Informes**: generadores (resultados de los motores → modelo de documento por apartados) |
| `07-grupos.js` | `grpReport` (cálculo), `grpView`, `grp()` (hoy dentro de «Informes › Gestionar grupos») |
| `07b-informes-base.js` | **Informes**: funciones puras de selección de pacientes, actividad, periodo y agrupación (`infSeleccion`, `infAgrupa`…). Ver `docs/informes.md` |
| `07c-informes.js` | **Informes**: estado transitorio `INF`, portada de 4 tarjetas, pantallas internas, `infAccion`, `infInput` |
| `07d-informes-motor.js` | **Informes**: motor de estadísticas clínicas (puro, sin HTML): `inmResultados`, `inmCalcula`. Ver `docs/informes.md` |
| `07e-informes-ui.js` | **Informes**: componentes visuales puros (barras, KPIs, columnas SVG, tablas ordenables, plegables…). Ver `docs/informes.md` |
| `07g-informes-ind-datos.js` | **Informes**: constructor de Individuales, datos puros y registro de apartados `INFI_SEC` (`infiInforme`: representación estructurada). Ver `docs/informes.md` |
| `07h-informes-ind-ui.js` | **Informes**: constructor de Individuales, configuración y vista previa (`infiPantalla`, `INFI_VISTA`, `infiAccion`) |
| `07i-comparativas-motor.js` | **Informes**: motor de Comparativas (puro, sin HTML): `CMT_REG` (registro ampliable de variables comparables), `cmtDatos`, `cmtComparacion`, `cmtEvolucion`. Ver `docs/informes.md` |
| `07j-comparativas-ui.js` | **Informes**: pantalla de Comparativas y pestaña Tests de Colectivos (mismo motor): `cmtPantalla`, `cmtColHTML`, `cmtAccion` |
| `07k-informes-exportar.js` | **Informes**: pantalla «Exportar PDF» (`infxPantalla`, `infxAccion`, estado `INF.exp`) |
| `07f-informes-colectivos.js` | **Informes**: panel de Colectivos con 4 pestañas (Resumen · Lesiones · Duración · Tests). Ver `docs/informes.md` |
| `08-aspecto.js` | `ui`, `applyUI`, iconos, **navegación** (`TABS`, `NAV_*`, `nav()`, `estadoPintar()`, panel «Más»), ajustes de aspecto |
| `09-hoy.js` | Pantalla Hoy |
| `10-copias.js` | Copias de seguridad, aviso de 14 días, pantalla Datos |
| `11-eventos.js` | `V`, `render()`, listeners `click/input/change` (acciones `data-a`) |
| `11b-gestos.js` | **Gestos de deslizar**: `gsEsArrastre`, `gsOrigenOk`, `gsAccion`, `gsVecinoDOM`, `gsSoltar`. Ver `docs/gestos.md` |
| `12-sync.js` | **Motor de sincronización** (`Sync`, no depende de Google): ciclo bajar → mezclar → subir |
| `13-drive.js` | **Proveedor Google Drive** (`Drive`): inicio de sesión y `appDataFolder`; otro proveedor = misma interfaz (`docs/sincronizacion.md`) |
| `14-inicio.js` | Arranque **asíncrono**: `Datos.iniciar()` → `Object.assign(st,…)` → `fixCases()` → `render()` → `Sync.iniciar()` |

**Al añadir un archivo JS**: añadirlo a `index.html` (en su sitio del orden) y a `FILES` de `sw.js`. Las sentencias que se ejecutan al cargar (p. ej. `fixCases()`, `ZN.forEach`, `Object.assign(PO,…)`) dependen del orden; las funciones y constantes que solo se usan dentro de funciones pueden estar en cualquier archivo anterior a `14-inicio.js`.

## Arquitectura (resumen; buscar por nombre, los números de línea cambian)
- JavaScript sin framework, sin módulos ni compilación (`js/*.js`). Vistas = funciones que devuelven HTML en plantillas y se pintan con `innerHTML`.
- `render()` → `V[tab]()`; pestañas: `hoy, lib, rut, cal, cli, grp (Informes), dat` (desde 29/11/2026, v-25, **no existe la pestaña `fis`**; desde 21/12/2026, v-82, **tampoco `sem`**: la sustituye el Calendario `cal`).
- Estado global `st` en memoria (la interfaz lo modifica directamente y llama a `save()`). `save()` no escribe a mano: avisa a `Datos`, que a los 150 ms compara `st` con lo ya guardado y escribe **solo los registros que cambiaron**. Preferencias visuales en `ui` (`plan_ui`), aplicadas con `applyUI()` (atributos `data-style` y `data-mode` en `<html>`).
- Eventos: 3 listeners delegados (`click`, `input`, `change`). Cada botón lleva `data-a="acción"`; el manejador central (`11-eventos.js`) es una cadena larga de `else if(a=='…')` (unas 100 ramas; las plantillas generan unas 160 acciones distintas). Las funciones más recientes tienen su propio gestor de acciones y de campos en su archivo (`sjAccion`, `dmAccion`, `objAccion`, `aeAccion`, `ppgAccion`, `tsInput`, `fedInput`…): **una función nueva debe llevar el suyo y no crecer el central**.
- Biblioteca: `LIB` (911 ejercicios: 876 de free-exercise-db + 35 propios en español: `s0`–`s34`), `all()`, `byId()`, personalizados en `st.custom`, ediciones en `st.ov`.
- Ilustraciones: dibujos SVG de figura de palitos generados por código (`PO`, `PF`, `AR`, `pic`…), animados con CSS.
- Fisioterapia: `ZN` (52 zonas del cuerpo), `bodyChart(f)`, `sev()`/`sevLevel()` (gravedad por días de baja), `grpReport(g)` (informe de grupo).
- PDFs: `buildPDF`, `buildGroupPDF`, `pdfSave` (en iOS usa la hoja de compartir; si no, descarga).
- Copias: `expFile` / `exp` (exportar `st` como JSON), `imp` y `#impf` (importar: sustituye todo, lo que falte queda como lápida; ambos avisan con `confirm()` antes: textos `CONF_EXP` / `CONF_IMP`), aviso a los 14 días (`bkEstado`, se muestra en el área de estado de la navegación).
- Avisos fijos en rojo `#saveerr` (`avisoGuardado`, en `10-copias.js`): fallo al guardar (desaparece al guardar bien) o datos dañados/antiguos ilegibles (permanece).
- El detalle de cada tema (navegación, ficha, lesiones, tests, gestos, biblioteca…) está en `docs/`; ver el índice del principio.

## Modelo de datos (`st`)
```
st = { custom:[], routines:[{id,name,items:[{e,sets,reps,hold,rest,load,note}]}],
       week:{0..6:routineId}, active, ov:{}, groups:[{id,name,members:[clientId]}], gsel, cc, fcase,
       clients:[{ id,name,notes, plans:[{id,date,name,note,items}], weeks:[{id,date,start?,name,note,days}],
                  cases:[{ id,name,status:'Activa'|'Seguimiento'|'Alta',estados?:[{id,de,a,t}],opened,closed,dx,type,act,contact,moment,zones:[zoneId],zlv?:{zoneId:1|2|3},objs?:[{id,t,f?}],kpi1?:'tipo|movimiento|lado|unidad',kpi?:'tipo|movimiento|lado|unidad'|'@dolor',
                           entries:[{id,n,date,type,text,pain,meas:[{k,l,s,v,u}],pin?:true}] }] }] }
```
`notasdia` (opcional, v-79): anotaciones del calendario de la ficha, `[{id:'nd-<paciente>-<fecha>',date,text}]` (una por paciente y fecha; registro propio `notadia` en la capa de datos; clave opcional: sin migración, probada en `tests/calendario.js`).

`plsem` (opcional, v-82, PR 5B): plantillas semanales, `[{id:'wt-…',name,note?,cre,days:[{ses:[{id:'ts-…',name,note?,items,blocks?}]}×7]}]` (lunes a domingo; varias sesiones por día; cada sesión es una **copia por valor**; registro propio `plantillasem`). `notasgen` (opcional, v-82): anotaciones **generales** del calendario, `[{id:'ng-<fecha>',date,text}]` (una por fecha, sin paciente; registro `notagen`). `semMig` (v-82): marcador de que la semana antigua ya se recuperó como plantilla (vive en `ajuste/resto`). `st.week` se conserva tal cual (solo se lee para esa recuperación). Claves opcionales: sin migración de lo existente (probado en `tests/plantillas.js` y `tests/plantillas-sync.js`).

`weeks[].start` (opcional, añadido 26/11/2026, v-20): fecha de inicio de la semana ('YYYY-MM-DD'; al asignar se propone el lunes de la semana local). `date` sigue siendo la fecha de **asignación**. Si falta (planes antiguos) se **deduce** (`wkInicio`: lunes de la semana de `date`) sin escribirla en el registro; el día *i* del plan (0 = primer día) cae en `start + i` (`wkDia`). Clave opcional: sin migración (probado en `tests/asignadas.js`).

En la pantalla se les llama **Pacientes** (decisión del usuario, 25/11/2026; en el código siguen siendo `clients`/`cli`). Los saltos (`saltos`, opcional, ver «Salto») cuelgan del paciente igual que las lesiones; las lesiones (`cases`) cuelgan del paciente; los grupos solo guardan ids de pacientes. No hay registro de entrenamientos **ejecutados** (solo planificados) ni exposición en horas (decisión del usuario).

## Almacenamiento y sincronización
Documento completo (arquitectura, decisiones, condiciones de Google, limitaciones): **`docs/sincronizacion.md`**. Guía de pruebas a mano: **`docs/guia-pruebas-manuales.md`**. Resumen:
- **Resumen:** IndexedDB `fisio-os` es la fuente de verdad local (`js/00-datos.js`); la nube es una carpeta oculta de **su** Google Drive (`appDataFolder`, único permiso `drive.appdata`). Cada dispositivo escribe **solo su archivo** y lee los de los demás; nunca dos escriben el mismo.
- Versiones por registro (`vv`) y conflictos conservados y restaurables; borrar = lápida; las selecciones de pantalla de cada dispositivo no se sincronizan. El **ID de cliente de Google no está en el código** (se pega en Datos y vive en `localStorage`). Detalle y decisiones: `docs/almacenamiento-y-sincronizacion.md`.

## Problemas conocidos (no arreglar de pasada: pedir confirmación)
Detalle y gravedad en la auditoría (sección 13). Los más importantes:
- (Resueltos con la capa de datos: fallo de escritura silencioso y sobrescritura de datos corruptos; ahora hay aviso rojo y los registros dañados se conservan.)
- (Resuelto 25/11/2026, decisión del usuario: **importar sustituye todo a propósito**, avisa antes y la sustitución se replica a los demás dispositivos; **exportar** incluye todos los datos y también avisa.)
- El botón "Cambiar tema" escribe `data-theme`, que ningún CSS lee: no hace nada (regresión del rediseño).
- (Resuelto 26/11/2026, a petición del usuario: `today()` usa la hora local del dispositivo; prueba en `tests/fecha.js`.)
- (Resuelto 04/12/2026, a petición del usuario, v-33: **editar una anotación** permite cambiar fecha, tipo, EVA, texto y medidas —cambiar, añadir y quitar—; ver «Pantalla de la lesión».) **Desde v-35 crear y editar una anotación comparten la misma validación** (`anotValida` en `05-fisioterapia.js`: EVA 0–10, medidas completas y EVA de medida 0–10, y al menos texto, medida o dolor; una medida a medias en el formulario de crear avisa en vez de descartarse en silencio).
- Borrar una rutina deja su id huérfano en `st.week` (que desde la v-82 solo se usa para recuperarla como plantilla); borrar un paciente lo deja en `members` de los grupos (el informe lo ignora).
- Todo comparte el ámbito global (nombres de variables y funciones): al añadir algo, comprobar que el nombre no existe ya (`grep`). Cambios pequeños y probados.

## Pruebas
- `npm install` (una vez) y `npm test`. Usan jsdom y `fake-indexeddb` con datos ficticios; salen con código distinto de 0 si algo falla.
- **CI:** `.github/workflows/pruebas.yml` ejecuta `npm test` en cada Pull Request y en cada cambio de `main` (marca verde o roja antes de fusionar; por ahora no es obligatoria). `tests/gestos-fugas.js` vigila que las vistas previas de los gestos no dejen variables cambiadas.
- Lista de lo que cubre cada archivo de `tests/`: `docs/pruebas.md` (añadir ahí una línea al crear una prueba).
- Los "CONOCIDO" que imprime no fallan la suite; cuando se arregle uno aparecerá como "RESUELTO": actualizar la lista de arriba.
- **No cubren**: aspecto visual, iPhone/iPad reales, instalación PWA, actualización del service worker, compartir PDF, rendimiento. Eso se prueba a mano (lista de comprobaciones en la auditoría, sección 15-H).
- Al añadir una función nueva, añadir su prueba. Probar con `APP_FILE=otro.html npm test` si se trabaja con otro archivo.

## Cómo trabajar con el usuario
- Si hay dudas sobre si modificar algo, **preguntar antes** y cambiar después de su respuesta.
- Estadísticas descriptivas sin nombres, salvo que haga falta. Él anonimiza los nombres de deportistas.
- Prioridad: conservar y mejorar lo que ya funciona; nada de reescribir todo sin justificación técnica.
- La marca/identidad visual está aplazada: no proponerla sin que la pida.
- Tras cambiar algo: `npm test` y subir versión (`APPV` + `sw.js`). Cuando haya datos reales: avisar al usuario de que haga una copia antes de publicar.
