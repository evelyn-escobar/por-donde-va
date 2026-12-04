<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { api, type DatosEnvio, type Envio, type Estado, type Listado, type Motivo } from '../api';
import FormularioRecibir from '../componentes/FormularioRecibir.vue';
import MarcaEstado from '../componentes/MarcaEstado.vue';
import PanelEnvio from '../componentes/PanelEnvio.vue';
import { ultimoCambio } from '../sesion';
import { cargarRed, ciudad, cuando, ESTADOS, separarGuia } from '../textos';

const props = defineProps<{ guia?: string }>();
const ruta = useRoute();
const router = useRouter();

const filtros = reactive({ q: '', estado: '' as Estado | '', quietos: Boolean(ruta.query.quietos), pagina: 1 });
const listado = ref<Listado | null>(null);
const envio = ref<Envio | null>(null);
const errorLista = ref('');
const errorPanel = ref('');
const guardando = ref(false);

const recibiendo = computed(() => ruta.name === 'recibir');
const abierto = computed(() => recibiendo.value || Boolean(props.guia));
const todos = computed(() =>
  Object.values(listado.value?.porEstado ?? {}).reduce((a, b) => a + b, 0),
);

// Si llegan dos respuestas en desorden, solo se muestra la más reciente
let ultimaPeticion = 0;
async function listar() {
  const peticion = ++ultimaPeticion;
  try {
    const [datos] = await Promise.all([api.listar({ ...filtros }), cargarRed()]);
    if (peticion !== ultimaPeticion) return;
    listado.value = datos;
    errorLista.value = '';
  } catch (e) {
    if (peticion === ultimaPeticion) errorLista.value = (e as Error).message;
  }
}

// Espera 300 ms después de la última tecla para no consultar en cada letra
let espera: ReturnType<typeof setTimeout>;
watch(
  () => filtros.q,
  () => {
    clearTimeout(espera);
    espera = setTimeout(() => {
      filtros.pagina = 1;
      listar();
    }, 300);
  },
);

function filtrar(estado: Estado | '', quietos = false) {
  Object.assign(filtros, { estado, quietos, pagina: 1 });
  listar();
}

function irAPagina(pagina: number) {
  filtros.pagina = pagina;
  listar();
}

async function abrir() {
  const { guia } = props;
  errorPanel.value = '';
  if (!guia) {
    envio.value = null;
    return;
  }
  if (envio.value?.guia === guia) return;
  try {
    const [datos] = await Promise.all([api.detalle(guia), cargarRed()]);
    if (guia === props.guia) envio.value = datos;
  } catch (e) {
    if (guia !== props.guia) return;
    envio.value = null;
    errorPanel.value = (e as Error).message;
  }
}

watch(() => props.guia, abrir, { immediate: true });
watch(recibiendo, () => (errorPanel.value = ''));
onMounted(listar);

// Si otra persona del equipo registra algo, la lista y el panel se actualizan
watch(ultimoCambio, async (cambio) => {
  if (!cambio || cambio.tipo === 'solicitudes') return;
  listar();
  const guia = envio.value?.guia;
  if (!guia || guardando.value || (cambio.guia && cambio.guia !== guia)) return;
  const datos = await api.detalle(guia).catch(() => null);
  if (datos && envio.value?.guia === guia) envio.value = datos;
});

async function guardar(tarea: () => Promise<Envio>) {
  guardando.value = true;
  errorPanel.value = '';
  try {
    return await tarea();
  } catch (e) {
    errorPanel.value = (e as Error).message;
  } finally {
    guardando.value = false;
  }
}

async function registrar(paso: { estado: Estado; motivo?: Motivo; nota?: string }) {
  const { guia } = envio.value!;
  const datos = await guardar(() => api.registrar(guia, paso));
  if (!datos) return;
  if (envio.value?.guia === guia) envio.value = datos;
  listar();
}

async function recibir(datos: DatosEnvio) {
  const nuevo = await guardar(() => api.recibir(datos));
  if (!nuevo) return;
  Object.assign(filtros, { q: '', estado: '', quietos: false, pagina: 1 });
  listar();
  router.replace({ name: 'envio', params: { guia: nuevo.guia } });
}

const cerrar = () => router.push({ name: 'mostrador' });
</script>

