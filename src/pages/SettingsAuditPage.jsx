import React, { useState } from 'react';
import { HardDriveDownload, ShieldCheck, Network } from 'lucide-react';
import CommandBar from '../components/ui/CommandBar';
import InfoBar from '../components/ui/InfoBar';
import { erpBridge } from '../services/ipcBridge';

export default function SettingsAuditPage({ data, onReconfigureLan }) {
  const [backupNotice, setBackupNotice] = useState(null);

  const handleBackup = async () => {
    const res = await erpBridge.runPgBackup();
    if (res.ok) {
      setBackupNotice({
        severity: 'success',
        title: 'Respaldo PostgreSQL completado',
        message: `Archivo generado mediante pg_dump en: ${res.path}`,
      });
    } else if (!res.canceled) {
      setBackupNotice({
        severity: 'error',
        title: 'Error en respaldo',
        message: res.error || 'No se pudo completar pg_dump.',
      });
    }
  };

  return (
    <div>
      <CommandBar
        title="Red LAN, Respaldos y Auditoría"
        subtitle="Monitoreo de sesiones por PC/IP, configuración ODBC para Excel/Power BI y backup pg_dump"
        actions={[
          { label: 'Reconfigurar Red LAN', icon: Network, onClick: onReconfigureLan },
          { label: 'Respaldo PostgreSQL (pg_dump)', icon: HardDriveDownload, variant: 'primary', onClick: handleBackup },
        ]}
      />

      {backupNotice && (
        <InfoBar
          severity={backupNotice.severity}
          title={backupNotice.title}
          message={backupNotice.message}
          onClose={() => setBackupNotice(null)}
        />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 rounded-lg bg-white dark:bg-[#2C2C2C] border border-black/[0.08] dark:border-white/[0.08] p-4 shadow-fluent-card overflow-x-auto">
          <h2 className="text-sm font-semibold mb-3 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#0067C0] dark:text-[#60CDFF]" /> Registro de Auditoría de Sesiones
          </h2>
          <table className="w-full text-xs tabular-nums">
            <thead>
              <tr className="text-left text-[#616161] dark:text-[#A0A0A0] border-b border-black/[0.08] dark:border-white/[0.08]">
                <th className="py-2 font-medium">Usuario</th>
                <th className="py-2 font-medium">Rol</th>
                <th className="py-2 font-medium">Estación PC</th>
                <th className="py-2 font-medium">IP LAN</th>
                <th className="py-2 font-medium">Inicio</th>
                <th className="py-2 font-medium text-right">Duración</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.05]">
              {data.auditoria.map((a) => (
                <tr key={a.id}>
                  <td className="py-2 font-medium">{a.nombre_completo}</td>
                  <td className="py-2">{a.rol}</td>
                  <td className="py-2 font-mono">{a.nombre_pc}</td>
                  <td className="py-2 font-mono">{a.ip_pc}</td>
                  <td className="py-2">{new Date(a.inicio_en).toLocaleString('es-AR')}</td>
                  <td className="py-2 text-right">
                    {a.duracion_segundos != null ? `${Math.round(a.duracion_segundos / 60)} min` : 'Activa'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="lg:col-span-4 rounded-lg bg-white dark:bg-[#2C2C2C] border border-black/[0.08] dark:border-white/[0.08] p-4 shadow-fluent-card space-y-3 text-xs">
          <h2 className="text-sm font-semibold">Vistas ODBC para Excel / Power BI</h2>
          <p className="text-[#616161] dark:text-[#A0A0A0]">
            Conéctese vía controlador PostgreSQL psqlODBC (x64) utilizando estas vistas normalizadas:
          </p>
          <ul className="space-y-1.5 font-mono text-[11px] bg-[#F9F9F9] dark:bg-[#252525] p-3 rounded border border-black/[0.06] dark:border-white/[0.06]">
            <li>v_odbc_ventas_margen</li>
            <li>v_odbc_produccion_ot</li>
            <li>v_odbc_saldos_clientes</li>
            <li>v_odbc_presupuestos_embudo</li>
          </ul>
          <div className="pt-2 border-t border-black/[0.06] dark:border-white/[0.06] text-[11px] text-[#616161] dark:text-[#A0A0A0]">
            Carpeta compartida taller: <span className="font-mono">{data.config?.carpeta_compartida_raiz}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
