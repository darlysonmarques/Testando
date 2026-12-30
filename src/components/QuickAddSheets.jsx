import { PickerInput } from './Themed.jsx';
import { useEffect, useState } from 'react';
import { Clock, Minus, Plus } from 'lucide-react';
import BottomSheet from './BottomSheet.jsx';
import { DrinkIcon, MealIcon } from './icons.jsx';
import { MAX_DRINK_ML, MIN_DRINK_ML } from '../data/constants.js';
import { clampRange, formatKcalLabel } from '../utils/dates.js';
import { estimateDrinkMetrics } from '../utils/nutrition.js';
import { useCorBebida, useCorRefeicao } from '../theme/corAtalho.js';

const nowHm = () => {
  const d = new Date();
  return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
};

/** Campo de horário opcional: vazio = agora. Horário futuro vira "agora". */
function TimeField({ value, onChange, accent = 'focus:border-sky-500' }) {
  const [custom, setCustom] = useState(Boolean(value));
  return (
    <div className="flex items-center gap-2 flex-wrap">
      <button
        type="button"
        onClick={() => {
          // ao ativar, já mostra a hora atual (campo vazio ficava em branco); ao desativar, volta para "Agora"
          onChange(custom ? '' : nowHm());
          setCustom((v) => !v);
        }}
        className={
          'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-[11px] font-semibold ' +
          (custom ? 'bg-amber-500/15 border-amber-500/40 text-amber-200' : 'bg-zinc-900 border-zinc-800 text-zinc-300')
        }
      >
        <Clock className="w-3.5 h-3.5" />
        {custom ? 'Horário personalizado' : 'Agora'}
      </button>
      {custom && (
        <PickerInput
          type="time"
          value={value}
          max={nowHm()}
          onChange={(e) => onChange(e.target.value)}
          className={'min-w-[5.5rem] bg-zinc-950 border border-zinc-800 rounded-full px-3 py-1 text-[11px] font-bold tabular-nums text-zinc-100 text-center focus:outline-none ' + accent}
        />
      )}
    </div>
  );
}

/**
 * Bottom Sheet para registrar água/bebida: ajusta o volume, mostra o impacto e confirma.
 * `drink` = { name, icon, color, amountMl, sugarG?, liquidKcal?, caffeineMg? }
 * `onConfirm({ ...drink, amountMl, sugarG, liquidKcal, caffeineMg, time })`
 */
export function DrinkAddSheet({ open, onClose, drink, onConfirm }) {
  const corBebida = useCorBebida();
  const [ml, setMl] = useState(200);
  const [time, setTime] = useState('');

  useEffect(() => {
    if (open && drink) {
      setMl(clampRange(Number(drink.amountMl) || 200, MIN_DRINK_ML, MAX_DRINK_ML, 200));
      setTime('');
    }
  }, [open, drink]);

  if (!drink) return null;
  const baseMl = Math.max(1, Number(drink.amountMl) || ml);
  const ratio = ml / baseMl;
  const hasExplicit =
    Number.isFinite(Number(drink.sugarG)) &&
    Number.isFinite(Number(drink.liquidKcal)) &&
    Number.isFinite(Number(drink.caffeineMg));
  const scaled = hasExplicit
    ? {
        sugarG: Math.round(Number(drink.sugarG) * ratio * 10) / 10,
        liquidKcal: Math.round(Number(drink.liquidKcal) * ratio),
        caffeineMg: Math.round(Number(drink.caffeineMg) * ratio)
      }
    : {};
  const metrics = estimateDrinkMetrics({ ...drink, amountMl: ml, ...scaled });
  const color = corBebida(drink);
  const step = (delta) => setMl((v) => clampRange(v + delta, MIN_DRINK_ML, MAX_DRINK_ML, v));

  const confirm = () => {
    const safeTime = time && time > nowHm() ? undefined : time || undefined;
    onConfirm({ ...drink, amountMl: ml, ...scaled, time: safeTime });
    onClose();
  };

  return (
    <BottomSheet open={open} onClose={onClose} title={`Adicionar ${drink.name || 'bebida'}`} subtitle="Ajuste a quantidade e confirme">
      <div className="space-y-4">
        <div className="flex items-center justify-center gap-4">
          <button
            type="button"
            onClick={() => step(-50)}
            aria-label="Diminuir 50 ml"
            className="w-11 h-11 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center active:scale-95 transition"
          >
            <Minus className="w-4 h-4 text-zinc-200" />
          </button>
          <div className="flex flex-col items-center min-w-[7rem]">
            <DrinkIcon iconId={drink.icon} className="w-7 h-7" color={color} />
            <span className="text-3xl font-extrabold tabular-nums text-zinc-50 leading-tight">{ml}</span>
            <span className="text-[11px] font-semibold text-zinc-400">ml</span>
          </div>
          <button
            type="button"
            onClick={() => step(50)}
            aria-label="Aumentar 50 ml"
            className="w-11 h-11 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center active:scale-95 transition"
          >
            <Plus className="w-4 h-4 text-zinc-200" />
          </button>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {[100, 200, 300, 500].map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setMl(v)}
              className={
                'py-1.5 rounded-xl border text-xs font-bold tabular-nums ' +
                (ml === v ? 'bg-sky-500/20 border-sky-400/60 text-sky-100' : 'bg-zinc-900 border-zinc-800 text-zinc-300')
              }
            >
              {v} ml
            </button>
          ))}
        </div>

        {(metrics.sugarG > 0 || metrics.liquidKcal > 0 || metrics.caffeineMg > 0) && (
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-zinc-900 border border-zinc-800 py-2">
              <div className="text-sm font-extrabold tabular-nums text-rose-300">{Math.round(metrics.sugarG)} g</div>
              <div className="text-[10px] text-zinc-500">açúcar</div>
            </div>
            <div className="rounded-xl bg-zinc-900 border border-zinc-800 py-2">
              <div className="text-sm font-extrabold tabular-nums text-orange-300">{Math.round(metrics.liquidKcal)}</div>
              <div className="text-[10px] text-zinc-500">kcal</div>
            </div>
            <div className="rounded-xl bg-zinc-900 border border-zinc-800 py-2">
              <div className="text-sm font-extrabold tabular-nums text-amber-300">{Math.round(metrics.caffeineMg)} mg</div>
              <div className="text-[10px] text-zinc-500">cafeína</div>
            </div>
          </div>
        )}

        <TimeField value={time} onChange={setTime} />

        <button
          type="button"
          onClick={confirm}
          className="w-full py-3 rounded-2xl bg-gradient-to-b from-sky-300 to-sky-500 text-zinc-950 font-extrabold text-sm active:scale-[0.98] transition"
        >
          Adicionar {ml} ml
        </button>
      </div>
    </BottomSheet>
  );
}

