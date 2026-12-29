import { Plus } from 'lucide-react';

/** Interruptor "Botão de registro rápido" (mesmo padrão do PrivacyBlurToggle). */
export default function QuickAddToggle({ enabled, onChange }) {
  return (
    <div className="bg-zinc-950/90 border border-zinc-800 rounded-2xl p-3.5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center shrink-0">
            <Plus className="w-5 h-5 text-emerald-300" />
          </div>
          <div className="min-w-0">
            <span className="text-xs font-bold text-zinc-100 block">Botão de registro rápido</span>
            <span className="text-[10px] text-zinc-400 block">Botão “+” flutuante em todas as abas</span>
          </div>
        </div>
        <button
          type="button"
          aria-pressed={enabled}
          onClick={() => onChange(!enabled)}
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
