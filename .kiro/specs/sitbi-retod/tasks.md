# Plan de tareas — SITBI (Reto D SENA)

## 1. Especificación
- [x] Escribir `requirements.md` (alcance, HU, RF, RNF, RN, indicadores, criterios de aceptación).
- [x] Escribir `design.md` (arquitectura, modelo de datos, API, decisiones de diseño).
- [x] Escribir `tasks.md` (este plan).

## 2. Infraestructura y base de datos
- [x] Crear `docker-compose.yml` con PostgreSQL 15 (usuario/contraseña/base `sitbi`).
- [x] Crear `README.md` con arranque rápido y credenciales de prueba.
- [x] Crear `.gitignore` del monorepo.
- [x] Escribir `backend/prisma/schema.prisma` con las 12 tablas exactas (PK, FK, únicos, cascada de cobertura).
- [x] Escribir `backend/prisma/sql/checks.sql` con los CHECK de dominio complementarios.
- [x] Escribir `backend/prisma/seed.ts` completo (roles, usuarios, dimensiones, tipos, trimestres 2025-2026, coordinaciones, programas, 12 fichas, 16 actividades activas + anuladas de demostración con coberturas reales).

## 3. Backend
- [x] Configurar proyecto TypeScript (tsconfig, scripts, `.env`).
- [x] Implementar cliente Prisma, config de entorno y middleware de errores.
- [x] Implementar autenticación JWT + bcrypt y middleware RBAC (`autenticar`, `requiereRol`).
- [x] Implementar helper de auditoría automática (RNF-12).
- [x] Implementar servicio de trimestre automático (RN-02).
- [x] Implementar rutas de catálogos con CRUD y permisos por rol.
- [x] Implementar rutas de usuarios/roles (Administrador).
- [x] Implementar CRUD de actividades con asignación automática de trimestre, anulación lógica (RN-06) y cálculo de total de aprendices (RN-05).
- [x] Implementar CRUD de cobertura con validaciones RN-04 y RN-07 en backend.
- [x] Implementar servicio y endpoint `/api/v1/indicadores` con filtros dinámicos y los 8 indicadores.
- [x] Implementar generación de informes PDF (PDFKit) y Excel multi-pestaña (ExcelJS) con persistencia en `informe`, historial y descarga.
- [x] Implementar carga masiva de programas y fichas desde `.xlsx`/`.csv` con validación de duplicados (Multer).
- [x] Implementar consulta de auditoría.

## 4. Frontend
- [x] Configurar Vite + React 18 + TypeScript + Tailwind con identidad visual SENA.
- [x] Implementar cliente Axios con interceptor de token y tipos compartidos.
- [x] Implementar `AuthContext`, guardas de ruta y layout con navegación filtrada por rol.
- [x] Implementar Login con botones de acceso rápido para los 4 roles.
- [x] Implementar Dashboard analítico (filtros globales, 8 KPIs con variación, 3 gráficos Recharts, Top 10).
- [x] Implementar módulo de Actividades (tabla con búsqueda/filtros, modal de creación/edición, anulación con confirmación) y gestor de cobertura con validaciones en vivo (RN-04, RN-07).
- [x] Implementar módulo de Informes (vista previa, generación PDF/Excel, historial descargable).
- [x] Implementar módulo de Catálogos con CRUD genérico por pestañas.
- [x] Implementar módulo de Carga Masiva con reporte de resultados.
- [x] Implementar módulos de Auditoría y Usuarios.

## 5. Verificación
- [x] Ejecutar `npm install` en backend y frontend.
- [x] Ejecutar compilación del backend sin errores (`npm run build` / `tsc --noEmit`).
- [x] Ejecutar compilación del frontend sin errores (`npm run build` / `tsc --noEmit`).
- [x] Revisar contra los criterios de aceptación del `requirements.md`.


## 6. Migración al spec MySQL (`database.spec.md`)
- [x] Versionar `database.spec.md` (workspace `.kiro` y repo).
- [x] Escribir el DDL oficial MySQL (`backend/prisma/sql/sitbi_mysql.sql`) con las 15 tablas, únicos, FKs RESTRICT/CASCADE, índices, vista `vw_consolidado_trimestral` y tabla operativa `informe`.
- [x] Reescribir `backend/prisma/schema.prisma` para MySQL (proveedor `mysql`, espejo del DDL).
- [x] Reescribir el seed: roles, usuarios, catálogos nuevos (niveles, centros, tipos de documento, géneros), fichas con modalidad/jornada, ~299 aprendices sintéticos, actividades con lugar/descripción y asistencias efectivas, y `historial` de trazabilidad.
- [x] Migrar servicios de indicadores e informes al cálculo por asistencia efectiva y matriculados derivados de aprendices activos.
- [x] Migrar rutas: login/usuarios con `correo_electronico`, catálogos extendidos (incluye aprendices), actividades con asistencia individual (RN-DB-04 + cupo RN-04), informes por `anio`/`numero`, `historial` y carga masiva de programas/fichas/aprendices.
- [x] Migrar frontend: tipos, cliente API, gestor de asistencia por aprendiz, catálogos ampliados, usuarios, auditoría (`historial`) e informes por periodo.
- [x] Actualizar `docker-compose.yml` (MySQL 8 de desarrollo), `docker-compose.prod.yml`, `render.yaml` y README (arranque MySQL, DDL, reglas RN-DB y mitigación de privacidad).
- [x] Ejecutar `npx prisma generate` y `npm run build` del backend sin errores.
- [x] Ejecutar `npm run build` del frontend sin errores.
