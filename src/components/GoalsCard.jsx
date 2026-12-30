import { PickerInput } from './Themed.jsx';
import { useState } from 'react';
import { celebrar } from '../theme/conquista.js';
import { Target, Trash2, CheckCircle2, Check } from 'lucide-react';
import BottomSheet from './BottomSheet.jsx';
import { ABRIR_BTN_CLASS } from './abrirButton.js';
import { getTodayKey } from '../utils/dates.js';
import { randSuffix } from '../ids.js';
import { parseMoneyText } from '../utils/debtHelpers.js';
import {
  MAX_GOALS,
  applyGoalContribution,
  getGoalSummary,
  getGoalsOverview,
  removeGoal,
  removeGoalContribution
} from '../utils/goalHelpers.js';

const INPUT_CLASS =
  'w-full bg-zinc-900 border border-zinc-800 rounded-xl px-2.5 py-2 text-xs text-zinc-100 placeholder-zinc-500 outline-none focus:border-emerald-500/50 tabular-nums';

const onlyMoneyChars = (v) => String(v || '').replace(/[^0-9.,]/g, '').slice(0, 10);
const formatDatePt = (iso) => (/^\d{4}-\d{2}-\d{2}$/.test(iso || '') ? iso.split('-').reverse().join('/') : '');

function ProgressBar({ pct, done, overdue, label }) {
  return (
    <div
      className="h-1.5 rounded-full bg-zinc-900 overflow-hidden"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      aria-label={label}
    >
      <div
        className="h-full rounded-full transition-all"
        style={{
          width: Math.max(pct > 0 ? 3 : 0, pct) + '%',
          backgroundColor: done ? '#34D399' : overdue ? '#FB7185' : '#38BDF8'
        }}
      />
    </div>
  );
}

function PlanLine({ s, goal, formatBRL }) {
  if (s.done) {
    return <span className="block text-[10px] font-semibold text-emerald-300">Meta alcançada!</span>;
  }
  if (!s.hasDeadline) {
    return <span className="block text-[10px] text-zinc-500">Sem prazo definido. Faltam {formatBRL(s.remaining)}.</span>;
  }
  if (s.overdue) {
    return (
      <span className="block text-[10px] font-semibold text-rose-300 tabular-nums apx-wrap">
        Prazo de {formatDatePt(goal.deadline)} já passou. Faltam {formatBRL(s.remaining)}.
      </span>
    );
  }
  return (
    <span className="block text-[10px] text-zinc-400 tabular-nums apx-wrap">
      Guarde <strong className="text-zinc-100">{formatBRL(s.monthlyNeeded)}</strong> por mês
      {' '}até {formatDatePt(goal.deadline)} ({s.monthsLeft} {s.monthsLeft === 1 ? 'mês' : 'meses'}).
    </span>
  );
}

/**
 * Metas financeiras: valor desejado, quanto já foi guardado, prazo e quanto guardar por mês.
 * Guarda tudo em state.finances.goals. O aporte é só controle da meta; se marcar
 * "Descontar do saldo", o valor também sai do saldo total (sem virar despesa do mês).
 */
