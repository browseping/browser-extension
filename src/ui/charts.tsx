import { useMemo, useState, type ReactNode } from 'react';
import { CATEGORIES, CATEGORY_ORDER, categorize, type CategoryId, type CategoryOverrides } from '@/core/categories';
import type { SessionRow } from '@/core/db';
import type { CategoryTotal, SiteTotal } from '@/core/metrics';
import { addDays, dayRange, formatDuration, formatHour, parseDay, todayKey } from '@/core/time';
import { CategoryDot, SiteIcon, categoryColor, cx } from './components';
import type { LiveSpan } from './hooks';

const MINUTES_PER_DAY = 1440;

/** Axis max that splits into two even steps. */
function niceMax(seconds: number): number {
  const steps = [300, 900, 1800, 3600, 5400, 7200, 10800, 14400, 18000, 21600, 28800, 36000, 43200];
  const step = steps.find((v) => v * 2 >= seconds) ?? Math.ceil(seconds / 7200) * 3600;
  return step * 2;
}

const clockTime = (ms: number) =>
  new Date(ms).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });

function Tooltip({ x, children }: { x: number; children: ReactNode }) {
  return (
    <div
      role="status"
      className="pointer-events-none absolute -top-2 z-10 -translate-x-1/2 -translate-y-full rounded-md border border-line bg-surface px-2.5 py-1.5 text-[12px] whitespace-nowrap text-ink shadow-[0_6px_20px_rgba(14,26,58,0.12)]"
      style={{ left: `${Math.min(92, Math.max(8, x))}%` }}
    >
      {children}
    </div>
  );
}

interface Segment {
  site: string;
  start: number;
  end: number;
  category: CategoryId;
}

function toSegments(sessions: SessionRow[], live: LiveSpan | null, day: string, overrides: CategoryOverrides): Segment[] {
  const rows = sessions.map((s) => ({ site: s.site, start: s.start, end: s.end }));
  if (live && day === todayKey()) rows.push({ site: live.site, start: live.since, end: Date.now() });
  rows.sort((a, b) => a.start - b.start);

  const merged: Segment[] = [];
  for (const r of rows) {
    const last = merged[merged.length - 1];
    if (last && last.site === r.site && r.start - last.end < 90_000) {
      last.end = Math.max(last.end, r.end);
    } else {
      merged.push({ ...r, category: categorize(r.site, overrides) });
    }
  }
  return merged;
}

export function DayRibbon({
  sessions,
  live,
  day,
  overrides,
  compact = false,
}: {
  sessions: SessionRow[];
  live: LiveSpan | null;
  day: string;
  overrides: CategoryOverrides;
  compact?: boolean;
}) {
  const dayStart = parseDay(day).getTime();
  const segments = useMemo(() => toSegments(sessions, live, day, overrides), [sessions, live, day, overrides]);
  const [hover, setHover] = useState<{ x: number; seg: Segment } | null>(null);

  const pct = (ms: number) => ((ms - dayStart) / 60_000 / MINUTES_PER_DAY) * 100;
  const isToday = day === todayKey();
  const nowPct = pct(Date.now());

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const ms = dayStart + (x / 100) * MINUTES_PER_DAY * 60_000;
    const slack = (MINUTES_PER_DAY * 60_000 * 0.004) | 0;
    const seg = segments.find((s) => ms >= s.start - slack && ms <= s.end + slack);
    setHover(seg ? { x, seg } : null);
  };

  const summary = segments.length
    ? `Browsing timeline: ${segments.length} stretches between ${clockTime(segments[0]!.start)} and ${clockTime(segments[segments.length - 1]!.end)}.`
    : 'No browsing recorded on this day.';

  return (
    <figure>
      <div
        className={cx('relative rounded-md bg-sunk', compact ? 'h-6' : 'h-11')}
        onMouseMove={onMove}
        onMouseLeave={() => setHover(null)}
        role="img"
        aria-label={summary}
      >
        {[3, 6, 9, 12, 15, 18, 21].map((h) => (
          <span
            key={h}
            aria-hidden
            className={cx('absolute inset-y-0 w-px', h % 6 === 0 ? 'bg-line-strong' : 'bg-line')}
            style={{ left: `${(h / 24) * 100}%` }}
          />
        ))}
        {segments.map((s) => (
          <span
            key={`${s.site}-${s.start}`}
            aria-hidden
            className={cx(
              'absolute inset-y-[3px] rounded-[2px] transition-opacity',
              hover && hover.seg !== s && 'opacity-35',
            )}
            style={{
              left: `${pct(s.start)}%`,
              width: `max(2px, ${pct(s.end) - pct(s.start)}%)`,
              background: categoryColor(s.category),
            }}
          />
        ))}
        {isToday && nowPct >= 0 && nowPct <= 100 && (
          <span aria-hidden className="absolute -inset-y-1 w-0.5 rounded-full bg-ping" style={{ left: `${nowPct}%` }}>
            <span className="ping-dot absolute -top-[5px] left-1/2 -translate-x-1/2" />
          </span>
        )}
        {hover && (
          <Tooltip x={hover.x}>
            <span className="font-medium">{hover.seg.site}</span>
            <span className="num text-ink-2">
              {'  '}
              {clockTime(hover.seg.start)} to {clockTime(hover.seg.end)}
            </span>
          </Tooltip>
        )}
      </div>
      <div className={cx('num relative mt-1.5 text-[11.5px] text-ink-3', compact ? 'h-4' : 'h-4')}>
        {(compact ? [0, 12, 24] : [0, 6, 12, 18, 24]).map((h) => (
          <span
            key={h}
            className={cx(
              'absolute',
              h === 0 ? 'left-0' : h === 24 ? 'right-0' : '-translate-x-1/2',
            )}
            style={h > 0 && h < 24 ? { left: `${(h / 24) * 100}%` } : undefined}
          >
            {formatHour(h)}
          </span>
        ))}
      </div>
    </figure>
  );
}

