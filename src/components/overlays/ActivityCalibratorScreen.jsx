import { ArrowLeft, HelpCircle, SlidersHorizontal } from 'lucide-react';
import { CARDIO_FREQUENCY_OPTIONS, METABOLISM_RATE_OPTIONS, WORKOUT_FREQUENCY_OPTIONS } from '../../data/constants.js';

/** Tela cheia de metabolismo e atividade (antes era um sheet dentro de outro sheet). */
export default function ActivityCalibratorScreen({ ctx }) {
  const {
    activeCardioFreqObj,
    nightMode,
    resetPhaseOverridesToFormula,
    setShowActivityCalibrator,
    setShowMetabolismHelp,
    showActivityCalibrator,
    showMetabolismHelp,
    state,
    updateActivityAndMetabolism
  } = ctx;

  if (!showActivityCalibrator) return null;

  const onClose = () => setShowActivityCalibrator(false);
  const bg = nightMode ? 'bg-fundo-oled' : 'bg-fundo-suave';

  return (
    <div id="overlay-activity" className={'fixed inset-0 z-[65] flex flex-col transition-colors ' + bg}>
      <div className={'w-full max-w-md mx-auto h-full flex flex-col sm:border-x sm:border-zinc-900 overflow-hidden transition-colors ' + bg}>
        <div className="flex items-center gap-2.5 px-4 pt-3.5 pb-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            title="Voltar"
            aria-label="Voltar"
            className="w-9 h-9 rounded-full bg-zinc-900/90 border border-zinc-800 text-zinc-300 hover:text-zinc-100 flex items-center justify-center shrink-0 transition"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="w-10 h-10 rounded-full bg-sky-500/15 border border-sky-500/35 text-sky-300 flex items-center justify-center shrink-0">
            <SlidersHorizontal className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-extrabold text-zinc-100 leading-tight truncate">Metabolismo e atividade</h3>
            <p className="text-[11px] text-zinc-400 truncate">Ritmo metabólico, treino e cárdio</p>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-4 pb-10">
        <div className="space-y-3">
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="text-[10px] font-semibold text-zinc-400">
                Como você considera seu metabolismo?
              </span>
              <button
                type="button"
                onClick={() => setShowMetabolismHelp((prev) => !prev)}
                title="Entender perfis de metabolismo"
                aria-label="Entender perfis de metabolismo"
                className="p-1 rounded-lg text-zinc-400 hover:text-sky-300 hover:bg-zinc-900 transition shrink-0"
              >
                <HelpCircle className="w-3.5 h-3.5" />
              </button>
            </div>
            {showMetabolismHelp && (
              <div className="mb-2 p-2.5 rounded-xl bg-zinc-900/90 border border-zinc-800 text-[10px] text-zinc-300 space-y-1.5 leading-snug">
                <p>
                  <strong className="text-zinc-100">Lento:</strong> Facilidade em ganhar peso mesmo com porções moderadas, mais dificuldade para reduzir gordura e pouca sensação de calor após comer.
                </p>
                <p>
                  <strong className="text-zinc-100">Normal:</strong> Peso estável mantendo alimentação equilibrada e rotina regular, com resposta previsível ao ajustar calorias.
                </p>
                <p>
                  <strong className="text-zinc-100">Acelerado:</strong> Dificuldade em ganhar peso mesmo comendo bem, maior movimentação natural no dia e fome com mais frequência.
                </p>
              </div>
            )}
            <div className="grid grid-cols-3 gap-1.5">
              {METABOLISM_RATE_OPTIONS.map((opt) => {
                const selected = state.metabolismRate === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateActivityAndMetabolism({ metabolismRate: opt.id })}
                    className={'p-2 rounded-xl border text-center transition ' + (
                      selected
                        ? 'bg-sky-500/15 border-sky-500/50 text-zinc-100'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                    )}
                  >
                    <span className="text-[11px] font-bold block text-zinc-100">{opt.label}</span>
                    <span className="text-[9px] text-zinc-400 block mt-0.5">{opt.desc}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="text-[10px] font-semibold text-zinc-400 block mb-1.5">
              Frequência de treino:
            </span>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-1.5">
              {WORKOUT_FREQUENCY_OPTIONS.map((opt) => {
                const selected = state.workoutFreq === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateActivityAndMetabolism({ workoutFreq: opt.id })}
                    className={'p-2 rounded-xl border text-left transition ' + (
                      selected
                        ? 'bg-emerald-500/15 border-emerald-500/45 text-zinc-100'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                    )}
                  >
                    <span className="text-[11px] font-bold block text-zinc-100">{opt.label}</span>
                    <span className="text-[9px] text-zinc-400 block">{opt.desc}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="text-[10px] font-semibold text-zinc-400 block mb-1.5">
              Cárdio semanal:
            </span>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-1.5">
              {CARDIO_FREQUENCY_OPTIONS.map((opt) => {
                const selected = state.cardioFreq === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateActivityAndMetabolism({ cardioFreq: opt.id })}
                    className={'p-2 rounded-xl border text-left transition ' + (
                      selected
                        ? 'bg-orange-500/15 border-orange-500/45 text-zinc-100'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                    )}
                  >
                    <span className="text-[11px] font-bold block text-zinc-100">{opt.label}</span>
                    <span className="text-[9px] text-zinc-400 block">{opt.desc}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-1.5 border-t border-zinc-800/70 space-y-2">
            <span className="text-[10px] text-zinc-500 block">
              {state.profile.weight}kg • {state.profile.height}cm • {state.profile.age} anos • Cárdio: {activeCardioFreqObj.label}
            </span>

            <div className="flex items-center justify-start gap-2">
              <button
                type="button"
                onClick={resetPhaseOverridesToFormula}
                className="px-3 py-1 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-orange-500/30 text-[11px] font-semibold text-orange-300 transition"
              >
                Recalcular
              </button>

              <button
                type="button"
                onClick={() => setShowActivityCalibrator(false)}
                className="px-3 py-1 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-semibold text-zinc-300 transition"
              >
                Concluir
              </button>
            </div>
          </div>
        </div>
        </div>
      </div>
    </div>
  );
}
