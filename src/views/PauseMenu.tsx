import * as Menu from '@radix-ui/react-dropdown-menu';
import { Pause, Play } from 'lucide-react';
import { addDays, parseDay, todayKey, MS } from '@/core/time';
import { pausedUntil, trackingEnabled } from '@/core/settings';
import { Button, IconButton } from '@/ui/components';
import { useNow, useSetting } from '@/ui/hooks';

const FOREVER = Number.MAX_SAFE_INTEGER;

export function usePauseState() {
  const [enabled] = useSetting(trackingEnabled);
  const [until] = useSetting(pausedUntil);
  const now = useNow(15_000);
  const paused = enabled === false || (until !== null && until !== undefined && until > now);
  const resume = async () => {
    await trackingEnabled.setValue(true);
    await pausedUntil.setValue(null);
  };
  const label =
    enabled === false || until === FOREVER
      ? 'Paused'
      : until && until > now
        ? `Paused until ${new Date(until).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}`
        : 'Tracking';
  return { paused, resume, label };
}

const itemClass =
  'flex h-8 cursor-default items-center rounded-md px-2.5 text-[13px] text-ink outline-none data-[highlighted]:bg-sunk';

export function PauseMenu({ variant = 'icon' }: { variant?: 'icon' | 'button' }) {
  const { paused, resume } = usePauseState();

  if (paused) {
    return variant === 'icon' ? (
      <IconButton label="Resume tracking" onClick={resume}>
        <Play size={16} />
      </IconButton>
    ) : (
      <Button onClick={resume}>
        <Play size={14} /> Resume tracking
      </Button>
    );
  }

  return (
    <Menu.Root>
      <Menu.Trigger asChild>
        {variant === 'icon' ? (
          <IconButton label="Pause tracking">
            <Pause size={16} />
          </IconButton>
        ) : (
          <Button>
            <Pause size={14} /> Pause tracking
          </Button>
        )}
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content
          align="end"
          sideOffset={6}
          className="z-50 min-w-[180px] rounded-lg border border-line bg-surface p-1 shadow-[0_10px_30px_rgba(14,26,58,0.14)]"
        >
          <Menu.Item className={itemClass} onSelect={() => pausedUntil.setValue(Date.now() + MS.hour)}>
            Pause for 1 hour
          </Menu.Item>
          <Menu.Item
            className={itemClass}
            onSelect={() => pausedUntil.setValue(parseDay(addDays(todayKey(), 1)).getTime())}
          >
            Pause until tomorrow
          </Menu.Item>
          <Menu.Separator className="my-1 h-px bg-line" />
          <Menu.Item className={itemClass} onSelect={() => pausedUntil.setValue(FOREVER)}>
            Pause until I resume
          </Menu.Item>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
