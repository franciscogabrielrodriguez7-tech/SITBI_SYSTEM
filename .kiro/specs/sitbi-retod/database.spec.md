# Especificación Técnica de Base de Datos (`database.spec.md`)

**Sistema:** SITBI — Sistema Automatizado de Consolidación e Informes Trimestrales de Bienestar al Aprendiz (Reto D · SENA)

**Motor:** MySQL 8.0+ (`InnoDB`, codificación `utf8mb4_unicode_ci`)

**Enfoque:** Spec-Driven Development (SDD)

## 1. Propósito y Alcance de Persistencia

Definir el esquema relacional normalizado, las restricciones de integridad referencial, las reglas de unicidad y las consultas históricas para soportar el registro de actividades institucionales de Bienestar al Aprendiz, el control de asistencia individual por ficha y la consolidación de indicadores e informes trimestrales (`T1`–`T4`).

## 2. Reglas de Integridad y Negocio del Modelo (`RN-DB`)

* **RN-DB-01 (Clasificación obligatoria de actividad):** Toda fila en `actividad` debe referenciar un usuario registrador (`usuario`), una dimensión (`dimension`) y un tipo de actividad (`tipo_actividad`) válidos.

* **RN-DB-02 (Cálculo automático de trimestre):** El periodo trimestral (`T1` ene–mar, `T2` abr–jun, `T3` jul–sep, `T4` oct–dic) se deriva de `actividad.fecha_actividad` mediante `YEAR(fecha_actividad)` y `QUARTER(fecha_actividad)`.

* **RN-DB-03 (Unicidad de ficha y aprendiz):** `ficha.numero_ficha` es único a nivel institucional (`UK`). Un aprendiz no puede duplicarse bajo la misma combinación `(id_tipo_documento, numero_documento)`.

* **RN-DB-04 (No duplicidad de asistencia por actividad):** La restricción `UNIQUE (id_actividad, id_aprendiz)` en `asistencia_actividad` impide registrar dos veces al mismo aprendiz dentro de la misma actividad.

* **RN-DB-05 (Vigencia en reportes):** Solo los registros con `actividad.estado = 'Activa'` y `asistencia_actividad.estado_asistencia = 'Asistió'` computan en indicadores e informes trimestrales.

* **RN-DB-06 (Trazabilidad y auditoría):** Toda creación, edición o anulación de registros críticos debe quedar auditada en `historial` con `id_usuario`, `entidad_afectada`, `id_registro_afectado`, `accion`, `descripcion`, `fecha_evento`, `valores_anteriores` y `valores_nuevos`.

* **RN-DB-07 (Seguridad de credenciales):** `usuario.contrasena_hash` almacena únicamente resúmenes criptográficos seguros con sal (`bcrypt` / `Argon2id`); nunca contraseñas en texto plano.

## 3. Especificación de Entidades y Contratos de Tablas

### 3.1 Catálogos y Tablas Maestras

| Tabla | Llave Primaria (`PK`) | Atributos Obligatorios (`NOT NULL`) | Restricciones Únicas (`UK`) |
| ----- | ----- | ----- | ----- |
| `rol` | `id_rol` | `nombre` | `nombre` |
| `coordinacion` | `id_coordinacion` | `nombre` | `nombre` |
| `programa_formacion` | `id_programa_formacion` | `codigo_programa`, `nombre`, `estado` | `codigo_programa` |
| `nivel_formacion` | `id_nivel_formacion` | `nombre` | `nombre` |
| `centro_formacion` | `id_centro_formacion` | `codigo_centro`, `nombre` | `codigo_centro` |
| `dimension` | `id_dimension` | `nombre` | `nombre` |
| `tipo_actividad` | `id_tipo_actividad` | `nombre` | `nombre` |
| `tipo_documento` | `id_tipo_documento` | `codigo`, `nombre` | `codigo` |
| `genero` | `id_genero` | `nombre` | `nombre` |

### 3.2 Tablas Transaccionales y de Gestión

