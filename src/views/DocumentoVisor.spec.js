import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { createApp, h, nextTick } from "vue";
import { createMemoryHistory, createRouter } from "vue-router";
import vuetify from "@/plugins/vuetify";
import gestorDocumentalApi from "@/service/gestorDocumentalService";
import DocumentoVisor from "./DocumentoVisor.vue";

let aplicacion = null;
let elemento = null;

const vaciarTareas = async () => {
  for (let indice = 0; indice < 12; indice += 1) {
    await Promise.resolve();
  }

  await nextTick();
};

beforeAll(() => {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

afterEach(() => {
  aplicacion?.unmount();
  elemento?.remove();
  aplicacion = null;
  elemento = null;
  vi.restoreAllMocks();
});

describe("visor documental por identificador original", () => {
  it("consulta el GET histórico del Gestor con el hash visible en la ruta", async () => {
    const documentoId = "689fb690-34de-458e-ba16-cee3ec4b5be7";
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        {
          path: "/documentos/:hash",
          name: "documentoVisor",
          component: DocumentoVisor,
        },
        {
          path: "/procesos",
          name: "procesos",
          component: { render: () => h("div") },
        },
      ],
    });
    const consultarDocumento = vi
      .spyOn(gestorDocumentalApi, "get")
      .mockRejectedValue({ response: { status: 403 } });
    vi.spyOn(console, "error").mockImplementation(() => {});

    await router.push(`/documentos/${documentoId}`);
    await router.isReady();

    elemento = document.createElement("div");
    document.body.appendChild(elemento);
    aplicacion = createApp(DocumentoVisor);
    aplicacion.use(vuetify);
    aplicacion.use(router);
    aplicacion.mount(elemento);
    await vaciarTareas();

    expect(router.currentRoute.value.params.hash).toBe(documentoId);
    expect(consultarDocumento).toHaveBeenCalledTimes(1);
    expect(consultarDocumento).toHaveBeenCalledWith(
      `document/${encodeURIComponent(documentoId)}`
    );
    expect(elemento.textContent).toContain(
      "Su sesion no tiene autorizacion para consultar este archivo."
    );
  });
});
