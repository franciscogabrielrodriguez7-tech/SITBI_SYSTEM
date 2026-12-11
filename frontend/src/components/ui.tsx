import type { ReactNode } from 'react';
import { X } from 'lucide-react';

export function Modal({
  titulo,
  abierto,
  onCerrar,
  children,
  ancho = 'max-w-2xl',
}: {
  titulo: string;
  abierto: boolean;
  onCerrar: () => void;
  children: ReactNode;
  ancho?: string;
}) {
  if (!abierto) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/50 p-4 pt-10">
      <div className={`tarjeta w-full ${ancho}`}>
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 className="text-lg font-semibold text-sena-azul">{titulo}</h2>
          <button type="button" aria-label="Cerrar" onClick={onCerrar} className="rounded-lg p-1 text-slate-500 hover:bg-slate-100">
            <X size={20} />
          </button>
        </div>
        <div className="px-5 py-4">{children}</div>
      </div>
    </div>
  );
}

export function TarjetaKpi({
  titulo,
  valor,
  subtitulo,
  variacion,
  icono,
}: {
  titulo: string;
  valor: string;
  subtitulo?: string;
  variacion?: number | null;
  icono?: ReactNode;
}) {
  const colorVariacion =
    variacion === null || variacion === undefined ? 'text-slate-500' : variacion >= 0 ? 'text-sena' : 'text-red-600';
  const textoVariacion =
    variacion === null || variacion === undefined ? 'N/A' : `${variacion >= 0 ? '+' : ''}${variacion.toFixed(2)}% vs. T anterior`;
  return (
    <div className="tarjeta p-4">
      <div className="flex items-start justify-between">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{titulo}</p>
        {icono}
      </div>
      <p className="mt-2 text-3xl font-bold text-sena-azul">{valor}</p>
      {subtitulo ? <p className="mt-1 text-xs text-slate-500">{subtitulo}</p> : null}
      <p className={`mt-2 text-xs font-semibold ${colorVariacion}`}>{textoVariacion}</p>
    </div>
  );
}

export function BadgeEstado({ estado }: { estado: string }) {
  const activa = estado === 'Activa';
  return (
    <span
      className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${
        activa ? 'bg-green-100 text-sena-oscuro' : 'bg-slate-200 text-slate-600'
      }`}
    >
      {estado}
    </span>
  );
}

export function Tabla<T>({
  columnas,
  filas,
  keyId,
  vacio = 'Sin registros.',
}: {
  columnas: Array<{ encabezado: string; render: (fila: T) => ReactNode }>;
  filas: T[];
  keyId: (fila: T, indice: number) => number;
  vacio?: string;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full text-sm">
        <thead>
          <tr className="encabezado-tabla">
            {columnas.map((c) => (
              <th key={c.encabezado} className="px-3 py-2">
                {c.encabezado}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white">
          {filas.length === 0 ? (
            <tr>
              <td colSpan={columnas.length} className="px-3 py-4 text-center text-slate-500">
                {vacio}
              </td>
            </tr>
          ) : (
            filas.map((fila, indice) => (
              <tr key={keyId(fila, indice)} className="hover:bg-slate-50">
                {columnas.map((c) => (
                  <td key={c.encabezado} className="px-3 py-2 align-middle">
                    {c.render(fila)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export function FiltroSelect({
  etiqueta,
  valor,
  opciones,
  onChange,
}: {
  etiqueta: string;
  valor: string | number;
  opciones: Array<{ valor: string | number; texto: string }>;
  onChange: (valor: string) => void;
}) {
  return (
    <label className="block min-w-40 flex-1">
      <span className="etiqueta-campo">{etiqueta}</span>
      <select className="campo" value={valor} onChange={(e) => onChange(e.target.value)} aria-label={etiqueta}>
        <option value="">Todos</option>
        {opciones.map((o) => (
          <option key={o.valor} value={o.valor}>
            {o.texto}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Alerta({ tipo, mensaje }: { tipo: 'error' | 'exito' | 'info'; mensaje: string }) {
  const estilos =
    tipo === 'error'
      ? 'bg-red-50 border-red-300 text-red-700'
      : tipo === 'exito'
        ? 'bg-green-50 border-sena text-sena-oscuro'
        : 'bg-slate-50 border-slate-300 text-slate-700';
  return <div className={`rounded-lg border px-3 py-2 text-sm ${estilos}`}>{mensaje}</div>;
}
