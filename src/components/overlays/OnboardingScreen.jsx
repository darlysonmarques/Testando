import { computeCalculatedPhaseTargets } from '../../utils/nutrition.js';
import { CARDIO_FREQUENCY_OPTIONS, METABOLISM_RATE_OPTIONS, WORKOUT_FREQUENCY_OPTIONS } from '../../data/constants.js';
import { Calendar, HelpCircle } from 'lucide-react';
import { applyBirthDateSlashMask, calculateAgeFromBirthDate, clampHeightCm, clampWeightKg, formatIsoBirthDateToBr, getTodayKey, parseBrBirthDateToIso } from '../../utils/dates.js';
import { sanitizeDecimalMax, sanitizeIntMax } from '../../utils/sanitizers.js';

/** Fluxo de onboarding inicial. */
export default function OnboardingScreen({ ctx }) {
  const {
    handleCompleteOnboarding,
    handleSkipOnboarding,
    nightMode,
    onboardingAge,
    onboardingBirthDate,
    onboardingBirthDateText,
    onboardingCardioFreq,
    onboardingGender,
    onboardingHeight,
    onboardingMetabolism,
    onboardingStep,
    onboardingWeight,
    onboardingWorkoutFreq,
    setOnboardingAge,
    setOnboardingBirthDate,
    setOnboardingBirthDateText,
    setOnboardingCardioFreq,
    setOnboardingGender,
    setOnboardingHeight,
    setOnboardingMetabolism,
    setOnboardingStep,
    setOnboardingWeight,
    setOnboardingWorkoutFreq,
    setShowMetabolismHelp,
    showMetabolismHelp,
    state
  } = ctx;

  const previewOnboardingWeight = clampWeightKg(parseFloat(String(onboardingWeight || '').replace(',', '.')), 68);
  const previewOnboardingHeight = clampHeightCm(parseFloat(String(onboardingHeight || '').replace(',', '.')), 171);
  const previewOnboardingAge = calculateAgeFromBirthDate(onboardingBirthDate, onboardingAge);
  const previewHeightM = previewOnboardingHeight / 100;
  const previewOnboardingBmi = (previewOnboardingWeight / (previewHeightM * previewHeightM)).toFixed(1);
  const previewOnboardingTargets = computeCalculatedPhaseTargets({
    weightKg: previewOnboardingWeight,
    heightCm: previewOnboardingHeight,
    age: previewOnboardingAge,
    gender: onboardingGender,
    workoutFreq: onboardingWorkoutFreq,
    cardioFreq: onboardingCardioFreq,
    metabolismRate: onboardingMetabolism
  });

  return (
    <>
      {!state.onboardingCompleted && (
        <div className={"fixed inset-0 z-50 overflow-y-auto px-4 py-6 transition-colors " + (nightMode ? "bg-[#09090B]" : "bg-[#12151C]")}>
          <div className="max-w-md mx-auto min-h-full flex flex-col justify-between gap-4">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-400 block">
                    ApexPulse • Etapa {onboardingStep} de 2
                  </span>
                  <h1 className="text-xl font-extrabold text-zinc-100 mt-0.5">
                    {onboardingStep === 1 ? 'Seus dados corporais' : 'Rotina e metabolismo'}
                  </h1>
                </div>

                <button
                  type="button"
                  onClick={handleSkipOnboarding}
                  className="px-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-semibold text-zinc-400 hover:text-zinc-200 transition"
                >
                  Pular
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <div className={'h-1.5 rounded-full transition-colors ' + (onboardingStep >= 1 ? 'bg-emerald-400' : 'bg-zinc-800')} />
                <div className={'h-1.5 rounded-full transition-colors ' + (onboardingStep >= 2 ? 'bg-emerald-400' : 'bg-zinc-800')} />
              </div>

              <p className="text-xs text-zinc-400">
                {onboardingStep === 1
                  ? 'Informe gênero, nascimento, altura e peso para calcularmos seu IMC e metas. Se pular, você poderá ajustar tudo depois pelo Perfil.'
                  : 'Defina seu metabolismo, nível de atividade física e cárdio para calcular suas metas diárias.'}
              </p>

              {onboardingStep === 1 ? (
                <section className="bg-zinc-900/75 border border-zinc-800 rounded-3xl p-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-zinc-200">Dados Biométricos</span>
                    <span className="text-xs font-extrabold tabular-nums px-2.5 py-1 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300">
                      IMC {previewOnboardingBmi}
                    </span>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 block mb-1.5">
                        Gênero
                      </span>
                      <div className="grid grid-cols-2 gap-1.5 bg-zinc-950 p-1 rounded-2xl border border-zinc-800">
                        {[
                          { id: 'male', label: 'Masculino' },
                          { id: 'female', label: 'Feminino' }
                        ].map((opt) => {
                          const active = onboardingGender === opt.id;
                          return (
                            <button
                              key={'onb_gender_' + opt.id}
                              type="button"
                              onClick={() => setOnboardingGender(opt.id)}
                              className={
                                'py-2.5 px-3 rounded-xl text-xs font-bold transition ' +
                                (active
                                  ? 'bg-emerald-500 text-zinc-950'
                                  : 'text-zinc-400 hover:text-zinc-200')
                              }
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <label
                          htmlFor="onb-birthdate-text-input"
                          className="text-[11px] font-bold uppercase tracking-wider text-zinc-400"
                        >
                          Idade
                        </label>
                        <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-extrabold text-emerald-300 tabular-nums">
                          {onboardingBirthDate ? `${previewOnboardingAge} anos` : '0 anos'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          id="onb-birthdate-text-input"
                          type="text"
                          inputMode="numeric"
                          maxLength={10}
                          value={onboardingBirthDateText}
                          onChange={(e) => {
                            const masked = applyBirthDateSlashMask(e.target.value);
                            setOnboardingBirthDateText(masked);
                            if (!masked) {
                              setOnboardingBirthDate('');
                              setOnboardingAge('0');
                              return;
                            }
                            const parsedIso = parseBrBirthDateToIso(masked);
                            if (parsedIso) {
                              setOnboardingBirthDate(parsedIso);
                              setOnboardingAge(String(calculateAgeFromBirthDate(parsedIso, previewOnboardingAge)));
                            }
                          }}
                          onBlur={() => {
                            if (!String(onboardingBirthDateText || '').trim()) {
                              setOnboardingBirthDate('');
                              setOnboardingBirthDateText('');
                              setOnboardingAge('0');
                              return;
                            }
                            const parsedIso = parseBrBirthDateToIso(onboardingBirthDateText);
                            if (parsedIso) {
                              setOnboardingBirthDate(parsedIso);
                              setOnboardingBirthDateText(formatIsoBirthDateToBr(parsedIso));
                              setOnboardingAge(String(calculateAgeFromBirthDate(parsedIso, previewOnboardingAge)));
                            } else {
                              setOnboardingBirthDateText(
                                onboardingBirthDate ? formatIsoBirthDateToBr(onboardingBirthDate) : ''
                              );
                            }
                          }}
                          placeholder="29/11/2026"
                          className="flex-1 min-w-0 bg-zinc-950 border border-zinc-800 rounded-2xl px-3.5 py-3 text-sm font-bold text-zinc-100 tabular-nums focus:outline-none focus:border-emerald-500/50"
                        />
                        <div className="relative w-12 h-12 rounded-2xl bg-zinc-950 border border-zinc-800 hover:border-emerald-500/40 flex items-center justify-center text-emerald-300 shrink-0 transition">
                          <Calendar className="w-4 h-4 pointer-events-none" />
                          <input
                            id="onb-birthdate-input"
                            type="date"
                            aria-label="Selecionar data de nascimento no calendário"
                            max={getTodayKey()}
                            min="1920-01-01"
                            value={onboardingBirthDate}
                            onChange={(e) => {
                              const val = e.target.value;
                              if (!val) return;
                              setOnboardingBirthDate(val);
                              setOnboardingBirthDateText(formatIsoBirthDateToBr(val));
                              setOnboardingAge(String(calculateAgeFromBirthDate(val, previewOnboardingAge)));
                            }}
                            style={{ colorScheme: 'dark' }}
                            className="apx-clean-date absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 block mb-1">
                        Altura (cm)
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={3}
                        value={onboardingHeight}
                        onChange={(e) => setOnboardingHeight(sanitizeIntMax(e.target.value, 250, 3))}
                        placeholder="Ex: 171"
                        className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl px-3.5 py-3 text-sm font-bold text-zinc-100 tabular-nums focus:outline-none focus:border-emerald-500/50"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 block mb-1">
                        Peso (kg)
                      </label>
                      <input
                        type="text"
                        inputMode="decimal"
                        maxLength={5}
                        value={onboardingWeight}
                        onChange={(e) => setOnboardingWeight(sanitizeDecimalMax(e.target.value, 300, 3, 1))}
                        placeholder="Ex: 68.0"
                        className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl px-3.5 py-3 text-sm font-bold text-zinc-100 tabular-nums focus:outline-none focus:border-emerald-500/50"
                      />
                    </div>
                  </div>
                </section>
              ) : (
                <div className="space-y-3">
                  <section className="bg-zinc-900/75 border border-zinc-800 rounded-3xl p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-zinc-200 block">Metabolismo</span>
                      <button
                        type="button"
                        onClick={() => setShowMetabolismHelp((prev) => !prev)}
                        title="Entender perfis de metabolismo"
                        aria-label="Entender perfis de metabolismo"
                        className="p-1 rounded-lg text-zinc-400 hover:text-sky-300 hover:bg-zinc-900 transition shrink-0"
                      >
                        <HelpCircle className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    {showMetabolismHelp && (
                      <div className="mb-1 p-2.5 rounded-xl bg-zinc-950/90 border border-zinc-800 text-[10px] text-zinc-300 space-y-1.5 leading-snug">
                        <p>
                          <strong className="text-zinc-100">Lento:</strong> Facilidade em ganhar peso mesmo com porções moderadas, mais dificuldade para reduzir gordura e pouca sensação de calor após comer.
                        </p>
                        <p>
                          <strong className="text-zinc-100">Normal:</strong> Peso estável mantendo alimentação equilibrada e rotina regular, com resposta previsível ao ajustar calorias.
                        </p>
                        <p>
                          <strong className="text-zinc-100">Acelerado:</strong> Dificuldade em ganhar peso mesmo comendo bem, maior movimentação natural no dia e fome com mais frequência.
                        </p>
                      </div>
                    )}
                    <div className="grid grid-cols-3 gap-1.5">
                      {METABOLISM_RATE_OPTIONS.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setOnboardingMetabolism(m.id)}
                          className={'py-2.5 px-2 rounded-2xl border text-xs font-bold transition ' + (
                            onboardingMetabolism === m.id
                              ? 'bg-emerald-400 text-zinc-950 border-emerald-300'
                              : 'bg-zinc-950/80 border-zinc-800 text-zinc-300'
                          )}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </section>

                  <section className="bg-zinc-900/75 border border-zinc-800 rounded-3xl p-4 space-y-2">
                    <span className="text-xs font-bold text-zinc-200 block">Nível de atividade física</span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {WORKOUT_FREQUENCY_OPTIONS.map((w) => (
                        <button
                          key={w.id}
                          type="button"
                          onClick={() => setOnboardingWorkoutFreq(w.id)}
                          className={'py-2.5 px-3 rounded-2xl border text-xs font-bold text-left transition ' + (
                            onboardingWorkoutFreq === w.id
                              ? 'bg-emerald-400 text-zinc-950 border-emerald-300'
                              : 'bg-zinc-950/80 border-zinc-800 text-zinc-300'
                          )}
                        >
                          {w.label}
                        </button>
                      ))}
                    </div>
                  </section>

                  <section className="bg-zinc-900/75 border border-zinc-800 rounded-3xl p-4 space-y-2">
                    <span className="text-xs font-bold text-zinc-200 block">Cárdio</span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {CARDIO_FREQUENCY_OPTIONS.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setOnboardingCardioFreq(c.id)}
                          className={'py-2.5 px-3 rounded-2xl border text-xs font-bold text-left transition ' + (
                            onboardingCardioFreq === c.id
                              ? 'bg-emerald-400 text-zinc-950 border-emerald-300'
                              : 'bg-zinc-950/80 border-zinc-800 text-zinc-300'
                          )}
                        >
                          {c.label}
                        </button>
                      ))}
                    </div>
                  </section>

                  <div className="bg-zinc-950/80 border border-zinc-800/80 rounded-2xl px-4 py-2.5 flex items-center justify-between text-xs tabular-nums">
                    <span className="text-zinc-400">Meta estimada (Manutenção)</span>
                    <strong className="text-emerald-300 font-extrabold">
                      {Number(previewOnboardingTargets.maintenance || 0).toLocaleString('pt-BR')} kcal
                    </strong>
                  </div>
                </div>
              )}
            </div>

            <div className="pt-2">
              {onboardingStep === 1 ? (
                <button
                  type="button"
                  onClick={() => setOnboardingStep(2)}
                  className="w-full py-3.5 rounded-2xl bg-emerald-400 hover:bg-emerald-300 text-zinc-950 font-extrabold text-sm transition active:scale-[0.99]"
                >
                  Avançar (1/2)
                </button>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setOnboardingStep(1)}
                    className="py-3.5 rounded-2xl bg-zinc-900 border border-zinc-800 text-zinc-200 font-bold text-sm transition"
                  >
                    Voltar
                  </button>
                  <button
                    type="button"
                    onClick={handleCompleteOnboarding}
                    className="col-span-2 py-3.5 rounded-2xl bg-emerald-400 hover:bg-emerald-300 text-zinc-950 font-extrabold text-sm transition active:scale-[0.99]"
                  >
                    Concluir (2/2)
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
