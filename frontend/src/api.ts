// Todas las llamadas al servidor están en este archivo

export type Estado =
  | 'recibido'
  | 'en_camino'
  | 'en_bodega'
  | 'en_reparto'
  | 'novedad'
  | 'entregado';

export type Motivo = 'nadie' | 'direccion' | 'rechazado' | 'otro';
export type Tipo = 'no_ha_llegado' | 'cambiar_direccion' | 'llego_danado' | 'otra';

export interface Evento {
  estado: Estado;
  ciudad: string;
  fecha: string;
  motivo?: Motivo;
  nota?: string;
  por?: string; // solo lo recibe el mostrador
}

export interface Rastreo {
  guia: string;
  remitente: string;
  destinatario: string;
  contenido: string;
  pesoKg: number;
  ruta: string[];
  estado: Estado;
  eventos: Evento[];
}

export interface Persona {
  nombre: string;
  telefono: string;
  direccion?: string;
}

export interface Envio extends Omit<Rastreo, 'remitente' | 'destinatario'> {
  remitente: Persona;
  destinatario: Persona;
  siguientes: { estado: Estado; ciudad: string }[];
}

export interface Fila {
  guia: string;
  remitente: { nombre: string };
  destinatario: { nombre: string };
  ruta: string[];
  estado: Estado;
  ultimo: Evento;
}

export interface Listado {
  envios: Fila[];
  total: number;
  pagina: number;
  paginas: number;
  quietos: number;
  porEstado: Partial<Record<Estado, number>>;
}

export interface Muestra {
  guia: string;
  ruta: string[];
  estado: Estado;
  eventos: { ciudad: string; estado: Estado }[];
}

export interface SolicitudPublica {
  _id: string;
  tipo: Tipo;
  estado: 'pendiente' | 'respondida';
  respuesta?: string;
  respondidaEn?: string;
  createdAt: string;
}

export interface Solicitud extends SolicitudPublica {
  guia: string;
  mensaje: string;
  respondidaPor?: string;
  envio: { destinatario: Persona; ruta: string[]; estado: Estado; eventos: Evento[] };
}

export interface Cifras {
  recibidos: number;
  entregados: number;
  conNovedad: number;
  horasEntrega: number | null;
  porDia: { dia: string; cantidad: number }[];
  rutas: { origen: string; destino: string; cantidad: number; horas: number | null }[];
  motivos: { motivo: Motivo; cantidad: number }[];
  sinMoverse: number;
}

// Aviso en vivo: dice qué cambió y de qué guía
export interface Cambio {
  tipo: 'envios' | 'solicitudes' | 'todo';
  guia: string;
}

export interface DatosEnvio {
  remitente: Persona;
  destinatario: Persona;
  origen: string;
  destino: string;
  contenido: string;
  pesoKg: number;
}

export interface Red {
  ciudades: Record<string, { nombre: string; posicion: [number, number] }>;
  carreteras: [string, string][];
}

let sinSesion = () => {};
export const alPerderSesion = (hacer: () => void) => (sinSesion = hacer);

async function pedir<T>(ruta: string, cuerpo?: object, metodo = cuerpo ? 'POST' : 'GET'): Promise<T> {
  let respuesta: Response;
  try {
    respuesta = await fetch(`/api/${ruta}`, {
      method: metodo,
      headers: { 'Content-Type': 'application/json' },
      body: cuerpo && JSON.stringify(cuerpo),
    });
  } catch {
    throw new Error('No hay conexión. Revisa tu internet e intenta de nuevo.');
  }
  if (!respuesta.ok) {
    if (respuesta.status === 401) sinSesion();
    // NestJS devuelve "message" como texto o como lista de errores
    const error = await respuesta.json().catch(() => null);
    const mensajes = [error?.message ?? 'El servidor no responde. Intenta en un minuto'].flat();
    // "remitente.Escribe el nombre" → "Remitente: escribe el nombre"
    throw new Error(
      mensajes
        .map((m: string) =>
          m.replace(/^(remitente|destinatario)\.(.)/, (_, quien, letra) =>
            `${quien[0].toUpperCase()}${quien.slice(1)}: ${letra.toLowerCase()}`,
          ),
        )
        .join('. ') + '.',
    );
  }
  return respuesta.status === 204 ? (undefined as T) : respuesta.json();
}

export const api = {
  red: () => pedir<Red>('red'),
  rastrear: (guia: string) => pedir<Rastreo>(`rastreo/${encodeURIComponent(guia)}`),
  muestras: () => pedir<Muestra[]>('rastreo'),
  ayudaDe: (guia: string) => pedir<SolicitudPublica[]>(`rastreo/${guia}/solicitudes`),
  pedirAyuda: (guia: string, datos: { tipo: Tipo; mensaje: string }) =>
    pedir<SolicitudPublica[]>(`rastreo/${guia}/solicitudes`, datos),

  sesion: () => pedir<{ nombre: string }>('sesion'),
  entrar: (usuario: string, clave: string) => pedir<{ nombre: string }>('sesion', { usuario, clave }),
  salir: () => pedir<void>('sesion', undefined, 'DELETE'),

  tablero: (dias: number) => pedir<Cifras>(`tablero?dias=${dias}`),
  solicitudes: (estado: 'pendiente' | 'respondida') =>
    pedir<{ solicitudes: Solicitud[]; pendientes: number }>(`solicitudes?estado=${estado}`),
  responder: (id: string, datos: { respuesta: string; direccion?: string }) =>
    pedir<void>(`solicitudes/${id}/respuesta`, datos),

  listar(filtros: { q: string; estado: string; quietos: boolean; pagina: number }) {
    const parametros = new URLSearchParams({ pagina: String(filtros.pagina) });
    if (filtros.q) parametros.set('q', filtros.q);
    if (filtros.estado) parametros.set('estado', filtros.estado);
    if (filtros.quietos) parametros.set('quietos', '1');
    return pedir<Listado>(`envios?${parametros}`);
  },
  detalle: (guia: string) => pedir<Envio>(`envios/${encodeURIComponent(guia)}`),
  recibir: (datos: DatosEnvio) => pedir<Envio>('envios', datos),
  registrar: (guia: string, paso: { estado: Estado; motivo?: Motivo; nota?: string }) =>
    pedir<Envio>(`envios/${guia}/eventos`, paso),
};
