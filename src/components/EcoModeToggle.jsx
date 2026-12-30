import { useEffect, useState } from 'react';
import { BatteryLow } from 'lucide-react';
import { ECO_EVENT, getEcoState, setEcoAuto, setEcoEnabled } from '../utils/ecoMode.js';

const botao = (on) => 'px-3 py-1.5 rounded-xl text-[11px] font-extrabold border transition shrink-0 ' + (
  on ? 'bg-emerald-400 text-zinc-950 border-emerald-300' : 'bg-zinc-900 text-zinc-300 border-zinc-700'
);

/** Interruptor "Economia de energia" (Configurações do app). */
export default function EcoModeToggle() {
  const [eco, setEco] = useState(getEcoState);
  useEffect(() => {
    const read = () => setEco(getEcoState());
    window.addEventListener(ECO_EVENT, read);
    read();
    return () => window.removeEventListener(ECO_EVENT, read);
  }, []);

  return (
    <div className="bg-zinc-950/90 border border-zinc-800 rounded-2xl p-3.5 space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-10 h-10 rounded-2xl bg-amber-500/15 border border-amber-500/35 flex items-center justify-center shrink-0">
            <BatteryLow className="w-5 h-5 text-amber-300" />
          </div>
          <div className="min-w-0">
            <span className="text-xs font-bold text-zinc-100 block">Economia de energia</span>
            <span className="text-[10px] text-zinc-400 block">
              {eco.byBattery ? 'Ligado sozinho pela bateria baixa' : 'Menos brilho, fundo preto e sem animações'}
            </span>
          </div>
        </div>
        <button type="button" data-testid="eco-toggle" aria-pressed={eco.active} onClick={() => setEcoEnabled(!eco.active)} className={botao(eco.active)}>
          {eco.active ? 'Ativado' : 'Desativado'}
        </button>
      </div>

      <div className="pt-3 border-t border-zinc-800/80">
        <button type="button" role="checkbox" data-testid="eco-auto" aria-checked={eco.auto} onClick={() => setEcoAuto(!eco.auto)} className="w-full flex items-center gap-4 pl-2 text-left">
          <span className={'w-6 h-6 shrink-0 rounded-md border-2 flex items-center justify-center text-sm font-black ' + (eco.auto ? 'bg-emerald-400 border-emerald-300 text-zinc-950' : 'border-zinc-600')}>
            {eco.auto ? '✓' : ''}
          </span>
          <span className="text-[11px] text-zinc-300">Ligar sozinho com 20% de bateria</span>
        </button>
      </div>
    </div>
  );
}
