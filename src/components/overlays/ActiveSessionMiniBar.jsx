import { Dumbbell, Minimize2, Timer } from 'lucide-react';
import { formatDurationCompact } from '../../utils/formatters.js';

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
      <div className="fixed bottom-24 left-1/2 -translate-x-1/2 w-[calc(100%-1.5rem)] max-w-md md:max-w-2xl lg:max-w-4xl z-40 flex justify-end pointer-events-none">
        <button
          type="button"
          onClick={openSession}
          aria-label={`Voltar ao treino ${activeSession.routineName}`}
          className={'pointer-events-auto w-16 h-16 rounded-full bg-zinc-900/95 backdrop-blur-xl border shadow-xl flex flex-col items-center justify-center gap-0.5 active:scale-95 transition ' + (resting ? 'border-amber-500/40 text-amber-300' : 'border-emerald-500/40 text-emerald-400')}
        >
          {resting ? <Timer className="w-5 h-5" /> : <Dumbbell className="w-5 h-5" />}
          <span className="text-[11px] font-bold tabular-nums">
            {formatDurationCompact(resting ? restSeconds : activeSession.elapsedSeconds)}
          </span>
        </button>
      </div>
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
