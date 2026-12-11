import fs from 'fs';
import PDFDocument from 'pdfkit';
import { ResumenInforme } from './informes';

const VERDE_SENA = '#39A900';
const AZUL_SENA = '#00324D';

function filaTabla(doc: PDFKit.PDFDocument, columnas: string[], anchos: number[], y: number): void {
  let x = doc.page.margins.left;
  columnas.forEach((texto, i) => {
    doc.fillColor('#111827').fontSize(9).text(texto, x, y, { width: anchos[i], ellipsis: true, lineBreak: false });
    x += anchos[i];
  });
}

function encabezadoTabla(doc: PDFKit.PDFDocument, columnas: string[], anchos: number[], y: number): number {
  let x = doc.page.margins.left;
  doc.save().fillColor(AZUL_SENA).rect(doc.page.margins.left, y - 3, anchos.reduce((s, a) => s + a, 0), 16).fill().restore();
  columnas.forEach((texto, i) => {
    doc.fillColor('#FFFFFF').fontSize(9).text(texto, x, y + 1, { width: anchos[i], lineBreak: false });
    x += anchos[i];
  });
  return y + 22;
}

/** Genera el PDF institucional del informe trimestral (HU-03). */
export function generarPdfInforme(resumen: ResumenInforme, ruta: string): Promise<void> {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ size: 'A4', margins: { top: 40, bottom: 40, left: 40, right: 40 } });
      const stream = fs.createWriteStream(ruta);
      doc.pipe(stream);
      stream.on('finish', () => resolve());
      stream.on('error', reject);

      // Encabezado institucional SENA
      doc.rect(0, 0, doc.page.width, 70).fill(AZUL_SENA);
      doc.fillColor('#FFFFFF').fontSize(16).text('SERVICIO NACIONAL DE APRENDIZAJE — SENA', 40, 18, { align: 'left' });
      doc.fontSize(11).fillColor(VERDE_SENA).text('SITBI — Informe Trimestral de Bienestar al Aprendiz', 40, 42);
      doc.rect(0, 70, doc.page.width, 6).fill(VERDE_SENA);

      doc.moveDown(3);
      doc.fillColor('#111827').fontSize(13).text(
        `Consolidado ${resumen.periodo.anio} — Trimestre ${resumen.periodo.numero} (del ${resumen.periodo.fecha_inicio} al ${resumen.periodo.fecha_fin})`,
        { align: 'left' },
      );
      doc.moveDown(1);

      // Resumen ejecutivo (KPIs)
      doc.fontSize(12).fillColor(AZUL_SENA).text('Resumen ejecutivo de indicadores');
      doc.moveDown(0.5);
      const kpis: Array<[string, string]> = [
        ['Total de actividades activas', String(resumen.kpis.totalActividades)],
        ['Aprendices impactados', String(resumen.kpis.totalAprendices)],
        ['Fichas impactadas', String(resumen.kpis.totalFichas)],
        ['Porcentaje de cobertura', resumen.kpis.porcentajeCobertura !== null ? `${resumen.kpis.porcentajeCobertura}%` : 'N/A'],
        ['Promedio de aprendices por actividad', resumen.kpis.promedioAprendicesPorActividad !== null ? String(resumen.kpis.promedioAprendicesPorActividad) : 'N/A'],
      ];
      kpis.forEach(([etiqueta, valor]) => {
        doc.fillColor('#111827').fontSize(10).text(`• ${etiqueta}: ${valor}`);
      });
      doc.moveDown(1);

      // Tabla por dimensión
      doc.fontSize(12).fillColor(AZUL_SENA).text('Participación por dimensión');
      doc.moveDown(0.5);
      let y = doc.y;
      const anchosDim = [200, 100, 100, 110];
      y = encabezadoTabla(doc, ['Dimensión', 'Actividades', 'Aprendices', '% participación'], anchosDim, y);
      for (const d of resumen.porDimension) {
        filaTabla(doc, [d.nombre, String(d.actividades), String(d.aprendices), `${d.porcentajeAprendices}%`], anchosDim, y);
        y += 16;
      }
      doc.moveDown(1);

      // Tabla por coordinación
      doc.fontSize(12).fillColor(AZUL_SENA).text('Cobertura por coordinación');
      doc.moveDown(0.5);
      y = doc.y;
      const anchosCoord = [210, 100, 110, 90];
      y = encabezadoTabla(doc, ['Coordinación', 'Impactados', 'Matriculados', '% cobertura'], anchosCoord, y);
      for (const c of resumen.porCoordinacion) {
        filaTabla(
          doc,
          [c.nombre, String(c.impactados), String(c.matriculados), c.porcentajeCobertura !== null ? `${c.porcentajeCobertura}%` : 'N/A'],
          anchosCoord,
          y,
        );
        y += 16;
      }
      doc.moveDown(1);

      // Detalle de actividades
      doc.addPage();
      doc.fontSize(12).fillColor(AZUL_SENA).text('Detalle de actividades del trimestre');
      doc.moveDown(0.5);
      y = doc.y;
      const anchosAct = [190, 90, 90, 60, 50, 60];
      y = encabezadoTabla(doc, ['Actividad', 'Dimensión', 'Tipo', 'Fecha', 'Fichas', 'Aprendices'], anchosAct, y);
      for (const a of resumen.actividades) {
        if (y > doc.page.height - 60) {
          doc.addPage();
          y = 60;
        }
        filaTabla(doc, [a.nombre, a.dimension, a.tipo, a.fecha, String(a.fichas), String(a.aprendices)], anchosAct, y);
        y += 16;
      }

      // Pie institucional
      doc.moveDown(2);
      doc.fontSize(8).fillColor('#6B7280').text(
        'SITBI — Reto D SENA. Reporte con datos agregados por ficha conforme a la Ley 1581 de 2012.',
        40,
        doc.page.height - 50,
        { width: doc.page.width - 80, align: 'center' },
      );
      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}
