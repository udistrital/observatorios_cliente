# PROY-ASIS-008 Tablero de datos y documentos

## Identidad

Sistema `observatorios_cliente`; AS-IS; referencia histórica `102cee4` y
`PROY-TOBE-006/008/010`, 2026-12-03.
Evidencia: `components/tablero/Tablero.vue`, `DocumentoVisor.vue`, servicios de
campos/Gestor y `documentViewer.js`. Verificación estática/unitaria y de build; sin
prueba end-to-end.

## Objetivo y alcance

**Como** usuario autenticado, **quiero** consultar datos y documentos de una
estructura, **para** registrar evidencia y visualizarla. Incluye tablas,
metadatos, carga, reemplazo, eliminación y visor. Excluye implementación interna
del Gestor y garantías transaccionales.

## Requisitos y reglas

| ID | Requisito | Regla |
|---|---|---|
| REQ-TAB-001 | Hidratar estructura por `estructura_id`. | BR-001: tablero consulta estructura y jerarquía relacionada. |
| REQ-TAB-002 | Capturar datos tipados. | BR-002: valida y adapta valores a campos. |
| REQ-TAB-003 | Cargar documento. | BR-003: Gestor primero, CRUD después; `hash` reservado. |
| REQ-TAB-004 | Reemplazar/eliminar. | BR-004: coordina dos servicios con compensación parcial. |
| REQ-TAB-005 | Visualizar PDF/Word/Excel. | BR-005: tablero o tarjeta abre el hash original; visor consulta directamente el Gestor y representa localmente en solo lectura. |
| REQ-TAB-006 | Capturar y abrir enlaces web. | BR-006: Tablas ofrecen `link`, validan HTTP(S) absoluto y muestran vínculos seguros en pestaña nueva. |
| REQ-TAB-007 | Reutilizar contenido en tarjetas de aspecto. | BR-007: tabla/paginador y apertura documental se comparten con la vista no administrativa. |

## Criterios

- **AC-001**: Dado archivo permitido y metadatos válidos, cuando ambos servicios
  responden, entonces el registro aparece con su hash.
- **AC-002**: Dado fallo del CRUD tras carga, entonces el AS-IS puede dejar archivo
  huérfano; no se documenta como éxito.
- **AC-003**: Dado un hash, el tablero o una tarjeta abre `/documentos/{hash}` y el
  visor ejecuta `GET GESTOR_DOCUMENTAL/document/{hash}` con Bearer antes de
  seleccionar la representación por formato.
- **AC-004**: Dado error de visor, entonces se presenta mensaje y reintento.
- **AC-005**: Dado un campo `link`, cuando su valor es HTTP(S) válido, entonces
  se muestra con `noopener noreferrer`; un valor inválido permanece como texto.
- **AC-006**: Cada tarjeta usa tamaño inicial 10 y muestra rango/total y cuatro
  controles de navegación aun con cero o un registro.

## NFR, pruebas y riesgos

[VERIFICADO] no hay límite cliente para archivos; el archivo completo se convierte
a base64. Veinte pruebas cubren utilidades, consulta por estructura y componentes
de rol/paginación; no existe prueba end-to-end. Riesgos: binarios huérfanos,
autorización servidor insuficiente, XSS en mensajes y estructura con solo `hash`
sin metadatos visibles.

El visor activo consulta directamente Gestor y no usa CRUD ni MID para contenido.
El hash no es autorización: no se comprobó ACL usuario/documento ni denegación al
sustituir el ID, por lo que producción permanece bloqueada.
