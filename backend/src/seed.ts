import mongoose from 'mongoose';
import { MONGO_URL } from './configuracion';
import { EnvioSchema } from './envios/envio.schema';
import { Estado, Motivo, pasosSiguientes } from './envios/estados';
import { digitoVerificador } from './envios/guia';
import { calcularRuta } from './envios/rutas';
import { inventarEnvios } from './historial-inventado';
import { SolicitudSchema } from './solicitudes/solicitud.schema';
import { cifrarClave } from './usuarios/claves';
import { SesionSchema, UsuarioSchema } from './usuarios/usuario.schema';

// Cuenta de demostración. No uses esta clave si publicas el proyecto.
const USUARIO = { usuario: 'demo', nombre: 'Paola Cuéllar', clave: 'encomienda' };

// Personas, celulares y direcciones inventados. Las fechas se calculan desde
// hoy, para que la demostración siempre se vea reciente.
interface Ejemplo {
  guia: string; // nueve dígitos; el décimo se calcula
  de: string;
  para: string;
  direccion: string;
  ruta: [string, string];
  contenido: string;
  kg: number;
  hasta: Estado | 'a_mitad';
  horas: number; // desde el último evento
  motivo?: Motivo;
  nota?: string;
}

const ejemplos: Ejemplo[] = [
  { guia: '410028173', de: 'Achiras Doña Ceci', para: 'Camilo Andrade Ruiz', direccion: 'Calle 53 # 24-18, apto 302', ruta: ['neiva', 'bogota'], contenido: 'Caja de achiras', kg: 3.2, hasta: 'a_mitad', horas: 2 },
  { guia: '410035520', de: 'Luz Marina Perdomo', para: 'Sara Perdomo Vega', direccion: 'Carrera 70 # 44-09', ruta: ['neiva', 'medellin'], contenido: 'Ropa de bebé', kg: 1.8, hasta: 'entregado', horas: 5, nota: 'Recibió la destinataria' },
  { guia: '410041906', de: 'Café Monteverde', para: 'Andrés Felipe Lozano', direccion: 'Avenida 6N # 28-40', ruta: ['pitalito', 'cali'], contenido: 'Café tostado', kg: 6, hasta: 'novedad', horas: 3, motivo: 'nadie', nota: 'No había nadie en la dirección. Volvemos mañana temprano.' },
  { guia: '410047711', de: 'Papelería El Trazo', para: 'Colegio Los Guaduales', direccion: 'Calle 10 # 5-32', ruta: ['bogota', 'neiva'], contenido: 'Cuadernos', kg: 14.5, hasta: 'en_reparto', horas: 1 },
  { guia: '410052384', de: 'Jorge Iván Trujillo', para: 'Marcela Trujillo', direccion: 'Carrera 14 # 8-71', ruta: ['neiva', 'pasto'], contenido: 'Repuesto de licuadora', kg: 0.9, hasta: 'a_mitad', horas: 7 },
  { guia: '410058642', de: 'Diana Carolina Rojas', para: 'Hernán Rojas Silva', direccion: 'Calle 84 # 46-20', ruta: ['neiva', 'barranquilla'], contenido: 'Sombrero suaza', kg: 0.6, hasta: 'a_mitad', horas: 11 },
  { guia: '410060197', de: 'Calzado Paso Fino', para: 'Natalia Quintero', direccion: 'Calle 21 # 7-15', ruta: ['bucaramanga', 'neiva'], contenido: 'Zapatos', kg: 1.4, hasta: 'en_bodega', horas: 9 },
  { guia: '410063358', de: 'Rocío Cabrera', para: 'Tomás Cabrera Díaz', direccion: 'Carrera 11 # 16-40', ruta: ['garzon', 'florencia'], contenido: 'Documentos', kg: 0.2, hasta: 'recibido', horas: 1 },
  { guia: '410066925', de: 'Semillas del Sur', para: 'Finca El Porvenir', direccion: 'Vereda El Porvenir, km 4', ruta: ['ibague', 'pitalito'], contenido: 'Semillas de maíz', kg: 22, hasta: 'en_bodega', horas: 20 },
  { guia: '410070483', de: 'Óscar Mauricio Polanía', para: 'Valentina Polanía', direccion: 'Carrera 27 # 51-33', ruta: ['neiva', 'bucaramanga'], contenido: 'Libros de medicina', kg: 7.5, hasta: 'recibido', horas: 4 },
  { guia: '410074816', de: 'Miel La Colmena', para: 'Patricia Gutiérrez', direccion: 'Calle 14 # 23-08', ruta: ['manizales', 'neiva'], contenido: 'Miel de abejas', kg: 4.1, hasta: 'entregado', horas: 28, nota: 'Recibió la portería' },
  { guia: '410079032', de: 'Yolima Sánchez', para: 'Kevin Sánchez', direccion: 'Manzana 8 casa 14', ruta: ['neiva', 'villavicencio'], contenido: 'Audífonos', kg: 0.4, hasta: 'novedad', horas: 18, motivo: 'direccion', nota: 'La dirección está incompleta: falta el barrio.' },
  { guia: '410083669', de: 'Bordados Rosalba', para: 'Isabel Cristina Motta', direccion: 'Calle 35 # 8-22', ruta: ['neiva', 'cartagena'], contenido: 'Traje de sanjuanero', kg: 2.3, hasta: 'entregado', horas: 50, nota: 'Recibió la destinataria' },
];

