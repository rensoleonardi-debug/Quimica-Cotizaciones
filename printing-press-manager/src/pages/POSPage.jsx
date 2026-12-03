import React, { useMemo, useState } from 'react';
import { ShoppingCart, Plus, Minus, Trash2, Printer, LockOpen, Lock } from 'lucide-react';
import CommandBar from '../components/ui/CommandBar';
import InfoBar from '../components/ui/InfoBar';
import FluentModal from '../components/ui/FluentModal';
import ThermalTicketModal from '../components/ThermalTicketModal';
import { FluentField, fluentFieldClass } from '../components/ui/FluentInput';
import { erpBridge } from '../services/ipcBridge';
import { formatMoney } from '../utils/pdfGenerator';

export default function POSPage({ data, user, globalSearch, onRefresh }) {
  const [clienteId, setClienteId] = useState(data.clientes[0]?.id || 1);
  const [medioPago, setMedioPago] = useState('Efectivo');
  const [cart, setCart] = useState([]);
  const [selectedVariantByProd, setSelectedVariantByProd] = useState({});
  const [ticketModal, setTicketModal] = useState(null);
  const [shiftModalOpen, setShiftModalOpen] = useState(false);
  const [montoInicial, setMontoInicial] = useState('25000');
  const [montoCierre, setMontoCierre] = useState('');
  const [notice, setNotice] = useState(null);

  const selectedCliente = useMemo(
    () => data.clientes.find((c) => c.id === Number(clienteId)) || data.clientes[0],
    [data.clientes, clienteId]
  );

  const filteredProducts = useMemo(() => {
    const q = (globalSearch || '').trim().toLowerCase();
    return data.productos.filter((p) => !q || `${p.sku} ${p.nombre} ${p.categoria_nombre}`.toLowerCase().includes(q));
  }, [data.productos, globalSearch]);

  const getProductPrice = (prod) => {
    const listaId = selectedCliente?.lista_precio_id || 1;
    const found = data.precios.find((pr) => pr.producto_id === prod.id && pr.lista_precio_id === listaId);
    const base = found ? Number(found.precio) : Number(prod.costo_base) * 1.8;
    const varId = selectedVariantByProd[prod.id];
    const variant = data.variantes.find((v) => v.id === Number(varId));
    return {
      precio: base + Number(variant?.recargo_precio || 0),
      costo: Number(prod.costo_base) + Number(variant?.recargo_costo || 0),
      varianteNombre: variant?.nombre_variante || 'Estándar',
    };
  };

  const addToCart = (prod) => {
    const { precio, costo, varianteNombre } = getProductPrice(prod);
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.productoId === prod.id && i.varianteNombre === varianteNombre);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx].cantidad += 1;
        copy[idx].subtotal = copy[idx].cantidad * copy[idx].precioUnitario;
        return copy;
      }
      return [
        ...prev,
        {
          productoId: prod.id,
          nombre: prod.nombre,
          varianteNombre,
          cantidad: 1,
          precioUnitario: precio,
          costoUnitario: costo,
          subtotal: precio,
        },
      ];
    });
  };

  const updateCartQty = (idx, delta) => {
    setCart((prev) =>
      prev
        .map((it, i) =>
          i === idx
            ? { ...it, cantidad: Math.max(0, it.cantidad + delta), subtotal: Math.max(0, it.cantidad + delta) * it.precioUnitario }
            : it
        )
        .filter((it) => it.cantidad > 0)
    );
  };

  const totalVenta = cart.reduce((s, i) => s + i.subtotal, 0);
  const totalCosto = cart.reduce((s, i) => s + i.costoUnitario * i.cantidad, 0);

  const handleCheckout = async () => {
    if (!data.cajaActiva) {
      setShiftModalOpen(true);
      return;
    }
    if (cart.length === 0) return;

    const venta = await erpBridge.createPOSVenta({
      cajaTurnoId: data.cajaActiva.id,
      clienteId,
      usuarioId: user.id,
      medioPago,
      subtotal: totalVenta,
      descuento: 0,
      total: totalVenta,
      costoTotal: totalCosto,
      items: cart,
    });

    setTicketModal({
      numero: venta.numero,
      clienteNombre: selectedCliente?.razon_social,
      medioPago,
      items: cart,
      total: totalVenta,
      empresaNombre: data.config?.empresa_nombre,
      empresaDireccion: data.config?.empresa_direccion,
    });
    setCart([]);
    await onRefresh();
    setNotice({
      severity: 'success',
      title: `Venta #${venta.numero} registrada`,
      message: `Stock descontado automáticamente · Cobro por ${medioPago}.`,
    });
  };

  const handleShiftSubmit = async (e) => {
    e.preventDefault();
    if (data.cajaActiva) {
      await erpBridge.openOrCloseCashShift({ action: 'close', cajaId: data.cajaActiva.id, montoDeclarado: Number(montoCierre) });
      setNotice({ severity: 'info', title: 'Caja cerrada', message: 'El turno de caja fue cerrado correctamente.' });
    } else {
      await erpBridge.openOrCloseCashShift({ action: 'open', usuarioId: user.id, montoInicial: Number(montoInicial) });
      setNotice({ severity: 'success', title: 'Caja abierta', message: 'Turno de mostrador iniciado.' });
    }
    setShiftModalOpen(false);
    await onRefresh();
  };

  return (
    <div>
      <CommandBar
        title="Punto de Venta (POS) y Caja"
        subtitle={
          data.cajaActiva
            ? `Caja Abierta #${data.cajaActiva.id} · Inicial ${formatMoney(data.cajaActiva.monto_inicial)} · Efectivo ${formatMoney(data.cajaActiva.total_efectivo)}`
            : 'Caja cerrada · Realice la apertura de turno para cobrar en mostrador'
        }
        actions={[
          {
            label: data.cajaActiva ? 'Arqueo / Cerrar Caja' : 'Abrir Turno de Caja',
            icon: data.cajaActiva ? Lock : LockOpen,
            onClick: () => setShiftModalOpen(true),
          },
        ]}
      />

      {notice && <InfoBar severity={notice.severity} title={notice.title} message={notice.message} onClose={() => setNotice(null)} />}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Catálogo rápido */}
        <div className="xl:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3 content-start">
          {filteredProducts.map((prod) => {
            const variants = data.variantes.filter((v) => v.producto_id === prod.id);
            const { precio } = getProductPrice(prod);
            return (
              <div key={prod.id} className="rounded-lg bg-white dark:bg-[#2C2C2C] border border-black/[0.08] dark:border-white/[0.08] p-3.5 shadow-fluent-card flex flex-col justify-between gap-2.5">
                <div>
                  <div className="flex items-center justify-between text-[11px] text-[#616161] dark:text-[#A0A0A0] tabular-nums">
                    <span>{prod.sku} · {prod.categoria_nombre}</span>
                    <span>Stock: {prod.stock_actual}</span>
                  </div>
                  <h3 className="text-xs font-semibold text-[#1A1A1A] dark:text-[#F5F5F5] mt-1">{prod.nombre}</h3>
                </div>

                {variants.length > 0 && (
                  <select
                    aria-label={`Variante de ${prod.nombre}`}
                    value={selectedVariantByProd[prod.id] || ''}
                    onChange={(e) => setSelectedVariantByProd((p) => ({ ...p, [prod.id]: e.target.value }))}
                    className={fluentFieldClass}
                  >
                    <option value="">Estándar</option>
                    {variants.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.nombre_variante} (+{formatMoney(v.recargo_precio)})
                      </option>
                    ))}
                  </select>
                )}

                <div className="flex items-center justify-between pt-1 tabular-nums">
                  <span className="text-sm font-bold text-[#0067C0] dark:text-[#60CDFF]">{formatMoney(precio)}</span>
                  <button
                    type="button"
                    onClick={() => addToCart(prod)}
                    className="h-7 px-3 rounded text-xs font-medium bg-[#0067C0] hover:bg-[#005A9E] text-white inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Agregar
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Carrito y medios de pago */}
        <div className="xl:col-span-5 space-y-4">
          <div className="rounded-lg bg-white dark:bg-[#2C2C2C] border border-black/[0.08] dark:border-white/[0.08] p-4 shadow-fluent-card space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold flex items-center gap-2">
                <ShoppingCart className="w-4 h-4 text-[#0067C0] dark:text-[#60CDFF]" /> Venta Directa
              </h2>
              <span className="text-xs text-[#616161] dark:text-[#A0A0A0]">{cart.length} ítems</span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <FluentField label="Cliente" htmlFor="pos-cli">
                <select id="pos-cli" value={clienteId} onChange={(e) => setClienteId(Number(e.target.value))} className={fluentFieldClass}>
                  {data.clientes.map((c) => (
                    <option key={c.id} value={c.id}>{c.razon_social} ({c.lista_codigo})</option>
                  ))}
                </select>
              </FluentField>
              <FluentField label="Medio de Pago" htmlFor="pos-pago">
                <select id="pos-pago" value={medioPago} onChange={(e) => setMedioPago(e.target.value)} className={fluentFieldClass}>
                  <option value="Efectivo">Efectivo</option>
                  <option value="Tarjeta">Tarjeta</option>
                  <option value="Transferencia">Transferencia</option>
                  <option value="Cuenta Corriente">Cuenta Corriente</option>
                </select>
              </FluentField>
            </div>

            <div className="divide-y divide-black/[0.06] dark:divide-white/[0.06] max-h-60 overflow-y-auto">
              {cart.length === 0 ? (
                <p className="py-6 text-center text-xs text-[#616161] dark:text-[#A0A0A0]">
                  Seleccione productos del catálogo para iniciar la venta.
                </p>
              ) : (
                cart.map((item, idx) => (
                  <div key={idx} className="py-2 flex items-center justify-between gap-2 text-xs tabular-nums">
                    <div className="min-w-0">
                      <div className="font-medium truncate">{item.nombre}</div>
                      <div className="text-[11px] text-[#616161] dark:text-[#A0A0A0]">{item.varianteNombre}</div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button type="button" onClick={() => updateCartQty(idx, -1)} aria-label="Restar" className="w-6 h-6 rounded bg-[#F3F3F3] dark:bg-[#353535] flex items-center justify-center">
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-6 text-center font-semibold">{item.cantidad}</span>
                      <button type="button" onClick={() => updateCartQty(idx, 1)} aria-label="Sumar" className="w-6 h-6 rounded bg-[#F3F3F3] dark:bg-[#353535] flex items-center justify-center">
                        <Plus className="w-3 h-3" />
                      </button>
                      <span className="w-20 text-right font-semibold">{formatMoney(item.subtotal)}</span>
                      <button type="button" onClick={() => updateCartQty(idx, -999)} aria-label="Eliminar" className="w-6 h-6 rounded text-[#C42B1C] flex items-center justify-center">
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="pt-3 border-t border-black/[0.08] dark:border-white/[0.08] flex items-center justify-between tabular-nums">
              <span className="text-sm font-semibold">Total a Cobrar</span>
              <span className="text-xl font-bold text-[#0067C0] dark:text-[#60CDFF]">{formatMoney(totalVenta)}</span>
            </div>

            <button
              type="button"
              onClick={handleCheckout}
              disabled={cart.length === 0}
              className="w-full h-9 rounded text-xs font-semibold bg-[#0067C0] hover:bg-[#005A9E] text-white disabled:opacity-50 inline-flex items-center justify-center gap-2"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Finalizar Venta y Emitir Ticket 80mm</span>
            </button>
          </div>
        </div>
      </div>

      <ThermalTicketModal open={Boolean(ticketModal)} onClose={() => setTicketModal(null)} ticket={ticketModal} />

      <FluentModal
        open={shiftModalOpen}
        onClose={() => setShiftModalOpen(false)}
        title={data.cajaActiva ? 'Cierre y Arqueo de Caja' : 'Apertura de Turno de Caja'}
        widthClass="max-w-md"
      >
        <form onSubmit={handleShiftSubmit} className="space-y-4 text-xs tabular-nums">
          {data.cajaActiva ? (
            <>
              <div className="space-y-1.5 p-3 rounded bg-[#F9F9F9] dark:bg-[#252525]">
                <div className="flex justify-between"><span>Fondo Inicial:</span><span>{formatMoney(data.cajaActiva.monto_inicial)}</span></div>
                <div className="flex justify-between"><span>Efectivo:</span><span>{formatMoney(data.cajaActiva.total_efectivo)}</span></div>
                <div className="flex justify-between"><span>Tarjeta:</span><span>{formatMoney(data.cajaActiva.total_tarjeta)}</span></div>
                <div className="flex justify-between"><span>Transferencia:</span><span>{formatMoney(data.cajaActiva.total_transferencia)}</span></div>
                <div className="flex justify-between"><span>Cuenta Corriente:</span><span>{formatMoney(data.cajaActiva.total_cuenta_corriente)}</span></div>
              </div>
              <FluentField label="Efectivo Real Contado en Caja" htmlFor="cierre-monto">
                <input id="cierre-monto" type="number" required value={montoCierre} onChange={(e) => setMontoCierre(e.target.value)} className={fluentFieldClass} />
              </FluentField>
            </>
          ) : (
            <FluentField label="Fondo Inicial de Cambio" htmlFor="ap-monto">
              <input id="ap-monto" type="number" required value={montoInicial} onChange={(e) => setMontoInicial(e.target.value)} className={fluentFieldClass} />
            </FluentField>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setShiftModalOpen(false)} className="h-8 px-3 rounded border border-black/15">Cancelar</button>
            <button type="submit" className="h-8 px-4 rounded bg-[#0067C0] text-white font-medium">
              {data.cajaActiva ? 'Confirmar Cierre' : 'Abrir Caja'}
            </button>
          </div>
        </form>
      </FluentModal>
    </div>
  );
}
