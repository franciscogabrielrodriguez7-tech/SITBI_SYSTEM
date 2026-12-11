// eslint-disable-next-line @typescript-eslint/no-unused-vars
import { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';

export function manejarErrores(error: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (error instanceof ZodError) {
    res.status(400).json({
      mensaje: 'Datos inválidos.',
      detalles: error.issues.map((i) => `${i.path.join('.')}: ${i.message}`),
    });
    return;
  }
  const err = error as { status?: number; message?: string };
  if (typeof err.status === 'number') {
    res.status(err.status).json({ mensaje: err.message ?? 'Error de negocio.' });
    return;
  }
  console.error('[SITBI] Error no controlado:', error);
  res.status(500).json({ mensaje: 'Error interno del servidor.' });
}
