<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { Estado, Evento, Muestra } from '../api';
import { CONTORNO, proyectar, RIO_MAGDALENA } from '../mapa-colombia';
import { ciudad, red } from '../textos';

const props = defineProps<{
  envio?: { guia: string; ruta: string[]; eventos: Evento[]; estado: Estado } | null;
  muestras?: Muestra[]; // paquetes que se ven en el mapa general
  resaltada?: string; // guía de la muestra que se está señalando
}>();

type Punto = [number, number];
interface Vista { x: number; y: number; ancho: number; alto: number }

// Ciudades con nombre en el mapa general. Las demás se ven al acercarse.
const PRINCIPALES = [
  'neiva', 'bogota', 'medellin', 'cali', 'pasto', 'barranquilla', 'cartagena',
  'bucaramanga', 'cucuta', 'villavicencio', 'monteria', 'pitalito',
];
// Nombres que van a la izquierda del punto para no tapar las carreteras
const A_LA_IZQUIERDA = new Set([
  'cali', 'popayan', 'pasto', 'monteria', 'cartagena', 'medellin', 'pitalito',
  'armenia', 'pereira', 'manizales', 'garzon',
]);

const marco = ref<HTMLElement>();
const tamano = ref({ ancho: 1, alto: 1 });
const vista = ref<Vista>({ x: 0, y: 0, ancho: 900, alto: 1200 });
const avance = ref(1); // 0: en el origen; 1: donde está ahora

const punto = (id: string): Punto => proyectar(red.value.ciudades[id].posicion);
const trazo = (puntos: Punto[]) => (puntos.length ? `M${puntos.map((p) => p.join(' ')).join('L')}` : '');

// Cuántas unidades del dibujo mide un píxel: mantiene textos y líneas del mismo tamaño
const escala = computed(() => vista.value.ancho / tamano.value.ancho);

const carreteras = computed(() =>
  red.value.carreteras.map(([a, b]) => trazo([punto(a), punto(b)])).join(''),
);

// Puntos que ya recorrió un paquete que pasó por la ciudad "actual"
function puntosHechos(ruta: string[], actual: string, estado: Estado): Punto[] {
  const i = ruta.indexOf(actual);
  const puntos = ruta.slice(0, i + 1).map(punto);
  if (estado === 'en_camino' && ruta[i + 1]) {
    // Va en carretera: se dibuja entre la última ciudad y la siguiente
    const [x1, y1] = punto(actual);
    const [x2, y2] = punto(ruta[i + 1]);
    puntos.push([x1 + (x2 - x1) * 0.45, y1 + (y2 - y1) * 0.45]);
  }
  return puntos;
}

const recorrido = computed<Punto[]>(() => {
  const { envio } = props;
  if (!envio || !red.value.carreteras.length) return [];
  return puntosHechos(envio.ruta, envio.eventos[envio.eventos.length - 1].ciudad, envio.estado);
});

const enMapa = computed(() => {
  if (props.envio || !red.value.carreteras.length) return [];
  return (props.muestras ?? []).map(({ guia, ruta, eventos, estado }) => {
    const ultimo = eventos[eventos.length - 1];
    const hecho = puntosHechos(ruta, ultimo.ciudad, estado);
    return {
      guia,
      ruta: trazo(ruta.map(punto)),
      hecho: trazo(hecho),
      lugar: hecho[hecho.length - 1],
      parado: estado === 'en_camino' ? '' : ultimo.ciudad,
    };
  });
});

// La parte del recorrido que se ve mientras avanza la animación
const dibujado = computed<Punto[]>(() => {
  const puntos = recorrido.value;
  const tramos = puntos.slice(1).map((p, i) => Math.hypot(p[0] - puntos[i][0], p[1] - puntos[i][1]));
  let falta = tramos.reduce((a, b) => a + b, 0) * avance.value;
  const resultado = puntos.slice(0, 1);
  for (let i = 0; i < tramos.length; i++) {
    if (falta >= tramos[i]) {
      resultado.push(puntos[i + 1]);
      falta -= tramos[i];
    } else {
      const parte = falta / tramos[i];
      const [x1, y1] = puntos[i];
      const [x2, y2] = puntos[i + 1];
      resultado.push([x1 + (x2 - x1) * parte, y1 + (y2 - y1) * parte]);
      break;
    }
  }
  return resultado;
});

const paquetes = computed(() => {
  if (!props.envio) return enMapa.value;
  const lugar = dibujado.value[dibujado.value.length - 1];
  return lugar ? [{ guia: props.envio.guia, lugar }] : [];
});

