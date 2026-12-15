import { useState } from 'react';
import { randSuffix } from '../ids.js';
import { buildDefaultSetsFromConfig, createExerciseItem, normalizeWorkoutRoutineCategory } from '../utils/workout.js';
import { clampRirValue } from '../utils/sanitizers.js';
import { DEFAULT_MUSCLE_GROUPS } from '../utils/cardioHelpers.js';

const makeDefaultSetRow = (type = 'SV', weight = 20, reps = 10, rir = null, idx = 0) => ({
  id: 'dset-' + Date.now() + '-' + randSuffix(6) + '-' + idx,
  type: type === 'AQ' ? 'AQ' : 'SV',
  weight: Math.max(0, Number(weight) || 0),
  reps: Math.max(1, Number(reps) || 10),
  rir: Math.max(0, Math.min(5, Number(rir !== null && rir !== undefined ? rir : (type === 'AQ' ? 3 : 0)) || 0))
});

const buildInitialDefaultSetRows = (weight = 20, reps = 10, warmupSets = 1, workingSets = 1, rir = 0) => {
  const w = Math.max(0, Number(weight) || 0);
  const r = Math.max(1, Number(reps) || 10);
  const aq = Math.max(0, Math.min(6, Number(warmupSets) || 0));
  const sv = Math.max(1, Math.min(10, Number(workingSets) || 1));
  const targetRir = Math.max(0, Math.min(5, Number(rir) || 0));
  const rows = [];
  for (let i = 0; i < aq; i++) {
    rows.push(makeDefaultSetRow('AQ', Math.max(5, Math.round(w * 0.6)), 12, 3, i));
  }
  for (let j = 0; j < sv; j++) {
    rows.push(makeDefaultSetRow('SV', w, r, targetRir, aq + j));
  }
  return rows;
};

const normalizeCatalogDefaultSets = (item) => {
  if (Array.isArray(item?.defaultSets) && item.defaultSets.length > 0) {
    return item.defaultSets.map((s, idx) =>
      makeDefaultSetRow(
        s?.type === 'AQ' ? 'AQ' : 'SV',
        s?.weight ?? item?.defaultWeight ?? 20,
        s?.reps ?? item?.defaultReps ?? 10,
        s?.rir ?? (s?.type === 'AQ' ? 3 : item?.defaultRir ?? 0),
        idx
      )
    );
  }
  return buildInitialDefaultSetRows(
    item?.defaultWeight ?? 20,
    item?.defaultReps ?? 10,
    item?.defaultWarmupSets !== undefined ? Number(item.defaultWarmupSets) : 1,
    item?.defaultWorkingSets !== undefined ? Number(item.defaultWorkingSets) : 1,
    item?.defaultRir !== undefined ? Number(item.defaultRir) : 0
  );
};

const summarizeDefaultSetsCounts = (rows, fallbackW = 20, fallbackR = 10) => {
  const list = Array.isArray(rows) && rows.length > 0 ? rows : buildInitialDefaultSetRows(fallbackW, fallbackR, 1, 1, 0);
  const aq = list.filter((s) => s.type === 'AQ').length;
  const svCount = list.filter((s) => s.type !== 'AQ').length;
  const sv = Math.max(1, svCount);
  const firstSv = list.find((s) => s.type !== 'AQ');
  const firstAny = list[0];
  return {
    defaultSets: list,
    defaultWarmupSets: aq,
    defaultWorkingSets: sv,
    defaultRir: firstSv ? Number(firstSv.rir) || 0 : 0,
    defaultWeight: firstSv ? Number(firstSv.weight) || 0 : (firstAny ? Number(firstAny.weight) || 0 : Number(fallbackW) || 0),
    defaultReps: firstSv ? Number(firstSv.reps) || 10 : (firstAny ? Number(firstAny.reps) || 10 : Number(fallbackR) || 10)
  };
};


/**
 * Catálogo de exercícios e modelos de treino: criar, editar e apagar exercícios salvos; criar, editar e reordenar fichas (exercícios e séries).
 */
