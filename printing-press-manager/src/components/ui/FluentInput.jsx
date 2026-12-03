import React from 'react';

export const fluentFieldClass =
  'w-full h-8 px-2.5 text-xs rounded bg-white dark:bg-[#252525] text-[#1A1A1A] dark:text-[#F5F5F5] border border-black/[0.14] dark:border-white/[0.14] border-b-black/[0.35] dark:border-b-white/[0.35] focus:outline-none focus:border-b-2 focus:border-b-[#0067C0] dark:focus:border-b-[#60CDFF] transition-colors';

export function FluentField({ label, htmlFor, children, className = '' }) {
  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      {label && (
        <label htmlFor={htmlFor} className="text-[11px] font-medium text-[#454545] dark:text-[#C4C4C4]">
          {label}
        </label>
      )}
      {children}
    </div>
  );
}
