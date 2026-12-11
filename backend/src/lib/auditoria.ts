import { PrismaClient } from '@prisma/client';

export type AccionHistorial = 'CREAR' | 'ACTUALIZAR' | 'ANULAR' | 'ELIMINAR';

export interface DatosHistorial {
  accion: AccionHistorial;
  entidad_afectada: string;
  id_registro_afectado: number;
  id_usuario: number;
  descripcion?: string;
  valores_anteriores?: unknown;
  valores_nuevos?: unknown;
}

function serializar(valor: unknown): string | null {
  if (valor === undefined || valor === null) return null;
  return typeof valor === 'string' ? valor : JSON.stringify(valor);
}

/** Registra trazabilidad en la tabla historial (RN-DB-06). */
export async function registrarHistorial(prisma: PrismaClient, datos: DatosHistorial): Promise<void> {
  await prisma.historial.create({
    data: {
      accion: datos.accion,
      entidad_afectada: datos.entidad_afectada,
      id_registro_afectado: datos.id_registro_afectado,
      id_usuario: datos.id_usuario,
      descripcion: datos.descripcion ?? `${datos.accion} en ${datos.entidad_afectada} #${datos.id_registro_afectado}`,
      valores_anteriores: serializar(datos.valores_anteriores),
      valores_nuevos: serializar(datos.valores_nuevos),
    },
  });
}
