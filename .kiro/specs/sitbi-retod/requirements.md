# SITBI — Sistema Automatizado de Consolidación e Informes Trimestrales de Bienestar al Aprendiz (Reto D SENA)

## 1. Visión general

SITBI automatiza la consolidación trimestral de las actividades de bienestar al aprendiz del SENA y la generación de informes ejecutivos en PDF y Excel, con dashboard analítico, indicadores de gestión, carga masiva de catálogos, control de acceso por roles y auditoría completa de cambios.

- **Nombre del spec:** `sitbi-retod`
- **Tipo:** Aplicación web full-stack (monorepo `backend/` + `frontend/`)
- **Stack:** Node.js + Express + TypeScript + Prisma ORM + PostgreSQL 15 + Zod + JWT + bcryptjs + ExcelJS + PDFKit + Multer; React 18 + TypeScript + Vite + Tailwind CSS + Recharts + Lucide React + Axios + React Hook Form + Zod.

## 2. Actores y roles (RBAC — 4 roles)

| Rol | Permisos |
|---|---|
| **Administrador** | Acceso total: usuarios, roles, catálogos, carga masiva CSV/Excel, actividades, cobertura, dashboard, informes, auditoría. |
| **Coordinador** | Dashboard, indicadores, consulta histórica, anular actividades, generar y descargar informes PDF/Excel, historial de informes. |
| **Profesional** | Registrar, editar y anular actividades; registrar, editar y eliminar cobertura poblacional por ficha; consultar dashboard. |
| **Directivo** | Consulta ejecutiva de dashboard, indicadores y comparativos históricos en modo lectura. |

## 3. Historias de usuario

- **HU-01:** Como Profesional, quiero registrar una actividad de bienestar con su dimensión y tipo en menos de 3 minutos, para alimentar la consolidación trimestral sin reprocesos manuales.
- **HU-02:** Como Profesional, quiero gestionar la cobertura poblacional de una actividad por ficha (con autocompletado de programa y coordinación y validación de cupos), para garantizar datos confiables sin superar la matrícula.
- **HU-03:** Como Coordinador, quiero generar y descargar el informe trimestral consolidado en PDF y Excel con un clic, para presentarlo a la dirección sin armado manual.
- **HU-04:** Como Directivo, quiero consultar un dashboard con KPIs y gráficos comparativos por trimestre, dimensión y coordinación, para tomar decisiones ejecutivas.
- **HU-05:** Como Coordinador, quiero ver la variación trimestral de los indicadores y el ranking de actividades de mayor impacto, para priorizar la gestión de bienestar.

## 4. Requisitos funcionales

- **RF-01:** Autenticación con correo/contraseña (JWT) y cierre de sesión.
- **RF-02:** Login con botones de acceso rápido de 1 clic para los 4 roles de demostración.
- **RF-03:** CRUD de actividades: creación, edición, anulación lógica (`estado = 'Anulada'`) con confirmación; nunca borrado físico.
- **RF-04:** Tabla de actividades con búsqueda por nombre y filtros por estado, dimensión, tipo de actividad y trimestre.
- **RF-05:** Gestor de cobertura por ficha dentro de la actividad: buscador de ficha, autocompletado de programa y coordinación, cupo matriculado visible, validación en vivo de RN-04 y RN-07.
- **RF-06:** CRUD de cobertura poblacional (crear, editar, eliminar registros por ficha) por actividad.
- **RF-07:** Endpoint `/api/v1/indicadores` con filtros dinámicos: `anio`, `trimestre`, `id_dimension`, `id_coordinacion`, `id_programa`, `id_tipo_actividad`.
- **RF-08:** Dashboard con 8 tarjetas KPI con variación trimestral, gráficos Recharts (Actividades y Aprendices por Dimensión, Evolución Comparativa por Trimestre, Cobertura por Coordinación) y tabla Ranking Top 10 actividades con mayor impacto.
- **RF-09:** Generación de informe trimestral en **PDF** con encabezado institucional SENA, KPIs y tablas consolidadas.
- **RF-10:** Generación de informe trimestral en **Excel (.xlsx)** multi-pestaña: `Resumen Ejecutivo`, `Por Dimensión`, `Por Coordinación`, `Detalle Actividades`.
- **RF-11:** Persistencia de cada generación en la tabla `informe` (historial) con descarga re-descargable del archivo almacenado.
- **RF-12:** Vista previa consolidada del informe antes de generarlo (selector de año y trimestre).
- **RF-13:** Auditoría automática de toda creación, edición y anulación (tabla `auditoria`).
- **RF-14:** CRUD de catálogos: Dimensiones, Tipos de Actividad, Coordinaciones, Programas, Fichas y Trimestres.
- **RF-15:** Consulta del historial de auditoría con filtros básicos (Administrador).
- **RF-16:** CRUD de usuarios y asignación de rol (Administrador), con activación/inactivación lógica.
- **RF-23:** Carga masiva de Programas y Fichas desde archivo `.xlsx` o `.csv` con validación de duplicados y reporte de resultados.
- **RF-24:** Seed completo de datos de demostración (4 roles, 4 usuarios, 6 dimensiones, 6 tipos, trimestres 2025-2026, 3 coordinaciones, 6 programas, 12 fichas, 16 actividades activas con coberturas reales en varios trimestres).

