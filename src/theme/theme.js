// Tema ativo: chave própria no localStorage, separada dos dados do app.
export const THEME_KEY = 'axion_theme';
export const DEFAULT_THEME = 'padrao';
export const THEMES = [DEFAULT_THEME];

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
