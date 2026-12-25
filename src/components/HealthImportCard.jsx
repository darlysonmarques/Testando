import { useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { HeartPulse } from 'lucide-react';
import { HealthConnect, hasAnyAccess, importHealth } from '../healthSync.js';
import { logSoft } from '../log.js';
import BottomSheet from './BottomSheet.jsx';
import CollapsibleHeader from './CollapsibleHeader.jsx';
import { useCollapseOnBackground } from '../utils/backgroundCollapse.js';

const MESSAGES = {
  unsupported: 'Este aparelho não é compatível com o Health Connect (é preciso Android 9 ou mais novo).',
  install: 'Instale ou atualize o app Health Connect e volte aqui.'
};

export default function HealthImportCard({ state, setState, saveWeightDraft, nightMode = true }) {
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const stateRef = useRef(state);
  stateRef.current = state;
  const native = Capacitor.isNativePlatform();
  const [open, setOpen] = useState(false);
  useCollapseOnBackground(() => setOpen(false));

  useEffect(() => {
    if (!native) return undefined;
    const refresh = () => {
      if (document.visibilityState !== 'visible') return;
      HealthConnect.status()
        .then((r) => setStatus(r.status))
        .catch((e) => logSoft('health-status', e));
    };
    refresh();
    document.addEventListener('visibilitychange', refresh);
    return () => document.removeEventListener('visibilitychange', refresh);
  }, [native]);

  if (!native || !status) return null;

  const importNow = async () => {
    setBusy(true);
    setMessage('');
    try {
      const access = await HealthConnect.requestAccess();
      if (!hasAnyAccess(access)) {
        setMessage('Nenhuma permissão concedida. Libere o acesso nas configurações do Health Connect.');
        return;
      }
      const { data, result } = await importHealth({ stateRef, setState, saveWeightDraft });
      const found = ['sleep', 'weight', 'steps', 'exercise'].some((k) => data[k]?.length);
      const missing = [['sleep', 'sono'], ['weight', 'peso'], ['steps', 'passos'], ['exercise', 'treinos']]
        .filter(([k]) => !access[k])
        .map(([, label]) => label);
      setMessage(
        (found
          ? `Importado: ${result.sleepAdded} noite(s) de sono, ${result.weightAdded} peso(s), passos de ${result.stepDays} dia(s) e ${result.workoutsAdded} treino(s).`
          : 'O Health Connect não tem dados nos últimos 30 dias. Confira se o seu relógio ou app de saúde está sincronizando com ele.') +
          (missing.length ? ` Sem permissão: ${missing.join(', ')}.` : '')
      );
    } catch (e) {
      logSoft('health-import', e);
      setMessage('Não foi possível importar do Health Connect.');
    } finally {
      setBusy(false);
    }
  };

  const action = 'w-full py-2.5 rounded-xl bg-emerald-400 text-zinc-950 text-xs font-extrabold disabled:opacity-50';

  return (
    <section
      className={'border rounded-3xl p-5 space-y-4 mt-4 ' + (nightMode ? 'bg-zinc-900/60 border-zinc-800' : 'bg-fundo-painel/85 border-slate-700/70')}
    >
      <CollapsibleHeader
        icon={HeartPulse}
        title="Health Connect"
        summary={status === 'available' ? 'Sono, peso, passos e treinos' : status === 'install' ? 'Instalação necessária' : 'Aparelho incompatível'}
        open={open}
        onToggle={() => setOpen((v) => !v)}
      />
      <BottomSheet open={open} onClose={() => setOpen(false)} title="Health Connect">
        <div className="space-y-3">
      <p className="text-xs text-zinc-400 leading-relaxed">
        {MESSAGES[status] || 'Importe sono, peso, passos e treinos dos últimos 30 dias. Depois de autorizado, o app importa sozinho ao abrir. Os dados ficam no aparelho e entram nos seus backups.'}
      </p>
      {status === 'available' && (
        <button type="button" disabled={busy} onClick={importNow} className={action}>
          {busy ? 'Aguarde…' : 'Conectar e importar'}
        </button>
      )}
      {status === 'install' && (
        <button type="button" onClick={() => HealthConnect.openStore().catch((e) => logSoft('health-store', e))} className={action}>
          Abrir na Play Store
        </button>
      )}
      {message && <p role="status" className="text-xs text-zinc-200 leading-relaxed">{message}</p>}
        </div>
      </BottomSheet>
    </section>
  );
}
