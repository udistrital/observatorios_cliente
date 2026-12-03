# Backlog SDD — observatorios_cliente

| ID | Spec propuesta | Valor | Riesgo | Esfuerzo | Dependencias | Evidencia base AS-IS |
|---|---|---|---|---|---|---|
| PROY-TOBE-001 | Estandarización cliente HTTP (axios/interceptores/timeout/errores) | Alto | Medio | M | `src/service/conexion_api.js`, `src/service/gestorDocumentalService.js` | `docs/specs/PROY-ASIS-003_flujo_documental_mid.md` |
| PROY-TOBE-002 | Contrato funcional de errores UI para flujos CRUD y documental | Alto | Alto | M | `observatorios_crud`, `observatorios_mid` | `docs/specs/PROY-ASIS-006_datos_y_contratos.md` |
| PROY-TOBE-003 | Guardas de navegación por rol con matriz explícita de permisos | Medio | Medio | S | `src/router/index.js`, `src/stores/userStore.js` | `docs/specs/PROY-ASIS-001_ruteo_control_acceso.md` |
| PROY-TOBE-004 | Validación de carga masiva con feedback por registro fallido | Alto | Medio | M | `src/components/tablero/CargarArchivo.vue`, endpoints CRUD | `docs/specs/PROY-ASIS-002_carga_masiva_datos.md` |
| PROY-TOBE-005 | Gestión de procesos desde panel principal | Alto | Medio | M | `src/views/Espacios.vue`, `src/components/procesos/ProcesoFactores.vue`, `src/router/index.js` | `docs/specs/PROY-TOBE-005_gestion_procesos_panel_principal.md` |
| PROY-TOBE-006 | [IMPLEMENTADO] Consulta directa de estructuras por aspecto para no administradores, con carga inicial agregada | Alto | Medio | M | `AspectoCard.vue`, `AspectoEstructurasConsulta.vue`, `cargaEstructurasPopup.js`, `EstructuraConsultaCard.vue`, `observatorios_crud` | `docs/specs/PROY-ASIS-007_gestion_jerarquia_evidencias.md`; sin E2E |
| PROY-TOBE-008 | Tipo Enlace para campos de estructuras Tabla | Alto | Medio | S | `observatorios_crud`, `src/components/tablero/Tablero.vue` | `docs/specs/PROY-ASIS-008_tablero_y_documentos.md` |
| PROY-TOBE-009 | [RETIRADO/HISTÓRICO] Visor documental mediante referencia cifrada validada por CRUD | Alto | No vigente | M | `observatorios_crud`, Gestor Documental | Reemplazado por `PROY-TOBE-010` |
| PROY-TOBE-010 | [IMPLEMENTADO; PRODUCCIÓN BLOQUEADA] Restaurar visor por identificador original y GET directo al Gestor | Alto | Crítico pendiente | S | `observatorios_crud`, Gestor Documental, `Tablero.vue`, `EstructuraConsultaCard.vue`, `DocumentoVisor.vue` | Historial `102cee4`/`210cf22`; sin E2E ni ACL comprobada |

## Nota
- Convención vigente de requerimientos nuevos: `PROY-TOBE-XXX`.
