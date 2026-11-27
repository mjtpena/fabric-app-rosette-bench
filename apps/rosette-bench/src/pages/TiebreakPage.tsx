import { useCallback, useMemo } from 'react';
import { useAsync, usePolling } from '@x10/shared/lib';
import { AppShell, useApp } from '@x10/shared/runtime';
import { Badge, Card, DataState, EmptyState, PageHeader } from '@x10/shared/ui';

import type { Schema } from '../model';
import { TIE_EPSILON } from '../domain/config';
import { computeStandings } from '../domain/rules';
import { loadShowData } from '../domain/store';

export function TiebreakPage() {
  const { store } = useApp<Schema>();
  const load = useCallback(() => loadShowData(store), [store]);
  const state = useAsync(load, [load]);
  usePolling(state.reload, 5000);

  const standings = useMemo(() => {
    if (!state.data) return null;
    return computeStandings(state.data.entries, state.data.criteria, state.data.panel, state.data.scores);
  }, [state.data]);

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto p-4 md:p-6 space-y-6">
        <PageHeader
          title="Tiebreak"
          subtitle={`Published tiebreak resolution for scores within ±${TIE_EPSILON} points`}
        />

        <DataState state={state} isEmpty={() => !standings}>
          {() =>
            standings ? (
              standings.ties.length === 0 ? (
                <EmptyState title="No ties within 0.5 points">
                  All ranked entries are separated by more than the tie threshold.
                </EmptyState>
              ) : (
                <div className="space-y-4">
                  {standings.ties.map((t, idx) => (
                    <Card key={idx} className="p-5 space-y-3" data-testid={`tiebreak-card-${idx}`}>
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                        <div className="font-semibold">
                          #{t.entryA.entryNo} {t.entryA.title} ({t.entryA.finalScore.toFixed(1)}) vs #{t.entryB.entryNo}{' '}
                          {t.entryB.title} ({t.entryB.finalScore.toFixed(1)})
                        </div>
                        <Badge tone="info">Δ {t.scoreDiff.toFixed(1)} ≤ {TIE_EPSILON}</Badge>
                      </div>
                      <ol className="space-y-2 text-sm">
                        {t.steps.map((s, sIdx) => (
                          <li key={sIdx} className="flex items-center justify-between gap-3">
                            <div>
                              <span className="font-medium">{s.rule}:</span>{' '}
                              <span className="text-muted font-mono text-xs">{s.detail}</span>
                            </div>
                            <Badge tone={s.winnerId ? 'ok' : 'neutral'}>
                              {s.winnerId
                                ? `Winner: #${s.winnerId === t.entryA.id ? t.entryA.entryNo : t.entryB.entryNo}`
                                : 'Still tied'}
                            </Badge>
                          </li>
                        ))}
                      </ol>
                    </Card>
                  ))}
                </div>
              )
            ) : null
          }
        </DataState>
      </div>
    </AppShell>
  );
}
