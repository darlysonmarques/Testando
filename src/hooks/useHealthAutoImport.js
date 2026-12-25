import { useEffect, useRef } from 'react';
import { Capacitor } from '@capacitor/core';
import { HealthConnect, hasAnyAccess, importHealth } from '../healthSync.js';
import { logSoft } from '../log.js';

const MIN_INTERVAL_MS = 15 * 60 * 1000;

/** Importa ao abrir o app (e ao voltar a ele), só com permissão já concedida: nunca abre tela de permissão. */
export function useHealthAutoImport(options) {
  const ref = useRef(options);
  ref.current = options;

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return undefined;
    let last = 0;
    const run = async () => {
      if (document.visibilityState !== 'visible' || Date.now() - last < MIN_INTERVAL_MS) return;
      last = Date.now();
      try {
        const { status } = await HealthConnect.status();
        if (status !== 'available') return;
        if (hasAnyAccess(await HealthConnect.checkAccess())) await importHealth(ref.current);
      } catch (e) {
        logSoft('health-auto', e);
      }
    };
    run();
    document.addEventListener('visibilitychange', run);
    return () => document.removeEventListener('visibilitychange', run);
  }, []);
}
