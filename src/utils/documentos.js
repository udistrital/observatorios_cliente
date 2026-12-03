export class ErrorConsultaDocumento extends Error {
  constructor(codigo, mensaje, causa = null) {
    super(mensaje);
    this.name = "ErrorConsultaDocumento";
    this.codigo = codigo;
    this.causa = causa;
  }
}

export const obtenerHashDocumento = (registro = {}) => {
  return String(
    registro?.hash ||
    registro?.Hash ||
    registro?.enlace ||
    registro?.Enlace ||
    ""
  ).trim();
};

export const abrirVisorDocumento = ({
  registro,
  resolverVisor,
  abrirVentana = (...args) => window.open(...args),
}) => {
  const documentoId = obtenerHashDocumento(registro);

  if (!documentoId) {
    throw new ErrorConsultaDocumento(
      "SIN_ARCHIVO",
      "Este registro no tiene un documento asociado."
    );
  }

  const destino = resolverVisor(documentoId);

  if (!destino) {
    throw new ErrorConsultaDocumento(
      "RUTA_INVALIDA",
      "No fue posible construir la ruta del visor."
    );
  }

  const pestanaVisor = abrirVentana(destino, "_blank");

  if (!pestanaVisor) {
    throw new ErrorConsultaDocumento(
      "VENTANA_BLOQUEADA",
      "Permita las ventanas emergentes para visualizar el documento."
    );
  }

  pestanaVisor.opener = null;
};

export const obtenerMensajeConsultaDocumento = (error) => {
  if (error?.codigo === "SIN_ARCHIVO") {
    return {
      titulo: "Sin archivo",
      mensaje: error.message,
      icono: "info",
    };
  }

  if (error?.codigo === "RUTA_INVALIDA") {
    return {
      titulo: "Documento no disponible",
      mensaje: error.message,
      icono: "error",
    };
  }

  if (error?.codigo === "VENTANA_BLOQUEADA") {
    return {
      titulo: "Ventana bloqueada",
      mensaje: error.message,
      icono: "info",
    };
  }

  return {
    titulo: "Documento no disponible",
    mensaje: "No fue posible abrir el documento seleccionado.",
    icono: "error",
  };
};
