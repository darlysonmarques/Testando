import { getStateRaw } from '../stateStore.js';
import { useState, useEffect, useRef } from 'react';
import { NativeAlarm } from '../native.js';
import { logSoft } from '../log.js';
import { LocalNotifications } from '@capacitor/local-notifications';
import { requestDeviceAuth, isNativeAndroid } from '../utils/device.js';

/**
 * Sistema: armazenamento, permissões do Android, bloqueio de segurança.
 */
export function useSystemSettings({ setState, state, triggerToast }) {
  const [showAppSettingsPanel, setShowAppSettingsPanel] = useState(false);
  const [storageInfo, setStorageInfo] = useState({
    webBytes: 0,
    appDataBytes: 0,
    cacheBytes: 0,
    totalBytes: 0
  });
  const [storageJustUpdated, setStorageJustUpdated] = useState(false);

  const [showPermissionsDrawer, setShowPermissionsDrawer] = useState(false);
  const [refreshingPerms, setRefreshingPerms] = useState(false);

  const [appLocked, setAppLocked] = useState(() => {
    try {
      const raw = getStateRaw();
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      const lockCfg = parsed && parsed.securityLock ? parsed.securityLock : { enabled: false, timeoutSeconds: 60 };
      if (!lockCfg.enabled) return false;
      const pendingFlag = localStorage.getItem('axion_lock_pending') === '1';
      const lastTs = Number(localStorage.getItem('axion_last_bg_at') || '0');
      const elapsedSec = lastTs > 0 ? Math.floor((Date.now() - lastTs) / 1000) : Number(lockCfg.timeoutSeconds || 0);
      return pendingFlag || elapsedSec >= Number(lockCfg.timeoutSeconds || 0);
    } catch (e) {
      return false;
    }
  });
  const [unlockErrorMsg, setUnlockErrorMsg] = useState('');
  const lastBgTimeRef = useRef(Number(localStorage.getItem('axion_last_bg_at') || Date.now()));

  const [permStatus, setPermStatus] = useState({
    notifications: false,
    exactAlarm: false,
    activity: false,
    overlay: false,
    battery: false,
    fullScreen: true,
    microphone: false,
    lockscreenPerms: false
  });



  const refreshStorageUsage = async (showFeedback = false) => {
    let webBytes = 0;
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        for (let i = 0; i < window.localStorage.length; i++) {
          const k = window.localStorage.key(i) || '';
          const v = window.localStorage.getItem(k) || '';
          webBytes += (k.length + v.length) * 2;
        }
      }
    } catch {}

    let appDataBytes = 0;
    let cacheBytes = 0;
    try {
      if (NativeAlarm && typeof NativeAlarm.getStorageBreakdown === 'function') {
        const res = await NativeAlarm.getStorageBreakdown();
        appDataBytes = Number(res?.appDataBytes) || 0;
        cacheBytes = Number(res?.cacheBytes) || 0;
      }
    } catch (e) { logSoft('storage-breakdown', e); }

    setStorageInfo({
      webBytes,
      appDataBytes,
      cacheBytes,
      totalBytes: webBytes + appDataBytes + cacheBytes
    });

    if (showFeedback) {
      setStorageJustUpdated(true);
      setTimeout(() => setStorageJustUpdated(false), 1100);
    }
  };

  useEffect(() => {
    if (showAppSettingsPanel) {
      refreshStorageUsage();
    }
  }, [showAppSettingsPanel]);

  const refreshPermissionsStatus = async (showFeedback = false) => {
    if (showFeedback) setRefreshingPerms(true);
    try {
      if (isNativeAndroid()) {
        const res = await NativeAlarm.checkPermissionsStatus();
        if (res) {
          const next = {
            notifications: Boolean(res.notifications),
            exactAlarm: Boolean(res.exactAlarm),
            activity: Boolean(res.activity),
            overlay: Boolean(res.overlay),
            battery: Boolean(res.battery),
            fullScreen: res.fullScreen === undefined ? true : Boolean(res.fullScreen),
            microphone: Boolean(res.microphone),
            lockscreenPerms: Boolean(res.lockscreenPerms)
          };
          setPermStatus(next);
          if (showFeedback) {

          }
          return next;
        }
      } else {
        const notifOk = typeof Notification !== 'undefined' && Notification.permission === 'granted';
        setPermStatus((prev) => ({ ...prev, notifications: notifOk }));
        if (showFeedback) {
        }
      }
    } catch {
      if (showFeedback) {
        triggerToast('Não foi possível consultar as permissões agora');
      }
    } finally {
      if (showFeedback) {
        setTimeout(() => setRefreshingPerms(false), 300);
      }
    }
    return null;
  };

  useEffect(() => {
    const lockCfg = state.securityLock || { enabled: false, timeoutSeconds: 60 };
    if (lockCfg.enabled) {
      try {
        localStorage.setItem('axion_lock_pending', '1');
        if (!localStorage.getItem('axion_last_bg_at')) {
          localStorage.setItem('axion_last_bg_at', String(Date.now()));
        }
      } catch (e) { logSoft('lock-state', e); }
    } else {
      try {
        localStorage.removeItem('axion_lock_pending');
      } catch (e) { logSoft('lock-state', e); }
    }

    const handleVisibilityChange = () => {
      const cfg = state.securityLock || { enabled: false, timeoutSeconds: 60 };
      if (document.hidden) {
        const nowTs = Date.now();
        lastBgTimeRef.current = nowTs;
        try {
          localStorage.setItem('axion_last_bg_at', String(nowTs));
          if (cfg.enabled) {
            localStorage.setItem('axion_lock_pending', '1');
          }
        } catch (e) { logSoft('lock-state', e); }
      } else if (cfg.enabled) {
        const storedTs = Number(localStorage.getItem('axion_last_bg_at') || lastBgTimeRef.current || Date.now());
        const elapsedSec = Math.floor((Date.now() - storedTs) / 1000);
        if (elapsedSec >= Number(cfg.timeoutSeconds || 0)) {
          setAppLocked(true);
          setUnlockErrorMsg('');
        }
      }
    };

    const handlePageHide = () => {
      const cfg = state.securityLock || { enabled: false, timeoutSeconds: 60 };
      const nowTs = Date.now();
      lastBgTimeRef.current = nowTs;
      try {
        localStorage.setItem('axion_last_bg_at', String(nowTs));
        if (cfg.enabled) {
          localStorage.setItem('axion_lock_pending', '1');
        }
      } catch (e) { logSoft('lock-state', e); }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', handlePageHide);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, [state.securityLock]);

  useEffect(() => {
    if (!appLocked) return;
    let cancelled = false;
    (async () => {
      const ok = await requestDeviceAuth('Desbloquear Axion');
      if (!cancelled && ok) {
        try {
          localStorage.removeItem('axion_lock_pending');
          localStorage.setItem('axion_last_bg_at', String(Date.now()));
        } catch (e) { logSoft('lock-state', e); }
        setAppLocked(false);
        setUnlockErrorMsg('');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [appLocked]);

  const handleToggleSecurityLock = async () => {
    const current = state.securityLock || { enabled: false, timeoutSeconds: 60 };
    const nextEnabled = !current.enabled;
    const verified = await requestDeviceAuth(
      nextEnabled
        ? 'Confirmar digital ou senha para ativar o bloqueio'
        : 'Confirmar digital ou senha para desativar o bloqueio'
    );
    if (!verified) {
      triggerToast('Autenticação não confirmada');
      return;
    }
    setState((prev) => ({
      ...prev,
      securityLock: {
        ...(prev.securityLock || { timeoutSeconds: 60 }),
        enabled: nextEnabled
      }
    }));
  };

  const handleChangeLockTimeout = (sec) => {
    const parsed = Number(sec);
    setState((prev) => ({
      ...prev,
      securityLock: {
        ...(prev.securityLock || { enabled: false }),
        timeoutSeconds: parsed
      }
    }));
  };

  const handleOpenPermissionTarget = async (type) => {
    if (isNativeAndroid()) {
      try {
        const res = await NativeAlarm.openPermissionSettings({ type });
        if (type === 'lockscreenPerms' && res && res.openedDirect === false) {
          triggerToast('Toque em "Outras permissões" e ative as 4 opções');
        }
      } catch (e) { logSoft('open-permission-settings', e); }
      setTimeout(() => {
        refreshPermissionsStatus(false);
      }, 900);
    } else if (type === 'notifications' && typeof Notification !== 'undefined') {
      try {
        await Notification.requestPermission();
        refreshPermissionsStatus(false);
      } catch (e) { logSoft('web-notif-permission', e); }
    } else {
      triggerToast('Disponível no aplicativo Android instalado');
    }
  };

  useEffect(() => {
    refreshPermissionsStatus(false);
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        refreshPermissionsStatus(false);
      }
    };
    window.addEventListener('focus', onVisible);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.removeEventListener('focus', onVisible);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  return {
    showAppSettingsPanel,
    setShowAppSettingsPanel,
    storageInfo,
    storageJustUpdated,
    showPermissionsDrawer,
    setShowPermissionsDrawer,
    refreshingPerms,
    appLocked,
    setAppLocked,
    unlockErrorMsg,
    setUnlockErrorMsg,
    permStatus,
    refreshStorageUsage,
    refreshPermissionsStatus,
    handleToggleSecurityLock,
    handleChangeLockTimeout,
    handleOpenPermissionTarget
  };
}
