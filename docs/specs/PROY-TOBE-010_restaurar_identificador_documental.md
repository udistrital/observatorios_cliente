# PROY-TOBE-010 Restaurar visor por identificador documental

## Identidad

| Campo | Valor |
|---|---|
| Sistema dueño | `observatorios_cliente` |
| Estado | implementado; despliegue a producción bloqueado |
| Fecha | 2026-12-03 |
| Evidencia histórica | padre `102cee4` del cambio `210cf22` |
| Dependencia coordinada | CRUD `PROY-TOBE-009` |

## Historia de usuario

**Como** usuario autenticado de Observatorios, **quiero** abrir PDF, Word y Excel
mediante el identificador original, **para** recuperar el flujo funcional anterior
sin referencias temporales y conservar el visor local de solo lectura.

## Alcance y contrato recuperado

- Ruta Vue Router: `/documentos/:hash`.
- Apertura compartida desde `Tablero.vue` y `EstructuraConsultaCard.vue` mediante
  `abrirVisorDocumento`.
- Consulta: `GET {GESTOR_DOCUMENTAL}document/{encodeURIComponent(hash)}`.
- Sin body, query params, cifrado, emisión previa ni TTL.
- Headers del cliente Axios: `Content-Type: application/json` y, cuando existe,
  `Authorization: Bearer <access_token>` desde `localStorage` o `sessionStorage`.
- Timeout: 100 segundos.
- Respuesta esperada del contrato histórico: JSON con metadatos `file:content` y
  contenido `file` en base64.
- Se conservan carga, edición, reemplazo, eliminación, tarjetas, enlaces,
  paginación, roles y procesamiento local PDF/DOC/DOCX/XLS/XLSX.

## Criterios de aceptación

1. La URL contiene el identificador original y la pestaña nueva no conserva
   `window.opener`.
2. Tablero y tarjetas usan la misma función de apertura.
3. No se solicita `/campos/documentos/referencias/` ni se consume
   `/campos/documentos/{referencia}/`.
4. El visor usa el servicio/configuración del Gestor de cada ambiente y conserva
   Bearer sin colocarlo en URL.
5. Los formatos y estados de error existentes continúan operativos.
6. Cliente y CRUD se despliegan coordinadamente; enlaces `v1_` antiguos se
   reconocen como incompatibles.

## Seguridad y puerta de producción

El hash visible no es una credencial. La inspección estática de
`gestor_documental_mid` encontró validación de formato y existencia/actividad por
`documentos_crud`, pero no uso del Bearer ni ACL Atlas/usuario-documento. No se
dispone de entorno E2E para demostrar la denegación al sustituir el ID.

**Producción queda bloqueada** hasta implementar autorización efectiva por objeto
y aprobar una prueba con un usuario que intente recuperar un documento ajeno.

## Compatibilidad y verificación

- Publicar este cliente antes o simultáneamente con el CRUD que retira las rutas;
  un CRUD nuevo con cliente antiguo devuelve 404.
- Las referencias `/documentos/v1_...` no pueden resolverse como hashes originales.
- Vitest cubre apertura compartida, tarjetas y GET histórico del visor. El build y
  las verificaciones ejecutadas se registran en la entrega; no sustituyen E2E.
