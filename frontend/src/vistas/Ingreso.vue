<script setup lang="ts">
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import Bodega from '../componentes/Bodega.vue';
import { entrar } from '../sesion';

const ruta = useRoute();
const router = useRouter();
const usuario = ref('');
const clave = ref('');
const claveVisible = ref(false);
const mayusculas = ref(false);
const error = ref('');
const entrando = ref(false);

async function enviar() {
  error.value = '';
  entrando.value = true;
  try {
    await entrar(usuario.value, clave.value);
    // Solo vuelve a páginas de este sitio
    const volver = String(ruta.query.volver ?? '');
    router.push(/^\/(?!\/)/.test(volver) ? volver : '/mostrador');
  } catch (e) {
    error.value = (e as Error).message;
  } finally {
    entrando.value = false;
  }
}

function usarPrueba() {
  usuario.value = 'demo';
  clave.value = 'encomienda';
  enviar();
}

// Avisa antes de que la clave falle por tener las mayúsculas puestas
const revisarMayusculas = (evento: KeyboardEvent) =>
  (mayusculas.value = evento.getModifierState?.('CapsLock') ?? false);
</script>

<template>
  <main class="ingreso">
    <div class="lado">
      <h1>Entra al mostrador</h1>
      <p class="para-que">Recibe paquetes, responde a los clientes y mira cómo va la oficina.</p>

      <form class="hoja" @submit.prevent="enviar">
        <div class="casillero">
          <label class="ancho">
            <span>Usuario</span>
            <input v-model="usuario" required autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="40" />
          </label>
          <div class="ancho clave">
            <label>
              <span>Clave</span>
              <input
                v-model="clave"
                required
                :type="claveVisible ? 'text' : 'password'"
                autocomplete="current-password"
                maxlength="100"
                @keydown="revisarMayusculas"
                @keyup="revisarMayusculas"
                @blur="mayusculas = false"
              />
            </label>
            <button type="button" :aria-pressed="claveVisible" @click="claveVisible = !claveVisible">
              {{ claveVisible ? 'Ocultar' : 'Ver' }}<span class="solo-lector"> clave</span>
            </button>
          </div>
        </div>
        <p v-if="mayusculas" class="aviso" role="status">Tienes las mayúsculas activadas.</p>
        <p v-if="error" class="aviso error" role="alert">{{ error }}</p>
        <button class="boton grande" :disabled="entrando">{{ entrando ? 'Entrando…' : 'Entrar' }}</button>
      </form>

      <section class="prueba">
        <div>
          <h2>¿Vienes a conocer el proyecto?</h2>
          <p>Entra sin registrarte. Los paquetes y las personas son inventados.</p>
        </div>
        <button class="boton" :disabled="entrando" @click="usarPrueba">Usar la cuenta de prueba</button>
      </section>
    </div>
    <Bodega class="dibujo" />
  </main>
</template>

<style scoped>
.ingreso { display: grid; grid-template-columns: minmax(0, 1.08fr) minmax(0, 1fr); }
.lado { display: flex; flex-direction: column; justify-content: center; min-height: calc(100vh - var(--alto-cabecera)); padding: 0 var(--margen) clamp(1rem, 5vh, 3rem); }
.lado > * { max-width: 37rem; }
.dibujo { position: sticky; top: 0; height: 100vh; margin-top: calc(var(--alto-cabecera) * -1); }

h1 { margin: 0; font-size: clamp(2.6rem, min(5.6vw, 9vh), 5.2rem); font-weight: 900; font-stretch: 122%; line-height: 0.96; letter-spacing: -0.035em; }
.para-que { margin: clamp(0.6rem, 2vh, 1.1rem) 0 clamp(0.9rem, 3vh, 1.8rem); font-size: 1.2rem; line-height: 1.4; }

.casillero { font-size: 1.15rem; }
.clave { display: flex; align-items: center; gap: 0.8rem; }
.clave:focus-within { background: var(--resaltador); }
.clave label { flex: 1; min-width: 0; }
.clave button { padding: 0.35rem 0.2rem; border: 0; background: none; font-size: 1rem; font-weight: 650; text-decoration: underline; text-underline-offset: 0.2em; }
.aviso { margin: 0.9rem 0 0; font-weight: 650; }
.error { color: var(--rojo); }
form .boton { width: 100%; margin-top: 1.2rem; }

.prueba { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.9rem 1.5rem; margin-top: 1.2rem; padding: 1.1rem 1.3rem; border-radius: 8px; background: var(--resaltador); }
.prueba div { flex: 1 1 15rem; }
h2 { margin: 0; font-size: 1.1rem; font-weight: 800; }
.prueba p { margin: 0.15rem 0 0; line-height: 1.4; }
.prueba .boton:hover:not(:disabled) { background: var(--papel); }

@media (max-width: 56rem) {
  .ingreso { grid-template-columns: minmax(0, 1fr); }
  .lado { min-height: 0; padding-bottom: 2rem; }
  .dibujo { position: relative; height: 24rem; margin: 0; }
}
</style>
