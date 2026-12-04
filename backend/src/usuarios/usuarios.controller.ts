import { Body, Controller, Delete, Get, HttpCode, Post, Req, Res } from '@nestjs/common';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import type { Request, Response } from 'express';
import { EN_PRODUCCION } from '../configuracion';
import { COOKIE, Empleado, leerToken, Publico } from './sesion.guard';
import { DURACION_SESION, UsuariosService } from './usuarios.service';

class IngresarDto {
  @IsString()
  @IsNotEmpty({ message: 'Escribe tu usuario' })
  @MaxLength(40)
  usuario: string;

  @IsString()
  @IsNotEmpty({ message: 'Escribe tu clave' })
  @MaxLength(100)
  clave: string;
}

@Controller('sesion')
export class UsuariosController {
  constructor(private readonly servicio: UsuariosService) {}

  @Publico()
  @Post()
  async ingresar(
    @Body() { usuario, clave }: IngresarDto,
    @Req() peticion: Request,
    @Res({ passthrough: true }) respuesta: Response,
  ) {
    const { token, nombre } = await this.servicio.ingresar(
      usuario.trim().toLowerCase(),
      clave,
      peticion.ip ?? '',
    );
    // httpOnly: el JavaScript de la página no puede leer la sesión
    respuesta.cookie(COOKIE, token, {
      httpOnly: true,
      sameSite: 'strict',
      secure: EN_PRODUCCION,
      maxAge: DURACION_SESION,
    });
    return { nombre };
  }

  @Get()
  actual(@Empleado() nombre: string) {
    return { nombre };
  }

  @Publico()
  @Delete()
  @HttpCode(204)
  async salir(@Req() peticion: Request, @Res({ passthrough: true }) respuesta: Response) {
    const token = leerToken(peticion);
    if (token) await this.servicio.salir(token);
    respuesta.clearCookie(COOKIE);
  }
}
