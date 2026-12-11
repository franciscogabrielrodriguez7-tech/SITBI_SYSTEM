import { useCallback, useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Pencil, Ban, Users2, Search } from 'lucide-react';
import { sitbiApi } from '../api/client';
import type { Actividad, Aprendiz, Asistencia, Catalogos } from '../api/types';
import { useAuth } from '../context/AuthContext';
import { Alerta, BadgeEstado, FiltroSelect, Modal, Tabla } from '../components/ui';

const esquemaActividad = z.object({
  nombre: z.string().min(3, 'El nombre debe tener al menos 3 caracteres'),
  objetivo: z.string().min(3, 'Describa el objetivo de la actividad'),
  lugar: z.string().min(3, 'Indique el lugar de la actividad'),
  descripcion: z.string().optional(),
  fecha: z.string().min(10, 'Seleccione la fecha de la actividad'),
  id_dimension: z.coerce.number().int().positive('Seleccione la dimensión'),
  id_tipo_actividad: z.coerce.number().int().positive('Seleccione el tipo de actividad'),
});

type FormularioActividad = z.infer<typeof esquemaActividad>;

export function ActividadesPage() {
  const { usuario } = useAuth();
  const puedeEscribir = usuario?.rol === 'Administrador' || usuario?.rol === 'Profesional';
  const puedeAnular = puedeEscribir || usuario?.rol === 'Coordinador';

  const [actividades, setActividades] = useState<Actividad[]>([]);
  const [catalogos, setCatalogos] = useState<Catalogos | null>(null);
  const [busqueda, setBusqueda] = useState('');
  const [estado, setEstado] = useState('');
  const [idDimension, setIdDimension] = useState('');
  const [idTipo, setIdTipo] = useState('');
  const [anio, setAnio] = useState('');
  const [trimestre, setTrimestre] = useState('');
  const [error, setError] = useState('');

  const [modalAbierto, setModalAbierto] = useState(false);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [actividadAsistencia, setActividadAsistencia] = useState<Actividad | null>(null);
  const [fichaFiltro, setFichaFiltro] = useState('');
  const [confirmarAnular, setConfirmarAnular] = useState<Actividad | null>(null);
  const [errorAsistencia, setErrorAsistencia] = useState('');
  const [estadoAsistencia, setEstadoAsistencia] = useState('Asistió');

  const form = useForm<FormularioActividad>({ resolver: zodResolver(esquemaActividad) });

  const cargarActividades = useCallback(async () => {
    try {
      setError('');
      const datos = await sitbiApi.actividades({
        q: busqueda,
        estado: estado || undefined,
        anio: anio || undefined,
        trimestre: trimestre || undefined,
        id_dimension: idDimension || undefined,
        id_tipo_actividad: idTipo || undefined,
      });
      setActividades(datos);
    } catch {
      setError('No fue posible cargar las actividades.');
    }
  }, [busqueda, estado, anio, trimestre, idDimension, idTipo]);

  useEffect(() => {
    void cargarActividades();
  }, [cargarActividades]);

  useEffect(() => {
    sitbiApi
      .catalogos()
      .then(setCatalogos)
      .catch(() => setError('No fue posible cargar los catálogos.'));
  }, []);

  const anios = useMemo(() => {
    const conjunto = new Set<number>(catalogos?.periodos.map((p) => p.anio) ?? []);
    return Array.from(conjunto).sort().map((a) => ({ valor: a, texto: String(a) }));
  }, [catalogos]);

  function abrirCreacion() {
    setEditandoId(null);
    form.reset({ nombre: '', objetivo: '', lugar: '', descripcion: '', fecha: '', id_dimension: 0, id_tipo_actividad: 0 });
    setModalAbierto(true);
  }

  function abrirEdicion(actividad: Actividad) {
    setEditandoId(actividad.id_actividad);
    form.reset({
      nombre: actividad.nombre,
      objetivo: actividad.objetivo,
      lugar: actividad.lugar,
      descripcion: actividad.descripcion ?? '',
      fecha: actividad.fecha_actividad.slice(0, 10),
      id_dimension: actividad.id_dimension,
      id_tipo_actividad: actividad.id_tipo_actividad,
    });
    setModalAbierto(true);
  }

  async function onSubmit(datos: FormularioActividad) {
    try {
      if (editandoId) {
        await sitbiApi.actualizarActividad(editandoId, datos);
      } else {
        await sitbiApi.crearActividad(datos);
      }
      setModalAbierto(false);
      await cargarActividades();
    } catch {
      setError('No fue posible guardar la actividad.');
    }
  }

  async function anular() {
    if (!confirmarAnular) return;
    try {
      await sitbiApi.anularActividad(confirmarAnular.id_actividad);
      setConfirmarAnular(null);
      await cargarActividades();
    } catch {
      setError('No fue posible anular la actividad.');
    }
  }

  async function refrescarTodo(idActividad: number) {
    const actualizadas = await sitbiApi.actividades({});
    setActividades(actualizadas);
    setActividadAsistencia(actualizadas.find((a) => a.id_actividad === idActividad) ?? null);
  }

  // ---- Gestor de asistencia individual por aprendiz (RN-DB-04, cupo RN-04) ----
  const fichas = catalogos?.fichas ?? [];
  const fichaActual = fichas.find((f) => String(f.id_ficha) === fichaFiltro);
  const aprendicesFicha: Aprendiz[] = useMemo(
    () => (catalogos?.aprendices ?? []).filter((ap) => String(ap.id_ficha) === fichaFiltro && ap.estado === 'Activo'),
    [catalogos, fichaFiltro],
  );
  const asistenciasActividad = (actividadAsistencia?.asistencias ?? []).filter(
    (s) => s.estado_asistencia === 'Asistió',
  );
  const activosFicha = aprendicesFicha.length;
  const asistentesFicha = asistenciasActividad.filter(
    (s) => String(s.aprendiz?.id_ficha ?? '') === fichaFiltro,
  ).length;
  const cupoCompleto = fichaFiltro !== '' && asistentesFicha >= activosFicha;

  function yaRegistrado(idAprendiz: number): boolean {
    return (actividadAsistencia?.asistencias ?? []).some((s) => s.id_aprendiz === idAprendiz);
  }

  async function agregarAsistencia(aprendiz: Aprendiz) {
    if (!actividadAsistencia) return;
    try {
      setErrorAsistencia('');
      await sitbiApi.registrarAsistencia(actividadAsistencia.id_actividad, {
        id_aprendiz: aprendiz.id_aprendiz,
        estado_asistencia: estadoAsistencia,
      });
      await refrescarTodo(actividadAsistencia.id_actividad);
    } catch (e) {
      const mensaje = (e as { response?: { data?: { mensaje?: string } } })?.response?.data?.mensaje;
      setErrorAsistencia(mensaje ?? 'No fue posible registrar la asistencia.');
    }
  }

  async function cambiarEstado(asistencia: Asistencia, nuevoEstado: string) {
    if (!actividadAsistencia) return;
    try {
      await sitbiApi.actualizarAsistencia(asistencia.id_asistencia, nuevoEstado);
      await refrescarTodo(actividadAsistencia.id_actividad);
    } catch (e) {
      const mensaje = (e as { response?: { data?: { mensaje?: string } } })?.response?.data?.mensaje;
      setErrorAsistencia(mensaje ?? 'No fue posible actualizar la asistencia.');
    }
  }

  async function quitarAsistencia(asistencia: Asistencia) {
    if (!actividadAsistencia) return;
    try {
      await sitbiApi.eliminarAsistencia(asistencia.id_asistencia);
      await refrescarTodo(actividadAsistencia.id_actividad);
    } catch {
      setErrorAsistencia('No fue posible eliminar la asistencia.');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-sena-azul">Actividades de bienestar</h1>
          <p className="text-sm text-slate-600">Registro, edición, anulación lógica y asistencia individual de aprendices por ficha.</p>
        </div>
        {puedeEscribir ? (
          <button type="button" className="btn-primario" onClick={abrirCreacion}>
            <Plus size={16} aria-hidden /> Nueva actividad
          </button>
        ) : null}
      </div>

      <div className="tarjeta flex flex-wrap items-end gap-3 p-4">
        <label className="block min-w-56 flex-1">
          <span className="etiqueta-campo">Buscar por nombre</span>
          <div className="relative">
            <Search size={16} className="absolute left-3 top-2.5 text-slate-400" aria-hidden />
            <input
              className="campo pl-9"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Escriba para filtrar…"
              aria-label="Buscar actividad por nombre"
            />
          </div>
        </label>
        <FiltroSelect
          etiqueta="Estado"
          valor={estado}
          onChange={setEstado}
          opciones={[
            { valor: 'Activa', texto: 'Activa' },
            { valor: 'Anulada', texto: 'Anulada' },
          ]}
        />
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
          etiqueta="Tipo"
          valor={idTipo}
          onChange={setIdTipo}
          opciones={(catalogos?.tiposActividad ?? []).map((t) => ({ valor: t.id_tipo_actividad, texto: t.nombre }))}
        />
      </div>

      {error ? <Alerta tipo="error" mensaje={error} /> : null}

      <div className="tarjeta p-4">
        <Tabla<Actividad>
          filas={actividades}
          keyId={(a) => a.id_actividad}
          vacio="No hay actividades para los filtros seleccionados."
          columnas={[
            { encabezado: 'Actividad', render: (a) => <span className="font-medium">{a.nombre}</span> },
            { encabezado: 'Dimensión', render: (a) => a.dimension?.nombre ?? '—' },
            { encabezado: 'Tipo', render: (a) => a.tipoActividad?.nombre ?? '—' },
            {
              encabezado: 'Fecha',
              render: (a) =>
                `${a.fecha_actividad.slice(0, 10)} (${a.periodo ? `${a.periodo.anio}-T${a.periodo.numero}` : '—'})`,
            },
            { encabezado: 'Lugar', render: (a) => a.lugar },
            { encabezado: 'Fichas', render: (a) => String(a.totalFichas ?? 0) },
            {
              encabezado: 'Aprendices',
              render: (a) => <span className="font-semibold text-sena-oscuro">{a.totalAprendices ?? 0}</span>,
            },
            { encabezado: 'Estado', render: (a) => <BadgeEstado estado={a.estado} /> },
            {
              encabezado: 'Acciones',
              render: (a) => (
                <div className="flex flex-wrap gap-2">
                  {puedeEscribir ? (
                    <button
                      type="button"
                      className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                      onClick={() => abrirEdicion(a)}
                      aria-label={`Editar ${a.nombre}`}
                    >
                      <Pencil size={14} aria-hidden /> Editar
                    </button>
                  ) : null}
                  {puedeEscribir ? (
                    <button
                      type="button"
                      className="inline-flex items-center gap-1 rounded-md bg-sena/10 px-2 py-1 text-xs font-semibold text-sena-oscuro hover:bg-sena/20"
                      onClick={() => {
                        setActividadAsistencia(a);
                        setFichaFiltro('');
                        setErrorAsistencia('');
                      }}
                      aria-label={`Gestionar asistencia de ${a.nombre}`}
                    >
                      <Users2 size={14} aria-hidden /> Asistencia
                    </button>
                  ) : null}
                  {puedeAnular && a.estado === 'Activa' ? (
                    <button
                      type="button"
                      className="inline-flex items-center gap-1 rounded-md bg-red-50 px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-100"
                      onClick={() => setConfirmarAnular(a)}
                      aria-label={`Anular ${a.nombre}`}
                    >
                      <Ban size={14} aria-hidden /> Anular
                    </button>
                  ) : null}
                </div>
              ),
            },
          ]}
        />
      </div>

      <Modal titulo={editandoId ? 'Editar actividad' : 'Nueva actividad'} abierto={modalAbierto} onCerrar={() => setModalAbierto(false)}>
        <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
          <label className="block">
            <span className="etiqueta-campo">Nombre de la actividad</span>
            <input className="campo" {...form.register('nombre')} />
            {form.formState.errors.nombre ? <p className="mt-1 text-xs text-red-600">{form.formState.errors.nombre.message}</p> : null}
          </label>
          <label className="block">
            <span className="etiqueta-campo">Objetivo</span>
            <textarea className="campo" rows={3} {...form.register('objetivo')} />
            {form.formState.errors.objetivo ? <p className="mt-1 text-xs text-red-600">{form.formState.errors.objetivo.message}</p> : null}
          </label>
          <label className="block">
            <span className="etiqueta-campo">Lugar</span>
            <input className="campo" {...form.register('lugar')} />
            {form.formState.errors.lugar ? <p className="mt-1 text-xs text-red-600">{form.formState.errors.lugar.message}</p> : null}
          </label>
          <label className="block">
            <span className="etiqueta-campo">Descripción (opcional)</span>
            <textarea className="campo" rows={2} {...form.register('descripcion')} />
          </label>
          <label className="block">
            <span className="etiqueta-campo">Fecha (el trimestre se deriva automáticamente)</span>
            <input className="campo" type="date" {...form.register('fecha')} />
            {form.formState.errors.fecha ? <p className="mt-1 text-xs text-red-600">{form.formState.errors.fecha.message}</p> : null}
          </label>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="etiqueta-campo">Dimensión</span>
              <select className="campo" {...form.register('id_dimension')}>
                <option value={0}>Seleccione…</option>
                {(catalogos?.dimensiones ?? []).map((d) => (
                  <option key={d.id_dimension} value={d.id_dimension}>
                    {d.nombre}
                  </option>
                ))}
              </select>
              {form.formState.errors.id_dimension ? (
                <p className="mt-1 text-xs text-red-600">{form.formState.errors.id_dimension.message}</p>
              ) : null}
            </label>
            <label className="block">
              <span className="etiqueta-campo">Tipo de actividad</span>
              <select className="campo" {...form.register('id_tipo_actividad')}>
                <option value={0}>Seleccione…</option>
                {(catalogos?.tiposActividad ?? []).map((t) => (
                  <option key={t.id_tipo_actividad} value={t.id_tipo_actividad}>
                    {t.nombre}
                  </option>
                ))}
              </select>
              {form.formState.errors.id_tipo_actividad ? (
                <p className="mt-1 text-xs text-red-600">{form.formState.errors.id_tipo_actividad.message}</p>
              ) : null}
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-secundario" onClick={() => setModalAbierto(false)}>
              Cancelar
            </button>
            <button type="submit" className="btn-primario">
              Guardar
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        titulo={`Asistencia de aprendices — ${actividadAsistencia?.nombre ?? ''}`}
        abierto={actividadAsistencia !== null}
        onCerrar={() => setActividadAsistencia(null)}
        ancho="max-w-4xl"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <label className="block sm:col-span-2">
              <span className="etiqueta-campo">Ficha (autocompleta programa y coordinación)</span>
              <select className="campo" value={fichaFiltro} onChange={(e) => setFichaFiltro(e.target.value)}>
                <option value="">Seleccione una ficha…</option>
                {fichas.map((f) => (
                  <option key={f.id_ficha} value={f.id_ficha}>
                    {f.numero_ficha} — {f.programa?.nombre ?? ''} ({f.coordinacion?.nombre ?? ''})
                  </option>
                ))}
              </select>
              {fichaActual ? (
                <p className="mt-1 text-xs text-slate-600">
                  Programa: {fichaActual.programa?.nombre ?? '—'} · Coordinación: {fichaActual.coordinacion?.nombre ?? '—'} · Jornada:{' '}
                  {fichaActual.jornada_formacion} · Modalidad: {fichaActual.modalidad_formacion}
                </p>
              ) : null}
            </label>
            <label className="block">
              <span className="etiqueta-campo">Estado a registrar</span>
              <select className="campo" value={estadoAsistencia} onChange={(e) => setEstadoAsistencia(e.target.value)}>
                <option value="Asistió">Asistió</option>
                <option value="No asistió">No asistió</option>
                <option value="Excusa">Excusa</option>
              </select>
            </label>
          </div>
          {cupoCompleto ? (
            <Alerta tipo="info" mensaje={`RN-04: la ficha ya registró asistencia de todos sus aprendices activos (${activosFicha}).`} />
          ) : null}
          {errorAsistencia ? <Alerta tipo="error" mensaje={errorAsistencia} /> : null}

          {fichaFiltro !== '' ? (
            <div className="tarjeta p-3">
              <p className="mb-2 text-xs font-semibold uppercase text-slate-500">
                Aprendices activos de la ficha ({asistentesFicha}/{activosFicha} con asistencia efectiva)
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {aprendicesFicha.map((ap) => {
                  const registrada = (actividadAsistencia?.asistencias ?? []).find((s) => s.id_aprendiz === ap.id_aprendiz);
                  return (
                    <div key={ap.id_aprendiz} className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-800">{ap.nombre}</p>
                        <p className="text-xs text-slate-500">
                          {ap.tipoDocumento?.codigo} {ap.numero_documento} · {ap.genero?.nombre}
                        </p>
                      </div>
                      {registrada ? (
                        <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-semibold text-sena-oscuro">
                          {registrada.estado_asistencia}
                        </span>
                      ) : (
                        <button
                          type="button"
                          className="rounded-md bg-sena/10 px-2 py-1 text-xs font-semibold text-sena-oscuro hover:bg-sena/20"
                          onClick={() => void agregarAsistencia(ap)}
                        >
                          Registrar
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}

          <Tabla
            filas={actividadAsistencia?.asistencias ?? []}
            keyId={(s) => s.id_asistencia}
            vacio="La actividad aún no tiene asistencias registradas."
            columnas={[
              { encabezado: 'Aprendiz', render: (s) => s.aprendiz?.nombre ?? String(s.id_aprendiz) },
              { encabezado: 'Documento', render: (s) => `${s.aprendiz?.tipoDocumento?.codigo ?? ''} ${s.aprendiz?.numero_documento ?? ''}` },
              { encabezado: 'Ficha', render: (s) => s.aprendiz?.ficha?.numero_ficha ?? '—' },
              { encabezado: 'Coordinación', render: (s) => s.aprendiz?.ficha?.coordinacion?.nombre ?? '—' },
              { encabezado: 'Estado', render: (s) => s.estado_asistencia },
              {
                encabezado: 'Acciones',
                render: (s) => (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      className="rounded-md bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                      onClick={() => void cambiarEstado(s, s.estado_asistencia === 'Asistió' ? 'No asistió' : 'Asistió')}
                    >
                      Cambiar estado
                    </button>
                    <button
                      type="button"
                      className="rounded-md bg-red-50 px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-100"
                      onClick={() => void quitarAsistencia(s)}
                    >
                      Eliminar
                    </button>
                  </div>
                ),
              },
            ]}
          />
          <p className="text-xs text-slate-500">
            Total de aprendices con asistencia efectiva (RN-05):{' '}
            <span className="font-semibold text-sena-oscuro">{asistenciasActividad.length}</span> en{' '}
            <span className="font-semibold text-sena-oscuro">{actividadAsistencia?.totalFichas ?? 0}</span> fichas distintas.
          </p>
        </div>
      </Modal>

      <Modal titulo="Anular actividad" abierto={confirmarAnular !== null} onCerrar={() => setConfirmarAnular(null)} ancho="max-w-md">
        <p className="text-sm text-slate-700">
          ¿Confirma la anulación lógica de «{confirmarAnular?.nombre}»? La actividad dejará de contar en informes e indicadores
          (RN-06), pero se conservará en el historial.
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" className="btn-secundario" onClick={() => setConfirmarAnular(null)}>
            Cancelar
          </button>
          <button type="button" className="btn-peligro" onClick={() => void anular()}>
            Anular
          </button>
        </div>
      </Modal>
    </div>
  );
}
