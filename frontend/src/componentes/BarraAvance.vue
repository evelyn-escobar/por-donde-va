<script setup lang="ts">
import { computed } from 'vue';
import type { Estado } from '../api';

const props = defineProps<{ estado: Estado }>();

const PASOS = ['Recibido', 'En camino', 'Llegó', 'En reparto', 'Entregado'];
// En una novedad el paquete sigue en la etapa de reparto
const POSICION: Record<Estado, number> = {
  recibido: 0, en_camino: 1, en_bodega: 2, en_reparto: 3, novedad: 3, entregado: 4,
};
const actual = computed(() => POSICION[props.estado]);
</script>

<template>
  <ol class="avance" :class="estado" :style="{ '--hecho': actual / (PASOS.length - 1) }">
    <li
      v-for="(paso, i) in PASOS"
      :key="paso"
      :class="{ hecho: i < actual, actual: i === actual }"
      :aria-current="i === actual ? 'step' : undefined"
    >
      <svg v-if="i === actual" viewBox="-20 -24 40 40" width="38" height="38" aria-hidden="true">
        <rect x="-17" y="-13" width="34" height="26" rx="3" />
        <path d="M-4-13V13M-17-1H17M-4-13c-9-10-14-2 0 0c10-11 16-2 0 0" />
      </svg>
      <span v-else class="nudo"></span>
      {{ i === actual && estado === 'novedad' ? 'Novedad' : paso }}
    </li>
  </ol>
</template>

<style scoped>
.avance {
  position: relative;
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  margin: 1.5rem 0 0;
  padding: 0;
  list-style: none;
}
/* La pita: punteada lo que falta, firme lo que ya recorrió */
.avance::before,
.avance::after {
  content: '';
  position: absolute;
  top: 20px;
  left: 10%;
  width: 80%;
  border-top: 3px dotted var(--tinta-suave);
}
.avance::after {
  width: calc(80% * var(--hecho));
  border-top: 5px solid var(--tinta);
  margin-top: -1px;
}
li {
  z-index: 1;
  display: grid;
  grid-template-rows: 42px auto;
  place-items: center;
  font-size: 0.9rem;
  text-align: center;
  color: var(--tinta-media);
}
.actual { font-weight: 800; color: var(--tinta); }
.nudo { width: 14px; height: 14px; border: 2.5px solid var(--tinta-suave); border-radius: 50%; background: var(--papel); }
.hecho .nudo { border-color: var(--tinta); background: var(--tinta); }
svg rect { fill: var(--resaltador); stroke: var(--tinta); stroke-width: 2.5; }
svg path { fill: none; stroke: var(--tinta); stroke-width: 2.5; stroke-linejoin: round; }
.novedad .actual { color: var(--rojo); }
.entregado .actual { color: var(--verde); }
@media (max-width: 34rem) { li { font-size: 0.78rem; line-height: 1.2; } }
</style>
