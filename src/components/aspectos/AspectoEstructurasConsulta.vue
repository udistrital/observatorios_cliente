<template>
  <section class="estructuras-consulta" aria-label="Contenido de estructuras de evidencia">
    <v-alert
      v-if="estructurasVisibles.length === 0"
      type="info"
      variant="tonal"
    >
      No hay estructuras activas disponibles para consultar en este aspecto.
    </v-alert>

    <EstructuraConsultaCard
      v-for="estructura in estructurasVisibles"
      v-else
      ref="tarjetasConsulta"
      :key="estructura.id"
      :estructura="estructura"
      :proceso-id="procesoId"
      :factor-id="factorId"
    />
  </section>
</template>

<script setup>
import { computed, nextTick, onBeforeMount, onBeforeUnmount, onMounted, ref } from "vue";
import EstructuraConsultaCard from "./EstructuraConsultaCard.vue";
import { ordenarPorOrden } from "@/utils/orden";
import {
  finalizarCargaEstructurasAspecto,
  iniciarCargaEstructurasAspecto,
} from "./cargaEstructurasPopup";

const props = defineProps({
  estructuras: {
    type: Array,
    default: () => [],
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

const estructurasVisibles = computed(() => {
  const idsIncluidos = new Set();

  return ordenarPorOrden(
    props.estructuras.filter((estructura) => {
      const id = estructura?.id;

      if (!id || estructura.activo === false || idsIncluidos.has(id)) {
        return false;
      }

      idsIncluidos.add(id);
      return true;
    })
  );
});

const tarjetasConsulta = ref([]);
const cargaInicialCompleta = ref(false);
let tokenCarga = null;
let componenteDesmontado = false;

const activarCargaInicial = () => {
  if (
    cargaInicialCompleta.value ||
    tokenCarga ||
    estructurasVisibles.value.length === 0
  ) {
    return;
  }

  tokenCarga = iniciarCargaEstructurasAspecto(
    estructurasVisibles.value[0]?.aspecto_id || "aspecto"
  );
};

const cerrarCargaInicial = () => {
  if (!tokenCarga) {
    return;
  }

  finalizarCargaEstructurasAspecto(tokenCarga);
  tokenCarga = null;
};

const cargarTarjetasIniciales = async () => {
  if (estructurasVisibles.value.length === 0) {
    cargaInicialCompleta.value = true;
    return;
  }

  activarCargaInicial();

  try {
    await nextTick();

    const tareas = tarjetasConsulta.value.map((tarjeta) => {
      return Promise.resolve().then(() => tarjeta.cargarInicial());
    });

    await Promise.allSettled(tareas);

    if (!componenteDesmontado) {
      cargaInicialCompleta.value = true;
    }
  } finally {
    cerrarCargaInicial();
  }
};

onBeforeMount(() => {
  activarCargaInicial();
});

onMounted(() => {
  cargarTarjetasIniciales();
});

onBeforeUnmount(() => {
  componenteDesmontado = true;
  cerrarCargaInicial();
});
</script>

<style scoped>
.estructuras-consulta {
  display: flex;
  flex-direction: column;
  gap: 16px;
  width: 100%;
  min-width: 0;
}
</style>
