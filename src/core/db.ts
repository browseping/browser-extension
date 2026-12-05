/** Raw sessions (pruned) plus daily and hourly totals (kept). */

import Dexie, { type Table } from 'dexie';
import { dayKey, MS, startOfDay } from './time';

export type SpanSource = 'measured' | 'estimated';

export interface SessionRow {
  id?: number;
  site: string;
  start: number;
  end: number;
  seconds: number;
  day: string;
  hour: number;
  source: SpanSource;
}

export interface DailyRow {
  key: string;
  day: string;
  site: string;
  seconds: number;
  /** Part of `seconds` estimated by the history import. */
  estimatedSeconds: number;
}

export interface HourlyRow {
  key: string;
  day: string;
  hour: number;
  seconds: number;
}

export interface SiteRow {
  site: string;
  firstSeen: number;
  lastSeen: number;
}

export class BrowsePingDB extends Dexie {
  sessions!: Table<SessionRow, number>;
  daily!: Table<DailyRow, string>;
  hourly!: Table<HourlyRow, string>;
  sites!: Table<SiteRow, string>;

  constructor(name = 'browseping') {
    super(name);
    this.version(1).stores({
      sessions: '++id, day, site, start, source, [day+site]',
      daily: '&key, day, site, [site+day]',
      hourly: '&key, day',
      sites: '&site, firstSeen, lastSeen',
    });
  }
}

export const db = new BrowsePingDB();

const dailyKey = (day: string, site: string) => `${day}|${site}`;
const hourlyKey = (day: string, hour: number) => `${day}|${hour}`;

/** Shorter spans are not counted. */
export const MIN_SPAN_SECONDS = 2;

export interface Span {
  site: string;
  start: number;
  end: number;
  source?: SpanSource;
}

/** Splits at hour boundaries, including midnight. */
export function splitByHour(start: number, end: number): { start: number; end: number }[] {
  const slices: { start: number; end: number }[] = [];
  let cursor = start;
  let guard = 0;
  while (cursor < end && guard++ < 10_000) {
    const boundary = new Date(cursor);
    boundary.setMinutes(0, 0, 0);
    boundary.setHours(boundary.getHours() + 1);
    const sliceEnd = Math.min(boundary.getTime(), end);
    slices.push({ start: cursor, end: sliceEnd });
    cursor = sliceEnd;
  }
  return slices;
}

/** Drops short spans; writes are atomic. */
export async function recordSpans(spans: Span[], database: BrowsePingDB = db): Promise<void> {
  const valid = spans.filter(
    (span) => span.site && span.end > span.start && (span.end - span.start) / 1000 >= MIN_SPAN_SECONDS,
  );
  if (valid.length === 0) return;

  await database.transaction('rw', [database.sessions, database.daily, database.hourly, database.sites], async () => {
    const dailyAdds = new Map<string, { day: string; site: string; seconds: number; estimated: number }>();
    const hourlyAdds = new Map<string, { day: string; hour: number; seconds: number }>();
    const siteSeen = new Map<string, { first: number; last: number }>();
    const sessionRows: SessionRow[] = [];

    for (const span of valid) {
      const source = span.source ?? 'measured';
      for (const slice of splitByHour(span.start, span.end)) {
        const seconds = Math.round((slice.end - slice.start) / 1000);
        if (seconds <= 0) continue;
        const day = dayKey(slice.start);
        const hour = new Date(slice.start).getHours();

        sessionRows.push({ site: span.site, start: slice.start, end: slice.end, seconds, day, hour, source });

        const dk = dailyKey(day, span.site);
        const d = dailyAdds.get(dk) ?? { day, site: span.site, seconds: 0, estimated: 0 };
        d.seconds += seconds;
        if (source === 'estimated') d.estimated += seconds;
        dailyAdds.set(dk, d);

        const hk = hourlyKey(day, hour);
        const h = hourlyAdds.get(hk) ?? { day, hour, seconds: 0 };
        h.seconds += seconds;
        hourlyAdds.set(hk, h);
      }
      const seen = siteSeen.get(span.site) ?? { first: span.start, last: span.end };
      seen.first = Math.min(seen.first, span.start);
      seen.last = Math.max(seen.last, span.end);
      siteSeen.set(span.site, seen);
    }

    await database.sessions.bulkAdd(sessionRows);

    const existingDaily = await database.daily.bulkGet([...dailyAdds.keys()]);
    await database.daily.bulkPut(
      [...dailyAdds.entries()].map(([key, add], i) => ({
        key,
        day: add.day,
        site: add.site,
        seconds: (existingDaily[i]?.seconds ?? 0) + add.seconds,
        estimatedSeconds: (existingDaily[i]?.estimatedSeconds ?? 0) + add.estimated,
      })),
    );

    const existingHourly = await database.hourly.bulkGet([...hourlyAdds.keys()]);
    await database.hourly.bulkPut(
      [...hourlyAdds.entries()].map(([key, add], i) => ({
        key,
        day: add.day,
        hour: add.hour,
        seconds: (existingHourly[i]?.seconds ?? 0) + add.seconds,
      })),
    );

    const existingSites = await database.sites.bulkGet([...siteSeen.keys()]);
    await database.sites.bulkPut(
      [...siteSeen.entries()].map(([site, seen], i) => ({
        site,
        firstSeen: Math.min(existingSites[i]?.firstSeen ?? seen.first, seen.first),
        lastSeen: Math.max(existingSites[i]?.lastSeen ?? seen.last, seen.last),
      })),
    );
  });
}

