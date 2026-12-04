<script setup lang="ts">
import JsBarcode from 'jsbarcode';
import { onMounted, ref, watch } from 'vue';

// Código de barras real (Code 128): un lector lo convierte en el número de guía
const props = defineProps<{ guia: string }>();
const dibujo = ref<SVGSVGElement>();

const dibujar = () =>
  JsBarcode(dibujo.value, props.guia, {
    format: 'CODE128',
    displayValue: false,
    width: 2,
    height: 52,
    margin: 0,
    background: 'transparent',
    lineColor: '#1d2b8f',
  });

onMounted(dibujar);
watch(() => props.guia, dibujar);
</script>

<template>
  <svg ref="dibujo" class="codigo" role="img" :aria-label="`Código de barras de la guía ${guia}`" />
</template>

<style scoped>
.codigo { display: block; max-width: 100%; height: auto; }
</style>
