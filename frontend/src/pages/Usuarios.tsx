import { useEffect, useState } from 'react';
import { Plus, Pencil, UserX } from 'lucide-react';
import { sitbiApi } from '../api/client';
import type { Rol, UsuarioLista } from '../api/types';
import { Alerta, Modal, Tabla } from '../components/ui';

const VACIO = {
  nombre: '',
  apellido: '',
  correo_electronico: '',
  contrasena: '',
  id_rol: '',
  estado: 'Activo',
};

export function UsuariosPage() {
  const [usuarios, setUsuarios] = useState<UsuarioLista[]>([]);
  const [roles, setRoles] = useState<Rol[]>([]);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [editando, setEditando] = useState<UsuarioLista | null>(null);
  const [valores, setValores] = useState({ ...VACIO });
  const [error, setError] = useState('');

  async function cargar() {
    try {
      const [listaUsuarios, listaRoles] = await Promise.all([sitbiApi.usuarios(), sitbiApi.roles()]);
      setUsuarios(listaUsuarios);
      setRoles(listaRoles);
    } catch {
      setError('No fue posible cargar los usuarios.');
    }
  }

  useEffect(() => {
    void cargar();
  }, []);

  function abrirCreacion() {
    setEditando(null);
    setValores({ ...VACIO });
    setModalAbierto(true);
  }

  function abrirEdicion(usuario: UsuarioLista) {
    setEditando(usuario);
    setValores({
      nombre: usuario.nombre,
      apellido: usuario.apellido,
      correo_electronico: usuario.correo_electronico,
      contrasena: '',
      id_rol: String(usuario.id_rol),
      estado: usuario.estado,
    });
    setModalAbierto(true);
  }

  async function guardar() {
    try {
      const cuerpo: Record<string, unknown> = {
        nombre: valores.nombre,
        apellido: valores.apellido,
        correo_electronico: valores.correo_electronico,
        id_rol: Number(valores.id_rol),
        estado: valores.estado,
      };
      if (valores.contrasena) cuerpo.contrasena = valores.contrasena;
      if (editando) {
        await sitbiApi.actualizarUsuario(editando.id_usuario, cuerpo);
      } else {
        cuerpo.contrasena = valores.contrasena;
        await sitbiApi.crearUsuario(cuerpo);
      }
      setModalAbierto(false);
      await cargar();
    } catch (e) {
      const mensaje = (e as { response?: { data?: { mensaje?: string } } })?.response?.data?.mensaje;
      setError(mensaje ?? 'No fue posible guardar el usuario.');
    }
  }

  async function inactivar(usuario: UsuarioLista) {
    try {
      await sitbiApi.inactivarUsuario(usuario.id_usuario);
      await cargar();
    } catch {
      setError('No fue posible inactivar el usuario.');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-sena-azul">Gestión de usuarios y roles</h1>
          <p className="text-sm text-slate-600">Administración de acceso al sistema con los 4 roles SITBI.</p>
        </div>
        <button type="button" className="btn-primario" onClick={abrirCreacion}>
          <Plus size={16} aria-hidden /> Nuevo usuario
        </button>
      </div>

      {error ? <Alerta tipo="error" mensaje={error} /> : null}

      <div className="tarjeta p-4">
        <Tabla<UsuarioLista>
          filas={usuarios}
          keyId={(u) => u.id_usuario}
          vacio="Sin usuarios registrados."
          columnas={[
            { encabezado: 'Nombre completo', render: (u) => `${u.nombre} ${u.apellido}` },
            { encabezado: 'Correo', render: (u) => u.correo_electronico },
            { encabezado: 'Rol', render: (u) => u.rol },
            {
              encabezado: 'Estado',
              render: (u) => (
                <span
                  className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${
                    u.estado === 'Activo' ? 'bg-green-100 text-sena-oscuro' : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {u.estado}
                </span>
              ),
            },
            {
              encabezado: 'Acciones',
              render: (u) => (
                <div className="flex gap-2">
                  <button
                    type="button"
                    className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                    onClick={() => abrirEdicion(u)}
                    aria-label={`Editar ${u.correo_electronico}`}
                  >
                    <Pencil size={14} aria-hidden /> Editar
                  </button>
                  {u.estado === 'Activo' ? (
                    <button
                      type="button"
                      className="inline-flex items-center gap-1 rounded-md bg-red-50 px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-100"
                      onClick={() => void inactivar(u)}
                      aria-label={`Inactivar ${u.correo_electronico}`}
                    >
                      <UserX size={14} aria-hidden /> Inactivar
                    </button>
                  ) : null}
                </div>
              ),
            },
          ]}
        />
      </div>

      <Modal titulo={editando ? 'Editar usuario' : 'Nuevo usuario'} abierto={modalAbierto} onCerrar={() => setModalAbierto(false)}>
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="etiqueta-campo">Nombre</span>
              <input className="campo" value={valores.nombre} onChange={(e) => setValores({ ...valores, nombre: e.target.value })} />
            </label>
            <label className="block">
              <span className="etiqueta-campo">Apellido</span>
              <input className="campo" value={valores.apellido} onChange={(e) => setValores({ ...valores, apellido: e.target.value })} />
            </label>
          </div>
          <label className="block">
            <span className="etiqueta-campo">Correo electrónico</span>
            <input
              className="campo"
              type="email"
              value={valores.correo_electronico}
              onChange={(e) => setValores({ ...valores, correo_electronico: e.target.value })}
            />
          </label>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="etiqueta-campo">{editando ? 'Nueva contraseña (opcional)' : 'Contraseña'}</span>
              <input
                className="campo"
                type="password"
                value={valores.contrasena}
                onChange={(e) => setValores({ ...valores, contrasena: e.target.value })}
              />
            </label>
            <label className="block">
              <span className="etiqueta-campo">Rol</span>
              <select className="campo" value={valores.id_rol} onChange={(e) => setValores({ ...valores, id_rol: e.target.value })}>
                <option value="">Seleccione…</option>
                {roles.map((r) => (
                  <option key={r.id_rol} value={r.id_rol}>
                    {r.nombre}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="block">
            <span className="etiqueta-campo">Estado</span>
            <select className="campo" value={valores.estado} onChange={(e) => setValores({ ...valores, estado: e.target.value })}>
              <option value="Activo">Activo</option>
              <option value="Inactivo">Inactivo</option>
            </select>
          </label>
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
