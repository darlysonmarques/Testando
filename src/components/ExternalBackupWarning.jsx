import { useEffect, useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { EXTERNAL_EVENT, getBackupWarning, snoozeBackupWarning } from '../utils/backupStatus.js';

export default function ExternalBackupWarning({ onBackup }) {
  const [warning, setWarning] = useState(() => getBackupWarning());

  useEffect(() => {
    const refresh = () => setWarning(getBackupWarning());
    window.addEventListener(EXTERNAL_EVENT, refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.removeEventListener(EXTERNAL_EVENT, refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);

  if (!warning.show) return null;

  return (
    <div data-testid="backup-warning" className="rounded-3xl border border-amber-500/40 bg-amber-500/10 p-4 space-y-3">
      <div className="flex gap-3">
        <ShieldAlert className="w-5 h-5 shrink-0 text-amber-400" />
        <div className="min-w-0">
          <p className="text-sm font-bold text-zinc-100">
            {warning.days === null ? 'Seus dados ainda não têm cópia fora do app' : `Última cópia fora do app há ${warning.days} dias`}
          </p>
          <p className="text-xs text-zinc-300 leading-relaxed">Exporte um backup e guarde no Drive ou em outro aparelho.</p>
        </div>
      </div>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => {
            snoozeBackupWarning();
            setWarning(getBackupWarning());
          }}
          className="flex-1 py-2.5 rounded-xl border border-zinc-700 text-zinc-200 text-xs font-bold"
        >
          Lembrar depois
        </button>
        <button type="button" onClick={onBackup} className="flex-1 py-2.5 rounded-xl bg-amber-400 text-zinc-950 text-xs font-extrabold">
          Fazer backup
        </button>
      </div>
    </div>
  );
}
