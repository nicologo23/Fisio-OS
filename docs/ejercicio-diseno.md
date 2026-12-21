# Actualización de «Ejercicio»: diseño de datos y plan de 6 PR

**PR 0 · 21/12/2026 · solo documentación (no cambia ningún archivo de la app). Actualizado el 21/12/2026 con las decisiones de planificación e historial (§10) y las reglas matizadas del PR 1 (§4.2–4.3).** Fija las decisiones y la forma final de los datos **antes** de programar, para que los PR 1 a 6 vayan por partes sin migrar tres veces. Si algo de aquí contradice el código, manda el código: avisar y corregir este documento.

## 1. Resumen en lenguaje sencillo
- Una **rutina** (y también un plan asignado o el plan de un día de la semana) podrá organizarse en **bloques** («Calentamiento», «Fuerza principal»…). Cada bloque tiene un nombre libre y un **modo de trabajo**: **Secuencial** (se terminan todas las series de un ejercicio antes de pasar al siguiente) o **Circuito** (se hace una serie de cada ejercicio del bloque y se repite la ronda).
- Al crear un bloque se le ponen series, repeticiones, tiempo, descanso y carga. **Todos sus ejercicios los heredan.** Cualquier ejercicio puede **personalizar** lo que necesite y el resto sigue al bloque. Si cambias el valor del bloque después, los ejercicios sin personalizar lo siguen; los personalizados conservan lo suyo.
- Además, un ejercicio puede **variar serie a serie** (p. ej. 12×40 kg, 10×50 kg, 8×60 kg). Es opcional y **nunca sale por defecto**.
- **Favoritos** sincronizados entre dispositivos. **Recientes** se calculan a partir de lo que ya usas (no se guardan aparte).
- **Las rutinas que ya tienes no cambian ni se tocan.** Se verían igual que ahora (como una lista sin bloques).
- Lo que la app **no** hace: registrar lo que el deportista ejecutó de verdad (decisión cerrada del usuario), ni baremos, semáforos o criterios clínicos inventados.

## 2. Decisiones del usuario (21/12/2026)
1. **Bloque** = parte de la sesión con **nombre libre** y **modo de trabajo** (las dos cosas).
2. **Modos:** Secuencial y Circuito.
3. **Favoritos y recientes sincronizados** entre dispositivos.
4. Los **valores del bloque** (series, repeticiones y «todo») se asignan por defecto a todos sus ejercicios y cada ejercicio puede **personalizarlos**; también en modo circuito.
5. **Circuito con series distintas:** si un ejercicio tiene menos series que otro, simplemente **no aparece en las rondas que le sobran**. Se puede seguir personalizando ejercicios y series en circuito.
6. **Cambio posterior del bloque:** los ejercicios **sin personalizar siguen** el nuevo valor (herencia viva); los personalizados no cambian.
7. **Variar serie a serie** dentro de un ejercicio: sí, pero **opcional y nunca por defecto**.

## 3. Cómo está hoy (mapa de lo que se toca)
**Registros** (cada uno es un registro sincronizable en `js/00-datos.js`): `routine` (`{id,name,items}`), `plan` del paciente (`{id,date,name,note,items}`), `week` del paciente (`{id,date,start?,name,note,days:[{day,name,items}]}`) y el ajuste `semana` (`st.week`: día de la semana → id de rutina). Un ejercicio es `{e,sets,reps,hold,rest,load,note}` (`hold` = segundos en isométricos; `load` es **texto libre**).

**Quién lee esos campos** (todos deben seguir funcionando):
| Zona | Archivo | Qué lee |
|---|---|---|
| Editor de rutina | `04-planificacion.js` (`itemEd`, `rut`, `addToR`), acciones `up/dn/rm/data-f` en `11-eventos.js`, arrastre con `[data-grip]` | edita `items` directamente |
| Edición de lo asignado | `04b-edicion.js` (`aed`, `aesave`…) | copia editable `draft`; **al guardar asigna campo a campo** (`o.items=d.items`, `days.map(…)`) |
| Copias entre sitios | `weekSnap`, `wcopy`, `pcopy`, asignar rutina (`#ac`) en `04-planificacion.js` / `11-eventos.js` | clonan solo `items` |
| Textos | `rx`, `exLines`, `weekText`, `planText`, `paSeries` | `sets/reps/hold/load/rest/note` |
| Progreso | `05b-progreso.js` (`prCarga` sobre `it.load`) | carga como texto numérico por ejercicio y día |
| Informes | `07g-informes-ind-datos.js` (`infiDosis`, `infiItem`), PDF `06c`/`06b` | dosis en texto por ejercicio |
| PDF de entrenamiento | `06-pdf.js` (`buildPDF`, `specPlan`, `specWeek`) | `sets/reps/hold/load/rest/note` |

## 4. Diseño de datos (forma final, todo **opcional**)
### 4.1 Principios
- **Una clave opcional nueva no necesita migración** (regla nº 1). Nada de lo que hay se reescribe: una rutina sin `blocks` es exactamente como hoy.
- **El ejercicio sigue guardando su valor real** (`sets`, `reps`, `hold`, `rest`, `load`, `note`), igual que ahora, también cuando lo hereda del bloque («materialización»). Así **todo lo que ya lee esos campos (Progreso, Informes, PDF actuales, textos) sigue funcionando sin cambios** y un dispositivo que aún no tenga la versión nueva ve los valores correctos.
- Lo nuevo (bloques, qué está personalizado, series) son **claves añadidas**; las claves desconocidas se conservan al guardar y al sincronizar.

