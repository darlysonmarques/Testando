import {
  AlarmClock,
  Volume2,
  Sparkles,
  BellOff,
  CheckCircle2,
  ShieldCheck,
  ChevronDown
} from 'lucide-react';
import { AMBIENT_SOUNDS } from '../data/constants.js';
import { AmbientSoundIcon } from './icons.jsx';

const AUTO_STOP_PRESETS = [15, 30, 45, 60, 90];
const BEDTIME_WARNING_PRESETS = [10, 15, 20, 30];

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
    <div className="space-y-3 min-w-0">
      {/* Cabeçalho compacto de estado */}
      <section className="bg-zinc-950/90 border border-zinc-800 rounded-2xl p-3.5 flex items-center justify-between gap-3 min-w-0">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center gap-2">
            <span
              className={
                'w-2 h-2 rounded-full shrink-0 ' +
                (summary.enabled ? 'bg-emerald-400' : 'bg-zinc-500')
              }
            />
            <span className="text-xs font-extrabold text-zinc-100">
              {summary.enabled ? 'Ativo' : 'Inativo'}
            </span>
          </div>
          <div className="text-[11px] text-zinc-400 tabular-nums leading-snug">
            Acordar {summary.wakeTime} • Dormir {summary.targetBedtime}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onToggleActive()}
          className={
            'px-3.5 py-2 rounded-xl text-xs font-extrabold transition shrink-0 whitespace-nowrap ' +
            (summary.enabled
              ? 'bg-sky-400 text-zinc-950 hover:bg-sky-300'
              : 'bg-emerald-400 text-zinc-950 hover:bg-emerald-300')
          }
        >
          {summary.enabled ? 'Desativar' : 'Ativar'}
        </button>
      </section>

      {/* 1. Despertar e alarmes */}
      <section className="bg-zinc-950/85 border border-zinc-800 rounded-2xl p-3.5 space-y-3 min-w-0">
        <div className="flex items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <AlarmClock className="w-4 h-4 text-emerald-400 shrink-0" />
            <h3 className="text-xs font-bold text-zinc-100 truncate">Despertar e alarmes</h3>
          </div>
          {typeof onNavigateTab === 'function' && (
            <button
              type="button"
              onClick={() => onNavigateTab('alarms')}
              className="text-[11px] font-semibold text-sky-300 hover:underline shrink-0 whitespace-nowrap"
            >
              Ver alarmes
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2.5 items-stretch">
          <div className="bg-zinc-900/90 border border-zinc-800 rounded-xl p-2.5 flex flex-col justify-between gap-1.5 min-w-0">
            <span className="text-[10px] font-semibold text-zinc-400 truncate">Horário de acordar</span>
            <div className="relative h-9 w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 flex items-center justify-between gap-2 min-w-0">
              <span className="text-xs font-bold text-zinc-100 tabular-nums truncate">
                {summary.wakeTime || '07:00'}
              </span>
              <ChevronDown className="w-4 h-4 text-zinc-400 shrink-0 pointer-events-none" />
              <input
                type="time"
                value={summary.wakeTime || '07:00'}
                onChange={(e) => onUpdateConfig({ wakeTime: e.target.value })}
                style={{ colorScheme: 'dark' }}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
            </div>
          </div>

          <div className="bg-zinc-900/90 border border-zinc-800 rounded-xl p-2.5 flex flex-col justify-between gap-1.5 min-w-0">
            <span className="text-[10px] font-semibold text-zinc-400 truncate">Alarme sincronizado</span>
            <button
              type="button"
              onClick={() => onUpdateConfig({ alarmSyncEnabled: !summary.alarmSyncEnabled })}
              className={
                'h-9 w-full rounded-lg border text-xs font-bold transition truncate px-2.5 ' +
                (summary.alarmSyncEnabled
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                  : 'bg-zinc-950 border-zinc-800 text-zinc-400')
              }
            >
              {summary.alarmSyncEnabled ? 'Sincronizado' : 'Desativado'}
            </button>
          </div>
        </div>

        {summary.alarmSyncEnabled && alarms.length > 0 && (
          <div className="space-y-1 min-w-0">
            <span className="text-[10px] font-semibold text-zinc-400 block">Alarme alvo</span>
            <div className="relative min-w-0">
              <select
                value={summary.linkedAlarm?.id || ''}
                onChange={(e) => onUpdateConfig({ linkedAlarmId: e.target.value })}
                className="appearance-none h-9 w-full bg-zinc-900 border border-zinc-800 rounded-xl pl-3 pr-9 text-xs text-zinc-100 outline-none truncate"
              >
                {alarms.map((al) => (
                  <option key={al.id} value={al.id}>
                    {al.label || 'Alarme'} ({al.time || '07:00'})
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-zinc-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
            </div>
          </div>
        )}

        <div className="pt-2.5 border-t border-zinc-800/80 space-y-2 min-w-0">
          <div className="flex items-center justify-between gap-3 min-w-0">
            <div className="min-w-0 flex-1">
              <strong className="text-xs font-semibold text-zinc-100 block truncate">
                Aviso de horário de dormir
              </strong>
              <span className="text-[10px] text-zinc-400 block truncate tabular-nums">
                Alvo {summary.targetBedtime} • {summary.bedtimeWarningMinutes} min antes
              </span>
            </div>
            <button
              type="button"
              onClick={() => onUpdateConfig({ bedtimeWarningEnabled: !summary.bedtimeWarningEnabled })}
              className={
                'h-8 px-3 rounded-xl border text-[11px] font-bold transition shrink-0 whitespace-nowrap ' +
                (summary.bedtimeWarningEnabled
                  ? 'bg-sky-500/15 border-sky-500/40 text-sky-300'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-400')
              }
            >
              {summary.bedtimeWarningEnabled ? 'Ativo' : 'Desligado'}
            </button>
          </div>

          {summary.bedtimeWarningEnabled && (
            <div className="grid grid-cols-4 gap-1.5">
              {BEDTIME_WARNING_PRESETS.map((mins) => {
                const active = summary.bedtimeWarningMinutes === mins;
                return (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => onUpdateConfig({ bedtimeWarningMinutes: mins })}
                    className={
                      'h-7 rounded-lg border text-[10px] font-bold tabular-nums transition whitespace-nowrap ' +
                      (active
                        ? 'bg-sky-400 text-zinc-950 border-sky-300'
                        : 'bg-zinc-900/90 border-zinc-800 text-zinc-400 hover:text-zinc-200')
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

      {/* 2. Som ambiente e desligamento automático */}
      <section className="bg-zinc-950/85 border border-zinc-800 rounded-2xl p-3.5 space-y-3 min-w-0">
        <div className="flex items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <Volume2 className="w-4 h-4 text-sky-400 shrink-0" />
            <h3 className="text-xs font-bold text-zinc-100 truncate">Som ambiente e desligamento</h3>
          </div>
          {summary.remainingAudioMin > 0 && (
            <span className="text-[10px] font-bold text-sky-300 tabular-nums shrink-0 whitespace-nowrap">
              ~{summary.remainingAudioMin} min
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          {AMBIENT_SOUNDS.map((snd) => {
            const selected = summary.ambientSoundId === snd.id;
            return (
              <button
                key={snd.id}
                type="button"
                onClick={() => onUpdateConfig({ ambientSoundId: snd.id, activateAmbientSound: true })}
                className={
                  'p-2.5 rounded-2xl border text-left transition space-y-1 min-w-0 ' +
                  (selected
                    ? 'bg-emerald-500/15 border-emerald-500/50 text-zinc-100'
                    : 'bg-zinc-900/90 border-zinc-800 text-zinc-400 hover:border-zinc-700')
                }
              >
                <div className="flex items-center justify-between">
                  <AmbientSoundIcon
                    iconId={snd.icon}
                    className={'w-4 h-4 shrink-0 ' + (selected ? 'text-emerald-400' : 'text-zinc-400')}
                  />
                  {selected && (
                    <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                  )}
                </div>
                <span className="text-xs font-bold block text-zinc-100 truncate">{snd.name}</span>
                <span className="text-[10px] text-zinc-400 line-clamp-2 block leading-snug">
                  {snd.desc}
                </span>
              </button>
            );
          })}
        </div>

        <div className="pt-2.5 border-t border-zinc-800/80 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-zinc-200 truncate">
              Desligamento automático de áudio
            </span>
            <button
              type="button"
              onClick={() => onUpdateConfig({ autoStopEnabled: !summary.autoStopEnabled })}
              className={
                'h-8 px-3 rounded-xl border text-[11px] font-bold transition shrink-0 whitespace-nowrap ' +
                (summary.autoStopEnabled
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-400')
              }
            >
              {summary.autoStopEnabled ? 'Ativo' : 'Desligado'}
            </button>
          </div>

          {summary.autoStopEnabled && (
            <div className="grid grid-cols-5 gap-1.5">
              {AUTO_STOP_PRESETS.map((mins) => {
                const selected = !summary.autoStopTime && summary.autoStopMinutes === mins;
                return (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => onUpdateConfig({ autoStopMinutes: mins, autoStopTime: '' })}
                    className={
                      'h-8 rounded-lg border text-[11px] font-bold tabular-nums transition whitespace-nowrap ' +
                      (selected
                        ? 'bg-emerald-400 text-zinc-950 border-emerald-300'
                        : 'bg-zinc-900/90 border-zinc-800 text-zinc-400 hover:text-zinc-200')
                    }
                  >
                    {mins}m
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 3. Rotina noturna de autocuidado */}
      <section className="bg-zinc-950/85 border border-zinc-800 rounded-2xl p-3.5 space-y-2 min-w-0">
        <div className="flex items-center gap-2 min-w-0">
          <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
          <h3 className="text-xs font-bold text-zinc-100 truncate">Rotina noturna de autocuidado</h3>
        </div>

        {nightRoutines.length === 0 ? (
          <p className="text-[11px] text-zinc-400 leading-snug">
            Nenhuma rotina cadastrada. Adicione rotinas na aba de autocuidado.
          </p>
        ) : (
          <div className="relative min-w-0">
            <select
              value={summary.selectedNightRoutine?.id || ''}
              onChange={(e) => onUpdateConfig({ nightSelfCareId: e.target.value })}
              className="appearance-none h-9 w-full bg-zinc-900 border border-zinc-800 rounded-xl pl-3 pr-9 text-xs text-zinc-100 outline-none truncate"
            >
              <option value="">Selecionar rotina noturna</option>
              {nightRoutines.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title || item.name || 'Rotina'}
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-zinc-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
          </div>
        )}
      </section>

      {/* 4. Lembretes silenciosos e permissão/configuração do Android */}
      <section className="bg-zinc-950/85 border border-zinc-800 rounded-2xl p-3.5 space-y-2.5 min-w-0">
        <div className="flex items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <BellOff className="w-4 h-4 text-sky-400 shrink-0" />
            <h3 className="text-xs font-bold text-zinc-100 truncate">Lembretes silenciosos</h3>
          </div>
          <button
            type="button"
            onClick={() => onUpdateConfig({ silentRemindersEnabled: !summary.silentRemindersEnabled })}
            className={
              'h-8 px-3 rounded-xl border text-[11px] font-bold transition shrink-0 whitespace-nowrap ' +
              (summary.silentRemindersEnabled
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                : 'bg-zinc-900 border-zinc-800 text-zinc-400')
            }
          >
            {summary.silentRemindersEnabled ? 'Silenciosos' : 'Padrão'}
          </button>
        </div>

        <p className="text-[11px] text-zinc-400 leading-snug">
          O bloqueio global de notificações do sistema segue as permissões e o Não Perturbe do Android.
        </p>

        <div className="pt-1 flex items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-1.5 text-[10px] text-zinc-400 min-w-0 flex-1">
            {summary.dndRequested ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span className="leading-tight">Permissões Android verificadas</span>
              </>
            ) : (
              <>
                <ShieldCheck className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                <span className="leading-tight">Respeita permissões Android</span>
              </>
            )}
          </div>

          {typeof onRequestAndroidSilentPolicy === 'function' && (
            <button
              type="button"
              onClick={onRequestAndroidSilentPolicy}
              className="h-8 px-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-bold text-sky-300 transition shrink-0 whitespace-nowrap"
            >
              Configurar Android
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
