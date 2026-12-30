import React, { useRef, useState } from 'react';
import { Trash2, Check } from 'lucide-react';

const TRIGGER = 70;
const LIMIT = 96;

/** Arrastar e soltar: esquerda exclui; direita (se houver) conclui ou paga. O item fica preso no próprio espaço. */
export default function SwipeRow({ onDelete, onRight, rightLabel = 'Concluir', children }) {
  const [x, setX] = useState(0);
  const start = useRef(null);
  const armed = Math.abs(x) >= TRIGGER;
  const down = (e) => {
    if (e.target.closest('input, textarea, select, [role="dialog"]')) return;
    const t = e.touches[0];
    start.current = { x: t.clientX, y: t.clientY, axis: null, last: 0 };
  };
  const move = (e) => {
    const s = start.current;
    if (!s) return;
    const dx = e.touches[0].clientX - s.x;
    const dy = e.touches[0].clientY - s.y;
    if (!s.axis && Math.hypot(dx, dy) > 10) s.axis = Math.abs(dx) > Math.abs(dy) * 1.4 ? 'x' : 'y';
    if (s.axis !== 'x') return;
    const next = Math.max(-LIMIT, Math.min(onRight ? LIMIT : 0, dx));
    if (Math.abs(next) >= TRIGGER && Math.abs(s.last) < TRIGGER) navigator.vibrate?.(12);
    s.last = next;
    setX(next);
  };
  const end = (e) => {
    const s = start.current;
    start.current = null;
    setX(0);
    if (!s || s.axis !== 'x' || e.type === 'touchcancel') return;
    if (s.last >= TRIGGER) onRight?.();
    else if (s.last <= -TRIGGER) onDelete();
  };
  const right = x > 0;
  return (
    <div className={'relative' + (x ? ' overflow-hidden rounded-2xl' : '')} style={{ touchAction: 'pan-y' }} onTouchStart={down} onTouchMove={move} onTouchEnd={end} onTouchCancel={end}>
      {x !== 0 && (
        <span
          className={
            'absolute inset-0 flex ' +
            (right ? 'justify-start ' : 'justify-end ') +
            (right
              ? armed ? 'bg-emerald-500 text-zinc-950' : 'bg-emerald-500/20 text-emerald-300'
              : armed ? 'bg-rose-500 text-white' : 'bg-rose-500/20 text-rose-300')
          }
        >
          {/* Ícone sobre a palavra, no centro da faixa aberta */}
          <span className="flex flex-col items-center justify-center gap-0.5 text-xs font-extrabold" style={{ width: Math.max(TRIGGER, Math.abs(x)) }}>
            {right ? <Check className="w-4 h-4" /> : <Trash2 className="w-4 h-4" />}
            {right ? rightLabel : 'Excluir'}
          </span>
        </span>
      )}
      <div className="relative" style={{ transform: x ? `translate3d(${x}px,0,0)` : undefined, transition: x ? 'none' : 'transform 180ms ease' }}>
        {/* Fundo opaco enquanto arrasta, para a cor de trás não aparecer através do cartão. */}
        {x !== 0 && <span className="absolute inset-0 rounded-2xl bg-zinc-950" />}
        <div className="relative">{children}</div>
      </div>
    </div>
  );
}