const nombres = computed(() => {
  if (!red.value.carreteras.length) return [];
  const ruta = props.envio?.ruta;
  // En una ruta también se ven las ciudades vecinas, más suaves
  const ids = ruta ? Object.keys(red.value.ciudades) : PRINCIPALES;
  return ids.map((id) => {
    const [x, y] = punto(id);
    const extremo = ruta ? id === ruta[0] || id === ruta[ruta.length - 1] : id === 'neiva';
    // Si el paquete está parado en la ciudad, el nombre se corre para que no lo tape
    const { envio } = props;
    const conPaquete = envio
      ? envio.estado !== 'en_camino' && envio.eventos[envio.eventos.length - 1].ciudad === id
      : enMapa.value.some((m) => m.parado === id);
    const lado = A_LA_IZQUIERDA.has(id) ? -1 : 1;
    return {
      id, x, y, extremo, lado,
      vecina: Boolean(ruta && !ruta.includes(id)),
      dx: lado * (conPaquete ? 25 : extremo ? 13 : 9),
      // Por Ibagué la carretera baja hacia la derecha: el nombre va arriba
      dy: id === 'ibague' && ruta ? -5 : extremo ? 6 : 4,
    };
  });
});

// Encuadra los puntos dejando margen, con la misma proporción de la pantalla
function encuadrar(): Vista {
  const ids = props.envio?.ruta;
  const puntos: Punto[] =
    ids && red.value.carreteras.length ? ids.map(punto) : [[200, 170], [800, 1200]];
  const xs = puntos.map((p) => p[0]);
  const ys = puntos.map((p) => p[1]);
  const { ancho, alto } = tamano.value;
  const margenX = ids ? Math.min(130, ancho * 0.24) : 16;
  const margenY = ids ? Math.min(110, alto * 0.22) : 20;
  const k = Math.max(
    (Math.max(...xs) - Math.min(...xs)) / (ancho - margenX * 2),
    (Math.max(...ys) - Math.min(...ys)) / (alto - margenY * 2),
    ids ? 0.45 : 0, // no se acerca demasiado en rutas cortas
  );
  const w = ancho * k;
  const h = alto * k;
  return {
    x: (Math.min(...xs) + Math.max(...xs)) / 2 - w / 2,
    y: (Math.min(...ys) + Math.max(...ys)) / 2 - h / 2,
    ancho: w,
    alto: h,
  };
}

let cuadro = 0;
const suavizar = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

// Primero se acerca a la ruta y luego el paquete la recorre
function animar() {
  cancelAnimationFrame(cuadro);
  const hasta = encuadrar();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || document.hidden) {
    vista.value = hasta;
    avance.value = 1;
    return;
  }
  const desde = { ...vista.value };
  const inicio = performance.now();
  avance.value = 0;
  const paso = (ahora: number) => {
    const acercar = suavizar(Math.min(1, (ahora - inicio) / 900));
    const mezclar = (a: number, b: number) => a + (b - a) * acercar;
    vista.value = {
      x: mezclar(desde.x, hasta.x),
      y: mezclar(desde.y, hasta.y),
      ancho: mezclar(desde.ancho, hasta.ancho),
      alto: mezclar(desde.alto, hasta.alto),
    };
    avance.value = suavizar(Math.min(1, Math.max(0, (ahora - inicio - 700) / 1300)));
    if (ahora - inicio < 2000) cuadro = requestAnimationFrame(paso);
  };
  cuadro = requestAnimationFrame(paso);
}

const observador = new ResizeObserver(([entrada]) => {
  const { width, height } = entrada.contentRect;
  if (!width || !height) return;
  cancelAnimationFrame(cuadro);
  tamano.value = { ancho: width, alto: height };
  vista.value = encuadrar();
  avance.value = 1;
});

watch(() => [props.envio?.guia, red.value], animar);

const largo = (puntos: Punto[]) =>
  puntos.slice(1).reduce((suma, p, i) => suma + Math.hypot(p[0] - puntos[i][0], p[1] - puntos[i][1]), 0);