### 4.2 Bloques
Un contenedor (rutina, plan o día de un plan semanal) puede llevar `blocks`; cada ejercicio indica su bloque con `b`:
```
rutina = { id, name,
  blocks?: [ { id, name, modo:'sec'|'cir', def:{ sets, reps, hold, rest, load }, restR?, nota? } ],
  items:   [ { e, sets, reps, hold, rest, load, note, b?: idBloque, p?: ['reps','load'], ser?: [ … ] } ] }
```
- `blocks` define el **orden** de los bloques; `items` sigue siendo una lista plana y cada bloque ocupa un **tramo seguido** de `items` (`blNormaliza` lo garantiza al cargar y al guardar). Los ejercicios **sin `b`** (o con un `b` que ya no existe) forman el tramo «sin bloque», que va **primero** y se ve como hoy (numerados 1, 2, 3…).
- **Letras y numeración (PR 1):** la letra del bloque (A, B, C…) **no se guarda**: se calcula por la posición en `blocks`; así reordenar bloques renumera sin tocar datos y el `id` (`uid('b')`) es estable. Los ejercicios de un bloque se numeran **A1, A2, B1…** (también se calcula). El nombre del bloque es opcional (sin nombre se ve solo la letra).
- `def` = valores por defecto del bloque (`sets` = series, o rondas en circuito). `restR` = descanso **entre rondas** (solo circuito). `nota` = indicaciones del bloque (no se hereda al ejercicio; la `note` del ejercicio sigue siendo suya).
- Se eligió «`blocks` aparte + `b` en cada ejercicio» (y no «el bloque contiene a sus ejercicios» ni «marcadores dentro de `items`») porque **cualquier recorrido de `items` que hay hoy sigue valiendo** y los marcadores obligarían a filtrar en ~45 sitios.

### 4.3 Herencia y personalización (la regla)
- **Campos heredables:** `sets`, `reps`, `hold`, `rest`, `load`. `note` es siempre del ejercicio (la `nota` del bloque es independiente).
- **Campo no definido ≠ valor definido.** `def` solo contiene las claves que el usuario ha definido; una clave ausente es «sin valor general» y **no toca** el valor del ejercicio. Un valor explícito, incluido `0` (descanso de 0 s), **sí es un valor definido** (se distingue con `key in def`, nunca con «es falsy»). Vaciar un campo del bloque lo deja sin definir y **no borra** los valores de los ejercicios.
- **Compatibilidad con la modalidad:** `reps` solo se aplica a ejercicios por repeticiones y `hold` solo a isométricos (`isoOf`); nunca se sustituye uno por otro. `sets`, `rest` y `load` se aplican a todos.
- `p` (opcional) lista los **campos personalizados** de ese ejercicio. Un campo del ejercicio **sigue al bloque** si el bloque lo define, el campo es compatible y **no** figura en `p`.
- **Invariante** (lo comprueba `blNormaliza` y las pruebas): para todo campo heredado, el valor materializado del ejercicio **es** el valor del bloque; si no lo es, el campo está en `p`.
- Al **cambiar un valor del bloque**, se reescribe ese campo en los ejercicios que lo heredan. Los personalizados no se tocan.
- **Primera definición de un campo** en un bloque que ya tiene ejercicios con valores distintos: los ejercicios cuyo valor **ya coincide** pasan a heredarlo; los que **difieren** **conservan su valor y quedan como personalizados** (nada se sobrescribe en silencio). El menú del bloque ofrece «Aplicar los valores generales a todos» (con confirmación) para unificarlos.
- Al **escribir** un campo de un ejercicio dentro de un bloque que lo define: si el valor es **igual** al del bloque, deja de estar personalizado; si es distinto, pasa a `p`. «Restablecer» copia el valor del bloque y lo quita de `p`.
- **Mover un ejercicio a un bloque** conserva su prescripción efectiva: lo que coincide con el bloque se hereda y lo que difiere se conserva como personalizado. **Sacarlo** de un bloque conserva todos sus valores (y se borra `b` y `p`).
- **Reorganizar** (mover, reordenar, agrupar, plegar) **nunca** cambia series, repeticiones, tiempo, carga, descanso ni notas.
- **Normalización tolerante:** si al cargar un valor heredado no coincide con el bloque (p. ej. lo cambió una versión antigua que no conoce `p`), **no se sobrescribe**: ese campo se marca como personalizado. Un `b` que apunta a un bloque inexistente se trata como «sin bloque» y no se pierde nada.
- **Función única** `blEfectivo(contenedor, it)` (y `blAplica(bloque)` para propagar) en un archivo nuevo (propuesto `js/04c-bloques.js`): es el **único sitio** que decide el valor efectivo; el resto lee los campos materializados. Hay una prueba de **invariante**: *todo ejercicio no personalizado tiene en sus campos el valor de su bloque*.

### 4.4 Modo Secuencial y Circuito
- **Secuencial:** el ejercicio hace todas sus series seguidas (con su descanso entre series) y luego pasa al siguiente.
- **Circuito:** se hace **una serie de cada ejercicio** y se repite por **rondas**. El descanso del ejercicio (`rest`) es el que hay **tras ese ejercicio**; `restR` del bloque es el descanso **entre rondas** (solo existe en el bloque; no se hereda ni se personaliza por ejercicio). Es solo forma de prescripción: **sin temporizadores, seguimiento de ejecución ni control de cumplimiento**.
- **Número de rondas = el mayor `sets` de los ejercicios del bloque.** `def.sets` solo es el valor por defecto. En la ronda *k* aparecen los ejercicios con `sets ≥ k` (el que tiene menos series no sale en las rondas que le sobran). Así no hay contradicciones aunque se personalicen las series.
- Todo lo demás se puede personalizar en circuito igual que en secuencial.

### 4.5 Variar serie a serie (PR 4; opcional)
`it.ser = [ { reps?, hold?, load?, rest? }, … ]` (una entrada por serie). **Solo existe si el usuario lo activa** en ese ejercicio.
- Mientras `ser` exista: `sets` **es** `ser.length` (se mantiene sincronizado) y los campos del ejercicio (`reps`, `load`…) quedan como **valor de referencia** (el de la primera serie) para que lo que no entienda series siga mostrando algo razonable. Los cambios del bloque **no** modifican un ejercicio con `ser` en los campos que `ser` personaliza (los demás siguen la herencia normal).
- Quitar `ser` («volver a una sola pauta») deja el ejercicio con los campos de la primera serie.
- **Se decidirá en el PR 4, con el usuario:** cómo lee Progreso las cargas por serie (no se inventará un criterio sin consultar) y cómo se escriben en Informes y PDF.

