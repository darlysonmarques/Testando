import { useState } from 'react';
import { Pencil, X, ChevronDown, Trash2, Dumbbell, HelpCircle, Plus } from 'lucide-react';

function DefaultSetsLegendBox({ onClose }) {
  return (
    <div className="bg-zinc-950/95 border border-zinc-800 rounded-2xl p-3 space-y-2 text-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-300">
          Siglas das séries
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar legenda"
          className="p-1 rounded-lg text-zinc-400 hover:text-zinc-200"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="space-y-1.5 text-[11px] text-zinc-300">
        <div className="flex items-start gap-2">
          <span className="px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-400 font-extrabold text-[10px] shrink-0">
            AQ
          </span>
          <span>
            <strong className="text-zinc-100">Aquecimento:</strong> série preparatória para ativar articulação e musculatura.
          </span>
        </div>

        <div className="flex items-start gap-2">
          <span className="px-1.5 py-0.5 rounded bg-violet-500/15 border border-violet-500/30 text-violet-300 font-extrabold text-[10px] shrink-0">
            SV
          </span>
          <span>
            <strong className="text-zinc-100">Série válida:</strong> série principal de trabalho considerada no volume.
          </span>
        </div>

        <div className="flex items-start gap-2">
          <span className="px-1.5 py-0.5 rounded bg-rose-500/15 border border-rose-500/30 text-rose-400 font-extrabold text-[10px] shrink-0">
            F
          </span>
          <span className="min-w-0">
            <strong className="text-zinc-100">Falha:</strong> série levada até a falha muscular (RIR 0).
          </span>
        </div>

        <div className="flex items-start gap-2 pt-1 border-t border-zinc-800/70">
          <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-extrabold text-[10px] tabular-nums shrink-0">
            RIR
          </span>
          <span className="min-w-0">
            <strong className="text-zinc-100">Repetições na reserva:</strong> quantas repetições ainda restariam antes da falha (<span className="tabular-nums text-zinc-200">0</span> = falha total, <span className="tabular-nums text-zinc-200">1–2</span> = margem curta, <span className="tabular-nums text-zinc-200">3+</span> = maior reserva).
          </span>
        </div>
      </div>
    </div>
  );
}

