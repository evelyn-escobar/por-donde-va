<script setup lang="ts">
import { computed, ref } from 'vue';

const props = defineProps<{ dias: { dia: string; cantidad: number }[] }>();
const senalado = ref<number | null>(null);

// "2026-12-04" es un día de Colombia: se arma con sus partes para no correrlo
const fecha = (dia: string) => {
  const [a, m, d] = dia.split('-').map(Number);
  return new Date(a, m - 1, d);
};
const corta = (dia: string) => fecha(dia).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' });
const larga = (dia: string) =>
  fecha(dia).toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' });
const paquetes = (n: number) => (n === 1 ? '1 paquete' : `${n} paquetes`);

// La escala termina en un número fácil de leer
const tope = computed(() => {
  const mayor = Math.max(4, ...props.dias.map((d) => d.cantidad));
  const paso = [2, 5, 10, 20, 25, 50, 100, 250, 500].find((p) => mayor / p <= 4) ?? mayor;
  return { paso, valor: Math.ceil(mayor / paso) * paso };
});
const guias = computed(() =>
  Array.from({ length: tope.value.valor / tope.value.paso + 1 }, (_, i) => i * tope.value.paso),
);
// Una fecha cada cierto número de días, contando desde hoy hacia atrás
const salto = computed(() => (props.dias.length <= 7 ? 1 : props.dias.length <= 30 ? 7 : 21));
const conFecha = (i: number) => (props.dias.length - 1 - i) % salto.value === 0;
</script>

<template>
  <div class="columnas" :style="{ '--n': dias.length }">
    <div class="area" aria-hidden="true" @mouseleave="senalado = null">
      <span v-for="g in guias" :key="g" class="guia" :style="{ bottom: `${(g / tope.valor) * 100}%` }">{{ g }}</span>
      <div class="barras">
        <div
          v-for="(d, i) in dias"
          :key="d.dia"
          class="dia"
          :class="{ senalado: senalado === i }"
          @mouseenter="senalado = i"
          @click="senalado = i"
        >
          <i :style="{ height: `${(d.cantidad / tope.valor) * 100}%` }"></i>
          <small v-if="conFecha(i)" :class="{ sobra: ((dias.length - 1 - i) / salto) % 2 }">{{ i === dias.length - 1 ? 'Hoy' : corta(d.dia) }}</small>
        </div>
      </div>
      <p
        v-if="senalado !== null && dias[senalado]"
        class="dato"
        :style="{ left: `${((senalado + 0.5) / dias.length) * 100}%`, '--lado': senalado / dias.length }"
      >
        <strong>{{ paquetes(dias[senalado].cantidad) }}</strong>
        {{ larga(dias[senalado].dia) }}
      </p>
    </div>
    <details>
      <summary>Ver los números en una tabla</summary>
      <div class="tabla">
        <table>
          <thead><tr><th scope="col">Día</th><th scope="col">Recibidos</th></tr></thead>
          <tbody>
            <tr v-for="d in [...dias].reverse()" :key="d.dia"><td>{{ larga(d.dia) }}</td><td>{{ d.cantidad }}</td></tr>
          </tbody>
        </table>
      </div>
    </details>
  </div>
</template>

<style scoped>
.area { position: relative; height: 15rem; margin: 3.4rem 0 2.2rem 2.2rem; }
.guia { position: absolute; right: 0; left: 0; border-top: 1px solid #dfe6ee; font-size: 0.85rem; line-height: 0; font-variant-numeric: tabular-nums; color: var(--tinta-media); text-indent: -2.2rem; }
.guia:first-child { border-color: var(--tinta); }
.barras { position: absolute; inset: 0; display: grid; grid-template-columns: repeat(var(--n), 1fr); }
.dia { position: relative; display: flex; align-items: flex-end; justify-content: center; }
.dia i { width: max(62%, 2px); max-width: 1.6rem; border-radius: 4px 4px 0 0; background: var(--tinta); }
.senalado i { background: var(--resaltador); box-shadow: inset 0 0 0 2px var(--tinta); }
.dia small { position: absolute; top: calc(100% + 0.4rem); right: 50%; translate: 50%; font-size: 0.85rem; white-space: nowrap; color: var(--tinta-media); }
@media (max-width: 34rem) { .sobra { display: none; } }
/* El cuadro se corre para no salirse por los lados */
.dato { position: absolute; bottom: calc(100% + 0.4rem); margin: 0; translate: calc(var(--lado) * -100%); padding: 0.35rem 0.7rem; border-radius: 6px; background: var(--tinta); color: var(--papel); font-size: 0.92rem; line-height: 1.3; white-space: nowrap; pointer-events: none; }
.dato strong { display: block; }
summary { cursor: pointer; font-weight: 600; }
.tabla { max-height: 18rem; overflow: auto; margin-top: 0.6rem; }
table { border-collapse: collapse; }
th, td { padding: 0.3rem 1.6rem 0.3rem 0; text-align: left; }
td:last-child { font-variant-numeric: tabular-nums; font-weight: 650; }
</style>
