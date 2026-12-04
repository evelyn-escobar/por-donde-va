import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { MongooseModule } from '@nestjs/mongoose';
import { SesionGuard } from './sesion.guard';
import { Sesion, SesionSchema, Usuario, UsuarioSchema } from './usuario.schema';
import { UsuariosController } from './usuarios.controller';
import { UsuariosService } from './usuarios.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Usuario.name, schema: UsuarioSchema },
      { name: Sesion.name, schema: SesionSchema },
    ]),
  ],
  controllers: [UsuariosController],
  // APP_GUARD protege todas las rutas de la aplicación
  providers: [UsuariosService, { provide: APP_GUARD, useClass: SesionGuard }],
})
export class UsuariosModule {}
