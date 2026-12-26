import { useEffect, useMemo, useState } from 'react';
import { BellRing, Check, Volume2, VolumeX } from 'lucide-react';
import { FINANCE_EXPENSE_TYPES } from '../../utils/financeHelpers.js';
import { FinanceCategoryIcon, PriorityEmblemIcon } from '../../components/icons.jsx';

/** Tela do alarme tocando (dispensar, soneca, ações). */
export default function AlarmRingingOverlay({ ctx }) {
  const {
    addXp,
    applyMuteState,
    dismissAlarmCompletely,
    formatBRL,
    handleToggleTodo,
    ringingAlarm,
    setDismissedAlarmKey,
    setRingingAlarm,
    setState,
    soundMuted,
    state,
    triggerToast
  } = ctx;

  const [answer, setAnswer] = useState('');
  const challengeAlarm = (state.alarms || []).find((a) => a.id === ringingAlarm?.id && a.dismissChallenge && !a.linkedTodoId);
  // Uma conta nova a cada vez que o alarme toca.
  const [sumA, sumB] = useMemo(() => [0, 0].map(() => 12 + Math.floor(Math.random() * 78)), [ringingAlarm?.id, ringingAlarm?.time]);
  useEffect(() => setAnswer(''), [ringingAlarm?.id, ringingAlarm?.time]);
  const locked = Boolean(challengeAlarm) && Number(answer) !== sumA + sumB;

  return (
    <>
      {ringingAlarm && (() => {
        const rawAlarmId = String(ringingAlarm.id || '');
        const inferredTodoId = ringingAlarm.linkedTodoId
          || (rawAlarmId.startsWith('alarm-todo-') ? rawAlarmId.replace(/^alarm-todo-/, '') : null)
          || (rawAlarmId.startsWith('al_todo_') ? rawAlarmId.replace(/^al_todo_/, '') : null);
        const cleanRingLabel = String(ringingAlarm.label || '').split(' — Fazer:')[0].trim();
        const linkedTodo = inferredTodoId
          ? (Array.isArray(state.todos) ? state.todos : []).find((t) => t.id === inferredTodoId)
          : (Array.isArray(state.todos)
              ? state.todos.find((t) => !t.completed && t.alarmEnabled && t.dueTime === ringingAlarm.time && cleanRingLabel && String(t.title || '').trim() === cleanRingLabel)
              : null);
        const linkedFinance = ringingAlarm.linkedFinanceId
          ? (Array.isArray(state.finances?.entries) ? state.finances.entries : []).find((en) => en.id === ringingAlarm.linkedFinanceId)
          : null;
        const hasAnySubtasks = (Array.isArray(linkedTodo?.subtasks) && linkedTodo.subtasks.length > 0)
          || (Array.isArray(ringingAlarm.taskSubtasks) && ringingAlarm.taskSubtasks.length > 0);
        const isTaskMode = Boolean(ringingAlarm.isTaskAlarm || inferredTodoId || linkedTodo || hasAnySubtasks);
        const isFinanceMode = Boolean(ringingAlarm.isFinanceAlarm || ringingAlarm.linkedFinanceId || linkedFinance);
        const finCatId = linkedFinance?.expenseType || ringingAlarm.financeCategory || 'essencial';
        const finCatObj = FINANCE_EXPENSE_TYPES.find((t) => t.id === finCatId) || FINANCE_EXPENSE_TYPES[0];
        const prioId = linkedTodo?.priority || ringingAlarm.taskPriority || 'medium';
        const prioVisual = {
          high: {
            label: 'Prioridade alta',
            badge: 'bg-red-500/20 text-red-300 border-red-500/45'
          },
          medium: {
            label: 'Prioridade média',
            badge: 'bg-amber-500/20 text-amber-300 border-amber-500/45'
          },
          low: {
            label: 'Prioridade baixa',
            badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/45'
          }
        }[prioId] || {
          label: 'Prioridade média',
          badge: 'bg-amber-500/20 text-amber-300 border-amber-500/45'
        };

        const alarmSubs = Array.isArray(linkedTodo?.subtasks) && linkedTodo.subtasks.length > 0
          ? linkedTodo.subtasks
          : (Array.isArray(ringingAlarm.taskSubtasks) ? ringingAlarm.taskSubtasks : []);

        const toggleRingingSubtask = (subId) => {
          setRingingAlarm((prev) => {
            if (!prev) return prev;
            const currentSubs = Array.isArray(prev.taskSubtasks) ? prev.taskSubtasks : [];
            return {
              ...prev,
              taskSubtasks: currentSubs.map((s) => (s.id === subId ? { ...s, done: !s.done } : s))
            };
          });
          const targetTodoId = linkedTodo?.id || ringingAlarm?.linkedTodoId || ringingAlarm?.todoId;
          if (targetTodoId) {
            setState((prev) => ({
              ...prev,
              todos: (Array.isArray(prev.todos) ? prev.todos : []).map((td) => {
                if (td.id !== targetTodoId) return td;
                const subs = Array.isArray(td.subtasks) ? td.subtasks : [];
                return {
                  ...td,
                  subtasks: subs.map((s) => (s.id === subId ? { ...s, done: !s.done } : s))
                };
              })
            }));
          }
        };

        return (
          <div className="fixed inset-0 z-50 bg-black/95 backdrop-blur-xl flex flex-col items-center justify-center p-6 text-center overflow-y-auto">
            {isFinanceMode ? (
              <>
                <div className={'w-20 h-20 rounded-3xl border flex items-center justify-center mb-3 ' + finCatObj.badge}>
                  <FinanceCategoryIcon categoryId={finCatId} className="w-10 h-10" />
                </div>
                <span className={'text-xs font-extrabold uppercase tracking-wider px-3 py-1 rounded-full border mb-2 ' + finCatObj.badge}>
                  Finanças • {finCatObj.label}
                </span>
              </>
            ) : isTaskMode ? (
              <>
                <div className="mb-3 flex items-center justify-center">
                  <PriorityEmblemIcon priority={prioId} size={76} />
                </div>
                <span className={'text-xs font-extrabold uppercase tracking-wider px-3 py-1 rounded-full border mb-2 ' + prioVisual.badge}>
                  {prioVisual.label}
                </span>
              </>
            ) : (
              <>
                <div className="w-24 h-24 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center mb-6 animate-bounce">
                  <BellRing className="w-12 h-12 text-emerald-400" />
                </div>
                {ringingAlarm.rotative && (
                  <span className="text-xs font-bold uppercase tracking-widest text-emerald-400 mb-2">
                    SEMANA {state.currentRotationWeek}
                  </span>
                )}
              </>
            )}

            <h2 className="text-5xl font-bold tabular-nums tracking-tight mb-3">
              {ringingAlarm.time}
            </h2>
            {isFinanceMode ? (
              <div className="w-full max-w-xs bg-zinc-900/95 border border-zinc-800 rounded-2xl p-4 mb-5 text-center space-y-1.5">
                <p className="text-zinc-100 font-bold text-base leading-snug">
                  {linkedFinance?.title || ringingAlarm.label}
                </p>
                {linkedFinance && (
                  <p className="text-xl font-extrabold tabular-nums text-emerald-300">
                    {formatBRL(linkedFinance.amount)}
                  </p>
                )}
                {linkedFinance?.dueDate && (
                  <p className="text-xs text-zinc-400 tabular-nums">
                    Vencimento: {linkedFinance.dueDate.split('-').reverse().join('/')}
                  </p>
                )}
              </div>
            ) : (
              ringingAlarm.label && (
                <p className="text-zinc-200 font-semibold text-base mb-4 max-w-xs">
                  {String(ringingAlarm.label).split(' — Fazer:')[0]}
                </p>
              )
            )}

            {isTaskMode && alarmSubs.length > 0 && (
              <div className="w-full max-w-xs bg-zinc-900/90 border border-zinc-800 rounded-2xl p-3.5 mb-5 text-left space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
                  Marcar o que já foi feito
                </span>
                {alarmSubs.map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => toggleRingingSubtask(sub.id)}
                    className="w-full flex items-center gap-2.5 py-1 text-left"
                  >
                    <span className={'w-4 h-4 rounded border flex items-center justify-center shrink-0 transition ' + (
                      sub.done
                        ? 'bg-emerald-400 border-emerald-300 text-zinc-950'
                        : 'border-zinc-600 bg-zinc-950 text-transparent'
                    )}>
                      <Check className="w-3 h-3" />
                    </span>
                    <span className={'text-xs font-medium ' + (sub.done ? 'line-through text-zinc-500' : 'text-zinc-200')}>
                      {sub.text}
                    </span>
                  </button>
                ))}
              </div>
            )}

            <button
              onClick={() => applyMuteState(!soundMuted)}
              className="mb-5 px-4 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-semibold text-zinc-200 flex items-center gap-2 active:scale-95"
            >
              {soundMuted ? (
                <>
                  <VolumeX className="w-4 h-4 text-rose-400" />
                  <span>Ativar som</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-4 h-4 text-emerald-400" />
                  <span>Silenciar</span>
                </>
              )}
            </button>

            {challengeAlarm && (
              <label className="w-full max-w-xs mb-4 block space-y-2">
                <span className="text-lg font-bold text-zinc-100 block">Quanto é {sumA} + {sumB}?</span>
                <input
                  type="number"
                  inputMode="numeric"
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  placeholder="Resposta"
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-center text-lg text-zinc-100"
                />
              </label>
            )}

            <button
              disabled={locked}
              onClick={async () => {
                const sig = `${ringingAlarm.id || 'native'}|${ringingAlarm.time || ''}|${ringingAlarm.label || ''}`;
                setDismissedAlarmKey(sig);
                await dismissAlarmCompletely();
                if (isFinanceMode && linkedFinance) {
                  setState((prev) => {
                    const curFin = prev.finances || { totalBalance: 0, entries: [] };
                    return {
                      ...prev,
                      finances: {
                        ...curFin,
                        entries: (curFin.entries || []).map((en) =>
                          en.id === linkedFinance.id ? { ...en, paid: true, alarmEnabled: false } : en
                        )
                      }
                    };
                  });
                  triggerToast('Despesa marcada como PAGA');
                } else if (isTaskMode && linkedTodo && !linkedTodo.completed) {
                  handleToggleTodo(linkedTodo.id);
                } else {
                  addXp(ringingAlarm.xpReward || 50, isTaskMode ? 'Tarefa concluída' : 'Despertar pontual');
                }
                setRingingAlarm(null);
              }}
              className="w-full max-w-xs py-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-base transition active:scale-95 disabled:opacity-40"
            >
              {isFinanceMode
                ? 'PAGO'
                : isTaskMode
                  ? 'Tarefa concluída'
                  : 'Desligar'}
            </button>
            {isFinanceMode && (
              <button
                type="button"
                onClick={async () => {
                  const sig = `${ringingAlarm.id || 'native'}|${ringingAlarm.time || ''}|${ringingAlarm.label || ''}`;
                  setDismissedAlarmKey(sig);
                  await dismissAlarmCompletely();
                  if (linkedFinance) {
                    const snoozeDate = new Date(Date.now() + 30 * 60 * 1000);
                    const nextHH = String(snoozeDate.getHours()).padStart(2, '0');
                    const nextMM = String(snoozeDate.getMinutes()).padStart(2, '0');
                    const nextTimeStr = `${nextHH}:${nextMM}`;
                    setState((prev) => {
                      const curFin = prev.finances || { totalBalance: 0, entries: [] };
                      return {
                        ...prev,
                        finances: {
                          ...curFin,
                          entries: (curFin.entries || []).map((en) =>
                            en.id === linkedFinance.id
                              ? { ...en, alarmEnabled: true, alarmTime: nextTimeStr, paid: false }
                              : en
                          )
                        }
                      };
                    });
                    triggerToast(`Alarme adiado por 30 min (${nextTimeStr})`);
                  }
                  setRingingAlarm(null);
                }}
                className="w-full max-w-xs mt-3 py-4 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border-2 border-amber-500/70 text-zinc-100 font-bold text-base transition active:scale-95"
              >
                Adiar 30 minutos
              </button>
            )}
          </div>
        );
      })()}
    </>
  );
}
