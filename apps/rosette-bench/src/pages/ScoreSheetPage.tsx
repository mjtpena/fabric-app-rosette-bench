import { useCallback, useMemo, useState } from 'react';
import { useAsync, usePolling } from '@x10/shared/lib';
import { AppShell, useApp } from '@x10/shared/runtime';
import {
  Badge,
  Button,
  Callout,
  Card,
  DataState,
  Field,
  InlineError,
  Input,
  PageHeader,
  Select,
  Stat,
  StatStrip,
} from '@x10/shared/ui';

import type { Schema } from '../model';
import { CLASS_LABELS } from '../domain/config';
import { isRecused, weightedScore } from '../domain/rules';
import { loadShowData, saveJudgeScores } from '../domain/store';

export function ScoreSheetPage() {
  const { store, me } = useApp<Schema>();
  const load = useCallback(() => loadShowData(store), [store]);
  const state = useAsync(load, [load]);
  usePolling(state.reload, 5000);

  const data = state.data;
  const entries = data?.entries ?? [];
  const criteria = data?.criteria ?? [];
  const panel = data?.panel ?? [];
  const scores = data?.scores ?? [];

  const [entryId, setEntryId] = useState('');
  const [marks, setMarks] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const activeEntry = entries.find((e) => e.id === entryId) ?? entries[0];
  const judgeRow = panel.find((j) => j.judgeSub === me.sub);
  const recused = activeEntry && judgeRow ? isRecused(judgeRow.team, activeEntry.team) : false;

  const existingForEntry = useMemo(() => {
    if (!activeEntry) return {};
    const map: Record<string, number> = {};
    for (const s of scores) {
      if (s.entryId === activeEntry.id && s.judgeSub === me.sub) {
        map[s.criterionId] = s.value;
      }
    }
    return map;
  }, [activeEntry, scores, me.sub]);

  const currentValues = useMemo(() => {
    const out: Record<string, number> = {};
    for (const c of criteria) {
      const raw = marks[c.id];
      out[c.id] = raw !== undefined ? Number(raw) : (existingForEntry[c.id] ?? Math.round(c.maxScore * 0.8));
    }
    return out;
  }, [criteria, marks, existingForEntry]);

  const previewScore = weightedScore(criteria, currentValues);

  const handleSelectEntry = (id: string) => {
    setEntryId(id);
    setMarks({});
    setError(null);
    setSavedMsg(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeEntry) return;
    setError(null);
    setSavedMsg(null);
    setSaving(true);
    try {
      await saveJudgeScores(store, me, activeEntry.id, currentValues);
      setSavedMsg(`Saved marks for #${activeEntry.entryNo} ${activeEntry.title} (${previewScore.toFixed(1)}).`);
      await state.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto p-4 md:p-6 space-y-6">
        <PageHeader
          title="Score Sheet"
          subtitle="Mark entries against the weighted rubric — same-team conflicts are automatically refused"
        />

        <DataState state={state} isEmpty={() => !activeEntry}>
          {() =>
            activeEntry ? (
              <div className="space-y-5">
                {!judgeRow && (
                  <Callout tone="info" title="Switch to a Judge persona to score">
                    You are signed in as <strong>{me.displayName}</strong>. Use the persona switcher in the top bar to
                    score as Judge Ingrid Solberg (Nordic).
                  </Callout>
                )}

                <Card className="p-5 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
                    <Field htmlFor="score-entry" label="Entry">
                      <Select
                        id="score-entry"
                        value={activeEntry.id}
                        onChange={(e) => handleSelectEntry(e.target.value)}
                      >
                        {entries.map((e) => (
                          <option key={e.id} value={e.id}>
                            #{e.entryNo} {e.title} ({CLASS_LABELS[e.class]} · Team {e.team})
                          </option>
                        ))}
                      </Select>
                    </Field>
                    <div className="flex items-center gap-2 pb-1">
                      <Badge tone={recused ? 'bad' : 'ok'}>
                        {recused ? `Recused (Team ${activeEntry.team})` : `Team ${activeEntry.team}`}
                      </Badge>
                      <span className="text-xs text-muted">Entrant: {activeEntry.entrantName}</span>
                    </div>
                  </div>

                  <form onSubmit={handleSubmit} className="space-y-4 pt-2 border-t border-border">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {criteria.map((c) => (
                        <Field
                          key={c.id}
                          htmlFor={`crit-${c.id}`}
                          label={`${c.label} (weight ${c.weight}, max ${c.maxScore})`}
                        >
                          <Input
                            id={`crit-${c.id}`}
                            type="number"
                            min={0}
                            max={c.maxScore}
                            value={marks[c.id] ?? String(currentValues[c.id])}
                            onChange={(e) => setMarks({ ...marks, [c.id]: e.target.value })}
                            required
                          />
                        </Field>
                      ))}
                    </div>

                    <StatStrip>
                      <Stat label="Weighted score" value={`${previewScore.toFixed(1)} / 100`} />
                      <Stat label="Judge" value={judgeRow?.judgeName ?? me.displayName} hint={judgeRow ? `Team ${judgeRow.team}` : 'Not on panel'} />
                    </StatStrip>

                    {error && <InlineError error={error} />}
                    {savedMsg && <Callout tone="ok">{savedMsg}</Callout>}

                    <Button type="submit" variant="primary" disabled={saving}>
                      {saving ? 'Saving…' : 'Save score'}
                    </Button>
                  </form>
                </Card>
              </div>
            ) : null
          }
        </DataState>
      </div>
    </AppShell>
  );
}
