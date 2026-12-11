import { Prisma, PrismaClient } from '@prisma/client';
import { FiltrosIndicadores } from '../schemas';
import { dentroDePeriodo, periodoAnterior, trimestreDeFecha, type Periodo } from '../lib/periodo';

export const incluirCompleto = {
  dimension: true,
  tipoActividad: true,
  asistencias: {
    where: { estado_asistencia: 'Asistió' },
    include: {
      aprendiz: { include: { ficha: { include: { coordinacion: true } } } },
    },
  },
} satisfies Prisma.ActividadInclude;

export type ActividadConAsistencias = Prisma.ActividadGetPayload<{ include: typeof incluirCompleto }>;

export function whereActiva(f: FiltrosIndicadores, conPeriodo = true): Prisma.ActividadWhereInput {
  const where: Prisma.ActividadWhereInput = { estado: 'Activa' };
  if (conPeriodo && f.anio !== undefined) {
    where.fecha_actividad = {
      gte: new Date(Date.UTC(f.anio, 0, 1)),
      lt: new Date(Date.UTC(f.anio + 1, 0, 1)),
    };
  }
  if (f.id_dimension !== undefined) where.id_dimension = f.id_dimension;
  if (f.id_tipo_actividad !== undefined) where.id_tipo_actividad = f.id_tipo_actividad;
  if (f.id_coordinacion !== undefined || f.id_programa !== undefined) {
    where.asistencias = {
      some: {
        aprendiz: {
          ficha: {
            ...(f.id_coordinacion !== undefined ? { id_coordinacion: f.id_coordinacion } : {}),
            ...(f.id_programa !== undefined ? { id_programa_formacion: f.id_programa } : {}),
          },
        },
      },
    };
  }
  return where;
}

/** Aprendices activos (matriculados) por ficha, para los denominadores de cobertura. */
export async function matriculadosPorFicha(prisma: PrismaClient): Promise<Map<number, number>> {
  const grupos = await prisma.aprendiz.groupBy({
    by: ['id_ficha'],
    where: { estado: 'Activo' },
    _count: { _all: true },
  });
  return new Map(grupos.map((g) => [g.id_ficha, g._count._all]));
}

interface Metricas {
  actividades: number;
  aprendices: number;
  fichas: number;
  cobertura: number | null;
}

function metricasDe(actividades: ActividadConAsistencias[], matriculados: Map<number, number>): Metricas {
  const aprendices = new Set<number>();
  const fichasImpactadas = new Set<number>();
  let matriculadosImpactados = 0;
  for (const a of actividades) {
    for (const s of a.asistencias) {
      aprendices.add(s.id_aprendiz);
      if (!fichasImpactadas.has(s.aprendiz.id_ficha)) {
        fichasImpactadas.add(s.aprendiz.id_ficha);
        matriculadosImpactados += matriculados.get(s.aprendiz.id_ficha) ?? 0;
      }
    }
  }
  return {
    actividades: actividades.length,
    aprendices: aprendices.size,
    fichas: fichasImpactadas.size,
    cobertura: matriculadosImpactados > 0 ? Number(((aprendices.size / matriculadosImpactados) * 100).toFixed(2)) : null,
  };
}

function filtrarPorPeriodo(actividades: ActividadConAsistencias[], periodo: Periodo): ActividadConAsistencias[] {
  return actividades.filter((a) => dentroDePeriodo(a.fecha_actividad, periodo));
}

function variacion(actual: number, anterior: number | null): number | null {
  if (anterior === null || anterior === 0) return null;
  return Number((((actual - anterior) / anterior) * 100).toFixed(2));
}

