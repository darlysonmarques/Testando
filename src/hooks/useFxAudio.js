import { useRef } from 'react';

/**
 * Sons de efeito do treino (descanso, série, fim): contexto de áudio e playWorkoutSoundFx.
 */
export function useFxAudio() {
  const fxAudioCtxRef = useRef(null);

  const getOrUnlockFxAudioCtx = () => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!fxAudioCtxRef.current || fxAudioCtxRef.current.state === 'closed') {
        fxAudioCtxRef.current = new AudioCtx();
      }
      if (fxAudioCtxRef.current.state === 'suspended') {
        fxAudioCtxRef.current.resume().catch(() => {});
      }
      return fxAudioCtxRef.current;
    } catch {
      return null;
    }
  };

  const playWorkoutSoundFx = (type) => {
    try {
      const ctx = getOrUnlockFxAudioCtx();
      if (!ctx) return;

      const renderNotes = () => {
        const now = ctx.currentTime + 0.01;
        const scheduleTone = (freq, startOffset, duration, gainPeak = 0.18, wave = 'triangle') => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = wave;
          osc.frequency.setValueAtTime(freq, now + startOffset);
          gain.gain.setValueAtTime(0.0001, now + startOffset);
          gain.gain.exponentialRampToValueAtTime(gainPeak, now + startOffset + 0.018);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + startOffset);
          osc.stop(now + startOffset + duration + 0.03);
        };

        if (type === 'start') {
          // Arranque firme de início de treino (dupla ascendente com harmônico)
          scheduleTone(523.25, 0.0, 0.16, 0.18, 'triangle');
          scheduleTone(783.99, 0.12, 0.26, 0.21, 'triangle');
          scheduleTone(1046.5, 0.12, 0.24, 0.09, 'sine');
        } else if (type === 'set_done') {
          // Confirmação curta e limpa ao marcar série como concluída
          scheduleTone(659.25, 0.0, 0.075, 0.14, 'triangle');
          scheduleTone(987.77, 0.055, 0.11, 0.16, 'sine');
        } else if (type === 'water') {
          // Efeito sonoro curto e suave de gota/água ao registrar bebida
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(420, now);
          osc.frequency.exponentialRampToValueAtTime(780, now + 0.085);
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.exponentialRampToValueAtTime(0.15, now + 0.015);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.12);
          scheduleTone(1046.5, 0.04, 0.07, 0.06, 'sine');
        } else if (type === 'rest_tick') {
          // Pulso curto de contagem regressiva (3, 2, 1) no fim do descanso
          scheduleTone(740.0, 0.0, 0.09, 0.16, 'sine');
        } else if (type === 'rest_tick_last') {
          // Pulso levemente mais firme no "1" antes de ir para a próxima série
          scheduleTone(880.0, 0.0, 0.11, 0.19, 'triangle');
        } else if (type === 'cancel') {
          // Tom curto descendente ao encerrar/descartar sessão
          scheduleTone(587.33, 0.0, 0.13, 0.14, 'triangle');
          scheduleTone(440.0, 0.11, 0.18, 0.14, 'triangle');
        } else if (type === 'rest_end') {
          // Som distinto estilo Strong para iniciar a próxima série/exercício
          scheduleTone(1046.5, 0.0, 0.14, 0.2, 'triangle');
          scheduleTone(1318.51, 0.13, 0.26, 0.23, 'triangle');
          scheduleTone(1567.98, 0.13, 0.24, 0.09, 'sine');
        } else if (type === 'timer_end') {
          // Toque digital rítmico de 3 pulsos duplos para o Temporizador
          [0.0, 0.36, 0.72].forEach((offset) => {
            scheduleTone(987.77, offset, 0.1, 0.2, 'sine');
            scheduleTone(1318.51, offset + 0.12, 0.14, 0.22, 'triangle');
          });
        } else if (type === 'complete') {
          // Fanfarra de conquista ao encerrar/concluir o treino
          scheduleTone(523.25, 0.0, 0.16, 0.18, 'triangle');
          scheduleTone(659.25, 0.12, 0.16, 0.18, 'triangle');
          scheduleTone(783.99, 0.24, 0.18, 0.2, 'triangle');
          scheduleTone(1046.5, 0.38, 0.44, 0.24, 'triangle');
          scheduleTone(1318.51, 0.38, 0.44, 0.1, 'sine');
        }
      };

      if (ctx.state === 'suspended') {
        ctx.resume().then(renderNotes).catch(() => {});
      } else {
        renderNotes();
      }
    } catch {}
  };

  return { getOrUnlockFxAudioCtx, playWorkoutSoundFx };
}
