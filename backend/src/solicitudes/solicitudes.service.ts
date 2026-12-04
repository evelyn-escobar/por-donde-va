import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model, Types } from 'mongoose';
import { Envio } from '../envios/envio.schema';
import { EnviosService } from '../envios/envios.service';
import { Solicitud, Tipo } from './solicitud.schema';

@Injectable()
export class SolicitudesService {
  constructor(
    @InjectModel(Solicitud.name) private readonly solicitudes: Model<Solicitud>,
    @InjectModel(Envio.name) private readonly envios: Model<Envio>,
    @InjectConnection() private readonly conexion: Connection,
    private readonly serviciosEnvio: EnviosService,
  ) {}

  async crear(guia: string, datos: { tipo: Tipo; mensaje: string }) {
    const envio = await this.serviciosEnvio.porGuia(guia);
    if (datos.tipo === 'cambiar_direccion' && envio.estado === 'entregado') {
      throw new ConflictException('El paquete ya se entregó: no se puede cambiar la dirección');
    }
    try {
      await this.solicitudes.create({ ...datos, guia });
    } catch (error) {
      if ((error as { code?: number }).code !== 11000) throw error;
      throw new ConflictException('Ya hay una solicitud sin responder para este paquete');
    }
    return this.deUnPaquete(guia);
  }

  // Lo que ve quien tiene la guía. El mensaje no sale: puede traer datos personales.
  deUnPaquete(guia: string) {
    return this.solicitudes
      .find({ guia })
      .select('tipo estado respuesta respondidaEn createdAt')
      .sort({ createdAt: -1 })
      .limit(5)
      .lean();
  }

  async listar(estado: 'pendiente' | 'respondida') {
    const [lista, pendientes] = await Promise.all([
      this.solicitudes.aggregate([
        { $match: { estado } },
        // Pendientes: primero quien lleva más tiempo esperando
        { $sort: estado === 'pendiente' ? { createdAt: 1 } : { respondidaEn: -1 } },
        { $limit: 50 },
        // Trae el paquete de la otra colección, como un JOIN de SQL
        {
          $lookup: {
            from: 'envios',
            localField: 'guia',
            foreignField: 'guia',
            as: 'envio',
            pipeline: [{ $project: { _id: 0, destinatario: 1, ruta: 1, estado: 1, eventos: 1 } }],
          },
        },
        { $unwind: '$envio' },
      ]),
      this.solicitudes.countDocuments({ estado: 'pendiente' }),
    ]);
    return { solicitudes: lista, pendientes };
  }

  // Responde y, si hace falta, cambia la dirección del paquete. Va en una
  // transacción: se guardan las dos cosas o ninguna.
  async responder(
    id: Types.ObjectId,
    { respuesta, direccion }: { respuesta: string; direccion?: string },
    empleado: string,
  ) {
    await this.conexion.transaction(async (session) => {
      const solicitud = await this.solicitudes.findOneAndUpdate(
        { _id: id, estado: 'pendiente' },
        { estado: 'respondida', respuesta, respondidaPor: empleado, respondidaEn: new Date() },
        { session },
      );
      if (!solicitud) {
        throw (await this.solicitudes.exists({ _id: id }))
          ? new ConflictException('Otra persona ya respondió esta solicitud')
          : new NotFoundException('Esa solicitud no existe');
      }
      if (!direccion) return;
      if (solicitud.tipo !== 'cambiar_direccion') {
        throw new BadRequestException('Esta solicitud no es para cambiar la dirección');
      }
      const { modifiedCount } = await this.envios.updateOne(
        { guia: solicitud.guia, estado: { $ne: 'entregado' } },
        { 'destinatario.direccion': direccion },
        // Cambiar la dirección no cuenta como movimiento del paquete
        { session, timestamps: false },
      );
      if (!modifiedCount) {
        throw new ConflictException('No se cambió la dirección: ya se entregó o es la misma');
      }
    });
  }
}
