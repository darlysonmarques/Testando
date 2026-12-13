import { X, ChevronDown, ChevronLeft, ChevronRight, Trash2 } from 'lucide-react';

/** Modal de edição de ficha de treino (nome, foco, exercícios e séries). */
export default function EditRoutineTemplateModal({ ctx }) {
  const {
    addCustomExerciseToEditTemplate,
    addEditTemplateSet,
    addSavedExerciseToEditTemplate,
    closeEditRoutineTemplate,
    editTemplateExercises,
    editTemplateFocus,
    editTemplateName,
    editTplCustomMuscleIds,
    editTplNewExMuscle,
    editTplNewExMuscleCustomMode,
    editTplNewExName,
    editTplNewExReps,
    editTplNewExWeight,
    editingRoutineTemplateId,
    getAvailableMuscleGroups,
    moveEditTemplateExercise,
    nightMode,
    removeEditTemplateExercise,
    removeEditTemplateSet,
    saveEditedRoutineTemplate,
    setEditTemplateFocus,
    setEditTemplateName,
    setEditTplCustomMuscleIds,
    setEditTplNewExMuscle,
    setEditTplNewExMuscleCustomMode,
    setEditTplNewExName,
    setEditTplNewExReps,
    setEditTplNewExWeight,
    state,
    updateEditTemplateExerciseField,
    updateEditTemplateSetField
  } = ctx;

  return (
    <>
      {editingRoutineTemplateId && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-end sm:items-center justify-center p-3 overflow-y-auto">
          <div className={"w-full max-w-md " + (nightMode ? "bg-zinc-950" : "bg-[#171B24]") + " border border-zinc-800 rounded-3xl p-4 space-y-4 max-h-[90vh] overflow-y-auto shadow-2xl"}>
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-zinc-800">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-400 block">
                  Editor de Ficha
                </span>
                <h3 className="text-base font-extrabold text-zinc-100">Editar ficha de treino</h3>
              </div>
              <button
                type="button"
                onClick={closeEditRoutineTemplate}
                className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              <div>
                <label className="text-[11px] font-bold text-zinc-400 block mb-1">
                  Nome da ficha
                </label>
                <input
                  type="text"
                  maxLength={30} value={editTemplateName}
                  onChange={(e) => setEditTemplateName(e.target.value)}
                  placeholder="Ex: Full Body A, Push, Upper..."
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500/50"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-zinc-400 block mb-1">
                  Foco / Descrição
                </label>
                <input
                  type="text"
                  maxLength={40} value={editTemplateFocus}
                  onChange={(e) => setEditTemplateFocus(e.target.value)}
                  placeholder="Ex: Corpo todo • Heavy Duty"
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none focus:border-emerald-500/50"
                />
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-zinc-200">
                  Exercícios do template ({editTemplateExercises.length})
                </span>
              </div>

              {editTemplateExercises.length === 0 ? (
                <p className="text-xs text-zinc-500 bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-3">
                  Nenhum exercício na ficha ainda. Adicione exercícios abaixo.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {editTemplateExercises.map((ex, idx) => (
                    <div
                      key={ex.id}
                      className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-3 space-y-2.5"
                    >
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          maxLength={35} value={ex.name}
                          onChange={(e) =>
                            updateEditTemplateExerciseField(ex.id, 'name', e.target.value)
                          }
                          placeholder="Nome do exercício"
                          className="flex-1 min-w-0 bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-xs font-bold text-zinc-100"
                        />
                        {(() => {
                          const availGroups = getAvailableMuscleGroups();
                          const isCustomGrp =
                            Boolean(editTplCustomMuscleIds[ex.id]) ||
                            (Boolean(ex.muscle) && !availGroups.includes(ex.muscle));
                          return (
                            <div className="relative w-28 shrink-0 flex items-center justify-between bg-zinc-950 border border-zinc-800 focus-within:border-emerald-500/50 rounded-lg px-2 py-1.5 text-[11px] text-zinc-200">
                              <span className={'truncate pr-1 ' + (ex.muscle || isCustomGrp ? 'text-zinc-200 font-medium' : 'text-zinc-400')}>
                                {isCustomGrp ? (ex.muscle || 'Personalizar') : (ex.muscle || 'Grupo')}
                              </span>
                              <ChevronDown className="w-3 h-3 text-zinc-400 shrink-0" />
                              <select
                                aria-label="Selecionar grupo muscular do exercício"
                                value={isCustomGrp ? '__custom__' : (ex.muscle || '')}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  if (val === '__custom__') {
                                    setEditTplCustomMuscleIds((prev) => ({ ...prev, [ex.id]: true }));
                                    updateEditTemplateExerciseField(ex.id, 'muscle', '');
                                  } else {
                                    setEditTplCustomMuscleIds((prev) => ({ ...prev, [ex.id]: false }));
                                    updateEditTemplateExerciseField(ex.id, 'muscle', val);
                                  }
                                }}
                                className="opacity-0 absolute inset-0 w-full h-full cursor-pointer"
                              >
                                <option value="" disabled hidden>Grupo muscular</option>
                                {availGroups.map((grp) => (
                                  <option key={'tpl_ex_grp_' + ex.id + '_' + grp} value={grp}>{grp}</option>
                                ))}
                                <option value="__custom__">Personalizar</option>
                              </select>
                            </div>
                          );
                        })()}
                        <button
                          type="button"
                          onClick={() => moveEditTemplateExercise(idx, -1)}
                          disabled={idx === 0}
                          title="Mover para cima"
                          className="p-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-zinc-200 disabled:opacity-30"
                        >
                          <ChevronLeft className="w-3.5 h-3.5 rotate-90" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveEditTemplateExercise(idx, 1)}
                          disabled={idx === editTemplateExercises.length - 1}
                          title="Mover para baixo"
                          className="p-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-zinc-200 disabled:opacity-30"
                        >
                          <ChevronRight className="w-3.5 h-3.5 rotate-90" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeEditTemplateExercise(ex.id)}
                          title="Remover exercício"
                          className="p-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-500 hover:text-rose-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {(Boolean(editTplCustomMuscleIds[ex.id]) ||
                        (Boolean(ex.muscle) && !getAvailableMuscleGroups().includes(ex.muscle))) && (
                        <input
                          type="text"
                          maxLength={25}
                          value={ex.muscle}
                          onChange={(e) =>
                            updateEditTemplateExerciseField(ex.id, 'muscle', e.target.value)
                          }
                          placeholder="Digite o grupo muscular..."
                          className="w-full bg-zinc-950 border border-zinc-800 focus:border-emerald-500/50 rounded-lg px-2.5 py-1.5 text-[11px] text-zinc-200 focus:outline-none"
                        />
                      )}

                      <div className="space-y-1.5">
                        {ex.sets.map((s) => (
                          <div
                            key={s.id}
                            className="flex items-center gap-1.5 text-[11px] bg-zinc-950/90 border border-zinc-800/80 rounded-xl px-2 py-1.5"
                          >
                            <button
                              type="button"
                              onClick={() =>
                                updateEditTemplateSetField(
                                  ex.id,
                                  s.id,
                                  'type',
                                  s.type === 'AQ' ? 'SV' : 'AQ'
                                )
                              }
                              className={
                                'px-2 py-0.5 rounded-md font-extrabold text-[10px] ' +
                                (s.type === 'AQ'
                                  ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                                  : 'bg-indigo-500/15 text-indigo-300 border border-indigo-500/30')
                              }
                            >
                              {s.type}
                            </button>
                            <input
                              type="number"
                              min="0" max="999.9" value={s.weight}
                              onChange={(e) =>
                                updateEditTemplateSetField(ex.id, s.id, 'weight', e.target.value)
                              }
                              className="w-14 bg-zinc-900 border border-zinc-800 rounded-md px-1.5 py-0.5 text-center text-zinc-100 tabular-nums"
                            />
                            <span className="text-zinc-500">kg</span>
                            <input
                              type="number"
                              min="1" max="999" value={s.reps}
                              onChange={(e) =>
                                updateEditTemplateSetField(ex.id, s.id, 'reps', e.target.value)
                              }
                              className="w-12 bg-zinc-900 border border-zinc-800 rounded-md px-1.5 py-0.5 text-center text-zinc-100 tabular-nums"
                            />
                            <span className="text-zinc-500">reps</span>
                            <span className="text-zinc-500 ml-0.5">RIR</span>
                            <input
                              type="number"
                              min="0"
                              max="6"
                              value={s.rir}
                              onChange={(e) =>
                                updateEditTemplateSetField(ex.id, s.id, 'rir', e.target.value)
                              }
                              className="w-10 bg-zinc-900 border border-zinc-800 rounded-md px-1 py-0.5 text-center text-zinc-100 tabular-nums"
                            />
                            {ex.sets.length > 1 && (
                              <button
                                type="button"
                                onClick={() => removeEditTemplateSet(ex.id, s.id)}
                                className="ml-auto text-zinc-500 hover:text-rose-400 px-1"
                              >
                                ×
                              </button>
                            )}
                          </div>
                        ))}
                      </div>

                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => addEditTemplateSet(ex.id, 'AQ')}
                          className="flex-1 py-1 rounded-lg bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-semibold text-amber-300"
                        >
                          + Série AQ
                        </button>
                        <button
                          type="button"
                          onClick={() => addEditTemplateSet(ex.id, 'SV')}
                          className="flex-1 py-1 rounded-lg bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-semibold text-emerald-300"
                        >
                          + Série Válida
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-zinc-900/80 border border-zinc-800 rounded-2xl p-3 space-y-2.5">
              <span className="text-xs font-bold text-zinc-200 block">
                Adicionar exercícios ao template
              </span>

              {Array.isArray(state.userExercises) && state.userExercises.length > 0 && (
                <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                  {state.userExercises.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => addSavedExerciseToEditTemplate(item)}
                      className="px-2.5 py-1 rounded-xl bg-zinc-950 hover:bg-emerald-500/15 border border-zinc-800 hover:border-emerald-500/40 text-[11px] text-zinc-200 font-medium transition"
                    >
                      + {item.name}
                    </button>
                  ))}
                </div>
              )}

              <div className="pt-2 border-t border-zinc-800/80 space-y-2">
                <span className="text-[11px] text-zinc-400 block">Ou criar novo exercício:</span>
                <div className="space-y-1.5">
                  <input
                    type="text"
                    placeholder="Nome do exercício"
                    maxLength={35} value={editTplNewExName}
                    onChange={(e) => setEditTplNewExName(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-xs text-zinc-100"
                  />
                  <div className="relative w-full flex items-center justify-between bg-zinc-950 border border-zinc-800 focus-within:border-emerald-500/50 rounded-lg px-2.5 py-1.5 text-xs text-zinc-100">
                    <span className={'truncate pr-2 ' + ((editTplNewExMuscleCustomMode || editTplNewExMuscle) ? 'text-zinc-100 font-medium' : 'text-zinc-400')}>
                      {editTplNewExMuscleCustomMode ? 'Personalizar' : (editTplNewExMuscle || 'Selecionar grupo muscular')}
                    </span>
                    <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                    <select
                      aria-label="Selecionar grupo muscular do novo exercício"
                      value={editTplNewExMuscleCustomMode ? '__custom__' : editTplNewExMuscle}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === '__custom__') {
                          setEditTplNewExMuscleCustomMode(true);
                          setEditTplNewExMuscle('');
                        } else {
                          setEditTplNewExMuscleCustomMode(false);
                          setEditTplNewExMuscle(val);
                        }
                      }}
                      className="opacity-0 absolute inset-0 w-full h-full cursor-pointer"
                    >
                      <option value="" disabled hidden>Selecionar grupo muscular</option>
                      {getAvailableMuscleGroups().map((grp) => (
                        <option key={'tpl_new_grp_' + grp} value={grp}>{grp}</option>
                      ))}
                      <option value="__custom__">Personalizar</option>
                    </select>
                  </div>
                  {editTplNewExMuscleCustomMode && (
                    <input
                      type="text"
                      placeholder="Digite o grupo muscular..."
                      maxLength={25}
                      value={editTplNewExMuscle}
                      onChange={(e) => setEditTplNewExMuscle(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-800 focus:border-emerald-500/50 rounded-lg px-2.5 py-1.5 text-xs text-zinc-100 focus:outline-none"
                    />
                  )}
                </div>
                <div className="flex gap-1.5 items-center">
                  <input
                    type="number"
                    min="0" max="999.9" value={editTplNewExWeight}
                    onChange={(e) => setEditTplNewExWeight(e.target.value)}
                    className="w-16 bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-1 text-xs text-center text-zinc-100"
                  />
                  <span className="text-[10px] text-zinc-500">kg</span>
                  <input
                    type="number"
                    min="1" max="999" value={editTplNewExReps}
                    onChange={(e) => setEditTplNewExReps(e.target.value)}
                    className="w-16 bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-1 text-xs text-center text-zinc-100"
                  />
                  <span className="text-[10px] text-zinc-500">reps</span>
                  <button
                    type="button"
                    onClick={addCustomExerciseToEditTemplate}
                    className="ml-auto px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-emerald-400 font-bold text-xs"
                  >
                    + Adicionar
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={closeEditRoutineTemplate}
                className="py-2.5 px-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 font-bold text-xs transition"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={saveEditedRoutineTemplate}
                className="py-2.5 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-extrabold text-xs transition"
              >
                Salvar Alterações
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
