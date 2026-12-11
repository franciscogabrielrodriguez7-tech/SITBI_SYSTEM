# SITBI — Sistema Automatizado de Consolidación e Informes Trimestrales de Bienestar al Aprendiz (Reto D SENA)

Monorepo con backend (Node.js + Express + TypeScript + Prisma + **MySQL 8.0+**) y frontend (React 18 + Vite + TypeScript + Tailwind CSS + Recharts).

La especificación de base de datos que gobierna el modelo es `.kiro/specs/sitbi-retod/database.spec.md` (Spec-Driven Development): motor MySQL con `InnoDB` y `utf8mb4_unicode_ci`, quince tablas catálogo/maestras/transaccionales, unicidad de aprendiz y de asistencia por actividad, trimestre derivado de la fecha (`YEAR`/`QUARTER`) y vista `vw_consolidado_trimestral`.

## Arranque rápido

### 1. Base de datos (MySQL 8.0+)

Opción A — contenedor de desarrollo:

```bash
docker compose up -d
```

- Host: `localhost`
- Puerto: `3306`
- Usuario: `root`
- Contraseña: `admin`
- Base de datos: `sitbi_db`
- URL de conexión: `mysql://root:admin@localhost:3306/sitbi_db`

Opción B — MySQL instalado localmente: crea la base con el DDL oficial:

```bash
mysql -u root -p < backend/prisma/sql/sitbi_mysql.sql
```

El script crea `sitbi_db` con `utf8mb4_unicode_ci`, las quince tablas del spec (con `ON DELETE RESTRICT` en catálogos y usuarios, y `ON DELETE CASCADE` únicamente en `asistencia_actividad.id_actividad`), los índices `idx_actividad_fecha`, `idx_actividad_estado`, `idx_historial_entidad`, `idx_aprendiz_documento`, la vista `vw_consolidado_trimestral` y la tabla operativa `informe` para el historial de reportes PDF/Excel.

### 2. Backend (puerto 8000)

```bash
cd backend
npm install
npx prisma db push      # esquema Prisma equivalente al DDL oficial
npm run seed             # datos de demostración completos
npm run dev              # http://localhost:8000/api/v1
```

`.env` del backend (ya incluido):

```
DATABASE_URL="mysql://root:admin@localhost:3306/sitbi_db"
JWT_SECRET="sitbi-secreto-sena-reto-d"
JWT_EXPIRES="8h"
PORT=8000
```

### 3. Frontend (puerto 5000)

```bash
cd frontend
npm install
npm run dev             # http://localhost:5000
```

`.env` del frontend (ya incluido): `VITE_API_URL=http://localhost:8000/api/v1`

### 4. Compilación / verificación

```bash
cd backend  && npm run build   # tsc sin errores
cd frontend && npm run build   # tsc --noEmit + vite build
```

## Credenciales de prueba (seed)

| Rol | Correo | Contraseña |
|---|---|---|
| Administrador | `admin@sena.edu.co` | `Sena1234` |
| Coordinador | `coordinador@sena.edu.co` | `Sena1234` |
| Profesional | `profesional@sena.edu.co` | `Sena1234` |
| Directivo | `directivo@sena.edu.co` | `Sena1234` |

La pantalla de login incluye botones de **acceso rápido de 1 clic** para los cuatro roles.

## Contenido del seed

4 roles, 4 usuarios, 6 dimensiones, 6 tipos de actividad, 3 coordinaciones, 3 niveles de formación, 3 centros de formación, 6 programas, 12 fichas con modalidad y jornada, ~299 aprendices activos distribuidos en esas fichas (datos sintéticos: nombre genérico y documento consecutivo), 16 actividades activas con asistencias efectivas reales distribuidas en varios trimestres, 2 actividades anuladas (demostración de RN-06) y registros de `historial` de trazabilidad.

## Modelo y reglas aplicadas