### 4.6 Favoritos y recientes
- **Favoritos:** un **registro por ejercicio favorito**: `kind:'favorito'`, `id` = id del ejercicio, `data:{e:id}`; quitarlo = lápida (el mecanismo de borrado ya existente). Así dos dispositivos que marcan favoritos distintos **se suman sin conflicto** (en lugar de pelearse por un único registro con toda la lista). En `st` aparece como `st.fav` (lista de ids; la capa de datos lo aplana y lo reconstruye). Un dispositivo con la versión antigua **conserva** los registros que no conoce (ya lo hace así la capa de datos) y no los borra.
- **Recientes:** **no se guardan.** Se calculan de lo ya existente: los últimos ejercicios añadidos a rutinas y planes (por fecha del plan o, en rutinas, por el orden en que se añadieron). Cero tráfico de sincronización. *(Si algún día se quiere que cuenten también los ejercicios solo consultados, habría que guardarlos: se hablaría antes.)*

### 4.7 Dónde se copian los bloques (puntos de riesgo)
Todo sitio que copie o guarde `items` debe copiar también `blocks`. Se centralizó en `blCopia(origen)` / `blAsigna(destino, origen)` (PR 1) y se añade una prueba que recorre **todos** los caminos: asignar rutina a paciente (`#ac`), «Copiar a Rutinas» (`pcopy`), «Copiar a Semana» (`wcopy`, que además compara rutinas por su contenido), `weekSnap`, asignar plan semanal (`aw`/`awc`), y la **edición de lo asignado** (`aesave` asigna campo a campo: es el sitio más fácil de olvidar).

## 5. Compatibilidad, migración y sincronización
- **Sin migración de datos.** Todo lo nuevo es opcional y las rutinas existentes no se reescriben. Los PR 1 y 4 llevan **prueba de ida y vuelta** (guardar → recargar → sincronizar entre dos dispositivos simulados) y de que una rutina antigua queda byte a byte igual.
- **Dispositivo con versión anterior:** ve los ejercicios con sus valores correctos (materialización). Limitaciones **verificadas en el código antiguo** (documentadas, sin cambiar el sistema de sincronización):
  - Editar una **rutina o plan suelto** asignado (`aesave`, rama `p`) solo reasigna `items`: `blocks` se conserva en el registro; si la versión antigua añade, quita o reordena ejercicios, la versión nueva lo recoge con la normalización tolerante (un `b` huérfano pasa a «sin bloque»; un valor heredado modificado queda como personalizado). No se pierde ninguna prescripción.
  - Editar un **plan semanal** asignado desde una versión antigua reconstruye cada día **sin `blocks`**: los ejercicios conservan sus valores, pero los días **pierden los nombres y modos de los bloques** (quedan «sin bloque»). Es la única pérdida de estructura posible; la prescripción efectiva no cambia.
  - Las rutinas de «Rutinas» (no asignadas) editadas desde una versión antigua conservan `blocks` porque el editor antiguo modifica `items` en el mismo objeto.
  - Como la app se actualiza al instante en todos los dispositivos, es un caso marginal; se documenta aquí y en el PR.
- **Registro `favorito`:** nuevo tipo de registro (precedente: `dinamo`, 10/12/2026). Hay que añadirlo a `aplanar/ensamblar` en `00-datos.js` y a la lista de nombres de `12-sync.js`, con prueba de sincronización.
- El **ID de bloque** usa `uid('b')`; no se reutiliza.

## 6. Plan de PR (alcance y dependencias)
| PR | Contenido | Toca datos | Toca gestos / PDF / Informes |
|---|---|---|---|
| **0** | Este documento | No | No |
| **1** | Bloques (nombre, orden, modo Secuencial/Circuito, valores del bloque y herencia/personalización de ejercicio), editor compacto, `blCopia`, `blNormaliza`, `blEfectivo` | Sí (claves opcionales `blocks`, `b`, `p`) | **Gestos:** el arrastre de ejercicios (`[data-grip]`) y de bloques se comenta antes de tocar. **PDF/Informes:** adaptación mínima (que muestren los bloques sin romper nada); el rediseño es el PR 6 |
| **2** | Buscador integrado en el editor, favoritos (nuevo registro), recientes calculados, selección múltiple | Sí (`favorito`) | No |
| **3** | Guardar un bloque como reutilizable, duplicar ejercicios/bloques/rutinas, edición rápida, deshacer al borrar, resumen informativo (series totales/por grupo muscular, sin umbrales) | Posible (plantillas de bloque: se decide en el PR) | No |
| **4** (hecho, §15) | Modalidades (repeticiones/tiempo/distancia), carga con unidad e implementos, RPE, RIR, tempo y **variar serie a serie** (`ser`); la lateralidad queda fuera por decisión del usuario | Sí (`ser` y claves opcionales) | **Progreso** (`prCarga`), Informes (`infiDosis`) y textos; consulta con el usuario antes |
| **5** | Asignación desde pacientes y planificación semanal: asignar a varios pacientes o a un grupo, copiar semana, repetir varias semanas, mover día, vínculo opcional a una lesión | Sí (clave opcional de vínculo) | Informes (qué ejercicio durante qué lesión); no toca gestos de las pestañas principales sin consultar |
| **6** | Rediseño de los PDF de entrenamiento (bloques, modo, series personalizadas) | No | `06-pdf.js` (permitido en este PR; los PDF de Informes siguen aparte) |

Cada PR: **vista previa primero y visto bueno del usuario antes de subirlo**, pruebas nuevas, `npm test` completo, subida de versión, documentación al día y revisión de Informes y gestos.

## 7. Pruebas previstas (resumen; el detalle se escribe en cada PR)
- Rutina antigua sin `blocks` → se ve y se guarda **idéntica**; todos los consumidores (Progreso, Informes, PDF, textos) dan el mismo resultado que antes (prueba de regresión con la demo).
- Herencia: cambiar el valor del bloque propaga solo a los no personalizados; personalizar y «volver al valor del bloque».
- Invariante de materialización y de tramos seguidos tras cualquier operación (añadir, mover, quitar, copiar, arrastrar).
- Circuito: rondas = mayor `sets`; un ejercicio con menos series no aparece en las rondas sobrantes; personalización en circuito.
- Todos los caminos de copia conservan `blocks` (`blCopia`), incluida la edición de lo asignado.
- Sincronización entre dos dispositivos con rutinas con bloques y con favoritos (suma sin conflicto, lápida al quitar), y dispositivo antiguo que no pierde nada.
- `ser`: `sets == ser.length`, activar y desactivar sin perder datos.

