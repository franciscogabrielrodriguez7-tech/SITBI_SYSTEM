import { Router } from 'express';
import multer from 'multer';
import ExcelJS from 'exceljs';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { autenticar, requiereRol, ROLES } from '../middleware/auth';
import { registrarHistorial } from '../lib/auditoria';
import { cargaMasivaSchema } from '../schemas';

const almacen = multer.memoryStorage();
const subida = multer({ storage: almacen, limits: { fileSize: 5 * 1024 * 1024 } });

export const cargaMasivaRouter = Router();
cargaMasivaRouter.use(autenticar, requiereRol(ROLES.ADMIN));

interface ResultadoCarga {
  procesados: number;
  creados: number;
  duplicados: string[];
  errores: string[];
}

function parsearCsv(texto: string): Array<Record<string, string>> {
  const lineas = texto.replace(/\r/g, '').split('\n').filter((l) => l.trim().length > 0);
  if (lineas.length < 2) return [];
  const primera = lineas[0];
  const separador = primera.includes(';') ? ';' : primera.includes(',') ? ',' : '\t';
  const encabezados = primera.split(separador).map((h) => h.trim().toLowerCase());
  return lineas.slice(1).map((linea) => {
    const valores = linea.split(separador);
    const fila: Record<string, string> = {};
    encabezados.forEach((h, i) => {
      fila[h] = (valores[i] ?? '').trim();
    });
    return fila;
  });
}

async function parsearArchivo(nombre: string, buffer: Buffer): Promise<Array<Record<string, string>>> {
  if (nombre.toLowerCase().endsWith('.csv')) {
    return parsearCsv(buffer.toString('utf8'));
  }
  const libro = new ExcelJS.Workbook();
  type EntradaXlsx = Parameters<typeof libro.xlsx.load>[0];
  await libro.xlsx.load(buffer as unknown as EntradaXlsx);
  const hoja = libro.worksheets[0];
  if (!hoja) return [];
  const totalFilas = hoja.rowCount;
  if (totalFilas < 2) return [];
  const llaves: string[] = [];
  hoja.getRow(1).eachCell((celda, numero) => {
    llaves[numero] = String(celda.value ?? '').trim().toLowerCase();
  });
  const filas: Array<Record<string, string>> = [];
  for (let i = 2; i <= totalFilas; i++) {
    const fila = hoja.getRow(i);
    const objeto: Record<string, string> = {};
    llaves.forEach((llave, numero) => {
      if (llave) objeto[llave] = String(fila.getCell(numero).value ?? '').trim();
    });
    if (Object.keys(objeto).length) filas.push(objeto);
  }
  return filas;
}

async function importarProgramas(filas: Array<Record<string, string>>, idUsuario: number): Promise<ResultadoCarga> {
  const resultado: ResultadoCarga = { procesados: 0, creados: 0, duplicados: [], errores: [] };
  const vistas = new Set<string>();
  for (const fila of filas) {
    resultado.procesados += 1;
    const codigo_programa = fila['codigo_programa'];
    const nombre = fila['nombre'];
    const estado = fila['estado'] === 'Inactivo' ? 'Inactivo' : 'Activo';
    if (!codigo_programa || !nombre) {
      resultado.errores.push(`Fila ${resultado.procesados}: faltan 'codigo_programa' o 'nombre'.`);
      continue;
    }
    if (vistas.has(codigo_programa)) {
      resultado.duplicados.push(`Programa duplicado en el archivo: ${codigo_programa}`);
      continue;
    }
    vistas.add(codigo_programa);
    const existente = await prisma.programaFormacion.findFirst({ where: { codigo_programa } });
    if (existente) {
      resultado.duplicados.push(`Programa ya existente: ${codigo_programa}`);
      continue;
    }
    const creado = await prisma.programaFormacion.create({ data: { codigo_programa, nombre, estado } });
    resultado.creados += 1;
    await registrarHistorial(prisma, {
      accion: 'CREAR',
      entidad_afectada: 'programa_formacion',
      id_registro_afectado: creado.id_programa_formacion,
      id_usuario: idUsuario,
      valores_nuevos: { codigo_programa, nombre },
    });
  }
  return resultado;
}

