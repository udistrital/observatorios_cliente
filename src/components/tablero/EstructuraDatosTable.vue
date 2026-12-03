<template>
  <div class="estructura-datos-table">
    <v-data-table-server
      :page="page"
      :items-per-page="itemsPerPage"
      :headers="headers"
      :items="items"
      :items-length="itemsLength"
      :loading="loading"
      :items-per-page-options="OPCIONES_ELEMENTOS_POR_PAGINA"
      density="compact"
      items-per-page-text="Elementos por página:"
      page-text="{0}-{1} de {2}"
      first-page-label="Primera página"
      prev-page-label="Página anterior"
      next-page-label="Página siguiente"
      last-page-label="Última página"
      item-value="id"
      class="tabla-registros"
      no-data-text="No se encontraron datos"
      :aria-label="ariaLabel"
      @update:options="$emit('update:options', $event)"
    >
      <template #loading>
        <v-skeleton-loader type="table" />
      </template>

      <template
        v-for="campo in camposEnlace"
        :key="campo.campo_id || campo.nombre_campo"
        #[`item.${campo.nombre_campo}`]="{ item }"
      >
        <a
          v-if="obtenerEnlace(item, campo)"
          :href="obtenerEnlace(item, campo)"
          target="_blank"
          rel="noopener noreferrer"
          class="enlace-tabla"
          @click.stop
        >
          {{ obtenerEnlace(item, campo) }}
        </a>
        <span v-else>{{ formatearValor(obtenerValorCampoConsulta(item, campo)) }}</span>
      </template>

      <template v-if="$slots.acciones" #item.acciones="{ item }">
        <slot name="acciones" :item="item" />
      </template>
    </v-data-table-server>
  </div>
</template>

<script setup>
import { normalizarEnlaceHttp } from "@/utils/enlaces";
import {
  OPCIONES_ELEMENTOS_POR_PAGINA,
  obtenerValorCampoConsulta,
} from "./estructuraConsulta";

defineProps({
  page: {
    type: Number,
    default: 1,
  },
  itemsPerPage: {
    type: Number,
    default: 10,
  },
  headers: {
    type: Array,
    default: () => [],
  },
  items: {
    type: Array,
    default: () => [],
  },
  itemsLength: {
    type: Number,
    default: 0,
  },
  loading: {
    type: Boolean,
    default: false,
  },
  camposEnlace: {
    type: Array,
    default: () => [],
  },
  ariaLabel: {
    type: String,
    default: "Registros de la estructura",
  },
});

defineEmits(["update:options"]);

const formatearValor = (valor) => {
  return String(valor ?? "").trim() || "—";
};

const obtenerEnlace = (item, campo) => {
  return normalizarEnlaceHttp(obtenerValorCampoConsulta(item, campo));
};
</script>

<style scoped>
.estructura-datos-table {
  width: 100%;
  max-width: 100%;
  overflow-x: auto;
}

.tabla-registros {
  min-width: 100%;
  border-radius: 0;
}

.enlace-tabla {
  color: #1565c0;
  overflow-wrap: anywhere;
  text-decoration: underline;
  text-underline-offset: 2px;
}

.enlace-tabla:hover,
.enlace-tabla:focus-visible {
  color: #0d47a1;
}

:deep(.v-table__wrapper) {
  overflow-x: auto;
}

:deep(.v-data-table__td),
:deep(.v-data-table__th) {
  text-align: center !important;
  vertical-align: middle !important;
  white-space: nowrap;
}

:deep(.v-data-table__th .v-data-table-header__content) {
  justify-content: center !important;
}

:deep(.v-data-table__td) {
  font-size: 12px !important;
}

:deep(.v-data-table__th) {
  background: #e7f1fa;
  font-size: 11px !important;
  font-weight: 900 !important;
  letter-spacing: 0.03em;
  text-transform: uppercase;
}

:deep(.v-data-table-footer) {
  min-width: max-content;
}

@media (max-width: 700px) {
  :deep(.v-data-table-footer) {
    align-items: flex-start;
    flex-wrap: wrap;
    justify-content: flex-start;
  }
}
</style>
