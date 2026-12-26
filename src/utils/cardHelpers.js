// Cartão de crédito. Guarda tudo em state.finances.cards. A fatura é identificada pelo mês do vencimento.
// O que foi pago vem das próprias despesas (cardId + cardInvoice): apagar a despesa reabre a fatura.
import { addMonthsToKey } from './debtHelpers.js';
import { clampDayToMonth } from './subscriptions.js';
import { getTodayKey } from './dates.js';

export const MAX_CARDS = 10;
export const MAX_CARD_PURCHASES = 500;
export const MAX_CARD_INSTALLMENTS = 48;

export const getCards = (fin) => (Array.isArray(fin?.cards) ? fin.cards : []).filter((c) => c && c.id);

const dayInMonth = (ym, day) => {
  const [y, m] = ym.split('-').map(Number);
  return clampDayToMonth(y, m - 1, day);
};

/** Mês da fatura em que entra uma compra feita em `date`. No dia do fechamento já vai para a seguinte. */
export const invoiceMonthOf = (card, date) => {
  const ym = date.slice(0, 7);
  const closing = date >= dayInMonth(ym, card.closingDay) ? addMonthsToKey(ym, 1) : ym;
  return card.dueDay > card.closingDay ? closing : addMonthsToKey(closing, 1);
};

export const invoiceDueDate = (card, month) => dayInMonth(month, card.dueDay);

/** Valor de cada parcela; os centavos que sobram vão para a primeira. */
export const installmentValues = (amount, installments) => {
  const cents = Math.round(amount * 100);
  const base = Math.floor(cents / installments);
  return Array.from({ length: installments }, (_, i) => (i === 0 ? cents - base * (installments - 1) : base) / 100);
};

const round = (n) => Math.round(n * 100) / 100;

/** Fatura de um mês: itens, total, quanto já foi pago e quanto falta. */
export const getInvoice = (card, entries, month) => {
  const items = [];
  (card.purchases || []).forEach((p) => {
    const first = invoiceMonthOf(card, p.date);
    installmentValues(p.amount, p.installments).forEach((value, i) => {
      if (addMonthsToKey(first, i) === month) items.push({ ...p, value, number: i + 1 });
    });
  });
  const total = round(items.reduce((a, it) => a + it.value, 0));
  const paid = round((entries || [])
    .filter((e) => e.cardId === card.id && e.cardInvoice === month)
    .reduce((a, e) => a + (Number(e.amount) || 0), 0));
  const settled = (card.settled || []).includes(month);
  return { month, items, total, paid, settled, remaining: settled ? 0 : Math.max(0, round(total - paid)), dueDate: invoiceDueDate(card, month) };
};

/** Todos os meses com compras, em ordem. */
export const invoiceMonths = (card) => {
  const months = new Set();
  (card.purchases || []).forEach((p) => {
    const first = invoiceMonthOf(card, p.date);
    for (let i = 0; i < p.installments; i += 1) months.add(addMonthsToKey(first, i));
  });
  return [...months].sort();
};

export const getCardSummary = (card, entries, today = getTodayKey()) => {
  const invoices = invoiceMonths(card).map((m) => getInvoice(card, entries, m));
  const used = round(invoices.reduce((a, i) => a + i.remaining, 0));
  const overdue = invoices.filter((i) => i.remaining > 0 && i.dueDate < today);
  // Fatura em destaque: a mais antiga em aberto, ou a que recebe as compras de hoje.
  const current = invoices.find((i) => i.remaining > 0)?.month || invoiceMonthOf(card, today);
  return { used, available: round(card.limit - used), overdue, current };
};

/** Quanto falta pagar das faturas que vencem no mês, somando os cartões. */
export const getCardsForecastForMonth = (fin, month) =>
  round(getCards(fin).reduce((a, c) => a + getInvoice(c, fin?.entries, month).remaining, 0));
