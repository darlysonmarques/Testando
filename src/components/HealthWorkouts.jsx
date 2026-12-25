import { Trash2 } from 'lucide-react';

const NAMES = {
  walking: 'Caminhada', running: 'Corrida', biking: 'Ciclismo', strength: 'Musculação',
  swimming: 'Natação', hiking: 'Trilha', yoga: 'Yoga', pilates: 'Pilates',
  elliptical: 'Elíptico', rowing: 'Remo', hiit: 'HIIT', other: 'Treino'
};

/** Treinos vindos do Health Connect, separados dos registrados no app. */
export default function HealthWorkouts({ workouts, setState }) {
  if (!workouts?.length) return null;
  const remove = (id) =>
    setState((prev) => ({ ...prev, healthWorkouts: (prev.healthWorkouts || []).filter((w) => w.id !== id) }));

  return (
    <section className="bg-zinc-900/70 border border-zinc-800 rounded-3xl p-4 space-y-2">
      <h3 className="font-bold text-sm text-zinc-100">Importados do Health Connect</h3>
      {workouts.slice(0, 30).map((w) => (
        <div key={w.id} className="flex items-center justify-between gap-2 py-1 border-b border-zinc-800/60 last:border-b-0">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-zinc-200 apx-wrap">{w.title || NAMES[w.kind] || NAMES.other}</p>
            <p className="text-[11px] text-zinc-400 tabular-nums">
              {new Date(w.start).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })} · {w.minutes} min
            </p>
          </div>
          <button type="button" onClick={() => remove(w.id)} aria-label="Remover treino importado" className="p-2 shrink-0 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-300">
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </section>
  );
}
