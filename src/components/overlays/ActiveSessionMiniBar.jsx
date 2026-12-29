import { useRef, useState } from 'react';
import { Dumbbell, Timer } from 'lucide-react';
import { formatDurationCompact } from '../../utils/formatters.js';

// Sem o prefixo "axion_": posição do flutuante é só deste aparelho, fora do backup.
const POS_KEY = 'axhint_bolha_treino';
const SIZE = 64;
const EDGE = 12;
// Faixas reservadas: cabeçalho em cima e barra de navegação embaixo.
const MIN_TOP = 108;
const MIN_BOTTOM = 96;
const DRAG_PX = 8;

const clamp = (v, min, max) => Math.min(Math.max(v, min), Math.max(min, max));
const readPos = () => {
  try {
    const p = JSON.parse(localStorage.getItem(POS_KEY) || 'null');
    if (p && Number.isFinite(p.bottom)) return { side: p.side === 'left' ? 'left' : 'right', bottom: p.bottom };
  } catch (_) {}
  return { side: 'right', bottom: MIN_BOTTOM };
};
// Coluna do app (em telas largas ele não ocupa a janela toda).
const column = () => document.querySelector('[data-orn="app"]')?.getBoundingClientRect() || { left: 0, right: window.innerWidth };

/** Bolinha arrastável: ao soltar, encosta na lateral mais próxima. */
function FloatingBubble({ resting, time, name, onOpen }) {
  const [pos, setPos] = useState(readPos);
  const [drag, setDrag] = useState(null);
  const press = useRef(null);
  const moved = useRef(false);

  const col = column();
  const maxBottom = window.innerHeight - MIN_TOP - SIZE;
  const left = drag ? drag.left : pos.side === 'left' ? col.left + EDGE : col.right - EDGE - SIZE;
  const bottom = drag ? drag.bottom : clamp(pos.bottom, MIN_BOTTOM, maxBottom);

  const onPointerDown = (e) => {
    moved.current = false;
    press.current = { x: e.clientX, y: e.clientY, left, bottom };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onPointerMove = (e) => {
    const p = press.current;
    if (!p) return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    if (!moved.current && Math.hypot(dx, dy) < DRAG_PX) return;
    moved.current = true;
    setDrag({
      left: clamp(p.left + dx, col.left + EDGE, col.right - EDGE - SIZE),
      bottom: clamp(p.bottom - dy, MIN_BOTTOM, maxBottom)
    });
  };
  const onPointerEnd = () => {
    press.current = null;
    if (!drag) return;
    const next = { side: drag.left + SIZE / 2 < (col.left + col.right) / 2 ? 'left' : 'right', bottom: drag.bottom };
    setPos(next);
    setDrag(null);
    try {
      localStorage.setItem(POS_KEY, JSON.stringify(next));
    } catch (_) {}
  };

  return (
    <div className="fixed z-40" style={{ left, bottom, width: SIZE, height: SIZE, transition: drag ? 'none' : 'left 180ms ease, bottom 180ms ease' }}>
      <button
        type="button"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onContextMenu={(e) => e.preventDefault()}
        onClick={() => {
          // Arrastar não conta como toque.
          if (!moved.current) onOpen();
          moved.current = false;
        }}
        aria-label={`Voltar ao treino ${name}`}
        style={{ touchAction: 'none', WebkitTouchCallout: 'none' }}
        className={'w-full h-full select-none rounded-full bg-zinc-900/95 backdrop-blur-xl border shadow-xl flex flex-col items-center justify-center gap-0.5 ' + (resting ? 'border-amber-500/40 text-amber-300' : 'border-emerald-500/40 text-emerald-400')}
      >
        {resting ? <Timer className="w-5 h-5" /> : <Dumbbell className="w-5 h-5" />}
        <span className="text-[11px] font-bold tabular-nums">{time}</span>
      </button>
    </div>
  );
}

/** Sessão de treino minimizada: só a bolinha flutuante. */
export default function ActiveSessionMiniBar({ ctx }) {
  const {
    activeSession,
    setActiveSession,
    restActive,
    restSeconds
  } = ctx;

  if (!activeSession || !activeSession.minimized) return null;

  // Durante o descanso, mostra a contagem regressiva no lugar do tempo de treino.
  const resting = restActive && restSeconds > 0;

  return (
    <FloatingBubble
      resting={resting}
      time={formatDurationCompact(resting ? restSeconds : activeSession.elapsedSeconds)}
      name={activeSession.routineName}
      onOpen={() => setActiveSession((prev) => (prev ? { ...prev, minimized: false } : null))}
    />
  );
}
