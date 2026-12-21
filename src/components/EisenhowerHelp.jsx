import { useState } from 'react';
import BottomSheet from './BottomSheet.jsx';
import HelpButton from './HelpButton.jsx';

// Texto de apoio fixo (explicação do método). Não usa nem grava dados do app.
const QUADRANTS_HELP = [
  { code: 'Q1', label: 'Fazer agora', rule: 'Importante e urgente', hint: 'Tem prazo curto e traz consequência real se ficar sem fazer.' },
  { code: 'Q2', label: 'Planejar', rule: 'Importante, não urgente', hint: 'Vale a pena e não tem pressa. É onde ficam estudos, treino e projetos de longo prazo.' },
  { code: 'Q3', label: 'Delegar', rule: 'Não importante, urgente', hint: 'Pede ação rápida, mas não é prioridade sua. Peça ajuda, adie ou resolva logo e siga.' },
  { code: 'Q4', label: 'Eliminar', rule: 'Não importante, não urgente', hint: 'Não tem pressa nem pesa nos seus objetivos. Reconsidere se vale manter.' }
];

/**
 * Botão "?" com a explicação da Matriz de Eisenhower em um sheet.
 * `label` mostra um texto ao lado do ícone (usado na visão Matriz).
 */
export default function EisenhowerHelp({ label = '' }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <HelpButton onClick={() => setOpen(true)} label="O que é a Matriz de Eisenhower?" text={label} active={false} />
      <BottomSheet open={open} onClose={() => setOpen(false)} title="Matriz de Eisenhower" zIndexClass="z-[70]">
        <div className="space-y-3 pb-2 normal-case tracking-normal">
          <p className="text-xs text-zinc-300 leading-relaxed">
            A matriz organiza suas tarefas por duas perguntas: <span className="font-bold text-zinc-100">é importante?</span> e{' '}
            <span className="font-bold text-zinc-100">é urgente?</span> A combinação das respostas define o quadrante.
          </p>
          <div className="space-y-2">
            {QUADRANTS_HELP.map((q) => (
              <div key={q.code} className="rounded-2xl border border-zinc-800 bg-zinc-950/70 p-3">
                <p className="text-xs font-bold text-zinc-100">
                  {q.code} · {q.label}
                  <span className="font-normal text-zinc-500"> — {q.rule}</span>
                </p>
                <p className="text-[11px] text-zinc-400 mt-1 leading-snug">{q.hint}</p>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-zinc-400 leading-relaxed">
            Isso é independente da prioridade (Alta, Média, Baixa): uma tarefa de prioridade alta pode não ser urgente. Classificar é opcional, e dá para mudar depois a qualquer momento.
          </p>
        </div>
      </BottomSheet>
    </>
  );
}
