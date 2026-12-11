import { useEffect, useRef, useState } from 'react';
import { DEFAULT_STATE } from '../data/defaultState';
import { getTodayKey } from '../utils/dates';

export function formatFinishClock(ts) {
  const d = new Date(ts);
  return (
    String(d.getHours()).padStart(2, '0') +
    ':' +
    String(d.getMinutes()).padStart(2, '0')
  );
}

export function useFastingModule({ state, setState }) {
  const [showFastingPanel, setShowFastingPanel] = useState(false);
  const fastingCardRef = useRef(null);
  const [fastingCustomHoursDraft, setFastingCustomHoursDraft] = useState(() =>
    String(state.intermittentFasting?.customFastHours || 16)
  );
  const [fastingNowMs, setFastingNowMs] = useState(() => Date.now());

  useEffect(() => {
    const jfState = state.intermittentFasting;
    if (!jfState?.enabled && !jfState?.isFasting && !jfState?.autoEnabled) return;

    const parseHm = (str, fallbackH, fallbackM) => {
      const m = String(str || '').match(/^(\d{1,2}):(\d{2})$/);
      if (!m) return { h: fallbackH, m: fallbackM };
      return {
        h: Math.max(0, Math.min(23, Number(m[1]))),
        m: Math.max(0, Math.min(59, Number(m[2])))
      };
    };

    const evaluateFastingSchedule = () => {
      const nowMs = Date.now();
      setFastingNowMs(nowMs);

      setState((prev) => {
        const cur = prev.intermittentFasting || DEFAULT_STATE.intermittentFasting;
        if (!cur.autoEnabled) return prev;

        const daysList = Array.isArray(cur.autoDays) ? cur.autoDays : [1, 2, 3, 4, 5, 6, 0];
        const st = parseHm(cur.autoStartTime, 20, 0);
        const en = parseHm(cur.autoEndTime, 12, 0);
        const startMin = st.h * 60 + st.m;
        const endMin = en.h * 60 + en.m;
        if (startMin === endMin) return prev;

        const nowDate = new Date(nowMs);
        for (const dayOffset of [-1, 0]) {
          const baseDay = new Date(
            nowDate.getFullYear(),
            nowDate.getMonth(),
            nowDate.getDate() + dayOffset,
            0,
            0,
            0,
            0
          );
          if (!daysList.includes(baseDay.getDay())) continue;

          const startTs = new Date(
            baseDay.getFullYear(),
            baseDay.getMonth(),
            baseDay.getDate(),
            st.h,
            st.m,
            0,
            0
          ).getTime();

          const endDayOffset = endMin <= startMin ? 1 : 0;
          const endTs = new Date(
            baseDay.getFullYear(),
            baseDay.getMonth(),
            baseDay.getDate() + endDayOffset,
            en.h,
            en.m,
            0,
            0
          ).getTime();

          const windowKey = `${getTodayKey(baseDay)}_${String(st.h).padStart(2, '0')}:${String(st.m).padStart(2, '0')}`;

          if (nowMs >= startTs && nowMs < endTs) {
            if (!cur.isFasting && cur.autoLastStartKey !== windowKey) {
              return {
                ...prev,
                intermittentFasting: {
                  ...cur,
                  isFasting: true,
                  startedAt: startTs,
                  targetEndAt: endTs,
                  autoLastStartKey: windowKey
                }
              };
            }
          }

          if (nowMs >= endTs && nowMs - endTs <= 12 * 3600000) {
            if (cur.isFasting && cur.autoLastStartKey === windowKey && cur.autoLastEndKey !== windowKey) {
              const tk = getTodayKey(nowDate);
              const existingDates = Array.isArray(cur.completedDates) ? cur.completedDates : [];
              const nextDates = Array.from(new Set([tk, ...existingDates])).slice(0, 180);
              return {
                ...prev,
                intermittentFasting: {
                  ...cur,
                  isFasting: false,
                  startedAt: null,
                  targetEndAt: null,
                  completedDates: nextDates,
                  autoLastEndKey: windowKey
                }
              };
            }
          }
        }
        return prev;
      });
    };

    evaluateFastingSchedule();
    const id = setInterval(evaluateFastingSchedule, 15000);
    return () => clearInterval(id);
  }, [
    state.intermittentFasting?.enabled,
    state.intermittentFasting?.isFasting,
    state.intermittentFasting?.autoEnabled,
    state.intermittentFasting?.autoStartTime,
    state.intermittentFasting?.autoEndTime,
    state.intermittentFasting?.autoDays,
    setState
  ]);

  return {
    showFastingPanel,
    setShowFastingPanel,
    fastingCardRef,
    fastingCustomHoursDraft,
    setFastingCustomHoursDraft,
    fastingNowMs,
    setFastingNowMs,
    formatFinishClock
  };
}
