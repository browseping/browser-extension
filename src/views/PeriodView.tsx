import { ChevronLeft, ChevronRight } from 'lucide-react';
import { weekStartsOn } from '@/core/settings';
import {
  addDays,
  addMonths,
  endOfMonth,
  formatDayShort,
  formatDuration,
  formatMonth,
  formatWeekday,
  parseDay,
  startOfMonth,
  startOfWeek,
  todayKey,
} from '@/core/time';
import { CategorySplit, HourBars, SiteList, StackedBars } from '@/ui/charts';
import { Button, DeltaText, Empty, IconButton, Panel, SectionHeader } from '@/ui/components';
import { useSetting } from '@/ui/hooks';
import { useRangeStats } from './data';
import { FocusPanel } from './FocusPanel';
import type { Navigate } from './routes';

export function PeriodView({ kind, day, navigate }: { kind: 'week' | 'month'; day: string; navigate: Navigate }) {
  const [weekStart] = useSetting(weekStartsOn);
  const today = todayKey();
  const from = kind === 'week' ? startOfWeek(day, weekStart ?? 1) : startOfMonth(day);
  const to = kind === 'week' ? addDays(from, 6) : endOfMonth(from);
  const stats = useRangeStats(from, to);
  const isCurrent = today >= from && today <= to;

  const prev = kind === 'week' ? addDays(from, -7) : addMonths(from, -1);
  const next = kind === 'week' ? addDays(from, 7) : addMonths(from, 1);

  const title =
    kind === 'month'
      ? formatMonth(from)
      : isCurrent
        ? 'This week'
        : `${formatDayShort(from)} to ${formatDayShort(to)}`;

  const busiest = Object.entries(stats.byDay).sort((a, b) => b[1] - a[1])[0];
  const noun = kind === 'week' ? 'last week' : 'last month';
  // Compare a partial current period with the same number of days last period.
  const prevComparable = isCurrent ? (stats.previousTotal / stats.days.length) * stats.elapsedDays : stats.previousTotal;

  return (
    <div className="space-y-10">
      <header>
        <div className="flex items-center gap-1">
          <h1 className="text-[15px] font-medium text-ink-2">{title}</h1>
          <div className="ml-2 flex items-center">
            <IconButton label={`Previous ${kind}`} onClick={() => navigate(`${kind}/${prev}`)}>
              <ChevronLeft size={16} />
            </IconButton>
            <IconButton label={`Next ${kind}`} disabled={next > today} onClick={() => navigate(`${kind}/${next}`)}>
              <ChevronRight size={16} />
            </IconButton>
            {!isCurrent && (
              <Button size="sm" variant="ghost" onClick={() => navigate(kind)}>
                Back to this {kind}
              </Button>
            )}
          </div>
        </div>
        <div className="mt-2 flex flex-wrap items-end gap-x-12 gap-y-4">
          <div>
            <p className="num wide text-[64px] leading-[1] font-semibold tracking-[-0.02em] text-ink">
              {formatDuration(stats.total)}
            </p>
            <p className="mt-3 text-[14px] text-ink-2">
              {stats.previousTotal > 0 ? (
                <DeltaText current={stats.total} baseline={prevComparable} noun={isCurrent ? `${noun} at this point` : noun} />
              ) : (
                `${stats.activeDays} ${stats.activeDays === 1 ? 'day' : 'days'} with browsing`
              )}
            </p>
          </div>
          <dl className="flex gap-10 pb-1">
            <div>
              <dt className="text-[12.5px] text-ink-3">Daily average</dt>
              <dd className="num semi-wide mt-0.5 text-[20px] font-semibold text-ink">{formatDuration(stats.dailyAverage)}</dd>
            </div>
            {busiest && busiest[1] > 0 && (
              <div>
                <dt className="text-[12.5px] text-ink-3">Busiest day</dt>
                <dd className="semi-wide mt-0.5 text-[20px] font-semibold text-ink">
                  {kind === 'week' ? formatWeekday(busiest[0], 'short') : formatDayShort(busiest[0])}
                  <span className="num ml-2 text-[13px] font-medium text-ink-3">{formatDuration(busiest[1])}</span>
                </dd>
              </div>
            )}
          </dl>
        </div>
      </header>

      <section>
        <StackedBars
          days={stats.days}
          byDay={stats.byDayCategory}
          height={kind === 'week' ? 220 : 180}
          labelFor={(d, i) =>
            kind === 'week' ? formatWeekday(d, 'short') : i % 2 === 0 || stats.days.length < 20 ? String(parseDay(d).getDate()) : ''
          }
          onSelect={(d) => d <= today && navigate(`today/${d}`)}
        />
      </section>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <section>
          <SectionHeader title="Top sites" />
          {stats.sites.length ? (
            <SiteList sites={stats.sites} limit={10} onOpen={(site) => navigate(`site/${site}`)} />
          ) : (
            <Empty title="Nothing recorded">No browsing in this {kind}.</Empty>
          )}
        </section>
        <div className="space-y-6">
          <FocusPanel focus={stats.focus} streak={null} />
          {stats.categories.length > 0 && (
            <Panel className="p-5">
              <SectionHeader title="Categories" />
              <CategorySplit totals={stats.categories} />
            </Panel>
          )}
        </div>
      </div>

      <section>
        <SectionHeader title="When you browse" />
        <HourBars hours={stats.hours} />
      </section>
    </div>
  );
}
