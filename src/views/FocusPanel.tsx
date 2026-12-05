import { Flame } from 'lucide-react';
import type { FocusBreakdown } from '@/core/metrics';
import { formatDuration } from '@/core/time';
import { Panel, cx } from '@/ui/components';

interface StreakInfo {
  current: number;
  longest: number;
  todayDone: boolean;
  goal: number;
  todayFocus: number;
}

export function FocusPanel({
  focus,
  streak,
  compact = false,
}: {
  focus: FocusBreakdown;
  streak: StreakInfo | null;
  compact?: boolean;
}) {
  const goalSeconds = (streak?.goal ?? 60) * 60;
  const progress = streak ? Math.min(1, streak.todayFocus / goalSeconds) : 0;

  return (
    <Panel className={cx(compact ? 'p-4' : 'p-5')}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-[13px] font-medium text-ink-2">Focus score</h2>
          <p className="num wide mt-1 text-[32px] leading-none font-semibold text-ink">
            {focus.score ?? '–'}
            {focus.score !== null && <span className="text-[15px] font-medium text-ink-3"> /100</span>}
          </p>
        </div>
        {streak && (
          <div className="text-right">
            <h2 className="text-[13px] font-medium text-ink-2">Streak</h2>
            <p className="num mt-1 flex items-center justify-end gap-1 text-[22px] leading-none font-semibold text-ink">
              <Flame size={18} className={streak.current > 0 ? 'text-[var(--cat-video)]' : 'text-ink-3'} aria-hidden />
              {streak.current}
              <span className="text-[13px] font-medium text-ink-3">{streak.current === 1 ? 'day' : 'days'}</span>
            </p>
          </div>
        )}
      </div>

      <p className="mt-3 text-[12.5px] text-ink-2">
        {focus.score === null ? (
          'Appears after 5 minutes on work, learning, social, video or shopping sites.'
        ) : (
          <>
            <span className="num text-ink">{formatDuration(focus.focusSeconds)}</span> on learning and work,{' '}
            <span className="num text-ink">{formatDuration(focus.distractionSeconds)}</span> on social, video and shopping.
          </>
        )}
      </p>

      {streak && (
        <div className="mt-4 border-t border-line pt-4">
          <div className="flex items-baseline justify-between text-[12.5px]">
            <span className="text-ink-2">Daily focus goal</span>
            <span className="num text-ink-2">
              <span className="text-ink">{formatDuration(streak.todayFocus)}</span> of {formatDuration(goalSeconds)}
            </span>
          </div>
          <div className="mt-2 h-1.5 rounded-full bg-sunk">
            <div
              className={cx('h-full rounded-full', streak.todayDone ? 'bg-positive' : 'bg-navy')}
              style={{ width: `${progress * 100}%` }}
            />
          </div>
          {!compact && streak.longest > 0 && (
            <p className="num mt-2 text-[12px] text-ink-3">Longest streak: {streak.longest} days</p>
          )}
        </div>
      )}
    </Panel>
  );
}
