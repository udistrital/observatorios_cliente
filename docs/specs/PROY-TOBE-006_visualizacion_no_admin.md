# PROY-TOBE-006 — Consulta directa de evidencias por aspecto

## Identidad

| Campo | Valor |
|---|---|
| Sistema dueño | `observatorios_cliente` |
| Estado | Implementado; pruebas unitarias/de componentes y build ejecutados |
| Fecha de convergencia | 2026-12-03 |
| Contratos conservados | `GET /estructuras-evidencias/{id}/`, `GET /campos/datos/{id}/`, `GET GESTOR_DOCUMENTAL/document/{hash}` |

## Historia de Usuario

**Como** usuario autenticado sin rol `ADMIN_OBSERVATORIOS`, **quiero** consultar
directamente las evidencias de cada estructura al desplegar un aspecto, **para**
revisar la información institucional sin entrar a tableros individuales ni ver
controles administrativos.

## Alcance implementado

- El administrador conserva `AspectoActions` y `AspectoEstructurasTable`, incluida
  la tabla con ID, tipo, nombre, orden, estado, acciones y navegación existente.
- El usuario no administrador recibe una tarjeta vertical por estructura activa,
  ordenada con `ordenarPorOrden`; no recibe IDs, estado ni acciones de escritura.
- La tarjeta consulta la definición real de campos y los registros paginados solo
  después de abrir el aspecto. Al contraerlo, el componente permanece montado y no
  repite la carga inicial al volver a abrirlo.
- `Tabla` representa columnas dinámicas y reutiliza la normalización segura de
  campos tipo `link`.
- `Documental` oculta el campo reservado `hash` y conserva únicamente la acción
  de visualización. Reutiliza la apertura del tablero, abre `/documentos/:hash` y
  el visor consulta directamente Gestor Documental.
- El backend vigente solo admite `Tabla` y `Documental`. No se inventó una tercera
  representación.
- Cada tarjeta mantiene datos, carga, error, `page`, `itemsPerPage`, total y
  ordenamiento propios. Una cola compartida limita a cuatro las consultas HTTP
  simultáneas.
- Un fallo muestra error y reintento local sin desmontar ni vaciar otras tarjetas.
- La primera apertura con estructuras visibles muestra un único SweetAlert de carga.
  El diálogo permanece hasta que todas las tarjetas concluyen su definición y
  primera página, ya sea con éxito o con error controlado.
- La paginación, la reapertura de un aspecto ya montado, la rama administrativa y
  los aspectos vacíos no activan el diálogo general.

## Componentes y responsabilidades

| Pieza | Responsabilidad |
|---|---|
| `AspectoCard.vue` | Seleccionar la vista por rol y realizar montaje perezoso persistente. |
| `AspectoEstructurasConsulta.vue` | Filtrar, ordenar y coordinar con `Promise.allSettled` la carga inicial de todas las tarjetas. |
| `EstructuraConsultaCard.vue` | Encabezado, estados locales, carga inicial expuesta y cancelación al desmontar. |
| `cargaEstructurasPopup.js` | Mantener un único SweetAlert mediante tokens de aspectos activos. |
| `estructuraConsulta.js` | Definición, datos, columnas, paginación, timeout, cancelación y aislamiento de solicitudes. |
| `EstructuraDatosTable.vue` | Tabla y paginador compartidos por tarjetas y tablero individual. |
| `utils/documentos.js` | Apertura segura reutilizada por la tarjeta y el tablero. |
| `utils/limiteConcurrencia.js` | Límite global de consultas de evidencias. |

## Coordinación de la carga inicial

1. `AspectoCard` monta la rama no administrativa solamente en la primera apertura
   y la conserva montada al contraerla.
2. Si existen estructuras activas, `AspectoEstructurasConsulta` registra un token
   global y abre inmediatamente el SweetAlert sin botones ni cierre manual.
3. Tras montar las tarjetas, invoca una vez `cargarInicial()` en cada una. Las
   solicitudes siguen pasando por la cola compartida de máximo cuatro operaciones.
4. Cada tarjeta obtiene su definición/campos y luego la primera página de registros.
   `Promise.allSettled` espera todas las cadenas, incluidos errores controlados y
   tareas que estuvieron pendientes en la cola.
5. El token se libera al terminar o al desmontar el aspecto. El coordinador cierra
   el diálogo solo cuando no queda otro aspecto en carga y solo si el SweetAlert
   visible sigue siendo el de estructuras.

Cada GET iniciado por una tarjeta recibe un `AbortSignal` y timeout Axios de 30
segundos. Al desmontar por navegación o cambio de vista se abortan las solicitudes
activas; una respuesta tardía que ignore la señal no puede encadenar la consulta de
registros. Los errores HTTP, de conexión y timeout conservan el mensaje local de la
tarjeta y no impiden que las demás terminen.

El diálogo usa exactamente «Cargando estructuras de evidencias» y «Estamos
consultando la información del aspecto. Por favor, espere.». Las estructuras
asociadas ya forman parte del aspecto entregado por el flujo de jerarquía existente;
este cambio no agrega ni duplica una consulta para volver a listarlas.

