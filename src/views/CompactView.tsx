import { LayoutDashboard, PanelRight } from 'lucide-react';
import { categorize } from '@/core/categories';
import { openDashboard, openSidePanel, sidePanelSupport } from '@/core/navigation';
import { formatClock, formatDuration, todayKey } from '@/core/time';
import { CategorySplit, DayRibbon, HourBars, SiteList } from '@/ui/charts';
import { Button, DeltaText, Logo, SiteIcon, cx } from '@/ui/components';
import { useLiveSpan, useOverrides, useSessions } from '@/ui/hooks';
import { useDayStats, useStreak } from './data';
import { FocusPanel } from './FocusPanel';
import { PauseMenu, usePauseState } from './PauseMenu';

/** Shared by the popup and side panel. */
export function CompactView({ surface }: { surface: 'popup' | 'sidepanel' }) {
  const today = todayKey();
  const stats = useDayStats(today);
  const streak = useStreak();
  const live = useLiveSpan();
  const sessions = useSessions(today);
  const overrides = useOverrides();
  const pause = usePauseState();
  const panel = surface === 'sidepanel';

  const openSite = (site: string) => {
    void openDashboard(`site/${site}`);
    if (!panel) window.close();
  };

  return (
    <div className={cx('flex flex-col bg-paper', panel ? 'min-h-screen' : 'h-[580px] w-[380px]')}>
      <header className="flex items-center justify-between border-b border-line bg-surface px-4 py-2.5">
        <Logo size={20} />
        <div className="flex items-center gap-0.5">
          <PauseMenu />
        </div>
      </header>

      <main className={cx('flex-1 space-y-5 px-4 pt-4 pb-5', !panel && 'overflow-y-auto')}>
        <div
          className={cx(
            'flex items-center gap-2.5 rounded-lg border border-line bg-surface px-3 py-2.5',
            !live && 'text-ink-2',
          )}
        >
          {live ? (
            <>
              <SiteIcon site={live.site} category={categorize(live.site, overrides)} size={18} />
              <span className="min-w-0 flex-1 truncate text-[13px] text-ink">{live.site}</span>
              <span className="ping-dot" aria-hidden />
              <span className="num text-[13px] font-medium text-ink" aria-label="Time on this site">
                {formatClock(live.onSite)}
              </span>
            </>
          ) : (
            <span className="text-[13px]">
              {pause.paused ? pause.label : 'Not tracking this page.'}
            </span>
          )}
        </div>

        <div>
          <p className="text-[12.5px] text-ink-3">Today</p>
          <p className="num wide text-[44px] leading-[1.05] font-semibold tracking-[-0.02em] text-ink">
            {formatDuration(stats.total)}
          </p>
          <p className="mt-1 min-h-[19px] text-[12.5px] text-ink-2">
            {stats.average > 0 ? <DeltaText current={stats.total} baseline={stats.average} /> : stats.total > 0 ? 'Your first day with BrowsePing.' : ''}
          </p>
        </div>

        <DayRibbon sessions={sessions} live={live} day={today} overrides={overrides} compact />

        <section>
          <h2 className="mb-1.5 text-[13px] font-semibold text-ink">Top sites</h2>
          {stats.sites.length ? (
            <SiteList sites={stats.sites} limit={panel ? 10 : 5} live={live?.site} onOpen={openSite} dense />
          ) : (
            <p className="text-[12.5px] text-ink-2">Your sites show up here after a minute or two of browsing.</p>
          )}
        </section>

        <FocusPanel focus={stats.focus} streak={streak} compact />

        {panel && stats.categories.length > 0 && (
          <section>
            <h2 className="mb-2 text-[13px] font-semibold text-ink">Categories</h2>
            <CategorySplit totals={stats.categories} />
          </section>
        )}

        {panel && stats.total > 0 && (
          <section>
            <h2 className="mb-2 text-[13px] font-semibold text-ink">When you browsed</h2>
            <HourBars hours={stats.hours} height={80} highlight={new Date().getHours()} />
          </section>
        )}
      </main>

      <footer className={cx('flex items-center gap-2 border-t border-line bg-surface px-4 pt-2.5 pb-1.5', panel && 'sticky bottom-0')}>
        <Button
          variant="primary"
          className="flex-1"
          onClick={async () => {
            await openDashboard();
            if (!panel) window.close();
          }}
        >
          <LayoutDashboard size={15} /> Open dashboard
        </Button>
        {!panel && sidePanelSupport() && (
          <Button
            onClick={async () => {
              if (await openSidePanel()) window.close();
            }}
          >
            <PanelRight size={15} /> Side panel
          </Button>
        )}
      </footer>
    </div>
  );
}
