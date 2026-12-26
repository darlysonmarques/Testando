// Tema ativo: chave própria no localStorage, separada dos dados do app.
export const THEME_KEY = 'axion_theme';
export const THEME_EVENT = 'axion-theme';
export const DEFAULT_THEME = 'padrao';
export const THEMES = [DEFAULT_THEME, 'dourado', 'crimson', 'claro'];

// Cor de destaque de cada tema temático. O padrão não tem: mantém as cores originais.
export const ACENTOS = { dourado: '#E2A646', crimson: '#F5101F' };
export const acentoDoTema = (id) => ACENTOS[id] || null;

export const resolveTheme = (id) => (THEMES.includes(id) ? id : DEFAULT_THEME);

export function loadTheme() {
  try {
    return resolveTheme(localStorage.getItem(THEME_KEY));
  } catch (_) {
    return DEFAULT_THEME;
  }
}

// Ao trocar de tema, desliga as transições por um instante: sem isso, cada elemento com `transition`
// anima a cor do tema antigo para o novo (~150 ms), e dá a sensação de delay (verde sumindo, dourado entrando).
let unfreezeTimer = 0;
function freezeTransitions() {
  const root = document.documentElement;
  root.classList.add('apx-theme-switching');
  if (typeof window.cancelAnimationFrame === 'function') window.cancelAnimationFrame(unfreezeTimer);
  // Dois frames: garante que o React já aplicou as classes novas (ex.: botão selecionado) antes de religar.
  unfreezeTimer = window.requestAnimationFrame(() => {
    unfreezeTimer = window.requestAnimationFrame(() => root.classList.remove('apx-theme-switching'));
  });
}

export function applyTheme(id) {
  const theme = resolveTheme(id);
  const root = document.documentElement;
  if (root.getAttribute('data-theme') !== theme) freezeTransitions();
  root.setAttribute('data-theme', theme);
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
