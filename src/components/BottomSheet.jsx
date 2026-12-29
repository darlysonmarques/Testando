import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

const CLOSE_DISTANCE_PX = 90;
const CLOSE_VELOCITY_PX_MS = 0.6;
const TAP_TOLERANCE_PX = 6;

// Pilha dos sheets abertos (o último aberto é o do topo). Permite que o botão voltar do Android
// feche o sheet do topo em vez de sair do app.
const openSheetStack = [];

/** Fecha o sheet do topo. Devolve true se havia algum aberto. */
export function closeTopBottomSheet() {
  const top = openSheetStack[openSheetStack.length - 1];
  if (!top) return false;
  try { top.close(); } catch { /* ignore */ }
  return true;
}

/** Registra uma tela própria (fora do BottomSheet) para o botão voltar fechá-la. */
export function useBackClose(open, onClose) {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  useEffect(() => {
    if (!open) return undefined;
    const entry = { close: () => onCloseRef.current && onCloseRef.current() };
    openSheetStack.push(entry);
    return () => {
      const i = openSheetStack.indexOf(entry);
      if (i >= 0) openSheetStack.splice(i, 1);
    };
  }, [open]);
}

// Tela interna aberta dentro de uma aba. Fica fora da pilha acima para o voltar fechar antes
// os sheets e telas cheias (ex.: calendário) que estejam por cima dela.
let screenBack = null;

/** Volta da tela interna aberta. Devolve true se havia uma. */
export function closeScreenBack() {
  if (!screenBack) return false;
  try { screenBack.close(); } catch { /* ignore */ }
  return true;
}

export function useScreenBack(open, onBack) {
  const onBackRef = useRef(onBack);
  onBackRef.current = onBack;
  useEffect(() => {
    if (!open) return undefined;
    const entry = { close: () => onBackRef.current && onBackRef.current() };
    screenBack = entry;
    return () => {
      if (screenBack === entry) screenBack = null;
    };
  }, [open]);
}

/**
 * Componente base reutilizável no padrão Bottom Sheet para sheets, formulários e edições.
 * Não há botão "X": a barrinha no topo é a alça — arraste para baixo (ou toque nela) para fechar.
 */
export default function BottomSheet({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  maxWidthClass = 'max-w-md',
  zIndexClass = 'z-[60]',
  hideHandle = false,
  headerRight = null
}) {
  const [dragY, setDragY] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [closing, setClosing] = useState(false);
  const dragRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open || !onClose) return undefined;
    const entry = { close: () => onCloseRef.current && onCloseRef.current() };
    openSheetStack.push(entry);
    return () => {
      const i = openSheetStack.indexOf(entry);
      if (i >= 0) openSheetStack.splice(i, 1);
    };
  }, [open, Boolean(onClose)]);

  useEffect(() => {
    if (!open || !onClose) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (open) {
      setDragY(0);
      setDragging(false);
      setClosing(false);
      dragRef.current = null;
    }
  }, [open]);

  if (!open) return null;

  const finishClose = () => {
    if (!onClose) return;
    setClosing(true);
    setDragging(false);
    setDragY(window.innerHeight);
    window.setTimeout(() => onClose(), 180);
  };

  const handlePointerDown = (e) => {
    if (!onClose || closing) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragRef.current = { startY: e.clientY, lastY: e.clientY, lastT: e.timeStamp, velocity: 0, moved: 0 };
    setDragging(true);
  };

  const handlePointerMove = (e) => {
    const d = dragRef.current;
    if (!d) return;
    const dy = e.clientY - d.startY;
    const dt = Math.max(1, e.timeStamp - d.lastT);
    d.velocity = (e.clientY - d.lastY) / dt;
    d.lastY = e.clientY;
    d.lastT = e.timeStamp;
    d.moved = Math.max(d.moved, Math.abs(dy));
    setDragY(Math.max(0, dy));
  };

  const handlePointerEnd = (e) => {
    const d = dragRef.current;
    if (!d) return;
    dragRef.current = null;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    const dy = Math.max(0, e.clientY - d.startY);
    const isTap = d.moved <= TAP_TOLERANCE_PX;
    if (e.type === 'pointercancel') {
      setDragging(false);
      setDragY(0);
      return;
    }
    if (isTap || dy >= CLOSE_DISTANCE_PX || d.velocity >= CLOSE_VELOCITY_PX_MS) {
      finishClose();
    } else {
      setDragging(false);
      setDragY(0);
    }
  };

  const showHeader = Boolean(title || subtitle || headerRight);
  const backdropOpacity = closing ? 0 : Math.max(0.35, 1 - dragY / 500);

  // Portal no body: o sheet não fica preso no contexto de empilhamento de nenhum card/aba (ex.: atrás da barra inferior).
  return createPortal(
    <div
      data-portal
      onClick={() => onClose?.()}
      style={{ backgroundColor: `rgba(0,0,0,${0.8 * backdropOpacity})`, transition: dragging ? 'none' : 'background-color 180ms ease' }}
      className={`fixed inset-0 ${zIndexClass} backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        style={{
          transform: dragY ? `translateY(${dragY}px)` : undefined,
          transition: dragging ? 'none' : 'transform 180ms ease'
        }}
        className={`apx-sheet-up w-full ${maxWidthClass} max-h-[92vh] flex flex-col overflow-hidden rounded-t-[2rem] sm:rounded-[2rem] bg-gradient-to-b from-zinc-900 to-zinc-950 border border-zinc-800 shadow-[0_-10px_40px_rgba(0,0,0,0.65)]`}
      >
        {!hideHandle && (
          <div
            role="button"
            tabIndex={-1}
            aria-label="Arraste para baixo para fechar"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            style={{ touchAction: 'none' }}
            className={`shrink-0 pt-3 pb-3 flex justify-center select-none ${onClose ? 'cursor-grab active:cursor-grabbing' : ''}`}
          >
            <div className="w-10 h-1 rounded-full bg-zinc-700/80" />
          </div>
        )}

        <div className={`flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 pb-6 space-y-4 ${hideHandle ? 'pt-4' : ''}`}>
          {showHeader && (
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                {title && <h3 className="font-bold text-base text-zinc-100 apx-wrap">{title}</h3>}
                {subtitle && <p className="text-xs text-zinc-400 mt-0.5">{subtitle}</p>}
              </div>
              {headerRight && <div className="flex items-center gap-2 shrink-0">{headerRight}</div>}
            </div>
          )}

          <div>{children}</div>

          {footer && <div className="pt-2 border-t border-zinc-800/80">{footer}</div>}
        </div>
      </div>
    </div>,
    document.body
  );
}
