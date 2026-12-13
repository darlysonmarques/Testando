import { NativeAlarm } from '../native.js';

export const isNativeAndroid = () => {
  try {
    return Boolean(window.Capacitor && window.Capacitor.isNativePlatform?.());
  } catch {
    return false;
  }
};

export const triggerHaptic = (pattern = 22) => {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch (e) {}
};

export const requestDeviceAuth = async (reasonText = 'Desbloquear ApexPulse') => {
  if (!isNativeAndroid()) return true;
  try {
    if (typeof NativeAlarm.authenticateDevice === 'function') {
      const res = await NativeAlarm.authenticateDevice({ reason: reasonText });
      return Boolean(res && res.authenticated);
    }
    return true;
  } catch (e) {
    return false;
  }
};

export const getEntryAudioList = (entry) => {
  if (!entry) return [];
  if (Array.isArray(entry.audioAttachments) && entry.audioAttachments.length > 0) {
    return entry.audioAttachments;
  }
  if (entry.audioAttachment) {
    return [entry.audioAttachment];
  }
  return [];
};
