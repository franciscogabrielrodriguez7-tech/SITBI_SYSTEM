import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { autenticar } from '../middleware/auth';

export const rolesRouter = Router();
rolesRouter.use(autenticar);

rolesRouter.get('/', async (_req, res, next) => {
  try {
    const roles = await prisma.rol.findMany({ orderBy: { id_rol: 'asc' } });
    res.json({ roles });
  } catch (error) {
    next(error);
  }
});
