import { HardDrive, Pin, ShieldCheck, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { openDashboard } from '@/core/navigation';
import { dailyGoalMinutes, onboardingDone } from '@/core/settings';
import { Button, Logo, Segmented } from '@/ui/components';
import { useSetting } from '@/ui/hooks';
import { HistoryImportControl } from '@/views/HistoryImport';

const FACTS: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: HardDrive, title: 'Stays in your browser', text: 'Everything BrowsePing records is saved in this browser and is not sent anywhere. No sign-up needed.' },
  { icon: ShieldCheck, title: 'Only site names', text: 'BrowsePing saves names like github.com, never the pages you open or what you type.' },
  { icon: Pin, title: 'Pin it to your toolbar', text: 'Open the extensions menu and pin BrowsePing to see today at a glance.' },
];

export function Welcome() {
  const [goal] = useSetting(dailyGoalMinutes);
  const [imported, setImported] = useState(false);

  return (
    <div className="min-h-screen px-6 py-12 md:py-20">
      <div className="mx-auto max-w-[640px]">
        <Logo size={28} />
        <h1 className="wide mt-10 text-[40px] leading-[1.1] font-semibold tracking-[-0.02em] text-ink">
          See where your browsing time goes.
        </h1>
        <p className="mt-4 max-w-[56ch] text-[15px] text-ink-2">
          BrowsePing is already running. It counts time on the tab you are using and pauses when you step
          away.
        </p>

        <ul className="mt-10 grid gap-6 sm:grid-cols-3">
          {FACTS.map(({ icon: Icon, title, text }) => (
            <li key={title}>
              <Icon size={18} className="text-navy" aria-hidden />
              <p className="mt-2 text-[13.5px] font-semibold text-ink">{title}</p>
              <p className="mt-1 text-[13px] text-ink-2">{text}</p>
            </li>
          ))}
        </ul>

        <div className="mt-12 divide-y divide-line rounded-xl border border-line bg-surface">
          <section className="p-6">
            <h2 className="text-[15px] font-semibold text-ink">Add your past browsing</h2>
            <p className="mt-1 mb-4 text-[13.5px] text-ink-2">
              Optional. See your past browsing right away, estimated from your browser history. Your browser will ask
              for permission first.
            </p>
            <HistoryImportControl onDone={() => setImported(true)} />
            {imported && <p className="mt-3 text-[13px] text-positive">Done. Your past days are in the dashboard.</p>}
          </section>

          <section className="p-6">
            <h2 className="text-[15px] font-semibold text-ink">Daily focus goal</h2>
            <p className="mt-1 mb-4 text-[13.5px] text-ink-2">
              Time on learning and work sites. Reach it each day to build a streak. You can change it later.
            </p>
            <Segmented
              label="Daily focus goal"
              value={goal ?? 60}
              onChange={(v) => dailyGoalMinutes.setValue(v)}
              options={[
                { value: 30, label: '30 min' },
                { value: 60, label: '1 hour' },
                { value: 120, label: '2 hours' },
                { value: 180, label: '3 hours' },
              ]}
            />
          </section>
        </div>

        <div className="mt-8 flex items-center gap-3">
          <Button
            variant="primary"
            onClick={async () => {
              await onboardingDone.setValue(true);
              await openDashboard();
              window.close();
            }}
          >
            Open dashboard
          </Button>
          <span className="text-[13px] text-ink-3">Or just keep browsing.</span>
        </div>
      </div>
    </div>
  );
}
