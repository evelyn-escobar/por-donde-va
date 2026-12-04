<script setup lang="ts">
import type { Estado } from '../api';
import { ESTADOS } from '../textos';

// El círculo se llena a medida que el paquete se acerca a su destino
defineProps<{ estado: Estado }>();
const PARTE: Record<Estado, number> = {
  recibido: 0, en_camino: 25, en_bodega: 50, en_reparto: 75, novedad: 75, entregado: 100,
};
</script>

<template>
  <span class="marca" :class="estado">
    <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
      <circle cx="10" cy="10" r="8.5" class="borde" />
      <circle
        v-if="estado !== 'novedad'"
        cx="10"
        cy="10"
        r="4.25"
        class="lleno"
        pathLength="100"
        :stroke-dasharray="`${PARTE[estado]} 100`"
        transform="rotate(-90 10 10)"
      />
      <path v-else d="M10 5v6M10 13.6v1.4" class="alerta" />
    </svg>
    {{ ESTADOS[estado] }}
  </span>
</template>

<style scoped>
.marca { display: inline-flex; align-items: center; gap: 0.45rem; font-weight: 650; white-space: nowrap; }
.borde { fill: none; stroke: currentColor; stroke-width: 2; }
.lleno { fill: none; stroke: currentColor; stroke-width: 8.5; }
.alerta { stroke: var(--papel); stroke-width: 2.6; }
.novedad { color: var(--rojo); }
.novedad .borde { fill: currentColor; }
.entregado { color: var(--verde); }
</style>
