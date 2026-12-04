import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Envio, EnvioSchema } from './envio.schema';
import { EnviosController } from './envios.controller';
import { EnviosService } from './envios.service';

@Module({
  imports: [MongooseModule.forFeature([{ name: Envio.name, schema: EnvioSchema }])],
  controllers: [EnviosController],
  providers: [EnviosService],
  // El tablero y las solicitudes también consultan los envíos
  exports: [EnviosService, MongooseModule],
})
export class EnviosModule {}
