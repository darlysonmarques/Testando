import { Pencil, X, ChevronDown, Trash2, Dumbbell } from 'lucide-react';

/** Modal do catálogo de exercícios salvos. */
export default function ExerciseManagerModal({ ctx }) {
  const {
    beginEditSavedExercise,
    cancelEditSavedExercise,
    createExMuscle,
    createExMuscleCustomMode,
    createExName,
    createExReps,
    createExRir,
    createExWarmup,
    createExWeight,
    createExWorking,
    createSavedExercise,
    deleteSavedExercise,
    editSavedMuscle,
    editSavedName,
    editSavedReps,
    editSavedRir,
    editSavedWarmup,
    editSavedWeight,
    editSavedWorking,
    editingSavedExId,
    getAvailableMuscleGroups,
    nightMode,
    saveEditedSavedExercise,
    setCreateExMuscle,
    setCreateExMuscleCustomMode,
    setCreateExName,
    setCreateExReps,
    setCreateExRir,
    setCreateExWarmup,
    setCreateExWeight,
    setCreateExWorking,
    setEditSavedMuscle,
    setEditSavedName,
    setEditSavedReps,
    setEditSavedRir,
    setEditSavedWarmup,
    setEditSavedWeight,
    setEditSavedWorking,
    setShowExerciseManagerModal,
    showExerciseManagerModal,
    state
  } = ctx;

  return (
    <>
      {showExerciseManagerModal && (
        <div
          onClick={() => setShowExerciseManagerModal(false)}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-end sm:items-center justify-center p-3 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={"w-full max-w-md " + (nightMode ? "bg-zinc-950" : "bg-[#171B24]") + " border border-zinc-800 rounded-3xl p-4 space-y-4 my-auto shadow-2xl"}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center text-emerald-300">
                  <Dumbbell className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-zinc-100">Catálogo de exercícios</h3>
                  <p className="text-[11px] text-zinc-400">
                    Crie e gerencie seu catálogo pessoal ({state.userExercises.length})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowExerciseManagerModal(false)}
                title="Fechar"
                className="p-2 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-zinc-100 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-zinc-900/80 border border-zinc-800/90 rounded-2xl p-3 space-y-2.5">
              <span className="text-xs font-bold text-zinc-200 block">
                Novo exercício no catálogo
              </span>
              <div className="space-y-2">
                <input
                  type="text"
                  placeholder="Nome do exercício (ex: Supino reto)"
                  maxLength={35} value={createExName}
                  onChange={(e) => setCreateExName(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 focus:border-emerald-500/50 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none"
                />
                <div className="relative w-full flex items-center justify-between bg-zinc-950 border border-zinc-800 focus-within:border-emerald-500/50 rounded-xl px-3 py-2 text-xs text-zinc-100">
                  <span className={'truncate pr-2 ' + ((createExMuscleCustomMode || createExMuscle) ? 'text-zinc-100 font-medium' : 'text-zinc-400')}>
                    {createExMuscleCustomMode ? 'Personalizar' : (createExMuscle || 'Selecionar grupo muscular')}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                  <select
                    aria-label="Selecionar grupamento muscular"
                    value={createExMuscleCustomMode ? '__custom__' : createExMuscle}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === '__custom__') {
                        setCreateExMuscleCustomMode(true);
                        setCreateExMuscle('');
                      } else {
                        setCreateExMuscleCustomMode(false);
                        setCreateExMuscle(val);
                      }
                    }}
                    className="opacity-0 absolute inset-0 w-full h-full cursor-pointer"
                  >
                    <option value="" disabled hidden>Selecionar grupo muscular</option>
                    {getAvailableMuscleGroups().map((grp) => (
                      <option key={'mgr_grp_' + grp} value={grp}>{grp}</option>
                    ))}
                    <option value="__custom__">Personalizar</option>
                  </select>
                </div>
              </div>
              {createExMuscleCustomMode && (
                <input
                  type="text"
                  placeholder="Digite o grupo ou região específica"
                  maxLength={25}
                  value={createExMuscle}
                  onChange={(e) => setCreateExMuscle(e.target.value)}
                  className="w-full bg-zinc-950 border border-emerald-500/40 rounded-xl px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
                />
              )}
              <div className="flex flex-wrap gap-2 items-center">
                <input
                  type="number"
                  min="0" max="999.9" value={createExWeight}
                  onChange={(e) => setCreateExWeight(e.target.value)}
                  className="w-16 bg-zinc-950 border border-zinc-800 rounded-xl px-2 py-1.5 text-xs text-center text-zinc-100"
                />
                <span className="text-[11px] text-zinc-400">kg</span>
                <input
                  type="number"
                  min="1" max="999" value={createExReps}
                  onChange={(e) => setCreateExReps(e.target.value)}
                  className="w-16 bg-zinc-950 border border-zinc-800 rounded-xl px-2 py-1.5 text-xs text-center text-zinc-100"
                />
                <span className="text-[11px] text-zinc-400">reps</span>
              </div>
              <div className="flex flex-wrap gap-2 items-center pt-1 border-t border-zinc-800/70">
                <span className="w-full text-[11px] text-zinc-400">Séries padrão:</span>
                <label className="flex-1 min-w-0 flex items-center justify-center gap-1 text-[11px] text-zinc-300">
                  <span>AQ</span>
                  <input
                    type="number"
                    min="0"
                    max="6"
                    value={createExWarmup}
                    onChange={(e) => setCreateExWarmup(e.target.value)}
                    className="w-12 min-w-0 bg-zinc-950 border border-zinc-800 rounded-lg px-1.5 py-1 text-xs text-center text-zinc-100"
                  />
                </label>
                <label className="flex-1 min-w-0 flex items-center justify-center gap-1 text-[11px] text-zinc-300">
                  <span>SV</span>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    value={createExWorking}
                    onChange={(e) => setCreateExWorking(e.target.value)}
                    className="w-12 min-w-0 bg-zinc-950 border border-zinc-800 rounded-lg px-1.5 py-1 text-xs text-center text-zinc-100"
                  />
                </label>
                <label className="flex-1 min-w-0 flex items-center justify-center gap-1 text-[11px] text-zinc-300">
                  <span>RIR</span>
                  <input
                    type="number"
                    min="0"
                    max="5"
                    value={createExRir}
                    onChange={(e) => setCreateExRir(e.target.value)}
                    className="w-12 min-w-0 bg-zinc-950 border border-zinc-800 rounded-lg px-1.5 py-1 text-xs text-center text-zinc-100"
                  />
                </label>
                <button
                  type="button"
                  onClick={createSavedExercise}
                  className="w-full px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-extrabold text-xs transition active:scale-95"
                >
                  + Criar
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-bold text-zinc-300 block">
                Exercícios salvos ({state.userExercises.length})
              </span>
              {state.userExercises.length > 0 ? (
                <div className="space-y-1.5 max-h-72 overflow-y-auto pr-0.5">
                  {state.userExercises.map((item) => {
                    const isEditingThis = editingSavedExId === item.id;
                    const aqCount = item.defaultWarmupSets !== undefined ? Number(item.defaultWarmupSets) : 1;
                    const svCount = item.defaultWorkingSets !== undefined ? Number(item.defaultWorkingSets) : 1;
                    const rirVal = item.defaultRir !== undefined ? Number(item.defaultRir) : 0;

                    if (isEditingThis) {
                      return (
                        <div
                          key={item.id}
                          className="bg-zinc-900 border border-emerald-500/35 rounded-2xl p-3 space-y-2.5"
                        >
                          <div className="flex gap-2">
                            <input
                              type="text"
                              maxLength={35} value={editSavedName}
                              onChange={(e) => setEditSavedName(e.target.value)}
                              placeholder="Nome do exercício"
                              className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs text-zinc-100"
                            />
                            <input
                              type="text"
                              maxLength={25} value={editSavedMuscle}
                              onChange={(e) => setEditSavedMuscle(e.target.value)}
                              placeholder="Grupo"
                              className="w-24 bg-zinc-950 border border-zinc-800 rounded-xl px-2 py-1.5 text-xs text-zinc-100"
                            />
                          </div>
                          <div className="flex flex-wrap gap-2 items-center">
                            <input
                              type="number"
                              min="0" max="999.9" value={editSavedWeight}
                              onChange={(e) => setEditSavedWeight(e.target.value)}
                              className="w-16 bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-1 text-xs text-center text-zinc-100"
                            />
                            <span className="text-[11px] text-zinc-400">kg</span>
                            <input
                              type="number"
                              min="1" max="999" value={editSavedReps}
                              onChange={(e) => setEditSavedReps(e.target.value)}
                              className="w-16 bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-1 text-xs text-center text-zinc-100"
                            />
                            <span className="text-[11px] text-zinc-400">reps</span>
                          </div>
                          <div className="flex flex-wrap gap-2 items-center pt-1 border-t border-zinc-800/80">
                            <label className="flex-1 min-w-0 flex items-center justify-center gap-1 text-[11px] text-zinc-300">
                              <span>AQ</span>
                              <input
                                type="number"
                                min="0"
                                max="6"
                                value={editSavedWarmup}
                                onChange={(e) => setEditSavedWarmup(e.target.value)}
                                className="w-11 min-w-0 bg-zinc-950 border border-zinc-800 rounded-lg px-1.5 py-1 text-xs text-center text-zinc-100"
                              />
                            </label>
                            <label className="flex-1 min-w-0 flex items-center justify-center gap-1 text-[11px] text-zinc-300">
                              <span>SV</span>
                              <input
                                type="number"
                                min="1"
                                max="10"
                                value={editSavedWorking}
                                onChange={(e) => setEditSavedWorking(e.target.value)}
                                className="w-11 min-w-0 bg-zinc-950 border border-zinc-800 rounded-lg px-1.5 py-1 text-xs text-center text-zinc-100"
                              />
                            </label>
                            <label className="flex-1 min-w-0 flex items-center justify-center gap-1 text-[11px] text-zinc-300">
                              <span>RIR</span>
                              <input
                                type="number"
                                min="0"
                                max="5"
                                value={editSavedRir}
                                onChange={(e) => setEditSavedRir(e.target.value)}
                                className="w-11 min-w-0 bg-zinc-950 border border-zinc-800 rounded-lg px-1.5 py-1 text-xs text-center text-zinc-100"
                              />
                            </label>
                            <div className="w-full flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={cancelEditSavedExercise}
                                className="px-2.5 py-1 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-300 text-xs font-semibold"
                              >
                                Cancelar
                              </button>
                              <button
                                type="button"
                                onClick={() => saveEditedSavedExercise(item.id)}
                                className="px-3 py-1 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-extrabold"
                              >
                                Salvar
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 bg-zinc-900/75 border border-zinc-800/90 rounded-2xl px-3 py-2.5"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-zinc-100 truncate">{item.name}</p>
                          <p className="text-[11px] text-zinc-400">
                            {item.muscle || 'Geral'} • {Number(item.defaultWeight) || 0} kg × {Number(item.defaultReps) || 0} reps • {aqCount} AQ + {svCount} SV (RIR {rirVal})
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => beginEditSavedExercise(item)}
                            title={`Editar ${item.name}`}
                            className="p-2 rounded-xl bg-zinc-950 hover:bg-emerald-500/15 border border-zinc-800 hover:border-emerald-500/40 text-zinc-400 hover:text-emerald-300 transition active:scale-95"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteSavedExercise(item.id)}
                            title={`Apagar ${item.name}`}
                            className="p-2 rounded-xl bg-zinc-950 hover:bg-rose-500/15 border border-zinc-800 hover:border-rose-500/40 text-zinc-400 hover:text-rose-400 transition active:scale-95"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-zinc-500 bg-zinc-900/40 border border-zinc-800/60 rounded-2xl p-3 text-center">
                  Nenhum exercício criado ainda. Use o formulário acima para cadastrar seus exercícios.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
