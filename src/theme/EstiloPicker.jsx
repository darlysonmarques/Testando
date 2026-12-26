import { useState } from 'react';
import { loadAuto, saveAuto, saveTheme } from './theme.js';
import { useTheme } from './useTheme.js';

const OPCOES = [{ id: 'padrao', label: 'Padrão' }, { id: 'dourado', label: 'Dourado' }, { id: 'crimson', label: 'Crimson' }, { id: 'claro', label: 'Claro' }];
const MAXIMO = 8;
const CAMPO = 'bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-2 text-xs text-zinc-100';
const botao = (ativo) => 'rounded-xl text-xs font-bold border transition ' + (
  ativo ? 'bg-emerald-400 text-zinc-950 border-emerald-300' : 'bg-zinc-900 text-zinc-300 border-zinc-800'
);

export default function EstiloPicker() {
  const atual = useTheme();
  const [auto, setAuto] = useState(loadAuto);

  const gravar = (periodos) => setAuto(saveAuto({ ativo: true, periodos }));
  const mudar = (i, campo, valor) => {
    if (!valor) return;
    gravar(auto.periodos.map((p, n) => (n === i ? { ...p, [campo]: valor } : p)));
  };
  const escolher = (id) => {
    saveTheme(id);
    setAuto(loadAuto());
  };
  // Ao desligar, fica o tema que está na tela.
  const alternar = () => (auto.ativo ? escolher(atual) : gravar(auto.periodos));
  const adicionar = () => {
    const usados = new Set(auto.periodos.map((p) => p.inicio));
    const inicio = Array.from({ length: 24 }, (_, h) => String((h + 12) % 24).padStart(2, '0') + ':00').find((h) => !usados.has(h));
    const tema = OPCOES.find((o) => !auto.periodos.some((p) => p.tema === o.id))?.id || 'padrao';
    gravar([...auto.periodos, { inicio, tema }]);
  };

  return (
    <div className="bg-zinc-950/90 border border-zinc-800 rounded-2xl p-3.5 space-y-3">
      <span className="text-xs font-bold text-zinc-100 block">Temas</span>
      <div className="grid grid-cols-2 gap-2">
        {OPCOES.map((o) => (
          <button key={o.id} type="button" aria-pressed={atual === o.id} onClick={() => escolher(o.id)} className={'py-2 px-2 ' + botao(atual === o.id)}>
            {o.label}
          </button>
        ))}
      </div>

      <div className="pt-3 border-t border-zinc-800/80 flex items-center justify-between gap-3">
        <div>
          <span className="text-xs font-bold text-zinc-100 block">Automático</span>
          <span className="text-[10px] text-zinc-400 block">Troca o tema nos horários que você definir</span>
        </div>
        <button type="button" aria-pressed={auto.ativo} onClick={alternar} className={'px-3 py-1.5 shrink-0 ' + botao(auto.ativo)}>
          {auto.ativo ? 'Ativado' : 'Desativado'}
        </button>
      </div>

      {auto.ativo && (
        <div className="space-y-2">
          {auto.periodos.map((p, i) => (
            <div key={i} className="flex items-center gap-2">
              <input type="time" aria-label="Início" value={p.inicio} onChange={(e) => mudar(i, 'inicio', e.target.value)} className={CAMPO + ' tabular-nums'} />
              <select aria-label="Tema do período" value={p.tema} onChange={(e) => mudar(i, 'tema', e.target.value)} className={CAMPO + ' flex-1 min-w-0'}>
                {OPCOES.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
              </select>
              {auto.periodos.length > 2 && (
                <button type="button" aria-label="Remover horário" onClick={() => gravar(auto.periodos.filter((_, n) => n !== i))} className="px-2.5 py-2 rounded-lg border border-zinc-800 text-xs text-zinc-400">✕</button>
              )}
            </div>
          ))}
          {auto.periodos.length < MAXIMO && (
            <button type="button" onClick={adicionar} className={'w-full py-2 ' + botao(false)}>Adicionar horário</button>
          )}
        </div>
      )}
    </div>
  );
}