export function dailyBetween(from: string, to: string, database: BrowsePingDB = db): Promise<DailyRow[]> {
  return database.daily.where('day').between(from, to, true, true).toArray();
}

export function hourlyBetween(from: string, to: string, database: BrowsePingDB = db): Promise<HourlyRow[]> {
  return database.hourly.where('day').between(from, to, true, true).toArray();
}

export function sessionsOn(day: string, database: BrowsePingDB = db): Promise<SessionRow[]> {
  return database.sessions.where('day').equals(day).sortBy('start');
}

export function siteDaily(site: string, from: string, to: string, database: BrowsePingDB = db): Promise<DailyRow[]> {
  return database.daily.where('[site+day]').between([site, from], [site, to], true, true).toArray();
}

export function siteSessionsBetween(
  site: string,
  from: string,
  to: string,
  database: BrowsePingDB = db,
): Promise<SessionRow[]> {
  return database.sessions.where('[day+site]').between([from, site], [to, site], true, true)
    .filter((row) => row.site === site)
    .toArray();
}

export function siteInfo(site: string, database: BrowsePingDB = db): Promise<SiteRow | undefined> {
  return database.sites.get(site);
}

export async function firstDay(database: BrowsePingDB = db): Promise<string | null> {
  const first = await database.daily.orderBy('day').first();
  return first?.day ?? null;
}

export async function hasAnyData(database: BrowsePingDB = db): Promise<boolean> {
  return (await database.daily.count()) > 0;
}

/** Daily and hourly totals are kept. */
export function pruneSessions(days: number, now = Date.now(), database: BrowsePingDB = db): Promise<number> {
  const cutoff = startOfDay(now - days * MS.day);
  return database.sessions.where('start').below(cutoff).delete();
}

export async function forgetSite(site: string, database: BrowsePingDB = db): Promise<void> {
  await database.transaction('rw', [database.sessions, database.daily, database.hourly, database.sites], async () => {
    const rows = await database.daily.where('site').equals(site).toArray();
    await database.sessions.where('site').equals(site).delete();
    await database.daily.where('site').equals(site).delete();
    await database.sites.delete(site);

    // Hourly rows are not per site: scale each affected day down proportionally.
    for (const row of rows) {
      const hours = await database.hourly.where('day').equals(row.day).toArray();
      const dayTotal = hours.reduce((sum, h) => sum + h.seconds, 0);
      if (dayTotal <= 0) continue;
      const remaining = await database.daily.where('day').equals(row.day).toArray();
      const remainingTotal = remaining.reduce((sum, r) => sum + r.seconds, 0);
      const ratio = dayTotal > 0 ? remainingTotal / dayTotal : 0;
      await database.hourly.bulkPut(hours.map((h) => ({ ...h, seconds: Math.round(h.seconds * ratio) })));
    }
  });
}

