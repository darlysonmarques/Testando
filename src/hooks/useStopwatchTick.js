import { useEffect } from 'react';

export function useStopwatchTick({ swRunning, swStartedAt, setSwElapsedMs }) {
  useEffect(() => {
    if (!swRunning || !swStartedAt) return;
    const id = setInterval(() => {
      setSwElapsedMs(Date.now() - swStartedAt);
    }, 45);
    return () => clearInterval(id);
  }, [swRunning, swStartedAt, setSwElapsedMs]);
}