export function HourBars({ hours, height = 120, highlight }: { hours: number[]; height?: number; highlight?: number }) {
  const max = Math.max(...hours, 1);
  const [hover, setHover] = useState<number | null>(null);
  const peak = hours.indexOf(Math.max(...hours));

  return (
    <figure>
      <div
        className="relative flex items-end gap-[3px]"
        style={{ height }}
        role="img"
        aria-label={
          max > 1 ? `Busiest hour: ${formatHour(peak)} with ${formatDuration(hours[peak] ?? 0)}.` : 'No hourly data yet.'
        }
        onMouseLeave={() => setHover(null)}
      >
        <span aria-hidden className="absolute inset-x-0 bottom-0 h-px bg-line" />
        <span aria-hidden className="absolute inset-x-0 top-1/2 h-px bg-line/70" />
        {hours.map((v, h) => (
          <div key={h} className="relative flex h-full flex-1 items-end" onMouseEnter={() => setHover(h)}>
            <div
              className={cx(
                'w-full rounded-t-[3px] transition-opacity',
                v > 0 ? 'bg-navy' : 'bg-transparent',
                hover !== null && hover !== h && 'opacity-40',
                highlight === h && hover === null && 'bg-ping',
              )}
              style={{ height: `${(v / max) * 100}%`, minHeight: v > 0 ? 2 : 0 }}
            />
          </div>
        ))}
        {hover !== null && (
          <Tooltip x={((hover + 0.5) / 24) * 100}>
            <span className="font-medium">{formatHour(hover)}</span>
            <span className="num text-ink-2">{'  '}{formatDuration(hours[hover] ?? 0)}</span>
          </Tooltip>
        )}
      </div>
      <div className="num relative mt-1.5 h-4 text-[11.5px] text-ink-3">
        {[0, 6, 12, 18].map((h) => (
          <span key={h} className="absolute" style={{ left: `${(h / 24) * 100}%` }}>
            {formatHour(h)}
          </span>
        ))}
      </div>
    </figure>
  );
}

