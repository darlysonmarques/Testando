// Tema ativo: chave própria no localStorage, separada dos dados do app.
export const THEME_KEY = 'axion_theme';
export const THEME_EVENT = 'axion-theme';
export const DEFAULT_THEME = 'padrao';
export const THEMES = [DEFAULT_THEME, 'dourado'];

export const resolveTheme = (id) => (THEMES.includes(id) ? id : DEFAULT_THEME);

export function loadTheme() {
  try {
    return resolveTheme(localStorage.getItem(THEME_KEY));
  } catch (_) {
    return DEFAULT_THEME;
  }
}

export function applyTheme(id) {
  const theme = resolveTheme(id);
  document.documentElement.setAttribute('data-theme', theme);
  return theme;
}

export function saveTheme(id) {
  const theme = applyTheme(id);
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch (_) { /* sem armazenamento: vale só até fechar o app */ }
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(THEME_EVENT));
  return theme;
}