## 8. Reglas que se mantienen
- **No** hay registro de entrenamientos ejecutados ni exposición en horas (decisión del usuario): `ser` y los bloques son **prescripción**.
- Sin baremos, semáforos, límites ni criterios clínicos inventados (volumen, cargas, descansos…).
- Forma de los datos solo con claves opcionales o migración probada; repositorio público: solo datos ficticios.
- Gestos: se comenta antes cualquier cambio que pueda afectarlos. **Cada novedad se revisa para Informes** (decisión del 18/12/2026).
- Los PDF de Informes (`06b`/`06c`) y el diseño de sus cálculos no se cambian aquí; los PDF de entrenamiento (`06-pdf.js`) se rediseñan en el PR 6.

## 9. Decisiones que quedan para cada PR (no bloquean el PR 0)
- PR 1: aspecto exacto del editor compacto y del arrastre de bloques; si «sin bloque» se muestra con una cabecera o como hoy.
- PR 3: si los bloques reutilizables son una copia o una plantilla viva (propuesta: **copia**, para no sorprender).
- PR 4: lectura de cargas por serie en Progreso/Informes (§4.5); lista de unidades de carga.
- PR 5: cómo se muestra el vínculo ejercicio ↔ lesión en Informes.
- PR 6: diseño de los PDF (referencias que quiera el usuario).

## 10. Planificación e historial de entrenamiento (decisiones del 21/12/2026)
Estas decisiones condicionan el diseño técnico desde el PR 1 (que **no** implementa la interfaz cronológica ni la edición masiva: eso es del PR 5 y 6).

**Tres conceptos distintos**
1. **Rutinas reutilizables** (`st.routines`): plantillas de «Rutinas». Se pueden editar libremente.
2. **Planificación semanal** (`st.week` + pantalla «Semana»): la plantilla de semana en preparación. Al asignarla se guarda una **copia** y la semana se vacía.
3. **Sesiones fechadas asignadas a cada paciente** (`client.plans` y `client.weeks[].days`): son **copias independientes**; son el historial de entrenamiento de ese paciente.

**Reglas**
- **Independencia:** modificar una plantilla, una rutina original o una planificación futura **no altera** lo ya asignado ni el historial anterior (y editar lo asignado no toca la rutina original). Lo garantiza que **toda copia es profunda** (`blCopia`: ejercicios, bloques, orden, modos, parámetros generales, personalizaciones y valores efectivos) y que la prueba de independencia recorre cada camino de copia.
- **Cada sesión conserva lo suyo:** ejercicios, bloques, orden, cargas, series, repeticiones, descansos y demás parámetros viven **dentro de la propia sesión**; no hay referencias a la plantilla (ni `b` ni `p` apuntan fuera de su contenedor).
- **Corregir lo realizado:** el usuario puede **editar a mano** una sesión ya hecha si su contenido cambió durante el entrenamiento. **No** hay registro aparte de prescripción frente a ejecución, ni seguimiento del cumplimiento (se mantiene la decisión cerrada de no registrar entrenamientos ejecutados).
- **PR 5 (no ahora):** navegación cronológica por semanas y días **dentro de la ficha del paciente**: consultar semanas anteriores, actuales y futuras; duplicar y repetir semanas; **varias sesiones en un mismo día** (hoy un día del plan semanal tiene una sola sesión: `days[i]={day,name,items}`; el modelo tendrá que admitir varias sin romper lo anterior); editar una sesión concreta; **aplicar cambios a sesiones futuras seleccionadas sin modificar el historial anterior**; modificar cada copia individualmente.
- **Progreso e Informes (a partir del PR 5/6):** deberán usar las **fechas reales de las sesiones prescritas** (`wkDia`: inicio de semana + día) y no solo la fecha de asignación del plan. **Las sesiones futuras no alimentan por defecto** el análisis del progreso histórico. Hoy Progreso ya usa `wkDia` para los planes semanales y la fecha de asignación para las rutinas sueltas (`plans[].date`); se revisará con el PR 5.
- **Sin calendario general** ni pestaña principal de calendario por ahora.

**Consecuencias de diseño para los bloques (PR 1)**
- `blocks` viaja siempre **con** sus `items` (mismo contenedor): la sesión asignada es autosuficiente.
- Los `id` de bloque son locales a su contenedor (la copia puede conservarlos; si en el futuro se duplica **dentro del mismo contenedor**, se generan nuevos).
- Nada de lo que hay en un bloque de una plantilla se «propaga» a sus copias después de asignar.
- Comparar rutinas «por contenido» (p. ej. `wcopy`) incluye la estructura de bloques: mismos ejercicios con distinta organización **no** son idénticos.

## 11. Decisiones tras el PR 1 (21/12/2026)
- Arrastrar bloques y ejercicios de bloque: **sí**, en un PR aparte y consultando antes los gestos (`docs/gestos.md`). Mientras tanto, ↑ ↓ y «Mover a…».
- Compatibilidad con versiones antiguas: sin importancia práctica (no hay bloques ni ejercicios antiguos en uso); se mantiene lo documentado en §5.
- PDF de entrenamiento: en el PR 1 solo lleva cabeceras de bloque y numeración A1, A2. Su rediseño se hará más adelante, después de los PDF de Informes (PR 6).

## 12. Correcciones del PR #69 (21/12/2026)
- **Personalizado persistente:** si el valor general de un bloque pasa a coincidir con el de un ejercicio personalizado, el ejercicio **sigue personalizado** (`p`); solo vuelve a heredar con «restablecer» (↺) o «Aplicar los valores generales a todos». Ejemplo: bloque 3 series, ejercicio a 4, bloque a 4 y luego a 5 → el ejercicio conserva 4. (Escribir a mano en el ejercicio un valor igual al del bloque sí lo devuelve a heredar: es una acción explícita sobre ese ejercicio.)
- **Rondas ≠ series por defecto:** en un circuito el valor general de «Series» se muestra como «N series por defecto»; las rondas son siempre las calculadas (`blRondas` = mayor nº de series de los ejercicios) y así salen en título, subtítulo, textos, lectura, PDF e Informes.

