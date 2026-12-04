import { Body, Controller, Get, HttpCode, Param, Post, Query } from '@nestjs/common';
import { IsObjectIdPipe } from '@nestjs/mongoose';
import { Transform } from 'class-transformer';
import { IsIn, IsNotEmpty, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { Types } from 'mongoose';
import { recortar } from '../envios/envio.dto';
import { Empleado, Publico } from '../usuarios/sesion.guard';
import { Tipo, TIPOS } from './solicitud.schema';
import { SolicitudesService } from './solicitudes.service';

class CrearSolicitudDto {
  @IsIn(TIPOS, { message: 'Elige qué necesitas' })
  tipo: Tipo;

  @Transform(recortar)
  @IsString()
  @MinLength(8, { message: 'Cuéntanos un poco más, en 8 letras o más' })
  @MaxLength(400, { message: 'El mensaje puede tener hasta 400 letras' })
  mensaje: string;
}

class ResponderDto {
  @Transform(recortar)
  @IsString()
  @IsNotEmpty({ message: 'Escribe la respuesta' })
  @MaxLength(600)
  respuesta: string;

  @IsOptional()
  @Transform(recortar)
  @IsString()
  @MaxLength(120)
  direccion?: string;
}

class ListarDto {
  @IsOptional()
  @IsIn(['pendiente', 'respondida'])
  estado?: 'pendiente' | 'respondida';
}

@Controller()
export class SolicitudesController {
  constructor(private readonly servicio: SolicitudesService) {}

  @Publico()
  @Get('rastreo/:guia/solicitudes')
  deUnPaquete(@Param('guia') guia: string) {
    return this.servicio.deUnPaquete(guia);
  }

  @Publico()
  @Post('rastreo/:guia/solicitudes')
  crear(@Param('guia') guia: string, @Body() datos: CrearSolicitudDto) {
    return this.servicio.crear(guia, datos);
  }

  @Get('solicitudes')
  listar(@Query() { estado = 'pendiente' }: ListarDto) {
    return this.servicio.listar(estado);
  }

  @Post('solicitudes/:id/respuesta')
  @HttpCode(204)
  responder(
    @Param('id', IsObjectIdPipe) id: string,
    @Body() datos: ResponderDto,
    @Empleado() empleado: string,
  ) {
    return this.servicio.responder(new Types.ObjectId(id), datos, empleado);
  }
}
