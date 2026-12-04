import {
  CanActivate,
  createParamDecorator,
  ExecutionContext,
  Injectable,
  SetMetadata,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { UsuariosService } from './usuarios.service';

export const COOKIE = 'sesion';
const PUBLICO = 'publico';

// Todo pide sesión, menos lo que lleve @Publico(). Así, una ruta nueva nace cerrada.
export const Publico = () => SetMetadata(PUBLICO, true);

// Nombre del empleado que hace la petición
export const Empleado = createParamDecorator(
  (_: unknown, contexto: ExecutionContext): string =>
    contexto.switchToHttp().getRequest().empleado,
);

export const leerToken = (peticion: Request) =>
  peticion.headers.cookie
    ?.split('; ')
    .find((c) => c.startsWith(`${COOKIE}=`))
    ?.slice(COOKIE.length + 1);

@Injectable()
export class SesionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly usuarios: UsuariosService,
  ) {}

  async canActivate(contexto: ExecutionContext) {
    const publico = this.reflector.getAllAndOverride<boolean>(PUBLICO, [
      contexto.getHandler(),
      contexto.getClass(),
    ]);
    if (publico) return true;

    const peticion = contexto.switchToHttp().getRequest();
    const token = leerToken(peticion);
    const sesion = token && (await this.usuarios.sesion(token));
    if (!sesion) throw new UnauthorizedException('Entra con tu usuario para continuar');
    peticion.empleado = sesion.nombre;
    return true;
  }
}
