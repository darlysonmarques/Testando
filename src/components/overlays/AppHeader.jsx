import { Bell, Calendar, Search } from 'lucide-react';
import { getTodayKey } from '../../utils/dates.js';

/** Cabeçalho fixo com avatar, nível, XP e atalhos. */
export default function AppHeader({ ctx }) {
  const {
    level,
    levelProgress,
    nightMode,
    setActiveTab,
    setCalendarOpen,
    setCalendarSelectedDate,
    setCalendarViewMonth,
    setGlobalSearchOpen,
    setNotificationsCenterOpen,
    state,
    xpInCurrentLevel
  } = ctx;

  return (
    <>

      <header className={"sticky top-0 z-30 backdrop-blur-xl border-b border-zinc-900 px-5 pt-5 pb-4 transition-colors " + (nightMode ? "bg-fundo-oled/85" : "bg-fundo-suave/85")}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setActiveTab('profile')}
              data-orn="anel"
              className={"relative w-12 h-12 rounded-full p-0.5 bg-gradient-to-tr " + (state.profile.avatarGradient || "from-emerald-500 to-teal-700") + " shrink-0"}
            >
              <div className="w-full h-full rounded-full bg-zinc-950 overflow-hidden flex items-center justify-center">
                {state.profile.avatarUrl ? (
                  <img
                    src={state.profile.avatarUrl}
                    alt="Perfil"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div
                    data-cores="originais"
                    className={'w-full h-full bg-gradient-to-br ' + state.profile.avatarGradient + ' flex items-center justify-center text-white font-bold text-base'}
                  >
                    {(state.profile.name || 'A')[0].toUpperCase()}
                  </div>
                )}
              </div>
              <span className="absolute -bottom-1 -right-1 bg-zinc-950 border border-emerald-500/50 text-emerald-400 text-[10px] font-bold px-1.5 py-0.2 rounded-full tabular-nums">
                Nv.{level}
              </span>
            </button>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 min-w-0">
                <h1 className="font-semibold text-[13px] text-zinc-100 apx-wrap leading-tight">
                  {state.profile.name || 'Atleta'}
                </h1>
              </div>
              <div className="flex items-center gap-1.5 mt-1">
                <div className="w-20 h-1.5 bg-zinc-900 rounded-full overflow-hidden shrink-0">
                  <div
                    className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                    style={{ width: levelProgress + '%' }}
                  />
                </div>
                <span className="text-[10px] text-zinc-400 tabular-nums whitespace-nowrap shrink-0 leading-none">
                  {xpInCurrentLevel}/500 XP
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {(() => {
              const inbox = Array.isArray(state.notificationsInbox) ? state.notificationsInbox : [];
              const unreadCount = inbox.filter((n) => !n.read).length;
              return (
                <button
                  type="button"
                  onClick={() => setNotificationsCenterOpen(true)}
                  aria-label="Central de notificações"
                  title="Central de notificações"
                  className="relative w-8 h-8 rounded-full bg-zinc-900/95 hover:bg-zinc-800 border border-zinc-800 hover:border-emerald-500/40 text-zinc-200 hover:text-emerald-400 flex items-center justify-center transition active:scale-95"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-emerald-400 text-zinc-950 text-[9px] font-extrabold flex items-center justify-center tabular-nums">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>
              );
            })()}
            <button
              type="button"
              onClick={() => {
                const todayStr = getTodayKey();
                const now = new Date();
                setCalendarSelectedDate(todayStr);
                setCalendarViewMonth({ year: now.getFullYear(), month: now.getMonth() });
                setCalendarOpen(true);
              }}
              aria-label="Calendário"
              title="Calendário"
              className="w-8 h-8 rounded-full bg-zinc-900/95 hover:bg-zinc-800 border border-zinc-800 hover:border-emerald-500/40 text-zinc-200 hover:text-emerald-400 flex items-center justify-center transition active:scale-95"
            >
              <Calendar className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setGlobalSearchOpen(true)}
              aria-label="Busca"
              title="Busca"
              className="w-8 h-8 rounded-full bg-zinc-900/95 hover:bg-zinc-800 border border-zinc-800 hover:border-emerald-500/40 text-zinc-200 hover:text-emerald-400 flex items-center justify-center transition active:scale-95"
            >
              <Search className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>
    </>
  );
}
