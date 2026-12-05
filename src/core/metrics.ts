
import { CATEGORY_ORDER, categorize, weightOf, type CategoryId, type CategoryOverrides } from './categories';
import type { DailyRow } from './db';

export interface SiteTotal {
  site: string;
  seconds: number;
  category: CategoryId;
}

/** Largest first. */
export function siteTotals(rows: Pick<DailyRow, 'site' | 'seconds'>[], overrides: CategoryOverrides): SiteTotal[] {
  const totals = new Map<string, number>();
  for (const row of rows) totals.set(row.site, (totals.get(row.site) ?? 0) + row.seconds);
  return [...totals.entries()]
    .map(([site, seconds]) => ({ site, seconds, category: categorize(site, overrides) }))
    .sort((a, b) => b.seconds - a.seconds);
}

export interface CategoryTotal {
  id: CategoryId;
  seconds: number;
  share: number;
}

export function categoryTotals(sites: SiteTotal[]): CategoryTotal[] {
  const buckets = new Map<CategoryId, number>();
  for (const s of sites) buckets.set(s.category, (buckets.get(s.category) ?? 0) + s.seconds);
  const total = [...buckets.values()].reduce((a, b) => a + b, 0);
  return CATEGORY_ORDER.filter((id) => (buckets.get(id) ?? 0) > 0)
    .map((id) => {
      const seconds = buckets.get(id) ?? 0;
      return { id, seconds, share: total > 0 ? seconds / total : 0 };
    })
    .sort((a, b) => b.seconds - a.seconds);
}

export function totalSeconds(rows: { seconds: number }[]): number {
  return rows.reduce((sum, r) => sum + r.seconds, 0);
}

/** Days without data are 0. */
export function totalsByDay(rows: Pick<DailyRow, 'day' | 'seconds'>[], days: string[]): Record<string, number> {
  const out: Record<string, number> = Object.fromEntries(days.map((d) => [d, 0]));
  for (const r of rows) if (r.day in out) out[r.day] = (out[r.day] ?? 0) + r.seconds;
  return out;
}

export function categoryByDay(
  rows: Pick<DailyRow, 'day' | 'site' | 'seconds'>[],
  days: string[],
  overrides: CategoryOverrides,
): Record<string, Partial<Record<CategoryId, number>>> {
  const out: Record<string, Partial<Record<CategoryId, number>>> = Object.fromEntries(days.map((d) => [d, {}]));
  for (const r of rows) {
    const bucket = out[r.day];
    if (!bucket) continue;
    const id = categorize(r.site, overrides);
    bucket[id] = (bucket[id] ?? 0) + r.seconds;
  }
  return out;
}

export interface FocusBreakdown {
  focusSeconds: number;
  distractionSeconds: number;
  neutralSeconds: number;
  /** 0-100; null with too little data. */
  score: number | null;
}

/** Below this focus + distraction time, no score is shown. */
export const MIN_DECIDED_SECONDS = 300;

/** focus / (focus + distraction); neutral time is ignored. */
export function focusBreakdown(sites: SiteTotal[]): FocusBreakdown {
  let focusSeconds = 0;
  let distractionSeconds = 0;
  let neutralSeconds = 0;
  for (const s of sites) {
    const w = weightOf(s.category);
    if (w === 'focus') focusSeconds += s.seconds;
    else if (w === 'distraction') distractionSeconds += s.seconds;
    else neutralSeconds += s.seconds;
  }
  const decided = focusSeconds + distractionSeconds;
  return {
    focusSeconds,
    distractionSeconds,
    neutralSeconds,
    score: decided >= MIN_DECIDED_SECONDS ? Math.round((focusSeconds / decided) * 100) : null,
  };
}

export function focusByDay(
  rows: Pick<DailyRow, 'day' | 'site' | 'seconds'>[],
  days: string[],
  overrides: CategoryOverrides,
): Record<string, number> {
  const out: Record<string, number> = Object.fromEntries(days.map((d) => [d, 0]));
  for (const r of rows) {
    if (!(r.day in out)) continue;
    if (weightOf(categorize(r.site, overrides)) === 'focus') out[r.day] = (out[r.day] ?? 0) + r.seconds;
  }
  return out;
}

export interface Streak {
  current: number;
  longest: number;
  todayDone: boolean;
}

/** `days`: consecutive, oldest first, ending today. The current streak may end yesterday. */
export function computeStreak(focusSeconds: Record<string, number>, days: string[], goalMinutes: number): Streak {
  const goal = Math.max(1, goalMinutes) * 60;
  const hit = (d: string) => (focusSeconds[d] ?? 0) >= goal;

  let longest = 0;
  let run = 0;
  for (const d of days) {
    run = hit(d) ? run + 1 : 0;
    longest = Math.max(longest, run);
  }

  const today = days[days.length - 1];
  const todayDone = today ? hit(today) : false;
  let current = 0;
  for (let i = days.length - (todayDone ? 1 : 2); i >= 0; i--) {
    const d = days[i];
    if (d && hit(d)) current++;
    else break;
  }
  return { current, longest, todayDone };
}

/** Null without a baseline. */
export function deltaPercent(current: number, baseline: number): number | null {
  if (baseline <= 0) return null;
  return Math.round(((current - baseline) / baseline) * 100);
}

/** Mean over days with data, so a new install is not dragged down. */
export function activeDayAverage(byDay: Record<string, number>): number {
  const values = Object.values(byDay).filter((v) => v > 0);
  return values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;
}

export function peakHour(hours: number[]): number | null {
  let best = -1;
  let bestValue = 0;
  hours.forEach((v, h) => {
    if (v > bestValue) {
      bestValue = v;
      best = h;
    }
  });
  return best >= 0 ? best : null;
}

export function hourBuckets(rows: { hour: number; seconds: number }[]): number[] {
  const out = new Array<number>(24).fill(0);
  for (const r of rows) out[r.hour] = (out[r.hour] ?? 0) + r.seconds;
  return out;
}
