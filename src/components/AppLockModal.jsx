import React from 'react';
import { ShieldCheck } from 'lucide-react';

export default function AppLockModal({
  locked,
  unlockErrorMsg,
  onUnlockSuccess,
  onUnlockError,
  requestDeviceAuth,
  logSoft
}) {
  if (!locked) return null;
  const setAppLocked = (val) => {
    if (!val) onUnlockSuccess();
  };
  const setUnlockErrorMsg = (msg) => {
    if (msg) onUnlockError(msg);
  };

  return (
        <div className="fixed inset-0 z-[60] bg-zinc-950/98 backdrop-blur-2xl flex flex-col items-center justify-center p-6 text-center space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center text-emerald-300">
            <ShieldCheck className="w-8 h-8" />
          </div>
          <div className="space-y-1 max-w-xs">
            <h2 className="text-lg font-extrabold text-zinc-100">ApexPulse bloqueado</h2>
            <p className="text-xs text-zinc-400">
              Confirme sua impressão digital ou a senha do sistema para continuar.
            </p>
            {unlockErrorMsg && (
              <p className="text-xs text-rose-300 font-semibold pt-1">{unlockErrorMsg}</p>
            )}
          </div>
          <button
            type="button"
            onClick={async () => {
              const ok = await requestDeviceAuth('Desbloquear ApexPulse');
              if (ok) {
                try {
                  localStorage.removeItem('apexpulse_lock_pending');
                  localStorage.setItem('apexpulse_last_bg_at', String(Date.now()));
                } catch (e) { logSoft('lock-state', e); }
                setAppLocked(false);
                setUnlockErrorMsg('');
              } else {
                setUnlockErrorMsg('Não foi possível autenticar. Tente novamente.');
              }
            }}
            className="w-full max-w-xs py-3.5 rounded-2xl bg-emerald-400 hover:bg-emerald-300 text-zinc-950 font-extrabold text-sm transition"
          >
            Desbloquear com digital ou senha
          </button>
        </div>
  );
}
