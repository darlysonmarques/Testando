import { PickerInput } from './Themed.jsx';
import { useState } from 'react';
import { CreditCard, ChevronLeft, ChevronRight, Trash2 } from 'lucide-react';
import BottomSheet from './BottomSheet.jsx';
import { ABRIR_BTN_CLASS } from './abrirButton.js';
import { getTodayKey } from '../utils/dates.js';
import { addMonthsToKey, parseMoneyText } from '../utils/debtHelpers.js';
import { randSuffix } from '../ids.js';
import {
  MAX_CARDS, MAX_CARD_INSTALLMENTS, MAX_CARD_PURCHASES, getCardSummary, getCards, getInvoice
} from '../utils/cardHelpers.js';

const INPUT_CLASS =
  'w-full bg-zinc-900 border border-zinc-800 rounded-xl px-2.5 py-2 text-xs text-zinc-100 placeholder-zinc-500 outline-none focus:border-emerald-500/50 tabular-nums';
const PRIMARY = 'w-full px-3 py-2 rounded-xl bg-emerald-500 text-zinc-950 text-xs font-extrabold';
const SECONDARY = 'w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 text-xs font-semibold';
const money = (v) => String(v || '').replace(/[^0-9.,]/g, '').slice(0, 10);
const digits = (v, n) => v.replace(/[^0-9]/g, '').slice(0, n);
const datePt = (iso) => iso.split('-').reverse().join('/');
const monthPt = (ym) => `${ym.slice(5, 7)}/${ym.slice(0, 4)}`;

const Field = ({ label, children }) => (
  <label className="block min-w-0">
    <span className="text-[10px] text-zinc-400 block mb-1 apx-wrap">{label}</span>
    {children}
  </label>
);

