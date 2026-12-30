import { ECO_EVENT, isEcoActive } from '../utils/ecoMode.js';

// Tema ativo: chave própria no localStorage, separada dos dados do app.
export const THEME_KEY = 'axion_theme';
export const THEME_EVENT = 'axion-theme';
export const DEFAULT_THEME = 'padrao';
export const THEMES = [DEFAULT_THEME, 'dourado', 'crimson', 'claro'];

// Cor de destaque de cada tema temático. O padrão não tem: mantém as cores originais.
export const ACENTOS = { dourado: '#E2A646', crimson: '#F5101F' };
export const acentoDoTema = (id) => ACENTOS[id] || null;

export const resolveTheme = (id) => (THEMES.includes(id) ? id : DEFAULT_THEME);

// Automático: cada período vale do seu início até o começo do próximo (o último vira a noite).
export const AUTO_KEY = 'axion_theme_auto';
const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;
const minutos = (h) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3));
// Só contam os períodos com horário e tema; o automático começa a valer com pelo menos dois.
export const completos = (periodos) => periodos.filter((p) => p.inicio && p.tema);

export function temaNoHorario(periodos, agora) {
  const lista = [...periodos].sort((a, b) => minutos(a.inicio) - minutos(b.inicio));
  const passados = lista.filter((p) => minutos(p.inicio) <= agora);
  return resolveTheme((passados.pop() || lista[lista.length - 1])?.tema);
}

export function loadAuto() {
  try {
    const cfg = JSON.parse(localStorage.getItem(AUTO_KEY));
    const usados = new Set();
    const periodos = (cfg?.periodos || []).map((p) => {
      // Um horário só pode ter um tema: repetido volta em branco.
      const inicio = HORA.test(p?.inicio) && !usados.has(p.inicio) ? p.inicio : '';
      usados.add(inicio);
      return { inicio, tema: THEMES.includes(p?.tema) ? p.tema : '' };
    });
    return { ativo: Boolean(cfg?.ativo), periodos };
  } catch (_) {
    return { ativo: false, periodos: [] };
  }
}

// Tema tocado à mão (também define o ícone do app).
export function loadManualTheme() {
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

// Tema escolhido para agora (o que os Temas mostram marcado).
export function loadTheme() {
  const auto = loadAuto();
  const periodos = completos(auto.periodos);
  if (!auto.ativo || periodos.length < 2) return loadManualTheme();
  const d = new Date();
  return temaNoHorario(periodos, d.getHours() * 60 + d.getMinutes());
}

// O que vai para a tela: a economia usa a base escura sem apagar a escolha.
export const temaNaTela = (id = loadTheme()) => (isEcoActive() ? DEFAULT_THEME : resolveTheme(id));

const avisar = () => { if (typeof window !== 'undefined') window.dispatchEvent(new Event(THEME_EVENT)); };

export function saveAuto(cfg) {
  try {
    localStorage.setItem(AUTO_KEY, JSON.stringify(cfg));
  } catch (_) { /* sem armazenamento */ }
  applyTheme(loadTheme());
  avisar();
  return loadAuto();
}

// Troca sozinho na virada do período, também ao voltar para o app.
export function initAutoTheme() {
  const conferir = () => {
    const tema = loadTheme();
    if (document.documentElement.getAttribute('data-theme') === temaNaTela(tema)) return;
    applyTheme(tema);
    avisar();
  };
  setInterval(conferir, 15000);
  // Entrar ou sair da economia troca o tema na hora, mesmo que o nome não mude.
  window.addEventListener(ECO_EVENT, () => { applyTheme(loadTheme()); avisar(); });
  document.addEventListener('visibilitychange', conferir);
}

export function applyTheme(id) {
  const theme = temaNaTela(id);
  const root = document.documentElement;
  if (root.getAttribute('data-theme') !== theme) freezeTransitions();
  root.setAttribute('data-theme', theme);
  return theme;
}

export function saveTheme(id) {
  const theme = resolveTheme(id);
  applyTheme(theme);
  try {
    // Escolha manual desliga o automático.
    const auto = loadAuto();
    if (auto.ativo) localStorage.setItem(AUTO_KEY, JSON.stringify({ ...auto, ativo: false }));
    localStorage.setItem(THEME_KEY, theme);
  } catch (_) { /* sem armazenamento: vale só até fechar o app */ }
  avisar();
  return theme;
}
