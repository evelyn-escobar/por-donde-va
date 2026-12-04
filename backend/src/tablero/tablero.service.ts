import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, PipelineStage } from 'mongoose';
import { Envio } from '../envios/envio.schema';
import { sinMoverse } from '../envios/envios.service';

const ZONA = 'America/Bogota';
const DIA = 86_400_000;

// Un texto por día, "2026-12-04", en hora de Colombia
const aDia = (fecha: Date) => fecha.toLocaleDateString('en-CA', { timeZone: ZONA });

const contarSi = (condicion: object) => ({ $sum: { $cond: [condicion, 1, 0] } });

export interface Cifras {
  recibidos: number;
  entregados: number;
  conNovedad: number;
  horasEntrega: number | null;
  porDia: { dia: string; cantidad: number }[];
  rutas: { origen: string; destino: string; cantidad: number; horas: number | null }[];
  motivos: { motivo: string; cantidad: number }[];
  sinMoverse: number;
}

@Injectable()
export class TableroService {
  constructor(@InjectModel(Envio.name) private readonly envios: Model<Envio>) {}

  // Todas las cifras hablan de los paquetes recibidos en el período
  async cifras(dias: number): Promise<Cifras> {
    const hoy = aDia(new Date());
    // Colombia siempre está 5 horas detrás de la hora universal
    const desde = new Date(new Date(`${hoy}T00:00:00-05:00`).getTime() - (dias - 1) * DIA);

    const [[datos], quietos] = await Promise.all([
      this.envios.aggregate(this.consulta(desde)),
      this.envios.countDocuments(sinMoverse()),
    ]);

    const cantidades = new Map<string, number>(
      datos.porDia.map((d: { _id: string; cantidad: number }) => [d._id, d.cantidad]),
    );
    return {
      ...(datos.resumen[0] ?? { recibidos: 0, entregados: 0, conNovedad: 0, horasEntrega: null }),
      // Agrega los días sin paquetes: MongoDB solo devuelve los que tienen alguno
      porDia: Array.from({ length: dias }, (_, i) => {
        const dia = aDia(new Date(desde.getTime() + i * DIA));
        return { dia, cantidad: cantidades.get(dia) ?? 0 };
      }),
      rutas: datos.rutas,
      motivos: datos.motivos,
      sinMoverse: quietos,
    };
  }

  private consulta(desde: Date): PipelineStage[] {
    return [
      { $match: { createdAt: { $gte: desde } } },
      {
        $set: {
          entregado: { $eq: ['$estado', 'entregado'] },
          // Si no se ha entregado queda vacío, y $avg no lo tiene en cuenta
          horas: {
            $cond: [
              { $eq: ['$estado', 'entregado'] },
              { $divide: [{ $subtract: [{ $last: '$eventos.fecha' }, '$createdAt'] }, 3_600_000] },
              null,
            ],
          },
        },
      },
      // $facet responde las cuatro preguntas leyendo los paquetes una sola vez
      {
        $facet: {
          resumen: [
            {
              $group: {
                _id: null,
                recibidos: { $sum: 1 },
                entregados: contarSi('$entregado' as unknown as object),
                conNovedad: contarSi({ $in: ['novedad', '$eventos.estado'] }),
                horasEntrega: { $avg: '$horas' },
              },
            },
            { $unset: '_id' },
          ],
          porDia: [
            {
              $group: {
                _id: { $dateToString: { date: '$createdAt', format: '%Y-%m-%d', timezone: ZONA } },
                cantidad: { $sum: 1 },
              },
            },
          ],
          rutas: [
            {
              $group: {
                _id: { origen: { $first: '$ruta' }, destino: { $last: '$ruta' } },
                cantidad: { $sum: 1 },
                horas: { $avg: '$horas' },
              },
            },
            { $sort: { cantidad: -1, '_id.origen': 1, '_id.destino': 1 } },
            { $limit: 8 },
            { $project: { _id: 0, origen: '$_id.origen', destino: '$_id.destino', cantidad: 1, horas: 1 } },
          ],
          motivos: [
            // Separa el historial: un documento por cada evento
            { $unwind: '$eventos' },
            { $match: { 'eventos.estado': 'novedad' } },
            { $group: { _id: { $ifNull: ['$eventos.motivo', 'otro'] }, cantidad: { $sum: 1 } } },
            { $sort: { cantidad: -1, _id: 1 } },
            { $project: { _id: 0, motivo: '$_id', cantidad: 1 } },
          ],
        },
      },
    ];
  }
}
