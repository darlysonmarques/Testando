import AvatarMedia, { useAvatarVideoUrl } from '../components/AvatarMedia.jsx';
import { deleteAvatarVideo } from '../utils/avatarVideo.js';
import HealthImportCard from '../components/HealthImportCard.jsx';
import { useState } from 'react';
import { GamepadIcon } from '../components/icons.jsx';
import EstiloPicker from '../theme/EstiloPicker.jsx';
import { Activity, Calendar, Camera, Check, ChevronDown, Crop, Droplets, Eye, ImagePlus, Minus, Moon, Plus, Ruler, Scale, Settings, ShieldCheck, Trash2, Utensils } from 'lucide-react';
import HelpButton from '../components/HelpButton.jsx';
import CollapsibleHeader from '../components/CollapsibleHeader.jsx';
import { AVATAR_GRADIENTS } from '../data/constants.js';
import { applyBirthDateSlashMask, clampCalorieGoal, clampWaterGoal, clampWeightKg, formatIsoBirthDateToBr, formatKcalLabel, formatVolumeLabel, getDefaultBirthDateForAge, getTodayKey, parseBrBirthDateToIso } from '../utils/dates.js';
import { resolveMacroTargets } from '../utils/nutrition.js';
import { applyWeightChange } from '../utils/nutritionCalc.js';
import BackupSection from '../BackupSection.jsx';
import AvatarCropSheet from '../components/AvatarCropSheet.jsx';
import PrivacyBlurToggle from '../components/PrivacyBlurToggle.jsx';
import MacroTargetsEditor from '../components/MacroTargetsEditor.jsx';
import ProgressSection from '../components/ProgressSection.jsx';
import BottomSheet from '../components/BottomSheet.jsx';
import { getWeeklyReminderTimes } from '../utils/notificationHelpers.js';

