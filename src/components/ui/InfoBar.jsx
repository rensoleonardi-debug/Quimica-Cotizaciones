import React from 'react';
import { Info, CheckCircle2, AlertTriangle, XCircle, X } from 'lucide-react';

const STYLES = {
  info: {
    wrap: 'bg-[#EFF6FC] dark:bg-[#1E2A36] border-[#0067C0]/25 dark:border-[#60CDFF]/25 text-[#1A1A1A] dark:text-[#F0F6FC]',
    iconColor: 'text-[#0067C0] dark:text-[#60CDFF]',
    Icon: Info,
  },
  success: {
    wrap: 'bg-[#DFF6DD] dark:bg-[#1A2E1B] border-[#0F7B0F]/25 dark:border-[#6CCB5F]/25 text-[#1A1A1A] dark:text-[#E8F5E8]',
    iconColor: 'text-[#0F7B0F] dark:text-[#6CCB5F]',
    Icon: CheckCircle2,
  },
  warning: {
    wrap: 'bg-[#FFF4CE] dark:bg-[#332B14] border-[#9D5D00]/25 dark:border-[#FCE100]/25 text-[#1A1A1A] dark:text-[#FFF8DF]',
    iconColor: 'text-[#9D5D00] dark:text-[#FCE100]',
    Icon: AlertTriangle,
  },
  error: {
    wrap: 'bg-[#FDE7E9] dark:bg-[#3A1C1F] border-[#C42B1C]/25 dark:border-[#FF99A4]/25 text-[#1A1A1A] dark:text-[#FDE7E9]',
    iconColor: 'text-[#C42B1C] dark:text-[#FF99A4]',
    Icon: XCircle,
  },
};

export default function InfoBar({ severity = 'info', title, message, onClose, action }) {
  const cfg = STYLES[severity] || STYLES.info;
  const Icon = cfg.Icon;

  return (
    <div
      role="status"
      className={`rounded-lg border px-3.5 py-2.5 mb-4 flex items-center justify-between gap-3 text-xs ${cfg.wrap}`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <Icon className={`w-4 h-4 shrink-0 ${cfg.iconColor}`} />
        <div className="min-w-0">
          {title && <span className="font-semibold mr-1.5">{title}</span>}
          <span className="opacity-90">{message}</span>
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {action}
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar notificación"
            className="w-6 h-6 rounded flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
