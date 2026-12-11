import axios from 'axios';
import type {
  Actividad,
  Asistencia,
  Catalogos,
  Indicadores,
  Informe,
  RegistroHistorial,
  ResumenInforme,
  ResultadoCarga,
  Rol,
  UsuarioLista,
  UsuarioSesion,
} from './types';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:8000/api/v1',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('sitbi_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export interface FiltrosIndicadores {
  anio?: number | '';
  trimestre?: number | '';
  id_dimension?: number | '';
  id_coordinacion?: number | '';
  id_programa?: number | '';
  id_tipo_actividad?: number | '';
}

function limpiar(filtros: Record<string, unknown>): Record<string, unknown> {
  const salida: Record<string, unknown> = {};
  Object.entries(filtros).forEach(([clave, valor]) => {
    if (valor !== '' && valor !== undefined && valor !== null) salida[clave] = valor;
  });
  return salida;
}

export const sitbiApi = {
  // Autenticación
  async login(correo_electronico: string, contrasena: string): Promise<{ token: string; usuario: UsuarioSesion }> {
    const { data } = await api.post('/auth/login', { correo_electronico, contrasena });
    return data;
  },

  // Catálogos
  async catalogos(): Promise<Catalogos> {
    const { data } = await api.get('/catalogos');
    return data;
  },
  async listarRecurso(ruta: string): Promise<Array<Record<string, unknown>>> {
    const { data } = await api.get(ruta);
    return data.datos ?? [];
  },
  async crearRecurso(ruta: string, cuerpo: Record<string, unknown>): Promise<Record<string, unknown>> {
    const { data } = await api.post(ruta, cuerpo);
    return data;
  },
  async actualizarRecurso(ruta: string, id: number, cuerpo: Record<string, unknown>): Promise<Record<string, unknown>> {
    const { data } = await api.put(`${ruta}/${id}`, cuerpo);
    return data;
  },
  async eliminarRecurso(ruta: string, id: number): Promise<void> {
    await api.delete(`${ruta}/${id}`);
  },

  // Actividades y asistencia
  async actividades(params?: Record<string, unknown>): Promise<Actividad[]> {
    const { data } = await api.get('/actividades', { params: params ? limpiar(params) : undefined });
    return data.actividades;
  },
  async crearActividad(cuerpo: Record<string, unknown>): Promise<Actividad> {
    const { data } = await api.post('/actividades', cuerpo);
    return data.actividad;
  },
  async actualizarActividad(id: number, cuerpo: Record<string, unknown>): Promise<Actividad> {
    const { data } = await api.put(`/actividades/${id}`, cuerpo);
    return data.actividad;
  },
  async anularActividad(id: number): Promise<void> {
    await api.patch(`/actividades/${id}/anular`);
  },
  async registrarAsistencia(
    idActividad: number,
    cuerpo: { id_aprendiz: number; estado_asistencia?: string },
  ): Promise<Asistencia> {
    const { data } = await api.post(`/actividades/${idActividad}/asistencia`, cuerpo);
    return data.asistencia;
  },
  async actualizarAsistencia(idAsistencia: number, estado_asistencia: string): Promise<Asistencia> {
    const { data } = await api.put(`/actividades/asistencia/${idAsistencia}`, { estado_asistencia });
    return data.asistencia;
  },
  async eliminarAsistencia(idAsistencia: number): Promise<void> {
    await api.delete(`/actividades/asistencia/${idAsistencia}`);
  },

  // Indicadores
  async indicadores(filtros: FiltrosIndicadores): Promise<Indicadores> {
    const { data } = await api.get('/indicadores', {
      params: limpiar(filtros as unknown as Record<string, unknown>),
    });
    return data;
  },

  // Informes por periodo (anio + trimestre derivado de la fecha, RN-DB-02)
  async vistaPreviaInforme(anio: number, numero: number): Promise<ResumenInforme> {
    const { data } = await api.get('/informes/vista-previa', { params: { anio, numero } });
    return data;
  },
  async generarInforme(anio: number, numero: number, formato: 'PDF' | 'XLSX'): Promise<Informe> {
    const { data } = await api.post('/informes/generar', { anio, numero, formato });
    return data.informe;
  },
  async informes(): Promise<Informe[]> {
    const { data } = await api.get('/informes');
    return data.informes;
  },
  async descargarInforme(id: number): Promise<Blob> {
    const { data } = await api.get(`/informes/${id}/descargar`, { responseType: 'blob' });
    return data;
  },

  // Usuarios y roles
  async usuarios(): Promise<UsuarioLista[]> {
    const { data } = await api.get('/usuarios');
    return data.usuarios;
  },
  async crearUsuario(cuerpo: Record<string, unknown>): Promise<void> {
    await api.post('/usuarios', cuerpo);
  },
  async actualizarUsuario(id: number, cuerpo: Record<string, unknown>): Promise<void> {
    await api.put(`/usuarios/${id}`, cuerpo);
  },
  async inactivarUsuario(id: number): Promise<void> {
    await api.delete(`/usuarios/${id}`);
  },
  async roles(): Promise<Rol[]> {
    const { data } = await api.get('/roles');
    return data.roles;
  },

  // Historial (trazabilidad RN-DB-06)
  async historial(): Promise<RegistroHistorial[]> {
    const { data } = await api.get('/historial');
    return data.registros;
  },

  // Carga masiva (programas, fichas y aprendices)
  async cargarArchivo(tipo: 'programas' | 'fichas' | 'aprendices', archivo: File): Promise<ResultadoCarga> {
    const formData = new FormData();
    formData.append('archivo', archivo);
    formData.append('tipo', tipo);
    const { data } = await api.post('/carga-masiva', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },
};
