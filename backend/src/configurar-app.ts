import { INestApplication, ValidationPipe } from '@nestjs/common';

// Se comparte entre main.ts y las pruebas para que ambos se comporten igual
export function configurarApp(app: INestApplication) {
  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true, // convierte "2" en 2 según el tipo del DTO
      whitelist: true, // quita los campos que el DTO no declara
    }),
  );
}