/** Cartões de crédito: limite, faturas, compras parceladas e pagamento (vira despesa do mês). */
export default function CreditCardsCard({ state, setState, formatBRL, triggerToast }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(null); // cadastro/edição do cartão
  const [expandedId, setExpandedId] = useState(null);
  const [month, setMonth] = useState('');
  const [buy, setBuy] = useState({ title: '', amount: '', installments: '1', date: '' });
  const [confirmId, setConfirmId] = useState(null);

  const cards = getCards(state.finances);
  const entries = state.finances?.entries || [];
  const summaries = cards.map((c) => getCardSummary(c, entries));
  const used = summaries.reduce((a, s) => a + s.used, 0);
  const overdueCount = summaries.reduce((a, s) => a + s.overdue.length, 0);

  const setCards = (fn) => setState((prev) => {
    const fin = prev.finances || { totalBalance: 0, entries: [] };
    return { ...prev, finances: { ...fin, cards: fn(getCards(fin)) } };
  });
  const patchCard = (id, fn) => setCards((list) => list.map((c) => (c.id === id ? { ...c, ...fn(c) } : c)));

  const saveCard = () => {
    const name = form.name.trim().slice(0, 40);
    const limit = parseMoneyText(form.limit);
    const closingDay = Number(form.closingDay);
    const dueDay = Number(form.dueDay);
    if (!name) return triggerToast('Digite o nome do cartão');
    if (!limit) return triggerToast('Informe o limite');
    if (![closingDay, dueDay].every((d) => d >= 1 && d <= 31)) return triggerToast('Fechamento e vencimento: de 1 a 31');
    const data = { name, limit, closingDay, dueDay };
    if (form.id) patchCard(form.id, () => data);
    else {
      if (cards.length >= MAX_CARDS) return triggerToast(`Limite de ${MAX_CARDS} cartões`);
      const id = `card_${Date.now()}_${randSuffix(5)}`;
      setCards((list) => [...list, { id, ...data, purchases: [], settled: [] }]);
      setExpandedId(id);
      setMonth('');
    }
    setForm(null);
  };

  const addPurchase = (card) => {
    const title = buy.title.trim().slice(0, 60);
    const amount = parseMoneyText(buy.amount);
    const installments = Number(buy.installments) || 1;
    if (!title) return triggerToast('Descreva a compra');
    if (!amount) return triggerToast('Informe o valor total');
    if (installments < 1 || installments > MAX_CARD_INSTALLMENTS) return triggerToast(`Parcelas: de 1 a ${MAX_CARD_INSTALLMENTS}`);
    if ((card.purchases || []).length >= MAX_CARD_PURCHASES) return triggerToast('Limite de compras neste cartão');
    const purchase = { id: `buy_${Date.now()}_${randSuffix(5)}`, title, amount, installments, date: buy.date || getTodayKey() };
    patchCard(card.id, (c) => ({ purchases: [...(c.purchases || []), purchase] }));
    setBuy({ title: '', amount: '', installments: '1', date: '' });
    setMonth('');
    triggerToast('Compra registrada');
  };

  const payInvoice = (card, invoice) => {
    const amount = invoice.remaining;
    const date = getTodayKey();
    setState((prev) => {
      const fin = prev.finances || { totalBalance: 0, entries: [] };
      const list = fin.entries || [];
      const current = getCards(fin).find((c) => c.id === card.id);
      if (!current || getInvoice(current, list, invoice.month).remaining <= 0) return prev;
      const entry = {
        id: `fin_card_${Date.now()}_${randSuffix(5)}`,
        kind: 'expense',
        amount,
        title: `Fatura ${card.name} (${monthPt(invoice.month)})`,
        expenseType: 'essencial',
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
        cardId: card.id,
        cardInvoice: invoice.month
      };
      return { ...prev, finances: { ...fin, totalBalance: Number(((Number(fin.totalBalance) || 0) - amount).toFixed(2)), entries: [entry, ...list] } };
    });
    setMonth('');
    triggerToast('Fatura paga');
  };

  return (
    <section className="bg-zinc-900/75 border border-zinc-800 rounded-3xl p-4 space-y-3 min-w-0">
      <div className="flex items-center justify-between gap-2 min-w-0">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <CreditCard className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <h3 className="font-semibold text-sm text-zinc-100 apx-wrap">Cartão de crédito</h3>
          </div>
          <span className="text-[11px] text-zinc-400 tabular-nums block mt-0.5 apx-wrap">
            {cards.length === 0 ? 'Nenhum cartão cadastrado' : `${cards.length} ${cards.length === 1 ? 'cartão' : 'cartões'} • Em aberto ${formatBRL(used)}`}
          </span>
          {overdueCount > 0 && (
            <span className="text-[11px] font-bold text-rose-300 block mt-0.5">
              {overdueCount === 1 ? '1 fatura atrasada' : `${overdueCount} faturas atrasadas`}
            </span>
          )}
        </div>
        <button data-abrir type="button" onClick={() => setOpen(true)} className={ABRIR_BTN_CLASS}>Abrir</button>
      </div>

      <BottomSheet open={open} onClose={() => { setOpen(false); setForm(null); setConfirmId(null); }} title="Cartão de crédito">
        <div className="pt-2.5 border-t border-zinc-800/80 space-y-2.5 min-w-0">
          {form ? (
            <div className="bg-zinc-950/90 border border-zinc-800 rounded-2xl p-3 space-y-2">
              <input type="text" maxLength={40} placeholder="Nome do cartão" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={INPUT_CLASS} />
              <Field label="Limite (R$)">
                <input type="text" inputMode="decimal" placeholder="0,00" value={form.limit} onChange={(e) => setForm({ ...form, limit: money(e.target.value) })} className={INPUT_CLASS} />
              </Field>
              <div className="grid grid-cols-2 gap-2">
                <Field label="Dia do fechamento">
                  <input type="text" inputMode="numeric" value={form.closingDay} onChange={(e) => setForm({ ...form, closingDay: digits(e.target.value, 2) })} className={INPUT_CLASS} />
                </Field>
                <Field label="Dia do vencimento">
                  <input type="text" inputMode="numeric" value={form.dueDay} onChange={(e) => setForm({ ...form, dueDay: digits(e.target.value, 2) })} className={INPUT_CLASS} />
                </Field>
              </div>
              <button type="button" onClick={saveCard} className={PRIMARY}>{form.id ? 'Salvar alterações' : 'Salvar cartão'}</button>
              <button type="button" onClick={() => setForm(null)} className={SECONDARY}>Cancelar</button>
            </div>
          ) : (
            <button type="button" onClick={() => setForm({ name: '', limit: '', closingDay: '', dueDay: '' })} className={PRIMARY}>Novo cartão</button>
          )}

          {cards.map((card, index) => {
            const s = summaries[index];
            const isOpen = expandedId === card.id;
            const invoice = getInvoice(card, entries, month || s.current);
            const pct = Math.min(100, Math.round((s.used / card.limit) * 100)) || 0;
            return (
              <div key={card.id} className="bg-zinc-950/90 border border-zinc-800/80 rounded-2xl p-3 space-y-2 min-w-0">
                <button type="button" onClick={() => { setExpandedId(isOpen ? null : card.id); setMonth(''); setConfirmId(null); }} className="w-full text-left">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-semibold text-zinc-100 apx-wrap min-w-0">{card.name}</span>
                    <span className={'shrink-0 text-[11px] font-extrabold tabular-nums ' + (s.available < 0 ? 'text-rose-300' : 'text-emerald-300')}>
                      Disponível {formatBRL(s.available)}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-zinc-800 overflow-hidden mt-2">
                    <div className={'h-full rounded-full ' + (pct >= 80 ? 'bg-amber-400' : 'bg-emerald-400')} style={{ width: `${pct}%` }} />
                  </div>
                  <span className="text-[10px] text-zinc-400 tabular-nums block mt-1 apx-wrap">
                    {formatBRL(s.used)} usados de {formatBRL(card.limit)} • fecha dia {card.closingDay}, vence dia {card.dueDay}
                  </span>
                </button>

                {isOpen && (
                  <div className="space-y-2 pt-2 border-t border-zinc-800/80">
                    <div className="flex items-center justify-between gap-2">
                      <button type="button" aria-label="Fatura anterior" onClick={() => setMonth(addMonthsToKey(invoice.month, -1))} className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300"><ChevronLeft className="w-4 h-4" /></button>
                      <div className="text-center tabular-nums min-w-0">
                        <span className="text-[11px] font-bold text-zinc-200 block">Fatura {monthPt(invoice.month)}</span>
                        <strong className="text-sm text-zinc-100 block">{formatBRL(invoice.total)}</strong>
                        <span className={'text-[10px] block ' + (invoice.remaining > 0 && invoice.dueDate < getTodayKey() ? 'text-rose-300 font-bold' : 'text-zinc-400')}>
                          {invoice.total === 0 ? 'Sem compras' : invoice.remaining === 0 ? 'Paga' : `Falta ${formatBRL(invoice.remaining)} • vence ${datePt(invoice.dueDate)}`}
                        </span>
                      </div>
                      <button type="button" aria-label="Próxima fatura" onClick={() => setMonth(addMonthsToKey(invoice.month, 1))} className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300"><ChevronRight className="w-4 h-4" /></button>
                    </div>

                    {invoice.items.map((it) => (
                      <div key={it.id} className="flex items-center justify-between gap-2 text-[11px] tabular-nums">
                        <span className="text-zinc-300 apx-wrap min-w-0 flex-1">{it.title}{it.installments > 1 ? ` (${it.number}/${it.installments})` : ''}</span>
                        <span className="shrink-0 text-zinc-100 font-bold">{formatBRL(it.value)}</span>
                        <button
                          type="button"
                          aria-label={`Remover compra ${it.title}`}
                          onClick={() => (confirmId === it.id
                            ? patchCard(card.id, (c) => ({ purchases: c.purchases.filter((p) => p.id !== it.id) }))
                            : setConfirmId(it.id))}
                          className={'shrink-0 p-1.5 rounded-lg ' + (confirmId === it.id ? 'bg-rose-500/20 text-rose-300 text-[10px] font-bold' : 'text-zinc-500')}
                        >
                          {confirmId === it.id ? 'Remover?' : <Trash2 className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    ))}

                    {invoice.remaining > 0 && (
                      <>
                        <button type="button" onClick={() => payInvoice(card, invoice)} className={PRIMARY}>Pagar fatura</button>
                        <button type="button" onClick={() => patchCard(card.id, (c) => ({ settled: [...(c.settled || []), invoice.month] }))} className={SECONDARY}>
                          Já paguei (sem lançar despesa)
                        </button>
                      </>
                    )}
                    {invoice.settled && (
                      <button type="button" onClick={() => patchCard(card.id, (c) => ({ settled: c.settled.filter((m) => m !== invoice.month) }))} className={SECONDARY}>Reabrir fatura</button>
                    )}

                    <div className="space-y-2 pt-2 border-t border-zinc-800/80">
                      <span className="text-[11px] font-bold text-zinc-300 block">Nova compra</span>
                      <input type="text" maxLength={60} placeholder="Descrição" value={buy.title} onChange={(e) => setBuy({ ...buy, title: e.target.value })} className={INPUT_CLASS} />
                      <div className="grid grid-cols-2 gap-2">
                        <Field label="Valor total (R$)">
                          <input type="text" inputMode="decimal" placeholder="0,00" value={buy.amount} onChange={(e) => setBuy({ ...buy, amount: money(e.target.value) })} className={INPUT_CLASS} />
                        </Field>
                        <Field label="Parcelas">
                          <input type="text" inputMode="numeric" value={buy.installments} onChange={(e) => setBuy({ ...buy, installments: digits(e.target.value, 2) })} className={INPUT_CLASS} />
                        </Field>
                      </div>
                      <Field label="Data da compra">
                        <PickerInput type="date" value={buy.date || getTodayKey()} onChange={(e) => setBuy({ ...buy, date: e.target.value })} className={INPUT_CLASS} />
                      </Field>
                      <button type="button" onClick={() => addPurchase(card)} className={PRIMARY}>Adicionar compra</button>
                    </div>

                    <button type="button" onClick={() => setForm({ id: card.id, name: card.name, limit: String(card.limit).replace('.', ','), closingDay: String(card.closingDay), dueDay: String(card.dueDay) })} className={SECONDARY}>Editar cartão</button>
                    <button
                      type="button"
                      onClick={() => (confirmId === card.id ? setCards((list) => list.filter((c) => c.id !== card.id)) : setConfirmId(card.id))}
                      className={confirmId === card.id ? 'w-full px-3 py-2 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs font-bold' : SECONDARY}
                    >
                      {confirmId === card.id ? 'Confirmar exclusão (as despesas ficam)' : 'Excluir cartão'}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </BottomSheet>
    </section>
  );
}
