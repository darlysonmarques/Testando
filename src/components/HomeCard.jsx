import { normalizeHomeCards } from '../utils/homeCards.js';

/**
 * Posiciona um card da aba Hoje conforme a escolha do usuário. Oculto continua montado:
 * os painéis dele abrem por portal, então a busca e as notificações seguem funcionando.
 */
export default function HomeCard({ id, cards, available = true, children }) {
  const { order, hidden } = normalizeHomeCards(cards);
  return (
    <div style={{ order: order.indexOf(id) }} className={!available || hidden.includes(id) ? 'hidden' : 'min-w-0'}>
      {children}
    </div>
  );
}
