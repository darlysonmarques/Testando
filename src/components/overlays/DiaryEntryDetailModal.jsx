import { createPortal } from 'react-dom';
import { Camera, Mic, Trash2, X } from 'lucide-react';

/**
 * Tela de leitura de um registro do Diário (equivalente ao NoteDetailModal das Notas).
 * O card na lista fica resumido; ao tocar nele esta tela mostra o registro completo.
 */
export default function DiaryEntryDetailModal({
  entry,
  dateLabel,
  nightMode,
  playingRecId,
  getEntryAudioList,
  formatDurationMMSS,
  handlePlayDiaryAudio,
  setDiaryPhotoViewerSrc,
  onClose,
  onEdit,
  onDelete,
  onTogglePin
}) {
  if (!entry || typeof document === 'undefined') return null;

  const audios = typeof getEntryAudioList === 'function' ? getEntryAudioList(entry) : [];
  const bg = nightMode ? 'bg-[#09090B]' : 'bg-[#12151C]';

  return createPortal(
    <div className={'fixed inset-0 z-50 flex flex-col transition-colors ' + bg}>
      <div
        className={
          'w-full max-w-md mx-auto h-full flex flex-col sm:border-x sm:border-zinc-900 overflow-hidden transition-colors ' + bg
        }
      >
        <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-zinc-800/80 bg-zinc-900/60 shrink-0">
          <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
            {dateLabel && (
              <span className="text-[10px] font-bold text-zinc-400 tabular-nums shrink-0">{dateLabel}</span>
            )}
            {entry.isMilestone && (
              <span className="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-[10px] font-extrabold text-amber-300 shrink-0">
                Marco
              </span>
            )}
            {entry.mood && (
              <span className="px-2 py-0.5 rounded-full bg-zinc-900 border border-zinc-800 text-[10px] font-semibold text-zinc-300 capitalize truncate">
                {entry.mood}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onTogglePin && onTogglePin(entry.id)}
              className={
                'px-2 py-1 rounded-lg text-[10px] font-bold border transition ' +
                (entry.pinned
                  ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-400')
              }
            >
              {entry.pinned ? 'Fixado' : 'Fixar'}
            </button>
            <button
              type="button"
              onClick={onClose}
              title="Fechar registro"
              className="p-1.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-100 transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {entry.title && (
            <h3 className="text-base font-extrabold text-zinc-100 leading-snug [overflow-wrap:anywhere] break-words">
              {entry.title}
            </h3>
          )}

          {entry.text ? (
            <p className="text-xs text-zinc-300 whitespace-pre-line leading-relaxed [overflow-wrap:anywhere] break-words">
              {entry.text}
            </p>
          ) : (
            !entry.title &&
            audios.length === 0 &&
            !entry.photoDataUrl && <p className="text-xs text-zinc-500 italic">Registro sem conteúdo.</p>
          )}

          {audios.length > 0 && (
            <div className="space-y-1.5">
              {audios.map((att, aIdx) => {
                const playKey = 'diary_entry_' + entry.id + '_' + aIdx;
                return (
                  <div
                    key={playKey}
                    className="p-2.5 rounded-xl bg-zinc-900/95 border border-zinc-800 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Mic className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                      <span className="text-[11px] font-bold text-zinc-200 truncate min-w-0 flex-1" title={att.title || ''}>
                        {att.title || 'Áudio do diário'}
                      </span>
                      <span className="text-[10px] text-zinc-400 tabular-nums shrink-0">
                        ({formatDurationMMSS ? formatDurationMMSS(att.durationSec) : ''})
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handlePlayDiaryAudio && handlePlayDiaryAudio(att, playKey)}
                      className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-[11px] font-bold text-emerald-300 shrink-0"
                    >
                      {playingRecId === playKey ? 'Pausar' : 'Ouvir'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {entry.photoDataUrl && (
            <button
              type="button"
              onClick={() => setDiaryPhotoViewerSrc && setDiaryPhotoViewerSrc(entry.photoDataUrl)}
              className="relative block w-full rounded-xl overflow-hidden border border-zinc-800"
            >
              <img
                src={entry.photoDataUrl}
                alt={entry.title || 'Fotografia do registro'}
                className="w-full max-h-80 object-cover"
              />
              <span className="absolute bottom-2 right-2 p-1 rounded-lg bg-black/60 text-zinc-200">
                <Camera className="w-3.5 h-3.5" />
              </span>
            </button>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 px-4 py-3 border-t border-zinc-800/80 bg-zinc-900/50 shrink-0">
          <button
            type="button"
            onClick={() => onDelete && onDelete(entry.id)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-900 hover:bg-rose-500/15 border border-zinc-800 text-[11px] font-bold text-zinc-400 hover:text-rose-300 transition"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Excluir
          </button>
          <button
            type="button"
            onClick={() => onEdit && onEdit(entry)}
            className="px-3.5 py-2 rounded-xl bg-amber-400 text-zinc-950 text-[11px] font-extrabold transition"
          >
            Editar
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
