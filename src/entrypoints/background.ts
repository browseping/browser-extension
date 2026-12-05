import { browser } from 'wxt/browser';
import { defineBackground } from 'wxt/utils/define-background';
import { dailyBetween, pruneSessions, recordSpans } from '@/core/db';
import { siteFromUrl } from '@/core/domain';
import { importHistory } from '@/core/history-import';
import { POPUP_PORT, isMessage, type ImportHistoryReply } from '@/core/messages';
import { openDashboard } from '@/core/navigation';
import {
  badgeEnabled,
  countMediaWhenIdle,
  historyImport,
  idleThresholdSeconds,
  ignoredSites,
  installedAt,
  openSpan,
  pausedUntil,
  retentionDays,
  splitSites,
  trackingEnabled,
} from '@/core/settings';
import { formatBadge, todayKey } from '@/core/time';
import { Tracker, attentionSite } from '@/core/tracker';

const HEARTBEAT = 'bp:heartbeat';
const PRUNE = 'bp:prune';

type IdleState = 'active' | 'idle' | 'locked';

export default defineBackground(() => {
  const tracker = new Tracker({
    now: Date.now,
    getSpan: () => openSpan.getValue(),
    setSpan: (span) => openSpan.setValue(span),
    record: (spans) => recordSpans(spans),
  });

  // Open popups keep timing on; see attentionSite.
  let openPopups = 0;
  browser.runtime.onConnect.addListener((port) => {
    if (port.name !== POPUP_PORT) return;
    openPopups++;
    void sync();
    port.onDisconnect.addListener(() => {
      openPopups = Math.max(0, openPopups - 1);
      void sync();
    });
  });

  async function currentSite(): Promise<string | null> {
    const [enabled, paused, threshold, media, ignored, split] = await Promise.all([
      trackingEnabled.getValue(),
      pausedUntil.getValue(),
      idleThresholdSeconds.getValue(),
      countMediaWhenIdle.getValue(),
      ignoredSites.getValue(),
      splitSites.getValue(),
    ]);

    const win = await browser.windows.getLastFocused().catch(() => null);
    const [tab] = win?.id !== undefined ? await browser.tabs.query({ active: true, windowId: win.id }) : [];

    let idleState: IdleState = 'active';
    try {
      idleState = (await browser.idle.queryState(Math.max(15, threshold))) as IdleState;
    } catch {
      // No idle API (Safari): window focus only.
    }

    return attentionSite({
      trackingEnabled: enabled,
      pausedUntil: paused,
      now: Date.now(),
      windowFocused: !!win?.focused,
      popupOpen: openPopups > 0,
      tab: tab ?? null,
      idleState,
      countMediaWhenIdle: media,
      site: siteFromUrl(tab?.url, split),
      ignored,
    });
  }

  const sync = () => tracker.sync(currentSite);

  async function refreshBadge(): Promise<void> {
    if (!(await badgeEnabled.getValue())) {
      await browser.action.setBadgeText({ text: '' });
      return;
    }
    const today = todayKey();
    const rows = await dailyBetween(today, today);
    const span = await openSpan.getValue();
    const live = span ? Math.max(0, (Date.now() - span.since) / 1000) : 0;
    const total = rows.reduce((sum, r) => sum + r.seconds, 0) + live;
    await browser.action.setBadgeBackgroundColor({ color: '#1D3A8A' });
    await browser.action.setBadgeText({ text: total >= 60 ? formatBadge(total) : '' });
  }

  async function setup(): Promise<void> {
    await browser.alarms.create(HEARTBEAT, { periodInMinutes: 1 });
    await browser.alarms.create(PRUNE, { delayInMinutes: 5, periodInMinutes: 720 });
    try {
      browser.idle.setDetectionInterval(Math.max(15, await idleThresholdSeconds.getValue()));
    } catch {
      // Idle API unavailable.
    }
    await tracker.discardStale();
    await sync();
    await refreshBadge();
  }

  browser.runtime.onInstalled.addListener(async ({ reason }) => {
    if (!(await installedAt.getValue())) await installedAt.setValue(Date.now());
    await setup();
    if (reason === 'install') {
      await browser.tabs.create({ url: browser.runtime.getURL('/welcome.html') });
    }
  });

  browser.runtime.onStartup.addListener(setup);

  browser.tabs.onActivated.addListener(sync);
  browser.tabs.onUpdated.addListener((_id, change, tab) => {
    if (tab.active && (change.url || change.status === 'complete' || change.audible !== undefined)) void sync();
  });
  browser.tabs.onRemoved.addListener(sync);
  browser.windows.onFocusChanged.addListener(sync);
  browser.idle?.onStateChanged.addListener(sync);

  browser.alarms.onAlarm.addListener(async (alarm) => {
    if (alarm.name === HEARTBEAT) {
      await tracker.sync(currentSite, { roll: true });
      await refreshBadge();
    } else if (alarm.name === PRUNE) {
      await pruneSessions(await retentionDays.getValue());
    }
  });

  for (const item of [trackingEnabled, pausedUntil, ignoredSites, splitSites, countMediaWhenIdle]) {
    item.watch(() => void sync());
  }
  idleThresholdSeconds.watch((seconds) => {
    try {
      browser.idle.setDetectionInterval(Math.max(15, seconds));
    } catch {
      // Idle API unavailable.
    }
  });
  badgeEnabled.watch(() => void refreshBadge());

  browser.commands?.onCommand.addListener((command) => {
    if (command === 'open-dashboard') void openDashboard();
  });

  browser.runtime.onMessage.addListener((message: unknown) => {
    if (!isMessage(message)) return undefined;
    switch (message.type) {
      case 'bp:sync':
        return tracker.sync(currentSite, { roll: true }).then(() => ({ ok: true }));
      case 'bp:refresh-badge':
        return refreshBadge().then(() => ({ ok: true }));
      case 'bp:import-history':
        return runHistoryImport();
    }
  });

  async function runHistoryImport(): Promise<ImportHistoryReply> {
    try {
      const [installed, split, ignored] = await Promise.all([
        installedAt.getValue(),
        splitSites.getValue(),
        ignoredSites.getValue(),
      ]);
      const result = await importHistory({ end: installed ?? Date.now(), splitSites: split, ignored });
      await historyImport.setValue({ at: Date.now(), ...result });
      return { ok: true, ...result };
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error.message : String(error) };
    }
  }
});
