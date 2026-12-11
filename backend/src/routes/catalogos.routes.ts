import { Router, NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { autenticar, requiereRol, ROLES } from '../middleware/auth';
import { registrarHistorial } from '../lib/auditoria';
import { trimestreDeFecha } from '../lib/periodo';
import {
  dimensionSchema,
  tipoActividadSchema,
  coordinacionSchema,
  nivelFormacionSchema,
  centroFormacionSchema,
  tipoDocumentoSchema,
  generoSchema,
  programaSchema,
  fichaSchema,
  aprendizSchema,
} from '../schemas';

/* Catálogos con CRUD completo. Lectura para todos los roles autenticados,
   escritura solo para Administrador (RBAC). */

type Delegate = Record<string, (args: Record<string, unknown>) => Promise<Record<string, unknown>>>;

interface Recurso {
  ruta: string;
  tabla: string;
  modelo: string;
  clave: string;
  esquema: z.ZodTypeAny;
  esquemaParcial: z.ZodTypeAny;
  incluye?: Record<string, unknown>;
  orden: Record<string, 'asc' | 'desc'>;
}

const incluirFicha = {
  coordinacion: true,
  programa: true,
  nivelFormacion: true,
  centroFormacion: true,
};

const incluirAprendiz = {
  ficha: { include: { coordinacion: true, programa: true } },
  tipoDocumento: true,
  genero: true,
};

const RECURSOS: Recurso[] = [
  { ruta: '/dimensiones', tabla: 'dimension', modelo: 'dimension', clave: 'id_dimension', esquema: dimensionSchema, esquemaParcial: dimensionSchema.partial(), orden: { nombre: 'asc' } },
  { ruta: '/tipos-actividad', tabla: 'tipo_actividad', modelo: 'tipoActividad', clave: 'id_tipo_actividad', esquema: tipoActividadSchema, esquemaParcial: tipoActividadSchema.partial(), orden: { nombre: 'asc' } },
  { ruta: '/coordinaciones', tabla: 'coordinacion', modelo: 'coordinacion', clave: 'id_coordinacion', esquema: coordinacionSchema, esquemaParcial: coordinacionSchema.partial(), orden: { nombre: 'asc' } },
  { ruta: '/niveles-formacion', tabla: 'nivel_formacion', modelo: 'nivelFormacion', clave: 'id_nivel_formacion', esquema: nivelFormacionSchema, esquemaParcial: nivelFormacionSchema.partial(), orden: { nombre: 'asc' } },
  { ruta: '/centros-formacion', tabla: 'centro_formacion', modelo: 'centroFormacion', clave: 'id_centro_formacion', esquema: centroFormacionSchema, esquemaParcial: centroFormacionSchema.partial(), orden: { codigo_centro: 'asc' } },
  { ruta: '/tipos-documento', tabla: 'tipo_documento', modelo: 'tipoDocumento', clave: 'id_tipo_documento', esquema: tipoDocumentoSchema, esquemaParcial: tipoDocumentoSchema.partial(), orden: { codigo: 'asc' } },
  { ruta: '/generos', tabla: 'genero', modelo: 'genero', clave: 'id_genero', esquema: generoSchema, esquemaParcial: generoSchema.partial(), orden: { nombre: 'asc' } },
  { ruta: '/programas', tabla: 'programa_formacion', modelo: 'programaFormacion', clave: 'id_programa_formacion', esquema: programaSchema, esquemaParcial: programaSchema.partial(), orden: { nombre: 'asc' } },
  { ruta: '/fichas', tabla: 'ficha', modelo: 'ficha', clave: 'id_ficha', esquema: fichaSchema, esquemaParcial: fichaSchema.partial(), incluye: incluirFicha, orden: { numero_ficha: 'asc' } },
  { ruta: '/aprendices', tabla: 'aprendiz', modelo: 'aprendiz', clave: 'id_aprendiz', esquema: aprendizSchema, esquemaParcial: aprendizSchema.partial(), incluye: incluirAprendiz, orden: { id_aprendiz: 'asc' } },
];

export const catalogosRouter = Router();
catalogosRouter.use(autenticar);

function delegate(modelo: string): Delegate {
  return (prisma as unknown as Record<string, Delegate>)[modelo];
}

function esConflicto(error: unknown): boolean {
  const e = error as { code?: string };
  return e?.code === 'P2002' || e?.code === 'P2003' || e?.code === 'P2025';
}

for (const recurso of RECURSOS) {
  catalogosRouter.get(recurso.ruta, async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const lista = await delegate(recurso.modelo).findMany({
        orderBy: recurso.orden,
        ...(recurso.incluye ? { include: recurso.incluye } : {}),
      });
      res.json({ datos: lista });
    } catch (error) {
      next(error);
    }
  });

  catalogosRouter.post(recurso.ruta, requiereRol(ROLES.ADMIN), async (req: Request, res: Response, next: NextFunction) => {
    try {
      const datos = recurso.esquema.parse(req.body) as Record<string, unknown>;
      const creado = await delegate(recurso.modelo).create({
        data: datos,
        ...(recurso.incluye ? { include: recurso.incluye } : {}),
      });
      await registrarHistorial(prisma, {
        accion: 'CREAR',
        entidad_afectada: recurso.tabla,
        id_registro_afectado: Number(creado[recurso.clave]),
        id_usuario: req.usuario!.id_usuario,
        valores_nuevos: datos,
      });
      res.status(201).json(creado);
    } catch (error) {
      if (esConflicto(error)) {
        res.status(409).json({ mensaje: 'Registro duplicado o con relaciones existentes.' });
        return;
      }
      next(error);
    }
  });

  catalogosRouter.put(`${recurso.ruta}/:id`, requiereRol(ROLES.ADMIN), async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = Number(req.params.id);
      const datos = recurso.esquemaParcial.parse(req.body) as Record<string, unknown>;
      const actualizado = await delegate(recurso.modelo).update({
        where: { [recurso.clave]: id },
        data: datos,
        ...(recurso.incluye ? { include: recurso.incluye } : {}),
      });
      await registrarHistorial(prisma, {
        accion: 'ACTUALIZAR',
        entidad_afectada: recurso.tabla,
        id_registro_afectado: id,
        id_usuario: req.usuario!.id_usuario,
        valores_nuevos: datos,
      });
      res.json(actualizado);
    } catch (error) {
      if (esConflicto(error)) {
        res.status(409).json({ mensaje: 'No se pudo actualizar: registro duplicado o inexistente.' });
        return;
      }
      next(error);
    }
  });

  catalogosRouter.delete(`${recurso.ruta}/:id`, requiereRol(ROLES.ADMIN), async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = Number(req.params.id);
      await delegate(recurso.modelo).delete({ where: { [recurso.clave]: id } });
      await registrarHistorial(prisma, {
        accion: 'ELIMINAR',
        entidad_afectada: recurso.tabla,
        id_registro_afectado: id,
        id_usuario: req.usuario!.id_usuario,
      });
      res.json({ mensaje: 'Registro eliminado correctamente.' });
    } catch (error) {
      if (esConflicto(error)) {
        res.status(409).json({ mensaje: 'No se puede eliminar: existen registros relacionados (ON DELETE RESTRICT).' });
        return;
      }
      next(error);
    }
  });
}