- **RN-DB-01:** toda actividad referencia usuario registrador, dimensión y tipo válidos (FK + validación en API).
- **RN-DB-02:** el trimestre se deriva de `actividad.fecha_actividad` (`T1` ene-mar … `T4` oct-dic); no existe tabla de trimestres y los informes se persisten en `informe` con `anio` y `numero`.
- **RN-DB-03:** `ficha.numero_ficha` único; aprendiz único por `(id_tipo_documento, numero_documento)`.
- **RN-DB-04:** `UNIQUE (id_actividad, id_aprendiz)` impide asistencia duplicada; la API valida antes de insertar y devuelve mensaje en español.
- **RN-DB-05:** indicadores e informes solo computan actividades `estado = 'Activa'` y asistencias `estado_asistencia = 'Asistió'`; las actividades anuladas se excluyen sin borrado físico.
- **RN-DB-06:** toda creación, edición o anulación registra `historial` con usuario, entidad, registro, acción, descripción, fecha y valores anteriores/nuevos.
- **RN-DB-07:** contraseñas solo como hash bcrypt.
- **RN-04 (cupo):** la API rechaza registrar más asistencias efectivas en una ficha que aprendices activos de esa ficha.
- **RN-05:** el total de aprendices impactados de una actividad es el conteo de asistencias efectivas; los KPIs usan aprendices distintos por periodo.

## Privacidad (Ley 1581 de 2012)

El modelo incluye datos personales del aprendiz solo para control interno de asistencia. Todos los KPIs, gráficos e informes PDF/Excel publican exclusivamente agregados (conteos por actividad, ficha, dimensión y coordinación); ningún reporte exportable incluye datos personales identificables. Para producción, aplique minimización y cifrado en reposo acorde a su Habeas Data institucional.

## Módulos

- **Login** con acceso rápido por rol.
- **Dashboard analítico**: filtros globales, 8 KPIs con variación trimestral (`N/A` sin trimestre anterior), gráficos Recharts (Actividades y Aprendices por Dimensión, Evolución Comparativa por Trimestre, Cobertura por Coordinación) y Ranking Top 10.
- **Actividades y asistencia**: tabla con búsqueda y filtros, creación/edición en modal (nombre, objetivo, lugar, descripción, fecha, dimensión, tipo), anulación lógica con confirmación y gestor de asistencia por aprendiz con validaciones en vivo de duplicado (RN-DB-04) y cupo por ficha (RN-04).
- **Informes trimestrales**: selector año/trimestre (derivado de fechas), vista previa consolidada, generación y descarga real de PDF (encabezado institucional SENA) y Excel multi-pestaña (`Resumen Ejecutivo`, `Por Dimensión`, `Por Coordinación`, `Detalle Actividades`) con historial persistido.
- **Catálogos**: CRUD de dimensiones, tipos de actividad, coordinaciones, niveles, centros, programas, tipos de documento, géneros, fichas y aprendices.
- **Carga masiva**: importación de programas, fichas y aprendices desde `.xlsx`/`.csv` con validación de duplicados.
- **Auditoría**: consulta del `historial` con acción, entidad, registro, valores y usuario.
- **Usuarios**: gestión de usuarios y roles (Administrador).

## Despliegue fuera del entorno local

### Opción A — Render (API Docker + sitio estático; MySQL gestionado externo)

1. Sube el repositorio a GitHub (carpeta `informes-trimestrales/` como raíz).
2. En Render crea un **Blueprint** con `render.yaml`.
3. Define `DATABASE_URL` del servicio `sitbi-api` con la cadena de tu MySQL (PlanetScale, Aiven, Clever Cloud…) y `VITE_API_URL` del sitio con la URL pública del API.
4. El contenedor aplica `prisma db push` y el seed idempotente al arrancar.

### Opción B — Servidor propio / VPS con Docker

```bash
docker compose -f docker-compose.prod.yml up -d --build
```

Levanta MySQL 8 (`sitbi-mysql`), la API (`sitbi-api`, expuesta en el puerto 8000 del host) y el frontend en Nginx (`sitbi-web`, puerto 5000) que sirve la SPA y hace proxy de `/api/`. Abre `http://<IP-o-dominio>:5000`.

### Artefactos incluidos

- `backend/Dockerfile` (multi-stage Node 20 Alpine; ejecuta `prisma db push` + seed idempotente + API al arrancar).
- `frontend/Dockerfile` y `frontend/nginx.conf` (build Vite + Nginx con SPA fallback y proxy `/api/`).
- `docker-compose.prod.yml` (despliegue completo autocontenido).
- `render.yaml` (blueprint listo para Render).
