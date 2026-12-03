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

export const abrirVisorDocumentoSeguro = async ({
  registro,
  procesoId,
  factorId,
  estructuraId,
  solicitarReferencia,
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

  if (!procesoId || !factorId || !estructuraId) {
    throw new ErrorConsultaDocumento(
      "CONTEXTO_INCOMPLETO",
      "No fue posible validar el contexto del documento seleccionado."
    );
  }

  const pestanaVisor = abrirVentana("about:blank", "_blank");

  if (!pestanaVisor) {
    throw new ErrorConsultaDocumento(
      "VENTANA_BLOQUEADA",
      "Permita las ventanas emergentes para visualizar el documento."
    );
  }

  pestanaVisor.opener = null;

  try {
    const respuesta = await solicitarReferencia({
      proceso_id: procesoId,
      factor_id: factorId,
      estructura_id: estructuraId,
      documento_id: documentoId,
    });
    const referencia = String(respuesta?.referencia || "").trim();

    if (!referencia) {
      throw new ErrorConsultaDocumento(
        "REFERENCIA_INVALIDA",
        "El CRUD no retornó una referencia documental válida."
      );
    }

    const destino = resolverVisor(referencia);

    if (!destino) {
      throw new ErrorConsultaDocumento(
        "REFERENCIA_INVALIDA",
        "No fue posible construir la ruta segura del visor."
      );
    }

    pestanaVisor.location.replace(destino);
  } catch (error) {
    pestanaVisor.close();
    throw error;
  }
};

export const obtenerMensajeConsultaDocumento = (error) => {
  if (error?.codigo === "SIN_ARCHIVO") {
    return {
      titulo: "Sin archivo",
      mensaje: error.message,
      icono: "info",
    };
  }

  if (error?.codigo === "CONTEXTO_INCOMPLETO") {
    return {
      titulo: "Contexto incompleto",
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

  const estado = error?.response?.status || error?.causa?.response?.status;
  const mensaje = estado === 404
    ? "El archivo no pertenece a la estructura seleccionada o ya no está disponible."
    : estado === 401 || estado === 403
      ? "Su sesión no tiene autorización para consultar este archivo."
      : "No fue posible validar el documento seleccionado.";

  return {
    titulo: "Documento no disponible",
    mensaje,
    icono: "error",
  };
};
