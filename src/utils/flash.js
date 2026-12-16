// Rola até um elemento e o destaca por um instante (feedback de "salvo aqui").
// O elemento pode ainda não existir (o React acabou de renderizar): tenta por até ~1,5 s.
export function flashAndScroll(domId, { block = 'center', delayMs = 120, maxWaitMs = 1500, scroll = true, flash = true } = {}) {
  if (typeof document === 'undefined' || !domId) return;
  const startedAt = Date.now();
  const attempt = () => {
    const el = document.getElementById(domId);
    if (!el) {
      if (Date.now() - startedAt < maxWaitMs) setTimeout(attempt, 80);
      return;
    }
    if (scroll) {
      try {
        el.scrollIntoView({ behavior: 'smooth', block });
      } catch {}
    }
    if (!flash) return;
    el.classList.remove('apx-flash');
    // força reflow para reiniciar a animação se o item for destacado duas vezes seguidas
    void el.offsetWidth;
    el.classList.add('apx-flash');
    setTimeout(() => el.classList.remove('apx-flash'), 2200);
  };
  setTimeout(attempt, delayMs);
}
