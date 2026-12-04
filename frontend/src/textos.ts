import { shallowRef } from 'vue';
import { api, type Estado, type Evento, type Motivo, type Red, type Tipo } from './api';

// Las ciudades se piden una sola vez y las comparten todas las pantallas
export const red = shallowRef<Red>({ ciudades: {}, carreteras: [] });

export async function cargarRed() {
  if (!red.value.carreteras.length) red.value = await api.red();
}

export const ciudad = (id: string) => red.value.ciudades[id]?.nombre ?? '';

export const ESTADOS: Record<Estado, string> = {
  novedad: 'Con novedad',
  recibido: 'Por despachar',
  en_camino: 'En camino',
  en_bodega: 'Por repartir',
  en_reparto: 'En reparto',
  entregado: 'Entregado',
};

export const MOTIVOS: Record<Motivo, string> = {
  nadie: 'No había nadie',
  direccion: 'Dirección incompleta',
  rechazado: 'No lo quisieron recibir',
  otro: 'Otro motivo',
};

export const TIPOS: Record<Tipo, string> = {
  no_ha_llegado: 'No me ha llegado',
  cambiar_direccion: 'Cambiar la dirección',
  llego_danado: 'Llegó dañado o incompleto',
  otra: 'Otra cosa',
};

// Lo que explica una novedad o una entrega
export const explicacion = (evento: Evento) =>
  evento.nota ?? (evento.motivo && evento.motivo !== 'otro' ? MOTIVOS[evento.motivo] : undefined);

// 37,2 horas → "1 día y 13 horas"
export function duracion(horas: number): string {
  const total = Math.round(horas);
  const dias = Math.floor(total / 24);
  const resto = total % 24;
  const partes = [];
  if (dias) partes.push(`${dias} ${dias === 1 ? 'día' : 'días'}`);
  if (resto || !dias) partes.push(`${resto} ${resto === 1 ? 'hora' : 'horas'}`);
  return partes.join(' y ');
}

export const horasDesde = (fecha: string) => (Date.now() - new Date(fecha).getTime()) / 3_600_000;

type Recorrido = { estado: Estado; ruta: string[]; eventos: Evento[] };

const ultimo = (eventos: Evento[]) => eventos[eventos.length - 1];

// La próxima ciudad de la ruta después de donde está el paquete
const proxima = ({ ruta, eventos }: Recorrido) =>
  ruta[ruta.indexOf(ultimo(eventos).ciudad) + 1];

// La respuesta corta a "¿por dónde va?", como la diría alguien en la oficina
export function respuesta(envio: Recorrido): string {
  const aqui = ciudad(ultimo(envio.eventos).ciudad);
  switch (envio.estado) {
    case 'recibido':
      return `Está en ${aqui}, listo para salir.`;
    case 'en_camino':
      return ultimo(envio.eventos).ciudad === envio.ruta[0]
        ? `Salió de ${aqui} y va hacia ${ciudad(proxima(envio))}.`
        : `Ya pasó por ${aqui} y va hacia ${ciudad(proxima(envio))}.`;
    case 'en_bodega':
      return `Ya llegó a ${aqui}. Falta repartirlo.`;
    case 'en_reparto':
      return `Va en reparto por ${aqui}.`;
    case 'novedad':
      return `Está en ${aqui}, pero no se pudo entregar.`;
    case 'entregado':
      return `Ya lo entregamos en ${aqui}.`;
  }
}

export function describir(evento: Evento, origen: string): string {
  const lugar = ciudad(evento.ciudad);
  return {
    recibido: `Lo recibimos en ${lugar}`,
    en_camino: evento.ciudad === origen ? `Salió de ${lugar}` : `Pasó por ${lugar}`,
    en_bodega: `Llegó a ${lugar}`,
    en_reparto: 'Salió a reparto',
    novedad: 'No se pudo entregar',
    entregado: 'Entregado',
  }[evento.estado];
}

// El botón que registra cada paso en el mostrador
export function accion(paso: { estado: Estado; ciudad: string }, desde: Estado): string {
  const lugar = ciudad(paso.ciudad);
  return {
    recibido: '',
    en_camino: desde === 'recibido' ? `Despachar desde ${lugar}` : `Pasó por ${lugar}`,
    en_bodega: `Llegó a ${lugar}`,
    en_reparto: desde === 'novedad' ? 'Volver a repartir' : 'Sacar a reparto',
    novedad: 'No se pudo entregar',
    entregado: 'Entregar',
  }[paso.estado];
}

export const separarGuia = (guia: string) =>
  guia.replace(/^(\d{4})(\d{3})(\d{3})$/, '$1 $2 $3');

export const separarCelular = (numero: string) =>
  numero.replace(/^(\d{3})(\d{3})(\d{4})$/, '$1 $2 $3');

export const peso = (kg: number) => `${kg.toLocaleString('es-CO')} kg`;

export function cuando(fecha: string): string {
  const dia = new Date(fecha);
  const hora = dia.toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' });
  const medianoche = (d: Date) => new Date(d).setHours(0, 0, 0, 0);
  const dias = Math.round((medianoche(new Date()) - medianoche(dia)) / 86_400_000);
  if (dias === 0) return `Hoy, ${hora}`;
  if (dias === 1) return `Ayer, ${hora}`;
  return `${dia.toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })}, ${hora}`;
}
