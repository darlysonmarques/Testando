import { PickerInput, ThemedSelect } from '../components/Themed.jsx';
import { useState } from 'react';
import { completos, loadAuto, loadTheme, saveAuto, saveTheme } from './theme.js';
import { useTheme } from './useTheme.js';
import { isEcoActive, setEcoEnabled } from '../utils/ecoMode.js';

const OPCOES = [{ id: 'padrao', label: 'Padrão' }, { id: 'dourado', label: 'Dourado' }, { id: 'crimson', label: 'Crimson' }, { id: 'claro', label: 'Claro' }];
const MAXIMO = 8;
const CAMPO = 'bg-zinc-900 border border-zinc-700 rounded-lg px-2.5 py-2 text-xs text-zinc-100';
const botao = (ativo) => 'rounded-xl text-xs font-bold border transition ' + (
  ativo ? 'bg-emerald-400 text-zinc-950 border-emerald-300' : 'bg-zinc-900 text-zinc-300 border-zinc-800'
);

export default function EstiloPicker() {
  const naTela = useTheme(); // o marcado: na economia é o Padrão
  const atual = loadTheme(); // a escolha guardada, que volta ao desligar a economia
  const [auto, setAuto] = useState(loadAuto);

  const [erro, setErro] = useState('');
  const gravar = (periodos) => {
    setErro('');
    setAuto(saveAuto({ ativo: true, periodos }));
  };
  const mudar = (i, campo, valor) => {
    if (!valor) return;
    if (campo === 'inicio' && auto.periodos.some((p, n) => n !== i && p.inicio === valor)) {
      setErro('Já existe um tema às ' + valor + '. Escolha outro horário.');
      return;
    }
    gravar(auto.periodos.map((p, n) => (n === i ? { ...p, [campo]: valor } : p)));
  };
  const escolher = (id) => {
    saveTheme(id);
    setAuto(loadAuto());
  };
  // Na economia, escolher outro tema desliga a economia; tocar no Padrão não apaga a escolha guardada.
  const tocar = (id) => {
    if (!isEcoActive()) return escolher(id);
    if (id === naTela) return;
    escolher(id);
    setEcoEnabled(false);
  };
  // Ao desligar, fica o tema que está na tela.
  const alternar = () => (auto.ativo ? escolher(atual) : gravar(auto.periodos));
  const adicionar = () => gravar([...auto.periodos, { inicio: '', tema: '' }]);
  const incompleto = completos(auto.periodos).length < auto.periodos.length;

  return (
    <div className="bg-zinc-950/90 border border-zinc-800 rounded-2xl p-3.5 space-y-3">
      <span className="text-xs font-bold text-zinc-100 block">Temas</span>
      <div className="grid grid-cols-2 gap-2">
        {OPCOES.map((o) => (
          <button key={o.id} type="button" aria-pressed={naTela === o.id} onClick={() => tocar(o.id)} className={'py-2 px-2 ' + botao(naTela === o.id)}>
            {o.label}
          </button>
        ))}
      </div>
      {naTela !== atual && (
        <span className="text-[10px] text-zinc-400 block">
          A economia de energia usa o Padrão. Ao desligar, volta o {OPCOES.find((o) => o.id === atual).label}.
        </span>
      )}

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
              <div className="relative w-20 shrink-0">
                <div className={CAMPO + ' tabular-nums text-center pointer-events-none'}>{p.inicio || '--:--'}</div>
                <PickerInput type="time" aria-label="Início" value={p.inicio} onChange={(e) => mudar(i, 'inicio', e.target.value)} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
              </div>
              <ThemedSelect aria-label="Tema do período" value={p.tema} onChange={(e) => mudar(i, 'tema', e.target.value)} className={CAMPO + ' flex-1 min-w-0'}>
                <option value="" disabled>Escolha o tema</option>
                {OPCOES.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
              </ThemedSelect>
              <button type="button" aria-label="Remover horário" onClick={() => gravar(auto.periodos.filter((_, n) => n !== i))} className="px-2.5 py-2 rounded-lg border border-zinc-800 text-xs text-zinc-400">✕</button>
            </div>
          ))}
          {erro && <span role="alert" className="text-[11px] text-rose-300 block">{erro}</span>}
          {completos(auto.periodos).length < 2 && (
            <span className="text-[11px] text-zinc-400 block">Defina pelo menos dois horários. Até lá, o tema atual continua.</span>
          )}
          {auto.periodos.length < MAXIMO && !incompleto && (
            <button type="button" onClick={adicionar} className={'w-full py-2 ' + botao(false)}>Adicionar horário</button>
          )}
        </div>
      )}
    </div>
  );
}
