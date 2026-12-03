import React from 'react';

export default function CommandBar({ title, subtitle, actions = [] }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 pb-4 mb-5 border-b border-black/[0.08] dark:border-white/[0.08]">
      <div className="min-w-0">
        <h1 className="text-xl font-semibold tracking-tight text-[#1A1A1A] dark:text-[#F5F5F5] truncate">
          {title}
        </h1>
        {subtitle && (
          <p className="text-xs text-[#616161] dark:text-[#A8A8A8] mt-0.5 truncate">
            {subtitle}
          </p>
        )}
      </div>
      {actions.length > 0 && (
        <div className="flex items-center gap-2 flex-wrap">
          {actions.map((act, idx) => {
            const Icon = act.icon;
            const isPrimary = act.variant === 'primary';
            return (
              <button
                key={idx}
                type="button"
                onClick={act.onClick}
                disabled={act.disabled}
                className={`h-8 px-3.5 rounded text-xs font-medium inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                  isPrimary
                    ? 'bg-[#0067C0] hover:bg-[#005A9E] text-white dark:bg-[#60CDFF] dark:hover:bg-[#4CC2FF] dark:text-[#141414]'
                    : 'bg-white dark:bg-[#2C2C2C] text-[#1A1A1A] dark:text-[#F5F5F5] border border-black/[0.1] dark:border-white/[0.1] hover:bg-[#F9F9F9] dark:hover:bg-[#353535]'
                }`}
              >
                {Icon && <Icon className="w-3.5 h-3.5 shrink-0" />}
                <span>{act.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
