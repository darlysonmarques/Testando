import { useState } from 'react';
import { Check, Clock, Flame, Heart, Pencil, Plus, Repeat, X } from 'lucide-react';
import { MealIcon } from './icons.jsx';
import MealPresetEditor from './MealPresetEditor.jsx';
import { formatKcalLabel, formatShortDatePt, getTodayKey } from '../utils/dates.js';
import { addDays } from '../utils/history.js';
import { estimateMacrosForEntry, getBmiMacroTargets } from '../utils/nutrition.js';
import { getPresetNutrition } from '../utils/mealItems.js';

const logMacros = (log) =>
  Number.isFinite(Number(log?.protein)) && log?.protein !== undefined
    ? { protein: Number(log.protein) || 0 }
    : estimateMacrosForEntry(log || {});

/** Refeições rápidas: cartões, editor, recentes, horário do registro e repetir o dia anterior. */
export default function QuickMealsSection({ ctx }) {
  const {
    bmi,
    calorieGoalSafe,
    consumeCalories,
    deleteMealPreset,
    editingMealPresetId,
    onlyFavoriteMeals,
    repeatLastDayMeals,
    saveMealPreset,
    setEditingMealPresetId,
    setOnlyFavoriteMeals,
    setShowCustomMealForm,
    showCustomMealForm,
    state,
    todayCalorieLogs,
    toggleFavoriteMealPreset,
    totalCaloriesToday,
    triggerHaptic,
    triggerToast,
    visibleMealPresets
  } = ctx;

  const [mealTime, setMealTime] = useState('');
  const [showTime, setShowTime] = useState(false);
  const [confirmRepeat, setConfirmRepeat] = useState(false);

  const remaining = Math.round((Number(calorieGoalSafe) || 0) - (Number(totalCaloriesToday) || 0));
  const macroTargets = getBmiMacroTargets(state.profile?.weight, bmi, calorieGoalSafe);
  const proteinToday = (todayCalorieLogs || []).reduce((acc, l) => acc + (logMacros(l).protein || 0), 0);
  const proteinLeft = Math.max(0, Math.round(macroTargets.proteinG - proteinToday));

  const editingPreset = editingMealPresetId
    ? state.mealPresets.find((p) => p.id === editingMealPresetId) || null
    : null;

  const usage = (Array.isArray(state.mealUsage) ? state.mealUsage : [])
    .filter((u) => u && u.name && Number(u.kcal) > 0)
    .slice()
    .sort((a, b) => (b.count || 0) - (a.count || 0) || (b.lastAt || 0) - (a.lastAt || 0))
    .slice(0, 6);

  const lastDay = state.lastDayMeals;
  const lastDayLogs = Array.isArray(lastDay?.logs) ? lastDay.logs : [];
  const lastDayKcal = lastDayLogs.reduce((acc, l) => acc + (Number(l.kcal) || 0), 0);
  const todayKey = getTodayKey();
  const lastDayLabel =
    lastDay?.dateKey && lastDay.dateKey === addDays(todayKey, -1)
      ? 'ontem'
      : lastDay?.dateKey
      ? formatShortDatePt(lastDay.dateKey).slice(0, 5)
      : '';

  // Horário escolhido (vazio = agora). Horário futuro cai para "agora".
  const resolveTime = () => {
    if (!mealTime) return undefined;
    const now = new Date();
    const nowHm = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    if (mealTime > nowHm) {
      triggerToast('Horário no futuro: registrado agora');
      return undefined;
    }
    return mealTime;
  };

  const registerPreset = (preset) => {
    const n = getPresetNutrition(preset);
    if (n.kcal <= 0) return;
    const legacyGrams =
      !(Array.isArray(preset.items) && preset.items.length > 0) &&
      Number(preset.grams) > 0 &&
      Number(preset.kcalPer100g) > 0;
    const time = resolveTime();
    consumeCalories({
      name: legacyGrams ? `${preset.name} (${preset.grams}g)` : preset.name,
      kcal: n.kcal,
      protein: n.protein,
      carbs: n.carbs,
      fat: n.fat,
      icon: preset.icon,
      color: preset.color,
      items: preset.items,
      time,
      source: 'preset'
    });
    if (time) triggerToast(`${preset.name} registrado às ${time}`);
  };

  const registerRecent = (u) => {
    const time = resolveTime();
    consumeCalories({
      name: u.name,
      kcal: u.kcal,
      protein: u.protein,
      carbs: u.carbs,
      fat: u.fat,
      icon: u.icon,
      color: u.color,
      items: u.items,
      time,
      source: 'recent'
    });
    if (time) triggerToast(`${u.name} registrado às ${time}`);
  };

  const handleRepeat = () => {
    if (!lastDayLogs.length) return;
    if (!confirmRepeat) {
      setConfirmRepeat(true);
      window.setTimeout(() => setConfirmRepeat(false), 4000);
      return;
    }
    setConfirmRepeat(false);
    repeatLastDayMeals();
  };

  const statusFor = (kcal) => {
    if (remaining <= 0) return { text: 'Meta atingida', cls: 'text-amber-300' };
    if (kcal <= remaining) return { text: '✓ Cabe', cls: 'text-emerald-300' };
    return { text: `+${(kcal - remaining).toLocaleString('pt-BR')} acima`, cls: 'text-amber-300' };
  };

  return (
    <section className="space-y-2.5">
      <div className="flex items-center justify-between gap-2 rounded-[2rem] border border-zinc-800/80 bg-gradient-to-b from-zinc-900/90 to-zinc-950 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] pl-4 pr-3 py-3">
        <h3 className="font-extrabold text-base text-zinc-50 flex items-center gap-2 min-w-0">
          <Flame className="w-5 h-5 text-orange-400 shrink-0" />
          <span className="truncate">Refeições rápidas</span>
        </h3>
        <button
          type="button"
          onClick={() => setOnlyFavoriteMeals(!onlyFavoriteMeals)}
          className={
            'text-xs font-semibold px-3 py-1.5 rounded-full border flex items-center gap-1.5 shrink-0 ' +
            (onlyFavoriteMeals
              ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
              : 'bg-zinc-900 text-zinc-300 border-zinc-700/80')
          }
        >
          <Heart className={'w-3.5 h-3.5 ' + (onlyFavoriteMeals ? 'fill-rose-400 text-rose-400' : '')} />
          <span>Favoritos</span>
        </button>
      </div>

      {/* Quanto ainda cabe no dia */}
      <p className="px-1 text-[11px] text-zinc-400 tabular-nums">
        {remaining > 0 ? (
          <>
            Restam <strong className="text-zinc-100">{formatKcalLabel(remaining)}</strong>
          </>
        ) : (
          <strong className="text-amber-300">Meta de calorias atingida</strong>
        )}
        {' • '}
        {proteinLeft > 0 ? (
          <>
            faltam <strong className="text-sky-300">{proteinLeft} g</strong> de proteína
          </>
        ) : (
          <strong className="text-emerald-300">proteína do dia batida ✓</strong>
        )}
      </p>

      {/* Horário do registro + repetir dia anterior */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setShowTime((v) => !v)}
          className={
            'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-[11px] font-semibold ' +
            (mealTime
              ? 'bg-amber-500/15 border-amber-500/40 text-amber-200'
              : 'bg-zinc-900 border-zinc-800 text-zinc-300')
          }
        >
          <Clock className="w-3.5 h-3.5" />
          <span>{mealTime ? `Às ${mealTime}` : 'Agora'}</span>
        </button>

        {showTime && (
          <div className="inline-flex items-center gap-1.5">
            <input
              type="time"
              value={mealTime}
              onChange={(e) => setMealTime(e.target.value)}
              className="bg-zinc-950 border border-zinc-800 rounded-full px-3 py-1 text-[11px] font-bold tabular-nums text-zinc-100 focus:outline-none focus:border-orange-500"
            />
            {mealTime && (
              <button
                type="button"
                onClick={() => {
                  setMealTime('');
                  setShowTime(false);
                }}
                className="px-2.5 py-1 rounded-full bg-zinc-900 border border-zinc-800 text-[11px] font-semibold text-zinc-300"
              >
                Voltar p/ agora
              </button>
            )}
          </div>
        )}

        {lastDayLogs.length > 0 && (
          <button
            type="button"
            onClick={handleRepeat}
            className={
              'ml-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-[11px] font-semibold ' +
              (confirmRepeat
                ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-200'
                : 'bg-zinc-900 border-zinc-800 text-zinc-300')
            }
          >
            {confirmRepeat ? <Check className="w-3.5 h-3.5" /> : <Repeat className="w-3.5 h-3.5" />}
            <span>
              {confirmRepeat
                ? `Confirmar: ${lastDayLogs.length} itens • ${formatKcalLabel(lastDayKcal)}`
                : `Repetir ${lastDayLabel}`}
            </span>
          </button>
        )}
      </div>

      {usage.length > 0 && (
        <div className="space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 px-1 block">
            Mais usados
          </span>
          <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
            {usage.map((u) => (
              <button
                key={u.key}
                type="button"
                onClick={() => registerRecent(u)}
                className="shrink-0 inline-flex items-center gap-1.5 pl-2 pr-3 py-1.5 rounded-full bg-zinc-900/80 border border-zinc-800 active:scale-95 transition"
              >
                <MealIcon iconId={u.icon} className="w-4 h-4" color={u.color} />
                <span className="text-[11px] font-semibold text-zinc-200 max-w-[8.5rem] truncate">{u.name}</span>
                <span className="text-[10px] font-bold tabular-nums text-orange-300">{u.kcal}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2.5">
        {visibleMealPresets.map((preset) => {
          const n = getPresetNutrition(preset);
          const st = statusFor(n.kcal);
          const color = preset.color || '#FB923C';
          return (
            <div
              key={preset.id}
              className="relative rounded-[1.75rem] border border-zinc-800/80 bg-gradient-to-b from-zinc-900/80 to-zinc-950 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] p-3 flex flex-col min-w-0"
            >
              <div className="flex items-center gap-2 min-w-0">
                <div className="relative shrink-0">
                  <button
                    type="button"
                    onClick={() => registerPreset(preset)}
                    title={`Registrar ${preset.name}`}
                    className="w-11 h-11 rounded-2xl flex items-center justify-center active:scale-95 transition"
                    style={{
                      backgroundColor: color + '1F',
                      border: '1px solid ' + color + '66',
                      boxShadow: `0 0 16px ${color}33, inset 0 0 10px ${color}1A`
                    }}
                  >
                    <MealIcon iconId={preset.icon} className="w-6 h-6" color={color} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic?.(15);
                      toggleFavoriteMealPreset(preset.id);
                    }}
                    title="Favoritar"
                    aria-label="Favoritar"
                    className="absolute -top-1.5 -left-1.5 w-5 h-5 rounded-full bg-zinc-950 border border-zinc-800 flex items-center justify-center"
                  >
                    <Heart
                      className={'w-3 h-3 ' + (preset.favorite ? 'fill-rose-400 text-rose-400' : 'text-zinc-500')}
                    />
                  </button>
                </div>

                <div className="w-px self-stretch bg-zinc-800/70" />

                <button
                  type="button"
                  onClick={() => registerPreset(preset)}
                  className="min-w-0 flex-1 text-left active:opacity-80"
                >
                  <span className="line-clamp-2 break-words text-[11px] leading-tight text-zinc-400 pr-4">{preset.name}</span>
                  <span className="flex items-baseline gap-1 mt-0.5 whitespace-nowrap">
                    <span className="text-lg font-extrabold tabular-nums text-white leading-none">
                      {n.kcal.toLocaleString('pt-BR')}
                    </span>
                    <span className="text-[11px] font-bold text-zinc-200">kcal</span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setEditingMealPresetId(preset.id)}
                  title="Editar refeição"
                  aria-label="Editar refeição"
                  className="absolute top-2.5 right-3 text-zinc-500 hover:text-orange-400"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="mt-2.5 pt-2 border-t border-zinc-800/60 flex items-center justify-between gap-1 text-[10px] tabular-nums">
                <span className="flex items-center gap-1.5 text-zinc-300 min-w-0">
                  <span>
                    <b className="text-sky-300">P</b>
                    {Math.round(n.protein)}
                  </span>
                  <span>
                    <b className="text-orange-300">C</b>
                    {Math.round(n.carbs)}
                  </span>
                  <span>
                    <b className="text-purple-300">G</b>
                    {Math.round(n.fat)}
                  </span>
                </span>
                <span className={'font-bold whitespace-nowrap ' + st.cls}>{st.text}</span>
              </div>
            </div>
          );
        })}

        <button
          type="button"
          onClick={() => setShowCustomMealForm(true)}
          className="rounded-[1.75rem] border border-dashed border-zinc-700 bg-zinc-900/30 min-h-[6.5rem] flex flex-col items-center justify-center gap-1.5 text-zinc-400 hover:text-orange-300 hover:border-orange-500/50 transition"
        >
          <Plus className="w-5 h-5" />
          <span className="text-[11px] font-semibold">Nova refeição</span>
        </button>
      </div>

      {(showCustomMealForm || editingPreset) && (
        <MealPresetEditor
          key={editingPreset ? editingPreset.id : 'new'}
          preset={editingPreset}
          customFoods={state.customFoods100g}
          triggerToast={triggerToast}
          onClose={() => {
            setEditingMealPresetId(null);
            setShowCustomMealForm(false);
          }}
          onSave={(next) => {
            saveMealPreset(next);
            setEditingMealPresetId(null);
            setShowCustomMealForm(false);
          }}
          onDelete={(id) => {
            deleteMealPreset(id);
            setEditingMealPresetId(null);
            setShowCustomMealForm(false);
          }}
        />
      )}
    </section>
  );
}
