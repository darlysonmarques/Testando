import { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, GripVertical } from 'lucide-react';
import BottomSheet from './BottomSheet.jsx';
import SwipeToOpen from './SwipeToOpen.jsx';
import { HOME_CARDS, normalizeHomeCards, reorderHomeCard, toggleHomeCard } from '../utils/homeCards.js';

// Mesmos tempos do "segurar e arrastar" das Matérias.
const LONG_PRESS_MS = 350;
const MOVE_TOLERANCE_PX = 8;

/** "Deslize para personalizar" e o painel para ocultar e reordenar os cards. */
export default function HomeCardsEditor({ state, setState, screen, title = 'tela Hoje', defs = HOME_CARDS }) {
  const [open, setOpen] = useState(false);
  const [draggedId, setDraggedId] = useState('');
  const press = useRef({ active: false, stop: null });
  const cfg = normalizeHomeCards(screen ? state.screenCards?.[screen] : state.homeCards, defs);
  const ids = cfg.order.filter((id) => id !== 'fasting' || state.intermittentFasting?.enabled);
  const update = (fn) =>
    setState((prev) =>
      screen
        ? { ...prev, screenCards: { ...prev.screenCards, [screen]: fn(prev.screenCards?.[screen]) } }
        : { ...prev, homeCards: fn(prev.homeCards) }
    );

  // Durante o arrasto, a lista não rola junto com o dedo.
  useEffect(() => {
    const block = (e) => {
      if (press.current.active && e.cancelable) e.preventDefault();
    };
    document.addEventListener('touchmove', block, { passive: false });
    return () => {
      document.removeEventListener('touchmove', block);
      press.current.stop?.();
    };
  }, []);

  const startPress = (e, id) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    press.current.stop?.();
    const { clientX: x, clientY: y, pointerId } = e;
    let timer = null;
    const stop = () => {
      clearTimeout(timer);
      press.current.active = false;
      press.current.stop = null;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', stop);
      window.removeEventListener('pointercancel', stop);
      setDraggedId('');
    };
    const onMove = (ev) => {
      if (ev.pointerId !== pointerId) return;
      if (!press.current.active) {
        // Moveu antes de completar o "segurar": era rolagem.
        if (Math.abs(ev.clientX - x) > MOVE_TOLERANCE_PX || Math.abs(ev.clientY - y) > MOVE_TOLERANCE_PX) stop();
        return;
      }
      if (ev.cancelable) ev.preventDefault();
      const row = document.elementFromPoint(ev.clientX, ev.clientY)?.closest?.('[data-home-card]');
      const target = row?.getAttribute('data-home-card');
      if (target && target !== id) update((c) => reorderHomeCard(c, id, target, defs));
    };
    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', stop);
    window.addEventListener('pointercancel', stop);
    press.current.stop = stop;
    timer = setTimeout(() => {
      press.current.active = true;
      setDraggedId(id);
      try {
        navigator.vibrate?.(15);
      } catch (_) {}
    }, LONG_PRESS_MS);
  };

  return (
    <div style={{ order: 99 }} className="empty:hidden">
      <SwipeToOpen label="Deslize para personalizar" usedKey={screen && 'axhint_swipe_' + screen} onOpen={() => setOpen(true)} />
      <BottomSheet open={open} onClose={() => setOpen(false)} title={'Personalizar ' + title} subtitle="Segure os pontos e arraste para reordenar">
        <ul className="space-y-2">
          {ids.map((id) => {
            const label = defs.find((c) => c.id === id).label;
            const fixed = defs.find((c) => c.id === id).fixed;
            const hidden = cfg.hidden.includes(id);
            return (
              <li
                key={id}
                data-home-card={id}
                className={'flex items-center gap-3 border rounded-xl px-2.5 py-2 ' + (draggedId === id ? 'border-zinc-500 bg-zinc-800/90' : 'border-zinc-800/80 bg-zinc-900/90')}
              >
                <button
                  type="button"
                  aria-pressed={!hidden}
                  disabled={fixed}
                  aria-label={fixed ? label + ' (sempre visível)' : (hidden ? 'Mostrar ' : 'Ocultar ') + label}
                  onClick={() => update((c) => toggleHomeCard(c, id, defs))}
                  className="w-8 h-8 rounded-full bg-zinc-950 border border-zinc-800 inline-flex items-center justify-center shrink-0 disabled:opacity-40"
                >
                  {hidden ? <EyeOff className="w-4 h-4 text-zinc-500" /> : <Eye className="w-4 h-4 text-emerald-400" />}
                </button>
                <span className={'flex-1 min-w-0 text-sm font-bold apx-wrap ' + (hidden ? 'text-zinc-500' : 'text-zinc-200')}>{label}</span>
                <button
                  type="button"
                  aria-label={`Mover ${label}`}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    startPress(e, id);
                  }}
                  onContextMenu={(e) => e.preventDefault()}
                  style={{ touchAction: 'pan-y', WebkitUserSelect: 'none', userSelect: 'none', WebkitTouchCallout: 'none' }}
                  className="w-8 h-8 rounded-full bg-zinc-950 border border-zinc-800 text-zinc-400 inline-flex items-center justify-center cursor-grab active:cursor-grabbing select-none shrink-0"
                >
                  <GripVertical className="w-3.5 h-3.5" />
                </button>
              </li>
            );
          })}
        </ul>
        <button type="button" onClick={() => update(() => undefined)} className="mt-5 w-full py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-bold text-zinc-300">
          Restaurar padrão
        </button>
      </BottomSheet>
    </div>
  );
}
