<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { api, type Solicitud } from '../api';
import MarcaEstado from '../componentes/MarcaEstado.vue';
import { pendientes, ultimoCambio } from '../sesion';
import { cargarRed, ciudad, cuando, duracion, horasDesde, respuesta, separarCelular, separarGuia, TIPOS } from '../textos';

const estado = ref<'pendiente' | 'respondida'>('pendiente');
const lista = ref<Solicitud[] | null>(null);
const error = ref('');
const errores = reactive<Record<string, string>>({});
const guardando = ref('');
// Lo escrito en cada solicitud se conserva aunque la lista se actualice
const borradores = reactive<Record<string, { respuesta: string; direccion: string }>>({});

async function cargar() {
  const pedido = estado.value;
  try {
    const [datos] = await Promise.all([api.solicitudes(pedido), cargarRed()]);
    if (pedido !== estado.value) return;
    for (const s of datos.solicitudes) borradores[s._id] ??= { respuesta: '', direccion: '' };
    lista.value = datos.solicitudes;
    pendientes.value = datos.pendientes;
    error.value = '';
  } catch (e) {
    error.value = (e as Error).message;
  }
}
watch(estado, () => { lista.value = null; cargar(); }, { immediate: true });
watch(ultimoCambio, (cambio) => cambio && cargar());

const vacio = computed(() =>
  estado.value === 'pendiente' ? 'No hay solicitudes sin responder.' : 'Todavía no se ha respondido ninguna solicitud.',
);

const destino = (s: Solicitud) => ciudad(s.envio.ruta[s.envio.ruta.length - 1]);

// Un punto de partida con el estado real del paquete, para no escribir desde cero
function sugerir(s: Solicitud) {
  const nombre = s.envio.destinatario.nombre.split(' ')[0];
  const cierre = {
    no_ha_llegado: 'Estamos pendientes y te avisamos por aquí si algo cambia.',
    cambiar_direccion: 'Ya cambiamos la dirección de entrega.',
    llego_danado: 'Sentimos lo que pasó. Te llamamos hoy para ayudarte con el reclamo.',
    otra: '',
  }[s.tipo];
  borradores[s._id].respuesta = `Hola, ${nombre}. Revisamos tu paquete: ${minuscula(respuesta(s.envio))} ${cierre}`.trim();
}
const minuscula = (texto: string) => texto[0].toLowerCase() + texto.slice(1);

async function responder(s: Solicitud) {
  const { respuesta, direccion } = borradores[s._id];
  guardando.value = s._id;
  errores[s._id] = '';
  try {
    await api.responder(s._id, { respuesta, direccion: direccion || undefined });
    delete borradores[s._id];
    await cargar();
  } catch (e) {
    errores[s._id] = (e as Error).message;
  } finally {
    guardando.value = '';
  }
}
</script>

