<template>
  <article class="estructura-consulta-card" :aria-labelledby="tituloId">
    <header class="estructura-consulta-card__header">
      <div>
        <span class="estructura-consulta-card__label">Estructura de evidencia</span>
        <h6 :id="tituloId">{{ estructura.nombre || "Estructura sin nombre" }}</h6>
      </div>

      <v-chip size="small" :color="colorTipo" variant="tonal">
        {{ tipoEvidencia || "Sin tipo" }}
      </v-chip>
    </header>

    <div class="estructura-consulta-card__body">
      <v-alert
        v-if="error"
        type="error"
        variant="tonal"
        density="compact"
        class="mb-3"
      >
        <div class="estructura-consulta-card__error">
          <span>{{ error }}</span>
          <v-btn
            size="small"
            variant="text"
            color="error"
            prepend-icon="mdi-refresh"
            @click="reintentarSinPropagar"
          >
            Reintentar
          </v-btn>
        </div>
      </v-alert>

      <v-alert
        v-if="!cargando && !error && camposVisibles.length === 0"
        type="info"
        variant="tonal"
        density="compact"
        class="mb-3"
      >
        {{ mensajeSinCampos }}
      </v-alert>

      <EstructuraDatosTable
        :page="paginacion.page"
        :items-per-page="paginacion.itemsPerPage"
        :headers="headers"
        :items="datos"
        :items-length="paginacion.totalItems"
        :loading="cargando"
        :campos-enlace="camposEnlace"
        :aria-label="`Registros de ${estructura.nombre || 'la estructura'}`"
        @update:options="actualizarOpcionesSinPropagar"
      >
        <template v-if="esDocumental" #acciones="{ item }">
          <div class="acciones-consulta">
            <v-btn
              variant="tonal"
              icon
              size="x-small"
              color="primary"
              title="Ver documento"
              aria-label="Ver documento"
              @click="verDocumento(item)"
            >
              <v-icon size="16">mdi-file-eye</v-icon>
            </v-btn>
          </div>
        </template>
      </EstructuraDatosTable>
    </div>
  </article>
</template>

<script setup>
import { computed, onBeforeUnmount, toRef, useId } from "vue";
import { useRouter } from "vue-router";
import Swal from "sweetalert2";
import EstructuraDatosTable from "@/components/tablero/EstructuraDatosTable.vue";
import { useEstructuraConsulta } from "@/components/tablero/estructuraConsulta";
import { camposService } from "@/service/campos.service";
import {
  abrirVisorDocumentoSeguro,
  obtenerMensajeConsultaDocumento,
} from "@/utils/documentos";

const props = defineProps({
  estructura: {
    type: Object,
    required: true,
  },
  procesoId: {
    type: [String, Number],
    default: "",
  },
  factorId: {
    type: [String, Number],
    default: "",
  },
});

const router = useRouter();
const tituloId = `estructura-consulta-${useId()}`;

const {
  estructura,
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
  actualizarOpciones,
  reintentar,
  cancelar,
} = useEstructuraConsulta(toRef(props, "estructura"));

const colorTipo = computed(() => {
  return esDocumental.value ? "primary" : "success";
});

const mensajeSinCampos = computed(() => {
  return esDocumental.value
    ? "La estructura no tiene metadatos visibles configurados."
    : "La estructura no tiene campos configurados para mostrar registros.";
});

const actualizarOpcionesSinPropagar = (opciones) => {
  actualizarOpciones(opciones).catch(() => {});
};

const reintentarSinPropagar = () => {
  reintentar().catch(() => {});
};

const verDocumento = async (item) => {
  try {
    await abrirVisorDocumentoSeguro({
      registro: item?.raw || item,
      procesoId: props.procesoId,
      factorId: props.factorId,
      estructuraId: estructura.value.id,
      solicitarReferencia: (payload) => {
        return camposService.solicitarReferenciaDocumento(payload);
      },
      resolverVisor: (referencia) => {
        return router.resolve({
          name: "documentoVisor",
          params: { referencia },
        }).href;
      },
    });
  } catch (errorDocumento) {
    const mensaje = obtenerMensajeConsultaDocumento(errorDocumento);

    await Swal.fire({
      title: mensaje.titulo,
      text: mensaje.mensaje,
      icon: mensaje.icono,
      width: "420px",
      customClass: {
        popup: "popup-personalizado",
        title: "titulo-alerta-personalizado",
        confirmButton: "confirmacion-alerta-personalizado",
      },
      buttonsStyling: false,
    });
  }
};

const cargarInicial = () => {
  return inicializar();
};

defineExpose({
  cargarInicial,
});

onBeforeUnmount(() => {
  cancelar();
});
</script>

<style scoped>
.estructura-consulta-card {
  overflow: hidden;
  width: 100%;
  border: 1px solid #c3d7e8;
  border-radius: 12px;
  background: #ffffff;
  box-shadow: 0 4px 14px rgba(25, 55, 90, 0.08);
}

.estructura-consulta-card__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 13px 16px;
  border-bottom: 1px solid #d7e7f4;
  background: #f5f8fc;
}

.estructura-consulta-card__label {
  display: block;
  margin-bottom: 3px;
  color: #607d9a;
  font-size: 10px;
  font-weight: 900;
  letter-spacing: 0.07em;
  text-transform: uppercase;
}

.estructura-consulta-card__header h6 {
  margin: 0;
  color: #2f4774;
  font-size: 15px;
  font-weight: 900;
  line-height: 1.3;
  overflow-wrap: anywhere;
}

.estructura-consulta-card__body {
  min-width: 0;
  padding: 12px;
}

.estructura-consulta-card__error {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.acciones-consulta {
  display: flex;
  align-items: center;
  justify-content: center;
}

@media (max-width: 700px) {
  .estructura-consulta-card__header,
  .estructura-consulta-card__error {
    align-items: flex-start;
    flex-direction: column;
  }
}
</style>