## 5. Requisos no funcionales

- **RNF-01:** Interfaz 100% en español, responsive (móvil, tableta, escritorio) y accesible (etiquetas, contraste, foco visible).
- **RNF-02:** Identidad visual SENA: verde institucional `#39A900`, azul oscuro institucional `#00324D`, fondo limpio `#F8FAFC`.
- **RNF-03:** Backend tipado con TypeScript sin errores de compilación (`tsc --noEmit` / `npm run build`).
- **RNF-04:** Validación de entrada en backend (Zod) y frontend (React Hook Form + Zod).
- **RNF-05:** Seguridad: contraseñas con hash bcrypt, sesiones JWT firmadas, RBAC por rol en cada endpoint protegido.
- **RNF-06:** Privacidad y cumplimiento de la Ley 1581 de 2012: solo se almacenan y reportan datos agregados por ficha; ningún dato personal de aprendices.
- **RNF-12:** Trazabilidad completa mediante auditoría automática (RNF-12/RF-13) de acciones de creación, edición y anulación.

## 6. Modelo de datos (12 tablas exactas)

1. `rol` (`id_rol` PK, `nombre` VARCHAR(50) UNIQUE)
2. `usuario` (`id_usuario` PK, `nombres`, `apellidos`, `correo` VARCHAR(120) UNIQUE, `contrasena_hash`, `estado` BOOLEAN DEFAULT true, `id_rol` FK → `rol`)
3. `dimension` (`id_dimension` PK, `nombre` VARCHAR(80) UNIQUE, `descripcion` TEXT NULL)
4. `tipo_actividad` (`id_tipo_actividad` PK, `nombre` VARCHAR(80) UNIQUE)
5. `trimestre` (`id_trimestre` PK, `anio` SMALLINT, `numero` SMALLINT CHECK 1..4, `fecha_inicio` DATE, `fecha_fin` DATE, UNIQUE(`anio`,`numero`))
6. `actividad` (`id_actividad` PK, `nombre` VARCHAR(200), `objetivo` TEXT, `fecha` DATE, `estado` VARCHAR(10) DEFAULT 'Activa', `fecha_registro` TIMESTAMP DEFAULT now(), FK: `id_dimension`, `id_tipo_actividad`, `id_trimestre`, `id_usuario`)
7. `coordinacion` (`id_coordinacion` PK, `nombre` VARCHAR(120) UNIQUE)
8. `programa_formacion` (`id_programa` PK, `codigo` VARCHAR(20), `nombre` VARCHAR(200), `nivel` VARCHAR(40) NULL, `id_coordinacion` FK → `coordinacion`)
9. `ficha` (`id_ficha` PK, `numero_ficha` VARCHAR(15) UNIQUE, `jornada` VARCHAR(20) NULL, `aprendices_matriculados` INT CHECK >= 0, `id_programa` FK → `programa_formacion`)
10. `cobertura` (`id_cobertura` PK, `aprendices_impactados` INT CHECK > 0, `id_actividad` FK ON DELETE CASCADE, `id_ficha` FK, UNIQUE(`id_actividad`,`id_ficha`))
11. `informe` (`id_informe` PK, `fecha_generacion` TIMESTAMP, `formato` VARCHAR(10), `total_actividades`, `total_aprendices`, `total_fichas`, `ruta_archivo` VARCHAR(255) NULL, FK: `id_trimestre`, `id_usuario`)
12. `auditoria` (`id_auditoria` PK, `accion` VARCHAR(20), `tabla_afectada` VARCHAR(50), `id_registro` INT, `fecha` TIMESTAMP, `id_usuario` FK)

