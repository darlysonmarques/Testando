import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'
import { STATE_KEY, quarantineCorruptState } from './storage.js'

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '', retries: 0 };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error && error.message ? String(error.message) : 'Erro inesperado na interface'
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col items-center justify-center p-6 text-center space-y-4">
          <div className="w-full max-w-sm bg-zinc-900 border border-zinc-800 rounded-3xl p-5 space-y-3">
            <h2 className="text-base font-extrabold text-emerald-400">ApexPulse • Recuperação</h2>
            <p className="text-xs text-zinc-300 leading-relaxed">
              Ocorreu uma falha temporária ao atualizar a tela ({this.state.errorMessage}).
            </p>
            <button
              type="button"
              onClick={() => {
                if (this.state.retries >= 1) {
                  window.location.reload();
                } else {
                  this.setState((s) => ({ hasError: false, errorMessage: '', retries: s.retries + 1 }));
                }
              }}
              className="w-full py-2.5 px-4 rounded-xl bg-emerald-500 text-zinc-950 font-extrabold text-xs"
            >
              {this.state.retries >= 1 ? 'Reiniciar o app' : 'Recarregar Interface'}
            </button>
          {this.state.retries >= 1 && (
            <button
              type="button"
              onClick={() => {
                if (!window.confirm('Isso reinicia o app com dados padrão. Seus dados atuais ficam guardados em uma cópia de segurança interna. Continuar?')) return;
                try {
                  quarantineCorruptState(STATE_KEY);
                  localStorage.removeItem(STATE_KEY);
                } catch (_) { /* segue para o reload */ }
                window.location.reload();
              }}
              className="w-full py-2.5 px-4 rounded-xl bg-zinc-800 text-zinc-200 font-bold text-xs"
            >
              Restaurar padrão (guarda cópia dos dados)
            </button>
          )}
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  </React.StrictMode>,
)
