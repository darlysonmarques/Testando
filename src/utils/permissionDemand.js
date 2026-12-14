import { LocalNotifications } from '@capacitor/local-notifications';
import { isNativeAndroid } from './device.js';

const COOLDOWN_MS = 12 * 60 * 60 * 1000; // 12h cooldown after a prompt attempt so we never spam
const STORAGE_PREFIX = 'apexpulse_perm_prompt_v1_';
const inFlightMap = new Map();

const readLastPromptTs = (key) => {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return 0;
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${key}`);
    const num = Number(raw || 0);
    return Number.isFinite(num) ? num : 0;
  } catch {
    return 0;
  }
};

const writeLastPromptTs = (key, ts) => {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(`${STORAGE_PREFIX}${key}`, String(ts));
  } catch {}
};

/**
 * Checks notification permission without prompting.
 * Returns true if granted, false otherwise.
 */
export async function hasNotificationPermission() {
  try {
    if (isNativeAndroid()) {
      if (typeof LocalNotifications?.checkPermissions === 'function') {
        const perm = await LocalNotifications.checkPermissions();
        return perm?.display === 'granted';
      }
      return false;
    }
    if (typeof Notification !== 'undefined') {
      return Notification.permission === 'granted';
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * Requests notification permission on-demand when a user actually triggers a
 * feature that relies on notifications, while preventing duplicate or spammy prompts.
 */
export async function requestNotificationPermissionOnDemand(scope = 'notifications', { force = false } = {}) {
  try {
    if (await hasNotificationPermission()) {
      return true;
    }

    const key = String(scope || 'notifications');
    if (!force) {
      const lastTs = readLastPromptTs(key);
      if (lastTs > 0 && Date.now() - lastTs < COOLDOWN_MS) {
        return false;
      }
    }

    if (inFlightMap.has(key)) {
      return await inFlightMap.get(key);
    }

    const promise = (async () => {
      writeLastPromptTs(key, Date.now());
      if (isNativeAndroid()) {
        if (typeof LocalNotifications?.requestPermissions === 'function') {
          const res = await LocalNotifications.requestPermissions();
          return res?.display === 'granted';
        }
        return false;
      }
      if (typeof Notification !== 'undefined' && typeof Notification.requestPermission === 'function') {
        const res = await Notification.requestPermission();
        return res === 'granted';
      }
      return false;
    })().finally(() => {
      inFlightMap.delete(key);
    });

    inFlightMap.set(key, promise);
    return await promise;
  } catch {
    return false;
  }
}
