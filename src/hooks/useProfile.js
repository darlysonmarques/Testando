import { useState, useEffect } from 'react';
import { clampAge, clampRange, clampWaterGoal, clampCalorieGoal, clampWeightKg, clampHeightCm, calculateAgeFromBirthDate, normalizeProfileGender, formatIsoBirthDateToBr } from '../utils/dates.js';
import { syncWeightReminderNotification } from '../utils/notificationHelpers.js';
import { recalcAutomaticPhaseTargets } from '../utils/nutritionCalc.js';
import { computeCalculatedPhaseTargets, waterGoalForWeight } from '../utils/nutrition.js';
import { CARDIO_FREQUENCY_OPTIONS, WORKOUT_FREQUENCY_OPTIONS, METABOLISM_RATE_OPTIONS, MAX_REST_SEC, MIN_REST_SEC, MAX_REMINDER_MIN, MIN_REMINDER_MIN, CALORIE_PHASES } from '../data/constants.js';

/**
 * Perfil: dados pessoais, metas de água e calorias, fases, lembrete de peso e onboarding.
 */
export function useProfile({ addRestPreset, setState, state, triggerToast }) {
  const [, setAgeDraft] = useState(() => String(state.profile.age));
  const [birthDateTextDraft, setBirthDateTextDraft] = useState(() =>
    state.profile.birthDate ? formatIsoBirthDateToBr(state.profile.birthDate) : ''
  );
  const [heightDraft, setHeightDraft] = useState(() => String(state.profile.height));
  const [weightDraft, setWeightDraft] = useState(() => String(state.profile.weight));
  const [waterGoalDraft, setWaterGoalDraft] = useState(() => String(state.waterGoal));
  const [calorieGoalDraft, setCalorieGoalDraft] = useState(() => String(state.calorieGoal));
  const [customIntervalDraft, setCustomIntervalDraft] = useState(() =>
    String(state.hydrationReminder.intervalMinutes)
  );
  const [customRestSecDraft, setCustomRestSecDraft] = useState('75');

  const [editingPhaseTargets, setEditingPhaseTargets] = useState(false);
  const [showActivityCalibrator, setShowActivityCalibrator] = useState(false);
  const [showMetabolismHelp, setShowMetabolismHelp] = useState(false);
  const [showMacrosHelp, setShowMacrosHelp] = useState(false);
  const [cuttingTargetDraft, setCuttingTargetDraft] = useState(() =>
    String(state.phaseCalorieTargets.cutting)
  );
  const [maintenanceTargetDraft, setMaintenanceTargetDraft] = useState(() =>
    String(state.phaseCalorieTargets.maintenance)
  );
  const [bulkingTargetDraft, setBulkingTargetDraft] = useState(() =>
    String(state.phaseCalorieTargets.bulking)
  );

  const [onboardingStep, setOnboardingStep] = useState(1);
  const [onboardingGender, setOnboardingGender] = useState(() => normalizeProfileGender(state.profile?.gender));
  const [onboardingBirthDate, setOnboardingBirthDate] = useState(
    () => state.profile?.birthDate || ''
  );
  const [onboardingBirthDateText, setOnboardingBirthDateText] = useState(() =>
    state.profile?.birthDate ? formatIsoBirthDateToBr(state.profile.birthDate) : ''
  );
  const [onboardingHeight, setOnboardingHeight] = useState(() => String(state.profile?.height ?? 171));
  const [onboardingAge, setOnboardingAge] = useState(() => String(state.profile?.age ?? 21));
  const [onboardingWeight, setOnboardingWeight] = useState(() => String(state.profile?.weight ?? 68));
  const [onboardingMetabolism, setOnboardingMetabolism] = useState(() => state.metabolismRate || 'normal');
  const [onboardingWorkoutFreq, setOnboardingWorkoutFreq] = useState(() => state.workoutFreq || 'moderate');
  const [onboardingCardioFreq, setOnboardingCardioFreq] = useState(() => state.cardioFreq || 'none');



  useEffect(() => {
    setAgeDraft(String(state.profile.age));
  }, [state.profile.age]);

  useEffect(() => {
    setBirthDateTextDraft(
      state.profile.birthDate ? formatIsoBirthDateToBr(state.profile.birthDate) : ''
    );
  }, [state.profile.birthDate]);

  useEffect(() => {
    setHeightDraft(String(state.profile.height));
  }, [state.profile.height]);

  useEffect(() => {
    setWeightDraft(String(state.profile.weight));
  }, [state.profile.weight]);

  useEffect(() => {
    const wr = state.weightReminder7d || {};
    syncWeightReminderNotification(Boolean(wr.enabled), wr.nextReminderAt);
  }, [state.weightReminder7d?.enabled, state.weightReminder7d?.nextReminderAt]);

  useEffect(() => {
    setWaterGoalDraft(String(state.waterGoal));
  }, [state.waterGoal]);

  useEffect(() => {
    setCalorieGoalDraft(String(state.calorieGoal));
  }, [state.calorieGoal]);

  // Sincroniza rascunhos de Cutting/Manutenção/Bulking apenas quando não está editando no momento
  useEffect(() => {
    if (editingPhaseTargets) return;
    setCuttingTargetDraft(String(state.phaseCalorieTargets.cutting));
    setMaintenanceTargetDraft(String(state.phaseCalorieTargets.maintenance));
    setBulkingTargetDraft(String(state.phaseCalorieTargets.bulking));
  }, [state.phaseCalorieTargets, editingPhaseTargets]);

  useEffect(() => {
    setCustomIntervalDraft(String(state.hydrationReminder.intervalMinutes));
  }, [state.hydrationReminder.intervalMinutes]);

  const saveBirthDate = (rawDateStr) => {
    const clean = String(rawDateStr ?? '').trim();
    if (!clean) {
      setState((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          birthDate: '',
          birthDateUserSet: false,
          age: 0
        }
      }));
      setBirthDateTextDraft('');
      setAgeDraft('0');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) return;
    const computedAge = calculateAgeFromBirthDate(clean, state.profile.age);
    setState((prev) => {
      const nextTargets = recalcAutomaticPhaseTargets(prev, { age: computedAge });
      const activePhase = prev.caloriePhase || 'maintenance';
      return {
        ...prev,
        profile: {
          ...prev.profile,
          birthDate: clean,
          birthDateUserSet: true,
          age: computedAge
        },
        phaseCalorieTargets: nextTargets,
        calorieGoal: nextTargets[activePhase]
      };
    });
    setAgeDraft(String(computedAge));
    setBirthDateTextDraft(formatIsoBirthDateToBr(clean));
  };

  const saveProfileGender = (nextGenderRaw) => {
    const cleanGender = normalizeProfileGender(nextGenderRaw);
    setState((prev) => {
      const nextTargets = recalcAutomaticPhaseTargets(prev, { gender: cleanGender });
      const activePhase = prev.caloriePhase || 'maintenance';
      return {
        ...prev,
        profile: {
          ...prev.profile,
          gender: cleanGender
        },
        phaseCalorieTargets: nextTargets,
        calorieGoal: nextTargets[activePhase]
      };
    });
  };

  const saveHeightDraft = (rawValue) => {
    const trimmed = String(rawValue ?? '').trim();
    if (!trimmed) {
      setHeightDraft(String(state.profile.height));
      return;
    }
    const clamped = clampHeightCm(trimmed, state.profile.height || 170);
    setState((prev) => {
      const nextTargets = recalcAutomaticPhaseTargets(prev, { height: clamped });
      const activePhase = prev.caloriePhase || 'maintenance';
      return {
        ...prev,
        profile: { ...prev.profile, height: clamped },
        phaseCalorieTargets: nextTargets,
        calorieGoal: nextTargets[activePhase]
      };
    });
    setHeightDraft(String(clamped));
  };

  const saveWeightDraft = (rawValue) => {
    const trimmed = String(rawValue ?? '').trim();
    if (!trimmed) {
      setWeightDraft(String(state.profile.weight));
      return;
    }
    const clamped = clampWeightKg(trimmed);
    const nowMs = Date.now();
    setState((prev) => {
      const nextTargets = recalcAutomaticPhaseTargets(prev, { weight: clamped });
      const activePhase = prev.caloriePhase || 'maintenance';
      const wrCur = prev.weightReminder7d || { enabled: false };
      return {
        ...prev,
        profile: { ...prev.profile, weight: clamped },
        waterGoal: waterGoalForWeight(prev.waterGoal, prev.profile.weight, clamped),
        phaseCalorieTargets: nextTargets,
        calorieGoal: nextTargets[activePhase],
        weightReminder7d: {
          ...wrCur,
          lastUpdatedAt: nowMs,
          nextReminderAt: wrCur.enabled ? nowMs + 7 * 86400000 : null
        }
      };
    });
    setWeightDraft(String(clamped));
  };

  const handleToggleWeightReminder7d = async (nextEnabled) => {
    const enabled = Boolean(nextEnabled);
    const nowMs = Date.now();
    const nextReminderAt = enabled ? nowMs + 7 * 86400000 : null;
    setState((prev) => {
      const cur = prev.weightReminder7d || {};
      return {
        ...prev,
        weightReminder7d: {
          ...cur,
          enabled,
          lastUpdatedAt: enabled ? (cur.lastUpdatedAt || nowMs) : cur.lastUpdatedAt || null,
          nextReminderAt
        }
      };
    });
    await syncWeightReminderNotification(enabled, nextReminderAt);
    triggerToast(
      enabled
        ? 'Notificação semanal de peso ativada (a cada 7 dias)'
        : 'Notificação semanal de peso desativada'
    );
  };

  const updateActivityAndMetabolism = ({ workoutFreq, cardioFreq, metabolismRate }) => {
    setState((prev) => {
      const nextWf = workoutFreq ?? prev.workoutFreq;
      const nextCf = cardioFreq ?? prev.cardioFreq;
      const nextMr = metabolismRate ?? prev.metabolismRate;
      const nextTargets = recalcAutomaticPhaseTargets(prev, {
        workoutFreq: nextWf,
        cardioFreq: nextCf,
        metabolismRate: nextMr
      });
      const activePhase = prev.caloriePhase || 'maintenance';
      return {
        ...prev,
        workoutFreq: nextWf,
        cardioFreq: nextCf,
        metabolismRate: nextMr,
        phaseCalorieTargets: nextTargets,
        calorieGoal: nextTargets[activePhase]
      };
    });
  };

  const resetPhaseOverridesToFormula = () => {
    setState((prev) => {
      const auto = computeCalculatedPhaseTargets({
        weightKg: prev.profile.weight,
        heightCm: prev.profile.height,
        age: prev.profile.age,
        gender: prev.profile.gender || 'male',
        workoutFreq: prev.workoutFreq,
        cardioFreq: prev.cardioFreq,
        metabolismRate: prev.metabolismRate
      });
      const activePhase = prev.caloriePhase || 'maintenance';
      return {
        ...prev,
        phaseCalorieTargets: auto,
        customPhaseOverrides: { cutting: false, maintenance: false, bulking: false },
        calorieGoal: auto[activePhase]
      };
    });
  };

  const openPhaseEditor = () => {
    setCuttingTargetDraft(String(state.phaseCalorieTargets.cutting));
    setMaintenanceTargetDraft(String(state.phaseCalorieTargets.maintenance));
    setBulkingTargetDraft(String(state.phaseCalorieTargets.bulking));
    setEditingPhaseTargets(true);
  };

  const saveCustomPhaseTargetsDrafts = () => {
    const parseDraft = (draft, fallback) => {
      const t = String(draft ?? '').trim();
      if (!t) return fallback;
      return clampCalorieGoal(t);
    };

    setState((prev) => {
      const nextCutting = parseDraft(cuttingTargetDraft, prev.phaseCalorieTargets.cutting);
      const nextMaint = parseDraft(maintenanceTargetDraft, prev.phaseCalorieTargets.maintenance);
      const nextBulk = parseDraft(bulkingTargetDraft, prev.phaseCalorieTargets.bulking);

      const nextTargets = {
        cutting: nextCutting,
        maintenance: nextMaint,
        bulking: nextBulk
      };
      const nextOverrides = {
        cutting:
          prev.customPhaseOverrides.cutting || nextCutting !== prev.phaseCalorieTargets.cutting,
        maintenance:
          prev.customPhaseOverrides.maintenance ||
          nextMaint !== prev.phaseCalorieTargets.maintenance,
        bulking:
          prev.customPhaseOverrides.bulking || nextBulk !== prev.phaseCalorieTargets.bulking
      };
      const activePhase = prev.caloriePhase || 'maintenance';
      return {
        ...prev,
        phaseCalorieTargets: nextTargets,
        customPhaseOverrides: nextOverrides,
        calorieGoal: nextTargets[activePhase]
      };
    });

    setEditingPhaseTargets(false);
  };

  const saveWaterGoalDraft = (rawValue) => {
    const trimmed = String(rawValue ?? '').trim();
    if (!trimmed) {
      setWaterGoalDraft(String(state.waterGoal));
      return;
    }
    const clamped = clampWaterGoal(trimmed);
    setState((prev) => ({ ...prev, waterGoal: clamped }));
    setWaterGoalDraft(String(clamped));
  };

  const saveCalorieGoalDraft = (rawValue) => {
    const trimmed = String(rawValue ?? '').trim();
    if (!trimmed) {
      setCalorieGoalDraft(String(state.calorieGoal));
      return;
    }
    const clamped = clampCalorieGoal(trimmed);
    setState((prev) => ({
      ...prev,
      calorieGoal: clamped,
      phaseCalorieTargets: {
        ...prev.phaseCalorieTargets,
        [prev.caloriePhase || 'maintenance']: clamped
      },
      customPhaseOverrides: {
        ...prev.customPhaseOverrides,
        [prev.caloriePhase || 'maintenance']: true
      }
    }));
    setCalorieGoalDraft(String(clamped));
  };

  const selectCaloriePhase = (phaseId) => {
    const phase = CALORIE_PHASES.find((p) => p.id === phaseId) || CALORIE_PHASES[1];
    const targetKcal = clampCalorieGoal(state.phaseCalorieTargets[phase.id]);
    setState((prev) => ({
      ...prev,
      caloriePhase: phase.id,
      calorieGoal: targetKcal
    }));
    setCalorieGoalDraft(String(targetKcal));
  };

  const saveCustomIntervalDraft = (rawValue) => {
    const trimmed = String(rawValue ?? '').trim();
    if (!trimmed) {
      setCustomIntervalDraft(String(state.hydrationReminder.intervalMinutes));
      return;
    }
    const parsed = Math.round(parseFloat(trimmed.replace(',', '.')));
    const clamped = clampRange(parsed, MIN_REMINDER_MIN, MAX_REMINDER_MIN, MIN_REMINDER_MIN);
    setState((prev) => ({
      ...prev,
      hydrationReminder: {
        ...prev.hydrationReminder,
        intervalMinutes: clamped
      }
    }));
    setCustomIntervalDraft(String(clamped));
  };

  const saveCustomRestDraft = (rawValue) => {
    const trimmed = String(rawValue ?? '').trim();
    if (!trimmed) return;
    const parsed = Math.round(parseFloat(trimmed.replace(',', '.')));
    const clamped = clampRange(parsed, MIN_REST_SEC, MAX_REST_SEC, MIN_REST_SEC);
    setCustomRestSecDraft(String(clamped));
    addRestPreset(clamped);
  };

  const handleSkipOnboarding = () => {
    setState((prev) => ({
      ...prev,
      onboardingCompleted: true
    }));
  };

  const handleCompleteOnboarding = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const cleanWeight = clampWeightKg(parseFloat(String(onboardingWeight || '').replace(',', '.')), 68);
    const cleanHeight = clampHeightCm(parseFloat(String(onboardingHeight || '').replace(',', '.')), 171);
    const cleanGender = normalizeProfileGender(onboardingGender);
    const rawOnbBd = String(onboardingBirthDate || '').trim();
    const cleanBirthDate = /^\d{4}-\d{2}-\d{2}$/.test(rawOnbBd) ? rawOnbBd : '';
    const cleanAge = cleanBirthDate
      ? calculateAgeFromBirthDate(cleanBirthDate, onboardingAge)
      : clampAge(onboardingAge);
    const metabId = METABOLISM_RATE_OPTIONS.some((o) => o.id === onboardingMetabolism)
      ? onboardingMetabolism
      : 'normal';
    const workoutId = WORKOUT_FREQUENCY_OPTIONS.some((o) => o.id === onboardingWorkoutFreq)
      ? onboardingWorkoutFreq
      : 'moderate';
    const cardioId = CARDIO_FREQUENCY_OPTIONS.some((o) => o.id === onboardingCardioFreq)
      ? onboardingCardioFreq
      : 'none';

    const calculatedTargets = computeCalculatedPhaseTargets({
      weightKg: cleanWeight,
      heightCm: cleanHeight,
      age: cleanAge,
      gender: cleanGender,
      workoutFreq: workoutId,
      cardioFreq: cardioId,
      metabolismRate: metabId
    });

    const activePhase = state.caloriePhase && calculatedTargets[state.caloriePhase]
      ? state.caloriePhase
      : 'maintenance';

    setState((prev) => ({
      ...prev,
      onboardingCompleted: true,
      waterGoal: waterGoalForWeight(prev.waterGoal, prev.profile.weight, cleanWeight),
      metabolismRate: metabId,
      workoutFreq: workoutId,
      cardioFreq: cardioId,
      phaseCalorieTargets: calculatedTargets,
      calorieGoal: calculatedTargets[activePhase],
      customPhaseOverrides: {
        cutting: false,
        maintenance: false,
        bulking: false
      },
      profile: {
        ...prev.profile,
        gender: cleanGender,
        birthDate: cleanBirthDate,
        birthDateUserSet: Boolean(cleanBirthDate),
        weight: cleanWeight,
        height: cleanHeight,
        age: cleanAge
      }
    }));
  };

  return {
    birthDateTextDraft,
    setBirthDateTextDraft,
    heightDraft,
    setHeightDraft,
    weightDraft,
    setWeightDraft,
    waterGoalDraft,
    setWaterGoalDraft,
    calorieGoalDraft,
    setCalorieGoalDraft,
    customIntervalDraft,
    setCustomIntervalDraft,
    customRestSecDraft,
    setCustomRestSecDraft,
    editingPhaseTargets,
    setEditingPhaseTargets,
    showActivityCalibrator,
    setShowActivityCalibrator,
    showMetabolismHelp,
    setShowMetabolismHelp,
    showMacrosHelp,
    setShowMacrosHelp,
    cuttingTargetDraft,
    setCuttingTargetDraft,
    maintenanceTargetDraft,
    setMaintenanceTargetDraft,
    bulkingTargetDraft,
    setBulkingTargetDraft,
    onboardingStep,
    setOnboardingStep,
    onboardingGender,
    setOnboardingGender,
    onboardingBirthDate,
    setOnboardingBirthDate,
    onboardingBirthDateText,
    setOnboardingBirthDateText,
    onboardingHeight,
    setOnboardingHeight,
    onboardingAge,
    setOnboardingAge,
    onboardingWeight,
    setOnboardingWeight,
    onboardingMetabolism,
    setOnboardingMetabolism,
    onboardingWorkoutFreq,
    setOnboardingWorkoutFreq,
    onboardingCardioFreq,
    setOnboardingCardioFreq,
    saveBirthDate,
    saveProfileGender,
    saveHeightDraft,
    saveWeightDraft,
    handleToggleWeightReminder7d,
    updateActivityAndMetabolism,
    resetPhaseOverridesToFormula,
    openPhaseEditor,
    saveCustomPhaseTargetsDrafts,
    saveWaterGoalDraft,
    saveCalorieGoalDraft,
    selectCaloriePhase,
    saveCustomIntervalDraft,
    saveCustomRestDraft,
    handleSkipOnboarding,
    handleCompleteOnboarding
  };
}
