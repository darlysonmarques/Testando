export const getNextAlarmOccurrence = (alarm, currentRotationWeek) => {
  if (!alarm || !alarm.enabled) return null;
  const [hours, minutes] = (alarm.time || '07:00').split(':').map(Number);
  const now = new Date();

  if (alarm.scheduleMode === 'calendar') {
    const dates = Array.isArray(alarm.specificDates) ? [...alarm.specificDates].sort() : [];
    for (const key of dates) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) continue;
      const [y, m, d] = key.split('-').map(Number);
      const candidate = new Date(y, m - 1, d, hours, minutes, 0, 0);
      if (candidate > now) return candidate;
    }
    return null;
  }

  const activeDays = alarm.rotative
    ? currentRotationWeek === 'A'
      ? alarm.weekADays
      : alarm.weekBDays
    : alarm.weekADays;

  if (!activeDays || activeDays.length === 0) return null;

  for (let offset = 0; offset <= 7; offset++) {
    const candidate = new Date(now);
    candidate.setDate(now.getDate() + offset);
    candidate.setHours(hours, minutes, 0, 0);
    if (candidate <= now) continue;
    if (activeDays.includes(candidate.getDay())) return candidate;
  }
  return null;
};

export const buildHydrationTriggerTimestamps = (hr, nowMillis = Date.now()) => {
  if (!hr || !hr.enabled) return [];
  const baseNow = new Date(nowMillis);
  const results = [];

  if (hr.mode === 'customTimes') {
    const times = Array.isArray(hr.customTimes) ? hr.customTimes : [];
    times.slice(0, 30).forEach((tStr) => {
      if (!/^\d{2}:\d{2}$/.test(tStr)) return;
      const [hh, mm] = tStr.split(':').map(Number);
      const candidate = new Date(baseNow);
      candidate.setHours(hh, mm, 0, 0);
      if (candidate.getTime() <= nowMillis) {
        candidate.setDate(candidate.getDate() + 1);
      }
      if (!hr.snoozeUntilMillis || candidate.getTime() >= hr.snoozeUntilMillis) {
        results.push(candidate.getTime());
      }
    });
    return results.sort((a, b) => a - b);
  }

  const [sh, sm] = (hr.startTime || '07:00').split(':').map(Number);
  const [eh, em] = (hr.endTime || '21:50').split(':').map(Number);
  const stepMinutes = Math.max(5, Number(hr.intervalMinutes) || 60);
  const startMins = sh * 60 + sm;
  const endMins = eh * 60 + em;
  if (endMins < startMins) return [];

  for (let m = startMins; m <= endMins && results.length < 30; m += stepMinutes) {
    const candidate = new Date(baseNow);
    candidate.setHours(Math.floor(m / 60), m % 60, 0, 0);
    if (candidate.getTime() <= nowMillis) {
      candidate.setDate(candidate.getDate() + 1);
    }
    if (hr.snoozeUntilMillis && candidate.getTime() < hr.snoozeUntilMillis) continue;
    results.push(candidate.getTime());
  }

  return results.sort((a, b) => a - b);
};
