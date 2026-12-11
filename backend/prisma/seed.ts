/* Seed completo SITBI — Reto D SENA (MySQL / modelo aprendices + asistencia) */
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  // ---------- Catálogos base ----------
  const rolesDef = [
    { nombre: 'Administrador', descripcion: 'Acceso total al sistema SITBI.' },
    { nombre: 'Coordinador', descripcion: 'Indicadores, anulación y generación de informes.' },
    { nombre: 'Profesional', descripcion: 'Registro de actividades y asistencia de aprendices.' },
    { nombre: 'Directivo', descripcion: 'Consulta ejecutiva en modo lectura.' },
  ];
  const roles: Record<string, number> = {};
  for (const r of rolesDef) {
    const creado = await prisma.rol.upsert({ where: { nombre: r.nombre }, update: { descripcion: r.descripcion }, create: r });
    roles[r.nombre] = creado.id_rol;
  }

  const contrasenaHash = await bcrypt.hash('Sena1234', 10);
  const usuariosDef = [
    { nombre: 'Ana María', apellido: 'Rodríguez', correo_electronico: 'admin@sena.edu.co', rol: 'Administrador' },
    { nombre: 'Carlos Andrés', apellido: 'Gómez', correo_electronico: 'coordinador@sena.edu.co', rol: 'Coordinador' },
    { nombre: 'Laura Sofía', apellido: 'Martínez', correo_electronico: 'profesional@sena.edu.co', rol: 'Profesional' },
    { nombre: 'Jorge Alberto', apellido: 'Peña', correo_electronico: 'directivo@sena.edu.co', rol: 'Directivo' },
  ];
  const usuarios: Record<string, number> = {};
  for (const u of usuariosDef) {
    const creado = await prisma.usuario.upsert({
      where: { correo_electronico: u.correo_electronico },
      update: {},
      create: {
        nombre: u.nombre,
        apellido: u.apellido,
        correo_electronico: u.correo_electronico,
        contrasena_hash: contrasenaHash,
        estado: 'Activo',
        id_rol: roles[u.rol],
      },
    });
    usuarios[u.rol] = creado.id_usuario;
  }

  const dimensionesDef = [
    { nombre: 'Ambiental', descripcion: 'Cuidado del medio ambiente y sostenibilidad.' },
    { nombre: 'Cultural', descripcion: 'Expresiones artísticas y culturales.' },
    { nombre: 'Deportiva', descripcion: 'Deporte, recreación física y vida saludable.' },
    { nombre: 'Social', descripcion: 'Convivencia, salud mental e inclusión.' },
    { nombre: 'Económica', descripcion: 'Emprendimiento y educación financiera.' },
    { nombre: 'Recreativa', descripcion: 'Lúdica, juegos y estrategias de recreación.' },
  ];
  const dimensiones: Record<string, number> = {};
  for (const d of dimensionesDef) {
    const c = await prisma.dimension.upsert({ where: { nombre: d.nombre }, update: { descripcion: d.descripcion }, create: d });
    dimensiones[d.nombre] = c.id_dimension;
  }

  const tiposDef = [
    { nombre: 'Formación', descripcion: 'Actividades formativas complementarias.' },
    { nombre: 'Jornada de Sensibilización', descripcion: 'Jornadas de sensibilización institucional.' },
    { nombre: 'Taller', descripcion: 'Talleres prácticos.' },
    { nombre: 'Competencia', descripcion: 'Competiciones internas.' },
    { nombre: 'Campaña', descripcion: 'Campañas institucionales.' },
    { nombre: 'Encuentro', descripcion: 'Encuentros y ferias.' },
  ];
  const tipos: Record<string, number> = {};
  for (const t of tiposDef) {
    const c = await prisma.tipoActividad.upsert({ where: { nombre: t.nombre }, update: { descripcion: t.descripcion }, create: t });
    tipos[t.nombre] = c.id_tipo_actividad;
  }

  const coordinacionesDef = [
    { nombre: 'Coordinación de Programas Técnicos', descripcion: 'Programas técnicos de la regional.' },
    { nombre: 'Coordinación de Programas Tecnológicos', descripcion: 'Programas tecnológicos de la regional.' },
    { nombre: 'Coordinación de Programas Complementarios', descripcion: 'Formación complementaria.' },
  ];
  const coordinaciones: Record<string, number> = {};
  for (const c of coordinacionesDef) {
    const creada = await prisma.coordinacion.upsert({ where: { nombre: c.nombre }, update: { descripcion: c.descripcion }, create: c });
    coordinaciones[c.nombre] = creada.id_coordinacion;
  }

  const nivelesDef = [
    { nombre: 'Técnico', descripcion: 'Formación técnica.' },
    { nombre: 'Tecnólogo', descripcion: 'Formación tecnológica.' },
    { nombre: 'Complementaria', descripcion: 'Formación complementaria.' },
  ];
  const niveles: Record<string, number> = {};
  for (const n of nivelesDef) {
    const c = await prisma.nivelFormacion.upsert({ where: { nombre: n.nombre }, update: {}, create: n });
    niveles[n.nombre] = c.id_nivel_formacion;
  }

  const centrosDef = [
    { codigo_centro: 'CEDOQ228', nombre: 'Centro de Gestión y Desarrollo Tecnológico', ubicacion: 'Regional Quindío' },
    { codigo_centro: 'CEDOQ229', nombre: 'Centro de Comercio y Servicios', ubicacion: 'Regional Quindío' },
    { codigo_centro: 'CEDOQ230', nombre: 'Centro de Formación en Diseño y Manufactura', ubicacion: 'Regional Quindío' },
  ];
  const centros: Record<string, number> = {};
  for (const c of centrosDef) {
    const existente = await prisma.centroFormacion.findFirst({ where: { codigo_centro: c.codigo_centro } });
    centros[c.codigo_centro] = existente
      ? existente.id_centro_formacion
      : (await prisma.centroFormacion.create({ data: c })).id_centro_formacion;
  }

  // ---------- Programas, fichas y aprendices ----------
  const programasDef = [
    { codigo_programa: '2345671', nombre: 'Técnico en Programación de Software', nivel: 'Técnico', coordinacion: coordinacionesDef[0].nombre },
    { codigo_programa: '2256784', nombre: 'Técnico en Gestión Administrativa', nivel: 'Técnico', coordinacion: coordinacionesDef[0].nombre },
    { codigo_programa: '2280978', nombre: 'Tecnología en Gestión de Redes de Datos', nivel: 'Tecnólogo', coordinacion: coordinacionesDef[1].nombre },
    { codigo_programa: '1356789', nombre: 'Tecnología en Análisis de Datos', nivel: 'Tecnólogo', coordinacion: coordinacionesDef[1].nombre },
    { codigo_programa: '1123456', nombre: 'Complementaria en Coaching Ontológico', nivel: 'Complementaria', coordinacion: coordinacionesDef[2].nombre },
    { codigo_programa: '1987654', nombre: 'Complementaria en Formación de Formadores', nivel: 'Complementaria', coordinacion: coordinacionesDef[2].nombre },
  ];
  const programas: Record<string, number> = {};
  for (const p of programasDef) {
    const existente = await prisma.programaFormacion.findFirst({ where: { codigo_programa: p.codigo_programa } });
    programas[p.codigo_programa] = existente
      ? existente.id_programa_formacion
      : (
          await prisma.programaFormacion.create({
            data: { codigo_programa: p.codigo_programa, nombre: p.nombre, estado: 'Activo' },
          })
        ).id_programa_formacion;
  }

  const fichasDef = [
    { numero_ficha: '2845001', modalidad: 'Presencial', jornada: 'Mañana', matriculados: 30, programa: '2345671', centro: 'CEDOQ228' },
    { numero_ficha: '2845002', modalidad: 'Presencial', jornada: 'Tarde', matriculados: 28, programa: '2345671', centro: 'CEDOQ228' },
    { numero_ficha: '2845003', modalidad: 'Presencial', jornada: 'Mañana', matriculados: 25, programa: '2256784', centro: 'CEDOQ229' },
    { numero_ficha: '2845004', modalidad: 'Mixta', jornada: 'Noche', matriculados: 32, programa: '2256784', centro: 'CEDOQ229' },
    { numero_ficha: '2845005', modalidad: 'Presencial', jornada: 'Mañana', matriculados: 24, programa: '2280978', centro: 'CEDOQ230' },
    { numero_ficha: '2845006', modalidad: 'Virtual', jornada: 'Tarde', matriculados: 30, programa: '2280978', centro: 'CEDOQ230' },
    { numero_ficha: '2845007', modalidad: 'Presencial', jornada: 'Mañana', matriculados: 26, programa: '1356789', centro: 'CEDOQ228' },
    { numero_ficha: '2845008', modalidad: 'Mixta', jornada: 'Tarde', matriculados: 22, programa: '1356789', centro: 'CEDOQ229' },
    { numero_ficha: '2845009', modalidad: 'Virtual', jornada: 'Noche', matriculados: 20, programa: '1123456', centro: 'CEDOQ230' },
    { numero_ficha: '2845010', modalidad: 'Virtual', jornada: 'Mañana', matriculados: 18, programa: '1123456', centro: 'CEDOQ228' },
    { numero_ficha: '2845011', modalidad: 'Presencial', jornada: 'Tarde', matriculados: 21, programa: '1987654', centro: 'CEDOQ229' },
    { numero_ficha: '2845012', modalidad: 'Presencial', jornada: 'Noche', matriculados: 23, programa: '1987654', centro: 'CEDOQ230' },
  ];
  const fichas: number[] = [];
  for (const f of fichasDef) {
    const programa = programasDef.find((p) => p.codigo_programa === f.programa)!;
    const existente = await prisma.ficha.findUnique({ where: { numero_ficha: f.numero_ficha } });
    const datos = {
      modalidad_formacion: f.modalidad,
      jornada_formacion: f.jornada,
      estado: 'Activa',
      id_coordinacion: coordinaciones[programa.coordinacion],
      id_programa_formacion: programas[f.programa],
      id_nivel_formacion: niveles[programa.nivel],
      id_centro_formacion: centros[f.centro],
    };
    const creada = existente
      ? await prisma.ficha.update({ where: { id_ficha: existente.id_ficha }, data: datos })
      : await prisma.ficha.create({ data: { numero_ficha: f.numero_ficha, ...datos } });
    fichas.push(creada.id_ficha);
  }

  const tipoDocCC =
    (await prisma.tipoDocumento.findFirst({ where: { codigo: 'CC' } })) ??
    (await prisma.tipoDocumento.create({ data: { codigo: 'CC', nombre: 'Cédula de Ciudadanía' } }));
  const tipoDocTI =
    (await prisma.tipoDocumento.findFirst({ where: { codigo: 'TI' } })) ??
    (await prisma.tipoDocumento.create({ data: { codigo: 'TI', nombre: 'Tarjeta de Identidad' } }));
  const generoM =
    (await prisma.genero.findUnique({ where: { nombre: 'Masculino' } })) ??
    (await prisma.genero.create({ data: { nombre: 'Masculino' } }));
  const generoF =
    (await prisma.genero.findUnique({ where: { nombre: 'Femenino' } })) ??
    (await prisma.genero.create({ data: { nombre: 'Femenino' } }));

  // Aprendices sintéticos por ficha (aprendices activos = matriculados de la ficha).
  const aprendicesPorFicha: Record<number, number[]> = {};
  let consecutivo = 1;
  for (let i = 0; i < fichasDef.length; i++) {
    const id_ficha = fichas[i];
    aprendicesPorFicha[id_ficha] = [];
    const existentes = await prisma.aprendiz.count({ where: { id_ficha } });
    if (existentes >= fichasDef[i].matriculados) {
      const lista = await prisma.aprendiz.findMany({ where: { id_ficha }, select: { id_aprendiz: true }, orderBy: { id_aprendiz: 'asc' } });
      aprendicesPorFicha[id_ficha] = lista.map((a) => a.id_aprendiz);
      continue;
    }
    for (let n = existentes; n < fichasDef[i].matriculados; n++) {
      const documento = `10${String(100000 + consecutivo)}`;
      consecutivo += 1;
      const creado = await prisma.aprendiz.create({
        data: {
          id_ficha,
          id_tipo_documento: n % 5 === 0 ? tipoDocTI.id_tipo_documento : tipoDocCC.id_tipo_documento,
          id_genero: n % 2 === 0 ? generoF.id_genero : generoM.id_genero,
          numero_documento: documento,
          nombre: `Aprendiz ${fichasDef[i].numero_ficha}-${String(n + 1).padStart(2, '0')}`,
          correo_electronico: null,
          telefono: null,
          estado: 'Activo',
        },
      });
      aprendicesPorFicha[id_ficha].push(creado.id_aprendiz);
    }
  }

  // ---------- Actividades y asistencia ----------
  const actividadesDef: Array<{
    nombre: string;
    objetivo: string;
    lugar: string;
    descripcion?: string;
    fecha: string;
    dimension: string;
    tipo: string;
    estado?: 'Activa' | 'Anulada';
    asistencia: Array<[number, number]>; // [índiceFicha, cantidadAsistentes]
  }> = [
    { nombre: 'Jornada de Salud Mental y Bienestar', objetivo: 'Promover el autocuidado y la salud mental.', lugar: 'Auditorio Centro CEDOQ228', descripcion: 'Jornada con psicólogos y talleres de autocuidado.', fecha: '2025-05-12', dimension: 'Social', tipo: 'Jornada de Sensibilización', asistencia: [[0, 25], [1, 20]] },
    { nombre: 'Torneo Interfichas de Fútbol', objetivo: 'Fomentar la actividad física y el trabajo en equipo.', lugar: 'Cancha deportiva institucional', fecha: '2025-05-30', dimension: 'Deportiva', tipo: 'Competencia', asistencia: [[2, 24], [3, 30]] },
    { nombre: 'Cine Foro Ambiental', objetivo: 'Sensibilizar sobre el cuidado del medio ambiente.', lugar: 'Sala de proyecciones', fecha: '2025-06-10', dimension: 'Ambiental', tipo: 'Jornada de Sensibilización', asistencia: [[4, 22], [5, 28]] },
    { nombre: 'Feria de Emprendimiento SENA', objetivo: 'Fortalecer competencias emprendedoras.', lugar: 'Plaza central', fecha: '2025-08-14', dimension: 'Económica', tipo: 'Encuentro', asistencia: [[6, 20], [7, 21], [8, 18]] },
    { nombre: 'Festival Cultural SENA', objetivo: 'Visibilizar talentos artísticos.', lugar: 'Teatro al aire libre', fecha: '2025-08-28', dimension: 'Cultural', tipo: 'Encuentro', asistencia: [[9, 18], [10, 21], [11, 22]] },
    { nombre: 'Taller de Inclusión y Diversidad', objetivo: 'Promover ambientes formativos inclusivos.', lugar: 'Sala multiusos', fecha: '2025-09-11', dimension: 'Social', tipo: 'Taller', asistencia: [[0, 28], [2, 20]] },
    { nombre: 'Campaña de Reciclaje Institucional', objetivo: 'Reducir el impacto ambiental de la sede.', lugar: 'Puntos ecológicos del centro', fecha: '2025-10-09', dimension: 'Ambiental', tipo: 'Campaña', asistencia: [[1, 25], [3, 29]] },
    { nombre: 'Olimpiadas Deportivas SENA', objetivo: 'Integrar las fichas a través del deporte.', lugar: 'Complejo deportivo municipal', fecha: '2025-11-06', dimension: 'Deportiva', tipo: 'Competencia', asistencia: [[4, 23], [5, 30], [6, 22]] },
    { nombre: 'Concierto de Talento Aprendiz', objetivo: 'Reconocer expresiones culturales.', lugar: 'Auditorio central', fecha: '2025-11-27', dimension: 'Cultural', tipo: 'Encuentro', asistencia: [[7, 20], [8, 17]] },
    { nombre: 'Proyecto Granja Sostenible', objetivo: 'Aprender prácticas agrícolas sostenibles.', lugar: 'Granja formativa', fecha: '2026-02-12', dimension: 'Ambiental', tipo: 'Formación', asistencia: [[9, 16], [10, 19]] },
    { nombre: 'Encuentro de Líderes de Ficha', objetivo: 'Fortalecer liderazgo y representación.', lugar: 'Sala de juntas', fecha: '2026-02-26', dimension: 'Social', tipo: 'Encuentro', asistencia: [[11, 21], [0, 27]] },
    { nombre: 'Taller de Educación Financiera', objetivo: 'Desarrollar gestión económica personal.', lugar: 'Aula 302', fecha: '2026-03-19', dimension: 'Económica', tipo: 'Taller', asistencia: [[1, 26], [2, 24]] },
    { nombre: 'Recreación y Juegos Tradicionales', objetivo: 'Recuperar la lúdica tradicional.', lugar: 'Zona recreativa', fecha: '2026-04-16', dimension: 'Recreativa', tipo: 'Taller', asistencia: [[3, 30], [4, 22]] },
    { nombre: 'Feria Tecnológica SENA', objetivo: 'Mostrar proyectos tecnológicos.', lugar: 'Laboratorio de innovación', fecha: '2026-05-14', dimension: 'Recreativa', tipo: 'Formación', asistencia: [[5, 28], [6, 21], [7, 20]] },
    { nombre: 'Jornada de Bienestar Integral', objetivo: 'Atención integral en salud, cultura y deporte.', lugar: 'Bloque de bienestar', fecha: '2026-06-04', dimension: 'Social', tipo: 'Jornada de Sensibilización', asistencia: [[8, 18], [9, 19], [10, 20]] },
    { nombre: 'Encuentro Regional de Aprendices', objetivo: 'Integrar fichas de todos los programas.', lugar: 'Plaza mayor regional', fecha: '2026-09-17', dimension: 'Social', tipo: 'Encuentro', asistencia: [[11, 22], [0, 29]] },
    { nombre: 'Campaña Cultural Anulada (Demo RN-06)', objetivo: 'Actividad anulada para validar exclusión en cálculos.', lugar: 'Auditorio', fecha: '2026-05-20', dimension: 'Cultural', tipo: 'Campaña', estado: 'Anulada', asistencia: [[1, 20]] },
    { nombre: 'Maratón Anulada (Demo RN-06)', objetivo: 'Actividad anulada para validar exclusión en cálculos.', lugar: 'Circuito deportivo', fecha: '2026-08-13', dimension: 'Deportiva', tipo: 'Competencia', estado: 'Anulada', asistencia: [[4, 20]] },
  ];

  const nombresExistentes = new Set((await prisma.actividad.findMany({ select: { nombre: true } })).map((a) => a.nombre));
  for (const a of actividadesDef) {
    if (nombresExistentes.has(a.nombre)) continue;
    const fecha = new Date(`${a.fecha}T00:00:00.000Z`);
    const creada = await prisma.actividad.create({
      data: {
        nombre: a.nombre,
        objetivo: a.objetivo,
        lugar: a.lugar,
        descripcion: a.descripcion ?? null,
        fecha_actividad: fecha,
        estado: a.estado ?? 'Activa',
        id_dimension: dimensiones[a.dimension],
        id_tipo_actividad: tipos[a.tipo],
        id_usuario: usuarios['Profesional'],
      },
    });
    for (const [indiceFicha, cantidad] of a.asistencia) {
      const id_ficha = fichas[indiceFicha];
      const candidatos = (aprendicesPorFicha[id_ficha] ?? []).slice(0, cantidad);
      for (const id_aprendiz of candidatos) {
        const ya = await prisma.asistenciaActividad.findFirst({ where: { id_actividad: creada.id_actividad, id_aprendiz } });
        if (!ya) {
          await prisma.asistenciaActividad.create({
            data: { id_actividad: creada.id_actividad, id_aprendiz, estado_asistencia: 'Asistió' },
          });
        }
      }
    }
    await prisma.historial.create({
      data: {
        accion: 'CREAR',
        entidad_afectada: 'actividad',
        id_registro_afectado: creada.id_actividad,
        id_usuario: usuarios['Administrador'],
        descripcion: `Actividad creada por seed: ${a.nombre}`,
        valores_anteriores: null,
        valores_nuevos: JSON.stringify({ nombre: a.nombre, fecha_actividad: a.fecha, estado: a.estado ?? 'Activa' }),
      },
    });
  }

  const conteos = {
    roles: await prisma.rol.count(),
    usuarios: await prisma.usuario.count(),
    dimensiones: await prisma.dimension.count(),
    tipos: await prisma.tipoActividad.count(),
    coordinaciones: await prisma.coordinacion.count(),
    niveles: await prisma.nivelFormacion.count(),
    centros: await prisma.centroFormacion.count(),
    programas: await prisma.programaFormacion.count(),
    fichas: await prisma.ficha.count(),
    aprendices: await prisma.aprendiz.count(),
    actividades: await prisma.actividad.count(),
    asistencias: await prisma.asistenciaActividad.count(),
    historial: await prisma.historial.count(),
  };
  console.log('Seed SITBI (MySQL) completado:', conteos);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
