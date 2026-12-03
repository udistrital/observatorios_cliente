import { describe, expect, it, vi } from "vitest";
import {
  abrirVisorDocumento,
  ErrorConsultaDocumento,
} from "./documentos";

describe("apertura del visor documental", () => {
  it("abre la ruta con el identificador original sin solicitar referencias", () => {
    const ventana = {
      opener: {},
    };
    const abrirVentana = vi.fn(() => ventana);

    abrirVisorDocumento({
      registro: { hash: "documento-original" },
      resolverVisor: (hash) => `/documentos/${hash}`,
      abrirVentana,
    });

    expect(abrirVentana).toHaveBeenCalledWith(
      "/documentos/documento-original",
      "_blank"
    );
    expect(ventana.opener).toBeNull();
  });

  it("no abre una ventana cuando el registro no tiene identificador", () => {
    const abrirVentana = vi.fn();

    expect(() => abrirVisorDocumento({
      registro: {},
      resolverVisor: vi.fn(),
      abrirVentana,
    })).toThrow(ErrorConsultaDocumento);

    expect(abrirVentana).not.toHaveBeenCalled();
  });
});
