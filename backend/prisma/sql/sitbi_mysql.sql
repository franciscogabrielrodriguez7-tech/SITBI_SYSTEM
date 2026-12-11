-- ============================================================================
-- BASE DE DATOS: SITBI (Sistema Automatizado de Consolidación e Informes
-- Trimestrales de Bienestar al Aprendiz - SENA)
-- Motor: MySQL 8.0+ (InnoDB / utf8mb4)
-- ============================================================================

CREATE DATABASE IF NOT EXISTS sitbi_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE sitbi_db;

-- ----------------------------------------------------------------------------
-- 1. TABLAS CATÁLOGO / MAESTRAS INDEPENDIENTES
-- ----------------------------------------------------------------------------

CREATE TABLE rol (
    id_rol INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(80) NOT NULL UNIQUE,
    descripcion VARCHAR(255) NULL
) ENGINE=InnoDB;

CREATE TABLE coordinacion (
    id_coordinacion INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(150) NOT NULL UNIQUE,
    descripcion VARCHAR(255) NULL
) ENGINE=InnoDB;

CREATE TABLE programa_formacion (
    id_programa_formacion INT AUTO_INCREMENT PRIMARY KEY,
    codigo_programa VARCHAR(30) NOT NULL UNIQUE,
    nombre VARCHAR(200) NOT NULL,
    estado VARCHAR(30) NOT NULL DEFAULT 'Activo'
) ENGINE=InnoDB;

CREATE TABLE nivel_formacion (
    id_nivel_formacion INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL UNIQUE,
    descripcion VARCHAR(255) NULL
) ENGINE=InnoDB;

CREATE TABLE centro_formacion (
    id_centro_formacion INT AUTO_INCREMENT PRIMARY KEY,
    codigo_centro VARCHAR(30) NOT NULL UNIQUE,
    nombre VARCHAR(200) NOT NULL,
    ubicacion VARCHAR(200) NULL
) ENGINE=InnoDB;

CREATE TABLE dimension (
    id_dimension INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(120) NOT NULL UNIQUE,
    descripcion VARCHAR(255) NULL
) ENGINE=InnoDB;

CREATE TABLE tipo_actividad (
    id_tipo_actividad INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(120) NOT NULL UNIQUE,
    descripcion VARCHAR(255) NULL
) ENGINE=InnoDB;

CREATE TABLE tipo_documento (
    id_tipo_documento INT AUTO_INCREMENT PRIMARY KEY,
    codigo VARCHAR(10) NOT NULL UNIQUE,
    nombre VARCHAR(80) NOT NULL
) ENGINE=InnoDB;

