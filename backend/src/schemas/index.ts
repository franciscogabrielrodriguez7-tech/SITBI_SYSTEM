import { z } from 'zod';

const id = z.coerce.number().int().positive();
const texto = (min: number, max: number) => z.string().min(min).max(max);

export const loginSchema = z.object({
  correo_electronico: z.string().email('Correo inválido'),
  contrasena: z.string().min(4, 'La contraseña debe tener al menos 4 caracteres'),
});

export const usuarioCreateSchema = z.object({
  nombre: texto(2, 100),
  apellido: texto(2, 100),
  correo_electronico: z.string().email().max(150),
  contrasena: z.string().min(4).max(100),
  id_rol: id,
  estado: z.enum(['Activo', 'Inactivo']).optional().default('Activo'),
});

export const usuarioUpdateSchema = usuarioCreateSchema.partial();

export const dimensionSchema = z.object({
  nombre: texto(2, 120),
  descripcion: z.string().max(255).nullable().optional(),
});

export const tipoActividadSchema = z.object({
  nombre: texto(2, 120),
  descripcion: z.string().max(255).nullable().optional(),
});

export const coordinacionSchema = z.object({
  nombre: texto(2, 150),
  descripcion: z.string().max(255).nullable().optional(),
});

export const nivelFormacionSchema = z.object({
  nombre: texto(2, 100),
  descripcion: z.string().max(255).nullable().optional(),
});

export const centroFormacionSchema = z.object({
  codigo_centro: texto(1, 30),
  nombre: texto(2, 200),
  ubicacion: z.string().max(200).nullable().optional(),
});

export const tipoDocumentoSchema = z.object({
  codigo: texto(1, 10),
  nombre: texto(2, 80),
});

export const generoSchema = z.object({ nombre: texto(2, 50) });

export const programaSchema = z.object({
  codigo_programa: texto(1, 30),
  nombre: texto(2, 200),
  estado: z.enum(['Activo', 'Inactivo']).optional().default('Activo'),
});

export const fichaSchema = z.object({
  numero_ficha: texto(1, 20),
  modalidad_formacion: texto(2, 40),
  jornada_formacion: texto(2, 40),
  estado: z.enum(['Activa', 'Inactiva']).optional().default('Activa'),
  id_coordinacion: id,
  id_programa_formacion: id,
  id_nivel_formacion: id,
  id_centro_formacion: id,
});

export const aprendizSchema = z.object({
  id_ficha: id,
  id_tipo_documento: id,
  id_genero: id,
  numero_documento: texto(3, 30),
  nombre: texto(2, 150),
  correo_electronico: z.string().email().max(150).nullable().optional(),
  telefono: z.string().max(30).nullable().optional(),
  estado: z.enum(['Activo', 'Inactivo']).optional().default('Activo'),
});

export const actividadCreateSchema = z.object({
  nombre: texto(3, 200),
  objetivo: z.string().min(3),
  lugar: texto(3, 200),
  descripcion: z.string().max(4000).nullable().optional(),
  fecha: z.coerce.date(),
  id_dimension: id,
  id_tipo_actividad: id,
});

export const actividadUpdateSchema = actividadCreateSchema.partial();

export const asistenciaCreateSchema = z.object({
  id_aprendiz: id,
  estado_asistencia: z.enum(['Asistió', 'No asistió', 'Excusa']).optional().default('Asistió'),
});

export const asistenciaUpdateSchema = z.object({
  estado_asistencia: z.enum(['Asistió', 'No asistió', 'Excusa']),
});

export const informeGenerarSchema = z.object({
  anio: z.coerce.number().int().min(2000).max(2200),
  numero: z.coerce.number().int().min(1).max(4),
  formato: z.enum(['PDF', 'XLSX']),
});

export const indicadoresQuerySchema = z.object({
  anio: z.coerce.number().int().min(2000).max(2200).optional(),
  trimestre: z.coerce.number().int().min(1).max(4).optional(),
  id_dimension: id.optional(),
  id_coordinacion: id.optional(),
  id_programa: id.optional(),
  id_tipo_actividad: id.optional(),
});

export type FiltrosIndicadores = z.infer<typeof indicadoresQuerySchema>;

export const cargaMasivaSchema = z.object({ tipo: z.enum(['programas', 'fichas', 'aprendices']) });
