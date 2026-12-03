import { describe, expect, it, vi } from "vitest";
import {
  construirHeadersConsulta,
  normalizarOrdenamientoTabla,
  TIMEOUT_CONSULTA_ESTRUCTURA,
  useEstructuraConsulta,
} from "./estructuraConsulta";

const ejecutarInmediatamente = (tarea) => tarea();

const crearDependencias = ({ resultados = [], count = resultados.length } = {}) => {
  return {
    obtenerEstructura: vi.fn(async (id) => ({
      id,
      nombre: `Estructura ${id}`,
      tipo_evidencia: "Tabla",
      activo: true,
      campos: [
        {
          campo_id: `${id}-nombre`,
          nombre_campo: "nombre",
          tipo_campo: "text",
          orden: 1,
          activo: true,
        },
      ],
    })),
    listarData: vi.fn(async () => ({ results: resultados, count })),
    ejecutarConsulta: ejecutarInmediatamente,
  };
};

describe("consulta de estructuras por aspecto", () => {
  it("oculta el hash documental y conserva una acción de consulta", () => {
    const headers = construirHeadersConsulta([
      { nombre_campo: "titulo", tipo_campo: "text", orden: 1, activo: true },
      { nombre_campo: "hash", tipo_campo: "text", orden: 2, activo: true },
      { nombre_campo: "inactivo", tipo_campo: "text", orden: 3, activo: false },
    ], "Documental");

    expect(headers.map((header) => header.key)).toEqual(["titulo", "acciones"]);
  });

  it("traduce el orden del paginador al contrato vigente", () => {
    expect(normalizarOrdenamientoTabla([])).toBe("");
    expect(normalizarOrdenamientoTabla([{ key: "nombre", order: "asc" }])).toBe("nombre");
    expect(normalizarOrdenamientoTabla([{ key: "nombre", order: "desc" }])).toBe("-nombre");
  });

  it("mantiene datos y paginación aislados entre dos tarjetas", async () => {
    const dependenciasA = crearDependencias({
      resultados: [{ id: "a-1", nombre: "A", activo: true }],
      count: 21,
    });
    const dependenciasB = crearDependencias({
      resultados: [{ id: "b-1", nombre: "B", activo: true }],
      count: 1,
    });
    const tarjetaA = useEstructuraConsulta({ id: "a" }, dependenciasA);
    const tarjetaB = useEstructuraConsulta({ id: "b" }, dependenciasB);

    await Promise.all([tarjetaA.inicializar(), tarjetaB.inicializar()]);
    await tarjetaB.inicializar();
    await tarjetaA.actualizarOpciones({
      page: 2,
      itemsPerPage: 25,
      sortBy: [{ key: "nombre", order: "desc" }],
    });

    expect(tarjetaA.paginacion).toMatchObject({
      page: 2,
      itemsPerPage: 25,
      totalItems: 21,
    });
    expect(tarjetaB.paginacion).toMatchObject({
      page: 1,
      itemsPerPage: 10,
      totalItems: 1,
    });
    expect(dependenciasA.listarData).toHaveBeenCalledTimes(2);
    expect(dependenciasA.listarData).toHaveBeenLastCalledWith("a", {
      page: 2,
      page_size: 25,
      ordering: "-nombre",
      activo: true,
    }, {
      signal: expect.any(AbortSignal),
      timeout: TIMEOUT_CONSULTA_ESTRUCTURA,
    });
    expect(dependenciasB.listarData).toHaveBeenCalledTimes(1);
  });

  it("aísla un error sin borrar los datos de otra tarjeta", async () => {
    const dependenciasConError = crearDependencias();
    dependenciasConError.listarData.mockRejectedValueOnce({
      response: { status: 503 },
    });
    const dependenciasExitosa = crearDependencias({
      resultados: [{ id: "ok", nombre: "Disponible", activo: true }],
      count: 1,
    });
    const tarjetaConError = useEstructuraConsulta(
      { id: "error" },
      dependenciasConError
    );
    const tarjetaExitosa = useEstructuraConsulta(
      { id: "ok" },
      dependenciasExitosa
    );

    await Promise.allSettled([
      tarjetaConError.inicializar(),
      tarjetaExitosa.inicializar(),
    ]);

    expect(tarjetaConError.error.value).toContain("No fue posible");
    expect(tarjetaConError.datos.value).toEqual([]);
    expect(tarjetaExitosa.error.value).toBe("");
    expect(tarjetaExitosa.datos.value).toHaveLength(1);
  });

  it("aborta la carga pendiente y no encadena registros tras desmontar", async () => {
    let resolverDefinicion;
    let signalDefinicion;
    const dependencias = crearDependencias();
    dependencias.obtenerEstructura.mockImplementationOnce((id, config) => {
      signalDefinicion = config.signal;

      return new Promise((resolve) => {
        resolverDefinicion = () => resolve({
          id,
          nombre: `Estructura ${id}`,
          tipo_evidencia: "Tabla",
          campos: [],
        });
      });
    });
    const tarjeta = useEstructuraConsulta({ id: "pendiente" }, dependencias);
    const inicializacion = tarjeta.inicializar();

    await Promise.resolve();
    tarjeta.cancelar();

    expect(signalDefinicion.aborted).toBe(true);
    expect(dependencias.obtenerEstructura).toHaveBeenCalledWith("pendiente", {
      signal: expect.any(AbortSignal),
      timeout: TIMEOUT_CONSULTA_ESTRUCTURA,
    });

    resolverDefinicion();
    await expect(inicializacion).rejects.toMatchObject({ name: "AbortError" });
    expect(dependencias.listarData).not.toHaveBeenCalled();
    expect(tarjeta.error.value).toBe("");
    expect(tarjeta.cargando.value).toBe(false);
  });
});
