import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { ESTADOS, Estado, Motivo, MOTIVOS } from './estados';

@Schema({ _id: false })
export class Persona {
  @Prop({ required: true })
  nombre: string;

  @Prop({ required: true })
  telefono: string;

  @Prop()
  direccion?: string;
}

@Schema({ _id: false })
export class Evento {
  @Prop({ type: String, enum: ESTADOS, required: true })
  estado: Estado;

  @Prop({ required: true })
  ciudad: string;

  @Prop({ required: true })
  fecha: Date;

  @Prop({ type: String, enum: MOTIVOS })
  motivo?: Motivo;

  @Prop()
  nota?: string;

  // Empleado que lo registró. No sale en el rastreo público.
  @Prop()
  por?: string;
}

// Un envío completo es un solo documento: personas, ruta e historial van
// adentro. Para mostrar el rastreo basta una consulta, sin unir tablas.
@Schema({ collection: 'envios', timestamps: true, versionKey: false })
export class Envio {
  @Prop({ required: true, unique: true })
  guia: string;

  @Prop({ type: SchemaFactory.createForClass(Persona), required: true })
  remitente: Persona;

  @Prop({ type: SchemaFactory.createForClass(Persona), required: true })
  destinatario: Persona;

  @Prop({ required: true })
  contenido: string;

  @Prop({ required: true })
  pesoKg: number;

  @Prop({ type: [String], required: true })
  ruta: string[];

  // Repite el estado del último evento para poder filtrar con un índice
  @Prop({ type: String, enum: ESTADOS, required: true, index: true })
  estado: Estado;

  @Prop({ type: [SchemaFactory.createForClass(Evento)], required: true })
  eventos: Evento[];

  createdAt: Date;
  updatedAt: Date;
}

export const EnvioSchema = SchemaFactory.createForClass(Envio);
EnvioSchema.index({ updatedAt: -1 });
EnvioSchema.index({ createdAt: 1 });