export function StackedBars({
  days,
  byDay,
  labelFor,
  height = 200,
  onSelect,
}: {
  days: string[];
  byDay: Record<string, Partial<Record<CategoryId, number>>>;
  labelFor: (day: string, index: number) => string;
  height?: number;
  onSelect?: (day: string) => void;
}) {
  const totals = days.map((d) => Object.values(byDay[d] ?? {}).reduce((a, b) => a + (b ?? 0), 0));
  const max = niceMax(Math.max(...totals, 1));
  const [hover, setHover] = useState<number | null>(null);
  const today = todayKey();
  const gap = days.length > 14 ? 3 : 10;

  return (
    <figure>
      <div className="flex gap-3">
        <div className="num flex flex-col justify-between pb-0 text-right text-[11.5px] text-ink-3" style={{ height }}>
          <span>{formatDuration(max)}</span>
          <span>{formatDuration(max / 2)}</span>
          <span>0</span>
        </div>
        <div className="flex-1">
          <div
            className="relative flex items-end"
            style={{ height, gap }}
            onMouseLeave={() => setHover(null)}
            role="img"
            aria-label={`Daily browsing time. Highest: ${formatDuration(max)}.`}
          >
            <span aria-hidden className="absolute inset-x-0 top-0 h-px bg-line/70" />
            <span aria-hidden className="absolute inset-x-0 top-1/2 h-px bg-line/70" />
            <span aria-hidden className="absolute inset-x-0 bottom-0 h-px bg-line" />
            {days.map((d, i) => {
              const cats = byDay[d] ?? {};
              return (
                <button
                  key={d}
                  type="button"
                  aria-label={`${d}: ${formatDuration(totals[i] ?? 0)}`}
                  onMouseEnter={() => setHover(i)}
                  onFocus={() => setHover(i)}
                  onClick={() => onSelect?.(d)}
                  className={cx(
                    'relative flex h-full flex-1 flex-col-reverse justify-start',
                    onSelect ? 'cursor-pointer' : 'cursor-default',
                  )}
                >
                  <span
                    className={cx(
                      'flex w-full flex-col-reverse overflow-hidden rounded-t-[3px] transition-opacity',
                      hover !== null && hover !== i && 'opacity-45',
                    )}
                    style={{ height: `${((totals[i] ?? 0) / max) * 100}%` }}
                  >
                    {CATEGORY_ORDER.filter((c) => (cats[c] ?? 0) > 0).map((c) => (
                      <span
                        key={c}
                        className="block w-full"
                        style={{ height: `${((cats[c] ?? 0) / (totals[i] || 1)) * 100}%`, background: categoryColor(c) }}
                      />
                    ))}
                  </span>
                </button>
              );
            })}
            {hover !== null && (totals[hover] ?? 0) > 0 && (
              <Tooltip x={((hover + 0.5) / days.length) * 100}>
                <div className="font-medium">
                  {parseDay(days[hover]!).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}
                  <span className="num ml-2 text-ink-2">{formatDuration(totals[hover] ?? 0)}</span>
                </div>
                <div className="mt-1 space-y-0.5">
                  {CATEGORY_ORDER.filter((c) => (byDay[days[hover]!]?.[c] ?? 0) > 0).map((c) => (
                    <div key={c} className="flex items-center gap-1.5 text-ink-2">
                      <CategoryDot id={c} size={7} />
                      {CATEGORIES[c].label}
                      <span className="num ml-auto pl-3">{formatDuration(byDay[days[hover]!]?.[c] ?? 0)}</span>
                    </div>
                  ))}
                </div>
              </Tooltip>
            )}
          </div>
          <div className="num mt-2 flex text-[11.5px] text-ink-3" style={{ gap }}>
            {days.map((d, i) => (
              <span key={d} className={cx('flex-1 text-center', d === today && 'font-semibold text-ink')}>
                {labelFor(d, i)}
              </span>
            ))}
          </div>
        </div>
      </div>
    </figure>
  );
}