Nota: los CHECK de dominio (`numero` 1..4, `aprendices_matriculados >= 0`, `aprendices_impactados > 0`) se garantizan por capa de aplicación (Zod/Prisma) y por script SQL complementario `backend/prisma/sql/checks.sql`.

## 7. Reglas de negocio (RN-01 a RN-07)

- **RN-01:** Cada actividad pertenece a una única `dimension` y a un único `tipo_actividad`.
- **RN-02:** El trimestre se calcula y asigna automáticamente según la `fecha` de la actividad (T1: ene-mar, T2: abr-jun, T3: jul-sep, T4: oct-dic), creando el registro en `trimestre` si aún no existe para ese año.
- **RN-03:** Una actividad impacta varias fichas; cada ficha pertenece a un programa y cada programa a una coordinación.
- **RN-04:** `aprendices_impactados` por ficha no puede superar `aprendices_matriculados` de esa ficha (validado en backend y frontend, en vivo).
- **RN-05:** El total de aprendices impactados de una actividad es la suma de `aprendices_impactados` de sus coberturas.
- **RN-06:** Informes, KPIs y gráficos solo cuentan actividades con `estado = 'Activa'`; las anuladas se excluyen de los cálculos pero no se borran físicamente.
- **RN-07:** No se puede repetir una misma ficha dentro de la misma actividad (unicidad `id_actividad` + `id_ficha`).

## 8. Los 8 indicadores de gestión

1. **Total de actividades:** conteo de actividades activas en el periodo.
2. **Aprendices impactados:** suma de `aprendices_impactados` en el periodo.
3. **Fichas impactadas:** conteo de fichas distintas con participación en el periodo.
4. **Porcentaje de cobertura:** `(Aprendices impactados / Suma de aprendices matriculados de las fichas impactadas) * 100`.
5. **Participación por dimensión:** `(Actividades y aprendices de cada dimensión / Total) * 100`.
6. **Promedio de aprendices por actividad:** `Aprendices impactados / Total de actividades`.
7. **Variación trimestral:** `((Valor trimestre actual − Valor trimestre anterior) / Valor trimestre anterior) * 100`; se muestra `N/A` cuando no existe trimestre anterior.
8. **Cobertura por coordinación:** `(Aprendices impactados de la coordinación / Aprendices matriculados de la coordinación) * 100`.

## 9. Criterios de aceptación

- [ ] `docker compose up -d` levanta PostgreSQL 15 con las credenciales documentadas.
- [ ] `npx prisma db push` + `npm run seed` pueblan roles, usuarios, catálogos, trimestres 2025-2026, 12 fichas y 16 actividades activas con coberturas.
- [ ] Login funciona con los 4 correos de demostración y cada rol ve solo lo autorizado por RBAC.
- [ ] La creación de una actividad asigna automáticamente el trimestre correcto (RN-02) incluso si el trimestre no existía.
- [ ] La cobertura rechaza en vivo y en backend exceder el cupo matriculado (RN-04) y repetir ficha en la actividad (RN-07).
- [ ] El dashboard muestra los 8 KPIs, los 3 gráficos Recharts y el Top 10, y responde a los filtros dinámicos.
- [ ] La generación de PDF y Excel produce archivos reales descargables, queda en el historial de `informe` y puede re-descargarse.
- [ ] Toda creación, edición o anulación genera registro en `auditoria` con usuario, acción, tabla, registro y fecha.
- [ ] `npm run build` / `tsc --noEmit` pasan sin errores en backend y frontend.