CREATE TABLE genero (
    id_genero INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(50) NOT NULL UNIQUE
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 2. TABLAS CON DEPENDENCIAS DE PRIMER NIVEL
-- ----------------------------------------------------------------------------

CREATE TABLE usuario (
    id_usuario INT AUTO_INCREMENT PRIMARY KEY,
    id_rol INT NOT NULL,
    nombre VARCHAR(100) NOT NULL,
    apellido VARCHAR(100) NOT NULL,
    correo_electronico VARCHAR(150) NOT NULL UNIQUE,
    contrasena_hash VARCHAR(255) NOT NULL,
    estado VARCHAR(30) NOT NULL DEFAULT 'Activo',
    CONSTRAINT fk_usuario_rol
        FOREIGN KEY (id_rol) REFERENCES rol(id_rol)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE ficha (
    id_ficha INT AUTO_INCREMENT PRIMARY KEY,
    id_coordinacion INT NOT NULL,
    id_programa_formacion INT NOT NULL,
    id_nivel_formacion INT NOT NULL,
    id_centro_formacion INT NOT NULL,
    numero_ficha VARCHAR(20) NOT NULL UNIQUE,
    modalidad_formacion VARCHAR(40) NOT NULL,
    jornada_formacion VARCHAR(40) NOT NULL,
    estado VARCHAR(30) NOT NULL DEFAULT 'Activa',
    CONSTRAINT fk_ficha_coordinacion
        FOREIGN KEY (id_coordinacion) REFERENCES coordinacion(id_coordinacion)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,
    CONSTRAINT fk_ficha_programa
        FOREIGN KEY (id_programa_formacion) REFERENCES programa_formacion(id_programa_formacion)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,
    CONSTRAINT fk_ficha_nivel
        FOREIGN KEY (id_nivel_formacion) REFERENCES nivel_formacion(id_nivel_formacion)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,
    CONSTRAINT fk_ficha_centro
        FOREIGN KEY (id_centro_formacion) REFERENCES centro_formacion(id_centro_formacion)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 3. TABLAS OPERATIVAS Y DE TRAZABILIDAD
-- ----------------------------------------------------------------------------

CREATE TABLE historial (
    id_historial INT AUTO_INCREMENT PRIMARY KEY,
    id_usuario INT NOT NULL,
    entidad_afectada VARCHAR(80) NOT NULL,
    id_registro_afectado INT NOT NULL,
    accion VARCHAR(50) NOT NULL,
    descripcion VARCHAR(255) NULL,
    fecha_evento DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    valores_anteriores TEXT NULL,
    valores_nuevos TEXT NULL,
    CONSTRAINT fk_historial_usuario
        FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE actividad (
    id_actividad INT AUTO_INCREMENT PRIMARY KEY,
    id_usuario INT NOT NULL,
    id_dimension INT NOT NULL,
    id_tipo_actividad INT NOT NULL,
    nombre VARCHAR(200) NOT NULL,
    fecha_actividad DATE NOT NULL,
    lugar VARCHAR(200) NOT NULL,
    descripcion TEXT NULL,
    objetivo TEXT NOT NULL,
    estado VARCHAR(30) NOT NULL DEFAULT 'Activa',
    CONSTRAINT fk_actividad_usuario
        FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,
    CONSTRAINT fk_actividad_dimension
        FOREIGN KEY (id_dimension) REFERENCES dimension(id_dimension)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,
    CONSTRAINT fk_actividad_tipo
        FOREIGN KEY (id_tipo_actividad) REFERENCES tipo_actividad(id_tipo_actividad)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE aprendiz (
    id_aprendiz INT AUTO_INCREMENT PRIMARY KEY,
    id_ficha INT NOT NULL,
    id_tipo_documento INT NOT NULL,
    id_genero INT NOT NULL,
    numero_documento VARCHAR(30) NOT NULL,
    nombre VARCHAR(150) NOT NULL,
    correo_electronico VARCHAR(150) NULL,
    telefono VARCHAR(30) NULL,
    estado VARCHAR(30) NOT NULL DEFAULT 'Activo',
    CONSTRAINT uq_aprendiz_documento UNIQUE (id_tipo_documento, numero_documento),
    CONSTRAINT fk_aprendiz_ficha
        FOREIGN KEY (id_ficha) REFERENCES ficha(id_ficha)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,
    CONSTRAINT fk_aprendiz_tipo_documento
        FOREIGN KEY (id_tipo_documento) REFERENCES tipo_documento(id_tipo_documento)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,
    CONSTRAINT fk_aprendiz_genero
        FOREIGN KEY (id_genero) REFERENCES genero(id_genero)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 4. TABLA DE ASISTENCIA / PARTICIPACIÓN POR ACTIVIDAD
-- ----------------------------------------------------------------------------

CREATE TABLE asistencia_actividad (
    id_asistencia INT AUTO_INCREMENT PRIMARY KEY,
    id_actividad INT NOT NULL,
    id_aprendiz INT NOT NULL,
    fecha_registro DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    estado_asistencia VARCHAR(30) NOT NULL DEFAULT 'Asistió',
    CONSTRAINT uq_asistencia_actividad_aprendiz UNIQUE (id_actividad, id_aprendiz),
    CONSTRAINT fk_asistencia_actividad
        FOREIGN KEY (id_actividad) REFERENCES actividad(id_actividad)
        ON UPDATE CASCADE
        ON DELETE CASCADE,
    CONSTRAINT fk_asistencia_aprendiz
        FOREIGN KEY (id_aprendiz) REFERENCES aprendiz(id_aprendiz)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 5. ÍNDICES Y VISTA DE CONSOLIDACIÓN TRIMESTRAL
-- ----------------------------------------------------------------------------

CREATE INDEX idx_actividad_fecha ON actividad(fecha_actividad);
CREATE INDEX idx_actividad_estado ON actividad(estado);
CREATE INDEX idx_historial_entidad ON historial(entidad_afectada, id_registro_afectado);
CREATE INDEX idx_aprendiz_documento ON aprendiz(numero_documento);

CREATE OR REPLACE VIEW vw_consolidado_trimestral AS
SELECT
    base.anio AS anio,
    CONCAT('T', base.numero) AS trimestre,
    d.nombre AS dimension,
    c.nombre AS coordinacion,
    COUNT(DISTINCT base.id_actividad) AS total_actividades,
    COUNT(DISTINCT aa.id_aprendiz) AS aprendices_impactados,
    COUNT(DISTINCT ap.id_ficha) AS fichas_impactadas
FROM (
    SELECT
        id_actividad,
        id_dimension,
        YEAR(fecha_actividad) AS anio,
        QUARTER(fecha_actividad) AS numero
    FROM actividad
    WHERE estado = 'Activa'
) base
JOIN dimension d ON d.id_dimension = base.id_dimension
LEFT JOIN asistencia_actividad aa
    ON aa.id_actividad = base.id_actividad
    AND aa.estado_asistencia = 'Asistió'
LEFT JOIN aprendiz ap ON ap.id_aprendiz = aa.id_aprendiz
LEFT JOIN ficha f ON f.id_ficha = ap.id_ficha
LEFT JOIN coordinacion c ON c.id_coordinacion = f.id_coordinacion
GROUP BY
    base.anio,
    base.numero,
    d.id_dimension,
    c.id_coordinacion;

-- ----------------------------------------------------------------------------
-- 6. TABLA OPERATIVA ADICIONAL: HISTORIAL DE INFORMES GENERADOS (PDF/XLSX)
-- ----------------------------------------------------------------------------

CREATE TABLE informe (
    id_informe INT AUTO_INCREMENT PRIMARY KEY,
    fecha_generacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    formato VARCHAR(10) NOT NULL,
    total_actividades INT NOT NULL,
    total_aprendices INT NOT NULL,
    total_fichas INT NOT NULL,
    ruta_archivo VARCHAR(255) NULL,
    anio INT NOT NULL,
    numero INT NOT NULL,
    id_usuario INT NOT NULL,
    CONSTRAINT fk_informe_usuario
        FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE INDEX idx_informe_periodo ON informe(anio, numero);
