export interface UsuarioSesion {
  id_usuario: number;
  nombre: string;
  apellido: string;
  correo_electronico: string;
  rol: string;
}

export interface Rol {
  id_rol: number;
  nombre: string;
  descripcion: string | null;
}

export interface UsuarioLista extends UsuarioSesion {
  estado: string;
  id_rol: number;
}

export interface Dimension {
  id_dimension: number;
  nombre: string;
  descripcion: string | null;
}

export interface TipoActividad {
  id_tipo_actividad: number;
  nombre: string;
  descripcion: string | null;
}

export interface Coordinacion {
  id_coordinacion: number;
  nombre: string;
  descripcion: string | null;
}

export interface NivelFormacion {
  id_nivel_formacion: number;
  nombre: string;
  descripcion: string | null;
}

export interface CentroFormacion {
  id_centro_formacion: number;
  codigo_centro: string;
  nombre: string;
  ubicacion: string | null;
}

export interface TipoDocumento {
  id_tipo_documento: number;
  codigo: string;
  nombre: string;
}

export interface Genero {
  id_genero: number;
  nombre: string;
}

export interface Programa {
  id_programa_formacion: number;
  codigo_programa: string;
  nombre: string;
  estado: string;
}

export interface Ficha {
  id_ficha: number;
  numero_ficha: string;
  modalidad_formacion: string;
  jornada_formacion: string;
  estado: string;
  id_coordinacion: number;
  id_programa_formacion: number;
  id_nivel_formacion: number;
  id_centro_formacion: number;
  coordinacion?: Coordinacion;
  programa?: Programa;
  nivelFormacion?: NivelFormacion;
  centroFormacion?: CentroFormacion;
}

export interface Aprendiz {
  id_aprendiz: number;
  id_ficha: number;
  id_tipo_documento: number;
  id_genero: number;
  numero_documento: string;
  nombre: string;
  correo_electronico: string | null;
  telefono: string | null;
  estado: string;
  ficha?: Ficha;
  tipoDocumento?: TipoDocumento;
  genero?: Genero;
}

export interface Periodo {
  anio: number;
  numero: number;
}

export interface Asistencia {
  id_asistencia: number;
  id_actividad: number;
  id_aprendiz: number;
  fecha_registro: string;
  estado_asistencia: string;
  aprendiz?: Aprendiz;
}

export interface Actividad {
  id_actividad: number;
  nombre: string;
  objetivo: string;
  lugar: string;
  descripcion: string | null;
  fecha_actividad: string;
  estado: string;
  id_dimension: number;
  id_tipo_actividad: number;
  id_usuario: number;
  dimension?: Dimension;
  tipoActividad?: TipoActividad;
  asistencias?: Asistencia[];
  totalAprendices?: number;
  totalFichas?: number;
  periodo?: Periodo;
}

export interface Catalogos {
  dimensiones: Dimension[];
  tiposActividad: TipoActividad[];
  coordinaciones: Coordinacion[];
  programas: Programa[];
  fichas: Ficha[];
  nivelesFormacion: NivelFormacion[];
  centrosFormacion: CentroFormacion[];
  tiposDocumento: TipoDocumento[];
  generos: Genero[];
  aprendices: Aprendiz[];
  periodos: Periodo[];
}

export interface Variacion {
  actual: number | null;
  anterior: number | null;
  variacion: number | null;
}

export interface Indicadores {
  periodo: Periodo | null;
  kpis: {
    totalActividades: number;
    totalAprendices: number;
    totalFichas: number;
    porcentajeCobertura: number | null;
    promedioAprendicesPorActividad: number | null;
  };
  variaciones: {
    actividades: Variacion;
    aprendices: Variacion;
    fichas: Variacion;
    cobertura: Variacion;
  };
  participacionPorDimension: Array<{
    nombre: string;
    actividades: number;
    aprendices: number;
    porcentajeActividades: number;
    porcentajeAprendices: number;
  }>;
  coberturaPorCoordinacion: Array<{
    nombre: string;
    impactados: number;
    matriculados: number;
    porcentajeCobertura: number | null;
  }>;
  evolucionTrimestral: Array<{
    anio: number;
    numero: number;
    actividades: number;
    aprendices: number;
  }>;
  top10Actividades: Array<{
    id_actividad: number;
    nombre: string;
    dimension: string;
    tipo: string;
    fecha: string;
    fichas: number;
    aprendices: number;
  }>;
}

export interface ResumenInforme {
  periodo: {
    anio: number;
    numero: number;
    fecha_inicio: string;
    fecha_fin: string;
  };
  kpis: {
    totalActividades: number;
    totalAprendices: number;
    totalFichas: number;
    porcentajeCobertura: number | null;
    promedioAprendicesPorActividad: number | null;
  };
  porDimension: Array<{ nombre: string; actividades: number; aprendices: number; porcentajeAprendices: number }>;
  porCoordinacion: Array<{
    nombre: string;
    impactados: number;
    matriculados: number;
    porcentajeCobertura: number | null;
  }>;
  actividades: Array<{
    id_actividad: number;
    nombre: string;
    dimension: string;
    tipo: string;
    fecha: string;
    fichas: number;
    aprendices: number;
  }>;
}

export interface Informe {
  id_informe: number;
  fecha_generacion: string;
  formato: string;
  total_actividades: number;
  total_aprendices: number;
  total_fichas: number;
  ruta_archivo: string | null;
  anio: number;
  numero: number;
  id_usuario: number;
  usuario?: { nombre: string; apellido: string };
}

export interface RegistroHistorial {
  id_historial: number;
  accion: string;
  entidad_afectada: string;
  id_registro_afectado: number;
  descripcion: string | null;
  fecha_evento: string;
  valores_anteriores: string | null;
  valores_nuevos: string | null;
  id_usuario: number;
  usuario?: { nombre: string; apellido: string; correo_electronico: string };
}

export interface ResultadoCarga {
  tipo: string;
  procesados: number;
  creados: number;
  duplicados: string[];
  errores: string[];
}
