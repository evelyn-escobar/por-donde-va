<script setup lang="ts">
import { computed } from 'vue';
import type { Evento } from '../api';
import { cuando, describir, explicacion } from '../textos';

const props = defineProps<{ eventos: Evento[]; origen: string }>();
// Lo más reciente va primero
const recientes = computed(() => [...props.eventos].reverse());
</script>

<template>
  <TransitionGroup name="paso" tag="ol" class="historial" reversed>
    <li v-for="evento in recientes" :key="evento.fecha" :class="evento.estado">
      <strong>{{ describir(evento, origen) }}</strong>
      <time :datetime="evento.fecha">{{ cuando(evento.fecha) }}</time>
      <p v-if="explicacion(evento)">{{ explicacion(evento) }}</p>
      <small v-if="evento.por">Lo registró {{ evento.por }}</small>
    </li>
  </TransitionGroup>
</template>

<style scoped>
.historial { margin: 0; padding: 0; list-style: none; }
li {
  position: relative;
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 0 1rem;
  padding: 0 0 1.1rem 1.9rem;
}
/* La pita que une los pasos */
li::before {
  content: '';
  position: absolute;
  left: 6px;
  top: 0.75em;
  bottom: -0.75em;
  border-left: 2px solid var(--tinta);
}
li:last-child { padding-bottom: 0; }
li:last-child::before { display: none; }
li::after {
  content: '';
  position: absolute;
  left: 0;
  top: 0.4em;
  width: 14px;
  height: 14px;
  border: 2px solid var(--tinta);
  border-radius: 50%;
  background: var(--papel);
}
li:first-child::after { background: var(--tinta); }
li.novedad::after { border-color: var(--rojo); background: var(--rojo); }
li.novedad strong { color: var(--rojo); }
strong { font-weight: 650; }
time { font-size: 0.92rem; color: var(--tinta-media); }
p { grid-column: 1 / -1; margin: 0.15rem 0 0; }
small { grid-column: 1 / -1; font-size: 0.88rem; color: var(--tinta-media); }
/* Un paso nuevo entra resaltado y empuja a los demás */
.paso-move { transition: transform 0.5s; }
.paso-enter-active { transition: opacity 0.5s, background-color 2.5s 0.5s; }
.paso-enter-from { opacity: 0; background-color: var(--resaltador); }
@media (prefers-reduced-motion: reduce) { .paso-move, .paso-enter-active { transition: none; } }
</style>
