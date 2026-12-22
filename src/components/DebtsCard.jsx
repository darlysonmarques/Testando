import { useState } from 'react';
import { Landmark, Trash2, CheckCircle2, Check } from 'lucide-react';
import BottomSheet from './BottomSheet.jsx';
import { ABRIR_BTN_CLASS } from './abrirButton.js';
import { getTodayKey } from '../utils/dates.js';
import { getFinanceCategoriesList } from '../utils/financeHelpers.js';
import { randSuffix } from '../ids.js';
import {
  MAX_DEBT_INSTALLMENTS,
  MAX_DEBT_RATE,
  MAX_DEBTS,
  addMonthsToKey,
  calcInstallmentWithRate,
  getDebtOverdue,
  getDebtSchedule,
  getDebtSummary,
  getDebtsOverview,
  parseMoneyText,
  simulateExtraPayment
} from '../utils/debtHelpers.js';

const INPUT_CLASS =
  'w-full bg-zinc-900 border border-zinc-800 rounded-xl px-2.5 py-2 text-xs text-zinc-100 placeholder-zinc-500 outline-none focus:border-emerald-500/50 tabular-nums';

const onlyMoneyChars = (v) => String(v || '').replace(/[^0-9.,]/g, '').slice(0, 10);
const formatDatePt = (iso) => (/^\d{4}-\d{2}-\d{2}$/.test(iso || '') ? iso.split('-').reverse().join('/') : '');
const formatMonthPt = (iso) => (/^\d{4}-\d{2}/.test(iso || '') ? `${iso.slice(5, 7)}/${iso.slice(0, 4)}` : '');
const todayDayOfMonth = () => String(new Date().getDate());

/**
 * Dívidas: cadastro, pagamentos e quanto falta.
 * Guarda tudo em state.finances.debts. Cada pagamento também vira uma despesa do mês
 * (e desconta do saldo), igual a um lançamento comum.
 */
