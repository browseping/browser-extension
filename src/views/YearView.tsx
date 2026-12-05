import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { computeStreak } from '@/core/metrics';
import { dailyGoalMinutes } from '@/core/settings';
import { formatDuration, todayKey } from '@/core/time';
import { CategorySplit, Heatmap, SiteList } from '@/ui/charts';
import { Empty, IconButton, Panel, SectionHeader, Segmented } from '@/ui/components';
import { useSetting } from '@/ui/hooks';
import { useRangeStats } from './data';
import type { Navigate } from './routes';

export function YearView({ year, navigate }: { year: number; navigate: Navigate }) {
  const [mode, setMode] = useState<'all' | 'focus'>('all');
  const [goal] = useSetting(dailyGoalMinutes);
  const today = todayKey();
  const from = `${year}-01-01`;
  const end = `${year}-12-31`;
  const to = end < today ? end : today;
  const stats = useRangeStats(from, to);
  const currentYear = new Date().getFullYear();

  const values = mode === 'all' ? stats.byDay : stats.focusByDay;
  const longest = computeStreak(stats.focusByDay, stats.days, goal ?? 60).longest;

  const monthTotals = Array.from({ length: 12 }, (_, m) => {
    const prefix = `${year}-${String(m + 1).padStart(2, '0')}`;
    return Object.entries(stats.byDay)
      .filter(([d]) => d.startsWith(prefix))
      .reduce((s, [, v]) => s + v, 0);
  });
  const maxMonth = Math.max(...monthTotals, 1);

  return (
    <div className="space-y-10">
      <header>
        <div className="flex items-center gap-1">
          <h1 className="text-[15px] font-medium text-ink-2">{year}</h1>
          <div className="ml-2 flex items-center">
            <IconButton label="Previous year" onClick={() => navigate(`year/${year - 1}`)}>
              <ChevronLeft size={16} />
            </IconButton>
            <IconButton label="Next year" disabled={year >= currentYear} onClick={() => navigate(`year/${year + 1}`)}>
              <ChevronRight size={16} />
            </IconButton>
          </div>
        </div>
        <div className="mt-2 flex flex-wrap items-end gap-x-12 gap-y-4">
          <p className="num wide text-[64px] leading-[1] font-semibold tracking-[-0.02em] text-ink">
            {formatDuration(stats.total)}
          </p>
          <dl className="flex gap-10 pb-1">
            <div>
              <dt className="text-[12.5px] text-ink-3">Days with browsing</dt>
              <dd className="num semi-wide mt-0.5 text-[20px] font-semibold text-ink">{stats.activeDays}</dd>
            </div>
            <div>
              <dt className="text-[12.5px] text-ink-3">Daily average</dt>
              <dd className="num semi-wide mt-0.5 text-[20px] font-semibold text-ink">{formatDuration(stats.dailyAverage)}</dd>
            </div>
            <div>
              <dt className="text-[12.5px] text-ink-3">Longest focus streak</dt>
              <dd className="num semi-wide mt-0.5 text-[20px] font-semibold text-ink">
                {longest} {longest === 1 ? 'day' : 'days'}
              </dd>
            </div>
          </dl>
        </div>
      </header>

      <section>
        <SectionHeader
          title={mode === 'all' ? 'Every day this year' : 'Focus time this year'}
          action={
            <Segmented
              label="Heatmap measure"
              value={mode}
              onChange={setMode}
              options={[
                { value: 'all', label: 'All time' },
                { value: 'focus', label: 'Focus time' },
              ]}
            />
          }
        />
        <Panel className="p-5">
          <Heatmap
            from={from}
            to={end}
            values={values}
            unit={mode === 'all' ? 'browsing' : 'focus'}
            onSelect={(d) => d <= today && navigate(`today/${d}`)}
          />
        </Panel>
      </section>

      <section>
        <SectionHeader title="By month" />
        <div className="grid grid-cols-12 items-end gap-2" style={{ height: 120 }}>
          {monthTotals.map((v, m) => (
            <button
              key={m}
              type="button"
              aria-label={`${new Date(year, m).toLocaleDateString(undefined, { month: 'long' })}: ${formatDuration(v)}`}
              title={formatDuration(v)}
              onClick={() => navigate(`month/${year}-${String(m + 1).padStart(2, '0')}-01`)}
              className="group flex h-full flex-col justify-end"
            >
              <span
                className="block w-full rounded-t-[3px] bg-navy transition-opacity group-hover:opacity-80"
                style={{ height: `${(v / maxMonth) * 100}%`, minHeight: v > 0 ? 2 : 0 }}
              />
            </button>
          ))}
        </div>
        <div className="mt-2 grid grid-cols-12 gap-2 text-center text-[11.5px] text-ink-3">
          {monthTotals.map((_, m) => (
            <span key={m}>{new Date(year, m).toLocaleDateString(undefined, { month: 'short' })}</span>
          ))}
        </div>
      </section>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <section>
          <SectionHeader title="Top sites of the year" />
          {stats.sites.length ? (
            <SiteList sites={stats.sites} limit={10} onOpen={(site) => navigate(`site/${site}`)} />
          ) : (
            <Empty title="Nothing recorded">No browsing in {year}.</Empty>
          )}
        </section>
        {stats.categories.length > 0 && (
          <Panel className="h-fit p-5">
            <SectionHeader title="Categories" />
            <CategorySplit totals={stats.categories} />
          </Panel>
        )}
      </div>
    </div>
  );
}