## Paginación y contratos

Cada tarjeta inicia en página 1 y tamaño 10. `EstructuraDatosTable` mantiene las
opciones 10, 25, 50 y 100 y presenta siempre «Elementos por página:», rango/total,
primera, anterior, siguiente y última página, incluso con cero o un registro.

La consulta usa:

```text
GET /campos/datos/{estructura_id}/
  ?page=<page>
  &page_size=<itemsPerPage>
  &ordering=<campo|-campo>
  &activo=true
```

El total proviene de `count` y los registros de `results`. `activo=true` se aplica
en el CRUD antes de paginar mediante el filtro GET ya existente, por lo que el
rango no cuenta registros inactivos. Un cambio de opciones solo invoca el estado y
servicio de la tarjeta que emitió el evento; respuestas anteriores tardías no
sobrescriben la solicitud más reciente.

## Reglas de autorización y seguridad

1. La decisión visual reutiliza `esAdminObservatorios` y el rol canónico
   `ADMIN_OBSERVATORIOS`.
2. Las estructuras y los registros inactivos se excluyen de la consulta no
   administrativa.
3. No se emiten mutaciones desde las tarjetas; la consulta documental es un GET del
   visor al Gestor.
4. La visualización documental usa el hash original. Este valor no constituye
   autorización y no hay ACL por documento comprobada en el Gestor.
5. **LIMITACIÓN VERIFICADA:** el CRUD general no autentica criptográficamente el
   Bearer, no valida `ADMIN_OBSERVATORIOS` para mutaciones y no aplica ACL por
   proceso/estructura. Ocultar botones no corrige esta brecha. No se modificó el
   backend porque el repositorio no posee un verificador de identidad/roles que
   permita hacerlo de forma compatible; debe resolverse mediante una evolución de
   seguridad separada, sin ampliar accesos.

## Criterios de aceptación

1. Un administrador continúa viendo y usando la tabla administrativa existente.
2. Un no administrador abre un aspecto y ve contenido real sin navegar al tablero.
3. Cada estructura activa aparece una vez y respeta el orden configurado.
4. Tablas muestran columnas dinámicas, datos y enlaces HTTP(S) seguros.
5. Documentales abren el visor mediante el hash original y el flujo compartido.
6. No se presentan IDs, estados ni mutaciones en la vista no administrativa.
7. Todas las tarjetas muestran paginador propio con tamaño inicial 10, incluso
   vacías o con un registro.
8. Cambiar página, tamaño u orden en una tarjeta no altera ni recarga las demás.
9. Carga, vacío y error son independientes por tarjeta.
10. Los aspectos cerrados no consultan evidencias; reabrir uno ya consultado no
    duplica la carga inicial.
11. El tablero individual sigue usando el mismo paginador y flujo documental.
12. La interfaz permite desplazamiento horizontal local y las acciones de consulta
    conservan nombre accesible.
13. La primera apertura no administrativa con estructuras muestra de inmediato un
    único pop-up con spinner y los textos definidos.
14. El pop-up espera todas las definiciones y primeras páginas, incluso si alguna
    falla, y no se cierra mientras otro aspecto continúe cargando.
15. Aspectos vacíos, administración, reapertura y paginación individual no muestran
    el pop-up general.
16. Desmontaje o cambio de vista abortan solicitudes y liberan el estado global; el
    timeout de 30 segundos evita esperas HTTP indefinidas.

El criterio de rechazo servidor de escrituras no autorizadas queda **PENDIENTE**
por la limitación de autorización verificada arriba; no se declara cumplido por el
control visual.

## Evidencia y pruebas

- `src/components/aspectos/visualizacionEstructuras.spec.js`: ramas por rol,
  respuesta lenta, errores parciales/generales, seis estructuras, dos aspectos,
  desmontaje, reapertura, paginación y paginador con cero/un registro.
- `src/components/aspectos/cargaEstructurasPopup.spec.js`: textos, spinner y tokens
  de cargas simultáneas.
- `src/components/tablero/estructuraConsulta.spec.js`: tipos, contrato de orden,
  aislamiento de paginación/datos/errores, timeout y cancelación encadenada.
- `src/utils/documentos.spec.js`: apertura por identificador original y hash requerido.
- Suite ejecutada con Node 20: 33/33 casos aprobados; 22 casos trazan directamente
  la consulta no administrativa y su coordinación inicial.
- Build local ejecutado con Node 20: aprobado; conserva la advertencia preexistente
  de chunks mayores a 500 kB.
- `git diff --check`: aprobado.
- [NO VERIFICADO] flujo end-to-end con OAS, Elasticsearch y Gestor Documental, y
  validación manual con limitación de red de DevTools.

## Documentos de ejecución

- [Plan](PROY-TOBE-006_visualizacion_no_admin_plan.md)
- [Tareas](PROY-TOBE-006_visualizacion_no_admin_tasks.md)
- [Checklist](PROY-TOBE-006_visualizacion_no_admin_checklist.md)
