import { splitMuscles } from '../utils/muscles.js';
import { holdConfig, syncHoldConfig, withHoldConfig, changeSetType, modelForNewSet, finishNewSet, isoFields, baseForNewSet } from '../utils/isometry.js';
import { useState } from 'react';
import { randSuffix } from '../ids.js';
import { buildDefaultSetsFromConfig, buildSetsFromSavedExercise, createExerciseItem, legacyCountsFromSetTypes, normalizeSetTypes, normalizeWorkoutRoutineCategory } from '../utils/workout.js';
import { clampRirValue } from '../utils/sanitizers.js';
import { DEFAULT_MUSCLE_GROUPS } from '../utils/cardioHelpers.js';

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
    const addOne = (raw) => {
      const clean = String(raw || '').trim().replace(/\s+/g, ' ');
      if (!clean) return;
      const lower = clean.toLowerCase();
      if (lower === 'corpo todo' || lower === 'geral' || lower === 'personalizar') return;
      if (seen.has(lower)) return;
      seen.add(lower);
      result.push(clean);
    };
    const addGroup = (raw) => splitMuscles(raw).forEach(addOne);
    (Array.isArray(state.userExercises) ? state.userExercises : []).forEach((u) => addGroup(u?.muscle));
    (Array.isArray(state.routines) ? state.routines : []).forEach((r) => {
      (Array.isArray(r?.exercises) ? r.exercises : []).forEach((ex) => addGroup(ex?.muscle));
    });
    DEFAULT_MUSCLE_GROUPS.forEach(addGroup);
    return result;
  };

  const [customExWeight, setCustomExWeight] = useState(20);

  const [customExReps, setCustomExReps] = useState(10);

  const [createExWarmup, setCreateExWarmup] = useState(1);

  const [createExWorking, setCreateExWorking] = useState(1);

  const [createExRir, setCreateExRir] = useState(0);

  const [editingSavedExId, setEditingSavedExId] = useState(null);

  const [editSavedName, setEditSavedName] = useState('');

  const [editSavedMuscle, setEditSavedMuscle] = useState('');

  const [editSavedWeight, setEditSavedWeight] = useState(20);

  const [editSavedReps, setEditSavedReps] = useState(10);

  const [editSavedWarmup, setEditSavedWarmup] = useState(1);

  const [editSavedWorking, setEditSavedWorking] = useState(1);

  const [editSavedRir, setEditSavedRir] = useState(0);

  // `extra` vem do catálogo: { category: 'gym' | 'calisthenics', setTypes: ['AQ','SV','F',...] }
  const createSavedExercise = (extra = {}) => {
    if (!createExName.trim()) return;
    const w = Number(createExWeight) || 0;
    const r = Number(createExReps) || 10;
    const rir = Math.max(0, Math.min(5, Number(createExRir) || 0));
    const setTypes = normalizeSetTypes(extra.setTypes);
    const legacy = setTypes.length
      ? legacyCountsFromSetTypes(setTypes)
      : {
          defaultWarmupSets: Math.max(0, Math.min(6, Number(createExWarmup) || 0)),
          defaultWorkingSets: Math.max(1, Math.min(10, Number(createExWorking) || 1))
        };
    const newEx = {
      id: 'uex-' + Date.now() + '-' + randSuffix(6),
      name: createExName.trim(),
      muscle: createExMuscle.trim() || 'Geral',
      category: extra.category === 'calisthenics' ? 'calisthenics' : 'gym',
      defaultWeight: w,
      defaultReps: r,
      ...legacy,
      ...(setTypes.length ? { defaultSets: setTypes } : {}),
      defaultRir: rir
    };
    setState((prev) => ({ ...prev, userExercises: [...prev.userExercises, newEx] }));
    setSelectedUserExerciseIds((prev) => [...prev, newEx.id]);
    setNewRoutineVisibleBankIds((prev) => (prev.includes(newEx.id) ? prev : [...prev, newEx.id]));
    setCreateExName('');
    setCreateExMuscle('');
    setCreateExMuscleCustomMode(false);
    triggerToast('Exercício adicionado ao catálogo', { notify: false });
  };

  const beginEditSavedExercise = (ex) => {
    if (!ex) return;
    setEditingSavedExId(ex.id);
    setEditSavedName(ex.name || '');
    setEditSavedMuscle(ex.muscle || 'Geral');
    setEditSavedWeight(Number(ex.defaultWeight) || 20);
    setEditSavedReps(Number(ex.defaultReps) || 10);
    setEditSavedWarmup(ex.defaultWarmupSets !== undefined ? Number(ex.defaultWarmupSets) : 1);
    setEditSavedWorking(ex.defaultWorkingSets !== undefined ? Number(ex.defaultWorkingSets) : 1);
    setEditSavedRir(ex.defaultRir !== undefined ? Number(ex.defaultRir) : 0);
  };

  const cancelEditSavedExercise = () => {
    setEditingSavedExId(null);
  };

  const saveEditedSavedExercise = (exId, extra = {}) => {
    const cleanName = String(editSavedName || '').trim();
    if (!cleanName) {
      triggerToast('Informe o nome do exercício');
      return;
    }
    const cleanMuscle = String(editSavedMuscle || '').trim() || 'Geral';
    const w = Number(editSavedWeight) || 0;
    const r = Number(editSavedReps) || 10;
    const rir = Math.max(0, Math.min(5, Number(editSavedRir) || 0));
    const setTypes = normalizeSetTypes(extra.setTypes);
    const legacy = setTypes.length
      ? legacyCountsFromSetTypes(setTypes)
      : {
          defaultWarmupSets: Math.max(0, Math.min(6, Number(editSavedWarmup) || 0)),
          defaultWorkingSets: Math.max(1, Math.min(10, Number(editSavedWorking) || 1))
        };

    setState((prev) => ({
      ...prev,
      userExercises: prev.userExercises.map((u) =>
        u.id === exId
          ? {
              ...u,
              name: cleanName,
              muscle: cleanMuscle,
              category: extra.category === 'calisthenics' ? 'calisthenics' : extra.category === 'gym' ? 'gym' : u.category || 'gym',
              defaultWeight: w,
              defaultReps: r,
              ...legacy,
              ...(setTypes.length ? { defaultSets: setTypes } : {}),
              defaultRir: rir
            }
          : u
      )
    }));
    setEditingSavedExId(null);
    triggerToast('Exercício atualizado', { notify: false });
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
    const w = Number(savedEx.defaultWeight) || 20;
    const r = Number(savedEx.defaultReps) || 10;
    const customSets = buildSetsFromSavedExercise(savedEx);
    updateActiveRoutineExercises((exercises) => [
      ...exercises,
      withHoldConfig(createExerciseItem(savedEx.name, savedEx.muscle, w, r, customSets), savedEx)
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
      const aq = Math.max(0, Math.min(6, Number(createExWarmup) || 0));
      const sv = Math.max(1, Math.min(10, Number(createExWorking) || 1));
      const rir = Math.max(0, Math.min(5, Number(createExRir) || 0));
      const nextUserExercises = alreadyExists
        ? prev.userExercises
        : [
            ...prev.userExercises,
            {
              id: 'uex-' + Date.now() + '-' + randSuffix(6),
              name: nameTrim,
              muscle: muscleTrim,
              defaultWeight: w,
              defaultReps: r,
              defaultWarmupSets: aq,
              defaultWorkingSets: sv,
              defaultRir: rir
            }
          ];
      const customSets = buildDefaultSetsFromConfig(w, r, aq, sv, rir);

      return {
        ...prev,
        userExercises: nextUserExercises,
        routines: prev.routines.map((rt) =>
          rt.id === activeRoutine?.id
            ? {
                ...rt,
                exercises: [...rt.exercises, createExerciseItem(nameTrim, muscleTrim, w, r, customSets)]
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
      .map((item) => {
        const w = Number(item.defaultWeight) || 20;
        const r = Number(item.defaultReps) || 10;
        return withHoldConfig(createExerciseItem(
          item.name,
          item.muscle,
          w,
          r,
          buildSetsFromSavedExercise(item)
        ), item);
      });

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
        // SV com RIR 0 já aparece como F no treino; o editor mostra igual.
        sets: (Array.isArray(ex.sets) ? ex.sets : []).map((s) => ({
          ...s,
          type: s.type !== 'AQ' && s.type !== 'IS' && Number(s.rir) === 0 ? 'F' : s.type
        }))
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
            s.id !== setId ? s : field === 'type' ? changeSetType(s, val) : { ...s, [field]: Number(val) || 0 }
          )
        };
      })
    );
  };

  const addEditTemplateSet = (exId, type = 'SV') => {
    setEditTemplateExercises((prev) =>
      prev.map((ex) => {
        if (ex.id !== exId) return ex;
        const last = modelForNewSet(ex.sets, type);
        return {
          ...ex,
          sets: [
            ...ex.sets,
            finishNewSet({
              id: 's-' + Date.now() + '-' + randSuffix(6),
              type,
              weight: last ? last.weight : 20,
              reps: last ? last.reps : 10,
              ...(last ? isoFields(last) : {}),
              rir: type === 'AQ' ? 3 : type === 'F' ? 0 : 2,
              done: false
            }, last, ex)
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
    const w = Number(savedEx.defaultWeight) || 20;
    const r = Number(savedEx.defaultReps) || 10;
    setEditTemplateExercises((prev) => [
      ...prev,
      withHoldConfig(createExerciseItem(
        savedEx.name,
        savedEx.muscle,
        w,
        r,
        buildSetsFromSavedExercise(savedEx)
      ), savedEx)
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
    const sanitizedExercises = (Array.isArray(editTemplateExercises) ? editTemplateExercises : []).map((ex, exIndex, all) => ({
      id: ex.id || ('ex-' + Date.now() + '-' + randSuffix(6)),
      name: (ex.name || '').trim() || 'Exercício',
      muscle: (ex.muscle || '').trim() || 'Geral',
      sets: (Array.isArray(ex.sets) ? ex.sets : []).map((s) => ({
        id: s.id || ('s-' + Date.now() + '-' + randSuffix(6)),
        type: s.type === 'AQ' || s.type === 'F' || s.type === 'IS' ? s.type : 'SV',
        weight: Number(s.weight) || 0,
        reps: Number(s.reps) || 0,
        rir: s.type === 'F' ? 0 : clampRirValue(s.rir),
        done: Boolean(s.done),
        ...isoFields(s),
        ...(s.restSeconds ? { restSeconds: s.restSeconds } : {})
      })),
      ...holdConfig(ex),
      ...(ex.restSeconds ? { restSeconds: ex.restSeconds } : {}),
      // Bi-set/superset: o último nunca fica ligado, para não unir um exercício novo sem querer.
      ...(ex.linkNext && exIndex < all.length - 1 ? { linkNext: true } : {})
    }));

    setState((prev) => ({
      ...prev,
      userExercises: syncHoldConfig(prev.userExercises, sanitizedExercises),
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

  return { editTplNewExMuscleCustomMode, setEditTplNewExMuscleCustomMode, editTplCustomMuscleIds, setEditTplCustomMuscleIds, showNewRoutineModal, setShowNewRoutineModal, editingRoutineTemplateId, editTemplateName, setEditTemplateName, editTemplateFocus, setEditTemplateFocus, editTemplateExercises, editTplNewExName, setEditTplNewExName, editTplNewExMuscle, setEditTplNewExMuscle, editTplNewExWeight, setEditTplNewExWeight, editTplNewExReps, setEditTplNewExReps, newRoutineName, setNewRoutineName, newRoutineFocus, setNewRoutineFocus, newRoutineCategory, setNewRoutineCategory, selectedUserExerciseIds, setSelectedUserExerciseIds, newRoutineVisibleBankIds, setNewRoutineVisibleBankIds, createExName, setCreateExName, createExMuscle, setCreateExMuscle, createExMuscleCustomMode, setCreateExMuscleCustomMode, createExWeight, setCreateExWeight, createExReps, setCreateExReps, showExercisePicker, setShowExercisePicker, showExerciseManagerModal, setShowExerciseManagerModal, customExName, setCustomExName, customExMuscle, setCustomExMuscle, customExMuscleCustomMode, setCustomExMuscleCustomMode, getAvailableMuscleGroups, customExWeight, setCustomExWeight, customExReps, setCustomExReps, createExWarmup, setCreateExWarmup, createExWorking, setCreateExWorking, createExRir, setCreateExRir, editingSavedExId, editSavedName, setEditSavedName, editSavedMuscle, setEditSavedMuscle, editSavedWeight, setEditSavedWeight, editSavedReps, setEditSavedReps, editSavedWarmup, setEditSavedWarmup, editSavedWorking, setEditSavedWorking, editSavedRir, setEditSavedRir, createSavedExercise, beginEditSavedExercise, cancelEditSavedExercise, saveEditedSavedExercise, deleteSavedExercise, addSavedExerciseToActiveRoutine, addCustomExerciseToActiveRoutine, createCompleteWorkoutRoutine, deleteRoutine, openEditRoutineTemplate, closeEditRoutineTemplate, moveEditTemplateExercise, removeEditTemplateExercise, updateEditTemplateExerciseField, updateEditTemplateSetField, addEditTemplateSet, removeEditTemplateSet, addSavedExerciseToEditTemplate, addCustomExerciseToEditTemplate, saveEditedRoutineTemplate };
}
