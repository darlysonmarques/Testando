import { formatDurationCompact } from '../../utils/formatters.js';

/** Barra flutuante da sessão de treino minimizada. */
export default function ActiveSessionMiniBar({ ctx }) {
  const {
    activeSession,
    setActiveSession
  } = ctx;

  return (
    <>
      {activeSession && activeSession.minimized && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 w-[calc(100%-1.5rem)] max-w-md md:max-w-2xl lg:max-w-4xl z-40">
          <button
            type="button"
            onClick={() => setActiveSession((prev) => (prev ? { ...prev, minimized: false } : null))}
            className="w-full bg-zinc-900/95 backdrop-blur-xl border border-emerald-500/40 rounded-2xl px-4 py-3 flex items-center justify-between shadow-xl"
          >
            <div className="flex items-center gap-2.5 text-left">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
              <div>
                <span className="text-xs font-bold text-zinc-100 block">
                  {activeSession.routineName}
                </span>
                <span className="text-[11px] text-emerald-400 font-semibold tabular-nums">
                  Treino em andamento • {formatDurationCompact(activeSession.elapsedSeconds)}
                </span>
              </div>
            </div>
            <span className="px-3 py-1 rounded-xl bg-emerald-500 text-zinc-950 font-bold text-xs">
              Continuar
            </span>
          </button>
        </div>
      )}
    </>
  );
}
