/** Day keys are local YYYY-MM-DD. */

export const MS = {
  second: 1000,
  minute: 60_000,
  hour: 3_600_000,
  day: 86_400_000,
} as const;

const pad = (n: number) => String(n).padStart(2, '0');

export function dayKey(ms: number): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Local midnight. */
export function parseDay(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1);
}

export function startOfDay(ms: number): number {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** DST-safe: works on dates, not ms. */
export function addDays(key: string, days: number): string {
  const d = parseDay(key);
  d.setDate(d.getDate() + days);
  return dayKey(d.getTime());
}

/** Inclusive. */
export function dayRange(from: string, to: string): string[] {
  const out: string[] = [];
  let cursor = from;
  let guard = 0;
  while (cursor <= to && guard++ < 4000) {
    out.push(cursor);
    cursor = addDays(cursor, 1);
  }
  return out;
}

/** Includes `end`. */
export function lastNDays(end: string, n: number): string[] {
  return dayRange(addDays(end, -(n - 1)), end);
}

/** weekStartsOn: 0 = Sunday, 1 = Monday. */
export function startOfWeek(key: string, weekStartsOn: 0 | 1): string {
  const d = parseDay(key);
  const diff = (d.getDay() - weekStartsOn + 7) % 7;
  return addDays(key, -diff);
}

export function startOfMonth(key: string): string {
  return `${key.slice(0, 7)}-01`;
}

export function endOfMonth(key: string): string {
  const d = parseDay(startOfMonth(key));
  d.setMonth(d.getMonth() + 1);
  d.setDate(0);
  return dayKey(d.getTime());
}

export function addMonths(key: string, months: number): string {
  const d = parseDay(startOfMonth(key));
  d.setMonth(d.getMonth() + months);
  return dayKey(d.getTime());
}

export function todayKey(): string {
  return dayKey(Date.now());
}

/** 4h 12m, 38m, 45s. No seconds past one minute. */
export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  if (s === 0) return '0m';
  if (s < 60) return `${s}s`;
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h === 0) return `${m}m`;
  if (h >= 100) return `${h}h`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

/** 2h, 2.5h, 45m. Max 4 characters. */
export function formatBadge(seconds: number): string {
  const m = Math.floor(seconds / 60);
  if (m < 60) return `${m}m`;
  const h = seconds / 3600;
  return h < 10 ? `${Math.floor(h * 10) / 10}h`.replace('.0h', 'h') : `${Math.floor(h)}h`;
}

/** 1:04:09 or 4:09. */
export function formatClock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${m}:${pad(sec)}`;
}

/** 10 am, 3 pm, 12 am. */
export function formatHour(hour: number): string {
  const h = ((hour % 24) + 24) % 24;
  const suffix = h < 12 ? 'am' : 'pm';
  const twelve = h % 12 === 0 ? 12 : h % 12;
  return `${twelve} ${suffix}`;
}

export function formatDayLong(key: string): string {
  return parseDay(key).toLocaleDateString(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
}

export function formatDayShort(key: string): string {
  return parseDay(key).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

export function formatWeekday(key: string, style: 'short' | 'narrow' = 'short'): string {
  return parseDay(key).toLocaleDateString(undefined, { weekday: style });
}

export function formatMonth(key: string, withYear = true): string {
  return parseDay(key).toLocaleDateString(undefined, {
    month: 'long',
    ...(withYear ? { year: 'numeric' } : {}),
  });
}
