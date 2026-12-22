/**
 * Início automático vindo da tela do alarme. O destino chega como "workout:<id da rotina>" ou "workout:cardio".
 */
export const workoutKeyFromTarget = (target) => {
  const text = String(target || '');
  return text.startsWith('workout:') ? text.slice('workout:'.length) : null;
};

export function startFromAlarm(key, { state, activeSession, setActiveSession, setState, setWorkoutSubTab, startActiveWorkoutSession, triggerToast }) {
  if (key === 'cardio') {
    setWorkoutSubTab('cardio');
    // Um treino aberto em tela cheia cobriria a aba de cárdio.
    if (activeSession) setActiveSession((prev) => (prev ? { ...prev, minimized: true } : null));
    if (state.activeCardioSession?.active) return;
    const templates = Array.isArray(state.cardioTemplates) ? state.cardioTemplates : [];
    if (templates.length !== 1) {
      triggerToast(templates.length ? 'Escolha um template para iniciar o cárdio' : 'Escolha o cárdio para iniciar');
      return;
    }
    const tpl = templates[0];
    setState((prev) => ({
      ...prev,
      activeCardioSession: {
        active: true,
        modality: tpl.modality,
        intensity: tpl.intensity,
        distanceKm: Number(tpl.distanceKm) || 0,
        targetMinutes: Number(tpl.durationMin) || 0,
        startedAt: Date.now(),
        ignoredStepsDuringSession: 0
      }
    }));
    triggerToast(`${tpl.modality} iniciado • Passos pausados`);
    return;
  }

  setWorkoutSubTab('workout');
  // Nunca substitui um treino em andamento, para não perder séries já marcadas.
  if (activeSession) {
    setActiveSession((prev) => (prev ? { ...prev, minimized: false } : null));
    if (activeSession.routineId !== key) triggerToast('Já existe um treino em andamento');
    return;
  }
  const routine = (Array.isArray(state.routines) ? state.routines : []).find((r) => r.id === key);
  if (!routine) {
    triggerToast('Treino do alarme não encontrado');
    return;
  }
  setState((prev) => ({ ...prev, selectedRoutineId: routine.id }));
  startActiveWorkoutSession(routine);
}
