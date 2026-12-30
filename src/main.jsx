import { initStateStore, removeStateRaw } from './stateStore.js'
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-700.css';
import '@fontsource/inter/latin-800.css';
import '@fontsource/inter/latin-900.css';
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'
import './theme/dourado.css'
import './theme/crimson.css'
import './theme/claro.css'
import { applyTheme, initAutoTheme, loadTheme } from './theme/theme.js'
import { initNativeTheme } from './theme/nativeTheme.js'
import { STATE_KEY, quarantineCorruptState } from './storage.js'
import { formatBackupDay, getLatestAutoBackup, initAutoBackup, restoreAutoBackup } from './autoBackup.js'
import { initPrivacyShield } from './utils/privacyShield.js'
import { initEcoMode } from './utils/ecoMode.js'

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '', retries: 0, latestBackup: null, restoring: false };
    this.backupLookupDone = false;
  }

  componentDidUpdate(prevProps, prevState) {
    // Ao cair na tela de Recuperação, procura o último backup automático válido (uma vez só).
    if (this.state.hasError && !prevState.hasError && !this.backupLookupDone) {
      this.backupLookupDone = true;
      getLatestAutoBackup()
        .then((info) => {
          if (info) this.setState({ latestBackup: info });
        })
        .catch(() => {});
    }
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
            <h2 className="text-base font-extrabold text-emerald-400">Axion • Recuperação</h2>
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
              {this.state.retries >= 1 ? 'Reiniciar o app' : 'Recarregar interface'}
            </button>
          {this.state.latestBackup && (
            <button
              type="button"
              data-testid="restore-last-backup"
              disabled={this.state.restoring}
              onClick={async () => {
                const info = this.state.latestBackup;
                if (!window.confirm('Restaurar o backup automático de ' + formatBackupDay(info.day) + '? Os dados atuais ficam guardados em uma cópia de segurança interna.')) return;
                this.setState({ restoring: true });
                try {
                  await restoreAutoBackup(info.payload);
                  window.location.reload();
                } catch (e) {
                  this.setState({ restoring: false });
                  window.alert((e && e.message) || 'Não foi possível restaurar o backup.');
                }
              }}
              className="w-full py-2.5 px-4 rounded-xl bg-amber-400 text-zinc-950 font-extrabold text-xs disabled:opacity-50"
            >
              Restaurar último backup ({formatBackupDay(this.state.latestBackup.day)})
            </button>
          )}
          {this.state.retries >= 1 && (
            <button
              type="button"
              onClick={async () => {
                if (!window.confirm('Isso reinicia o app com dados padrão. Seus dados atuais ficam guardados em uma cópia de segurança interna. Continuar?')) return;
                try {
                  quarantineCorruptState(STATE_KEY);
                  await removeStateRaw();
                } catch (_) { /* segue para o reload */ }
                window.location.reload();
              }}
              className="border border-zinc-700 w-full py-2.5 px-4 rounded-xl bg-zinc-800 text-zinc-200 font-bold text-xs"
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

initEcoMode(); // antes do tema: a economia muda o tema que vai para a tela
applyTheme(loadTheme()); // antes da primeira renderização, para não piscar
initNativeTheme(); // o alarme nativo usa o mesmo tema
initAutoTheme();
initPrivacyShield();
const root = ReactDOM.createRoot(document.getElementById('root'))

// O estado precisa estar carregado antes da primeira tela e do backup automático.
initStateStore().then(() => {
initAutoBackup();
root.render(
  <React.StrictMode>
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  </React.StrictMode>,
)
}).catch((e) => {
  console.error(e)
  root.render(<button type="button" onClick={() => window.location.reload()} style={{ margin: 32, padding: 16 }}>Não foi possível ler seus dados. Toque para tentar de novo.</button>)
})
