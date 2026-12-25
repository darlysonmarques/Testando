import { useEffect, useState } from 'react';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { HeartPulse } from 'lucide-react';
import { mergeHealthData } from '../utils/healthImport.js';
import { logSoft } from '../log.js';

const HealthConnect = registerPlugin('HealthConnect');
const SEEN_KEY = 'axion_health_seen_v1';

const readSeen = () => {
  try {
    return JSON.parse(localStorage.getItem(SEEN_KEY) || '{}') || {};
  } catch (_) {
    return {};
  }
};

const MESSAGES = {
  unsupported: 'Este aparelho não é compatível com o Health Connect (é preciso Android 9 ou mais novo).',
  install: 'Instale ou atualize o app Health Connect e volte aqui.'
};

export default function HealthImportCard({ state, setState, saveWeightDraft }) {
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const native = Capacitor.isNativePlatform();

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
      if (!access.sleep && !access.weight) {
        setMessage('Nenhuma permissão concedida. Libere o acesso nas configurações do Health Connect.');
        return;
      }
      const data = await HealthConnect.read({ days: 30 });
      const result = mergeHealthData(state, data, readSeen());
      setState((prev) => {
        const next = mergeHealthData(prev, data, readSeen());
        return {
          ...prev,
          weightLog: next.weightLog,
          sleepTracker: { ...prev.sleepTracker, logs: next.sleepLogs },
          profile: next.latestKg ? { ...prev.profile, weight: next.latestKg, weightUserSet: true } : prev.profile
        };
      });
      if (result.latestKg && typeof saveWeightDraft === 'function') saveWeightDraft(String(result.latestKg));
      // grava só depois de o React aplicar a atualização acima
      setTimeout(() => {
        try {
          localStorage.setItem(SEEN_KEY, JSON.stringify(result.seen));
        } catch (e) {
          logSoft('health-seen', e);
        }
      }, 1000);
      const found = (data.sleep || []).length + (data.weight || []).length;
      const partial = !access.sleep ? ' Sono sem permissão.' : !access.weight ? ' Peso sem permissão.' : '';
      setMessage(
        (found
          ? `Importado: ${result.sleepAdded} noite(s) de sono e ${result.weightAdded} peso(s). Dias já registrados foram mantidos.`
          : 'O Health Connect não tem sono nem peso nos últimos 30 dias. Confira se o seu relógio ou app de saúde está sincronizando com ele.') + partial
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
    <section className="border border-zinc-800 bg-zinc-900/60 rounded-3xl p-5 space-y-3 mt-4">
      <div className="flex items-center gap-3">
        <HeartPulse className="w-5 h-5 shrink-0 text-emerald-400" />
        <h3 className="text-sm font-bold text-zinc-100">Health Connect</h3>
      </div>
      <p className="text-xs text-zinc-400 leading-relaxed">
        {MESSAGES[status] || 'Importe o sono e o peso dos últimos 30 dias. Os dados ficam no aparelho e entram nos seus backups.'}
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
    </section>
  );
}
