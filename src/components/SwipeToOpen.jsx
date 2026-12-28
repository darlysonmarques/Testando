import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronsUp } from 'lucide-react';

// Sem o prefixo "axion_": é só a lembrança de que a dica já foi usada neste aparelho.
const USED_KEY = 'axhint_swipe_personalizar';
const OPEN_AT_PX = 80;
const MAX_LIFT_PX = 40;
const START_PX = 8;

const readUsed = () => {
  try {
    return localStorage.getItem(USED_KEY) === '1';
  } catch (_) {
    return false;
  }
};

const atPageBottom = () => window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;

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
      // Só vale com um dedo, na tela principal (fora de painéis e da barra) e já no fim da página.
      if (e.touches.length !== 1 || !e.target.closest?.('main') || e.target.closest('[role="dialog"]')) return;
      if (!atPageBottom()) return;
      start = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    };
    const onMove = (e) => {
      if (!start) return;
      if (e.touches.length !== 1) return reset();
      const up = start.y - e.touches[0].clientY;
      const side = Math.abs(e.touches[0].clientX - start.x);
      // Movimento para o lado ou para baixo não é este gesto.
      if (!distance && (side > Math.max(START_PX, up) || up < -START_PX)) return reset();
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

  if (!used) {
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

  if (!pull) return null;

  // Já usada: não ocupa espaço na tela; surge acima da barra inferior acompanhando o dedo.
  return createPortal(
    <div
      className="fixed inset-x-0 z-30 flex justify-center pointer-events-none"
      style={{ bottom: 'calc(env(safe-area-inset-bottom, 0px) + 6rem)', transform: `translateY(${-lift}px)`, opacity: Math.min(1, pull / OPEN_AT_PX) }}
    >
      <div className="inline-flex flex-col items-center gap-0.5 px-5 py-2 rounded-2xl bg-zinc-900 border border-zinc-800 shadow-lg">
        {content}
      </div>
    </div>,
    document.body
  );
}
