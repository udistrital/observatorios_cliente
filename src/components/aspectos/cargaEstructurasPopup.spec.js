import { describe, expect, it, vi } from "vitest";
import { crearCoordinadorCargaEstructuras } from "./cargaEstructurasPopup";

const crearDialogo = () => {
  let popup = null;

  const dialogo = {
    fire: vi.fn((opciones) => {
      popup = {
        classList: {
          contains: (clase) => opciones.customClass.popup.includes(clase),
        },
      };
      opciones.didOpen();
    }),
    showLoading: vi.fn(),
    close: vi.fn(() => {
      popup = null;
    }),
    getPopup: vi.fn(() => popup),
  };

  return dialogo;
};

describe("coordinador global del pop-up de estructuras", () => {
  it("muestra de inmediato el texto y spinner sin acciones manuales", () => {
    const dialogo = crearDialogo();
    const coordinador = crearCoordinadorCargaEstructuras(dialogo);

    coordinador.iniciar("aspecto-1");

    expect(dialogo.fire).toHaveBeenCalledTimes(1);
    expect(dialogo.fire).toHaveBeenCalledWith(expect.objectContaining({
      title: "Cargando estructuras de evidencias",
      text: "Estamos consultando la información del aspecto. Por favor, espere.",
      allowOutsideClick: false,
      allowEscapeKey: false,
      showConfirmButton: false,
      showCloseButton: false,
    }));
    expect(dialogo.showLoading).toHaveBeenCalledTimes(1);
  });

  it("mantiene un único pop-up hasta finalizar todos los aspectos", () => {
    const dialogo = crearDialogo();
    const coordinador = crearCoordinadorCargaEstructuras(dialogo);
    const cargaA = coordinador.iniciar("aspecto-a");
    const cargaB = coordinador.iniciar("aspecto-b");

    expect(dialogo.fire).toHaveBeenCalledTimes(1);
    expect(coordinador.cantidadActiva()).toBe(2);

    coordinador.finalizar(cargaA);
    expect(dialogo.close).not.toHaveBeenCalled();
    expect(coordinador.cantidadActiva()).toBe(1);

    coordinador.finalizar(cargaB);
    expect(dialogo.close).toHaveBeenCalledTimes(1);
    expect(coordinador.cantidadActiva()).toBe(0);
  });
});
