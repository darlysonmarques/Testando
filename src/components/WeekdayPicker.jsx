import { PickerInput } from './Themed.jsx';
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

// Lembrete: liga/desliga, horário e se avisa por notificação ou alarme.
export function ReminderEditor({ reminder, onChange }) {
  const r = { enabled: false, time: '07:00', mode: 'notification', ...(reminder || {}) };
  const set = (patch) => onChange({ ...r, ...patch });
  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={() => set({ enabled: !r.enabled })}
        aria-pressed={r.enabled}
        className={'w-full py-2 rounded-xl text-xs font-bold border transition ' + (r.enabled
          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40' : 'bg-zinc-950 text-zinc-400 border-zinc-800')}
      >
        {r.enabled ? 'Lembrete ligado' : 'Lembrete desligado'}
      </button>
      {r.enabled && (
        <div className="grid grid-cols-2 gap-2">
          <PickerInput
            type="time"
            value={r.time}
            onChange={(e) => set({ time: e.target.value })}
            className="bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100"
          />
          <div className="grid grid-cols-2 gap-1 bg-zinc-900 p-1 rounded-xl border border-zinc-800">
            {[['notification', 'Notificação'], ['alarm', 'Alarme']].map(([id, name]) => (
              <button
                key={id}
                type="button"
                onClick={() => set({ mode: id })}
                className={'rounded-lg text-[11px] font-bold ' + (r.mode === id ? 'bg-emerald-500 text-zinc-950' : 'text-zinc-400')}
              >
                {name}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
