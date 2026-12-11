/** Utilidades de periodo trimestral derivado de la fecha (RN-DB-02). */

export interface Periodo {
  anio: number;
  numero: number;
}

export function trimestreDeFecha(fecha: Date): Periodo {
  return { anio: fecha.getUTCFullYear(), numero: Math.floor(fecha.getUTCMonth() / 3) + 1 };
}

export function rangoTrimestre(anio: number, numero: number): { inicio: Date; fin: Date } {
  const inicio = new Date(Date.UTC(anio, (numero - 1) * 3, 1));
  const fin = new Date(Date.UTC(anio, numero * 3, 1)); // exclusivo
  return { inicio, fin };
}

export function dentroDePeriodo(fecha: Date, periodo: Periodo): boolean {
  const { inicio, fin } = rangoTrimestre(periodo.anio, periodo.numero);
  const t = Date.UTC(fecha.getUTCFullYear(), fecha.getUTCMonth(), fecha.getUTCDate());
  return t >= inicio.getTime() && t < fin.getTime();
}

export function periodoAnterior(periodo: Periodo): Periodo {
  return periodo.numero > 1
    ? { anio: periodo.anio, numero: periodo.numero - 1 }
    : { anio: periodo.anio - 1, numero: 4 };
}

export function clavePeriodo(periodo: Periodo): string {
  return `${periodo.anio}-${periodo.numero}`;
}
