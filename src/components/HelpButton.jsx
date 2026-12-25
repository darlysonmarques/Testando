import { HelpCircle } from 'lucide-react';

/**
 * Botão "?" padrão do app. Regra de uso: colocar SEMPRE logo depois do rótulo
 * que ele explica (lado esquerdo); o lado direito da linha fica para valores/ações.
 *
 * - `active`: realça o botão enquanto a explicação está aberta (expansor inline).
 * - `text`: mostra um texto antes do ícone (ex.: "Como funciona ⓘ") em barras de ferramentas.
 *   O ícone fica sempre depois do texto, igual aos demais "?" do app.
 * Área de toque mínima de 32px. A margem negativa é só vertical: na horizontal, o realce
 * azul encostaria no rótulo.
 */
export default function HelpButton({ onClick, label, active = false, text = '', className = '' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      aria-expanded={typeof active === 'boolean' ? active : undefined}
      className={
        'inline-flex items-center justify-center gap-1 shrink-0 min-w-[32px] min-h-[32px] -my-2 p-2 rounded-lg transition ' +
        (active ? 'bg-sky-500/20 text-sky-300' : 'text-zinc-400 hover:text-zinc-200') +
        (text ? ' -mx-1.5 ' : ' ') +
        className
      }
    >
      {text ? <span className="text-[11px] font-bold">{text}</span> : null}
      <HelpCircle className="w-4 h-4" />
    </button>
  );
}
