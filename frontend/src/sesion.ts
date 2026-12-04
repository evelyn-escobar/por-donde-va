import { ref, shallowRef } from 'vue';
import { alPerderSesion, api, type Cambio } from './api';

// Nombre del empleado que entró; null si nadie ha entrado
export const empleado = ref<string | null>(null);
// Solicitudes sin responder: se ve como un número en el menú
export const pendientes = ref(0);
// El último aviso del servidor. Las pantallas lo vigilan para actualizarse.
export const ultimoCambio = shallowRef<Cambio | null>(null);

let revisada: Promise<void> | undefined;

// Pregunta una sola vez al abrir la página si ya hay una sesión
export const revisarSesion = () =>
  (revisada ??= api
    .sesion()
    .then(({ nombre }) => void (empleado.value = nombre))
    .catch(() => {}));

export async function entrar(usuario: string, clave: string) {
  empleado.value = (await api.entrar(usuario, clave)).nombre;
}

export async function salir() {
  await api.salir().catch(() => {});
  empleado.value = null;
}

alPerderSesion(() => (empleado.value = null));
