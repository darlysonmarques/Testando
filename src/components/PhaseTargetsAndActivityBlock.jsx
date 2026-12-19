import { CALORIE_PHASES } from '../data/constants.js';
import { Pencil, SlidersHorizontal } from 'lucide-react';
import BottomSheet from './BottomSheet.jsx';

/** Bloco de metas da fase (calorias/água) e atividade, usado nas abas de nutrição e perfil. */
export default function PhaseTargetsAndActivityBlock({ ctx }) {
  const {
    bulkingTargetDraft,
    cuttingTargetDraft,
    editingPhaseTargets,
    maintenanceTargetDraft,
    openPhaseEditor,
    saveCustomPhaseTargetsDrafts,
    selectCaloriePhase,
    setBulkingTargetDraft,
    setCuttingTargetDraft,
    setEditingPhaseTargets,
    setMaintenanceTargetDraft,
    setShowActivityCalibrator,
    state
  } = ctx;

  const cancelPhaseEditor = () => {
    setCuttingTargetDraft(String(state.phaseCalorieTargets.cutting));
    setMaintenanceTargetDraft(String(state.phaseCalorieTargets.maintenance));
    setBulkingTargetDraft(String(state.phaseCalorieTargets.bulking));
    setEditingPhaseTargets(false);
  };

  return (
    <>
    <div className="space-y-2.5">
<div className="flex items-center justify-between gap-2.5 pt-0.5">
        <button
          type="button"
          onClick={() => setShowActivityCalibrator(true)}
          className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-300 flex items-center gap-1 min-w-0"
        >
          <SlidersHorizontal className="w-3 h-3 text-orange-400 shrink-0" />
          <span className="apx-wrap">
            Metabolismo e atividade
          </span>
        </button>

        <button
          type="button"
          onClick={openPhaseEditor}
          className="text-[11px] font-bold px-2.5 py-1 rounded-full border flex items-center gap-1 shrink-0 bg-zinc-900 text-orange-300 border-zinc-800"
        >
          <Pencil className="w-3 h-3" />
          <span>Editar médias</span>
        </button>
      </div>

      {/* Edição direta dos valores médios de Cutting, Manutenção e Bulking */}
      <BottomSheet
        open={Boolean(editingPhaseTargets)}
        onClose={cancelPhaseEditor}
        title="Editar médias"
        subtitle="Metas de calorias por fase"
        maxWidthClass="max-w-sm"
      >
        <div className="space-y-2.5">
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
              onClick={cancelPhaseEditor}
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
      </BottomSheet>

      {/* Calibrador de ritmo metabólico, frequência de treino e cárdio */}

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