export async function wipeAll(database: BrowsePingDB = db): Promise<void> {
  await database.transaction('rw', [database.sessions, database.daily, database.hourly, database.sites], async () => {
    await Promise.all([
      database.sessions.clear(),
      database.daily.clear(),
      database.hourly.clear(),
      database.sites.clear(),
    ]);
  });
}

export async function removeEstimated(database: BrowsePingDB = db): Promise<void> {
  const estimated = await database.sessions.where('source').equals('estimated').toArray();
  await database.transaction('rw', [database.sessions, database.daily, database.hourly], async () => {
    await database.sessions.where('source').equals('estimated').delete();
    const daily = await database.daily.filter((r) => r.estimatedSeconds > 0).toArray();
    for (const row of daily) {
      const seconds = row.seconds - row.estimatedSeconds;
      if (seconds <= 0) await database.daily.delete(row.key);
      else await database.daily.put({ ...row, seconds, estimatedSeconds: 0 });
    }
    const hourAdj = new Map<string, number>();
    for (const s of estimated) {
      const k = hourlyKey(s.day, s.hour);
      hourAdj.set(k, (hourAdj.get(k) ?? 0) + s.seconds);
    }
    for (const [key, secs] of hourAdj) {
      const row = await database.hourly.get(key);
      if (!row) continue;
      const left = row.seconds - secs;
      if (left <= 0) await database.hourly.delete(key);
      else await database.hourly.put({ ...row, seconds: left });
    }
  });
}

export interface ExportBundle {
  format: 'browseping.export';
  version: 1;
  exportedAt: string;
  daily: DailyRow[];
  hourly: HourlyRow[];
  sessions: SessionRow[];
  sites: SiteRow[];
}

export async function exportAll(database: BrowsePingDB = db): Promise<ExportBundle> {
  const [daily, hourly, sessions, sites] = await Promise.all([
    database.daily.toArray(),
    database.hourly.toArray(),
    database.sessions.toArray(),
    database.sites.toArray(),
  ]);
  return {
    format: 'browseping.export',
    version: 1,
    exportedAt: new Date().toISOString(),
    daily,
    hourly,
    sessions: sessions.map(({ id: _id, ...rest }) => rest),
    sites,
  };
}

export function isExportBundle(value: unknown): value is ExportBundle {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Partial<ExportBundle>;
  return (
    v.format === 'browseping.export' &&
    v.version === 1 &&
    Array.isArray(v.daily) &&
    Array.isArray(v.hourly) &&
    Array.isArray(v.sessions)
  );
}

/** Replaces all data. */
export async function importAll(bundle: ExportBundle, database: BrowsePingDB = db): Promise<void> {
  await database.transaction('rw', [database.sessions, database.daily, database.hourly, database.sites], async () => {
    await Promise.all([
      database.sessions.clear(),
      database.daily.clear(),
      database.hourly.clear(),
      database.sites.clear(),
    ]);
    await database.daily.bulkPut(bundle.daily.map((r) => ({ ...r, estimatedSeconds: r.estimatedSeconds ?? 0 })));
    await database.hourly.bulkPut(bundle.hourly);
    await database.sessions.bulkAdd(bundle.sessions.map(({ id: _id, ...rest }) => rest));
    if (Array.isArray(bundle.sites)) await database.sites.bulkPut(bundle.sites);
  });
}

/** One row per day and site. */
export async function exportCsv(database: BrowsePingDB = db): Promise<string> {
  const rows = await database.daily.orderBy('day').toArray();
  const lines = ['date,site,seconds,minutes,estimated_seconds'];
  for (const r of rows) {
    const site = r.site.includes(',') ? `"${r.site}"` : r.site;
    lines.push(`${r.day},${site},${r.seconds},${(r.seconds / 60).toFixed(1)},${r.estimatedSeconds}`);
  }
  return lines.join('\n');
}
