import React from 'react';
import { Bell, ChevronRight, X } from 'lucide-react';

export default function NotificationsCenterModal({
  open,
  nightMode,
  inbox,
  filter,
  onChangeFilter,
  onMarkAllRead,
  onClear,
  onSelectItem,
  onClose
}) {
  if (!open) return null;
  const notificationsFilter = filter;
  const setNotificationsFilter = onChangeFilter;
  const setNotificationsCenterOpen = (val) => {
    if (!val) onClose();
  };
  const handleOpenNotificationItem = onSelectItem;
  const markAllNotificationsRead = onMarkAllRead;
  const clearNotificationsInbox = onClear;
  const state = { notificationsInbox: inbox };

          const inboxList = Array.isArray(state.notificationsInbox) ? state.notificationsInbox : [];
        const unreadTotal = inboxList.filter((n) => !n.read).length;
        const filteredInbox = inboxList.filter((n) => {
          if (notificationsFilter === 'unread') return !n.read;
          if (notificationsFilter === 'all') return true;
          return n.category === notificationsFilter;
        });

        const markAllNotificationsRead = () => {
          setState((prev) => ({
            ...prev,
            notificationsInbox: (Array.isArray(prev.notificationsInbox) ? prev.notificationsInbox : []).map((n) => ({
              ...n,
              read: true
            }))
          }));
        };

        const clearNotificationsInbox = () => {
          setState((prev) => ({ ...prev, notificationsInbox: [] }));
        };

        return (
          <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-start sm:items-center justify-center p-3 pt-6 overflow-y-auto">
            <div className={"w-full max-w-md " + (nightMode ? "bg-zinc-950" : "bg-[#171B24]") + " border border-zinc-800 rounded-3xl p-4 space-y-3.5 max-h-[88vh] flex flex-col shadow-2xl"}>
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-zinc-800">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 flex items-center justify-center shrink-0">
                    <Bell className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-extrabold text-zinc-100 truncate">
                      Central de notificações
                    </h3>
                    <p className="text-[11px] text-zinc-400 tabular-nums">
                      {unreadTotal > 0 ? `${unreadTotal} não lida(s) • ${inboxList.length} no histórico` : `${inboxList.length} aviso(s) reunido(s)`}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setNotificationsCenterOpen(false)}
                  aria-label="Fechar central de notificações"
                  className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-100 shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: 'all', label: 'Todas' },
                  { id: 'unread', label: 'Não lidas' },
                  { id: 'alarm', label: 'Alarmes' },
                  { id: 'fasting', label: 'Jejum' },
                  { id: 'workout', label: 'Treino' },
                  { id: 'nutrition', label: 'Nutrição' }
                ].map((flt) => (
                  <button
                    key={'nf_' + flt.id}
                    type="button"
                    onClick={() => setNotificationsFilter(flt.id)}
                    className={
                      'py-1.5 px-2 rounded-xl text-[11px] font-bold border text-center whitespace-nowrap transition ' +
                      (notificationsFilter === flt.id
                        ? 'bg-emerald-400 text-zinc-950 border-emerald-300'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200')
                    }
                  >
                    {flt.label}
                  </button>
                ))}
              </div>

              {inboxList.length > 0 && (
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="px-2.5 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-bold text-emerald-300 transition"
                  >
                    Marcar tudo como lido
                  </button>
                  <button
                    type="button"
                    onClick={clearNotificationsInbox}
                    className="px-2.5 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-bold text-zinc-400 hover:text-rose-300 transition"
                  >
                    Limpar histórico
                  </button>
                </div>
              )}

              <div className="flex-1 overflow-y-auto space-y-2 pr-0.5">
                {filteredInbox.length === 0 ? (
                  <div className="py-10 text-center space-y-1">
                    <p className="text-xs font-bold text-zinc-300">Nenhum aviso nesta categoria</p>
                    <p className="text-[11px] text-zinc-500">
                      Os alertas de alarmes, jejum, treino, nutrição e sistema aparecem reunidos aqui.
                    </p>
                  </div>
                ) : (
                  filteredInbox.map((item) => {
                    const dt = new Date(Number(item.createdAt || Date.now()));
                    const hhmm =
                      String(dt.getHours()).padStart(2, '0') + ':' + String(dt.getMinutes()).padStart(2, '0');
                    const ddmm =
                      String(dt.getDate()).padStart(2, '0') + '/' + String(dt.getMonth() + 1).padStart(2, '0');
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleOpenNotificationItem(item)}
                        className={
                          'w-full text-left p-3 rounded-2xl border transition flex items-start justify-between gap-2.5 ' +
                          (!item.read
                            ? 'bg-emerald-500/10 border-emerald-500/35'
                            : 'bg-zinc-900/80 border-zinc-800 hover:border-zinc-700')
                        }
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-zinc-950 border border-zinc-800 text-zinc-300">
                              {item.categoryLabel || 'Sistema'}
                            </span>
                            {!item.read && (
                              <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                            )}
                          </div>
                          <p className="text-xs font-bold text-zinc-100 leading-snug">
                            {item.title}
                          </p>
                          {item.message && (
                            <p className="text-[11px] text-zinc-400 leading-snug">
                              {item.message}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-1 shrink-0 pt-0.5">
                          <span className="text-[10px] text-zinc-500 tabular-nums whitespace-nowrap">
                            {ddmm} • {hhmm}
                          </span>
                          <ChevronRight className="w-3.5 h-3.5 text-zinc-500" />
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>
}
