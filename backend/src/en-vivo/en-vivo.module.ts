import { Controller, Module, Param, Sse } from '@nestjs/common';
import { Publico } from '../usuarios/sesion.guard';
import { EnVivoService } from './en-vivo.service';

// Server-Sent Events: el servidor le envía avisos a la página por una conexión abierta
@Controller()
class EnVivoController {
  constructor(private readonly servicio: EnVivoService) {}

  @Publico()
  @Sse('rastreo/:guia/en-vivo')
  deUnPaquete(@Param('guia') guia: string) {
    return this.servicio.avisos(guia);
  }

  @Sse('en-vivo')
  deTodos() {
    return this.servicio.avisos();
  }
}

@Module({ controllers: [EnVivoController], providers: [EnVivoService] })
export class EnVivoModule {}
