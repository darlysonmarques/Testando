import { CALORIE_PHASES, CARDIO_FREQUENCY_OPTIONS, METABOLISM_RATE_OPTIONS, WORKOUT_FREQUENCY_OPTIONS } from '../data/constants.js';
import { HelpCircle, Pencil, SlidersHorizontal } from 'lucide-react';

/** Bloco de metas da fase (calorias/água) e atividade, usado nas abas de nutrição e perfil. */
export default function PhaseTargetsAndActivityBlock({ ctx }) {
  const {
    activeCardioFreqObj,
    bulkingTargetDraft,
    cuttingTargetDraft,
    editingPhaseTargets,
    maintenanceTargetDraft,
    openPhaseEditor,
    resetPhaseOverridesToFormula,
    saveCustomPhaseTargetsDrafts,
    selectCaloriePhase,
    setBulkingTargetDraft,
    setCuttingTargetDraft,
    setEditingPhaseTargets,
    setMaintenanceTargetDraft,
    setShowActivityCalibrator,
    setShowMetabolismHelp,
    showActivityCalibrator,
    showMetabolismHelp,
    state,
    updateActivityAndMetabolism
  } = ctx;

  return (
    <>
    <div className="space-y-2.5">
<div className="flex items-center justify-between gap-2.5 pt-0.5">
        <button
          type="button"
          onClick={() => setShowActivityCalibrator(!showActivityCalibrator)}
          className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-300 flex items-center gap-1 min-w-0"
        >
          <SlidersHorizontal className="w-3 h-3 text-orange-400 shrink-0" />
          <span className="truncate">
            Metabolismo e atividade
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (editingPhaseTargets) {
              saveCustomPhaseTargetsDrafts();
            } else {
              openPhaseEditor();
            }
          }}
          className={'text-[11px] font-bold px-2.5 py-1 rounded-full border flex items-center gap-1 shrink-0 ' + (
            editingPhaseTargets
              ? 'bg-emerald-500 text-zinc-950 border-emerald-400'
              : 'bg-zinc-900 text-orange-300 border-zinc-800'
          )}
        >
          <Pencil className="w-3 h-3" />
          <span>{editingPhaseTargets ? 'Salvar médias' : 'Editar médias'}</span>
        </button>
      </div>

      {/* Edição direta dos valores médios de Cutting, Manutenção e Bulking */}
      {editingPhaseTargets && (
        <div className="bg-zinc-950 border border-orange-500/40 rounded-2xl p-3 space-y-2.5">
          <span className="text-[10px] font-semibold text-zinc-400 block">
            Editar valores de Cutting, Manutenção e Bulking (kcal):
          </span>
          <div className="grid grid-cols-3 gap-1.5">
            <div>
              <span className="text-[10px] font-bold text-sky-300 block mb-1">Cutting</span>
              <input
                type="text"
                inputMode="numeric"
                maxLength={4} value={cuttingTargetDraft}
                onChange={(e) => setCuttingTargetDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') saveCustomPhaseTargetsDrafts();
                }}
                className="w-full bg-zinc-900 border border-zinc-800 focus:border-sky-400 rounded-xl px-2 py-1.5 text-xs font-bold tabular-nums text-zinc-100 focus:outline-none"
              />
            </div>

            <div>
              <span className="text-[10px] font-bold text-emerald-300 block mb-1">Manutenção</span>
              <input
                type="text"
                inputMode="numeric"
                maxLength={4} value={maintenanceTargetDraft}
                onChange={(e) => setMaintenanceTargetDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') saveCustomPhaseTargetsDrafts();
                }}
                className="w-full bg-zinc-900 border border-zinc-800 focus:border-emerald-400 rounded-xl px-2 py-1.5 text-xs font-bold tabular-nums text-zinc-100 focus:outline-none"
              />
            </div>

            <div>
              <span className="text-[10px] font-bold text-orange-300 block mb-1">Bulking</span>
              <input
                type="text"
                inputMode="numeric"
                maxLength={4} value={bulkingTargetDraft}
                onChange={(e) => setBulkingTargetDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') saveCustomPhaseTargetsDrafts();
                }}
                className="w-full bg-zinc-900 border border-zinc-800 focus:border-orange-400 rounded-xl px-2 py-1.5 text-xs font-bold tabular-nums text-zinc-100 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                setCuttingTargetDraft(String(state.phaseCalorieTargets.cutting));
                setMaintenanceTargetDraft(String(state.phaseCalorieTargets.maintenance));
                setBulkingTargetDraft(String(state.phaseCalorieTargets.bulking));
                setEditingPhaseTargets(false);
              }}
              className="text-[11px] text-zinc-400 hover:text-zinc-200 px-2 py-1"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={saveCustomPhaseTargetsDrafts}
              className="px-3.5 py-1.5 rounded-xl bg-emerald-500 text-zinc-950 font-bold text-xs"
            >
              Salvar valores
            </button>
          </div>
        </div>
      )}

      {/* Calibrador de ritmo metabólico, frequência de treino e cárdio */}
      {showActivityCalibrator && (
        <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-3 space-y-3">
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
                Ocultar
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-3 gap-1.5">
        {CALORIE_PHASES.map((phase) => {
          const selected = state.caloriePhase === phase.id;
          const phaseKcal = state.phaseCalorieTargets[phase.id];
          return (
            <button
              key={phase.id}
              type="button"
              onClick={() => selectCaloriePhase(phase.id)}
              className={'p-2 rounded-2xl border text-center transition ' + (
                selected
                  ? phase.activeBtnClass
                  : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-700'
              )}
            >
              <span className="text-[10px] font-bold block">{phase.label}</span>
              <span className={'text-xs font-extrabold tabular-nums block mt-0.5 ' + (selected ? 'text-zinc-950' : 'text-zinc-100')}>
                {Number(phaseKcal).toLocaleString('pt-BR')}
              </span>
              <span className={'text-[9px] block ' + (selected ? 'text-zinc-900 font-semibold' : 'text-zinc-500')}>
                {phase.shortDesc}
              </span>
            </button>
          );
        })}
      </div>
    </div>
    </>
  );
}
