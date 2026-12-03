import { computed, reactive, ref, unref } from "vue";
import { camposService } from "@/service/campos.service";
import { estructurasEvidenciasService } from "@/service/estructuras-evidencias.service";
import { ejecutarConsultaEvidencias } from "@/utils/limiteConcurrencia";

export const OPCIONES_ELEMENTOS_POR_PAGINA = [
  { title: "10", value: 10 },
  { title: "25", value: 25 },
  { title: "50", value: 50 },
  { title: "100", value: 100 },
];

export const TIMEOUT_CONSULTA_ESTRUCTURA = 30000;

export const esTipoDocumental = (tipo = "") => {
  return ["documental", "archivos"].includes(String(tipo).toLowerCase());
};

export const esCampoHash = (campo = {}) => {
  return String(campo?.nombre_campo || "").trim().toLowerCase() === "hash";
};

export const normalizarCamposConsulta = (campos = []) => {
  if (!Array.isArray(campos)) {
    return [];
  }

  return campos
    .filter((campo) => campo?.nombre_campo && campo.activo !== false)
    .map((campo, index) => {
      const orden = Number(campo.orden ?? index + 1);

      return {
        ...campo,
        orden: Number.isFinite(orden) ? orden : index + 1,
        nombre_campo: String(campo.nombre_campo).trim(),
        tipo_campo: campo.tipo_campo || "text",
      };
    })
    .sort((a, b) => a.orden - b.orden);
};

export const obtenerCamposVisibles = (campos = [], tipoEvidencia = "") => {
  const camposNormalizados = normalizarCamposConsulta(campos);

  if (!esTipoDocumental(tipoEvidencia)) {
    return camposNormalizados;
  }

  return camposNormalizados.filter((campo) => !esCampoHash(campo));
};

export const construirHeadersConsulta = (campos = [], tipoEvidencia = "") => {
  const headers = obtenerCamposVisibles(campos, tipoEvidencia).map((campo) => ({
    title: campo.nombre_campo,
    key: campo.nombre_campo,
    value: campo.nombre_campo,
    align: "center",
    sortable: true,
  }));

  if (esTipoDocumental(tipoEvidencia)) {
    headers.push({
      title: "Acciones",
      key: "acciones",
      value: "acciones",
      align: "center",
      sortable: false,
    });
  }

  return headers;
};

export const obtenerCamposEnlaceConsulta = (campos = []) => {
  return normalizarCamposConsulta(campos).filter((campo) => {
    return campo.tipo_campo === "link";
  });
};

export const obtenerValorCampoConsulta = (item, campo) => {
  const nombre = campo?.nombre_campo;
  const registro = item?.raw || item;

  if (
    nombre &&
    registro &&
    Object.prototype.hasOwnProperty.call(registro, nombre)
  ) {
    return registro[nombre];
  }

  return item?.columns?.[nombre];
};

export const normalizarOrdenamientoTabla = (sortBy = []) => {
  const orden = Array.isArray(sortBy) ? sortBy[0] : null;

  if (!orden?.key) {
    return "";
  }

  return orden.order === "desc" ? `-${orden.key}` : orden.key;
};

export const obtenerMensajeErrorConsulta = (error) => {
  const estado = error?.response?.status;

  if (estado === 401 || estado === 403) {
    return "Su sesión no tiene autorización para consultar esta estructura.";
  }

  if (estado === 404) {
    return "La estructura ya no está disponible.";
  }

  return "No fue posible cargar el contenido de esta estructura.";
};