const PORTIONS = [0.5, 1, 1.5, 2];

/**
 * Bottom Sheet para registrar refeição/calorias: porção, horário e impacto na meta do dia.
 * `meal` = { name, icon, color, kcal, protein, carbs, fat, items?, source }
 * `onConfirm({ ...meal, kcal, protein, carbs, fat, items, time })`
 */
export function MealAddSheet({ open, onClose, meal, remainingKcal, onConfirm }) {
  const corRefeicao = useCorRefeicao();
  const [portion, setPortion] = useState(1);
  const [time, setTime] = useState('');

  useEffect(() => {
    if (open) {
      setPortion(1);
      setTime('');
    }
  }, [open, meal]);

  if (!meal) return null;
  const scale = (v) => (Number.isFinite(Number(v)) ? Math.round(Number(v) * portion * 10) / 10 : v);
  const kcal = Math.round((Number(meal.kcal) || 0) * portion);
  const color = corRefeicao(meal);
  const remaining = Number.isFinite(Number(remainingKcal)) ? Math.round(remainingKcal) : null;
  const after = remaining === null ? null : remaining - kcal;

  const confirm = () => {
    const safeTime = time && time > nowHm() ? undefined : time || undefined;
    onConfirm({
      ...meal,
      kcal,
      protein: scale(meal.protein),
      carbs: scale(meal.carbs),
      fat: scale(meal.fat),
      // Com porção diferente de 1x, os itens (gramas) não batem mais com o total: registra só o total.
      items: portion === 1 ? meal.items : undefined,
      name: portion === 1 ? meal.name : `${meal.name} (${portion}x)`,
      time: safeTime
    });
    onClose();
  };

  return (
    <BottomSheet open={open} onClose={onClose} title={`Adicionar ${meal.name || 'refeição'}`} subtitle="Escolha a porção e confirme">
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <div
            className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0"
            style={{ backgroundColor: color + '1F', border: '1px solid ' + color + '66' }}
          >
            <MealIcon iconId={meal.icon} className="w-6 h-6" color={color} />
          </div>
          <div className="min-w-0">
            <div className="text-3xl font-extrabold tabular-nums text-zinc-50 leading-none">
              {kcal.toLocaleString('pt-BR')} <span className="text-sm font-bold text-zinc-300">kcal</span>
            </div>
            <div className="text-[11px] text-zinc-400 mt-1 tabular-nums">
              P {Math.round(Number(scale(meal.protein)) || 0)} g • C {Math.round(Number(scale(meal.carbs)) || 0)} g • G{' '}
              {Math.round(Number(scale(meal.fat)) || 0)} g
            </div>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {PORTIONS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPortion(p)}
              className={
                'py-1.5 rounded-xl border text-xs font-bold tabular-nums ' +
                (portion === p ? 'bg-orange-500/20 border-orange-400/60 text-orange-100' : 'bg-zinc-900 border-zinc-800 text-zinc-300')
              }
            >
              {p}x
            </button>
          ))}
        </div>

        {after !== null && (
          <p className={'text-[11px] font-semibold tabular-nums ' + (after >= 0 ? 'text-emerald-300' : 'text-amber-300')}>
            {after >= 0
              ? `Depois disso restam ${formatKcalLabel(after)} na meta do dia`
              : `Passa ${formatKcalLabel(Math.abs(after))} da meta do dia`}
          </p>
        )}

        <TimeField value={time} onChange={setTime} accent="focus:border-orange-500" />

        <button
          type="button"
          onClick={confirm}
          className="w-full py-3 rounded-2xl bg-gradient-to-b from-orange-300 to-orange-500 text-zinc-950 font-extrabold text-sm active:scale-[0.98] transition"
        >
          Adicionar {kcal.toLocaleString('pt-BR')} kcal
        </button>
      </div>
    </BottomSheet>
  );
}
