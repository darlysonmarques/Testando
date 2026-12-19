import { useEffect, useState } from 'react';
import { Pencil, ChevronDown, Trash2, Dumbbell, HelpCircle, Plus, X, PersonStanding } from 'lucide-react';
import BottomSheet from '../BottomSheet.jsx';
import { MAX_DEFAULT_SETS, getSavedExerciseSetTypes } from '../../utils/workout.js';

const SET_STYLES = {
  AQ: 'bg-amber-500/15 border-amber-500/30 text-amber-400',
  SV: 'bg-violet-500/15 border-violet-500/30 text-violet-300',
  F: 'bg-rose-500/15 border-rose-500/30 text-rose-400'
};
const NEXT_TYPE = { AQ: 'SV', SV: 'F', F: 'AQ' };

const CATEGORY_OPTIONS = [
  { id: 'gym', label: 'Academia', Icon: Dumbbell },
  { id: 'calisthenics', label: 'Calistenia', Icon: PersonStanding }
];

/** Escolha entre Academia e Calistenia. */
function CategoryPicker({ value, onChange }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {CATEGORY_OPTIONS.map(({ id, label, Icon }) => (
        <button
          key={id}
          type="button"
          onClick={() => onChange(id)}
          className={
            'flex items-center justify-center gap-1.5 py-2 rounded-xl border text-xs font-bold transition ' +
            (value === id
              ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-200'
              : 'bg-zinc-950 border-zinc-800 text-zinc-400')
          }
        >
          <Icon className="w-3.5 h-3.5" />
          {label}
        </button>
      ))}
    </div>
  );
}

/** Legenda das siglas (mesma da tela de treino ativo). */
function SetLegend() {
  const rows = [
    ['AQ', 'Aquecimento', 'série preparatória para ativar articulação e musculatura.'],
    ['SV', 'Série válida', 'série principal de trabalho considerada no volume.'],
    ['F', 'Falha', 'série levada até a falha muscular (RIR 0).']
  ];
  return (
    <div className="bg-zinc-900/95 border border-zinc-800 rounded-2xl p-3 space-y-1.5 text-[11px] text-zinc-300">
      {rows.map(([sigla, nome, desc]) => (
        <div key={sigla} className="flex items-start gap-2">
          <span className={'px-1.5 py-0.5 rounded border font-extrabold text-[10px] shrink-0 ' + SET_STYLES[sigla]}>{sigla}</span>
          <span>
            <strong className="text-zinc-100">{nome}:</strong> {desc}
          </span>
        </div>
      ))}
      <div className="flex items-start gap-2 pt-1 border-t border-zinc-800/70">
        <span className="px-1.5 py-0.5 rounded border bg-emerald-500/15 border-emerald-500/30 text-emerald-300 font-extrabold text-[10px] shrink-0">RIR</span>
        <span>
          <strong className="text-zinc-100">Repetições na reserva:</strong> quantas repetições ainda restariam antes da falha (0 = falha total, 1–2 = margem curta, 3+ = maior reserva).
        </span>
      </div>
      <p className="text-[10px] text-zinc-400 pt-1 border-t border-zinc-800/80">
        Toque na sigla de uma série para alternar entre AQ, SV e F. Use o X para excluir.
      </p>
    </div>
  );
}

/** Editor das séries padrão: adicionar, excluir e trocar o tipo de cada série. */
function SeriesEditor({ types, onChange, rir, onRirChange }) {
  const [help, setHelp] = useState(false);
  const atMax = types.length >= MAX_DEFAULT_SETS;
  const add = (t) => !atMax && onChange([...types, t]);
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1.5">
        <span className="text-[11px] font-semibold text-zinc-300">Séries padrão</span>
        <button
          type="button"
          onClick={() => setHelp((v) => !v)}
          title="O que significa AQ, SV e F"
          aria-label="Explicação de AQ, SV, F e RIR"
          className={
            'p-1 rounded-lg border transition ' +
            (help ? 'bg-sky-500/20 border-sky-500/40 text-sky-300' : 'bg-zinc-950 border-zinc-800 text-zinc-400')
          }
        >
          <HelpCircle className="w-3.5 h-3.5" />
        </button>
        <span className="ml-auto text-[10px] text-zinc-500 tabular-nums">{types.length}/{MAX_DEFAULT_SETS}</span>
      </div>

      {help && <SetLegend />}

      <div className="flex flex-wrap gap-1.5">
        {types.length === 0 && <span className="text-[11px] text-zinc-500">Nenhuma série. Adicione abaixo.</span>}
        {types.map((t, i) => (
          <span key={i} className={'inline-flex items-center rounded-lg border overflow-hidden ' + SET_STYLES[t]}>
            <button
              type="button"
              onClick={() => onChange(types.map((x, j) => (j === i ? NEXT_TYPE[x] : x)))}
              title="Alternar tipo"
              className="pl-2 pr-1.5 py-1 text-[11px] font-extrabold tabular-nums"
            >
              {i + 1}·{t}
            </button>
            <button
              type="button"
              onClick={() => onChange(types.filter((_, j) => j !== i))}
              aria-label={`Excluir série ${i + 1}`}
              className="px-1.5 py-1 border-l border-white/10 opacity-80 hover:opacity-100"
            >
              <X className="w-3 h-3" />
            </button>
          </span>
        ))}
      </div>

      <div className="flex items-center gap-1.5 flex-wrap">
        {['AQ', 'SV', 'F'].map((t) => (
          <button
            key={t}
            type="button"
            disabled={atMax}
            onClick={() => add(t)}
            className={'inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-extrabold disabled:opacity-40 ' + SET_STYLES[t]}
          >
            <Plus className="w-3 h-3" />
            {t}
          </button>
        ))}
        <label className="ml-auto flex items-center gap-1 text-[11px] text-zinc-300">
          <span>RIR</span>
          <input
            type="number"
            min="0"
            max="5"
            value={rir}
            onChange={(e) => onRirChange(e.target.value)}
            className="w-11 min-w-0 bg-zinc-950 border border-zinc-800 rounded-lg px-1.5 py-1 text-xs text-center text-zinc-100"
          />
        </label>
      </div>
    </div>
  );
}

