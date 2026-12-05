/** `local:` persists; `session:` clears on browser quit. */

import { storage } from 'wxt/utils/storage';
import { DEFAULT_SPLIT_SITES, type CategoryOverrides } from './categories';

export type ThemePreference = 'system' | 'light' | 'dark';

export const trackingEnabled = storage.defineItem<boolean>('local:trackingEnabled', {
  fallback: true,
});

/** Epoch ms; null when not paused. */
export const pausedUntil = storage.defineItem<number | null>('local:pausedUntil', {
  fallback: null,
});

/** Seconds without input before away. Browser minimum is 15. */
export const idleThresholdSeconds = storage.defineItem<number>('local:idleThresholdSeconds', {
  fallback: 60,
});

export const countMediaWhenIdle = storage.defineItem<boolean>('local:countMediaWhenIdle', {
  fallback: true,
});

export const ignoredSites = storage.defineItem<string[]>('local:ignoredSites', {
  fallback: [],
});

export const splitSites = storage.defineItem<string[]>('local:splitSites', {
  fallback: DEFAULT_SPLIT_SITES,
});

export const categoryOverrides = storage.defineItem<CategoryOverrides>('local:categoryOverrides', {
  fallback: {},
});

export const dailyGoalMinutes = storage.defineItem<number>('local:dailyGoalMinutes', {
  fallback: 60,
});

export const theme = storage.defineItem<ThemePreference>('local:theme', {
  fallback: 'system',
});

export const badgeEnabled = storage.defineItem<boolean>('local:badgeEnabled', {
  fallback: false,
});

/** Older sessions are pruned; daily totals are kept. */
export const retentionDays = storage.defineItem<number>('local:retentionDays', {
  fallback: 90,
});

export const weekStartsOn = storage.defineItem<0 | 1>('local:weekStartsOn', {
  fallback: 1,
});

export const onboardingDone = storage.defineItem<boolean>('local:onboardingDone', {
  fallback: false,
});

export const installedAt = storage.defineItem<number | null>('local:installedAt', {
  fallback: null,
});

export interface HistoryImportResult {
  at: number;
  days: number;
  seconds: number;
}

export const historyImport = storage.defineItem<HistoryImportResult | null>('local:historyImport', {
  fallback: null,
});

export interface OpenSpan {
  site: string;
  /** Epoch ms of span start or last heartbeat roll. */
  since: number;
  /** Epoch ms the site was first focused; drives the live timer. */
  focusedAt: number;
}

export const openSpan = storage.defineItem<OpenSpan | null>('session:openSpan', {
  fallback: null,
});
