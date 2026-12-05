import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { CATEGORIES, CATEGORY_ORDER, type CategoryId } from '@/core/categories';
import { categoryOverrides } from '@/core/settings';
import { addDays, formatDuration, todayKey } from '@/core/time';
import { CategoryDot, CategorySelect, Empty, Segmented, SiteIcon, categoryColor, cx } from '@/ui/components';
import { useOverrides } from '@/ui/hooks';
import { useRangeStats } from './data';
import type { Navigate } from './routes';

type Range = 7 | 30 | 365;

export function SitesView({ navigate }: { navigate: Navigate }) {
  const [range, setRange] = useState<Range>(30);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<CategoryId | 'all'>('all');
  const today = todayKey();
  const stats = useRangeStats(addDays(today, -(range - 1)), today);
  const overrides = useOverrides();

  const total = stats.total || 1;
  const rows = useMemo(
    () =>
      stats.sites.filter(
        (s) => (category === 'all' || s.category === category) && s.site.includes(query.trim().toLowerCase()),
      ),
    [stats.sites, category, query],
  );

  const setSiteCategory = (site: string, id: CategoryId) =>
    categoryOverrides.setValue({ ...overrides, [site]: id });

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="semi-wide text-[28px] font-semibold tracking-[-0.01em] text-ink">Sites</h1>
          <p className="mt-1 text-[14px] text-ink-2">
            <span className="num">{stats.sites.length}</span> sites,{' '}
            <span className="num">{formatDuration(stats.total)}</span> in the last {range === 365 ? 'year' : `${range} days`}.
          </p>
        </div>
        <Segmented
          label="Time range"
          value={range}
          onChange={setRange}
          options={[
            { value: 7, label: '7 days' },
            { value: 30, label: '30 days' },
            { value: 365, label: '12 months' },
          ]}
        />
      </header>

      <div className="flex flex-wrap items-center gap-3">
        <label className="relative flex-1">
          <span className="sr-only">Search sites</span>
          <Search size={15} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-3" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search sites"
            className="h-9 w-full min-w-[200px] rounded-md border border-line bg-surface pr-3 pl-9 text-[13.5px] placeholder:text-ink-3 hover:border-line-strong"
          />
        </label>
        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Filter by category">
          {(['all', ...CATEGORY_ORDER] as const).map((id) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={category === id}
              onClick={() => setCategory(id)}
              className={cx(
                'inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-[12.5px] font-medium transition-colors',
                category === id ? 'border-navy bg-navy-soft text-ink' : 'border-line bg-surface text-ink-2 hover:text-ink',
              )}
            >
              {id !== 'all' && <CategoryDot id={id} size={7} />}
              {id === 'all' ? 'All' : CATEGORIES[id].label}
            </button>
          ))}
        </div>
      </div>

      {rows.length === 0 ? (
        <Empty title={stats.sites.length ? 'No matching sites' : 'No sites yet'}>
          {stats.sites.length ? 'Try a different search or category.' : 'Sites appear here as you browse.'}
        </Empty>
      ) : (
        <div className="overflow-hidden rounded-xl border border-line bg-surface">
          <table className="w-full text-[13.5px]">
            <thead>
              <tr className="border-b border-line text-left text-[12.5px] text-ink-3">
                <th className="py-2.5 pr-3 pl-4 font-medium">Site</th>
                <th className="px-3 py-2.5 font-medium">Category</th>
                <th className="hidden px-3 py-2.5 font-medium md:table-cell">Share</th>
                <th className="py-2.5 pr-4 pl-3 text-right font-medium">Time</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((s) => (
                <tr key={s.site} className="border-b border-line last:border-0 hover:bg-sunk/60">
                  <td className="py-2 pr-3 pl-4">
                    <button
                      type="button"
                      onClick={() => navigate(`site/${s.site}`)}
                      className="flex items-center gap-3 text-left text-ink hover:underline"
                    >
                      <SiteIcon site={s.site} category={s.category} />
                      {s.site}
                    </button>
                  </td>
                  <td className="px-3 py-2">
                    <CategorySelect value={s.category} onChange={(id) => setSiteCategory(s.site, id)} />
                  </td>
                  <td className="hidden w-[30%] px-3 py-2 md:table-cell">
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 flex-1 rounded-full bg-sunk">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${(s.seconds / total) * 100}%`, background: categoryColor(s.category) }}
                        />
                      </div>
                      <span className="num w-10 text-right text-[12.5px] text-ink-3">
                        {((s.seconds / total) * 100).toFixed(s.seconds / total < 0.1 ? 1 : 0)}%
                      </span>
                    </div>
                  </td>
                  <td className="num py-2 pr-4 pl-3 text-right text-ink-2">{formatDuration(s.seconds)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
