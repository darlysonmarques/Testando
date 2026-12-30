import { ThemedSelect } from './Themed.jsx';
import { useState } from 'react';
import { Check, ChevronRight } from 'lucide-react';
import BottomSheet from './BottomSheet.jsx';
import EisenhowerHelp from './EisenhowerHelp.jsx';
import {
  EISENHOWER_QUADRANTS,
  MATRIX_SORT_OPTIONS,
  getQuadrantInfo,
  getTodoQuadrantId,
  sortMatrixTodos,
  summarizeMatrixTodos
} from '../utils/eisenhower.js';

// Visual da Matriz de Eisenhower. Não guarda dados nem tem regra própria:
// recebe as tarefas já filtradas pela aba Tarefas (mesma busca, Área, Prioridade e visão da lista)
// e devolve as ações pelos mesmos handlers da lista (concluir, reclassificar, editar).

const PREVIEW_COUNT = 3;

// Tons discretos por quadrante, no mesmo padrão dos badges do app.
const TONES = {
  q1: { box: 'border-rose-500/30 bg-rose-950/15', code: 'bg-rose-500/15 text-rose-300 border-rose-500/30' },
  q2: { box: 'border-sky-500/30 bg-sky-950/15', code: 'bg-sky-500/15 text-sky-300 border-sky-500/30' },
  q3: { box: 'border-amber-500/30 bg-amber-950/10', code: 'bg-amber-500/15 text-amber-300 border-amber-500/30' },
  q4: { box: 'border-zinc-700/70 bg-zinc-900/50', code: 'bg-zinc-700/40 text-zinc-300 border-zinc-600/40' },
  none: { box: 'border-zinc-800 border-dashed bg-zinc-950/40', code: 'bg-zinc-800 text-zinc-400 border-zinc-700' }
};

const NONE_INFO = { id: 'none', code: '?', label: 'Sem classificação', description: 'Ainda não classificadas' };

function CheckButton({ item, overdue, onToggle }) {
  return (
    <button
      type="button"
      onClick={() => onToggle(item.id)}
      aria-label={item.completed ? 'Reabrir tarefa' : 'Concluir tarefa'}
      className={'mt-0.5 w-5 h-5 rounded-lg border flex items-center justify-center shrink-0 transition ' + (
        item.completed
          ? 'bg-emerald-400 border-emerald-300 text-zinc-950'
          : overdue
          ? 'border-rose-400 bg-rose-500/15 text-transparent'
          : 'border-zinc-600 bg-zinc-900 text-transparent hover:border-emerald-400'
      )}
    >
      <Check className="w-3.5 h-3.5" />
    </button>
  );
}