const summarizeSets = (types) => {
  const c = { AQ: 0, SV: 0, F: 0 };
  types.forEach((t) => (c[t] += 1));
  return ['AQ', 'SV', 'F'].filter((t) => c[t] > 0).map((t) => `${c[t]} ${t}`).join(' + ');
};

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

  const [newCategory, setNewCategory] = useState('gym');
  const [newSetTypes, setNewSetTypes] = useState(['AQ', 'SV']);
  const [editCategory, setEditCategory] = useState('gym');
  const [editSetTypes, setEditSetTypes] = useState(['SV']);
  const [filterCategory, setFilterCategory] = useState('all');

  // Ao começar a editar um exercício, carrega categoria e séries padrão dele.
  useEffect(() => {
    if (!editingSavedExId) return;
    const ex = (state.userExercises || []).find((u) => u.id === editingSavedExId);
    if (!ex) return;
    setEditCategory(ex.category === 'calisthenics' ? 'calisthenics' : 'gym');
    setEditSetTypes(getSavedExerciseSetTypes(ex));
  }, [editingSavedExId]); // eslint-disable-line react-hooks/exhaustive-deps

  const visibleExercises = (state.userExercises || []).filter(
    (u) => filterCategory === 'all' || (u.category === 'calisthenics' ? 'calisthenics' : 'gym') === filterCategory
  );

  return (
    <BottomSheet
      open={Boolean(showExerciseManagerModal)}
      onClose={() => setShowExerciseManagerModal(false)}
      title="Catálogo de exercícios"
      subtitle={`Crie e gerencie seu catálogo pessoal (${state.userExercises.length})`}
      maxWidthClass="max-w-md"
      zIndexClass="z-50"
      headerRight={
        <div className="w-9 h-9 rounded-2xl bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center text-emerald-300">
          <Dumbbell className="w-4 h-4" />
        </div>
      }
    >
      <div className="space-y-4">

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
                  <span className={'apx-wrap pr-2 ' + ((createExMuscleCustomMode || createExMuscle) ? 'text-zinc-100 font-medium' : 'text-zinc-400')}>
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
              <div className="space-y-2.5 pt-1 border-t border-zinc-800/70">
                <CategoryPicker value={newCategory} onChange={setNewCategory} />
                <SeriesEditor types={newSetTypes} onChange={setNewSetTypes} rir={createExRir} onRirChange={setCreateExRir} />
                <button
                  type="button"
                  disabled={newSetTypes.length === 0}
                  onClick={() => {
                    createSavedExercise({ category: newCategory, setTypes: newSetTypes });
                  }}
                  className="w-full px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-zinc-950 font-extrabold text-xs transition active:scale-95"
                >
                  + Criar
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-bold text-zinc-300 block">
                Exercícios salvos ({state.userExercises.length})
              </span>
              <div className="flex gap-1.5">
                {[['all', 'Todos'], ['gym', 'Academia'], ['calisthenics', 'Calistenia']].map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setFilterCategory(id)}
                    className={
                      'px-3 py-1 rounded-full border text-[11px] font-semibold ' +
                      (filterCategory === id
                        ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-200'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400')
                    }
                  >
                    {label}
                  </button>
                ))}
              </div>
              {visibleExercises.length > 0 ? (
                <div className="space-y-1.5 max-h-72 overflow-y-auto pr-0.5">
                  {visibleExercises.map((item) => {
                    const isEditingThis = editingSavedExId === item.id;
                    const setsSummary = summarizeSets(getSavedExerciseSetTypes(item));
                    const rirVal = item.defaultRir !== undefined ? Number(item.defaultRir) : 0;
                    const catLabel = item.category === 'calisthenics' ? 'Calistenia' : 'Academia';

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
                          <div className="space-y-2.5 pt-1 border-t border-zinc-800/80">
                            <CategoryPicker value={editCategory} onChange={setEditCategory} />
                            <SeriesEditor types={editSetTypes} onChange={setEditSetTypes} rir={editSavedRir} onRirChange={setEditSavedRir} />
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
                                disabled={editSetTypes.length === 0}
                                onClick={() => saveEditedSavedExercise(item.id, { category: editCategory, setTypes: editSetTypes })}
                                className="px-3 py-1 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-zinc-950 text-xs font-extrabold"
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
                          <p className="text-xs font-bold text-zinc-100 apx-wrap">{item.name}</p>
                          <p className="text-[11px] text-zinc-400">
                            {catLabel} • {item.muscle || 'Geral'} • {Number(item.defaultWeight) || 0} kg × {Number(item.defaultReps) || 0} reps • {setsSummary} (RIR {rirVal})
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
    </BottomSheet>
  );
}
