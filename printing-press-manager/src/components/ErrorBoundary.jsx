import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, errorMessage: error?.message || 'Error inesperado de renderizado.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[#F3F3F3] text-[#1A1A1A]">
          <div className="max-w-md w-full rounded-lg bg-white border border-black/10 p-6 shadow-fluent-dialog">
            <div className="flex items-center gap-2.5 text-[#C42B1C] mb-2">
              <AlertTriangle className="w-5 h-5" />
              <h1 className="text-base font-semibold">No se pudo cargar la interfaz</h1>
            </div>
            <p className="text-xs text-[#616161] mb-4">{this.state.errorMessage}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="h-8 px-4 rounded text-xs font-medium bg-[#0067C0] text-white inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Recargar aplicación
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
