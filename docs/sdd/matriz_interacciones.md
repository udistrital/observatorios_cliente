# Matriz de interacciones AS-IS

Referencia: checkouts locales con cliente `PROY-TOBE-010` y retiro de CRUD
`PROY-TOBE-008`, inspeccionados el 2026-12-03.

| ID | Estado | Origen | Destino | Disparador/contrato | Respuesta y actualización UI | Fallos/efectos | Evidencia |
|---|---|---|---|---|---|---|---|
| INT-CLI-001 | [VERIFICADO] activo | Router/App | OAS | Web component entrega token/usuario. | Store de usuario y navegación. | Hidratación asíncrona; espera finita. | `App.vue`; `router/index.js`; `userStore.js` |
| INT-CLI-002 | [VERIFICADO] activo | Pantallas de jerarquía | CRUD | REST sobre procesos, factores, características, aspectos y estructuras usando `MAIN_BACKEND`. | Recarga listas/stores y muestra diálogo. | Error heterogéneo; Bearer solo desde `localStorage`. | `src/service/*.service.js`; componentes de dominio |
| INT-CLI-003 | [VERIFICADO] activo | Tablero | CRUD | Campos y registros en `/campos/...`; `tipo_campo: link` envía URL HTTP(S) o `null`. | Actualiza estructura, tabla y paginación; representa enlaces seguros. | ID posicional, rechazo 400 de URL inválida; limpieza elimina solo metadatos. | `campos.service.js`; `Tablero.vue`; `utils/enlaces.js` |
| INT-CLI-004 | [VERIFICADO] activo | Tablero | Gestor Documental | `POST document/uploadAnyFormat` con arreglo y base64. | Extrae enlace y continúa por INT-CLI-003. | Si falla CRUD puede quedar archivo huérfano. | `gestorDocumentalService.js`; `Tablero.vue` |
| INT-CLI-005 | [VERIFICADO] retirado | Tablero/visor | CRUD | El POST de referencias y el GET de contenido cifrado fueron eliminados. | No hay tráfico `/campos/documentos/*` desde el cliente. | Clientes antiguos reciben 404 tras retirar el API. | historial `210cf22`; `PROY-TOBE-009`; CRUD `PROY-TOBE-008` |
| INT-CLI-006 | [VERIFICADO] activo | Tablero | Gestor Documental | `DELETE document/{hash}` después de eliminar/reemplazar metadato. | Confirma o advierte operación parcial. | Puede quedar binario huérfano. | `Tablero.vue`; servicio Gestor |
| INT-CLI-007 | [VERIFICADO] activo | Panel/administración | CRUD | Dashboards, gráficos, constructor y observatorios. | Actualiza paneles/diálogos. | Rutas de gráfica permitidas a no admin; backend sin autorización verificada. | `components/panel/`; `components/administracion/` |
| INT-CLI-008 | [VERIFICADO] legado / [INFERIDO] no operativo | Componentes `archivos/` | MID | `POST/PUT /documento` sobre base vacía. | Pretende registrar evidencia. | Mismo origen, sin Bearer; MID usa `datosArchivo` incompatible. | `AgregarArchivo.vue`; `RegistroArchiGestion.vue`; MID local |
| INT-CLI-009 | [VERIFICADO] activo | Visor | Gestor Documental | GET `document/{hash}` con Bearer de `localStorage` o `sessionStorage`, sin body/query y timeout 100 s. | Recibe JSON y representa PDF/Word/Excel localmente sin cambiar el renderizado. | 401/403/404 y fallos de red se muestran en el visor; ACL por documento no demostrada. | `DocumentoVisor.vue`; `gestorDocumentalService.js`; `documentViewer.js` |
| INT-CLI-010 | [VERIFICADO] activo | Tablero y tarjetas | Router/visor | `abrirVisorDocumento` extrae el hash y abre `/documentos/{hash}` sin `window.opener`. | El mismo flujo se usa en vista administrativa y no administrativa. | Enlaces `v1_` antiguos dejan de funcionar; bloqueo de popup se reporta. | `utils/documentos.js`; `Tablero.vue`; `EstructuraConsultaCard.vue` |
| INT-CLI-011 | [VERIFICADO] legado | `components/archivos/ArchivosVista.vue` | Gestor Documental | GET directo `document/{hash}` del componente anterior. | Pretende mostrar el archivo en el módulo legado. | Comparte destino, pero no el visor moderno ni su renderizado. | `ArchivosVista.vue`; `gestorDocumentalService.js` |
| INT-CLI-012 | [VERIFICADO] activo | Aspecto/tarjetas de consulta | CRUD | Al abrir un aspecto no admin, GET de detalle por estructura y GET `/campos/datos/{id}/` con `page`, `page_size`, `ordering` y `activo=true`; timeout 30 s, señal de cancelación y máximo cuatro consultas concurrentes. | Un pop-up global espera definición y primera página de todas las tarjetas mediante tokens/`allSettled`; paginación y errores permanecen aislados. | Desmontar aborta y libera el token; errores no bloquean otras tarjetas. El CRUD no aplica ACL por proceso/estructura ni autorización de rol; sin E2E. | `AspectoEstructurasConsulta.vue`; `cargaEstructurasPopup.js`; `EstructuraConsultaCard.vue`; `estructuraConsulta.js` |

## Compatibilidad

- Cambios de contrato deben actualizar esta matriz, servicios, contrato CRUD y
  criterios de aceptación de la spec afectada.
- El control visual por rol no sustituye autorización del API.
- `GESTOR_DOCUMENTAL` gobierna carga/consulta/reemplazo/eliminación y es el destino
  directo del visor activo; no debe confundirse con MID.
- Producción está bloqueada hasta demostrar autorización por documento y denegación
  al sustituir el hash.
- No se copian URLs de ambientes ni tokens en documentación.
