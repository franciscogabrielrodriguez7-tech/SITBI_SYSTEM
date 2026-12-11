import { Navigate, Route, Routes } from 'react-router-dom';
import type { ReactElement } from 'react';
import { useAuth } from './context/AuthContext';
import { Layout } from './components/Layout';
import { LoginPage } from './pages/Login';
import { DashboardPage } from './pages/Dashboard';
import { ActividadesPage } from './pages/Actividades';
import { InformesPage } from './pages/Informes';
import { CatalogosPage } from './pages/Catalogos';
import { CargaMasivaPage } from './pages/CargaMasiva';
import { AuditoriaPage } from './pages/Auditoria';
import { UsuariosPage } from './pages/Usuarios';

function Protegido({ children, roles }: { children: ReactElement; roles?: string[] }) {
  const { usuario, tieneRol } = useAuth();
  if (!usuario) return <Navigate to="/login" replace />;
  if (roles && !tieneRol(roles)) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  const { usuario } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/"
        element={
          <Protegido>
            <Layout />
          </Protegido>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route
          path="actividades"
          element={
            <Protegido roles={['Administrador', 'Coordinador', 'Profesional']}>
              <ActividadesPage />
            </Protegido>
          }
        />
        <Route
          path="informes"
          element={
            <Protegido roles={['Administrador', 'Coordinador']}>
              <InformesPage />
            </Protegido>
          }
        />
        <Route
          path="catalogos"
          element={
            <Protegido roles={['Administrador']}>
              <CatalogosPage />
            </Protegido>
          }
        />
        <Route
          path="carga-masiva"
          element={
            <Protegido roles={['Administrador']}>
              <CargaMasivaPage />
            </Protegido>
          }
        />
        <Route
          path="auditoria"
          element={
            <Protegido roles={['Administrador']}>
              <AuditoriaPage />
            </Protegido>
          }
        />
        <Route
          path="usuarios"
          element={
            <Protegido roles={['Administrador']}>
              <UsuariosPage />
            </Protegido>
          }
        />
      </Route>
      <Route path="*" element={<Navigate to={usuario ? '/' : '/login'} replace />} />
    </Routes>
  );
}
