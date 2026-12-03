import React, { useState } from 'react';
import { Lock, User, Printer, ArrowRight } from 'lucide-react';
import { erpBridge } from '../services/ipcBridge';
import InfoBar from '../components/ui/InfoBar';
import { FluentField, fluentFieldClass } from '../components/ui/FluentInput';

export default function LoginPage({ onLoginSuccess, onReconfigureLan }) {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('admin123');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    const res = await erpBridge.login({ username, password });
    setLoading(false);
    if (res.ok) {
      onLoginSuccess(res.user);
    } else {
      setError(res.error || 'No se pudo iniciar sesión.');
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center p-6 bg-[#F3F3F3] dark:bg-[#202020]">
      <div className="w-full max-w-md rounded-lg bg-white dark:bg-[#2C2C2C] border border-black/[0.08] dark:border-white/[0.08] shadow-fluent-dialog p-6">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-lg bg-[#0067C0] dark:bg-[#60CDFF] flex items-center justify-center shrink-0">
            <Printer className="w-5 h-5 text-white dark:text-[#141414]" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-[#1A1A1A] dark:text-[#F5F5F5]">
              Printing Press Manager
            </h1>
            <p className="text-xs text-[#616161] dark:text-[#A0A0A0]">
              Control de acceso con auditoría de estación LAN
            </p>
          </div>
        </div>

        {error && <InfoBar severity="error" title="Acceso denegado" message={error} onClose={() => setError('')} />}

        <form onSubmit={handleSubmit} className="space-y-4">
          <FluentField label="Usuario" htmlFor="login-user">
            <div className="relative">
              <User className="w-3.5 h-3.5 text-[#707070] absolute left-2.5 top-2.5" />
              <input
                id="login-user"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className={`${fluentFieldClass} pl-8`}
                required
              />
            </div>
          </FluentField>

          <FluentField label="Contraseña" htmlFor="login-pass">
            <div className="relative">
              <Lock className="w-3.5 h-3.5 text-[#707070] absolute left-2.5 top-2.5" />
              <input
                id="login-pass"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`${fluentFieldClass} pl-8`}
                required
              />
            </div>
          </FluentField>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-9 rounded text-xs font-semibold bg-[#0067C0] hover:bg-[#005A9E] text-white dark:bg-[#60CDFF] dark:hover:bg-[#4CC2FF] dark:text-[#141414] inline-flex items-center justify-center gap-2 transition-colors"
          >
            <span>{loading ? 'Validando credenciales...' : 'Iniciar sesión en el taller'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-black/[0.08] dark:border-white/[0.08] flex items-center justify-between text-[11px] text-[#616161] dark:text-[#A0A0A0]">
          <span>Perfiles: admin / ventas / taller</span>
          <button
            type="button"
            onClick={onReconfigureLan}
            className="text-[#0067C0] dark:text-[#60CDFF] hover:underline font-medium"
          >
            Configurar red LAN
          </button>
        </div>
      </div>
    </div>
  );
}
