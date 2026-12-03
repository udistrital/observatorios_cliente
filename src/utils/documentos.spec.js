import { describe, expect, it, vi } from "vitest";
import {
  abrirVisorDocumentoSeguro,
  ErrorConsultaDocumento,
} from "./documentos";

describe("apertura segura de documentos", () => {
  it("solicita una referencia al CRUD y abre únicamente la ruta opaca", async () => {
    const replace = vi.fn();
    const ventana = {
      opener: {},
      location: { replace },
      close: vi.fn(),
    };
    const solicitarReferencia = vi.fn(async () => ({ referencia: "v1_opaca" }));

    await abrirVisorDocumentoSeguro({
      registro: { hash: "documento-privado" },
      procesoId: "proceso",
      factorId: "factor",
      estructuraId: "estructura",
      solicitarReferencia,
      resolverVisor: (referencia) => `/documentos/${referencia}`,
      abrirVentana: () => ventana,
    });

    expect(solicitarReferencia).toHaveBeenCalledWith({
      proceso_id: "proceso",
      factor_id: "factor",
      estructura_id: "estructura",
      documento_id: "documento-privado",
    });
    expect(ventana.opener).toBeNull();
    expect(replace).toHaveBeenCalledWith("/documentos/v1_opaca");
    expect(replace.mock.calls[0][0]).not.toContain("documento-privado");
  });

  it("no abre una ventana cuando falta el contexto", async () => {
    const abrirVentana = vi.fn();

    await expect(abrirVisorDocumentoSeguro({
      registro: { hash: "documento" },
      procesoId: "",
      factorId: "factor",
      estructuraId: "estructura",
      solicitarReferencia: vi.fn(),
      resolverVisor: vi.fn(),
      abrirVentana,
    })).rejects.toBeInstanceOf(ErrorConsultaDocumento);

    expect(abrirVentana).not.toHaveBeenCalled();
  });
});
