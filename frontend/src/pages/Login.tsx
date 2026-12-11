import { useState } from 'react';
import type { FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { GraduationCap, LogIn } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Alerta } from '../components/ui';

const DEMOS = [
  { correo: 'admin@sena.edu.co', etiqueta: 'Administrador' },
  { correo: 'coordinador@sena.edu.co', etiqueta: 'Coordinador' },
  { correo: 'profesional@sena.edu.co', etiqueta: 'Profesional' },
  { correo: 'directivo@sena.edu.co', etiqueta: 'Directivo' },
];

export function LoginPage() {
  const { iniciarSesion, usuario } = useAuth();
  const navigate = useNavigate();
  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  if (usuario) {
    return <Navigate to="/" replace />;
  }

  async function enviar(correoDemo?: string) {
    setCargando(true);
    setError('');
    try {
      await iniciarSesion(correoDemo ?? correo, correoDemo ? 'Sena1234' : contrasena);
      navigate('/', { replace: true });
    } catch {
      setError('No fue posible iniciar sesión. Verifique sus credenciales.');
    } finally {
      setCargando(false);
    }
  }

  function onSubmit(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    void enviar();
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-fondo px-4">
      <div className="w-full max-w-md">
        <div className="mb-6 flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-sena-azul text-white">
            <GraduationCap size={26} aria-hidden />
          </span>
          <div>
            <p className="text-xl font-bold text-sena-azul">SITBI — SENA</p>
            <p className="text-sm text-slate-600">Consolidación e informes trimestrales de Bienestar al Aprendiz</p>
          </div>
        </div>

        <div className="tarjeta p-6">
          <h1 className="text-lg font-semibold text-sena-azul">Iniciar sesión</h1>
          <p className="mb-4 mt-1 text-sm text-slate-600">Ingrese sus credenciales institucionales.</p>
          <form className="space-y-4" onSubmit={onSubmit}>
            <label className="block">
              <span className="etiqueta-campo">Correo</span>
              <input
                className="campo"
                type="email"
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                placeholder="usuario@sena.edu.co"
                required
              />
            </label>
            <label className="block">
              <span className="etiqueta-campo">Contraseña</span>
              <input
                className="campo"
                type="password"
                value={contrasena}
                onChange={(e) => setContrasena(e.target.value)}
                placeholder="••••••••"
                required
              />
            </label>
            {error ? <Alerta tipo="error" mensaje={error} /> : null}
            <button type="submit" className="btn-primario w-full justify-center" disabled={cargando}>
              <LogIn size={16} aria-hidden /> Ingresar
            </button>
          </form>

          <div className="mt-6 border-t border-slate-200 pt-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Acceso rápido de demostración</p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {DEMOS.map((d) => (
                <button
                  key={d.correo}
                  type="button"
                  disabled={cargando}
                  onClick={() => void enviar(d.correo)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-left text-xs font-semibold text-slate-700 transition-colors hover:border-sena hover:text-sena-oscuro disabled:opacity-50"
                >
                  {d.etiqueta}
                  <span className="block font-normal text-slate-500">{d.correo}</span>
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs text-slate-500">Contraseña común de la demo: Sena1234</p>
          </div>
        </div>
      </div>
    </div>
  );
}
