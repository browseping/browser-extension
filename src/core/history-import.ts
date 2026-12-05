/**
 * History has visits, not durations: each visit gets the gap to the next one (max 5 min),
 * stored as estimated. Only pre-install time is imported.
 */

import { browser } from 'wxt/browser';
import { recordSpans, removeEstimated, type Span } from './db';
import { siteFromUrl } from './domain';
import { MS, dayKey } from './time';

export const IMPORT_DAYS = 90;
export const VISIT_CAP_MS = 5 * MS.minute;

export interface Visit {
  site: string;
  time: number;
}

/** Visits must be time-ordered. */
export function estimateSpans(visits: Visit[], end: number): Span[] {
  const sorted = [...visits].sort((a, b) => a.time - b.time);
  const spans: Span[] = [];
  for (let i = 0; i < sorted.length; i++) {
    const visit = sorted[i]!;
    const next = sorted[i + 1];
    const until = Math.min(next ? next.time : end, visit.time + VISIT_CAP_MS, end);
    if (until > visit.time) spans.push({ site: visit.site, start: visit.time, end: until, source: 'estimated' });
  }
  // Merge back-to-back spans on the same site.
  const merged: Span[] = [];
  for (const s of spans) {
    const last = merged[merged.length - 1];
    if (last && last.site === s.site && s.start - last.end < 1000) last.end = s.end;
    else merged.push({ ...s });
  }
  return merged;
}

export async function hasHistoryPermission(): Promise<boolean> {
  try {
    return await browser.permissions.contains({ permissions: ['history'] });
  } catch {
    return false;
  }
}

/** Requires a user gesture. */
export async function requestHistoryPermission(): Promise<boolean> {
  try {
    return await browser.permissions.request({ permissions: ['history'] });
  } catch {
    return false;
  }
}

export interface ImportOptions {
  end: number;
  splitSites: string[];
  ignored: string[];
  onProgress?: (done: number, total: number) => void;
}

export async function importHistory(options: ImportOptions): Promise<{ days: number; seconds: number }> {
  const start = options.end - IMPORT_DAYS * MS.day;
  const items = await browser.history.search({
    text: '',
    startTime: start,
    endTime: options.end,
    maxResults: 100_000,
  });

  const urls = items.map((item) => item.url).filter((url): url is string => !!url && /^https?:/.test(url));
  const visits: Visit[] = [];
  const BATCH = 25;

  for (let i = 0; i < urls.length; i += BATCH) {
    const batch = urls.slice(i, i + BATCH);
    const results = await Promise.all(batch.map((url) => browser.history.getVisits({ url }).catch(() => [])));
    results.forEach((list, j) => {
      const site = siteFromUrl(batch[j], options.splitSites);
      if (!site || options.ignored.includes(site)) return;
      for (const v of list) {
        if (v.visitTime && v.visitTime >= start && v.visitTime < options.end) visits.push({ site, time: v.visitTime });
      }
    });
    options.onProgress?.(Math.min(i + BATCH, urls.length), urls.length);
  }

  await removeEstimated();
  const spans = estimateSpans(visits, options.end);
  for (let i = 0; i < spans.length; i += 2000) {
    await recordSpans(spans.slice(i, i + 2000));
  }

  const days = new Set(spans.map((s) => dayKey(s.start))).size;
  const seconds = spans.reduce((sum, s) => sum + Math.round((s.end - s.start) / 1000), 0);
  return { days, seconds };
}
