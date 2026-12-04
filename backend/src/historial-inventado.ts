import { Estado, Motivo, pasosSiguientes } from './envios/estados';
import { digitoVerificador } from './envios/guia';
import { calcularRuta, CIUDADES } from './envios/rutas';

// Inventa tres meses de trabajo para que el tablero tenga qué contar.
// Ninguna persona, celular ni dirección es real.
const HORA = 3_600_000;
const DIA = 24 * HORA;

const NOMBRES = ['Adriana', 'Álvaro', 'Beatriz', 'Carlos', 'Claudia', 'Daniela', 'Edwin', 'Fabiola', 'Germán', 'Gloria', 'Hugo', 'Inés', 'Jairo', 'Jimena', 'Leidy', 'Luis', 'Magnolia', 'Nelson', 'Olga', 'Pablo', 'Rosa', 'Samuel', 'Tatiana', 'Wilson', 'Yesid'];
const APELLIDOS = ['Bahamón', 'Cabrera', 'Charry', 'Cuéllar', 'Díaz', 'Falla', 'Gutiérrez', 'Losada', 'Medina', 'Motta', 'Narváez', 'Ortiz', 'Perdomo', 'Polanía', 'Quintero', 'Ramírez', 'Rojas', 'Salazar', 'Tovar', 'Trujillo', 'Vargas', 'Yepes'];
const NEGOCIOS = ['Achiras Doña Ceci', 'Café Monteverde', 'Papelería El Trazo', 'Calzado Paso Fino', 'Semillas del Sur', 'Miel La Colmena', 'Bordados Rosalba', 'Repuestos La Séptima'];
const CONTENIDOS = ['Ropa', 'Zapatos', 'Documentos', 'Repuesto de moto', 'Café tostado', 'Caja de achiras', 'Libros', 'Artesanías', 'Cosméticos', 'Juguetes', 'Celular', 'Herramientas', 'Semillas', 'Utensilios de cocina'];
const EMPLEADOS = ['Paola Cuéllar', 'Wilmer Charry', 'Yaneth Losada'];

// Las rutas con más peso salen más veces
const RUTAS: [string, string, number][] = [
  ['neiva', 'bogota', 20], ['bogota', 'neiva', 17], ['neiva', 'pitalito', 11],
  ['pitalito', 'neiva', 8], ['neiva', 'cali', 7], ['neiva', 'medellin', 7],
  ['medellin', 'neiva', 5], ['garzon', 'neiva', 5], ['neiva', 'florencia', 5],
  ['bogota', 'pitalito', 4], ['neiva', 'ibague', 4], ['neiva', 'barranquilla', 3],
  ['bucaramanga', 'neiva', 3], ['neiva', 'pasto', 2], ['neiva', 'villavicencio', 2],
];
const MOTIVOS: [Motivo, string, number][] = [
  ['nadie', 'No había nadie. Volvemos mañana.', 11],
  ['direccion', 'La dirección está incompleta.', 6],
  ['rechazado', 'La persona no quiso recibirlo.', 2],
  ['otro', 'La vía estaba cerrada.', 1],
];

// Azar con semilla: siempre sale el mismo historial
function crearAzar(semilla: number) {
  return () => {
    semilla = (semilla * 48_271) % 2_147_483_647;
    return semilla / 2_147_483_647;
  };
}

export function inventarEnvios(cantidad: number, ahora = Date.now()) {
  const azar = crearAzar(20_261);
  const entre = (a: number, b: number) => a + azar() * (b - a);
  const elegir = <T>(lista: T[]) => lista[Math.floor(azar() * lista.length)];
  const segunPeso = <T extends [...unknown[], number]>(lista: T[]): T => {
    let n = azar() * lista.reduce((suma, x) => suma + (x[x.length - 1] as number), 0);
    return lista.find((x) => (n -= x[x.length - 1] as number) < 0) ?? lista[0];
  };
  const persona = () => `${elegir(NOMBRES)} ${elegir(APELLIDOS)} ${elegir(APELLIDOS)}`;
  const celular = () => `3000${String(Math.floor(entre(100_000, 999_999)))}`;

  // Entre semana hay más movimiento que el sábado, y los domingos casi nada
  const fechaRecibido = (): number => {
    for (;;) {
      const dia = new Date(ahora - azar() * 89 * DIA);
      const semana = dia.getDay();
      if (azar() > (semana === 0 ? 0.08 : semana === 6 ? 0.55 : semana === 1 ? 1 : 0.85)) continue;
      const fecha = dia.setHours(8 + Math.floor(azar() * 10), Math.floor(azar() * 60), 0, 0);
      if (fecha < ahora) return fecha;
    }
  };

  return Array.from({ length: cantidad }, (_, i) => {
    const [origen, destino] = segunPeso(RUTAS);
    const ruta = calcularRuta(origen, destino);
    const recibido = fechaRecibido();
    const seDetiene = azar() < 0.012; // algunos se quedan quietos en el camino
    const conNovedad = azar() < 0.11;
    const eventos: {
      estado: Estado; ciudad: string; fecha: Date; por: string; motivo?: Motivo; nota?: string;
    }[] = [{ estado: 'recibido', ciudad: origen, fecha: new Date(recibido), por: elegir(EMPLEADOS) }];

    for (;;) {
      const actual = eventos[eventos.length - 1];
      const pasos = pasosSiguientes({ estado: actual.estado, ruta, eventos });
      if (!pasos.length || (seDetiene && eventos.length > 2)) break;
      const yaFallo = eventos.some((e) => e.estado === 'novedad');
      const paso =
        pasos.find((p) => p.estado === (conNovedad && !yaFallo ? 'novedad' : 'entregado')) ?? pasos[0];

      const [latA, lonA] = CIUDADES[actual.ciudad].posicion;
      const [latB, lonB] = CIUDADES[paso.ciudad].posicion;
      const viaje = Math.hypot(latA - latB, lonA - lonB) * 3.6;
      const espera = {
        recibido: 0,
        en_camino: actual.estado === 'recibido' ? entre(3, 11) : viaje + entre(0.5, 3),
        en_bodega: viaje + entre(1, 4),
        en_reparto: actual.estado === 'novedad' ? entre(17, 23) : entre(4, 14),
        novedad: entre(1.5, 6),
        entregado: entre(1.5, 7),
      }[paso.estado];
      const fecha = actual.fecha.getTime() + espera * HORA;
      if (fecha > ahora) break; // todavía no ha pasado

      const [motivo, nota] = segunPeso(MOTIVOS);
      eventos.push({
        ...paso,
        fecha: new Date(fecha),
        por: elegir(EMPLEADOS),
        ...(paso.estado === 'novedad' && { motivo, nota }),
      });
    }

    const nueve = `42${String(i * 7919 + 10_007).padStart(7, '0').slice(-7)}`;
    const ultimo = eventos[eventos.length - 1];
    return {
      guia: nueve + digitoVerificador(nueve),
      remitente: { nombre: azar() < 0.45 ? elegir(NEGOCIOS) : persona(), telefono: celular() },
      destinatario: {
        nombre: persona(),
        telefono: celular(),
        direccion: `${elegir(['Calle', 'Carrera'])} ${Math.ceil(entre(1, 80))} # ${Math.ceil(entre(1, 50))}-${Math.ceil(entre(10, 99))}`,
      },
      contenido: elegir(CONTENIDOS),
      pesoKg: Math.round(entre(0.2, azar() < 0.2 ? 25 : 5) * 10) / 10,
      ruta,
      estado: ultimo.estado,
      eventos,
      createdAt: eventos[0].fecha,
      updatedAt: ultimo.fecha,
    };
  });
}
