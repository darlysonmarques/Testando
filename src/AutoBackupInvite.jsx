import { useEffect, useState } from 'react';
import BottomSheet from './components/BottomSheet.jsx';
import { AUTO_BACKUP_ENABLED_KEY, getPref, keepEnabledForExistingUsers, } from './autoBackup.js';

// Convite ao abrir o backup, enquanto o usuário ainda não escolheu.
export default function AutoBackupInvite({ show, onChoose }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let alive = true;
    if (!show) {
      setOpen(false);
      return undefined;
    }
    keepEnabledForExistingUsers()
      .catch(() => {})
      .then(() => {
        if (alive && getPref(AUTO_BACKUP_ENABLED_KEY, null) === null) setOpen(true);
      });
    return () => {
      alive = false;
    };
  }, [show]);

  const choose = (on) => {
    setOpen(false);
    onChoose(on);
  };

  return (
    <BottomSheet open={open} onClose={() => setOpen(false)} title="Ativar backup automático?">
      <div className="space-y-3">
        <p className="text-xs text-zinc-300">Será feito um backup diário dos dados do aplicativo em uma pasta interna do aparelho, para ajudar a recuperá-los. Essa pasta é apagada se o app for desinstalado.</p>
        <button type="button" onClick={() => choose(true)} className="w-full py-2.5 rounded-xl bg-emerald-400 text-zinc-950 text-xs font-extrabold">Ativar</button>
        <button type="button" onClick={() => choose(false)} className="w-full py-2.5 rounded-xl border border-zinc-700 text-zinc-200 text-xs font-bold">Agora não</button>
      </div>
    </BottomSheet>
  );
}
