import { useLiveQuery } from 'dexie-react-hooks';
import { browser } from 'wxt/browser';
import { useEffect, useMemo, useState } from 'react';
import type { WxtStorageItem } from 'wxt/utils/storage';
import { dailyBetween, hourlyBetween, sessionsOn, type DailyRow, type HourlyRow, type SessionRow } from '@/core/db';
import { POPUP_PORT, send } from '@/core/messages';
import { categoryOverrides, openSpan, theme, type OpenSpan } from '@/core/settings';
import { dayKey, todayKey } from '@/core/time';

/** Synced across all extension pages. */
export function useSetting<T>(item: WxtStorageItem<T, Record<string, unknown>>): [T | undefined, (value: T) => Promise<void>] {
  const [value, setValue] = useState<T | undefined>(undefined);
  useEffect(() => {
    let alive = true;
    void item.getValue().then((v) => alive && setValue(v));
    const unwatch = item.watch((v) => setValue(v));
    return () => {
      alive = false;
      unwatch();
    };
  }, [item]);
  return [value, (v: T) => item.setValue(v)];
}

export function useNow(ms = 1000): number {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}

export function useToday(): string {
  const now = useNow(30_000);
  return dayKey(now);
}

export interface LiveSpan extends OpenSpan {
  /** Unsaved seconds. */
  pending: number;
  /** Seconds since the site was focused. */
  onSite: number;
}

export function useLiveSpan(): LiveSpan | null {
  const [span] = useSetting(openSpan);
  const now = useNow(1000);
  if (!span) return null;
  return {
    ...span,
    pending: Math.max(0, (now - span.since) / 1000),
    onSite: Math.max(0, (now - span.focusedAt) / 1000),
  };
}

/** Holds a port open while the popup is visible. */
export function usePopupPresence(): void {
  useEffect(() => {
    const port = browser.runtime.connect({ name: POPUP_PORT });
    return () => port.disconnect();
  }, []);
}

/** Commits the open span so totals are current. */
export function useSyncOnOpen(): void {
  useEffect(() => {
    void send({ type: 'bp:sync' }).catch(() => undefined);
  }, []);
}

export function useOverrides() {
  const [overrides] = useSetting(categoryOverrides);
  return overrides ?? {};
}

export interface RangeData {
  daily: DailyRow[];
  hourly: HourlyRow[];
  loaded: boolean;
}

/** Includes live, unsaved time. */
export function useRange(from: string, to: string): RangeData {
  const daily = useLiveQuery(() => dailyBetween(from, to), [from, to]);
  const hourly = useLiveQuery(() => hourlyBetween(from, to), [from, to]);
  const live = useLiveSpan();
  const liveSite = live?.site;
  const pending = Math.floor(live?.pending ?? 0);

  return useMemo(() => {
    const today = todayKey();
    const d = daily ?? [];
    const h = hourly ?? [];
    if (!liveSite || pending <= 0 || today < from || today > to) {
      return { daily: d, hourly: h, loaded: daily !== undefined };
    }
    const hour = new Date().getHours();
    const key = `${today}|${liveSite}`;
    const hasDaily = d.some((r) => r.key === key);
    const mergedDaily = hasDaily
      ? d.map((r) => (r.key === key ? { ...r, seconds: r.seconds + pending } : r))
      : [...d, { key, day: today, site: liveSite, seconds: pending, estimatedSeconds: 0 }];
    const hKey = `${today}|${hour}`;
    const hasHourly = h.some((r) => r.key === hKey);
    const mergedHourly = hasHourly
      ? h.map((r) => (r.key === hKey ? { ...r, seconds: r.seconds + pending } : r))
      : [...h, { key: hKey, day: today, hour, seconds: pending }];
    return { daily: mergedDaily, hourly: mergedHourly, loaded: daily !== undefined };
  }, [daily, hourly, liveSite, pending, from, to]);
}

export function useSessions(day: string): SessionRow[] {
  return useLiveQuery(() => sessionsOn(day), [day]) ?? [];
}

export function useThemeEffect(): void {
  const [pref] = useSetting(theme);
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = pref === 'dark' || ((pref ?? 'system') === 'system' && media.matches);
      document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    };
    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [pref]);
}
