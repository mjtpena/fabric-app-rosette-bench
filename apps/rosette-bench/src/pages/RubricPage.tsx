import { useCallback, useState } from 'react';
import { useAsync, usePolling } from '@x10/shared/lib';
import { AppShell, useApp } from '@x10/shared/runtime';
import {
  Button,
  Card,
  DataState,
  Field,
  InlineError,
  Input,
  PageHeader,
  Table,
  TableWrap,
  Td,
  Th,
  Tr,
} from '@x10/shared/ui';

import type { Schema } from '../model';
import { deleteCriterion, loadShowData, saveCriterion } from '../domain/store';

export function RubricPage() {
  const { store, me, isAdmin } = useApp<Schema>();
  const load = useCallback(() => loadShowData(store), [store]);
  const state = useAsync(load, [load]);
  usePolling(state.reload, 5000);

  const [label, setLabel] = useState('');
  const [weight, setWeight] = useState('2');
  const [maxScore, setMaxScore] = useState('10');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const show = state.data?.show;
  const criteria = state.data?.criteria ?? [];
  const totalWeight = criteria.reduce((s, c) => s + c.weight, 0);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!show) return;
    setError(null);
    setSaving(true);
    try {
      await saveCriterion(store, me, show.id, {
        label,
        weight: Number(weight),
        maxScore: Number(maxScore),
      });
      setLabel('');
      await state.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setError(null);
    try {
      await deleteCriterion(store, me, id);
      await state.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  return (
    <AppShell>
      <div className="max-w-5xl mx-auto p-4 md:p-6 space-y-6">
        <PageHeader
          title="Rubric Bench"
          subtitle="Weighted judging criteria — highest-weighted criterion serves as tiebreak step 1"
        />

        <DataState state={state}>
          {() => (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <Card className="lg:col-span-4 p-4 space-y-4">
                <div className="text-sm font-medium">Add criterion</div>
                <form onSubmit={handleAdd} className="space-y-3">
                  <Field htmlFor="crit-label" label="Criterion label" required>
                    <Input
                      id="crit-label"
                      value={label}
                      onChange={(e) => setLabel(e.target.value)}
                      placeholder="e.g. Colourwork Balance"
                      required
                    />
                  </Field>
                  <div className="grid grid-cols-2 gap-3">
                    <Field htmlFor="crit-w" label="Weight (1–10)">
                      <Input id="crit-w" type="number" min={1} max={10} value={weight} onChange={(e) => setWeight(e.target.value)} required />
                    </Field>
                    <Field htmlFor="crit-m" label="Max score">
                      <Input id="crit-m" type="number" min={1} max={100} value={maxScore} onChange={(e) => setMaxScore(e.target.value)} required />
                    </Field>
                  </div>
                  {error && <InlineError error={error} />}
                  <Button type="submit" variant="primary" disabled={!isAdmin || saving} className="w-full">
                    {saving ? 'Adding…' : isAdmin ? 'Add criterion' : 'Steward only'}
                  </Button>
                </form>
              </Card>

              <div className="lg:col-span-8">
                <TableWrap>
                  <Table>
                    <thead>
                      <Tr>
                        <Th>Criterion</Th>
                        <Th numeric>Weight</Th>
                        <Th numeric>Share</Th>
                        <Th numeric>Max</Th>
                        <Th>Action</Th>
                      </Tr>
                    </thead>
                    <tbody>
                      {criteria.map((c) => (
                        <Tr key={c.id}>
                          <Td className="font-medium">{c.label}</Td>
                          <Td numeric>{c.weight}</Td>
                          <Td numeric>{totalWeight > 0 ? `${Math.round((c.weight / totalWeight) * 100)}%` : '—'}</Td>
                          <Td numeric>{c.maxScore}</Td>
                          <Td>
                            {isAdmin ? (
                              <Button size="sm" variant="ghost" onClick={() => handleDelete(c.id)}>
                                Remove
                              </Button>
                            ) : (
                              <span className="text-xs text-muted">—</span>
                            )}
                          </Td>
                        </Tr>
                      ))}
                    </tbody>
                  </Table>
                </TableWrap>
              </div>
            </div>
          )}
        </DataState>
      </div>
    </AppShell>
  );
}
