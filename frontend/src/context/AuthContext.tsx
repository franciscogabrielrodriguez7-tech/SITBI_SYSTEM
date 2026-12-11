import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { sitbiApi } from '../api/client';
import type { UsuarioSesion } from '../api/types';

interface AuthContexto {
  usuario: UsuarioSesion | null;
  iniciarSesion: (correo: string, contrasena: string) => Promise<void>;
  cerrarSesion: () => void;
  tieneRol: (roles: string[]) => boolean;
}

const contexto = createContext<AuthContexto | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<UsuarioSesion | null>(() => {
    const guardado = localStorage.getItem('sitbi_usuario');
    return guardado ? (JSON.parse(guardado) as UsuarioSesion) : null;
  });

  const iniciarSesion = useCallback(async (correo: string, contrasena: string) => {
    const respuesta = await sitbiApi.login(correo, contrasena);
    localStorage.setItem('sitbi_token', respuesta.token);
    localStorage.setItem('sitbi_usuario', JSON.stringify(respuesta.usuario));
    setUsuario(respuesta.usuario);
  }, []);

  const cerrarSesion = useCallback(() => {
    localStorage.removeItem('sitbi_token');
    localStorage.removeItem('sitbi_usuario');
    setUsuario(null);
  }, []);

  const tieneRol = useCallback(
    (roles: string[]) => (usuario ? roles.includes(usuario.rol) : false),
    [usuario],
  );

  const valor = useMemo(
    () => ({ usuario, iniciarSesion, cerrarSesion, tieneRol }),
    [usuario, iniciarSesion, cerrarSesion, tieneRol],
  );

  return <contexto.Provider value={valor}>{children}</contexto.Provider>;
}

export function useAuth(): AuthContexto {
  const ctx = useContext(contexto);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return ctx;
}
