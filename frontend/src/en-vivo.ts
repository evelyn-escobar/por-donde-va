import { onScopeDispose, watch } from 'vue';
import type { Cambio } from './api';

// Abre una conexión con el servidor y llama a "alCambiar" con cada aviso.
// Si "direccion" queda vacía, la cierra.
export function enVivo(direccion: () => string, alCambiar: (cambio: Cambio | null) => void) {
  let fuente: EventSource | undefined;

  watch(
    direccion,
    (url) => {
      fuente?.close();
      fuente = undefined;
      if (!url) return;
      let cortada = false;
      fuente = new EventSource(`/api/${url}`);
      fuente.onmessage = ({ data }) => alCambiar(JSON.parse(data));
      fuente.onerror = () => (cortada = true);
      // Al volver la conexión se pide todo de nuevo: pudo cambiar algo mientras tanto
      fuente.onopen = () => {
        if (cortada) alCambiar(null);
        cortada = false;
      };
    },
    { immediate: true },
  );
  onScopeDispose(() => fuente?.close());
}
