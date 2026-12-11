import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { sitbiApi } from '../api/client';
import type { Catalogos } from '../api/types';
import { Alerta, Modal, Tabla } from '../components/ui';

type TipoCampo = 'texto' | 'numero' | 'select';
type OpcionesSelect = 'coordinaciones' | 'programas' | 'nivelesFormacion' | 'centrosFormacion' | 'fichas' | 'tiposDocumento' | 'generos';

interface CampoRecurso {
  nombre: string;
  etiqueta: string;
  tipo: TipoCampo;
  opciones?: OpcionesSelect;
}

interface Recurso {
  pestana: string;
  ruta: string;
  clave: string;
  campos: CampoRecurso[];
  columnas: Array<{ encabezado: string; campo: string | ((fila: Record<string, unknown>) => string) }>;
}

const RECURSOS: Recurso[] = [
  {
    pestana: 'Dimensiones',
    ruta: '/dimensiones',
    clave: 'id_dimension',
    campos: [
      { nombre: 'nombre', etiqueta: 'Nombre', tipo: 'texto' },
      { nombre: 'descripcion', etiqueta: 'Descripción', tipo: 'texto' },
    ],
    columnas: [
      { encabezado: 'Nombre', campo: 'nombre' },
      { encabezado: 'Descripción', campo: 'descripcion' },
    ],
  },
  {
    pestana: 'Tipos de actividad',
    ruta: '/tipos-actividad',
    clave: 'id_tipo_actividad',
    campos: [
      { nombre: 'nombre', etiqueta: 'Nombre', tipo: 'texto' },
      { nombre: 'descripcion', etiqueta: 'Descripción', tipo: 'texto' },
    ],
    columnas: [
      { encabezado: 'Nombre', campo: 'nombre' },
      { encabezado: 'Descripción', campo: 'descripcion' },
    ],
  },
  {
    pestana: 'Coordinaciones',
    ruta: '/coordinaciones',
    clave: 'id_coordinacion',
    campos: [
      { nombre: 'nombre', etiqueta: 'Nombre', tipo: 'texto' },
      { nombre: 'descripcion', etiqueta: 'Descripción', tipo: 'texto' },
    ],
    columnas: [
      { encabezado: 'Nombre', campo: 'nombre' },
      { encabezado: 'Descripción', campo: 'descripcion' },
    ],
  },
  {
    pestana: 'Niveles de formación',
    ruta: '/niveles-formacion',
    clave: 'id_nivel_formacion',
    campos: [
      { nombre: 'nombre', etiqueta: 'Nombre', tipo: 'texto' },
      { nombre: 'descripcion', etiqueta: 'Descripción', tipo: 'texto' },
    ],
    columnas: [
      { encabezado: 'Nombre', campo: 'nombre' },
      { encabezado: 'Descripción', campo: 'descripcion' },
    ],
  },
  {
    pestana: 'Centros de formación',
    ruta: '/centros-formacion',
    clave: 'id_centro_formacion',
    campos: [
      { nombre: 'codigo_centro', etiqueta: 'Código del centro', tipo: 'texto' },
      { nombre: 'nombre', etiqueta: 'Nombre', tipo: 'texto' },
      { nombre: 'ubicacion', etiqueta: 'Ubicación', tipo: 'texto' },
    ],
    columnas: [
      { encabezado: 'Código', campo: 'codigo_centro' },
      { encabezado: 'Nombre', campo: 'nombre' },
      { encabezado: 'Ubicación', campo: 'ubicacion' },
    ],
  },
  {
    pestana: 'Programas',
    ruta: '/programas',
    clave: 'id_programa_formacion',
    campos: [
      { nombre: 'codigo_programa', etiqueta: 'Código del programa', tipo: 'texto' },
      { nombre: 'nombre', etiqueta: 'Nombre', tipo: 'texto' },
      { nombre: 'estado', etiqueta: 'Estado (Activo/Inactivo)', tipo: 'texto' },
    ],
    columnas: [
      { encabezado: 'Código', campo: 'codigo_programa' },
      { encabezado: 'Nombre', campo: 'nombre' },
      { encabezado: 'Estado', campo: 'estado' },
    ],
  },
  {
    pestana: 'Tipos de documento',
    ruta: '/tipos-documento',
    clave: 'id_tipo_documento',
    campos: [
      { nombre: 'codigo', etiqueta: 'Código', tipo: 'texto' },
      { nombre: 'nombre', etiqueta: 'Nombre', tipo: 'texto' },
    ],
    columnas: [
      { encabezado: 'Código', campo: 'codigo' },
      { encabezado: 'Nombre', campo: 'nombre' },
    ],
  },
  {
    pestana: 'Géneros',
    ruta: '/generos',
    clave: 'id_genero',
    campos: [{ nombre: 'nombre', etiqueta: 'Nombre', tipo: 'texto' }],
    columnas: [{ encabezado: 'Nombre', campo: 'nombre' }],
  },
  {
    pestana: 'Fichas',
    ruta: '/fichas',
    clave: 'id_ficha',
    campos: [
      { nombre: 'numero_ficha', etiqueta: 'Número de ficha', tipo: 'texto' },
      { nombre: 'modalidad_formacion', etiqueta: 'Modalidad', tipo: 'texto' },
      { nombre: 'jornada_formacion', etiqueta: 'Jornada', tipo: 'texto' },
      { nombre: 'id_coordinacion', etiqueta: 'Coordinación', tipo: 'select', opciones: 'coordinaciones' },
      { nombre: 'id_programa_formacion', etiqueta: 'Programa', tipo: 'select', opciones: 'programas' },
      { nombre: 'id_nivel_formacion', etiqueta: 'Nivel', tipo: 'select', opciones: 'nivelesFormacion' },
      { nombre: 'id_centro_formacion', etiqueta: 'Centro', tipo: 'select', opciones: 'centrosFormacion' },
    ],
    columnas: [
      { encabezado: 'Número', campo: 'numero_ficha' },
      { encabezado: 'Modalidad', campo: 'modalidad_formacion' },
      { encabezado: 'Jornada', campo: 'jornada_formacion' },
      { encabezado: 'Coordinación', campo: (f) => String((f.coordinacion as { nombre?: string } | undefined)?.nombre ?? '—') },
      { encabezado: 'Programa', campo: (f) => String((f.programa as { nombre?: string } | undefined)?.nombre ?? '—') },
      { encabezado: 'Nivel', campo: (f) => String((f.nivelFormacion as { nombre?: string } | undefined)?.nombre ?? '—') },
      { encabezado: 'Centro', campo: (f) => String((f.centroFormacion as { nombre?: string } | undefined)?.nombre ?? '—') },
    ],
  },
  {
    pestana: 'Aprendices',
    ruta: '/aprendices',
    clave: 'id_aprendiz',
    campos: [
      { nombre: 'numero_documento', etiqueta: 'Número de documento', tipo: 'texto' },
      { nombre: 'nombre', etiqueta: 'Nombre', tipo: 'texto' },
      { nombre: 'id_ficha', etiqueta: 'Ficha', tipo: 'select', opciones: 'fichas' },
      { nombre: 'id_tipo_documento', etiqueta: 'Tipo de documento', tipo: 'select', opciones: 'tiposDocumento' },
      { nombre: 'id_genero', etiqueta: 'Género', tipo: 'select', opciones: 'generos' },
      { nombre: 'correo_electronico', etiqueta: 'Correo electrónico', tipo: 'texto' },
      { nombre: 'telefono', etiqueta: 'Teléfono', tipo: 'texto' },
    ],
    columnas: [
      { encabezado: 'Documento', campo: (f) => `${String(f.numero_documento)}` },
      { encabezado: 'Nombre', campo: 'nombre' },
      { encabezado: 'Ficha', campo: (f) => String((f.ficha as { numero_ficha?: string } | undefined)?.numero_ficha ?? '—') },
      { encabezado: 'Tipo documento', campo: (f) => String((f.tipoDocumento as { nombre?: string } | undefined)?.nombre ?? '—') },
      { encabezado: 'Género', campo: (f) => String((f.genero as { nombre?: string } | undefined)?.nombre ?? '—') },
      { encabezado: 'Estado', campo: 'estado' },
    ],
  },
];

