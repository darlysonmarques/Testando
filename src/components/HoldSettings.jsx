import { DEFAULT_HOLD_SEC, HOLD_CEILING_SEC } from '../utils/isometry.js';

/** Botão liga/desliga do "Por lado", no estilo da série IS. */
export function PerSideToggle({ active, onToggle }) {
  return (
    <button
      type="button" aria-pressed={active} onClick={onToggle}
      className={'shrink-0 px-3 py-1.5 rounded-xl border text-xs font-bold ' +
        (active ? 'bg-sky-500/15 border-sky-500/30 text-sky-300' : 'border-zinc-700 text-zinc-400')}
    >
      Por lado
    </button>
  );
}

/** Faixa de tempo de um exercício isométrico; no editor de ficha, também o "Por lado". */
export default function HoldSettings({ ex, onChange, showPerSide = true }) {
  const input = (field, fallback, label) => (
    <input
      type="number" min="1" max="999" aria-label={label}
      value={ex[field] ?? fallback}
      onChange={(e) => onChange(field, e.target.value === '' ? '' : Math.max(0, Number(e.target.value) || 0))}
      className="w-12 bg-zinc-900 border border-zinc-700 rounded-md py-1 text-center text-zinc-100 tabular-nums"
    />
  );
  return (
    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-zinc-400">
      <span>Faixa</span>
      {input('holdMin', DEFAULT_HOLD_SEC, 'Tempo mínimo')}
      <span>a</span>
      {input('holdMax', HOLD_CEILING_SEC, 'Tempo máximo')}
      <span>s</span>
      {showPerSide && <PerSideToggle active={Boolean(ex.perSide)} onToggle={() => onChange('perSide', !ex.perSide)} />}
    </div>
  );
}
