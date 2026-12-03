import React, { useCallback, useEffect, useState } from 'react';
import TitleBar from './components/ui/TitleBar';
import NavigationSidebar from './components/ui/NavigationSidebar';
import SetupWizardPage from './pages/SetupWizardPage';
import DashboardPage from './pages/DashboardPage';
import QuoterPage from './pages/QuoterPage';
import KanbanPage from './pages/KanbanPage';
import POSPage from './pages/POSPage';
import CurrentAccountsPage from './pages/CurrentAccountsPage';
import CatalogPage from './pages/CatalogPage';
import SettingsAuditPage from './pages/SettingsAuditPage';
import { erpBridge } from './services/ipcBridge';

const SECTION_NAMES = {
  dashboard: 'Panel General',
  quoter: 'Cotizador Híbrido e Imposición',
  kanban: 'Producción y Órdenes de Trabajo',
  pos: 'Punto de Venta (POS) y Caja',
  accounts: 'Cuentas Corrientes',
  catalog: 'Catálogo y Listas de Precios',
  settings: 'Red LAN, Respaldos y Auditoría',
};

const DEFAULT_OPERATOR_PASSWORDS = {
  admin: 'admin123',
  ventas: 'ventas123',
  taller: 'taller123',
};

export default function App() {
  const [darkMode, setDarkMode] = useState(false);
  const [lanConfigured, setLanConfigured] = useState(null);
  const [user, setUser] = useState(null);
  const [activeView, setActiveView] = useState('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [data, setData] = useState(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  const loadBootstrap = useCallback(async () => {
    const res = await erpBridge.getBootstrapData();
    setData(res);
  }, []);

  const startDirectSession = useCallback(async (username = 'admin') => {
    const password = DEFAULT_OPERATOR_PASSWORDS[username] || 'admin123';
    const loginRes = await erpBridge.login({ username, password });
    if (loginRes.ok) {
      setUser(loginRes.user);
    } else {
      setUser({
        id: 1,
        username: 'admin',
        nombreCompleto: 'Carlos Mendoza (Dirección)',
        rol: 'Administrador',
        sessionId: null,
        nombrePc: 'TERMINAL-WIN11',
        ipPc: '127.0.0.1',
      });
    }
    await loadBootstrap();
  }, [loadBootstrap]);

  useEffect(() => {
    (async () => {
      const cfg = await erpBridge.getLanConfig();
      if (!erpBridge.isDesktop()) {
        if (!cfg) {
          await erpBridge.saveLanConfigAndConnect({
            mode: 'server',
            host: '127.0.0.1',
            port: 5432,
            database: 'printing_press_db',
            user: 'postgres',
            password: 'postgres',
          });
        }
        setLanConfigured(true);
        await startDirectSession('admin');
        return;
      }

      if (cfg) {
        setLanConfigured(true);
        await startDirectSession('admin');
      } else {
        setLanConfigured(false);
      }
    })();
  }, [startDirectSession]);

  const handleSetupComplete = async () => {
    setLanConfigured(true);
    await startDirectSession('admin');
  };

  const handleSwitchOperator = async (nextUsername) => {
    if (user?.sessionId) {
      await erpBridge.logout(user.sessionId);
    }
    await startDirectSession(nextUsername);
    setActiveView('dashboard');
  };

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-[#F3F3F3] dark:bg-[#202020] text-[#1A1A1A] dark:text-[#F5F5F5]">
      <TitleBar
        sectionTitle={
          lanConfigured === false
            ? 'Asistente de Instalación LAN'
            : SECTION_NAMES[activeView]
        }
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        darkMode={darkMode}
        onToggleTheme={() => setDarkMode((d) => !d)}
        user={user}
      />

      {lanConfigured === null ? (
        <div className="flex-1 flex items-center justify-center text-xs text-[#616161]">
          Iniciando Printing Press Manager...
        </div>
      ) : !lanConfigured ? (
        <SetupWizardPage onComplete={handleSetupComplete} />
      ) : (
        <div className="flex-1 flex min-h-0">
          <NavigationSidebar
            activeView={activeView}
            onSelectView={setActiveView}
            collapsed={sidebarCollapsed}
            onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
            user={user}
            usuarios={data?.usuarios || []}
            onSwitchOperator={handleSwitchOperator}
          />
          <main className="flex-1 overflow-y-auto p-6 bg-[#F9F9F9]/70 dark:bg-[#242424] rounded-tl-lg border-t border-l border-black/[0.06] dark:border-white/[0.06]">
            {!data || !user ? (
              <div className="text-xs text-[#616161]">Cargando datos del taller...</div>
            ) : (
              <>
                {activeView === 'dashboard' && <DashboardPage data={data} onNavigate={setActiveView} />}
                {activeView === 'quoter' && <QuoterPage data={data} user={user} onRefresh={loadBootstrap} />}
                {activeView === 'kanban' && <KanbanPage data={data} user={user} globalSearch={searchQuery} onRefresh={loadBootstrap} />}
                {activeView === 'pos' && <POSPage data={data} user={user} globalSearch={searchQuery} onRefresh={loadBootstrap} />}
                {activeView === 'accounts' && <CurrentAccountsPage data={data} user={user} onRefresh={loadBootstrap} />}
                {activeView === 'catalog' && <CatalogPage data={data} onRefresh={loadBootstrap} />}
                {activeView === 'settings' && (
                  <SettingsAuditPage
                    data={data}
                    onReconfigureLan={() => setLanConfigured(false)}
                  />
                )}
              </>
            )}
          </main>
        </div>
      )}
    </div>
  );
}
