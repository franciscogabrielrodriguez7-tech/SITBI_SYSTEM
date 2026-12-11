import { Router, Request, Response, NextFunction } from 'express';
import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { autenticar, requiereRol, ROLES } from '../middleware/auth';
import { registrarHistorial } from '../lib/auditoria';
import { trimestreDeFecha } from '../lib/periodo';
import { actividadCreateSchema, actividadUpdateSchema, asistenciaCreateSchema, asistenciaUpdateSchema } from '../schemas';

const includeActividad = {
  dimension: true,
  tipoActividad: true,
  usuario: { select: { id_usuario: true, nombre: true, apellido: true } },
  asistencias: {
    include: {
      aprendiz: {
        include: {
          ficha: { include: { coordinacion: true, programa: true } },
          tipoDocumento: true,
          genero: true,
        },
      },
    },
  },
} satisfies Prisma.ActividadInclude;

type ActividadCompleta = Prisma.ActividadGetPayload<{ include: typeof includeActividad }>;

function conResumen(a: ActividadCompleta) {
  const asistieron = a.asistencias.filter((s) => s.estado_asistencia === 'Asistió');
  const fichas = new Set(asistieron.map((s) => s.aprendiz.id_ficha));
  const periodo = trimestreDeFecha(a.fecha_actividad);
  return { ...a, totalAprendices: asistieron.length, totalFichas: fichas.size, periodo };
}

export const actividadesRouter = Router();
actividadesRouter.use(autenticar);

actividadesRouter.get('/', requiereRol(ROLES.ADMIN, ROLES.COORDINADOR, ROLES.PROFESIONAL), async (req, res, next) => {
  try {
    const { q, estado, anio, trimestre, id_dimension, id_tipo_actividad } = req.query as Record<string, string | undefined>;
    const where: Prisma.ActividadWhereInput = {};
    if (q) where.nombre = { contains: q };
    if (estado && estado !== 'Todas') where.estado = estado;
    if (anio) {
      const a = Number(anio);
      where.fecha_actividad = { gte: new Date(Date.UTC(a, 0, 1)), lt: new Date(Date.UTC(a + 1, 0, 1)) };
    }
    if (id_dimension) where.id_dimension = Number(id_dimension);
    if (id_tipo_actividad) where.id_tipo_actividad = Number(id_tipo_actividad);
    let actividades = await prisma.actividad.findMany({ where, include: includeActividad, orderBy: { fecha_actividad: 'desc' } });
    if (trimestre) {
      const numero = Number(trimestre);
      actividades = actividades.filter((a) => trimestreDeFecha(a.fecha_actividad).numero === numero);
    }
    res.json({ actividades: actividades.map(conResumen) });
  } catch (error) {
    next(error);
  }
});

actividadesRouter.get('/:id', requiereRol(ROLES.ADMIN, ROLES.COORDINADOR, ROLES.PROFESIONAL), async (req, res, next) => {
  try {
    const actividad = await prisma.actividad.findUnique({
      where: { id_actividad: Number(req.params.id) },
      include: includeActividad,
    });
    if (!actividad) {
      res.status(404).json({ mensaje: 'Actividad no encontrada.' });
      return;
    }
    res.json({ actividad: conResumen(actividad) });
  } catch (error) {
    next(error);
  }
});