export default function DebtsCard({ state, setState, formatBRL, triggerToast }) {
  const [open, setOpen] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [categoryDraft, setCategoryDraft] = useState('essencial');
  const [movePast, setMovePast] = useState(false);
  const [expandedId, setExpandedId] = useState(null);

  const [nameDraft, setNameDraft] = useState('');
  const [originalDraft, setOriginalDraft] = useState('');
  const [installmentsDraft, setInstallmentsDraft] = useState('');
  const [installmentValueDraft, setInstallmentValueDraft] = useState('');
  const [rateDraft, setRateDraft] = useState('');
  const [dueDayDraft, setDueDayDraft] = useState(todayDayOfMonth);
  const [dueDayEdits, setDueDayEdits] = useState({});
  const [extraDrafts, setExtraDrafts] = useState({});

  const [payAmountDrafts, setPayAmountDrafts] = useState({});
  const [payDateDrafts, setPayDateDrafts] = useState({});
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const { debts, active, remaining, overdueCount, overdueAmount, paidThisMonth, paidPrevMonth } = getDebtsOverview(state.finances);
  const paidDiff = Number((paidThisMonth - paidPrevMonth).toFixed(2));

  const resetForm = () => {
    setNameDraft('');
    setOriginalDraft('');
    setInstallmentsDraft('');
    setInstallmentValueDraft('');
    setRateDraft('');
    setDueDayDraft(todayDayOfMonth());
    setCategoryDraft('essencial');
    setMovePast(false);
    setEditingId(null);
  };

  const categories = getFinanceCategoriesList(state.finances);
  const validCategory = (id) => (categories.some((c) => c.id === id) ? id : 'essencial');
  const closeForm = () => { resetForm(); setShowForm(false); };
  // Prévia da parcela automática enquanto o campo está vazio.
  const previewOriginal = parseMoneyText(originalDraft);
  const previewCount = Math.floor(Number(installmentsDraft));
  const previewRate = Math.min(MAX_DEBT_RATE, parseFloat(String(rateDraft).replace(',', '.')) || 0);
  const autoInstallment = previewOriginal && previewCount >= 1 && previewCount <= MAX_DEBT_INSTALLMENTS
    ? calcInstallmentWithRate(previewOriginal, previewCount, previewRate)
    : null;
  const editingDebt = debts.find((d) => d.id === editingId);
  // Só pergunta sobre os pagamentos antigos quando há o que mudar.
  const canMovePast = Boolean(editingDebt?.payments.length) && validCategory(editingDebt.categoryId) !== categoryDraft;

  const asMoneyText = (n) => String(n.toFixed(2)).replace('.', ',');

  const handleStartEdit = (debt) => {
    const computed = calcInstallmentWithRate(debt.originalAmount, debt.installments, debt.interestRate);
    setEditingId(debt.id);
    setNameDraft(debt.name);
    setOriginalDraft(asMoneyText(debt.originalAmount));
    setInstallmentsDraft(String(debt.installments));
    setInstallmentValueDraft(Math.abs(computed - debt.installmentAmount) < 0.005 ? '' : asMoneyText(debt.installmentAmount));
    setRateDraft(debt.interestRate > 0 ? String(debt.interestRate).replace('.', ',') : '');
    setDueDayDraft(String(debt.dueDay));
    setCategoryDraft(validCategory(debt.categoryId));
    setMovePast(false);
    setShowForm(true);
  };

  const handleAddDebt = () => {
    const name = nameDraft.trim().replace(/\s+/g, ' ').slice(0, 40);
    const originalAmount = parseMoneyText(originalDraft);
    const installments = Math.floor(Number(installmentsDraft));
    if (!name) { triggerToast('Digite o nome da dívida'); return; }
    if (!originalAmount) { triggerToast('Informe o valor original'); return; }
    if (!Number.isFinite(installments) || installments < 1 || installments > MAX_DEBT_INSTALLMENTS) {
      triggerToast(`Parcelas: de 1 a ${MAX_DEBT_INSTALLMENTS}`);
      return;
    }
    const typedInstallment = String(installmentValueDraft).trim() === '' ? null : parseMoneyText(installmentValueDraft);
    if (String(installmentValueDraft).trim() !== '' && !typedInstallment) {
      triggerToast('Valor da parcela inválido');
      return;
    }
    const rawRate = parseFloat(String(rateDraft).replace(',', '.'));
    const interestRate = Number.isFinite(rawRate) && rawRate > 0 ? Number(Math.min(MAX_DEBT_RATE, rawRate).toFixed(2)) : 0;
    // Parcela do contrato, se informada; senão calcula com o juros informado (parcela fixa) ou divide sem juros.
    const installmentAmount = typedInstallment || calcInstallmentWithRate(originalAmount, installments, interestRate);
    const dueDay = Math.floor(Number(dueDayDraft));
    if (!Number.isFinite(dueDay) || dueDay < 1 || dueDay > 31) { triggerToast('Dia do vencimento: de 1 a 31'); return; }
    if (editingId) {
      const patch = { name, originalAmount, installments, installmentAmount, interestRate, dueDay, categoryId: categoryDraft };
      setState((prev) => {
        const fin = prev.finances || { totalBalance: 0, entries: [] };
        const old = (fin.debts || []).find((d) => d.id === editingId);
        if (!old) return prev;
        const oldPrefix = `${old.name} (parcela `;
        const newPrefix = `${name} (parcela `;
        return {
          ...prev,
          finances: {
            ...fin,
            debts: fin.debts.map((d) => (d.id === editingId ? { ...d, ...patch } : d)),
            entries: (fin.entries || []).map((e) => {
              if (e.debtId !== editingId) return e;
              const title = String(e.title || '');
              return {
                ...e,
                title: title.startsWith(oldPrefix) ? newPrefix + title.slice(oldPrefix.length) : title,
                expenseType: movePast && canMovePast ? categoryDraft : e.expenseType
              };
            })
          }
        };
      });
      closeForm();
      triggerToast('Dívida atualizada');
      return;
    }
    const now = new Date();
    const daysThisMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const nowYm = getTodayKey().slice(0, 7);
    const firstDueMonth = Math.min(dueDay, daysThisMonth) >= now.getDate() ? nowYm : addMonthsToKey(nowYm, 1);

    const newDebt = {
      id: 'debt_' + Date.now() + '_' + randSuffix(6),
      name,
      originalAmount,
      installments,
      installmentAmount,
      interestRate,
      createdAt: getTodayKey(),
      dueDay,
      firstDueMonth,
      categoryId: categoryDraft,
      payments: []
    };

    setState((prev) => {
      const fin = prev.finances && typeof prev.finances === 'object' ? prev.finances : { totalBalance: 0, entries: [] };
      const current = Array.isArray(fin.debts) ? fin.debts : [];
      if (current.length >= MAX_DEBTS) return prev;
      return { ...prev, finances: { ...fin, debts: [newDebt, ...current] } };
    });
    resetForm();
    setShowForm(false);
    setExpandedId(newDebt.id);
  };

  const handleRegisterPayment = (debt) => {
    const summary = getDebtSummary(debt);
    if (summary.done) return;
    const typed = String(payAmountDrafts[debt.id] ?? '').trim();
    const amount = typed === '' ? Math.min(debt.installmentAmount, summary.remaining) : parseMoneyText(typed);
    if (!amount) { triggerToast('Valor do pagamento inválido'); return; }
    const date = /^\d{4}-\d{2}-\d{2}$/.test(payDateDrafts[debt.id] || '') ? payDateDrafts[debt.id] : getTodayKey();
    const paymentId = 'pay_' + Date.now() + '_' + randSuffix(6);
    const entryId = 'fin_debt_' + paymentId;
    const nth = summary.paidInstallments + 1;

    setState((prev) => {
      const fin = prev.finances && typeof prev.finances === 'object' ? prev.finances : { totalBalance: 0, entries: [] };
      const list = Array.isArray(fin.debts) ? fin.debts : [];
      const target = list.find((d) => d.id === debt.id);
      if (!target) return prev;
      const entries = Array.isArray(fin.entries) ? fin.entries : [];
      const entry = {
        id: entryId,
        kind: 'expense',
        amount,
        title: `${debt.name} (parcela ${nth}/${debt.installments})`,
        expenseType: validCategory(debt.categoryId),
        priority: 'high',
        recurring: false,
        dueDate: '',
        alarmEnabled: false,
        alarmTime: '09:00',
        alarmAdvance: 'same_day',
        alarmLastFiredKey: '',
        paid: true,
        date,
        time: '12:00',
        createdAt: Date.now(),
        monthKey: date.slice(0, 7),
        debtId: debt.id,
        debtPaymentId: paymentId
      };
      const nextDebts = list.map((d) =>
        d.id === debt.id
          ? { ...d, payments: [...(Array.isArray(d.payments) ? d.payments : []), { id: paymentId, amount, date, entryId }] }
          : d
      );
      return {
        ...prev,
        finances: {
          ...fin,
          totalBalance: Number(((Number(fin.totalBalance) || 0) - amount).toFixed(2)),
          entries: [entry, ...entries],
          debts: nextDebts
        }
      };
    });
    setPayAmountDrafts((p) => ({ ...p, [debt.id]: '' }));
    setPayDateDrafts((p) => ({ ...p, [debt.id]: '' }));
    triggerToast('Pagamento registrado');
  };

  const handleRemovePayment = (debtId, paymentId) => {
    setState((prev) => {
      const fin = prev.finances && typeof prev.finances === 'object' ? prev.finances : { totalBalance: 0, entries: [] };
      const list = Array.isArray(fin.debts) ? fin.debts : [];
      const target = list.find((d) => d.id === debtId);
      const pay = target && (target.payments || []).find((p) => p.id === paymentId);
      if (!pay) return prev;
      const entries = Array.isArray(fin.entries) ? fin.entries : [];
      const linked = entries.find((e) => e.debtPaymentId === paymentId);
      return {
        ...prev,
        finances: {
          ...fin,
          totalBalance: linked
            ? Number(((Number(fin.totalBalance) || 0) + (Number(linked.amount) || 0)).toFixed(2))
            : fin.totalBalance,
          entries: entries.filter((e) => e.debtPaymentId !== paymentId),
          debts: list.map((d) =>
            d.id === debtId ? { ...d, payments: (d.payments || []).filter((p) => p.id !== paymentId) } : d
          )
        }
      };
    });
  };

  const handleSaveDueDay = (debtId) => {
    const day = Math.floor(Number(dueDayEdits[debtId]));
    if (!Number.isFinite(day) || day < 1 || day > 31) { triggerToast('Dia do vencimento: de 1 a 31'); return; }
    setState((prev) => {
      const fin = prev.finances && typeof prev.finances === 'object' ? prev.finances : { totalBalance: 0, entries: [] };
      const list = Array.isArray(fin.debts) ? fin.debts : [];
      return { ...prev, finances: { ...fin, debts: list.map((d) => (d.id === debtId ? { ...d, dueDay: day } : d)) } };
    });
    setDueDayEdits((p) => { const n = { ...p }; delete n[debtId]; return n; });
    triggerToast('Vencimento atualizado');
  };

  const handleDeleteDebt = (debtId) => {
    setState((prev) => {
      const fin = prev.finances && typeof prev.finances === 'object' ? prev.finances : { totalBalance: 0, entries: [] };
      const list = Array.isArray(fin.debts) ? fin.debts : [];
      return { ...prev, finances: { ...fin, debts: list.filter((d) => d.id !== debtId) } };
    });
    setConfirmDeleteId(null);
    setExpandedId(null);
  };

  return (
    <section className="bg-zinc-900/75 border border-zinc-800 rounded-3xl p-4 space-y-3 min-w-0">
      <div className="flex items-center justify-between gap-2 min-w-0">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <Landmark className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <h3 className="font-semibold text-sm text-zinc-100 apx-wrap">Dívidas</h3>
          </div>
          <span className="text-[11px] text-zinc-400 tabular-nums block mt-0.5 apx-wrap">
            {debts.length === 0
              ? 'Nenhuma dívida cadastrada'
              : `${active} em aberto • Faltam ${formatBRL(remaining)}`}
          </span>
          {overdueCount > 0 && (
            <span className="text-[11px] font-bold text-rose-300 tabular-nums block mt-0.5 apx-wrap">
              {overdueCount === 1 ? '1 parcela atrasada' : `${overdueCount} parcelas atrasadas`} ({formatBRL(overdueAmount)})
            </span>
          )}
        </div>
        <button data-abrir type="button" onClick={() => setOpen(true)} className={ABRIR_BTN_CLASS}>
          Abrir
        </button>
      </div>

      <BottomSheet open={open} onClose={() => { setOpen(false); closeForm(); }} title="Dívidas">
        <div className="pt-2.5 border-t border-zinc-800/80 space-y-2.5 min-w-0">
          <div className="grid grid-cols-2 gap-2">
            <div className="bg-zinc-950/90 border border-zinc-800/80 rounded-2xl px-3 py-2 min-w-0">
              <span className="text-[10px] text-zinc-400 block apx-wrap">Em aberto</span>
              <strong className="text-xs font-bold text-amber-300 tabular-nums block apx-wrap">{active}</strong>
            </div>
            <div className="bg-zinc-950/90 border border-zinc-800/80 rounded-2xl px-3 py-2 min-w-0">
              <span className="text-[10px] text-zinc-400 block apx-wrap">Total que falta</span>
              <strong className="text-xs font-bold text-rose-300 tabular-nums block apx-wrap">{formatBRL(remaining)}</strong>
            </div>
          </div>

          {overdueCount > 0 && (
            <div className="bg-rose-500/10 border border-rose-500/30 rounded-2xl px-3 py-2 min-w-0">
              <span className="text-[11px] font-bold text-rose-300 block apx-wrap">
                {overdueCount === 1 ? '1 parcela atrasada' : `${overdueCount} parcelas atrasadas`}: {formatBRL(overdueAmount)}
              </span>
              <span className="text-[10px] text-zinc-400 block apx-wrap">
                Pague ou ajuste o dia do vencimento na dívida para o aviso sair.
              </span>
            </div>
          )}

          {(paidThisMonth > 0 || paidPrevMonth > 0) && (
            <div className="bg-zinc-950/90 border border-zinc-800/80 rounded-2xl px-3 py-2 space-y-1 min-w-0 tabular-nums">
              <span className="text-[11px] font-bold text-zinc-300 block">Pago em dívidas</span>
              <div className="grid grid-cols-2 gap-2">
                <span className="text-[10px] text-zinc-400 apx-wrap">
                  Este mês: <strong className="text-zinc-100">{formatBRL(paidThisMonth)}</strong>
                </span>
                <span className="text-[10px] text-zinc-400 apx-wrap">
                  Mês anterior: <strong className="text-zinc-100">{formatBRL(paidPrevMonth)}</strong>
                </span>
              </div>
              <span className="text-[10px] text-zinc-400 block apx-wrap">
                {paidDiff > 0
                  ? `${formatBRL(paidDiff)} a mais que no mês anterior`
                  : paidDiff < 0
                    ? `${formatBRL(Math.abs(paidDiff))} a menos que no mês anterior`
                    : 'Igual ao mês anterior'}
              </span>
            </div>
          )}

          {/* Dois botões com key diferente: o React remonta o botão e não anima a cor de um para o outro. */}
          {showForm ? (
            <button
              key="debt-cancel"
              type="button"
              onClick={closeForm}
              className="w-full px-3 py-2 rounded-xl text-xs font-extrabold flex items-center justify-center bg-zinc-950/90 border border-zinc-700 text-zinc-300"
            >
              <span>Cancelar</span>
            </button>
          ) : (
            <button
              key="debt-new"
              type="button"
              onClick={() => setShowForm(true)}
              className="w-full px-3 py-2 rounded-xl text-xs font-extrabold flex items-center justify-center bg-emerald-500 text-zinc-950"
            >
              <span>Nova dívida</span>
            </button>
          )}

          {showForm && (
            <div className="bg-zinc-950/90 border border-zinc-800 rounded-2xl p-3 space-y-2 min-w-0">
              <input
                type="text"
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                placeholder="Nome (ex.: Cartão, Empréstimo)"
                maxLength={40}
                className={INPUT_CLASS}
              />
              <div className="grid grid-cols-2 gap-2">
                <div className="min-w-0">
                  <label className="text-[10px] text-zinc-400 block mb-1 apx-wrap">Valor original (R$)</label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={originalDraft}
                    onChange={(e) => setOriginalDraft(onlyMoneyChars(e.target.value))}
                    placeholder="0,00"
                    className={INPUT_CLASS}
                  />
                </div>
                <div className="min-w-0">
                  <label className="text-[10px] text-zinc-400 block mb-1 apx-wrap">Nº de parcelas</label>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={MAX_DEBT_INSTALLMENTS}
                    value={installmentsDraft}
                    onChange={(e) => setInstallmentsDraft(e.target.value.replace(/[^0-9]/g, '').slice(0, 3))}
                    placeholder="12"
                    className={INPUT_CLASS}
                  />
                </div>
                <div className="min-w-0">
                  <label className="text-[10px] text-zinc-400 block mb-1 apx-wrap">Valor da parcela (R$)</label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={installmentValueDraft}
                    onChange={(e) => setInstallmentValueDraft(onlyMoneyChars(e.target.value))}
                    placeholder={autoInstallment ? `Automático: ${asMoneyText(autoInstallment)}` : 'Automático'}
                    className={INPUT_CLASS}
                  />
                </div>
                <div className="min-w-0">
                  <label className="text-[10px] text-zinc-400 block mb-1 apx-wrap">Juros (% ao mês)</label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={rateDraft}
                    onChange={(e) => setRateDraft(e.target.value.replace(/[^0-9.,]/g, '').slice(0, 5))}
                    placeholder="Opcional"
                    className={INPUT_CLASS}
                  />
                </div>
              </div>
              <div className="min-w-0">
                <label className="text-[10px] text-zinc-400 block mb-1 apx-wrap">Dia do vencimento (1 a 31)</label>
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={31}
                  value={dueDayDraft}
                  onChange={(e) => setDueDayDraft(e.target.value.replace(/[^0-9]/g, '').slice(0, 2))}
                  className={INPUT_CLASS}
                />
              </div>
              <div className="min-w-0">
                <label className="text-[10px] text-zinc-400 block mb-1 apx-wrap">Categoria</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {categories.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      aria-pressed={validCategory(categoryDraft) === c.id}
                      onClick={() => setCategoryDraft(c.id)}
                      className={'py-2 px-2 rounded-xl border text-[11px] font-bold apx-wrap transition ' + (
                        validCategory(categoryDraft) === c.id
                          ? c.badge + ' ring-1 ring-white/15'
                          : 'bg-zinc-950/70 border-zinc-800 text-zinc-400'
                      )}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>
              {canMovePast && (
                <button
                  type="button"
                  onClick={() => setMovePast((v) => !v)}
                  className="flex items-center gap-2 text-[11px] text-zinc-300 text-left"
                  aria-pressed={movePast}
                >
                  <span className={'w-4 h-4 shrink-0 rounded-md border flex items-center justify-center transition ' + (
                    movePast ? 'bg-emerald-400 border-emerald-300 text-zinc-950' : 'bg-zinc-900 border-zinc-700 text-transparent'
                  )}>
                    <Check className="w-3 h-3" />
                  </span>
                  <span>Mudar também a categoria dos pagamentos já feitos</span>
                </button>
              )}
              <p className="text-[10px] text-zinc-500 leading-snug apx-wrap">
                Com a parcela vazia: sem juros, divido o valor original pelas parcelas; com juros, calculo a parcela fixa. Se o contrato já traz a parcela, informe-a.
              </p>
              <button
                type="button"
                onClick={handleAddDebt}
                className="w-full px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-extrabold transition"
              >
                {editingId ? 'Salvar alterações' : 'Salvar dívida'}
              </button>
            </div>
          )}

          {debts.length === 0 && !showForm && (
            <p className="text-[11px] text-zinc-400 leading-snug apx-wrap">
              Cadastre uma dívida para acompanhar quanto já foi pago e quanto falta.
            </p>
          )}

          <div className="space-y-2">
            {debts.map((debt) => {
              const s = getDebtSummary(debt);
              const isOpen = expandedId === debt.id;
              const sched = getDebtSchedule(debt);
              const late = getDebtOverdue(debt);
              const extraValue = parseMoneyText(extraDrafts[debt.id]);
              const sim = isOpen && extraValue ? simulateExtraPayment(debt, extraValue) : null;
              const simInvalid = isOpen && Boolean(extraValue) && !sim;
              return (
                <div key={debt.id} className="bg-zinc-950/90 border border-zinc-800/80 rounded-2xl p-3 space-y-2 min-w-0">
                  <button
                    type="button"
                    onClick={() => setExpandedId(isOpen ? null : debt.id)}
                    className="w-full text-left min-w-0"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-semibold text-zinc-100 apx-wrap min-w-0 flex-1">{debt.name}</span>
                      {s.done ? (
                        <span className="shrink-0 inline-flex items-center gap-1 text-[10px] font-bold text-emerald-300">
                          <CheckCircle2 className="w-3 h-3" /> Quitada
                        </span>
                      ) : (
                        <span className="shrink-0 text-[11px] font-extrabold text-rose-300 tabular-nums">
                          Falta {formatBRL(s.remaining)}
                        </span>
                      )}
                    </div>
                    <div className="h-1.5 rounded-full bg-zinc-800 overflow-hidden mt-2">
                      <div
                        className={'h-full rounded-full ' + (s.done ? 'bg-emerald-400' : 'bg-amber-400')}
                        style={{ width: s.pct + '%' }}
                      />
                    </div>
                    <span className="text-[10px] text-zinc-400 tabular-nums block mt-1 apx-wrap">
                      {s.paidInstallments}/{debt.installments} parcelas • {formatBRL(s.paid)} pagos de {formatBRL(s.total)} ({s.pct}%)
                    </span>
                    {late.overdue && (
                      <span className="text-[10px] font-bold text-rose-300 block mt-0.5 apx-wrap">
                        Atrasada há {late.daysLate} {late.daysLate === 1 ? 'dia' : 'dias'}
                      </span>
                    )}
                  </button>

                  {isOpen && (
                    <div className="space-y-2 pt-2 border-t border-zinc-800/80">
                      <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[10px] text-zinc-400 tabular-nums">
                        <span className="apx-wrap">Valor original: <strong className="text-zinc-200">{formatBRL(debt.originalAmount)}</strong></span>
                        <span className="apx-wrap">Parcela: <strong className="text-zinc-200">{formatBRL(debt.installmentAmount)}</strong></span>
                        <span className="apx-wrap">Total a pagar: <strong className="text-zinc-200">{formatBRL(s.total)}</strong></span>
                        <span className="apx-wrap">Juros informado: <strong className="text-zinc-200">{debt.interestRate > 0 ? `${String(debt.interestRate).replace('.', ',')}% a.m.` : 'não informado'}</strong></span>
                        <span className="apx-wrap">Parcelas restantes: <strong className="text-zinc-200">{s.remainingInstallments}</strong></span>
                      </div>

                      {!sched.done && (
                        <div className={'rounded-xl px-3 py-2 space-y-0.5 tabular-nums border ' + (late.overdue ? 'bg-rose-500/10 border-rose-500/30' : 'bg-amber-500/10 border-amber-500/25')}>
                          <span className="text-[11px] text-zinc-200 block apx-wrap">
                            {late.overdue ? 'Venceu em' : 'Próximo vencimento:'} <strong>{formatDatePt(sched.nextDueDate)}</strong> (parcela {sched.nextInstallment}/{debt.installments})
                          </span>
                          <span className="text-[11px] text-amber-300 font-semibold block apx-wrap">
                            Previsão de quitação: {formatMonthPt(sched.payoffDate)} ({sched.remainingCount} {sched.remainingCount === 1 ? 'parcela' : 'parcelas'})
                          </span>
                        </div>
                      )}

                      <div className="flex items-end gap-2">
                        <div className="min-w-0 flex-1">
                          <label className="text-[10px] text-zinc-400 block mb-1 apx-wrap">Dia do vencimento</label>
                          <input
                            type="number"
                            inputMode="numeric"
                            min={1}
                            max={31}
                            value={dueDayEdits[debt.id] ?? String(debt.dueDay)}
                            onChange={(e) => setDueDayEdits((p) => ({ ...p, [debt.id]: e.target.value.replace(/[^0-9]/g, '').slice(0, 2) }))}
                            className={INPUT_CLASS}
                          />
                        </div>
                        {dueDayEdits[debt.id] !== undefined && String(dueDayEdits[debt.id]) !== String(debt.dueDay) && (
                          <button
                            type="button"
                            onClick={() => handleSaveDueDay(debt.id)}
                            className="shrink-0 px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-extrabold transition"
                          >
                            Salvar
                          </button>
                        )}
                      </div>

                      {!s.done && (
                        <div className="space-y-1.5">
                          <span className="text-[11px] font-bold text-zinc-300 block">Registrar pagamento</span>
                          <div className="grid grid-cols-2 gap-2">
                            <input
                              type="text"
                              inputMode="decimal"
                              value={payAmountDrafts[debt.id] ?? ''}
                              onChange={(e) => setPayAmountDrafts((p) => ({ ...p, [debt.id]: onlyMoneyChars(e.target.value) }))}
                              placeholder={`Parcela: ${String(Math.min(debt.installmentAmount, s.remaining).toFixed(2)).replace('.', ',')}`}
                              className={INPUT_CLASS}
                            />
                            <input
                              type="date"
                              value={payDateDrafts[debt.id] || getTodayKey()}
                              onChange={(e) => setPayDateDrafts((p) => ({ ...p, [debt.id]: e.target.value }))}
                              className={INPUT_CLASS}
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRegisterPayment(debt)}
                            className="w-full px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-extrabold transition"
                          >
                            Pagar parcela
                          </button>
                          <p className="text-[10px] text-zinc-500 leading-snug apx-wrap">
                            O pagamento vira uma despesa do mês e desconta do saldo. Deixe o valor vazio para pagar a parcela inteira.
                          </p>
                        </div>
                      )}

                      {!s.done && (
                        <div className="space-y-1.5">
                          <span className="text-[11px] font-bold text-zinc-300 block">E se eu pagar a mais?</span>
                          <input
                            type="text"
                            inputMode="decimal"
                            value={extraDrafts[debt.id] ?? ''}
                            onChange={(e) => setExtraDrafts((p) => ({ ...p, [debt.id]: onlyMoneyChars(e.target.value) }))}
                            placeholder="Valor extra por mês (R$)"
                            className={INPUT_CLASS}
                          />
                          {sim && (
                            <div className="bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 space-y-0.5 tabular-nums">
                              <span className="text-[11px] text-zinc-200 block apx-wrap">
                                Quita em <strong>{formatMonthPt(sim.payoffDate)}</strong> ({sim.months} {sim.months === 1 ? 'mês' : 'meses'})
                              </span>
                              <span className="text-[11px] text-emerald-300 font-semibold block apx-wrap">
                                {sim.monthsSaved > 0 ? `${sim.monthsSaved} ${sim.monthsSaved === 1 ? 'mês' : 'meses'} a menos` : 'Mesmo prazo'}
                                {sim.savings > 0 ? ` • economia estimada de ${formatBRL(sim.savings)}` : ''}
                              </span>
                            </div>
                          )}
                          {simInvalid && (
                            <span className="text-[10px] text-zinc-500 block apx-wrap">
                              Não consegui estimar com esse valor e o juros informado.
                            </span>
                          )}
                          <p className="text-[10px] text-zinc-500 leading-snug apx-wrap">
                            {debt.interestRate > 0
                              ? 'A economia é uma estimativa calculada com o juros informado.'
                              : 'Sem juros informado, o valor extra só encurta o prazo.'}
                          </p>
                        </div>
                      )}

                      {debt.payments.length > 0 && (
                        <div className="space-y-1">
                          <span className="text-[11px] font-bold text-zinc-300 block">Pagamentos feitos</span>
                          {[...debt.payments].reverse().map((p) => (
                            <div key={p.id} className="flex items-center justify-between gap-2 text-[11px] tabular-nums">
                              <span className="text-zinc-300 apx-wrap min-w-0 flex-1">
                                {formatDatePt(p.date) || 'Sem data'} • {formatBRL(p.amount)}
                              </span>
                              <button
                                type="button"
                                aria-label="Remover pagamento"
                                onClick={() => handleRemovePayment(debt.id, p.id)}
                                className="shrink-0 p-1.5 rounded-lg text-zinc-500 hover:text-rose-300 hover:bg-zinc-800 transition"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => handleStartEdit(debt)}
                        className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 text-xs font-semibold"
                      >
                        Editar dívida
                      </button>

                      {confirmDeleteId === debt.id ? (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleDeleteDebt(debt.id)}
                            className="flex-1 px-3 py-2 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs font-bold"
                          >
                            Confirmar exclusão
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="flex-1 px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 text-xs font-bold"
                          >
                            Cancelar
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(debt.id)}
                          className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-rose-300 text-xs font-semibold transition"
                        >
                          Excluir dívida
                        </button>
                      )}
                      {confirmDeleteId === debt.id && (
                        <p className="text-[10px] text-zinc-500 leading-snug apx-wrap">
                          Os pagamentos já lançados continuam nas despesas e no saldo.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </BottomSheet>
    </section>
  );
}
