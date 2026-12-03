# Plan — PROY-TOBE-006

## Decisión técnica

Mantener intacta la rama administrativa de `AspectoCard` y agregar una rama de
consulta compuesta por tarjetas. Extraer la tabla/paginador y la apertura del visor
para que la ruta individual y la vista embebida compartan comportamiento.

La carga inicial se coordina en el contenedor del aspecto con
`Promise.allSettled`. Un coordinador SweetAlert global usa un token por aspecto para
evitar cierres prematuros cuando hay aperturas simultáneas. Cada tarjeta expone la
promesa de inicialización, conserva su paginación local y cancela sus GET al
desmontar.

## Secuencia

1. Reutilizar la validación `ADMIN_OBSERVATORIOS` recibida desde `Estructuras.vue`.
2. Montar tarjetas únicamente al primer despliegue del aspecto y conservarlas al
   contraerlo.
3. Consultar detalle y registros con endpoints GET vigentes y `activo=true`.
4. Mantener estado y paginación dentro de cada instancia de tarjeta.
5. Limitar concurrencia y descartar respuestas tardías obsoletas.
6. Mostrar el pop-up solo durante la carga inicial agregada y cerrarlo al asentarse
   todas las tarjetas o al desmontar el aspecto.
7. Coordinar varios aspectos con tokens globales y aplicar timeout de 30 segundos y
   `AbortController` sin cambiar endpoints.
8. Reutilizar el flujo de apertura por hash original y la tabla en el tablero actual.
9. Cubrir roles, carga lenta, concurrencia, errores, cancelación, reapertura,
   paginación y documentos con Vitest.
10. Actualizar spec, backlog y matrices SDD.

## Compatibilidad

No cambia rutas, payloads, respuestas, Elasticsearch, Gestor Documental ni tipos de
evidencia. La ruta individual continúa disponible y la rama administrativa no se
rediseña.

## Riesgos

- Muchos cuadros pueden generar varias consultas: mitigado con carga perezosa,
  deduplicación y máximo cuatro solicitudes concurrentes.
- Una solicitud sin respuesta puede bloquear la espera agregada: mitigado con
  timeout finito, cancelación al desmontar y cierre del token en `finally`.
- Dos aspectos pueden cargar en paralelo: mitigado con un conjunto global de tokens
  y un solo diálogo que se cierra al liberar el último.
- El API no autoriza mutaciones por rol: documentado como brecha fuera del alcance
  compatible de este cambio frontend.