async function importarFichas(filas: Array<Record<string, string>>, idUsuario: number): Promise<ResultadoCarga> {
  const resultado: ResultadoCarga = { procesados: 0, creados: 0, duplicados: [], errores: [] };
  const vistas = new Set<string>();
  for (const fila of filas) {
    resultado.procesados += 1;
    const numero_ficha = fila['numero_ficha'];
    const modalidad = fila['modalidad_formacion'];
    const jornada = fila['jornada_formacion'];
    const programaTexto = fila['codigo_programa'] ?? fila['programa'];
    const nivelTexto = fila['nivel'];
    const centroTexto = fila['centro'];
    const coordinacionTexto = fila['coordinacion'];
    if (!numero_ficha || !modalidad || !jornada || !programaTexto || !coordinacionTexto) {
      resultado.errores.push(
        `Fila ${resultado.procesados}: se requieren numero_ficha, modalidad_formacion, jornada_formacion, codigo_programa y coordinacion.`,
      );
      continue;
    }
    if (numero_ficha.length > 20) {
      resultado.errores.push(`Fila ${resultado.procesados}: el número de ficha supera 20 caracteres.`);
      continue;
    }
    if (vistas.has(numero_ficha)) {
      resultado.duplicados.push(`Ficha duplicada en el archivo: ${numero_ficha}`);
      continue;
    }
    vistas.add(numero_ficha);
    const existente = await prisma.ficha.findUnique({ where: { numero_ficha } });
    if (existente) {
      resultado.duplicados.push(`Ficha ya existente: ${numero_ficha}`);
      continue;
    }
    const programa =
      (await prisma.programaFormacion.findFirst({ where: { codigo_programa: programaTexto } })) ??
      (await prisma.programaFormacion.findFirst({ where: { nombre: programaTexto } }));
    if (!programa) {
      resultado.errores.push(`Fila ${resultado.procesados}: el programa '${programaTexto}' no existe.`);
      continue;
    }
    const coordinacion =
      (await prisma.coordinacion.findUnique({ where: { nombre: coordinacionTexto } })) ??
      (await prisma.coordinacion.create({ data: { nombre: coordinacionTexto } }));
    const nivel =
      (await prisma.nivelFormacion.findUnique({ where: { nombre: nivelTexto || 'Técnico' } })) ??
      (await prisma.nivelFormacion.create({ data: { nombre: nivelTexto || 'Técnico' } }));
    const centro = centroTexto
      ? (await prisma.centroFormacion.findFirst({ where: { codigo_centro: centroTexto } })) ??
        (await prisma.centroFormacion.create({ data: { codigo_centro: centroTexto, nombre: centroTexto } }))
      : await prisma.centroFormacion.findFirstOrThrow({ orderBy: { id_centro_formacion: 'asc' } });
    const creada = await prisma.ficha.create({
      data: {
        numero_ficha,
        modalidad_formacion: modalidad,
        jornada_formacion: jornada,
        estado: 'Activa',
        id_coordinacion: coordinacion.id_coordinacion,
        id_programa_formacion: programa.id_programa_formacion,
        id_nivel_formacion: nivel.id_nivel_formacion,
        id_centro_formacion: centro.id_centro_formacion,
      },
    });
    resultado.creados += 1;
    await registrarHistorial(prisma, {
      accion: 'CREAR',
      entidad_afectada: 'ficha',
      id_registro_afectado: creada.id_ficha,
      id_usuario: idUsuario,
      valores_nuevos: { numero_ficha, modalidad_formacion: modalidad, jornada_formacion: jornada },
    });
  }
  return resultado;
}

