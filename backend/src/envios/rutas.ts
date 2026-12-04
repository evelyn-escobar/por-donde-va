// Red de ciudades y carreteras. Las coordenadas son [latitud, longitud].
export const CIUDADES: Record<string, { nombre: string; posicion: [number, number] }> = {
  neiva: { nombre: 'Neiva', posicion: [2.93, -75.28] },
  garzon: { nombre: 'Garzón', posicion: [2.2, -75.63] },
  pitalito: { nombre: 'Pitalito', posicion: [1.85, -76.05] },
  florencia: { nombre: 'Florencia', posicion: [1.61, -75.61] },
  espinal: { nombre: 'Espinal', posicion: [4.15, -74.88] },
  ibague: { nombre: 'Ibagué', posicion: [4.44, -75.23] },
  bogota: { nombre: 'Bogotá', posicion: [4.71, -74.07] },
  villavicencio: { nombre: 'Villavicencio', posicion: [4.14, -73.63] },
  honda: { nombre: 'Honda', posicion: [5.2, -74.74] },
  armenia: { nombre: 'Armenia', posicion: [4.53, -75.68] },
  pereira: { nombre: 'Pereira', posicion: [4.81, -75.69] },
  manizales: { nombre: 'Manizales', posicion: [5.07, -75.52] },
  medellin: { nombre: 'Medellín', posicion: [6.24, -75.58] },
  cali: { nombre: 'Cali', posicion: [3.45, -76.53] },
  popayan: { nombre: 'Popayán', posicion: [2.44, -76.61] },
  pasto: { nombre: 'Pasto', posicion: [1.21, -77.28] },
  tunja: { nombre: 'Tunja', posicion: [5.54, -73.36] },
  bucaramanga: { nombre: 'Bucaramanga', posicion: [7.12, -73.12] },
  cucuta: { nombre: 'Cúcuta', posicion: [7.89, -72.5] },
  monteria: { nombre: 'Montería', posicion: [8.75, -75.88] },
  cartagena: { nombre: 'Cartagena', posicion: [10.39, -75.48] },
  barranquilla: { nombre: 'Barranquilla', posicion: [10.97, -74.8] },
  santamarta: { nombre: 'Santa Marta', posicion: [11.24, -74.2] },
};

// Cada par es una carretera que se puede recorrer en los dos sentidos
export const CARRETERAS: [string, string][] = [
  ['pitalito', 'garzon'],
  ['garzon', 'neiva'],
  ['garzon', 'florencia'],
  ['neiva', 'espinal'],
  ['espinal', 'bogota'],
  ['espinal', 'ibague'],
  ['ibague', 'armenia'],
  ['ibague', 'honda'],
  ['armenia', 'pereira'],
  ['armenia', 'cali'],
  ['pereira', 'manizales'],
  ['manizales', 'medellin'],
  ['manizales', 'honda'],
  ['honda', 'bogota'],
  ['honda', 'medellin'],
  ['honda', 'bucaramanga'],
  ['bogota', 'villavicencio'],
  ['bogota', 'tunja'],
  ['tunja', 'bucaramanga'],
  ['bucaramanga', 'cucuta'],
  ['bucaramanga', 'santamarta'],
  ['santamarta', 'barranquilla'],
  ['barranquilla', 'cartagena'],
  ['cartagena', 'monteria'],
  ['monteria', 'medellin'],
  ['cali', 'popayan'],
  ['popayan', 'pasto'],
  ['popayan', 'pitalito'],
];

// Distancia aproximada en línea recta, suficiente para comparar caminos
function distancia(a: string, b: string) {
  const [latA, lonA] = CIUDADES[a].posicion;
  const [latB, lonB] = CIUDADES[b].posicion;
  return Math.hypot(latA - latB, lonA - lonB);
}

// Algoritmo de Dijkstra: visita siempre la ciudad pendiente más cercana al
// origen, hasta llegar al destino. Devuelve las ciudades en orden de paso.
export function calcularRuta(origen: string, destino: string): string[] {
  const recorrido = new Map<string, number>([[origen, 0]]);
  const anterior = new Map<string, string>();
  const pendientes = new Set(Object.keys(CIUDADES));

  while (pendientes.size) {
    const actual = [...pendientes].reduce((a, b) =>
      (recorrido.get(b) ?? Infinity) < (recorrido.get(a) ?? Infinity) ? b : a,
    );
    if (actual === destino) break;
    pendientes.delete(actual);

    for (const carretera of CARRETERAS) {
      if (!carretera.includes(actual)) continue;
      const vecina = carretera[0] === actual ? carretera[1] : carretera[0];
      const total = recorrido.get(actual)! + distancia(actual, vecina);
      if (total < (recorrido.get(vecina) ?? Infinity)) {
        recorrido.set(vecina, total);
        anterior.set(vecina, actual);
      }
    }
  }

  const ruta = [destino];
  while (ruta[0] !== origen) ruta.unshift(anterior.get(ruta[0])!);
  return ruta;
}
