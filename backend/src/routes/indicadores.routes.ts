import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { autenticar } from '../middleware/auth';
import { indicadoresQuerySchema } from '../schemas';
import { calcularIndicadores } from '../services/indicadores';

export const indicadoresRouter = Router();
indicadoresRouter.use(autenticar);

/** Los 8 indicadores de gestión con filtros dinámicos (RF-07). */
indicadoresRouter.get('/', async (req, res, next) => {
  try {
    const filtros = indicadoresQuerySchema.parse(req.query);
    const indicadores = await calcularIndicadores(prisma, filtros);
    res.json(indicadores);
  } catch (error) {
    next(error);
  }
});
