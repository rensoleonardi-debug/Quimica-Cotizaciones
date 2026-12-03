import React, { useMemo, useState } from 'react';
import {
  Plus,
  Copy,
  Trash2,
  FileDown,
  Send,
  Mail,
  CheckCircle,
  ArrowRightCircle,
  Lock,
  Save,
} from 'lucide-react';
import CommandBar from '../components/ui/CommandBar';
import InfoBar from '../components/ui/InfoBar';
import CuttingDiagram from '../components/CuttingDiagram';
import { FluentField, fluentFieldClass } from '../components/ui/FluentInput';
import { calculateHybridQuoteItem, calculateQuantityScales } from '../utils/pricingEngine';
import { generateQuotePDF, formatMoney } from '../utils/pdfGenerator';
import { erpBridge } from '../services/ipcBridge';

export default function QuoterPage({ data, user, onRefresh }) {
  const [clienteId, setClienteId] = useState(data.clientes[1]?.id || data.clientes[0]?.id || 1);
  const [motor, setMotor] = useState('OFFSET');
  const [descripcion, setDescripcion] = useState('Folletos A5 Ilustración 150g Full Color');
  const [sustratoId, setSustratoId] = useState(data.sustratos[0]?.id || 1);
  const [maquinaId, setMaquinaId] = useState(data.maquinas[0]?.id || 1);
  const [anchoMm, setAnchoMm] = useState(148);
  const [altoMm, setAltoMm] = useState(210);
  const [cantidad, setCantidad] = useState(1000);
  const [mermaPct, setMermaPct] = useState(6);
  const [coloresFrente, setColoresFrente] = useState(4);
  const [coloresDorso, setColoresDorso] = useState(4);
  const [margenDeseadoPct, setMargenDeseadoPct] = useState(44);
  const [tarifaBaseM2, setTarifaBaseM2] = useState(11500);
  const [tarifaBasePliegoDigital, setTarifaBasePliegoDigital] = useState(950);
  const [selectedTermIds, setSelectedTermIds] = useState([1]);
  const [notas, setNotas] = useState('Entrega en 72 hs hábiles en caja cerrada.');
  const [quoteItems, setQuoteItems] = useState([]);
  const [savedQuote, setSavedQuote] = useState(null);
  const [infoMsg, setInfoMsg] = useState(null);
  const [lockAlert, setLockAlert] = useState(null);

  const selectedCliente = useMemo(
    () => data.clientes.find((c) => c.id === Number(clienteId)) || data.clientes[0],
    [data.clientes, clienteId]
  );

  const selectedLista = useMemo(
    () => data.listasPrecios.find((l) => l.id === selectedCliente?.lista_precio_id) || data.listasPrecios[0],
    [data.listasPrecios, selectedCliente]
  );

  const selectedSustrato = useMemo(
    () => data.sustratos.find((s) => s.id === Number(sustratoId)) || data.sustratos[0],
    [data.sustratos, sustratoId]
  );

  const selectedMaquina = useMemo(
    () => data.maquinas.find((m) => m.id === Number(maquinaId)) || data.maquinas[0],
    [data.maquinas, maquinaId]
  );

  const selectedTerminaciones = useMemo(
    () => data.terminaciones.filter((t) => selectedTermIds.includes(t.id)),
    [data.terminaciones, selectedTermIds]
  );

  const calcParams = useMemo(
    () => ({
      motor,
      sustrato: selectedSustrato,
      maquina: selectedMaquina,
      anchoMm: Number(anchoMm),
      altoMm: Number(altoMm),
      cantidad: Number(cantidad),
      mermaPct: Number(mermaPct),
      coloresFrente: Number(coloresFrente),
      coloresDorso: Number(coloresDorso),
      margenDeseadoPct: Number(margenDeseadoPct),
      listaPrecioMultiplicador: Number(selectedLista?.multiplicador || 1),
      tarifaBaseM2: Number(tarifaBaseM2),
      tarifaBasePliegoDigital: Number(tarifaBasePliegoDigital),
      terminaciones: selectedTerminaciones,
    }),
    [
      motor, selectedSustrato, selectedMaquina, anchoMm, altoMm, cantidad,
      mermaPct, coloresFrente, coloresDorso, margenDeseadoPct, selectedLista,
      tarifaBaseM2, tarifaBasePliegoDigital, selectedTerminaciones,
    ]
  );

  const liveResult = useMemo(() => calculateHybridQuoteItem(calcParams), [calcParams]);
  const scaleComparisons = useMemo(
    () => calculateQuantityScales(calcParams, [500, 1000, 2500]),
    [calcParams]
  );

  const handleMotorChange = (nextMotor) => {
    setMotor(nextMotor);
    const matchMaq = data.maquinas.find((m) => m.tecnologia === nextMotor);
    if (matchMaq) setMaquinaId(matchMaq.id);
    if (nextMotor === 'GRAN_FORMATO' || nextMotor === 'DTF' || nextMotor === 'SUBLIMACION') {
      const roll = data.sustratos.find((s) => s.tipo_formato === 'BOBINA');
      if (roll) setSustratoId(roll.id);
      setAnchoMm(1000);
      setAltoMm(700);
      setCantidad(4);
    } else if (nextMotor === 'DIGITAL') {
      const sra3 = data.sustratos.find((s) => s.codigo.includes('SRA3')) || data.sustratos[0];
      if (sra3) setSustratoId(sra3.id);
      setAnchoMm(90);
      setAltoMm(50);
      setCantidad(500);
    } else {
      const pliego = data.sustratos.find((s) => s.tipo_formato === 'PLIEGO') || data.sustratos[0];
      if (pliego) setSustratoId(pliego.id);
      setAnchoMm(148);
      setAltoMm(210);
      setCantidad(1000);
    }
  };

  const toggleTerm = (id) => {
    setSelectedTermIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const addCurrentItemToQuote = () => {
    const newItem = {
      localId: Date.now() + Math.random(),
      descripcion: descripcion.trim() || `Ítem ${motor}`,
      motor,
      sustratoId: selectedSustrato?.id,
      sustratoNombre: selectedSustrato?.nombre,
      maquinaId: selectedMaquina?.id,
      anchoMm: Number(anchoMm),
      altoMm: Number(altoMm),
      cantidad: Number(cantidad),
      posesPorPliego: liveResult.posesPorPliego,
      pliegosNetos: liveResult.pliegosNetos,
      mermaPct: liveResult.mermaPct,
      pliegosTotales: liveResult.pliegosTotales,
      aprovechamientoPct: liveResult.nesting.utilizationPct,
      costoTecnico: liveResult.costoTecnico,
      precioUnitario: liveResult.precioUnitario,
      subtotalVenta: liveResult.subtotalVenta,
      utilidadItem: liveResult.utilidadItem,
      terminaciones: liveResult.terminacionesDetalle,
      escalas: scaleComparisons,
    };
    setQuoteItems((prev) => [...prev, newItem]);
    setInfoMsg({ severity: 'success', title: 'Ítem agregado', message: `"${newItem.descripcion}" incorporado al presupuesto.` });
  };

  const duplicateItem = (item) => {
    setQuoteItems((prev) => [
      ...prev,
      { ...item, localId: Date.now() + Math.random(), descripcion: `${item.descripcion} (Copia)` },
    ]);
  };

  const removeItem = (localId) => {
    setQuoteItems((prev) => prev.filter((i) => i.localId !== localId));
  };

  const activeItems = quoteItems.length > 0 ? quoteItems : [
    {
      localId: 'live-preview',
      descripcion,
      motor,
      sustratoId: selectedSustrato?.id,
      sustratoNombre: selectedSustrato?.nombre,
      maquinaId: selectedMaquina?.id,
      anchoMm: Number(anchoMm),
      altoMm: Number(altoMm),
      cantidad: Number(cantidad),
      posesPorPliego: liveResult.posesPorPliego,
      pliegosNetos: liveResult.pliegosNetos,
      mermaPct: liveResult.mermaPct,
      pliegosTotales: liveResult.pliegosTotales,
      aprovechamientoPct: liveResult.nesting.utilizationPct,
      costoTecnico: liveResult.costoTecnico,
      precioUnitario: liveResult.precioUnitario,
      subtotalVenta: liveResult.subtotalVenta,
      utilidadItem: liveResult.utilidadItem,
      terminaciones: liveResult.terminacionesDetalle,
      escalas: scaleComparisons,
    },
  ];

  const totals = useMemo(() => {
    const costo = activeItems.reduce((s, i) => s + Number(i.costoTecnico), 0);
    const venta = activeItems.reduce((s, i) => s + Number(i.subtotalVenta), 0);
    const utilidad = venta - costo;
    const margen = venta > 0 ? (utilidad / venta) * 100 : 0;
    return { costo, venta, utilidad, margen };
  }, [activeItems]);

  const handleSavePresupuesto = async (estado = 'ENVIADO') => {
    const saved = await erpBridge.savePresupuesto({
      clienteId,
      usuarioId: user.id,
      vendedorNombre: user.nombreCompleto,
      estado,
      validezDias: 15,
      notas,
      costoTotal: totals.costo,
      totalVenta: totals.venta,
      utilidadNeta: totals.utilidad,
      margenPorcentaje: Number(totals.margen.toFixed(2)),
      items: activeItems,
    });
    setSavedQuote(saved);
    await onRefresh();
    setInfoMsg({
      severity: 'success',
      title: `Presupuesto #${saved.numero} guardado`,
      message: `Estado: ${saved.estado} · Total ${formatMoney(saved.total_venta)}.`,
    });
  };

  const handleConvertLastToOT = async (presId) => {
    const targetId = presId || savedQuote?.id;
    if (!targetId) return;
    const ot = await erpBridge.convertPresupuestoToOT({
      presupuestoId: targetId,
      usuarioId: user.id,
      usuarioNombre: user.nombreCompleto,
    });
    await onRefresh();
    setInfoMsg({
      severity: 'success',
      title: `Orden de Trabajo #${ot.numero} creada`,
      message: 'Se heredaron medidas, sustratos y acabados al tablero Kanban.',
    });
  };

  const handleCheckOptimisticLock = async () => {
    const res = await erpBridge.acquireLock({
      entidadTipo: 'PRESUPUESTO',
      entidadId: savedQuote?.id || 1001,
      usuarioId: user.id,
      simulateConflict: !erpBridge.isDesktop(),
    });
    if (res.lockedByOther) {
      setLockAlert({
        severity: 'warning',
        title: 'Bloqueo optimista activo',
        message: `El operador ${res.lockedByName} (${res.lockedByPc}) está editando este presupuesto en este momento.`,
      });
    } else {
      setLockAlert({
        severity: 'info',
        title: 'Edición exclusiva adquirida',
        message: 'Ningún otro terminal está modificando este presupuesto.',
      });
    }
  };

  const handleWhatsAppShare = () => {
    const msg = `Hola ${selectedCliente?.razon_social}, le enviamos presupuesto ${savedQuote ? '#' + savedQuote.numero : ''} por ${activeItems.map((i) => `${i.cantidad}u ${i.descripcion}`).join(', ')}. Total: ${formatMoney(totals.venta)}.`;
    const phone = (selectedCliente?.telefono || '').replace(/[^0-9]/g, '');
    const link = `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
    navigator.clipboard?.writeText(msg).catch(() => {});
    setInfoMsg({
      severity: 'info',
      title: 'Resumen listo para WhatsApp',
      message: `Texto copiado al portapapeles (${link.slice(0, 48)}...).`,
    });
  };

  const handleEmailShare = () => {
    const subject = `Presupuesto GráficaPress ${savedQuote ? '#' + savedQuote.numero : ''}`;
    const body = `Estimado/a ${selectedCliente?.razon_social}: Total presupuestado ${formatMoney(totals.venta)}.`;
    navigator.clipboard?.writeText(`${subject} - ${body}`).catch(() => {});
    setInfoMsg({
      severity: 'info',
      title: 'Borrador de Email preparado',
      message: `Destinatario: ${selectedCliente?.email || 'Sin email'} · Copiado para envío.`,
    });
  };

  return (
    <div>
      <CommandBar
        title="Cotizador Híbrido e Imposición"
        subtitle="Offset (Costo real + Margen) · Digital, Gran Formato, DTF y Sublimación"
        actions={[
          { label: 'Concurrencia', icon: Lock, onClick: handleCheckOptimisticLock },
          { label: 'PDF', icon: FileDown, onClick: () => generateQuotePDF({ presupuestoNumero: savedQuote?.numero, cliente: selectedCliente, items: activeItems, notas, empresa: data.config }) },
          { label: 'WhatsApp', icon: Send, onClick: handleWhatsAppShare },
          { label: 'Email', icon: Mail, onClick: handleEmailShare },
          { label: 'Guardar Presupuesto', icon: Save, variant: 'primary', onClick: () => handleSavePresupuesto('APROBADO') },
        ]}
      />

      {lockAlert && (
        <InfoBar
          severity={lockAlert.severity}
          title={lockAlert.title}
          message={lockAlert.message}
          onClose={() => setLockAlert(null)}
        />
      )}
      {infoMsg && (
        <InfoBar
          severity={infoMsg.severity}
          title={infoMsg.title}
          message={infoMsg.message}
          onClose={() => setInfoMsg(null)}
        />
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Columna izquierda: Configuración técnica */}
        <div className="xl:col-span-5 space-y-4">
          <div className="rounded-lg bg-white dark:bg-[#2C2C2C] border border-black/[0.08] dark:border-white/[0.08] p-4 shadow-fluent-card space-y-3.5">
            <FluentField label="Cliente y Lista Asignada" htmlFor="q-cliente">
              <select
                id="q-cliente"
                value={clienteId}
                onChange={(e) => setClienteId(Number(e.target.value))}
                className={fluentFieldClass}
              >
                {data.clientes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.razon_social} ({c.lista_codigo})
                  </option>
                ))}
              </select>
            </FluentField>

            <div>
              <span className="block text-[11px] font-medium text-[#454545] dark:text-[#C4C4C4] mb-1">
                Motor de Cálculo
              </span>
              <div className="grid grid-cols-5 gap-1 p-1 rounded bg-[#F3F3F3] dark:bg-[#202020]">
                {[
                  { id: 'OFFSET', label: 'Offset' },
                  { id: 'DIGITAL', label: 'Digital' },
                  { id: 'GRAN_FORMATO', label: 'G. Form.' },
                  { id: 'DTF', label: 'DTF' },
                  { id: 'SUBLIMACION', label: 'Sublim.' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleMotorChange(m.id)}
                    className={`h-7 px-1 rounded text-[11px] font-medium whitespace-nowrap transition-colors ${
                      motor === m.id
                        ? 'bg-white dark:bg-[#323232] text-[#0067C0] dark:text-[#60CDFF] shadow-sm'
                        : 'text-[#616161] dark:text-[#A0A0A0] hover:text-[#1A1A1A] dark:hover:text-white'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <FluentField label="Descripción del Trabajo" htmlFor="q-desc">
              <input id="q-desc" value={descripcion} onChange={(e) => setDescripcion(e.target.value)} className={fluentFieldClass} />
            </FluentField>

            <div className="grid grid-cols-2 gap-3">
              <FluentField label="Sustrato / Material" htmlFor="q-sustrato">
                <select id="q-sustrato" value={sustratoId} onChange={(e) => setSustratoId(Number(e.target.value))} className={fluentFieldClass}>
                  {data.sustratos.map((s) => (
                    <option key={s.id} value={s.id}>{s.nombre}</option>
                  ))}
                </select>
              </FluentField>
              <FluentField label="Máquina / Equipo" htmlFor="q-maquina">
                <select id="q-maquina" value={maquinaId} onChange={(e) => setMaquinaId(Number(e.target.value))} className={fluentFieldClass}>
                  {data.maquinas.map((m) => (
                    <option key={m.id} value={m.id}>{m.nombre}</option>
                  ))}
                </select>
              </FluentField>
            </div>

            <div className="grid grid-cols-4 gap-2.5">
              <FluentField label="Ancho (mm)" htmlFor="q-ancho">
                <input id="q-ancho" type="number" min="5" value={anchoMm} onChange={(e) => setAnchoMm(e.target.value)} className={`${fluentFieldClass} tabular-nums`} />
              </FluentField>
              <FluentField label="Alto (mm)" htmlFor="q-alto">
                <input id="q-alto" type="number" min="5" value={altoMm} onChange={(e) => setAltoMm(e.target.value)} className={`${fluentFieldClass} tabular-nums`} />
              </FluentField>
              <FluentField label="Cantidad" htmlFor="q-cant">
                <input id="q-cant" type="number" min="1" value={cantidad} onChange={(e) => setCantidad(e.target.value)} className={`${fluentFieldClass} tabular-nums`} />
              </FluentField>
              <FluentField label="Merma %" htmlFor="q-merma">
                <input id="q-merma" type="number" min="0" max="50" value={mermaPct} onChange={(e) => setMermaPct(e.target.value)} className={`${fluentFieldClass} tabular-nums`} />
              </FluentField>
            </div>

            {motor === 'OFFSET' ? (
              <div className="grid grid-cols-3 gap-2.5">
                <FluentField label="Tintas Frente" htmlFor="q-cf">
                  <input id="q-cf" type="number" min="1" max="6" value={coloresFrente} onChange={(e) => setColoresFrente(e.target.value)} className={`${fluentFieldClass} tabular-nums`} />
                </FluentField>
                <FluentField label="Tintas Dorso" htmlFor="q-cd">
                  <input id="q-cd" type="number" min="0" max="6" value={coloresDorso} onChange={(e) => setColoresDorso(e.target.value)} className={`${fluentFieldClass} tabular-nums`} />
                </FluentField>
                <FluentField label="Margen Deseado %" htmlFor="q-margen">
                  <input id="q-margen" type="number" min="5" max="85" value={margenDeseadoPct} onChange={(e) => setMargenDeseadoPct(e.target.value)} className={`${fluentFieldClass} tabular-nums`} />
                </FluentField>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                {motor === 'DIGITAL' ? (
                  <FluentField label="Tarifa Lista Pliego Digital" htmlFor="q-tdig">
                    <input id="q-tdig" type="number" value={tarifaBasePliegoDigital} onChange={(e) => setTarifaBasePliegoDigital(e.target.value)} className={`${fluentFieldClass} tabular-nums`} />
                  </FluentField>
                ) : (
                  <FluentField label="Tarifa Lista por m²" htmlFor="q-tm2">
                    <input id="q-tm2" type="number" value={tarifaBaseM2} onChange={(e) => setTarifaBaseM2(e.target.value)} className={`${fluentFieldClass} tabular-nums`} />
                  </FluentField>
                )}
                <FluentField label="Lista Aplicada" htmlFor="q-lista-ro">
                  <input id="q-lista-ro" readOnly value={`${selectedLista?.nombre} (×${selectedLista?.multiplicador})`} className={`${fluentFieldClass} opacity-80`} />
                </FluentField>
              </div>
            )}

            {/* Selector múltiple de terminaciones */}
            <div>
              <span className="block text-[11px] font-medium text-[#454545] dark:text-[#C4C4C4] mb-1.5">
                Procesos de Terminación (unidades propias)
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {data.terminaciones.map((t) => {
                  const checked = selectedTermIds.includes(t.id);
                  return (
                    <label
                      key={t.id}
                      className={`px-2.5 py-1.5 rounded border text-[11px] flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                        checked
                          ? 'bg-[#0067C0]/[0.07] dark:bg-[#60CDFF]/[0.12] border-[#0067C0]/40 dark:border-[#60CDFF]/40'
                          : 'bg-[#F9F9F9] dark:bg-[#262626] border-black/[0.08] dark:border-white/[0.08]'
                      }`}
                    >
                      <span className="flex items-center gap-1.5 truncate">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleTerm(t.id)}
                          className="accent-[#0067C0]"
                        />
                        <span className="truncate">{t.nombre}</span>
                      </span>
                      <span className="text-[10px] text-[#616161] dark:text-[#A0A0A0] shrink-0">
                        /{t.unidad}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={addCurrentItemToQuote}
              className="w-full h-8 rounded text-xs font-medium bg-[#0067C0] hover:bg-[#005A9E] text-white dark:bg-[#60CDFF] dark:hover:bg-[#4CC2FF] dark:text-[#141414] inline-flex items-center justify-center gap-2"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Agregar Ítem al Presupuesto</span>
            </button>
          </div>
        </div>

        {/* Columna derecha: Imposición SVG, Desglose, Escalas y Presupuestos */}
        <div className="xl:col-span-7 space-y-4">
          <CuttingDiagram nesting={liveResult.nesting} />

          {/* Resumen financiero en tiempo real */}
          <div className="rounded-lg bg-white dark:bg-[#2C2C2C] border border-black/[0.08] dark:border-white/[0.08] p-4 shadow-fluent-card">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs tabular-nums">
              <div className="p-2.5 rounded bg-[#F9F9F9] dark:bg-[#252525]">
                <div className="text-[#616161] dark:text-[#A0A0A0]">Pliegos / Metros (+merma)</div>
                <div className="text-base font-semibold mt-0.5">{liveResult.pliegosTotales}</div>
              </div>
              <div className="p-2.5 rounded bg-[#F9F9F9] dark:bg-[#252525]">
                <div className="text-[#616161] dark:text-[#A0A0A0]">Costo Técnico Real</div>
                <div className="text-base font-semibold mt-0.5">{formatMoney(liveResult.costoTecnico)}</div>
              </div>
              <div className="p-2.5 rounded bg-[#F9F9F9] dark:bg-[#252525]">
                <div className="text-[#616161] dark:text-[#A0A0A0]">Utilidad Neta ({liveResult.rentabilidadPct}%)</div>
                <div className="text-base font-semibold text-[#0F7B0F] dark:text-[#6CCB5F] mt-0.5">
                  {formatMoney(liveResult.utilidadItem)}
                </div>
              </div>
              <div className="p-2.5 rounded bg-[#EFF6FC] dark:bg-[#1E2A36] border border-[#0067C0]/20">
                <div className="text-[#0067C0] dark:text-[#60CDFF] font-medium">Precio Final Sugerido</div>
                <div className="text-lg font-bold text-[#0067C0] dark:text-[#60CDFF] mt-0.5">
                  {formatMoney(liveResult.subtotalVenta)}
                </div>
              </div>
            </div>

            {/* Escalas de Cantidad */}
            <div className="mt-4 pt-3 border-t border-black/[0.08] dark:border-white/[0.08]">
              <div className="text-xs font-semibold text-[#1A1A1A] dark:text-[#F5F5F5] mb-2">
                Comparativa por Escalas de Cantidad
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs tabular-nums">
                  <thead>
                    <tr className="text-left text-[#616161] dark:text-[#A0A0A0] border-b border-black/[0.06] dark:border-white/[0.06]">
                      <th className="py-1.5 font-medium">Cantidad</th>
                      <th className="py-1.5 font-medium text-right">Pliegos/m</th>
                      <th className="py-1.5 font-medium text-right">Costo Técnico</th>
                      <th className="py-1.5 font-medium text-right">Unitario</th>
                      <th className="py-1.5 font-medium text-right">Total Venta</th>
                      <th className="py-1.5 font-medium text-right">Rentabilidad</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.05]">
                    {scaleComparisons.map((sc) => (
                      <tr key={sc.cantidad} className="hover:bg-black/[0.02] dark:hover:bg-white/[0.02]">
                        <td className="py-1.5 font-semibold">{sc.cantidad.toLocaleString('es-AR')} u.</td>
                        <td className="py-1.5 text-right">{sc.pliegosTotales}</td>
                        <td className="py-1.5 text-right">{formatMoney(sc.costoTecnico)}</td>
                        <td className="py-1.5 text-right">{formatMoney(sc.precioUnitario)}</td>
                        <td className="py-1.5 text-right font-semibold text-[#0067C0] dark:text-[#60CDFF]">{formatMoney(sc.subtotalVenta)}</td>
                        <td className="py-1.5 text-right text-[#0F7B0F] dark:text-[#6CCB5F]">{sc.rentabilidadPct}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Ítems del presupuesto actual + botón duplicar */}
          <div className="rounded-lg bg-white dark:bg-[#2C2C2C] border border-black/[0.08] dark:border-white/[0.08] p-4 shadow-fluent-card">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-[#1A1A1A] dark:text-[#F5F5F5]">
                Ítems en el Presupuesto ({quoteItems.length})
              </h3>
              <div className="text-xs font-semibold tabular-nums">
                Total: <span className="text-[#0067C0] dark:text-[#60CDFF]">{formatMoney(totals.venta)}</span>
              </div>
            </div>

            {quoteItems.length === 0 ? (
              <p className="text-xs text-[#616161] dark:text-[#A0A0A0] py-2">
                Presupuesto utilizando el cálculo en vivo. Haga clic en "Agregar Ítem al Presupuesto" para combinar múltiples productos o duplicar variantes.
              </p>
            ) : (
              <div className="divide-y divide-black/[0.06] dark:divide-white/[0.06]">
                {quoteItems.map((it) => (
                  <div key={it.localId} className="py-2 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <div className="font-medium truncate">{it.descripcion}</div>
                      <div className="text-[11px] text-[#616161] dark:text-[#A0A0A0] tabular-nums">
                        {it.cantidad} u. · {it.motor} · {it.anchoMm}×{it.altoMm} mm · Utilidad {formatMoney(it.utilidadItem)}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 tabular-nums">
                      <span className="font-semibold">{formatMoney(it.subtotalVenta)}</span>
                      <button
                        type="button"
                        onClick={() => duplicateItem(it)}
                        title="Duplicar ítem"
                        aria-label={`Duplicar ${it.descripcion}`}
                        className="w-7 h-7 rounded flex items-center justify-center hover:bg-black/[0.06] dark:hover:bg-white/[0.08]"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeItem(it.localId)}
                        title="Quitar ítem"
                        aria-label={`Quitar ${it.descripcion}`}
                        className="w-7 h-7 rounded flex items-center justify-center text-[#C42B1C] hover:bg-[#FDE7E9] dark:hover:bg-[#3A1C1F]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Historial de Presupuestos y Conversión directa a OT */}
          <div className="rounded-lg bg-white dark:bg-[#2C2C2C] border border-black/[0.08] dark:border-white/[0.08] p-4 shadow-fluent-card">
            <h3 className="text-sm font-semibold text-[#1A1A1A] dark:text-[#F5F5F5] mb-3">
              Presupuestos Guardados · Conversión Directa a OT
            </h3>
            <div className="divide-y divide-black/[0.06] dark:divide-white/[0.06]">
              {data.presupuestos.slice(0, 5).map((pr) => (
                <div key={pr.id} className="py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <div className="font-semibold text-[#1A1A1A] dark:text-[#F5F5F5]">
                      #{pr.numero} · {pr.cliente_nombre}
                    </div>
                    <div className="text-[11px] text-[#616161] dark:text-[#A0A0A0] tabular-nums">
                      Estado: {pr.estado} · Venta {formatMoney(pr.total_venta)} · Margen {pr.margen_porcentaje}%
                    </div>
                  </div>
                  {pr.estado !== 'CONVERTIDO' ? (
                    <button
                      type="button"
                      onClick={() => handleConvertLastToOT(pr.id)}
                      className="h-7 px-3 rounded text-xs font-medium bg-[#0067C0] hover:bg-[#005A9E] text-white inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <ArrowRightCircle className="w-3.5 h-3.5" />
                      <span>Convertir a OT</span>
                    </button>
                  ) : (
                    <span className="text-[11px] font-medium text-[#0F7B0F] dark:text-[#6CCB5F] inline-flex items-center gap-1">
                      <CheckCircle className="w-3.5 h-3.5" /> En Producción
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
