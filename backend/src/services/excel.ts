import ExcelJS from 'exceljs';
import { ResumenInforme } from './informes';

/** Genera el Excel (.xlsx) multi-pestaña del informe trimestral (HU-03). */
export async function generarExcelInforme(resumen: ResumenInforme, ruta: string): Promise<void> {
  const libro = new ExcelJS.Workbook();
  libro.creator = 'SITBI — SENA';
  libro.created = new Date();

  // Pestaña 1: Resumen Ejecutivo
  const hoja1 = libro.addWorksheet('Resumen Ejecutivo');
  hoja1.columns = [
    { header: 'Indicador', key: 'indicador', width: 45 },
    { header: 'Valor', key: 'valor', width: 20 },
  ];
  hoja1.addRow({ indicador: 'Año', valor: resumen.periodo.anio });
  hoja1.addRow({ indicador: 'Trimestre', valor: resumen.periodo.numero });
  hoja1.addRow({ indicador: 'Fecha inicio', valor: resumen.periodo.fecha_inicio });
  hoja1.addRow({ indicador: 'Fecha fin', valor: resumen.periodo.fecha_fin });
  hoja1.addRow({ indicador: 'Total de actividades activas', valor: resumen.kpis.totalActividades });
  hoja1.addRow({ indicador: 'Aprendices impactados', valor: resumen.kpis.totalAprendices });
  hoja1.addRow({ indicador: 'Fichas impactadas', valor: resumen.kpis.totalFichas });
  hoja1.addRow({
    indicador: 'Porcentaje de cobertura',
    valor: resumen.kpis.porcentajeCobertura !== null ? `${resumen.kpis.porcentajeCobertura}%` : 'N/A',
  });
  hoja1.addRow({
    indicador: 'Promedio de aprendices por actividad',
    valor: resumen.kpis.promedioAprendicesPorActividad ?? 'N/A',
  });
  hoja1.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  hoja1.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF00324D' } };

  // Pestaña 2: Por Dimensión
  const hoja2 = libro.addWorksheet('Por Dimensión');
  hoja2.columns = [
    { header: 'Dimensión', key: 'nombre', width: 32 },
    { header: 'Actividades', key: 'actividades', width: 15 },
    { header: 'Aprendices', key: 'aprendices', width: 15 },
    { header: '% Participación', key: 'porcentaje', width: 16 },
  ];
  for (const d of resumen.porDimension) {
    hoja2.addRow({ nombre: d.nombre, actividades: d.actividades, aprendices: d.aprendices, porcentaje: `${d.porcentajeAprendices}%` });
  }
  hoja2.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  hoja2.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF39A900' } };

  // Pestaña 3: Por Coordinación
  const hoja3 = libro.addWorksheet('Por Coordinación');
  hoja3.columns = [
    { header: 'Coordinación', key: 'nombre', width: 42 },
    { header: 'Aprendices impactados', key: 'impactados', width: 22 },
    { header: 'Aprendices matriculados', key: 'matriculados', width: 24 },
    { header: '% Cobertura', key: 'porcentaje', width: 14 },
  ];
  for (const c of resumen.porCoordinacion) {
    hoja3.addRow({
      nombre: c.nombre,
      impactados: c.impactados,
      matriculados: c.matriculados,
      porcentaje: c.porcentajeCobertura !== null ? `${c.porcentajeCobertura}%` : 'N/A',
    });
  }
  hoja3.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  hoja3.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF00324D' } };

  // Pestaña 4: Detalle Actividades
  const hoja4 = libro.addWorksheet('Detalle Actividades');
  hoja4.columns = [
    { header: 'Actividad', key: 'nombre', width: 46 },
    { header: 'Dimensión', key: 'dimension', width: 18 },
    { header: 'Tipo', key: 'tipo', width: 24 },
    { header: 'Fecha', key: 'fecha', width: 14 },
    { header: 'Fichas', key: 'fichas', width: 10 },
    { header: 'Aprendices impactados', key: 'aprendices', width: 22 },
  ];
  for (const a of resumen.actividades) {
    hoja4.addRow(a);
  }
  hoja4.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  hoja4.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF39A900' } };

  await libro.xlsx.writeFile(ruta);
}
