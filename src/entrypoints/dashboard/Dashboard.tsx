import { CalendarDays, CalendarRange, Clock3, Globe, LayoutGrid, Lock, Settings, type LucideIcon } from 'lucide-react';
import { formatClock } from '@/core/time';
import { Logo, cx } from '@/ui/components';
import { useLiveSpan } from '@/ui/hooks';
import { PeriodView } from '@/views/PeriodView';
import { SettingsView } from '@/views/SettingsView';
import { SitesView } from '@/views/SitesView';
import { SiteView } from '@/views/SiteView';
import { TodayView } from '@/views/TodayView';
import { YearView } from '@/views/YearView';
import { usePauseState } from '@/views/PauseMenu';
import { useHashRoute, type Route } from '@/views/routes';

const NAV: { view: Route['view']; label: string; icon: LucideIcon }[] = [
  { view: 'today', label: 'Today', icon: Clock3 },
  { view: 'week', label: 'Week', icon: CalendarRange },
  { view: 'month', label: 'Month', icon: CalendarDays },
  { view: 'year', label: 'Year', icon: LayoutGrid },
  { view: 'sites', label: 'Sites', icon: Globe },
  { view: 'settings', label: 'Settings', icon: Settings },
];

function LiveStatus() {
  const live = useLiveSpan();
  const pause = usePauseState();
  return (
    <div className="rounded-lg border border-line bg-paper px-3 py-2.5 text-[12.5px]">
      {live ? (
        <>
          <div className="flex items-center gap-2 text-ink-2">
            <span className="ping-dot" aria-hidden /> Now
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <span className="truncate text-ink">{live.site}</span>
            <span className="num text-ink-2">{formatClock(live.onSite)}</span>
          </div>
        </>
      ) : (
        <span className="text-ink-2">{pause.paused ? pause.label : 'Not tracking right now'}</span>
      )}
    </div>
  );
}

export function Dashboard() {
  const [route, navigate] = useHashRoute();
  const active = route.view === 'site' ? 'sites' : route.view;

  return (
    <div className="min-h-screen md:flex">
      <nav
        aria-label="Sections"
        className="sticky top-0 z-20 flex shrink-0 flex-col border-b border-line bg-surface md:h-screen md:w-[220px] md:border-r md:border-b-0"
      >
        <div className="flex items-center px-5 py-4 md:py-5">
          <Logo />
        </div>
        <ul className="flex gap-0.5 overflow-x-auto px-3 pb-2 md:flex-col md:pb-0">
          {NAV.map(({ view, label, icon: Icon }) => (
            <li key={view}>
              <a
                href={`#/${view}`}
                aria-current={active === view ? 'page' : undefined}
                className={cx(
                  'flex h-9 items-center gap-2.5 rounded-md px-2.5 text-[13.5px] whitespace-nowrap transition-colors',
                  active === view ? 'bg-navy-soft font-medium text-ink' : 'text-ink-2 hover:bg-sunk hover:text-ink',
                )}
              >
                <Icon size={16} className={active === view ? 'text-navy' : 'text-ink-3'} aria-hidden />
                {label}
              </a>
            </li>
          ))}
        </ul>
        <div className="mt-auto hidden space-y-3 p-3 md:block">
          <LiveStatus />
          <p className="flex items-start gap-2 px-1 text-[12px] leading-snug text-ink-3">
            <Lock size={13} className="mt-[2px] shrink-0" aria-hidden />
            Your data stays in this browser.
          </p>
        </div>
      </nav>

      <main className="min-w-0 flex-1 px-6 py-8 md:px-12 md:py-12">
        <div className="mx-auto max-w-[1080px]">
          {route.view === 'today' && <TodayView day={route.day} navigate={navigate} />}
          {route.view === 'week' && <PeriodView kind="week" day={route.day} navigate={navigate} />}
          {route.view === 'month' && <PeriodView kind="month" day={route.day} navigate={navigate} />}
          {route.view === 'year' && <YearView year={route.year} navigate={navigate} />}
          {route.view === 'sites' && <SitesView navigate={navigate} />}
          {route.view === 'site' && <SiteView site={route.site} navigate={navigate} />}
          {route.view === 'settings' && <SettingsView />}
        </div>
      </main>
    </div>
  );
}
