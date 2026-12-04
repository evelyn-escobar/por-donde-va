import { randomInt } from 'node:crypto';

// El último dígito se calcula con los otros nueve (algoritmo de Luhn).
// Así se detecta un número mal escrito sin consultar la base de datos.
export function digitoVerificador(nueve: string) {
  const suma = [...nueve].reverse().reduce((total, letra, i) => {
    const doble = Number(letra) * (i % 2 === 0 ? 2 : 1);
    return total + (doble > 9 ? doble - 9 : doble);
  }, 0);
  return String((10 - (suma % 10)) % 10);
}

export const guiaValida = (guia: string) =>
  /^\d{10}$/.test(guia) && digitoVerificador(guia.slice(0, 9)) === guia[9];

export function nuevaGuia() {
  const nueve = `41${String(randomInt(10_000_000)).padStart(7, '0')}`;
  return nueve + digitoVerificador(nueve);
}