/** Creación de actividad (RN-DB-01: dimension/tipo/usuario obligatorios y válidos). */
actividadesRouter.post('/', requiereRol(ROLES.ADMIN, ROLES.PROFESIONAL), async (req, res, next) => {
  try {
    const datos = actividadCreateSchema.parse(req.body);
    const dimension = await prisma.dimension.findUnique({ where: { id_dimension: datos.id_dimension } });
    if (!dimension) {
      res.status(400).json({ mensaje: 'La dimensión indicada no existe.' });
      return;
    }
    const tipo = await prisma.tipoActividad.findUnique({ where: { id_tipo_actividad: datos.id_tipo_actividad } });
    if (!tipo) {
      res.status(400).json({ mensaje: 'El tipo de actividad indicado no existe.' });
      return;
    }
    const fecha_actividad = new Date(Date.UTC(datos.fecha.getUTCFullYear(), datos.fecha.getUTCMonth(), datos.fecha.getUTCDate()));
    const creado = await prisma.actividad.create({
      data: {
        nombre: datos.nombre,
        objetivo: datos.objetivo,
        lugar: datos.lugar,
        descripcion: datos.descripcion ?? null,
        fecha_actividad,
        estado: 'Activa',
        id_dimension: datos.id_dimension,
        id_tipo_actividad: datos.id_tipo_actividad,
        id_usuario: req.usuario!.id_usuario,
      },
      include: includeActividad,
    });
    await registrarHistorial(prisma, {
      accion: 'CREAR',
      entidad_afectada: 'actividad',
      id_registro_afectado: creado.id_actividad,
      id_usuario: req.usuario!.id_usuario,
      valores_nuevos: { nombre: datos.nombre, fecha_actividad: datos.fecha, estado: 'Activa' },
    });
    res.status(201).json({ actividad: conResumen(creado) });
  } catch (error) {
    next(error);
  }
});

actividadesRouter.put('/:id', requiereRol(ROLES.ADMIN, ROLES.PROFESIONAL), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const datos = actividadUpdateSchema.parse(req.body);
    const previo = await prisma.actividad.findUnique({ where: { id_actividad: id } });
    if (!previo) {
      res.status(404).json({ mensaje: 'Actividad no encontrada.' });
      return;
    }
    const data: Prisma.ActividadUpdateInput = {};
    if (datos.nombre !== undefined) data.nombre = datos.nombre;
    if (datos.objetivo !== undefined) data.objetivo = datos.objetivo;
    if (datos.lugar !== undefined) data.lugar = datos.lugar;
    if (datos.descripcion !== undefined) data.descripcion = datos.descripcion;
    if (datos.id_dimension !== undefined) data.dimension = { connect: { id_dimension: datos.id_dimension } };
    if (datos.id_tipo_actividad !== undefined) data.tipoActividad = { connect: { id_tipo_actividad: datos.id_tipo_actividad } };
    if (datos.fecha !== undefined) {
      const f = datos.fecha;
      data.fecha_actividad = new Date(Date.UTC(f.getUTCFullYear(), f.getUTCMonth(), f.getUTCDate()));
    }
    const actualizado = await prisma.actividad.update({ where: { id_actividad: id }, data, include: includeActividad });
    await registrarHistorial(prisma, {
      accion: 'ACTUALIZAR',
      entidad_afectada: 'actividad',
      id_registro_afectado: id,
      id_usuario: req.usuario!.id_usuario,
      valores_anteriores: { nombre: previo.nombre, fecha_actividad: previo.fecha_actividad, estado: previo.estado },
      valores_nuevos: data as Record<string, unknown>,
    });
    res.json({ actividad: conResumen(actualizado) });
  } catch (error) {
    next(error);
  }
});

/** Anulación lógica (RN-DB-05 / RN-06). */
actividadesRouter.patch('/:id/anular', requiereRol(ROLES.ADMIN, ROLES.COORDINADOR, ROLES.PROFESIONAL), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const anulado = await prisma.actividad.update({
      where: { id_actividad: id },
      data: { estado: 'Anulada' },
      include: includeActividad,
    });
    await registrarHistorial(prisma, {
      accion: 'ANULAR',
      entidad_afectada: 'actividad',
      id_registro_afectado: id,
      id_usuario: req.usuario!.id_usuario,
      descripcion: 'Anulación lógica de la actividad.',
      valores_anteriores: { estado: 'Activa' },
      valores_nuevos: { estado: 'Anulada' },
    });
    res.json({ actividad: conResumen(anulado) });
  } catch (error) {
    next(error);
  }
});