/** Calcula los 8 indicadores de gestión con filtros dinámicos (modelo aprendiz/asistencia). */
export async function calcularIndicadores(prisma: PrismaClient, filtros: FiltrosIndicadores) {
  const base = await prisma.actividad.findMany({
    where: whereActiva(filtros, false),
    include: incluirCompleto,
    orderBy: { fecha_actividad: 'asc' },
  });
  const matriculados = await matriculadosPorFicha(prisma);

  let actividades = base;
  if (filtros.anio !== undefined) {
    actividades = actividades.filter((a) => a.fecha_actividad.getUTCFullYear() === filtros.anio);
  }
  if (filtros.trimestre !== undefined) {
    actividades = actividades.filter((a) => trimestreDeFecha(a.fecha_actividad).numero === filtros.trimestre);
  }

  const metricas = metricasDe(actividades, matriculados);

  // Participación por dimensión (indicador 5)
  const porDimensionMap = new Map<string, { actividades: number; aprendices: Set<number> }>();
  for (const a of actividades) {
    const entrada = porDimensionMap.get(a.dimension.nombre) ?? { actividades: 0, aprendices: new Set<number>() };
    entrada.actividades += 1;
    for (const s of a.asistencias) entrada.aprendices.add(s.id_aprendiz);
    porDimensionMap.set(a.dimension.nombre, entrada);
  }
  const participacionPorDimension = Array.from(porDimensionMap.entries())
    .map(([nombre, v]) => ({
      nombre,
      actividades: v.actividades,
      aprendices: v.aprendices.size,
      porcentajeActividades: metricas.actividades > 0 ? Number(((v.actividades / metricas.actividades) * 100).toFixed(2)) : 0,
      porcentajeAprendices: metricas.aprendices > 0 ? Number(((v.aprendices.size / metricas.aprendices) * 100).toFixed(2)) : 0,
    }))
    .sort((x, y) => y.aprendices - x.aprendices);

  // Cobertura por coordinación (indicador 8)
  const porCoordinacionMap = new Map<string, { aprendices: Set<number>; fichas: Set<number> }>();
  for (const a of actividades) {
    for (const s of a.asistencias) {
      const nombre = s.aprendiz.ficha.coordinacion.nombre;
      const entrada = porCoordinacionMap.get(nombre) ?? { aprendices: new Set<number>(), fichas: new Set<number>() };
      entrada.aprendices.add(s.id_aprendiz);
      entrada.fichas.add(s.aprendiz.id_ficha);
      porCoordinacionMap.set(nombre, entrada);
    }
  }
  const coberturaPorCoordinacion = Array.from(porCoordinacionMap.entries())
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
    .sort((x, y) => y.impactados - x.impactados);

  // Evolución comparativa por trimestre (respecta filtros de clasificación, ignora periodo)
  const evolucionMap = new Map<string, { anio: number; numero: number; actividades: number; aprendices: Set<number> }>();
  for (const a of base) {
    const p = trimestreDeFecha(a.fecha_actividad);
    const clave = `${p.anio}-${p.numero}`;
    const entrada =
      evolucionMap.get(clave) ?? { anio: p.anio, numero: p.numero, actividades: 0, aprendices: new Set<number>() };
    entrada.actividades += 1;
    for (const s of a.asistencias) entrada.aprendices.add(s.id_aprendiz);
    evolucionMap.set(clave, entrada);
  }
  const evolucionTrimestral = Array.from(evolucionMap.values())
    .map((e) => ({ anio: e.anio, numero: e.numero, actividades: e.actividades, aprendices: e.aprendices.size }))
    .sort((x, y) => (x.anio !== y.anio ? x.anio - y.anio : x.numero - y.numero));

  // Variación trimestral (indicador 7)
  let periodo: Periodo | null = null;
  if (filtros.anio !== undefined && filtros.trimestre !== undefined) {
    periodo = { anio: filtros.anio, numero: filtros.trimestre };
  } else if (base.length > 0) {
    periodo = trimestreDeFecha(base[base.length - 1].fecha_actividad);
  }
  const metricasActual = periodo ? metricasDe(filtrarPorPeriodo(base, periodo), matriculados) : null;
  const anterior = periodo ? periodoAnterior(periodo) : null;
  const metricasAnterior = anterior ? metricasDe(filtrarPorPeriodo(base, anterior), matriculados) : null;
  const variaciones = {
    actividades: {
      actual: metricasActual?.actividades ?? null,
      anterior: metricasAnterior?.actividades ?? null,
      variacion: metricasActual ? variacion(metricasActual.actividades, metricasAnterior?.actividades ?? null) : null,
    },
    aprendices: {
      actual: metricasActual?.aprendices ?? null,
      anterior: metricasAnterior?.aprendices ?? null,
      variacion: metricasActual ? variacion(metricasActual.aprendices, metricasAnterior?.aprendices ?? null) : null,
    },
    fichas: {
      actual: metricasActual?.fichas ?? null,
      anterior: metricasAnterior?.fichas ?? null,
      variacion: metricasActual ? variacion(metricasActual.fichas, metricasAnterior?.fichas ?? null) : null,
    },
    cobertura: {
      actual: metricasActual?.cobertura ?? null,
      anterior: metricasAnterior?.cobertura ?? null,
      variacion: metricasActual ? variacion(metricasActual.cobertura ?? 0, metricasAnterior?.cobertura ?? null) : null,
    },
  };

  // Ranking Top 10 actividades con mayor impacto
  const top10Actividades = actividades
    .map((a) => ({
      id_actividad: a.id_actividad,
      nombre: a.nombre,
      dimension: a.dimension.nombre,
      tipo: a.tipoActividad.nombre,
      fecha: a.fecha_actividad,
      fichas: new Set(a.asistencias.map((s) => s.aprendiz.id_ficha)).size,
      aprendices: new Set(a.asistencias.map((s) => s.id_aprendiz)).size,
    }))
    .sort((x, y) => y.aprendices - x.aprendices)
    .slice(0, 10);

  return {
    periodo,
    kpis: {
      totalActividades: metricas.actividades,
      totalAprendices: metricas.aprendices,
      totalFichas: metricas.fichas,
      porcentajeCobertura: metricas.cobertura,
      promedioAprendicesPorActividad:
        metricas.actividades > 0 ? Number((metricas.aprendices / metricas.actividades).toFixed(2)) : null,
    },
    variaciones,
    participacionPorDimension,
    coberturaPorCoordinacion,
    evolucionTrimestral,
    top10Actividades,
  };
}