async function importarAprendices(filas: Array<Record<string, string>>, idUsuario: number): Promise<ResultadoCarga> {
  const resultado: ResultadoCarga = { procesados: 0, creados: 0, duplicados: [], errores: [] };
  const vistas = new Set<string>();
  for (const fila of filas) {
    resultado.procesados += 1;
    const numero_documento = fila['numero_documento'];
    const nombre = fila['nombre'];
    const fichaTexto = fila['numero_ficha'];
    const tipoDocTexto = fila['tipo_documento'] || 'CC';
    const generoTexto = fila['genero'];
    const correo = fila['correo_electronico'] || null;
    const telefono = fila['telefono'] || null;
    if (!numero_documento || !nombre || !fichaTexto) {
      resultado.errores.push(`Fila ${resultado.procesados}: se requieren numero_documento, nombre y numero_ficha.`);
      continue;
    }
    const ficha = await prisma.ficha.findUnique({ where: { numero_ficha: fichaTexto } });
    if (!ficha) {
      resultado.errores.push(`Fila ${resultado.procesados}: la ficha '${fichaTexto}' no existe.`);
      continue;
    }
    const tipoDoc =
      (await prisma.tipoDocumento.findFirst({ where: { codigo: tipoDocTexto } })) ??
      (await prisma.tipoDocumento.create({ data: { codigo: tipoDocTexto.slice(0, 10), nombre: tipoDocTexto } }));
    const clave = `${tipoDoc.id_tipo_documento}|${numero_documento}`;
    if (vistas.has(clave)) {
      resultado.duplicados.push(`Aprendiz duplicado en el archivo: ${numero_documento}`);
      continue;
    }
    vistas.add(clave);
    const duplicado = await prisma.aprendiz.findFirst({
      where: { id_tipo_documento: tipoDoc.id_tipo_documento, numero_documento },
    });
    if (duplicado) {
      resultado.duplicados.push(`Aprendiz ya existente: ${numero_documento}`);
      continue;
    }
    const genero =
      (await prisma.genero.findUnique({ where: { nombre: generoTexto || 'Masculino' } })) ??
      (await prisma.genero.create({ data: { nombre: generoTexto || 'Masculino' } }));
    const creado = await prisma.aprendiz.create({
      data: {
        id_ficha: ficha.id_ficha,
        id_tipo_documento: tipoDoc.id_tipo_documento,
        id_genero: genero.id_genero,
        numero_documento,
        nombre,
        correo_electronico: correo,
        telefono,
        estado: 'Activo',
      },
    });
    resultado.creados += 1;
    await registrarHistorial(prisma, {
      accion: 'CREAR',
      entidad_afectada: 'aprendiz',
      id_registro_afectado: creado.id_aprendiz,
      id_usuario: idUsuario,
      valores_nuevos: { numero_documento, numero_ficha: fichaTexto },
    });
  }
  return resultado;
}

cargaMasivaRouter.post('/', subida.single('archivo'), async (req, res, next) => {
  try {
    const { tipo } = cargaMasivaSchema.parse(req.body);
    const archivo = req.file;
    if (!archivo) {
      res.status(400).json({ mensaje: 'Debe adjuntar un archivo (.xlsx o .csv).' });
      return;
    }
    const nombre = archivo.originalname;
    if (!nombre.toLowerCase().endsWith('.xlsx') && !nombre.toLowerCase().endsWith('.csv')) {
      res.status(400).json({ mensaje: 'Formato no soportado: use .xlsx o .csv.' });
      return;
    }
    const filas = await parsearArchivo(nombre, archivo.buffer);
    if (!filas.length) {
      res.status(400).json({ mensaje: 'El archivo no contiene filas de datos.' });
      return;
    }
    const idUsuario = req.usuario!.id_usuario;
    const resultado =
      tipo === 'programas'
        ? await importarProgramas(filas, idUsuario)
        : tipo === 'fichas'
          ? await importarFichas(filas, idUsuario)
          : await importarAprendices(filas, idUsuario);
    res.json({ tipo, ...resultado });
  } catch (error) {
    next(error);
  }
});