export default function ProfileTab({ ctx }) {
  const [showAvatarActions, setShowAvatarActions] = useState(false);
  const [confirmRemoveAvatar, setConfirmRemoveAvatar] = useState(false);
  const {
    applyThemeChoice,
    autoResolvedMode,
    autoSchedule,
    birthDateTextDraft,
    bmi,
    bmiGuidance,
    calorieGoalDraft,
    baseCalorieGoalSafe,
    fileInputRef,
    formatBytesReadable,
    getBmiLabel,
    handleAvatarUpload,
    avatarCrop,
    handleAvatarReadjust,
    handleAvatarCropClose,
    handleAvatarCropConfirm,
    handleAvatarCropLoadError,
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
    showScheduleEditor,
    state,
    storageInfo,
    storageJustUpdated,
    themeMode,
    triggerToast,
    waterGoalDraft,
    weightDraft
  } = ctx;
  // "vídeo" só quando o arquivo está neste aparelho; sem ele, o que aparece é a capa (uma foto).
  const hasVideo = Boolean(useAvatarVideoUrl(state.profile.avatarVideo?.id));
  const media = hasVideo ? 'vídeo' : 'foto';
  const mediaTitle = hasVideo ? 'Vídeo de perfil' : 'Foto de perfil';

  return (
<>
            <section data-orn="perfil" className={
              'border rounded-3xl p-6 flex flex-col items-center text-center relative transition ' +
              (nightMode
                ? 'bg-zinc-900/60 border-zinc-800'
                : 'bg-fundo-painel/85 border-slate-700/70')
            }>
              <button
                type="button"
                onClick={() => { setActiveGame(null); setGamesOpen(true); }}
                title="Jogos offline"
                aria-label="Jogos offline"
                className="absolute top-4 left-4 p-2.5 rounded-2xl border bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-emerald-400 hover:border-emerald-500/40 transition"
              >
                <GamepadIcon className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setShowAppSettingsPanel(true)}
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
                <div className="relative" data-orn="avatar">
                  <div
                    data-orn="retrato"
                    onClick={() => {
                      if (state.profile.avatarUrl) setShowAvatarViewer(true);
                    }}
                    title={state.profile.avatarUrl ? `Visualizar ${media} de perfil` : undefined}
                    className={
                      'w-24 h-24 rounded-full p-1 bg-gradient-to-tr ' +
                      (state.profile.avatarGradient || 'from-emerald-500 to-teal-700') +
                      (state.profile.avatarUrl ? ' cursor-pointer' : '')
                    }
                  >
                    <div data-cores="originais" className="w-full h-full rounded-full bg-zinc-950 overflow-hidden flex items-center justify-center">
                      {state.profile.avatarUrl ? (
                        <AvatarMedia profile={state.profile} alt="Avatar" className="w-full h-full object-cover" />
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
                    onClick={() => {
                      if (state.profile.avatarUrl) setShowAvatarActions(true);
                      else fileInputRef.current?.click();
                    }}
                    title={state.profile.avatarUrl ? hasVideo ? 'Opções do vídeo de perfil' : 'Opções da foto de perfil' : 'Adicionar foto ou vídeo de perfil'}
                    className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-emerald-500 text-zinc-950 flex items-center justify-center shadow-lg border-2 border-zinc-950"
                  >
                    <Camera className="w-4 h-4" />
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*,video/*"
                    onChange={handleAvatarUpload}
                    className="hidden"
                  />
                </div>
              </div>

              <BottomSheet
                open={Boolean(showAvatarViewer && state.profile.avatarUrl)}
                onClose={() => setShowAvatarViewer(false)}
                title={mediaTitle}
                maxWidthClass="max-w-sm"
              >
                <div className="space-y-3.5">
                <div className="w-full aspect-square rounded-2xl bg-zinc-950 border border-zinc-800 overflow-hidden flex items-center justify-center">
                  <AvatarMedia profile={state.profile} alt={`${mediaTitle} em tamanho maior`} className="w-full h-full object-contain" />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleSaveAvatarPhoto}
                    className="py-2.5 px-3 rounded-2xl bg-emerald-400 hover:bg-emerald-300 text-zinc-950 text-xs font-extrabold transition"
                  >
                    Salvar {media}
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
              </BottomSheet>

              <BottomSheet
                open={showAvatarActions}
                onClose={() => { setShowAvatarActions(false); setConfirmRemoveAvatar(false); }}
                title={mediaTitle}
                maxWidthClass="max-w-sm"
              >
                <div className="space-y-2">
                  {confirmRemoveAvatar ? (
                    <div className="space-y-3">
                      <p className="text-xs text-zinc-300 leading-snug">
                        {hasVideo ? 'Remover o vídeo de perfil? Ele some do app.' : 'Remover a foto de perfil? Ela some do app (a original guardada também).'}
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirmRemoveAvatar(false)}
                          className="py-2.5 px-3 rounded-2xl bg-zinc-950 border border-zinc-800 text-zinc-200 text-xs font-semibold"
                        >
                          Manter
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            deleteAvatarVideo(state.profile.avatarVideo?.id);
                            setState((prev) => ({
                              ...prev,
                              profile: { ...prev.profile, avatarUrl: '', avatarOriginalUrl: '', avatarVideo: null }
                            }));
                            setConfirmRemoveAvatar(false);
                            setShowAvatarActions(false);
                          }}
                          className="py-2.5 px-3 rounded-2xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs font-extrabold"
                        >
                          Remover
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      {[
                        {
                          id: 'change',
                          icon: ImagePlus,
                          label: `Alterar ${media}`,
                          show: true,
                          // O clique no input precisa acontecer dentro do toque do usuário.
                          run: () => { fileInputRef.current?.click(); setShowAvatarActions(false); }
                        },
                        {
                          id: 'readjust',
                          icon: Crop,
                          label: 'Reajustar enquadramento',
                          show: Boolean(state.profile.avatarOriginalUrl),
                          run: () => { setShowAvatarActions(false); handleAvatarReadjust(); }
                        },
                        {
                          id: 'view',
                          icon: Eye,
                          label: `Ver e salvar ${media}`,
                          show: true,
                          run: () => { setShowAvatarActions(false); setShowAvatarViewer(true); }
                        }
                      ].filter((o) => o.show).map((o) => (
                        <button
                          key={o.id}
                          type="button"
                          onClick={o.run}
                          className="w-full flex items-center gap-3 px-3.5 py-3 rounded-2xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-100 text-sm font-semibold text-left transition"
                        >
                          <o.icon className="w-4 h-4 text-emerald-400 shrink-0" />
                          <span>{o.label}</span>
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setConfirmRemoveAvatar(true)}
                        className="w-full flex items-center gap-3 px-3.5 py-3 rounded-2xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-rose-300 text-sm font-semibold text-left transition"
                      >
                        <Trash2 className="w-4 h-4 shrink-0" />
                        <span>Remover {media}</span>
                      </button>
                    </>
                  )}
                </div>
              </BottomSheet>

              <AvatarCropSheet
                open={Boolean(avatarCrop)}
                source={avatarCrop ? avatarCrop.src : ''}
                onClose={handleAvatarCropClose}
                onConfirm={handleAvatarCropConfirm}
                onLoadError={handleAvatarCropLoadError}
              />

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

              {/* Sem foto: a cor é o fundo do avatar. Com foto não há o que escolher. */}
              {!state.profile.avatarUrl && (
                <div className="flex items-center gap-2 mt-4" data-cores="originais" data-orn="cores">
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
                      aria-pressed={state.profile.avatarGradient === grad}
                      className={'w-6 h-6 rounded-full bg-gradient-to-br ' + grad + ' border-2 transition ' + (
                        state.profile.avatarGradient === grad
                          ? 'border-white scale-110'
                          : 'border-transparent opacity-75 hover:opacity-100'
                      )}
                    />
                  ))}
                </div>
              )}
            </section>



            <BottomSheet open={Boolean(showAppSettingsPanel)} onClose={() => { setShowAppSettingsPanel(false); setShowScheduleEditor(false); setShowPermissionsDrawer(false); }} title="Configurações do app" subtitle="Preferências gerais e visualização">
              <div className="space-y-4">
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

                <EstiloPicker />

                <div className="bg-zinc-950/90 border border-zinc-800 rounded-2xl p-3.5 space-y-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-2xl bg-indigo-500/15 border border-indigo-500/35 flex items-center justify-center shrink-0">
                      <Moon className="w-5 h-5 text-indigo-300" />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-zinc-100 block">
                        Estilo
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
                        setShowScheduleEditor(true);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-semibold text-zinc-200 transition shrink-0"
                    >
                      Editar horários
                    </button>
                  </div>

                  <BottomSheet open={Boolean(showScheduleEditor)} onClose={() => setShowScheduleEditor(false)} title="Editar horários" subtitle="Modos automáticos do estilo" zIndexClass="z-[70]" maxWidthClass="max-w-sm">
                    <form onSubmit={handleSaveSchedule} className="space-y-3">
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
                  </BottomSheet>
                </div>

                <PrivacyBlurToggle />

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
                        setShowPermissionsDrawer(true);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-xs font-bold text-emerald-300 transition shrink-0"
                    >
                      Gerenciar
                    </button>
                  

