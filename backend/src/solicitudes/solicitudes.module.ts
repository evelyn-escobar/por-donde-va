import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { EnviosModule } from '../envios/envios.module';
import { Solicitud, SolicitudSchema } from './solicitud.schema';
import { SolicitudesController } from './solicitudes.controller';
import { SolicitudesService } from './solicitudes.service';

@Module({
  imports: [
    EnviosModule,
    MongooseModule.forFeature([{ name: Solicitud.name, schema: SolicitudSchema }]),
  ],
  controllers: [SolicitudesController],
  providers: [SolicitudesService],
})
export class SolicitudesModule {}
