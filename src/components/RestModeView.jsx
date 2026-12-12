import {
  AlarmClock,
  Moon,
  Volume2,
  Sparkles,
  BellOff,
  CheckCircle2,
  ShieldCheck
} from 'lucide-react';

const AMBIENT_SOUND_CHOICES = [
  { id: 'white', label: 'Ruído branco' },
  { id: 'rain', label: 'Chuva suave' },
  { id: 'ocean', label: 'Ondas do mar' },
  { id: 'brown', label: 'Ruído marrom' },
  { id: 'night', label: 'Noite calma' }
];

const AUTO_STOP_PRESETS = [15, 30, 45, 60, 90];

export default function RestModeView({
  state,
  summary,
  onToggleActive,
  onUpdateConfig,
  onRequestAndroidSilentPolicy,
  onNavigateTab
}) {
  const alarms = Array.isArray(state?.alarms) ? state.alarms : [];
  const nightRoutines = Array.isArray(state?.selfCareItems) ? state.selfCareItems : [];

  return (
    <div className="space-y-4 min-w-0">
      <section className="bg-zinc-900/80 border border-zinc-800 rounded-3xl p-4 space-y-3 min-w-0">
        <div className="flex items-center justify-between gap-3 min-w-0">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <div className="w-10 h-10 rounded-2xl bg-sky-500/15 border border-sky-500/30 text-sky-300 flex items-center justify-center shrink-0">
              <Moon className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-base font-extrabold text-zinc-100 truncate">Modo Descanso</h2>
              <span className="text-[11px] text-zinc-400 block truncate tabular-nums">
                {summary.enabled
                  ? `Ativo • Acordar às ${summary.wakeTime}`
                  : `Inativo • Dormir ${summary.targetBedtime} • Acordar ${summary.wakeTime}`}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onToggleActive()}
            className={
              'px-3.5 py-2 rounded-xl text-xs font-extrabold transition shrink-0 ' +
              (summary.enabled
                ? 'bg-sky-400 text-zinc-950 hover:bg-sky-300'
                : 'bg-emerald-400 text-zinc-950 hover:bg-emerald-300')
            }
          >
            {summary.enabled ? 'Desativar' : 'Ativar'}
          </button>
        </div>

        <p className="text-[11px] text-zinc-400 leading-relaxed">
          Reúne despertar, sincronização de alarme, som ambiente com desligamento automático, rotina noturna de autocuidado e lembretes silenciosos sem duplicar seus dados.
        </p>
      </section>

      <section className="bg-zinc-900/75 border border-zinc-800 rounded-3xl p-4 space-y-3 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <AlarmClock className="w-4 h-4 text-emerald-400 shrink-0" />
            <h3 className="text-sm font-bold text-zinc-100 truncate">Despertar e alarmes</h3>
          </div>
          {typeof onNavigateTab === 'function' && (
            <button
              type="button"
              onClick={() => onNavigateTab('alarms')}
              className="text-[11px] font-semibold text-sky-300 hover:underline shrink-0"
            >
              Ver alarmes
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <label className="bg-zinc-950/85 border border-zinc-800 rounded-2xl p-2.5 space-y-1 min-w-0">
            <span className="text-[10px] text-zinc-400 block">Horário de acordar</span>
            <input
              type="time"
              value={summary.wakeTime}
              onChange={(e) => onUpdateConfig({ wakeTime: e.target.value })}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs font-bold text-zinc-100 tabular-nums outline-none focus:border-emerald-500/50"
            />
          </label>

          <div className="bg-zinc-950/85 border border-zinc-800 rounded-2xl p-2.5 space-y-1 min-w-0">
            <span className="text-[10px] text-zinc-400 block">Alarme sincronizado</span>
            <button
              type="button"
              onClick={() => onUpdateConfig({ alarmSyncEnabled: !summary.alarmSyncEnabled })}
              className={
                'w-full py-1.5 px-2.5 rounded-xl border text-xs font-bold transition truncate ' +
                (summary.alarmSyncEnabled
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-400')
              }
            >
              {summary.alarmSyncEnabled ? 'Sincronizado' : 'Desativado'}
            </button>
          </div>
        </div>

        {summary.alarmSyncEnabled && alarms.length > 0 && (
          <div className="space-y-1 min-w-0">
            <span className="text-[10px] text-zinc-400 block">Alarme alvo</span>
            <select
              value={summary.linkedAlarm?.id || ''}
              onChange={(e) => onUpdateConfig({ linkedAlarmId: e.target.value })}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 outline-none"
            >
              {alarms.map((al) => (
                <option key={al.id} value={al.id}>
                  {al.label || 'Alarme'} ({al.time || '07:00'})
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="pt-2 border-t border-zinc-800/70 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <strong className="text-xs font-semibold text-zinc-100 block truncate">
              Aviso de horário de dormir
            </strong>
            <span className="text-[10px] text-zinc-400 block truncate tabular-nums">
              Alvo atual: {summary.targetBedtime} • Antecedência: {summary.bedtimeWarningMinutes} min
            </span>
          </div>
          <button
            type="button"
            onClick={() => onUpdateConfig({ bedtimeWarningEnabled: !summary.bedtimeWarningEnabled })}
            className={
              'px-3 py-1.5 rounded-xl border text-[11px] font-bold transition shrink-0 ' +
              (summary.bedtimeWarningEnabled
                ? 'bg-sky-500/15 border-sky-500/40 text-sky-300'
                : 'bg-zinc-950 border-zinc-800 text-zinc-400')
            }
          >
            {summary.bedtimeWarningEnabled ? 'Ativo' : 'Desligado'}
          </button>
        </div>
      </section>

      <section className="bg-zinc-900/75 border border-zinc-800 rounded-3xl p-4 space-y-3 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Volume2 className="w-4 h-4 text-sky-400 shrink-0" />
            <h3 className="text-sm font-bold text-zinc-100 truncate">Som ambiente e desligamento</h3>
          </div>
          {summary.remainingAudioMin > 0 && (
            <span className="text-[10px] font-bold text-sky-300 tabular-nums shrink-0">
              Desliga em ~{summary.remainingAudioMin} min
            </span>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {AMBIENT_SOUND_CHOICES.map((ch) => {
            const active = summary.ambientSoundId === ch.id;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => onUpdateConfig({ ambientSoundId: ch.id, activateAmbientSound: true })}
                className={
                  'px-2.5 py-1.5 rounded-xl border text-[11px] font-bold transition ' +
                  (active
                    ? 'bg-sky-500/20 border-sky-400/50 text-sky-200'
                    : 'bg-zinc-950/85 border-zinc-800 text-zinc-400 hover:text-zinc-200')
                }
              >
                {ch.label}
              </button>
            );
          })}
        </div>

        <div className="pt-2 border-t border-zinc-800/70 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-zinc-200">Desligamento automático de áudio</span>
            <button
              type="button"
              onClick={() => onUpdateConfig({ autoStopEnabled: !summary.autoStopEnabled })}
              className={
                'px-2.5 py-1 rounded-xl border text-[11px] font-bold transition ' +
                (summary.autoStopEnabled
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                  : 'bg-zinc-950 border-zinc-800 text-zinc-400')
              }
            >
              {summary.autoStopEnabled ? 'Ativo' : 'Desligado'}
            </button>
          </div>

          {summary.autoStopEnabled && (
            <div className="flex items-center gap-1.5 flex-wrap">
              {AUTO_STOP_PRESETS.map((mins) => {
                const selected = !summary.autoStopTime && summary.autoStopMinutes === mins;
                return (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => onUpdateConfig({ autoStopMinutes: mins, autoStopTime: '' })}
                    className={
                      'px-2.5 py-1 rounded-lg border text-[11px] font-bold tabular-nums transition ' +
                      (selected
                        ? 'bg-emerald-400 text-zinc-950 border-emerald-300'
                        : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200')
                    }
                  >
                    {mins} min
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <section className="bg-zinc-900/75 border border-zinc-800 rounded-3xl p-4 space-y-2.5 min-w-0">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
          <h3 className="text-sm font-bold text-zinc-100 truncate">Rotina noturna de autocuidado</h3>
        </div>

        {nightRoutines.length === 0 ? (
          <p className="text-[11px] text-zinc-400">
            Nenhuma rotina de autocuidado cadastrada ainda. Você pode adicionar rotinas na aba de autocuidado.
          </p>
        ) : (
          <select
            value={summary.selectedNightRoutine?.id || ''}
            onChange={(e) => onUpdateConfig({ nightSelfCareId: e.target.value })}
            className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-100 outline-none"
          >
            <option value="">Selecionar rotina noturna</option>
            {nightRoutines.map((item) => (
              <option key={item.id} value={item.id}>
                {item.title || item.name || 'Rotina'}
              </option>
            ))}
          </select>
        )}
      </section>

      <section className="bg-zinc-900/75 border border-zinc-800 rounded-3xl p-4 space-y-2.5 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <BellOff className="w-4 h-4 text-sky-400 shrink-0" />
            <h3 className="text-sm font-bold text-zinc-100 truncate">Lembretes silenciosos</h3>
          </div>
          <button
            type="button"
            onClick={() => onUpdateConfig({ silentRemindersEnabled: !summary.silentRemindersEnabled })}
            className={
              'px-2.5 py-1 rounded-xl border text-[11px] font-bold transition shrink-0 ' +
              (summary.silentRemindersEnabled
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                : 'bg-zinc-950 border-zinc-800 text-zinc-400')
            }
          >
            {summary.silentRemindersEnabled ? 'Silenciosos' : 'Padrão'}
          </button>
        </div>

        <p className="text-[11px] text-zinc-400 leading-relaxed">
          No Android, o bloqueio global de notificações do sistema depende das permissões e configurações de Não Perturbe do aparelho.
        </p>

        <div className="flex items-center justify-between gap-2 pt-1">
          <span className="text-[10px] text-zinc-400 inline-flex items-center gap-1 truncate">
            {summary.dndRequested ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>Política / permissões Android verificadas</span>
              </>
            ) : (
              <>
                <ShieldCheck className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                <span>Respeita permissões do Android</span>
              </>
            )}
          </span>

          {typeof onRequestAndroidSilentPolicy === 'function' && (
            <button
              type="button"
              onClick={onRequestAndroidSilentPolicy}
              className="px-3 py-1.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-bold text-sky-300 transition shrink-0"
            >
              Configurar Android
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
