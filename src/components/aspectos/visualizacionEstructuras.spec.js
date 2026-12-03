import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import {
  createApp,
  defineComponent,
  h,
  nextTick,
  reactive,
} from "vue";
import { createMemoryHistory, createRouter } from "vue-router";
import Swal from "sweetalert2";
import vuetify from "@/plugins/vuetify";
import { camposService } from "@/service/campos.service";
import { estructurasEvidenciasService } from "@/service/estructuras-evidencias.service";
import AspectoCard from "./AspectoCard.vue";
import AspectoEstructurasConsulta from "./AspectoEstructurasConsulta.vue";
import { reiniciarCargaEstructurasAspecto } from "./cargaEstructurasPopup";
import EstructuraDatosTable from "@/components/tablero/EstructuraDatosTable.vue";

const aplicaciones = [];
let popupActual = null;
let obtenerEstructura;
let listarData;

const router = createRouter({
  history: createMemoryHistory(),
  routes: [
    { path: "/", component: { render: () => h("div") } },
    {
      path: "/documentos/:hash",
      name: "documentoVisor",
      component: { render: () => h("div") },
    },
  ],
});

const crearEstructura = (id, aspectoId = "aspecto-1") => ({
  id,
  aspecto_id: aspectoId,
  nombre: `Estructura ${id}`,
  tipo_evidencia: "Tabla",
  orden: Number(String(id).replace(/\D/g, "")) || 1,
  activo: true,
});

const crearDetalle = (id) => ({
  ...crearEstructura(id),
  campos: [
    {
      campo_id: `${id}-nombre`,
      nombre_campo: "nombre",
      tipo_campo: "text",
      orden: 1,
      activo: true,
    },
  ],
});

const crearDiferida = () => {
  let resolve;
  let reject;
  const promise = new Promise((resolver, rechazar) => {
    resolve = resolver;
    reject = rechazar;
  });

  return { promise, resolve, reject };
};

const vaciarTareas = async (vueltas = 12) => {
  for (let indice = 0; indice < vueltas; indice += 1) {
    await Promise.resolve();
  }

  await nextTick();
};

const esperarHasta = async (condicion, intentos = 20) => {
  for (let intento = 0; intento < intentos; intento += 1) {
    await vaciarTareas();

    if (condicion()) {
      return;
    }

    await new Promise((resolve) => setTimeout(resolve, 0));
  }
};

const montar = async (componente, props = {}) => {
  const elemento = document.createElement("div");
  document.body.appendChild(elemento);

  const app = createApp(componente, props);
  app.use(vuetify);
  app.use(router);
  app.mount(elemento);
  aplicaciones.push({ app, elemento });

  await nextTick();
  return elemento;
};

