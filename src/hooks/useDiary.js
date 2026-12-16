import { useState, useRef } from 'react';
import { getTodayKey } from '../utils/dates.js';
import { Capacitor } from '@capacitor/core';
import { getEntryAudioList, isNativeAndroid } from '../utils/device.js';
import { NativeAlarm } from '../native.js';
import { randSuffix } from '../ids.js';
import { flashAndScroll } from '../utils/flash.js';
import { formatDurationSummary } from '../utils/formatters.js';
import { DIARY_TEXT_MAX, DIARY_TITLE_MAX } from '../utils/diaryLimits.js';

/**
 * Diário: entradas, humor, fotos, áudios, gravação de voz do diário e envio de treino ao diário.
 */
export function useDiary({ activeAudioRecId, audioPlayerRef, ensureAudioPlayerBound, isRecordingVoice, playingRecId, setActiveAudioRecId, setActiveTab, setAudioCurrentSec, setAudioDurationSec, setPendingScrollTarget, setPlayingRecId, setState, setTasksSectionMode, setTodaySubTab, setWorkoutCelebration, state, triggerToast }) {
  const [showDiaryPanel, setShowDiaryPanel] = useState(false);
  const [diarySubTab, setDiarySubTab] = useState('today'); // 'today' | 'milestones' | 'timeline' | 'retrospective'
  const [diaryRetroPeriod, setDiaryRetroPeriod] = useState('7d'); // '7d' | '30d' | 'month'
  const [diaryDateDraft, setDiaryDateDraft] = useState(() => getTodayKey());
  const [diaryTitleDraft, setDiaryTitleDraft] = useState('');
  const [diaryTextDraft, setDiaryTextDraft] = useState('');
  const [diaryMoodDraft, setDiaryMoodDraft] = useState('focado');
  const [diaryMilestoneDraft, setDiaryMilestoneDraft] = useState(false);
  const [diaryPhotoDraft, setDiaryPhotoDraft] = useState('');
  const [diaryAudioDrafts, setDiaryAudioDrafts] = useState([]); // [{ id, title, durationSec, audioDataUrl, filePath, sourceRecId }]
  const [diaryAudioPickerOpen, setDiaryAudioPickerOpen] = useState(false);
  const [isRecordingDiaryVoice, setIsRecordingDiaryVoice] = useState(false);
  const [diaryRecordingSec, setDiaryRecordingSec] = useState(0);
  const diaryVoiceRecorderRef = useRef(null);
  const diaryVoiceChunksRef = useRef([]);
  const diaryVoiceTimerRef = useRef(null);
  // Destino da gravação: formulário de novo registro (padrão) ou formulário de edição (callback).
  const diaryVoiceTargetRef = useRef(null);
  const [editingDiaryId, setEditingDiaryId] = useState(null);
  const [diaryPhotoViewerSrc, setDiaryPhotoViewerSrc] = useState('');



  const handleDiaryPhotoSelect = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new window.Image();
      img.onload = () => {
        try {
          const maxDim = 920;
          let w = img.width || 800;
          let h = img.height || 600;
          if (w > maxDim || h > maxDim) {
            if (w >= h) {
              h = Math.round((h * maxDim) / w);
              w = maxDim;
            } else {
              w = Math.round((w * maxDim) / h);
              h = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx2d = canvas.getContext('2d');
          ctx2d.drawImage(img, 0, 0, w, h);
          const compressed = canvas.toDataURL('image/jpeg', 0.76);
          setDiaryPhotoDraft(compressed);
        } catch {
          setDiaryPhotoDraft(typeof reader.result === 'string' ? reader.result : '');
        }
      };
      img.src = typeof reader.result === 'string' ? reader.result : '';
    };
    reader.readAsDataURL(file);
  };

  const handlePlayDiaryAudio = (audioObj, playerKey) => {
    if (!audioObj) return;
    if (playingRecId === playerKey) {
      if (audioPlayerRef.current) {
        audioPlayerRef.current.pause();
      }
      setPlayingRecId(null);
      return;
    }
    const srcUrl = audioObj.audioDataUrl || (audioObj.filePath ? Capacitor.convertFileSrc(audioObj.filePath) : '');
    if (!srcUrl) {
      triggerToast('Áudio indisponível');
      return;
    }
    const fallbackDur = Math.max(1, Number(audioObj.durationSec || 1));
    const player = ensureAudioPlayerBound(fallbackDur);
    if (activeAudioRecId !== playerKey) {
      player.src = srcUrl;
      setActiveAudioRecId(playerKey);
      setAudioCurrentSec(0);
      setAudioDurationSec(fallbackDur);
    }
    player
      .play()
      .then(() => {
        setPlayingRecId(playerKey);
      })
      .catch(() => {
        triggerToast('Não foi possível reproduzir o áudio');
      });
  };

  const attachDiaryAudio = (item) => {
    const target = diaryVoiceTargetRef.current;
    if (target && typeof target.onAttach === 'function') {
      target.onAttach(item);
      return;
    }
    setDiaryAudioDrafts((prev) => [...(Array.isArray(prev) ? prev : []), item]);
  };

  const getDiaryVoiceTitle = () => {
    const target = diaryVoiceTargetRef.current;
    if (target && typeof target.title === 'string') return target.title.trim();
    return (diaryTitleDraft || '').trim();
  };

  // opts opcional: { onAttach(item), title } para gravar direto no formulário de edição.
  const startDiaryVoiceRecording = async (opts) => {
    if (isRecordingDiaryVoice || isRecordingVoice) return false;
    diaryVoiceTargetRef.current =
      opts && typeof opts === 'object' && typeof opts.onAttach === 'function' ? opts : null;
    try {
      if (isNativeAndroid() && typeof NativeAlarm.startBackgroundRecording === 'function') {
        await NativeAlarm.startBackgroundRecording({
          title: getDiaryVoiceTitle() || 'Áudio do diário',
          area: 'pessoal'
        });
        setDiaryRecordingSec(0);
        setIsRecordingDiaryVoice(true);
        if (diaryVoiceTimerRef.current) clearInterval(diaryVoiceTimerRef.current);
        diaryVoiceTimerRef.current = setInterval(() => {
          setDiaryRecordingSec((prev) => prev + 1);
        }, 1000);
        return true;
      }
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        triggerToast('Microfone não disponível neste ambiente');
        return false;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      diaryVoiceChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) diaryVoiceChunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(diaryVoiceChunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = () => {
          const nowTs = Date.now();
          const dur = Math.max(1, diaryRecordingSec);
          const autoTitle =
            getDiaryVoiceTitle() ||
            `Áudio ${new Date(nowTs).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
          const dataUrl = typeof reader.result === 'string' ? reader.result : '';
          const recId = 'rec_' + nowTs + '_' + randSuffix(6);
          setState((prev) => ({
            ...prev,
            recordings: [
              {
                id: recId,
                title: autoTitle,
                area: 'pessoal',
                durationSec: dur,
                audioDataUrl: dataUrl,
                source: 'diary',
                createdAt: nowTs
              },
              ...(Array.isArray(prev.recordings) ? prev.recordings : [])
            ]
          }));
          attachDiaryAudio({
            id: 'da_' + nowTs + '_' + randSuffix(6),
            title: autoTitle,
            durationSec: dur,
            audioDataUrl: dataUrl,
            filePath: '',
            sourceRecId: recId
          });
          setDiaryRecordingSec(0);
          triggerToast('Áudio gravado e anexado ao registro');
        };
        reader.readAsDataURL(blob);
        stream.getTracks().forEach((tr) => tr.stop());
      };
      recorder.start();
      diaryVoiceRecorderRef.current = recorder;
      setDiaryRecordingSec(0);
      setIsRecordingDiaryVoice(true);
      if (diaryVoiceTimerRef.current) clearInterval(diaryVoiceTimerRef.current);
      diaryVoiceTimerRef.current = setInterval(() => {
        setDiaryRecordingSec((prev) => prev + 1);
      }, 1000);
      return true;
    } catch {
      setIsRecordingDiaryVoice(false);
      setDiaryRecordingSec(0);
      triggerToast('Permita o uso do microfone para gravar');
      return false;
    }
  };

  const stopDiaryVoiceRecording = async () => {
    if (!isRecordingDiaryVoice) return;
    if (diaryVoiceTimerRef.current) {
      clearInterval(diaryVoiceTimerRef.current);
      diaryVoiceTimerRef.current = null;
    }
    if (isNativeAndroid() && typeof NativeAlarm.stopBackgroundRecording === 'function') {
      try {
        const res = await NativeAlarm.stopBackgroundRecording();
        const nowTs = Date.now();
        const autoTitle =
          getDiaryVoiceTitle() ||
          `Áudio ${new Date(nowTs).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
        const dur = Math.max(1, Number(res?.durationSec || diaryRecordingSec || 1));
        const fPath = res?.filePath || '';
        const recId = 'rec_' + nowTs + '_' + randSuffix(6);
        setState((prev) => ({
          ...prev,
          recordings: [
            {
              id: recId,
              title: autoTitle,
              area: 'pessoal',
              durationSec: dur,
              filePath: fPath,
              source: 'diary',
              createdAt: nowTs
            },
            ...(Array.isArray(prev.recordings) ? prev.recordings : [])
          ]
        }));
        attachDiaryAudio({
          id: 'da_' + nowTs + '_' + randSuffix(6),
          title: autoTitle,
          durationSec: dur,
          audioDataUrl: '',
          filePath: fPath,
          sourceRecId: recId
        });
        triggerToast('Áudio gravado e anexado ao registro');
      } catch {
        triggerToast('Erro ao finalizar gravação');
      }
      setIsRecordingDiaryVoice(false);
      setDiaryRecordingSec(0);
      return;
    }
    if (diaryVoiceRecorderRef.current && diaryVoiceRecorderRef.current.state !== 'inactive') {
      diaryVoiceRecorderRef.current.stop();
    }
    setIsRecordingDiaryVoice(false);
  };

  const handleSendRecordingToDiary = (rec) => {
    if (!rec) return;
    const nowTs = Date.now();
    const recDateKey = rec.createdAt ? getTodayKey(new Date(rec.createdAt)) : getTodayKey();
    const audioPayload = {
      id: 'da_' + nowTs + '_' + randSuffix(6),
      title: rec.title || 'Gravação de voz',
      durationSec: Math.max(1, Number(rec.durationSec || 1)),
      audioDataUrl: rec.audioDataUrl || '',
      filePath: rec.filePath || '',
      sourceRecId: rec.id
    };
    setEditingDiaryId(null);
    setDiaryDateDraft(recDateKey);
    setDiaryTitleDraft(String(rec.title || 'Registro em áudio').slice(0, 60));
    setDiaryTextDraft('');
    setDiaryMoodDraft('focado');
    setDiaryMilestoneDraft(false);
    setDiaryPhotoDraft('');
    setDiaryAudioDrafts([audioPayload]);
    setDiaryAudioPickerOpen(false);
    setActiveTab('today');
    setTodaySubTab('tasks');
    setTasksSectionMode('notes');
    setDiarySubTab('today');
    setShowDiaryPanel(true);
    triggerToast('Áudio carregado no formulário do diário');
  };

  const handleSaveDiaryEntry = () => {
    const cleanText = diaryTextDraft.trim().slice(0, DIARY_TEXT_MAX);
    const cleanTitle = diaryTitleDraft.trim().slice(0, 60);
    const attachedAudios = Array.isArray(diaryAudioDrafts) ? diaryAudioDrafts : [];
    if (!cleanText && !cleanTitle && !diaryPhotoDraft && attachedAudios.length === 0) {
      triggerToast('Escreva um registro, anexe uma foto ou grave um áudio');
      return;
    }
    const targetDate = diaryDateDraft || getTodayKey();
    const nowTs = Date.now();
    const newEntryId = 'diary_' + nowTs + '_' + randSuffix(6);
    setState((prev) => {
      const list = Array.isArray(prev.diaryEntries) ? prev.diaryEntries : [];
      if (editingDiaryId) {
        return {
          ...prev,
          diaryEntries: list.map((it) =>
            it.id === editingDiaryId
              ? {
                  ...it,
                  dateKey: targetDate,
                  title: cleanTitle,
                  text: cleanText,
                  mood: diaryMoodDraft || 'focado',
                  isMilestone: Boolean(diaryMilestoneDraft),
                  photoDataUrl: diaryPhotoDraft || '',
                  audioAttachments: attachedAudios,
                  audioAttachment: attachedAudios[0] || null,
                  updatedAt: nowTs
                }
              : it
          )
        };
      }
      const created = {
        id: newEntryId,
        dateKey: targetDate,
        title: cleanTitle || (attachedAudios[0] ? String(attachedAudios[0].title || 'Registro em áudio').slice(0, 60) : ''),
        text: cleanText,
        mood: diaryMoodDraft || 'focado',
        isMilestone: Boolean(diaryMilestoneDraft),
        photoDataUrl: diaryPhotoDraft || '',
        audioAttachments: attachedAudios,
        audioAttachment: attachedAudios[0] || null,
        createdAt: nowTs,
        updatedAt: nowTs
      };
      return {
        ...prev,
        diaryEntries: [created, ...list].slice(0, 300)
      };
    });
    setEditingDiaryId(null);
    setDiaryTitleDraft('');
    setDiaryTextDraft('');
    setDiaryMilestoneDraft(false);
    setDiaryPhotoDraft('');
    setDiaryAudioDrafts([]);
    setDiaryAudioPickerOpen(false);
    setDiaryDateDraft(getTodayKey());
    // Feedback: o registro fica logo abaixo do formulário; rola até ele e destaca.
    flashAndScroll('item-diary-' + (editingDiaryId || newEntryId), { delayMs: 260 });
    triggerToast(diaryMilestoneDraft ? 'Marco importante salvo no diário!' : 'Registro salvo no diário');
  };

  const handleEditDiaryEntry = (entry) => {
    if (!entry) return;
    setEditingDiaryId(entry.id);
    setDiaryDateDraft(entry.dateKey || getTodayKey());
    setDiaryTitleDraft(String(entry.title || '').slice(0, 60));
    setDiaryTextDraft(String(entry.text || '').slice(0, DIARY_TEXT_MAX));
    setDiaryMoodDraft(entry.mood || 'focado');
    setDiaryMilestoneDraft(Boolean(entry.isMilestone));
    setDiaryPhotoDraft(entry.photoDataUrl || '');
    setDiaryAudioDrafts(getEntryAudioList(entry));
    setDiaryAudioPickerOpen(false);
    setActiveTab('today');
    setTodaySubTab('tasks');
    setTasksSectionMode('notes');
    setDiarySubTab('today');
    setShowDiaryPanel(true);
    // Leva a tela até o início do formulário de edição.
    setPendingScrollTarget({ target: 'diary-form', fallback: 'section-diary', ts: Date.now() });
  };

  // Salva a edição feita dentro da tela do registro (sem passar pelo formulário de cima).
  const handleUpdateDiaryEntry = (entryId, patch) => {
    const data = patch || {};
    const cleanText = String(data.text || '').trim().slice(0, DIARY_TEXT_MAX);
    const cleanTitle = String(data.title || '').trim().slice(0, DIARY_TITLE_MAX);
    const audios = Array.isArray(data.audioAttachments) ? data.audioAttachments : [];
    const photo = data.photoDataUrl || '';
    if (!cleanText && !cleanTitle && !photo && audios.length === 0) {
      triggerToast('Escreva um registro, anexe uma foto ou grave um áudio');
      return false;
    }
    const nowTs = Date.now();
    setState((prev) => ({
      ...prev,
      diaryEntries: (Array.isArray(prev.diaryEntries) ? prev.diaryEntries : []).map((it) =>
        it.id === entryId
          ? {
              ...it,
              dateKey: data.dateKey || it.dateKey,
              title: cleanTitle,
              text: cleanText,
              mood: data.mood || it.mood || 'focado',
              isMilestone: Boolean(data.isMilestone),
              photoDataUrl: photo,
              audioAttachments: audios,
              audioAttachment: audios[0] || null,
              updatedAt: nowTs
            }
          : it
      )
    }));
    triggerToast('Registro atualizado');
    return true;
  };

  const handleTogglePinDiaryEntry = (entryId) => {
    setState((prev) => ({
      ...prev,
      diaryEntries: (Array.isArray(prev.diaryEntries) ? prev.diaryEntries : []).map((it) =>
        it.id === entryId ? { ...it, pinned: !it.pinned } : it
      )
    }));
  };

  const handleDeleteDiaryEntry = (id) => {
    const diaryList = Array.isArray(state.diaryEntries) ? state.diaryEntries : [];
    const removedIdx = diaryList.findIndex((it) => it.id === id);
    const removedEntry = removedIdx >= 0 ? diaryList[removedIdx] : null;
    setState((prev) => ({
      ...prev,
      diaryEntries: (Array.isArray(prev.diaryEntries) ? prev.diaryEntries : []).filter((it) => it.id !== id)
    }));
    if (editingDiaryId === id) {
      setEditingDiaryId(null);
      setDiaryTitleDraft('');
      setDiaryTextDraft('');
      setDiaryMilestoneDraft(false);
      setDiaryPhotoDraft('');
      setDiaryAudioDrafts([]);
      setDiaryAudioPickerOpen(false);
    }
    if (!removedEntry) {
      triggerToast('Registro removido do diário');
      return;
    }
    triggerToast('Registro removido do diário', {
      action: {
        label: 'Desfazer',
        onClick: () => {
          setState((prev) => {
            const cur = Array.isArray(prev.diaryEntries) ? prev.diaryEntries : [];
            if (cur.some((it) => it.id === removedEntry.id)) return prev;
            const next = [...cur];
            next.splice(Math.min(removedIdx, next.length), 0, removedEntry);
            return { ...prev, diaryEntries: next.slice(0, 300) };
          });
        }
      }
    });
  };

  const handleSendWorkoutToDiary = (celebration) => {
    if (!celebration) return;
    const todayK = getTodayKey();
    const title = String(celebration.routineName || 'Treino concluído').slice(0, 60);
    const durTxt = formatDurationSummary(celebration.elapsedSeconds || 0);
    const volTxt = `${celebration.totalVolumeKg || 0} kg`;
    const prTxt = celebration.prsCount > 0 ? ` • ${celebration.prsCount} PR(s)` : '';
    const exLines = (Array.isArray(celebration.exerciseSummaries) ? celebration.exerciseSummaries : [])
      .slice(0, 8)
      .map((ex) => `- ${ex.setsCount}x ${ex.name} (${ex.bestSetLabel}${ex.isPR ? ' • PR' : ''})`)
      .join('\n');
    const summaryText = `Treino #${celebration.workoutNumber || 1} • ${durTxt} • Volume: ${volTxt}${prTxt}${exLines ? '\n\n' + exLines : ''}`.slice(0, 2000);

    setEditingDiaryId(null);
    setDiaryDateDraft(todayK);
    setDiaryTitleDraft(title);
    setDiaryTextDraft(summaryText);
    setDiaryMoodDraft('focado');
    setDiaryMilestoneDraft(Boolean(celebration.prsCount > 0));
    setDiaryPhotoDraft('');
    setDiaryAudioDrafts([]);
    setDiaryAudioPickerOpen(false);
    setWorkoutCelebration(null);
    setActiveTab('today');
    setTodaySubTab('tasks');
    setTasksSectionMode('notes');
    setDiarySubTab('today');
    setShowDiaryPanel(true);
    setPendingScrollTarget({ target: 'section-diary', ts: Date.now() });
    triggerToast('Resumo do treino carregado no diário');
  };

  return {
    showDiaryPanel,
    setShowDiaryPanel,
    diarySubTab,
    setDiarySubTab,
    diaryRetroPeriod,
    setDiaryRetroPeriod,
    diaryDateDraft,
    setDiaryDateDraft,
    diaryTitleDraft,
    setDiaryTitleDraft,
    diaryTextDraft,
    setDiaryTextDraft,
    diaryMoodDraft,
    setDiaryMoodDraft,
    diaryMilestoneDraft,
    setDiaryMilestoneDraft,
    diaryPhotoDraft,
    setDiaryPhotoDraft,
    diaryAudioDrafts,
    setDiaryAudioDrafts,
    diaryAudioPickerOpen,
    setDiaryAudioPickerOpen,
    isRecordingDiaryVoice,
    diaryRecordingSec,
    editingDiaryId,
    setEditingDiaryId,
    diaryPhotoViewerSrc,
    setDiaryPhotoViewerSrc,
    handleDiaryPhotoSelect,
    handlePlayDiaryAudio,
    startDiaryVoiceRecording,
    stopDiaryVoiceRecording,
    handleSendRecordingToDiary,
    handleSaveDiaryEntry,
    handleEditDiaryEntry,
    handleDeleteDiaryEntry,
    handleTogglePinDiaryEntry,
    handleUpdateDiaryEntry,
    handleSendWorkoutToDiary
  };
}
