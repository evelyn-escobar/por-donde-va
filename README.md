# ¿Por dónde va?

Sistema para una empresa de encomiendas: el cliente rastrea su paquete en un mapa de Colombia y la oficina lo recibe, lo mueve y responde solicitudes. Cuando el mostrador registra un paso, la página del cliente se actualiza sola.

La idea viene de mi trabajo en servicio al cliente de una empresa de mensajería, donde la pregunta de todos los días era esa: «¿por dónde va mi paquete?».

![Seguimiento de un paquete de Neiva a Bogotá](docs/rastreo.png)

**Tecnologías:** MongoDB, NestJS, Vue 3, TypeScript y Docker.

## Qué hace

**Para el cliente**
- Responde en lenguaje sencillo: «Ya pasó por Espinal y va hacia Bogotá», con la ruta en el mapa y la etapa en la que va.
- Se actualiza en vivo, sin recargar la página.
- Permite pedir ayuda: no ha llegado, cambiar la dirección o llegó dañado. La respuesta aparece ahí mismo.

**Para la oficina, con usuario y clave**
- **Mostrador:** recibe paquetes, calcula la ruta más corta, imprime la etiqueta con código de barras y QR, y busca por guía, nombre, celular o ciudad.
- **Solicitudes:** muestra primero a quien lleva más tiempo esperando y sugiere una respuesta según el estado real del paquete.
- **Tablero:** paquetes por día, tiempo promedio de entrega, rutas más usadas, motivos de novedad y paquetes que llevan dos días sin moverse.

![Tablero con las cifras de los últimos 30 días](docs/tablero.png)

![Mostrador con la lista de paquetes](docs/mostrador.png)

![Ingreso de empleados, con la bodega dibujada](docs/ingreso.png)

![Solicitudes de los clientes](docs/solicitudes.png)

## Cómo usa MongoDB

| Necesidad | Solución | Archivo |
|---|---|---|
| Mostrar un paquete con todo su historial | Los eventos van dentro del documento: una sola lectura | `envios/envio.schema.ts` |
| Avisar los cambios en vivo | Change streams y Server-Sent Events | `en-vivo/en-vivo.service.ts` |
| Calcular las cifras del tablero | Agregación con `$facet`, `$group` y `$unwind` | `tablero/tablero.service.ts` |
| Unir solicitudes con paquetes | `$lookup` con proyección | `solicitudes/solicitudes.service.ts` |
| Responder y cambiar la dirección a la vez | Transacción: se guardan las dos cosas o ninguna | `solicitudes/solicitudes.service.ts` |
| Una sola solicitud sin responder por paquete | Índice único parcial | `solicitudes/solicitud.schema.ts` |
| Borrar sesiones vencidas | Índice TTL | `usuarios/usuario.schema.ts` |
| Evitar que dos personas registren el mismo paso | Actualización condicionada al historial leído | `envios/envios.service.ts` |

## Cómo ejecutarlo

Necesitas [Node.js 22 o superior](https://nodejs.org) y [Docker Desktop](https://www.docker.com/products/docker-desktop/).

```bash
# 1. Base de datos
docker compose up -d --wait

# 2. API (primera terminal)
cd backend
npm install
npm run seed   # carga 633 paquetes inventados y la cuenta de prueba
npm start

# 3. Página (segunda terminal)
cd frontend
npm install
npm run dev
```

Abre <http://localhost:5174>. Para entrar al mostrador usa el botón «Entrar con la cuenta de prueba». En Windows, después de instalar las dependencias, basta con abrir `INICIAR.cmd`.

**Para ver la actualización en vivo:** abre la guía `4100281734` en una ventana y el mismo paquete en el mostrador en otra. Registra el siguiente paso y mira la primera.

Las fechas de los ejemplos se calculan el día que se cargan. Para renovarlas: `npm run seed -- --reiniciar` (borra todo lo guardado).

## API

| Método | Ruta | Sesión | Descripción |
|---|---|---|---|
| GET | `/api/rastreo/:guia` | No | Seguimiento, con los datos personales protegidos |
| GET | `/api/rastreo/:guia/en-vivo` | No | Avisos de cambios de ese paquete |
| GET, POST | `/api/rastreo/:guia/solicitudes` | No | Solicitudes del cliente |
| GET | `/api/rastreo`, `/api/red` | No | Guías de muestra, ciudades y carreteras |
| GET, POST, DELETE | `/api/sesion` | | Ver, abrir y cerrar la sesión |
| GET, POST | `/api/envios` | Sí | Busca y recibe paquetes |
| GET | `/api/envios/:guia` | Sí | Detalle para el mostrador |
| POST | `/api/envios/:guia/eventos` | Sí | Registra el siguiente paso |
| GET | `/api/solicitudes` | Sí | Solicitudes por estado |
| POST | `/api/solicitudes/:id/respuesta` | Sí | Responde y cambia la dirección |
| GET | `/api/tablero?dias=30` | Sí | Cifras de 7, 30 o 90 días |
| GET | `/api/en-vivo` | Sí | Avisos de todos los cambios |

## Seguridad

- Todas las rutas piden sesión, menos las marcadas como públicas.
- Las claves se guardan con scrypt y la sesión viaja en una cookie que JavaScript no puede leer.
- Después de cinco claves equivocadas hay que esperar un minuto.
- El rastreo público no muestra celulares, direcciones, apellidos completos ni el mensaje de las solicitudes.

## Pruebas

```bash
cd backend
npm test
```

Son 20 pruebas. Hacen peticiones reales a la API y usan una base de datos aparte, que se borra al terminar. MongoDB debe estar encendido.

## Alcance

Es un proyecto de portafolio para uso local: la API solo acepta conexiones del mismo computador. Antes de publicarlo habría que quitar la cuenta de prueba y limitar cuántas solicitudes puede enviar cada persona. La empresa, las personas y los envíos son inventados, y las rutas usan distancias aproximadas en línea recta.

Mapa: [Natural Earth](https://www.naturalearthdata.com), dominio público. Letra: [Archivo](https://fonts.google.com/specimen/Archivo), licencia OFL.
