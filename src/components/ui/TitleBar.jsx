import React, { useEffect, useState } from 'react';
import { Minus, Square, Copy, X, Search, Sun, Moon, Printer, Download } from 'lucide-react';
import { erpBridge } from '../../services/ipcBridge';

export default function TitleBar({
  sectionTitle,
  searchQuery,
  onSearchChange,
  darkMode,
  onToggleTheme,
  user,
}) {
  const [isMaximized, setIsMaximized] = useState(false);

  useEffect(() => {
    const unsub = erpBridge.onWindowMaximizedChange((max) => setIsMaximized(max));
    return unsub;
  }, []);

  const handleMaximize = async () => {
    const res = await erpBridge.windowMaximizeToggle();
    setIsMaximized(Boolean(res));
  };

  return (
    <header className="h-8 w-full flex items-center justify-between bg-[#F3F3F3] dark:bg-[#202020] border-b border-black/[0.08] dark:border-white/[0.08] select-none win-drag shrink-0 z-30">
      {/* Zona izquierda: Icono y Título de sección */}
      <div className="flex items-center gap-2.5 pl-3 min-w-0">
        <div className="w-4 h-4 rounded-[3px] bg-[#0067C0] dark:bg-[#60CDFF] flex items-center justify-center shrink-0">
          <Printer className="w-2.5 h-2.5 text-white dark:text-[#141414]" />
        </div>
        <span className="text-xs font-semibold text-[#1A1A1A] dark:text-[#F5F5F5] whitespace-nowrap">
          Printing Press Manager
        </span>
        {sectionTitle && (
          <>
            <span className="text-xs text-[#616161] dark:text-[#A0A0A0]">·</span>
            <span className="text-xs text-[#616161] dark:text-[#B5B5B5] truncate">
              {sectionTitle}
            </span>
          </>
        )}
      </div>

      {/* Zona central: Buscador global */}
      {user ? (
        <div className="win-no-drag flex-1 max-w-md mx-4">
          <div className="relative flex items-center">
            <Search className="w-3.5 h-3.5 text-[#616161] dark:text-[#A0A0A0] absolute left-2.5 pointer-events-none" />
            <input
              type="search"
              aria-label="Buscador global"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Buscar OT, presupuestos, clientes o SKU..."
              className="w-full h-6 pl-8 pr-3 text-xs rounded bg-white/90 dark:bg-[#2C2C2C] text-[#1A1A1A] dark:text-[#F5F5F5] placeholder-[#707070] border border-black/[0.08] dark:border-white/[0.08] focus:outline-none focus:border-b-2 focus:border-b-[#0067C0] dark:focus:border-b-[#60CDFF] transition-colors"
            />
          </div>
        </div>
      ) : (
        <div className="flex-1" />
      )}

      {/* Zona derecha: Descarga .zip + Tema + Controles de ventana Windows 11 */}
      <div className="flex items-center h-full win-no-drag shrink-0">
        {!erpBridge.isDesktop() && (
          <a
            href="/printing-press-manager.zip"
            download="printing-press-manager.zip"
            className="h-6 mr-1.5 px-2 rounded text-[11px] font-medium bg-[#0067C0] hover:bg-[#005A9E] text-white inline-flex items-center gap-1 whitespace-nowrap"
          >
            <Download className="w-3 h-3" />
            <span>Proyecto .zip</span>
          </a>
        )}
        <button
          type="button"
          onClick={onToggleTheme}
          title={darkMode ? 'Cambiar a Modo Claro' : 'Cambiar a Modo Oscuro'}
          aria-label={darkMode ? 'Cambiar a Modo Claro' : 'Cambiar a Modo Oscuro'}
          className="h-8 px-2.5 flex items-center justify-center text-[#454545] dark:text-[#D4D4D4] hover:bg-black/[0.05] dark:hover:bg-white/[0.06] transition-colors"
        >
          {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
        </button>

        <button
          type="button"
          onClick={() => erpBridge.windowMinimize()}
          aria-label="Minimizar ventana"
          className="h-8 w-11 flex items-center justify-center text-[#454545] dark:text-[#D4D4D4] hover:bg-black/[0.05] dark:hover:bg-white/[0.06] transition-colors"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={handleMaximize}
          aria-label={isMaximized ? 'Restaurar ventana' : 'Maximizar ventana'}
          className="h-8 w-11 flex items-center justify-center text-[#454545] dark:text-[#D4D4D4] hover:bg-black/[0.05] dark:hover:bg-white/[0.06] transition-colors"
        >
          {isMaximized ? <Copy className="w-3 h-3" /> : <Square className="w-3 h-3" />}
        </button>
        <button
          type="button"
          onClick={() => erpBridge.windowClose()}
          aria-label="Cerrar ventana"
          className="h-8 w-11 flex items-center justify-center text-[#454545] dark:text-[#D4D4D4] hover:bg-[#C42B1C] hover:text-white transition-colors"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </header>
  );
}
