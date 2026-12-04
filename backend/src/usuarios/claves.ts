import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const derivar = promisify(scrypt) as (clave: string, sal: string, largo: number) => Promise<Buffer>;

// Nunca se guarda la clave: solo un resumen que no se puede devolver
export async function cifrarClave(clave: string) {
  const sal = randomBytes(16).toString('hex');
  return `${sal}:${(await derivar(clave, sal, 64)).toString('hex')}`;
}

export async function claveCorrecta(clave: string, guardada: string) {
  const [sal, resumen] = guardada.split(':');
  return timingSafeEqual(await derivar(clave, sal, 64), Buffer.from(resumen, 'hex'));
}
