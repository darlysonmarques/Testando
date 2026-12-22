const LETTERS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const NAMES = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

// days ausente = todos os dias. Salva a cada toque.
export default function WeekdayPicker({ days, onChange, label }) {
  const current = Array.isArray(days) ? days : [0, 1, 2, 3, 4, 5, 6];
  const toggle = (d) => onChange(current.includes(d) ? current.filter((x) => x !== d) : [...current, d].sort());
  return (
    <div className="space-y-1.5">
      <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">{label}</span>
      <div className="grid grid-cols-7 gap-1.5">
        {LETTERS.map((l, d) => (
          <button
            key={d}
            type="button"
            aria-label={NAMES[d]}
            aria-pressed={current.includes(d)}
            onClick={() => toggle(d)}
            className={'py-2 rounded-xl text-xs font-bold border transition ' + (current.includes(d)
              ? 'bg-emerald-500 text-zinc-950 border-emerald-400'
              : 'bg-zinc-950 text-zinc-400 border-zinc-800')}
          >
            {l}
          </button>
        ))}
      </div>
      {current.length === 0 && <p className="text-[11px] text-zinc-500">Nenhum dia marcado: sem lembrete e o widget mostra descanso.</p>}
    </div>
  );
}
