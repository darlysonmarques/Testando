import React, { useRef, useState } from 'react';
import { Plus, Droplet, Wallet, Utensils, CheckSquare, StickyNote, Scale, AlarmClock } from 'lucide-react';
import BottomSheet from '../BottomSheet.jsx';

const SIZE = 52;
const EDGE = 16;
const MIN_BOTTOM = 92;
// Sem o prefixo "axion_": posição é só deste aparelho, fora do backup.
const POS_KEY = 'quickadd_pos';
const read = () => {
  try {
    const p = JSON.parse(localStorage.getItem(POS_KEY) || 'null');
    if (p && Number.isFinite(p.bottom)) return p;
  } catch {}
  return { side: 'right', bottom: MIN_BOTTOM };
};

const ITEMS = [
  ['water', 'Água', Droplet],
  ['finance', 'Despesa / receita', Wallet],
  ['meal', 'Refeição', Utensils],
  ['task', 'Tarefa', CheckSquare],
  ['note', 'Nota', StickyNote],
  ['weight', 'Peso', Scale],
  ['alarm', 'Alarme', AlarmClock]
];

export default function QuickAddButton({ enabled, workoutActive, onPick }) {
  const [pos, setPos] = useState(read);
  const [drag, setDrag] = useState(null);
  const [open, setOpen] = useState(false);
  const press = useRef(null);
  const moved = useRef(false);
  if (!enabled) return null;

  const col = document.querySelector('[data-orn="app"]')?.getBoundingClientRect() || { left: 0, right: window.innerWidth };
  const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
  const maxBottom = window.innerHeight - SIZE - 100;
  const left = drag ? drag.left : pos.side === 'left' ? col.left + EDGE : col.right - EDGE - SIZE;
  // Com o treino minimizado, o "+" nunca fica abaixo da faixa do flutuante dele.
  const bottom = drag ? drag.bottom : clamp(pos.bottom, workoutActive ? MIN_BOTTOM + 76 : MIN_BOTTOM, maxBottom);

  const down = (e) => {
    press.current = { x: e.clientX, y: e.clientY, left, bottom };
    moved.current = false;
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const move = (e) => {
    const p = press.current;
    if (!p) return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    if (!moved.current && Math.hypot(dx, dy) < 8) return;
    moved.current = true;
    setDrag({
      left: clamp(p.left + dx, col.left + EDGE, col.right - EDGE - SIZE),
      bottom: clamp(p.bottom - dy, MIN_BOTTOM, maxBottom)
    });
  };
  const up = () => {
    press.current = null;
    if (!drag) return;
    const next = { side: drag.left + SIZE / 2 < (col.left + col.right) / 2 ? 'left' : 'right', bottom: drag.bottom };
    setPos(next);
    setDrag(null);
    try {
      localStorage.setItem(POS_KEY, JSON.stringify(next));
    } catch {}
  };

  return (
    <>
      <button
        type="button"
        aria-label="Registro rápido"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onClick={() => {
          if (!moved.current) setOpen(true);
        }}
        className="fixed z-40 rounded-full bg-emerald-500 text-zinc-950 shadow-xl flex items-center justify-center touch-none"
        style={{ left, bottom, width: SIZE, height: SIZE, transition: drag ? 'none' : 'left 180ms ease, bottom 180ms ease' }}
      >
        <Plus className="w-6 h-6" />
      </button>
      <BottomSheet open={open} onClose={() => setOpen(false)} title="Registro rápido">
        <div className="grid grid-cols-2 gap-2">
          {ITEMS.map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setOpen(false);
                onPick(id);
              }}
              className="flex items-center gap-2 rounded-2xl border border-zinc-800 bg-zinc-950/90 p-3.5 text-xs font-bold text-zinc-100"
            >
              <Icon className="w-4 h-4 text-emerald-400" />
              {label}
            </button>
          ))}
        </div>
      </BottomSheet>
    </>
  );
}
