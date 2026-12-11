import { useCallback, useEffect, useMemo, useState } from 'react';
import { FileDown, FileSpreadsheet, FileText } from 'lucide-react';
import { sitbiApi } from '../api/client';
import type { Catalogos, Informe, ResumenInforme } from '../api/types';
import { Alerta, Tabla } from '../components/ui';

function descargarBlob(blob: Blob, nombre: string) {
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombre;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  URL.revokeObjectURL(url);
}

export function InformesPage() {
  const [catalogos, setCatalogos] = useState<Catalogos | null>(null);
  const [anio, setAnio] = useState('');
  const [numero, setNumero] = useState('');
  const [resumen, setResumen] = useState<ResumenInforme | null>(null);
  const [informes, setInformes] = useState<Informe[]>([]);
  const [error, setError] = useState('');
  const [generando, setGenerando] = useState<'PDF' | 'XLSX' | null>(null);

  useEffect(() => {
    sitbiApi
      .catalogos()
      .then((c) => {
        setCatalogos(c);
        const ultimo = c.periodos[c.periodos.length - 1];
        if (ultimo) {
          setAnio(String(ultimo.anio));
          setNumero(String(ultimo.numero));
        }
      })
      .catch(() => setError('No fue posible cargar los periodos.'));
    void sitbiApi
      .informes()
      .then(setInformes)
      .catch(() => setError('No fue posible cargar el historial de informes.'));
  }, []);

  const cargarVistaPrevia = useCallback(async () => {
    if (!anio || !numero) return;
    try {
      setError('');
      const datos = await sitbiApi.vistaPreviaInforme(Number(anio), Number(numero));
      setResumen(datos);
    } catch {
      setError('No fue posible obtener la vista previa del informe.');
    }
  }, [anio, numero]);

  useEffect(() => {
    void cargarVistaPrevia();
  }, [cargarVistaPrevia]);

  async function generar(formato: 'PDF' | 'XLSX') {
    if (!anio || !numero) return;
    setGenerando(formato);
    try {
      const informe = await sitbiApi.generarInforme(Number(anio), Number(numero), formato);
      const blob = await sitbiApi.descargarInforme(informe.id_informe);
      descargarBlob(blob, `Informe_SITBI_${anio}_T${numero}.${formato === 'PDF' ? 'pdf' : 'xlsx'}`);
      setInformes(await sitbiApi.informes());
      await cargarVistaPrevia();
    } catch {
      setError('No fue posible generar el informe.');
    } finally {
      setGenerando(null);
    }
  }

  async function descargar(id: number, formato: string, a: string, n: string) {
    try {
      const blob = await sitbiApi.descargarInforme(id);
      descargarBlob(blob, `Informe_SITBI_${a}_T${n}.${formato === 'PDF' ? 'pdf' : 'xlsx'}`);
    } catch {
      setError('No fue posible descargar el informe.');
    }
  }

  const anios = useMemo(() => {
    const conjunto = new Set<number>(catalogos?.periodos.map((p) => p.anio) ?? []);
    return Array.from(conjunto).sort();
  }, [catalogos]);

  const numerosDisponibles = useMemo(
    () => (catalogos?.periodos ?? []).filter((p) => String(p.anio) === anio).map((p) => p.numero),
    [catalogos, anio],
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-sena-azul">Informes trimestrales automáticos</h1>
        <p className="text-sm text-slate-600">Vista previa consolidada, generación en PDF/Excel e historial descargable.</p>
      </div>

      <div className="tarjeta flex flex-wrap items-end gap-3 p-4">
        <label className="block min-w-40">
          <span className="etiqueta-campo">Año</span>
          <select className="campo" value={anio} onChange={(e) => setAnio(e.target.value)} aria-label="Año del informe">
            <option value="">Seleccione…</option>
            {anios.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </label>
        <label className="block min-w-40">
          <span className="etiqueta-campo">Trimestre</span>
          <select className="campo" value={numero} onChange={(e) => setNumero(e.target.value)} aria-label="Trimestre del informe">
            <option value="">Seleccione…</option>
            {numerosDisponibles.map((n) => (
              <option key={n} value={n}>
                T{n}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className="btn-primario"
          disabled={!anio || !numero || generando !== null}
          onClick={() => void generar('PDF')}
        >
          <FileText size={16} aria-hidden /> {generando === 'PDF' ? 'Generando…' : 'Generar PDF'}
        </button>
        <button
          type="button"
          className="btn-secundario"
          disabled={!anio || !numero || generando !== null}
          onClick={() => void generar('XLSX')}
        >
          <FileSpreadsheet size={16} aria-hidden /> {generando === 'XLSX' ? 'Generando…' : 'Generar Excel (.xlsx)'}
        </button>
      </div>

      {error ? <Alerta tipo="error" mensaje={error} /> : null}

      {resumen ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            <div className="tarjeta p-4">
              <p className="text-xs font-semibold uppercase text-slate-500">Actividades activas</p>
              <p className="text-2xl font-bold text-sena-azul">{resumen.kpis.totalActividades}</p>
            </div>
            <div className="tarjeta p-4">
              <p className="text-xs font-semibold uppercase text-slate-500">Aprendices impactados</p>
              <p className="text-2xl font-bold text-sena-azul">{resumen.kpis.totalAprendices}</p>
            </div>
            <div className="tarjeta p-4">
              <p className="text-xs font-semibold uppercase text-slate-500">Fichas impactadas</p>
              <p className="text-2xl font-bold text-sena-azul">{resumen.kpis.totalFichas}</p>
            </div>
            <div className="tarjeta p-4">
              <p className="text-xs font-semibold uppercase text-slate-500">Cobertura</p>
              <p className="text-2xl font-bold text-sena-azul">
                {resumen.kpis.porcentajeCobertura !== null ? `${resumen.kpis.porcentajeCobertura}%` : 'N/A'}
              </p>
            </div>
            <div className="tarjeta p-4">
              <p className="text-xs font-semibold uppercase text-slate-500">Promedio aprendices</p>
              <p className="text-2xl font-bold text-sena-azul">
                {resumen.kpis.promedioAprendicesPorActividad !== null ? resumen.kpis.promedioAprendicesPorActividad : 'N/A'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <div className="tarjeta p-4">
              <h2 className="mb-3 font-semibold text-sena-azul">Consolidado por dimensión</h2>
              <Tabla
                filas={resumen.porDimension}
                keyId={(_f, i) => i}
                vacio="Sin actividades activas en el trimestre."
                columnas={[
                  { encabezado: 'Dimensión', render: (f) => f.nombre },
                  { encabezado: 'Actividades', render: (f) => String(f.actividades) },
                  { encabezado: 'Aprendices', render: (f) => String(f.aprendices) },
                  { encabezado: '% participación', render: (f) => `${f.porcentajeAprendices}%` },
                ]}
              />
            </div>
            <div className="tarjeta p-4">
              <h2 className="mb-3 font-semibold text-sena-azul">Cobertura por coordinación</h2>
              <Tabla
                filas={resumen.porCoordinacion}
                keyId={(_f, i) => i}
                vacio="Sin asistencias registradas en el trimestre."
                columnas={[
                  { encabezado: 'Coordinación', render: (f) => f.nombre },
                  { encabezado: 'Impactados', render: (f) => String(f.impactados) },
                  { encabezado: 'Matriculados', render: (f) => String(f.matriculados) },
                  { encabezado: '% cobertura', render: (f) => (f.porcentajeCobertura !== null ? `${f.porcentajeCobertura}%` : 'N/A') },
                ]}
              />
            </div>
          </div>

          <div className="tarjeta p-4">
            <h2 className="mb-3 font-semibold text-sena-azul">Detalle de actividades del trimestre</h2>
            <Tabla
              filas={resumen.actividades}
              keyId={(f) => f.id_actividad}
              vacio="Sin actividades activas en el trimestre."
              columnas={[
                { encabezado: 'Actividad', render: (f) => <span className="font-medium">{f.nombre}</span> },
                { encabezado: 'Dimensión', render: (f) => f.dimension },
                { encabezado: 'Tipo', render: (f) => f.tipo },
                { encabezado: 'Fecha', render: (f) => f.fecha },
                { encabezado: 'Fichas', render: (f) => String(f.fichas) },
                { encabezado: 'Aprendices', render: (f) => String(f.aprendices) },
              ]}
            />
          </div>
        </div>
      ) : null}

      <div className="tarjeta p-4">
        <h2 className="mb-3 font-semibold text-sena-azul">Historial de informes generados</h2>
        <Tabla<Informe>
          filas={informes}
          keyId={(f) => f.id_informe}
          vacio="Aún no se han generado informes."
          columnas={[
            { encabezado: 'Generado', render: (f) => new Date(f.fecha_generacion).toLocaleString('es-CO') },
            { encabezado: 'Periodo', render: (f) => `${f.anio} — T${f.numero}` },
            { encabezado: 'Formato', render: (f) => f.formato },
            { encabezado: 'Actividades', render: (f) => String(f.total_actividades) },
            { encabezado: 'Aprendices', render: (f) => String(f.total_aprendices) },
            { encabezado: 'Fichas', render: (f) => String(f.total_fichas) },
            {
              encabezado: 'Generado por',
              render: (f) => (f.usuario ? `${f.usuario.nombre} ${f.usuario.apellido}` : '—'),
            },
            {
              encabezado: 'Descargar',
              render: (f) => (
                <button
                  type="button"
                  className="inline-flex items-center gap-1 rounded-md bg-sena/10 px-2 py-1 text-xs font-semibold text-sena-oscuro hover:bg-sena/20"
                  onClick={() => void descargar(f.id_informe, f.formato, String(f.anio), String(f.numero))}
                  aria-label={`Descargar informe ${f.id_informe}`}
                >
                  <FileDown size={14} aria-hidden /> Descargar
                </button>
              ),
            },
          ]}
        />
      </div>
    </div>
  );
}
