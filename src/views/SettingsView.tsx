import { Download, Plus, Upload, X } from 'lucide-react';
import { useRef, useState, type ReactNode } from 'react';
import { browser } from 'wxt/browser';
import { CATEGORIES, type CategoryId } from '@/core/categories';
import { exportAll, exportCsv, importAll, isExportBundle, wipeAll } from '@/core/db';
import { siteFromUrl } from '@/core/domain';
import {
  badgeEnabled,
  categoryOverrides,
  countMediaWhenIdle,
  dailyGoalMinutes,
  historyImport,
  idleThresholdSeconds,
  ignoredSites,
  retentionDays,
  splitSites,
  theme,
  weekStartsOn,
  type ThemePreference,
} from '@/core/settings';
import { todayKey } from '@/core/time';
import { Button, CategoryDot, ConfirmDialog, Segmented, Select, Switch, cx } from '@/ui/components';
import { useSetting } from '@/ui/hooks';
import { HistoryImportControl } from './HistoryImport';
import { PauseMenu, usePauseState } from './PauseMenu';

function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="grid gap-4 border-t border-line py-8 first:border-0 first:pt-0 md:grid-cols-[240px_minmax(0,1fr)] md:gap-10">
      <div>
        <h2 className="text-[15px] font-semibold text-ink">{title}</h2>
        {description && <p className="mt-1 text-[13px] text-ink-2">{description}</p>}
      </div>
      <div className="space-y-5">{children}</div>
    </section>
  );
}

