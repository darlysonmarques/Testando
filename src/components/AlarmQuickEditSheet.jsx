import { PickerInput } from './Themed.jsx';
import { useState } from 'react';
import { Bell } from 'lucide-react';
import BottomSheet from './BottomSheet.jsx';
import { getTodayKey } from '../utils/dates.js';
import {
  applyFinanceQuickEdit,
  applyTaskQuickEdit,
  getFinanceAlarmDateKey,
  validateTaskQuickEdit
} from '../utils/alarmQuickEdit.js';

const INPUT_CLASS =
  'w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-2 text-sm text-zinc-100 tabular-nums focus:outline-none focus:border-emerald-500/50';

const formatDateBr = (key) => (key ? key.split('-').reverse().join('/') : '');

/**
 * Sheet compacto para ajustar o alarme de uma tarefa ou despesa sem sair da aba Alarmes.
 * A edição completa continua na aba de origem (botão "Editar tudo").
 */
export default function AlarmQuickEditSheet({
  target,
  state,
  setState,
  triggerToast,
  findAlarmSlotConflict,
  renderRedConflictCard,
  formatBRL,
  onClose,
  onOpenFull
}) {
  const isTask = target?.source === 'task';
  const todo = isTask ? (state.todos || []).find((t) => t.id === target.id) : null;
  const entry = !isTask ? (state.finances?.entries || []).find((e) => e.id === target?.id) : null;
  const item = todo || entry;

  const [time, setTime] = useState(
    isTask ? String(todo?.dueTime || '') : (/^\d{2}:\d{2}$/.test(entry?.alarmTime || '') ? entry.alarmTime : '09:00')
  );
  const [date, setDate] = useState(isTask ? String(todo?.dueDate || '') : '');
  const [advance, setAdvance] = useState(entry?.alarmAdvance === '1_day_before' ? '1_day_before' : 'same_day');
  const [alarmEnabled, setAlarmEnabled] = useState(Boolean(item?.alarmEnabled));
  const [conflict, setConflict] = useState(null);

  if (!item) return null;

  const clearConflict = () => setConflict(null);
  const weekType = state.currentRotationWeek;
  const conflictArgs = {
    weekType,
    alarmsList: state.alarms,
    todosList: state.todos,
    financesEntries: state.finances?.entries || []
  };

  const handleSave = () => {
    if (isTask) {
      const err = validateTaskQuickEdit({ time, date, alarmEnabled });
      if (err) {
        triggerToast(err);
        return;
      }
      if (alarmEnabled) {
        const found = findAlarmSlotConflict({
          ...conflictArgs,
          dateKey: date || getTodayKey(),
          timeHHMM: time,
          ignoreLinkedTodoId: todo.id
        });
        if (found) {
          setConflict(found);
          return;
        }
      }
      setState((prev) => applyTaskQuickEdit(prev, todo.id, { time, date, alarmEnabled }));
      triggerToast(alarmEnabled ? `Alarme da tarefa reagendado (${time})` : 'Alarme da tarefa desligado');
      onClose();
      return;
    }

    const cleanTime = /^\d{2}:\d{2}$/.test(time) ? time : '';
    if (alarmEnabled && !cleanTime) {
      triggerToast('Defina uma hora para ativar o alarme');
      return;
    }
    if (alarmEnabled) {
      const found = findAlarmSlotConflict({
        ...conflictArgs,
        dateKey: getFinanceAlarmDateKey({ ...entry, alarmAdvance: advance }),
        timeHHMM: cleanTime,
        ignoreFinanceId: entry.id
      });
      if (found) {
        setConflict(found);
        return;
      }
    }
    setState((prev) => applyFinanceQuickEdit(prev, entry.id, { time: cleanTime, advance, alarmEnabled }));
    triggerToast(alarmEnabled ? `Alarme da despesa reagendado (${cleanTime})` : 'Alarme da despesa desligado');
    onClose();
  };

  const originText = isTask ? 'Tarefas' : 'Finanças';
  const subtitle = isTask
    ? item.title || 'Tarefa'
    : `${item.title || 'Despesa'} • ${formatBRL ? formatBRL(item.amount) : item.amount}`;

  return (
    <BottomSheet open onClose={onClose} title="Editar alarme" subtitle={`${originText} • ${subtitle}`}>
      <div className="space-y-3">
        <button
          type="button"
          onClick={() => {
            setAlarmEnabled((v) => !v);
            clearConflict();
          }}
          className={'w-full flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 transition ' + (
            alarmEnabled
              ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
              : 'bg-zinc-900 border-zinc-800 text-zinc-400'
          )}
        >
          <span className="flex items-center gap-2 text-xs font-bold">
            <Bell className="w-4 h-4" />
            {alarmEnabled ? 'Alarme ligado' : 'Alarme desligado'}
          </span>
          <span className="text-[10px] font-bold uppercase tracking-wider">
            {alarmEnabled ? 'Toque para desligar' : 'Toque para ligar'}
          </span>
        </button>

        <label className="block space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Horário</span>
          <PickerInput
            type="time"
            value={time}
            onChange={(e) => {
              setTime(e.target.value);
              clearConflict();
            }}
            style={{ colorScheme: 'dark' }}
            className={INPUT_CLASS}
          />
        </label>

        {isTask ? (
          <label className="block space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
              Data (vazio = sem data)
            </span>
            <div className="flex items-center gap-2">
              <PickerInput
                type="date"
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  clearConflict();
                }}
                style={{ colorScheme: 'dark' }}
                className={INPUT_CLASS}
              />
              {date && (
                <button
                  type="button"
                  onClick={() => {
                    setDate('');
                    clearConflict();
                  }}
                  className="px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-zinc-300 text-xs font-bold shrink-0"
                >
                  Limpar
                </button>
              )}
            </div>
          </label>
        ) : (
          <div className="space-y-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
              Quando avisar{item.dueDate ? ` (vence em ${formatDateBr(item.dueDate)})` : ''}
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              {[
                { id: 'same_day', label: 'No dia' },
                { id: '1_day_before', label: '1 dia antes' }
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setAdvance(opt.id);
                    clearConflict();
                  }}
                  className={'py-2 rounded-xl border text-xs font-bold transition ' + (
                    advance === opt.id
                      ? 'bg-emerald-500 text-zinc-950 border-emerald-500'
                      : 'bg-zinc-900 border-zinc-800 text-zinc-300'
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {renderRedConflictCard(conflict, clearConflict)}

        <div className="grid grid-cols-2 gap-2 pt-1 text-xs font-bold">
          <button
            type="button"
            onClick={onOpenFull}
            className="py-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-zinc-200 hover:bg-zinc-800 transition"
          >
            Editar tudo em {originText}
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="py-2.5 rounded-xl bg-emerald-500 text-zinc-950 hover:bg-emerald-400 transition"
          >
            Salvar
          </button>
        </div>
      </div>
    </BottomSheet>
  );
}
