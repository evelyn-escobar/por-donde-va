import { existsSync } from 'node:fs';

// Node lee el archivo .env sin librerías adicionales
if (existsSync('.env')) {
  process.loadEnvFile('.env');
}

export const MONGO_URL =
  process.env.MONGO_URL ?? 'mongodb://127.0.0.1:27019/por_donde_va?directConnection=true';
export const PUERTO = Number(process.env.PORT ?? 3001);
export const EN_PRODUCCION = process.env.NODE_ENV === 'production';
