# Diseño técnico — SITBI (Reto D SENA)

## 1. Arquitectura general

Monorepo con dos aplicaciones:

```
informes-trimestrales/
├── docker-compose.yml        # PostgreSQL 15
├── README.md                 # Guía de arranque rápido y credenciales
├── backend/                  # API REST Node.js + Express + TS + Prisma
└── frontend/                 # SPA React 18 + Vite + TS + Tailwind
```

- **Backend (puerto 3000):** API REST versionada bajo `/api/v1`. Capas: rutas (Express) → validación (Zod) → servicios de dominio (trimestre, indicadores, informes) → Prisma ORM → PostgreSQL. Autenticación JWT con middleware `autenticar` y autorización RBAC con middleware `requiereRol`.
- **Frontend (puerto 5173):** SPA con React Router, `AuthContext` (token en `localStorage` + interceptor Axios), páginas por módulo y layout con navegación filtrada por rol.

## 2. Modelo de datos (Prisma → 12 tablas)

Esquema `backend/prisma/schema.prisma`. Convención: modelos Prisma en PascalCase con campos snake_case y `@@map`/`@map` hacia los nombres físicos exactos de tabla/columna exigidos por el reto (`rol`, `usuario`, `dimension`, `tipo_actividad`, `trimestre`, `actividad`, `coordinacion`, `programa_formacion`, `ficha`, `cobertura`, `informe`, `auditoria`).

- Llaves primarias: `Int @id @default(autoincrement())`.
- Foráneas con `onDelete: Cascade` únicamente en `cobertura.id_actividad → actividad` (si se borra físicamente una actividad, su cobertura desaparece; la operación funcional es anulación lógica, no borrado).
- Únicos: `rol.nombre`, `usuario.correo`, `dimension.nombre`, `tipo_actividad.nombre`, `trimestre(anio, numero)`, `coordinacion.nombre`, `ficha.numero_ficha`, `cobertura(id_actividad, id_ficha)` (esto materializa RN-07).
- Restricciones de dominio: aplicadas por Zod en backend (`numero` 1..4, `aprendices_matriculados >= 0`, `aprendices_impactados > 0`) y por `backend/prisma/sql/checks.sql` (CHECKs en base de datos) dado que Prisma no declara CHECK de forma nativa.

## 3. Decisiones de diseño clave

### 3.1 Trimestre automático (RN-02)
Servicio `obtenerOcrearTrimestre(fecha)`: `numero = floor((mes - 1) / 3) + 1`; `anio` tomado de la fecha; `fecha_inicio`/`fecha_fin` son el primer y último día del trimestre. Se usa `upsert` sobre la llave única (`anio`, `numero`), de modo que la primera actividad de un trimestre crea el registro de trimestre.

### 3.2 Anulación lógica (RN-06)
Las actividades nunca se borran: `PATCH /api/v1/actividades/:id/anular` fija `estado = 'Anulada'`. Todos los cálculos de indicadores e informes filtran `estado = 'Activa'`; la tabla de actividades permite filtrar y ver anuladas para trazabilidad.

### 3.3 Cobertura y validaciones (RN-03, RN-04, RN-05, RN-07)
- La cobertura vive en la tabla `cobertura` (actividad ↔ ficha, N:N con dato `aprendices_impactados`).
- Backend valida RN-04 consultando `ficha.aprendices_matriculados` y RN-07 con previa búsqueda del par (`id_actividad`, `id_ficha`) además de la restricción única de BD; devuelve mensajes de error explícitos en español.
- Frontend valida en vivo dentro del gestor de cobertura: muestra cupo matriculado, deshabilita el envío y muestra mensajes cuando se excede el cupo (RN-04) o la ficha ya está agregada (RN-07).
- RN-05 se calcula como suma de coberturas tanto en la API de actividades (campo calculado `totalAprendices`) como en indicadores/informes.

### 3.4 Denominador de cobertura (indicadores 4 y 8)
- **Indicador 4:** denominador = suma de `aprendices_matriculados` de las **fichas impactadas** en el periodo (fichas distintas). Evita inflar el denominador con fichas sin participación y mantiene comparabilidad entre periodos.
- **Indicador 8:** por cada coordinación, numerador = aprendices impactados en sus fichas impactadas; denominador = matriculados de esas mismas fichas impactadas de la coordinación. Se reportan todas las coordinaciones con impacto para el comparativo.

