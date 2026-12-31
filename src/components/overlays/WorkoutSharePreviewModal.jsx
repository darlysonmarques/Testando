import { Play, Share2 } from 'lucide-react';
import { formatDurationSummary } from '../../utils/formatters.js';

/** Pré-visualização do cartão de treino para compartilhar. */
export default function WorkoutSharePreviewModal({ ctx }) {
  const {
    handleShareAnimatedWorkoutVideo,
    handleShareWorkoutLog,
    setWorkoutSharePreviewLog,
    sharingAnimatedVideo,
    sharingWorkoutId,
    workoutShareAnimTick,
    workoutSharePreviewLog
  } = ctx;

  return (
    <>
      {workoutSharePreviewLog && (() => {
        const wLog = workoutSharePreviewLog;
        const doneExercises = Array.isArray(wLog.exerciseSummaries)
          ? wLog.exerciseSummaries.filter((ex) => ex && ex.wasDone)
          : [];
        const visibleRows = doneExercises.slice(0, 8);
        const extraCount = Math.max(0, doneExercises.length - visibleRows.length);

        return (
          <div className="fixed inset-0 z-[60] apx-fundo-treino flex flex-col items-center justify-center p-4 overflow-y-auto">
            <div
              key={workoutShareAnimTick}
              className="w-full max-w-sm bg-gradient-to-br from-zinc-950 via-fundo-compartilhar to-zinc-950 border border-zinc-700/80 rounded-3xl p-5 shadow-2xl space-y-4 relative overflow-hidden"
              style={{ animation: 'apxFadeSlideUp 0.45s cubic-bezier(0.16, 1, 0.3, 1) both' }}
            >
              <div className="pointer-events-none absolute -top-12 -right-12 w-40 h-40 rounded-full bg-emerald-500/15 blur-2xl animate-pulse" />

              <div className="flex items-center justify-between gap-2 relative">
                <span className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-[11px] font-extrabold tracking-wide">
                  TREINO #{wLog.workoutNumber || 1}
                </span>
                <span className="text-[11px] font-bold tracking-wider text-zinc-400">
                  AXION
                </span>
              </div>

              <div
                className="space-y-0.5 relative"
                style={{ animation: 'apxFadeSlideUp 0.5s cubic-bezier(0.16, 1, 0.3, 1) 0.08s both' }}
              >
                <h3 className="text-xl font-extrabold text-zinc-100 leading-tight break-words">
                  {wLog.routineName || 'Treino concluído'}
                </h3>
                {wLog.dateLabel && (
                  <p className="text-xs text-zinc-400">{wLog.dateLabel}</p>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2 relative">
                {[
                  {
                    label: 'DURAÇÃO',
                    value: formatDurationSummary(wLog.elapsedSeconds),
                    colorClass: 'text-zinc-100',
                    delay: '0.14s'
                  },
                  {
                    label: 'VOLUME TOTAL',
                    value: `${wLog.totalVolumeKg || 0} kg`,
                    colorClass: 'text-emerald-400',
                    delay: '0.21s'
                  },
                  {
                    label: 'RECORDES',
                    value: `${wLog.prsCount || 0} PR${Number(wLog.prsCount) === 1 ? '' : 's'}`,
                    colorClass: Number(wLog.prsCount) > 0 ? 'text-amber-300' : 'text-zinc-200',
                    delay: '0.28s'
                  }
                ].map((m) => (
                  <div
                    key={m.label}
                    className="bg-zinc-950/90 border border-zinc-800 rounded-2xl p-2.5 space-y-1"
                    style={{ animation: `apxFadeSlideUp 0.5s cubic-bezier(0.16, 1, 0.3, 1) ${m.delay} both` }}
                  >
                    <span className="text-[9px] font-bold uppercase tracking-wider text-zinc-500 block">
                      {m.label}
                    </span>
                    <span className={'text-sm font-extrabold tabular-nums block apx-wrap ' + m.colorClass}>
                      {m.value}
                    </span>
                  </div>
                ))}
              </div>

              <div className="space-y-2 pt-1 relative">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-zinc-500 block pb-1 border-b border-zinc-800">
                  Resumo dos exercícios
                </span>
                {visibleRows.length === 0 ? (
                  <p className="text-xs text-zinc-400 py-1">Sessão registrada no histórico.</p>
                ) : (
                  <div className="divide-y divide-zinc-800/70">
                    {visibleRows.map((ex, idx) => (
                      <div
                        key={ex.id || idx}
                        className="py-1.5 flex items-center justify-between gap-2 text-xs"
                        style={{
                          animation: `apxFadeSlideRight 0.45s cubic-bezier(0.16, 1, 0.3, 1) ${(0.32 + idx * 0.06).toFixed(2)}s both`
                        }}
                      >
                        <div className="min-w-0 apx-wrap">
                          <span className="font-extrabold text-emerald-400 tabular-nums">
                            {ex.setsCount || 1}×{' '}
                          </span>
                          <span className="font-semibold text-zinc-200">{ex.name || 'Exercício'}</span>
                        </div>
                        <span className="font-bold text-zinc-100 tabular-nums shrink-0">
                          {ex.bestSetLabel || ''}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
                {extraCount > 0 && (
                  <p className="text-[11px] font-semibold text-zinc-400">
                    + {extraCount} exercício(s) concluído(s)
                  </p>
                )}
              </div>

              <div className="pt-2 border-t border-zinc-800 flex items-center justify-between text-[11px]">
                <span className="font-extrabold text-emerald-400">Axion</span>
                <span className="text-zinc-500 font-semibold">Treino concluído • RIR / Heavy Duty</span>
              </div>
            </div>

            <div className="w-full max-w-sm mt-3 space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleShareAnimatedWorkoutVideo(wLog)}
                  disabled={sharingAnimatedVideo || sharingWorkoutId === wLog.id}
                  className="py-3 px-3 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/90 text-emerald-300 font-bold text-xs flex items-center justify-center gap-1.5 transition active:scale-95 disabled:opacity-50"
                >
                  <Play className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{sharingAnimatedVideo ? 'Gravando vídeo...' : 'Compartilhar vídeo'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleShareWorkoutLog(wLog)}
                  disabled={sharingAnimatedVideo || sharingWorkoutId === wLog.id}
                  className="py-3 px-3 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/90 text-emerald-300 font-bold text-xs flex items-center justify-center gap-1.5 transition active:scale-95 disabled:opacity-50"
                >
                  <Share2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{sharingWorkoutId === wLog.id ? 'Gerando...' : 'Compartilhar imagem'}</span>
                </button>
              </div>

                            <button
                type="button"
                onClick={() => setWorkoutSharePreviewLog(null)}
                disabled={sharingAnimatedVideo || sharingWorkoutId === wLog.id}
                className="disabled:opacity-50 w-full py-2.5 px-3 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 font-bold text-xs flex items-center justify-center gap-1.5 transition"
              >
                <span>Fechar</span>
              </button>
            </div>
          </div>
        );
      })()}
    </>
  );
}
