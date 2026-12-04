<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { api, type Estado, type SolicitudPublica, type Tipo } from '../api';
import { cuando, TIPOS } from '../textos';

// "version" cambia cuando el servidor avisa que hay algo nuevo
const props = defineProps<{ guia: string; estado: Estado; version: number }>();

const solicitudes = ref<SolicitudPublica[]>([]);
const abierto = ref(false);
const enviando = ref(false);
const error = ref('');
const campos = reactive({ tipo: '' as Tipo | '', mensaje: '' });

const pendiente = computed(() => solicitudes.value.some((s) => s.estado === 'pendiente'));
const tipos = computed(() =>
  (Object.entries(TIPOS) as [Tipo, string][]).filter(
    ([tipo]) =>
      // Un paquete entregado ya no cambia de dirección, y uno en camino no ha llegado dañado
      (tipo !== 'cambiar_direccion' || props.estado !== 'entregado') &&
      (tipo !== 'llego_danado' || props.estado === 'entregado'),
  ),
);

watch(
  () => [props.guia, props.version],
  async () => {
    try {
      solicitudes.value = await api.ayudaDe(props.guia);
    } catch {
      // Sin esta sección el seguimiento sigue funcionando
    }
  },
  { immediate: true },
);

async function enviar() {
  error.value = '';
  enviando.value = true;
  try {
    solicitudes.value = await api.pedirAyuda(props.guia, {
      tipo: campos.tipo as Tipo,
      mensaje: campos.mensaje,
    });
    Object.assign(campos, { tipo: '', mensaje: '' });
    abierto.value = false;
  } catch (e) {
    error.value = (e as Error).message;
  } finally {
    enviando.value = false;
  }
}
</script>

<template>
  <section class="ayuda">
    <h2>¿Necesitas ayuda con este paquete?</h2>

    <ul v-if="solicitudes.length">
      <li v-for="s in solicitudes" :key="s._id">
        <strong>{{ TIPOS[s.tipo] }}</strong>
        <time :datetime="s.createdAt">{{ cuando(s.createdAt) }}</time>
        <p v-if="s.respuesta" class="respuesta">{{ s.respuesta }}</p>
        <p v-else>Ya la recibimos. La respuesta aparece aquí.</p>
      </li>
    </ul>

    <form v-if="abierto" @submit.prevent="enviar">
      <div class="casillero">
        <label class="ancho">
          <span>Qué necesitas</span>
          <select v-model="campos.tipo" required>
            <option value="" disabled>Elige una opción</option>
            <option v-for="[tipo, nombre] in tipos" :key="tipo" :value="tipo">{{ nombre }}</option>
          </select>
        </label>
        <label class="ancho">
          <span>{{ campos.tipo === 'cambiar_direccion' ? 'La dirección nueva, con barrio' : 'Cuéntanos qué pasa' }}</span>
          <textarea v-model="campos.mensaje" required minlength="8" maxlength="400"></textarea>
        </label>
      </div>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <div class="acciones">
        <button class="boton" :disabled="enviando">{{ enviando ? 'Enviando…' : 'Enviar solicitud' }}</button>
        <button type="button" class="boton secundario" @click="abierto = false">Cancelar</button>
      </div>
    </form>
    <button v-else-if="!pendiente" class="boton secundario" @click="abierto = true">Pedir ayuda</button>
  </section>
</template>

<style scoped>
.ayuda { margin-top: 2rem; padding-top: 1.6rem; border-top: 2px dashed var(--tinta-suave); }
h2 { margin: 0 0 0.9rem; font-size: 1.15rem; font-weight: 750; }
ul { margin: 0 0 1.1rem; padding: 0; list-style: none; }
li { display: grid; grid-template-columns: 1fr auto; gap: 0 1rem; margin-bottom: 1rem; }
strong { font-weight: 650; }
time { font-size: 0.92rem; color: var(--tinta-media); }
li p { grid-column: 1 / -1; margin: 0.2rem 0 0; }
.respuesta { padding: 0.6rem 0.85rem; border-radius: 4px 12px 12px 12px; background: var(--fondo-claro); }
.acciones { display: flex; flex-wrap: wrap; gap: 0.7rem; margin-top: 1rem; }
.error { margin: 0.8rem 0 0; color: var(--rojo); font-weight: 650; }
</style>
