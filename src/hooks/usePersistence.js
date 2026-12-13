import { useRef, useEffect } from 'react';
import { loadAudioMap, applyAudioMap, scheduleSave, serializeState } from '../storage.js';
import { STORAGE_KEY } from '../data/constants.js';

/**
 * Salvamento dos dados: recarrega áudios grandes do IndexedDB e grava o estado, tema e agenda automática com aviso de falha ou armazenamento cheio.
 */
export function usePersistence({ autoSchedule, nightMode, setState, state, themeMode, triggerToast }) {
  const lastSaveWarnAtRef = useRef(0);

  // Áudios grandes ficam no IndexedDB: recoloca na memória os que estão como referência "idb:..."
  useEffect(() => {
    let alive = true;
    loadAudioMap(state)
      .then((map) => {
        if (!alive || !map || Object.keys(map).length === 0) return;
        setState((prev) => applyAudioMap(prev, map));
      })
      .catch((e) => console.error('Erro ao carregar áudios salvos:', e));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    scheduleSave(
      () => ({
        [STORAGE_KEY]: serializeState(state),
        apexpulse_theme_v24: themeMode,
        apexpulse_auto_schedule_v24: JSON.stringify(autoSchedule),
        apexpulse_night_mode_v1: String(nightMode)
      }),
      (result) => {
        if (result.ok) return;
        const now = Date.now();
        if (now - lastSaveWarnAtRef.current < 60000) return;
        lastSaveWarnAtRef.current = now;
        triggerToast(
          result.quota
            ? 'Armazenamento cheio: seus dados NÃO foram salvos. Exporte um backup em Perfil.'
            : 'Falha ao salvar seus dados. Exporte um backup em Perfil.'
        );
      }
    );
  }, [state, themeMode, autoSchedule, nightMode]);

  return {  };
}