## 13. PR 2: selector integrado, selección múltiple y favoritos (v-70, 21/12/2026)
- **Selector** (`js/04e-selector.js`): «Añadir ejercicio» (rutinas, bloques y edición de lo asignado) abre una hoja a pantalla completa sin salir del editor. Un único componente para los dos sitios. Búsqueda y filtros con el MISMO criterio que la Biblioteca (`exCumple`); estado propio (no toca los filtros de la Biblioteca). Se añade con `blAnade` (herencia del bloque del PR 1). `data-noswipe` evita los gestos de deslizar (sin tocar `11b-gestos.js`).
- **Destino:** el selector guarda a qué rutina / bloque / paciente / plan / día pertenece; `render()` lo descarta si algo cambió (`sxValida`) y al confirmar se vuelve a comprobar (si el bloque ya no existe, no añade nada).
- **Selección múltiple:** se conserva al cambiar búsqueda, filtro o vista; se añade en orden de selección; dentro de una misma selección no hay duplicados, pero un ejercicio ya presente puede añadirse otra vez (la fila avisa «ya está en la rutina»). Cancelar no toca nada.
- **Lo asignado:** los ejercicios van al borrador (no se guarda hasta «Guardar cambios»). La sustitución individual (`aesub`) sigue con su buscador propio.
- **Accesos rápidos:** Todos · Favoritos · Recientes · Propios, y «Este paciente» al editar lo asignado. **Recientes** (calculados, sin guardar nada, `exUsos`): *Usados anteriormente* (planes asignados por su fecha de asignación y días de planes semanales por su fecha real, hasta hoy; más reciente primero), *Planificados* (fechas futuras, el más próximo primero) y *En tus rutinas* (sin fecha: no se inventa). Cada ejercicio sale una sola vez (usado ≻ planificado ≻ rutinas). «Este paciente» usa solo sus planes y semanas.
- **Favoritos:** `st.fav` (ids), un registro `favorito` por ejercicio (`id` = id del ejercicio, `ord` 0 para que quitar uno no renumere a los demás). Nunca hay conflicto: marcar a la vez en dos dispositivos da un único favorito; quitar en uno y volver a marcar en otro lo conserva («lo editado gana»). `st.fav` está en las claves conocidas de la capa de datos. Un dispositivo con código antiguo conserva los registros `favorito` sin usarlos ni borrarlos (probado). No se modifica la biblioteca ni `st.ov`.
- **Ejercicio propio borrado que era favorito:** se quita también de favoritos (lápida). Un favorito de un ejercicio que no existe (p. ej. el ejercicio llegó de otro dispositivo y aún no se ha sincronizado) no se muestra ni se cuenta, pero **no se borra solo**.
- **Biblioteca:** estrella en cada tarjeta y botón «solo favoritos» junto al buscador. El destino por bloque desde la Biblioteca (`blDest`, PR 1) desaparece: el botón «Rutina» de la Biblioteca añade fuera de los bloques; para elegir bloque se usa el selector.
- **Informes:** favoritos y recientes no son datos clínicos ni de prescripción; no entran en Informes (decisión a confirmar con el usuario si lo quisiera).

## 14. PR 3: bloques guardados, duplicar, edición conjunta, deshacer y resumen (v-72, 21/12/2026)
Ajuste previo (PR 2, v-71): el pie del selector (contador y botón «Añadir N · destino») se genera en un único sitio (`sxPie`) y un render completo del editor con ejercicios seleccionados ya no lo reinicia (prueba de regresión en `tests/selector.js`).

**Bloques guardados** (`js/04f-bloques-guardados.js`)
- Son **plantillas**, no referencias vivas (decisión de §9 confirmada: copia). `st.bq = [{id, name, modo, def, restR?, nota?, items:[…sin «b»]}]`; un registro `bloqueguardado` por plantilla en la capa de datos (`ord` 0; la lista se ordena por nombre al mostrarla, así guardar o borrar una no renumera a las demás). Clave opcional: sin migración; entra en la copia de seguridad (`st.bq`), se sincroniza, funciona sin conexión y un dispositivo antiguo conserva los registros sin usarlos (probado). Una copia de seguridad anterior sin `bq` se importa sin error (las plantillas desaparecen con lápida, como el resto: «importar sustituye todo»).
- Acceso: menú «⋯» del bloque → «Guardar como bloque» (pide el nombre) y «Añadir bloque guardado» en el pie del editor, que abre una hoja a pantalla completa (como el selector de ejercicios, con `data-noswipe`); desde ella se consulta (se despliega la fila), añade, renombra y elimina. **No hay pestaña nueva.**
- Añadir = copia profunda (`bgAnade`): bloque con id nuevo (`uid('b')`), ejercicios con `b` nuevo, mismos valores/personalizados/notas; se coloca al final (la normalización mantiene los tramos). Modificar o borrar la plantilla no toca rutinas ni sesiones; modificar la rutina no toca la plantilla. En lo asignado va al **borrador**.
- El destino se revalida (`bgValida` en `render()` y al confirmar): si cambia la pestaña, la rutina, el paciente, el plan o el día, la hoja se cierra y no añade nada.