export default function GoalsCard({ state, setState, formatBRL, triggerToast }) {
  const [open, setOpen] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [nameDraft, setNameDraft] = useState('');
  const [targetDraft, setTargetDraft] = useState('');
  const [deadlineDraft, setDeadlineDraft] = useState('');
  const [amountDrafts, setAmountDrafts] = useState({});
  const [fromBalanceDrafts, setFromBalanceDrafts] = useState({});
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const todayKey = getTodayKey();
  const { goals, active, completed, overdue, totalSaved } = getGoalsOverview(state.finances, todayKey);
  const preview = goals.filter((g) => !getGoalSummary(g, todayKey).done).slice(0, 3);

  const resetForm = () => {
    setNameDraft('');
    setTargetDraft('');
    setDeadlineDraft('');
    setEditingId(null);
  };

  const closeForm = () => { resetForm(); setShowForm(false); };

  const handleStartEdit = (g) => {
    setEditingId(g.id);
    setNameDraft(g.name);
    setTargetDraft(String(g.targetAmount.toFixed(2)).replace('.', ','));
    setDeadlineDraft(g.deadline);
    setShowForm(true);
  };

  const handleAddGoal = () => {
    const name = nameDraft.trim().replace(/\s+/g, ' ').slice(0, 40);
    const targetAmount = parseMoneyText(targetDraft);
    if (!name) { triggerToast('Digite o nome da meta'); return; }
    if (!targetAmount) { triggerToast('Informe o valor da meta'); return; }
    if (!editingId && goals.length >= MAX_GOALS) { triggerToast(`Máximo de ${MAX_GOALS} metas`); return; }
    const oldDeadline = goals.find((g) => g.id === editingId)?.deadline;
    if (deadlineDraft && deadlineDraft !== oldDeadline && deadlineDraft < todayKey) { triggerToast('Escolha um prazo de hoje em diante'); return; }
    if (editingId) {
      setState((prev) => ({
        ...prev,
        finances: {
          ...prev.finances,
          goals: (prev.finances?.goals || []).map((g) =>
            g.id === editingId ? { ...g, name, targetAmount, deadline: deadlineDraft || '' } : g
          )
        }
      }));
      closeForm();
      triggerToast('Meta atualizada', { notify: false });
      return;
    }
    const goal = {
      id: 'goal_' + Date.now() + '_' + randSuffix(6),
      name,
      targetAmount,
      deadline: deadlineDraft || '',
      createdAt: todayKey,
      contributions: []
    };
    setState((prev) => {
      const fin = prev.finances || { totalBalance: 0, entries: [] };
      return { ...prev, finances: { ...fin, goals: [goal, ...(Array.isArray(fin.goals) ? fin.goals : [])] } };
    });
    resetForm();
    setShowForm(false);
    triggerToast('Meta criada', { notify: false });
  };

  const handleContribute = (goal) => {
    const amount = parseMoneyText(amountDrafts[goal.id]);
    if (!amount) { triggerToast('Informe um valor maior que zero'); return; }
    const fromBalance = Boolean(fromBalanceDrafts[goal.id]);
    const before = getGoalSummary(goal, todayKey);
    const contribution = { id: 'gc_' + Date.now() + '_' + randSuffix(6), amount, date: getTodayKey(), fromBalance };
    setState((prev) => ({
      ...prev,
      finances: applyGoalContribution(prev.finances || { totalBalance: 0, entries: [] }, goal.id, contribution)
    }));
    setAmountDrafts((d) => ({ ...d, [goal.id]: '' }));
    const reached = !before.done && before.saved + amount >= goal.targetAmount;
    if (reached) celebrar('objetivo-' + goal.id);
    triggerToast(reached ? 'Meta alcançada!' : fromBalance ? 'Aporte feito e descontado do saldo' : 'Aporte registrado', { notify: false });
  };

  const handleRemoveContribution = (goalId, contributionId) => {
    setState((prev) => ({
      ...prev,
      finances: removeGoalContribution(prev.finances || { totalBalance: 0, entries: [] }, goalId, contributionId)
    }));
    triggerToast('Aporte removido', { notify: false });
  };

  const handleDeleteGoal = (goalId) => {
    setState((prev) => ({
      ...prev,
      finances: removeGoal(prev.finances || { totalBalance: 0, entries: [] }, goalId)
    }));
    setConfirmDeleteId(null);
    triggerToast('Meta removida', { notify: false });
  };

  return (
    <section className="bg-zinc-900/75 border border-zinc-800 rounded-3xl p-4 space-y-3 min-w-0">
      <div className="flex items-center justify-between gap-2 min-w-0">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <Target className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <h3 className="font-semibold text-sm text-zinc-100 apx-wrap">Metas financeiras</h3>
          </div>
          <span className="text-[11px] text-zinc-400 tabular-nums block mt-0.5 apx-wrap">
            {goals.length === 0
              ? 'Nenhuma meta cadastrada'
              : `${active} em andamento${completed > 0 ? ` • ${completed} concluída${completed > 1 ? 's' : ''}` : ''} • Guardado ${formatBRL(totalSaved)}`}
          </span>
          {overdue > 0 && (
            <span className="text-[11px] font-bold text-rose-300 block mt-0.5 apx-wrap">
              {overdue === 1 ? '1 meta com prazo vencido' : `${overdue} metas com prazo vencido`}
            </span>
          )}
        </div>
        <button data-abrir type="button" onClick={() => setOpen(true)} className={ABRIR_BTN_CLASS}>
          {goals.length === 0 ? 'Criar' : 'Abrir'}
        </button>
      </div>

      {preview.length > 0 && (
        <div className="space-y-2">
          {preview.map((g) => {
            const s = getGoalSummary(g, todayKey);
            return (
              <div key={g.id} className="rounded-2xl border border-zinc-800/80 bg-zinc-950/80 px-3 py-2.5 space-y-1.5 min-w-0">
                <div className="flex items-center justify-between gap-2 text-xs tabular-nums">
                  <span className="text-zinc-200 font-medium apx-wrap">{g.name}</span>
                  <span className="text-zinc-300 font-bold shrink-0">
                    {formatBRL(s.saved)} <span className="text-zinc-500 font-medium">de {formatBRL(g.targetAmount)}</span>
                  </span>
                </div>
                <ProgressBar pct={s.pct} done={s.done} overdue={s.overdue} label={`Progresso da meta ${g.name}`} />
                <PlanLine s={s} goal={g} formatBRL={formatBRL} />
              </div>
            );
          })}
        </div>
      )}

      <BottomSheet
        open={open}
        onClose={() => { setOpen(false); closeForm(); setConfirmDeleteId(null); }}
        title="Metas financeiras"
      >
        <div className="pt-2.5 border-t border-zinc-800/80 space-y-2.5 min-w-0">
          {showForm ? (
            <button
              key="goal-cancel"
              type="button"
              onClick={closeForm}
              className="w-full px-3 py-2 rounded-xl text-xs font-extrabold flex items-center justify-center bg-zinc-950/90 border border-zinc-700 text-zinc-300"
            >
              <span>Cancelar</span>
            </button>
          ) : (
            <button
              key="goal-new"
              type="button"
              onClick={() => setShowForm(true)}
              className="w-full px-3 py-2 rounded-xl text-xs font-extrabold flex items-center justify-center bg-emerald-500 text-zinc-950"
            >
              <span>Nova meta</span>
            </button>
          )}

          {showForm && (
            <div className="bg-zinc-950/90 border border-zinc-800 rounded-2xl p-3 space-y-2 min-w-0">
              <input
                type="text"
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                placeholder="Nome (ex.: Celular, Reserva, Computador)"
                maxLength={40}
                className={INPUT_CLASS}
              />
              <div className="grid grid-cols-2 gap-2">
                <div className="min-w-0">
                  <label className="text-[10px] text-zinc-400 block mb-1 apx-wrap">Valor da meta (R$)</label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={targetDraft}
                    onChange={(e) => setTargetDraft(onlyMoneyChars(e.target.value))}
                    placeholder="0,00"
                    className={INPUT_CLASS}
                  />
                </div>
                <div className="min-w-0">
                  <label className="text-[10px] text-zinc-400 block mb-1 apx-wrap">Prazo (opcional)</label>
                  <PickerInput
                    type="date"
                    value={deadlineDraft}
                    min={editingId ? undefined : todayKey}
                    onChange={(e) => setDeadlineDraft(e.target.value)}
                    style={{ colorScheme: 'dark' }}
                    className={INPUT_CLASS}
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={handleAddGoal}
                className="w-full px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-extrabold transition"
              >
                {editingId ? 'Salvar alterações' : 'Salvar meta'}
              </button>
            </div>
          )}

          {goals.length === 0 && !showForm && (
            <p className="text-[11px] text-zinc-400 leading-snug apx-wrap">
              Crie uma meta (celular, reserva, computador...) e acompanhe quanto já guardou e quanto falta.
            </p>
          )}

          <div className="space-y-2">
            {goals.map((g) => {
              const s = getGoalSummary(g, todayKey);
              const recent = [...g.contributions].reverse().slice(0, 5);
              return (
                <div key={g.id} className="bg-zinc-950/90 border border-zinc-800/80 rounded-2xl p-3 space-y-2 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-semibold text-zinc-100 apx-wrap min-w-0 flex-1">{g.name}</span>
                    {s.done ? (
                      <span className="shrink-0 inline-flex items-center gap-1 text-[10px] font-bold text-emerald-300">
                        <CheckCircle2 className="w-3 h-3" /> Concluída
                      </span>
                    ) : s.overdue ? (
                      <span className="shrink-0 text-[10px] font-bold text-rose-300">Atrasada</span>
                    ) : null}
                  </div>

                  <div className="flex items-center justify-between gap-2 text-xs tabular-nums">
                    <span className="text-zinc-300 font-bold">{formatBRL(s.saved)} <span className="text-zinc-500 font-medium">de {formatBRL(g.targetAmount)}</span></span>
                    <span className="text-zinc-400 font-semibold">{s.pct}%</span>
                  </div>
                  <ProgressBar pct={s.pct} done={s.done} overdue={s.overdue} label={`Progresso da meta ${g.name}`} />
                  {!s.done && (
                    <span className="block text-[10px] text-zinc-400 tabular-nums">Faltam {formatBRL(s.remaining)}</span>
                  )}
                  <PlanLine s={s} goal={g} formatBRL={formatBRL} />

                  {!s.done && (
                    <div className="space-y-1.5 pt-1.5 border-t border-zinc-800/70">
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          inputMode="decimal"
                          value={amountDrafts[g.id] || ''}
                          onChange={(e) => setAmountDrafts((d) => ({ ...d, [g.id]: onlyMoneyChars(e.target.value) }))}
                          placeholder="Valor do aporte (R$)"
                          aria-label={`Aporte na meta ${g.name}`}
                          className={INPUT_CLASS}
                        />
                        <button
                          type="button"
                          onClick={() => handleContribute(g)}
                          className="px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-extrabold transition shrink-0"
                        >
                          Guardar
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => setFromBalanceDrafts((d) => ({ ...d, [g.id]: !d[g.id] }))}
                        className="flex items-center gap-2 text-[11px] text-zinc-300"
                        aria-pressed={Boolean(fromBalanceDrafts[g.id])}
                      >
                        <span className={'w-4 h-4 rounded-md border flex items-center justify-center transition ' + (
                          fromBalanceDrafts[g.id]
                            ? 'bg-emerald-400 border-emerald-300 text-zinc-950'
                            : 'bg-zinc-900 border-zinc-700 text-transparent'
                        )}>
                          <Check className="w-3 h-3" />
                        </span>
                        <span>Descontar do saldo</span>
                      </button>
                    </div>
                  )}

                  {recent.length > 0 && (
                    <div className="space-y-1 pt-1.5 border-t border-zinc-800/70">
                      <span className="text-[10px] font-bold text-zinc-400 block">Últimos aportes</span>
                      {recent.map((c) => (
                        <div key={c.id} className="flex items-center justify-between gap-2 text-[11px] tabular-nums">
                          <span className="text-zinc-400 min-w-0 apx-wrap">
                            {formatDatePt(c.date) || '—'}{c.fromBalance ? ' • do saldo' : ''}
                          </span>
                          <span className="flex items-center gap-2 shrink-0">
                            <span className="text-zinc-200 font-semibold">{formatBRL(c.amount)}</span>
                            <button
                              type="button"
                              onClick={() => handleRemoveContribution(g.id, c.id)}
                              aria-label="Remover aporte"
                              className="text-zinc-500 hover:text-rose-300"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => handleStartEdit(g)}
                    className="w-full px-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 text-xs font-semibold"
                  >
                    Editar meta
                  </button>

                  <div className="pt-1.5 border-t border-zinc-800/70">
                    {confirmDeleteId === g.id ? (
                      <div className="space-y-1.5">
                        <span className="text-[10px] text-zinc-400 block leading-snug">
                          Excluir a meta apaga os aportes. O que foi descontado do saldo volta para o saldo.
                        </span>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-3 py-1.5 rounded-xl bg-zinc-950/90 border border-zinc-700 text-zinc-300 text-xs font-bold"
                          >
                            Manter
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteGoal(g.id)}
                            className="px-3 py-1.5 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs font-bold"
                          >
                            Excluir
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(g.id)}
                        className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-[11px] font-semibold text-rose-400"
                      >
                        <Trash2 className="w-3 h-3" /> Excluir meta
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </BottomSheet>
    </section>
  );
}
