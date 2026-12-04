<script setup lang="ts">
// Dibujo de la bodega: cada estante guarda los paquetes de una ciudad.
// Es decoración, por eso los lectores de pantalla lo saltan.
type Color = 'amarillo' | 'blanco' | 'verde' | 'azul';
interface Bulto {
  x: number;
  ancho: number;
  alto: number;
  color: Color;
  tipo: 'pita' | 'cinta' | 'sobre' | 'tubo' | 'bulto';
  encima?: number; // altura del paquete sobre el que está puesto
}

const ESTANTES: { ciudad: string; y: number; bultos: Bulto[] }[] = [
  {
    ciudad: 'Pitalito',
    y: 236,
    bultos: [
      { x: 52, ancho: 118, alto: 78, color: 'verde', tipo: 'cinta' },
      { x: 178, ancho: 74, alto: 104, color: 'amarillo', tipo: 'pita' },
      { x: 268, ancho: 132, alto: 52, color: 'blanco', tipo: 'cinta' },
      { x: 286, ancho: 92, alto: 46, color: 'azul', tipo: 'pita', encima: 52 },
      { x: 438, ancho: 34, alto: 118, color: 'blanco', tipo: 'tubo' },
      { x: 492, ancho: 150, alto: 84, color: 'amarillo', tipo: 'cinta' },
    ],
  },
  {
    ciudad: 'Bogotá',
    y: 456,
    bultos: [
      { x: 46, ancho: 166, alto: 98, color: 'amarillo', tipo: 'pita' },
      { x: 226, ancho: 96, alto: 66, color: 'azul', tipo: 'cinta' },
      { x: 236, ancho: 76, alto: 50, color: 'blanco', tipo: 'sobre', encima: 66 },
      { x: 338, ancho: 108, alto: 126, color: 'blanco', tipo: 'pita' },
      { x: 466, ancho: 106, alto: 92, color: 'verde', tipo: 'bulto' },
      { x: 590, ancho: 70, alto: 70, color: 'amarillo', tipo: 'cinta' },
    ],
  },
  {
    ciudad: 'Medellín',
    y: 676,
    bultos: [
      { x: 60, ancho: 92, alto: 116, color: 'blanco', tipo: 'cinta' },
      { x: 168, ancho: 136, alto: 60, color: 'verde', tipo: 'pita' },
      { x: 186, ancho: 98, alto: 58, color: 'amarillo', tipo: 'cinta', encima: 60 },
      { x: 352, ancho: 34, alto: 124, color: 'azul', tipo: 'tubo' },
      { x: 394, ancho: 34, alto: 104, color: 'verde', tipo: 'tubo' },
      { x: 450, ancho: 190, alto: 96, color: 'blanco', tipo: 'pita' },
    ],
  },
  {
    ciudad: 'Cali',
    y: 896,
    bultos: [
      { x: 44, ancho: 124, alto: 104, color: 'azul', tipo: 'bulto' },
      { x: 190, ancho: 178, alto: 112, color: 'amarillo', tipo: 'cinta' },
      { x: 392, ancho: 86, alto: 86, color: 'verde', tipo: 'pita' },
      { x: 496, ancho: 150, alto: 70, color: 'blanco', tipo: 'cinta' },
      { x: 518, ancho: 104, alto: 52, color: 'amarillo', tipo: 'pita', encima: 70 },
    ],
  },
];

// Caen de abajo hacia arriba, y en cada estante de izquierda a derecha
const espera = (estante: number, bulto: number) =>
  `${(ESTANTES.length - 1 - estante) * 0.16 + bulto * 0.07}s`;

// Barras de la etiqueta: [posición, grosor]
const BARRAS = [[0, 2], [4, 1], [7, 3], [12, 1], [15, 2], [19, 1], [22, 3]];
</script>

