import { normalizeHomeCards } from '../utils/homeCards.js';

/**
 * Posiciona um card da aba Hoje conforme a escolha do usuário. Oculto continua montado:
 * os painéis dele abrem por portal, então a busca e as notificações seguem funcionando.
 */
export default function HomeCard({ id, cards, defs, available = true, children }) {
  const { order, hidden } = normalizeHomeCards(cards, defs);
  return (
    <div style={{ order: order.indexOf(id) }} className={!available || hidden.includes(id) ? 'hidden' : 'min-w-0 space-y-4 empty:hidden'}>
      {children}
    </div>
  );
}
