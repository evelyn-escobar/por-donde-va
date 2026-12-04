export const ESTADOS = [
  'recibido',
  'en_camino',
  'en_bodega',
  'en_reparto',
  'novedad',
  'entregado',
] as const;

export type Estado = (typeof ESTADOS)[number];

// Por qué no se pudo entregar
export const MOTIVOS = ['nadie', 'direccion', 'rechazado', 'otro'] as const;
export type Motivo = (typeof MOTIVOS)[number];

// Pasos permitidos desde cada estado. Un paquete entregado ya no cambia.
const SIGUIENTES: Record<Estado, Estado[]> = {
  recibido: ['en_camino'],
  en_camino: ['en_camino', 'en_bodega'],
  en_bodega: ['en_reparto'],
  en_reparto: ['entregado', 'novedad'],
  novedad: ['en_reparto'],
  entregado: [],
};

export interface Paso {
  estado: Estado;
  ciudad: string;
}

// Qué puede pasar después, según el estado y la ciudad donde está el paquete
export function pasosSiguientes(envio: {
  estado: Estado;
  ruta: string[];
  eventos: { ciudad: string }[];
}): Paso[] {
  const actual = envio.eventos[envio.eventos.length - 1].ciudad;
  const destino = envio.ruta[envio.ruta.length - 1];
  const proxima = envio.ruta[envio.ruta.indexOf(actual) + 1];

  return SIGUIENTES[envio.estado].flatMap((estado): Paso[] => {
    if (envio.estado === 'recibido') return [{ estado, ciudad: actual }];
    if (estado === 'en_camino') {
      // Pasa por la próxima ciudad, siempre que todavía no sea el destino
      return proxima && proxima !== destino ? [{ estado, ciudad: proxima }] : [];
    }
    if (estado === 'en_bodega') {
      return proxima === destino ? [{ estado, ciudad: destino }] : [];
    }
    return [{ estado, ciudad: destino }];
  });
}
