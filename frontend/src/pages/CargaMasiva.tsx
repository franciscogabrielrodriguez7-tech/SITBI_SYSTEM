import { useState } from 'react';
import { UploadCloud } from 'lucide-react';
import { sitbiApi } from '../api/client';
import type { ResultadoCarga } from '../api/types';
import { Alerta } from '../components/ui';

type TipoCarga = 'programas' | 'fichas' | 'aprendices';

const PLANTILLAS: Record<TipoCarga, string> = {
  programas: 'Columnas esperadas: codigo_programa, nombre, estado',
  fichas: 'Columnas esperadas: numero_ficha, modalidad_formacion, jornada_formacion, codigo_programa, nivel, centro, coordinacion',
  aprendices: 'Columnas esperadas: numero_documento, nombre, numero_ficha, tipo_documento, genero, correo_electronico, telefono',
};

export function CargaMasivaPage() {
  const [tipo, setTipo] = useState<TipoCarga>('programas');
  const [archivo, setArchivo] = useState<File | null>(null);
  const [resultado, setResultado] = useState<ResultadoCarga | null>(null);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  async function subir() {
    if (!archivo) return;
    setCargando(true);
    setError('');
    setResultado(null);
    try {
      const respuesta = await sitbiApi.cargarArchivo(tipo, archivo);
      setResultado(respuesta);
    } catch (e) {
      const mensaje = (e as { response?: { data?: { mensaje?: string } } })?.response?.data?.mensaje;
      setError(mensaje ?? 'No fue posible procesar el archivo.');
    } finally {
      setCargando(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-sena-azul">Carga masiva de catálogos</h1>
        <p className="text-sm text-slate-600">
          Importación de programas, fichas y aprendices desde archivos .xlsx o .csv con validación de duplicados.
        </p>
      </div>

      <div className="tarjeta space-y-4 p-6">
        <label className="block max-w-md">
          <span className="etiqueta-campo">Tipo de importación</span>
          <select className="campo" value={tipo} onChange={(e) => setTipo(e.target.value as TipoCarga)}>
            <option value="programas">Programas de formación</option>
            <option value="fichas">Fichas</option>
            <option value="aprendices">Aprendices</option>
          </select>
        </label>
        <p className="text-xs text-slate-500">{PLANTILLAS[tipo]}</p>
        <label className="block max-w-md">
          <span className="etiqueta-campo">Archivo (.xlsx o .csv)</span>
          <input
            className="campo"
            type="file"
            accept=".xlsx,.csv"
            onChange={(e) => setArchivo(e.target.files?.[0] ?? null)}
            aria-label="Seleccionar archivo para carga masiva"
          />
        </label>
        <button type="button" className="btn-primario" disabled={!archivo || cargando} onClick={() => void subir()}>
          <UploadCloud size={16} aria-hidden /> {cargando ? 'Procesando…' : 'Cargar archivo'}
        </button>
      </div>

      {error ? <Alerta tipo="error" mensaje={error} /> : null}

      {resultado ? (
        <div className="space-y-4">
          <Alerta
            tipo="exito"
            mensaje={`Proceso finalizado: ${resultado.procesados} filas procesadas, ${resultado.creados} registros creados, ${resultado.duplicados.length} duplicados, ${resultado.errores.length} errores.`}
          />
          {resultado.duplicados.length ? (
            <div className="tarjeta p-4">
              <h2 className="mb-2 font-semibold text-sena-azul">Duplicados detectados</h2>
              <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">
                {resultado.duplicados.map((d, i) => (
                  <li key={`${d}-${i}`}>{d}</li>
                ))}
              </ul>
            </div>
          ) : null}
          {resultado.errores.length ? (
            <div className="tarjeta p-4">
              <h2 className="mb-2 font-semibold text-red-700">Errores de validación</h2>
              <ul className="list-disc space-y-1 pl-5 text-sm text-red-700">
                {resultado.errores.map((d, i) => (
                  <li key={`${d}-${i}`}>{d}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
