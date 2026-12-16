import { useState, useEffect, useRef } from 'react';
import { randSuffix } from '../ids.js';
import { flashAndScroll } from '../utils/flash.js';
import { getTodayKey } from '../utils/dates.js';
import { TODO_AREAS } from '../utils/todoHelpers.js';
import { isNativeAndroid } from '../utils/device.js';
import { NativeAlarm } from '../native.js';
import { logSoft } from '../log.js';
import { Capacitor } from '@capacitor/core';
import { formatDurationMMSS } from '../utils/formatters.js';

/**
 * Notas e gravações de voz: criar, editar, fixar, reproduzir, compartilhar e converter em tarefa ou nota.
 */
export function useNotes({ setState, state, triggerToast }) {
  const [tasksSectionMode, setTasksSectionMode] = useState('tasks'); // 'tasks' | 'notes'
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [noteArea, setNoteArea] = useState('estudos');
  const [noteSearchQuery, setNoteSearchQuery] = useState('');
  const [noteAreaFilter, setNoteAreaFilter] = useState('all');
  const [activeNoteId, setActiveNoteId] = useState(null);
  const [editingNoteId, setEditingNoteId] = useState(null);
  const [editNoteTitle, setEditNoteTitle] = useState('');
  const [editNoteContent, setEditNoteContent] = useState('');
  const [editNoteArea, setEditNoteArea] = useState('estudos');
  const [recTitle, setRecTitle] = useState('');
  const [recArea, setRecArea] = useState('estudos');
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [isPausedVoice, setIsPausedVoice] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [playingRecId, setPlayingRecId] = useState(null);
  const [activeAudioRecId, setActiveAudioRecId] = useState(null);
  const [audioCurrentSec, setAudioCurrentSec] = useState(0);
  const [audioDurationSec, setAudioDurationSec] = useState(0);
  const [editingRecId, setEditingRecId] = useState(null);
  const [editingRecTitleText, setEditingRecTitleText] = useState('');
  const [playbackRate, setPlaybackRate] = useState(1);
  const [recSearchQuery, setRecSearchQuery] = useState('');
  const [recAreaFilter, setRecAreaFilter] = useState('all');
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const audioPlayerRef = useRef(null);

  const [showNewNoteCard, setShowNewNoteCard] = useState(false);



  const handleAddNote = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const cleanContent = (noteContent || '').trim();
    const cleanTitle = (noteTitle || '').trim();
    if (!cleanContent && !cleanTitle) {
      triggerToast('Escreva algo na nota');
      return;
    }
    const nowTs = Date.now();
    const newNote = {
      id: 'note_' + nowTs + '_' + randSuffix(6),
      title: cleanTitle || cleanContent.slice(0, 42),
      content: cleanContent,
      area: noteArea,
      pinned: false,
      createdAt: nowTs,
      updatedAt: nowTs
    };
    setState((prev) => ({
      ...prev,
      notes: [newNote, ...(Array.isArray(prev.notes) ? prev.notes : [])]
    }));
    setNoteTitle('');
    setNoteContent('');
    // Feedback: fecha o Sheet, garante que a nota apareça (limpa busca/filtro) e a destaca na lista.
    setShowNewNoteCard(false);
    setNoteSearchQuery('');
    setNoteAreaFilter('all');
    flashAndScroll('item-note-' + newNote.id, { delayMs: 260 });
    triggerToast('Nota criada');
  };

  const handleTogglePinNote = (noteId) => {
    setState((prev) => ({
      ...prev,
      notes: (Array.isArray(prev.notes) ? prev.notes : []).map((n) =>
        n.id === noteId ? { ...n, pinned: !n.pinned, updatedAt: Date.now() } : n
      )
    }));
  };

  const handleTogglePinRecording = (recId) => {
    setState((prev) => ({
      ...prev,
      recordings: (Array.isArray(prev.recordings) ? prev.recordings : []).map((r) =>
        r.id === recId ? { ...r, pinned: !r.pinned } : r
      )
    }));
  };

  const startEditingNote = (n) => {
    if (!n) return;
    setEditingNoteId(n.id);
    setEditNoteTitle(n.title || '');
    setEditNoteContent(n.content || '');
    setEditNoteArea(n.area || 'estudos');
  };

  const handleSaveEditedNote = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!editingNoteId) return;
    const cleanContent = (editNoteContent || '').trim();
    const cleanTitle = (editNoteTitle || '').trim();
    if (!cleanContent && !cleanTitle) {
      triggerToast('A nota não pode ficar vazia');
      return;
    }
    setState((prev) => ({
      ...prev,
      notes: (Array.isArray(prev.notes) ? prev.notes : []).map((n) =>
        n.id === editingNoteId
          ? {
              ...n,
              title: cleanTitle || cleanContent.slice(0, 42),
              content: cleanContent,
              area: editNoteArea,
              updatedAt: Date.now()
            }
          : n
      )
    }));
    setEditingNoteId(null);
  };

  const handleDeleteNote = (noteId) => {
    const noteList = Array.isArray(state.notes) ? state.notes : [];
    const removedIdx = noteList.findIndex((n) => n.id === noteId);
    const removedNote = removedIdx >= 0 ? noteList[removedIdx] : null;
    setState((prev) => ({
      ...prev,
      notes: (Array.isArray(prev.notes) ? prev.notes : []).filter((n) => n.id !== noteId)
    }));
    if (activeNoteId === noteId) setActiveNoteId(null);
    if (editingNoteId === noteId) setEditingNoteId(null);
    if (!removedNote) {
      triggerToast('Nota excluída');
      return;
    }
    triggerToast('Nota excluída', {
      action: {
        label: 'Desfazer',
        onClick: () => {
          setState((prev) => {
            const cur = Array.isArray(prev.notes) ? prev.notes : [];
            if (cur.some((n) => n.id === removedNote.id)) return prev;
            const next = [...cur];
            next.splice(Math.min(removedIdx, next.length), 0, removedNote);
            return { ...prev, notes: next };
          });
        }
      }
    });
  };

  const handleConvertNoteToTodo = (noteItem) => {
    if (!noteItem) return;
    const titleText = (noteItem.title || noteItem.content || 'Nova tarefa').trim().slice(0, 90);
    const todayKey = getTodayKey();
    const newTodo = {
      id: 'todo_' + Date.now() + '_' + randSuffix(6),
      title: titleText,
      area: TODO_AREAS.some((a) => a.id === noteItem.area) ? noteItem.area : 'pessoal',
      priority: 'medium',
      dueDate: todayKey,
      dueTime: '',
      alarmEnabled: false,
      myDay: true,
      repeat: 'none',
      completed: false,
      completedDate: '',
      subtasks: [],
      createdAt: Date.now()
    };
    setState((prev) => ({
      ...prev,
      todos: [newTodo, ...(Array.isArray(prev.todos) ? prev.todos : [])]
    }));
    setTasksSectionMode('tasks');
  };

  const syncNativeRecordingState = async () => {
    if (!isNativeAndroid()) return;
    try {
      if (typeof NativeAlarm.consumeRecoveredRecording === 'function') {
        const recInfo = await NativeAlarm.consumeRecoveredRecording();
        if (recInfo && recInfo.recovered && recInfo.filePath) {
          const recId = 'rec_recovered_' + String(recInfo.savedAt || Date.now());
          setState((prev) => {
            const list = Array.isArray(prev.recordings) ? prev.recordings : [];
            if (list.some((item) => item.filePath === recInfo.filePath)) {
              return prev;
            }
            const recoveredItem = {
              id: recId,
              title: recInfo.title || 'Gravação de voz',
              area: TODO_AREAS.some((a) => a.id === recInfo.area) ? recInfo.area : 'pessoal',
              durationSec: Number(recInfo.durationSec || 1),
              filePath: recInfo.filePath,
              createdAt: Number(recInfo.savedAt || Date.now())
            };
            return {
              ...prev,
              recordings: [recoveredItem, ...list]
            };
          });
        }
      }
      if (typeof NativeAlarm.getRecordingState === 'function') {
        const st = await NativeAlarm.getRecordingState();
        if (st && st.isRecording) {
          setIsRecordingVoice(true);
          setIsPausedVoice(Boolean(st.isPaused));
          setRecordingSeconds(Number(st.elapsedSec || 0));
        } else {
          setIsRecordingVoice(false);
          setIsPausedVoice(false);
        }
      }
    } catch (e) { logSoft('recording-state', e); }
  };

  useEffect(() => {
    syncNativeRecordingState();
    const onVisSync = () => {
      if (document.visibilityState === 'visible') {
        syncNativeRecordingState();
      }
    };
    document.addEventListener('visibilitychange', onVisSync);
    return () => document.removeEventListener('visibilitychange', onVisSync);
  }, []);

  useEffect(() => {
    if (!isRecordingVoice || isPausedVoice) return;
    const id = setInterval(() => {
      setRecordingSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [isRecordingVoice, isPausedVoice]);

  const voiceStartingRef = useRef(false);

  const startVoiceRecording = async () => {
    if (voiceStartingRef.current || isRecordingVoice) return;
    voiceStartingRef.current = true;
    try {
      if (isNativeAndroid() && typeof NativeAlarm.startBackgroundRecording === 'function') {
        await NativeAlarm.startBackgroundRecording({
          title: (recTitle || '').trim() || 'Gravação de voz',
          area: recArea
        });
        setRecordingSeconds(0);
        setIsPausedVoice(false);
        setIsRecordingVoice(true);
        return;
      }
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        triggerToast('Microfone não disponível neste ambiente');
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = () => {
          const nowTs = Date.now();
          const newRec = {
            id: 'rec_' + nowTs + '_' + randSuffix(6),
            title: (recTitle || '').trim() || `Áudio ${new Date(nowTs).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`,
            area: recArea,
            durationSec: recordingSeconds,
            audioDataUrl: reader.result,
            createdAt: nowTs
          };
          setState((prev) => ({
            ...prev,
            recordings: [newRec, ...(Array.isArray(prev.recordings) ? prev.recordings : [])]
          }));
          setRecTitle('');
          setRecordingSeconds(0);
          triggerToast('Gravação salva no histórico');
        };
        reader.readAsDataURL(blob);
        stream.getTracks().forEach((tr) => tr.stop());
      };
      recorder.start();
      mediaRecorderRef.current = recorder;
      setRecordingSeconds(0);
      setIsPausedVoice(false);
      setIsRecordingVoice(true);
    } catch (e) {
      setIsRecordingVoice(false);
      setIsPausedVoice(false);
      setRecordingSeconds(0);
      triggerToast('Permita o uso do microfone para gravar');
    } finally {
      voiceStartingRef.current = false;
    }
  };

  const togglePauseVoiceRecording = async () => {
    if (!isRecordingVoice) return;
    if (isNativeAndroid() && typeof NativeAlarm.pauseOrResumeRecording === 'function') {
      const nextPaused = !isPausedVoice;
      await NativeAlarm.pauseOrResumeRecording({ paused: nextPaused });
      setIsPausedVoice(nextPaused);
      return;
    }
    if (mediaRecorderRef.current) {
      if (!isPausedVoice && mediaRecorderRef.current.state === 'recording') {
        mediaRecorderRef.current.pause();
        setIsPausedVoice(true);
      } else if (isPausedVoice && mediaRecorderRef.current.state === 'paused') {
        mediaRecorderRef.current.resume();
        setIsPausedVoice(false);
      }
    }
  };

  const stopVoiceRecording = async () => {
    if (!isRecordingVoice) return;
    if (isNativeAndroid() && typeof NativeAlarm.stopBackgroundRecording === 'function') {
      try {
        const res = await NativeAlarm.stopBackgroundRecording();
        const nowTs = Date.now();
        const savedRec = {
          id: 'rec_' + nowTs + '_' + randSuffix(6),
          title: (recTitle || '').trim() || `Áudio ${new Date(nowTs).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`,
          area: recArea,
          durationSec: Number(res?.durationSec || recordingSeconds || 0),
          filePath: res?.filePath || '',
          createdAt: nowTs
        };
        setState((prev) => ({
          ...prev,
          recordings: [savedRec, ...(Array.isArray(prev.recordings) ? prev.recordings : [])]
        }));
        setRecTitle('');
        triggerToast('Áudio salvo em segundo plano');
      } catch (e) {
        triggerToast('Erro ao finalizar gravação');
      }
      setIsRecordingVoice(false);
      setIsPausedVoice(false);
      setRecordingSeconds(0);
      return;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecordingVoice(false);
    setIsPausedVoice(false);
  };

  const ensureAudioPlayerBound = (fallbackDuration = 0) => {
    if (!audioPlayerRef.current) {
      audioPlayerRef.current = new Audio();
    }
    const player = audioPlayerRef.current;
    player.ontimeupdate = () => {
      setAudioCurrentSec(Number(player.currentTime || 0));
      if (Number.isFinite(player.duration) && player.duration > 0) {
        setAudioDurationSec(player.duration);
      }
    };
    player.onloadedmetadata = () => {
      if (Number.isFinite(player.duration) && player.duration > 0) {
        setAudioDurationSec(player.duration);
      } else if (fallbackDuration > 0) {
        setAudioDurationSec(fallbackDuration);
      }
    };
    player.onended = () => {
      setPlayingRecId(null);
      setAudioCurrentSec(0);
    };
    return player;
  };

  const handleTogglePlayRecording = (rec) => {
    if (!rec) return;
    if (playingRecId === rec.id) {
      if (audioPlayerRef.current) {
        audioPlayerRef.current.pause();
      }
      setPlayingRecId(null);
      return;
    }
    const srcUrl = rec.audioDataUrl || (rec.filePath ? Capacitor.convertFileSrc(rec.filePath) : '');
    if (!srcUrl) {
      triggerToast('Arquivo de áudio indisponível');
      return;
    }
    const fallbackDur = Math.max(1, Number(rec.durationSec || 1));
    const player = ensureAudioPlayerBound(fallbackDur);
    const isResumingSameTrack = activeAudioRecId === rec.id && player.src;
    if (!isResumingSameTrack) {
      player.src = srcUrl;
      setActiveAudioRecId(rec.id);
      setAudioCurrentSec(0);
      setAudioDurationSec(fallbackDur);
    }
    player.playbackRate = playbackRate;
    player.play().then(() => {
      setPlayingRecId(rec.id);
    }).catch(() => {
      triggerToast('Não foi possível reproduzir o áudio');
    });
  };

  const handleSeekRecording = (rec, nextSec) => {
    if (!rec) return;
    const maxDur = Math.max(
      1,
      Number(
        (activeAudioRecId === rec.id && audioDurationSec > 0 ? audioDurationSec : rec.durationSec) || 1
      )
    );
    const clamped = Math.max(0, Math.min(maxDur, Number(nextSec) || 0));
    if (activeAudioRecId === rec.id && audioPlayerRef.current) {
      try {
        audioPlayerRef.current.currentTime = clamped;
      } catch (e) {}
      setAudioCurrentSec(clamped);
    } else {
      const srcUrl = rec.audioDataUrl || (rec.filePath ? Capacitor.convertFileSrc(rec.filePath) : '');
      if (!srcUrl) return;
      const player = ensureAudioPlayerBound(maxDur);
      player.src = srcUrl;
      setActiveAudioRecId(rec.id);
      setAudioDurationSec(maxDur);
      try {
        player.currentTime = clamped;
      } catch (e) {}
      setAudioCurrentSec(clamped);
    }
  };

  const handleSkipRecording = (rec, deltaSec) => {
    if (!rec) return;
    const baseCurrent = activeAudioRecId === rec.id ? audioCurrentSec : 0;
    handleSeekRecording(rec, baseCurrent + deltaSec);
  };

  const handleSaveRecordingTitle = (recId) => {
    const trimmed = (editingRecTitleText || '').trim();
    setState((prev) => ({
      ...prev,
      recordings: (Array.isArray(prev.recordings) ? prev.recordings : []).map((r) =>
        r.id === recId ? { ...r, title: trimmed || 'Gravação de voz' } : r
      )
    }));
    setEditingRecId(null);
    setEditingRecTitleText('');
  };

  const handleDeleteRecording = async (recId) => {
    const targetRec = (Array.isArray(state.recordings) ? state.recordings : []).find((r) => r.id === recId);
    if ((playingRecId === recId || activeAudioRecId === recId) && audioPlayerRef.current) {
      audioPlayerRef.current.pause();
      setPlayingRecId(null);
      setActiveAudioRecId(null);
      setAudioCurrentSec(0);
      setAudioDurationSec(0);
    }
    if (isNativeAndroid() && targetRec && targetRec.filePath && typeof NativeAlarm.deleteRecordingFile === 'function') {
      try {
        await NativeAlarm.deleteRecordingFile({ filePath: targetRec.filePath });
      } catch (e) { logSoft('recording-delete', e); }
    }
    setState((prev) => ({
      ...prev,
      recordings: (Array.isArray(prev.recordings) ? prev.recordings : []).filter((r) => r.id !== recId)
    }));
    triggerToast('Gravação removida');
  };

  const handleShareRecording = async (rec) => {
    if (!rec) return;
    const shareTitle = (rec.title || 'Gravação de voz').trim();
    if (isNativeAndroid() && rec.filePath && typeof NativeAlarm.shareRecordingFile === 'function') {
      try {
        await NativeAlarm.shareRecordingFile({
          filePath: rec.filePath,
          title: shareTitle
        });
        return;
      } catch (e) {
        return;
      }
    }
    if (rec.audioDataUrl) {
      try {
        const resp = await fetch(rec.audioDataUrl);
        const blob = await resp.blob();
        const fileName = shareTitle.replace(/[^a-zA-Z0-9À-ÿ _-]/g, '').trim().replace(/\s+/g, '_') || 'gravacao_axion';
        const file = new File([blob], `${fileName}.webm`, { type: blob.type || 'audio/webm' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ title: shareTitle, files: [file] });
          return;
        }
        const a = document.createElement('a');
        a.href = rec.audioDataUrl;
        a.download = `${fileName}.webm`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        triggerToast('Download do áudio iniciado');
        return;
      } catch (e) {}
    }
    triggerToast('Compartilhamento disponível no app Android');
  };

  const handleConvertRecordingToNote = (rec) => {
    if (!rec) return;
    const nowTs = Date.now();
    const newNote = {
      id: 'note_' + nowTs + '_' + randSuffix(6),
      title: rec.title || 'Anotação de áudio',
      content: `Gravação de voz (${formatDurationMMSS(rec.durationSec)}) registrada em ${new Date(rec.createdAt || nowTs).toLocaleString('pt-BR')}.`,
      area: TODO_AREAS.some((a) => a.id === rec.area) ? rec.area : 'pessoal',
      pinned: false,
      createdAt: nowTs,
      updatedAt: nowTs
    };
    setState((prev) => ({
      ...prev,
      notes: [newNote, ...(Array.isArray(prev.notes) ? prev.notes : [])]
    }));
    setTasksSectionMode('notes');
  };

  const handleConvertRecordingToTodo = (rec) => {
    if (!rec) return;
    const todayKey = getTodayKey();
    const newTodo = {
      id: 'todo_' + Date.now() + '_' + randSuffix(6),
      title: rec.title || 'Revisar gravação de voz',
      area: TODO_AREAS.some((a) => a.id === rec.area) ? rec.area : 'pessoal',
      priority: 'medium',
      dueDate: todayKey,
      dueTime: '',
      alarmEnabled: false,
      myDay: true,
      repeat: 'none',
      completed: false,
      completedDate: '',
      subtasks: [],
      createdAt: Date.now()
    };
    setState((prev) => ({
      ...prev,
      todos: [newTodo, ...(Array.isArray(prev.todos) ? prev.todos : [])]
    }));
    setTasksSectionMode('tasks');
  };

  return {
    tasksSectionMode,
    setTasksSectionMode,
    noteTitle,
    setNoteTitle,
    noteContent,
    setNoteContent,
    noteArea,
    setNoteArea,
    noteSearchQuery,
    setNoteSearchQuery,
    noteAreaFilter,
    setNoteAreaFilter,
    activeNoteId,
    setActiveNoteId,
    editingNoteId,
    setEditingNoteId,
    editNoteTitle,
    setEditNoteTitle,
    editNoteContent,
    setEditNoteContent,
    editNoteArea,
    setEditNoteArea,
    recTitle,
    setRecTitle,
    recArea,
    setRecArea,
    isRecordingVoice,
    isPausedVoice,
    recordingSeconds,
    playingRecId,
    setPlayingRecId,
    activeAudioRecId,
    setActiveAudioRecId,
    audioCurrentSec,
    setAudioCurrentSec,
    audioDurationSec,
    setAudioDurationSec,
    editingRecId,
    setEditingRecId,
    editingRecTitleText,
    setEditingRecTitleText,
    playbackRate,
    setPlaybackRate,
    recSearchQuery,
    setRecSearchQuery,
    recAreaFilter,
    setRecAreaFilter,
    showNewNoteCard,
    setShowNewNoteCard,
    audioPlayerRef,
    handleAddNote,
    handleTogglePinNote,
    handleTogglePinRecording,
    startEditingNote,
    handleSaveEditedNote,
    handleDeleteNote,
    handleConvertNoteToTodo,
    startVoiceRecording,
    togglePauseVoiceRecording,
    stopVoiceRecording,
    ensureAudioPlayerBound,
    handleTogglePlayRecording,
    handleSeekRecording,
    handleSkipRecording,
    handleSaveRecordingTitle,
    handleDeleteRecording,
    handleShareRecording,
    handleConvertRecordingToNote,
    handleConvertRecordingToTodo
  };
}
