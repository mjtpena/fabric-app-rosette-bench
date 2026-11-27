import { useCallback, useMemo, useState } from 'react';
import { useAsync, usePolling } from '@x10/shared/lib';
import { AppShell, useApp } from '@x10/shared/runtime';
import {
  Badge,
  Button,
  Card,
  DataState,
  InlineError,
  PageHeader,
  Stat,
  StatStrip,
} from '@x10/shared/ui';

import type { Schema } from '../model';
import { CLASS_LABELS } from '../domain/config';
import { computeStandings } from '../domain/rules';
import { loadShowData, setShowStatus } from '../domain/store';

export function RibbonsPage() {
  const { store, me, isAdmin } = useApp<Schema>();
  const load = useCallback(() => loadShowData(store), [store]);
  const state = useAsync(load, [load]);
  usePolling(state.reload, 5000);

  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const show = state.data?.show;
  const standings = useMemo(() => {
    if (!state.data) return null;
    return computeStandings(state.data.entries, state.data.criteria, state.data.panel, state.data.scores);
  }, [state.data]);

  const togglePublish = async () => {
    if (!show) return;
    setError(null);
    setBusy(true);
    try {
      await setShowStatus(store, me, show.id, show.status === 'published' ? 'judging' : 'published');
      await state.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell>
      <div className="max-w-5xl mx-auto p-4 md:p-6 space-y-6">
        <PageHeader
          title="Ribbon Cut"
          subtitle="Publish final standings and print class & overall rosettes"
          actions={
            <div className="flex items-center gap-2">
              <Button variant="secondary" onClick={() => window.print()}>
                Print ribbons
              </Button>
              {isAdmin && show && (
                <Button variant="primary" disabled={busy} onClick={togglePublish}>
                  {show.status === 'published' ? 'Reopen judging' : 'Publish results'}
                </Button>
              )}
            </div>
          }
        />

        <DataState state={state} isEmpty={() => !standings || !show}>
          {() =>
            standings && show ? (
              <div className="space-y-6">
                {error && <InlineError error={error} />}

                <StatStrip>
                  <Stat label="Show status" value={show.status} />
                  <Stat
                    label="Best in Show"
                    value={
                      standings.ranked.find((r) => r.isBestInShow)
                        ? `#${standings.ranked.find((r) => r.isBestInShow)!.entry.entryNo}`
                        : '—'
                    }
                    hint={standings.ranked.find((r) => r.isBestInShow)?.entry.title}
                  />
                  <Stat
                    label="Under-judged"
                    value={String(standings.ranked.filter((r) => r.underJudged).length)}
                  />
                </StatStrip>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {standings.ranked
                    .filter((r) => r.ribbon || r.isClassWinner)
                    .map((r) => (
                      <Card key={r.entry.id} className="p-4 flex items-center justify-between gap-3">
                        <div>
                          <div className="font-semibold">
                            #{r.entry.entryNo} {r.entry.title}
                          </div>
                          <div className="text-xs text-muted">
                            {r.entry.entrantName} · {CLASS_LABELS[r.entry.class]} · Final {r.finalScore.toFixed(1)}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {r.isBestInShow && <Badge tone="ok">Best in Show</Badge>}
                          {r.ribbon && <Badge tone="info">{r.ribbon} ribbon</Badge>}
                          {r.isClassWinner && !r.isBestInShow && <Badge tone="neutral">Class winner</Badge>}
                        </div>
                      </Card>
                    ))}
                </div>
              </div>
            ) : null
          }
        </DataState>
      </div>
    </AppShell>
  );
}
