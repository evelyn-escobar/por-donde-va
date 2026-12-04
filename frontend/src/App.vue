<script setup lang="ts">
import { onMounted, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { api } from './api';
import { enVivo } from './en-vivo';
import { empleado, pendientes, salir, ultimoCambio } from './sesion';
import { cargarRed } from './textos';

const ruta = useRoute();
const router = useRouter();

// Si falla, cada pantalla muestra su propio error al pedir datos
onMounted(() => cargarRed().catch(() => {}));

async function contarPendientes() {
  try {
    pendientes.value = (await api.solicitudes('pendiente')).pendientes;
  } catch {
    // El número del menú no es indispensable
  }
}

// Mientras haya un empleado, el servidor avisa de cada cambio
enVivo(
  () => (empleado.value ? 'en-vivo' : ''),
  (cambio) => {
    ultimoCambio.value = cambio ?? { tipo: 'todo', guia: '' };
    if (cambio?.tipo !== 'envios') contarPendientes();
  },
);

watch(empleado, (nombre) => {
  if (nombre) contarPendientes();
  else if (ruta.meta.equipo) router.push({ name: 'ingreso', query: { volver: ruta.fullPath } });
}, { immediate: true });

async function cerrarSesion() {
  await router.push('/');
  salir();
}
</script>

<template>
  <header class="cabecera" :class="{ equipo: ruta.meta.equipo }">
    <RouterLink to="/" class="logo">¿Por dónde va?</RouterLink>
    <nav v-if="ruta.meta.equipo" aria-label="Equipo">
      <RouterLink to="/mostrador" :class="{ activo: ruta.path.startsWith('/mostrador') }">Mostrador</RouterLink>
      <RouterLink to="/solicitudes" active-class="activo">
        Solicitudes
        <b v-if="pendientes" class="cuenta">{{ pendientes }}<span class="solo-lector"> sin responder</span></b>
      </RouterLink>
      <RouterLink to="/tablero" active-class="activo">Tablero</RouterLink>
    </nav>
    <nav v-else aria-label="Principal">
      <RouterLink to="/" :class="{ activo: ruta.name !== 'ingreso' }">Rastrear</RouterLink>
      <RouterLink to="/mostrador" :class="{ activo: ruta.name === 'ingreso' }">Mostrador</RouterLink>
    </nav>
    <div v-if="ruta.meta.equipo && empleado" class="empleado">
      <span>{{ empleado }}</span>
      <button @click="cerrarSesion">Salir</button>
    </div>
  </header>
  <RouterView />
</template>