/** Modal do catálogo de exercícios salvos. */
export default function ExerciseManagerModal({ ctx }) {
  const [showCreateLegend, setShowCreateLegend] = useState(false);
  const [showEditLegend, setShowEditLegend] = useState(false);

  const {
    addCreateDefaultSet,
    addEditDefaultSet,
    beginEditSavedExercise,
    cancelEditSavedExercise,
    createExCategory,
    createExDefaultSets = [],
    createExMuscle,
    createExMuscleCustomMode,
    createExName,
    createSavedExercise,
    deleteSavedExercise,
    editSavedCategory,
    editSavedDefaultSets = [],
    editSavedMuscle,
    editSavedName,
    editingSavedExId,
    getAvailableMuscleGroups,
    nightMode,
    removeCreateDefaultSet,
    removeEditDefaultSet,
    saveEditedSavedExercise,
    setCreateExCategory,
    setCreateExMuscle,
    setCreateExMuscleCustomMode,
    setCreateExName,
    setEditSavedCategory,
    setEditSavedMuscle,
    setEditSavedName,
    setShowExerciseManagerModal,
    showExerciseManagerModal,
    state,
    updateCreateDefaultSet,
    updateEditDefaultSet
  } = ctx;

  const isCalisthenicsCreate = createExCategory === 'calisthenics';
  const isCalisthenicsEdit = editSavedCategory === 'calisthenics';

  return (
    <>
      {showExerciseManagerModal && (
        <div
          onClick={() => setShowExerciseManagerModal(false)}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-end sm:items-center justify-center p-3 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={"w-full max-w-md " + (nightMode ? "bg-zinc-950" : "bg-[#171B24]") + " border border-zinc-800 rounded-3xl p-4 space-y-4 my-auto shadow-2xl max-h-[90vh] overflow-y-auto"}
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

              <div className="grid grid-cols-2 gap-1.5 bg-zinc-950 p-1 rounded-xl border border-zinc-800/90">
                <button
                  type="button"
                  onClick={() => setCreateExCategory('gym')}
                  className={
                    'py-1.5 px-2.5 rounded-lg text-xs font-bold transition ' +
                    (!isCalisthenicsCreate
                      ? 'bg-sky-400 text-zinc-950 shadow-sm'
                      : 'text-zinc-400 hover:text-zinc-200')
                  }
                >
                  Academia
                </button>
                <button
                  type="button"
                  onClick={() => setCreateExCategory('calisthenics')}
                  className={
                    'py-1.5 px-2.5 rounded-lg text-xs font-bold transition ' +
                    (isCalisthenicsCreate
                      ? 'bg-emerald-400 text-zinc-950 shadow-sm'
                      : 'text-zinc-400 hover:text-zinc-200')
                  }
                >
                  Calistenia
                </button>
              </div>

              <div className="space-y-2">
                <input
                  type="text"
                  placeholder={isCalisthenicsCreate ? 'Nome do exercício (ex: Barra fixa)' : 'Nome do exercício (ex: Supino reto)'}
                  maxLength={35}
                  value={createExName}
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

              <div className="space-y-2 pt-1.5 border-t border-zinc-800/70">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-bold text-zinc-300">Séries padrão</span>
                    <button
                      type="button"
                      onClick={() => setShowCreateLegend((prev) => !prev)}
                      title="O que significa AQ, SV, F e RIR"
                      aria-label="Explicação das siglas das séries padrão"
                      className={
                        'p-1 rounded-lg border transition ' +
                        (showCreateLegend
                          ? 'bg-sky-500/20 border-sky-500/40 text-sky-300'
                          : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200')
                      }
                    >
                      <HelpCircle className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => addCreateDefaultSet('AQ')}
                      className="px-2 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 text-[10px] font-extrabold inline-flex items-center gap-1 transition"
                    >
                      <Plus className="w-3 h-3" />
                      <span>AQ</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => addCreateDefaultSet('SV')}
                      className="px-2 py-1 rounded-lg bg-violet-500/15 hover:bg-violet-500/25 border border-violet-500/30 text-violet-300 text-[10px] font-extrabold inline-flex items-center gap-1 transition"
                    >
                      <Plus className="w-3 h-3" />
                      <span>SV</span>
                    </button>
                  </div>
                </div>

                {showCreateLegend && <DefaultSetsLegendBox onClose={() => setShowCreateLegend(false)} />}

                <div className="space-y-1.5">
                  {createExDefaultSets.map((row, idx) => (
                    <div
                      key={row.id || idx}
                      className="flex items-center gap-1.5 bg-zinc-950/90 border border-zinc-800/90 rounded-xl px-2 py-1.5"
                    >
                      <button
                        type="button"
                        onClick={() => updateCreateDefaultSet(row.id, 'type', row.type === 'AQ' ? 'SV' : 'AQ')}
                        title="Alternar entre AQ e SV"
                        className={
                          'px-2 py-0.5 rounded text-[10px] font-extrabold border shrink-0 ' +
                          (row.type === 'AQ'
                            ? 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                            : 'bg-violet-500/15 border-violet-500/30 text-violet-300')
                        }
                      >
                        {row.type === 'AQ' ? 'AQ' : 'SV'}
                      </button>

                      <input
                        type="number"
                        min="0"
                        max="999.9"
                        value={row.weight}
                        onChange={(e) => updateCreateDefaultSet(row.id, 'weight', e.target.value)}
                        aria-label="Carga padrão"
                        className="w-14 min-w-0 bg-zinc-900 border border-zinc-800 rounded-lg px-1.5 py-1 text-[11px] text-center text-zinc-100 tabular-nums"
                      />
                      <span className="text-[10px] text-zinc-400 shrink-0">
                        {isCalisthenicsCreate ? 'extra/kg' : 'kg'}
                      </span>

                      <input
                        type="number"
                        min="1"
                        max="999"
                        value={row.reps}
                        onChange={(e) => updateCreateDefaultSet(row.id, 'reps', e.target.value)}
                        aria-label="Repetições padrão"
                        className="w-12 min-w-0 bg-zinc-900 border border-zinc-800 rounded-lg px-1.5 py-1 text-[11px] text-center text-zinc-100 tabular-nums"
                      />
                      <span className="text-[10px] text-zinc-400 shrink-0">reps</span>

                      <span className="text-[10px] text-zinc-400 shrink-0">RIR</span>
                      <input
                        type="number"
                        min="0"
                        max="5"
                        value={row.rir}
                        onChange={(e) => updateCreateDefaultSet(row.id, 'rir', e.target.value)}
                        aria-label="RIR padrão"
                        className="w-11 min-w-0 bg-zinc-900 border border-zinc-800 rounded-lg px-1 py-1 text-[11px] text-center text-zinc-100 tabular-nums"
                      />

                      <button
                        type="button"
                        onClick={() => removeCreateDefaultSet(row.id)}
                        disabled={createExDefaultSets.length <= 1}
                        title="Excluir série"
                        aria-label="Excluir série padrão"
                        className="ml-auto p-1 rounded-lg text-zinc-400 hover:text-rose-400 disabled:opacity-30 disabled:pointer-events-none transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={createSavedExercise}
                  className="w-full px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-extrabold text-xs transition active:scale-95"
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
                    const itemCat = item.category === 'calisthenics' ? 'calisthenics' : 'gym';
                    const rows = Array.isArray(item.defaultSets) && item.defaultSets.length > 0 ? item.defaultSets : null;
                    const aqCount = rows
                      ? rows.filter((s) => s.type === 'AQ').length
                      : (item.defaultWarmupSets !== undefined ? Number(item.defaultWarmupSets) : 1);
                    const svCount = rows
                      ? Math.max(1, rows.filter((s) => s.type !== 'AQ').length)
                      : (item.defaultWorkingSets !== undefined ? Number(item.defaultWorkingSets) : 1);
                    const rirVal = rows
                      ? Number((rows.find((s) => s.type !== 'AQ') || rows[0])?.rir ?? 0)
                      : (item.defaultRir !== undefined ? Number(item.defaultRir) : 0);

                    if (isEditingThis) {
                      return (
                        <div
                          key={item.id}
                          className="bg-zinc-900 border border-emerald-500/35 rounded-2xl p-3 space-y-2.5"
                        >
                          <div className="grid grid-cols-2 gap-1.5 bg-zinc-950 p-1 rounded-xl border border-zinc-800/90">
                            <button
                              type="button"
                              onClick={() => setEditSavedCategory('gym')}
                              className={
                                'py-1 px-2 rounded-lg text-[11px] font-bold transition ' +
                                (!isCalisthenicsEdit
                                  ? 'bg-sky-400 text-zinc-950'
                                  : 'text-zinc-400 hover:text-zinc-200')
                              }
                            >
                              Academia
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditSavedCategory('calisthenics')}
                              className={
                                'py-1 px-2 rounded-lg text-[11px] font-bold transition ' +
                                (isCalisthenicsEdit
                                  ? 'bg-emerald-400 text-zinc-950'
                                  : 'text-zinc-400 hover:text-zinc-200')
                              }
                            >
                              Calistenia
                            </button>
                          </div>

                          <div className="flex gap-2">
                            <input
                              type="text"
                              maxLength={35}
                              value={editSavedName}
                              onChange={(e) => setEditSavedName(e.target.value)}
                              placeholder="Nome do exercício"
                              className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs text-zinc-100"
                            />
                            <input
                              type="text"
                              maxLength={25}
                              value={editSavedMuscle}
                              onChange={(e) => setEditSavedMuscle(e.target.value)}
                              placeholder="Grupo"
                              className="w-24 bg-zinc-950 border border-zinc-800 rounded-xl px-2 py-1.5 text-xs text-zinc-100"
                            />
                          </div>

                          <div className="space-y-1.5 pt-1.5 border-t border-zinc-800/80">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5">
                                <span className="text-[11px] font-bold text-zinc-300">Séries padrão</span>
                                <button
                                  type="button"
                                  onClick={() => setShowEditLegend((prev) => !prev)}
                                  title="O que significa AQ, SV, F e RIR"
                                  aria-label="Explicação das siglas das séries padrão"
                                  className={
                                    'p-1 rounded-lg border transition ' +
                                    (showEditLegend
                                      ? 'bg-sky-500/20 border-sky-500/40 text-sky-300'
                                      : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200')
                                  }
                                >
                                  <HelpCircle className="w-3.5 h-3.5" />
                                </button>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => addEditDefaultSet('AQ')}
                                  className="px-2 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 text-[10px] font-extrabold inline-flex items-center gap-1 transition"
                                >
                                  <Plus className="w-3 h-3" />
                                  <span>AQ</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => addEditDefaultSet('SV')}
                                  className="px-2 py-1 rounded-lg bg-violet-500/15 hover:bg-violet-500/25 border border-violet-500/30 text-violet-300 text-[10px] font-extrabold inline-flex items-center gap-1 transition"
                                >
                                  <Plus className="w-3 h-3" />
                                  <span>SV</span>
                                </button>
                              </div>
                            </div>

                            {showEditLegend && <DefaultSetsLegendBox onClose={() => setShowEditLegend(false)} />}

                            <div className="space-y-1.5">
                              {editSavedDefaultSets.map((row, idx) => (
                                <div
                                  key={row.id || idx}
                                  className="flex items-center gap-1.5 bg-zinc-950 border border-zinc-800 rounded-xl px-2 py-1.5"
                                >
                                  <button
                                    type="button"
                                    onClick={() => updateEditDefaultSet(row.id, 'type', row.type === 'AQ' ? 'SV' : 'AQ')}
                                    className={
                                      'px-2 py-0.5 rounded text-[10px] font-extrabold border shrink-0 ' +
                                      (row.type === 'AQ'
                                        ? 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                                        : 'bg-violet-500/15 border-violet-500/30 text-violet-300')
                                    }
                                  >
                                    {row.type === 'AQ' ? 'AQ' : 'SV'}
                                  </button>

                                  <input
                                    type="number"
                                    min="0"
                                    max="999.9"
                                    value={row.weight}
                                    onChange={(e) => updateEditDefaultSet(row.id, 'weight', e.target.value)}
                                    className="w-14 min-w-0 bg-zinc-900 border border-zinc-800 rounded-lg px-1.5 py-1 text-[11px] text-center text-zinc-100 tabular-nums"
                                  />
                                  <span className="text-[10px] text-zinc-400 shrink-0">kg</span>

                                  <input
                                    type="number"
                                    min="1"
                                    max="999"
                                    value={row.reps}
                                    onChange={(e) => updateEditDefaultSet(row.id, 'reps', e.target.value)}
                                    className="w-12 min-w-0 bg-zinc-900 border border-zinc-800 rounded-lg px-1.5 py-1 text-[11px] text-center text-zinc-100 tabular-nums"
                                  />
                                  <span className="text-[10px] text-zinc-400 shrink-0">reps</span>

                                  <span className="text-[10px] text-zinc-400 shrink-0">RIR</span>
                                  <input
                                    type="number"
                                    min="0"
                                    max="5"
                                    value={row.rir}
                                    onChange={(e) => updateEditDefaultSet(row.id, 'rir', e.target.value)}
                                    className="w-11 min-w-0 bg-zinc-900 border border-zinc-800 rounded-lg px-1 py-1 text-[11px] text-center text-zinc-100 tabular-nums"
                                  />

                                  <button
                                    type="button"
                                    onClick={() => removeEditDefaultSet(row.id)}
                                    disabled={editSavedDefaultSets.length <= 1}
                                    title="Excluir série"
                                    aria-label="Excluir série padrão"
                                    className="ml-auto p-1 rounded-lg text-zinc-400 hover:text-rose-400 disabled:opacity-30 disabled:pointer-events-none transition"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ))}
                            </div>

                            <div className="flex items-center justify-end gap-1.5 pt-1">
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
                          <div className="flex items-center gap-1.5">
                            <p className="text-xs font-bold text-zinc-100 truncate">{item.name}</p>
                            <span
                              className={
                                'px-1.5 py-0.5 rounded-full text-[9px] font-extrabold border shrink-0 ' +
                                (itemCat === 'calisthenics'
                                  ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                                  : 'bg-sky-500/15 border-sky-500/30 text-sky-300')
                              }
                            >
                              {itemCat === 'calisthenics' ? 'Calistenia' : 'Academia'}
                            </span>
                          </div>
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
