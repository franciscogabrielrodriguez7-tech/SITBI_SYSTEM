-- Recreación de la vista de consolidación trimestral compatible con ONLY_FULL_GROUP_BY (MySQL 8).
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
