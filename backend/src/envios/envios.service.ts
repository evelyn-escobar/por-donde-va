import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model } from 'mongoose';
import { BuscarEnviosDto, RecibirEnvioDto, RegistrarEventoDto } from './envio.dto';
import { Envio } from './envio.schema';
import { pasosSiguientes } from './estados';
import { guiaValida, nuevaGuia } from './guia';
import { GUIAS_DE_MUESTRA } from './muestras';
import { calcularRuta, CIUDADES } from './rutas';

export const ENVIOS_POR_PAGINA = 10;

// Paquetes sin entregar que llevan más de dos días sin moverse
export const sinMoverse = (): FilterQuery<Envio> => ({
  estado: { $ne: 'entregado' },
  updatedAt: { $lt: new Date(Date.now() - 48 * 3_600_000) },
});

@Injectable()
export class EnviosService {
  constructor(@InjectModel(Envio.name) private readonly envios: Model<Envio>) {}

  // Lo que ve cualquier persona con el número de guía: sin teléfonos,
  // dirección ni apellidos completos.
  async rastrear(guia: string) {
    const envio = await this.porGuia(guia);
    return {
      guia: envio.guia,
      remitente: nombreCorto(envio.remitente.nombre),
      destinatario: nombreCorto(envio.destinatario.nombre),
      contenido: envio.contenido,
      pesoKg: envio.pesoKg,
      ruta: envio.ruta,
      estado: envio.estado,
      eventos: envio.eventos.map(({ por, ...evento }) => evento),
    };
  }

  async muestras() {
    const envios = await this.envios
      .find({ guia: { $in: GUIAS_DE_MUESTRA } })
      .select('-_id guia ruta estado eventos.ciudad eventos.estado')
      .lean();
    return GUIAS_DE_MUESTRA.flatMap((guia) => envios.filter((e) => e.guia === guia));
  }

  // Lo que ve el equipo en el mostrador
  async detalle(guia: string) {
    const envio = await this.porGuia(guia);
    return { ...envio, siguientes: pasosSiguientes(envio) };
  }

  async buscar({ q, estado, quietos, pagina = 1 }: BuscarEnviosDto) {
    const coincide = q ? this.filtroTexto(q) : {};
    const filtro: FilterQuery<Envio> = {
      ...coincide,
      ...(estado && { estado }),
      ...(quietos && sinMoverse()),
    };

    const [envios, total, porEstado, cuantosQuietos] = await Promise.all([
      this.envios
        .find(filtro)
        .select('guia remitente.nombre destinatario.nombre ruta estado eventos')
        .sort({ updatedAt: -1, _id: -1 })
        .skip((pagina - 1) * ENVIOS_POR_PAGINA)
        .limit(ENVIOS_POR_PAGINA)
        .lean(),
      this.envios.countDocuments(filtro),
      // Agrupa y cuenta dentro de MongoDB, como un GROUP BY de SQL
      this.envios.aggregate<{ _id: string; cantidad: number }>([
        { $match: coincide },
        { $group: { _id: '$estado', cantidad: { $sum: 1 } } },
      ]),
      this.envios.countDocuments({ ...coincide, ...sinMoverse() }),
    ]);

    return {
      envios: envios.map(({ eventos, ...envio }) => ({
        ...envio,
        ultimo: eventos[eventos.length - 1],
      })),
      total,
      pagina,
      paginas: Math.max(1, Math.ceil(total / ENVIOS_POR_PAGINA)),
      quietos: cuantosQuietos,
      porEstado: Object.fromEntries(porEstado.map((e) => [e._id, e.cantidad])),
    };
  }

  async recibir({ origen, destino, ...datos }: RecibirEnvioDto, por: string) {
    if (origen === destino) {
      throw new BadRequestException('El origen y el destino deben ser ciudades distintas');
    }
    const envio = {
      ...datos,
      ruta: calcularRuta(origen, destino),
      estado: 'recibido' as const,
      eventos: [{ estado: 'recibido' as const, ciudad: origen, fecha: new Date(), por }],
    };
    // Si el número ya existe (error 11000 de MongoDB), prueba con otro
    for (let intento = 0; intento < 5; intento++) {
      try {
        return (await this.envios.create({ ...envio, guia: nuevaGuia() })).toObject();
      } catch (error) {
        if ((error as { code?: number }).code !== 11000) throw error;
      }
    }
    throw new ConflictException('No se pudo asignar un número de guía. Intenta de nuevo');
  }

  async registrarEvento(guia: string, { estado, motivo, nota }: RegistrarEventoDto, por: string) {
    const envio = await this.porGuia(guia);
    const paso = pasosSiguientes(envio).find((p) => p.estado === estado);
    if (!paso) {
      throw new ConflictException('Ese paso no corresponde al estado actual del paquete');
    }
    if (estado === 'novedad' && !motivo) {
      throw new BadRequestException('Elige por qué no se pudo entregar');
    }
    const evento = {
      ...paso,
      fecha: new Date(),
      por,
      ...(nota && { nota }),
      ...(estado === 'novedad' && { motivo }),
    };
    // Solo actualiza si nadie registró otro evento mientras tanto
    const actualizado = await this.envios
      .findOneAndUpdate(
        { guia, eventos: { $size: envio.eventos.length } },
        { $set: { estado }, $push: { eventos: evento } },
        { new: true },
      )
      .lean();
    if (!actualizado) {
      throw new ConflictException('Otra persona actualizó este paquete. Vuelve a abrirlo');
    }
    return { ...actualizado, siguientes: pasosSiguientes(actualizado) };
  }

  async porGuia(guia: string) {
    if (!guiaValida(guia)) {
      throw new BadRequestException('Ese número no es de una guía. Revisa que no falte ni sobre un dígito');
    }
    const envio = await this.envios.findOne({ guia }).lean();
    if (!envio) throw new NotFoundException('No hay ningún paquete con esa guía');
    return envio;
  }

  // Busca por guía, celular, nombre o ciudad
  private filtroTexto(q: string): FilterQuery<Envio> {
    const digitos = q.replace(/[\s-]/g, '');
    if (/^\d+$/.test(digitos)) {
      const inicio = new RegExp(`^${digitos}`);
      return {
        $or: [
          { guia: inicio },
          { 'remitente.telefono': inicio },
          { 'destinatario.telefono': inicio },
        ],
      };
    }
    const patron = new RegExp(sinTildes(q), 'i');
    const ciudades = Object.keys(CIUDADES).filter((id) => patron.test(CIUDADES[id].nombre));
    return {
      $or: [
        { 'remitente.nombre': patron },
        { 'destinatario.nombre': patron },
        // Origen o destino, no las ciudades por donde solo pasa
        { 'ruta.0': { $in: ciudades } },
        { $expr: { $in: [{ $last: '$ruta' }, ciudades] } },
      ],
    };
  }
}

// "Luz Marina Perdomo" → "Luz P."
function nombreCorto(nombre: string) {
  const partes = nombre.split(/\s+/);
  return partes.length > 1 ? `${partes[0]} ${partes[partes.length - 1][0]}.` : partes[0];
}

// Convierte "garzon" en un patrón que también encuentra "Garzón"
function sinTildes(texto: string) {
  const letras: Record<string, string> = {
    a: '[aá]', e: '[eé]', i: '[ií]', o: '[oó]', u: '[uúü]', n: '[nñ]',
  };
  return texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    .replace(/[aeioun]/g, (letra) => letras[letra]);
}
