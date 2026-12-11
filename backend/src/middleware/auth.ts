import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';

export interface UsuarioAutenticado {
  id_usuario: number;
  rol: string;
  correo: string;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      usuario?: UsuarioAutenticado;
    }
  }
}

export const ROLES = {
  ADMIN: 'Administrador',
  COORDINADOR: 'Coordinador',
  PROFESIONAL: 'Profesional',
  DIRECTIVO: 'Directivo',
} as const;

/** Verifica el JWT de la sesión. */
export function autenticar(req: Request, res: Response, next: NextFunction): void {
  const encabezado = req.headers.authorization;
  if (!encabezado || !encabezado.startsWith('Bearer ')) {
    res.status(401).json({ mensaje: 'Se requiere iniciar sesión.' });
    return;
  }
  try {
    req.usuario = jwt.verify(encabezado.slice(7), env.JWT_SECRET) as UsuarioAutenticado;
    next();
  } catch {
    res.status(401).json({ mensaje: 'Sesión inválida o expirada.' });
  }
}

/** RBAC: restringe el endpoint a los roles indicados. */
export function requiereRol(...roles: string[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.usuario) {
      res.status(401).json({ mensaje: 'Se requiere iniciar sesión.' });
      return;
    }
    if (!roles.includes(req.usuario.rol)) {
      res.status(403).json({ mensaje: 'No tiene permisos para esta acción.' });
      return;
    }
    next();
  };
}