### 3.5 Variación trimestral (indicador 7)
Periodo de referencia: el trimestre solicitado por filtros (`anio` + `trimestre`) o, en su defecto, el trimestre más reciente con actividades activas. Trimestre anterior: `numero − 1` del mismo año, o `T4` del año anterior si `numero = 1`. Si el trimestre anterior no tiene datos, la variación se devuelve como `null` y la UI muestra `N/A`.

### 3.6 Tarjetas KPI del dashboard (8 indicadores)
1) Total actividades (con variación), 2) Aprendices impactados (con variación), 3) Fichas impactadas (con variación), 4) % cobertura (con variación), 5) Participación por dimensión (tarjeta con la dimensión líder en aprendices y su %; el detalle completo por dimensión está en el gráfico y en `participacionPorDimension`), 6) Promedio de aprendices por actividad, 7) Variación trimestral de aprendices impactados (N/A si aplica), 8) Cobertura por coordinación (tarjeta con la coordinación líder y su %; el detalle completo está en el gráfico de cobertura por coordinación).

### 3.7 Informes (HU-03)
- `GET /api/v1/informes/vista-previa?id_trimestre=` devuelve el consolidado (KPIs, por dimensión, por coordinación, detalle de actividades) sin generar archivo.
- `POST /api/v1/informes/generar` con `{ id_trimestre, formato: 'PDF' | 'XLSX' }` construye el archivo en `backend/storage/informes/`, persiste la fila en `informe` (formato, totales, ruta, trimestre, usuario) y registra auditoría.
- PDF: PDFKit con encabezado institucional (franja azul `#00324D`, título SENA/SITBI, subrayado verde `#39A900`), bloque de KPIs y tablas por dimensión, coordinación y detalle de actividades.
- Excel: ExcelJS con cuatro pestañas: `Resumen Ejecutivo`, `Por Dimensión`, `Por Coordinación`, `Detalle Actividades`.
- Historial: `GET /api/v1/informes`; re-descarga por streaming: `GET /api/v1/informes/:id/descargar`.

### 3.8 Carga masiva (RF-23)
`POST /api/v1/carga-masiva` (Multer en memoria, `.xlsx`/`.csv`). El archivo se normaliza a filas clave-valor (encabezados en minúsculas). Importadores:
- **Programas:** columnas `codigo`, `nombre`, `nivel`, `coordinacion` (la coordinación se crea si no existe). Duplicado si el `codigo` ya existe en BD o se repite en el archivo.
- **Fichas:** columnas `numero_ficha`, `jornada`, `aprendices_matriculados`, `programa` (código o nombre del programa). El programa debe existir; se valida `aprendices_matriculados >= 0` y longitud del número de ficha. Duplicado si `numero_ficha` ya existe o se repite.
Respuesta con `{ procesados, creados, duplicados, errores }` y auditoría de la carga.

### 3.9 Auditoría (RNF-12)
Helper `registrarAuditoria(prisma, { accion, tabla_afectada, id_registro, id_usuario })` invocado en: creación/edición/anulación de actividad, alta/edición/eliminación de cobertura, generación de informe, creación de usuarios, escrituras de catálogos y cargas masivas. `accion ∈ { CREAR, ACTUALIZAR, ANULAR, ELIMINAR }`.

### 3.10 Seguridad y privacidad (RNF-05, RNF-06)
- bcryptjs para hash de contraseñas; JWT firmado con `JWT_SECRET` (8 h de vigencia); middleware RBAC por rol en cada endpoint.
- Ninguna tabla almacena datos personales de aprendices: la población se modela de forma agregada por ficha (`aprendices_matriculados`, `aprendices_impactados`), alineado con la Ley 1581 de 2012.

## 4. API REST (resumen)

| Método y ruta | Roles |
|---|---|
| `POST /auth/login`, `GET /auth/me` | público / autenticado |
| `GET/POST/PUT/PATCH /usuarios…` | Administrador |
| `GET /roles` | autenticado |
| `GET /catalogos` (dimensiones, tipos, coordinaciones, programas, fichas, trimestres) | autenticado |
| `POST/PUT/DELETE` de catálogos | Administrador |
| `GET /actividades` | Administrador, Coordinador, Profesional |
| `POST /actividades`, `PUT /actividades/:id` | Administrador, Profesional |
| `PATCH /actividades/:id/anular` | Administrador, Coordinador, Profesional |
| `POST /actividades/:id/cobertura`, `PUT/DELETE /actividades/cobertura/:idCobertura` | Administrador, Profesional |
| `GET /indicadores` | los 4 roles |
| `GET /informes/vista-previa`, `POST /informes/generar`, `GET /informes`, `GET /informes/:id/descargar` | Administrador, Coordinador |
| `GET /auditoria` | Administrador |
| `POST /carga-masiva` | Administrador |