const HORA = 3_600_000;

function armar(ejemplo: Ejemplo, i: number) {
  const [origen, destino] = ejemplo.ruta;
  const ruta = calcularRuta(origen, destino);
  const parada = ruta[Math.floor((ruta.length - 1) / 2)];
  const recorrido: { estado: Estado; ciudad: string }[] = [
    { estado: 'recibido', ciudad: origen },
  ];
  const ultimo = () => recorrido[recorrido.length - 1];
  const llego = () =>
    ejemplo.hasta === 'a_mitad'
      ? ultimo().estado === 'en_camino' && ultimo().ciudad === parada
      : ultimo().estado === ejemplo.hasta;

  // Avanza el paquete paso a paso con las mismas reglas de la aplicación
  while (!llego()) {
    const pasos = pasosSiguientes({ estado: ultimo().estado, ruta, eventos: recorrido });
    recorrido.push(pasos.find((p) => p.estado === ejemplo.hasta) ?? pasos[0]);
  }

  const final = recorrido.length - 1;
  const eventos = recorrido.map((paso, n) => ({
    ...paso,
    fecha: new Date(Date.now() - (ejemplo.horas + (final - n) * 5.4) * HORA - i * 431_000),
    por: USUARIO.nombre,
    ...(n === final && ejemplo.motivo && { motivo: ejemplo.motivo }),
    ...(n === final && ejemplo.nota && { nota: ejemplo.nota }),
  }));

  return {
    guia: ejemplo.guia + digitoVerificador(ejemplo.guia),
    remitente: { nombre: ejemplo.de, telefono: `30000001${i + 10}` },
    destinatario: {
      nombre: ejemplo.para,
      telefono: `30000002${i + 10}`,
      direccion: ejemplo.direccion,
    },
    contenido: ejemplo.contenido,
    pesoKg: ejemplo.kg,
    ruta,
    estado: ultimo().estado,
    eventos,
    createdAt: eventos[0].fecha,
    updatedAt: eventos[final].fecha,
  };
}

const solicitudes = [
  { guia: '410041906', tipo: 'cambiar_direccion', mensaje: 'Estoy en el trabajo todo el día. ¿Lo pueden llevar a la Calle 5 # 38-25, barrio San Fernando?', horas: 2 },
  { guia: '410079032', tipo: 'cambiar_direccion', mensaje: 'Faltó el barrio: Manzana 8 casa 14, barrio La Esperanza.', horas: 15 },
  { guia: '410066925', tipo: 'no_ha_llegado', mensaje: 'Me dijeron que llegaba ayer y en la finca no han visto pasar a nadie.', horas: 6 },
  { guia: '410074816', tipo: 'llego_danado', mensaje: 'Un frasco de miel llegó roto y se regó en la caja.', horas: 20, respuesta: 'Hola, Patricia. Sentimos lo del frasco. Ya avisamos a Miel La Colmena y mañana pasamos a recoger la caja, sin costo.' },
];

async function cargar() {
  await mongoose.connect(MONGO_URL);
  const Envio = mongoose.model('Envio', EnvioSchema);
  await Envio.init();
  const Solicitud = mongoose.model('Solicitud', SolicitudSchema);
  const Usuario = mongoose.model('Usuario', UsuarioSchema);
  const Sesion = mongoose.model('Sesion', SesionSchema);
  await Promise.all([Solicitud.init(), Usuario.init(), Sesion.init()]);

  if (process.argv.includes('--reiniciar')) {
    for (const nombre of ['envios', 'solicitudes', 'usuarios', 'sesiones'])
      await mongoose.connection.collection(nombre).deleteMany({});
  }
  if (!(await Usuario.exists({}))) {
    await Usuario.create({ ...USUARIO, clave: await cifrarClave(USUARIO.clave) });
    console.log(`Cuenta para entrar al mostrador: ${USUARIO.usuario} / ${USUARIO.clave}`);
  }

  if (await Envio.estimatedDocumentCount()) {
    console.log('Ya hay envíos guardados; no se cargó ningún ejemplo.');
  } else {
    const envios = [...ejemplos.map(armar), ...inventarEnvios(620)];
    await Envio.create(envios, { timestamps: false });
    await Solicitud.create(
      solicitudes.map(({ horas, guia, respuesta, ...datos }) => ({
        ...datos,
        guia: guia + digitoVerificador(guia),
        createdAt: new Date(Date.now() - horas * HORA),
        ...(respuesta && {
          estado: 'respondida',
          respuesta,
          respondidaPor: USUARIO.nombre,
          respondidaEn: new Date(Date.now() - (horas - 1) * HORA),
        }),
      })),
      { timestamps: false },
    );
    console.log(`Se cargaron ${envios.length} envíos y ${solicitudes.length} solicitudes inventados.`);
  }
  await mongoose.disconnect();
}

cargar().catch((error) => {
  console.error('No se pudieron cargar los ejemplos:', error.message);
  process.exit(1);
});
