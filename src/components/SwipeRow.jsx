import React, { useRef, useState } from 'react';
import { Trash2, Check } from 'lucide-react';

/** Arrastar o item: esquerda revela a lixeira; direita (se houver) conclui/paga ao soltar. */
export default function SwipeRow({ onDelete, onRight, children }) {
  const [x, setX] = useState(0);
  const start = useRef(null);
  const down = (e) => {
    if (e.target.closest('input, textarea, select, [role="dialog"]')) return;
    const t = e.touches[0];
    start.current = { x: t.clientX, y: t.clientY, base: x, axis: null, last: x };
  };
  const move = (e) => {
    const s = start.current;
    if (!s) return;
    const dx = e.touches[0].clientX - s.x;
    const dy = e.touches[0].clientY - s.y;
    if (!s.axis && Math.hypot(dx, dy) > 10) s.axis = Math.abs(dx) > Math.abs(dy) * 1.4 ? 'x' : 'y';
    if (s.axis !== 'x') return;
    s.last = Math.max(-72, Math.min(onRight ? 90 : 0, s.base + dx));
    setX(s.last);
  };
  const end = () => {
    const s = start.current;
    start.current = null;
    if (!s || s.axis !== 'x') return;
    if (s.base === 0 && s.last > 64 && onRight) onRight();
    setX(s.last < -36 ? -56 : 0);
  };
  return (
    <div className="relative" style={{ touchAction: 'pan-y' }} onTouchStart={down} onTouchMove={move} onTouchEnd={end} onTouchCancel={end}>
      {x > 0 && (
        <span className="absolute inset-y-0 left-0 flex items-center justify-center overflow-hidden" style={{ width: x }}>
          <span className="w-9 h-9 shrink-0 rounded-lg bg-emerald-500 text-zinc-950 flex items-center justify-center"><Check className="w-4 h-4" /></span>
        </span>
      )}
      {x < 0 && (
        <span className="absolute inset-y-0 right-0 flex items-center justify-center overflow-hidden" style={{ width: -x }}>
          <button
            type="button"
            aria-label="Excluir"
            onClick={() => {
              setX(0);
              onDelete();
            }}
            className="w-9 h-9 shrink-0 rounded-lg bg-rose-500 text-white flex items-center justify-center"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </span>
      )}
      <div style={x ? { transform: `translate3d(${x}px,0,0)` } : undefined}>{children}</div>
    </div>
  );
}
