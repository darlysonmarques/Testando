import { Bell, CheckCircle2, X } from 'lucide-react';
import { addSnooze } from '../../utils/pending.js';

const ACTION_LABEL = { bill: 'Pagar', subscription: 'Pagar', debt: 'Abrir', todo: 'Concluir', workout: 'Iniciar', water: '+250 ml', routine: 'Concluir', groom: 'Feito', weight: 'Atualizar', budget: 'Ver' };

// Os dois botões dividem a largura do item; só a cor do texto muda.
const BTN = 'flex-1 min-w-0 h-9 flex items-center justify-center rounded-xl bg-zinc-950 border border-zinc-800 text-[11px] font-bold whitespace-nowrap';

/** Central de pendências: o que precisa de ação agora. */
export default function NotificationsCenterModal({ ctx }) {
  const {
    consumeDrink,
    handleMarkSubscriptionPaid,
    handleOpenNotificationItem,
    handleToggleFinancePaid,
    handleToggleSelfCareDoneToday,
    handleToggleSelfCareGroomDoneToday,
    handleToggleTodo,
    nightMode,
    notificationsCenterOpen,
    pending,
    setActiveTab,
    setNotificationsCenterOpen,
    setShowBiometricsSection,
    setState,
    startActiveWorkoutSession,
    state
  } = ctx;

  if (!notificationsCenterOpen) return null;

  const open = (item) => {
    if (item.type === 'weight') setShowBiometricsSection(true);
    handleOpenNotificationItem({ targetRoute: item.route });
  };

  const snooze = (item) => setState((prev) => ({ ...prev, pendingSnoozes: addSnooze(prev.pendingSnoozes, item) }));
  const restoreSnoozed = () => setState((prev) => ({ ...prev, pendingSnoozes: {} }));

  const resolve = (item) => {
    if (item.type === 'bill') handleToggleFinancePaid(item.refId);
    else if (item.type === 'subscription') handleMarkSubscriptionPaid(item.refId, item.periodKey, item.dueDate);
    else if (item.type === 'todo') handleToggleTodo(item.refId);
    else if (item.type === 'routine') handleToggleSelfCareDoneToday(item.refId);
    else if (item.type === 'groom') handleToggleSelfCareGroomDoneToday(item.refId);
    else if (item.type === 'water') consumeDrink({ name: 'Água', amountMl: 250, icon: 'water', color: '#38BDF8' });
    else if (item.type === 'workout') {
      const routine = (state.routines || []).find((r) => r.id === item.refId);
      if (!routine) return;
      setNotificationsCenterOpen(false);
      setActiveTab('workout');
      startActiveWorkoutSession(routine);
    } else open(item);
  };

  const sections = [
    { id: 'late', label: 'Atrasado', tone: 'text-rose-400', items: pending.late },
    { id: 'due', label: 'Hoje', tone: 'text-emerald-400', items: pending.due },
    { id: 'attention', label: 'Atenção', tone: 'text-amber-400', items: pending.attention },
    { id: 'upcoming', label: 'Amanhã', tone: 'text-zinc-400', items: pending.upcoming }
  ].filter((s) => s.items.length > 0);

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-start sm:items-center justify-center p-3 pt-6 overflow-y-auto">
      <div className={"w-full max-w-md " + (nightMode ? "bg-zinc-950" : "bg-fundo-cartao") + " border border-zinc-800 rounded-3xl p-4 space-y-3.5 max-h-[88vh] flex flex-col shadow-2xl"}>
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-zinc-800">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 flex items-center justify-center shrink-0">
              <Bell className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-extrabold text-zinc-100">Pendências</h3>
          </div>
          <button
            type="button"
            onClick={() => setNotificationsCenterOpen(false)}
            aria-label="Fechar pendências"
            className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-100 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-4 pr-0.5">
          {sections.length === 0 ? (
            <div className="py-10 flex flex-col items-center gap-2">
              <CheckCircle2 className="w-8 h-8 text-emerald-400" />
              <p className="text-sm font-bold text-zinc-200">Tudo em dia</p>
            </div>
          ) : (
            sections.map((section) => (
              <div key={section.id} className="space-y-2">
                <p className={'text-[10px] font-extrabold uppercase tracking-wider ' + section.tone}>{section.label}</p>
                {section.items.map((item) => (
                  <div key={item.key} className="p-3 rounded-2xl border border-zinc-800 bg-zinc-900/80 space-y-2.5">
                    <button type="button" onClick={() => open(item)} className="block w-full min-w-0 text-left space-y-0.5">
                      <p className="text-xs font-bold text-zinc-100 leading-snug apx-wrap line-clamp-2">{item.title}</p>
                      <p className="text-[11px] text-zinc-400 leading-snug tabular-nums">{item.detail}</p>
                    </button>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => snooze(item)} className={BTN + ' text-zinc-400'}>
                        Adiar
                      </button>
                      <button
                        type="button"
                        onClick={() => resolve(item)}
                        className={BTN + ' text-emerald-300'}
                      >
                        {ACTION_LABEL[item.type]}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ))
          )}
          {pending.snoozedCount > 0 && (
            <button type="button" onClick={restoreSnoozed} className="w-full py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-[11px] font-bold text-zinc-400">
              Mostrar adiadas ({pending.snoozedCount})
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
