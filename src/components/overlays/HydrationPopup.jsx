import { Droplets } from 'lucide-react';
import { formatVolumeLabel } from '../../utils/dates.js';
import { triggerHaptic } from '../../utils/device.js';

/** Aviso de hidratação com registro rápido de água. */
export default function HydrationPopup({ ctx }) {
  const {
    consumeDrink,
    hydrationPopup,
    ringingAlarm,
    setHydrationPopup,
    snoozeHydrationReminder,
    state,
    totalWaterMl
  } = ctx;

  return (
    <>
      {hydrationPopup && !ringingAlarm && (() => {
        const goalMl = Math.max(1, Number(state.waterGoal) || 2000);
        const doneMl = Math.max(0, Number(totalWaterMl) || 0);
        const pct = Math.min(100, Math.round((doneMl / goalMl) * 100));
        const remainingMl = Math.max(0, goalMl - doneMl);
        const glasses = Math.ceil(remainingMl / 250);
        const reached = remainingMl === 0;
        const R = 34;
        const C = 2 * Math.PI * R;
        const message = reached
          ? 'Meta do dia atingida! Mantenha o ritmo se estiver com sede.'
          : pct < 35
            ? 'Você está começando o dia atrás da meta. Um copo agora já ajuda.'
            : pct < 70
              ? 'Bom ritmo! Faltam ' + formatVolumeLabel(remainingMl) + ' (cerca de ' + glasses + ' copo' + (glasses === 1 ? '' : 's') + ').'
              : 'Quase lá! Faltam só ' + formatVolumeLabel(remainingMl) + '.';
        const addWater = (ml) => {
          triggerHaptic(24);
          consumeDrink({ name: 'Água', amountMl: ml, icon: 'water', color: '#38BDF8' });
          setHydrationPopup(null);
        };
        return (
          <div
            className="fixed inset-0 z-[90] bg-black/70 flex items-end sm:items-center justify-center p-4"
            onClick={() => setHydrationPopup(null)}
          >
            <div
              className="w-full max-w-sm bg-zinc-900 border border-sky-500/40 rounded-3xl p-5 space-y-4 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
              style={{ animation: 'apexSheetUp 220ms ease-out' }}
            >
              <style>{'@keyframes apexSheetUp{from{transform:translateY(24px);opacity:0}to{transform:translateY(0);opacity:1}}'}</style>
              <div className="flex items-center gap-4">
                <div className="relative w-[84px] h-[84px] shrink-0">
                  <svg viewBox="0 0 84 84" className="w-full h-full -rotate-90">
                    <circle cx="42" cy="42" r={R} fill="none" stroke="rgba(63,63,70,0.7)" strokeWidth="8" />
                    <circle
                      cx="42"
                      cy="42"
                      r={R}
                      fill="none"
                      stroke={reached ? '#34D399' : '#38BDF8'}
                      strokeWidth="8"
                      strokeLinecap="round"
                      strokeDasharray={C}
                      strokeDashoffset={C - (C * pct) / 100}
                      style={{ transition: 'stroke-dashoffset 400ms ease' }}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <Droplets className={'w-4 h-4 ' + (reached ? 'text-emerald-400' : 'text-sky-400')} />
                    <span className="text-sm font-extrabold text-zinc-100 tabular-nums leading-tight">{pct}%</span>
                  </div>
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-extrabold text-zinc-100 leading-tight">Hora de se hidratar</h3>
                  <p className="text-[11px] text-zinc-400 tabular-nums mt-0.5">
                    {formatVolumeLabel(doneMl)} de {formatVolumeLabel(goalMl)} • lembrete das {hydrationPopup.time}
                  </p>
                  <p className="text-[11px] text-zinc-300 leading-snug mt-1.5">{message}</p>
                </div>
              </div>

              <div>
                <span className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wide block mb-1.5">Registrar água</span>
                <div className="grid grid-cols-3 gap-2">
                  {[200, 250, 500].map((ml) => (
                    <button
                      key={'hyd_add_' + ml}
                      type="button"
                      onClick={() => addWater(ml)}
                      className={'py-2.5 rounded-xl font-extrabold text-xs active:scale-95 transition tabular-nums ' + (
                        ml === 250
                          ? 'bg-sky-500 hover:bg-sky-400 text-zinc-950'
                          : 'bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-sky-200'
                      )}
                    >
                      +{ml} ml
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wide block mb-1.5">Adiar lembrete</span>
                <div className="grid grid-cols-3 gap-2">
                  {[15, 30, 60].map((min) => (
                    <button
                      key={'hyd_snooze_' + min}
                      type="button"
                      onClick={() => snoozeHydrationReminder(min)}
                      className="py-2 rounded-xl bg-zinc-950 border border-zinc-700 text-zinc-200 font-bold text-[11px] active:scale-95 transition"
                    >
                      {min === 60 ? '1 h' : min + ' min'}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setHydrationPopup(null)}
                className="w-full py-2 text-[11px] text-zinc-400"
              >
                Fechar
              </button>
            </div>
          </div>
        );
      })()}
    </>
  );
}
