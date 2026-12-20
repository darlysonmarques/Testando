import { useEffect, useState } from 'react';
import { THEME_EVENT, loadTheme } from './theme.js';

// Tema ativo como estado React: re-renderiza quando o tema muda (saveTheme dispara THEME_EVENT).
export function useTheme() {
  const [theme, setTheme] = useState(loadTheme);
  useEffect(() => {
    const onTheme = () => setTheme(loadTheme());
    window.addEventListener(THEME_EVENT, onTheme);
    return () => window.removeEventListener(THEME_EVENT, onTheme);
  }, []);
  return theme;
}
