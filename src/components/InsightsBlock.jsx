import { evaluateAdaptiveTdee } from '../utils/nutritionInsights.js';
import { buildCrossInsights, MIN_DAYS_PER_GROUP } from '../utils/crossInsights.js';

const box = 'bg-zinc-950/85 border border-zinc-800/85 rounded-2xl p-3 space-y-1.5 min-w-0';

// Fica dentro de "Sua evolução": gasto calórico medido e cruzamento entre áreas.
export default function InsightsBlock({ state }) {
  const tdee = evaluateAdaptiveTdee(state);
  const insights = buildCrossInsights(state);
  return (
    <>
      <div className={box}>
        <p className="text-[11px] font-bold text-zinc-200">Seu gasto real</p>
        {tdee.status === 'insufficient' ? (
          <p className="text-[11px] text-zinc-400 leading-relaxed">{tdee.summary}</p>
        ) : (
          <>
            <p className="text-lg font-black text-orange-300 tabular-nums">~{tdee.estimatedTdee.toLocaleString('pt-BR')} kcal por dia</p>
            <p className="text-[11px] text-zinc-400 leading-relaxed">
              {tdee.summary} Estimado pelo que você comeu e pela mudança do seu peso. Dias registrados pela metade distorcem a conta.
            </p>
          </>
        )}
      </div>

      <div className={box}>
        <p className="text-[11px] font-bold text-zinc-200">Ligações entre suas áreas</p>
        {insights.length === 0 ? (
          <p className="text-[11px] text-zinc-400 leading-relaxed">
            Nenhuma diferença clara por enquanto. A comparação precisa de pelo menos {MIN_DAYS_PER_GROUP} dias em cada grupo.
          </p>
        ) : (
          <>
            {insights.map((item) => (
              <div key={item.id}>
                <p className="text-xs text-zinc-200 leading-relaxed">{item.text}</p>
                <p className="text-[10px] text-zinc-500">{item.sample}</p>
              </div>
            ))}
            <p className="text-[10px] italic text-zinc-500">São indícios dos seus registros, não prova de causa.</p>
          </>
        )}
      </div>
    </>
  );
}
