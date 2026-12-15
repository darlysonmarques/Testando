import { useEffect } from 'react';
import { X } from 'lucide-react';

/** Componente base reutilizável no padrão Bottom Sheet para sheets, formulários e edições. */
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
  useEffect(() => {
    if (!open || !onClose) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      onClick={onClose}
      className={`fixed inset-0 ${zIndexClass} bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        className={`w-full ${maxWidthClass} max-h-[92vh] overflow-y-auto overscroll-contain rounded-t-[2rem] sm:rounded-[2rem] bg-gradient-to-b from-zinc-900 to-zinc-950 border border-zinc-800 shadow-[0_-10px_40px_rgba(0,0,0,0.65)] p-4 pb-6 space-y-4`}
      >
        {!hideHandle && (
          <div className="w-10 h-1 rounded-full bg-zinc-700/80 mx-auto sm:hidden" />
        )}

        {(title || subtitle || headerRight || onClose) && (
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              {title && <h3 className="font-bold text-base text-zinc-100 truncate">{title}</h3>}
              {subtitle && <p className="text-xs text-zinc-400 mt-0.5">{subtitle}</p>}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {headerRight}
              {onClose && (
                <button
                  type="button"
                  onClick={onClose}
                  title="Fechar"
                  aria-label="Fechar"
                  className="p-2 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-zinc-100 transition"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        )}

        <div>{children}</div>

        {footer && <div className="pt-2 border-t border-zinc-800/80">{footer}</div>}
      </div>
    </div>
  );
}
