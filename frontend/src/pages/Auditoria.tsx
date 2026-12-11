import { useEffect, useState } from 'react';
import { sitbiApi } from '../api/client';
import type { RegistroHistorial } from '../api/types';
import { Alerta, FiltroSelect, Tabla } from '../components/ui';

const COLOR_ACCION: Record<string, string> = {
  CREAR: 'bg-green-100 text-sena-oscuro',
  ACTUALIZAR: 'bg-blue-100 text-sena-azul',
  ANULAR: 'bg-amber-100 text-amber-700',
  ELIMINAR: 'bg-red-100 text-red-700',
};

export function AuditoriaPage() {
  const [registros, setRegistros] = useState<RegistroHistorial[]>([]);
  const [accion, setAccion] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    sitbiApi
      .historial()
      .then(setRegistros)
      .catch(() => setError('No fue posible cargar el historial de auditoría.'));
  }, []);

  const filtrados = accion ? registros.filter((r) => r.accion === accion) : registros;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-sena-azul">Auditoría del sistema (historial)</h1>
        <p className="text-sm text-slate-600">
          Trazabilidad de creaciones, ediciones, anulaciones y eliminaciones con valores anteriores y nuevos (RN-DB-06).
        </p>
      </div>

      <div className="tarjeta max-w-xs p-4">
        <FiltroSelect
          etiqueta="Acción"
          valor={accion}
          onChange={setAccion}
          opciones={[
            { valor: 'CREAR', texto: 'Crear' },
            { valor: 'ACTUALIZAR', texto: 'Actualizar' },
            { valor: 'ANULAR', texto: 'Anular' },
            { valor: 'ELIMINAR', texto: 'Eliminar' },
          ]}
        />
      </div>

      {error ? <Alerta tipo="error" mensaje={error} /> : null}

      <div className="tarjeta p-4">
        <Tabla<RegistroHistorial>
          filas={filtrados}
          keyId={(r) => r.id_historial}
          vacio="Sin registros de auditoría."
          columnas={[
            { encabezado: 'Fecha evento', render: (r) => new Date(r.fecha_evento).toLocaleString('es-CO') },
            {
              encabezado: 'Acción',
              render: (r) => (
                <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${COLOR_ACCION[r.accion] ?? 'bg-slate-100'}`}>
                  {r.accion}
                </span>
              ),
            },
            { encabezado: 'Entidad afectada', render: (r) => r.entidad_afectada },
            { encabezado: 'Registro', render: (r) => String(r.id_registro_afectado) },
            { encabezado: 'Descripción', render: (r) => r.descripcion ?? '—' },
            {
              encabezado: 'Usuario',
              render: (r) => (r.usuario ? `${r.usuario.nombre} ${r.usuario.apellido}` : `#${r.id_usuario}`),
            },
          ]}
        />
      </div>
    </div>
  );
}