## 5. Frontend

- Rutas: `/login`, `/` (dashboard), `/actividades`, `/informes`, `/catalogos`, `/carga-masiva`, `/auditoria`, `/usuarios`. Guardas `RequireAuth` y `RequireRol`.
- `AuthContext` persiste token y usuario; interceptor Axios agrega `Authorization: Bearer`.
- Dashboard: barra de filtros global (año, trimestre, dimensión, coordinación, programa, tipo), 8 tarjetas KPI con badge de variación (`N/A` cuando no hay trimestre anterior), 3 gráficos Recharts y tabla Top 10.
- Actividades: tabla con búsqueda y filtros, modal de creación/edición (React Hook Form + Zod), anulación con confirmación y gestor de cobertura con validaciones en vivo.
- Informes: selector año/trimestre, vista previa consolidada, botones de generación PDF/Excel e historial con descarga real (blob Axios).
- Catálogos: pestañas por recurso con CRUD genérico configurado por metadatos de campos.
- Identidad visual: Tailwind con `sena` (`#39A900`) y `sena-azul` (`#00324D`), fondo `#F8FAFC`, tipografía limpia, textos en español, componentes accesibles con etiquetas y foco visible.

## 6. Estrategia de riesgos

- **Sin BD disponible en CI:** la compilación (`tsc --noEmit`) no requiere conexión; los scripts de base de datos (`db push`, `seed`) se documentan en el README para ejecución local con Docker.
- **CHECKs no nativos en Prisma:** validación en capa de aplicación + `prisma/sql/checks.sql`.
- **Consistencia de informes:** el consolidado se calcula siempre desde la misma consulta fuente (`estado = 'Activa'` + trimestre), reutilizada por vista previa, PDF y Excel.


## 7. Migración al spec de base de datos MySQL (`database.spec.md`)

La especificación `database.spec.md` sustituye el modelado anterior (PostgreSQL + cobertura agregada) y pasa a ser la fuente de verdad de la persistencia:

- **Motor:** MySQL 8.0+ con `InnoDB` y `utf8mb4_unicode_ci`. El DDL oficial vive en `backend/prisma/sql/sitbi_mysql.sql` y `backend/prisma/schema.prisma` (proveedor `mysql`) es su espejo tipado para el acceso desde la API.
- **Modelo (15 tablas del spec + `informe` operativa):** `rol`, `coordinacion`, `programa_formacion`, `nivel_formacion`, `centro_formacion`, `dimension`, `tipo_actividad`, `tipo_documento`, `genero`, `usuario`, `ficha`, `historial`, `actividad`, `aprendiz`, `asistencia_actividad`, y la tabla operativa adicional `informe` (historial de reportes PDF/Excel con `anio`/`numero`, ya que el spec elimina la tabla `trimestre`).
- **Reglas aplicadas:** RN-DB-01 (FKs obligatorios de actividad), RN-DB-02 (trimestre derivado de `fecha_actividad` con `YEAR`/`QUARTER`; sin tabla `trimestre`), RN-DB-03 (`numero_ficha` único; aprendiz único por tipo y número de documento), RN-DB-04 (unicidad `(id_actividad, id_aprendiz)` validada en API y por la BD), RN-DB-05 (cálculos solo con actividades `Activa` y asistencias `Asistió`), RN-DB-06 (`historial` con valores anteriores/nuevos), RN-DB-07 (bcrypt).
- **Cálculo de indicadores con asistencia:** "aprendices impactados" = aprendices distintos con asistencia efectiva; "matriculados de ficha" = conteo de aprendices activos de la ficha (sustituye la columna agregada `aprendices_matriculados`); el control de cupo RN-04 se valida comparando asistencias efectivas de la ficha en la actividad contra los activos de esa ficha; RN-05 se computa como conteo de asistencias efectivas de la actividad.
- **Vista de consolidación:** `vw_consolidado_trimestral` agrupa por año, trimestre, dimensión y coordinación contando actividades activas y asistencias efectivas; la API replica la misma semántica para KPIs e informes.
- **Carga masiva:** además de programas y fichas (ahora con modalidad, jornada, nivel, centro y coordinación), soporta importación de aprendices con duplicados validados por `(tipo_documento, numero_documento)` y ficha existente.
- **Privacidad:** el spec incorpora datos personales del aprendiz para control interno de asistencia; todos los KPIs, gráficos e informes se calculan y publican de forma agregada (conteos), sin datos personales en reportes exportables.
