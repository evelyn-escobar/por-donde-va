<script setup lang="ts">
import { computed, ref } from 'vue';

// Diez casillas, como en la guía de papel. Debajo hay un solo campo normal,
// así funcionan pegar, borrar y los lectores de pantalla.
const guia = defineModel<string>({ required: true });
const enfocado = ref(false);

const casillas = computed(() => Array.from({ length: 10 }, (_, i) => guia.value[i] ?? ''));
const actual = computed(() => Math.min(guia.value.length, 9));

function escribir(evento: Event) {
  const campo = evento.target as HTMLInputElement;
  guia.value = campo.value.replace(/\D/g, '').slice(0, 10);
  campo.value = guia.value;
}
</script>

<template>
  <span class="campo-guia" :class="{ enfocado }">
    <span class="casillas" aria-hidden="true">
      <span v-for="(digito, i) in casillas" :key="i" :class="{ actual: enfocado && i === actual }">
        {{ digito }}
      </span>
    </span>
    <input
      id="guia"
      :value="guia"
      type="text"
      inputmode="numeric"
      autocomplete="off"
      spellcheck="false"
      aria-describedby="guia-ayuda"
      @input="escribir"
      @focus="enfocado = true"
      @blur="enfocado = false"
    />
  </span>
</template>

<style scoped>
.campo-guia {
  position: relative;
  display: block;
  border: 2.5px solid var(--tinta);
  border-radius: 8px;
  background: var(--papel);
  overflow: hidden;
}
.enfocado { outline: 4px solid var(--resaltador); outline-offset: 0; }
.casillas { display: grid; grid-template-columns: repeat(10, 1fr); }
.casillas > span {
  display: grid;
  place-items: center;
  height: clamp(3.25rem, 9vw, 4.25rem);
  border-left: 1px solid var(--tinta-suave);
  font-size: clamp(1.4rem, 5vw, 2.1rem);
  font-weight: 800;
  font-variant-numeric: tabular-nums;
}
.casillas > span:first-child { border-left: 0; }
/* La guía se lee en grupos de 4, 3 y 3 */
.casillas > span:nth-child(5),
.casillas > span:nth-child(8) { border-left: 2.5px solid var(--tinta); }
.casillas > .actual { background: var(--resaltador); }
input {
  position: absolute;
  inset: 0;
  width: 100%;
  border: 0;
  padding: 0;
  background: none;
  color: transparent;
  caret-color: transparent;
  font-size: 1rem;
  outline: none;
}
input::selection { background: transparent; }
</style>
