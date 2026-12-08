import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { formatIsoDateKey, formatShortDatePt, getTodayKey } from '../utils/dates.js';
import { DAYS_SHORT, MONTHS_PT } from '../data/constants.js';

export const AlarmCalendarPicker = ({ selectedDates = [], onToggleDate }) => {
  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());

  const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const todayKey = getTodayKey();

  const cells = [];
  for (let i = 0; i < firstDayOfMonth; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  return (
    <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-3 space-y-2.5">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={prevMonth}
          className="p-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <span className="text-xs font-bold text-zinc-100">
          {MONTHS_PT[viewMonth]} {viewYear}
        </span>
        <button
          type="button"
          onClick={nextMonth}
          className="p-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold text-zinc-500">
        {DAYS_SHORT.map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {cells.map((day, idx) => {
          if (!day) return <div key={'empty-' + idx} className="h-8" />;
          const key = formatIsoDateKey(viewYear, viewMonth, day);
          const isSelected = selectedDates.includes(key);
          const isToday = key === todayKey;

          return (
            <button
              key={key}
              type="button"
              onClick={() => onToggleDate(key)}
              className={'h-8 rounded-lg text-xs font-semibold tabular-nums transition border ' + (
                isSelected
                  ? 'bg-emerald-500 text-zinc-950 border-emerald-400 font-bold'
                  : isToday
                  ? 'bg-zinc-900 text-emerald-400 border-emerald-500/40'
                  : 'bg-zinc-900/60 text-zinc-300 border-zinc-800/70 hover:border-zinc-700'
              )}
            >
              {day}
            </button>
          );
        })}
      </div>

      {selectedDates.length > 0 && (
        <div className="pt-1 border-t border-zinc-800/70 flex flex-wrap gap-1">
          {[...selectedDates].sort().map((k) => (
            <span
              key={k}
              className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 tabular-nums"
            >
              {formatShortDatePt(k)}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};
