import { createRouter, createWebHistory } from 'vue-router';
import { empleado, revisarSesion } from './sesion';
import Mostrador from './vistas/Mostrador.vue';
import Rastreo from './vistas/Rastreo.vue';

const equipo = { equipo: true };

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'inicio', component: Rastreo },
    // Cada guía tiene su propia dirección, para poder compartirla
    { path: '/guia/:guia', name: 'guia', component: Rastreo, props: true },
    { path: '/ingreso', name: 'ingreso', component: () => import('./vistas/Ingreso.vue'), meta: { titulo: 'Entrar' } },
    { path: '/mostrador', name: 'mostrador', component: Mostrador, meta: { ...equipo, titulo: 'Mostrador' } },
    { path: '/mostrador/recibir', name: 'recibir', component: Mostrador, meta: { ...equipo, titulo: 'Recibir paquete' } },
    { path: '/mostrador/:guia', name: 'envio', component: Mostrador, props: true, meta: equipo },
    // Estas páginas se descargan solo cuando alguien las abre
    { path: '/solicitudes', name: 'solicitudes', component: () => import('./vistas/Solicitudes.vue'), meta: { ...equipo, titulo: 'Solicitudes' } },
    { path: '/tablero', name: 'tablero', component: () => import('./vistas/Tablero.vue'), meta: { ...equipo, titulo: 'Tablero' } },
    { path: '/:resto(.*)*', redirect: '/' },
  ],
});

// Solo mejora la navegación: la seguridad de verdad está en la API
router.beforeEach(async (ruta) => {
  if (!ruta.meta.equipo && ruta.name !== 'ingreso') return;
  await revisarSesion();
  if (ruta.meta.equipo && !empleado.value) {
    return { name: 'ingreso', query: { volver: ruta.fullPath } };
  }
  if (ruta.name === 'ingreso' && empleado.value) return { name: 'mostrador' };
});

router.afterEach((ruta) => {
  const titulo = ruta.params.guia ? `Guía ${ruta.params.guia}` : ruta.meta.titulo;
  document.title = titulo ? `${titulo} | ¿Por dónde va?` : '¿Por dónde va?';
});
