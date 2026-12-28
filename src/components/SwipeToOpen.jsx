import { useEffect, useRef, useState } from 'react';
import { ChevronsUp } from 'lucide-react';

// Sem o prefixo "axion_": é só a lembrança de que a dica já foi usada neste aparelho.
const USED_KEY = 'axhint_swipe_personalizar';
const OPEN_AT_PX = 50;
const MAX_LIFT_PX = 8;
const START_PX = 8;
// Folgas para o dedo torto e para a página "quase" no fim.
const SLOP_PX = 24;
const BOTTOM_SLACK_PX = 24;

const readUsed = () => {
  try {
    return localStorage.getItem(USED_KEY) === '1';
  } catch (_) {
    return false;
  }
};

const atPageBottom = () => window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - BOTTOM_SLACK_PX;

/**
 * Puxar para cima com a página já no fim abre o painel (tocar na dica também abre).
 * A dica fica visível até o primeiro uso; depois, só aparece enquanto a pessoa puxa.
 */
export default function SwipeToOpen({ label, onOpen }) {
  const [used, setUsed] = useState(readUsed);
  const [pull, setPull] = useState(0);
  const onOpenRef = useRef(onOpen);
  onOpenRef.current = onOpen;
  const openRef = useRef(null);
  openRef.current = () => {
    setUsed(true);
    try {
      localStorage.setItem(USED_KEY, '1');
    } catch (_) {}
    onOpenRef.current();
  };

  // Já usada, a dica entra no fim da página durante a puxada: rola junto para ela ficar à vista.
  const revealing = used && pull > 0;
  useEffect(() => {
    if (revealing) window.scrollTo(0, document.documentElement.scrollHeight);
  }, [revealing]);

  useEffect(() => {
    let start = null;
    let distance = 0;
    const reset = () => {
      start = null;
      distance = 0;
      setPull(0);
    };
    const onStart = (e) => {
      reset();
      // Só vale com um dedo, já no fim da página, no conteúdo ou no espaço em branco abaixo dele
      // (painéis e a barra inferior ficam de fora).
      const t = e.target;
      const onPage = t.closest?.('main') || t.matches?.('[data-orn="app"], body, html');
      if (e.touches.length !== 1 || !onPage || t.closest?.('[role="dialog"]')) return;
      if (!atPageBottom()) return;
      start = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    };
    const onMove = (e) => {
      if (!start) return;
      if (e.touches.length !== 1) return reset();
      const up = start.y - e.touches[0].clientY;
      const side = Math.abs(e.touches[0].clientX - start.x);
      // Movimento para o lado ou para baixo não é este gesto.
      if (!distance && (side > Math.max(SLOP_PX, up) || up < -SLOP_PX)) return reset();
      distance = Math.max(0, up);
      setPull(distance > START_PX ? distance : 0);
    };
    const onEnd = () => {
      const open = distance >= OPEN_AT_PX;
      reset();
      if (open) openRef.current();
    };
    window.addEventListener('touchstart', onStart, { passive: true });
    window.addEventListener('touchmove', onMove, { passive: true });
    window.addEventListener('touchend', onEnd);
    window.addEventListener('touchcancel', reset);
    return () => {
      window.removeEventListener('touchstart', onStart);
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onEnd);
      window.removeEventListener('touchcancel', reset);
    };
  }, []);

  const lift = Math.min(MAX_LIFT_PX, pull / 2);
  const content = (
    <>
      <ChevronsUp className="w-4 h-4 text-emerald-400 apx-swipe-arrow" />
      <span className="text-xs font-bold apx-swipe-text">{label}</span>
    </>
  );

  // Já usada: não ocupa espaço; só aparece, no mesmo lugar, enquanto a pessoa puxa.
  if (used && !pull) return null;

  return (
    <div className="flex justify-center -mt-2 -mb-5">
      <button
        type="button"
        onClick={() => openRef.current()}
        style={{ transform: `translateY(${-lift}px)`, transition: pull ? 'none' : 'transform 180ms ease' }}
        className="inline-flex flex-col items-center gap-0.5 px-5 py-1.5 select-none"
      >
        {content}
      </button>
    </div>
  );
}
