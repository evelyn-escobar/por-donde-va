import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

@Schema({ collection: 'usuarios', versionKey: false })
export class Usuario {
  @Prop({ required: true, unique: true })
  usuario: string;

  @Prop({ required: true })
  nombre: string;

  @Prop({ required: true })
  clave: string;
}
export const UsuarioSchema = SchemaFactory.createForClass(Usuario);

@Schema({ collection: 'sesiones', versionKey: false })
export class Sesion {
  // Resumen del token: si alguien copia la base de datos, no puede entrar con él
  @Prop({ required: true, unique: true })
  token: string;

  @Prop({ required: true })
  usuarioId: Types.ObjectId;

  @Prop({ required: true })
  nombre: string;

  // Índice TTL: MongoDB borra solo las sesiones vencidas
  @Prop({ required: true, index: { expires: 0 } })
  vence: Date;
}
export const SesionSchema = SchemaFactory.createForClass(Sesion);
