import { useRef, useState } from 'react';
import { Dumbbell, Maximize2, Minimize2, Timer } from 'lucide-react';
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
function FloatingBubble({ resting, time, name, onOpen, onExpand }) {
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

  const onLeft = left + SIZE / 2 < (col.left + col.right) / 2;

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
      {/* Canto voltado para o meio da tela, para nunca encostar na borda. */}
      <button
        type="button"
        onClick={onExpand}
        aria-label="Voltar para a barra do treino"
        title="Mostrar barra"
        className={'absolute -top-2 w-7 h-7 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-300 shadow-lg flex items-center justify-center ' + (onLeft ? '-right-2' : '-left-2')}
      >
        <Maximize2 className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

/**
 * Sessão de treino minimizada: barra com "Continuar" ou, se recolhida, uma bolinha flutuante.
 * A escolha fica na própria sessão, então vale até o treino acabar.
 */
export default function ActiveSessionMiniBar({ ctx }) {
  const {
    activeSession,
    setActiveSession,
    restActive,
    restSeconds
  } = ctx;

  if (!activeSession || !activeSession.minimized) return null;

  const update = (patch) => setActiveSession((prev) => (prev ? { ...prev, ...patch } : null));
  const openSession = () => update({ minimized: false });
  // Durante o descanso, a bolinha mostra a contagem regressiva no lugar do tempo de treino.
  const resting = restActive && restSeconds > 0;

  if (activeSession.barCollapsed) {
    return (
      <FloatingBubble
        resting={resting}
        time={formatDurationCompact(resting ? restSeconds : activeSession.elapsedSeconds)}
        name={activeSession.routineName}
        onOpen={openSession}
        onExpand={() => update({ barCollapsed: false })}
      />
    );
  }

  return (
    <div className="fixed bottom-24 left-1/2 -translate-x-1/2 w-[calc(100%-1.5rem)] max-w-md md:max-w-2xl lg:max-w-4xl z-40">
      <div className="w-full bg-zinc-900/95 backdrop-blur-xl border border-emerald-500/40 rounded-2xl pl-4 pr-2 py-2 flex items-center gap-2 shadow-xl">
        <button type="button" onClick={openSession} className="flex-1 min-w-0 flex items-center justify-between gap-2 py-1 text-left">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
            <div className="min-w-0">
              <span className="text-xs font-bold text-zinc-100 block apx-wrap">
                {activeSession.routineName}
              </span>
              <span className="text-[11px] text-emerald-400 font-semibold tabular-nums">
                Treino em andamento • {formatDurationCompact(activeSession.elapsedSeconds)}
              </span>
            </div>
          </div>
          <span className="px-3 py-1 rounded-xl bg-emerald-500 text-zinc-950 font-bold text-xs shrink-0">
            Continuar
          </span>
        </button>
        <button
          type="button"
          onClick={() => update({ barCollapsed: true })}
          aria-label="Recolher em botão flutuante"
          title="Recolher"
          className="w-9 h-9 rounded-full text-zinc-400 flex items-center justify-center shrink-0"
        >
          <Minimize2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
