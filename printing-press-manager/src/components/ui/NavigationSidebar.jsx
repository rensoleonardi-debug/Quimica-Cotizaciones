import React from 'react';
import {
  LayoutDashboard,
  Calculator,
  Kanban,
  ShoppingCart,
  BookOpen,
  Wallet,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  UserCheck,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Panel General', icon: LayoutDashboard, roles: ['Administrador', 'Ventas/Mostrador', 'Taller/Producción'] },
  { id: 'quoter', label: 'Cotizador Híbrido', icon: Calculator, roles: ['Administrador', 'Ventas/Mostrador'] },
  { id: 'kanban', label: 'Producción (OT)', icon: Kanban, roles: ['Administrador', 'Ventas/Mostrador', 'Taller/Producción'] },
  { id: 'pos', label: 'Punto de Venta', icon: ShoppingCart, roles: ['Administrador', 'Ventas/Mostrador'] },
  { id: 'accounts', label: 'Cuentas Corrientes', icon: Wallet, roles: ['Administrador', 'Ventas/Mostrador'] },
  { id: 'catalog', label: 'Catálogo y Precios', icon: BookOpen, roles: ['Administrador', 'Ventas/Mostrador'] },
  { id: 'settings', label: 'Red LAN y Auditoría', icon: Settings, roles: ['Administrador', 'Ventas/Mostrador', 'Taller/Producción'] },
];

export default function NavigationSidebar({
  activeView,
  onSelectView,
  collapsed,
  onToggleCollapse,
  user,
  usuarios = [],
  onSwitchOperator,
}) {
  const visibleItems = NAV_ITEMS.filter((item) => !user || item.roles.includes(user.rol));

  return (
    <aside
      className={`${
        collapsed ? 'w-14' : 'w-60'
      } shrink-0 h-full bg-[#F3F3F3] dark:bg-[#202020] border-r border-black/[0.08] dark:border-white/[0.08] flex flex-col justify-between transition-all duration-150 select-none`}
    >
      <div className="p-2 flex flex-col gap-1">
        <div className="flex items-center justify-between px-2 py-1.5 mb-1">
          {!collapsed && (
            <span className="text-[11px] font-semibold tracking-wide text-[#616161] dark:text-[#A0A0A0]">
              Módulos del Taller
            </span>
          )}
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expandir barra lateral' : 'Colapsar barra lateral'}
            className="w-8 h-8 rounded flex items-center justify-center text-[#454545] dark:text-[#D4D4D4] hover:bg-black/[0.05] dark:hover:bg-white/[0.06] transition-colors"
          >
            {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
        </div>

        <nav aria-label="Navegación principal" className="flex flex-col gap-0.5">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectView(item.id)}
                title={collapsed ? item.label : undefined}
                className={`relative group h-9 px-2.5 rounded flex items-center gap-3 text-[13px] transition-colors ${
                  isActive
                    ? 'bg-black/[0.05] dark:bg-white/[0.07] font-semibold text-[#1A1A1A] dark:text-white'
                    : 'text-[#454545] dark:text-[#CCCCCC] hover:bg-black/[0.04] dark:hover:bg-white/[0.05]'
                }`}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-4 rounded-full bg-[#0067C0] dark:bg-[#60CDFF]"
                  />
                )}
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? 'text-[#0067C0] dark:text-[#60CDFF]' : 'text-[#555555] dark:text-[#B5B5B5]'
                  }`}
                />
                {!collapsed && <span className="truncate whitespace-nowrap">{item.label}</span>}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Selector directo de operador activo (sin pantalla de login) */}
      <div className="p-2 border-t border-black/[0.08] dark:border-white/[0.08]">
        {!collapsed && user ? (
          <div className="px-2.5 py-2 rounded bg-white/70 dark:bg-[#2C2C2C] border border-black/[0.06] dark:border-white/[0.06] space-y-1.5">
            <div className="flex items-center gap-1.5 text-[11px] text-[#616161] dark:text-[#A0A0A0]">
              <UserCheck className="w-3.5 h-3.5 text-[#0067C0] dark:text-[#60CDFF]" />
              <span>Operador activo</span>
            </div>
            <select
              aria-label="Cambiar operador activo"
              value={user.username}
              onChange={(e) => onSwitchOperator(e.target.value)}
              className="w-full h-7 px-2 text-xs font-medium rounded bg-white dark:bg-[#252525] text-[#1A1A1A] dark:text-[#F5F5F5] border border-black/[0.1] dark:border-white/[0.1] focus:outline-none focus:border-b-2 focus:border-b-[#0067C0] dark:focus:border-b-[#60CDFF]"
            >
              {(usuarios.length > 0
                ? usuarios
                : [
                    { username: 'admin', nombre_completo: 'Carlos Mendoza (Dirección)', rol: 'Administrador' },
                    { username: 'ventas', nombre_completo: 'Lucía Fernández (Mostrador)', rol: 'Ventas/Mostrador' },
                    { username: 'taller', nombre_completo: 'Martín Sosa (Prensa y Taller)', rol: 'Taller/Producción' },
                  ]
              ).map((u) => (
                <option key={u.username} value={u.username}>
                  {u.nombre_completo}
                </option>
              ))}
            </select>
            <p className="text-[11px] text-[#616161] dark:text-[#A0A0A0] truncate">
              {user.rol} · {user.nombrePc}
            </p>
          </div>
        ) : (
          <div className="h-9 flex items-center justify-center text-[#0067C0] dark:text-[#60CDFF]" title={user?.nombreCompleto}>
            <UserCheck className="w-4 h-4" />
          </div>
        )}
      </div>
    </aside>
  );
}