// Si el paquete se mueve con la página abierta, avanza desde donde estaba
watch(recorrido, (nuevo, viejo) => {
  if (!viejo.length || nuevo[0]?.join() !== viejo[0].join()) return;
  const desde = largo(viejo) / (largo(nuevo) || 1);
  if (desde >= 1 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  cancelAnimationFrame(cuadro);
  vista.value = encuadrar();
  avance.value = desde;
  const inicio = performance.now();
  const paso = (ahora: number) => {
    const t = Math.min(1, (ahora - inicio) / 1600);
    avance.value = desde + (1 - desde) * suavizar(t);
    if (t < 1) cuadro = requestAnimationFrame(paso);
  };
  cuadro = requestAnimationFrame(paso);
});
onMounted(() => observador.observe(marco.value!));
onBeforeUnmount(() => {
  observador.disconnect();
  cancelAnimationFrame(cuadro);
});

const descripcion = computed(() =>
  props.envio
    ? `Mapa de la ruta: ${props.envio.ruta.map(ciudad).join(', ')}`
    : 'Mapa de Colombia con las ciudades donde hay servicio',
);
</script>

<template>
  <div ref="marco" class="mapa">
    <svg
      role="img"
      :aria-label="descripcion"
      :viewBox="`${vista.x} ${vista.y} ${vista.ancho} ${vista.alto}`"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <!-- Trama de líneas finas, como el fondo impreso de una guía -->
        <pattern
          id="trama"
          width="5"
          height="5"
          patternUnits="userSpaceOnUse"
          :patternTransform="`scale(${escala}) rotate(-32)`"
        >
          <path d="M0 2.5H5" class="trama" />
        </pattern>
      </defs>

      <path :d="CONTORNO" class="pais" />
      <path :d="CONTORNO" fill="url(#trama)" />
      <path :d="RIO_MAGDALENA" class="rio" />
      <path :d="carreteras" class="carretera" />

      <template v-if="envio && recorrido.length">
        <path :d="trazo(envio.ruta.map(punto))" class="ruta pendiente" />
        <path :d="trazo(dibujado)" class="ruta hecha" />
      </template>

      <g
        v-for="m in enMapa"
        :key="m.guia"
        :class="['muestra', { apagada: resaltada && resaltada !== m.guia }]"
      >
        <path :d="m.ruta" class="ruta pendiente" />
        <path :d="m.hecho" class="ruta hecha" />
      </g>

      <g
        v-for="n in nombres"
        :key="n.id"
        :transform="`translate(${n.x} ${n.y}) scale(${escala})`"
        :class="['ciudad', { extremo: n.extremo, vecina: n.vecina }]"
      >
        <circle :r="n.extremo ? 6 : 3.5" />
        <text
          :x="n.dx"
          :y="n.dy"
          :text-anchor="n.lado < 0 ? 'end' : 'start'"
        >
          {{ ciudad(n.id) }}
        </text>
      </g>

      <!-- La encomienda, amarrada con pita -->
      <g
        v-for="p in paquetes"
        :key="p.guia"
        :class="['paquete', { apagada: resaltada && resaltada !== p.guia }]"
        :transform="`translate(${p.lugar[0]} ${p.lugar[1]}) scale(${escala})`"
      >
        <rect x="-17" y="-13" width="34" height="26" rx="3" />
        <path d="M-4-13V13M-17-1H17" />
        <path d="M-4-14c-9-10-14-2 0 0c10-11 16-2 0 0" class="mono" />
      </g>
    </svg>
  </div>
</template>

<style scoped>
.mapa { position: relative; overflow: hidden; background: var(--mar); }
svg { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
path { vector-effect: non-scaling-stroke; }
.pais { fill: var(--tierra); stroke: var(--fondo); stroke-width: 2; stroke-linejoin: round; }
.trama { stroke: var(--fondo); stroke-width: 0.5; opacity: 0.22; }
.rio { fill: none; stroke: var(--fondo); stroke-width: 1.5; opacity: 0.6; }
.carretera { fill: none; stroke: var(--carretera); stroke-width: 4; stroke-linecap: round; }
.ruta { fill: none; stroke: var(--resaltador); stroke-linecap: round; stroke-linejoin: round; }
.pendiente { stroke-width: 5; stroke-dasharray: 0.1 10; }
.hecha { stroke-width: 7; }
.muestra .hecha { stroke-width: 5; }
.muestra, .paquete { transition: opacity 0.2s; }
.apagada { opacity: 0.22; }
.ciudad circle { fill: var(--mar); stroke: var(--papel); stroke-width: 2; }
.ciudad text {
  fill: var(--papel);
  stroke: var(--tierra);
  stroke-width: 5;
  stroke-linejoin: round;
  paint-order: stroke;
  font-size: 13px;
  font-weight: 600;
}
.vecina { opacity: 0.6; }
.vecina text { font-weight: 450; }
.ciudad.extremo circle { fill: var(--papel); }
.ciudad.extremo text { font-size: 20px; font-weight: 850; font-stretch: 118%; }
.paquete rect { fill: var(--resaltador); stroke: var(--tinta); stroke-width: 2.5; }
.paquete path { fill: none; stroke: var(--tinta); stroke-width: 2.5; stroke-linejoin: round; }
.paquete .mono { stroke: var(--resaltador); }
</style>
