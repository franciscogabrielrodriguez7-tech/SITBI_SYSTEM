import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Activity, GraduationCap, Percent, PieChart, Sigma, TrendingUp, Users, Layers } from 'lucide-react';
import { sitbiApi } from '../api/client';
import type { Catalogos, Indicadores } from '../api/types';
import { FiltroSelect, TarjetaKpi, Tabla, Alerta } from '../components/ui';

export function DashboardPage() {
  const [catalogos, setCatalogos] = useState<Catalogos | null>(null);
  const [indicadores, setIndicadores] = useState<Indicadores | null>(null);
  const [anio, setAnio] = useState('');
  const [trimestre, setTrimestre] = useState('');
  const [idDimension, setIdDimension] = useState('');
  const [idCoordinacion, setIdCoordinacion] = useState('');
  const [idPrograma, setIdPrograma] = useState('');
  const [idTipo, setIdTipo] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    sitbiApi
      .catalogos()
      .then(setCatalogos)
      .catch(() => setError('No fue posible cargar los catálogos.'));
  }, []);

  const cargar = useCallback(async () => {
    try {
      setError('');
      const datos = await sitbiApi.indicadores({
        anio: anio === '' ? '' : Number(anio),
        trimestre: trimestre === '' ? '' : Number(trimestre),
        id_dimension: idDimension === '' ? '' : Number(idDimension),
        id_coordinacion: idCoordinacion === '' ? '' : Number(idCoordinacion),
        id_programa: idPrograma === '' ? '' : Number(idPrograma),
        id_tipo_actividad: idTipo === '' ? '' : Number(idTipo),
      });
      setIndicadores(datos);
    } catch {
      setError('No fue posible calcular los indicadores.');
    }
  }, [anio, trimestre, idDimension, idCoordinacion, idPrograma, idTipo]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  const anios = useMemo(() => {
    const conjunto = new Set<number>(catalogos?.periodos.map((p) => p.anio) ?? []);
    return Array.from(conjunto).sort().map((a) => ({ valor: a, texto: String(a) }));
  }, [catalogos]);

  const datosDimension = useMemo(
    () =>
      (indicadores?.participacionPorDimension ?? []).map((d) => ({
        nombre: d.nombre,
        Actividades: d.actividades,
        Aprendices: d.aprendices,
      })),
    [indicadores],
  );

  const datosEvolucion = useMemo(
    () =>
      (indicadores?.evolucionTrimestral ?? []).map((t) => ({
        periodo: `${t.anio}-T${t.numero}`,
        Actividades: t.actividades,
        Aprendices: t.aprendices,
      })),
    [indicadores],
  );

  const datosCoordinacion = useMemo(
    () =>
      (indicadores?.coberturaPorCoordinacion ?? []).map((c) => ({
        nombre: c.nombre.replace('Coordinación de ', '').replace('Programas ', ''),
        Impactados: c.impactados,
        Matriculados: c.matriculados,
        Cobertura: c.porcentajeCobertura ?? 0,
      })),
    [indicadores],
  );

  const dimensionLider = indicadores?.participacionPorDimension[0];
  const coordinacionLider = indicadores?.coberturaPorCoordinacion[0];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-sena-azul">Dashboard analítico e histórico</h1>
        <p className="text-sm text-slate-600">
          Indicadores de gestión del bienestar al aprendiz.
          {indicadores?.periodo
            ? ` Periodo de referencia: ${indicadores.periodo.anio} — Trimestre ${indicadores.periodo.numero}.`
            : ' Sin actividades activas para los filtros seleccionados.'}
        </p>
      </div>

      <div className="tarjeta flex flex-wrap gap-3 p-4">
        <FiltroSelect etiqueta="Año" valor={anio} onChange={setAnio} opciones={anios} />
        <FiltroSelect
          etiqueta="Trimestre"
          valor={trimestre}
          onChange={setTrimestre}
          opciones={[
            { valor: 1, texto: 'T1 (Ene-Mar)' },
            { valor: 2, texto: 'T2 (Abr-Jun)' },
            { valor: 3, texto: 'T3 (Jul-Sep)' },
            { valor: 4, texto: 'T4 (Oct-Dic)' },
          ]}
        />
        <FiltroSelect
          etiqueta="Dimensión"
          valor={idDimension}
          onChange={setIdDimension}
          opciones={(catalogos?.dimensiones ?? []).map((d) => ({ valor: d.id_dimension, texto: d.nombre }))}
        />
        <FiltroSelect
          etiqueta="Coordinación"
          valor={idCoordinacion}
          onChange={setIdCoordinacion}
          opciones={(catalogos?.coordinaciones ?? []).map((c) => ({ valor: c.id_coordinacion, texto: c.nombre }))}
        />
        <FiltroSelect
          etiqueta="Programa"
          valor={idPrograma}
          onChange={setIdPrograma}
          opciones={(catalogos?.programas ?? []).map((p) => ({ valor: p.id_programa_formacion, texto: p.nombre }))}
        />
        <FiltroSelect
          etiqueta="Tipo de actividad"
          valor={idTipo}
          onChange={setIdTipo}
          opciones={(catalogos?.tiposActividad ?? []).map((t) => ({ valor: t.id_tipo_actividad, texto: t.nombre }))}
        />
      </div>

      {error ? <Alerta tipo="error" mensaje={error} /> : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <TarjetaKpi
          titulo="1. Total de actividades"
          valor={String(indicadores?.kpis.totalActividades ?? 0)}
          subtitulo="Actividades activas en el periodo"
          variacion={indicadores?.variaciones.actividades.variacion ?? null}
          icono={<Activity size={20} className="text-sena" aria-hidden />}
        />
        <TarjetaKpi
          titulo="2. Aprendices impactados"
          valor={String(indicadores?.kpis.totalAprendices ?? 0)}
          subtitulo="Suma de coberturas del periodo"
          variacion={indicadores?.variaciones.aprendices.variacion ?? null}
          icono={<Users size={20} className="text-sena" aria-hidden />}
        />
        <TarjetaKpi
          titulo="3. Fichas impactadas"
          valor={String(indicadores?.kpis.totalFichas ?? 0)}
          subtitulo="Fichas distintas con participación"
          variacion={indicadores?.variaciones.fichas.variacion ?? null}
          icono={<GraduationCap size={20} className="text-sena" aria-hidden />}
        />
        <TarjetaKpi
          titulo="4. Porcentaje de cobertura"
          valor={indicadores?.kpis.porcentajeCobertura !== null && indicadores?.kpis.porcentajeCobertura !== undefined ? `${indicadores.kpis.porcentajeCobertura}%` : 'N/A'}
          subtitulo="Impactados / matriculados de fichas impactadas"
          variacion={indicadores?.variaciones.cobertura.variacion ?? null}
          icono={<Percent size={20} className="text-sena" aria-hidden />}
        />
        <TarjetaKpi
          titulo="5. Participación por dimensión"
          valor={dimensionLider ? `${dimensionLider.porcentajeAprendices}%` : 'N/A'}
          subtitulo={dimensionLider ? `Dimensión líder: ${dimensionLider.nombre}` : 'Sin datos'}
          icono={<Layers size={20} className="text-sena" aria-hidden />}
        />
        <TarjetaKpi
          titulo="6. Promedio aprendices/actividad"
          valor={indicadores?.kpis.promedioAprendicesPorActividad !== null && indicadores?.kpis.promedioAprendicesPorActividad !== undefined ? String(indicadores.kpis.promedioAprendicesPorActividad) : 'N/A'}
          subtitulo="Impactados / actividades"
          icono={<Sigma size={20} className="text-sena" aria-hidden />}
        />
        <TarjetaKpi
          titulo="7. Variación trimestral"
          valor={
            indicadores?.variaciones.aprendices.variacion !== null && indicadores?.variaciones.aprendices.variacion !== undefined
              ? `${indicadores.variaciones.aprendices.variacion >= 0 ? '+' : ''}${indicadores.variaciones.aprendices.variacion.toFixed(2)}%`
              : 'N/A'
          }
          subtitulo="Aprendices impactados vs. trimestre anterior"
          icono={<TrendingUp size={20} className="text-sena" aria-hidden />}
        />
        <TarjetaKpi
          titulo="8. Cobertura por coordinación"
          valor={coordinacionLider && coordinacionLider.porcentajeCobertura !== null ? `${coordinacionLider.porcentajeCobertura}%` : 'N/A'}
          subtitulo={coordinacionLider ? `Coordinación líder: ${coordinacionLider.nombre}` : 'Sin datos'}
          icono={<PieChart size={20} className="text-sena" aria-hidden />}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <div className="tarjeta p-4">
          <h2 className="mb-3 font-semibold text-sena-azul">Actividades y aprendices por dimensión</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={datosDimension}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="nombre" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="Actividades" fill="#39A900" />
              <Bar dataKey="Aprendices" fill="#00324D" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="tarjeta p-4">
          <h2 className="mb-3 font-semibold text-sena-azul">Evolución comparativa por trimestre</h2>
          <ResponsiveContainer width="100%" height={300}>
            <ComposedChart data={datosEvolucion}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="periodo" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="Actividades" fill="#39A900" />
              <Line type="monotone" dataKey="Aprendices" stroke="#00324D" strokeWidth={2} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        <div className="tarjeta p-4 xl:col-span-2">
          <h2 className="mb-3 font-semibold text-sena-azul">Cobertura por coordinación (%)</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={datosCoordinacion}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="nombre" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} unit="%" />
              <Tooltip />
              <Legend />
              <Bar dataKey="Impactados" fill="#39A900" />
              <Bar dataKey="Matriculados" fill="#00324D" />
              <Line type="monotone" dataKey="Cobertura" stroke="#F59E0B" strokeWidth={2} unit="%" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="tarjeta p-4">
        <h2 className="mb-3 font-semibold text-sena-azul">Ranking Top 10 actividades con mayor impacto</h2>
        <Tabla
          filas={indicadores?.top10Actividades ?? []}
          keyId={(fila) => fila.id_actividad}
          vacio="No hay actividades activas en el periodo."
          columnas={[
            { encabezado: '#', render: (_f) => '' },
            { encabezado: 'Actividad', render: (f) => <span className="font-medium">{f.nombre}</span> },
            { encabezado: 'Dimensión', render: (f) => f.dimension },
            { encabezado: 'Tipo', render: (f) => f.tipo },
            { encabezado: 'Fecha', render: (f) => f.fecha.slice(0, 10) },
            { encabezado: 'Fichas', render: (f) => String(f.fichas) },
            { encabezado: 'Aprendices', render: (f) => <span className="font-semibold text-sena-oscuro">{f.aprendices}</span> },
          ]}
        />
      </div>
    </div>
  );
}
