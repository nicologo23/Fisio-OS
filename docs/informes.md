# Informes

Pestaña **Informes** (antes «Grupos»; el id interno sigue siendo `grp`). Bloque 1 (v-55, 16/12/2026): solo infraestructura, navegación y selección de pacientes. **Aún no hay estadísticas, gráficas ni PDFs nuevos** (están en los siguientes bloques).

## Qué hay ya (bloque 1)
- **Navegación:** barra inferior Hoy · Pacientes · Informes · Más; menú lateral igual. Icono `informe` (hoja con barras). `TABS` conserva el id `grp` para no tocar `GS_TABS`, `gsSnap` ni el código de gestos.
- **Portada** (`infRoot`): 4 tarjetas en 2×2 (4 en una fila en pantallas anchas): Individuales, Colectivos, Comparativas, Gestionar grupos. Sin más botones ni cifras.
- **Pantallas internas** con botón «‹ Informes» (`infvol`): `infInd` (elegir un paciente), `infCol`, `infCmp` (selector de pacientes + actividad + periodo; Colectivos añade «agrupar los resultados»), `infGest` (**la pantalla de Grupos de siempre, sin cambios**: crear/editar/borrar grupos, miembros, informe de grupo y su PDF).
- **Selector común de pacientes** (Colectivos y Comparativas, cada una con su estado independiente):
  - *Todos*; *Grupos* (varios; un paciente en varios grupos cuenta una sola vez; ids desconocidos se ignoran); *Manual* (casillas, búsqueda sin mayúsculas ni tildes, «Seleccionar visibles», «Quitar visibles»). La selección manual **no crea ningún grupo**.
  - **Deporte o actividad:** chips dinámicos con los valores de `client.sport` (se unen «Baloncesto» y « baloncesto », sin tildes ni mayúsculas); varias a la vez; «Sin actividad»; «Todas» = sin filtro. Se combina con los tres modos.
  - **Periodo:** «Sin limitación temporal» (por defecto) o desde/hasta; valida fechas reales (1900–2100) y avisa si desde > hasta. Todavía no se aplica a ningún cálculo.
  - **Agrupación** (solo Colectivos): sin agrupar / por grupo / por deporte / por paciente. Solo prepara la estructura (`infAgrupa`): «Sin grupo» y «Sin actividad registrada» incluidos; el total global cuenta cada paciente una vez y los subtotales por grupo pueden contener pacientes compartidos (se avisa con asterisco).

## Archivos
- `js/07b-informes-base.js`: funciones **puras** que solo leen `st` (`infCfg`, `infActividades`, `infSeleccion`, `infVisibles`, `infPeriodo`, `infAgrupa`). Las reutilizarán los bloques siguientes.
- `js/07c-informes.js`: estado transitorio `INF`, registros extensibles `INF_CARDS` / `INF_VISTAS`, pantallas, `infAccion` (acciones `data-a="inf…"`) e `infInput` (campos `data-inf`). **Una tarjeta nueva = una fila en `INF_CARDS` + su función en `INF_VISTAS`.**
- Enganches mínimos: `V.grp = infPantalla` y una línea de acciones + `infInput` en los listeners de `11-eventos.js`.

## Reglas de diseño
- `INF` es estado de pantalla: solo en memoria. **No se guarda** (ni IndexedDB, ni Drive, ni copias, ni `localStorage`); se pierde al cerrar la app. Al volver a la pestaña Informes se queda como se dejó.
- Las funciones que pintan son puras (leen `INF` y `st`, no escriben). La acción `tab` no reinicia nada de `grp`; así las vistas previas de los gestos no pueden alterar Informes (`tests/gestos-fugas.js` lo vigila).
- Los selectores guardan **ids** (estables, sin duplicados, toleran grupos/pacientes borrados).
- Los gestos no se han tocado. Pendiente (decidido con el usuario, PR aparte tras probar el bloque 1 en iPhone): que deslizar a la derecha dentro de una pantalla interna de Informes vuelva primero a la portada de Informes.

## Decisiones acordadas para los bloques siguientes (NO implementadas)
- **Individuales:** el usuario elige qué contenido incluir (clínica, evaluaciones, evolución, ejercicio), previsualización y PDF.
- **Colectivos:** pestañas Resumen · Lesiones · Duración · Tests.
- **Comparativas:** elegir variables de los tests y gráficas comparativas entre pacientes.
- **Criterios estadísticos:** gravedad por días de baja (la que ya usa `sev`); lesión incluida en el periodo según su **fecha de inicio**; duraciones hasta el alta (o hasta hoy si sigue abierta); por paciente, días **acumulados** frente a **efectivos**, con nota con asterisco cuando difieran. **Antes de implementar cómo se tratan los días coincidentes entre lesiones de un mismo paciente, consultarlo con el usuario.**
- **No** habrá métricas de horas de exposición (no se registra lo ejecutado) ni configuraciones de informe guardadas.
- Los ratios agonista/antagonista siguen aparcados (ver `docs/tests-clinicos.md`).

## Pruebas
`tests/informes.js` (87 comprobaciones): navegación y portada, volver, estado recordado, Gestionar grupos intacto, selección (todos/grupos/manual, duplicados, ids desconocidos), actividad (fusión, varias a la vez, sin actividad, combinaciones), periodo, agrupación, pantallas con y sin datos, HTML malicioso como texto y que no se guarda nada. `tests/gestos-fugas.js` incluye las pantallas de Informes.
