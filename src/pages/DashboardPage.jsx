import React, { useMemo } from 'react';
import { TrendingUp, DollarSign, Percent, FileText, ArrowRight, Kanban } from 'lucide-react';
import CommandBar from '../components/ui/CommandBar';
import { formatMoney } from '../utils/pdfGenerator';

export default function DashboardPage({ data, onNavigate }) {
  const metrics = useMemo(() => {
    const ventasMes = data.ventas.reduce((s, v) => s + Number(v.total || 0), 0)
      + data.presupuestos.filter((p) => p.estado === 'CONVERTIDO' || p.estado === 'APROBADO').reduce((s, p) => s + Number(p.total_venta || 0), 0);

    const costosMes = data.ventas.reduce((s, v) => s + Number(v.costo_total || 0), 0)
      + data.presupuestos.filter((p) => p.estado === 'CONVERTIDO' || p.estado === 'APROBADO').reduce((s, p) => s + Number(p.costo_total || 0), 0);

    const utilidadNeta = ventasMes - costosMes;
    const margenPromedio = ventasMes > 0 ? (utilidadNeta / ventasMes) * 100 : 0;

    const funnel = [
      { estado: 'BORRADOR', label: 'Borrador', count: 0, monto: 0 },
      { estado: 'ENVIADO', label: 'Enviado al Cliente', count: 0, monto: 0 },
      { estado: 'APROBADO', label: 'Aprobado', count: 0, monto: 0 },
      { estado: 'CONVERTIDO', label: 'Convertido a OT', count: 0, monto: 0 },
    ];
    for (const pr of data.presupuestos) {
      const f = funnel.find((x) => x.estado === pr.estado);
      if (f) {
        f.count += 1;
        f.monto += Number(pr.total_venta || 0);
      }
    }
    const maxMonto = Math.max(1, ...funnel.map((f) => f.monto));
    return { ventasMes, utilidadNeta, margenPromedio, funnel, maxMonto };
  }, [data]);

  const activeOts = data.ordenes.filter((o) => o.estado_kanban !== 'Finalizado');

  return (
    <div>
      <CommandBar
        title="Panel de Control Operativo"
        subtitle="Resumen financiero, rentabilidad real y embudo de presupuestos del taller"
        actions={[
          { label: 'Nueva Cotización', icon: FileText, variant: 'primary', onClick: () => onNavigate('quoter') },
          { label: 'Tablero Kanban', icon: Kanban, onClick: () => onNavigate('kanban') },
        ]}
      />

      {/* 4 KPIs principales */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <div className="rounded-lg bg-white dark:bg-[#2C2C2C] border border-black/[0.08] dark:border-white/[0.08] p-4 shadow-fluent-card">
          <div className="flex items-center justify-between text-xs text-[#616161] dark:text-[#A0A0A0]">
            <span>Ventas del Mes</span>
            <DollarSign className="w-4 h-4 text-[#0067C0] dark:text-[#60CDFF]" />
          </div>
          <div className="text-2xl font-semibold text-[#1A1A1A] dark:text-[#F5F5F5] mt-2 tabular-nums">
            {formatMoney(metrics.ventasMes)}
          </div>
          <div className="text-[11px] text-[#616161] dark:text-[#A0A0A0] mt-1">
            POS Mostrador + Órdenes aprobadas
          </div>
        </div>

        <div className="rounded-lg bg-white dark:bg-[#2C2C2C] border border-black/[0.08] dark:border-white/[0.08] p-4 shadow-fluent-card">
          <div className="flex items-center justify-between text-xs text-[#616161] dark:text-[#A0A0A0]">
            <span>Utilidad Neta Real</span>
            <TrendingUp className="w-4 h-4 text-[#0F7B0F] dark:text-[#6CCB5F]" />
          </div>
          <div className="text-2xl font-semibold text-[#0F7B0F] dark:text-[#6CCB5F] mt-2 tabular-nums">
            {formatMoney(metrics.utilidadNeta)}
          </div>
          <div className="text-[11px] text-[#616161] dark:text-[#A0A0A0] mt-1">
            Descontando papel, planchas e insumos
          </div>
        </div>

        <div className="rounded-lg bg-white dark:bg-[#2C2C2C] border border-black/[0.08] dark:border-white/[0.08] p-4 shadow-fluent-card">
          <div className="flex items-center justify-between text-xs text-[#616161] dark:text-[#A0A0A0]">
            <span>Margen Bruto Promedio</span>
            <Percent className="w-4 h-4 text-[#0067C0] dark:text-[#60CDFF]" />
          </div>
          <div className="text-2xl font-semibold text-[#1A1A1A] dark:text-[#F5F5F5] mt-2 tabular-nums">
            {metrics.margenPromedio.toFixed(1)}%
          </div>
          <div className="text-[11px] text-[#616161] dark:text-[#A0A0A0] mt-1">
            Rentabilidad ponderada de trabajos
          </div>
        </div>

        <div className="rounded-lg bg-white dark:bg-[#2C2C2C] border border-black/[0.08] dark:border-white/[0.08] p-4 shadow-fluent-card">
          <div className="flex items-center justify-between text-xs text-[#616161] dark:text-[#A0A0A0]">
            <span>OT en Producción</span>
            <Kanban className="w-4 h-4 text-[#9D5D00] dark:text-[#FCE100]" />
          </div>
          <div className="text-2xl font-semibold text-[#1A1A1A] dark:text-[#F5F5F5] mt-2 tabular-nums">
            {activeOts.length}
          </div>
          <div className="text-[11px] text-[#616161] dark:text-[#A0A0A0] mt-1">
            {data.ordenes.filter((o) => o.prioridad === 'Urgente').length} prioridad urgente
          </div>
        </div>
      </div>

      {/* Embudo de Presupuestos y Órdenes Activas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 rounded-lg bg-white dark:bg-[#2C2C2C] border border-black/[0.08] dark:border-white/[0.08] p-5 shadow-fluent-card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-[#1A1A1A] dark:text-[#F5F5F5]">
              Embudo de Presupuestos
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('quoter')}
              className="text-xs text-[#0067C0] dark:text-[#60CDFF] hover:underline inline-flex items-center gap-1"
            >
              Ir al cotizador <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          <div className="space-y-3.5">
            {metrics.funnel.map((stage) => {
              const pct = Math.max(6, Math.round((stage.monto / metrics.maxMonto) * 100));
              return (
                <div key={stage.estado}>
                  <div className="flex items-center justify-between text-xs mb-1 tabular-nums">
                    <span className="font-medium text-[#1A1A1A] dark:text-[#F5F5F5]">{stage.label}</span>
                    <span className="text-[#616161] dark:text-[#A0A0A0]">
                      {stage.count} pres. · {formatMoney(stage.monto)}
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded bg-[#F0F0F0] dark:bg-[#383838] overflow-hidden">
                    <div
                      className="h-full rounded bg-[#0067C0] dark:bg-[#60CDFF] transition-all"
                      style={{ width: `${stage.monto > 0 ? pct : 3}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-6 rounded-lg bg-white dark:bg-[#2C2C2C] border border-black/[0.08] dark:border-white/[0.08] p-5 shadow-fluent-card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-[#1A1A1A] dark:text-[#F5F5F5]">
              Órdenes de Trabajo Recientes
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('kanban')}
              className="text-xs text-[#0067C0] dark:text-[#60CDFF] hover:underline inline-flex items-center gap-1"
            >
              Ver Kanban <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          <div className="divide-y divide-black/[0.06] dark:divide-white/[0.06]">
            {data.ordenes.slice(0, 5).map((ot) => (
              <div key={ot.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <div className="font-medium text-[#1A1A1A] dark:text-[#F5F5F5] truncate">
                    OT #{ot.numero} · {ot.titulo}
                  </div>
                  <div className="text-[11px] text-[#616161] dark:text-[#A0A0A0] truncate">
                    {ot.cliente_nombre} · Entrega: {ot.fecha_entrega}
                  </div>
                </div>
                <div className="text-right shrink-0 tabular-nums">
                  <div className="font-semibold text-[#1A1A1A] dark:text-[#F5F5F5]">{ot.estado_kanban}</div>
                  <div className="text-[11px] text-[#616161] dark:text-[#A0A0A0]">{formatMoney(ot.total_ot)}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