/** Registro de asistencia individual con RN-DB-04 y control de cupo por ficha. */
actividadesRouter.post('/:id/asistencia', requiereRol(ROLES.ADMIN, ROLES.PROFESIONAL), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const idActividad = Number(req.params.id);
    const datos = asistenciaCreateSchema.parse(req.body);
    const actividad = await prisma.actividad.findUnique({ where: { id_actividad: idActividad } });
    if (!actividad) {
      res.status(404).json({ mensaje: 'Actividad no encontrada.' });
      return;
    }
    const aprendiz = await prisma.aprendiz.findUnique({ where: { id_aprendiz: datos.id_aprendiz } });
    if (!aprendiz || aprendiz.estado !== 'Activo') {
      res.status(400).json({ mensaje: 'El aprendiz indicado no existe o está inactivo.' });
      return;
    }
    const duplicada = await prisma.asistenciaActividad.findFirst({
      where: { id_actividad: idActividad, id_aprendiz: datos.id_aprendiz },
    });
    if (duplicada) {
      res.status(409).json({ mensaje: 'RN-DB-04: el aprendiz ya tiene asistencia registrada en esta actividad.' });
      return;
    }
    const asistentesFicha = await prisma.asistenciaActividad.count({
      where: {
        id_actividad: idActividad,
        estado_asistencia: 'Asistió',
        aprendiz: { id_ficha: aprendiz.id_ficha },
      },
    });
    const activosFicha = await prisma.aprendiz.count({ where: { id_ficha: aprendiz.id_ficha, estado: 'Activo' } });
    if (datos.estado_asistencia === 'Asistió' && asistentesFicha >= activosFicha) {
      res.status(400).json({
        mensaje: `RN-04: la ficha ya registró asistencia de todos sus aprendices activos (${activosFicha}).`,
      });
      return;
    }
    const creado = await prisma.asistenciaActividad.create({
      data: {
        id_actividad: idActividad,
        id_aprendiz: datos.id_aprendiz,
        estado_asistencia: datos.estado_asistencia ?? 'Asistió',
      },
      include: { aprendiz: { include: { ficha: { include: { coordinacion: true, programa: true } } } } },
    });
    await registrarHistorial(prisma, {
      accion: 'CREAR',
      entidad_afectada: 'asistencia_actividad',
      id_registro_afectado: creado.id_asistencia,
      id_usuario: req.usuario!.id_usuario,
      valores_nuevos: { id_actividad: idActividad, id_aprendiz: datos.id_aprendiz, estado_asistencia: creado.estado_asistencia },
    });
    res.status(201).json({ asistencia: creado });
  } catch (error) {
    next(error);
  }
});

actividadesRouter.put('/asistencia/:idAsistencia', requiereRol(ROLES.ADMIN, ROLES.PROFESIONAL), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const idAsistencia = Number(req.params.idAsistencia);
    const datos = asistenciaUpdateSchema.parse(req.body);
    const actualizado = await prisma.asistenciaActividad.update({
      where: { id_asistencia: idAsistencia },
      data: { estado_asistencia: datos.estado_asistencia },
      include: { aprendiz: { include: { ficha: { include: { coordinacion: true, programa: true } } } } },
    });
    await registrarHistorial(prisma, {
      accion: 'ACTUALIZAR',
      entidad_afectada: 'asistencia_actividad',
      id_registro_afectado: idAsistencia,
      id_usuario: req.usuario!.id_usuario,
      valores_nuevos: { estado_asistencia: datos.estado_asistencia },
    });
    res.json({ asistencia: actualizado });
  } catch (error) {
    next(error);
  }
});

actividadesRouter.delete('/asistencia/:idAsistencia', requiereRol(ROLES.ADMIN, ROLES.PROFESIONAL), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const idAsistencia = Number(req.params.idAsistencia);
    await prisma.asistenciaActividad.delete({ where: { id_asistencia: idAsistencia } });
    await registrarHistorial(prisma, {
      accion: 'ELIMINAR',
      entidad_afectada: 'asistencia_actividad',
      id_registro_afectado: idAsistencia,
      id_usuario: req.usuario!.id_usuario,
    });
    res.json({ mensaje: 'Asistencia eliminada correctamente.' });
  } catch (error) {
    next(error);
  }
});