export const useEstructuraConsulta = (estructuraFuente, dependencias = {}) => {
  const obtenerEstructura = dependencias.obtenerEstructura ||
    estructurasEvidenciasService.obtener;
  const listarData = dependencias.listarData || camposService.listarData;
  const ejecutarConsulta = dependencias.ejecutarConsulta ||
    ejecutarConsultaEvidencias;

  const estructuraDetalle = ref(null);
  const campos = ref([]);
  const datos = ref([]);
  const error = ref("");
  const cargandoDefinicion = ref(false);
  const cargandoDatos = ref(false);
  const inicializada = ref(false);
  const ordering = ref("");

  const paginacion = reactive({
    page: 1,
    itemsPerPage: 10,
    totalItems: 0,
  });

  const estructuraBase = computed(() => unref(estructuraFuente) || {});
  const estructura = computed(() => ({
    ...estructuraBase.value,
    ...(estructuraDetalle.value || {}),
  }));
  const tipoEvidencia = computed(() => {
    return estructura.value.tipo_evidencia || estructura.value.tipo || "";
  });
  const esDocumental = computed(() => esTipoDocumental(tipoEvidencia.value));
  const camposVisibles = computed(() => {
    return obtenerCamposVisibles(campos.value, tipoEvidencia.value);
  });
  const headers = computed(() => {
    return construirHeadersConsulta(campos.value, tipoEvidencia.value);
  });
  const camposEnlace = computed(() => {
    return obtenerCamposEnlaceConsulta(camposVisibles.value);
  });
  const cargando = computed(() => {
    return cargandoDefinicion.value || cargandoDatos.value;
  });

  let promesaInicializacion = null;
  let promesaDatos = null;
  let firmaDatosEnCurso = "";
  let secuenciaDatos = 0;
  let cancelada = false;
  const controladoresActivos = new Set();

  const ejecutarSolicitud = async (solicitud) => {
    const controlador = new AbortController();
    controladoresActivos.add(controlador);

    try {
      return await ejecutarConsulta(() => solicitud({
        signal: controlador.signal,
        timeout: TIMEOUT_CONSULTA_ESTRUCTURA,
      }));
    } finally {
      controladoresActivos.delete(controlador);
    }
  };

  const verificarCancelacion = () => {
    if (!cancelada) {
      return;
    }

    const errorCancelacion = new Error("La consulta fue cancelada.");
    errorCancelacion.name = "AbortError";
    throw errorCancelacion;
  };

  const cargarDefinicion = async () => {
    if (estructuraDetalle.value) {
      return estructuraDetalle.value;
    }

    const estructuraId = estructuraBase.value.id;

    if (!estructuraId) {
      throw new Error("La estructura no tiene un identificador válido.");
    }

    const detalle = await ejecutarSolicitud((config) => {
      return obtenerEstructura(estructuraId, config);
    });
    verificarCancelacion();
    estructuraDetalle.value = detalle;
    campos.value = normalizarCamposConsulta(detalle?.campos || []);

    return detalle;
  };

  const cargarDatos = async ({ forzar = false } = {}) => {
    const estructuraId = estructura.value.id;

    if (!estructuraId) {
      return;
    }

    const parametros = {
      page: paginacion.page,
      page_size: paginacion.itemsPerPage,
      ordering: ordering.value,
      activo: true,
    };
    const firma = JSON.stringify([estructuraId, parametros]);

    if (!forzar && firma === firmaDatosEnCurso && promesaDatos) {
      return promesaDatos;
    }

    const solicitudActual = ++secuenciaDatos;
    firmaDatosEnCurso = firma;
    cargandoDatos.value = true;
    error.value = "";

    const solicitud = ejecutarSolicitud((config) => {
      return listarData(estructuraId, parametros, config);
    })
      .then((respuesta) => {
        if (solicitudActual !== secuenciaDatos) {
          return;
        }

        const resultados = Array.isArray(respuesta?.results)
          ? respuesta.results
          : [];

        datos.value = resultados.filter((registro) => registro.activo !== false);
        paginacion.totalItems = Number(respuesta?.count) || 0;
      })
      .catch((errorConsulta) => {
        if (solicitudActual === secuenciaDatos && !cancelada) {
          datos.value = [];
          paginacion.totalItems = 0;
          error.value = obtenerMensajeErrorConsulta(errorConsulta);
        }

        throw errorConsulta;
      })
      .finally(() => {
        if (solicitudActual === secuenciaDatos) {
          cargandoDatos.value = false;
        }

        if (firmaDatosEnCurso === firma) {
          firmaDatosEnCurso = "";
          promesaDatos = null;
        }
      });

    promesaDatos = solicitud;
    return solicitud;
  };

  const inicializar = async ({ forzar = false } = {}) => {
    if (inicializada.value && !forzar) {
      return;
    }

    if (promesaInicializacion && !forzar) {
      return promesaInicializacion;
    }

    cancelada = false;
    cargandoDefinicion.value = !estructuraDetalle.value;
    error.value = "";

    promesaInicializacion = (async () => {
      try {
        await cargarDefinicion();
        verificarCancelacion();
        cargandoDefinicion.value = false;
        await cargarDatos({ forzar });
        inicializada.value = true;
      } catch (errorConsulta) {
        if (!cancelada) {
          error.value = obtenerMensajeErrorConsulta(errorConsulta);
        }
        throw errorConsulta;
      } finally {
        cargandoDefinicion.value = false;
        promesaInicializacion = null;
      }
    })();

    return promesaInicializacion;
  };

  const actualizarOpciones = async (opciones = {}) => {
    const nuevaPagina = Number(opciones.page) || 1;
    const nuevoTamano = Number(opciones.itemsPerPage) || 10;
    const nuevoOrdenamiento = normalizarOrdenamientoTabla(opciones.sortBy);
    const cambio = nuevaPagina !== paginacion.page ||
      nuevoTamano !== paginacion.itemsPerPage ||
      nuevoOrdenamiento !== ordering.value;

    if (!cambio) {
      return;
    }

    paginacion.page = nuevaPagina;
    paginacion.itemsPerPage = nuevoTamano;
    ordering.value = nuevoOrdenamiento;

    if (!inicializada.value) {
      return inicializar();
    }

    return cargarDatos();
  };

  const reintentar = () => inicializar({ forzar: true });

  const cancelar = () => {
    cancelada = true;
    secuenciaDatos += 1;
    cargandoDefinicion.value = false;
    cargandoDatos.value = false;

    controladoresActivos.forEach((controlador) => controlador.abort());
    controladoresActivos.clear();
  };

  return {
    estructura,
    campos,
    camposVisibles,
    camposEnlace,
    headers,
    datos,
    error,
    cargando,
    esDocumental,
    tipoEvidencia,
    paginacion,
    inicializar,
    cargarDatos,
    actualizarOpciones,
    reintentar,
    cancelar,
  };
};
