// Dias da semana (0 = domingo ... 6 = sábado). days ausente = todos os dias (padrão antigo).
export const isTrainingDay = (days, dow) => !Array.isArray(days) || days.includes(dow);

// Treino e cárdio programados para cada dia da semana, para o widget seguir sozinho após a meia-noite.
export const buildWidgetWeek = (routines, selectedId, cardioDays) => {
  const list = Array.isArray(routines) ? routines : [];
  return Array.from({ length: 7 }, (_, dow) => {
    const today = list
      .filter((r) => r && isTrainingDay(r.days, dow))
      .sort((a, b) => (b.id === selectedId) - (a.id === selectedId));
    const cardio = Array.isArray(cardioDays) && cardioDays.includes(dow);
    const names = today.map((r) => r.name).concat(cardio ? ['Cárdio'] : []);
    const count = today.length === 1 ? (today[0].exercises?.length || 0) : 0;
    const info = today.length > 1 ? today.length + ' treinos' : today.length === 1 ? count + (count === 1 ? ' exercício' : ' exercícios') : 'Cárdio';
    return { n: names.join(' + '), i: info, r: list.length > 0 && names.length === 0 };
  });
};
