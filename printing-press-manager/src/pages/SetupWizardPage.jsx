import React, { useState } from 'react';
import { Server, Monitor, CheckCircle2, Wifi, Database, ArrowRight } from 'lucide-react';
import { erpBridge } from '../services/ipcBridge';
import InfoBar from '../components/ui/InfoBar';
import { FluentField, fluentFieldClass } from '../components/ui/FluentInput';

export default function SetupWizardPage({ onComplete }) {
  const [step, setStep] = useState(1);
  const [mode, setMode] = useState('server');
  const [host, setHost] = useState('127.0.0.1');
  const [port, setPort] = useState('5432');
  const [database, setDatabase] = useState('printing_press_db');
  const [user, setUser] = useState('postgres');
  const [password, setPassword] = useState('postgres');
  const [initializeSchema, setInitializeSchema] = useState(true);
  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState(null);

  const handleSelectMode = (nextMode) => {
    setMode(nextMode);
    setHost(nextMode === 'server' ? '127.0.0.1' : '192.168.1.50');
    setInitializeSchema(nextMode === 'server');
    setStatus(null);
  };

  const handleTest = async () => {
    setTesting(true);
    setStatus(null);
    const res = await erpBridge.testPgConnection({ mode, host, port, database, user, password });
    setTesting(false);
    if (res.ok) {
      setStatus({
        severity: 'success',
        title: 'Conexión verificada',
        message: `${res.pgVersion || 'PostgreSQL'} · Latencia ${res.latencyMs} ms`,
      });
    } else {
      setStatus({
        severity: 'error',
        title: 'Error de conectividad',
        message: res.error,
      });
    }
  };

  const handleFinish = async (e) => {
    e.preventDefault();
    setSaving(true);
    const res = await erpBridge.saveLanConfigAndConnect({
      mode,
      host,
      port,
      database,
      user,
      password,
      initializeSchema,
    });
    setSaving(false);
    if (res.ok) {
      onComplete();
    } else {
      setStatus({ severity: 'error', title: 'No se pudo guardar', message: res.error });
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center p-6 bg-[#F3F3F3] dark:bg-[#202020]">
      <div className="w-full max-w-2xl rounded-lg bg-white dark:bg-[#2C2C2C] border border-black/[0.08] dark:border-white/[0.08] shadow-fluent-dialog overflow-hidden">
        {/* Cabecera estilo Instalador Windows 11 */}
        <div className="px-6 py-5 border-b border-black/[0.08] dark:border-white/[0.08] bg-[#F9F9F9] dark:bg-[#272727] flex items-center justify-between">
          <div>
            <h1 className="text-lg font-semibold text-[#1A1A1A] dark:text-[#F5F5F5]">
              Asistente de Configuración LAN · Printing Press Manager
            </h1>
            <p className="text-xs text-[#616161] dark:text-[#A0A0A0] mt-0.5">
              Paso {step} de 2 · Arquitectura Cliente-Servidor sobre PostgreSQL
            </p>
          </div>
          <Database className="w-6 h-6 text-[#0067C0] dark:text-[#60CDFF]" />
        </div>

        <div className="p-6">
          {status && (
            <InfoBar
              severity={status.severity}
              title={status.title}
              message={status.message}
              onClose={() => setStatus(null)}
            />
          )}

          {step === 1 ? (
            <div className="space-y-5">
              <p className="text-sm text-[#454545] dark:text-[#D4D4D4]">
                Seleccione el rol que cumplirá esta computadora dentro de la red local (LAN) de la imprenta:
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => handleSelectMode('server')}
                  className={`p-4 rounded-lg border text-left transition-all ${
                    mode === 'server'
                      ? 'border-[#0067C0] dark:border-[#60CDFF] bg-[#0067C0]/[0.05] dark:bg-[#60CDFF]/[0.08]'
                      : 'border-black/[0.1] dark:border-white/[0.1] hover:bg-black/[0.02] dark:hover:bg-white/[0.03]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <Server className="w-5 h-5 text-[#0067C0] dark:text-[#60CDFF]" />
                    {mode === 'server' && <CheckCircle2 className="w-4 h-4 text-[#0067C0] dark:text-[#60CDFF]" />}
                  </div>
                  <div className="text-sm font-semibold text-[#1A1A1A] dark:text-[#F5F5F5]">Servidor Principal</div>
                  <p className="text-xs text-[#616161] dark:text-[#A0A0A0] mt-1">
                    Aloja PostgreSQL localmente, inicializa tablas/vistas ODBC y centraliza los datos de todo el taller.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectMode('client')}
                  className={`p-4 rounded-lg border text-left transition-all ${
                    mode === 'client'
                      ? 'border-[#0067C0] dark:border-[#60CDFF] bg-[#0067C0]/[0.05] dark:bg-[#60CDFF]/[0.08]'
                      : 'border-black/[0.1] dark:border-white/[0.1] hover:bg-black/[0.02] dark:hover:bg-white/[0.03]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <Monitor className="w-5 h-5 text-[#0067C0] dark:text-[#60CDFF]" />
                    {mode === 'client' && <CheckCircle2 className="w-4 h-4 text-[#0067C0] dark:text-[#60CDFF]" />}
                  </div>
                  <div className="text-sm font-semibold text-[#1A1A1A] dark:text-[#F5F5F5]">Terminal Cliente</div>
                  <p className="text-xs text-[#616161] dark:text-[#A0A0A0] mt-1">
                    Se conecta por IP LAN a la PC Servidor Principal para puestos de Mostrador, Cotización o Prensa.
                  </p>
                </button>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="h-8 px-4 rounded text-xs font-medium bg-[#0067C0] hover:bg-[#005A9E] text-white inline-flex items-center gap-2"
                >
                  <span>Siguiente</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleFinish} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <FluentField label={mode === 'server' ? 'Host Local' : 'IP LAN del Servidor'} htmlFor="lan-host" className="sm:col-span-2">
                  <input id="lan-host" value={host} onChange={(e) => setHost(e.target.value)} className={fluentFieldClass} required />
                </FluentField>
                <FluentField label="Puerto PostgreSQL" htmlFor="lan-port">
                  <input id="lan-port" value={port} onChange={(e) => setPort(e.target.value)} className={fluentFieldClass} required />
                </FluentField>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <FluentField label="Base de Datos" htmlFor="lan-db">
                  <input id="lan-db" value={database} onChange={(e) => setDatabase(e.target.value)} className={fluentFieldClass} required />
                </FluentField>
                <FluentField label="Usuario PostgreSQL" htmlFor="lan-user">
                  <input id="lan-user" value={user} onChange={(e) => setUser(e.target.value)} className={fluentFieldClass} required />
                </FluentField>
                <FluentField label="Contraseña" htmlFor="lan-pass">
                  <input id="lan-pass" type="password" value={password} onChange={(e) => setPassword(e.target.value)} className={fluentFieldClass} />
                </FluentField>
              </div>

              {mode === 'server' && (
                <label className="flex items-center gap-2 text-xs text-[#454545] dark:text-[#D4D4D4] pt-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={initializeSchema}
                    onChange={(e) => setInitializeSchema(e.target.checked)}
                    className="rounded border-black/25 accent-[#0067C0]"
                  />
                  Ejecutar automáticamente schema.sql y datos iniciales (seed.sql) si las tablas no existen
                </label>
              )}

              <div className="flex items-center justify-between pt-3 border-t border-black/[0.08] dark:border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="h-8 px-3.5 rounded text-xs font-medium bg-white dark:bg-[#323232] border border-black/[0.1] dark:border-white/[0.1]"
                >
                  Atrás
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleTest}
                    disabled={testing}
                    className="h-8 px-3.5 rounded text-xs font-medium bg-white dark:bg-[#323232] border border-black/[0.1] dark:border-white/[0.1] inline-flex items-center gap-1.5"
                  >
                    <Wifi className="w-3.5 h-3.5 text-[#0067C0] dark:text-[#60CDFF]" />
                    <span>{testing ? 'Probando...' : 'Probar conexión'}</span>
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="h-8 px-4 rounded text-xs font-medium bg-[#0067C0] hover:bg-[#005A9E] text-white"
                  >
                    {saving ? 'Conectando...' : 'Guardar y continuar'}
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