export default function TodoMatrix({
  todos,
  includeCompleted,
  isOverdue,
  formatDueBadge,
  onToggle,
  onReclassify,
  onEditInList,
  sortMode = 'due',
  onSortChange
}) {
  const [openId, setOpenId] = useState(null); // 'q1'..'q4' | 'none' | null
  const [pickerTodoId, setPickerTodoId] = useState(null);

  const list = Array.isArray(todos) ? todos : [];
  const summary = summarizeMatrixTodos(list, isOverdue);
  const groups = { q1: [], q2: [], q3: [], q4: [], none: [] };
  list.forEach((t) => {
    groups[getTodoQuadrantId(t) || 'none'].push(t);
  });
  Object.keys(groups).forEach((id) => {
    groups[id] = sortMatrixTodos(groups[id], sortMode);
  });
  // A contagem e a prévia mostram só o que falta fazer, exceto na visão "Feitas".
  const visible = (id) => groups[id].filter((t) => includeCompleted || !t.completed);

  const openInfo = openId === 'none' ? NONE_INFO : getQuadrantInfo(openId);
  const openTodos = openId ? groups[openId] : [];
  const openPending = openTodos.filter((t) => !t.completed);
  const openDone = openTodos.filter((t) => t.completed);

  const closeSheet = () => {
    setOpenId(null);
    setPickerTodoId(null);
  };

  const renderQuadrant = (info, { wide = false } = {}) => {
    const items = visible(info.id);
    const tone = TONES[info.id];
    return (
      <div key={info.id} className={'rounded-2xl border p-2.5 min-w-0 flex flex-col gap-2 ' + tone.box}>
        <button
          type="button"
          onClick={() => setOpenId(info.id)}
          className="flex items-start justify-between gap-2 text-left w-full"
          aria-label={`Abrir ${info.label}`}
        >
          <span className="min-w-0">
            <span className="flex items-center gap-1.5 flex-wrap">
              <span className={'px-1.5 py-0.5 rounded border text-[10px] font-extrabold ' + tone.code}>{info.code}</span>
              <span className="text-xs font-bold text-zinc-100 apx-wrap">{info.label}</span>
            </span>
            <span className="block text-[10px] text-zinc-500 mt-0.5 apx-wrap">{info.description}</span>
          </span>
          <span className="flex items-center gap-0.5 shrink-0 text-zinc-300">
            <span className="text-base font-extrabold leading-none">{items.length}</span>
            <ChevronRight className="w-3.5 h-3.5 text-zinc-500" />
          </span>
        </button>

        {items.length === 0 ? (
          <p className="text-[10px] text-zinc-600">Nenhuma tarefa</p>
        ) : (
          <div className={wide ? 'grid grid-cols-2 gap-x-2 gap-y-1.5' : 'space-y-1.5'}>
            {items.slice(0, PREVIEW_COUNT).map((item) => {
              const overdue = isOverdue(item);
              return (
                <div key={item.id} className="flex items-start gap-1.5 min-w-0">
                  <CheckButton item={item} overdue={overdue} onToggle={onToggle} />
                  <button
                    type="button"
                    onClick={() => setOpenId(info.id)}
                    className={'text-[11px] font-semibold leading-snug text-left min-w-0 [overflow-wrap:anywhere] ' + (
                      item.completed ? 'line-through text-zinc-500' : overdue ? 'text-rose-200' : 'text-zinc-200'
                    )}
                  >
                    {item.title}
                    {formatDueBadge(item) && (
                      <span className="block text-[10px] font-normal text-zinc-500">{formatDueBadge(item)}</span>
                    )}
                  </button>
                </div>
              );
            })}
            {items.length > PREVIEW_COUNT && (
              <button
                type="button"
                onClick={() => setOpenId(info.id)}
                className="text-[10px] font-bold text-zinc-400 hover:text-zinc-200"
              >
                +{items.length - PREVIEW_COUNT} {items.length - PREVIEW_COUNT === 1 ? 'tarefa' : 'tarefas'}
              </button>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderRow = (item) => {
    const overdue = isOverdue(item);
    const due = formatDueBadge(item);
    const current = getTodoQuadrantId(item) || 'none';
    const pickerOpen = pickerTodoId === item.id;
    return (
      <div
        key={item.id}
        className={'rounded-2xl border p-2.5 space-y-2 ' + (
          overdue ? 'bg-rose-950/30 border-rose-500/50' : 'bg-zinc-950/75 border-zinc-800/80'
        )}
      >
        <div className="flex items-start gap-2">
          <CheckButton item={item} overdue={overdue} onToggle={onToggle} />
          <div className="min-w-0 flex-1">
            <p className={'text-xs font-bold leading-snug [overflow-wrap:anywhere] ' + (
              item.completed ? 'line-through text-zinc-500' : overdue ? 'text-rose-200' : 'text-zinc-100'
            )}>
              {item.title}
            </p>
            {(due || overdue) && (
              <p className="text-[10px] text-zinc-500 mt-0.5 apx-wrap">
                {due}
                {overdue && <span className="text-rose-300 font-bold">{due ? ' • ' : ''}Atrasada</span>}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setPickerTodoId(pickerOpen ? null : item.id)}
            aria-expanded={pickerOpen}
            className="px-2 py-1 rounded-lg border border-zinc-800 bg-zinc-900 text-[10px] font-bold text-zinc-300"
          >
            Mover de quadrante
          </button>
          <button
            type="button"
            onClick={() => {
              closeSheet();
              onEditInList(item);
            }}
            className="px-2 py-1 rounded-lg border border-zinc-800 bg-zinc-900 text-[10px] font-bold text-zinc-300"
          >
            Editar e opções
          </button>
        </div>

        {pickerOpen && (
          <div className="grid grid-cols-2 gap-1.5">
            {[...EISENHOWER_QUADRANTS, NONE_INFO].map((q) => (
              <button
                key={q.id}
                type="button"
                onClick={() => {
                  if (q.id !== current) {
                    onReclassify(item.id, q.id === 'none' ? { important: null, urgent: null } : { important: q.important, urgent: q.urgent });
                  }
                  setPickerTodoId(null);
                }}
                className={'py-1.5 px-2 rounded-xl border text-[11px] font-bold apx-wrap transition text-left ' + (
                  q.id === current
                    ? TONES[q.id].code + ' ring-1 ring-white/15'
                    : 'bg-zinc-950/70 border-zinc-800 text-zinc-400'
                )}
              >
                {q.id === 'none' ? q.label : `${q.code} · ${q.label}`}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-2">
      {/* Indicadores: calculados a partir das tarefas filtradas que a matriz está mostrando */}
      <div className="grid grid-cols-3 gap-1.5">
        {[
          { label: 'Pendentes', value: summary.pending, tone: 'text-zinc-100' },
          { label: 'Atrasadas', value: summary.overdue, tone: summary.overdue > 0 ? 'text-rose-300' : 'text-zinc-100' },
          { label: 'Concluídas', value: summary.done, tone: 'text-zinc-100' }
        ].map((s) => (
          <div key={s.label} className="rounded-xl border border-zinc-800 bg-zinc-950/60 px-2.5 py-1.5 min-w-0">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-zinc-500 apx-wrap">{s.label}</p>
            <p className={'text-base font-extrabold leading-tight ' + s.tone}>{s.value}</p>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between gap-2 px-1">
        <EisenhowerHelp label="Como funciona" />
        <label className="flex items-center gap-2">
        <span className="text-[10px] font-extrabold uppercase tracking-wider text-zinc-500">Ordenar por</span>
        <ThemedSelect
          value={sortMode}
          onChange={(e) => onSortChange && onSortChange(e.target.value)}
          className="apx-select bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-1 text-[11px] text-zinc-200"
        >
          {MATRIX_SORT_OPTIONS.map((o) => (
            <option key={o.id} value={o.id}>{o.label}</option>
          ))}
        </ThemedSelect>
        </label>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {EISENHOWER_QUADRANTS.map((q) => renderQuadrant(q))}
      </div>

      {/* Tarefas sem classificação (inclusive as antigas): nada é classificado automaticamente */}
      {groups.none.length > 0 ? renderQuadrant(NONE_INFO, { wide: true }) : null}

      <BottomSheet
        open={Boolean(openId)}
        onClose={closeSheet}
        title={openInfo ? (openInfo.id === 'none' ? openInfo.label : `${openInfo.code} · ${openInfo.label}`) : ''}
        subtitle={openInfo ? openInfo.description : ''}
      >
        <div className="space-y-2 pb-2">
          {openPending.length === 0 && openDone.length === 0 && (
            <p className="text-xs text-zinc-400 text-center py-4">Nenhuma tarefa neste quadrante com os filtros atuais.</p>
          )}
          {openPending.map(renderRow)}
          {openDone.length > 0 && (
            <>
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-zinc-500 pt-1">Concluídas ({openDone.length})</p>
              {openDone.map(renderRow)}
            </>
          )}
        </div>
      </BottomSheet>
    </div>
  );
}