<template>
  <main class="mostrador" :class="{ abierto }">
    <section class="lista">
      <div class="titulo">
        <h1>Mostrador</h1>
        <RouterLink :to="{ name: 'recibir' }" class="boton">Recibir paquete</RouterLink>
      </div>

      <label class="buscar">
        <span>Buscar por guía, nombre, celular o ciudad</span>
        <input v-model="filtros.q" type="search" maxlength="80" />
      </label>

      <div class="estados" role="group" aria-label="Filtrar por estado">
        <button :aria-pressed="!filtros.estado && !filtros.quietos" @click="filtrar('')">Todos <b>{{ todos }}</b></button>
        <button
          v-for="(nombre, estado) in ESTADOS"
          :key="estado"
          :aria-pressed="filtros.estado === estado"
          @click="filtrar(estado)"
        >
          {{ nombre }} <b>{{ listado?.porEstado[estado] ?? 0 }}</b>
        </button>
        <button :aria-pressed="filtros.quietos" title="Más de dos días sin moverse" @click="filtrar('', true)">
          Sin moverse <b>{{ listado?.quietos ?? 0 }}</b>
        </button>
      </div>

      <p v-if="errorLista" class="vacio error" role="alert">{{ errorLista }}</p>
      <div v-else-if="listado?.envios.length" class="hoja planilla">
        <table>
          <thead>
            <tr>
              <th scope="col">Guía</th>
              <th scope="col">Recibe</th>
              <th scope="col" class="viaje">Viaje</th>
              <th scope="col">Estado</th>
              <th scope="col" class="fecha">Último movimiento</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="e in listado.envios" :key="e.guia" :class="{ elegido: e.guia === guia }">
              <td>
                <RouterLink :to="{ name: 'envio', params: { guia: e.guia } }">{{ separarGuia(e.guia) }}</RouterLink>
              </td>
              <td class="recibe">{{ e.destinatario.nombre }}</td>
              <td class="viaje">{{ ciudad(e.ruta[0]) }} a {{ ciudad(e.ruta[e.ruta.length - 1]) }}</td>
              <td><MarcaEstado :estado="e.estado" /></td>
              <td class="fecha">{{ cuando(e.ultimo.fecha) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-else-if="listado" class="vacio">
        No hay paquetes con esa búsqueda. Revisa cómo está escrito o elige «Todos».
      </p>

      <nav v-if="listado && listado.paginas > 1" class="paginas" aria-label="Páginas">
        <button class="boton secundario" :disabled="listado.pagina === 1" @click="irAPagina(listado.pagina - 1)">Anterior</button>
        <span>Página {{ listado.pagina }} de {{ listado.paginas }}</span>
        <button class="boton secundario" :disabled="listado.pagina >= listado.paginas" @click="irAPagina(listado.pagina + 1)">Siguiente</button>
      </nav>
    </section>

    <aside v-if="abierto" class="lateral">
      <FormularioRecibir
        v-if="recibiendo"
        :guardando="guardando"
        :error="errorPanel"
        @recibir="recibir"
        @cancelar="cerrar"
      />
      <PanelEnvio
        v-else-if="envio"
        :envio="envio"
        :guardando="guardando"
        :error="errorPanel"
        @registrar="registrar"
        @cerrar="cerrar"
      />
      <div v-else-if="errorPanel" class="hoja">
        <p class="error" role="alert">{{ errorPanel }}</p>
        <button class="boton" @click="cerrar">Volver al mostrador</button>
      </div>
    </aside>
  </main>
</template>

<style scoped>
.mostrador { display: grid; gap: 2rem; align-items: start; padding: 1rem var(--margen) 3rem; }
.abierto { grid-template-columns: minmax(0, 1.25fr) minmax(24rem, 1fr); }
.lista { min-width: 0; container-type: inline-size; }
.titulo { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1rem; }
h1 { margin: 0; font-size: clamp(2.2rem, 4.5vw, 3.4rem); font-weight: 900; font-stretch: 122%; line-height: 1; letter-spacing: -0.03em; }

.buscar { display: block; max-width: 34rem; margin: 1.5rem 0 1rem; }
.buscar span { display: block; margin-bottom: 0.35rem; font-weight: 650; }
.buscar input { width: 100%; padding: 0.65rem 0.85rem; border: 2.5px solid var(--tinta); border-radius: 8px; background: var(--papel); font-weight: 600; }
.buscar input:focus { outline: 4px solid var(--resaltador); outline-offset: 0; }

.estados { display: flex; flex-wrap: wrap; gap: 0.2rem 0.3rem; margin: 0 0 1rem; }
.estados button { padding: 0.35rem 0.6rem; border: 0; border-radius: 6px; background: none; font-weight: 550; }
.estados button:hover { text-decoration: underline; text-underline-offset: 0.2em; }
.estados b { font-weight: 800; font-variant-numeric: tabular-nums; }
.estados [aria-pressed='true'] { background: var(--tinta); color: var(--papel); }

.planilla { padding-block: 0.6rem; padding-inline: var(--orilla); }
table { width: 100%; border-collapse: collapse; }
th { padding: 0.6rem 0.8rem; font-size: 0.92rem; font-weight: 650; text-align: left; color: var(--tinta-media); }
td { padding: 0.75rem 0.8rem; }
/* Renglones de papel de computador, fáciles de seguir con la vista */
tbody tr { position: relative; }
tbody tr:nth-child(odd) { background: var(--fondo-claro); }
tbody tr:hover { box-shadow: inset 0 0 0 2px var(--tinta); }
tbody .elegido:nth-child(n) { background: var(--resaltador); }
td a { font-weight: 750; font-variant-numeric: tabular-nums; white-space: nowrap; text-decoration: none; }
td a::after { content: ''; position: absolute; inset: 0; }
.fecha { white-space: nowrap; }
@container (max-width: 52rem) { .fecha { display: none; } }
@container (max-width: 38rem) {
  .viaje { display: none; }
  th, td { padding-inline: 0.5rem; }
}
@container (max-width: 30rem) {
  thead { display: none; }
  tbody tr { display: grid; grid-template-columns: 1fr auto; padding: 0.6rem 0.3rem; }
  td { padding: 0.1rem 0.4rem; }
  .recibe { grid-row: 2; grid-column: 1 / -1; }
}

.vacio { padding: 1.5rem; background: var(--papel); border-radius: 10px; }
.error { color: var(--rojo); font-weight: 650; }
.paginas { display: flex; align-items: center; gap: 1rem; margin-top: 1.2rem; }

@media (max-width: 66rem) {
  .abierto { grid-template-columns: minmax(0, 1fr); }
  .abierto .lista { display: none; }
  .lateral { width: 100%; max-width: 42rem; margin-inline: auto; }
}
</style>
