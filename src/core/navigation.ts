
import { browser } from 'wxt/browser';

/** Reuses an open dashboard tab. */
export async function openDashboard(route = ''): Promise<void> {
  const base = browser.runtime.getURL('/dashboard.html');
  const url = route ? `${base}#/${route.replace(/^#?\/?/, '')}` : base;
  const existing = await browser.tabs.query({ url: `${base}*` }).catch(() => []);
  const tab = existing[0];
  if (tab?.id !== undefined) {
    await browser.tabs.update(tab.id, { active: true, ...(route ? { url } : {}) });
    if (tab.windowId !== undefined) await browser.windows.update(tab.windowId, { focused: true });
    return;
  }
  await browser.tabs.create({ url });
}

interface ChromeSidePanel {
  open: (options: { windowId: number }) => Promise<void>;
}
interface FirefoxSidebar {
  open: () => Promise<void>;
}

export function sidePanelSupport(): 'chrome' | 'firefox' | null {
  const b = browser as unknown as { sidePanel?: ChromeSidePanel; sidebarAction?: FirefoxSidebar };
  if (b.sidePanel?.open) return 'chrome';
  if (b.sidebarAction?.open) return 'firefox';
  return null;
}

/** Requires a user gesture. */
export async function openSidePanel(): Promise<boolean> {
  const b = browser as unknown as { sidePanel?: ChromeSidePanel; sidebarAction?: FirefoxSidebar };
  try {
    if (b.sidePanel?.open) {
      const win = await browser.windows.getCurrent();
      if (win.id === undefined) return false;
      await b.sidePanel.open({ windowId: win.id });
      return true;
    }
    if (b.sidebarAction?.open) {
      await b.sidebarAction.open();
      return true;
    }
  } catch {
    return false;
  }
  return false;
}
