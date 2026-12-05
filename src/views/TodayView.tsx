import { ChevronLeft, ChevronRight } from 'lucide-react';
import { addDays, formatDayLong, formatDuration, formatHour, todayKey } from '@/core/time';
import { peakHour } from '@/core/metrics';
import { DayRibbon, HourBars, CategorySplit, SiteList } from '@/ui/charts';
import { Button, DeltaText, Empty, IconButton, Panel, SectionHeader, cx } from '@/ui/components';
import { useLiveSpan, useOverrides, useSessions } from '@/ui/hooks';
import { useDayStats, useStreak } from './data';
import { FocusPanel } from './FocusPanel';
import type { Navigate } from './routes';

export function TodayView({ day, navigate }: { day: string; navigate: Navigate }) {
  const today = todayKey();
  const isToday = day === today;
  const stats = useDayStats(day);
  const streak = useStreak();
  const live = useLiveSpan();
  const sessions = useSessions(day);
  const overrides = useOverrides();
  const peak = peakHour(stats.hours);

  return (
    <div className="space-y-10">
      <header>
        <div className="flex items-center gap-1">
          <h1 className="text-[15px] font-medium text-ink-2">{isToday ? `Today, ${formatDayLong(day)}` : formatDayLong(day)}</h1>
          <div className="ml-2 flex items-center">
            <IconButton label="Previous day" onClick={() => navigate(`today/${addDays(day, -1)}`)}>
              <ChevronLeft size={16} />
            </IconButton>
            <IconButton label="Next day" disabled={isToday} onClick={() => navigate(`today/${addDays(day, 1)}`)}>
              <ChevronRight size={16} />
            </IconButton>
            {!isToday && (
              <Button size="sm" variant="ghost" onClick={() => navigate('today')}>
                Back to today
              </Button>
            )}
          </div>
        </div>
        <p className="num wide mt-2 text-[64px] leading-[1] font-semibold tracking-[-0.02em] text-ink">
          {formatDuration(stats.total)}
        </p>
        <p className="mt-3 text-[14px] text-ink-2">
          {stats.total === 0 ? (
            isToday ? 'Nothing yet today. Time appears here as you browse.' : 'No browsing recorded on this day.'
          ) : stats.average > 0 ? (
            <>
              <DeltaText current={stats.total} baseline={stats.average} />.
            </>
          ) : (
            'Your first day with BrowsePing.'
          )}
          {peak !== null && stats.total > 0 && <span className="text-ink-3"> Busiest around {formatHour(peak)}.</span>}
          {stats.estimated > 0 && <span className="text-ink-3"> Includes estimates from your browser history.</span>}
        </p>
      </header>

      <DayRibbon sessions={sessions} live={isToday ? live : null} day={day} overrides={overrides} />

      <div className="grid gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <section>
          <SectionHeader
            title="Top sites"
            action={
              stats.sites.length > 8 && (
                <Button size="sm" variant="ghost" onClick={() => navigate('sites')}>
                  See all {stats.sites.length}
                </Button>
              )
            }
          />
          {stats.sites.length ? (
            <SiteList
              sites={stats.sites}
              limit={8}
              live={isToday ? live?.site : null}
              onOpen={(site) => navigate(`site/${site}`)}
            />
          ) : (
            <Empty title={isToday ? 'Tracking has started' : 'Nothing recorded'}>
              {isToday ? 'Your sites show up here after a minute or two of browsing.' : 'Pick another day.'}
            </Empty>
          )}
        </section>

        <div className="space-y-6">
          <FocusPanel focus={stats.focus} streak={isToday ? streak : null} />
          {stats.categories.length > 0 && (
            <Panel className="p-5">
              <SectionHeader title="Categories" />
              <CategorySplit totals={stats.categories} />
            </Panel>
          )}
        </div>
      </div>

      <section className={cx(stats.total === 0 && 'opacity-60')}>
        <SectionHeader title="When you browsed" />
        <HourBars hours={stats.hours} highlight={isToday ? new Date().getHours() : undefined} />
      </section>
    </div>
  );
}