**Duplicar** (`js/04g-edicion-rapida.js`): ejercicio (justo después del original, mismo bloque o grupo, `blClon`), bloque (id nuevo, justo después del original, nombre «… (copia)» si tenía; letras y numeración se recalculan; `blNormaliza` coloca los tramos) y rutina (copia completa al final de la lista, pasa a ser la rutina abierta con el nombre enfocado). Todas son copias profundas. **Ids de bloque al duplicar una rutina (corrección del PR #71, v-74):** `erDupRutina` da a cada bloque de la copia un id **nuevo** y actualiza la referencia `b` de sus ejercicios con un mapa «id antiguo → id nuevo»; estructura, orden, prescripción, nombres, modos, valores generales y `p` quedan igual. Motivo: los estados visuales de pantalla se guardan **por id de bloque** (`blPleg` plegado, `blMenu` menú, `blEdit` ajustes), así que con ids compartidos plegar un bloque de la original plegaba también el de la copia. No se toca ninguna otra rutina ni lo asignado (los planes y semanas son copias propias). **`blFirma` incluye los ids de bloque** (la usa «Copiar a Semana» para reconocer una rutina por nombre + contenido): la copia ya no tiene la misma firma que la original, que es lo correcto (son rutinas distintas; un día asignado desde cada una vuelve a su rutina). Cualquier comparación futura de contenido que deba ignorar los ids de bloque tendrá que normalizarlos antes.

**Edición conjunta** (misma archivo): modo de selección opcional (botón «Seleccionar varios» del pie; no ocupa espacio permanente). Tocar la cabecera de un ejercicio lo marca; la casilla del bloque marca todo el bloque; barra inferior con contador, «Cancelar» y «Editar»; «Todos/Ninguno». La hoja de edición tiene Series, Repeticiones, Duración, Descanso y Carga: **solo se aplican los campos rellenados** (un campo vacío o con espacios nunca sobrescribe) y se informa de a cuántos llega cada campo y a cuáles no (repeticiones solo a los ejercicios por repeticiones y duración solo a los isométricos: `blCompat`). Cada valor se escribe con `blEdita`: distinto al general del bloque = personalizado, igual = hereda; **los valores generales del bloque y los ejercicios no seleccionados no se tocan**. Validación: series y duración enteros ≥ 1, descanso entero ≥ 0. Estado solo en memoria (`ER`), que se descarta si cambia el destino y se conserva en un render completo. **Cancelar la hoja** (botón «Cancelar», Escape o quedarse sin selección: `erCierraHoja`) **descarta los valores escritos (`ER.v = {}`) y conserva la selección**; la siguiente apertura muestra todos los campos vacíos con «Sin cambios», de modo que nunca se aplica nada de una edición cancelada (corrección del PR #71, v-74). No hay parámetros avanzados (PR 4).

**Deshacer** (`js/04h-deshacer.js`): quitar un ejercicio, quitar un bloque (conservando sus ejercicios) y eliminar un bloque con su contenido. Se guarda **solo la última operación** y lo que se quitó (los propios objetos, con prescripción, notas y personalizados); se restaura en su posición (tras el ejercicio anterior, o al principio de su grupo; el bloque, tras su bloque anterior). **No se restaura nunca una copia antigua del estado**: si la rutina fue sustituida (p. ej. por la sincronización), el bloque ya no existe, el ejercicio anterior ya no está o los ejercicios de un bloque se movieron, el aviso explica que ya no se puede y no se toca nada; cambios posteriores en otros ejercicios se conservan. El aviso (`#udbar`, fuera de `#app`) dura 9 s, se retira al cambiar de rutina, pantalla, paciente, plan o día y actúa sobre el borrador en lo asignado. Se mantiene la confirmación de «Eliminar bloque y sus ejercicios»; quitar solo el bloque (conservando los ejercicios) ya no pregunta porque es reversible.

**Resumen** (`js/04i-resumen.js`): una línea «N ejercicios · N bloques · N series» sobre la lista (en Rutinas y en lo asignado), que se actualiza al instante al editar. Usa los valores **efectivos** (`blEfectivo`); en circuito cada ejercicio suma las series que realmente tiene (las rondas son el mayor número, pero no se multiplican). **Sin reparto por grupo ni músculo** (decisión del usuario, 21/12/2026: información innecesaria; no volver a añadirlo sin que lo pida) y **sin duración estimada** (las repeticiones no tienen tiempo definido y no se inventa). Sin valoraciones, semáforos, puntuaciones, baremos ni recomendaciones; describe la prescripción, no la ejecución.

**Informes:** revisado; no entra nada (ver nota en `docs/informes.md`). **Gestos:** `11b-gestos.js` sin tocar. **Fuera de este PR:** arrastrar bloques y ejercicios dentro de bloques (pendiente, se consulta antes), prescripción individual por series, nuevos parámetros, planificación cronológica, asignaciones colectivas, vínculo con lesiones, rediseño de PDF y registro de ejecución.

## 15. PR 4: prescripción avanzada y series personalizadas (v-75, 21/12/2026)
Todo opcional y compatible: una rutina antigua se ve y se guarda **exactamente igual** (sin migración; claves nuevas solo cuando se usan). Lógica y texto: `js/04j-prescripcion.js` (prefijo `psc`, sin HTML); pantalla y acciones: `js/04k-prescripcion-editor.js`.

**Modalidades (para cualquier ejercicio).** Repeticiones (`reps`, texto libre), Tiempo (`hold`: «30» = 30 s, «2 min») y Distancia (`dist` nuevo: «20» = 20 m, «1,5 km»). La modalidad por defecto es la de siempre (tiempo si es isométrico, si no repeticiones); solo si el usuario la cambia se guarda `mod` ('rep'|'t'|'d'). Cambiar de modalidad **conserva el valor propio** del ejercicio para la nueva (si no tenía, adopta el del bloque); `blCompat` usa la modalidad real, no si el ejercicio es isométrico. Sin calorías ni libras.

**Carga estructurada (sin campos nuevos).** Se guarda como **texto canónico** en el mismo `load`: «60 kg», «62,5 kg», «2 × 20 kg» (2 implementos), «75 % RM», «50 % PC», «PC», «Goma roja» o texto libre. Se interpreta al leer (`pscCargaP`); lo antiguo no se transforma. Nunca se supone «PC». **Implementos:** solo con el formato «N × V kg» (carácter ×); la carga externa total es N × V (nunca se multiplica por series ni repeticiones). Ambigüedad aceptada: un texto libre antiguo «3×10 kg» ahora se lee como 3 implementos de 10 kg.

**RPE, RIR y tempo** (`rpe`, `rir`, `tempo`, textos opcionales). RPE y RIR son independientes (nunca se calculan uno del otro); el tempo es un único texto libre con sugerencias rápidas y se aplica al ejercicio entero. No heredan del bloque.

**Series personalizadas (`ser`).** Lista de entradas `{reps|hold|dist, load, rest, rpe, rir}` con `sets == ser.length`; los campos del ejercicio copian los de la serie 1 (referencia para lo que no entiende `ser`). **Con `ser`, cada serie es la fuente de sus valores** (un campo ausente es vacío; no hereda el de la serie 1). La modalidad es común. Operaciones: activar (copia los valores actuales), añadir (parte de la anterior), duplicar, quitar (mínimo 1), aplicar una serie al resto, volver a uniforme (conserva la serie 1; solo pide confirmación si hay diferencias y dice cuáles).

**Herencia con bloques.** Con `ser`, `sets` es siempre propio del ejercicio: un cambio general de series del bloque **no pisa** las series personalizadas. Los demás campos que el ejercicio no personalizó siguen al bloque y el cambio llega a **todas** sus series (`blEscribe`); editar una sola serie marca el campo como propio salvo que todas queden iguales al del bloque. Valores generales del bloque: nuevo `dist`; tiempo, distancia y carga se escriben como texto con la unidad («2 min», «1 km», «60 kg»). **Circuitos:** rondas = mayor nº de series; la ronda k usa la serie k de cada ejercicio.

**Edición conjunta:** sobre un ejercicio con series personalizadas se aplica a **todas** sus series (decisión del usuario). Los valores escritos se normalizan («2x20kg» → «2 × 20 kg», «2min» → «2 min»).

**Texto (único formateador `pscPartes`):** solo sale lo que tiene información. «3 × 8 rep · 2 × 20 kg · 90 s descanso» + «RIR 2 · Tempo 3-0-X-0»; con series distintas, una línea por serie con algo propio («1. 10 rep · 40 kg · RIR 3»), lo común una sola vez; si todas son iguales, una línea resumen. Lo usan el editor, `exLin`, vistas previas, bloques guardados, planes, `infiDosis` (Informes) y el PDF de entrenamiento (`06-pdf.js`, cambio mínimo; el rediseño es el PR 6).

**Progreso.** Indicador principal: la **carga máxima prescrita** del ejercicio en cada sesión (se miran todas las series; implementos = carga total; cada unidad es su propia serie y kg nunca se compara con % RM / % PC; goma, PC y texto libre no tienen valor y se listan como «no interpretadas»). Cada punto lleva `det` con la dosis de las series que tienen esa carga («70 kg × 6 rep»; «5 y 8 rep» si dos series comparten el máximo; tiempo o distancia con su unidad). No se añade volumen, tonelaje, medias, 1RM, gráficas de RPE/RIR ni umbrales. La lógica queda lista para la cronología del PR 5.

**Informes:** revisado (`infiDosis` lee series y cargas); no hay estadísticas nuevas. **Gestos:** `11b-gestos.js` sin tocar; las filas de series llevan `data-noswipe`. **Fuera de este PR:** lateralidad, calentamiento/aproximación, libras, calorías, registro de lo ejecutado, rediseño del PDF.

### 15.1 Ajustes tras la revisión del PR #72 (v-76, 21/12/2026)
1. **Modalidades con series personalizadas.** Cada serie conserva su valor de **cada** modalidad (`reps`, `hold`, `dist` conviven en la serie); `pscCambiaMod` ya no copia el valor de la serie 1 a las demás: solo rellena (con el valor del ejercicio o del bloque) la serie que nunca tuvo valor en la modalidad nueva, y los valores propios se recuperan al volver. Lo de una modalidad inactiva no sale en texto, Informes, Progreso ni PDF. **Cambiar de unidad convierte la magnitud** (`pscDosisConv`: 30 s → 0,5 min, 2 min → 120 s, 500 m → 0,5 km; hasta 3 decimales), cada serie por separado y sin confirmación.
2. **Sin residuos de series eliminadas.** `pscSync` hace que los campos del ejercicio (dosis de la modalidad activa, carga, descanso, RPE, RIR) reflejen **exactamente** la 1.ª serie vigente: si la serie no tiene valor, el ejercicio tampoco (`''` o clave eliminada). RIR 0 es un valor válido. Vale para quitar, duplicar, aplicar al resto, cambiar el nº de series y volver a uniforme.
3. **Una carga máxima por ejercicio, sesión y unidad.** Sesión = rutina asignada (`plan.id`) o día de un plan semanal (`week.id` + día); no una fecha: dos rutinas el mismo día son dos puntos. Se miran todas las apariciones (también en distintos bloques) y todas las series; el detalle junta las dosis de las series empatadas en el máximo («6, 8 y 10 rep»). La clave de sesión queda lista para la cronología del PR 5 (no se añade nada más).
4. **% PC en Progreso e intérprete único.** `pscCargaValor` (04j) interpreta las formas del editor (kg con implementos = total, % PC); Progreso conserva sus formatos históricos (lb, «%», RPE, RIR, número solo) y delega en él lo demás. «% PC» tiene su propia serie (tipo intensidad), sin convertir a kg. «PC» y goma son cualitativas: sin valor numérico y **sin aviso** de «carga sin interpretar»; el texto libre sigue avisándose.
5. **Implementos por serie.** Con series personalizadas cada fila lleva un pequeño control «×N» junto a la carga (kg); cambia solo esa serie (1 → 2 → 3 → 4 → 1) y se conserva al escribir el peso, duplicar o aplicar al resto. En prescripciones uniformes sigue el control general. Se muestra «20 kg» con uno y «2 × 20 kg» con varios; Progreso usa la carga externa total de cada serie. Sin cambios de datos: el nº de implementos sigue dentro del texto de `load`.
6. **Rango de carga en la línea plegada (v-77).** Con series personalizadas cuya carga difiere, la tarjeta plegada muestra el rango tras «N series»: «4 series · 40–70 kg · 120 s descanso · series personalizadas». Mismo nº de implementos → «2 × 12–16 kg»; implementos distintos → total («12–32 kg en total»); también % RM y % PC. Mezcla de unidades, textos libres, cualitativas o series sin carga → sin rango (no se inventa nada). Solo afecta a `pscLinea` (`pscRangoCarga`); el texto completo, el PDF y Informes siguen mostrando cada serie.

## 16. PR 5A: planificación cronológica individual e historial (v-78, 21/12/2026)
**Alcance:** solo el 5A. El 5B (duplicar/repetir semanas, mover sesiones, edición simultánea de futuras) y el 5C (asignación múltiple, grupos, vínculo con lesiones) quedan fuera; el modelo deja las puertas abiertas (claves opcionales).

**Modelo (sin migración, sin copiar datos a otra estructura).**
- Una **sesión** es una prescripción con fecha. Dos orígenes: la **rutina asignada** (`client.plans[i]`, una sesión; `date` = fecha de entrenamiento) y cada **día con contenido de un plan semanal** (`client.weeks[i].days[d]`, fechado con `wkInicio` + `wkDia`; la fecha deducida se distingue con `ded`).
- Las sesiones nuevas son **rutinas asignadas** con dos claves opcionales: `o` (orden dentro del día) y `cre` (fecha de creación, independiente de la de entrenamiento). Un plan semanal guarda su orden manual en `days[d].o`. Así una versión antigua de la app las ve como «Rutina asignada» y todo (sincronización, copias, PDF, Informes) ya las entiende.
- **`entSesiones(c, {desde, hasta})`** (`js/04l-entrenamiento.js`) es la ÚNICA lectura cronológica: ids estables `p:<id>` y `w:<id>:<día>`; sin duplicados (cada día de un plan es una sola sesión); orden del día = `o` si existe, y si no planes semanales primero y rutinas por orden de creación. Entrenamiento, Resumen, Progreso, Informes y el PDF de la semana parten de ella.
- **Independencia:** crear una sesión desde una rutina guardada (`entCrea`) es una copia profunda (`blCopia`); cambiar o borrar la plantilla no toca lo asignado y al revés. Quitar una sesión (`entQuita`) elimina la rutina asignada o deja en descanso ese día del plan (el resto del plan no cambia). Subir/bajar (`entMueve`) solo cambia `o`, nunca el contenido.
- **Alternativas descartadas:** un tipo de registro nuevo «sesión» (dos modelos para lo mismo, las versiones antiguas no lo verían); convertir los planes semanales en sesiones sueltas (migración destructiva); un calendario aparte que copie datos.

**Decisiones de interfaz (pestaña Ejercicio de la ficha, `js/04m-entrenamiento-ui.js`).**
- Vista semanal (lunes a domingo): flechas, intervalo, «Hoy», selector de fecha y PDF de la semana; siete días en vertical, los vacíos en una línea con «+». **Sin deslizar entre semanas** (no se tocan los gestos). La semana vista se conserva al crear/editar (estado `ENT`, solo en memoria; se reinicia al cambiar de paciente).
- Sesión compacta «N ejercicios · N bloques · N series» (`rsmLinea`); desplegable con `blLectura` (bloques, modos, series personalizadas, solo lo que tiene datos). Acciones discretas: ↑ ↓ (si hay 2+ en el día), Editar, Eliminar (dos pulsaciones). Las programadas (futuras) se marcan «programada»; las de plan semanal, «Plan semanal».
- **Editar** usa el editor de asignadas de siempre (`aed`: borrador, «Guardar»/«Cancelar»); editar un día de plan semanal abre ese día. Si el editor queda fuera de la semana vista, se enseña arriba.
- **Añadir sesión:** «+» del día → «Usar una rutina» (buscador; copia al instante) o «Nueva rutina». **«Nueva rutina» abre el editor general de Rutinas** (mismo editor, biblioteca, favoritos, bloques, edición rápida y prescripción avanzada) con paciente y fecha preseleccionados: el borrador (`SES.draft`) NO está en `st.routines` y `cur()` lo devuelve mientras dura; los botones «Guardar sesión» / «Cancelar» y «Guardar también como plantilla» van arriba. Guardar sin ejercicios no crea nada; cancelar no toca ningún dato; al terminar se vuelve al paciente y a la misma semana.
- Las listas de siempre (planes semanales, rutinas asignadas, «Asignar mi semana actual», PDF, copiar, texto, borrar) siguen bajo «Ver todos los planes y rutinas asignados». «Asignar semana completa» (pantalla Semana) sigue creando un plan semanal.
- Resumen: «Hoy» (sesiones de hoy) y «Esta semana» (7 días) salen de `entSesiones`.
- **Estado de la vista (`ENT`)**: un `WeakMap` por paciente (`ENTS`); `ENT` apunta al del paciente pintado y se descarta al abrir su ficha (`selc` → `entEntra`), así se empieza siempre en la semana actual. **Pintar no cambia nada** (la semana vista `''` = la actual, `entSemV()`): `tests/gestos-fugas.js` exige que las vistas previas de los gestos no dejen variables cambiadas, sin tocar `11b-gestos.js`.

**Progreso.** Usa las sesiones de `entSesiones` con su fecha real y las mismas claves de sesión del PR 4 (`p<id>`, `w<id>|<día>`); **las sesiones futuras no alimentan el historial** (las de hoy sí); modificar o eliminar una sesión actualiza o quita su punto sin duplicar.

**Informes.** El periodo se aplica a la **fecha real de cada sesión** (`infiSesionesPeriodo`): un plan asignado el 28 de diciembre con sesiones hasta el 3 de enero aparece en diciembre solo con los días 28–31 y en enero con los de enero; la lista indica «N días» y el apartado solo trae los días del periodo, cada uno con su fecha. Las sesiones posteriores a hoy no entran (sin opción para incluirlas); la planificación futura se consulta y exporta desde Entrenamiento. Criterio temporal actualizado en pantalla y en el PDF.

**PDF.** «PDF de la semana» (`entSpecSemana` + el `buildPDF` de siempre, sin cambios): todas las sesiones de la semana vista, incluidas las programadas y varias por día. El rediseño de los PDF es del PR 6.

**Sincronización y versiones antiguas.** Cada rutina asignada es un registro propio (se sincroniza por sesión); un **plan semanal es una sola unidad**: editar dos días del mismo plan en dos dispositivos a la vez produce un conflicto (se conservan ambas versiones y se pueden restaurar, como siempre). Una versión antigua de la app, al guardar el editor de un plan semanal, puede perder el orden manual (`o`) de sus días; el contenido no se pierde. No hay migración: una copia de seguridad antigua (sin `o` ni `cre`) se lee igual.
