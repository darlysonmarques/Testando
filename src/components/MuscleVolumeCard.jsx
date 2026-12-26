import { weeklyMuscleSets } from '../utils/muscleVolume.js';
import { getTodayKey } from '../utils/dates.js';

/** Séries por músculo na semana atual. */
export default function MuscleVolumeCard({ state }) {
  const rows = weeklyMuscleSets(state, getTodayKey());
  const max = Math.max(1, ...rows.map((r) => r.sets));
  return (
    <section className="bg-zinc-900/75 border border-zinc-800/80 rounded-3xl p-4 space-y-3">
      <div>
        <h3 className="text-sm font-bold text-zinc-100">Séries por músculo</h3>
        <p className="text-[11px] text-zinc-400">Semana atual (domingo a sábado), sem aquecimento.</p>
      </div>
      {rows.length === 0 && <p className="text-xs text-zinc-500">Conclua um treino para ver suas séries aqui.</p>}
      {rows.map((r) => (
        <div key={r.muscle} className="space-y-1">
          <div className="flex justify-between gap-2 text-xs">
            <span className="min-w-0 apx-wrap font-semibold text-zinc-200">{r.muscle}</span>
            <span className="shrink-0 tabular-nums text-zinc-400">{r.sets} {r.sets === 1 ? 'série' : 'séries'}</span>
          </div>
          <div className="h-1.5 rounded-full bg-zinc-950 overflow-hidden">
            <div className="h-full rounded-full bg-emerald-500" style={{ width: `${(r.sets / max) * 100}%` }} />
          </div>
        </div>
      ))}
    </section>
  );
}
