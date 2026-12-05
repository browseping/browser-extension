import { useMemo } from 'react';
import {
  activeDayAverage,
  categoryByDay,
  categoryTotals,
  computeStreak,
  focusBreakdown,
  focusByDay,
  hourBuckets,
  siteTotals,
  totalSeconds,
  totalsByDay,
} from '@/core/metrics';
import { dailyGoalMinutes } from '@/core/settings';
import { addDays, dayRange, todayKey } from '@/core/time';
import { useOverrides, useRange, useSetting } from '@/ui/hooks';

/** Includes the average of the 7 days before. */
export function useDayStats(day: string) {
  const overrides = useOverrides();
  const from = addDays(day, -7);
  const { daily, hourly, loaded } = useRange(from, day);

  return useMemo(() => {
    const rows = daily.filter((r) => r.day === day);
    const sites = siteTotals(rows, overrides);
    const prev = dayRange(from, addDays(day, -1));
    return {
      loaded,
      total: totalSeconds(rows),
      estimated: rows.reduce((s, r) => s + r.estimatedSeconds, 0),
      average: activeDayAverage(totalsByDay(daily.filter((r) => r.day < day), prev)),
      sites,
      categories: categoryTotals(sites),
      focus: focusBreakdown(sites),
      hours: hourBuckets(hourly.filter((r) => r.day === day)),
    };
  }, [daily, hourly, loaded, day, from, overrides]);
}

/** Compared with the same-length range before. */
export function useRangeStats(from: string, to: string) {
  const overrides = useOverrides();
  const days = useMemo(() => dayRange(from, to), [from, to]);
  const prevFrom = addDays(from, -days.length);
  const { daily, hourly, loaded } = useRange(prevFrom, to);

  return useMemo(() => {
    const rows = daily.filter((r) => r.day >= from);
    const prevRows = daily.filter((r) => r.day < from);
    const sites = siteTotals(rows, overrides);
    const byDay = totalsByDay(rows, days);
    const elapsedDays = days.filter((d) => d <= todayKey());
    return {
      loaded,
      days,
      total: totalSeconds(rows),
      previousTotal: totalSeconds(prevRows),
      dailyAverage: activeDayAverage(byDay),
      activeDays: Object.values(byDay).filter((v) => v > 0).length,
      elapsedDays: elapsedDays.length,
      byDay,
      byDayCategory: categoryByDay(rows, days, overrides),
      focusByDay: focusByDay(rows, days, overrides),
      sites,
      categories: categoryTotals(sites),
      focus: focusBreakdown(sites),
      hours: hourBuckets(hourly.filter((r) => r.day >= from)),
    };
  }, [daily, hourly, loaded, from, days, overrides]);
}

export function useStreak() {
  const overrides = useOverrides();
  const [goal] = useSetting(dailyGoalMinutes);
  const today = todayKey();
  const from = addDays(today, -365);
  const { daily } = useRange(from, today);
  return useMemo(() => {
    const days = dayRange(from, today);
    const focus = focusByDay(daily, days, overrides);
    return { ...computeStreak(focus, days, goal ?? 60), goal: goal ?? 60, todayFocus: focus[today] ?? 0 };
  }, [daily, from, today, overrides, goal]);
}