export function useWorkoutTemplates({ activeRoutine, setState, state, triggerToast }) {
  const [editTplNewExMuscleCustomMode, setEditTplNewExMuscleCustomMode] = useState(false);

  const [editTplCustomMuscleIds, setEditTplCustomMuscleIds] = useState({});

  const [showNewRoutineModal, setShowNewRoutineModal] = useState(false);

  const [editingRoutineTemplateId, setEditingRoutineTemplateId] = useState(null);

  const [editTemplateName, setEditTemplateName] = useState('');

  const [editTemplateFocus, setEditTemplateFocus] = useState('');

  const [editTemplateExercises, setEditTemplateExercises] = useState([]);

  const [editTplNewExName, setEditTplNewExName] = useState('');

  const [editTplNewExMuscle, setEditTplNewExMuscle] = useState('');

  const [editTplNewExWeight, setEditTplNewExWeight] = useState('20');

  const [editTplNewExReps, setEditTplNewExReps] = useState('10');

  const [newRoutineName, setNewRoutineName] = useState('');

  const [newRoutineFocus, setNewRoutineFocus] = useState('');

  const [newRoutineCategory, setNewRoutineCategory] = useState('gym');

  const [selectedUserExerciseIds, setSelectedUserExerciseIds] = useState([]);

  const [newRoutineVisibleBankIds, setNewRoutineVisibleBankIds] = useState([]);

  const [createExName, setCreateExName] = useState('');

  const [createExMuscle, setCreateExMuscle] = useState('');

  const [createExMuscleCustomMode, setCreateExMuscleCustomMode] = useState(false);

  const [createExWeight, setCreateExWeight] = useState(20);

  const [createExReps, setCreateExReps] = useState(10);

  const [showExercisePicker, setShowExercisePicker] = useState(false);

  const [showExerciseManagerModal, setShowExerciseManagerModal] = useState(false);

  const [customExName, setCustomExName] = useState('');

  const [customExMuscle, setCustomExMuscle] = useState('');

  const [customExMuscleCustomMode, setCustomExMuscleCustomMode] = useState(false);

  const getAvailableMuscleGroups = () => {
    const seen = new Set();
    const result = [];
    const addGroup = (raw) => {
      const clean = String(raw || '').trim().replace(/\s+/g, ' ');
      if (!clean) return;
      const lower = clean.toLowerCase();
      if (lower === 'corpo todo' || lower === 'geral' || lower === 'personalizar') return;
      if (seen.has(lower)) return;
      seen.add(lower);
      result.push(clean);
    };
    (Array.isArray(state.userExercises) ? state.userExercises : []).forEach((u) => addGroup(u?.muscle));
    (Array.isArray(state.routines) ? state.routines : []).forEach((r) => {
      (Array.isArray(r?.exercises) ? r.exercises : []).forEach((ex) => addGroup(ex?.muscle));
    });
    DEFAULT_MUSCLE_GROUPS.forEach(addGroup);
    return result;
  };

  const [customExWeight, setCustomExWeight] = useState(20);

  const [customExReps, setCustomExReps] = useState(10);

  const [createExCategory, setCreateExCategory] = useState('gym');

  const [createExDefaultSets, setCreateExDefaultSets] = useState(() =>
    buildInitialDefaultSetRows(20, 10, 1, 1, 0)
  );

  const [createExWarmup, setCreateExWarmup] = useState(1);

  const [createExWorking, setCreateExWorking] = useState(1);

  const [createExRir, setCreateExRir] = useState(0);

  const [editingSavedExId, setEditingSavedExId] = useState(null);

  const [editSavedName, setEditSavedName] = useState('');

  const [editSavedMuscle, setEditSavedMuscle] = useState('');

  const [editSavedCategory, setEditSavedCategory] = useState('gym');

  const [editSavedDefaultSets, setEditSavedDefaultSets] = useState([]);

  const [editSavedWeight, setEditSavedWeight] = useState(20);

  const [editSavedReps, setEditSavedReps] = useState(10);

  const [editSavedWarmup, setEditSavedWarmup] = useState(1);

  const [editSavedWorking, setEditSavedWorking] = useState(1);

  const [editSavedRir, setEditSavedRir] = useState(0);

  const addCreateDefaultSet = (type = 'SV') => {
    setCreateExDefaultSets((prev) => {
      const base = Array.isArray(prev) && prev.length > 0 ? prev : buildInitialDefaultSetRows(createExWeight, createExReps, 0, 1, createExRir);
      const last = base[base.length - 1] || {};
      const nextType = type === 'AQ' ? 'AQ' : 'SV';
      return [
        ...base,
        makeDefaultSetRow(
          nextType,
          last.weight !== undefined ? last.weight : createExWeight,
          last.reps !== undefined ? last.reps : createExReps,
          nextType === 'AQ' ? 3 : (last.rir !== undefined ? last.rir : createExRir),
          base.length
        )
      ];
    });
  };

  const updateCreateDefaultSet = (setId, field, value) => {
    setCreateExDefaultSets((prev) =>
      prev.map((row) => {
        if (row.id !== setId) return row;
        if (field === 'type') {
          const nextType = value === 'AQ' ? 'AQ' : 'SV';
          return { ...row, type: nextType, rir: nextType === 'AQ' ? 3 : (row.rir ?? 0) };
        }
        if (field === 'weight') return { ...row, weight: Math.max(0, Number(value) || 0) };
        if (field === 'reps') return { ...row, reps: Math.max(1, Number(value) || 1) };
        if (field === 'rir') return { ...row, rir: Math.max(0, Math.min(5, Number(value) || 0)) };
        return row;
      })
    );
  };

  const removeCreateDefaultSet = (setId) => {
    setCreateExDefaultSets((prev) => {
      if (!Array.isArray(prev) || prev.length <= 1) return prev;
      return prev.filter((row) => row.id !== setId);
    });
  };

  const addEditDefaultSet = (type = 'SV') => {
    setEditSavedDefaultSets((prev) => {
      const base = Array.isArray(prev) && prev.length > 0 ? prev : buildInitialDefaultSetRows(editSavedWeight, editSavedReps, 0, 1, editSavedRir);
      const last = base[base.length - 1] || {};
      const nextType = type === 'AQ' ? 'AQ' : 'SV';
      return [
        ...base,
        makeDefaultSetRow(
          nextType,
          last.weight !== undefined ? last.weight : editSavedWeight,
          last.reps !== undefined ? last.reps : editSavedReps,
          nextType === 'AQ' ? 3 : (last.rir !== undefined ? last.rir : editSavedRir),
          base.length
        )
      ];
    });
  };

  const updateEditDefaultSet = (setId, field, value) => {
    setEditSavedDefaultSets((prev) =>
      prev.map((row) => {
        if (row.id !== setId) return row;
        if (field === 'type') {
          const nextType = value === 'AQ' ? 'AQ' : 'SV';
          return { ...row, type: nextType, rir: nextType === 'AQ' ? 3 : (row.rir ?? 0) };
        }
        if (field === 'weight') return { ...row, weight: Math.max(0, Number(value) || 0) };
        if (field === 'reps') return { ...row, reps: Math.max(1, Number(value) || 1) };
        if (field === 'rir') return { ...row, rir: Math.max(0, Math.min(5, Number(value) || 0)) };
        return row;
      })
    );
  };

  const removeEditDefaultSet = (setId) => {
    setEditSavedDefaultSets((prev) => {
      if (!Array.isArray(prev) || prev.length <= 1) return prev;
      return prev.filter((row) => row.id !== setId);
    });
  };

  const createSavedExercise = () => {
    if (!createExName.trim()) return;
    const summary = summarizeDefaultSetsCounts(createExDefaultSets, createExWeight, createExReps);
    const cat = createExCategory === 'calisthenics' ? 'calisthenics' : 'gym';
    const newEx = {
      id: 'uex-' + Date.now() + '-' + randSuffix(6),
      name: createExName.trim(),
      muscle: createExMuscle.trim() || 'Geral',
      category: cat,
      defaultWeight: summary.defaultWeight,
      defaultReps: summary.defaultReps,
      defaultWarmupSets: summary.defaultWarmupSets,
      defaultWorkingSets: summary.defaultWorkingSets,
      defaultRir: summary.defaultRir,
      defaultSets: summary.defaultSets
    };
    setState((prev) => ({ ...prev, userExercises: [...prev.userExercises, newEx] }));
    setSelectedUserExerciseIds((prev) => [...prev, newEx.id]);
    setNewRoutineVisibleBankIds((prev) => (prev.includes(newEx.id) ? prev : [...prev, newEx.id]));
    setCreateExName('');
    setCreateExMuscle('');
    setCreateExMuscleCustomMode(false);
    setCreateExDefaultSets(buildInitialDefaultSetRows(summary.defaultWeight, summary.defaultReps, 1, 1, 0));
  };

  const beginEditSavedExercise = (ex) => {
    if (!ex) return;
    const rows = normalizeCatalogDefaultSets(ex);
    const summary = summarizeDefaultSetsCounts(rows, ex.defaultWeight, ex.defaultReps);
    setEditingSavedExId(ex.id);
    setEditSavedName(ex.name || '');
    setEditSavedMuscle(ex.muscle || 'Geral');
    setEditSavedCategory(ex.category === 'calisthenics' ? 'calisthenics' : 'gym');
    setEditSavedDefaultSets(rows);
    setEditSavedWeight(summary.defaultWeight);
    setEditSavedReps(summary.defaultReps);
    setEditSavedWarmup(summary.defaultWarmupSets);
    setEditSavedWorking(summary.defaultWorkingSets);
    setEditSavedRir(summary.defaultRir);
  };

  const cancelEditSavedExercise = () => {
    setEditingSavedExId(null);
    setEditSavedDefaultSets([]);
  };

  const saveEditedSavedExercise = (exId) => {
    const cleanName = String(editSavedName || '').trim();
    if (!cleanName) {
      triggerToast('Informe o nome do exercício');
      return;
    }
    const cleanMuscle = String(editSavedMuscle || '').trim() || 'Geral';
    const summary = summarizeDefaultSetsCounts(editSavedDefaultSets, editSavedWeight, editSavedReps);
    const cat = editSavedCategory === 'calisthenics' ? 'calisthenics' : 'gym';

    setState((prev) => ({
      ...prev,
      userExercises: prev.userExercises.map((u) =>
        u.id === exId
          ? {
              ...u,
              name: cleanName,
              muscle: cleanMuscle,
              category: cat,
              defaultWeight: summary.defaultWeight,
              defaultReps: summary.defaultReps,
              defaultWarmupSets: summary.defaultWarmupSets,
              defaultWorkingSets: summary.defaultWorkingSets,
              defaultRir: summary.defaultRir,
              defaultSets: summary.defaultSets
            }
          : u
      )
    }));
    setEditingSavedExId(null);
    setEditSavedDefaultSets([]);
  };

  const deleteSavedExercise = (exId) => {
    setState((prev) => ({
      ...prev,
      userExercises: prev.userExercises.filter((e) => e.id !== exId)
    }));
    setSelectedUserExerciseIds((prev) => prev.filter((id) => id !== exId));
    triggerToast('Exercício excluído do catálogo');
  };

  const updateActiveRoutineExercises = (updater) => {
    if (!activeRoutine) return;
    setState((prev) => ({
      ...prev,
      routines: prev.routines.map((r) =>
        r.id === activeRoutine.id ? { ...r, exercises: updater(r.exercises) } : r
      )
    }));
  };

  const addSavedExerciseToActiveRoutine = (savedEx) => {
    const rows = normalizeCatalogDefaultSets(savedEx);
    const summary = summarizeDefaultSetsCounts(rows, savedEx.defaultWeight, savedEx.defaultReps);
    const customSets = rows.map((s) => ({
      type: s.type === 'AQ' ? 'AQ' : 'SV',
      weight: s.weight,
      reps: s.reps,
      rir: s.rir
    }));
    updateActiveRoutineExercises((exercises) => [
      ...exercises,
      createExerciseItem(savedEx.name, savedEx.muscle, summary.defaultWeight, summary.defaultReps, customSets)
    ]);
  };

  const addCustomExerciseToActiveRoutine = () => {
    if (!customExName.trim()) return;
    const nameTrim = customExName.trim();
    const muscleTrim = customExMuscle.trim() || 'Geral';
    const w = Number(customExWeight) || 20;
    const r = Number(customExReps) || 10;

    setState((prev) => {
      const alreadyExists = prev.userExercises.some(
        (u) => u.name.toLowerCase() === nameTrim.toLowerCase()
      );
      const nextUserExercises = alreadyExists
        ? prev.userExercises
        : [
            ...prev.userExercises,
            {
              id: 'uex-' + Date.now() + '-' + randSuffix(6),
              name: nameTrim,
              muscle: muscleTrim,
              defaultWeight: w,
              defaultReps: r
            }
          ];

      return {
        ...prev,
        userExercises: nextUserExercises,
        routines: prev.routines.map((rt) =>
          rt.id === activeRoutine?.id
            ? {
                ...rt,
                exercises: [...rt.exercises, createExerciseItem(nameTrim, muscleTrim, w, r)]
              }
            : rt
        )
      };
    });

    setCustomExName('');
    setCustomExMuscle('');
    setCustomExMuscleCustomMode(false);
    setShowExercisePicker(false);
  };

  const createCompleteWorkoutRoutine = () => {
    if (!newRoutineName.trim()) return;
    const chosenExercises = state.userExercises
      .filter((item) => selectedUserExerciseIds.includes(item.id))
      .map((item) =>
        createExerciseItem(
          item.name,
          item.muscle,
          item.defaultWeight || 20,
          item.defaultReps || 10
        )
      );

    const routine = {
      id: 'routine-' + Date.now(),
      name: newRoutineName.trim(),
      focus: newRoutineFocus.trim() || 'Treino Completo',
      category: normalizeWorkoutRoutineCategory(newRoutineCategory),
      exercises: chosenExercises
    };

    setState((prev) => ({
      ...prev,
      routines: [...prev.routines, routine],
      selectedRoutineId: routine.id
    }));
    setNewRoutineName('');
    setNewRoutineFocus('');
    setNewRoutineCategory('gym');
    setSelectedUserExerciseIds([]);
    setNewRoutineVisibleBankIds([]);
    setShowNewRoutineModal(false);
  };

  const deleteRoutine = (routineId) => {
    setState((prev) => {
      const remaining = prev.routines.filter((r) => r.id !== routineId);
      const nextSelected =
        prev.selectedRoutineId === routineId ? remaining[0]?.id || null : prev.selectedRoutineId;
      return { ...prev, routines: remaining, selectedRoutineId: nextSelected };
    });
    triggerToast('Treino removido');
  };

  const openEditRoutineTemplate = (routine) => {
    if (!routine) return;
    setEditingRoutineTemplateId(routine.id);
    setEditTemplateName(routine.name || '');
    setEditTemplateFocus(routine.focus || '');
    setEditTemplateExercises(
      (Array.isArray(routine.exercises) ? routine.exercises : []).map((ex) => ({
        ...ex,
        sets: (Array.isArray(ex.sets) ? ex.sets : []).map((s) => ({ ...s }))
      }))
    );
    setEditTplNewExName('');
    setEditTplNewExMuscle('');
    setEditTplNewExMuscleCustomMode(false);
    setEditTplCustomMuscleIds({});
    setEditTplNewExWeight('20');
    setEditTplNewExReps('10');
  };

  const closeEditRoutineTemplate = () => {
    setEditingRoutineTemplateId(null);
    setEditTemplateName('');
    setEditTemplateFocus('');
    setEditTemplateExercises([]);
  };

  const moveEditTemplateExercise = (index, direction) => {
    setEditTemplateExercises((prev) => {
      const targetIdx = index + direction;
      if (targetIdx < 0 || targetIdx >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(targetIdx, 0, moved);
      return copy;
    });
  };

  const removeEditTemplateExercise = (exId) => {
    setEditTemplateExercises((prev) => prev.filter((ex) => ex.id !== exId));
  };

  const updateEditTemplateExerciseField = (exId, field, val) => {
    setEditTemplateExercises((prev) =>
      prev.map((ex) => (ex.id === exId ? { ...ex, [field]: val } : ex))
    );
  };

  const updateEditTemplateSetField = (exId, setId, field, val) => {
    setEditTemplateExercises((prev) =>
      prev.map((ex) => {
        if (ex.id !== exId) return ex;
        return {
          ...ex,
          sets: ex.sets.map((s) =>
            s.id === setId ? { ...s, [field]: field === 'type' ? val : Number(val) || 0 } : s
          )
        };
      })
    );
  };

  const addEditTemplateSet = (exId, type = 'SV') => {
    setEditTemplateExercises((prev) =>
      prev.map((ex) => {
        if (ex.id !== exId) return ex;
        const last = ex.sets[ex.sets.length - 1];
        return {
          ...ex,
          sets: [
            ...ex.sets,
            {
              id: 's-' + Date.now() + '-' + randSuffix(6),
              type,
              weight: last ? last.weight : 20,
              reps: last ? last.reps : 10,
              rir: type === 'AQ' ? 3 : 0,
              done: false
            }
          ]
        };
      })
    );
  };

  const removeEditTemplateSet = (exId, setId) => {
    setEditTemplateExercises((prev) =>
      prev.map((ex) => {
        if (ex.id !== exId || ex.sets.length <= 1) return ex;
        return { ...ex, sets: ex.sets.filter((s) => s.id !== setId) };
      })
    );
  };

  const addSavedExerciseToEditTemplate = (savedEx) => {
    if (!savedEx) return;
    setEditTemplateExercises((prev) => [
      ...prev,
      createExerciseItem(
        savedEx.name,
        savedEx.muscle,
        savedEx.defaultWeight || 20,
        savedEx.defaultReps || 10
      )
    ]);
  };

  const addCustomExerciseToEditTemplate = () => {
    const cleanName = (editTplNewExName || '').trim();
    if (!cleanName) {
      triggerToast('Informe o nome do exercício');
      return;
    }
    const cleanMuscle = (editTplNewExMuscle || '').trim() || 'Geral';
    const w = Number(editTplNewExWeight) || 20;
    const r = Number(editTplNewExReps) || 10;

    setState((prev) => {
      const list = Array.isArray(prev.userExercises) ? prev.userExercises : [];
      const exists = list.some(
        (u) => u && String(u.name || '').toLowerCase() === cleanName.toLowerCase()
      );
      if (exists) return prev;
      return {
        ...prev,
        userExercises: [
          ...list,
          {
            id: 'uex-' + Date.now() + '-' + randSuffix(6),
            name: cleanName,
            muscle: cleanMuscle,
            defaultWeight: w,
            defaultReps: r
          }
        ]
      };
    });

    setEditTemplateExercises((prev) => [
      ...prev,
      createExerciseItem(cleanName, cleanMuscle, w, r)
    ]);
    setEditTplNewExName('');
    setEditTplNewExMuscle('');
    setEditTplNewExMuscleCustomMode(false);
    setEditTplNewExMuscle('');
  };

  const saveEditedRoutineTemplate = () => {
    if (!editingRoutineTemplateId) return;
    const cleanName = (editTemplateName || '').trim();
    if (!cleanName) {
      triggerToast('Informe o nome da ficha');
      return;
    }
    const cleanFocus = (editTemplateFocus || '').trim() || 'Treino Completo';
    const sanitizedExercises = (Array.isArray(editTemplateExercises) ? editTemplateExercises : []).map((ex) => ({
      id: ex.id || ('ex-' + Date.now() + '-' + randSuffix(6)),
      name: (ex.name || '').trim() || 'Exercício',
      muscle: (ex.muscle || '').trim() || 'Geral',
      sets: (Array.isArray(ex.sets) ? ex.sets : []).map((s) => ({
        id: s.id || ('s-' + Date.now() + '-' + randSuffix(6)),
        type: s.type === 'AQ' ? 'AQ' : 'SV',
        weight: Number(s.weight) || 0,
        reps: Number(s.reps) || 0,
        rir: clampRirValue(s.rir),
        done: Boolean(s.done)
      }))
    }));

    setState((prev) => ({
      ...prev,
      routines: (Array.isArray(prev.routines) ? prev.routines : []).map((r) =>
        r && r.id === editingRoutineTemplateId
          ? {
              ...r,
              name: cleanName,
              focus: cleanFocus,
              exercises: sanitizedExercises
            }
          : r
      )
    }));

    closeEditRoutineTemplate();
  };

  return { editTplNewExMuscleCustomMode, setEditTplNewExMuscleCustomMode, editTplCustomMuscleIds, setEditTplCustomMuscleIds, showNewRoutineModal, setShowNewRoutineModal, editingRoutineTemplateId, editTemplateName, setEditTemplateName, editTemplateFocus, setEditTemplateFocus, editTemplateExercises, editTplNewExName, setEditTplNewExName, editTplNewExMuscle, setEditTplNewExMuscle, editTplNewExWeight, setEditTplNewExWeight, editTplNewExReps, setEditTplNewExReps, newRoutineName, setNewRoutineName, newRoutineFocus, setNewRoutineFocus, newRoutineCategory, setNewRoutineCategory, selectedUserExerciseIds, setSelectedUserExerciseIds, newRoutineVisibleBankIds, setNewRoutineVisibleBankIds, createExName, setCreateExName, createExMuscle, setCreateExMuscle, createExMuscleCustomMode, setCreateExMuscleCustomMode, createExWeight, setCreateExWeight, createExReps, setCreateExReps, showExercisePicker, setShowExercisePicker, showExerciseManagerModal, setShowExerciseManagerModal, customExName, setCustomExName, customExMuscle, setCustomExMuscle, customExMuscleCustomMode, setCustomExMuscleCustomMode, getAvailableMuscleGroups, customExWeight, setCustomExWeight, customExReps, setCustomExReps, createExWarmup, setCreateExWarmup, createExWorking, setCreateExWorking, createExRir, setCreateExRir, editingSavedExId, editSavedName, setEditSavedName, editSavedMuscle, setEditSavedMuscle, editSavedWeight, setEditSavedWeight, editSavedReps, setEditSavedReps, editSavedWarmup, setEditSavedWarmup, editSavedWorking, setEditSavedWorking, editSavedRir, setEditSavedRir, createExCategory, setCreateExCategory, createExDefaultSets, addCreateDefaultSet, updateCreateDefaultSet, removeCreateDefaultSet, editSavedCategory, setEditSavedCategory, editSavedDefaultSets, addEditDefaultSet, updateEditDefaultSet, removeEditDefaultSet, createSavedExercise, beginEditSavedExercise, cancelEditSavedExercise, saveEditedSavedExercise, deleteSavedExercise, addSavedExerciseToActiveRoutine, addCustomExerciseToActiveRoutine, createCompleteWorkoutRoutine, deleteRoutine, openEditRoutineTemplate, closeEditRoutineTemplate, moveEditTemplateExercise, removeEditTemplateExercise, updateEditTemplateExerciseField, updateEditTemplateSetField, addEditTemplateSet, removeEditTemplateSet, addSavedExerciseToEditTemplate, addCustomExerciseToEditTemplate, saveEditedRoutineTemplate };
}
