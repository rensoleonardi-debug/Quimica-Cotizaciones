import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export default function FluentModal({ open, onClose, title, subtitle, widthClass = 'max-w-2xl', children, footer }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[2px] p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`w-full ${widthClass} max-h-[90vh] flex flex-col rounded-lg bg-[#FFFFFF] dark:bg-[#2C2C2C] border border-black/[0.1] dark:border-white/[0.1] shadow-fluent-dialog overflow-hidden`}
      >
        <div className="px-5 py-3.5 border-b border-black/[0.08] dark:border-white/[0.08] flex items-center justify-between gap-3 bg-[#F9F9F9] dark:bg-[#272727]">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-[#1A1A1A] dark:text-[#F5F5F5] truncate">{title}</h2>
            {subtitle && <p className="text-xs text-[#616161] dark:text-[#A0A0A0] truncate">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar diálogo"
            className="w-8 h-8 rounded flex items-center justify-center text-[#555555] dark:text-[#CCCCCC] hover:bg-black/[0.06] dark:hover:bg-white/[0.08]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex-1">{children}</div>

        {footer && (
          <div className="px-5 py-3 border-t border-black/[0.08] dark:border-white/[0.08] bg-[#F9F9F9] dark:bg-[#272727] flex items-center justify-end gap-2">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
