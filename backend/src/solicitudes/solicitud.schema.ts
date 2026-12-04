import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

export const TIPOS = ['no_ha_llegado', 'cambiar_direccion', 'llego_danado', 'otra'] as const;
export type Tipo = (typeof TIPOS)[number];

// Va en su propia colección, unida por la guía: se consulta y se responde
// aparte del paquete, al contrario de los eventos, que siempre van con él.
@Schema({ collection: 'solicitudes', timestamps: { createdAt: true, updatedAt: false }, versionKey: false })
export class Solicitud {
  @Prop({ required: true })
  guia: string;

  @Prop({ type: String, enum: TIPOS, required: true })
  tipo: Tipo;

  @Prop({ required: true })
  mensaje: string;

  @Prop({ type: String, enum: ['pendiente', 'respondida'], default: 'pendiente' })
  estado: 'pendiente' | 'respondida';

  @Prop()
  respuesta?: string;

  @Prop()
  respondidaPor?: string;

  @Prop()
  respondidaEn?: Date;

  createdAt: Date;
}

export const SolicitudSchema = SchemaFactory.createForClass(Solicitud);
SolicitudSchema.index({ estado: 1, createdAt: 1 });
// Índice parcial: cada paquete puede tener una sola solicitud sin responder
SolicitudSchema.index(
  { guia: 1 },
  { unique: true, partialFilterExpression: { estado: 'pendiente' }, name: 'una_pendiente_por_guia' },
);
SolicitudSchema.index({ guia: 1, createdAt: -1 });
