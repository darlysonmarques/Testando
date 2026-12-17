import { useState } from 'react';
import { EyeOff } from 'lucide-react';
import { isPrivacyBlurEnabled, setPrivacyBlurEnabled } from '../utils/privacyShield.js';

/** Interruptor "Borrar app nos recentes" (Configurações do app). */
export default function PrivacyBlurToggle() {
  const [enabled, setEnabled] = useState(() => isPrivacyBlurEnabled());

  return (
    <div className="bg-zinc-950/90 border border-zinc-800 rounded-2xl p-3.5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-10 h-10 rounded-2xl bg-sky-500/15 border border-sky-500/35 flex items-center justify-center shrink-0">
            <EyeOff className="w-5 h-5 text-sky-300" />
          </div>
          <div className="min-w-0">
            <span className="text-xs font-bold text-zinc-100 block">Borrar app nos recentes</span>
            <span className="text-[10px] text-zinc-400 block">
              Esconde o conteúdo na miniatura da lista de apps em segundo plano
            </span>
          </div>
        </div>
        <button
          type="button"
          data-testid="privacy-blur-toggle"
          onClick={() => {
            const next = !enabled;
            setEnabled(next);
            setPrivacyBlurEnabled(next);
          }}
          className={'px-3 py-1.5 rounded-xl text-[11px] font-extrabold border transition shrink-0 ' + (
            enabled
              ? 'bg-emerald-400 text-zinc-950 border-emerald-300'
              : 'bg-zinc-900 text-zinc-300 border-zinc-700'
          )}
        >
          {enabled ? 'Ativado' : 'Desativado'}
        </button>
      </div>
    </div>
  );
}
