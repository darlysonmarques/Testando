import { PickerInput, ThemedSelect } from '../Themed.jsx';
import { useBackClose } from '../BottomSheet.jsx';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Camera, Flag, Mic, Square, Trash2, X } from 'lucide-react';

const TITLE_MAX = 60;
const PHOTO_MAX_DIM = 920;

// Reduz a foto antes de guardar (mesma regra usada no formulário do diário).
const compressPhotoFile = (file, onDone) => {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const raw = typeof reader.result === 'string' ? reader.result : '';
    const img = new window.Image();
    img.onload = () => {
      try {
        let w = img.width || 800;
        let h = img.height || 600;
        if (w > PHOTO_MAX_DIM || h > PHOTO_MAX_DIM) {
          if (w >= h) {
            h = Math.round((h * PHOTO_MAX_DIM) / w);
            w = PHOTO_MAX_DIM;
          } else {
            w = Math.round((w * PHOTO_MAX_DIM) / h);
            h = PHOTO_MAX_DIM;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        onDone(canvas.toDataURL('image/jpeg', 0.76));
      } catch {
        onDone(raw);
      }
    };
    img.src = raw;
  };
  reader.readAsDataURL(file);
};

/** Formulário de edição dentro da tela do registro (equivalente à edição da nota). */
function DiaryEntryEditForm({
  entry,
  moods,
  maxText,
  recordings,
  getEntryAudioList,
  formatDurationMMSS,
  playingRecId,
  handlePlayDiaryAudio,
  isRecordingDiaryVoice,
  diaryRecordingSec,
  startDiaryVoiceRecording,
  stopDiaryVoiceRecording,
  onCancel,
  onSave
}) {
  const [dateKey, setDateKey] = useState(entry.dateKey || '');
  const [mood, setMood] = useState(entry.mood || 'focado');
  const [title, setTitle] = useState(String(entry.title || '').slice(0, TITLE_MAX));
  const [text, setText] = useState(String(entry.text || '').slice(0, maxText));
  const [isMilestone, setIsMilestone] = useState(Boolean(entry.isMilestone));
  const [photo, setPhoto] = useState(entry.photoDataUrl || '');
  const [audios, setAudios] = useState(() => (typeof getEntryAudioList === 'function' ? getEntryAudioList(entry) : []));
  const [pickerOpen, setPickerOpen] = useState(false);
  // true somente quando a gravação em andamento foi iniciada por este formulário
  const [recordingHere, setRecordingHere] = useState(false);
  const recordingHereRef = useRef(false);
  const stopRecRef = useRef(stopDiaryVoiceRecording);
  stopRecRef.current = stopDiaryVoiceRecording;

  // Se o formulário for fechado durante a gravação, finaliza (o áudio fica salvo na aba Áudio).
  useEffect(() => {
    return () => {
      if (recordingHereRef.current && typeof stopRecRef.current === 'function') stopRecRef.current();
    };
  }, []);

  const handleStartRec = async () => {
    if (typeof startDiaryVoiceRecording !== 'function' || recordingHereRef.current) return;
    recordingHereRef.current = true;
    setRecordingHere(true);
    const ok = await startDiaryVoiceRecording({
      title: title,
      onAttach: (item) => setAudios((prev) => [...prev, item])
    });
    if (!ok) {
      recordingHereRef.current = false;
      setRecordingHere(false);
    }
  };

  const handleStopRec = () => {
    recordingHereRef.current = false;
    setRecordingHere(false);
    if (typeof stopDiaryVoiceRecording === 'function') stopDiaryVoiceRecording();
  };

  const recordingElsewhere = Boolean(isRecordingDiaryVoice) && !recordingHere;

  const nearLimit = text.length >= maxText * 0.9;
  const availableRecs = (Array.isArray(recordings) ? recordings : []).filter(
    (r) => !audios.some((a) => a.sourceRecId === r.id)
  );

  const submit = (e) => {
    e.preventDefault();
    if (recordingHere) return; // aguarda parar a gravação
    onSave({
      dateKey,
      mood,
      title,
      text,
      isMilestone,
      photoDataUrl: photo,
      audioAttachments: audios
    });
  };

  return (
    <form onSubmit={submit} className="flex flex-col flex-1 min-h-0">
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <label className="bg-zinc-900 border border-zinc-800 rounded-xl px-2.5 py-1.5 block">
            <span className="text-[10px] font-bold text-zinc-400 block">Data</span>
            <PickerInput
              type="date"
              value={dateKey}
              onChange={(e) => setDateKey(e.target.value || entry.dateKey || '')}
              className="w-full bg-transparent text-xs font-bold text-zinc-100 tabular-nums focus:outline-none mt-0.5"
            />
          </label>
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl px-2.5 py-1.5">
            <span className="text-[10px] font-bold text-zinc-400 block">Estado</span>
            <ThemedSelect
              value={mood}
              onChange={(e) => setMood(e.target.value)}
              className="apx-select w-full bg-transparent text-xs font-bold text-zinc-100 focus:outline-none mt-0.5"
            >
              {(Array.isArray(moods) ? moods : []).map((m) => (
                <option key={m.id} value={m.id} className="bg-zinc-900 text-zinc-100">
                  {m.label}
                </option>
              ))}
            </ThemedSelect>
          </div>
        </div>

        <input
          type="text"
          maxLength={TITLE_MAX}
          value={title}
          onChange={(e) => setTitle(e.target.value.slice(0, TITLE_MAX))}
          placeholder="Título ou acontecimento do dia (opcional)"
          className="w-full bg-zinc-900 border border-zinc-800 focus:border-amber-400/50 rounded-2xl px-3.5 py-2.5 text-sm font-bold text-zinc-100 placeholder-zinc-500 focus:outline-none"
        />

        <div className="space-y-1">
          <textarea
            rows={10}
            maxLength={maxText}
            value={text}
            onChange={(e) => setText(e.target.value.slice(0, maxText))}
            placeholder="Escreva como foi seu dia, reflexões, conquistas ou lembranças..."
            className="w-full min-h-[220px] bg-zinc-900 border border-zinc-800 focus:border-amber-400/50 rounded-2xl px-3.5 py-3 text-xs text-zinc-200 leading-relaxed placeholder-zinc-500 focus:outline-none resize-none"
          />
          <p className={'text-right text-[10px] tabular-nums ' + (nearLimit ? 'text-amber-300' : 'text-zinc-500')}>
            {text.length.toLocaleString('pt-BR')}/{maxText.toLocaleString('pt-BR')}
          </p>
        </div>

        {photo && (
          <div className="relative rounded-2xl overflow-hidden border border-zinc-800 bg-zinc-900">
            <img src={photo} alt="Prévia da foto" className="w-full max-h-52 object-cover" />
            <button
              type="button"
              onClick={() => setPhoto('')}
              title="Remover foto"
              className="absolute top-2 right-2 p-1.5 rounded-xl bg-black/75 text-zinc-200 hover:text-rose-300 border border-zinc-700"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {audios.length > 0 && (
          <div className="space-y-1.5">
            {audios.map((att, aIdx) => {
              const playKey = 'diary_edit_audio_' + entry.id + '_' + (att.id || aIdx);
              return (
                <div
                  key={playKey}
                  className="p-2.5 rounded-xl bg-zinc-900 border border-emerald-500/35 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0 flex-1">
                    <span className="text-xs font-bold text-zinc-100 block apx-wrap">
                      {att.title || 'Áudio anexado'}
                    </span>
                    <span className="text-[10px] text-emerald-300 tabular-nums">
                      Duração: {formatDurationMMSS ? formatDurationMMSS(att.durationSec) : ''}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handlePlayDiaryAudio && handlePlayDiaryAudio(att, playKey)}
                      className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-[11px] font-bold text-emerald-300"
                    >
                      {playingRecId === playKey ? 'Pausar' : 'Ouvir'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setAudios((prev) => prev.filter((_, idx) => idx !== aIdx))}
                      title="Remover áudio"
                      className="p-1 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-rose-300"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="grid grid-cols-2 gap-2">
          <label className="w-full px-2.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-bold text-zinc-200 flex items-center justify-center gap-1.5 cursor-pointer">
            <Camera className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span className="apx-wrap">{photo ? 'Trocar foto' : 'Adicionar foto'}</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files && e.target.files[0];
                if (f) compressPhotoFile(f, setPhoto);
                e.target.value = '';
              }}
            />
          </label>
          <button
            type="button"
            onClick={() => setIsMilestone((v) => !v)}
            aria-pressed={isMilestone}
            className={
              'w-full px-2.5 py-2 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1.5 transition ' +
              (isMilestone
                ? 'bg-amber-500/20 border-amber-500/45 text-amber-300'
                : 'bg-zinc-900 border-zinc-800 text-zinc-300')
            }
          >
            <Flag className="w-3.5 h-3.5 shrink-0" />
            <span className="apx-wrap">Importante</span>
          </button>
        </div>

        {recordingHere ? (
          <button
            type="button"
            onClick={handleStopRec}
            className="w-full px-2.5 py-2 rounded-xl bg-rose-500/20 border border-rose-500/45 text-[11px] font-extrabold text-rose-300 flex items-center justify-center gap-1.5 tabular-nums transition"
          >
            <Square className="w-3 h-3 fill-current shrink-0" />
            <span className="apx-wrap">
              Parar ({formatDurationMMSS ? formatDurationMMSS(diaryRecordingSec) : diaryRecordingSec})
            </span>
          </button>
        ) : (
          <button
            type="button"
            onClick={handleStartRec}
            disabled={recordingElsewhere}
            className={
              'w-full px-2.5 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-[11px] font-bold flex items-center justify-center gap-1.5 transition ' +
              (recordingElsewhere ? 'opacity-50 text-zinc-500' : 'hover:bg-zinc-800 text-zinc-200')
            }
          >
            <Mic className="w-3.5 h-3.5 text-rose-400 shrink-0" />
            <span className="apx-wrap">Gravar áudio</span>
          </button>
        )}

        {availableRecs.length > 0 && (
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => setPickerOpen((v) => !v)}
              className="w-full px-2.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-bold text-zinc-200 flex items-center justify-center gap-1.5"
            >
              <Mic className="w-3.5 h-3.5 text-rose-400 shrink-0" />
              <span className="apx-wrap">{pickerOpen ? 'Fechar áudios salvos' : 'Anexar áudio salvo'}</span>
            </button>
            {pickerOpen && (
              <div className="max-h-40 overflow-y-auto space-y-1 p-2 rounded-xl bg-zinc-900 border border-zinc-800">
                {availableRecs.map((rec) => (
                  <button
                    key={'edit_pick_' + rec.id}
                    type="button"
                    onClick={() => {
                      setAudios((prev) => [
                        ...prev,
                        {
                          id: 'da_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8),
                          title: rec.title || 'Gravação de voz',
                          durationSec: Math.max(1, Number(rec.durationSec || 1)),
                          audioDataUrl: rec.audioDataUrl || '',
                          filePath: rec.filePath || '',
                          sourceRecId: rec.id
                        }
                      ]);
                      setPickerOpen(false);
                    }}
                    className="w-full p-2 rounded-lg border border-zinc-800 bg-zinc-950/90 hover:bg-zinc-950 text-left flex items-center justify-between gap-2"
                  >
                    <span className="text-[11px] font-bold text-zinc-200 apx-wrap min-w-0 flex-1">
                      {rec.title || 'Gravação de voz'}
                    </span>
                    <span className="text-[10px] text-zinc-400 tabular-nums shrink-0">
                      {formatDurationMMSS ? formatDurationMMSS(rec.durationSec) : ''}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="flex items-center justify-end gap-2 px-4 py-3 border-t border-zinc-800/80 bg-zinc-900/50 shrink-0">
        <button
          type="button"
          onClick={onCancel}
          className="px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-bold text-zinc-300"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={recordingHere}
          className="px-4 py-2 rounded-xl bg-amber-400 text-zinc-950 text-xs font-extrabold disabled:opacity-50"
        >
          Salvar
        </button>
      </div>
    </form>
  );
}

/**
 * Tela de leitura/edição de um registro do Diário (equivalente ao NoteDetailModal das Notas).
 * O card na lista fica resumido; ao tocar nele esta tela mostra o registro completo.
 */
export default function DiaryEntryDetailModal({
  entry,
  dateLabel,
  editing,
  moods,
  maxText,
  recordings,
  playingRecId,
  getEntryAudioList,
  formatDurationMMSS,
  handlePlayDiaryAudio,
  isRecordingDiaryVoice,
  diaryRecordingSec,
  startDiaryVoiceRecording,
  stopDiaryVoiceRecording,
  setDiaryPhotoViewerSrc,
  onClose,
  onStartEdit,
  onCancelEdit,
  onSave,
  onDelete,
  onTogglePin
}) {
  useBackClose(Boolean(entry), editing ? onCancelEdit : onClose);
  if (!entry || typeof document === 'undefined') return null;

  const audios = typeof getEntryAudioList === 'function' ? getEntryAudioList(entry) : [];
  const bg = 'bg-fundo-oled';

  return createPortal(
    <div data-portal className={'fixed inset-0 z-50 flex flex-col transition-colors ' + bg}>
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
              <span className="px-2 py-0.5 rounded-full bg-zinc-900 border border-zinc-800 text-[10px] font-semibold text-zinc-300 capitalize apx-wrap">
                {entry.mood}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {!editing && (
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
            )}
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

        {editing ? (
          <DiaryEntryEditForm
            key={entry.id}
            entry={entry}
            moods={moods}
            maxText={maxText}
            recordings={recordings}
            getEntryAudioList={getEntryAudioList}
            formatDurationMMSS={formatDurationMMSS}
            playingRecId={playingRecId}
            handlePlayDiaryAudio={handlePlayDiaryAudio}
            isRecordingDiaryVoice={isRecordingDiaryVoice}
            diaryRecordingSec={diaryRecordingSec}
            startDiaryVoiceRecording={startDiaryVoiceRecording}
            stopDiaryVoiceRecording={stopDiaryVoiceRecording}
            onCancel={onCancelEdit}
            onSave={(patch) => onSave && onSave(entry.id, patch)}
          />
        ) : (
          <>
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
                          <span
                            className="text-[11px] font-bold text-zinc-200 apx-wrap min-w-0 flex-1"
                            title={att.title || ''}
                          >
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
                onClick={() => onStartEdit && onStartEdit(entry)}
                className="px-3.5 py-2 rounded-xl bg-amber-400 text-zinc-950 text-[11px] font-extrabold transition"
              >
                Editar
              </button>
            </div>
          </>
        )}
      </div>
    </div>,
    document.body
  );
}