export function CatalogosPage() {
  const [pestana, setPestana] = useState(0);
  const [catalogos, setCatalogos] = useState<Catalogos | null>(null);
  const [registros, setRegistros] = useState<Array<Record<string, unknown>>>([]);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [editando, setEditando] = useState<Record<string, unknown> | null>(null);
  const [valores, setValores] = useState<Record<string, string>>({});
  const [error, setError] = useState('');

  const recurso = RECURSOS[pestana];

  const cargar = useCallback(async () => {
    try {
      setError('');
      const [lista, cat] = await Promise.all([sitbiApi.listarRecurso(recurso.ruta), sitbiApi.catalogos()]);
      setRegistros(lista);
      setCatalogos(cat);
    } catch {
      setError('No fue posible cargar el catálogo.');
    }
  }, [recurso]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  function opcionesDe(catalogos: Catalogos | null, tipo: OpcionesSelect | undefined): Array<{ valor: number; texto: string }> {
    if (!catalogos || !tipo) return [];
    switch (tipo) {
      case 'coordinaciones':
        return catalogos.coordinaciones.map((c) => ({ valor: c.id_coordinacion, texto: c.nombre }));
      case 'programas':
        return catalogos.programas.map((p) => ({ valor: p.id_programa_formacion, texto: `${p.codigo_programa} — ${p.nombre}` }));
      case 'nivelesFormacion':
        return catalogos.nivelesFormacion.map((n) => ({ valor: n.id_nivel_formacion, texto: n.nombre }));
      case 'centrosFormacion':
        return catalogos.centrosFormacion.map((c) => ({ valor: c.id_centro_formacion, texto: `${c.codigo_centro} — ${c.nombre}` }));
      case 'fichas':
        return catalogos.fichas.map((f) => ({ valor: f.id_ficha, texto: `${f.numero_ficha} — ${f.programa?.nombre ?? ''}` }));
      case 'tiposDocumento':
        return catalogos.tiposDocumento.map((t) => ({ valor: t.id_tipo_documento, texto: t.nombre }));
      case 'generos':
        return catalogos.generos.map((g) => ({ valor: g.id_genero, texto: g.nombre }));
      default:
        return [];
    }
  }

  function abrirCreacion() {
    setEditando(null);
    const iniciales: Record<string, string> = {};
    recurso.campos.forEach((c) => {
      iniciales[c.nombre] = '';
    });
    setValores(iniciales);
    setModalAbierto(true);
  }

  function abrirEdicion(fila: Record<string, unknown>) {
    setEditando(fila);
    const iniciales: Record<string, string> = {};
    recurso.campos.forEach((c) => {
      const valor = fila[c.nombre];
      iniciales[c.nombre] = valor === null || valor === undefined ? '' : String(valor);
    });
    setValores(iniciales);
    setModalAbierto(true);
  }

  async function guardar() {
    try {
      const cuerpo: Record<string, unknown> = {};
      recurso.campos.forEach((c) => {
        const valor = valores[c.nombre];
        if (valor === undefined || valor === '') return;
        cuerpo[c.nombre] = c.tipo === 'numero' || c.tipo === 'select' ? Number(valor) : valor;
      });
      if (editando) {
        await sitbiApi.actualizarRecurso(recurso.ruta, Number(editando[recurso.clave]), cuerpo);
      } else {
        await sitbiApi.crearRecurso(recurso.ruta, cuerpo);
      }
      setModalAbierto(false);
      await cargar();
    } catch (e) {
      const mensaje = (e as { response?: { data?: { mensaje?: string } } })?.response?.data?.mensaje;
      setError(mensaje ?? 'No fue posible guardar el registro.');
    }
  }

  async function eliminar(fila: Record<string, unknown>) {
    try {
      await sitbiApi.eliminarRecurso(recurso.ruta, Number(fila[recurso.clave]));
      await cargar();
    } catch (e) {
      const mensaje = (e as { response?: { data?: { mensaje?: string } } })?.response?.data?.mensaje;
      setError(mensaje ?? 'No fue posible eliminar el registro (posible ON DELETE RESTRICT).');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-sena-azul">Catálogos maestros</h1>
          <p className="text-sm text-slate-600">
            CRUD de dimensiones, tipos de actividad, coordinaciones, niveles, centros, programas, tipos de documento, géneros, fichas y aprendices.
          </p>
        </div>
        <button type="button" className="btn-primario" onClick={abrirCreacion}>
          <Plus size={16} aria-hidden /> Nuevo registro
        </button>
      </div>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Catálogos">
        {RECURSOS.map((r, i) => (
          <button
            key={r.pestana}
            type="button"
            role="tab"
            aria-selected={i === pestana}
            onClick={() => setPestana(i)}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold ${
              i === pestana ? 'bg-sena text-white' : 'bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            {r.pestana}
          </button>
        ))}
      </div>

      {error ? <Alerta tipo="error" mensaje={error} /> : null}

      <div className="tarjeta p-4">
        <Tabla<Record<string, unknown>>
          filas={registros}
          keyId={(fila) => Number(fila[recurso.clave])}
          vacio="Sin registros en este catálogo."
          columnas={[
            ...recurso.columnas.map((c) => ({
              encabezado: c.encabezado,
              render: (fila: Record<string, unknown>) =>
                typeof c.campo === 'function' ? c.campo(fila) : String(fila[c.campo] ?? '—'),
            })),
            {
              encabezado: 'Acciones',
              render: (fila) => (
                <div className="flex gap-2">
                  <button
                    type="button"
                    className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                    onClick={() => abrirEdicion(fila)}
                    aria-label="Editar registro"
                  >
                    <Pencil size={14} aria-hidden /> Editar
                  </button>
                  <button
                    type="button"
                    className="inline-flex items-center gap-1 rounded-md bg-red-50 px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-100"
                    onClick={() => void eliminar(fila)}
                    aria-label="Eliminar registro"
                  >
                    <Trash2 size={14} aria-hidden /> Eliminar
                  </button>
                </div>
              ),
            },
          ]}
        />
      </div>

      <Modal titulo={`${editando ? 'Editar' : 'Nuevo'} — ${recurso.pestana}`} abierto={modalAbierto} onCerrar={() => setModalAbierto(false)}>
        <div className="space-y-4">
          {recurso.campos.map((campo) => (
            <label key={campo.nombre} className="block">
              <span className="etiqueta-campo">{campo.etiqueta}</span>
              {campo.tipo === 'select' ? (
                <select
                  className="campo"
                  value={valores[campo.nombre] ?? ''}
                  onChange={(e) => setValores({ ...valores, [campo.nombre]: e.target.value })}
                >
                  <option value="">Seleccione…</option>
                  {opcionesDe(catalogos, campo.opciones).map((o) => (
                    <option key={o.valor} value={o.valor}>
                      {o.texto}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  className="campo"
                  type={campo.tipo === 'numero' ? 'number' : 'text'}
                  value={valores[campo.nombre] ?? ''}
                  onChange={(e) => setValores({ ...valores, [campo.nombre]: e.target.value })}
                />
              )}
            </label>
          ))}
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-secundario" onClick={() => setModalAbierto(false)}>
              Cancelar
            </button>
            <button type="button" className="btn-primario" onClick={() => void guardar()}>
              Guardar
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
