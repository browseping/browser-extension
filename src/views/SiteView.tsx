import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowLeft, EyeOff, Trash2 } from 'lucide-react';
import { useMemo } from 'react';
import { categorize, type CategoryId } from '@/core/categories';
import { forgetSite, siteDaily, siteInfo, siteSessionsBetween } from '@/core/db';
import { hourBuckets } from '@/core/metrics';
import { categoryOverrides, ignoredSites } from '@/core/settings';
import { addDays, dayKey, dayRange, formatDayLong, formatDuration, formatHour, parseDay, todayKey } from '@/core/time';
import { HourBars, StackedBars } from '@/ui/charts';
import { Button, CategorySelect, ConfirmDialog, SiteIcon } from '@/ui/components';
import { useOverrides, useSetting } from '@/ui/hooks';
import type { Navigate } from './routes';

export function SiteView({ site, navigate }: { site: string; navigate: Navigate }) {
  const today = todayKey();
  const from30 = addDays(today, -29);
  const overrides = useOverrides();
  const [ignored] = useSetting(ignoredSites);
  const category = categorize(site, overrides);

  const daily = useLiveQuery(() => siteDaily(site, '0000-00-00', today), [site, today]) ?? [];
  const sessions = useLiveQuery(() => siteSessionsBetween(site, from30, today), [site, from30, today]) ?? [];
  const info = useLiveQuery(() => siteInfo(site), [site]);

  const days = useMemo(() => dayRange(from30, today), [from30, today]);
  const byDay = useMemo(() => {
    const out: Record<string, Partial<Record<CategoryId, number>>> = Object.fromEntries(days.map((d) => [d, {}]));
    for (const r of daily) if (out[r.day]) out[r.day] = { [category]: r.seconds };
    return out;
  }, [daily, days, category]);

  const sum = (from: string) => daily.filter((r) => r.day >= from).reduce((s, r) => s + r.seconds, 0);
  const hours = hourBuckets(sessions);
  const peak = hours.indexOf(Math.max(...hours));
  const isIgnored = ignored?.includes(site) ?? false;

  return (
    <div className="space-y-10">
      <header>
        <Button size="sm" variant="ghost" className="-ml-2" onClick={() => history.back()}>
          <ArrowLeft size={14} /> Back
        </Button>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <SiteIcon site={site} category={category} size={32} />
            <h1 className="semi-wide text-[28px] font-semibold tracking-[-0.01em] text-ink">{site}</h1>
          </div>
          <div className="flex items-center gap-2">
            <CategorySelect
              value={category}
              onChange={(id) => categoryOverrides.setValue({ ...overrides, [site]: id })}
            />
            <Button
              onClick={() =>
                ignoredSites.setValue(isIgnored ? (ignored ?? []).filter((s) => s !== site) : [...(ignored ?? []), site])
              }
            >
              <EyeOff size={14} /> {isIgnored ? 'Track this site' : 'Stop tracking'}
            </Button>
            <ConfirmDialog
              title={`Delete all data for ${site}?`}
              description="All time recorded on this site will be deleted. This can't be undone."
              confirmLabel="Delete site data"
              onConfirm={async () => {
                await forgetSite(site);
                navigate('sites');
              }}
              trigger={
                <Button variant="danger">
                  <Trash2 size={14} /> Delete data
                </Button>
              }
            />
          </div>
        </div>
        {isIgnored && <p className="mt-2 text-[13px] text-ink-2">This site is not being tracked.</p>}
      </header>

      <dl className="grid grid-cols-2 gap-6 sm:grid-cols-4">
        {[
          ['Today', sum(today)],
          ['Last 7 days', sum(addDays(today, -6))],
          ['Last 30 days', sum(from30)],
          ['All time', sum('0000-00-00')],
        ].map(([label, value]) => (
          <div key={label as string}>
            <dt className="text-[12.5px] text-ink-3">{label}</dt>
            <dd className="num semi-wide mt-0.5 text-[24px] font-semibold text-ink">{formatDuration(value as number)}</dd>
          </div>
        ))}
      </dl>

      <section>
        <h2 className="mb-3 text-[15px] font-semibold text-ink">Last 30 days</h2>
        <StackedBars
          days={days}
          byDay={byDay}
          height={160}
          labelFor={(d, i) => (i % 3 === 0 ? String(parseDay(d).getDate()) : '')}
          onSelect={(d) => navigate(`today/${d}`)}
        />
      </section>

      <section>
        <h2 className="mb-1 text-[15px] font-semibold text-ink">Time of day</h2>
        <p className="mb-3 text-[13px] text-ink-2">
          {sessions.length ? `Mostly around ${formatHour(peak)}, over the last 30 days.` : 'No sessions in the last 30 days.'}
        </p>
        <HourBars hours={hours} height={100} />
      </section>

      {info && (
        <p className="text-[13px] text-ink-3">
          First seen {formatDayLong(dayKey(info.firstSeen))}. Last visited {formatDayLong(dayKey(info.lastSeen))}.
        </p>
      )}
    </div>
  );
}
