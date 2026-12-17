import { useEffect, useState } from 'react';
import BottomSheet from './components/BottomSheet.jsx';
import { AUTO_BACKUP_ENABLED_KEY, getPref, keepEnabledForExistingUsers, runAutoBackupIfDue, setAutoBackupEnabled } from './autoBackup.js';
import { buildLightBackupPayload } from './storage.js';

// Convite único: só aparece quando já há dados e o usuário ainda não escolheu.
export default function AutoBackupInvite() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const t = setTimeout(async () => {
      await keepEnabledForExistingUsers().catch(() => {});
      if (getPref(AUTO_BACKUP_ENABLED_KEY, null) === null && buildLightBackupPayload()) setOpen(true);
    }, 8000);
    return () => clearTimeout(t);
  }, []);

  const choose = (on) => {
    setAutoBackupEnabled(on);
    setOpen(false);
    if (on) runAutoBackupIfDue();
  };

  return (
    <BottomSheet open={open} onClose={() => setOpen(false)} title="Ativar backup automático?">
      <div className="space-y-3">
        <p className="text-xs text-zinc-300">Uma cópia diária fica no aparelho e ajuda a recuperar seus dados. Você pode mudar isso em Perfil.</p>
        <button type="button" onClick={() => choose(true)} className="w-full py-2.5 rounded-xl bg-emerald-400 text-zinc-950 text-xs font-extrabold">Ativar</button>
        <button type="button" onClick={() => choose(false)} className="w-full py-2.5 rounded-xl border border-zinc-700 text-zinc-200 text-xs font-bold">Agora não</button>
      </div>
    </BottomSheet>
  );
}
