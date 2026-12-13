import React from 'react';
import { ChevronRight, Search, X } from 'lucide-react';

export default function GlobalSearchModal({
  open,
  nightMode,
  query,
  onChangeQuery,
  category,
  onChangeCategory,
  results,
  onSelectResult,
  onStartRoutine,
  onEditRoutine,
  onClose
}) {
  if (!open) return null;
  const globalSearchQuery = query;
  const setGlobalSearchQuery = onChangeQuery;
  const globalSearchCategory = category;
  const setGlobalSearchCategory = onChangeCategory;
  const filteredGlobalSearch = results;
  const handleOpenGlobalSearchResult = onSelectResult;
  const handleStartRoutineFromSearch = onStartRoutine;
  const handleEditRoutineFromSearch = onEditRoutine;
  const setGlobalSearchOpen = (val) => {
    if (!val) onClose();
  };

  return (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-start sm:items-center justify-center p-3 pt-6 overflow-y-auto">
          <div className={"w-full max-w-md " + (nightMode ? "bg-zinc-950" : "bg-[#171B24]") + " border border-zinc-800 rounded-3xl p-4 space-y-3.5 max-h-[88vh] flex flex-col shadow-2xl"}>
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-zinc-800">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 flex items-center justify-center">
                  <Search className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-zinc-100">Busca</h3>
                  <p className="text-[11px] text-zinc-400">
                    Exercícios, diário, sono, notas, despesas, tarefas, áudios e alarmes
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setGlobalSearchQuery('');
                  setGlobalSearchOpen(false);
                }}
                className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative flex items-center">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3 pointer-events-none" />
              <input
                type="text"
                autoFocus
                maxLength={40}
                value={globalSearchQuery}
                onChange={(e) => setGlobalSearchQuery(e.target.value.slice(0, 40))}
                placeholder="Digite o que deseja encontrar..."
                className="w-full bg-zinc-900 border border-zinc-800 focus:border-emerald-500/50 rounded-xl pl-9 pr-9 py-2.5 text-xs text-zinc-100 focus:outline-none"
              />
              {globalSearchQuery && (
                <button
                  type="button"
                  onClick={() => setGlobalSearchQuery('')}
                  aria-label="Limpar busca"
                  className="absolute right-2.5 p-1 rounded-lg text-zinc-400 hover:text-zinc-200"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
              {[
                { id: 'all', label: 'Tudo' },
                { id: 'exercises', label: 'Exercícios' },
                { id: 'notes', label: 'Notas' },
                { id: 'expenses', label: 'Despesas' },
                { id: 'tasks', label: 'Tarefas' },
                { id: 'foods', label: 'Alimentos' },
                { id: 'diary', label: 'Diário' },
                { id: 'sleep', label: 'Sono' },
                { id: 'recordings', label: 'Gravações' },
                { id: 'alarms', label: 'Alarmes' }
              ].map((cat) => {
                const active = globalSearchCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setGlobalSearchCategory(cat.id)}
                    className={
                      'px-2.5 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap border transition ' +
                      (active
                        ? 'bg-emerald-500/15 border-emerald-500/45 text-emerald-300'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200')
                    }
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 pr-0.5 min-h-[180px]">
              {filteredGlobalSearch.length === 0 ? (
                <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-6 text-center space-y-1">
                  <p className="text-xs font-bold text-zinc-300">Nenhum resultado encontrado</p>
                  <p className="text-[11px] text-zinc-500">
                    Tente outro termo ou altere a categoria selecionada.
                  </p>
                </div>
              ) : (
                filteredGlobalSearch.map((res) => (
                  <div
                    key={res.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => handleOpenGlobalSearchResult(res)}
                    onKeyDown={(ev) => {
                      if (ev.key === 'Enter' || ev.key === ' ') {
                        ev.preventDefault();
                        handleOpenGlobalSearchResult(res);
                      }
                    }}
                    className="w-full text-left bg-zinc-900/85 hover:bg-zinc-900 border border-zinc-800 hover:border-emerald-500/35 rounded-2xl p-3 transition flex flex-col gap-2.5 cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 shrink-0">
                            {res.categoryLabel}
                          </span>
                          <span className="text-xs font-bold text-zinc-100 truncate">
                            {res.title}
                          </span>
                        </div>
                        <p className="text-[11px] text-zinc-400 line-clamp-2 break-words">
                          {res.subtitle}
                        </p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-zinc-500 shrink-0 mt-1 mr-0.5" />
                    </div>

                    {res.routineObj && (
                      <div className="flex items-center gap-2 pt-0.5">
                        <button
                          type="button"
                          onClick={(ev) => handleStartRoutineFromSearch(ev, res.routineObj)}
                          className="px-3 py-1 rounded-full bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-[11px] font-bold transition active:scale-95"
                        >
                          Iniciar
                        </button>
                        <button
                          type="button"
                          onClick={(ev) => handleEditRoutineFromSearch(ev, res.routineObj)}
                          className="px-3 py-1 rounded-full bg-zinc-800/90 hover:bg-zinc-800 border border-zinc-700/80 text-zinc-200 text-[11px] font-bold transition active:scale-95"
                        >
                          Editar
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
  );
}