</div>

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
                      <span className="text-[10px] text-zinc-400 block apx-wrap">Dados</span>
                      <span className="text-xs font-bold tabular-nums text-zinc-100 block mt-0.5 apx-wrap">
                        {formatBytesReadable(storageInfo.webBytes + storageInfo.appDataBytes)}
                      </span>
                    </div>
                    <div className="min-w-0 bg-zinc-900/90 border border-zinc-800/80 rounded-xl p-2">
                      <span className="text-[10px] text-zinc-400 block apx-wrap">Cache</span>
                      <span className="text-xs font-bold tabular-nums text-zinc-200 block mt-0.5 apx-wrap">
                        {formatBytesReadable(storageInfo.cacheBytes)}
                      </span>
                    </div>
                    <div className="min-w-0 bg-zinc-900/90 border border-zinc-800/80 rounded-xl p-2">
                      <span className="text-[10px] text-emerald-300 block apx-wrap">Total</span>
                      <span className="text-xs font-bold tabular-nums text-emerald-300 block mt-0.5 apx-wrap">
                        {formatBytesReadable(storageInfo.totalBytes)}
                      </span>
                    </div>
                  </div>
                </div>


              </div>
            </BottomSheet>

            <section className="bg-zinc-900/60 border border-zinc-800 rounded-3xl p-5 space-y-4">
              <CollapsibleHeader
                icon={Activity}
                title="Dados biométricos"
                summary={`${state.profile.age} anos • ${state.profile.weight} kg • IMC ${bmi} • ${formatKcalLabel(baseCalorieGoalSafe)}`}
                open={showBiometricsSection}
                onToggle={() => setShowBiometricsSection((prev) => !prev)}
              />

              <BottomSheet open={showBiometricsSection} onClose={() => setShowBiometricsSection(false)} title="Dados biométricos">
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
                      <span>Peso corporal (kg)</span>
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
                          setState((prev) => applyWeightChange(prev, clampWeightKg(prev.profile.weight - 0.1)))
                        }
                      className="w-10 h-10 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-200 active:scale-95"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                        onClick={() =>
                          setState((prev) => applyWeightChange(prev, clampWeightKg(prev.profile.weight + 0.1)))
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
                      ? Math.max(0, Math.ceil((getWeeklyReminderTimes(wr.nextReminderAt)[0] - Date.now()) / 86400000))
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
                      <span>Meta diária de água</span>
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
                    Recomendado ({recommendedWater.toLocaleString('pt-BR')} ml)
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
                      <span>Meta diária de calorias</span>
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
                    
                  </div>
                </div>
              </div>

              {(() => {
                const profMacros = resolveMacroTargets(state, bmi, baseCalorieGoalSafe);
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
                    <div className="flex items-center gap-2">
                      <div>
                        <span className="text-xs font-bold text-zinc-100 flex items-center gap-1.5">
                          <Utensils className="w-3.5 h-3.5 text-orange-400" />
                          <span>Metas diárias de macronutrientes</span>
                          <HelpButton onClick={() => setShowMacrosHelp((prev) => !prev)} label="Como a média de macronutrientes é calculada" active={!!showMacrosHelp} />
                        </span>
                        <span className="text-[10px] text-zinc-500 block">
                          Média por peso ({state.profile.weight} kg), IMC ({String(bmi).replace('.', ',')}) e fase
                        </span>
                      </div>
                    </div>

                    {showMacrosHelp && (
                      <div className="p-2.5 rounded-xl bg-zinc-900/90 border border-zinc-800 text-[10px] text-zinc-300 space-y-1.5 leading-snug">
                        <p>
                          <strong className="text-sky-300">Proteínas ({protPerKg} g/kg):</strong> Calculadas pelo peso corporal ajustado à faixa de IMC (1,9 g/kg na faixa normal; 1,85 g/kg abaixo de 18,5; 1,65 g/kg a partir de 25,0 para não inflar com excesso de peso), com +0,3 g/kg no cutting para preservar massa magra. Limite de 28% das calorias totais (35% no cutting).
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
                    <MacroTargetsEditor state={state} setState={setState} targets={profMacros} triggerToast={triggerToast} />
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
                  Meta atual ({formatKcalLabel(baseCalorieGoalSafe)}) na faixa de{' '}
                  <strong className="text-zinc-300">{bmiGuidance.currentGoalClassification}</strong> para {state.profile.weight} kg.
                </p>
              </div>
              </>
</BottomSheet>
            </section>
            <ProgressSection state={state} setState={setState} nightMode={nightMode} triggerToast={triggerToast} saveWeightDraft={saveWeightDraft} />
            <HealthImportCard state={state} setState={setState} saveWeightDraft={saveWeightDraft} nightMode={nightMode} />
            <BackupSection nightMode={nightMode} triggerToast={triggerToast} />
          </>
  );
}
