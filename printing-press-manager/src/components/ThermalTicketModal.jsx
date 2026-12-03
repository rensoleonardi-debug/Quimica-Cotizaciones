import React from 'react';
import { Printer, Download } from 'lucide-react';
import FluentModal from './ui/FluentModal';
import { buildThermalTicketHTML, generateThermalTicketPDF, formatMoney } from '../utils/pdfGenerator';
import { erpBridge } from '../services/ipcBridge';

export default function ThermalTicketModal({ open, onClose, ticket }) {
  if (!ticket) return null;

  const handlePrint = async () => {
    const html = buildThermalTicketHTML(ticket);
    await erpBridge.printThermalTicket(html);
  };

  return (
    <FluentModal
      open={open}
      onClose={onClose}
      title={`Ticket Térmico 80 mm · #${ticket.numero}`}
      subtitle="Vista previa de impresión térmica POS"
      widthClass="max-w-md"
      footer={
        <>
          <button
            type="button"
            onClick={() => generateThermalTicketPDF(ticket)}
            className="h-8 px-3 rounded text-xs font-medium bg-white dark:bg-[#323232] border border-black/[0.1] dark:border-white/[0.1] inline-flex items-center gap-1.5 hover:bg-black/[0.04]"
          >
            <Download className="w-3.5 h-3.5" />
            Descargar PDF 80mm
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="h-8 px-3.5 rounded text-xs font-medium bg-[#0067C0] hover:bg-[#005A9E] text-white inline-flex items-center gap-1.5"
          >
            <Printer className="w-3.5 h-3.5" />
            Imprimir Ticket
          </button>
        </>
      }
    >
      <div className="mx-auto w-[300px] bg-[#FFFDF7] text-[#1A1A1A] font-mono text-[11px] p-4 rounded border border-black/15 shadow-sm">
        <div className="text-center font-bold text-sm">{ticket.empresaNombre || 'GRAFICAPRESS ERP'}</div>
        <div className="text-center text-[10px] text-[#555]">{ticket.empresaDireccion || 'Av. Independencia 1845'}</div>
        <div className="border-t border-dashed border-black/30 my-2.5" />
        <div className="flex justify-between">
          <span>Ticket #{ticket.numero}</span>
          <span>{new Date().toLocaleDateString('es-AR')}</span>
        </div>
        <div>Cliente: {ticket.clienteNombre}</div>
        <div>Medio: {ticket.medioPago}</div>
        <div className="border-t border-dashed border-black/30 my-2.5" />
        <div className="space-y-1">
          {(ticket.items || []).map((it, idx) => (
            <div key={idx} className="flex justify-between gap-2 tabular-nums">
              <span className="truncate">{it.cantidad}x {it.nombre}</span>
              <span className="shrink-0">{formatMoney(it.subtotal)}</span>
            </div>
          ))}
        </div>
        <div className="border-t border-dashed border-black/30 my-2.5" />
        <div className="flex justify-between font-bold text-xs tabular-nums">
          <span>TOTAL</span>
          <span>{formatMoney(ticket.total)}</span>
        </div>
        <div className="text-center text-[10px] text-[#666] mt-3">
          Documento no válido como factura fiscal
        </div>
      </div>
    </FluentModal>
  );
}