<template>
  <main class="solicitudes">
    <h1>Solicitudes</h1>
    <div class="filtros" role="group" aria-label="Filtrar solicitudes">
      <button :aria-pressed="estado === 'pendiente'" @click="estado = 'pendiente'">Sin responder <b>{{ pendientes }}</b></button>
      <button :aria-pressed="estado === 'respondida'" @click="estado = 'respondida'">Respondidas</button>
    </div>

    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <p v-else-if="lista && !lista.length" class="vacio">{{ vacio }}</p>

    <article v-for="s in lista" :key="s._id" class="hoja">
      <div class="pedido">
        <h2>{{ TIPOS[s.tipo] }}</h2>
        <p class="espera">
          {{ s.estado === 'pendiente' ? `Espera hace ${duracion(horasDesde(s.createdAt))}` : cuando(s.createdAt) }}
        </p>
        <blockquote>{{ s.mensaje }}</blockquote>
        <dl>
          <div>
            <dt>Guía</dt>
            <dd><RouterLink :to="{ name: 'envio', params: { guia: s.guia } }">{{ separarGuia(s.guia) }}</RouterLink></dd>
          </div>
          <div><dt>Estado</dt><dd><MarcaEstado :estado="s.envio.estado" /></dd></div>
          <div><dt>Recibe en {{ destino(s) }}</dt><dd>{{ s.envio.destinatario.nombre }}</dd></div>
          <div><dt>Celular</dt><dd>{{ separarCelular(s.envio.destinatario.telefono) }}</dd></div>
          <div class="ancho"><dt>Dirección de entrega</dt><dd>{{ s.envio.destinatario.direccion }}</dd></div>
        </dl>
      </div>

      <form v-if="s.estado === 'pendiente' && borradores[s._id]" @submit.prevent="responder(s)">
        <div class="casillero">
          <label class="ancho">
            <span>Respuesta para el cliente</span>
            <textarea v-model="borradores[s._id].respuesta" required maxlength="600"></textarea>
          </label>
          <label v-if="s.tipo === 'cambiar_direccion' && s.envio.estado !== 'entregado'" class="ancho">
            <span>Dirección nueva</span>
            <input v-model="borradores[s._id].direccion" required maxlength="120" />
          </label>
        </div>
        <small v-if="s.tipo === 'cambiar_direccion'">Antes de cambiarla, llama al destinatario y confirma que fue quien la pidió.</small>
        <p v-if="errores[s._id]" class="error" role="alert">{{ errores[s._id] }}</p>
        <div class="acciones">
          <button class="boton" :disabled="guardando === s._id">{{ guardando === s._id ? 'Enviando…' : 'Responder' }}</button>
          <button v-if="!borradores[s._id].respuesta" type="button" class="boton secundario" @click="sugerir(s)">Sugerir respuesta</button>
        </div>
      </form>
      <div v-else class="respondida">
        <p>{{ s.respuesta }}</p>
        <small>Respondió {{ s.respondidaPor }}. {{ s.respondidaEn && cuando(s.respondidaEn) }}</small>
      </div>
    </article>
  </main>
</template>

<style scoped>
.solicitudes { display: grid; gap: 1.2rem; padding: 1rem var(--margen) 3rem; }
h1 { margin: 0; font-size: clamp(2.2rem, 4.5vw, 3.4rem); font-weight: 900; font-stretch: 122%; line-height: 1; letter-spacing: -0.03em; }
.filtros { display: flex; gap: 0.3rem; }
.filtros button { padding: 0.35rem 0.7rem; border: 0; border-radius: 6px; background: none; font-weight: 550; }
.filtros b { font-weight: 800; }
.filtros [aria-pressed='true'] { background: var(--tinta); color: var(--papel); }

article { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 1.5rem 2.4rem; }
h2 { margin: 0; font-size: 1.45rem; font-weight: 850; font-stretch: 110%; line-height: 1.2; }
.espera { margin: 0.15rem 0 0.9rem; color: var(--tinta-media); }
blockquote { margin: 0 0 1.1rem; padding: 0.7rem 0.95rem; border-radius: 12px 12px 12px 4px; background: var(--fondo-claro); font-size: 1.1rem; overflow-wrap: anywhere; }
dl { display: grid; grid-template-columns: 1fr 1fr; gap: 0.6rem 1rem; margin: 0; }
dt { font-size: 0.88rem; color: var(--tinta-media); }
dd { margin: 0; font-weight: 650; overflow-wrap: anywhere; }
.ancho { grid-column: 1 / -1; }
small { display: block; margin-top: 0.6rem; font-size: 0.92rem; color: var(--tinta-media); }
.acciones { display: flex; flex-wrap: wrap; gap: 0.7rem; margin-top: 1rem; }
form textarea { min-height: 7.5rem; }
.respondida p { margin: 0; padding: 0.7rem 0.95rem; border-radius: 12px 12px 4px 12px; background: var(--tinta); color: var(--papel); overflow-wrap: anywhere; }
.vacio { margin: 0; padding: 1.5rem; border-radius: 10px; background: var(--papel); }
.error { margin: 0.8rem 0 0; color: var(--rojo); font-weight: 650; }
@media (max-width: 52rem) { article { grid-template-columns: minmax(0, 1fr); } }
</style>
