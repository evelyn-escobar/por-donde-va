<script setup lang="ts">
import { ref } from 'vue';
import type { Rastreo } from '../api';
import { ciudad, cuando, explicacion, peso, respuesta, separarGuia } from '../textos';
import AyudaPaquete from './AyudaPaquete.vue';
import BarraAvance from './BarraAvance.vue';
import CodigoBarras from './CodigoBarras.vue';
import Historial from './Historial.vue';

const props = defineProps<{ envio: Rastreo; version: number }>();

const ultimo = () => props.envio.eventos[props.envio.eventos.length - 1];
const copiado = ref('');

async function copiar() {
  try {
    await navigator.clipboard.writeText(location.href);
    copiado.value = 'Enlace copiado';
  } catch {
    copiado.value = 'Copia la dirección desde la barra del navegador';
  }
  setTimeout(() => (copiado.value = ''), 2500);
}
</script>

<template>
  <article class="hoja guia">
    <header>
      <CodigoBarras :guia="envio.guia" />
      <div>
        <p class="numero">{{ separarGuia(envio.guia) }}</p>
        <p class="copia">Copia del destinatario</p>
      </div>
    </header>

    <h1 aria-live="polite"><mark>{{ respuesta(envio) }}</mark></h1>
    <p v-if="envio.estado === 'novedad' && explicacion(ultimo())" class="nota">{{ explicacion(ultimo()) }}</p>
    <div class="firma">
      <p class="actualizado">
        Último movimiento: {{ cuando(ultimo().fecha) }}
        <template v-if="envio.estado !== 'entregado'"><br />Esta página se actualiza sola.</template>
      </p>
      <div v-if="envio.estado === 'entregado'" class="sello" aria-hidden="true">
        <span>Entregado</span>
        <small>{{ ciudad(ultimo().ciudad) }}</small>
      </div>
    </div>

    <BarraAvance :estado="envio.estado" />

    <dl class="casillero">
      <div><dt>Envía</dt><dd>{{ envio.remitente }}</dd></div>
      <div><dt>Recibe</dt><dd>{{ envio.destinatario }}</dd></div>
      <div><dt>Contiene</dt><dd>{{ envio.contenido }}</dd></div>
      <div><dt>Pesa</dt><dd>{{ peso(envio.pesoKg) }}</dd></div>
    </dl>

    <h2>Recorrido</h2>
    <Historial :eventos="envio.eventos" :origen="envio.ruta[0]" />

    <AyudaPaquete :guia="envio.guia" :estado="envio.estado" :version="version" />

    <footer>
      <RouterLink to="/" class="boton">Buscar otra guía</RouterLink>
      <button class="boton secundario" @click="copiar">Copiar enlace</button>
      <span role="status">{{ copiado }}</span>
    </footer>
  </article>
</template>

<style scoped>
header { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem 1.25rem; }
header p { margin: 0; }
.numero { font-size: 1.45rem; font-weight: 800; line-height: 1.1; font-variant-numeric: tabular-nums; }
.copia { font-size: 0.9rem; color: var(--tinta-media); }
h1 {
  margin: 1.9rem 0 0.7rem;
  font-size: clamp(1.75rem, 3.4vw, 2.6rem);
  font-weight: 850;
  font-stretch: 112%;
  line-height: 1.22;
  letter-spacing: -0.015em;
  text-wrap: balance;
}
/* Resaltador pasado a mano sobre la respuesta */
mark {
  padding: 0.02em 0.16em;
  margin-left: -0.16em;
  border-radius: 0.14em 0.3em 0.1em 0.26em;
  background: linear-gradient(to bottom, transparent 12%, var(--resaltador) 12% 92%, transparent 92%);
  color: inherit;
  -webkit-box-decoration-break: clone;
  box-decoration-break: clone;
}
h2 { margin: 2rem 0 0.9rem; font-size: 1.15rem; font-weight: 750; }
.nota { margin: 0 0 0.4rem; font-size: 1.1rem; font-weight: 600; color: var(--rojo); }
.actualizado { margin: 0; color: var(--tinta-media); }
.firma { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 1rem; }
.casillero { margin: 1.6rem 0 0; }
footer { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; margin-top: 2rem; }

.sello {
  margin: 0.2rem 0.6rem -0.6rem 0;
  display: grid;
  padding: 0.35rem 0.8rem 0.45rem;
  border: 4px solid var(--verde);
  border-radius: 8px;
  color: var(--verde);
  text-align: center;
  rotate: -9deg;
  mix-blend-mode: multiply;
  animation: sellar 0.28s 1.9s cubic-bezier(0.3, 0, 0.6, 1) backwards;
}
.sello span { font-size: 1.55rem; font-weight: 900; font-stretch: 120%; line-height: 1.05; }
.sello small { font-size: 0.9rem; font-weight: 650; }
@keyframes sellar { from { opacity: 0; scale: 2.1; } }
@media (prefers-reduced-motion: reduce) { .sello { animation: none; } }
</style>
