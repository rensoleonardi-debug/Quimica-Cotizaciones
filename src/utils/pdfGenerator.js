import { jsPDF } from 'jspdf';

export function formatMoney(val) {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 2,
  }).format(Number(val) || 0);
}

/**
 * Genera y descarga un Presupuesto formal en PDF tamaño A4.
 */
export function generateQuotePDF({
  presupuestoNumero,
  cliente,
  items = [],
  notas = '',
  validezDias = 15,
  empresa = {},
}) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const companyName = empresa.empresa_nombre || 'GráficaPress Taller Integral';
  const companyAddr = empresa.empresa_direccion || 'Av. Independencia 1845 · CABA';
  const companyPhone = empresa.empresa_telefono || '+54 11 4305-7720';

  // Encabezado corporativo minimalista Fluent
  doc.setFillColor(0, 103, 192);
  doc.rect(0, 0, 210, 26, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text(companyName, 14, 12);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`${companyAddr} · Tel: ${companyPhone}`, 14, 19);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(`PRESUPUESTO #${presupuestoNumero || 'BORRADOR'}`, 196, 12, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`Fecha: ${new Date().toLocaleDateString('es-AR')} · Validez: ${validezDias} días`, 196, 19, { align: 'right' });

  // Datos del cliente
  doc.setTextColor(30, 30, 30);
  doc.setFillColor(243, 243, 243);
  doc.roundedRect(14, 32, 182, 22, 2, 2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(`Cliente: ${cliente?.razon_social || 'Consumidor Final'}`, 18, 39);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`CUIT/DNI: ${cliente?.cuit_dni || '-'}   ·   Email: ${cliente?.email || '-'}`, 18, 45);
  doc.text(`Dirección: ${cliente?.direccion || '-'}   ·   Lista: ${cliente?.lista_nombre || 'Minorista'}`, 18, 50);

  // Tabla de ítems
  let y = 62;
  doc.setFillColor(230, 236, 244);
  doc.rect(14, y, 182, 8, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('Descripción / Especificación', 17, y + 5.5);
  doc.text('Cant.', 120, y + 5.5, { align: 'right' });
  doc.text('Pliegos/m²', 146, y + 5.5, { align: 'right' });
  doc.text('Unitario', 170, y + 5.5, { align: 'right' });
  doc.text('Subtotal', 193, y + 5.5, { align: 'right' });
  y += 12;

  let total = 0;
  doc.setFont('helvetica', 'normal');
  items.forEach((it, idx) => {
    if (y > 255) {
      doc.addPage();
      y = 20;
    }
    total += Number(it.subtotalVenta) || 0;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text(`${idx + 1}. ${it.descripcion} (${it.motor})`, 17, y);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    const spec = `${it.anchoMm}x${it.altoMm} mm · ${it.sustratoNombre || 'Sustrato estándar'} · ${it.posesPorPliego} poses/pliego`;
    doc.text(spec.slice(0, 68), 17, y + 4.5);

    doc.setFontSize(9);
    doc.text(String(it.cantidad), 120, y + 2, { align: 'right' });
    doc.text(String(it.pliegosTotales), 146, y + 2, { align: 'right' });
    doc.text(formatMoney(it.precioUnitario), 170, y + 2, { align: 'right' });
    doc.setFont('helvetica', 'bold');
    doc.text(formatMoney(it.subtotalVenta), 193, y + 2, { align: 'right' });
    doc.setFont('helvetica', 'normal');

    doc.setDrawColor(225, 225, 225);
    doc.line(14, y + 8, 196, y + 8);
    y += 12;
  });

  // Totales y observaciones
  y += 4;
  doc.setFillColor(245, 248, 252);
  doc.roundedRect(126, y, 70, 18, 2, 2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(0, 103, 192);
  doc.text('TOTAL PRESUPUESTO:', 130, y + 7);
  doc.setFontSize(13);
  doc.text(formatMoney(total), 192, y + 14, { align: 'right' });

  if (notas) {
    doc.setTextColor(60, 60, 60);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text('Observaciones:', 14, y + 5);
    doc.setFont('helvetica', 'normal');
    doc.text(doc.splitTextToSize(notas, 105), 14, y + 10);
  }

  doc.save(`Presupuesto_${presupuestoNumero || 'GraficaPress'}.pdf`);
}

/**
 * Genera PDF de Ticket Térmico 80mm para impresoras POS / descarga.
 */
export function generateThermalTicketPDF(ticket) {
  const heightMm = Math.max(130, 85 + (ticket.items?.length || 1) * 10);
  const doc = new jsPDF({ unit: 'mm', format: [80, heightMm] });
  let y = 8;
  doc.setFont('courier', 'bold');
  doc.setFontSize(11);
  doc.text(ticket.empresaNombre || 'GRAFICAPRESS ERP', 40, y, { align: 'center' });
  y += 5;
  doc.setFont('courier', 'normal');
  doc.setFontSize(8);
  doc.text(ticket.empresaDireccion || 'Av. Independencia 1845', 40, y, { align: 'center' });
  y += 4;
  doc.text('--------------------------------------', 40, y, { align: 'center' });
  y += 4;
  doc.text(`Ticket #${ticket.numero} · ${new Date().toLocaleString('es-AR')}`, 4, y);
  y += 4;
  doc.text(`Cliente: ${(ticket.clienteNombre || 'Consumidor Final').slice(0, 28)}`, 4, y);
  y += 4;
  doc.text(`Pago: ${ticket.medioPago}`, 4, y);
  y += 4;
  doc.text('--------------------------------------', 40, y, { align: 'center' });
  y += 5;

  for (const item of ticket.items || []) {
    doc.text(`${item.cantidad}x ${item.nombre.slice(0, 24)}`, 4, y);
    doc.text(formatMoney(item.subtotal), 76, y, { align: 'right' });
    y += 5;
  }

  doc.text('--------------------------------------', 40, y, { align: 'center' });
  y += 5;
  doc.setFont('courier', 'bold');
  doc.setFontSize(10);
  doc.text('TOTAL:', 4, y);
  doc.text(formatMoney(ticket.total), 76, y, { align: 'right' });
  y += 8;
  doc.setFont('courier', 'normal');
  doc.setFontSize(8);
  doc.text('Documento no válido como factura', 40, y, { align: 'center' });

  doc.save(`Ticket_80mm_${ticket.numero}.pdf`);
}

export function buildThermalTicketHTML(ticket) {
  const rows = (ticket.items || [])
    .map(
      (i) => `
      <tr>
        <td style="padding:3px 0;">${i.cantidad}x ${i.nombre}</td>
        <td style="text-align:right;padding:3px 0;">${formatMoney(i.subtotal)}</td>
      </tr>`
    )
    .join('');

  return `
  <!doctype html>
  <html>
  <head><meta charset="utf-8"><style>
    body { width: 72mm; margin: 0 auto; font-family: 'Consolas', monospace; font-size: 11px; color: #000; }
    h2 { margin: 4px 0; font-size: 13px; text-align: center; }
    .line { border-top: 1px dashed #000; margin: 6px 0; }
    table { width: 100%; border-collapse: collapse; }
  </style></head>
  <body>
    <h2>${ticket.empresaNombre || 'GRAFICAPRESS ERP'}</h2>
    <div style="text-align:center;font-size:10px;">${ticket.empresaDireccion || 'Av. Independencia 1845'}</div>
    <div class="line"></div>
    <div>Ticket #${ticket.numero} · ${new Date().toLocaleString('es-AR')}</div>
    <div>Cliente: ${ticket.clienteNombre || 'Consumidor Final'}</div>
    <div>Pago: ${ticket.medioPago}</div>
    <div class="line"></div>
    <table>${rows}</table>
    <div class="line"></div>
    <div style="display:flex;justify-content:space-between;font-weight:bold;font-size:13px;">
      <span>TOTAL</span><span>${formatMoney(ticket.total)}</span>
    </div>
    <div style="text-align:center;margin-top:10px;font-size:10px;">¡Gracias por confiar en nuestro taller!</div>
  </body>
  </html>`;
}
