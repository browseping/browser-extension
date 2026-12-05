import * as Dialog from '@radix-ui/react-dialog';
import * as RadixSwitch from '@radix-ui/react-switch';
import { FileText } from 'lucide-react';
import { browser } from 'wxt/browser';
import { useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { CATEGORIES, CATEGORY_ORDER, type CategoryId } from '@/core/categories';
import { LOCAL_FILES } from '@/core/domain';
import { formatDuration } from '@/core/time';

export function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(' ');
}

export const categoryColor = (id: CategoryId) => `var(--cat-${id})`;

export function Logo({ size = 22, wordmark = true }: { size?: number; wordmark?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <img src="/icon/48.png" width={size} height={size} alt="" className="shrink-0" />
      {wordmark && <span className="semi-wide text-[15px] font-semibold tracking-[-0.01em] text-ink">BrowsePing</span>}
    </span>
  );
}

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

const buttonStyles: Record<ButtonVariant, string> = {
  primary: 'bg-navy text-white hover:opacity-90 dark:text-paper',
  secondary: 'bg-surface text-ink border border-line hover:border-line-strong hover:bg-sunk',
  ghost: 'text-ink-2 hover:bg-sunk hover:text-ink',
  danger: 'bg-surface text-negative border border-line hover:bg-negative-soft hover:border-negative/40',
};

export function Button({
  variant = 'secondary',
  size = 'md',
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: 'sm' | 'md' }) {
  return (
    <button
      type="button"
      className={cx(
        'inline-flex items-center justify-center gap-1.5 rounded-md font-medium transition-colors disabled:pointer-events-none disabled:opacity-50',
        size === 'sm' ? 'h-7 px-2.5 text-[12.5px]' : 'h-9 px-3.5 text-[13.5px]',
        buttonStyles[variant],
        className,
      )}
      {...props}
    />
  );
}

