import fs from 'fs';
import path from 'path';
import { PrismaClient } from '@prisma/client';
import { rangoTrimestre, type Periodo } from '../lib/periodo';
import { incluirCompleto, matriculadosPorFicha, type ActividadConAsistencias } from './indicadores';

export interface ResumenInforme {
  periodo: {
    anio: number;
    numero: number;
    fecha_inicio: string;
    fecha_fin: string;
  };
  kpis: {
    totalActividades: number;
    totalAprendices: number;
    totalFichas: number;
    porcentajeCobertura: number | null;
    promedioAprendicesPorActividad: number | null;
  };
  porDimension: Array<{ nombre: string; actividades: number; aprendices: number; porcentajeAprendices: number }>;
  porCoordinacion: Array<{
    nombre: string;
    impactados: number;
    matriculados: number;
    porcentajeCobertura: number | null;
  }>;
  actividades: Array<{
    id_actividad: number;
    nombre: string;
    dimension: string;
    tipo: string;
    fecha: string;
    fichas: number;
    aprendices: number;
  }>;
}

export function carpetaInformes(): string {
  const carpeta = path.join(process.cwd(), 'storage', 'informes');
  fs.mkdirSync(carpeta, { recursive: true });
  return carpeta;
}

/** Consolidado del trimestre: fuente única para vista previa, PDF y Excel. */
export async function construirResumenInforme(prisma: PrismaClient, periodo: Periodo): Promise<ResumenInforme> {
  const { inicio, fin } = rangoTrimestre(periodo.anio, periodo.numero);
  const actividades: ActividadConAsistencias[] = await prisma.actividad.findMany({
    where: { estado: 'Activa', fecha_actividad: { gte: inicio, lt: fin } },
    include: incluirCompleto,
    orderBy: { fecha_actividad: 'asc' },
  });
  const matriculados = await matriculadosPorFicha(prisma);

  const dimensionMap = new Map<string, { actividades: number; aprendices: Set<number> }>();
  const coordinacionMap = new Map<string, { aprendices: Set<number>; fichas: Set<number> }>();
  const aprendicesTotales = new Set<number>();
  const fichasTotales = new Set<number>();
  let matriculadosImpactados = 0;

  for (const a of actividades) {
    const entradaDim = dimensionMap.get(a.dimension.nombre) ?? { actividades: 0, aprendices: new Set<number>() };
    entradaDim.actividades += 1;
    for (const s of a.asistencias) entradaDim.aprendices.add(s.id_aprendiz);
    dimensionMap.set(a.dimension.nombre, entradaDim);
    for (const s of a.asistencias) {
      aprendicesTotales.add(s.id_aprendiz);
      const ficha = s.aprendiz.ficha;
      if (!fichasTotales.has(ficha.id_ficha)) {
        fichasTotales.add(ficha.id_ficha);
        matriculadosImpactados += matriculados.get(ficha.id_ficha) ?? 0;
      }
      const entradaCoord =
        coordinacionMap.get(ficha.coordinacion.nombre) ?? { aprendices: new Set<number>(), fichas: new Set<number>() };
      entradaCoord.aprendices.add(s.id_aprendiz);
      entradaCoord.fichas.add(ficha.id_ficha);
      coordinacionMap.set(ficha.coordinacion.nombre, entradaCoord);
    }
  }

  const totalActividades = actividades.length;
  const totalAprendices = aprendicesTotales.size;
  return {
    periodo: {
      anio: periodo.anio,
      numero: periodo.numero,
      fecha_inicio: inicio.toISOString().slice(0, 10),
      fecha_fin: new Date(fin.getTime() - 86400000).toISOString().slice(0, 10),
    },
    kpis: {
      totalActividades,
      totalAprendices,
      totalFichas: fichasTotales.size,
      porcentajeCobertura:
        matriculadosImpactados > 0 ? Number(((totalAprendices / matriculadosImpactados) * 100).toFixed(2)) : null,
      promedioAprendicesPorActividad:
        totalActividades > 0 ? Number((totalAprendices / totalActividades).toFixed(2)) : null,
    },
    porDimension: Array.from(dimensionMap.entries())
      .map(([nombre, v]) => ({
        nombre,
        actividades: v.actividades,
        aprendices: v.aprendices.size,
        porcentajeAprendices: totalAprendices > 0 ? Number(((v.aprendices.size / totalAprendices) * 100).toFixed(2)) : 0,
      }))
      .sort((x, y) => y.aprendices - x.aprendices),
    porCoordinacion: Array.from(coordinacionMap.entries())
      .map(([nombre, v]) => {
        const matriculadosCoordinacion = Array.from(v.fichas).reduce((s, idFicha) => s + (matriculados.get(idFicha) ?? 0), 0);
        return {
          nombre,
          impactados: v.aprendices.size,
          matriculados: matriculadosCoordinacion,
          porcentajeCobertura:
            matriculadosCoordinacion > 0 ? Number(((v.aprendices.size / matriculadosCoordinacion) * 100).toFixed(2)) : null,
        };
      })
      .sort((x, y) => y.impactados - x.impactados),
    actividades: actividades.map((a) => ({
      id_actividad: a.id_actividad,
      nombre: a.nombre,
      dimension: a.dimension.nombre,
      tipo: a.tipoActividad.nombre,
      fecha: a.fecha_actividad.toISOString().slice(0, 10),
      fichas: new Set(a.asistencias.map((s) => s.aprendiz.id_ficha)).size,
      aprendices: new Set(a.asistencias.map((s) => s.id_aprendiz)).size,
    })),
  };
}

/** Genera el archivo del informe en disco y devuelve la ruta absoluta. */
export async function generarArchivoInforme(
  prisma: PrismaClient,
  periodo: Periodo,
  formato: 'PDF' | 'XLSX',
): Promise<{ ruta: string; resumen: ResumenInforme }> {
  const resumen = await construirResumenInforme(prisma, periodo);
  const carpeta = carpetaInformes();
  const base = `Informe_SITBI_${resumen.periodo.anio}_T${resumen.periodo.numero}_${Date.now()}`;
  const ruta = path.join(carpeta, formato === 'PDF' ? `${base}.pdf` : `${base}.xlsx`);
  if (formato === 'PDF') {
    const { generarPdfInforme } = await import('./pdf');
    await generarPdfInforme(resumen, ruta);
  } else {
    const { generarExcelInforme } = await import('./excel');
    await generarExcelInforme(resumen, ruta);
  }
  return { ruta, resumen };
}
