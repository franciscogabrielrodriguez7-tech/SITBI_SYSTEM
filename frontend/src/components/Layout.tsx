import type { ReactNode } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  ClipboardList,
  Database,
  FileSpreadsheet,
  History,
  LogOut,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const ITEMS = [
  { ruta: '/', etiqueta: 'Dashboard', icono: BarChart3, roles: ['Administrador', 'Coordinador', 'Profesional', 'Directivo'] },
  { ruta: '/actividades', etiqueta: 'Actividades', icono: Activity, roles: ['Administrador', 'Coordinador', 'Profesional'] },
  { ruta: '/informes', etiqueta: 'Informes trimestrales', icono: ClipboardList, roles: ['Administrador', 'Coordinador'] },
  { ruta: '/catalogos', etiqueta: 'Catálogos', icono: Database, roles: ['Administrador'] },
  { ruta: '/carga-masiva', etiqueta: 'Carga masiva', icono: FileSpreadsheet, roles: ['Administrador'] },
  { ruta: '/auditoria', etiqueta: 'Auditoría', icono: History, roles: ['Administrador'] },
  { ruta: '/usuarios', etiqueta: 'Usuarios', icono: Users, roles: ['Administrador'] },
];

export function Layout({ children }: { children?: ReactNode }) {
  const { usuario, cerrarSesion } = useAuth();
  const navigate = useNavigate();
  const visibles = ITEMS.filter((i) => usuario && i.roles.includes(usuario.rol));

  return (
    <div className="flex min-h-screen">
      <aside className="hidden w-64 shrink-0 flex-col bg-sena-azul text-white md:flex">
        <div className="border-b border-white/10 px-5 py-6">
          <p className="text-lg font-bold leading-tight">SENA</p>
          <p className="text-sm font-semibold text-sena">SITBI</p>
          <p className="mt-1 text-xs text-slate-300">Bienestar al Aprendiz</p>
        </div>
        <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Navegación principal">
          {visibles.map((item) => (
            <NavLink
              key={item.ruta}
              to={item.ruta}
              end={item.ruta === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  isActive ? 'bg-sena text-white' : 'text-slate-200 hover:bg-white/10'
                }`
              }
            >
              <item.icono size={18} aria-hidden />
              {item.etiqueta}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-white/10 px-3 py-4 text-xs text-slate-300">
          <p className="font-semibold">{usuario ? `${usuario.nombre} ${usuario.apellido}` : ''}</p>
          <p className="mb-3">{usuario?.rol}</p>
          <button
            type="button"
            onClick={() => {
              cerrarSesion();
              navigate('/login');
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-white/10 px-3 py-2 font-semibold hover:bg-white/20"
          >
            <LogOut size={14} aria-hidden /> Cerrar sesión
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 md:hidden">
          <span className="font-bold text-sena-azul">SITBI — SENA</span>
          <button
            type="button"
            onClick={() => {
              cerrarSesion();
              navigate('/login');
            }}
            className="text-sm font-semibold text-sena"
          >
            Salir
          </button>
        </header>
        <nav className="flex gap-1 overflow-x-auto border-b border-slate-200 bg-white px-2 py-2 md:hidden" aria-label="Navegación móvil">
          {visibles.map((item) => (
            <NavLink
              key={item.ruta}
              to={item.ruta}
              end={item.ruta === '/'}
              className={({ isActive }) =>
                `whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${
                  isActive ? 'bg-sena text-white' : 'bg-slate-100 text-slate-600'
                }`
              }
            >
              {item.etiqueta}
            </NavLink>
          ))}
        </nav>
        <main className="flex-1 overflow-x-auto p-4 md:p-6">{children ? children : <Outlet />}</main>
      </div>
    </div>
  );
}
