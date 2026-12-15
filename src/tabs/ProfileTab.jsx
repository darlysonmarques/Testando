import { GamepadIcon } from '../components/icons.jsx';
import { Activity, Calendar, Camera, Check, ChevronDown, Droplets, ExternalLink, HelpCircle, Minus, Moon, Plus, RotateCcw, Ruler, Scale, Settings, ShieldCheck, Utensils, X } from 'lucide-react';
import CollapsibleHeader from '../components/CollapsibleHeader.jsx';
import { AVATAR_GRADIENTS } from '../data/constants.js';
import { applyBirthDateSlashMask, clampCalorieGoal, clampWaterGoal, clampWeightKg, formatIsoBirthDateToBr, formatKcalLabel, formatVolumeLabel, getDefaultBirthDateForAge, getTodayKey, parseBrBirthDateToIso } from '../utils/dates.js';
import { getBmiMacroTargets } from '../utils/nutrition.js';
import BackupSection from '../BackupSection.jsx';
import ProgressSection from '../components/ProgressSection.jsx';
import BottomSheet from '../components/BottomSheet.jsx';

export default function ProfileTab({ ctx }) {
  const {
    applyThemeChoice,
    autoResolvedMode,
    autoSchedule,
    birthDateTextDraft,
    bmi,
    bmiGuidance,
    calorieGoalDraft,
    calorieGoalSafe,
    fileInputRef,
    formatBytesReadable,
    getBmiLabel,
    handleAvatarUpload,
    handleChangeLockTimeout,
    handleOpenPermissionTarget,
    handleSaveAvatarPhoto,
    handleSaveSchedule,
    handleToggleSecurityLock,
    handleToggleWeightReminder7d,
    heightDraft,
    level,
    nightMode,
    permStatus,
    recalcAutomaticPhaseTargets,
    recommendedWater,
    refreshPermissionsStatus,
    refreshStorageUsage,
    refreshingPerms,
    renderPhaseTargetsAndActivityBlock,
    saveBirthDate,
    saveCalorieGoalDraft,
    saveHeightDraft,
    saveProfileGender,
    saveWaterGoalDraft,
    saveWeightDraft,
    scheduleDraft,
    setActiveGame,
    setAutoSchedule,
    setBirthDateTextDraft,
    setCalorieGoalDraft,
    setGamesOpen,
    setHeightDraft,
    setScheduleDraft,
    setShowAppSettingsPanel,
    setShowAvatarViewer,
    setShowBiometricsSection,
    setShowMacrosHelp,
    setShowPermissionsDrawer,
    setShowScheduleEditor,
    setState,
    setWaterGoalDraft,
    setWeightDraft,
    showAppSettingsPanel,
    showAvatarViewer,
    showBiometricsSection,
    showMacrosHelp,
    showPermissionsDrawer,
    showScheduleEditor,
    state,
    storageInfo,
    storageJustUpdated,
    themeMode,
    triggerToast,
    waterGoalDraft,
    weightDraft
  } = ctx;

  return (
<>
            <section className={
              'border rounded-3xl p-6 flex flex-col items-center text-center relative transition ' +
              (nightMode
                ? 'bg-zinc-900/60 border-zinc-800'
                : 'bg-[#181C26]/85 border-slate-700/70')
            }>
              <button
                type="button"
                onClick={() => { setActiveGame(null); setGamesOpen(true); }}
                title="Jogos Offline"
                aria-label="Jogos Offline"
                className="absolute top-4 left-4 p-2.5 rounded-2xl border bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-emerald-400 hover:border-emerald-500/40 transition"
              >
                <GamepadIcon className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setShowAppSettingsPanel(!showAppSettingsPanel)}
                title="Configurações do app"
                className={'absolute top-4 right-4 p-2.5 rounded-2xl border transition ' + (
                  showAppSettingsPanel
                    ? 'bg-sky-500/15 border-sky-500/40 text-sky-300'
                    : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                )}
              >
                <Settings className="w-4 h-4" />
              </button>

              <div className="flex flex-col items-center mb-4">
                <div className="relative">
                  <div
                    onClick={() => {
                      if (state.profile.avatarUrl) setShowAvatarViewer(true);
                    }}
                    title={state.profile.avatarUrl ? 'Visualizar foto de perfil' : undefined}
                    className={
                      'w-24 h-24 rounded-full p-1 bg-gradient-to-tr ' +
                      (state.profile.avatarGradient || 'from-emerald-500 to-teal-700') +
                      (state.profile.avatarUrl ? ' cursor-pointer' : '')
                    }
                  >
                    <div className="w-full h-full rounded-full bg-zinc-950 overflow-hidden flex items-center justify-center">
                      {state.profile.avatarUrl ? (
                        <img
                          src={state.profile.avatarUrl}
                          alt="Avatar"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div
                          className={'w-full h-full bg-gradient-to-br ' + state.profile.avatarGradient + ' flex items-center justify-center text-white font-bold text-3xl'}
                        >
                          {(state.profile.name || 'A')[0].toUpperCase()}
                        </div>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    title="Alterar foto de perfil"
                    className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-emerald-500 text-zinc-950 flex items-center justify-center shadow-lg border-2 border-zinc-950"
                  >
                    <Camera className="w-4 h-4" />
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarUpload}
                    className="hidden"
                  />
                </div>
              </div>

              {showAvatarViewer && state.profile.avatarUrl && (
                <div
                  onClick={() => setShowAvatarViewer(false)}
                  className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
                >
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className={"w-full max-w-sm " + (nightMode ? "bg-zinc-900" : "bg-[#171B24]") + " border border-zinc-800 rounded-3xl p-4 space-y-3.5 shadow-2xl"}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-zinc-100">Foto de perfil</span>
                      <button
                        type="button"
                        onClick={() => setShowAvatarViewer(false)}
                        className="p-1.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-zinc-100 transition"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="w-full aspect-square rounded-2xl bg-zinc-950 border border-zinc-800 overflow-hidden flex items-center justify-center">
                      <img
                        src={state.profile.avatarUrl}
                        alt="Foto de perfil ampliada"
                        className="w-full h-full object-contain"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={handleSaveAvatarPhoto}
                        className="py-2.5 px-3 rounded-2xl bg-emerald-400 hover:bg-emerald-300 text-zinc-950 text-xs font-extrabold transition"
                      >
                        Salvar foto
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowAvatarViewer(false)}
                        className="py-2.5 px-3 rounded-2xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 text-xs font-semibold transition"
                      >
                        Fechar
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <input
                type="text"
                maxLength={20}
                placeholder="Nome e sobrenome"
                value={state.profile.name}
                onChange={(e) =>
                  setState((prev) => ({
                    ...prev,
                    profile: { ...prev.profile, name: e.target.value.slice(0, 20) }
                  }))
                }
                className="bg-transparent text-center font-bold text-lg text-zinc-100 border-b border-transparent focus:border-emerald-500 focus:outline-none pb-1"
              />
              <span className="text-xs text-zinc-400 mt-1">
              </span>

              <div className="flex items-center gap-2 mt-4">
                {AVATAR_GRADIENTS.map((grad) => (
                  <button
                    key={grad}
                    type="button"
                    onClick={() =>
                      setState((prev) => ({
                        ...prev,
                        profile: { ...prev.profile, avatarGradient: grad }
                      }))
                    }
                    title="Cor do aro do avatar"
                    className={'w-6 h-6 rounded-full bg-gradient-to-br ' + grad + ' border-2 transition ' + (
                      state.profile.avatarGradient === grad
                        ? 'border-white scale-110'
                        : 'border-transparent opacity-75 hover:opacity-100'
                    )}
                  />
                ))}
              </div>
              {state.profile.avatarUrl && (
                <button
                  type="button"
                  onClick={() =>
                    setState((prev) => ({
                      ...prev,
                      profile: { ...prev.profile, avatarUrl: '' }
                    }))
                  }
                  className="mt-2 text-[11px] text-zinc-400 hover:text-rose-300 transition"
                >
                  Remover foto de perfil
                </button>
              )}
            </section>



            {showAppSettingsPanel && (
              <section className={
                'border rounded-3xl p-5 space-y-4 transition ' +
                (nightMode
                  ? 'bg-zinc-900 border-zinc-800'
                  : 'bg-[#181C26] border-slate-700/80')
              }>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Settings className="w-4 h-4 text-sky-400" />
                    <div>
                      <h3 className="font-bold text-sm text-zinc-100">Configurações do App</h3>
                      <span className="text-[11px] text-zinc-400">
                        Preferências gerais e visualização
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setShowAppSettingsPanel(false);
                      setShowScheduleEditor(false);
                      setShowPermissionsDrawer(false);
                    }}
                    className="text-xs text-zinc-400 hover:text-zinc-200"
                  >
                    Fechar
                  </button>
                </div>

                <div className="bg-zinc-950/90 border border-zinc-800 rounded-2xl p-3.5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="text-xs font-bold text-zinc-100 block">
                        Bloqueio por digital ou senha do sistema
                      </span>
                      <span className="text-[10px] text-zinc-400 block">
                        Usa a biometria ou PIN/senha do aparelho ao voltar para o app
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleToggleSecurityLock}
                      className={'px-3 py-1.5 rounded-xl text-[11px] font-extrabold border transition shrink-0 ' + (
                        (state.securityLock && state.securityLock.enabled)
                          ? 'bg-emerald-400 text-zinc-950 border-emerald-300'
                          : 'bg-zinc-900 text-zinc-300 border-zinc-700'
                      )}
                    >
                      {(state.securityLock && state.securityLock.enabled) ? 'Ativado' : 'Desativado'}
                    </button>
                  </div>

                  <div className="space-y-1.5 pt-1 border-t border-zinc-800/70">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">
                      Bloquear após ficar fora do app
                    </span>
                    <div className="grid grid-cols-5 gap-1">
                      {[
                        { label: 'Já', sec: 0 },
                        { label: '1m', sec: 60 },
                        { label: '5m', sec: 300 },
                        { label: '15m', sec: 900 },
                        { label: '30m', sec: 1800 }
                      ].map((opt) => {
                        const activeSec = Number((state.securityLock && state.securityLock.timeoutSeconds) ?? 60);
                        const isSelected = activeSec === opt.sec;
                        return (
                          <button
                            key={opt.sec}
                            type="button"
                            onClick={() => handleChangeLockTimeout(opt.sec)}
                            className={'py-1.5 rounded-xl text-[11px] font-bold border transition ' + (
                              isSelected
                                ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                                : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                            )}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="bg-zinc-950/90 border border-zinc-800 rounded-2xl p-3.5 space-y-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-2xl bg-indigo-500/15 border border-indigo-500/35 flex items-center justify-center shrink-0">
                      <Moon className="w-5 h-5 text-indigo-300" />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-zinc-100 block">
                        Tema
                      </span>
                      <span className="text-[10px] text-zinc-400 block">
                        {themeMode === 'auto'
                          ? `Auto ativo (${autoResolvedMode === 'soft' ? 'Suave' : 'OLED'} • Suave ${autoSchedule.softStart}–${autoSchedule.softEnd} / OLED ${autoSchedule.oledStart}–${autoSchedule.oledEnd})`
                          : nightMode
                          ? 'OLED: escuro profundo (#09090B)'
                          : 'Suave: grafite confortável (#12151C)'}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'oled', label: 'OLED' },
                      { id: 'soft', label: 'Suave' },
                      { id: 'auto', label: 'Auto' }
                    ].map((opt) => {
                      const selected = themeMode === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => applyThemeChoice(opt.id)}
                          className={'py-2 px-2 rounded-xl text-xs font-bold border transition ' + (
                            selected
                              ? 'bg-emerald-400 text-zinc-950 border-emerald-300'
                              : 'bg-zinc-900 text-zinc-300 border-zinc-800 hover:border-zinc-700'
                          )}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="pt-2 border-t border-zinc-800/80 flex items-center justify-between gap-2">
                    <div className="text-[11px] text-zinc-400 tabular-nums leading-relaxed">
                      <div>Suave: <strong className="text-zinc-200">{autoSchedule.softStart}</strong> às <strong className="text-zinc-200">{autoSchedule.softEnd}</strong></div>
                      <div>OLED: <strong className="text-zinc-200">{autoSchedule.oledStart}</strong> às <strong className="text-zinc-200">{autoSchedule.oledEnd}</strong></div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setScheduleDraft({ ...autoSchedule });
                        setShowScheduleEditor(!showScheduleEditor);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-semibold text-zinc-200 transition shrink-0"
                    >
                      {showScheduleEditor ? 'Cancelar' : 'Editar horários'}
                    </button>
                  </div>

                  {showScheduleEditor && (
                    <form onSubmit={handleSaveSchedule} className="pt-2 space-y-3 border-t border-zinc-800/80">
                      <div className="space-y-2.5">
                        <div className="bg-zinc-900/90 border border-zinc-800 rounded-xl p-3 space-y-2">
                          <span className="text-[11px] font-bold text-teal-300 block">Suave (início / fim)</span>
                          <div className="grid grid-cols-2 gap-2.5">
                            <label className="space-y-1 block">
                              <span className="text-[10px] text-zinc-400 block">Início</span>
                              <div className="relative w-full min-w-0">
                                <div className="w-full bg-zinc-950 border border-zinc-700 rounded-lg pl-2.5 pr-3 py-2 text-xs text-zinc-100 tabular-nums flex items-center justify-between pointer-events-none">
                                  <span>{scheduleDraft.softStart || '--:--'}</span>
                                  <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                                </div>
                                <input
                                  type="time"
                                  value={scheduleDraft.softStart}
                                  onChange={(e) => setScheduleDraft((prev) => ({ ...prev, softStart: e.target.value }))}
                                  style={{ colorScheme: 'dark' }}
                                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                  required
                                />
                              </div>
                            </label>
                            <label className="space-y-1 block">
                              <span className="text-[10px] text-zinc-400 block">Fim</span>
                              <div className="relative w-full min-w-0">
                                <div className="w-full bg-zinc-950 border border-zinc-700 rounded-lg pl-2.5 pr-3 py-2 text-xs text-zinc-100 tabular-nums flex items-center justify-between pointer-events-none">
                                  <span>{scheduleDraft.softEnd || '--:--'}</span>
                                  <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                                </div>
                                <input
                                  type="time"
                                  value={scheduleDraft.softEnd}
                                  onChange={(e) => setScheduleDraft((prev) => ({ ...prev, softEnd: e.target.value }))}
                                  style={{ colorScheme: 'dark' }}
                                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                  required
                                />
                              </div>
                            </label>
                          </div>
                        </div>

                        <div className="bg-zinc-900/90 border border-zinc-800 rounded-xl p-3 space-y-2">
                          <span className="text-[11px] font-bold text-emerald-300 block">OLED (início / fim)</span>
                          <div className="grid grid-cols-2 gap-2.5">
                            <label className="space-y-1 block">
                              <span className="text-[10px] text-zinc-400 block">Início</span>
                              <div className="relative w-full min-w-0">
                                <div className="w-full bg-zinc-950 border border-zinc-700 rounded-lg pl-2.5 pr-3 py-2 text-xs text-zinc-100 tabular-nums flex items-center justify-between pointer-events-none">
                                  <span>{scheduleDraft.oledStart || '--:--'}</span>
                                  <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                                </div>
                                <input
                                  type="time"
                                  value={scheduleDraft.oledStart}
                                  onChange={(e) => setScheduleDraft((prev) => ({ ...prev, oledStart: e.target.value }))}
                                  style={{ colorScheme: 'dark' }}
                                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                  required
                                />
                              </div>
                            </label>
                            <label className="space-y-1 block">
                              <span className="text-[10px] text-zinc-400 block">Fim</span>
                              <div className="relative w-full min-w-0">
                                <div className="w-full bg-zinc-950 border border-zinc-700 rounded-lg pl-2.5 pr-3 py-2 text-xs text-zinc-100 tabular-nums flex items-center justify-between pointer-events-none">
                                  <span>{scheduleDraft.oledEnd || '--:--'}</span>
                                  <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                                </div>
                                <input
                                  type="time"
                                  value={scheduleDraft.oledEnd}
                                  onChange={(e) => setScheduleDraft((prev) => ({ ...prev, oledEnd: e.target.value }))}
                                  style={{ colorScheme: 'dark' }}
                                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                  required
                                />
                              </div>
                            </label>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const reset = { softStart: '06:00', softEnd: '18:00', oledStart: '18:00', oledEnd: '06:00' };
                            setScheduleDraft(reset);
                            setAutoSchedule(reset);
                          }}
                          className="px-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-zinc-300 hover:text-zinc-100"
                        >
                          Padrão 06h/18h
                        </button>
                        <button
                          type="submit"
                          className="px-3.5 py-1.5 rounded-xl bg-emerald-400 text-zinc-950 font-bold text-xs"
                        >
                          Salvar horários
                        </button>
                      </div>
                    </form>
                  )}
                </div>

                {/* Atalho de Permissões do App junto com o modo noturno na engrenagem */}
                <div className="bg-zinc-950/90 border border-zinc-800 rounded-2xl p-3.5 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center shrink-0">
                        <ShieldCheck className="w-5 h-5 text-emerald-300" />
                      </div>
                      <div>
                        <span className="text-xs font-bold text-zinc-100 block">
                          Permissões e sistema
                        </span>
                        <span className="text-[10px] text-zinc-400 block tabular-nums">
                          {[
                            permStatus.notifications,
                            permStatus.exactAlarm,
                            permStatus.activity,
                            permStatus.overlay,
                            permStatus.battery,
                            permStatus.fullScreen,
                            permStatus.microphone
                          ].filter(Boolean).length}{' '}
                          de 7 permissões ativadas
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        refreshPermissionsStatus(false);
                        setShowPermissionsDrawer((prev) => !prev);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-xs font-bold text-emerald-300 transition shrink-0"
                    >
                      {showPermissionsDrawer ? 'Ocultar' : 'Gerenciar'}
                    </button>
                  

</div>

                  {showPermissionsDrawer && (
                    <div className="pt-2.5 border-t border-zinc-800/80 space-y-2.5">
                      {[
                        {
                          key: 'notifications',
                          title: 'Notificações',
                          desc: 'Player de ruído/chuva na barra superior e lembretes de água.',
                          granted: permStatus.notifications
                        },
                        {
                          key: 'exactAlarm',
                          title: 'Alarmes e lembretes',
                          desc: 'Despertador no horário exato mesmo com a tela bloqueada.',
                          granted: permStatus.exactAlarm
                        },
                        {
                          key: 'activity',
                          title: 'Atividade física',
                          desc: 'Contagem automática de passos pelo sensor offline.',
                          granted: permStatus.activity
                        },
                        {
                          key: 'fullScreen',
                          title: 'Alarme em tela cheia',
                          desc: 'Abre a tela do despertador automaticamente com o celular bloqueado.',
                          granted: permStatus.fullScreen
                        },
                        {
                          key: 'overlay',
                          title: 'Exibir sobre outros apps',
                          desc: 'Permite abrir a janela do alarme por cima de outros apps (MIUI/Android).',
                          granted: permStatus.overlay
                        },
                        {
                          key: 'battery',
                          title: 'Sem restrição de bateria',
                          desc: 'Evita encerrar som ambiente ou alarmes em segundo plano.',
                          granted: permStatus.battery
                        },
                        {
                          key: 'microphone',
                          title: 'Microfone',
                          desc: 'Permite gravar notas de áudio na aba Tarefas mesmo em segundo plano.',
                          granted: permStatus.microphone
                        }
                      ].map((item) => (
                        <div
                          key={item.key}
                          className={
                            'p-3 rounded-xl border flex items-center justify-between gap-2.5 transition ' +
                            (item.granted
                              ? 'bg-emerald-500/10 border-emerald-500/30'
                              : 'bg-zinc-900/90 border-zinc-800')
                          }
                        >
                          <div className="space-y-0.5 min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-[11px] font-bold text-zinc-100">{item.title}</span>
                              <span
                                className={
                                  'px-1.5 py-0.5 rounded-full text-[9px] font-extrabold ' +
                                  (item.granted
                                    ? 'bg-emerald-500/20 text-emerald-300'
                                    : 'bg-amber-500/15 text-amber-300')
                                }
                              >
                                {item.granted ? 'Ativado' : 'Pendente'}
                              </span>
                            </div>
                            <p className="text-[10px] text-zinc-400 leading-snug">{item.desc}</p>
                          </div>

                          {item.granted ? (
                            <span className="w-7 h-7 rounded-lg bg-emerald-500 text-zinc-950 flex items-center justify-center shrink-0">
                              <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleOpenPermissionTarget(item.key)}
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-[11px] flex items-center gap-1 shrink-0 transition active:scale-95"
                            >
                              <span>Ativar</span>
                              <ExternalLink className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      ))}

                      <div className="p-3 rounded-xl border bg-zinc-900/90 border-zinc-800 space-y-0.5">
                        <span className="text-[11px] font-bold text-zinc-100 block">
                          Outras permissões
                        </span>
                        <p className="text-[10px] text-zinc-400 leading-snug">
                          No HyperOS/MIUI, toque em Ajustes do app abaixo, entre em &quot;Outras permissões&quot; e ative tudo o que estiver lá.
                        </p>
                      </div>


                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => refreshPermissionsStatus(true)}
                          disabled={refreshingPerms}
                          className="flex-1 py-2 px-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[11px] font-bold text-zinc-200 flex items-center justify-center gap-1.5 disabled:opacity-60"
                        >
                          <RotateCcw className={'w-3.5 h-3.5 ' + (refreshingPerms ? 'animate-spin text-emerald-400' : '')} />
                          <span>{refreshingPerms ? 'Atualizando...' : 'Atualizar status'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleOpenPermissionTarget('activity')}
                          className="py-2 px-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[11px] font-semibold text-sky-300 flex items-center justify-center gap-1"
                        >
                          <Settings className="w-3.5 h-3.5" />
                          <span>Ajustes do app</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="w-full bg-zinc-950/90 border border-zinc-800 rounded-2xl p-3.5 space-y-3">
                  <div className="flex items-center justify-between gap-2.5">
                    <div className="min-w-0 flex-1">
                      <span className="text-xs font-bold text-zinc-100 block">
                        Dados e armazenamento
                      </span>
                      <span className="text-[10px] text-zinc-400 block">
                        Dados locais e cache interno
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => refreshStorageUsage(true)}
                      className={'min-w-[88px] text-center px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold transition active:scale-95 whitespace-nowrap shrink-0 ' + (
                        storageJustUpdated
                          ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                          : 'bg-zinc-900 hover:bg-zinc-800 border-zinc-700 text-zinc-200'
                      )}
                    >
                      {storageJustUpdated ? 'Atualizado' : 'Atualizar'}
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="min-w-0 bg-zinc-900/90 border border-zinc-800/80 rounded-xl p-2">
                      <span className="text-[10px] text-zinc-400 block truncate">Dados</span>
                      <span className="text-xs font-bold tabular-nums text-zinc-100 block mt-0.5 truncate">
                        {formatBytesReadable(storageInfo.webBytes + storageInfo.appDataBytes)}
                      </span>
                    </div>
                    <div className="min-w-0 bg-zinc-900/90 border border-zinc-800/80 rounded-xl p-2">
                      <span className="text-[10px] text-zinc-400 block truncate">Cache</span>
                      <span className="text-xs font-bold tabular-nums text-zinc-200 block mt-0.5 truncate">
                        {formatBytesReadable(storageInfo.cacheBytes)}
                      </span>
                    </div>
                    <div className="min-w-0 bg-zinc-900/90 border border-zinc-800/80 rounded-xl p-2">
                      <span className="text-[10px] text-emerald-300 block truncate">Total</span>
                      <span className="text-xs font-bold tabular-nums text-emerald-300 block mt-0.5 truncate">
                        {formatBytesReadable(storageInfo.totalBytes)}
                      </span>
                    </div>
                  </div>
                </div>

              </section>
            )}

            <section className="bg-zinc-900/60 border border-zinc-800 rounded-3xl p-5 space-y-4">
              <CollapsibleHeader
                icon={Activity}
                title="Dados Biométricos"
                summary={`${state.profile.age} anos • ${state.profile.weight} kg • IMC ${bmi} • ${formatKcalLabel(calorieGoalSafe)}`}
                open={showBiometricsSection}
                onToggle={() => setShowBiometricsSection((prev) => !prev)}
              />

              <BottomSheet open={showBiometricsSection} onClose={() => setShowBiometricsSection(false)} title="Dados Biométricos">
<>
              <div className="bg-zinc-950/80 border border-zinc-800/80 rounded-2xl p-3.5 space-y-2">
                <span className="text-[11px] text-zinc-400 block">Gênero</span>
                <div className="grid grid-cols-2 gap-1.5 bg-zinc-900 p-1 rounded-xl border border-zinc-800/80">
                  {[
                    { id: 'male', label: 'Masculino' },
                    { id: 'female', label: 'Feminino' }
                  ].map((opt) => {
                    const active = (state.profile.gender || 'male') === opt.id;
                    return (
                      <button
                        key={'prof_gender_' + opt.id}
                        type="button"
                        onClick={() => saveProfileGender(opt.id)}
                        className={
                          'py-2 px-3 rounded-lg text-xs font-bold transition ' +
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="bg-zinc-950/80 border border-zinc-800/80 rounded-2xl p-3.5 min-w-0">
                  <div className="flex items-center justify-between gap-1.5 mb-1">
                    <label
                      htmlFor="profile-birthdate-text-input"
                      className="text-[11px] text-zinc-400"
                    >
                      Idade
                    </label>
                    <span className="px-1.5 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-extrabold text-emerald-300 tabular-nums shrink-0">
                      {state.profile.birthDate ? `${state.profile.age} anos` : '0 anos'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <input
                      id="profile-birthdate-text-input"
                      type="text"
                      inputMode="numeric"
                      maxLength={10}
                      value={birthDateTextDraft}
                      onChange={(e) => {
                        const masked = applyBirthDateSlashMask(e.target.value);
                        setBirthDateTextDraft(masked);
                        if (!masked) {
                          saveBirthDate('');
                          return;
                        }
                        const parsedIso = parseBrBirthDateToIso(masked);
                        if (parsedIso) {
                          saveBirthDate(parsedIso);
                        }
                      }}
                      onBlur={() => {
                        if (!String(birthDateTextDraft || '').trim()) {
                          saveBirthDate('');
                          return;
                        }
                        const parsedIso = parseBrBirthDateToIso(birthDateTextDraft);
                        if (parsedIso) {
                          saveBirthDate(parsedIso);
                        } else {
                          setBirthDateTextDraft(
                            state.profile.birthDate ? formatIsoBirthDateToBr(state.profile.birthDate) : ''
                          );
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          const parsedIso = parseBrBirthDateToIso(e.currentTarget.value);
                          if (parsedIso) saveBirthDate(parsedIso);
                          e.currentTarget.blur();
                        }
                      }}
                      placeholder="29/11/2026"
                      className="flex-1 min-w-0 bg-zinc-900 border border-zinc-800 focus:border-emerald-500 rounded-xl px-2.5 py-2 text-sm font-bold tabular-nums text-zinc-100 focus:outline-none"
                    />
                    <div className="relative w-9 h-9 rounded-xl bg-zinc-900 border border-zinc-800 hover:border-emerald-500/40 flex items-center justify-center text-emerald-300 shrink-0 transition">
                      <Calendar className="w-4 h-4 pointer-events-none" />
                      <input
                        id="profile-birthdate-input"
                        type="date"
                        aria-label="Selecionar data de nascimento no calendário"
                        max={getTodayKey()}
                        min="1920-01-01"
                        value={state.profile.birthDate || getDefaultBirthDateForAge(state.profile.age)}
                        onChange={(e) => {
                          if (e.target.value) saveBirthDate(e.target.value);
                        }}
                        style={{ colorScheme: 'dark' }}
                        className="apx-clean-date absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      />
                    </div>
                  </div>
                </div>

                <div className="bg-zinc-950/80 border border-zinc-800/80 rounded-2xl p-3.5 min-w-0">
                  <label
                    htmlFor="profile-height-input"
                    className="text-[11px] text-zinc-400 flex items-center gap-1 mb-1"
                  >
                    <Ruler className="w-3 h-3 text-emerald-400" />
                    <span>Altura (cm)</span>
                  </label>
                  <input
                    id="profile-height-input"
                    type="text"
                    inputMode="numeric"
                    maxLength={3}
                    value={heightDraft}
                    onChange={(e) => setHeightDraft(e.target.value)}
                    onBlur={(e) => saveHeightDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        saveHeightDraft(e.currentTarget.value);
                        e.currentTarget.blur();
                      }
                    }}
                    className="w-full bg-zinc-900 border border-zinc-800 focus:border-emerald-500 rounded-xl px-2.5 py-1.5 text-lg font-bold tabular-nums text-zinc-100 focus:outline-none"
                  />
                </div>
              </div>

              <div className="bg-zinc-950/80 border border-zinc-800/80 rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex-1">
                    <label
                      htmlFor="profile-weight-input"
                      className="text-[11px] text-zinc-400 flex items-center gap-1 mb-1"
                    >
                      <Scale className="w-3 h-3 text-emerald-400" />
                      <span>Peso Corporal (kg)</span>
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        id="profile-weight-input"
                        type="text"
                        inputMode="decimal"
                        maxLength={5} value={weightDraft}
                        onChange={(e) => setWeightDraft(e.target.value)}
                        onBlur={(e) => saveWeightDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            saveWeightDraft(e.currentTarget.value);
                            e.currentTarget.blur();
                          }
                        }}
                        className="w-28 bg-zinc-900 border border-zinc-800 focus:border-emerald-500 rounded-xl px-3 py-1.5 text-xl font-bold tabular-nums text-zinc-100 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => saveWeightDraft(weightDraft)}
                        className="px-2.5 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-[11px] font-bold text-emerald-300"
                      >
                        Salvar
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                        onClick={() =>
                          setState((prev) => {
                            const nextW = clampWeightKg(prev.profile.weight - 0.1);
                            const nextTargets = recalcAutomaticPhaseTargets(prev, { weight: nextW });
                            const activePhase = prev.caloriePhase || 'maintenance';
                            const nowMs = Date.now();
                            const wrCur = prev.weightReminder7d || { enabled: false };
                            return {
                              ...prev,
                              profile: { ...prev.profile, weight: nextW },
                              phaseCalorieTargets: nextTargets,
                              calorieGoal: nextTargets[activePhase],
                              weightReminder7d: {
                                ...wrCur,
                                lastUpdatedAt: nowMs,
                                nextReminderAt: wrCur.enabled ? nowMs + 7 * 86400000 : null
                              }
                            };
                          })
                        }
                      className="w-10 h-10 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-200 active:scale-95"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                        onClick={() =>
                          setState((prev) => {
                            const nextW = clampWeightKg(prev.profile.weight + 0.1);
                            const nextTargets = recalcAutomaticPhaseTargets(prev, { weight: nextW });
                            const activePhase = prev.caloriePhase || 'maintenance';
                            const nowMs = Date.now();
                            const wrCur = prev.weightReminder7d || { enabled: false };
                            return {
                              ...prev,
                              profile: { ...prev.profile, weight: nextW },
                              phaseCalorieTargets: nextTargets,
                              calorieGoal: nextTargets[activePhase],
                              weightReminder7d: {
                                ...wrCur,
                                lastUpdatedAt: nowMs,
                                nextReminderAt: wrCur.enabled ? nowMs + 7 * 86400000 : null
                              }
                            };
                          })
                        }
                      className="w-10 h-10 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-200 active:scale-95"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                  {(() => {
                    const wr = state.weightReminder7d || { enabled: false, nextReminderAt: null };
                    const wrEnabled = Boolean(wr.enabled);
                    const nextDaysLeft = wrEnabled && wr.nextReminderAt
                      ? Math.max(0, Math.ceil((Number(wr.nextReminderAt) - Date.now()) / 86400000))
                      : null;

                    return (
                      <button
                        type="button"
                        onClick={() => {
                          if (typeof handleToggleWeightReminder7d === 'function') {
                            handleToggleWeightReminder7d(!wrEnabled);
                          }
                        }}
                        className="w-full pt-2.5 border-t border-zinc-800/80 flex items-center justify-between gap-2.5 text-left transition"
                      >
                        <div className="min-w-0">
                          <span className="text-xs font-bold text-zinc-100 block">
                            Notificação de peso a cada 7 dias
                          </span>
                          <span className="text-[10px] text-zinc-400 block leading-relaxed">
                            {wrEnabled
                              ? nextDaysLeft !== null
                                ? `Próximo lembrete em ${nextDaysLeft} ${nextDaysLeft === 1 ? 'dia' : 'dias'}`
                                : 'Lembrete semanal ativo'
                              : 'Envia uma notificação para atualizar o peso'}
                          </span>
                        </div>
                        <span
                          className={
                            'w-5 h-5 rounded-lg border flex items-center justify-center shrink-0 transition ' +
                            (wrEnabled
                              ? 'bg-emerald-500 border-emerald-400 text-zinc-950'
                              : 'bg-zinc-900 border-zinc-700 text-transparent')
                          }
                        >
                          <Check className="w-3.5 h-3.5" />
                        </span>
                      </button>
                    );
                  })()}
              </div>

              <div className="bg-zinc-950/80 border border-zinc-800/80 rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <label
                      htmlFor="profile-water-goal-input"
                      className="text-xs font-bold text-zinc-100 flex items-center gap-1.5"
                    >
                      <Droplets className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                      <span>Meta Diária de Água</span>
                    </label>
                    <span className="text-[10px] text-zinc-500 block mt-0.5">
                      {formatVolumeLabel(state.waterGoal)} • Meta diária
                    </span>
                  </div>


                  <button
                    type="button"
                    onClick={() => {
                      setState((prev) => ({ ...prev, waterGoal: recommendedWater }));
                      setWaterGoalDraft(String(recommendedWater));
                    }}
                    className="px-2.5 py-1.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-[11px] font-semibold text-sky-300 whitespace-nowrap shrink-0"
                  >
                    IMC ({recommendedWater.toLocaleString('pt-BR')} ml)
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    id="profile-water-goal-input"
                    type="text"
                    inputMode="decimal"
                    maxLength={5} value={waterGoalDraft}
                    onChange={(e) => setWaterGoalDraft(e.target.value)}
                    onBlur={(e) => saveWaterGoalDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        saveWaterGoalDraft(e.currentTarget.value);
                        e.currentTarget.blur();
                      }
                    }}
                    className="w-24 bg-zinc-900 border border-zinc-800 focus:border-sky-500 rounded-xl px-2.5 py-1.5 text-base font-bold tabular-nums text-sky-300 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => saveWaterGoalDraft(waterGoalDraft)}
                    className="px-2.5 py-1.5 rounded-xl bg-sky-500/15 border border-sky-500/30 text-[11px] font-bold text-sky-300"
                  >
                    Salvar
                  </button>
                  <div className="ml-auto flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        setState((prev) => ({
                          ...prev,
                          waterGoal: clampWaterGoal(prev.waterGoal - 250)
                        }))
                      }
                      className="px-2 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-bold tabular-nums text-zinc-300"
                    >
                      -250
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setState((prev) => ({
                          ...prev,
                          waterGoal: clampWaterGoal(prev.waterGoal + 250)
                        }))
                      }
                      className="px-2 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-bold tabular-nums text-zinc-300"
                    >
                      +250
                    </button>
                  </div>
                </div>
              </div>

              <div className="bg-zinc-950/80 border border-zinc-800/80 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <label
                      htmlFor="profile-calorie-goal-input"
                      className="text-xs font-bold text-zinc-100 flex items-center gap-1.5"
                    >
                      <Utensils className="w-3.5 h-3.5 text-orange-400 shrink-0" />
                      <span>Meta Diária de Calorias</span>
                    </label>
                  </div>

                  <span className="text-[10px] font-semibold px-2.5 py-1 rounded-full bg-zinc-900 border border-zinc-800 text-orange-300 whitespace-nowrap shrink-0">
                    IMC: {bmiGuidance.suggestedLabel}
                  </span>
                </div>

                {renderPhaseTargetsAndActivityBlock()}

                <div className="flex items-center gap-2">
                  <input
                    id="profile-calorie-goal-input"
                    type="text"
                    inputMode="numeric"
                    maxLength={4} value={calorieGoalDraft}
                    onChange={(e) => setCalorieGoalDraft(e.target.value)}
                    onBlur={(e) => saveCalorieGoalDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        saveCalorieGoalDraft(e.currentTarget.value);
                        e.currentTarget.blur();
                      }
                    }}
                    className="w-24 bg-zinc-900 border border-zinc-800 focus:border-orange-500 rounded-xl px-2.5 py-1.5 text-base font-bold tabular-nums text-orange-300 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => saveCalorieGoalDraft(calorieGoalDraft)}
                    className="px-2.5 py-1.5 rounded-xl bg-orange-500/15 border border-orange-500/30 text-[11px] font-bold text-orange-300"
                  >
                    Salvar
                  </button>
                  <div className="ml-auto flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        setState((prev) => ({
                          ...prev,
                          calorieGoal: clampCalorieGoal(prev.calorieGoal - 100)
                        }))
                      }
                      className="px-2 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-bold tabular-nums text-zinc-300"
                    >
                      -100
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setState((prev) => ({
                          ...prev,
                          calorieGoal: clampCalorieGoal(prev.calorieGoal + 100)
                        }))
                      }
                      className="px-2 py-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-bold tabular-nums text-zinc-300"
                    >
                      +100
                    </button>
                  </div>
                </div>
              </div>

              {(() => {
                const profMacros = getBmiMacroTargets(state.profile.weight, bmi, calorieGoalSafe);
                const protKcal = profMacros.proteinG * 4;
                const carbKcal = profMacros.carbsG * 4;
                const fatKcal = profMacros.fatG * 9;
                const totalMacroKcal = Math.max(1, protKcal + carbKcal + fatKcal);
                const protPct = Math.round((protKcal / totalMacroKcal) * 100);
                const carbPct = Math.round((carbKcal / totalMacroKcal) * 100);
                const fatPct = Math.max(5, 100 - protPct - carbPct);
                const protPerKg = (profMacros.proteinG / Math.max(40, parseFloat(state.profile.weight) || 69)).toFixed(1).replace('.', ',');

                return (
                  <div className="bg-zinc-950/60 border border-zinc-800/60 rounded-2xl p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="text-xs font-bold text-zinc-100 flex items-center gap-1.5">
                          <Utensils className="w-3.5 h-3.5 text-orange-400" />
                          <span>Metas Diárias de Macros</span>
                        </span>
                        <span className="text-[10px] text-zinc-500 block">
                          Média por peso ({state.profile.weight} kg) e IMC ({String(bmi).replace('.', ',')})
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowMacrosHelp((prev) => !prev)}
                        title="Como a média de macros é calculada"
                        aria-label="Como a média de macros é calculada"
                        className="p-1 rounded-lg text-zinc-400 hover:text-sky-300 hover:bg-zinc-900 transition shrink-0"
                      >
                        <HelpCircle className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {showMacrosHelp && (
                      <div className="p-2.5 rounded-xl bg-zinc-900/90 border border-zinc-800 text-[10px] text-zinc-300 space-y-1.5 leading-snug">
                        <p>
                          <strong className="text-sky-300">Proteínas ({protPerKg} g/kg):</strong> Calculadas pelo peso corporal ajustado à faixa de IMC (1,9 g/kg na faixa normal; 1,85 g/kg abaixo de 18,5; 1,65 g/kg a partir de 25,0 para não inflar com excesso de peso), limitadas a até 28% das calorias totais.
                        </p>
                        <p>
                          <strong className="text-purple-300">Gorduras ({fatPct}%):</strong> Definidas entre 22% e 25% da meta diária de calorias (9 kcal/g) para suporte hormonal e absorção de nutrientes.
                        </p>
                        <p>
                          <strong className="text-orange-300">Carboidratos ({carbPct}%):</strong> Recebem o restante das calorias diárias (4 kcal/g) para sustentar energia e rendimento nos treinos.
                        </p>
                      </div>
                    )}

                    <div className="grid grid-cols-3 gap-2">
                      <div className="bg-zinc-900/80 border border-zinc-800/80 rounded-xl p-2.5 text-center">
                        <span className="text-[10px] font-semibold text-sky-300 block">Proteínas</span>
                        <span className="text-sm font-extrabold tabular-nums text-zinc-100 block mt-0.5">
                          {profMacros.proteinG} g
                        </span>
                        <span className="text-[9px] text-zinc-400 tabular-nums block mt-0.5">
                          {protPct}% • {protPerKg} g/kg
                        </span>
                      </div>

                      <div className="bg-zinc-900/80 border border-zinc-800/80 rounded-xl p-2.5 text-center">
                        <span className="text-[10px] font-semibold text-orange-300 block">Carboidratos</span>
                        <span className="text-sm font-extrabold tabular-nums text-zinc-100 block mt-0.5">
                          {profMacros.carbsG} g
                        </span>
                        <span className="text-[9px] text-zinc-400 tabular-nums block mt-0.5">
                          {carbPct}% • {profMacros.carbsG * 4} kcal
                        </span>
                      </div>

                      <div className="bg-zinc-900/80 border border-zinc-800/80 rounded-xl p-2.5 text-center">
                        <span className="text-[10px] font-semibold text-purple-300 block">Gorduras</span>
                        <span className="text-sm font-extrabold tabular-nums text-zinc-100 block mt-0.5">
                          {profMacros.fatG} g
                        </span>
                        <span className="text-[9px] text-zinc-400 tabular-nums block mt-0.5">
                          {fatPct}% • {profMacros.fatG * 9} kcal
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })()}

              <div className="bg-zinc-950/60 border border-zinc-800/60 rounded-2xl p-3.5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[11px] text-zinc-400 block">IMC Calculado</span>
                    <span className="text-lg font-bold tabular-nums text-zinc-100">{bmi}</span>
                  </div>
                  <div className="text-right">
                    <span className={'text-xs font-semibold block ' + getBmiLabel(bmi).color}>
                      {getBmiLabel(bmi).text}
                    </span>
                    <span className="text-[11px] text-orange-300 font-medium block mt-0.5">
                      Direção média: {bmiGuidance.suggestedLabel}
                    </span>
                  </div>
                </div>
                <p className="text-[10px] text-zinc-500 leading-relaxed pt-0.5">
                  Meta atual ({formatKcalLabel(calorieGoalSafe)}) na faixa de{' '}
                  <strong className="text-zinc-300">{bmiGuidance.currentGoalClassification}</strong> para {state.profile.weight} kg.
                </p>
              </div>
              </>
</BottomSheet>
            </section>
            <ProgressSection state={state} setState={setState} nightMode={nightMode} triggerToast={triggerToast} saveWeightDraft={saveWeightDraft} />
            <BackupSection nightMode={nightMode} triggerToast={triggerToast} />
          </>
  );
}
