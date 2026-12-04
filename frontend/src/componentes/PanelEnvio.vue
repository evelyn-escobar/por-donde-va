<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import type { Envio, Estado, Motivo } from '../api';
import { accion, ciudad, MOTIVOS, peso, respuesta, separarCelular, separarGuia } from '../textos';
import CodigoBarras from './CodigoBarras.vue';
import EtiquetaImpresa from './EtiquetaImpresa.vue';
import Historial from './Historial.vue';

const props = defineProps<{ envio: Envio; guardando: boolean; error: string }>();
const emit = defineEmits<{ registrar: [paso: { estado: Estado; motivo?: Motivo; nota?: string }]; cerrar: [] }>();

const nota = ref('');
const pideMotivo = ref(false);

// Al cambiar de paquete o registrar un paso, se limpia lo escrito
watch(
  () => [props.envio.guia, props.envio.eventos.length],
  () => {
    nota.value = '';
    pideMotivo.value = false;
  },
);

const terminado = computed(() => props.envio.siguientes.length === 0);
const admiteNota = computed(() => props.envio.estado === 'en_reparto');

function elegir(estado: Estado) {
  if (estado === 'novedad') pideMotivo.value = true;
  else emit('registrar', { estado, nota: nota.value || undefined });
}

const registrarNovedad = (motivo: Motivo) =>
  emit('registrar', { estado: 'novedad', motivo, nota: nota.value || undefined });

const imprimir = () => window.print();
</script>

<template>
  <article class="hoja panel">
    <header>
      <div>
        <p class="numero">{{ separarGuia(envio.guia) }}</p>
        <CodigoBarras :guia="envio.guia" />
      </div>
      <button class="boton secundario" @click="$emit('cerrar')">Cerrar</button>
    </header>

    <h2>{{ respuesta(envio) }}</h2>

    <div v-if="!terminado" class="paso">
      <label v-if="admiteNota">
        <span>Nota para el cliente, si hace falta</span>
        <input v-model="nota" maxlength="140" />
        <small>La ve quien rastrea el paquete. No pongas celulares ni direcciones.</small>
      </label>
      <fieldset v-if="pideMotivo">
        <legend>¿Por qué no se pudo entregar?</legend>
        <div class="botones">
          <button
            v-for="(nombre, motivo) in MOTIVOS"
            :key="motivo"
            class="boton secundario"
            :disabled="guardando"
            @click="registrarNovedad(motivo)"
          >
            {{ nombre }}
          </button>
        </div>
        <button class="volver" @click="pideMotivo = false">Volver</button>
      </fieldset>
      <div v-else class="botones">
        <button
          v-for="(paso, i) in envio.siguientes"
          :key="paso.estado"
          class="boton"
          :class="{ secundario: i > 0 }"
          :disabled="guardando"
          @click="elegir(paso.estado)"
        >
          {{ accion(paso, envio.estado) }}
        </button>
      </div>
    </div>
    <p v-if="error" class="error" role="alert">{{ error }}</p>

    <dl class="casillero">
      <div>
        <dt>Envía desde {{ ciudad(envio.ruta[0]) }}</dt>
        <dd>{{ envio.remitente.nombre }}<br />{{ separarCelular(envio.remitente.telefono) }}</dd>
      </div>
      <div>
        <dt>Recibe en {{ ciudad(envio.ruta[envio.ruta.length - 1]) }}</dt>
        <dd>{{ envio.destinatario.nombre }}<br />{{ separarCelular(envio.destinatario.telefono) }}</dd>
      </div>
      <div class="ancho"><dt>Dirección de entrega</dt><dd>{{ envio.destinatario.direccion }}</dd></div>
      <div><dt>Contiene</dt><dd>{{ envio.contenido }}</dd></div>
      <div><dt>Pesa</dt><dd>{{ peso(envio.pesoKg) }}</dd></div>
    </dl>

    <h3>Recorrido</h3>
    <Historial :eventos="envio.eventos" :origen="envio.ruta[0]" />
    <p class="publico">
      <button class="boton secundario" @click="imprimir">Imprimir etiqueta</button>
      <RouterLink :to="{ name: 'guia', params: { guia: envio.guia } }" target="_blank">Ver como lo ve el cliente</RouterLink>
    </p>
    <EtiquetaImpresa :envio="envio" />
  </article>
</template>

<style scoped>
header { display: flex; justify-content: space-between; align-items: flex-start; gap: 1rem; }
.numero { margin: 0 0 0.4rem; font-size: 1.35rem; font-weight: 800; line-height: 1.1; font-variant-numeric: tabular-nums; }
h2 { margin: 1.3rem 0 1rem; font-size: 1.5rem; font-weight: 800; font-stretch: 108%; line-height: 1.2; text-wrap: balance; }
h3 { margin: 1.6rem 0 0.8rem; font-size: 1.1rem; font-weight: 750; }
.paso label { display: block; margin-bottom: 0.9rem; }
.paso label span { display: block; margin-bottom: 0.25rem; font-weight: 650; }
.paso input { width: 100%; padding: 0.55rem 0.7rem; border: 2px solid var(--tinta); border-radius: 8px; background: #fff; }
.paso input:focus { outline: 4px solid var(--resaltador); }
.paso small { display: block; margin-top: 0.3rem; font-size: 0.9rem; color: var(--tinta-media); }
.botones { display: flex; flex-wrap: wrap; gap: 0.6rem; }
.paso fieldset { margin: 0; padding: 0; border: 0; }
.paso legend { padding: 0; margin-bottom: 0.6rem; font-weight: 650; }
.volver { margin-top: 0.7rem; padding: 0.2rem 0; border: 0; background: none; font-weight: 600; text-decoration: underline; text-underline-offset: 0.2em; }
.error { color: var(--rojo); font-weight: 650; }
.casillero { margin: 1.6rem 0 0; }
.publico { display: flex; flex-wrap: wrap; align-items: center; gap: 0.8rem 1.4rem; margin: 1.6rem 0 0; }
</style>
