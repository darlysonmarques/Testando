import { useState, useEffect, useRef } from 'react';
import { NativeAlarm } from '../native.js';
import { logSoft } from '../log.js';
import { Capacitor } from '@capacitor/core';
import { isMinutesInRange, parseTimeToMinutes } from '../utils/timeMath.js';
import { LocalNotifications } from '@capacitor/local-notifications';
import { requestDeviceAuth, isNativeAndroid } from '../utils/device.js';

/**
 * Sistema: armazenamento, permissões do Android, bloqueio de segurança e tema (claro, escuro e OLED).
 */
export function useSystemSettings({ setShowScheduleEditor, setState, state, triggerToast }) {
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
      const raw = localStorage.getItem('apexpulse_v69_state');
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      const lockCfg = parsed && parsed.securityLock ? parsed.securityLock : { enabled: false, timeoutSeconds: 60 };
      if (!lockCfg.enabled) return false;
      const pendingFlag = localStorage.getItem('apexpulse_lock_pending') === '1';
      const lastTs = Number(localStorage.getItem('apexpulse_last_bg_at') || '0');
      const elapsedSec = lastTs > 0 ? Math.floor((Date.now() - lastTs) / 1000) : Number(lockCfg.timeoutSeconds || 0);
      return pendingFlag || elapsedSec >= Number(lockCfg.timeoutSeconds || 0);
    } catch (e) {
      return false;
    }
  });
  const [unlockErrorMsg, setUnlockErrorMsg] = useState('');
  const lastBgTimeRef = useRef(Number(localStorage.getItem('apexpulse_last_bg_at') || Date.now()));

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

  const handleRequestAndroidSilentPolicy = async () => {
    setState((prev) => ({
      ...prev,
      restMode: {
        ...(prev.restMode && typeof prev.restMode === 'object' ? prev.restMode : {}),
        silentRemindersEnabled: true,
        dndRequested: true
      }
    }));

    try {
      if (Capacitor.isNativePlatform && Capacitor.isNativePlatform()) {
        if (typeof NativeAlarm?.requestDoNotDisturbPermission === 'function') {
          await NativeAlarm.requestDoNotDisturbPermission();
        } else if (typeof NativeAlarm?.openNotificationPolicySettings === 'function') {
          await NativeAlarm.openNotificationPolicySettings();
        }
      }
    } catch (err) {
      logSoft('restMode.dndPolicy', err);
    }
  };

  const [themeMode, setThemeMode] = useState(() => {
    try {
      const saved = localStorage.getItem('apexpulse_theme_v24');
      if (saved && ['oled', 'soft', 'auto'].includes(saved)) return saved;
      const legacy = localStorage.getItem('apexpulse_night_mode_v1');
      return legacy === 'false' ? 'soft' : 'oled';
    } catch {
      return 'oled';
    }
  });

  const [autoSchedule, setAutoSchedule] = useState(() => {
    try {
      const raw = localStorage.getItem('apexpulse_auto_schedule_v24');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          return {
            softStart: typeof parsed.softStart === 'string' ? parsed.softStart : '06:00',
            softEnd: typeof parsed.softEnd === 'string' ? parsed.softEnd : '18:00',
            oledStart: typeof parsed.oledStart === 'string' ? parsed.oledStart : '18:00',
            oledEnd: typeof parsed.oledEnd === 'string' ? parsed.oledEnd : '06:00'
          };
        }
      }
    } catch {}
    return {
      softStart: '06:00',
      softEnd: '18:00',
      oledStart: '18:00',
      oledEnd: '06:00'
    };
  });

  const [scheduleDraft, setScheduleDraft] = useState(() => ({ ...autoSchedule }));
  const [nowMinutes, setNowMinutes] = useState(() => {
    const d = new Date();
    return d.getHours() * 60 + d.getMinutes();
  });

  useEffect(() => {
    const syncClock = () => {
      const d = new Date();
      setNowMinutes(d.getHours() * 60 + d.getMinutes());
    };
    syncClock();
    const timer = setInterval(syncClock, 15000);
    return () => clearInterval(timer);
  }, []);

  const softStartMin = parseTimeToMinutes(autoSchedule.softStart, 6 * 60);
  const softEndMin = parseTimeToMinutes(autoSchedule.softEnd, 18 * 60);
  const oledStartMin = parseTimeToMinutes(autoSchedule.oledStart, 18 * 60);
  const oledEndMin = parseTimeToMinutes(autoSchedule.oledEnd, 6 * 60);

  const autoResolvedMode = isMinutesInRange(nowMinutes, softStartMin, softEndMin)
    ? 'soft'
    : isMinutesInRange(nowMinutes, oledStartMin, oledEndMin)
    ? 'oled'
    : 'soft';

  const activeResolvedMode = themeMode === 'auto' ? autoResolvedMode : themeMode;
  const nightMode = activeResolvedMode === 'oled';

  const applyThemeChoice = (nextMode) => {
    setThemeMode(nextMode);
    if (nextMode === 'oled') {
    } else if (nextMode === 'soft') {
    } else {
    }
  };

  const handleSaveSchedule = (e) => {
    e.preventDefault();
    const cleanSchedule = {
      softStart: parseTimeToMinutes(scheduleDraft.softStart, 6 * 60) >= 0 ? scheduleDraft.softStart : '06:00',
      softEnd: parseTimeToMinutes(scheduleDraft.softEnd, 18 * 60) >= 0 ? scheduleDraft.softEnd : '18:00',
      oledStart: parseTimeToMinutes(scheduleDraft.oledStart, 18 * 60) >= 0 ? scheduleDraft.oledStart : '18:00',
      oledEnd: parseTimeToMinutes(scheduleDraft.oledEnd, 6 * 60) >= 0 ? scheduleDraft.oledEnd : '06:00'
    };
    setAutoSchedule(cleanSchedule);
    setScheduleDraft({ ...cleanSchedule });
    setShowScheduleEditor(false);
  };

  useEffect(() => {
    try {
      const alreadyAsked = localStorage.getItem('apexpulse_first_open_perm_v1');
      if (alreadyAsked === 'true') return;
      localStorage.setItem('apexpulse_first_open_perm_v1', 'true');
      if (typeof LocalNotifications !== 'undefined' && LocalNotifications.requestPermissions) {
        LocalNotifications.requestPermissions().catch(() => {});
      }
    } catch {}
  }, []);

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
        localStorage.setItem('apexpulse_lock_pending', '1');
        if (!localStorage.getItem('apexpulse_last_bg_at')) {
          localStorage.setItem('apexpulse_last_bg_at', String(Date.now()));
        }
      } catch (e) { logSoft('lock-state', e); }
    } else {
      try {
        localStorage.removeItem('apexpulse_lock_pending');
      } catch (e) { logSoft('lock-state', e); }
    }

    const handleVisibilityChange = () => {
      const cfg = state.securityLock || { enabled: false, timeoutSeconds: 60 };
      if (document.hidden) {
        const nowTs = Date.now();
        lastBgTimeRef.current = nowTs;
        try {
          localStorage.setItem('apexpulse_last_bg_at', String(nowTs));
          if (cfg.enabled) {
            localStorage.setItem('apexpulse_lock_pending', '1');
          }
        } catch (e) { logSoft('lock-state', e); }
      } else if (cfg.enabled) {
        const storedTs = Number(localStorage.getItem('apexpulse_last_bg_at') || lastBgTimeRef.current || Date.now());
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
        localStorage.setItem('apexpulse_last_bg_at', String(nowTs));
        if (cfg.enabled) {
          localStorage.setItem('apexpulse_lock_pending', '1');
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
      const ok = await requestDeviceAuth('Desbloquear ApexPulse');
      if (!cancelled && ok) {
        try {
          localStorage.removeItem('apexpulse_lock_pending');
          localStorage.setItem('apexpulse_last_bg_at', String(Date.now()));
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
    handleRequestAndroidSilentPolicy,
    autoResolvedMode,
    nightMode,
    applyThemeChoice,
    handleSaveSchedule,
    refreshPermissionsStatus,
    handleToggleSecurityLock,
    handleChangeLockTimeout,
    handleOpenPermissionTarget,
    themeMode,
    autoSchedule,
    setAutoSchedule,
    scheduleDraft,
    setScheduleDraft,
    nowMinutes
  };
}
