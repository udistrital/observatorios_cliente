# Checklist — PROY-TOBE-006

## Funcional

- [x] Administrador conserva listado y acciones.
- [x] No administrador recibe contenido embebido, no enlaces al tablero.
- [x] Solo se distribuyen estructuras activas y ordenadas.
- [x] Tabla y Documental usan datos reales y contratos vigentes.
- [x] Cada tarjeta conserva paginador visible con cero o un registro.
- [x] Página, tamaño, total, datos y error están aislados por instancia.
- [x] No existen acciones de escritura en las tarjetas.
- [x] El tablero individual continúa compilando con el componente compartido.

## Carga inicial

- [x] Pop-up inmediato, centrado, con spinner, fondo y textos definidos.
- [x] Sin botones, cierre exterior ni cierre mediante Escape.
- [x] Espera todas las tarjetas mediante promesas reales, incluidos errores.
- [x] Un solo diálogo permanece mientras cargan varios aspectos.
- [x] Se conserva el máximo de cuatro solicitudes concurrentes.
- [x] Timeout de 30 segundos y cancelación al desmontar/cambiar de vista.
- [x] Sin pop-up para administración, aspectos vacíos, reapertura o paginación.
- [x] Cada error continúa visible y aislado en su tarjeta.

## Seguridad e integración

- [x] Documentos usan hash original y el mismo visor interno del tablero.
- [x] Hash documental no se presenta como columna.
- [x] Enlaces solo navegan si son HTTP(S) válidos y usan `noopener noreferrer`.
- [x] No se modificaron endpoints, mappings ni servicios externos.
- [ ] Backend rechaza mutaciones por rol. **Bloqueado:** no existe autenticación ni
  autorización de roles en el CRUD general; registrado como limitación verificada.

## Calidad

- [x] `npm run test -- --run`: 33/33 casos aprobados con Node 20.
- [x] `npm run build:local`: aprobado con Node 20.
- [x] `git diff --check`: sin errores.
- [ ] Prueba visual/E2E con servicios reales.
- [ ] Prueba manual con red limitada en DevTools.
