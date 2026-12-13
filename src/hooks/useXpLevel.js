

/**
 * Nível e progresso de XP a partir do XP total (500 XP por nível).
 */
export function useXpLevel({ state }) {
  const level = Math.floor(state.xp / 500) + 1;

  const xpInCurrentLevel = state.xp % 500;

  const levelProgress = Math.min(100, (xpInCurrentLevel / 500) * 100);

  return { level, xpInCurrentLevel, levelProgress };
}
