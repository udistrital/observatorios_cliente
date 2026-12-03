# Ejecución y despliegue AS-IS

## Referencia

Historial `102cee4`/`210cf22` más la implementación local de `PROY-TOBE-010`,
inspeccionado el 2026-12-03. No se contactaron servicios externos ni se realizó verificación
end-to-end.

## Requisitos y scripts confirmados

Fuente única: `package.json`.

```bash
npm install
npm run dev
npm run dev:local
npm run dev:pruebas
npm run dev:prod
npm run build
npm run build:local
npm run build:pruebas
npm run build:prod
npm run preview
npm run test -- --run
```

- [VERIFICADO] No existe script `lint`.
- [VERIFICADO] `dev:*` usa `127.0.0.1:4200`.
- [VERIFICADO] `build` presupone `src/environments/environment.js`; los scripts
  por ambiente lo generan mediante copia.
- [VERIFICADO] Vitest usa `jsdom`, declarado como dependencia de desarrollo.

## Configuración por ambiente

No se usan `.env` ni claves `VITE_*`. Los archivos fuente son:

- `src/environments/environment.local.js`
- `src/environments/environment.pruebas.js`
- `src/environments/environment.producion.js`

Nombres documentables: `MAIN_BACKEND`, `GESTOR_DOCUMENTAL`,
`ID_TIPO_DOCUMENTO_GESTOR_DOCUMENTAL`, `TOKEN`, `CONFIGURACION_SERVICE` y
`ASSETS_SERVICE`. No se reproducen valores de ambientes remotos.

## Build y contenedor

- [VERIFICADO] `Dockerfile` usa Node 18 para `npm install` y `npm run build`, luego
  Nginx.
- [VERIFICADO] Un checkout limpio no contiene el `environment.js` ignorado y el
  Dockerfile no ejecuta un script `build:<ambiente>`.
- [VERIFICADO] No hay `.dockerignore`; `COPY . .` puede incorporar artefactos del
  host al contexto.
- [VERIFICADO] `docker-compose-prod.yml` publica 4200 del host hacia 80.
- [VERIFICADO] Nginx tiene fallback SPA, pero no se identificaron CSP ni cabeceras
  adicionales de seguridad.
- [NO VERIFICADO] Build Docker efectivo con el checkout actual.

## CI/CD

- Drone ejecuta Sonar y publica/despliega según rama.
- [VERIFICADO] No ejecuta tests ni lint.
- [VERIFICADO] `develop` no ejecuta un build de entrega en el pipeline observado.
- [VERIFICADO] Node 18 puede divergir de restricciones de dependencias transitivas
  resueltas por el lock; el fallo efectivo no fue reproducido.
- [NO VERIFICADO] Rollback, espera de estabilidad y controles externos.

## Verificaciones seguras

```bash
npm run test -- --run
npm run build:local
```

Vitest cubre utilidades, visor, enlaces, tarjetas y carga inicial. `build:local`
modifica el archivo ignorado `environment.js`, no el código versionado. El
2026-12-03 se ejecutaron 33 casos y el build local; ambos terminaron correctamente.
No se abrió navegador ni se contactaron CRUD, Elasticsearch o Gestor.

## Troubleshooting

| Síntoma | Evidencia y comprobación |
|---|---|
| Falta `environment.js` | Ejecutar un script `dev:*` o `build:*`; no crear configuración ad hoc. |
| Navega pero CRUD no recibe Bearer | La mayoría de servicios CRUD solo lee `localStorage`; `campos.service.js` reconoce también `sessionStorage`. |
| Visor agota tiempo | El GET directo al Gestor tiene timeout cliente de 100 s. Revisar gateway/Gestor sin registrar token, hash ni contenido. |
| Hash falla en `/documentos/...` | Confirmar que el hash original sigue activo y que `GESTOR_DOCUMENTAL` corresponde al ambiente; no existe una referencia `v1_` ni un POST previo al CRUD. |

## Compatibilidad y puerta de producción

- Desplegar el cliente restaurado antes o simultáneamente con el CRUD que retira
  `/campos/documentos/*`; retirar primero el API produce 404 en clientes antiguos.
- Enlaces históricos `/documentos/v1_...` no son compatibles: se interpretan como
  hash y el Gestor los rechazará.
- **Producción bloqueada:** la revisión estática no demuestra ACL por documento en
  el Gestor y no se ejecutó una prueba E2E de denegación al cambiar el ID.
| Ruta directa de panel falla | Comprobar stores de observatorio/panel y parámetros; algunos no se hidratan. |
| DELETE 204 no retorna datos | `peticionAPI` tiene tratamiento especial de 200. |

## Operación no cubierta

- [NO VERIFICADO] SLO, métricas reales de navegador, monitoreo de errores, CSP del
  gateway, cache/CDN, rollback y recuperación.
- [PROPUESTA] Esos controles requieren definición TO-BE y evidencia de plataforma.
