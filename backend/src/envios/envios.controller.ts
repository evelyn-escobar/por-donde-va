import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { Empleado, Publico } from '../usuarios/sesion.guard';
import { BuscarEnviosDto, RecibirEnvioDto, RegistrarEventoDto } from './envio.dto';
import { EnviosService } from './envios.service';
import { CARRETERAS, CIUDADES } from './rutas';

@Controller()
export class EnviosController {
  constructor(private readonly servicio: EnviosService) {}

  // Público: lo usa quien espera el paquete
  @Publico()
  @Get('rastreo')
  muestras() {
    return this.servicio.muestras();
  }

  @Publico()
  @Get('rastreo/:guia')
  rastrear(@Param('guia') guia: string) {
    return this.servicio.rastrear(guia);
  }

  // Ciudades y carreteras para dibujar el mapa
  @Publico()
  @Get('red')
  red() {
    return { ciudades: CIUDADES, carreteras: CARRETERAS };
  }

  // Mostrador: lo usa el equipo de la oficina
  @Get('envios')
  buscar(@Query() filtros: BuscarEnviosDto) {
    return this.servicio.buscar(filtros);
  }

  @Get('envios/:guia')
  detalle(@Param('guia') guia: string) {
    return this.servicio.detalle(guia);
  }

  @Post('envios')
  recibir(@Body() datos: RecibirEnvioDto, @Empleado() empleado: string) {
    return this.servicio.recibir(datos, empleado);
  }

  @Post('envios/:guia/eventos')
  registrarEvento(
    @Param('guia') guia: string,
    @Body() evento: RegistrarEventoDto,
    @Empleado() empleado: string,
  ) {
    return this.servicio.registrarEvento(guia, evento, empleado);
  }
}
