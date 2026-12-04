import 'reflect-metadata';
import { INestApplication } from '@nestjs/common';
import { getConnectionToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import { Connection } from 'mongoose';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configurarApp } from '../src/configurar-app';
import { guiaValida, nuevaGuia } from '../src/envios/guia';
import { calcularRuta, CIUDADES } from '../src/envios/rutas';
import { inventarEnvios } from '../src/historial-inventado';
import { cifrarClave } from '../src/usuarios/claves';

// Base de datos exclusiva de las pruebas
const URL_PRUEBAS = 'mongodb://127.0.0.1:27019/por_donde_va_pruebas?directConnection=true';

const paquete = (cambios = {}) => ({
  remitente: { nombre: 'Luz Marina Perdomo', telefono: '300 000 0001' },
  destinatario: {
    nombre: 'Andrés Garzón',
    telefono: '3000000002',
    direccion: 'Calle 1 # 2-3',
  },
  origen: 'neiva',
  destino: 'bogota',
  contenido: 'Achiras',
  pesoKg: 2,
  ...cambios,
});

describe('Rutas', () => {
  it('encuentra el camino por las ciudades intermedias', () => {
    expect(calcularRuta('neiva', 'bogota')).toEqual(['neiva', 'espinal', 'bogota']);
    expect(calcularRuta('pitalito', 'cali')).toEqual(['pitalito', 'popayan', 'cali']);
  });

  it('conecta todas las ciudades entre sí', () => {
    const ids = Object.keys(CIUDADES);
    for (const a of ids)
      for (const b of ids) {
        const ruta = calcularRuta(a, b);
        expect([ruta[0], ruta[ruta.length - 1]]).toEqual([a, b]);
      }
  });
});

describe('Número de guía', () => {
  it('detecta un dígito equivocado', () => {
    const guia = nuevaGuia();
    expect(guiaValida(guia)).toBe(true);
    const otro = (Number(guia[4]) + 1) % 10;
    expect(guiaValida(guia.slice(0, 4) + otro + guia.slice(5))).toBe(false);
  });
});

