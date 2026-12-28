import { useRef, useState } from 'react';
import { ChevronsRight } from 'lucide-react';

// Sem o prefixo "axion_": é só a lembrança de que a dica já foi vista neste aparelho.
const USED_KEY = 'axhint_swipe_personalizar';
const OPEN_AT_PX = 80;
const MAX_PX = 120;

const readUsed = () => {
  try {
    return localStorage.getItem(USED_KEY) === '1';
  } catch (_) {
    return false;
  }
};

/** Texto que abre ao deslizar para a direita (tocar também abre). Anima até o primeiro uso. */
export default function SwipeToOpen({ label, onOpen }) {
  const [used, setUsed] = useState(readUsed);
  const [dx, setDx] = useState(0);
  const drag = useRef({ x: null, moved: false, dx: 0 });

  const open = () => {
    setUsed(true);
    try {
      localStorage.setItem(USED_KEY, '1');
    } catch (_) {}
    onOpen();
  };

  const end = (cancelled) => {
    const d = drag.current;
    if (d.x === null) return;
    d.x = null;
    setDx(0);
    if (!cancelled && d.dx >= OPEN_AT_PX) open();
  };

  return (
    <div className="flex justify-center overflow-hidden py-1">
      <button
        type="button"
        onPointerDown={(e) => {
          drag.current = { x: e.clientX, moved: false, dx: 0 };
          e.currentTarget.setPointerCapture?.(e.pointerId);
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (d.x === null) return;
          d.dx = Math.max(0, Math.min(MAX_PX, e.clientX - d.x));
          if (Math.abs(e.clientX - d.x) > 8) d.moved = true;
          setDx(d.dx);
        }}
        onPointerUp={() => end(false)}
        onPointerCancel={() => end(true)}
        onClick={() => {
          // Deslize incompleto não conta como toque.
          if (!drag.current.moved) open();
          drag.current.moved = false;
        }}
        style={{ touchAction: 'pan-y', transform: `translateX(${dx}px)`, transition: dx ? 'none' : 'transform 180ms ease' }}
        className="inline-flex items-center gap-1.5 px-5 py-2.5 select-none"
      >
        <span className={'text-xs font-bold ' + (used ? 'text-zinc-400' : 'apx-swipe-text')}>{label}</span>
        <ChevronsRight className={'w-4 h-4 text-emerald-400 ' + (used ? '' : 'apx-swipe-arrow')} />
      </button>
    </div>
  );
}
