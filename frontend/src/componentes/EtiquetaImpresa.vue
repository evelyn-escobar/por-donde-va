<script setup lang="ts">
import QRCode from 'qrcode';
import { ref, watch } from 'vue';
import type { Envio } from '../api';
import { ciudad, peso, separarCelular, separarGuia } from '../textos';
import CodigoBarras from './CodigoBarras.vue';

// No se ve en pantalla: reemplaza toda la página al imprimir
const props = defineProps<{ envio: Envio }>();
const qr = ref('');

watch(
  () => props.envio.guia,
  async (guia) => {
    qr.value = await QRCode.toString(`${location.origin}/guia/${guia}`, { type: 'svg', margin: 0 });
  },
  { immediate: true },
);
</script>

<template>
  <Teleport to="body">
    <section class="etiqueta" aria-hidden="true">
      <header>
        <strong>¿Por dónde va?</strong>
        <span>{{ ciudad(envio.ruta[0]) }} a {{ ciudad(envio.ruta[envio.ruta.length - 1]) }}</span>
      </header>
      <p class="destino">{{ ciudad(envio.ruta[envio.ruta.length - 1]) }}</p>
      <div class="codigo">
        <CodigoBarras :guia="envio.guia" />
        <p>{{ separarGuia(envio.guia) }}</p>
      </div>
      <dl>
        <div>
          <dt>Recibe</dt>
          <dd>{{ envio.destinatario.nombre }}<br />{{ envio.destinatario.direccion }}<br />{{ separarCelular(envio.destinatario.telefono) }}</dd>
        </div>
        <div>
          <dt>Envía</dt>
          <dd>{{ envio.remitente.nombre }}<br />{{ separarCelular(envio.remitente.telefono) }}</dd>
        </div>
        <div><dt>Contiene</dt><dd>{{ envio.contenido }}, {{ peso(envio.pesoKg) }}</dd></div>
      </dl>
      <footer>
        <!-- El código lo genera esta página, no lo escribe nadie -->
        <div class="qr" v-html="qr"></div>
        <p>Escanea el código para ver por dónde va.</p>
      </footer>
    </section>
  </Teleport>
</template>

<style>
.etiqueta { display: none; }
@media print {
  @page { size: 100mm 150mm; margin: 5mm; }
  body:has(.etiqueta) { background: #fff; }
  body:has(.etiqueta) #app { display: none; }
  .etiqueta { display: block; width: 90mm; color: #000; font-size: 10.5pt; line-height: 1.35; }
  .etiqueta header { display: flex; justify-content: space-between; padding-bottom: 2mm; border-bottom: 0.6mm solid #000; }
  .etiqueta header strong { font-weight: 900; font-stretch: 120%; }
  .etiqueta p { margin: 0; }
  .etiqueta .destino { margin: 3mm 0; font-size: 27pt; font-weight: 900; font-stretch: 112%; line-height: 1; }
  .etiqueta .codigo { text-align: center; }
  .etiqueta .codigo svg { width: 78mm; height: 20mm; margin: 0 auto; filter: brightness(0); }
  .etiqueta .codigo p { margin-top: 1mm; font-size: 15pt; font-weight: 800; }
  .etiqueta dl { margin: 3mm 0; border: 0.4mm solid #000; }
  .etiqueta dl div { padding: 1.5mm 2.5mm; border-bottom: 0.3mm solid #000; }
  .etiqueta dl div:last-child { border: 0; }
  .etiqueta dt { font-size: 8pt; }
  .etiqueta dd { margin: 0; font-weight: 650; }
  .etiqueta footer { display: flex; align-items: center; gap: 4mm; }
  .etiqueta .qr { flex: 0 0 24mm; height: 24mm; }
}
</style>
