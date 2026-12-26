import { useState } from 'react';
import { Ruler, Trash2 } from 'lucide-react';
import BottomSheet from './BottomSheet.jsx';
import CollapsibleHeader from './CollapsibleHeader.jsx';
import TrendChart from './TrendChart.jsx';
import { useCollapseOnBackground } from '../utils/backgroundCollapse.js';
import { getTodayKey } from '../utils/dates.js';
import { daysBetween, formatDayLabel } from '../utils/history.js';
import { MEASURE_FIELDS, normalizeMeasures } from '../utils/bodyMeasures.js';

const fmt = (v) => String(v).replace('.', ',');

export default function MeasuresCard({ state, setState, className, triggerToast }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState({});
  const [field, setField] = useState('waist');
  useCollapseOnBackground(() => setOpen(false));
  const today = getTodayKey();
  const log = normalizeMeasures(state.bodyMeasures);
  const points = log.filter((e) => e[field]);
  const label = MEASURE_FIELDS.find((f) => f.id === field).label;
  const last = points[points.length - 1];

  const register = () => {
    const entry = { date: today, ...draft };
    if (normalizeMeasures([entry]).length === 0) { triggerToast('Preencha ao menos uma medida'); return; }
    setState((prev) => ({ ...prev, bodyMeasures: normalizeMeasures([...(prev.bodyMeasures || []), entry]) }));
    setDraft({});
    triggerToast('Medidas registradas');
  };
  const remove = (date) => setState((prev) => ({
    ...prev,
    bodyMeasures: normalizeMeasures(prev.bodyMeasures).map((e) => {
      if (e.date !== date) return e;
      const { [field]: _removed, ...rest } = e;
      return rest;
    }).filter((e) => Object.keys(e).length > 1)
  }));

  return (
    <section className={className}>
      <CollapsibleHeader icon={Ruler} title="Medidas corporais"
        summary={last ? `${label}: ${fmt(last[field])} cm` : 'Sem medidas registradas'}
        open={open} onToggle={() => setOpen((v) => !v)} />
      <BottomSheet open={open} onClose={() => setOpen(false)} title="Medidas corporais">
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-2">
            {MEASURE_FIELDS.map((f) => (
              <label key={f.id} className="text-[11px] text-zinc-400">
                {f.label} (cm)
                <input type="text" inputMode="decimal" maxLength={5} value={draft[f.id] || ''}
                  onChange={(e) => setDraft((d) => ({ ...d, [f.id]: e.target.value.replace(/[^0-9.,]/g, '') }))}
                  className="mt-1 w-full bg-zinc-950 border border-zinc-800 rounded-xl px-2 py-2 text-xs font-bold text-zinc-100 tabular-nums" />
              </label>
            ))}
            <button type="button" onClick={register} className="self-end py-2 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-extrabold active:scale-95">Registrar</button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {MEASURE_FIELDS.map((f) => (
              <button key={f.id} type="button" onClick={() => setField(f.id)}
                className={'px-3 py-1.5 rounded-full border text-[11px] font-bold ' + (field === f.id ? 'bg-emerald-500 text-zinc-950 border-emerald-400' : 'bg-zinc-950/70 text-zinc-300 border-zinc-700')}>
                {f.label}
              </button>
            ))}
          </div>
          <TrendChart type="line" color="rgb(var(--c-emerald-400, 52 211 153))" formatValue={(v) => `${fmt(Math.round(v * 10) / 10)} cm`}
            ariaLabel={`Gráfico da medida: ${label}`}
            data={points.map((e) => ({ key: e.date, label: formatDayLabel(e.date), value: e[field], x: -daysBetween(e.date, today) }))} />
          {points.length > 0 && (
            <ul className="divide-y divide-zinc-800 rounded-xl border border-zinc-800 overflow-hidden">
              {points.slice(-10).reverse().map((e) => (
                <li key={e.date} className="flex items-center justify-between px-3 py-2 text-xs bg-zinc-950/50">
                  <span className="text-zinc-400 tabular-nums">{e.date.split('-').reverse().join('/')}</span>
                  <span className="font-bold text-zinc-100 tabular-nums">{fmt(e[field])} cm</span>
                  <button type="button" onClick={() => remove(e.date)} aria-label="Apagar registro" className="p-1 text-zinc-500 active:text-red-400"><Trash2 className="w-3.5 h-3.5" /></button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </BottomSheet>
    </section>
  );
}