describe('API', () => {
  let app: INestApplication;
  let conexion: Connection;
  let cookie: string;
  const publico = () => request(app.getHttpServer());
  // Peticiones de un empleado que ya entró con su usuario
  const api = () => request.agent(app.getHttpServer()).set('Cookie', cookie);
  const ingresar = (usuario: string, clave: string) =>
    publico().post('/api/sesion').send({ usuario, clave });
  const recibir = async (cambios = {}) =>
    (await api().post('/api/envios').send(paquete(cambios)).expect(201)).body;
  const registrar = (guia: string, estado: string, motivo?: string) =>
    api().post(`/api/envios/${guia}/eventos`).send({ estado, motivo });
  const solicitar = (guia: string, tipo: string, mensaje = 'Vivo en otra casa ahora') =>
    publico().post(`/api/rastreo/${guia}/solicitudes`).send({ tipo, mensaje });

  beforeAll(async () => {
    const modulo = await Test.createTestingModule({
      imports: [AppModule.conectar(URL_PRUEBAS)],
    }).compile();
    app = modulo.createNestApplication();
    configurarApp(app);
    await app.init();
    conexion = app.get(getConnectionToken());
    await Promise.all(['Envio', 'Solicitud', 'Usuario'].map((m) => conexion.model(m).init()));
    await conexion.model('Usuario').deleteMany({});
    await conexion
      .model('Usuario')
      .create({ usuario: 'ana', nombre: 'Ana Prueba', clave: await cifrarClave('clave-de-ana') });
    cookie = (await ingresar('ana', 'clave-de-ana').expect(201)).get('Set-Cookie')![0];
  });
  beforeEach(async () => {
    await conexion.model('Envio').deleteMany({});
    await conexion.model('Solicitud').deleteMany({});
  });
  afterAll(async () => {
    await conexion.dropDatabase();
    await app.close();
  });

  it('lleva un paquete desde que se recibe hasta que se entrega', async () => {
    const { guia } = await recibir();
    await registrar(guia, 'en_camino').expect(201); // sale de Neiva
    await registrar(guia, 'en_camino').expect(201); // pasa por Espinal
    await registrar(guia, 'en_bodega').expect(201); // llega a Bogotá
    await registrar(guia, 'en_reparto').expect(201);
    await registrar(guia, 'novedad', 'nadie').expect(201);
    await registrar(guia, 'en_reparto').expect(201);
    const { body } = await registrar(guia, 'entregado').expect(201);
    expect(body.siguientes).toEqual([]);
    expect(body.eventos.map((e: { ciudad: string }) => e.ciudad)).toEqual([
      'neiva', 'neiva', 'espinal', 'bogota', 'bogota', 'bogota', 'bogota', 'bogota',
    ]);
  });

  it('no permite saltarse pasos', async () => {
    const { guia } = await recibir();
    await registrar(guia, 'entregado').expect(409);
  });

  it('exige el motivo de una novedad', async () => {
    const { guia } = await recibir({ origen: 'garzon', destino: 'neiva' });
    for (const estado of ['en_camino', 'en_bodega', 'en_reparto'])
      await registrar(guia, estado).expect(201);
    await registrar(guia, 'novedad').expect(400);
  });

  it('no registra dos veces un paso si llegan dos peticiones a la vez', async () => {
    const { guia } = await recibir({ origen: 'garzon', destino: 'neiva' });
    const respuestas = await Promise.all([
      registrar(guia, 'en_camino'),
      registrar(guia, 'en_camino'),
    ]);
    expect(respuestas.map((r) => r.status).sort()).toEqual([201, 409]);
  });

  it('protege los datos personales en el rastreo público', async () => {
    const { guia } = await recibir();
    const { body } = await publico().get(`/api/rastreo/${guia}`).expect(200);
    expect(body.destinatario).toBe('Andrés G.');
    const texto = JSON.stringify(body);
    expect(texto).not.toContain('3000000002');
    expect(texto).not.toContain('Calle 1');
    expect(texto).not.toContain('Ana Prueba'); // el empleado que lo recibió
  });

  it('distingue entre guía mal escrita y guía que no existe', async () => {
    await publico().get('/api/rastreo/4100000000').expect(400);
    await publico().get(`/api/rastreo/${nuevaGuia()}`).expect(404);
  });

  it('busca por nombre, ciudad, celular o guía y cuenta por estado', async () => {
    const { guia } = await recibir();
    await recibir({ origen: 'garzon', destino: 'pitalito' });
    const total = async (q: string) =>
      (await api().get('/api/envios').query({ q }).expect(200)).body.total;
    expect(await total('andres')).toBe(2);
    expect(await total('bogota')).toBe(1);
    expect(await total('espinal')).toBe(0); // solo pasa por ahí
    expect(await total('300 000 0002')).toBe(2);
    expect(await total(guia)).toBe(1);
    expect(await total('(*')).toBe(0);
    const { body } = await api().get('/api/envios');
    expect(body.porEstado).toEqual({ recibido: 2 });
  });

  it('rechaza datos inválidos', async () => {
    const enviar = (cambios: object) => api().post('/api/envios').send(paquete(cambios));
    await enviar({ destino: 'neiva' }).expect(400);
    await enviar({ destino: 'madrid' }).expect(400);
    await enviar({ pesoKg: 0 }).expect(400);
    await enviar({ remitente: undefined }).expect(400);
    await enviar({ remitente: { nombre: 'Ana', telefono: '123' } }).expect(400);
  });

  it('pide sesión en todo lo del mostrador', async () => {
    await publico().get('/api/envios').expect(401);
    await publico().get('/api/tablero').expect(401);
    await publico().get('/api/solicitudes').expect(401);
    await publico().get('/api/en-vivo').expect(401);
    await publico().post('/api/envios').send(paquete()).expect(401);
  });

  it('cierra la sesión en el servidor, no solo en el navegador', async () => {
    const otra = (await ingresar('ana', 'clave-de-ana')).get('Set-Cookie')![0];
    await publico().get('/api/sesion').set('Cookie', otra).expect(200);
    await publico().delete('/api/sesion').set('Cookie', otra).expect(204);
    await publico().get('/api/sesion').set('Cookie', otra).expect(401);
  });

  it('frena a quien prueba muchas claves', async () => {
    for (let i = 0; i < 5; i++) await ingresar('ana', 'equivocada').expect(401);
    await ingresar('ana', 'clave-de-ana').expect(429);
  });

  it('acepta una sola solicitud sin responder por paquete', async () => {
    const { guia } = await recibir();
    const respuestas = await Promise.all([
      solicitar(guia, 'no_ha_llegado'),
      solicitar(guia, 'otra'),
    ]);
    expect(respuestas.map((r) => r.status).sort()).toEqual([201, 409]);
    const { body } = await publico().get(`/api/rastreo/${guia}/solicitudes`).expect(200);
    expect(body).toHaveLength(1);
    expect(body[0].mensaje).toBeUndefined(); // puede traer datos personales
  });

  it('responde una solicitud y cambia la dirección', async () => {
    const { guia } = await recibir();
    await solicitar(guia, 'cambiar_direccion').expect(201);
    const { body } = await api().get('/api/solicitudes').expect(200);
    expect(body.pendientes).toBe(1);
    expect(body.solicitudes[0].envio.destinatario.nombre).toBe('Andrés Garzón');

    const responder = () =>
      api()
        .post(`/api/solicitudes/${body.solicitudes[0]._id}/respuesta`)
        .send({ respuesta: 'Listo', direccion: 'Calle 9 # 9-9' });
    await responder().expect(204);
    await responder().expect(409);
    const envio = (await api().get(`/api/envios/${guia}`)).body;
    expect(envio.destinatario.direccion).toBe('Calle 9 # 9-9');
  });

  it('si la dirección no se puede cambiar, tampoco guarda la respuesta', async () => {
    const { guia } = await recibir({ origen: 'garzon', destino: 'neiva' });
    await solicitar(guia, 'cambiar_direccion').expect(201);
    for (const estado of ['en_camino', 'en_bodega', 'en_reparto', 'entregado'])
      await registrar(guia, estado).expect(201);
    const { body } = await api().get('/api/solicitudes');
    await api()
      .post(`/api/solicitudes/${body.solicitudes[0]._id}/respuesta`)
      .send({ respuesta: 'Listo', direccion: 'Calle 9 # 9-9' })
      .expect(409);
    expect((await api().get('/api/solicitudes')).body.pendientes).toBe(1);
  });

  it('avisa en vivo cuando el paquete se mueve', async () => {
    const { guia } = await recibir();
    const otro = await recibir();
    await app.listen(0, '127.0.0.1');
    const control = new AbortController();
    const respuesta = await fetch(`${await app.getUrl()}/api/rastreo/${guia}/en-vivo`, {
      signal: control.signal,
    });
    const lector = respuesta.body!.getReader();
    await registrar(otro.guia, 'en_camino').expect(201);
    await registrar(guia, 'en_camino').expect(201);
    let texto = '';
    while (!texto.includes('data:')) texto += new TextDecoder().decode((await lector.read()).value);
    control.abort();
    expect(texto).toContain(guia);
    expect(texto).not.toContain(otro.guia);
  });

  it('calcula las cifras del tablero', async () => {
    const { guia } = await recibir({ origen: 'garzon', destino: 'neiva' });
    await recibir();
    for (const estado of ['en_camino', 'en_bodega', 'en_reparto']) await registrar(guia, estado);
    await registrar(guia, 'novedad', 'nadie').expect(201);
    await registrar(guia, 'en_reparto');
    await registrar(guia, 'entregado').expect(201);
    const { body } = await api().get('/api/tablero').query({ dias: 7 }).expect(200);
    expect(body).toMatchObject({ recibidos: 2, entregados: 1, conNovedad: 1, sinMoverse: 0 });
    expect(body.porDia).toHaveLength(7);
    expect(body.porDia[6].cantidad).toBe(2);
    expect(body.motivos).toEqual([{ motivo: 'nadie', cantidad: 1 }]);
    await api().get('/api/tablero').query({ dias: 5000 }).expect(400);
  });

  it('inventa un historial que cumple las reglas', async () => {
    const envios = inventarEnvios(200);
    expect(new Set(envios.map((e) => e.guia)).size).toBe(200);
    for (const e of envios) {
      expect(guiaValida(e.guia)).toBe(true);
      const fechas = e.eventos.map((ev) => ev.fecha.getTime());
      expect(fechas).toEqual([...fechas].sort((a, b) => a - b));
      expect(fechas[fechas.length - 1]).toBeLessThanOrEqual(Date.now());
    }
  });
});
