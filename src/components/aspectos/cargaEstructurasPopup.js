import Swal from "sweetalert2";

const CLASE_POPUP_CARGA = "popup-carga-estructuras";

export const crearCoordinadorCargaEstructuras = (dialogo = Swal) => {
  const cargasActivas = new Set();
  let secuencia = 0;
  let popupSolicitado = false;

  const esPopupCargaActual = () => {
    return dialogo.getPopup?.()?.classList?.contains(CLASE_POPUP_CARGA) === true;
  };

  const mostrarPopup = () => {
    if (popupSolicitado) {
      return;
    }

    popupSolicitado = true;

    dialogo.fire({
      title: "Cargando estructuras de evidencias",
      text: "Estamos consultando la información del aspecto. Por favor, espere.",
      allowOutsideClick: false,
      allowEscapeKey: false,
      showConfirmButton: false,
      showCloseButton: false,
      backdrop: "rgba(39, 40, 63, 0.48)",
      customClass: {
        popup: `popup-personalizado ${CLASE_POPUP_CARGA}`,
        title: "titulo-alerta-personalizado",
      },
      didOpen: () => {
        dialogo.showLoading();
      },
    });
  };

  const iniciar = (aspectoId = "") => {
    const token = `${String(aspectoId || "aspecto")}:${++secuencia}`;
    cargasActivas.add(token);
    mostrarPopup();
    return token;
  };

  const finalizar = (token) => {
    if (!token || !cargasActivas.delete(token) || cargasActivas.size > 0) {
      return;
    }

    popupSolicitado = false;

    if (esPopupCargaActual()) {
      dialogo.close();
    }
  };

  const reiniciar = () => {
    cargasActivas.clear();
    popupSolicitado = false;

    if (esPopupCargaActual()) {
      dialogo.close();
    }
  };

  return {
    iniciar,
    finalizar,
    reiniciar,
    cantidadActiva: () => cargasActivas.size,
  };
};

const coordinadorGlobal = crearCoordinadorCargaEstructuras();

export const iniciarCargaEstructurasAspecto = (aspectoId) => {
  return coordinadorGlobal.iniciar(aspectoId);
};

export const finalizarCargaEstructurasAspecto = (token) => {
  coordinadorGlobal.finalizar(token);
};

export const reiniciarCargaEstructurasAspecto = () => {
  coordinadorGlobal.reiniciar();
};
