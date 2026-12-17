import { ArrowLeft, Check, ExternalLink, RotateCcw, Settings, ShieldCheck } from 'lucide-react';

/** Tela cheia de permissões e sistema (antes era um sheet dentro de outro sheet). */
export default function PermissionsScreen({ ctx }) {
  const {
    handleOpenPermissionTarget,
    nightMode,
    permStatus,
    refreshPermissionsStatus,
    refreshingPerms,
    setShowPermissionsDrawer,
    showPermissionsDrawer
  } = ctx;

  if (!showPermissionsDrawer) return null;

  const onClose = () => setShowPermissionsDrawer(false);
  const bg = nightMode ? 'bg-fundo-oled' : 'bg-fundo-suave';

  return (
    <div id="overlay-permissions" className={'fixed inset-0 z-[65] flex flex-col transition-colors ' + bg}>
      <div className={'w-full max-w-md mx-auto h-full flex flex-col sm:border-x sm:border-zinc-900 overflow-hidden transition-colors ' + bg}>
        <div className="flex items-center gap-2.5 px-4 pt-3.5 pb-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            title="Voltar"
            aria-label="Voltar"
            className="w-9 h-9 rounded-full bg-zinc-900/90 border border-zinc-800 text-zinc-300 hover:text-zinc-100 flex items-center justify-center shrink-0 transition"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="w-10 h-10 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-extrabold text-zinc-100 leading-tight truncate">Permissões e sistema</h3>
            <p className="text-[11px] text-zinc-400 truncate">Ative o que o app precisa para funcionar bem</p>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-4 pb-10">
                    <div className="space-y-2.5">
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
        </div>
      </div>
    </div>
  );
}
