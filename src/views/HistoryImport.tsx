import { History } from 'lucide-react';
import { useState } from 'react';
import { removeEstimated } from '@/core/db';
import { IMPORT_DAYS, requestHistoryPermission } from '@/core/history-import';
import { send, type ImportHistoryReply } from '@/core/messages';
import { historyImport } from '@/core/settings';
import { formatDuration } from '@/core/time';
import { Button } from '@/ui/components';
import { useSetting } from '@/ui/hooks';

type State = { kind: 'idle' } | { kind: 'working' } | { kind: 'denied' } | { kind: 'error'; message: string };

export function HistoryImportControl({ onDone }: { onDone?: () => void }) {
  const [result] = useSetting(historyImport);
  const [state, setState] = useState<State>({ kind: 'idle' });

  const run = async () => {
    // The permission prompt must open directly from the click.
    const granted = await requestHistoryPermission();
    if (!granted) {
      setState({ kind: 'denied' });
      return;
    }
    setState({ kind: 'working' });
    const reply = await send<ImportHistoryReply>({ type: 'bp:import-history' });
    if (reply?.ok) {
      setState({ kind: 'idle' });
      onDone?.();
    } else {
      setState({ kind: 'error', message: reply?.error ?? 'The import stopped unexpectedly.' });
    }
  };

  if (result && state.kind !== 'working') {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-[13px] text-ink-2">
          Imported <span className="num text-ink">{formatDuration(result.seconds)}</span> across{' '}
          <span className="num text-ink">{result.days}</span> days.
        </p>
        <Button size="sm" onClick={run}>
          Import again
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={async () => {
            await removeEstimated();
            await historyImport.setValue(null);
          }}
        >
          Remove imported data
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button onClick={run} disabled={state.kind === 'working'}>
        <History size={14} />
        {state.kind === 'working' ? 'Importing…' : `Import last ${IMPORT_DAYS} days`}
      </Button>
      {state.kind === 'denied' && <p className="text-[13px] text-ink-2">History access was not granted. Nothing was imported.</p>}
      {state.kind === 'error' && <p className="text-[13px] text-negative">{state.message}</p>}
    </div>
  );
}
