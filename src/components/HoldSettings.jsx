import { DEFAULT_HOLD_SEC, HOLD_CEILING_SEC } from '../utils/isometry.js';

/** Faixa de tempo e opção "por lado" de um exercício isométrico. */
export default function HoldSettings({ ex, onChange }) {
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
      <label className="ml-2 flex items-center gap-1">
        <input type="checkbox" checked={Boolean(ex.perSide)} onChange={(e) => onChange('perSide', e.target.checked)} />
        Por lado
      </label>
    </div>
  );
}
