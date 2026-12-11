import fs from 'fs';
import path from 'path';
import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { autenticar, requiereRol, ROLES } from '../middleware/auth';
import { registrarHistorial } from '../lib/auditoria';
import { informeGenerarSchema } from '../schemas';
import { construirResumenInforme, generarArchivoInforme } from '../services/informes';

export const informesRouter = Router();
informesRouter.use(autenticar, requiereRol(ROLES.ADMIN, ROLES.COORDINADOR));

/** Vista previa consolidada del informe por año y trimestre (RN-DB-02). */
informesRouter.get('/vista-previa', async (req, res, next) => {
  try {
    const anio = Number(req.query.anio);
    const numero = Number(req.query.numero);
    if (!Number.isInteger(anio) || !Number.isInteger(numero) || numero < 1 || numero > 4) {
      res.status(400).json({ mensaje: 'Debe indicar un periodo válido (anio y trimestre 1-4).' });
      return;
    }
    const resumen = await construirResumenInforme(prisma, { anio, numero });
    res.json(resumen);
  } catch (error) {
    next(error);
  }
});

/** Generación de informe PDF/Excel con persistencia en la tabla informe. */
informesRouter.post('/generar', async (req, res, next) => {
  try {
    const { anio, numero, formato } = informeGenerarSchema.parse(req.body);
    const { ruta, resumen } = await generarArchivoInforme(prisma, { anio, numero }, formato);
    const creado = await prisma.informe.create({
      data: {
        formato,
        total_actividades: resumen.kpis.totalActividades,
        total_aprendices: resumen.kpis.totalAprendices,
        total_fichas: resumen.kpis.totalFichas,
        ruta_archivo: ruta,
        anio,
        numero,
        id_usuario: req.usuario!.id_usuario,
      },
      include: { usuario: { select: { nombre: true, apellido: true } } },
    });
    await registrarHistorial(prisma, {
      accion: 'CREAR',
      entidad_afectada: 'informe',
      id_registro_afectado: creado.id_informe,
      id_usuario: req.usuario!.id_usuario,
      valores_nuevos: { anio, numero, formato, total_actividades: resumen.kpis.totalActividades },
    });
    res.status(201).json({ informe: creado });
  } catch (error) {
    next(error);
  }
});

/** Historial de informes generados. */
informesRouter.get('/', async (_req, res, next) => {
  try {
    const informes = await prisma.informe.findMany({
      include: { usuario: { select: { nombre: true, apellido: true } } },
      orderBy: { fecha_generacion: 'desc' },
    });
    res.json({ informes });
  } catch (error) {
    next(error);
  }
});

/** Descarga real del archivo generado. */
informesRouter.get('/:id/descargar', async (req, res, next) => {
  try {
    const informe = await prisma.informe.findUnique({ where: { id_informe: Number(req.params.id) } });
    if (!informe || !informe.ruta_archivo) {
      res.status(404).json({ mensaje: 'Informe no encontrado.' });
      return;
    }
    const ruta = path.resolve(informe.ruta_archivo);
    if (!fs.existsSync(ruta)) {
      res.status(404).json({ mensaje: 'El archivo del informe ya no está disponible.' });
      return;
    }
    const extension = informe.formato === 'PDF' ? 'pdf' : 'xlsx';
    res.download(ruta, `Informe_SITBI_${informe.anio}_T${informe.numero}.${extension}`);
  } catch (error) {
    next(error);
  }
});