| Tabla | Llave Primaria (`PK`) | Llaves Foráneas (`FK`) | Reglas de Borrado / Actualización |
| ----- | ----- | ----- | ----- |
| `usuario` | `id_usuario` | `id_rol -> rol(id_rol)` | `ON UPDATE CASCADE`, `ON DELETE RESTRICT` |
| `ficha` | `id_ficha` | `id_coordinacion`, `id_programa_formacion`, `id_nivel_formacion`, `id_centro_formacion` | `ON UPDATE CASCADE`, `ON DELETE RESTRICT` |
| `historial` | `id_historial` | `id_usuario -> usuario(id_usuario)` | `ON UPDATE CASCADE`, `ON DELETE RESTRICT` |
| `actividad` | `id_actividad` | `id_usuario`, `id_dimension`, `id_tipo_actividad` | `ON UPDATE CASCADE`, `ON DELETE RESTRICT` |
| `aprendiz` | `id_aprendiz` | `id_ficha`, `id_tipo_documento`, `id_genero` | `ON UPDATE CASCADE`, `ON DELETE RESTRICT` |
| `asistencia_actividad` | `id_asistencia` | `id_actividad` (`ON DELETE CASCADE`), `id_aprendiz` (`ON DELETE RESTRICT`) | `UNIQUE (id_actividad, id_aprendiz)` |

## 4. Script DDL Oficial (MySQL 8.0+)

El script DDL oficial (`backend/prisma/sql/sitbi_mysql.sql`) crea la base `sitbi_db` con `utf8mb4_unicode_ci`, las quince tablas del modelo con motor `InnoDB`, sus llaves primarias autoincrementales, restricciones únicas (`rol.nombre`, `coordinacion.nombre`, `programa_formacion.codigo_programa`, `nivel_formacion.nombre`, `centro_formacion.codigo_centro`, `dimension.nombre`, `tipo_actividad.nombre`, `tipo_documento.codigo`, `genero.nombre`, `usuario.correo_electronico`, `ficha.numero_ficha`, `aprendiz(id_tipo_documento, numero_documento)`, `asistencia_actividad(id_actividad, id_aprendiz)`), las llaves foráneas con `ON UPDATE CASCADE / ON DELETE RESTRICT` (y `ON DELETE CASCADE` únicamente en `asistencia_actividad.id_actividad`), los índices `idx_actividad_fecha`, `idx_actividad_estado`, `idx_historial_entidad` e `idx_aprendiz_documento`, y la vista `vw_consolidado_trimestral` que consolida por año, trimestre (`T1`–`T4`), dimensión y coordinación contando únicamente actividades activas y asistencias efectivas (`estado_asistencia = 'Asistió'`).

Además del DDL oficial, el proyecto mantiene un esquema Prisma equivalente (`backend/prisma/schema.prisma`, proveedor `mysql`) para el acceso tipado desde la API, y la tabla operativa adicional `informe` para el historial de informes generados (PDF/Excel), con columnas `anio` y `numero` del periodo en lugar de una tabla `trimestre`, conforme a la regla RN-DB-02 de derivación automática del trimestre.

## 5. Criterios de Verificación de Base de Datos (Dado / Cuando / Entonces)

1. **Unicidad de participación (`uq_asistencia_actividad_aprendiz`):**

   **Dado** un aprendiz ya registrado en `asistencia_actividad` para una `id_actividad`, **cuando** se intenta insertar nuevamente el mismo par `(id_actividad, id_aprendiz)`, **entonces** el motor rechaza la operación con error de clave duplicada (`1062`). La API valida esta regla antes de insertar y devuelve un mensaje en español.

2. **Integridad referencial en catálogos (`ON DELETE RESTRICT`):**

   **Dado** un catálogo (`dimension`, `rol`, `ficha`) con registros hijos asociados, **cuando** se intenta eliminar el registro padre directamente, **entonces** la base de datos bloquea el borrado físico para preservar la integridad histórica (se debe usar inactivación lógica vía `estado`). La API devuelve `409` con mensaje explicando la restricción.

3. **Consolidación trimestral automática (`vw_consolidado_trimestral`):**

   **Dado** un conjunto de actividades en estado `'Activa'` y `'Anulada'`, **cuando** se consulta `vw_consolidado_trimestral`, **entonces** solo se contabilizan actividades activas y asistencias efectivas agrupadas por año, trimestre (`T1`–`T4`), dimensión y coordinación.

## 6. Nota de cumplimiento de privacidad

La adopción de este spec incorpora datos personales del aprendiz (`nombre`, `numero_documento`, `correo_electronico`, `telefono`), lo que sustituye el modelado exclusivamente agregado de la iteración anterior. Para mantener el cumplimiento de la Ley 1581 de 2012 se aplican mitigaciones obligatorias: los datos personales se usan solo para el control interno de asistencia; todos los indicadores, KPIs, informes PDF/Excel y gráficos del dashboard se calculan y publican de forma agregada (conteos por actividad, ficha, dimensión y coordinación), y ningún reporte exportable incluye datos personales identificables.
