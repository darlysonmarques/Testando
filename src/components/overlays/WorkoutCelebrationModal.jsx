import { Sparkles, X, Trophy, Clock, BookOpen, Scale, Star, Share2 } from 'lucide-react';
import { formatDurationSummary } from '../../utils/formatters.js';

/** Tela de parabéns ao encerrar o treino. */
export default function WorkoutCelebrationModal({ ctx }) {
  const {
    handleSendWorkoutToDiary,
    setWorkoutCelebration,
    workoutCelebration,
    workoutLogs,
    openWorkoutShareModal
  } = ctx;
  const savedLog = (workoutLogs || []).find((l) => l.id === workoutCelebration?.logId);

  return (
    <>
      {workoutCelebration && (
        <div className={"fixed inset-0 z-50 backdrop-blur-xl overflow-y-auto p-5 flex flex-col justify-between transition-colors " + "bg-fundo-oled/95"}>
          <div className="max-w-md md:max-w-xl mx-auto w-full space-y-6 my-auto">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setWorkoutCelebration(null)}
                className="p-2.5 rounded-2xl bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
              <span className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-xs font-bold">
                +{workoutCelebration.xpEarned} XP
              </span>
            </div>

            {/* Animação de estrelas e troféu */}
            <div className="text-center space-y-3 pt-2">
              <div className="relative inline-flex items-center justify-center gap-3 py-2">
                <Sparkles className="w-5 h-5 text-amber-300 animate-ping" />
                <Star className="w-8 h-8 text-amber-400 fill-amber-400 -rotate-12 animate-bounce" />
                <div className="w-16 h-16 rounded-3xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center shadow-lg shadow-amber-500/20 animate-pulse">
                  <Trophy className="w-9 h-9 text-amber-300" />
                </div>
                <Star className="w-8 h-8 text-amber-400 fill-amber-400 rotate-12 animate-bounce" />
                <Sparkles className="w-5 h-5 text-emerald-300 animate-ping" />
              </div>

              <h2 className="text-3xl font-extrabold tracking-tight text-zinc-100">
                Parabéns!
              </h2>
              <p className="text-sm text-zinc-300">
                Este é o treino número <strong className="text-emerald-400">{workoutCelebration.workoutNumber}</strong>!
              </p>
            </div>

            {/* Cartão de resumo do treino */}
            <div className="bg-zinc-900/90 border border-zinc-800 rounded-3xl p-5 space-y-4 shadow-2xl">
              <div>
                <h3 className="text-lg font-extrabold text-zinc-100">
                  {workoutCelebration.routineName}
                </h3>
                <p className="text-xs text-zinc-400 first-letter:uppercase mt-0.5">
                  {workoutCelebration.dateLabel}
                </p>
              </div>

              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between text-xs font-bold text-zinc-300 pb-1 border-b border-zinc-800">
                  <span>Séries</span>
                  <span>Melhor série</span>
                </div>

                {workoutCelebration.exerciseSummaries.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 text-xs py-1"
                  >
                    <span className="text-zinc-300 apx-wrap">
                      <strong className="text-zinc-100">{item.setsCount} ×</strong> {item.name}
                    </span>
                    <span className="text-zinc-200 font-semibold tabular-nums shrink-0 flex items-center gap-1.5">
                      <span>{item.bestSetLabel}</span>
                      {item.isPR && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-extrabold">
                          PR
                        </span>
                      )}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-zinc-800 grid grid-cols-3 gap-2 text-xs tabular-nums">
                <div className="flex items-center gap-1.5 text-zinc-300">
                  <Clock className="w-4 h-4 text-zinc-400" />
                  <span className="font-bold">
                    {formatDurationSummary(workoutCelebration.elapsedSeconds)}
                  </span>
                </div>

                <div className="flex items-center justify-center gap-1.5 text-zinc-300">
                  <Scale className="w-4 h-4 text-zinc-400" />
                  <span className="font-bold">{workoutCelebration.totalVolumeKg} kg</span>
                </div>

                <div className="flex items-center justify-end gap-1.5 text-zinc-300">
                  <Trophy className="w-4 h-4 text-amber-400" />
                  <span className="font-bold">{workoutCelebration.prsCount} PRs</span>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => setWorkoutCelebration(null)}
                className="w-full py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-extrabold text-sm transition active:scale-95"
              >
                Concluir e voltar
              </button>
              <div className={savedLog ? 'grid grid-cols-2 gap-2' : ''}>
              <button
                type="button"
                onClick={() => handleSendWorkoutToDiary(workoutCelebration)}
                className="w-full py-2.5 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-amber-300 font-bold text-xs flex items-center justify-center gap-1.5 transition"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Salvar no diário</span>
              </button>
              {savedLog && (
              <button
                type="button"
                onClick={() => openWorkoutShareModal(savedLog)}
                className="w-full py-2.5 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-emerald-300 font-bold text-xs flex items-center justify-center gap-1.5 transition"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Compartilhar</span>
              </button>
              )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
