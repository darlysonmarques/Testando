/** Interruptor de opção dos alarmes da aba Alarmes. */
export default function AlarmSwitch({ title, hint, checked, onChange }) {
  return (
    <div className="flex items-center justify-between gap-3 bg-zinc-950 border border-zinc-800 rounded-2xl p-3">
      <div className="min-w-0">
        <span className="text-xs text-zinc-300 block">{title}</span>
        <span className="text-[11px] text-zinc-500 block">{hint}</span>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={title}
        onClick={() => onChange(!checked)}
        className={'w-10 h-6 rounded-full p-0.5 transition shrink-0 ' + (checked ? 'bg-emerald-500' : 'bg-zinc-800')}
      >
        <span className={'block w-5 h-5 rounded-full bg-zinc-950 transition-transform ' + (checked ? 'translate-x-4' : 'translate-x-0')} />
      </button>
    </div>
  );
}
