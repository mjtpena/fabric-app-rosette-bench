import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAsync, usePolling } from '@x10/shared/lib';
import { AppShell, useApp } from '@x10/shared/runtime';
import {
  Badge,
  Button,
  Callout,
  DataState,
  Legend,
  LensBar,
  StagePage,
  Table,
  TableWrap,
  Td,
  Th,
  TodayPanel,
  Tr,
  ViewAsSwitch,
  ViewToggle,
  useHotkeys,
} from '@x10/shared/ui';

import type { Schema } from '../model';
import { CLASS_LABELS } from '../domain/config';
import { computeStandings } from '../domain/rules';
import { loadShowData } from '../domain/store';
import { JudgingTableSvg, type TableLens } from '../stage/JudgingTableSvg';

const LENSES: Array<{ value: TableLens; label: string; key: string }> = [
  { value: 'score', label: 'Final Score', key: '1' },
  { value: 'disagreement', label: 'Disagreement', key: '2' },
  { value: 'criterion', label: 'Top Criterion', key: '3' },
  { value: 'class', label: 'Class', key: '4' },
  { value: 'judge', label: 'One Judge', key: '5' },
];

type ViewRole = 'steward' | 'judge' | 'entrant';

export function HomePage() {
  const { store, isAdmin } = useApp<Schema>();
  const [view, setView] = useState<'stage' | 'list'>('stage');
  const [lens, setLens] = useState<TableLens>('score');
  const [viewAs, setViewAs] = useState<ViewRole>(isAdmin ? 'steward' : 'judge');
  const [focusedEntryId, setFocusedEntryId] = useState<string | null>(null);
  const [focusedJudgeSub, setFocusedJudgeSub] = useState<string>('demo-judge-2');

  const load = useCallback(() => loadShowData(store), [store]);
  const state = useAsync(load, [load]);
  usePolling(state.reload, 5000);

  const data = state.data;

  const standings = useMemo(() => {
    if (!data) return null;
    return computeStandings(data.entries, data.criteria, data.panel, data.scores);
  }, [data]);

  const focusedEntry = useMemo(() => {
    if (!standings || standings.ranked.length === 0) return null;
    if (focusedEntryId) {
      const hit = standings.ranked.find((r) => r.entry.id === focusedEntryId);
      if (hit) return hit;
    }
    return standings.ranked[0];
  }, [standings, focusedEntryId]);

  const todayItems = useMemo(() => {
    if (!standings) return [];
    const items: Array<{ id: string; entryId?: string; title: string; meta: string; severity: 'bad' | 'warn' | 'info' | 'ok' }> = [];

    for (const r of standings.ranked) {
      if (r.underJudged) {
        items.push({
          id: `uj-${r.entry.id}`,
          entryId: r.entry.id,
          title: `#${r.entry.entryNo} ${r.entry.title} under-judged`,
          meta: `${r.eligibleCount} eligible judge(s) — needs 3`,
          severity: 'warn',
        });
      }
    }
    for (const t of standings.ties) {
      items.push({
        id: `tie-${t.entryA.id}-${t.entryB.id}`,
        entryId: t.entryA.id,
        title: `Tie: #${t.entryA.entryNo} vs #${t.entryB.entryNo}`,
        meta: `Δ ${t.scoreDiff} — resolved by ${t.steps[0]?.rule ?? 'tiebreak'}`,
        severity: 'info',
      });
    }
    for (const j of standings.judges) {
      if (j.flag !== 'balanced') {
        items.push({
          id: `judge-${j.judgeSub}`,
          title: `${j.judgeName} flagged ${j.flag}`,
          meta: `Mean ${j.mean} vs panel ${standings.panelMean} (z=${j.zOffset})`,
          severity: 'warn',
        });
      }
    }
    const split = [...standings.ranked].sort((a, b) => b.disagreementSd - a.disagreementSd)[0];
    if (split && split.disagreementSd > 6) {
      items.push({
        id: `split-${split.entry.id}`,
        entryId: split.entry.id,
        title: `Split panel on #${split.entry.entryNo}`,
        meta: `${split.entry.title} · SD ${split.disagreementSd}`,
        severity: 'bad',
      });
    }
    return items.slice(0, 5);
  }, [standings]);

  useHotkeys({
    '1': () => setLens('score'),
    '2': () => setLens('disagreement'),
    '3': () => setLens('criterion'),
    '4': () => setLens('class'),
    '5': () => setLens('judge'),
    v: () =>
      setViewAs((prev) => (prev === 'steward' ? 'judge' : prev === 'judge' ? 'entrant' : 'steward')),
  });

  const entrantHidden = viewAs === 'entrant' && data?.show?.status !== 'published';

  const legendItems = [
    { label: 'Blue (1st)', color: '#2563eb' },
    { label: 'Red (2nd)', color: '#dc2626' },
    { label: 'Yellow (3rd)', color: '#d97706' },
    { label: 'Under-judged', color: 'var(--warn)' },
  ];

  return (
    <AppShell immersive>
      <DataState state={state} isEmpty={() => !standings || standings.ranked.length === 0}>
        {() =>
          standings && data && focusedEntry ? (
            entrantHidden ? (
              <div className="max-w-xl mx-auto p-6 mt-12 space-y-4">
                <Callout tone="info" title="Results not published yet">
                  This show is currently in <strong>{data.show?.status}</strong>. Entrants see the judging table once
                  the steward publishes final ribbons in Ribbon Cut.
                </Callout>
                <div className="flex justify-end">
                  <ViewAsSwitch
                    options={[
                      { value: 'steward', label: 'Steward' },
                      { value: 'judge', label: 'Judge' },
                      { value: 'entrant', label: 'Entrant' },
                    ]}
                    value={viewAs}
                    onChange={setViewAs}
                  />
                </div>
              </div>
            ) : (
              <StagePage
                label="Judging table"
                view={view}
                title={`#${focusedEntry.entry.entryNo} ${focusedEntry.entry.title}`}
                meta={`Final ${focusedEntry.finalScore.toFixed(1)} (raw ${focusedEntry.rawMean.toFixed(1)}) · Rank #${focusedEntry.overallRank} (raw #${focusedEntry.rawRank}) · ${CLASS_LABELS[focusedEntry.entry.class]}`}
                breadcrumb={[
                  { label: data.show?.name ?? 'Rosette Bench', onClick: () => setFocusedEntryId(null) },
                  { label: `#${focusedEntry.entry.entryNo}` },
                ]}
                topRight={
                  <div className="flex items-center gap-2">
                    <ViewToggle value={view} onChange={setView} stageLabel="Table" glass={view === 'stage'} />
                    <Link to="/score">
                      <Button size="sm" variant="primary">
                        Score sheet
                      </Button>
                    </Link>
                  </div>
                }
                lenses={<LensBar lenses={LENSES} value={lens} onChange={setLens} />}
                legend={<Legend title="Ribbons" items={legendItems} collapsible />}
                bottomRight={
                  <ViewAsSwitch
                    options={[
                      { value: 'steward', label: 'Steward' },
                      { value: 'judge', label: 'Judge' },
                      { value: 'entrant', label: 'Entrant' },
                    ]}
                    value={viewAs}
                    onChange={setViewAs}
                  />
                }
                side={
                  <div className="flex flex-col gap-4">
                    <TodayPanel
                      bare
                      title="Steward alerts"
                      items={todayItems}
                      activeId={todayItems.find((t) => t.entryId === focusedEntry.entry.id)?.id ?? null}
                      onSelect={(item) => {
                        const hit = todayItems.find((t) => t.id === item.id);
                        if (hit?.entryId) setFocusedEntryId(hit.entryId);
                      }}
                    />
                    {lens === 'judge' && (
                      <div className="border-t border-border pt-3 space-y-1.5">
                        <div className="text-[11px] font-medium uppercase tracking-wider text-muted">
                          Inspect judge pleats
                        </div>
                        {standings.judges.map((j) => (
                          <button
                            key={j.judgeSub}
                            type="button"
                            onClick={() => setFocusedJudgeSub(j.judgeSub)}
                            className={`w-full text-left px-2 py-1.5 rounded text-xs flex items-center justify-between cursor-pointer ${
                              focusedJudgeSub === j.judgeSub ? 'bg-accent-3 text-accent-11 font-medium' : 'hover:bg-surface-2'
                            }`}
                          >
                            <span>{j.judgeName}</span>
                            <span className="font-mono text-[11px] text-muted">
                              μ {j.mean} {j.flag !== 'balanced' ? `(${j.flag})` : ''}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                }
                sideCount={todayItems.length}
                stage={
                  <div className="w-[calc(100%-var(--side-w,0px))] h-full flex items-center justify-center p-2 md:p-4">
                    <JudgingTableSvg
                      ranked={standings.ranked}
                      panel={data.panel}
                      lens={lens}
                      focusedEntryId={focusedEntry.entry.id}
                      focusedJudgeSub={focusedJudgeSub}
                      onSelectEntry={setFocusedEntryId}
                    />
                  </div>
                }
                list={
                  <div className="p-4 md:p-6 max-w-6xl mx-auto">
                    <TableWrap>
                      <Table>
                        <thead>
                          <Tr>
                            <Th numeric>Rank</Th>
                            <Th numeric>Raw Rank</Th>
                            <Th>Entry</Th>
                            <Th>Class</Th>
                            <Th numeric>Raw</Th>
                            <Th numeric>Normalised</Th>
                            <Th numeric>SD</Th>
                            <Th>Status</Th>
                          </Tr>
                        </thead>
                        <tbody>
                          {standings.ranked.map((r) => (
                            <Tr
                              key={r.entry.id}
                              onClick={() => {
                                setFocusedEntryId(r.entry.id);
                                setView('stage');
                              }}
                              className="cursor-pointer"
                            >
                              <Td numeric className="font-semibold">
                                #{r.overallRank}
                              </Td>
                              <Td numeric className="text-muted">
                                #{r.rawRank}
                              </Td>
                              <Td>
                                <div className="font-medium">
                                  #{r.entry.entryNo} {r.entry.title}
                                </div>
                                <div className="text-xs text-muted">
                                  {r.entry.entrantName} · Team {r.entry.team}
                                </div>
                              </Td>
                              <Td>{CLASS_LABELS[r.entry.class]}</Td>
                              <Td numeric>{r.rawMean.toFixed(1)}</Td>
                              <Td numeric className="font-semibold">
                                {r.finalScore.toFixed(1)}
                              </Td>
                              <Td numeric>{r.disagreementSd.toFixed(1)}</Td>
                              <Td>
                                {r.underJudged ? (
                                  <Badge tone="warn">Under-judged</Badge>
                                ) : r.ribbon ? (
                                  <Badge tone="ok">{r.ribbon} ribbon</Badge>
                                ) : (
                                  <Badge tone="neutral">{r.trimmed ? 'Trimmed' : 'Scored'}</Badge>
                                )}
                              </Td>
                            </Tr>
                          ))}
                        </tbody>
                      </Table>
                    </TableWrap>
                  </div>
                }
              />
            )
          ) : null
        }
      </DataState>
    </AppShell>
  );
}