export function IconButton({
  label,
  className,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cx(
        'inline-flex h-8 w-8 items-center justify-center rounded-md text-ink-2 transition-colors hover:bg-sunk hover:text-ink disabled:opacity-40',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
}) {
  return (
    <RadixSwitch.Root
      checked={checked}
      onCheckedChange={onChange}
      aria-label={label}
      className="relative h-[22px] w-[38px] shrink-0 rounded-full bg-line-strong transition-colors data-[state=checked]:bg-navy"
    >
      <RadixSwitch.Thumb className="block h-[18px] w-[18px] translate-x-[2px] rounded-full bg-white shadow-sm transition-transform data-[state=checked]:translate-x-[18px]" />
    </RadixSwitch.Root>
  );
}

export function Segmented<T extends string | number>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-md border border-line bg-sunk p-0.5">
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          onClick={() => onChange(o.value)}
          className={cx(
            'h-7 rounded-[5px] px-3 text-[12.5px] font-medium transition-colors',
            o.value === value ? 'bg-surface text-ink shadow-[0_0_0_1px_var(--line)]' : 'text-ink-2 hover:text-ink',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Select<T extends string | number>({
  value,
  options,
  onChange,
  label,
  className,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  label: string;
  className?: string;
}) {
  return (
    <select
      aria-label={label}
      value={String(value)}
      onChange={(e) => {
        const found = options.find((o) => String(o.value) === e.target.value);
        if (found) onChange(found.value);
      }}
      className={cx(
        'h-8 rounded-md border border-line bg-surface px-2 text-[13px] text-ink hover:border-line-strong',
        className,
      )}
    >
      {options.map((o) => (
        <option key={String(o.value)} value={String(o.value)}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

export function CategorySelect({ value, onChange }: { value: CategoryId; onChange: (id: CategoryId) => void }) {
  return (
    <Select
      label="Category"
      value={value}
      onChange={onChange}
      options={CATEGORY_ORDER.map((id) => ({ value: id, label: CATEGORIES[id].label }))}
    />
  );
}

export function Panel({ className, children }: { className?: string; children: ReactNode }) {
  return <section className={cx('rounded-xl border border-line bg-surface', className)}>{children}</section>;
}

export function SectionHeader({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-3">
      <h2 className="text-[15px] font-semibold text-ink">{title}</h2>
      {action}
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-line-strong px-5 py-8 text-center">
      <p className="text-[14px] font-medium text-ink">{title}</p>
      {children && <div className="mx-auto mt-1 max-w-[42ch] text-[13px] text-ink-2">{children}</div>}
    </div>
  );
}

export function CategoryDot({ id, size = 8 }: { id: CategoryId; size?: number }) {
  return (
    <span
      aria-hidden
      className="inline-block shrink-0 rounded-[3px]"
      style={{ width: size, height: size, background: categoryColor(id) }}
    />
  );
}

const hasFaviconCache = (() => {
  try {
    return browser.runtime.getManifest().permissions?.includes('favicon') ?? false;
  } catch {
    return false;
  }
})();

/** Favicon from the browser cache (Chromium), else a letter tile. */
export function SiteIcon({ site, category, size = 20 }: { site: string; category: CategoryId; size?: number }) {
  const [failed, setFailed] = useState(false);
  if (site === LOCAL_FILES) {
    return (
      <span
        aria-hidden
        className="inline-flex shrink-0 items-center justify-center rounded-[5px] text-white"
        style={{ width: size, height: size, background: categoryColor(category) }}
      >
        <FileText size={size * 0.6} />
      </span>
    );
  }
  if (hasFaviconCache && !failed) {
    const src = browser.runtime.getURL(
      `/_favicon/?pageUrl=${encodeURIComponent(`https://${site}`)}&size=${size > 16 ? 32 : 16}` as '/',
    );
    return (
      <img
        src={src}
        width={size}
        height={size}
        alt=""
        onError={() => setFailed(true)}
        className="shrink-0 rounded-[4px]"
      />
    );
  }
  return (
    <span
      aria-hidden
      className="inline-flex shrink-0 items-center justify-center rounded-[5px] font-semibold text-white uppercase"
      style={{ width: size, height: size, background: categoryColor(category), fontSize: size * 0.5 }}
    >
      {site.replace(/^www\./, '').charAt(0)}
    </span>
  );
}

export function DeltaText({
  current,
  baseline,
  noun = 'your daily average',
}: {
  current: number;
  baseline: number;
  noun?: string;
}) {
  if (baseline <= 0) return null;
  const diff = current - baseline;
  if (Math.abs(diff) < 60) return <span>About the same as {noun}</span>;
  return (
    <span>
      <span className={cx('num font-medium', diff > 0 ? 'text-ink' : 'text-positive')}>
        {formatDuration(Math.abs(diff))}
      </span>{' '}
      {diff > 0 ? 'more' : 'less'} than {noun}
    </span>
  );
}

export function ConfirmDialog({
  trigger,
  title,
  description,
  confirmLabel,
  onConfirm,
}: {
  trigger: ReactNode;
  title: string;
  description: ReactNode;
  confirmLabel: string;
  onConfirm: () => void | Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-[#0a1020]/40" />
        <Dialog.Content className="fixed top-1/2 left-1/2 w-[min(420px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 rounded-xl border border-line bg-surface p-5 shadow-[0_12px_40px_rgba(14,26,58,0.18)]">
          <Dialog.Title className="text-[16px] font-semibold text-ink">{title}</Dialog.Title>
          <Dialog.Description className="mt-1.5 text-[13.5px] text-ink-2">{description}</Dialog.Description>
          <div className="mt-5 flex justify-end gap-2">
            <Dialog.Close asChild>
              <Button>Cancel</Button>
            </Dialog.Close>
            <Button
              variant="danger"
              onClick={async () => {
                await onConfirm();
                setOpen(false);
              }}
            >
              {confirmLabel}
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
