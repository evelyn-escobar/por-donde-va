import { DynamicModule, Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { EnVivoModule } from './en-vivo/en-vivo.module';
import { EnviosModule } from './envios/envios.module';
import { SolicitudesModule } from './solicitudes/solicitudes.module';
import { TableroModule } from './tablero/tablero.module';
import { UsuariosModule } from './usuarios/usuarios.module';

@Module({})
export class AppModule {
  // Recibe la dirección de MongoDB para que las pruebas usen otra base de datos
  static conectar(urlMongo: string): DynamicModule {
    return {
      module: AppModule,
      imports: [
        MongooseModule.forRoot(urlMongo),
        UsuariosModule,
        EnviosModule,
        SolicitudesModule,
        TableroModule,
        EnVivoModule,
      ],
    };
  }
}