export function Heatmap({
  from,
  to,
  values,
  onSelect,
  unit = 'browsing',
}: {
  from: string;
  to: string;
  values: Record<string, number>;
  onSelect?: (day: string) => void;
  unit?: string;
}) {
  const [hover, setHover] = useState<string | null>(null);

  const { weeks, thresholds, months } = useMemo(() => {
    const first = parseDay(from);
    const start = addDays(from, -((first.getDay() + 6) % 7)); // Monday-first
    const all = dayRange(start, to);
    const cols: string[][] = [];
    for (let i = 0; i < all.length; i += 7) cols.push(all.slice(i, i + 7));
    const nonZero = Object.values(values).filter((v) => v > 0).sort((a, b) => a - b);
    const q = (p: number) => nonZero[Math.floor(p * (nonZero.length - 1))] ?? 0;
    const labels: { col: number; label: string }[] = [];
    cols.forEach((col, i) => {
      const firstOfMonth = col.find((d) => d.endsWith('-01') && d >= from);
      if (firstOfMonth) labels.push({ col: i, label: parseDay(firstOfMonth).toLocaleDateString(undefined, { month: 'short' }) });
    });
    return { weeks: cols, thresholds: [q(0.25), q(0.5), q(0.75)], months: labels };
  }, [from, to, values]);

  const level = (v: number) => (v <= 0 ? 0 : v <= thresholds[0]! ? 1 : v <= thresholds[1]! ? 2 : v <= thresholds[2]! ? 3 : 4);
  const grid = {
    display: 'grid',
    gridTemplateColumns: `28px repeat(${weeks.length}, minmax(0, 1fr))`,
    gap: 3,
  } as const;
  const weekdays = ['Mon', '', 'Wed', '', 'Fri', '', ''];

  return (
    <figure className="pb-1">
      <div style={grid} onMouseLeave={() => setHover(null)}>
        <span />
        {weeks.map((_, i) => (
          <span key={`m${i}`} className="h-4 overflow-visible text-[11.5px] whitespace-nowrap text-ink-3">
            {months.find((m) => m.col === i)?.label ?? ''}
          </span>
        ))}
        {weekdays.map((label, row) => [
          <span key={`l${row}`} className="flex items-center text-[10.5px] leading-none text-ink-3">
            {label}
          </span>,
          ...weeks.map((col) => {
            const d = col[row];
            if (!d) return <span key={`e${row}-${col[0]}`} />;
            const inRange = d >= from && d <= to;
            const v = values[d] ?? 0;
            return (
              <button
                key={d}
                type="button"
                disabled={!inRange}
                aria-label={`${d}: ${formatDuration(v)}`}
                onMouseEnter={() => setHover(d)}
                onFocus={() => setHover(d)}
                onClick={() => onSelect?.(d)}
                className={cx('aspect-square w-full rounded-[3px]', !inRange && 'invisible')}
                style={{
                  background: `var(--heat-${level(v)})`,
                  outline: hover === d ? '1.5px solid var(--ink)' : undefined,
                  outlineOffset: 1,
                }}
              />
            );
          }),
        ])}
      </div>
      <div className="mt-3 flex items-center justify-between gap-4 text-[12px] text-ink-3">
        <span className="num min-h-[18px] text-ink-2">
          {hover
            ? `${parseDay(hover).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}: ${
                (values[hover] ?? 0) > 0 ? `${formatDuration(values[hover] ?? 0)} ${unit}` : `no ${unit}`
              }`
            : ''}
        </span>
        <span className="flex items-center gap-1">
          Less
          {[0, 1, 2, 3, 4].map((l) => (
            <span key={l} className="inline-block h-[10px] w-[10px] rounded-[2px]" style={{ background: `var(--heat-${l})` }} />
          ))}
          More
        </span>
      </div>
    </figure>
  );
}

export function CategorySplit({ totals, limit }: { totals: CategoryTotal[]; limit?: number }) {
  const shown = limit ? totals.slice(0, limit) : totals;
  return (
    <div>
      <div className="flex h-2.5 gap-[2px] overflow-hidden rounded-full" aria-hidden>
        {totals.map((t) => (
          <span key={t.id} style={{ width: `${t.share * 100}%`, background: categoryColor(t.id) }} />
        ))}
      </div>
      <ul className="mt-3 space-y-1.5">
        {shown.map((t) => (
          <li key={t.id} className="flex items-center gap-2 text-[13px]">
            <CategoryDot id={t.id} />
            <span className="text-ink">{CATEGORIES[t.id].label}</span>
            <span className="num ml-auto text-ink-2">{formatDuration(t.seconds)}</span>
            <span className="num w-10 text-right text-ink-3">{Math.round(t.share * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function SiteList({
  sites,
  limit,
  live,
  onOpen,
  dense = false,
}: {
  sites: SiteTotal[];
  limit?: number;
  live?: string | null;
  onOpen?: (site: string) => void;
  dense?: boolean;
}) {
  const shown = limit ? sites.slice(0, limit) : sites;
  const max = Math.max(...shown.map((s) => s.seconds), 1);
  return (
    <ul className={cx(dense ? 'space-y-0.5' : 'space-y-1')}>
      {shown.map((s) => {
        const Row = onOpen ? 'button' : 'div';
        return (
          <li key={s.site}>
            <Row
              {...(onOpen ? { type: 'button' as const, onClick: () => onOpen(s.site) } : {})}
              className={cx(
                'group flex w-full items-center gap-3 rounded-md text-left',
                dense ? 'px-1.5 py-1' : 'px-2 py-1.5',
                onOpen && 'hover:bg-sunk',
              )}
            >
              <SiteIcon site={s.site} category={s.category} size={dense ? 18 : 20} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="truncate text-[13.5px] text-ink">{s.site}</span>
                  {live === s.site && <span className="ping-dot shrink-0" aria-label="Active now" />}
                </div>
                <div className="mt-1 h-[3px] rounded-full bg-sunk">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${(s.seconds / max) * 100}%`, background: categoryColor(s.category) }}
                  />
                </div>
              </div>
              <span className="num min-w-16 shrink-0 text-right text-[13px] whitespace-nowrap text-ink-2">{formatDuration(s.seconds)}</span>
            </Row>
          </li>
        );
      })}
    </ul>
  );
}
