import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { autenticar, requiereRol, ROLES } from '../middleware/auth';

export const historialRouter = Router();
historialRouter.use(autenticar, requiereRol(ROLES.ADMIN));

/** Consulta de trazabilidad (RN-DB-06) sobre la tabla historial. */
historialRouter.get('/', async (req, res, next) => {
  try {
    const { entidad_afectada, accion } = req.query as Record<string, string | undefined>;
    const where: { entidad_afectada?: string; accion?: string } = {};
    if (entidad_afectada) where.entidad_afectada = entidad_afectada;
    if (accion) where.accion = accion;
    const registros = await prisma.historial.findMany({
      where,
      include: { usuario: { select: { nombre: true, apellido: true, correo_electronico: true } } },
      orderBy: { fecha_evento: 'desc' },
      take: 500,
    });
    res.json({ registros });
  } catch (error) {
    next(error);
  }
});
