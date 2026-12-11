import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../lib/prisma';
import { env } from '../config/env';
import { autenticar } from '../middleware/auth';
import { loginSchema } from '../schemas';

export const authRouter = Router();

authRouter.post('/login', async (req, res, next) => {
  try {
    const { correo_electronico, contrasena } = loginSchema.parse(req.body);
    const usuario = await prisma.usuario.findUnique({ where: { correo_electronico }, include: { rol: true } });
    if (!usuario || usuario.estado !== 'Activo') {
      res.status(401).json({ mensaje: 'Credenciales inválidas o usuario inactivo.' });
      return;
    }
    const valida = await bcrypt.compare(contrasena, usuario.contrasena_hash);
    if (!valida) {
      res.status(401).json({ mensaje: 'Credenciales inválidas.' });
      return;
    }
    const token = jwt.sign(
      { id_usuario: usuario.id_usuario, rol: usuario.rol.nombre, correo: usuario.correo_electronico },
      env.JWT_SECRET,
      { expiresIn: env.JWT_EXPIRES as jwt.SignOptions['expiresIn'] },
    );
    res.json({
      token,
      usuario: {
        id_usuario: usuario.id_usuario,
        nombre: usuario.nombre,
        apellido: usuario.apellido,
        correo_electronico: usuario.correo_electronico,
        rol: usuario.rol.nombre,
      },
    });
  } catch (error) {
    next(error);
  }
});

authRouter.get('/me', autenticar, async (req, res, next) => {
  try {
    const usuario = await prisma.usuario.findUnique({
      where: { id_usuario: req.usuario!.id_usuario },
      include: { rol: true },
    });
    if (!usuario) {
      res.status(404).json({ mensaje: 'Usuario no encontrado.' });
      return;
    }
    res.json({
      usuario: {
        id_usuario: usuario.id_usuario,
        nombre: usuario.nombre,
        apellido: usuario.apellido,
        correo_electronico: usuario.correo_electronico,
        rol: usuario.rol.nombre,
      },
    });
  } catch (error) {
    next(error);
  }
});
