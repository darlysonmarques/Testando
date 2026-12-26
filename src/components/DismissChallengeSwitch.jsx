/** Interruptor "Desafio para desligar", usado só nos alarmes da aba Alarmes. */
export default function DismissChallengeSwitch({ checked, onChange }) {
  return (
    <div className="flex items-center justify-between gap-3 bg-zinc-950 border border-zinc-800 rounded-2xl p-3">
      <div className="min-w-0">
        <span className="text-xs text-zinc-300 block">Desafio para desligar</span>
        <span className="text-[11px] text-zinc-500 block">Resolver uma conta de somar</span>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label="Desafio para desligar"
        onClick={() => onChange(!checked)}
        className={'w-10 h-6 rounded-full p-0.5 transition shrink-0 ' + (checked ? 'bg-emerald-500' : 'bg-zinc-800')}
      >
        <span className={'block w-5 h-5 rounded-full bg-zinc-950 transition-transform ' + (checked ? 'translate-x-4' : 'translate-x-0')} />
      </button>
    </div>
  );
}
