import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma';
import { autenticar, requiereRol, ROLES } from '../middleware/auth';
import { registrarHistorial } from '../lib/auditoria';
import { usuarioCreateSchema, usuarioUpdateSchema } from '../schemas';

export const usuariosRouter = Router();
usuariosRouter.use(autenticar, requiereRol(ROLES.ADMIN));

usuariosRouter.get('/', async (_req, res, next) => {
  try {
    const usuarios = await prisma.usuario.findMany({ include: { rol: true }, orderBy: { id_usuario: 'asc' } });
    res.json({
      usuarios: usuarios.map((u) => ({
        id_usuario: u.id_usuario,
        nombre: u.nombre,
        apellido: u.apellido,
        correo_electronico: u.correo_electronico,
        estado: u.estado,
        id_rol: u.id_rol,
        rol: u.rol.nombre,
      })),
    });
  } catch (error) {
    next(error);
  }
});

usuariosRouter.post('/', async (req, res, next) => {
  try {
    const datos = usuarioCreateSchema.parse(req.body);
    const existente = await prisma.usuario.findUnique({ where: { correo_electronico: datos.correo_electronico } });
    if (existente) {
      res.status(409).json({ mensaje: 'Ya existe un usuario con ese correo.' });
      return;
    }
    const contrasena_hash = await bcrypt.hash(datos.contrasena, 10);
    const creado = await prisma.usuario.create({
      data: {
        nombre: datos.nombre,
        apellido: datos.apellido,
        correo_electronico: datos.correo_electronico,
        contrasena_hash,
        estado: datos.estado ?? 'Activo',
        id_rol: datos.id_rol,
      },
    });
    await registrarHistorial(prisma, {
      accion: 'CREAR',
      entidad_afectada: 'usuario',
      id_registro_afectado: creado.id_usuario,
      id_usuario: req.usuario!.id_usuario,
      valores_nuevos: { correo_electronico: creado.correo_electronico, id_rol: creado.id_rol },
    });
    res.status(201).json({ usuario: { id_usuario: creado.id_usuario, correo_electronico: creado.correo_electronico } });
  } catch (error) {
    next(error);
  }
});

usuariosRouter.put('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const datos = usuarioUpdateSchema.parse(req.body);
    const previo = await prisma.usuario.findUnique({ where: { id_usuario: id } });
    if (!previo) {
      res.status(404).json({ mensaje: 'Usuario no encontrado.' });
      return;
    }
    const data: Record<string, unknown> = {};
    if (datos.nombre !== undefined) data.nombre = datos.nombre;
    if (datos.apellido !== undefined) data.apellido = datos.apellido;
    if (datos.correo_electronico !== undefined) data.correo_electronico = datos.correo_electronico;
    if (datos.id_rol !== undefined) data.id_rol = datos.id_rol;
    if (datos.estado !== undefined) data.estado = datos.estado;
    if (datos.contrasena !== undefined && datos.contrasena !== '') {
      data.contrasena_hash = await bcrypt.hash(datos.contrasena, 10);
    }
    await prisma.usuario.update({ where: { id_usuario: id }, data });
    await registrarHistorial(prisma, {
      accion: 'ACTUALIZAR',
      entidad_afectada: 'usuario',
      id_registro_afectado: id,
      id_usuario: req.usuario!.id_usuario,
      valores_anteriores: { correo_electronico: previo.correo_electronico, estado: previo.estado, id_rol: previo.id_rol },
      valores_nuevos: data,
    });
    res.json({ mensaje: 'Usuario actualizado correctamente.' });
  } catch (error) {
    next(error);
  }
});

usuariosRouter.delete('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    await prisma.usuario.update({ where: { id_usuario: id }, data: { estado: 'Inactivo' } });
    await registrarHistorial(prisma, {
      accion: 'ELIMINAR',
      entidad_afectada: 'usuario',
      id_registro_afectado: id,
      id_usuario: req.usuario!.id_usuario,
      descripcion: 'Inactivación lógica del usuario.',
    });
    res.json({ mensaje: 'Usuario inactivado correctamente.' });
  } catch (error) {
    next(error);
  }
});
