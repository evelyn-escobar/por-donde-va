import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configurarApp } from './configurar-app';
import { MONGO_URL, PUERTO } from './configuracion';

async function iniciar() {
  const app = await NestFactory.create(AppModule.conectar(MONGO_URL));
  configurarApp(app);
  app.enableShutdownHooks();
  // Solo acepta conexiones de este computador
  await app.listen(PUERTO, '127.0.0.1');
  console.log(`API lista en http://localhost:${PUERTO}/api`);
}

iniciar();
