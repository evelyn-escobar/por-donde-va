<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { api, type Muestra, type Rastreo } from '../api';
import CampoGuia from '../componentes/CampoGuia.vue';
import HojaGuia from '../componentes/HojaGuia.vue';
import MapaRuta from '../componentes/MapaRuta.vue';
import MarcaEstado from '../componentes/MarcaEstado.vue';
import { enVivo } from '../en-vivo';
import { cargarRed, ciudad, separarGuia } from '../textos';

const props = defineProps<{ guia?: string }>();
const router = useRouter();

const numero = ref('');
const envio = ref<Rastreo | null>(null);
const error = ref('');
const buscando = ref(false);
const ejemplos = ref<Muestra[]>([]);
const resaltada = ref(''); // al señalar un ejemplo, su ruta se destaca en el mapa

function buscar() {
  const faltan = 10 - numero.value.length;
  if (faltan > 0) {
    error.value =
      faltan === 10
        ? 'Escribe los 10 números de la guía.'
        : `${faltan === 1 ? 'Falta 1 número' : `Faltan ${faltan} números`}. La guía tiene 10.`;
    return;
  }
  if (numero.value === props.guia) rastrear();
  else router.push({ name: 'guia', params: { guia: numero.value } });
}

// La dirección de la página manda: si cambia la guía, se consulta de nuevo
async function rastrear() {
  const { guia } = props;
  error.value = '';
  if (!guia) {
    envio.value = null;
    numero.value = '';
    return;
  }
  numero.value = guia.replace(/\D/g, '').slice(0, 10);
  buscando.value = true;
  try {
    const [datos] = await Promise.all([api.rastrear(guia), cargarRed()]);
    if (guia !== props.guia) return;
    envio.value = datos;
    window.scrollTo({ top: 0 });
  } catch (e) {
    if (guia !== props.guia) return;
    envio.value = null;
    error.value = (e as Error).message;
  } finally {
    buscando.value = false;
  }
}

watch(() => props.guia, rastrear, { immediate: true });

// Cuando el mostrador registra algo, el servidor avisa y la página se actualiza
const version = ref(0);
const abierta = computed(() => envio.value?.guia);
enVivo(
  () => (abierta.value ? `rastreo/${abierta.value}/en-vivo` : ''),
  async () => {
    const guia = abierta.value;
    if (!guia) return;
    version.value++;
    const datos = await api.rastrear(guia).catch(() => null);
    if (datos && guia === props.guia) envio.value = datos;
  },
);

// Guías de muestra, para que se pueda probar sin tener un paquete
onMounted(async () => {
  try {
    ejemplos.value = await api.muestras();
  } catch {
    // Sin ejemplos la página sigue funcionando
  }
});
</script>

<template>
  <main class="rastreo" :class="{ 'con-guia': envio }">
    <div class="lado">
      <HojaGuia v-if="envio" :key="envio.guia" :envio="envio" :version="version" />

      <template v-else>
        <h1>¿Por dónde va mi paquete?</h1>
        <form novalidate @submit.prevent="buscar">
          <label for="guia">Número de guía</label>
          <CampoGuia v-model="numero" />
          <p id="guia-ayuda" :class="{ error }" :role="error ? 'alert' : undefined">
            {{ error || 'Son 10 números. Están debajo del código de barras de tu recibo.' }}
          </p>
          <button class="boton grande" :disabled="buscando">
            {{ buscando ? 'Buscando…' : 'Buscar paquete' }}
          </button>
        </form>

        <section v-if="ejemplos.length" class="ejemplos">
          <h2>¿No tienes una guía? Prueba con estas</h2>
          <ul class="hoja">
            <li v-for="e in ejemplos" :key="e.guia">
              <RouterLink
                :to="{ name: 'guia', params: { guia: e.guia } }"
                @mouseenter="resaltada = e.guia"
                @mouseleave="resaltada = ''"
                @focus="resaltada = e.guia"
                @blur="resaltada = ''"
              >
                <strong>{{ separarGuia(e.guia) }}</strong>
                <span class="viaje">{{ ciudad(e.ruta[0]) }} a {{ ciudad(e.ruta[e.ruta.length - 1]) }}</span>
                <MarcaEstado :estado="e.estado" />
              </RouterLink>
            </li>
          </ul>
        </section>
      </template>

      <p class="credito">
        Proyecto de portafolio de
        <a href="https://github.com/evelyn-escobar" target="_blank" rel="noopener">Evelyn Escobar</a>.
        La empresa, las personas y los envíos son inventados.
      </p>
    </div>

    <MapaRuta class="lado-mapa" :envio="envio" :muestras="ejemplos" :resaltada="resaltada" />
  </main>
</template>

<style scoped>
.rastreo { display: grid; grid-template-columns: minmax(0, 1.08fr) minmax(0, 1fr); }
.lado { display: flex; flex-direction: column; min-height: calc(100vh - var(--alto-cabecera)); padding: 1.5rem var(--margen) 1.5rem; }
.lado-mapa { position: sticky; top: 0; height: 100vh; margin-top: calc(var(--alto-cabecera) * -1); }

h1 {
  margin: clamp(0.5rem, 3vh, 2.5rem) 0 1.8rem;
  font-size: clamp(2.6rem, 6.1vw, 5.6rem);
  font-weight: 900;
  font-stretch: 122%;
  line-height: 0.96;
  letter-spacing: -0.035em;
}
form { max-width: 35rem; }
label { display: block; margin-bottom: 0.45rem; font-weight: 700; }
#guia-ayuda { margin: 0.6rem 0 1.2rem; color: var(--tinta-media); }
#guia-ayuda.error { color: var(--rojo); font-weight: 650; }

.ejemplos { max-width: 35rem; margin-top: 2.2rem; }
h2 { margin: 0 0 0.6rem; font-size: 1rem; font-weight: 700; }
ul { margin: 0; padding: 1px var(--orilla); list-style: none; }
li:nth-child(odd) { background: var(--fondo-claro); }
li a {
  display: grid;
  grid-template-columns: auto 1fr 8.6rem;
  gap: 0 1.2rem;
  padding: 0.65rem 0.8rem;
  text-decoration: none;
}
li a:hover { background: var(--resaltador); }
li strong { font-weight: 750; font-variant-numeric: tabular-nums; }
.credito { max-width: 35rem; margin: auto 0 0; padding-top: 2rem; font-size: 0.9rem; color: var(--tinta-media); }

@media (max-width: 34rem) {
  li a { grid-template-columns: 1fr auto; }
  .viaje { grid-row: 2; }
}
@media (max-width: 56rem) {
  .rastreo { grid-template-columns: minmax(0, 1fr); }
  .lado { min-height: 0; padding-top: 0.5rem; }
  h1 { margin-top: 0.5rem; }
  .lado-mapa { position: relative; height: 28rem; margin: 0; }
  .con-guia .lado-mapa { order: -1; height: 19rem; }
  .con-guia .lado { padding-top: 1.1rem; }
}
</style>
