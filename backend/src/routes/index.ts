import { Router } from 'express';
import { authRouter } from './auth.routes';
import { usuariosRouter } from './usuarios.routes';
import { rolesRouter } from './roles.routes';
import { catalogosRouter } from './catalogos.routes';
import { actividadesRouter } from './actividades.routes';
import { indicadoresRouter } from './indicadores.routes';
import { informesRouter } from './informes.routes';
import { historialRouter } from './historial.routes';
import { cargaMasivaRouter } from './cargaMasiva.routes';

export const apiRouter = Router();

apiRouter.use('/auth', authRouter);
apiRouter.use('/usuarios', usuariosRouter);
apiRouter.use('/roles', rolesRouter);
apiRouter.use('/actividades', actividadesRouter);
apiRouter.use('/indicadores', indicadoresRouter);
apiRouter.use('/informes', informesRouter);
apiRouter.use('/historial', historialRouter);
apiRouter.use('/carga-masiva', cargaMasivaRouter);
apiRouter.use('/', catalogosRouter);
