/**
 * One open span (site + start) at a time. Events are queued to avoid races;
 * a 1-minute heartbeat commits the open span.
 */

import { MS } from './time';
import type { Span } from './db';
import type { OpenSpan } from './settings';

/** Older open spans missed heartbeats and are not credited. */
export const STALE_SPAN_MS = 3 * MS.minute;

/** Returning to the same site within this gap keeps its live timer. */
export const RESUME_GAP_MS = 15_000;

export interface TrackerDeps {
  now: () => number;
  getSpan: () => Promise<OpenSpan | null>;
  setSpan: (span: OpenSpan | null) => Promise<void>;
  record: (spans: Span[]) => Promise<void>;
}

export class Tracker {
  private queue: Promise<unknown> = Promise.resolve();
  private lastClosed: { site: string; at: number; focusedAt: number } | null = null;

  constructor(private readonly deps: TrackerDeps) {}

  private run<T>(task: () => Promise<T>): Promise<T> {
    const next = this.queue.then(task, task);
    this.queue = next.catch(() => undefined);
    return next;
  }

  /** With `roll`, commits and reopens an unchanged site. */
  sync(resolve: () => Promise<string | null>, options: { roll?: boolean } = {}): Promise<void> {
    return this.run(async () => {
      const site = await resolve();
      const current = await this.deps.getSpan();
      if (current && current.site === site) {
        if (options.roll) await this.rollOpen(current);
        return;
      }
      await this.commitOpen(current);
      if (site) {
        const now = this.deps.now();
        const resumed = this.lastClosed?.site === site && now - this.lastClosed.at <= RESUME_GAP_MS;
        await this.deps.setSpan({ site, since: now, focusedAt: resumed ? this.lastClosed!.focusedAt : now });
      }
    });
  }

  pause(): Promise<void> {
    return this.run(async () => {
      await this.commitOpen(await this.deps.getSpan());
    });
  }

  /** Discards a span left by a crash or restart. */
  discardStale(): Promise<void> {
    return this.run(async () => {
      const span = await this.deps.getSpan();
      if (span && this.deps.now() - span.since > STALE_SPAN_MS) {
        await this.deps.setSpan(null);
      }
    });
  }

  private async commitOpen(span: OpenSpan | null): Promise<void> {
    if (!span) return;
    await this.deps.setSpan(null);
    const now = this.deps.now();
    this.lastClosed = { site: span.site, at: now, focusedAt: span.focusedAt };
    const elapsed = now - span.since;
    if (elapsed > 0 && elapsed <= STALE_SPAN_MS) {
      await this.deps.record([{ site: span.site, start: span.since, end: now }]);
    }
  }

  private async rollOpen(span: OpenSpan): Promise<void> {
    const now = this.deps.now();
    const elapsed = now - span.since;
    if (elapsed > 0 && elapsed <= STALE_SPAN_MS) {
      await this.deps.record([{ site: span.site, start: span.since, end: now }]);
      await this.deps.setSpan({ ...span, since: now });
    } else {
      // Missed heartbeats (e.g. sleep): the gap is not credited.
      await this.deps.setSpan({ ...span, since: now, focusedAt: now });
    }
  }
}

export interface AttentionInput {
  trackingEnabled: boolean;
  pausedUntil: number | null;
  now: number;
  windowFocused: boolean;
  /** The popup takes focus; the window behind it still counts as focused. */
  popupOpen?: boolean;
  tab: { url?: string; incognito?: boolean; audible?: boolean } | null;
  idleState: 'active' | 'idle' | 'locked';
  countMediaWhenIdle: boolean;
  site: string | null;
  ignored: string[];
}

export function attentionSite(input: AttentionInput): string | null {
  if (!input.trackingEnabled) return null;
  if (input.pausedUntil && input.pausedUntil > input.now) return null;
  if (!(input.windowFocused || input.popupOpen) || !input.tab) return null;
  if (input.tab.incognito) return null;
  if (input.idleState === 'locked') return null;
  if (input.idleState === 'idle' && !(input.countMediaWhenIdle && input.tab.audible)) return null;
  if (!input.site) return null;
  if (input.ignored.includes(input.site)) return null;
  return input.site;
}