beforeAll(() => {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

beforeEach(() => {
  popupActual = null;

  vi.spyOn(Swal, "fire").mockImplementation((opciones) => {
    popupActual = {
      classList: {
        contains: (clase) => opciones.customClass?.popup?.includes(clase) === true,
      },
    };
    opciones.didOpen?.();
    return Promise.resolve({});
  });
  vi.spyOn(Swal, "showLoading").mockImplementation(() => {});
  vi.spyOn(Swal, "getPopup").mockImplementation(() => popupActual);
  vi.spyOn(Swal, "close").mockImplementation(() => {
    popupActual = null;
  });

  obtenerEstructura = vi
    .spyOn(estructurasEvidenciasService, "obtener")
    .mockImplementation(async (id) => crearDetalle(id));
  listarData = vi
    .spyOn(camposService, "listarData")
    .mockImplementation(async (id) => ({
      results: [{ id: `${id}-registro`, nombre: `Registro ${id}`, activo: true }],
      count: 1,
    }));
});

afterEach(async () => {
  aplicaciones.splice(0).forEach(({ app, elemento }) => {
    app.unmount();
    elemento.remove();
  });
  await vaciarTareas();
  reiniciarCargaEstructurasAspecto();
  vi.restoreAllMocks();
});

describe("visualización de estructuras según rol", () => {
  it("conserva la tabla administrativa sin activar carga de consulta", async () => {
    const elemento = await montar(AspectoCard, {
      aspecto: {
        id: "aspecto-admin",
        nombre: "Aspecto administrativo",
        estructuras_evidencias: [crearEstructura("admin")],
      },
      index: 0,
      abierto: true,
      puedeGestionar: true,
    });

    expect(elemento.textContent).toContain("Estructuras asociadas al aspecto");
    expect(elemento.textContent).toContain("ID");
    expect(elemento.textContent).toContain("Acciones");
    expect(Swal.fire).not.toHaveBeenCalled();
    expect(obtenerEstructura).not.toHaveBeenCalled();
    expect(listarData).not.toHaveBeenCalled();
  });

  it("omite el pop-up y la red para un aspecto sin estructuras", async () => {
    const elemento = await montar(AspectoCard, {
      aspecto: {
        id: "aspecto-consulta",
        nombre: "Aspecto de consulta",
        estructuras_evidencias: [],
      },
      index: 0,
      abierto: true,
      puedeGestionar: false,
    });

    expect(elemento.textContent).toContain(
      "No hay estructuras activas disponibles para consultar"
    );
    expect(elemento.textContent).not.toContain("Estructuras asociadas al aspecto");
    expect(elemento.textContent).not.toContain("Acciones");
    expect(Swal.fire).not.toHaveBeenCalled();
    expect(obtenerEstructura).not.toHaveBeenCalled();
  });
});

describe("carga inicial agregada del aspecto", () => {
  it("abre de inmediato y permanece visible hasta completar una respuesta lenta", async () => {
    const definicion = crearDiferida();
    const datos = crearDiferida();
    obtenerEstructura.mockImplementationOnce((id, config) => {
      expect(config).toMatchObject({
        signal: expect.any(AbortSignal),
        timeout: 30000,
      });
      return definicion.promise;
    });
    listarData.mockImplementationOnce(() => datos.promise);

    await montar(AspectoEstructurasConsulta, {
      estructuras: [crearEstructura("1")],
    });

    expect(Swal.fire).toHaveBeenCalledTimes(1);
    expect(Swal.fire).toHaveBeenCalledWith(expect.objectContaining({
      title: "Cargando estructuras de evidencias",
      text: "Estamos consultando la información del aspecto. Por favor, espere.",
      showConfirmButton: false,
      showCloseButton: false,
    }));
    expect(Swal.showLoading).toHaveBeenCalledTimes(1);
    expect(Swal.close).not.toHaveBeenCalled();

    definicion.resolve(crearDetalle("1"));
    await vaciarTareas();
    expect(listarData).toHaveBeenCalledTimes(1);
    expect(Swal.close).not.toHaveBeenCalled();

    datos.resolve({ results: [], count: 0 });
    await vaciarTareas();
    expect(Swal.close).toHaveBeenCalledTimes(1);
  });

  it("espera errores parciales y conserva el error independiente de la tarjeta", async () => {
    const datosA = crearDiferida();
    const datosB = crearDiferida();
    listarData.mockImplementation((id) => {
      return id === "1" ? datosA.promise : datosB.promise;
    });

    const elemento = await montar(AspectoEstructurasConsulta, {
      estructuras: [crearEstructura("1"), crearEstructura("2")],
    });
    await vaciarTareas();

    datosA.reject({ response: { status: 500 } });
    await vaciarTareas();
    expect(elemento.textContent).toContain(
      "No fue posible cargar el contenido de esta estructura."
    );
    expect(Swal.close).not.toHaveBeenCalled();

    datosB.resolve({
      results: [{ id: "registro-2", nombre: "Disponible", activo: true }],
      count: 1,
    });
    await vaciarTareas();

    expect(elemento.textContent).toContain("Disponible");
    expect(Swal.close).toHaveBeenCalledTimes(1);
  });

  it("cierra con errores generales controlados sin dejar el pop-up bloqueado", async () => {
    obtenerEstructura.mockRejectedValue({ response: { status: 503 } });

    const elemento = await montar(AspectoEstructurasConsulta, {
      estructuras: [crearEstructura("1"), crearEstructura("2")],
    });
    await vaciarTareas();

    expect(elemento.textContent.match(/No fue posible cargar/g)).toHaveLength(2);
    expect(listarData).not.toHaveBeenCalled();
    expect(Swal.close).toHaveBeenCalledTimes(1);
  });

  it("mantiene como máximo cuatro solicitudes con más de cuatro estructuras", async () => {
    const pendientes = [];
    let activas = 0;
    let maximoActivas = 0;

    const respuestaControlada = (crearRespuesta) => (id) => {
      activas += 1;
      maximoActivas = Math.max(maximoActivas, activas);

      return new Promise((resolve) => {
        pendientes.push(() => {
          activas -= 1;
          resolve(crearRespuesta(id));
        });
      });
    };

    obtenerEstructura.mockImplementation(
      respuestaControlada((id) => crearDetalle(id))
    );
    listarData.mockImplementation(
      respuestaControlada(() => ({ results: [], count: 0 }))
    );

    await montar(AspectoEstructurasConsulta, {
      estructuras: Array.from({ length: 6 }, (_, indice) => {
        return crearEstructura(String(indice + 1));
      }),
    });

    for (let ciclo = 0; ciclo < 8 && Swal.close.mock.calls.length === 0; ciclo += 1) {
      await vaciarTareas();
      const lote = pendientes.splice(0);
      lote.forEach((resolver) => resolver());
    }
    await vaciarTareas();

    expect(maximoActivas).toBe(4);
    expect(obtenerEstructura).toHaveBeenCalledTimes(6);
    expect(listarData).toHaveBeenCalledTimes(6);
    expect(Swal.fire).toHaveBeenCalledTimes(1);
    expect(Swal.close).toHaveBeenCalledTimes(1);
  });

  it("mantiene un solo pop-up durante cargas simultáneas de dos aspectos", async () => {
    const datosA = crearDiferida();
    const datosB = crearDiferida();
    listarData.mockImplementation((id) => {
      return id === "a" ? datosA.promise : datosB.promise;
    });
    const Contenedor = defineComponent({
      render: () => h("div", [
        h(AspectoEstructurasConsulta, {
          estructuras: [crearEstructura("a", "aspecto-a")],
        }),
        h(AspectoEstructurasConsulta, {
          estructuras: [crearEstructura("b", "aspecto-b")],
        }),
      ]),
    });

    await montar(Contenedor);
    await vaciarTareas();
    expect(Swal.fire).toHaveBeenCalledTimes(1);

    datosA.resolve({ results: [], count: 0 });
    await vaciarTareas();
    expect(Swal.close).not.toHaveBeenCalled();

    datosB.resolve({ results: [], count: 0 });
    await vaciarTareas();
    expect(Swal.close).toHaveBeenCalledTimes(1);
  });

  it("aborta y libera el pop-up al desmontarse por un cambio de vista", async () => {
    const estado = reactive({ visible: true });
    let signalConsulta;
    obtenerEstructura.mockImplementationOnce((id, config) => {
      signalConsulta = config.signal;

      return new Promise((resolve, reject) => {
        config.signal.addEventListener("abort", () => {
          const error = new Error("Cancelada");
          error.name = "CanceledError";
          reject(error);
        }, { once: true });
      });
    });
    const Vista = defineComponent({
      setup() {
        return () => estado.visible
          ? h(AspectoEstructurasConsulta, {
            estructuras: [crearEstructura("1")],
          })
          : h("div", "Otra ruta");
      },
    });

    await montar(Vista);
    await vaciarTareas();
    expect(signalConsulta.aborted).toBe(false);
    expect(Swal.close).not.toHaveBeenCalled();

    estado.visible = false;
    await nextTick();
    await vaciarTareas();

    expect(signalConsulta.aborted).toBe(true);
    expect(Swal.close).toHaveBeenCalledTimes(1);
    expect(listarData).not.toHaveBeenCalled();
  });

  it("no recarga ni reabre el pop-up al contraer y reabrir el aspecto", async () => {
    const estado = reactive({ abierto: true });
    const aspecto = {
      id: "aspecto-reapertura",
      nombre: "Aspecto persistente",
      estructuras_evidencias: [crearEstructura("1", "aspecto-reapertura")],
    };
    const Vista = defineComponent({
      setup() {
        return () => h(AspectoCard, {
          aspecto,
          index: 0,
          abierto: estado.abierto,
          puedeGestionar: false,
        });
      },
    });

    await montar(Vista);
    await esperarHasta(() => Swal.close.mock.calls.length === 1);
    expect(Swal.close).toHaveBeenCalledTimes(1);

    estado.abierto = false;
    await nextTick();
    estado.abierto = true;
    await nextTick();
    await vaciarTareas();

    expect(obtenerEstructura).toHaveBeenCalledTimes(1);
    expect(listarData).toHaveBeenCalledTimes(1);
    expect(Swal.fire).toHaveBeenCalledTimes(1);
  });

  it("mantiene la paginación en la tarjeta sin reabrir el pop-up general", async () => {
    listarData.mockImplementation(async (id, params) => ({
      results: [{ id: `${id}-${params.page}`, nombre: `Página ${params.page}` }],
      count: 30,
    }));
    const elemento = await montar(AspectoEstructurasConsulta, {
      estructuras: [crearEstructura("1")],
    });
    await esperarHasta(() => Swal.close.mock.calls.length === 1);

    const paginaSiguiente = elemento.querySelector(
      '[aria-label="Página siguiente"]'
    );
    expect(paginaSiguiente).toBeTruthy();
    expect(paginaSiguiente.disabled).toBe(false);

    paginaSiguiente.click();
    await esperarHasta(() => listarData.mock.calls.length === 2);

    expect(listarData).toHaveBeenCalledTimes(2);
    expect(listarData).toHaveBeenLastCalledWith("1", expect.objectContaining({
      page: 2,
      page_size: 10,
    }), expect.any(Object));
    expect(Swal.fire).toHaveBeenCalledTimes(1);
  });

  it("abre documentos de una tarjeta con el identificador original", async () => {
    const documentoId = "689fb690-34de-458e-ba16-cee3ec4b5be7";
    obtenerEstructura.mockResolvedValueOnce({
      ...crearEstructura("documental"),
      tipo_evidencia: "Documental",
      campos: [
        {
          campo_id: "campo-hash",
          nombre_campo: "hash",
          tipo_campo: "text",
          orden: 1,
          activo: true,
        },
      ],
    });
    listarData.mockResolvedValueOnce({
      results: [{ id: "registro-1", hash: documentoId, activo: true }],
      count: 1,
    });
    const ventana = { opener: {} };
    const abrirVentana = vi.spyOn(window, "open").mockReturnValue(ventana);
    const elemento = await montar(AspectoEstructurasConsulta, {
      estructuras: [{
        ...crearEstructura("documental"),
        tipo_evidencia: "Documental",
      }],
    });
    await esperarHasta(() => Swal.close.mock.calls.length === 1);

    elemento.querySelector('[aria-label="Ver documento"]').click();
    await vaciarTareas();

    expect(abrirVentana).toHaveBeenCalledWith(
      expect.stringContaining(`/documentos/${documentoId}`),
      "_blank"
    );
    expect(ventana.opener).toBeNull();
  });
});

describe("paginador reutilizable de estructuras", () => {
  it.each([
    { items: [], total: 0, rango: "0-0 de 0" },
    { items: [{ id: "1", nombre: "Único" }], total: 1, rango: "1-1 de 1" },
  ])("permanece visible para $total registros", async ({ items, total, rango }) => {
    const elemento = await montar(EstructuraDatosTable, {
      page: 1,
      itemsPerPage: 10,
      headers: total === 0
        ? []
        : [{ title: "Nombre", key: "nombre", value: "nombre" }],
      items,
      itemsLength: total,
      loading: false,
    });

    expect(elemento.textContent).toContain("Elementos por página:");
    expect(elemento.textContent).toContain(rango);

    const controles = [
      "Primera página",
      "Página anterior",
      "Página siguiente",
      "Última página",
    ].map((etiqueta) => elemento.querySelector(`[aria-label="${etiqueta}"]`));

    expect(controles.every(Boolean)).toBe(true);
    expect(controles.every((control) => control.disabled)).toBe(true);
  });
});
