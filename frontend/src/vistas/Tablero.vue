<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { api, type Cifras } from '../api';
import ColumnasPorDia from '../componentes/ColumnasPorDia.vue';
import { ultimoCambio } from '../sesion';
import { cargarRed, ciudad, duracion, MOTIVOS } from '../textos';

const PERIODOS = [7, 30, 90];
const dias = ref(30);
const cifras = ref<Cifras | null>(null);
const error = ref('');

async function cargar() {
  const pedidos = dias.value;
  try {
    const [datos] = await Promise.all([api.tablero(pedidos), cargarRed()]);
    if (pedidos !== dias.value) return;
    cifras.value = datos;
    error.value = '';
  } catch (e) {
    error.value = (e as Error).message;
  }
}
watch(dias, cargar, { immediate: true });
watch(ultimoCambio, (cambio) => cambio && cambio.tipo !== 'solicitudes' && cargar());

const porciento = (parte: number, total: number) => `${total ? Math.round((parte / total) * 100) : 0} %`;
const masUsada = computed(() => Math.max(1, ...(cifras.value?.rutas.map((r) => r.cantidad) ?? [])));
const masComun = computed(() => Math.max(1, ...(cifras.value?.motivos.map((m) => m.cantidad) ?? [])));
const novedades = computed(() => (cifras.value?.motivos ?? []).reduce((n, m) => n + m.cantidad, 0));
</script>

<template>
  <main class="tablero">
    <div class="titulo">
      <h1>Tablero</h1>
      <div class="periodos" role="group" aria-label="Período">
        <button v-for="p in PERIODOS" :key="p" :aria-pressed="dias === p" @click="dias = p">{{ p }} días</button>
      </div>
    </div>

    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <template v-if="cifras">
      <RouterLink v-if="cifras.sinMoverse" :to="{ name: 'mostrador', query: { quietos: 1 } }" class="alerta">
        <strong>{{ cifras.sinMoverse === 1 ? '1 paquete lleva' : `${cifras.sinMoverse} paquetes llevan` }} más de dos días sin moverse.</strong>
        <span>Revisarlos</span>
      </RouterLink>

      <section class="hoja">
        <h2>Paquetes recibidos en los últimos {{ dias }} días</h2>
        <dl class="casillero cifras">
          <div><dt>Recibidos</dt><dd>{{ cifras.recibidos }}</dd></div>
          <div><dt>Ya entregados</dt><dd>{{ cifras.entregados }} <small>{{ porciento(cifras.entregados, cifras.recibidos) }}</small></dd></div>
          <div><dt>Tuvieron novedad</dt><dd>{{ cifras.conNovedad }} <small>{{ porciento(cifras.conNovedad, cifras.recibidos) }}</small></dd></div>
          <div><dt>Tiempo promedio de entrega</dt><dd class="tiempo">{{ cifras.horasEntrega === null ? 'Sin entregas' : duracion(cifras.horasEntrega) }}</dd></div>
        </dl>
        <ColumnasPorDia :dias="cifras.porDia" />
      </section>

      <div class="dos">
        <section class="hoja">
          <h2>Rutas con más paquetes</h2>
          <table v-if="cifras.rutas.length">
            <thead><tr><th scope="col">Ruta</th><th scope="col">Paquetes</th><th scope="col">Tarda en promedio</th></tr></thead>
            <tbody>
              <tr v-for="r in cifras.rutas" :key="r.origen + r.destino">
                <th scope="row">{{ ciudad(r.origen) }} a {{ ciudad(r.destino) }}</th>
                <td class="barra"><i :style="{ width: `${(r.cantidad / masUsada) * 65}%` }"></i>{{ r.cantidad }}</td>
                <td>{{ r.horas === null ? 'Sin entregas' : duracion(r.horas) }}</td>
              </tr>
            </tbody>
          </table>
          <p v-else>No se recibieron paquetes en este período.</p>
        </section>

        <section class="hoja">
          <h2>Por qué no se pudo entregar</h2>
          <table v-if="novedades">
            <tbody>
              <tr v-for="m in cifras.motivos" :key="m.motivo">
                <th scope="row">{{ MOTIVOS[m.motivo] }}</th>
                <td class="barra"><i :style="{ width: `${(m.cantidad / masComun) * 65}%` }"></i>{{ m.cantidad }}</td>
              </tr>
            </tbody>
          </table>
          <p v-else>No hubo novedades en este período.</p>
        </section>
      </div>
    </template>
  </main>
</template>

<style scoped>
.tablero { display: grid; gap: 1.5rem; padding: 1rem var(--margen) 3rem; }
.titulo { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1rem; }
h1 { margin: 0; font-size: clamp(2.2rem, 4.5vw, 3.4rem); font-weight: 900; font-stretch: 122%; line-height: 1; letter-spacing: -0.03em; }
h2 { margin: 0 0 1.1rem; font-size: 1.3rem; font-weight: 800; font-stretch: 106%; line-height: 1.2; }
.periodos { display: flex; gap: 0.3rem; }
.periodos button { padding: 0.35rem 0.7rem; border: 0; border-radius: 6px; background: none; font-weight: 600; }
.periodos button:hover { text-decoration: underline; text-underline-offset: 0.2em; }
.periodos [aria-pressed='true'] { background: var(--tinta); color: var(--papel); }

.alerta { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0.3rem 1.5rem; padding: 0.9rem 1.2rem; border-radius: 8px; background: var(--resaltador); text-decoration: none; }
.alerta span { font-weight: 650; text-decoration: underline; text-underline-offset: 0.2em; }

.cifras { grid-template-columns: 1fr 1fr 1fr 1.7fr; }
.cifras dd { font-size: clamp(1.6rem, 3vw, 2.3rem); font-weight: 850; font-stretch: 110%; line-height: 1.25; }
.cifras small { font-size: 1rem; font-weight: 600; font-stretch: 100%; color: var(--tinta-media); }
.cifras .tiempo { overflow-wrap: normal; }

.dos { display: grid; grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr); gap: 1.5rem; align-items: start; }
table { width: 100%; border-collapse: collapse; }
thead th { padding-bottom: 0.4rem; font-size: 0.88rem; font-weight: 500; text-align: left; color: var(--tinta-media); }
tbody th { font-weight: 600; text-align: left; }
tbody th, td { padding: 0.45rem 1rem 0.45rem 0; }
.barra { width: 34%; white-space: nowrap; font-weight: 700; font-variant-numeric: tabular-nums; }
.barra i { display: inline-block; height: 0.85rem; margin-right: 0.5rem; border-radius: 0 4px 4px 0; background: var(--tinta); vertical-align: -0.08em; }
.error { margin: 0; color: var(--rojo); font-weight: 650; }

@media (max-width: 60rem) { .dos { grid-template-columns: minmax(0, 1fr); } }
@media (max-width: 44rem) {
  .cifras { grid-template-columns: 1fr 1fr; }
  .cifras div:first-child, .cifras div:last-child { grid-column: 1 / -1; }
}
@media (max-width: 34rem) {
  .barra { width: 26%; }
  .barra i { display: none; }
  .dos section + section .barra i { display: inline-block; }
  .dos section + section .barra { width: 45%; }
}
</style>
