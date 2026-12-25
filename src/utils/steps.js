// Regras de passos: o contador nativo é a fonte; o app só acrescenta o que foi digitado à mão.

/** Apaga uma única vez os registros inflados de 21 e 22/12/2026. */
export function cleanupInflatedSteps(saved) {
  if (!saved || saved.stepsCleanupV1) return saved;
  const history = { ...(saved.stepsHistory || {}) };
  delete history['2026-12-21'];
  delete history['2026-12-22'];
  const bad = saved.lastStepDate === '2026-12-21' || saved.lastStepDate === '2026-12-22';
  return { ...saved, stepsHistory: history, steps: bad ? 0 : saved.steps, stepsCleanupV1: true };
}

export function applyNativeSteps(prev, snap, todayKey, onGoal) {
  if (snap.nativeDateKey !== todayKey) return prev;
  const manual = prev.stepsManual || {};
  const health = prev.stepsHealth || {};
  const native = snap.nativeHistory || {};
  const history = { ...(prev.stepsHistory || {}) };
  let changed = false;

  // Dias anteriores: completa com o que o serviço contou com o app fechado.
  Object.entries(native).forEach(([day, value]) => {
    if (day === todayKey) return;
    const total = Math.max(0, Math.max(Math.round(Number(value) || 0), Number(health[day]) || 0) + (Number(manual[day]) || 0));
    if (total > (Number(history[day]) || 0)) {
      history[day] = total;
      changed = true;
    }
  });
  const sameDay = prev.lastStepDate === todayKey;
  if (!sameDay && prev.lastStepDate && Number(prev.steps) > (Number(history[prev.lastStepDate]) || 0)) {
    history[prev.lastStepDate] = Number(prev.steps);
    changed = true;
  }

  const before = sameDay ? Number(prev.steps) || 0 : 0;
  const steps = Math.max(0, Math.max(Math.round(snap.nativeTodaySteps), Number(health[todayKey]) || 0) + (Number(manual[todayKey]) || 0));
  if ((Number(history[todayKey]) || 0) !== steps) {
    history[todayKey] = steps;
    changed = true;
  }

  const cardio = prev.activeCardioSession;
  const ignored = Number(snap.ignoredSteps) || 0;
  const cardioChanged = Boolean(cardio?.active) && (Number(cardio.ignoredStepsDuringSession) || 0) !== ignored;

  if (!changed && !cardioChanged && sameDay && before === steps && prev.sensorActive) return prev;
  if (before < prev.stepsGoal && steps >= prev.stepsGoal) onGoal();
  return {
    ...prev,
    steps,
    lastStepDate: todayKey,
    sensorActive: true,
    stepsHistory: history,
    activeCardioSession: cardioChanged ? { ...cardio, ignoredStepsDuringSession: ignored } : cardio
  };
}