<template>
  <div class="bodega" aria-hidden="true">
    <svg viewBox="0 0 700 940" preserveAspectRatio="xMidYMid slice">
      <!-- Parales del estante -->
      <path d="M22 0V940M678 0V940" class="paral" />
      <g v-for="(estante, i) in ESTANTES" :key="estante.ciudad">
        <g
          v-for="(b, j) in estante.bultos"
          :key="j"
          :transform="`translate(${b.x} ${estante.y - b.alto - (b.encima ?? 0)})`"
        >
          <g :class="['paquete', b.color]" :style="{ animationDelay: espera(i, j) }">
            <template v-if="b.tipo === 'bulto'">
              <path
                :d="`M6 18Q${b.ancho / 2} 30 ${b.ancho - 6} 18Q${b.ancho + 8} ${b.alto * 0.6} ${b.ancho - 4} ${b.alto}H4Q-8 ${b.alto * 0.6} 6 18Z`"
                class="caja"
              />
              <path :d="`M6 18L-2 0L${b.ancho * 0.3} 9L${b.ancho / 2} 0L${b.ancho * 0.7} 9L${b.ancho + 2} 0L${b.ancho - 6} 18`" class="caja" />
            </template>
            <template v-else>
              <rect :width="b.ancho" :height="b.alto" :rx="b.tipo === 'tubo' ? 9 : 4" class="caja" />
              <path v-if="b.tipo === 'tubo'" :d="`M0 18H${b.ancho}M0 ${b.alto - 18}H${b.ancho}`" class="linea" />
              <path v-else-if="b.tipo === 'sobre'" :d="`M2 2L${b.ancho / 2} ${b.alto * 0.58}L${b.ancho - 2} 2`" class="linea" />
              <path v-else-if="b.tipo === 'cinta'" :d="`M${b.ancho * 0.42} 0V15H${b.ancho * 0.58}V0`" class="cinta" />
              <template v-else>
                <path :d="`M${b.ancho * 0.32} 0V${b.alto}M0 ${b.alto * 0.42}H${b.ancho}`" class="linea" />
                <path :d="`M${b.ancho * 0.32} -1c-17-17-27-3 0 0c19-17 29-3 0 0`" class="mono" />
              </template>
            </template>
            <!-- Etiqueta con su código de barras -->
            <g
              v-if="b.ancho > 84 && b.alto > 52 && b.tipo !== 'sobre'"
              :transform="`translate(${b.ancho - 45} ${b.alto - 33})`"
            >
              <rect width="36" height="24" rx="2" class="etiqueta" />
              <rect v-for="[x, g] in BARRAS" :key="x" :x="x + 5.5" y="5" :width="g" height="14" class="barra" />
            </g>
          </g>
        </g>

        <rect x="8" :y="estante.y" width="684" height="18" rx="3" class="tabla" />
        <g :transform="`translate(350 ${estante.y - 1})`">
          <rect x="-68" width="136" height="32" rx="5" class="letrero" />
          <text y="22" text-anchor="middle">{{ estante.ciudad }}</text>
        </g>
      </g>
    </svg>
  </div>
</template>

<style scoped>
.bodega { position: relative; overflow: hidden; background: var(--mar); }
svg { position: absolute; inset: 0; width: 100%; height: 100%; }
.paral { fill: none; stroke: var(--tierra); stroke-width: 18; }
.tabla { fill: var(--carretera); stroke: var(--mar); stroke-width: 3; }
.letrero { fill: var(--papel); stroke: var(--mar); stroke-width: 3; }
text { fill: var(--tinta); font-size: 18px; font-weight: 850; font-stretch: 115%; }

.caja, .linea, .cinta, .mono { stroke: var(--mar); stroke-width: 3; stroke-linejoin: round; stroke-linecap: round; }
.linea { fill: none; }
.cinta { fill: var(--papel); }
.mono { fill: none; stroke: var(--papel); }
.amarillo .caja { fill: var(--resaltador); }
.blanco .caja { fill: var(--papel); }
.blanco .cinta { fill: var(--resaltador); }
.verde .caja { fill: var(--fondo); }
.azul .caja { fill: #8c9af0; }
.etiqueta { fill: var(--papel); stroke: var(--mar); stroke-width: 2; }
.barra { fill: var(--mar); }

.paquete { animation: caer 0.5s cubic-bezier(0.45, 0, 0.75, 1) backwards; }
@keyframes caer {
  0% { opacity: 0; transform: translateY(-120px) rotate(-5deg); }
  25% { opacity: 1; }
  72% { transform: none; }
  84% { transform: translateY(-7px); }
}
@media (prefers-reduced-motion: reduce) { .paquete { animation: none; } }
</style>
