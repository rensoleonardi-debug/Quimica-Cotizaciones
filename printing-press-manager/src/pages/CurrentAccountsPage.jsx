import React, { useMemo, useState } from 'react';
import { Wallet, PlusCircle } from 'lucide-react';
import CommandBar from '../components/ui/CommandBar';
import InfoBar from '../components/ui/InfoBar';
import FluentModal from '../components/ui/FluentModal';
import { FluentField, fluentFieldClass } from '../components/ui/FluentInput';
import { erpBridge } from '../services/ipcBridge';
import { formatMoney } from '../utils/pdfGenerator';

export default function CurrentAccountsPage({ data, user, onRefresh }) {
  const [selectedClientId, setSelectedClientId] = useState(data.clientes[1]?.id || data.clientes[0]?.id || 1);
  const [modalOpen, setModalOpen] = useState(false);
  const [tipo, setTipo] = useState('SENA');
  const [importe, setImporte] = useState('');
  const [medioPago, setMedioPago] = useState('Transferencia');
  const [concepto, setConcepto] = useState('Entrega a cuenta / Seña de trabajo');
  const [notice, setNotice] = useState(null);

  const clientBalances = useMemo(() => {
    return data.clientes.map((c) => {
      const movs = data.movimientosCc.filter((m) => m.cliente_id === c.id);
      const cargos = movs.filter((m) => m.tipo === 'CARGO').reduce((s, m) => s + Number(m.importe), 0);
      const pagos = movs.filter((m) => m.tipo !== 'CARGO').reduce((s, m) => s + Number(m.importe), 0);
      return { ...c, cargos, pagos, saldo: cargos - pagos };
    });
  }, [data.clientes, data.movimientosCc]);

  const activeClientMovs = useMemo(
    () => data.movimientosCc.filter((m) => m.cliente_id === Number(selectedClientId)),
    [data.movimientosCc, selectedClientId]
  );

  const handleRegisterPayment = async (e) => {
    e.preventDefault();
    await erpBridge.registerCCPayment({
      clienteId: Number(selectedClientId),
      tipo,
      concepto,
      importe: Number(importe),
      medioPago,
      usuarioId: user.id,
    });
    setModalOpen(false);
    setImporte('');
    await onRefresh();
    setNotice({ severity: 'success', title: 'Movimiento registrado', message: 'El saldo de cuenta corriente fue recalculado.' });
  };

  return (
    <div>
      <CommandBar
        title="Cuentas Corrientes y Señas"
        subtitle="Control de saldos deudores, anticipos, señas y pagos parciales por cliente"
        actions={[
          { label: 'Registrar Seña / Pago', icon: PlusCircle, variant: 'primary', onClick: () => setModalOpen(true) },
        ]}
      />

      {notice && <InfoBar severity={notice.severity} title={notice.title} message={notice.message} onClose={() => setNotice(null)} />}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 rounded-lg bg-white dark:bg-[#2C2C2C] border border-black/[0.08] dark:border-white/[0.08] p-4 shadow-fluent-card">
          <h2 className="text-sm font-semibold mb-3 flex items-center gap-2">
            <Wallet className="w-4 h-4 text-[#0067C0] dark:text-[#60CDFF]" /> Saldos por Cliente
          </h2>
          <div className="divide-y divide-black/[0.06] dark:divide-white/[0.06]">
            {clientBalances.map((cb) => (
              <button
                key={cb.id}
                type="button"
                onClick={() => setSelectedClientId(cb.id)}
                className={`w-full py-2.5 px-2.5 text-left rounded flex items-center justify-between gap-2 text-xs transition-colors ${
                  Number(selectedClientId) === cb.id ? 'bg-[#0067C0]/[0.07] dark:bg-[#60CDFF]/[0.1]' : 'hover:bg-black/[0.03]'
                }`}
              >
                <div className="min-w-0">
                  <div className="font-semibold truncate">{cb.razon_social}</div>
                  <div className="text-[11px] text-[#616161] dark:text-[#A0A0A0]">{cb.lista_nombre}</div>
                </div>
                <div className={`font-bold tabular-nums shrink-0 ${cb.saldo > 0 ? 'text-[#C42B1C] dark:text-[#FF99A4]' : 'text-[#0F7B0F] dark:text-[#6CCB5F]'}`}>
                  {formatMoney(cb.saldo)}
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 rounded-lg bg-white dark:bg-[#2C2C2C] border border-black/[0.08] dark:border-white/[0.08] p-4 shadow-fluent-card">
          <h2 className="text-sm font-semibold mb-3">
            Historial de Cuenta Corriente
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-xs tabular-nums">
              <thead>
                <tr className="text-left text-[#616161] dark:text-[#A0A0A0] border-b border-black/[0.08] dark:border-white/[0.08]">
                  <th className="py-2 font-medium">Fecha</th>
                  <th className="py-2 font-medium">Tipo</th>
                  <th className="py-2 font-medium">Concepto</th>
                  <th className="py-2 font-medium">Medio</th>
                  <th className="py-2 font-medium text-right">Importe</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.05]">
                {activeClientMovs.length === 0 ? (
                  <tr><td colSpan="5" className="py-6 text-center text-[#616161]">Sin movimientos para este cliente.</td></tr>
                ) : (
                  activeClientMovs.map((m) => (
                    <tr key={m.id}>
                      <td className="py-2">{new Date(m.fecha).toLocaleDateString('es-AR')}</td>
                      <td className="py-2 font-semibold">{m.tipo}</td>
                      <td className="py-2">{m.concepto}</td>
                      <td className="py-2">{m.medio_pago}</td>
                      <td className={`py-2 text-right font-semibold ${m.tipo === 'CARGO' ? 'text-[#C42B1C] dark:text-[#FF99A4]' : 'text-[#0F7B0F] dark:text-[#6CCB5F]'}`}>
                        {m.tipo === 'CARGO' ? '+' : '-'}{formatMoney(m.importe)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <FluentModal open={modalOpen} onClose={() => setModalOpen(false)} title="Registrar Seña o Pago Parcial" widthClass="max-w-md">
        <form onSubmit={handleRegisterPayment} className="space-y-3 text-xs">
          <FluentField label="Tipo de Movimiento" htmlFor="cc-tipo">
            <select id="cc-tipo" value={tipo} onChange={(e) => setTipo(e.target.value)} className={fluentFieldClass}>
              <option value="SENA">Seña / Anticipo</option>
              <option value="PAGO">Pago Parcial / Cancelación</option>
            </select>
          </FluentField>
          <FluentField label="Importe" htmlFor="cc-imp">
            <input id="cc-imp" type="number" min="1" required value={importe} onChange={(e) => setImporte(e.target.value)} className={fluentFieldClass} />
          </FluentField>
          <FluentField label="Medio de Pago" htmlFor="cc-med">
            <select id="cc-med" value={medioPago} onChange={(e) => setMedioPago(e.target.value)} className={fluentFieldClass}>
              <option value="Efectivo">Efectivo</option>
              <option value="Transferencia">Transferencia</option>
              <option value="Tarjeta">Tarjeta</option>
            </select>
          </FluentField>
          <FluentField label="Concepto" htmlFor="cc-con">
            <input id="cc-con" required value={concepto} onChange={(e) => setConcepto(e.target.value)} className={fluentFieldClass} />
          </FluentField>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="h-8 px-3 rounded border border-black/15">Cancelar</button>
            <button type="submit" className="h-8 px-4 rounded bg-[#0067C0] text-white font-medium">Guardar Pago</button>
          </div>
        </form>
      </FluentModal>
    </div>
  );
}
