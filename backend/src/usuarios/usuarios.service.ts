import { HttpException, Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { createHash, randomBytes } from 'node:crypto';
import { Model } from 'mongoose';
import { cifrarClave, claveCorrecta } from './claves';
import { Sesion, Usuario } from './usuario.schema';

export const DURACION_SESION = 8 * 3_600_000; // un turno de trabajo
const MAX_FALLOS = 5;
const ESPERA = 60_000;

const resumir = (token: string) => createHash('sha256').update(token).digest('hex');

@Injectable()
export class UsuariosService {
  // Claves equivocadas por dirección IP, para frenar a quien prueba muchas
  private readonly fallos = new Map<string, { cantidad: number; hasta: number }>();
  private readonly claveFalsa = cifrarClave('nadie');

  constructor(
    @InjectModel(Usuario.name) private readonly usuarios: Model<Usuario>,
    @InjectModel(Sesion.name) private readonly sesiones: Model<Sesion>,
  ) {}

  async ingresar(usuario: string, clave: string, ip: string) {
    const previos = this.fallos.get(ip);
    if (previos && previos.hasta < Date.now()) this.fallos.delete(ip);
    else if (previos && previos.cantidad >= MAX_FALLOS) {
      throw new HttpException('Demasiados intentos. Espera un minuto y vuelve a probar', 429);
    }

    const cuenta = await this.usuarios.findOne({ usuario }).lean();
    // Si el usuario no existe también compara, para tardar siempre lo mismo
    const correcta = await claveCorrecta(clave, cuenta?.clave ?? (await this.claveFalsa));
    if (!cuenta || !correcta) {
      const cantidad = (this.fallos.get(ip)?.cantidad ?? 0) + 1;
      this.fallos.set(ip, { cantidad, hasta: Date.now() + ESPERA });
      throw new UnauthorizedException('El usuario o la clave no coinciden');
    }

    this.fallos.delete(ip);
    const token = randomBytes(32).toString('base64url');
    await this.sesiones.create({
      token: resumir(token),
      usuarioId: cuenta._id,
      nombre: cuenta.nombre,
      vence: new Date(Date.now() + DURACION_SESION),
    });
    return { token, nombre: cuenta.nombre };
  }

  // MongoDB borra las sesiones vencidas cada minuto; por eso también se revisa la fecha
  sesion(token: string) {
    return this.sesiones.findOne({ token: resumir(token), vence: { $gt: new Date() } }).lean();
  }

  async salir(token: string) {
    await this.sesiones.deleteOne({ token: resumir(token) });
  }
}