function Row({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-6">
      <div>
        <p className="text-[13.5px] text-ink">{label}</p>
        {hint && <p className="mt-0.5 text-[12.5px] text-ink-3">{hint}</p>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function SiteListEditor({
  items,
  onChange,
  placeholder,
  emptyText,
}: {
  items: string[];
  onChange: (items: string[]) => void;
  placeholder: string;
  emptyText: string;
}) {
  const [draft, setDraft] = useState('');
  const add = () => {
    const site = siteFromUrl(draft.includes('://') ? draft : `https://${draft.trim()}`) ?? '';
    if (site && !items.includes(site)) onChange([...items, site].sort());
    setDraft('');
  };
  return (
    <div>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={placeholder}
          aria-label={placeholder}
          className="h-9 flex-1 rounded-md border border-line bg-surface px-3 text-[13.5px] placeholder:text-ink-3 hover:border-line-strong"
        />
        <Button type="submit" disabled={!draft.trim()}>
          <Plus size={14} /> Add
        </Button>
      </form>
      {items.length ? (
        <ul className="mt-3 flex flex-wrap gap-1.5">
          {items.map((site) => (
            <li key={site} className="inline-flex h-7 items-center gap-1 rounded-md border border-line bg-sunk pr-1 pl-2.5 text-[12.5px] text-ink">
              {site}
              <button
                type="button"
                aria-label={`Remove ${site}`}
                onClick={() => onChange(items.filter((s) => s !== site))}
                className="inline-flex h-5 w-5 items-center justify-center rounded text-ink-3 hover:bg-line hover:text-ink"
              >
                <X size={12} />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-[12.5px] text-ink-3">{emptyText}</p>
      )}
    </div>
  );
}

function download(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function SettingsView() {
  const [themePref] = useSetting(theme);
  const [badge] = useSetting(badgeEnabled);
  const [goal] = useSetting(dailyGoalMinutes);
  const [idle] = useSetting(idleThresholdSeconds);
  const [media] = useSetting(countMediaWhenIdle);
  const [ignored] = useSetting(ignoredSites);
  const [split] = useSetting(splitSites);
  const [overrides] = useSetting(categoryOverrides);
  const [retention] = useSetting(retentionDays);
  const [weekStart] = useSetting(weekStartsOn);
  const pause = usePauseState();
  const fileInput = useRef<HTMLInputElement>(null);
  const [importMessage, setImportMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const overrideEntries = Object.entries(overrides ?? {}).sort(([a], [b]) => a.localeCompare(b));

  return (
    <div>
      <header className="mb-8">
        <h1 className="semi-wide text-[28px] font-semibold tracking-[-0.01em] text-ink">Settings</h1>
      </header>

      <Section title="Tracking" description="What counts as time on a site.">
        <Row label={pause.label} hint={pause.paused ? 'No time is recorded while paused.' : 'Time is recorded for the tab you are looking at.'}>
          <PauseMenu variant="button" />
        </Row>
        <Row label="Count as away after" hint="Stops the clock when you leave the keyboard.">
          <Select
            label="Idle threshold"
            value={idle ?? 60}
            onChange={(v) => idleThresholdSeconds.setValue(v)}
            options={[
              { value: 30, label: '30 seconds' },
              { value: 60, label: '1 minute' },
              { value: 120, label: '2 minutes' },
              { value: 300, label: '5 minutes' },
              { value: 600, label: '10 minutes' },
            ]}
          />
        </Row>
        <Row label="Keep counting while media plays" hint="A lecture or video still counts when you are not typing.">
          <Switch label="Keep counting while media plays" checked={media ?? true} onChange={(v) => countMediaWhenIdle.setValue(v)} />
        </Row>
      </Section>

      <Section title="Goal" description="Your streak grows on each day you reach it.">
        <Row label="Daily focus goal" hint="Time on learning and work sites.">
          <Select
            label="Daily focus goal"
            value={goal ?? 60}
            onChange={(v) => dailyGoalMinutes.setValue(v)}
            options={[15, 30, 45, 60, 90, 120, 180, 240].map((m) => ({
              value: m,
              label: m < 60 ? `${m} minutes` : `${m / 60} ${m === 60 ? 'hour' : 'hours'}`,
            }))}
          />
        </Row>
      </Section>

      <Section title="Appearance">
        <Row label="Theme">
          <Segmented<ThemePreference>
            label="Theme"
            value={themePref ?? 'system'}
            onChange={(v) => theme.setValue(v)}
            options={[
              { value: 'system', label: 'System' },
              { value: 'light', label: 'Light' },
              { value: 'dark', label: 'Dark' },
            ]}
          />
        </Row>
        <Row label="Show today's time on the toolbar icon">
          <Switch label="Show today's time on the toolbar icon" checked={badge ?? false} onChange={(v) => badgeEnabled.setValue(v)} />
        </Row>
        <Row label="Week starts on">
          <Segmented<0 | 1>
            label="Week starts on"
            value={weekStart ?? 1}
            onChange={(v) => weekStartsOn.setValue(v)}
            options={[
              { value: 1, label: 'Monday' },
              { value: 0, label: 'Sunday' },
            ]}
          />
        </Row>
      </Section>

      <Section title="Sites" description="Sites you never want tracked, and sites whose subdomains count separately.">
        <div>
          <p className="mb-2 text-[13.5px] text-ink">Never track</p>
          <SiteListEditor
            items={ignored ?? []}
            onChange={(v) => ignoredSites.setValue(v)}
            placeholder="example.com"
            emptyText="Every site is tracked."
          />
        </div>
        <div>
          <p className="mb-2 text-[13.5px] text-ink">Count subdomains separately</p>
          <SiteListEditor
            items={split ?? []}
            onChange={(v) => splitSites.setValue(v)}
            placeholder="google.com"
            emptyText="Subdomains are grouped under their main site."
          />
          <p className="mt-2 text-[12.5px] text-ink-3">Applies to new time only.</p>
        </div>
      </Section>

      <Section title="Categories" description="Sites you moved to a different category. Change a site's category from the Sites page.">
        {overrideEntries.length ? (
          <ul className="divide-y divide-line rounded-lg border border-line bg-surface">
            {overrideEntries.map(([site, id]) => (
              <li key={site} className="flex items-center gap-3 px-3 py-2 text-[13.5px]">
                <span className="flex-1 text-ink">{site}</span>
                <span className="flex items-center gap-1.5 text-ink-2">
                  <CategoryDot id={id as CategoryId} />
                  {CATEGORIES[id as CategoryId].label}
                </span>
                <button
                  type="button"
                  aria-label={`Reset ${site} to its default category`}
                  title="Reset to default"
                  onClick={() => {
                    const next = { ...overrides };
                    delete next[site];
                    void categoryOverrides.setValue(next);
                  }}
                  className="inline-flex h-6 w-6 items-center justify-center rounded text-ink-3 hover:bg-sunk hover:text-ink"
                >
                  <X size={13} />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[13px] text-ink-3">All sites use the default categories.</p>
        )}
      </Section>

      <Section title="Your data" description="Saved only in this browser. Back up, restore or delete it at any time.">
        <div>
          <p className="text-[13.5px] text-ink">Import from browser history</p>
          <p className="mt-0.5 mb-3 text-[12.5px] text-ink-3">
            Estimate time for the days before you installed BrowsePing, using your browser history.
          </p>
          <HistoryImportControl />
        </div>
        <Row label="Keep detailed timelines for" hint="Daily totals are kept forever.">
          <Select
            label="Retention"
            value={retention ?? 90}
            onChange={(v) => retentionDays.setValue(v)}
            options={[
              { value: 30, label: '30 days' },
              { value: 90, label: '90 days' },
              { value: 180, label: '180 days' },
              { value: 365, label: '1 year' },
            ]}
          />
        </Row>
        <div className="flex flex-wrap gap-2">
          <Button onClick={async () => download(`browseping-${todayKey()}.json`, JSON.stringify(await exportAll()), 'application/json')}>
            <Download size={14} /> Export backup (JSON)
          </Button>
          <Button onClick={async () => download(`browseping-${todayKey()}.csv`, await exportCsv(), 'text/csv')}>
            <Download size={14} /> Export daily totals (CSV)
          </Button>
          <Button onClick={() => fileInput.current?.click()}>
            <Upload size={14} /> Restore from backup
          </Button>
          <input
            ref={fileInput}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (!file) return;
              try {
                const parsed: unknown = JSON.parse(await file.text());
                if (!isExportBundle(parsed)) throw new Error('This file is not a BrowsePing backup.');
                await importAll(parsed);
                setImportMessage({ ok: true, text: `Restored ${parsed.daily.length} daily records.` });
              } catch (err) {
                setImportMessage({ ok: false, text: err instanceof Error ? err.message : 'Could not read this file.' });
              }
            }}
          />
        </div>
        {importMessage && (
          <p className={cx('text-[13px]', importMessage.ok ? 'text-positive' : 'text-negative')}>{importMessage.text}</p>
        )}
        <div className="rounded-lg border border-line p-4">
          <Row label="Delete all data" hint="Deletes all recorded time.">
            <ConfirmDialog
              title="Delete all BrowsePing data?"
              description="All recorded time will be deleted. Your settings stay. This can't be undone."
              confirmLabel="Delete everything"
              onConfirm={async () => {
                await wipeAll();
                await historyImport.setValue(null);
              }}
              trigger={<Button variant="danger">Delete all data</Button>}
            />
          </Row>
        </div>
      </Section>

      <Section title="About">
        <p className="text-[13.5px] text-ink-2">
          BrowsePing {browser.runtime.getManifest().version}. Open source.
        </p>
        <a
          href="https://github.com/browseping/browser-extension"
          target="_blank"
          rel="noreferrer"
          className="text-[13.5px] font-medium text-navy hover:underline"
        >
          View the source on GitHub
        </a>
      </Section>
    </div>
  );
}
