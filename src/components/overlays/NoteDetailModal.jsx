import { X, ChevronDown } from 'lucide-react';
import { formatNoteDate } from '../../utils/formatters.js';
import { TODO_AREAS } from '../../utils/todoHelpers.js';

/** Modal de leitura e edição de uma nota. */
export default function NoteDetailModal({ ctx }) {
  const {
    activeNoteId,
    editNoteArea,
    editNoteContent,
    editNoteTitle,
    editingNoteId,
    handleConvertNoteToTodo,
    handleDeleteNote,
    handleSaveEditedNote,
    handleTogglePinNote,
    nightMode,
    setActiveNoteId,
    setEditNoteArea,
    setEditNoteContent,
    setEditNoteTitle,
    setEditingNoteId,
    startEditingNote,
    state
  } = ctx;

  return (
    <>
      {activeNoteId && (() => {
        const activeNote = (Array.isArray(state.notes) ? state.notes : []).find((x) => x.id === activeNoteId);
        if (!activeNote) return null;
        const activeAreaObj = TODO_AREAS.find((a) => a.id === activeNote.area);
        const activeDateLabel = formatNoteDate(activeNote.updatedAt || activeNote.createdAt);
        const isEditingActive = editingNoteId === activeNote.id;

        return (
          <div
            className={"fixed inset-0 z-50 flex flex-col transition-colors " + (nightMode ? "bg-fundo-oled" : "bg-fundo-suave")}
          >
            <div
              className={"w-full max-w-md mx-auto h-full flex flex-col sm:border-x sm:border-zinc-900 overflow-hidden transition-colors " + (nightMode ? "bg-fundo-oled" : "bg-fundo-suave")}
            >
              <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-zinc-800/80 bg-zinc-900/60 shrink-0">
                <div className="flex items-center gap-1.5 min-w-0">
                  {activeAreaObj && (
                    <span className={'px-2 py-0.5 rounded-lg border text-[10px] font-bold shrink-0 ' + activeAreaObj.badge}>
                      {activeAreaObj.label}
                    </span>
                  )}
                  {activeDateLabel && (
                    <span className="text-[10px] text-zinc-400 tabular-nums apx-wrap">
                      {activeDateLabel}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleTogglePinNote(activeNote.id)}
                    className={'px-2 py-1 rounded-lg text-[10px] font-bold border transition ' + (
                      activeNote.pinned
                        ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                    )}
                  >
                    {activeNote.pinned ? 'Fixada' : 'Fixar'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveNoteId(null);
                      setEditingNoteId(null);
                    }}
                    title="Fechar nota"
                    className="p-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-100 transition"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {isEditingActive ? (
                <form onSubmit={handleSaveEditedNote} className="flex flex-col flex-1 min-h-0 p-4 space-y-3">
                  <input
                    type="text"
                    maxLength={50}
                    value={editNoteTitle}
                    onChange={(e) => setEditNoteTitle(e.target.value.slice(0, 50))}
                    placeholder="Título da nota"
                    className="w-full bg-zinc-900 border border-zinc-800 focus:border-emerald-500/50 rounded-2xl px-3.5 py-2.5 text-sm font-bold text-zinc-100 focus:outline-none"
                  />
                  <textarea
                    rows={10}
                    maxLength={2000}
                    value={editNoteContent}
                    onChange={(e) => setEditNoteContent(e.target.value.slice(0, 2000))}
                    placeholder="Escreva sua nota..."
                    className="w-full flex-1 min-h-[200px] bg-zinc-900 border border-zinc-800 focus:border-emerald-500/50 rounded-2xl px-3.5 py-3 text-xs text-zinc-200 leading-relaxed focus:outline-none resize-none"
                  />
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <div className="relative">
                      <select
                        value={editNoteArea}
                        onChange={(e) => setEditNoteArea(e.target.value)}
                        className="appearance-none bg-zinc-900 border border-zinc-800 focus:border-emerald-500/50 rounded-xl pl-3 pr-8 py-2 text-[11px] font-medium text-zinc-200 focus:outline-none"
                      >
                        {TODO_AREAS.map((a) => (
                          <option key={a.id} value={a.id}>{a.label}</option>
                        ))}
                      </select>
                      <ChevronDown className="w-3.5 h-3.5 text-zinc-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingNoteId(null)}
                        className="px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-bold text-zinc-300"
                      >
                        Cancelar
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-xl bg-emerald-400 text-zinc-950 text-xs font-extrabold"
                      >
                        Salvar
                      </button>
                    </div>
                  </div>
                </form>
              ) : (
                <>
                  <div className="flex-1 overflow-y-auto p-4 space-y-3">
                    <h3 className="text-base font-extrabold text-zinc-100 leading-snug [overflow-wrap:anywhere] break-words">
                      {activeNote.title || 'Sem título'}
                    </h3>
                    {activeNote.content ? (
                      <p className="text-xs text-zinc-300 whitespace-pre-line leading-relaxed [overflow-wrap:anywhere] break-words">
                        {activeNote.content}
                      </p>
                    ) : (
                      <p className="text-xs text-zinc-500 italic">Nota sem conteúdo.</p>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 px-4 py-3 border-t border-zinc-800/80 bg-zinc-900/50 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        handleConvertNoteToTodo(activeNote);
                        setActiveNoteId(null);
                      }}
                      className="px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-bold text-emerald-300 transition"
                    >
                      Virar tarefa de hoje
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleDeleteNote(activeNote.id)}
                        className="px-3 py-2 rounded-xl bg-zinc-900 hover:bg-rose-500/15 border border-zinc-800 text-[11px] font-bold text-zinc-400 hover:text-rose-300 transition"
                      >
                        Excluir
                      </button>
                      <button
                        type="button"
                        onClick={() => startEditingNote(activeNote)}
                        className="px-3.5 py-2 rounded-xl bg-emerald-400 text-zinc-950 text-[11px] font-extrabold transition"
                      >
                        Editar
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        );
      })()}
    </>
  );
}
