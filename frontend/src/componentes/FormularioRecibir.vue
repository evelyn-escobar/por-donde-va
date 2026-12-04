<script setup lang="ts">
import { computed, reactive } from 'vue';
import type { DatosEnvio } from '../api';
import { red } from '../textos';

defineProps<{ guardando: boolean; error: string }>();
const emit = defineEmits<{ recibir: [datos: DatosEnvio]; cancelar: [] }>();

const campos = reactive({
  remitente: { nombre: '', telefono: '' },
  destinatario: { nombre: '', telefono: '', direccion: '' },
  origen: 'neiva',
  destino: '',
  contenido: '',
  pesoKg: '' as number | '',
});

const ciudades = computed(() =>
  Object.entries(red.value.ciudades)
    .map(([id, { nombre }]) => ({ id, nombre }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
);

const enviar = () => emit('recibir', { ...campos, pesoKg: Number(campos.pesoKg) });
</script>

<template>
  <form class="hoja" @submit.prevent="enviar">
    <h1>Recibir paquete</h1>

    <fieldset>
      <legend>Envía</legend>
      <div class="casillero">
        <label><span>Nombre</span><input v-model="campos.remitente.nombre" required maxlength="80" /></label>
        <label><span>Celular</span><input v-model="campos.remitente.telefono" required type="tel" maxlength="14" placeholder="10 números" /></label>
        <label class="ancho">
          <span>Ciudad de origen</span>
          <select v-model="campos.origen" required>
            <option v-for="c in ciudades" :key="c.id" :value="c.id">{{ c.nombre }}</option>
          </select>
        </label>
      </div>
    </fieldset>

    <fieldset>
      <legend>Recibe</legend>
      <div class="casillero">
        <label><span>Nombre</span><input v-model="campos.destinatario.nombre" required maxlength="80" /></label>
        <label><span>Celular</span><input v-model="campos.destinatario.telefono" required type="tel" maxlength="14" placeholder="10 números" /></label>
        <label>
          <span>Ciudad de destino</span>
          <select v-model="campos.destino" required>
            <option value="" disabled>Elige una ciudad</option>
            <option v-for="c in ciudades" :key="c.id" :value="c.id" :disabled="c.id === campos.origen">
              {{ c.nombre }}
            </option>
          </select>
        </label>
        <label><span>Dirección, con barrio</span><input v-model="campos.destinatario.direccion" required maxlength="120" /></label>
      </div>
    </fieldset>

    <fieldset>
      <legend>Paquete</legend>
      <div class="casillero">
        <label><span>Qué contiene</span><input v-model="campos.contenido" required maxlength="80" /></label>
        <label><span>Peso en kilos</span><input v-model="campos.pesoKg" required type="number" min="0.1" max="50" step="0.1" /></label>
      </div>
    </fieldset>

    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <div class="acciones">
      <button class="boton" :disabled="guardando">{{ guardando ? 'Guardando…' : 'Recibir y generar guía' }}</button>
      <button type="button" class="boton secundario" @click="$emit('cancelar')">Cancelar</button>
    </div>
  </form>
</template>

<style scoped>
h1 { margin: 0 0 1.2rem; font-size: 1.9rem; font-weight: 850; font-stretch: 114%; line-height: 1.1; }
fieldset { margin: 0 0 1.3rem; padding: 0; border: 0; min-width: 0; }
legend { padding: 0; margin-bottom: 0.4rem; font-size: 1.1rem; font-weight: 750; }
.error { color: var(--rojo); font-weight: 650; }
.acciones { display: flex; flex-wrap: wrap; gap: 0.75rem; }
</style>