/** Catálogo consolidado para las barras de filtros del frontend. */
catalogosRouter.get('/catalogos', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const [dimensiones, tiposActividad, coordinaciones, programas, fichas, nivelesFormacion, centrosFormacion, tiposDocumento, generos, aprendices, actividades] =
      await Promise.all([
        prisma.dimension.findMany({ orderBy: { nombre: 'asc' } }),
        prisma.tipoActividad.findMany({ orderBy: { nombre: 'asc' } }),
        prisma.coordinacion.findMany({ orderBy: { nombre: 'asc' } }),
        prisma.programaFormacion.findMany({ orderBy: { nombre: 'asc' } }),
        prisma.ficha.findMany({ include: incluirFicha, orderBy: { numero_ficha: 'asc' } }),
        prisma.nivelFormacion.findMany({ orderBy: { nombre: 'asc' } }),
        prisma.centroFormacion.findMany({ orderBy: { codigo_centro: 'asc' } }),
        prisma.tipoDocumento.findMany({ orderBy: { codigo: 'asc' } }),
        prisma.genero.findMany({ orderBy: { nombre: 'asc' } }),
        prisma.aprendiz.findMany({ include: incluirAprendiz, orderBy: { id_aprendiz: 'asc' } }),
        prisma.actividad.findMany({ select: { fecha_actividad: true }, orderBy: { fecha_actividad: 'asc' } }),
      ]);
    const periodosMap = new Map<string, { anio: number; numero: number }>();
    for (const a of actividades) {
      const p = trimestreDeFecha(a.fecha_actividad);
      periodosMap.set(`${p.anio}-${p.numero}`, p);
    }
    const periodos = Array.from(periodosMap.values()).sort((x, y) => (x.anio !== y.anio ? x.anio - y.anio : x.numero - y.numero));
    res.json({ dimensiones, tiposActividad, coordinaciones, programas, fichas, nivelesFormacion, centrosFormacion, tiposDocumento, generos, aprendices, periodos });
  } catch (error) {
    next(error);
  }
});
