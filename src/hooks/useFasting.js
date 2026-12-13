export function getFastingMealContext(jfObj, nowMs = Date.now()) {
  const jf = jfObj || {};
  const isFastingActive = Boolean(jf.isFasting && jf.startedAt && jf.targetEndAt);
  const targetEndAt = Number(jf.targetEndAt) || 0;
  const startedAt = Number(jf.startedAt) || 0;

  if (isFastingActive) {
    const remMs = Math.max(0, targetEndAt - nowMs);
    const elMs = Math.max(0, nowMs - startedAt);
    if (remMs > 0) {
      return {
        status: 'fasting',
        elapsedMs: elMs,
        remainingMs: remMs
      };
    }
    return {
      status: 'goal_reached',
      elapsedMs: elMs,
      remainingMs: 0
    };
  }

  if (jf.enabled && jf.autoEnabled && jf.autoStartTime && jf.autoEndTime) {
    const [sh, sm] = String(jf.autoStartTime).split(':').map(Number);
    const [eh, em] = String(jf.autoEndTime).split(':').map(Number);
    if (Number.isFinite(sh) && Number.isFinite(sm) && Number.isFinite(eh) && Number.isFinite(em)) {
      const d = new Date(nowMs);
      const nowMin = d.getHours() * 60 + d.getMinutes();
      const startMin = sh * 60 + sm;
      const endMin = eh * 60 + em;
      const activeDays = Array.isArray(jf.autoDays) ? jf.autoDays : [1, 2, 3, 4, 5, 6, 0];
      const todayDay = d.getDay();
      const yestDay = (todayDay + 6) % 7;

      let inScheduledFast = false;
      if (startMin === endMin) {
        inScheduledFast = false;
      } else if (startMin < endMin) {
        inScheduledFast = activeDays.includes(todayDay) && nowMin >= startMin && nowMin < endMin;
      } else {
        inScheduledFast =
          (activeDays.includes(todayDay) && nowMin >= startMin) ||
          (activeDays.includes(yestDay) && nowMin < endMin);
      }

      if (inScheduledFast) {
        let remMin = endMin - nowMin;
        if (remMin <= 0) remMin += 24 * 60;
        return {
          status: 'outside_window',
          elapsedMs: 0,
          remainingMs: remMin * 60000
        };
      }

      return {
        status: 'eating_window',
        elapsedMs: 0,
        remainingMs: 0
      };
    }
  }

  if (jf.enabled) {
    return {
      status: 'eating_window',
      elapsedMs: 0,
      remainingMs: 0
    };
  }

  return {
    status: 'none',
    elapsedMs: 0,
    remainingMs: 0
  };
}
