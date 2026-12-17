import { AlarmClock, Dumbbell, Flame, User, Utensils } from 'lucide-react';

/** Navegação inferior entre as abas principais. */
export default function BottomNav({ ctx }) {
  const {
    activeTab,
    nightMode,
    setActiveTab,
    setPendingScrollTarget,
    setSelfCareModuleOpen,
    setStepsModuleOpen,
    setTodaySubTab
  } = ctx;

  return (
    <>
      <nav data-nav className={"fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md md:max-w-2xl lg:max-w-4xl backdrop-blur-xl border-t border-zinc-800/90 px-3 md:px-6 py-3.5 z-40 transition-colors " + (nightMode ? "bg-fundo-oled/95" : "bg-fundo-suave/95")}>
        <div className="grid grid-cols-5 gap-1.5">
          {[
            { id: 'today', label: 'Hoje', icon: Flame },
            { id: 'nutrition', label: 'Nutrição', icon: Utensils },
            { id: 'workout', label: 'Treino', icon: Dumbbell },
            { id: 'alarms', label: 'Alarmes', icon: AlarmClock },
            { id: 'profile', label: 'Perfil', icon: User }
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                data-ativo={active}
                onClick={() => {
                  if (tab.id === 'today') {
                    setActiveTab('today');
                    setTodaySubTab('overview');
                    setSelfCareModuleOpen(false);
                    setStepsModuleOpen(false);
                    setPendingScrollTarget({ target: 'TOP', ts: Date.now() });
                  } else {
                    setActiveTab(tab.id);
                    setPendingScrollTarget({ target: 'TOP', ts: Date.now() });
                  }
                }}
                className={'flex flex-col items-center justify-center py-2.5 px-1 rounded-2xl transition ' + (
                  active
                    ? 'text-emerald-300 bg-emerald-500/15 border border-emerald-500/35'
                    : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
                )}
              >
                <Icon className="w-5 h-5 mb-1.5" />
                <span className="text-[12px] font-semibold tracking-tight leading-none">
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
